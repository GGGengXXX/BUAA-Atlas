/**
 * 三维校园实时天气渲染核心：
 * - 程序化动态天空穹顶（4 段大气渐变 + 风驱 FBM 游移云层 + 太阳/月亮光晕 + 夜空繁星 + 雷暴云内闪电，兼容沙河天空之镜倒影）；
 * - GPU 世界空间环绕降水系统（斜雨丝、飘雪花、沙尘微粒、贴地薄雾，进入室内自动遮蔽）；
 * - 雷暴双脉冲闪电照明与远处折线闪电；
 * - 校园路灯夜间/暴雨暖黄光晕；
 * - 平滑插值过渡引擎与逐栋对照参考渲染（renderReference）隔离保护。
 */

import * as T from "three";
import { quality } from "../core/quality.ts";
import {
  resolveWeatherVisual,
  sunOffsetFromAngles,
  type TimeOfDay,
  type WeatherControllerState,
  type WeatherId,
  type WeatherVisualSpec,
} from "./types.ts";
import {
  attachWeatherSurfaceShaders,
  createWeatherSurfaceUniforms,
  type WeatherSurfaceUniforms,
} from "./surface-shader.ts";
import {
  buildCampusSnowdrifts,
  createGroundInteractionSystem,
  type BuildingLike,
  type MoverSample,
  type RoadLike,
} from "./snow-and-tracks.ts";

function seededRandom(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// ---------------------------------------------------------------------------
// 1. 动态程序化天空穹顶（支持风驱游移云、日月、繁星与闪电，兼容 Reflector）
// ---------------------------------------------------------------------------

function createSkyDome() {
  const uniforms = {
    uSkyTop: { value: new T.Color("#2b73d6") },
    uSkyMid: { value: new T.Color("#6cb1ee") },
    uSkyHorizon: { value: new T.Color("#cbe3fa") },
    uSkyBottom: { value: new T.Color("#849ba3") },
    uCloudColor: { value: new T.Color("#ffffff") },
    uCloudShadow: { value: new T.Color("#c8dbed") },
    uCelestialColor: { value: new T.Color("#fff8e0") },
    uSunDir: { value: new T.Vector3(0.54, 0.69, -0.43).normalize() },
    uCloudCover: { value: 0.14 },
    uCelestialGlow: { value: 1.0 },
    uStarOpacity: { value: 0.0 },
    uLightning: { value: 0.0 },
    uTime: { value: 0.0 },
    uWindOffset: { value: new T.Vector2(0, 0) },
  };

  const material = new T.ShaderMaterial({
    uniforms,
    side: T.BackSide,
    depthTest: false,
    depthWrite: false,
    fog: false,
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        vec3 viewDir = mat3(viewMatrix) * position;
        gl_Position = projectionMatrix * vec4(viewDir * 120.0, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uSkyTop;
      uniform vec3 uSkyMid;
      uniform vec3 uSkyHorizon;
      uniform vec3 uSkyBottom;
      uniform vec3 uCloudColor;
      uniform vec3 uCloudShadow;
      uniform vec3 uCelestialColor;
      uniform vec3 uSunDir;
      uniform float uCloudCover;
      uniform float uCelestialGlow;
      uniform float uStarOpacity;
      uniform float uLightning;
      uniform float uTime;
      uniform vec2 uWindOffset;
      varying vec3 vDir;

      float hash21(vec2 p) {
        p = fract(p * vec2(234.34, 435.345));
        p += dot(p, p + 34.23);
        return fract(p.x * p.y);
      }

      float noise2(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
          mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }

      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.52;
        mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
        for (int i = 0; i < 4; i++) {
          v += a * noise2(p);
          p = rot * p * 2.06 + vec2(7.3, 13.1);
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec3 dir = normalize(vDir);
        float h = dir.y;

        // 4 段大气垂直渐变
        vec3 sky;
        if (h >= 0.0) {
          float t1 = smoothstep(0.0, 0.24, h);
          float t2 = smoothstep(0.18, 0.82, h);
          sky = mix(uSkyHorizon, uSkyMid, t1);
          sky = mix(sky, uSkyTop, t2);
        } else {
          sky = mix(uSkyHorizon, uSkyBottom, smoothstep(0.0, -0.35, h));
        }

        // 夜空繁星（低云量且位于地平线以上时清晰闪烁）
        float cloudAlpha = 0.0;
        if (h > 0.02 && uStarOpacity > 0.01) {
          vec2 starUv = vec2(atan(dir.x, dir.z) * 42.0, asin(clamp(h, 0.0, 1.0)) * 84.0);
          vec2 cell = floor(starUv);
          vec2 f = fract(starUv) - 0.5;
          float r = hash21(cell);
          if (r > 0.968) {
            vec2 off = (vec2(hash21(cell + 19.1), hash21(cell + 41.7)) - 0.5) * 0.55;
            float dist = length(f - off);
            float twinkle = 0.65 + 0.35 * sin(uTime * (1.8 + r * 4.5) + r * 90.0);
            float star = smoothstep(0.15, 0.0, dist) * twinkle * smoothstep(0.02, 0.22, h);
            sky += vec3(0.90, 0.95, 1.0) * star * uStarOpacity * 1.1;
          }
        }

        // 日轮 / 月轮与大气 Mie 光晕
        float sunDot = max(0.0, dot(dir, normalize(uSunDir)));
        if (uCelestialGlow > 0.005 && h > -0.08) {
          float disc = smoothstep(0.9986, 0.99945, sunDot);
          float halo = pow(sunDot, 22.0) * 0.34 + pow(sunDot, 5.0) * 0.14;
          sky += uCelestialColor * (disc * 1.45 + halo) * uCelestialGlow * smoothstep(-0.08, 0.06, h);
        }

        // 透视云层（沿风向缓慢游移）
        if (h > 0.015 && uCloudCover > 0.02) {
          vec2 planeUv = dir.xz / (h + 0.20) * 1.15 + uWindOffset;
          float n1 = fbm(planeUv);
          float n2 = fbm(planeUv * 2.3 - uWindOffset * 0.6 + vec2(3.7, 9.2));
          float density = n1 * 0.72 + n2 * 0.28;
          float threshold = mix(0.76, 0.26, uCloudCover);
          float soft = mix(0.16, 0.30, uCloudCover);
          float mask = smoothstep(threshold, threshold + soft, density);
          float horizonFade = smoothstep(0.015, 0.16, h);
          cloudAlpha = mask * horizonFade * smoothstep(0.02, 0.18, uCloudCover);

          // 云顶亮面、云底阴影、逆光银边与云内闪电映亮
          float shade = smoothstep(0.32, 0.78, n1 * 0.8 + (1.0 - n2) * 0.2);
          vec3 cloudCol = mix(uCloudShadow, uCloudColor, shade);
          float silverLining = pow(sunDot, 10.0) * (1.0 - mask * 0.45) * uCelestialGlow * 0.42;
          cloudCol += uCelestialColor * silverLining;
          cloudCol += vec3(0.68, 0.80, 1.0) * uLightning * (0.35 + 0.65 * (1.0 - shade));
          sky = mix(sky, cloudCol, clamp(cloudAlpha * 0.92, 0.0, 0.96));
        }

        // 暴雨闪电瞬间整体提亮远空
        sky += vec3(0.45, 0.58, 0.78) * uLightning * 0.32 * smoothstep(-0.1, 0.5, h);

        gl_FragColor = vec4(sky, 1.0);
      }
    `,
  });

  const mesh = new T.Mesh(new T.SphereGeometry(1, 32, 20), material);
  mesh.name = "气象特效 · 动态天空穹顶";
  mesh.frustumCulled = false;
  mesh.renderOrder = -1000;
  mesh.userData.weatherIgnore = true;
  return { mesh, uniforms };
}

// ---------------------------------------------------------------------------
// 2. GPU 世界空间环绕降水系统（雨丝 / 雪花 / 沙尘与轻雾）
// ---------------------------------------------------------------------------

function createRainStreaks() {
  const count = quality.level === "low" ? 500 : quality.level === "medium" ? 1150 : 1900;
  const positions = new Float32Array(count * 2 * 3);
  const ends = new Float32Array(count * 2);
  const seeds = new Float32Array(count * 2);
  const rand = seededRandom(40219);

  for (let i = 0; i < count; i++) {
    const x = rand();
    const y = rand();
    const z = rand();
    const s = 0.78 + rand() * 0.55;
    for (let v = 0; v < 2; v++) {
      const idx = i * 2 + v;
      positions[idx * 3] = x;
      positions[idx * 3 + 1] = y;
      positions[idx * 3 + 2] = z;
      ends[idx] = v;
      seeds[idx] = s;
    }
  }

  const geom = new T.BufferGeometry();
  geom.setAttribute("position", new T.BufferAttribute(positions, 3));
  geom.setAttribute("aEnd", new T.BufferAttribute(ends, 1));
  geom.setAttribute("aSpeed", new T.BufferAttribute(seeds, 1));

  const uniforms = {
    uCenter: { value: new T.Vector3() },
    uBox: { value: new T.Vector3(48, 28, 48) },
    uWind: { value: new T.Vector2(1.4, 0.8) },
    uTime: { value: 0 },
    uFallSpeed: { value: 19.5 },
    uStreakLen: { value: 0.78 },
    uOpacity: { value: 0 },
    uColor: { value: new T.Color("#d0e0ee") },
  };

  const mat = new T.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    vertexShader: /* glsl */ `
      attribute float aEnd;
      attribute float aSpeed;
      uniform vec3 uCenter;
      uniform vec3 uBox;
      uniform vec2 uWind;
      uniform float uTime;
      uniform float uFallSpeed;
      uniform float uStreakLen;
      varying float vEnd;
      varying float vFade;
      void main() {
        vec3 vel = vec3(uWind.x, -uFallSpeed * aSpeed, uWind.y);
        vec3 base = position * uBox + vel * uTime;
        vec3 wrapped = mod(base - uCenter, uBox) - 0.5 * uBox + uCenter;
        vec3 dir = normalize(vel);
        vec3 pos = wrapped - dir * (aEnd * uStreakLen * aSpeed);
        vEnd = aEnd;
        vec4 mv = modelViewMatrix * vec4(pos, 1.0);
        float dist = length(mv.xyz);
        vFade = smoothstep(26.0, 6.0, dist) * smoothstep(0.6, 2.0, dist);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uOpacity;
      varying float vEnd;
      varying float vFade;
      void main() {
        float alpha = (1.0 - vEnd * 0.72) * vFade * uOpacity;
        if (alpha < 0.01) discard;
        gl_FragColor = vec4(uColor, alpha);
      }
    `,
  });

  const lines = new T.LineSegments(geom, mat);
  lines.name = "气象特效 · 雨丝";
  lines.frustumCulled = false;
  lines.renderOrder = 6;
  lines.visible = false;
  lines.userData.weatherIgnore = true;
  return { lines, uniforms };
}

function createSnowFlakes() {
  const count = quality.level === "low" ? 450 : quality.level === "medium" ? 1050 : 1750;
  const positions = new Float32Array(count * 3);
  const meta = new Float32Array(count * 3); // (fallScale, size, phase)
  const rand = seededRandom(73913);

  for (let i = 0; i < count; i++) {
    positions[i * 3] = rand();
    positions[i * 3 + 1] = rand();
    positions[i * 3 + 2] = rand();
    meta[i * 3] = 0.65 + rand() * 0.75;
    meta[i * 3 + 1] = 0.55 + rand() * 1.15;
    meta[i * 3 + 2] = rand() * Math.PI * 2;
  }

  const geom = new T.BufferGeometry();
  geom.setAttribute("position", new T.BufferAttribute(positions, 3));
  geom.setAttribute("aMeta", new T.BufferAttribute(meta, 3));

  const uniforms = {
    uCenter: { value: new T.Vector3() },
    uBox: { value: new T.Vector3(52, 26, 52) },
    uWind: { value: new T.Vector2(0.8, 0.5) },
    uTime: { value: 0 },
    uOpacity: { value: 0 },
    uPixelRatio: { value: typeof devicePixelRatio === "number" ? Math.min(devicePixelRatio, 2) : 1 },
  };

  const mat = new T.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    vertexShader: /* glsl */ `
      attribute vec3 aMeta;
      uniform vec3 uCenter;
      uniform vec3 uBox;
      uniform vec2 uWind;
      uniform float uTime;
      uniform float uPixelRatio;
      varying float vFade;
      void main() {
        float phase = aMeta.z;
        float swayX = sin(uTime * (0.9 + aMeta.x * 0.7) + phase) * 0.95;
        float swayZ = cos(uTime * (0.75 + aMeta.x * 0.6) + phase * 1.3) * 0.95;
        vec3 vel = vec3(uWind.x * 0.55, -1.75 * aMeta.x, uWind.y * 0.55);
        vec3 base = position * uBox + vel * uTime + vec3(swayX, 0.0, swayZ);
        vec3 wrapped = mod(base - uCenter, uBox) - 0.5 * uBox + uCenter;
        vec4 mv = modelViewMatrix * vec4(wrapped, 1.0);
        float dist = max(1.2, -mv.z);
        vFade = smoothstep(28.0, 5.0, dist) * smoothstep(0.7, 2.2, dist);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = clamp(aMeta.y * uPixelRatio * (34.0 / dist), 1.8, 13.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uOpacity;
      varying float vFade;
      void main() {
        vec2 p = gl_PointCoord - 0.5;
        float r = length(p) * 2.0;
        if (r > 1.0) discard;
        float soft = pow(1.0 - r, 1.75);
        float alpha = soft * vFade * uOpacity;
        if (alpha < 0.01) discard;
        gl_FragColor = vec4(0.95, 0.97, 1.0, alpha);
      }
    `,
  });

  const points = new T.Points(geom, mat);
  points.name = "气象特效 · 飘雪";
  points.frustumCulled = false;
  points.renderOrder = 6;
  points.visible = false;
  points.userData.weatherIgnore = true;
  return { points, uniforms };
}

function createAirborneWisps() {
  const count = quality.level === "low" ? 90 : quality.level === "medium" ? 180 : 300;
  const positions = new Float32Array(count * 3);
  const meta = new Float32Array(count * 3); // (speedScale, size, phase)
  const rand = seededRandom(92017);

  for (let i = 0; i < count; i++) {
    positions[i * 3] = rand();
    positions[i * 3 + 1] = rand();
    positions[i * 3 + 2] = rand();
    meta[i * 3] = 0.6 + rand() * 0.9;
    meta[i * 3 + 1] = 0.7 + rand() * 1.4;
    meta[i * 3 + 2] = rand() * Math.PI * 2;
  }

  const geom = new T.BufferGeometry();
  geom.setAttribute("position", new T.BufferAttribute(positions, 3));
  geom.setAttribute("aMeta", new T.BufferAttribute(meta, 3));

  const uniforms = {
    uCenter: { value: new T.Vector3() },
    uBox: { value: new T.Vector3(64, 18, 64) },
    uWind: { value: new T.Vector2(3.5, 1.5) },
    uTime: { value: 0 },
    uOpacity: { value: 0 },
    uSizeScale: { value: 1.0 },
    uColor: { value: new T.Color("#d9ba89") },
    uPixelRatio: { value: typeof devicePixelRatio === "number" ? Math.min(devicePixelRatio, 2) : 1 },
  };

  const mat = new T.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    vertexShader: /* glsl */ `
      attribute vec3 aMeta;
      uniform vec3 uCenter;
      uniform vec3 uBox;
      uniform vec2 uWind;
      uniform float uTime;
      uniform float uSizeScale;
      uniform float uPixelRatio;
      varying float vFade;
      void main() {
        vec3 vel = vec3(uWind.x * aMeta.x, -0.18 * aMeta.x, uWind.y * aMeta.x);
        float bob = sin(uTime * 0.65 + aMeta.z) * 0.6;
        vec3 base = position * uBox + vel * uTime + vec3(0.0, bob, 0.0);
        vec3 wrapped = mod(base - uCenter, uBox) - 0.5 * uBox + uCenter;
        vec4 mv = modelViewMatrix * vec4(wrapped, 1.0);
        float dist = max(2.0, -mv.z);
        vFade = smoothstep(36.0, 8.0, dist) * smoothstep(2.0, 5.0, dist);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = clamp(aMeta.y * uSizeScale * uPixelRatio * (56.0 / dist), 2.5, 42.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uOpacity;
      varying float vFade;
      void main() {
        vec2 p = gl_PointCoord - 0.5;
        float r = length(p) * 2.0;
        if (r > 1.0) discard;
        float soft = pow(1.0 - r, 2.2);
        float alpha = soft * vFade * uOpacity;
        if (alpha < 0.008) discard;
        gl_FragColor = vec4(uColor, alpha);
      }
    `,
  });

  const points = new T.Points(geom, mat);
  points.name = "气象特效 · 沙尘轻雾微粒";
  points.frustumCulled = false;
  points.renderOrder = 6;
  points.visible = false;
  points.userData.weatherIgnore = true;
  return { points, uniforms };
}

// ---------------------------------------------------------------------------
// 3. 雷暴远处折线闪电
// ---------------------------------------------------------------------------

function createLightningBolt() {
  const segCount = 24;
  const positions = new Float32Array(segCount * 2 * 3);
  const geom = new T.BufferGeometry();
  geom.setAttribute("position", new T.BufferAttribute(positions, 3));
  const mat = new T.LineBasicMaterial({
    color: "#e6f2ff",
    transparent: true,
    opacity: 0.95,
    fog: false,
    depthWrite: false,
  });
  const bolt = new T.LineSegments(geom, mat);
  bolt.name = "气象特效 · 闪电";
  bolt.frustumCulled = false;
  bolt.renderOrder = 7;
  bolt.visible = false;
  bolt.userData.weatherIgnore = true;

  function regenerate(originX: number, originZ: number, rand: () => number) {
    const angle = rand() * Math.PI * 2;
    const dist = 240 + rand() * 210;
    let cx = originX + Math.cos(angle) * dist;
    let cz = originZ + Math.sin(angle) * dist;
    let cy = 225 + rand() * 55;
    const mainSteps = 16;
    const stepY = cy / mainSteps;
    let cursor = 0;

    const putSeg = (ax: number, ay: number, az: number, bx: number, by: number, bz: number) => {
      if (cursor >= segCount) return;
      const o = cursor * 6;
      positions[o] = ax;
      positions[o + 1] = ay;
      positions[o + 2] = az;
      positions[o + 3] = bx;
      positions[o + 4] = by;
      positions[o + 5] = bz;
      cursor++;
    };

    let branchA: [number, number, number] | null = null;
    let branchB: [number, number, number] | null = null;
    for (let i = 0; i < mainSteps; i++) {
      const nx = cx + (rand() - 0.5) * 26;
      const nz = cz + (rand() - 0.5) * 26;
      const ny = cy - stepY;
      putSeg(cx, cy, cz, nx, ny, nz);
      if (i === 5) branchA = [nx, ny, nz];
      if (i === 9) branchB = [nx, ny, nz];
      cx = nx;
      cy = ny;
      cz = nz;
    }
    for (const start of [branchA, branchB]) {
      if (!start) continue;
      let [bx, by, bz] = start;
      const dirX = (rand() - 0.5) * 32;
      const dirZ = (rand() - 0.5) * 32;
      for (let k = 0; k < 4; k++) {
        const nx = bx + dirX * 0.45 + (rand() - 0.5) * 14;
        const ny = by - 14 - rand() * 9;
        const nz = bz + dirZ * 0.45 + (rand() - 0.5) * 14;
        putSeg(bx, by, bz, nx, ny, nz);
        bx = nx;
        by = ny;
        bz = nz;
      }
    }
    (geom.getAttribute("position") as T.BufferAttribute).needsUpdate = true;
  }

  return { bolt, mat, regenerate };
}

// ---------------------------------------------------------------------------
// 4. 夜晚 / 晨昏 / 雷暴校园路灯暖光光晕（单次 draw call）
// ---------------------------------------------------------------------------

function createStreetlampHalos(roads: readonly RoadLike[]) {
  const coords: number[] = [];
  const used = new Set<string>();
  const maxLamps = quality.level === "low" ? 110 : 240;

  for (const r of roads) {
    if (coords.length / 3 >= maxLamps) break;
    if (r.kind !== "street" && r.width < 5.5) continue;
    let progress = 0;
    let next = 18;
    for (let i = 1; i < r.points.length && coords.length / 3 < maxLamps; i++) {
      const [ax, az] = r.points[i - 1]!;
      const [bx, bz] = r.points[i]!;
      const dx = bx - ax;
      const dz = bz - az;
      const len = Math.hypot(dx, dz);
      if (len < 1) continue;
      while (next < progress + len && coords.length / 3 < maxLamps) {
        const t = (next - progress) / len;
        const side = Math.floor(next / 29) % 2 ? 1 : -1;
        const off = r.width * 0.5 + 0.72;
        const x = ax + dx * t - (dz / len) * off * side;
        const z = az + dz * t + (dx / len) * off * side;
        next += 32;
        const key = `${Math.round(x / 12)},${Math.round(z / 12)}`;
        if (used.has(key)) continue;
        used.add(key);
        coords.push(x, 6.0, z);
      }
      progress += len;
    }
  }

  const geom = new T.BufferGeometry();
  geom.setAttribute("position", new T.Float32BufferAttribute(coords, 3));

  const uniforms = {
    uOpacity: { value: 0 },
    uPixelRatio: { value: typeof devicePixelRatio === "number" ? Math.min(devicePixelRatio, 2) : 1 },
  };
  const mat = new T.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader: /* glsl */ `
      uniform float uPixelRatio;
      varying float vDistFade;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        float dist = max(2.5, -mv.z);
        vDistFade = smoothstep(260.0, 35.0, dist);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = clamp(uPixelRatio * (420.0 / dist), 4.0, 56.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uOpacity;
      varying float vDistFade;
      void main() {
        vec2 p = gl_PointCoord - 0.5;
        float r = length(p) * 2.0;
        if (r > 1.0) discard;
        float core = exp(-r * r * 14.0);
        float halo = pow(1.0 - r, 2.6) * 0.55;
        float alpha = (core + halo) * vDistFade * uOpacity;
        if (alpha < 0.008) discard;
        vec3 col = mix(vec3(1.0, 0.72, 0.34), vec3(1.0, 0.94, 0.76), core);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });

  const points = new T.Points(geom, mat);
  points.name = "气象特效 · 校园路灯光晕";
  points.frustumCulled = false;
  points.renderOrder = 5;
  points.visible = false;
  points.userData.weatherIgnore = true;
  return { points, uniforms };
}

// ---------------------------------------------------------------------------
// 5. 统一天气场景控制器（插值、光照、雾效、天空、粒子、积雪与轨迹）
// ---------------------------------------------------------------------------

interface BlendedWeatherState {
  skyTop: T.Color;
  skyMid: T.Color;
  skyHorizon: T.Color;
  skyBottom: T.Color;
  mapSky: T.Color;
  fogColor: T.Color;
  fogDensity: number;
  fogIsoDensity: number;
  fogFlightDensity: number;
  sunColor: T.Color;
  sunIntensity: number;
  hemiSky: T.Color;
  hemiGround: T.Color;
  hemiIntensity: number;
  exposure: number;
  cloudCover: number;
  cloudColor: T.Color;
  cloudShadowColor: T.Color;
  celestialColor: T.Color;
  celestialGlow: number;
  starOpacity: number;
  surfaceTint: T.Vector3;
  surfaceSaturation: number;
  snowAmount: number;
  wetness: number;
  dustAmount: number;
  nightGlow: number;
  rainIntensity: number;
  snowIntensity: number;
  dustParticleIntensity: number;
  mistIntensity: number;
  lightningRate: number;
  windStrength: number;
}

function makeBlendedFromSpec(spec: WeatherVisualSpec): BlendedWeatherState {
  return {
    skyTop: new T.Color(spec.skyTop),
    skyMid: new T.Color(spec.skyMid),
    skyHorizon: new T.Color(spec.skyHorizon),
    skyBottom: new T.Color(spec.skyBottom),
    mapSky: new T.Color(spec.mapSky),
    fogColor: new T.Color(spec.fogColor),
    fogDensity: spec.fogDensity,
    fogIsoDensity: spec.fogIsoDensity,
    fogFlightDensity: spec.fogFlightDensity,
    sunColor: new T.Color(spec.sunColor),
    sunIntensity: spec.sunIntensity,
    hemiSky: new T.Color(spec.hemiSky),
    hemiGround: new T.Color(spec.hemiGround),
    hemiIntensity: spec.hemiIntensity,
    exposure: spec.exposure,
    cloudCover: spec.cloudCover,
    cloudColor: new T.Color(spec.cloudColor),
    cloudShadowColor: new T.Color(spec.cloudShadowColor),
    celestialColor: new T.Color(spec.celestialColor),
    celestialGlow: spec.celestialGlow,
    starOpacity: spec.starOpacity,
    surfaceTint: new T.Vector3(...spec.surfaceTint),
    surfaceSaturation: spec.surfaceSaturation,
    snowAmount: spec.snowAmount,
    wetness: spec.wetness,
    dustAmount: spec.dustAmount,
    nightGlow: spec.nightGlow,
    rainIntensity: spec.rainIntensity,
    snowIntensity: spec.snowIntensity,
    dustParticleIntensity: spec.dustParticleIntensity,
    mistIntensity: spec.mistIntensity,
    lightningRate: spec.lightningRate,
    windStrength: spec.windStrength,
  };
}

function copySpecIntoBlended(dst: BlendedWeatherState, spec: WeatherVisualSpec): void {
  dst.skyTop.set(spec.skyTop);
  dst.skyMid.set(spec.skyMid);
  dst.skyHorizon.set(spec.skyHorizon);
  dst.skyBottom.set(spec.skyBottom);
  dst.mapSky.set(spec.mapSky);
  dst.fogColor.set(spec.fogColor);
  dst.fogDensity = spec.fogDensity;
  dst.fogIsoDensity = spec.fogIsoDensity;
  dst.fogFlightDensity = spec.fogFlightDensity;
  dst.sunColor.set(spec.sunColor);
  dst.sunIntensity = spec.sunIntensity;
  dst.hemiSky.set(spec.hemiSky);
  dst.hemiGround.set(spec.hemiGround);
  dst.hemiIntensity = spec.hemiIntensity;
  dst.exposure = spec.exposure;
  dst.cloudCover = spec.cloudCover;
  dst.cloudColor.set(spec.cloudColor);
  dst.cloudShadowColor.set(spec.cloudShadowColor);
  dst.celestialColor.set(spec.celestialColor);
  dst.celestialGlow = spec.celestialGlow;
  dst.starOpacity = spec.starOpacity;
  dst.surfaceTint.set(...spec.surfaceTint);
  dst.surfaceSaturation = spec.surfaceSaturation;
  dst.snowAmount = spec.snowAmount;
  dst.wetness = spec.wetness;
  dst.dustAmount = spec.dustAmount;
  dst.nightGlow = spec.nightGlow;
  dst.rainIntensity = spec.rainIntensity;
  dst.snowIntensity = spec.snowIntensity;
  dst.dustParticleIntensity = spec.dustParticleIntensity;
  dst.mistIntensity = spec.mistIntensity;
  dst.lightningRate = spec.lightningRate;
  dst.windStrength = spec.windStrength;
}

function lerpBlended(cur: BlendedWeatherState, target: BlendedWeatherState, alpha: number): boolean {
  const num = (a: number, b: number) => a + (b - a) * alpha;
  cur.skyTop.lerp(target.skyTop, alpha);
  cur.skyMid.lerp(target.skyMid, alpha);
  cur.skyHorizon.lerp(target.skyHorizon, alpha);
  cur.skyBottom.lerp(target.skyBottom, alpha);
  cur.mapSky.lerp(target.mapSky, alpha);
  cur.fogColor.lerp(target.fogColor, alpha);
  cur.fogDensity = num(cur.fogDensity, target.fogDensity);
  cur.fogIsoDensity = num(cur.fogIsoDensity, target.fogIsoDensity);
  cur.fogFlightDensity = num(cur.fogFlightDensity, target.fogFlightDensity);
  cur.sunColor.lerp(target.sunColor, alpha);
  cur.sunIntensity = num(cur.sunIntensity, target.sunIntensity);
  cur.hemiSky.lerp(target.hemiSky, alpha);
  cur.hemiGround.lerp(target.hemiGround, alpha);
  cur.hemiIntensity = num(cur.hemiIntensity, target.hemiIntensity);
  cur.exposure = num(cur.exposure, target.exposure);
  cur.cloudCover = num(cur.cloudCover, target.cloudCover);
  cur.cloudColor.lerp(target.cloudColor, alpha);
  cur.cloudShadowColor.lerp(target.cloudShadowColor, alpha);
  cur.celestialColor.lerp(target.celestialColor, alpha);
  cur.celestialGlow = num(cur.celestialGlow, target.celestialGlow);
  cur.starOpacity = num(cur.starOpacity, target.starOpacity);
  cur.surfaceTint.lerp(target.surfaceTint, alpha);
  cur.surfaceSaturation = num(cur.surfaceSaturation, target.surfaceSaturation);
  cur.snowAmount = num(cur.snowAmount, target.snowAmount);
  cur.wetness = num(cur.wetness, target.wetness);
  cur.dustAmount = num(cur.dustAmount, target.dustAmount);
  cur.nightGlow = num(cur.nightGlow, target.nightGlow);
  cur.rainIntensity = num(cur.rainIntensity, target.rainIntensity);
  cur.snowIntensity = num(cur.snowIntensity, target.snowIntensity);
  cur.dustParticleIntensity = num(cur.dustParticleIntensity, target.dustParticleIntensity);
  cur.mistIntensity = num(cur.mistIntensity, target.mistIntensity);
  cur.lightningRate = num(cur.lightningRate, target.lightningRate);
  cur.windStrength = num(cur.windStrength, target.windStrength);

  const delta =
    Math.abs(cur.snowAmount - target.snowAmount) +
    Math.abs(cur.wetness - target.wetness) +
    Math.abs(cur.dustAmount - target.dustAmount) +
    Math.abs(cur.nightGlow - target.nightGlow) +
    Math.abs(cur.cloudCover - target.cloudCover) +
    Math.abs(cur.sunIntensity - target.sunIntensity) +
    Math.abs(cur.rainIntensity - target.rainIntensity) +
    Math.abs(cur.snowIntensity - target.snowIntensity) +
    Math.abs(cur.fogDensity - target.fogDensity) * 100;
  return delta > 0.004;
}

export interface WeatherSystemOptions {
  scene: T.Scene;
  renderer: T.WebGLRenderer;
  sun: T.DirectionalLight;
  hemi: T.HemisphereLight;
  defaultSunOffset: readonly [number, number, number];
  roads: readonly RoadLike[];
  buildings: readonly BuildingLike[];
  excludedRoots?: Iterable<T.Object3D>;
  onNeedsRender?: () => void;
}

export interface WalkWeatherFrame {
  camera: T.Camera;
  iso: boolean;
  flight: boolean;
  agl: number;
  indoors: boolean;
  player: MoverSample | null;
  lightLevels?: [number, number];
}

export interface WeatherSystem {
  readonly surfaceUniforms: WeatherSurfaceUniforms;
  readonly patchedMaterialCount: number;
  readonly snowdriftCount: number;
  readonly sunOffset: [number, number, number];
  setState(state: WeatherControllerState, immediate?: boolean): void;
  applyWalkFrame(frame: WalkWeatherFrame): boolean;
  applyOverviewFrame(): boolean;
  beginReferenceRender(): () => void;
  getSnapshot(): {
    weather: WeatherId;
    timeOfDay: TimeOfDay;
    snowAmount: number;
    wetness: number;
    dustAmount: number;
    nightGlow: number;
    lightning: number;
    snowdrifts: number;
    patchedMaterials: number;
  };
}

export function createWeatherSystem(options: WeatherSystemOptions): WeatherSystem {
  const { scene, renderer, sun, hemi, defaultSunOffset, roads, buildings, onNeedsRender } = options;

  const surfaceUniforms = createWeatherSurfaceUniforms();
  const root = new T.Group();
  root.name = "气象特效 · 总容器";
  root.userData.weatherIgnore = true;
  scene.add(root);

  const skyDome = createSkyDome();
  const rain = createRainStreaks();
  const snow = createSnowFlakes();
  const wisps = createAirborneWisps();
  const lightning = createLightningBolt();
  const snowdrifts = buildCampusSnowdrifts(roads, buildings);
  const groundFx = createGroundInteractionSystem();
  const streetlamps = createStreetlampHalos(roads);

  root.add(
    skyDome.mesh,
    rain.lines,
    snow.points,
    wisps.points,
    lightning.bolt,
    snowdrifts.group,
    groundFx.group,
    streetlamps.points,
  );

  // 为场景中所有室外受光材质挂载共享天气着色器（跳过自身特效容器与室内对象）。
  const excluded = [root, ...(options.excludedRoots ?? [])];
  const patchedMaterialCount = attachWeatherSurfaceShaders(scene, surfaceUniforms, excluded);

  let activeWeather: WeatherId = "clear";
  let activeTimeOfDay: TimeOfDay = "day";
  let currentSpec = resolveWeatherVisual(activeWeather, activeTimeOfDay);
  const current = makeBlendedFromSpec(currentSpec);
  const target = makeBlendedFromSpec(currentSpec);

  const currentSunOffset: [number, number, number] = [
    defaultSunOffset[0],
    defaultSunOffset[1],
    defaultSunOffset[2],
  ];
  const targetSunOffset: [number, number, number] = [
    defaultSunOffset[0],
    defaultSunOffset[1],
    defaultSunOffset[2],
  ];

  // 风向与风速（默认为北京典型西北风 320°）
  let windDirRad = (320 * Math.PI) / 180;
  let windSpeedKmh = 10;
  const windOffset = new T.Vector2(0, 0);

  const weatherFog = new T.FogExp2(current.fogColor, current.fogDensity);
  const sunDirVec = new T.Vector3();

  // 雷暴闪电状态
  const stormRand = seededRandom(314159);
  let lastPerfMs = typeof performance !== "undefined" ? performance.now() : 0;
  let elapsedSec = 0;
  let nextLightningAt = 3.2;
  let lightningStart = -10;
  let lightningFlash = 0;
  let isTransitioning = false;
  let sunMovedEnough = false;

  function syncSurfaceUniforms(flashBoost: number) {
    surfaceUniforms.uWeatherSnow.value = current.snowAmount;
    surfaceUniforms.uWeatherWet.value = current.wetness;
    surfaceUniforms.uWeatherDust.value = current.dustAmount;
    surfaceUniforms.uWeatherNight.value = current.nightGlow;
    surfaceUniforms.uWeatherSat.value = current.surfaceSaturation;
    surfaceUniforms.uWeatherTint.value.copy(current.surfaceTint);
    surfaceUniforms.uWeatherSkyReflect.value.copy(current.skyHorizon).lerp(current.skyMid, 0.35);
    surfaceUniforms.uWeatherTime.value = elapsedSec;
    surfaceUniforms.uWeatherLightning.value = flashBoost;
    surfaceUniforms.uWeatherRainRate.value = current.rainIntensity;
  }

  function stepClockAndTransition(): number {
    const nowMs = typeof performance !== "undefined" ? performance.now() : lastPerfMs + 16.6;
    const dt = Math.min(0.08, Math.max(0.001, (nowMs - lastPerfMs) / 1000));
    lastPerfMs = nowMs;
    elapsedSec += dt;

    const blendAlpha = 1 - Math.exp(-dt * 2.8);
    isTransitioning = lerpBlended(current, target, blendAlpha);

    let sunDelta = 0;
    for (let i = 0; i < 3; i++) {
      const next = currentSunOffset[i]! + (targetSunOffset[i]! - currentSunOffset[i]!) * blendAlpha;
      sunDelta += Math.abs(next - targetSunOffset[i]!);
      currentSunOffset[i] = next;
    }
    sunMovedEnough = sunDelta > 1.5;

    // 风速向量（气象来向转为吹去方向：从北吹向南为 +Z，从西吹向东为 +X）
    const speedFactor = (0.6 + windSpeedKmh / 24) * (0.45 + current.windStrength * 1.4);
    const blowX = -Math.sin(windDirRad) * speedFactor;
    const blowZ = Math.cos(windDirRad) * speedFactor;
    windOffset.x += blowX * dt * 0.018;
    windOffset.y += blowZ * dt * 0.018;

    // 雷暴双脉冲闪电包络
    if (current.lightningRate > 0.2) {
      if (elapsedSec >= nextLightningAt) {
        lightningStart = elapsedSec;
        nextLightningAt = elapsedSec + 3.8 + stormRand() * 5.8;
        lightning.regenerate(
          rain.uniforms.uCenter.value.x || 650,
          rain.uniforms.uCenter.value.z || 450,
          stormRand,
        );
      }
      const age = elapsedSec - lightningStart;
      if (age >= 0 && age < 0.42) {
        const pulse1 = Math.exp(-Math.pow((age - 0.04) / 0.045, 2));
        const pulse2 = Math.exp(-Math.pow((age - 0.19) / 0.06, 2)) * 0.78;
        lightningFlash = Math.min(1, (pulse1 + pulse2) * current.lightningRate);
      } else {
        lightningFlash = 0;
      }
    } else {
      lightningFlash = 0;
    }

    return dt;
  }

  function applyLights(flashBoost: number, overrideLevels?: [number, number]) {
    sun.color.copy(current.sunColor);
    if (flashBoost > 0.05) {
      sun.color.lerp(new T.Color("#dbeeff"), flashBoost * 0.65);
    }
    hemi.color.copy(current.hemiSky);
    hemi.groundColor.copy(current.hemiGround);
    if (overrideLevels) {
      [hemi.intensity, sun.intensity] = overrideLevels;
    } else {
      hemi.intensity = current.hemiIntensity + flashBoost * 0.95;
      sun.intensity = current.sunIntensity + flashBoost * 1.85;
    }
    renderer.toneMappingExposure = current.exposure + flashBoost * 0.12;
  }

  syncSurfaceUniforms(0);

  return {
    surfaceUniforms,
    patchedMaterialCount,
    snowdriftCount: snowdrifts.count,
    get sunOffset() {
      return currentSunOffset;
    },
    setState(state: WeatherControllerState, immediate = false) {
      activeWeather = state.weather;
      activeTimeOfDay = state.timeOfDay;
      currentSpec = resolveWeatherVisual(activeWeather, activeTimeOfDay);
      copySpecIntoBlended(target, currentSpec);

      const live = state.live;
      if (live) {
        windDirRad = (live.windDirection * Math.PI) / 180;
        windSpeedKmh = live.windSpeed;
        // 实时北京天气为多云/晴朗时，微调云量使其更贴合当前真实云量观测值
        if (state.mode === "live" && (activeWeather === "clear" || activeWeather === "cloudy")) {
          const observedCloud = T.MathUtils.clamp(live.cloudCover / 100, 0.05, 0.78);
          target.cloudCover = T.MathUtils.lerp(target.cloudCover, observedCloud, 0.65);
        }
      }

      // 实时时段采用北京真实太阳方位；手动白昼采用经典好看的校园采光角度
      const nextSun =
        state.timeMode === "auto"
          ? sunOffsetFromAngles(state.solarElevation, state.solarAzimuth, state.timeOfDay, defaultSunOffset)
          : state.timeOfDay === "day"
            ? [defaultSunOffset[0], defaultSunOffset[1], defaultSunOffset[2]] as [number, number, number]
            : sunOffsetFromAngles(
                state.timeOfDay === "dusk" ? 0.25 : -0.4,
                state.timeOfDay === "dusk" ? 4.42 : 2.35,
                state.timeOfDay,
                defaultSunOffset,
              );

      targetSunOffset[0] = nextSun[0];
      targetSunOffset[1] = nextSun[1];
      targetSunOffset[2] = nextSun[2];

      if (immediate) {
        copySpecIntoBlended(current, currentSpec);
        currentSunOffset[0] = targetSunOffset[0];
        currentSunOffset[1] = targetSunOffset[1];
        currentSunOffset[2] = targetSunOffset[2];
        syncSurfaceUniforms(0);
        snowdrifts.setAmount(current.snowAmount);
      } else {
        isTransitioning = true;
      }
      if (currentSpec.snowAmount < 0.05 && current.snowAmount < 0.1) {
        groundFx.clear();
      }
      onNeedsRender?.();
    },

    applyWalkFrame({ camera, iso, flight, agl, indoors, player, lightLevels }) {
      const dt = stepClockAndTransition();
      const flash = indoors ? 0 : lightningFlash;

      syncSurfaceUniforms(flash);
      applyLights(flash, lightLevels);

      // 天空穹顶与背景
      skyDome.mesh.visible = !iso;
      if (iso) {
        scene.background = current.mapSky;
      } else {
        scene.background = current.skyHorizon;
        sunDirVec.set(currentSunOffset[0], currentSunOffset[1], currentSunOffset[2]).normalize();
        skyDome.uniforms.uSkyTop.value.copy(current.skyTop);
        skyDome.uniforms.uSkyMid.value.copy(current.skyMid);
        skyDome.uniforms.uSkyHorizon.value.copy(current.skyHorizon);
        skyDome.uniforms.uSkyBottom.value.copy(current.skyBottom);
        skyDome.uniforms.uCloudColor.value.copy(current.cloudColor);
        skyDome.uniforms.uCloudShadow.value.copy(current.cloudShadowColor);
        skyDome.uniforms.uCelestialColor.value.copy(current.celestialColor);
        skyDome.uniforms.uSunDir.value.copy(sunDirVec);
        skyDome.uniforms.uCloudCover.value = current.cloudCover;
        skyDome.uniforms.uCelestialGlow.value = current.celestialGlow;
        skyDome.uniforms.uStarOpacity.value = current.starOpacity;
        skyDome.uniforms.uLightning.value = flash;
        skyDome.uniforms.uTime.value = elapsedSec;
        skyDome.uniforms.uWindOffset.value.copy(windOffset);
      }

      // 动态大气雾（高空飞行自动稀薄，室内不出现浓雾遮挡）
      weatherFog.color.copy(current.fogColor);
      if (flash > 0.05) {
        weatherFog.color.lerp(new T.Color("#b4cbe2"), flash * 0.42);
      }
      if (indoors) {
        weatherFog.density = Math.min(0.0008, current.fogDensity * 0.25);
      } else if (flight && !iso) {
        const highAlt = T.MathUtils.clamp(agl / 55, 0, 1);
        weatherFog.density = T.MathUtils.lerp(current.fogDensity, current.fogFlightDensity, highAlt);
      } else if (iso) {
        weatherFog.density = current.fogIsoDensity;
      } else {
        weatherFog.density = current.fogDensity;
      }
      scene.fog = weatherFog;

      // 物理 3D 积雪堆
      snowdrifts.setAmount(current.snowAmount);

      // 路灯光晕（夜晚/晨昏/暴雨点亮）
      const lampStrength = T.MathUtils.clamp((current.nightGlow - 0.12) * 1.15, 0, 1);
      streetlamps.points.visible = lampStrength > 0.02 && !indoors;
      streetlamps.uniforms.uOpacity.value = lampStrength * 0.82;

      // 降水粒子与风场（室内时自动隐藏，防止雨水雪花穿过屋顶落进房间）
      const camPos = camera.position;
      const windMag = (1.1 + windSpeedKmh / 14) * (0.45 + current.windStrength * 1.35);
      const windX = -Math.sin(windDirRad) * windMag;
      const windZ = Math.cos(windDirRad) * windMag;

      const showRain = !indoors && current.rainIntensity > 0.03;
      rain.lines.visible = showRain;
      if (showRain) {
        rain.uniforms.uCenter.value.set(camPos.x, Math.max(camPos.y, 10), camPos.z);
        rain.uniforms.uWind.value.set(windX * 1.4, windZ * 1.4);
        rain.uniforms.uTime.value = elapsedSec;
        rain.uniforms.uFallSpeed.value = 17.5 + current.rainIntensity * 9.5;
        rain.uniforms.uStreakLen.value = 0.62 + current.rainIntensity * 0.52;
        rain.uniforms.uOpacity.value = T.MathUtils.clamp(current.rainIntensity * 0.54 + flash * 0.22, 0, 0.72);
        rain.uniforms.uColor.value
          .set(activeTimeOfDay === "night" ? "#9cb6d0" : "#d4e3f0")
          .lerp(new T.Color("#f2f8ff"), flash * 0.7);
      }

      const showSnow = !indoors && current.snowIntensity > 0.03;
      snow.points.visible = showSnow;
      if (showSnow) {
        snow.uniforms.uCenter.value.set(camPos.x, Math.max(camPos.y, 9), camPos.z);
        snow.uniforms.uWind.value.set(windX, windZ);
        snow.uniforms.uTime.value = elapsedSec;
        snow.uniforms.uOpacity.value = T.MathUtils.clamp(current.snowIntensity * 0.92, 0, 0.95);
      }

      const wispAmount = Math.max(current.dustParticleIntensity, current.mistIntensity * 0.55);
      const showWisps = !indoors && wispAmount > 0.08;
      wisps.points.visible = showWisps;
      if (showWisps) {
        const dusty = current.dustParticleIntensity >= current.mistIntensity * 0.55;
        wisps.uniforms.uCenter.value.set(camPos.x, Math.max(camPos.y, 6), camPos.z);
        wisps.uniforms.uWind.value.set(
          windX * (dusty ? 2.6 : 0.45),
          windZ * (dusty ? 2.6 : 0.45),
        );
        wisps.uniforms.uTime.value = elapsedSec;
        wisps.uniforms.uSizeScale.value = dusty ? 0.95 : 2.3;
        wisps.uniforms.uOpacity.value = dusty
          ? current.dustParticleIntensity * 0.36
          : current.mistIntensity * 0.16;
        wisps.uniforms.uColor.value.copy(dusty ? current.fogColor : current.skyHorizon);
      }

      // 远处闪电折线仅在闪光峰值短暂显现
      lightning.bolt.visible = !indoors && !iso && flash > 0.38;
      if (lightning.bolt.visible) {
        lightning.mat.opacity = Math.min(1, flash * 1.15);
      }

      // 脚印、车辙与雨天水花
      const fxActive = groundFx.update(
        elapsedSec,
        dt,
        current.snowAmount,
        current.wetness,
        current.rainIntensity,
        windX,
        windZ,
        camPos.x,
        camPos.z,
        player,
      );

      // 有动态天气粒子、云移/过渡、雷暴、或水花飞沫时持续保持流畅帧率
      return (
        isTransitioning ||
        sunMovedEnough ||
        showRain ||
        showSnow ||
        showWisps ||
        fxActive ||
        current.lightningRate > 0.05 ||
        (!iso && current.cloudCover > 0.18) ||
        (!iso && current.starOpacity > 0.1)
      );
    },

    applyOverviewFrame() {
      stepClockAndTransition();
      syncSurfaceUniforms(0);
      applyLights(0);
      skyDome.mesh.visible = false;
      rain.lines.visible = false;
      snow.points.visible = false;
      wisps.points.visible = false;
      lightning.bolt.visible = false;
      streetlamps.points.visible = false;
      snowdrifts.setAmount(current.snowAmount);
      scene.background = current.mapSky;
      scene.fog = null;
      return isTransitioning || sunMovedEnough;
    },

    beginReferenceRender() {
      // 逐栋实景对照截图（renderReference）使用纯净标准参考光照，彻底隔离天气着色与特效。
      const savedRootVisible = root.visible;
      const savedSnow = surfaceUniforms.uWeatherSnow.value;
      const savedWet = surfaceUniforms.uWeatherWet.value;
      const savedDust = surfaceUniforms.uWeatherDust.value;
      const savedNight = surfaceUniforms.uWeatherNight.value;
      const savedSat = surfaceUniforms.uWeatherSat.value;
      const savedTint = surfaceUniforms.uWeatherTint.value.clone();
      const savedLightning = surfaceUniforms.uWeatherLightning.value;
      const savedRainRate = surfaceUniforms.uWeatherRainRate.value;
      const savedExposure = renderer.toneMappingExposure;
      const savedSunColor = sun.color.clone();

      root.visible = false;
      surfaceUniforms.uWeatherSnow.value = 0;
      surfaceUniforms.uWeatherWet.value = 0;
      surfaceUniforms.uWeatherDust.value = 0;
      surfaceUniforms.uWeatherNight.value = 0;
      surfaceUniforms.uWeatherSat.value = 1;
      surfaceUniforms.uWeatherTint.value.set(1, 1, 1);
      surfaceUniforms.uWeatherLightning.value = 0;
      surfaceUniforms.uWeatherRainRate.value = 0;
      renderer.toneMappingExposure = 1.03;
      sun.color.set("#fff1d6");

      return () => {
        root.visible = savedRootVisible;
        surfaceUniforms.uWeatherSnow.value = savedSnow;
        surfaceUniforms.uWeatherWet.value = savedWet;
        surfaceUniforms.uWeatherDust.value = savedDust;
        surfaceUniforms.uWeatherNight.value = savedNight;
        surfaceUniforms.uWeatherSat.value = savedSat;
        surfaceUniforms.uWeatherTint.value.copy(savedTint);
        surfaceUniforms.uWeatherLightning.value = savedLightning;
        surfaceUniforms.uWeatherRainRate.value = savedRainRate;
        renderer.toneMappingExposure = savedExposure;
        sun.color.copy(savedSunColor);
      };
    },

    getSnapshot() {
      return {
        weather: activeWeather,
        timeOfDay: activeTimeOfDay,
        snowAmount: Number(current.snowAmount.toFixed(3)),
        wetness: Number(current.wetness.toFixed(3)),
        dustAmount: Number(current.dustAmount.toFixed(3)),
        nightGlow: Number(current.nightGlow.toFixed(3)),
        lightning: Number(lightningFlash.toFixed(3)),
        snowdrifts: snowdrifts.count,
        patchedMaterials: patchedMaterialCount,
      };
    },
  };
}

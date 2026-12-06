/**
 * 室外细节特效模块：
 * 1. 校园建筑屋顶檐口、建筑墙脚与道路两旁的 3D 积雪堆（按真实路网与建筑轮廓程序化生成，兼容学院路与沙河）；
 * 2. 下雪时的实时行进印记：步行左右脚印、滑板/平衡车双轮辙、自行车/电动车/滑板车轮胎辙、飞机滑行起落架辙，随时间被新雪缓掩；
 * 3. 下雨时的细节水花：环境雨滴落地涟漪与微小水冠 + 人行走/跳跃/骑车时的交互水圈与抛物线溅水飞沫（雪天则切换为扬雪飞沫）。
 */

import * as T from "three";
import { quality } from "../core/quality.ts";
import { chunkInstancedMesh } from "../campus/engine/instancing.js";

export interface RoadLike {
  points: readonly (readonly [number, number])[];
  width: number;
  kind?: string;
}

export interface BuildingLike {
  id?: string;
  points: readonly (readonly [number, number])[];
  height: number;
  kind?: string;
}

export interface SnowdriftPlacement {
  x: number;
  y: number;
  z: number;
  sx: number;
  sy: number;
  sz: number;
  yaw: number;
  kind: "roadside" | "building-base" | "roof";
}

function seededRandom(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function pointInPolygon(x: number, z: number, ring: readonly (readonly [number, number])[]): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i]![0], zi = ring[i]![1];
    const xj = ring[j]![0], zj = ring[j]![1];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) {
      inside = !inside;
    }
  }
  return inside;
}

function pointToSegmentDistSq(
  px: number,
  pz: number,
  ax: number,
  az: number,
  bx: number,
  bz: number,
): number {
  const dx = bx - ax;
  const dz = bz - az;
  const lenSq = dx * dx + dz * dz;
  if (lenSq < 1e-6) return (px - ax) * (px - ax) + (pz - az) * (pz - az);
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / lenSq));
  const cx = ax + dx * t;
  const cz = az + dz * t;
  return (px - cx) * (px - cx) + (pz - cz) * (pz - cz);
}

interface RoadSegment {
  ax: number;
  az: number;
  bx: number;
  bz: number;
  halfWidth: number;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

interface BuildingBox {
  ring: readonly (readonly [number, number])[];
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

/**
 * 纯几何算法：根据当前校区的道路与建筑轮廓生成路边积雪堆、建筑墙脚积雪和屋顶檐口积雪位置。
 * 严格避开车行道中央、路口与建筑实体内部，同时便于单元测试校验。
 */
export function planCampusSnowdrifts(
  roads: readonly RoadLike[],
  buildings: readonly BuildingLike[],
  options?: { maxCount?: number; seed?: number },
): SnowdriftPlacement[] {
  const maxCount = options?.maxCount ?? 1500;
  const rand = seededRandom(options?.seed ?? 20261206);
  const placements: SnowdriftPlacement[] = [];

  const streetSegments: RoadSegment[] = [];
  for (const r of roads) {
    if (r.kind === "path" && r.width < 3) continue;
    const halfWidth = r.width * 0.5;
    for (let i = 1; i < r.points.length; i++) {
      const [ax, az] = r.points[i - 1]!;
      const [bx, bz] = r.points[i]!;
      if (Math.hypot(bx - ax, bz - az) < 1.5) continue;
      streetSegments.push({
        ax,
        az,
        bx,
        bz,
        halfWidth,
        minX: Math.min(ax, bx) - halfWidth - 2.5,
        maxX: Math.max(ax, bx) + halfWidth + 2.5,
        minZ: Math.min(az, bz) - halfWidth - 2.5,
        maxZ: Math.max(az, bz) + halfWidth + 2.5,
      });
    }
  }

  const buildingBoxes: BuildingBox[] = [];
  for (const b of buildings) {
    if (!b.points || b.points.length < 3) continue;
    let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
    for (const [x, z] of b.points) {
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (z < minZ) minZ = z;
      if (z > maxZ) maxZ = z;
    }
    buildingBoxes.push({ ring: b.points, minX, maxX, minZ, maxZ });
  }

  function insideAnyBuilding(x: number, z: number): boolean {
    for (const box of buildingBoxes) {
      if (x < box.minX || x > box.maxX || z < box.minZ || z > box.maxZ) continue;
      if (pointInPolygon(x, z, box.ring)) return true;
    }
    return false;
  }

  function overlapsAnyCarriageway(x: number, z: number, margin = 0.2): boolean {
    for (const seg of streetSegments) {
      if (x < seg.minX || x > seg.maxX || z < seg.minZ || z > seg.maxZ) continue;
      const limit = seg.halfWidth + margin;
      if (pointToSegmentDistSq(x, z, seg.ax, seg.az, seg.bx, seg.bz) < limit * limit) {
        return true;
      }
    }
    return false;
  }

  const usedCells = new Set<string>();
  const tryCell = (x: number, z: number, cellSize: number): boolean => {
    const key = `${Math.floor(x / cellSize)},${Math.floor(z / cellSize)}`;
    if (usedCells.has(key)) return false;
    usedCells.add(key);
    return true;
  };

  const roadsideBudget = Math.floor(maxCount * 0.50);
  const baseBudget = Math.floor(maxCount * 0.24);

  // 1. 路边积雪堆：沿主路和支路两侧路缘外侧生成长条形柔和雪垄，留出路口与车行道。
  for (const r of roads) {
    if (placements.length >= roadsideBudget) break;
    if (r.kind === "path" && r.width < 3.2) continue;
    for (let i = 1; i < r.points.length && placements.length < roadsideBudget; i++) {
      const [ax, az] = r.points[i - 1]!;
      const [bx, bz] = r.points[i]!;
      const dx = bx - ax;
      const dz = bz - az;
      const len = Math.hypot(dx, dz);
      if (len < 10) continue;
      const nx = dx / len;
      const nz = dz / len;
      const yaw = Math.atan2(dx, dz);
      for (let d = 5.5; d < len - 5.5 && placements.length < roadsideBudget; d += 7.5 + rand() * 5.5) {
        for (const side of [-1, 1]) {
          if (rand() > 0.62) continue;
          const offset = r.width * 0.5 + 0.55 + rand() * 0.65;
          const x = ax + nx * d - nz * offset * side;
          const z = az + nz * d + nx * offset * side;
          if (overlapsAnyCarriageway(x, z, 0.12)) continue;
          if (insideAnyBuilding(x, z)) continue;
          if (!tryCell(x, z, 3.8)) continue;
          placements.push({
            x,
            y: 0,
            z,
            sx: 0.92 + rand() * 0.68,
            sy: 0.28 + rand() * 0.28,
            sz: 2.2 + rand() * 2.5,
            yaw: yaw + (rand() - 0.5) * 0.16,
            kind: "roadside",
          });
        }
      }
    }
  }

  // 2. 建筑墙脚与转角积雪：顺着建筑外墙底部外侧堆积，跳过靠近主路的门前通道。
  const baseTarget = placements.length + baseBudget;
  for (const b of buildings) {
    if (placements.length >= baseTarget) break;
    const pts = b.points;
    if (!pts || pts.length < 3 || b.height < 4) continue;
    // 判断多边形绕序以确定外法线方向
    let area2 = 0;
    for (let i = 0; i < pts.length; i++) {
      const [x1, z1] = pts[i]!;
      const [x2, z2] = pts[(i + 1) % pts.length]!;
      area2 += x1 * z2 - x2 * z1;
    }
    const winding = area2 >= 0 ? 1 : -1;
    for (let i = 0; i < pts.length && placements.length < baseTarget; i++) {
      const [ax, az] = pts[i]!;
      const [bx, bz] = pts[(i + 1) % pts.length]!;
      const dx = bx - ax;
      const dz = bz - az;
      const len = Math.hypot(dx, dz);
      if (len < 7) continue;
      // 指向建筑外侧的单位法线
      const outX = (dz / len) * winding;
      const outZ = (-dx / len) * winding;
      const yaw = Math.atan2(dx, dz);
      for (let d = 2.6; d < len - 2.6 && placements.length < baseTarget; d += 9.5 + rand() * 6.5) {
        if (rand() > 0.55) continue;
        const x = ax + (dx * d) / len + outX * 0.58;
        const z = az + (dz * d) / len + outZ * 0.58;
        if (insideAnyBuilding(x, z)) continue;
        if (overlapsAnyCarriageway(x, z, 0.85)) continue;
        if (!tryCell(x, z, 4.2)) continue;
        placements.push({
          x,
          y: 0,
          z,
          sx: 0.84 + rand() * 0.58,
          sy: 0.30 + rand() * 0.30,
          sz: 2.1 + rand() * 2.6,
          yaw,
          kind: "building-base",
        });
      }
    }
  }

  // 3. 建筑屋顶檐口积雪：在平屋顶周圈铺出风吹起伏的积雪脊，远观和俯瞰都极具雪后层次。
  for (const b of buildings) {
    if (placements.length >= maxCount) break;
    const pts = b.points;
    if (!pts || pts.length < 3 || b.height < 5) continue;
    let area2 = 0;
    for (let i = 0; i < pts.length; i++) {
      const [x1, z1] = pts[i]!;
      const [x2, z2] = pts[(i + 1) % pts.length]!;
      area2 += x1 * z2 - x2 * z1;
    }
    const winding = area2 >= 0 ? 1 : -1;
    for (let i = 0; i < pts.length && placements.length < maxCount; i++) {
      const [ax, az] = pts[i]!;
      const [bx, bz] = pts[(i + 1) % pts.length]!;
      const dx = bx - ax;
      const dz = bz - az;
      const len = Math.hypot(dx, dz);
      if (len < 10) continue;
      // 指向屋顶内侧 1.1m，避免雪堆悬空到墙外
      const inX = -(dz / len) * winding;
      const inZ = (dx / len) * winding;
      const yaw = Math.atan2(dx, dz);
      const step = Math.max(11, len / 4);
      for (let d = 3.5; d < len - 3.5 && placements.length < maxCount; d += step) {
        if (rand() > 0.68) continue;
        const x = ax + (dx * d) / len + inX * 1.15;
        const z = az + (dz * d) / len + inZ * 1.15;
        if (!pointInPolygon(x, z, pts)) continue;
        placements.push({
          x,
          y: b.height + 0.04,
          z,
          sx: 1.05 + rand() * 0.75,
          sy: 0.28 + rand() * 0.24,
          sz: 2.6 + rand() * 3.2,
          yaw,
          kind: "roof",
        });
      }
    }
  }

  return placements;
}

function createSnowMoundGeometry(): T.BufferGeometry {
  const geom = new T.IcosahedronGeometry(1, 1);
  const pos = geom.getAttribute("position");
  const colors = new Float32Array(pos.count * 3);
  const topColor = new T.Color("#f5f9fe");
  const midColor = new T.Color("#e4eef7");
  const lowColor = new T.Color("#c6d7e8");
  const tmp = new T.Color();

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);
    // 把下半球压平贴地，上半球形成蓬松柔缓的积雪枕状剖面
    if (y < 0) {
      y *= 0.14;
    } else {
      const jitter = Math.sin(x * 4.3 + z * 3.7) * 0.08;
      y = Math.pow(y, 0.78) * (1.0 + jitter);
    }
    pos.setXYZ(i, x, y, z);
    const t = T.MathUtils.clamp((y + 0.15) / 1.15, 0, 1);
    if (t < 0.45) tmp.copy(lowColor).lerp(midColor, t / 0.45);
    else tmp.copy(midColor).lerp(topColor, (t - 0.45) / 0.55);
    colors[i * 3] = tmp.r;
    colors[i * 3 + 1] = tmp.g;
    colors[i * 3 + 2] = tmp.b;
  }
  geom.setAttribute("color", new T.BufferAttribute(colors, 3));
  geom.computeVertexNormals();
  return geom;
}

export interface SnowdriftController {
  group: T.Group;
  count: number;
  setAmount(amount: number): void;
}

export function buildCampusSnowdrifts(
  roads: readonly RoadLike[],
  buildings: readonly BuildingLike[],
): SnowdriftController {
  const maxCount = quality.level === "low" ? 480 : quality.level === "medium" ? 950 : 1450;
  const placements = planCampusSnowdrifts(roads, buildings, { maxCount });
  const group = new T.Group();
  group.name = "气象特效 · 校园积雪堆";
  group.userData.weatherIgnore = true;

  if (!placements.length) {
    group.visible = false;
    return { group, count: 0, setAmount() {} };
  }

  const geometry = createSnowMoundGeometry();
  const material = new T.MeshLambertMaterial({
    color: 0xffffff,
    vertexColors: true,
  });
  const mesh = new T.InstancedMesh(geometry, material, placements.length);
  mesh.name = "气象特效 · 积雪实例";
  mesh.userData.weatherIgnore = true;
  mesh.receiveShadow = true;
  mesh.castShadow = false;

  const dummy = new T.Object3D();
  const shade = new T.Color();
  for (let i = 0; i < placements.length; i++) {
    const p = placements[i]!;
    dummy.position.set(p.x, p.y, p.z);
    dummy.rotation.set(0, p.yaw, 0);
    dummy.scale.set(p.sx, p.sy, p.sz);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
    const v = 0.94 + ((i * 37) % 13) * 0.005;
    shade.setRGB(v * 0.98, v * 0.99, v);
    mesh.setColorAt(i, shade);
  }
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;

  group.add(mesh);
  // 按 160m 分块以启用视锥剔除，保持低 draw call。
  chunkInstancedMesh(mesh, 160);
  group.visible = false;

  let currentScale = 0;
  return {
    group,
    count: placements.length,
    setAmount(amount: number) {
      const visible = amount > 0.08;
      group.visible = visible;
      if (!visible) return;
      const s = T.MathUtils.clamp((amount - 0.08) / 0.85, 0.05, 1);
      if (Math.abs(s - currentScale) > 0.01) {
        currentScale = s;
        // 仅在积雪过渡阶段平缓缩放高度（屋顶积雪整体略抬起时视觉自然）
        group.scale.y = s;
      }
    },
  };
}

// ---------------------------------------------------------------------------
// 2. 雪地脚印 & 车轮印记系统（2×2 贴花图集，单次 draw call，新雪渐隐）
// ---------------------------------------------------------------------------

function createTrackAtlasTexture(): T.CanvasTexture {
  const size = 256;
  const half = size / 2;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  ctx.clearRect(0, 0, size, size);

  function drawBoot(ox: number, oy: number, mirror: boolean) {
    ctx.save();
    ctx.translate(ox + half / 2, oy + half / 2);
    if (mirror) ctx.scale(-1, 1);

    // 外圈被踩起的亮白雪缘
    ctx.fillStyle = "rgba(255, 255, 255, 0.65)";
    ctx.beginPath();
    ctx.ellipse(2, -16, 20, 29, 0.08, 0, Math.PI * 2);
    ctx.ellipse(-2, 27, 15, 19, -0.05, 0, Math.PI * 2);
    ctx.fill();

    // 压实下陷的冰蓝灰鞋印（前掌 + 后跟）
    const grad = ctx.createRadialGradient(0, -14, 3, 0, -14, 24);
    grad.addColorStop(0, "rgba(104, 126, 150, 0.88)");
    grad.addColorStop(0.75, "rgba(130, 150, 172, 0.72)");
    grad.addColorStop(1, "rgba(170, 188, 206, 0.12)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(2, -16, 15.5, 24, 0.08, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "rgba(108, 130, 154, 0.85)";
    ctx.beginPath();
    ctx.ellipse(-2, 27, 11.5, 14.5, -0.05, 0, Math.PI * 2);
    ctx.fill();

    // 细微鞋底防滑纹
    ctx.strokeStyle = "rgba(74, 94, 116, 0.45)";
    ctx.lineWidth = 2.4;
    for (let y = -32; y <= -2; y += 7.5) {
      ctx.beginPath();
      ctx.moveTo(-9, y);
      ctx.lineTo(11, y + 1.5);
      ctx.stroke();
    }
    for (let y = 20; y <= 34; y += 6.5) {
      ctx.beginPath();
      ctx.moveTo(-9, y);
      ctx.lineTo(6, y);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Tile (0, 0): 左脚印；Tile (1, 0): 右脚印
  drawBoot(0, 0, false);
  drawBoot(half, 0, true);

  // Tile (0, 1): 车轮胎辙压痕（两侧白雪脊 + 中央人字胎纹槽）
  ctx.save();
  ctx.translate(half / 2, half + half / 2);
  const edgeGrad = ctx.createLinearGradient(-34, 0, 34, 0);
  edgeGrad.addColorStop(0, "rgba(255,255,255,0)");
  edgeGrad.addColorStop(0.18, "rgba(255,255,255,0.68)");
  edgeGrad.addColorStop(0.32, "rgba(108,128,152,0.88)");
  edgeGrad.addColorStop(0.5, "rgba(92,112,136,0.92)");
  edgeGrad.addColorStop(0.68, "rgba(108,128,152,0.88)");
  edgeGrad.addColorStop(0.82, "rgba(255,255,255,0.68)");
  edgeGrad.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = edgeGrad;
  ctx.fillRect(-34, -half / 2 + 2, 68, half - 4);
  // 人字形胎面花纹
  ctx.strokeStyle = "rgba(68, 86, 108, 0.55)";
  ctx.lineWidth = 3;
  for (let y = -half / 2 + 8; y < half / 2 - 4; y += 13) {
    ctx.beginPath();
    ctx.moveTo(-14, y + 4);
    ctx.lineTo(0, y - 3);
    ctx.lineTo(14, y + 4);
    ctx.stroke();
  }
  ctx.restore();

  // Tile (1, 1): 落地/制动擦痕
  ctx.save();
  ctx.translate(half + half / 2, half + half / 2);
  const scuff = ctx.createRadialGradient(0, 0, 6, 0, 0, 44);
  scuff.addColorStop(0, "rgba(96, 118, 144, 0.80)");
  scuff.addColorStop(0.65, "rgba(136, 158, 180, 0.45)");
  scuff.addColorStop(0.85, "rgba(255, 255, 255, 0.45)");
  scuff.addColorStop(1, "rgba(255, 255, 255, 0)");
  ctx.fillStyle = scuff;
  ctx.beginPath();
  ctx.ellipse(0, 0, 38, 46, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export interface MoverSample {
  x: number;
  y: number;
  groundY: number;
  z: number;
  yaw: number;
  speed: number;
  rideMode: string;
  airborne: boolean;
  indoors: boolean;
}

export interface GroundInteractionSystem {
  group: T.Group;
  update(
    nowSec: number,
    dt: number,
    snowAmount: number,
    wetness: number,
    rainIntensity: number,
    windX: number,
    windZ: number,
    cameraX: number,
    cameraZ: number,
    player: MoverSample | null,
  ): boolean;
  clear(): void;
}

export function createGroundInteractionSystem(): GroundInteractionSystem {
  const group = new T.Group();
  group.name = "气象特效 · 地面轨迹与水花";
  group.userData.weatherIgnore = true;

  // ---- A. 雪地脚印 & 车辙 InstancedMesh ----
  const maxTracks = quality.level === "low" ? 180 : quality.level === "medium" ? 320 : 480;
  const trackAtlas = createTrackAtlasTexture();
  const trackGeom = new T.PlaneGeometry(1, 1);
  trackGeom.rotateX(-Math.PI / 2);
  const tileMeta = new Float32Array(maxTracks * 4); // (tileU, tileV, birthTime, lifetime)
  const tileAttr = new T.InstancedBufferAttribute(tileMeta, 4);
  tileAttr.setUsage(T.DynamicDrawUsage);
  trackGeom.setAttribute("aTrackMeta", tileAttr);

  const trackUniforms = {
    uMap: { value: trackAtlas },
    uTime: { value: 0 },
    uSnowAlpha: { value: 0 },
  };
  const trackMat = new T.ShaderMaterial({
    uniforms: trackUniforms,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -4,
    polygonOffsetUnits: -4,
    vertexShader: /* glsl */ `
      attribute vec4 aTrackMeta;
      varying vec2 vUv;
      varying float vFade;
      uniform float uTime;
      void main() {
        float age = uTime - aTrackMeta.z;
        float life = max(0.001, aTrackMeta.w);
        float alive = step(0.0, age) * (1.0 - smoothstep(life * 0.55, life, age));
        vFade = alive * step(0.001, aTrackMeta.w);
        vUv = vec2(aTrackMeta.x + uv.x * 0.5, aTrackMeta.y + uv.y * 0.5);
        vec4 mvPosition = modelViewMatrix * instanceMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uMap;
      uniform float uSnowAlpha;
      varying vec2 vUv;
      varying float vFade;
      void main() {
        if (vFade < 0.01 || uSnowAlpha < 0.01) discard;
        vec4 tex = texture2D(uMap, vUv);
        float alpha = tex.a * vFade * uSnowAlpha;
        if (alpha < 0.015) discard;
        gl_FragColor = vec4(tex.rgb, alpha);
      }
    `,
  });

  const trackMesh = new T.InstancedMesh(trackGeom, trackMat, maxTracks);
  trackMesh.frustumCulled = false;
  trackMesh.renderOrder = 3;
  trackMesh.userData.weatherIgnore = true;
  const zeroMat = new T.Matrix4().makeScale(0, 0, 0);
  for (let i = 0; i < maxTracks; i++) trackMesh.setMatrixAt(i, zeroMat);
  trackMesh.instanceMatrix.needsUpdate = true;
  group.add(trackMesh);

  let trackCursor = 0;
  let activeTracks = 0;
  const trackDummy = new T.Object3D();

  function stampTrack(
    x: number,
    y: number,
    z: number,
    yaw: number,
    width: number,
    length: number,
    tileCol: number,
    tileRow: number,
    nowSec: number,
    lifetime = 52,
  ) {
    const i = trackCursor;
    trackCursor = (trackCursor + 1) % maxTracks;
    activeTracks = Math.min(maxTracks, activeTracks + 1);
    trackDummy.position.set(x, y + 0.028, z);
    trackDummy.rotation.set(0, yaw, 0);
    trackDummy.scale.set(width, 1, length);
    trackDummy.updateMatrix();
    trackMesh.setMatrixAt(i, trackDummy.matrix);
    trackMesh.instanceMatrix.needsUpdate = true;

    // PlaneGeometry UV y=0 在底、y=1 在顶；Canvas y=0 在顶，需要翻转行索引。
    tileMeta[i * 4] = tileCol * 0.5;
    tileMeta[i * 4 + 1] = (1 - tileRow) * 0.5;
    tileMeta[i * 4 + 2] = nowSec;
    tileMeta[i * 4 + 3] = lifetime;
    tileAttr.needsUpdate = true;
  }

  // ---- B. 交互踩水/车轮水花涟漪环 InstancedMesh ----
  const maxRipples = quality.level === "low" ? 48 : 96;
  const rippleGeom = new T.PlaneGeometry(1, 1);
  rippleGeom.rotateX(-Math.PI / 2);
  const rippleMeta = new Float32Array(maxRipples * 4); // (birthTime, duration, maxRadius, intensity)
  const rippleAttr = new T.InstancedBufferAttribute(rippleMeta, 4);
  rippleAttr.setUsage(T.DynamicDrawUsage);
  rippleGeom.setAttribute("aRipple", rippleAttr);

  const rippleUniforms = {
    uTime: { value: 0 },
    uOpacity: { value: 0 },
  };
  const rippleMat = new T.ShaderMaterial({
    uniforms: rippleUniforms,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -4,
    polygonOffsetUnits: -4,
    vertexShader: /* glsl */ `
      attribute vec4 aRipple;
      varying vec2 vLocal;
      varying float vProgress;
      varying float vIntensity;
      uniform float uTime;
      void main() {
        float age = uTime - aRipple.x;
        float dur = max(0.001, aRipple.y);
        vProgress = clamp(age / dur, 0.0, 1.5);
        vIntensity = aRipple.w * step(0.0, age) * step(vProgress, 1.0);
        vLocal = position.xz * 2.0;
        float scale = mix(0.22, aRipple.z, vProgress);
        vec3 scaled = vec3(position.x * scale, 0.0, position.z * scale);
        gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(scaled, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uOpacity;
      varying vec2 vLocal;
      varying float vProgress;
      varying float vIntensity;
      void main() {
        if (vIntensity < 0.01 || uOpacity < 0.01) discard;
        float r = length(vLocal);
        if (r > 1.0) discard;
        float ring1 = exp(-pow((r - 0.82) * 11.0, 2.0));
        float ring2 = exp(-pow((r - 0.54) * 13.0, 2.0)) * 0.55;
        float fade = (1.0 - vProgress) * smoothstep(0.0, 0.08, vProgress);
        float alpha = (ring1 + ring2) * fade * vIntensity * uOpacity;
        if (alpha < 0.01) discard;
        gl_FragColor = vec4(0.84, 0.92, 0.98, alpha);
      }
    `,
  });

  const rippleMesh = new T.InstancedMesh(rippleGeom, rippleMat, maxRipples);
  rippleMesh.frustumCulled = false;
  rippleMesh.renderOrder = 4;
  rippleMesh.userData.weatherIgnore = true;
  for (let i = 0; i < maxRipples; i++) rippleMesh.setMatrixAt(i, zeroMat);
  rippleMesh.instanceMatrix.needsUpdate = true;
  group.add(rippleMesh);

  let rippleCursor = 0;
  let lastRippleTime = -10;
  const rippleDummy = new T.Object3D();

  function spawnRipple(x: number, y: number, z: number, nowSec: number, maxRadius = 1.05, intensity = 0.85, duration = 0.72) {
    const i = rippleCursor;
    rippleCursor = (rippleCursor + 1) % maxRipples;
    lastRippleTime = nowSec;
    rippleDummy.position.set(x, y + 0.032, z);
    rippleDummy.rotation.set(0, 0, 0);
    rippleDummy.scale.set(1, 1, 1);
    rippleDummy.updateMatrix();
    rippleMesh.setMatrixAt(i, rippleDummy.matrix);
    rippleMesh.instanceMatrix.needsUpdate = true;
    rippleMeta[i * 4] = nowSec;
    rippleMeta[i * 4 + 1] = duration;
    rippleMeta[i * 4 + 2] = maxRadius;
    rippleMeta[i * 4 + 3] = intensity;
    rippleAttr.needsUpdate = true;
  }

  // ---- C. 3D 抛物线溅水飞沫 / 扬雪颗粒池（Points，GPU 物理轨迹） ----
  const maxDrops = quality.level === "low" ? 90 : 240;
  const dropGeom = new T.BufferGeometry();
  const dropOrigins = new Float32Array(maxDrops * 3);
  const dropVels = new Float32Array(maxDrops * 3);
  const dropMeta = new Float32Array(maxDrops * 4); // (birth, life, size, isSnow)
  dropGeom.setAttribute("position", new T.BufferAttribute(dropOrigins, 3));
  dropGeom.setAttribute("aVel", new T.BufferAttribute(dropVels, 3));
  dropGeom.setAttribute("aDropMeta", new T.BufferAttribute(dropMeta, 4));

  const dropUniforms = {
    uTime: { value: 0 },
    uPixelRatio: { value: typeof devicePixelRatio === "number" ? Math.min(devicePixelRatio, 2) : 1 },
  };
  const dropMat = new T.ShaderMaterial({
    uniforms: dropUniforms,
    transparent: true,
    depthWrite: false,
    vertexShader: /* glsl */ `
      attribute vec3 aVel;
      attribute vec4 aDropMeta;
      uniform float uTime;
      uniform float uPixelRatio;
      varying float vAlpha;
      varying float vIsSnow;
      void main() {
        float age = uTime - aDropMeta.x;
        float life = max(0.001, aDropMeta.y);
        float t = age / life;
        if (age < 0.0 || t >= 1.0 || aDropMeta.y <= 0.001) {
          vAlpha = 0.0;
          gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
          gl_PointSize = 0.0;
          return;
        }
        float gravity = mix(8.6, 2.8, aDropMeta.w);
        vec3 pos = position + aVel * age + vec3(0.0, -0.5 * gravity * age * age, 0.0);
        pos.y = max(position.y - 0.02, pos.y);
        vec4 mv = modelViewMatrix * vec4(pos, 1.0);
        gl_Position = projectionMatrix * mv;
        float dist = max(1.2, -mv.z);
        gl_PointSize = clamp(aDropMeta.z * uPixelRatio * (52.0 / dist), 2.0, 16.0);
        vAlpha = (1.0 - t * t) * smoothstep(0.0, 0.08, t);
        vIsSnow = aDropMeta.w;
      }
    `,
    fragmentShader: /* glsl */ `
      varying float vAlpha;
      varying float vIsSnow;
      void main() {
        if (vAlpha < 0.01) discard;
        vec2 d = gl_PointCoord - 0.5;
        float r = length(d) * 2.0;
        if (r > 1.0) discard;
        float soft = pow(1.0 - r, mix(1.4, 2.0, vIsSnow));
        vec3 col = mix(vec3(0.84, 0.92, 0.99), vec3(0.96, 0.98, 1.0), vIsSnow);
        gl_FragColor = vec4(col, soft * vAlpha * mix(0.85, 0.72, vIsSnow));
      }
    `,
  });

  const dropPoints = new T.Points(dropGeom, dropMat);
  dropPoints.frustumCulled = false;
  dropPoints.renderOrder = 5;
  dropPoints.userData.weatherIgnore = true;
  group.add(dropPoints);

  let dropCursor = 0;
  let lastDropTime = -10;
  const sprayRand = seededRandom(88421);

  function spawnSprayBurst(
    x: number,
    y: number,
    z: number,
    backX: number,
    backZ: number,
    speed: number,
    count: number,
    isSnow: boolean,
    nowSec: number,
  ) {
    lastDropTime = nowSec;
    const posAttr = dropGeom.getAttribute("position") as T.BufferAttribute;
    const velAttr = dropGeom.getAttribute("aVel") as T.BufferAttribute;
    const metaAttr = dropGeom.getAttribute("aDropMeta") as T.BufferAttribute;
    for (let k = 0; k < count; k++) {
      const i = dropCursor;
      dropCursor = (dropCursor + 1) % maxDrops;
      const angle = sprayRand() * Math.PI * 2;
      const spread = (0.35 + sprayRand() * 0.95) * (isSnow ? 0.85 : 1.0);
      const kick = Math.min(3.2, speed * 0.34);
      dropOrigins[i * 3] = x + (sprayRand() - 0.5) * 0.16;
      dropOrigins[i * 3 + 1] = y + 0.06;
      dropOrigins[i * 3 + 2] = z + (sprayRand() - 0.5) * 0.16;
      dropVels[i * 3] = Math.cos(angle) * spread + backX * kick;
      dropVels[i * 3 + 1] = (isSnow ? 0.65 : 1.15) + sprayRand() * (isSnow ? 0.85 : 1.45) + kick * 0.32;
      dropVels[i * 3 + 2] = Math.sin(angle) * spread + backZ * kick;
      dropMeta[i * 4] = nowSec;
      dropMeta[i * 4 + 1] = (isSnow ? 0.52 : 0.38) + sprayRand() * 0.24;
      dropMeta[i * 4 + 2] = isSnow ? 0.34 + sprayRand() * 0.30 : 0.22 + sprayRand() * 0.18;
      dropMeta[i * 4 + 3] = isSnow ? 1 : 0;
    }
    posAttr.needsUpdate = true;
    velAttr.needsUpdate = true;
    metaAttr.needsUpdate = true;
  }

  // ---- D. 雨天环境雨滴落地水花（水平扩散水圈 + 弹起微水冠，单次 draw call） ----
  const ambientCount = quality.level === "low" ? 55 : quality.level === "medium" ? 135 : 230;
  // 合并水平水圈面片（vPart=0）与两片交叉竖直弹起水冠（vPart=1），0 额外 draw call
  const ambientGeom = new T.BufferGeometry();
  const s = 0.28;
  const cW = 0.095;
  const cH = 0.15;
  const ambPos = new Float32Array([
    // 水平水圈
    -s, 0, -s, s, 0, -s, s, 0, s,
    -s, 0, -s, s, 0, s, -s, 0, s,
    // 竖直水冠片 A
    -cW, 0, 0, cW, 0, 0, cW, cH, 0,
    -cW, 0, 0, cW, cH, 0, -cW, cH, 0,
    // 竖直水冠片 B
    0, 0, -cW, 0, 0, cW, 0, cH, cW,
    0, 0, -cW, 0, cH, cW, 0, cH, -cW,
  ]);
  const ambUv = new Float32Array([
    -1, -1, 1, -1, 1, 1,
    -1, -1, 1, 1, -1, 1,
    0, 0, 1, 0, 1, 1,
    0, 0, 1, 1, 0, 1,
    0, 0, 1, 0, 1, 1,
    0, 0, 1, 1, 0, 1,
  ]);
  const ambPart = new Float32Array([
    0, 0, 0, 0, 0, 0,
    1, 1, 1, 1, 1, 1,
    1, 1, 1, 1, 1, 1,
  ]);
  ambientGeom.setAttribute("position", new T.BufferAttribute(ambPos, 3));
  ambientGeom.setAttribute("uv", new T.BufferAttribute(ambUv, 2));
  ambientGeom.setAttribute("aPart", new T.BufferAttribute(ambPart, 1));
  const ambientSeeds = new Float32Array(ambientCount * 4); // (ox, oz, phase, rate)
  const ambRand = seededRandom(51937);
  for (let i = 0; i < ambientCount; i++) {
    ambientSeeds[i * 4] = (ambRand() - 0.5) * 34;
    ambientSeeds[i * 4 + 1] = (ambRand() - 0.5) * 34;
    ambientSeeds[i * 4 + 2] = ambRand();
    ambientSeeds[i * 4 + 3] = 1.15 + ambRand() * 1.1;
  }
  ambientGeom.setAttribute("aSplash", new T.InstancedBufferAttribute(ambientSeeds, 4));

  const ambientUniforms = {
    uCenter: { value: new T.Vector3() },
    uTime: { value: 0 },
    uOpacity: { value: 0 },
  };
  const ambientMat = new T.ShaderMaterial({
    uniforms: ambientUniforms,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
    vertexShader: /* glsl */ `
      attribute vec4 aSplash;
      attribute float aPart;
      uniform vec3 uCenter;
      uniform float uTime;
      varying vec2 vUv;
      varying float vCycle;
      varying float vPart;
      void main() {
        float t = uTime * aSplash.w + aSplash.z * 17.0;
        float cycle = fract(t);
        float gen = floor(t);
        vec2 jitter = vec2(
          fract(sin(gen * 12.9898 + aSplash.x) * 43758.5453) - 0.5,
          fract(sin(gen * 78.233 + aSplash.y) * 24634.6345) - 0.5
        ) * 3.8;
        vec2 span = vec2(34.0);
        vec2 worldXZ = mod(aSplash.xy + jitter - uCenter.xz, span) - 0.5 * span + uCenter.xz;
        vec3 localPos = position;
        if (aPart < 0.5) {
          float radius = mix(0.24, 1.42, cycle);
          localPos.xz *= radius;
        } else {
          // 雨滴砸地后前 38% 周期快速向上弹起水冠并回落
          float pop = sin(clamp(cycle / 0.38, 0.0, 1.0) * 3.14159);
          localPos.xz *= mix(0.55, 1.25, clamp(cycle / 0.38, 0.0, 1.0));
          localPos.y *= pop * 1.15;
        }
        vec3 pos = vec3(worldXZ.x + localPos.x, uCenter.y + 0.036 + localPos.y, worldXZ.y + localPos.z);
        vUv = uv;
        vCycle = cycle;
        vPart = aPart;
        gl_Position = projectionMatrix * viewMatrix * vec4(pos, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uOpacity;
      varying vec2 vUv;
      varying float vCycle;
      varying float vPart;
      void main() {
        if (uOpacity < 0.01) discard;
        if (vPart > 0.5) {
          if (vCycle > 0.40) discard;
          float life = 1.0 - smoothstep(0.18, 0.40, vCycle);
          // 两侧向外微张的 V 形小水花冠与中心水柱
          float dx = abs(vUv.x - 0.5) * 2.0;
          float y = vUv.y;
          float sprayLobe = exp(-pow((dx - (0.18 + y * 0.52)) * 5.2, 2.0));
          float centerJet = exp(-dx * dx * 22.0) * (1.0 - y * 0.65);
          float topFade = smoothstep(1.0, 0.35, y) * smoothstep(0.0, 0.14, y);
          float alpha = (sprayLobe * 0.85 + centerJet * 0.7) * topFade * life * uOpacity * 1.25;
          if (alpha < 0.015) discard;
          gl_FragColor = vec4(0.90, 0.96, 1.0, min(0.92, alpha));
          return;
        }
        float r = length(vUv);
        if (r > 1.0) discard;
        float crown = smoothstep(0.30, 0.0, r) * (1.0 - smoothstep(0.05, 0.32, vCycle));
        float ring = exp(-pow((r - 0.80) * 10.5, 2.0)) * (1.0 - vCycle) * smoothstep(0.0, 0.14, vCycle);
        float alpha = (crown * 0.92 + ring * 0.84) * uOpacity;
        if (alpha < 0.015) discard;
        gl_FragColor = vec4(0.86, 0.94, 1.0, alpha);
      }
    `,
  });

  const ambientMesh = new T.InstancedMesh(ambientGeom, ambientMat, ambientCount);
  ambientMesh.frustumCulled = false;
  ambientMesh.renderOrder = 3;
  ambientMesh.userData.weatherIgnore = true;
  const ident = new T.Matrix4();
  for (let i = 0; i < ambientCount; i++) ambientMesh.setMatrixAt(i, ident);
  group.add(ambientMesh);

  // ---- 行走/骑行状态跟踪 ----
  let hasPrev = false;
  let prevX = 0;
  let prevZ = 0;
  let prevAirborne = false;
  let distanceAccum = 0;
  let stepSide = 1;

  return {
    group,
    update(nowSec, _dt, snowAmount, wetness, rainIntensity, _windX, _windZ, cameraX, cameraZ, player) {
      trackUniforms.uTime.value = nowSec;
      trackUniforms.uSnowAlpha.value = T.MathUtils.clamp((snowAmount - 0.15) / 0.65, 0, 0.92);
      trackMesh.visible = activeTracks > 0 && trackUniforms.uSnowAlpha.value > 0.01;

      rippleUniforms.uTime.value = nowSec;
      rippleUniforms.uOpacity.value = T.MathUtils.clamp(wetness * 1.1, 0, 0.95);
      rippleMesh.visible = nowSec - lastRippleTime < 1.2 && rippleUniforms.uOpacity.value > 0.01;

      dropUniforms.uTime.value = nowSec;
      dropPoints.visible = nowSec - lastDropTime < 1.2;

      const playerAgl = player ? Math.max(0, player.y - player.groundY) : 0;
      const showAmbient = rainIntensity > 0.06 && !(player?.indoors) && playerAgl < 18;
      ambientMesh.visible = showAmbient;
      if (showAmbient) {
        ambientUniforms.uCenter.value.set(
          player ? player.x : cameraX,
          player ? player.groundY : 0,
          player ? player.z : cameraZ,
        );
        ambientUniforms.uTime.value = nowSec;
        ambientUniforms.uOpacity.value = T.MathUtils.clamp(rainIntensity * 0.72, 0, 0.78);
      }

      if (player) {
        const onOutdoorGround = !player.indoors && !player.airborne;
        const dx = hasPrev ? player.x - prevX : 0;
        const dz = hasPrev ? player.z - prevZ : 0;
        const stepDist = Math.hypot(dx, dz);

        // 刚落地瞬间：踩出双脚落地雪印 / 大水花！
        if (hasPrev && prevAirborne && !player.airborne && !player.indoors && stepDist < 12) {
          const rightX = Math.cos(player.yaw);
          const rightZ = -Math.sin(player.yaw);
          if (snowAmount > 0.22) {
            stampTrack(player.x - rightX * 0.12, player.y, player.z - rightZ * 0.12, player.yaw, 0.34, 0.44, 1, 1, nowSec);
            stampTrack(player.x + rightX * 0.12, player.y, player.z + rightZ * 0.12, player.yaw, 0.34, 0.44, 1, 1, nowSec);
            spawnSprayBurst(player.x, player.y, player.z, 0, 0, 2.6, 12, true, nowSec);
          }
          if (wetness > 0.25) {
            spawnRipple(player.x, player.y, player.z, nowSec, 1.55, 0.95, 0.85);
            spawnSprayBurst(player.x, player.y, player.z, 0, 0, 3.4, 18, false, nowSec);
          }
        }

        if (onOutdoorGround && hasPrev && stepDist > 0.01 && stepDist < 8) {
          distanceAccum += stepDist;
          const ride = player.rideMode || "walk";
          const isWalk = ride === "walk";
          const stride =
            isWalk
              ? 0.50
              : ride === "plane"
                ? 0.52
                : 0.42;

          if (distanceAccum >= stride) {
            distanceAccum %= stride;
            const travelYaw = Math.atan2(-dx, -dz);
            const heading = stepDist > 0.04 ? travelYaw : player.yaw;
            const rightX = Math.cos(heading);
            const rightZ = -Math.sin(heading);
            const backX = -dx / stepDist;
            const backZ = -dz / stepDist;
            if (isWalk && (snowAmount > 0.22 || wetness > 0.24)) {
              stepSide *= -1;
            }
            const footLat = 0.12 * stepSide;

            // ---- 雪地脚印 / 车辙 ----
            if (snowAmount > 0.22) {
              if (isWalk) {
                stampTrack(
                  player.x + rightX * footLat,
                  player.y,
                  player.z + rightZ * footLat,
                  heading,
                  0.24,
                  0.42,
                  stepSide < 0 ? 0 : 1,
                  0,
                  nowSec,
                  55,
                );
                if (player.speed > 2.4) {
                  spawnSprayBurst(
                    player.x + rightX * footLat,
                    player.y,
                    player.z + rightZ * footLat,
                    backX,
                    backZ,
                    player.speed,
                    4,
                    true,
                    nowSec,
                  );
                }
              } else if (ride === "skateboard") {
                for (const s of [-0.11, 0.11]) {
                  stampTrack(player.x + rightX * s, player.y, player.z + rightZ * s, heading, 0.12, 0.56, 0, 1, nowSec, 60);
                }
                spawnSprayBurst(player.x, player.y, player.z, backX, backZ, player.speed, 4, true, nowSec);
              } else if (ride === "balance") {
                for (const s of [-0.19, 0.19]) {
                  stampTrack(player.x + rightX * s, player.y, player.z + rightZ * s, heading, 0.16, 0.56, 0, 1, nowSec, 60);
                }
                spawnSprayBurst(player.x, player.y, player.z, backX, backZ, player.speed, 4, true, nowSec);
              } else if (ride === "plane") {
                for (const s of [-0.72, 0, 0.72]) {
                  stampTrack(player.x + rightX * s, player.y, player.z + rightZ * s, heading, 0.22, 0.68, 0, 1, nowSec, 65);
                }
                spawnSprayBurst(player.x, player.y, player.z, backX, backZ, player.speed, 6, true, nowSec);
              } else {
                // bike / ebike / scooter 单轨车轮辙
                const tireW = ride === "ebike" ? 0.20 : ride === "bike" ? 0.15 : 0.13;
                stampTrack(player.x, player.y, player.z, heading, tireW, 0.58, 0, 1, nowSec, 60);
                if (player.speed > 2.2) {
                  spawnSprayBurst(player.x + backX * 0.4, player.y, player.z + backZ * 0.4, backX, backZ, player.speed, 5, true, nowSec);
                }
              }
            }

            // ---- 雨天踩水涟漪与车轮溅水 ----
            if (wetness > 0.24) {
              if (isWalk) {
                const fx = player.x + rightX * footLat;
                const fz = player.z + rightZ * footLat;
                spawnRipple(fx, player.y, fz, nowSec, 0.82 + Math.min(0.45, player.speed * 0.08), 0.78, 0.66);
                spawnSprayBurst(fx, player.y, fz, backX, backZ, player.speed, player.speed > 3 ? 7 : 4, false, nowSec);
              } else {
                const splashRadius = ride === "plane" ? 1.5 : 1.05;
                spawnRipple(player.x + backX * 0.3, player.y, player.z + backZ * 0.3, nowSec, splashRadius, 0.85, 0.70);
                spawnSprayBurst(
                  player.x + backX * 0.45,
                  player.y,
                  player.z + backZ * 0.45,
                  backX,
                  backZ,
                  player.speed,
                  Math.min(11, Math.max(4, Math.round(player.speed * 1.1))),
                  false,
                  nowSec,
                );
              }
            }
          }
        } else if (!onOutdoorGround || stepDist >= 8) {
          distanceAccum = 0;
        }

        prevX = player.x;
        prevZ = player.z;
        prevAirborne = player.airborne;
        hasPrev = true;
      }

      return rippleMesh.visible || dropPoints.visible || ambientMesh.visible;
    },
    clear() {
      activeTracks = 0;
      trackCursor = 0;
      tileMeta.fill(0);
      tileAttr.needsUpdate = true;
      for (let i = 0; i < maxTracks; i++) trackMesh.setMatrixAt(i, zeroMat);
      trackMesh.instanceMatrix.needsUpdate = true;
      trackMesh.visible = false;
      rippleMeta.fill(0);
      rippleAttr.needsUpdate = true;
      rippleMesh.visible = false;
      dropMeta.fill(0);
      (dropGeom.getAttribute("aDropMeta") as T.BufferAttribute).needsUpdate = true;
      dropPoints.visible = false;
      hasPrev = false;
    },
  };
}

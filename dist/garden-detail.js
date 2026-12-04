import * as T from "./vendor/three.module.min.js";
import { areas, roads } from "./geography.js";
import { inside } from "./terrain.js";
import { makeNearbyTrees } from "./axis-scene.js";
import { rockerySlabs } from "./garden-rockery.js";

// The shoreline and paths are the surveyed polygons/ways used by the walk
// network. Planting density, seat positions and seasonal colour are illustrative.
// BUAA field photographs: https://zs.buaa.edu.cn/xxzl/xyfc.htm
// Willows, lotus and seats: https://ltx.buaa.edu.cn/info/1049/3992.htm
// Qiushi Square: https://news.buaa.edu.cn/info/1007/48131.htm
// Morning Reading Garden: https://zwb.buaa.edu.cn/info/1309/3502.htm
const park = areas.find((a) => a.name === "绿园").points;
const pond = areas.find((a) => a.id === "r11949167").points;
const square = areas.find((a) => a.name === "求是广场").points;
const readingGarden = areas.find((a) => a.name === "晨读园").points;
const willows = [
  [517, 264],
  [525, 326],
  [537, 346],
  [571, 256],
  [591, 293],
  [574, 355],
  [509, 289],
  [539, 246],
  [592, 316],
];
const squareFrame = (u, v) => [
  630.4 + 101.2 * u + 2.9 * v,
  340.7 - 3.1 * u + 92.7 * v,
];
// The library forecourt and its central approach stay open; two flanking
// planted strips can be seen in overhead imagery and in the square photographs.
const plazaTrees = [];
for (const side of [0.104, 0.842]) {
  for (const v of [0.12, 0.38, 0.53, 0.68, 0.9])
    plazaTrees.push(squareFrame(side, v));
}
const treeLocations = [...willows, ...plazaTrees];
export function replacesGardenTree(x, z) {
  return treeLocations.some(
    (p) => (p[0] - x) ** 2 + (p[1] - z) ** 2 < 4.4 ** 2,
  );
}

function rng(seed) {
  return () =>
    (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
}
function canvasMap(w, h, draw, wrap = false) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  draw(canvas.getContext("2d"), w, h);
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  if (wrap) tex.wrapS = tex.wrapT = T.RepeatWrapping;
  return tex;
}
function tile(warm, isSquare = false) {
  const random = rng(warm ? 553 : 214);
  return canvasMap(
    256,
    256,
    (g, n) => {
      g.fillStyle = warm ? "#875f56" : "#98968d";
      g.fillRect(0, 0, n, n);
      const width = isSquare ? 32 : 64,
        height = isSquare ? 32 : 32;
      for (let y = 0; y < n; y += height)
        for (let x = -width; x < n; x += width) {
          const v = Math.floor(random() * 17),
            dx = isSquare ? 0 : ((y / height) % 2) * width * 0.5;
          g.fillStyle = warm
            ? `rgb(${151 + v},${94 + v},${80 + v})`
            : `rgb(${169 + v},${168 + v},${154 + v})`;
          g.fillRect(x + dx + 0.8, y + 0.7, width - 1.28, height - 1.22);
          g.fillStyle = "rgba(251,244,218,.22)";
          g.fillRect(x + dx + 1, y + 1, width - 2, 0.75);
        }
      if (isSquare) {
        g.fillStyle = "rgba(85,90,92,.42)";
        g.fillRect(0, 0, n, 5);
        g.fillRect(0, 0, 5, n);
        g.fillStyle = "rgba(110,112,109,.22)";
        g.fillRect(0, n / 2, n, 2);
        g.fillRect(n / 2, 0, 2, n);
      }
      for (let i = 0; i < 5700; i++) {
        g.fillStyle = i % 2 ? "rgba(60,60,51,.13)" : "rgba(237,233,208,.30)";
        g.fillRect(random() * n, random() * n, 1, 1);
      }
    },
    true,
  );
}
function meshData() {
  return { p: [], uv: [] };
}
function triangle(buf, a, b, c, y, scale) {
  for (const [x, z] of [a, b, c]) {
    buf.p.push(x, y, z);
    buf.uv.push(x / scale, -z / scale);
  }
}
function surface(buf, ring, y, scale = 3.4) {
  const vectors = ring.map(([x, z]) => new T.Vector2(x, -z));
  for (const ids of T.ShapeUtils.triangulateShape(vectors, []))
    triangle(buf, ...ids.map((i) => ring[i]), y, scale);
}
function geom(buf) {
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(buf.p, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(buf.uv, 2));
  g.computeVertexNormals();
  return g;
}
function addSurface(parent, buf, material) {
  const m = new T.Mesh(geom(buf), material);
  m.receiveShadow = true;
  parent.add(m);
  return m;
}
function distance(p, a, b) {
  const dx = b[0] - a[0],
    dz = b[1] - a[1];
  const t = T.MathUtils.clamp(
    ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / (dx * dx + dz * dz || 1),
    0,
    1,
  );
  return Math.hypot(p[0] - a[0] - dx * t, p[1] - a[1] - dz * t);
}
const segments = [];
for (const r of roads)
  for (let i = 1; i < r.points.length; i++) {
    const a = r.points[i - 1],
      b = r.points[i];
    if (
      Math.max(a[0], b[0]) > 290 &&
      Math.min(a[0], b[0]) < 800 &&
      Math.max(a[1], b[1]) > 198 &&
      Math.min(a[1], b[1]) < 443
    )
      segments.push([a, b, r]);
  }
const clearPath = (p, radius) =>
  !segments.some(([a, b, r]) => distance(p, a, b) < r.width / 2 + radius);
const shoreDistance = (p) =>
  Math.min(...pond.map((a, i) => distance(p, a, pond[(i + 1) % pond.length])));

// Keep a detailed canopy on the far bank, even when it is beyond the walker's
// distance-based foliage pool. Sample only mapped park land clear of footways.
const bankGrove = [];
const groveRandom = rng(37780);
for (let z = 247; z < 363; z += 8.3)
  for (let x = 505; x < 593; x += 8.5) {
    const p = [
      x + (groveRandom() - 0.5) * 3.5,
      z + (groveRandom() - 0.5) * 3.5,
    ];
    if (
      !inside(p, park) ||
      inside(p, pond) ||
      !clearPath(p, 2.5) ||
      treeLocations.some((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < 6.8)
    )
      continue;
    const d = shoreDistance(p);
    if (d > 17 || d < 3.6 || groveRandom() < 0.25) continue;
    bankGrove.push(p);
    treeLocations.push(p);
  }
function surfaces(parent) {
  const plaza = meshData(),
    garden = meshData(),
    red = meshData(),
    rims = meshData(),
    lawn = meshData();
  surface(plaza, square, 0.02, 4.8);
  for (const [u0, u1] of [
    [0.035, 0.225],
    [0.707, 0.95],
  ])
    for (const [v0, v1] of [
      [0.044, 0.16],
      [0.3, 0.6],
      [0.65, 0.79],
      [0.87, 0.958],
    ]) {
      surface(
        lawn,
        [
          squareFrame(u0, v0),
          squareFrame(u0, v1),
          squareFrame(u1, v1),
          squareFrame(u1, v0),
        ],
        0.067,
      );
    }
  for (const [a, b, r] of segments) {
    if (r.kind !== "path") continue;
    const middle = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const reading = inside(middle, readingGarden);
    if (!reading && !inside(middle, park)) continue;
    const dx = b[0] - a[0],
      dz = b[1] - a[1],
      length = Math.hypot(dx, dz);
    if (!length) continue;
    const nx = -dz / length,
      nz = dx / length;
    function strip(buf, half, y) {
      // Round joins match the mapped terrain stroke at angled path junctions.
      const corner = (p, side) => [
        p[0] + side * half * nx,
        p[1] + side * half * nz,
      ];
      const points = [corner(a, -1), corner(a, 1), corner(b, 1), corner(b, -1)];
      triangle(buf, points[0], points[1], points[2], y, 3.0);
      triangle(buf, points[0], points[2], points[3], y, 3.0);
      for (const c of [a, b])
        for (let k = 0; k < 10; k++) {
          const rad = (2 * Math.PI) / 10;
          triangle(
            buf,
            c,
            [
              c[0] + half * Math.cos((k + 1) * rad),
              c[1] + half * Math.sin((k + 1) * rad),
            ],
            [c[0] + half * Math.cos(k * rad), c[1] + half * Math.sin(k * rad)],
            y,
            3.0,
          );
        }
    }
    strip(rims, r.width * 0.5 + 0.2, 0.031);
    strip(reading ? red : garden, r.width * 0.5, 0.052);
  }
  for (const [buf, mat] of [
    [plaza, { map: tile(false, true) }],
    [garden, { map: tile(false) }],
    [red, { map: tile(true) }],
    [rims, { color: "#b4ab95" }],
    [lawn, { color: "#85a26a" }],
  ]) {
    addSurface(
      parent,
      buf,
      new T.MeshLambertMaterial({ ...mat, side: T.DoubleSide }),
    );
  }
}

function makeWater(parent) {
  const random = rng(89910);
  // A reflected sky/treeline (original procedural illustration), sampled by
  // the actual view vector. No extra scene render or off-screen reflection pass.
  const banks = canvasMap(768, 192, (g, w, h) => {
    const grd = g.createLinearGradient(0, 0, 0, h);
    grd.addColorStop(0, "#73a1c0");
    grd.addColorStop(0.38, "#bedce0");
    grd.addColorStop(0.62, "#b6cfbf");
    grd.addColorStop(1, "#57745a");
    g.fillStyle = grd;
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 240; i++) {
      const x = random() * w,
        y =
          91 +
          Math.sin(x * 0.028) * 5 +
          Math.sin(x * 0.081) * 2 +
          random() * 13;
      const r = 4 + random() * 9;
      g.fillStyle = i % 3 ? "#637f62" : "#7c916a";
      for (const offset of [-w, 0, w]) {
        g.beginPath();
        g.ellipse(x + offset, y, r, r * 1.7, 0, 0, Math.PI * 2);
        g.fill();
        g.fillRect(x + offset - r, y, r * 2, h - y);
      }
    }
  });
  banks.wrapS = T.RepeatWrapping;
  const mat = new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: { bankMap: { value: banks }, time: { value: 0 } },
    vertexShader: `varying vec3 positionWorld;
      void main(){positionWorld=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(positionWorld,1.);}`,
    fragmentShader: `varying vec3 positionWorld;uniform sampler2D bankMap;uniform float time;
      void main(){
        vec2 p=positionWorld.xz;float t=time;
        float flow=1.5*sin(p.y*.32)+.8*sin(p.x*.51);
        float s=sin(p.x*2.3+p.y*4.1+t*.9+flow),c=cos(p.y*10.7-p.x*2.9+t*1.3+flow);
        vec3 n=normalize(vec3(.009*sin(p.x*5.+p.y*.9+t*.71)+.012*s,1.,.016*s+.007*c));
        vec3 v=normalize(cameraPosition-positionWorld), ray=reflect(-v,n);
        vec2 uv=vec2(atan(ray.z,ray.x)*.159155+.5,asin(clamp(ray.y,-.9999,.9999))*.31831+.5);
        vec3 env=.36*texture2D(bankMap,uv).rgb+.28*texture2D(bankMap,uv+vec2(.003,.018)).rgb+.20*texture2D(bankMap,uv-vec2(.006,.021)).rgb+.16*texture2D(bankMap,uv+vec2(.009,-.048)).rgb;
        float fres=.24+.42*pow(1.-clamp(dot(n,v),0.,1.),2.);
        float ripple=.006*s+.003*c;
        vec3 base=vec3(.07,.195,.155)+vec3(ripple,ripple*.86,ripple*.65);
        gl_FragColor=vec4(mix(base,env*vec3(.82,.92,.85),fres),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const water = meshData();
  surface(water, pond, 0.05);
  const mesh = addSurface(parent, water, mat);
  const still =
    typeof matchMedia === "function" &&
    matchMedia("(prefers-reduced-motion: reduce)").matches;
  mesh.onBeforeRender = () => {
    if (!still) mat.uniforms.time.value = performance.now() * 0.001;
  };
  mesh.name = "绿园荷花池 · 实测岸线";
}

function instanced(parent, geometry, material, poses, shadow = false) {
  if (!poses.length) return;
  const mesh = new T.InstancedMesh(geometry, material, poses.length),
    obj = new T.Object3D(),
    tint = new T.Color();
  poses.forEach(([x, y, z, w, h, d, rx, ry, rz, color], i) => {
    obj.position.set(x, y, z);
    obj.scale.set(w, h, d);
    obj.rotation.set(rx, ry, rz);
    obj.updateMatrix();
    mesh.setMatrixAt(i, obj.matrix);
    if (color) mesh.setColorAt(i, tint.set(color));
  });
  mesh.castShadow = shadow;
  mesh.receiveShadow = true;
  parent.add(mesh);
}
const solid = (extra = {}) =>
  new T.MeshLambertMaterial({ color: 0xffffff, ...extra });

function granite() {
  const random = rng(2908);
  return canvasMap(
    256,
    256,
    (ctx, n) => {
      ctx.fillStyle = "#c9c9c3";
      ctx.fillRect(0, 0, n, n);
      for (let j = 0; j < 36; j++) {
        const y = random() * n,
          amp = 2 + random() * 9;
        ctx.strokeStyle =
          j % 3 ? "rgba(116,119,111,.16)" : "rgba(243,241,222,.46)";
        ctx.lineWidth = 0.6 + random() * 1.6;
        ctx.beginPath();
        for (let x = 0; x <= n; x += 3) {
          const v =
            y +
            amp * Math.sin(x * 0.028 + j) +
            Math.sin(x * 0.071 + j * 1.8) * 1.6;
          x ? ctx.lineTo(x, v) : ctx.moveTo(x, v);
        }
        ctx.stroke();
      }
      for (let i = 0; i < 17000; i++) {
        ctx.fillStyle = i % 2 ? "rgba(247,244,226,.45)" : "rgba(78,80,75,.34)";
        ctx.fillRect(
          random() * n,
          random() * n,
          0.4 + random() * 1.7,
          0.4 + random() * 1.25,
        );
      }
    },
    true,
  );
}
function boulder() {
  const g = new T.SphereGeometry(1, 13, 8),
    p = g.attributes.position;
  const cols = [];
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i),
      noise =
        1 +
        0.075 * Math.sin(x * 5.3 + y * 3.7 - z * 10) +
        0.055 * Math.cos(z * 4.7 + y * 6.4);
    p.setXYZ(
      i,
      x * noise,
      Math.max(-0.65, Math.min(0.84, y * noise)),
      z * noise,
    );
    const v = T.MathUtils.smoothstep(y, -0.48, 0.37);
    cols.push(0.54 + v * 0.46, 0.6 + v * 0.4, 0.56 + v * 0.44);
  }
  g.setAttribute("color", new T.Float32BufferAttribute(cols, 3));
  g.computeVertexNormals();
  return g;
}
function slabGeometry(phase) {
  // Flatten the bedding planes and break up the exposed edges. The distortion
  // depends on position, keeping coincident vertices on adjacent faces joined.
  const shape = new T.BoxGeometry(2, 2, 2, 8, 5, 8);
  const p = shape.attributes.position, colors = [];
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const r = Math.pow(x ** 4 + y ** 4 + z ** 4, -0.25);
    const chip = 0.96 + 0.052 * Math.sin(8 * x + 5 * z + y * 3 + phase)
      + 0.036 * Math.cos(13 * z - 7 * y - phase);
    const seam = 1 - 0.095 * Math.exp(-38 * (y + 0.2 * Math.cos(phase + x)) ** 2);
    p.setXYZ(i, x * r * chip * seam + 0.06 * y,
      y * r + 0.055 * Math.sin(4 * x + 2 * z + phase) + 0.04 * x,
      z * r * chip * seam);
    const grain = 0.95 + 0.09 * Math.sin(x * 9 + z * 7 + phase);
    const light = (0.78 + 0.29 * y) * seam ** 5 * grain;
    colors.push(light * 0.98, light, light * (1.02 - 0.05 * y));
  }
  shape.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  shape.computeVertexNormals();
  return shape;
}

function addRockery(parent, rockTexture) {
  const tones = ["#dfdfdf", "#fcfaf6", "#d1d3d4", "#ebeced", "#f5f3ef"];
  const poses = rockerySlabs.map(([x, z, base, w, d, h, yaw], i) => [
    x, base + h / 2, z, w, h / 2, d,
    0.036 * Math.sin(i), yaw + (i % 2) * Math.PI, 0.035 * Math.cos(i),
    tones[i % tones.length],
  ]);
  const group = new T.Group();
  group.name = "绿园荷塘 · 西岸假山";
  const material = solid({ map: rockTexture, vertexColors: true });
  for (let k = 0; k < 3; k++)
    instanced(group, slabGeometry(k * 2.1), material, poses.filter((_, i) => i % 3 === k), true);
  parent.add(group);
}

function libraryStone(parent, rockTexture) {
  // The name boulder is visible immediately south of the central entrance
  // in the alumni office photograph: https://xyh.buaa.edu.cn/info/1194/3319.htm
  const x = 680.3,
    z = 350.0;
  const bed = new T.Mesh(
    new T.BoxGeometry(7.8, 0.12, 3.05),
    solid({ color: "#84965f" }),
  );
  bed.position.set(x, 0.07, z);
  bed.rotation.y = 0.03;
  parent.add(bed);
  const rock = boulder();
  const p = rock.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const px = p.getX(i),
      py = p.getY(i),
      pz = p.getZ(i);
    p.setXYZ(
      i,
      px + py * 0.045,
      Math.max(-0.63, py + px * 0.06),
      Math.min(0.68, pz),
    );
  }
  rock.computeVertexNormals();
  const m = new T.Mesh(
    rock,
    solid({ map: rockTexture, color: "#d8d7cf", vertexColors: true }),
  );
  m.position.set(x, 0.91, z);
  m.scale.set(3.3, 1.46, 1.25);
  m.castShadow = m.receiveShadow = true;
  parent.add(m);
  const letters = canvasMap(512, 130, (g, w, h) => {
    g.fillStyle = "#a33831";
    g.font = 'bold 98px KaiTi, "Microsoft YaHei", serif';
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText("图 书 馆", w / 2, h * 0.52, w * 0.94);
  });
  const label = new T.Mesh(
    new T.PlaneGeometry(3.23, 0.84),
    new T.MeshLambertMaterial({
      map: letters,
      alphaTest: 0.3,
      transparent: true,
    }),
  );
  label.position.set(x, 1.16, z + 0.858);
  parent.add(label);
}
function shoreAndSeats(parent) {
  const random = rng(8913),
    stones = [],
    seatSlats = [],
    seatFrames = [];
  const shades = [
    "#8d9081",
    "#afb09d",
    "#aaa48f",
    "#919386",
    "#b7b7a4",
    "#a6aaa1",
  ];
  for (let i = 0; i < pond.length; i++) {
    const a = pond[i],
      b = pond[(i + 1) % pond.length],
      d = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const angle = Math.atan2(b[1] - a[1], b[0] - a[0]);
    for (let s = 0.1; s < d; s += 0.85 + random() * 0.78) {
      const t = s / d,
        w = 0.52 + random() * 0.58;
      const x = a[0] + (b[0] - a[0]) * t,
        z = a[1] + (b[1] - a[1]) * t;
      if (!clearPath([x, z], w * 0.64)) continue;
      stones.push([
        x,
        0.07 + random() * 0.14,
        z,
        w,
        0.27 + random() * 0.47,
        w * (0.55 + random() * 0.35),
        random() * 0.38,
        -angle + (random() - 0.5) * 0.38,
        random() * 0.3,
        shades[Math.floor(random() * shades.length)],
      ]);
    }
  }
  const rockTexture = granite();
  instanced(
    parent,
    boulder(),
    solid({ map: rockTexture, vertexColors: true }),
    stones,
    true,
  );
  libraryStone(parent, rockTexture);
  addRockery(parent, rockTexture);
  // Set the benches on land, just outside the pavement and facing the water.
  for (const [x, z, yaw] of [
    [515.0, 281.8, -Math.PI * 0.46],
    [542.6, 252.5, -0.05],
    [589.2, 315.7, Math.PI * 0.5],
    [536.9, 317.5, -Math.PI * 0.37],
  ]) {
    if (!clearPath([x, z], 0.83) || inside([x, z], pond)) continue;
    const xx = Math.cos(yaw),
      zz = Math.sin(yaw);
    function slat(p, u, v, h, w, thick, depth, color) {
      p.push([
        x + u * xx + v * zz,
        h,
        z - u * zz + v * xx,
        w,
        thick,
        depth,
        0,
        yaw,
        0,
        color,
      ]);
    }
    for (let j = 0; j < 5; j++)
      slat(seatSlats, 0, (j - 2) * 0.087, 0.45, 1.72, 0.057, 0.066, "#977657");
    for (let j = 0; j < 3; j++)
      slat(seatSlats, 0, -0.2, 0.64 + j * 0.11, 1.72, 0.076, 0.042, "#977657");
    for (const u of [-0.58, 0.58]) {
      slat(seatFrames, u, 0, 0.23, 0.075, 0.44, 0.35, "#65685b");
      slat(seatFrames, u, -0.22, 0.63, 0.055, 0.53, 0.055, "#596252");
    }
  }
  instanced(parent, new T.BoxGeometry(), solid(), seatSlats, true);
  instanced(parent, new T.BoxGeometry(), solid(), seatFrames, true);
}

function lotusLeaf() {
  const p = [],
    uv = [];
  for (let i = 0; i < 22; i++) {
    const a = 0.09 + (i * (Math.PI * 2 - 0.23)) / 22,
      b = 0.09 + ((i + 1) * (Math.PI * 2 - 0.23)) / 22;
    const ring = (t) => [
      Math.cos(t) * (1 + 0.035 * Math.sin(5 * t)),
      0.075 + 0.044 * Math.sin(3 * t),
      Math.sin(t),
    ];
    const k = [ring(b), [0, 0, 0], ring(a)];
    for (const [x, y, z] of k) {
      p.push(x, y, z);
      uv.push(0.5 + x * 0.48, 0.5 + z * 0.48);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}
function lotus(group) {
  const random = rng(1672),
    leaves = [],
    stems = [],
    petals = [];
  const clusters = [
    [536, 280, 5],
    [544, 269, 5],
    [552, 267, 4],
    [573, 285, 4],
    [577, 311, 3],
    [553, 336, 5],
    [565, 339, 4],
    [547, 320, 3],
  ];
  for (const [cx, cz, spread] of clusters) {
    for (let i = 0; i < 65; i++) {
      const a = random() * Math.PI * 2,
        r = Math.sqrt(random()) * spread;
      const x = cx + Math.cos(a) * r,
        z = cz + Math.sin(a) * r;
      if (!inside([x, z], pond) || shoreDistance([x, z]) < 0.85) continue;
      const w = 0.2 + random() * 0.4,
        h = 0.065 + random() ** 2 * 0.48;
      leaves.push([
        x,
        h,
        z,
        w,
        w,
        w * 0.93,
        (random() - 0.5) * 0.26,
        random() * 6.28,
        (random() - 0.5) * 0.26,
        ["#8ba85d", "#759759", "#9fb273", "#7fa06e", "#6d905a"][i % 5],
      ]);
      if (h > 0.21)
        stems.push([x, h / 2, z, 0.013, h, 0.013, 0, 0, 0, "#758959"]);
      if (i % 13 === 1) {
        const stem = h + 0.33;
        stems.push([x, stem / 2, z, 0.018, stem, 0.018, 0, 0, 0, "#789568"]);
        for (let k = 0; k < 13; k++) {
          const outer = k < 8,
            az = k * 2.4;
          petals.push([
            x + 0.041 * Math.cos(az),
            stem + 0.036,
            z + 0.041 * Math.sin(az),
            outer ? 0.055 : 0.044,
            outer ? 0.126 : 0.102,
            0.035,
            Math.sin(az) * (outer ? 0.79 : 0.4),
            0,
            -Math.cos(az) * (outer ? 0.79 : 0.4),
            ["#ead5d8", "#d999a8", "#f1d6d9", "#e4bec9"][k % 4],
          ]);
        }
      }
    }
  }
  const veins = canvasMap(128, 128, (g, n) => {
    g.fillStyle = "#e7ead0";
    g.fillRect(0, 0, n, n);
    g.strokeStyle = "#c0d2a8";
    g.lineWidth = 1.6;
    for (let j = 0; j < 17; j++) {
      const a = (j * 2 * Math.PI) / 17;
      g.beginPath();
      g.moveTo(64, 64);
      g.quadraticCurveTo(
        64 + Math.cos(a + 0.09) * 32,
        64 + Math.sin(a + 0.09) * 32,
        64 + Math.cos(a) * 63,
        64 + Math.sin(a) * 63,
      );
      g.stroke();
    }
  });
  instanced(
    group,
    lotusLeaf(),
    solid({ map: veins, side: T.DoubleSide }),
    leaves,
  );
  instanced(group, new T.CylinderGeometry(0.75, 1, 1, 4), solid(), stems);
  instanced(group, new T.SphereGeometry(1, 6, 4), solid(), petals);
}

function willowMap() {
  const random = rng(261);
  return canvasMap(192, 256, (g, w, h) => {
    for (let i = 0; i < 30; i++) {
      const x = random() * w,
        sy = random() * 45,
        ey = sy + 100 + random() * 106,
        dx = random() * 25 - 12;
      g.strokeStyle = "#768452";
      g.lineWidth = 0.95;
      g.beginPath();
      g.moveTo(x, sy);
      g.quadraticCurveTo(x + dx + 6, (sy + ey) * 0.5, x + dx, ey);
      g.stroke();
      for (let y = sy + 3; y < ey - 4; y += 4 + random() * 4) {
        const t = (y - sy) / (ey - sy),
          xx = x + dx * t + Math.sin(t * Math.PI) * 3.5,
          side = random() < 0.5 ? -1 : 1;
        g.fillStyle = ["#617d46", "#739451", "#7e9b53", "#95ad65", "#a8b775"][
          Math.floor(random() * 5)
        ];
        g.beginPath();
        g.moveTo(xx, y);
        g.quadraticCurveTo(xx + 6.8 * side, y + 1, xx + 8 * side, y + 11);
        g.quadraticCurveTo(xx + 2 * side, y + 7, xx, y);
        g.fill();
      }
    }
  });
}
function planting(parent) {
  const twigs = [],
    leafCurtains = [],
    rockShrubs = [],
    grass = [],
    flowers = [],
    random = rng(5192);
  function timber(x, y, z, xx, yy, zz, r) {
    const d = new T.Vector3(xx - x, yy - y, zz - z),
      q = new T.Quaternion().setFromUnitVectors(
        new T.Vector3(0, 1, 0),
        d.clone().normalize(),
      );
    const e = new T.Euler().setFromQuaternion(q);
    twigs.push([
      (x + xx) * 0.5,
      (y + yy) * 0.5,
      (z + zz) * 0.5,
      r,
      d.length(),
      r,
      e.x,
      e.y,
      e.z,
      "#88806a",
    ]);
  }
  for (const [x, z] of willows) {
    const h = 7.8 + random() * 2.8;
    timber(x, 0, z, x + 0.26, h * 0.43, z + 0.18, 0.33);
    for (let j = 0; j < 9; j++) {
      const a = j * 0.7 + random() * 0.4,
        reach = 2.4 + random() * 1.4,
        dx = Math.cos(a),
        dz = Math.sin(a);
      const top = h * (0.68 + random() * 0.28),
        xx = x + dx * reach,
        zz = z + dz * reach;
      timber(
        x + 0.26,
        h * 0.43,
        z + 0.18,
        x + dx * reach * 0.55,
        top - 0.8,
        z + dz * reach * 0.55,
        0.19,
      );
      timber(
        x + dx * reach * 0.55,
        top - 0.8,
        z + dz * reach * 0.55,
        xx,
        top,
        zz,
        0.095,
      );
      for (let k = 0; k < 8; k++) {
        const spin = k * 0.81 + random() * 0.4,
          spread = 0.75 + random() * 0.8,
          drop = 2.8 + random() * 2.3;
        leafCurtains.push([
          xx + Math.cos(spin) * spread,
          top - drop * 0.28,
          zz + Math.sin(spin) * spread,
          2.15 + random() * 0.85,
          drop,
          1,
          random() * 0.22,
          Math.PI / 2 - spin,
          (random() - 0.5) * 0.3,
          ["#e7edc8", "#f5edb9", "#d6e6b9", "#edf1d4"][k % 4],
        ]);
      }
    }
  }
  for (let k = 0; k < 840; k++) {
    const p = [508 + random() * 87, 249 + random() * 110];
    if (
      !inside(p, park) ||
      inside(p, pond) ||
      !clearPath(p, 0.6) ||
      shoreDistance(p) > 7.8
    )
      continue;
    const [x, z] = p,
      sz = 0.2 + random() * 0.6;
    for (let j = 0; j < 4; j++)
      grass.push([
        x + random() * 0.24,
        0.12 + sz * 0.14,
        z + random() * 0.18,
        0.11 + sz * 0.08,
        sz * 0.68,
        0.11 + sz * 0.09,
        random() * 0.32,
        random() * 6,
        (random() - 0.5) * 0.48,
        "#728c54",
      ]);
    if (k % 7 === 0)
      rockShrubs.push([
        x,
        sz * 0.4,
        z,
        sz * 0.91,
        sz * 0.64,
        sz,
        0,
        random() * 6,
        0,
        "#708951",
      ]);
    if (k % 9 === 0)
      for (let j = 0; j < 4; j++)
        flowers.push([
          x + random() * 0.23,
          0.19 + sz * 0.18,
          z + random() * 0.23,
          0.033,
          0.026,
          0.038,
          0,
          0,
          0,
          j % 3 ? "#e9dfb1" : "#d7ba72",
        ]);
  }
  instanced(
    parent,
    new T.CylinderGeometry(0.75, 1, 1, 8),
    solid(),
    twigs,
    true,
  );
  instanced(
    parent,
    new T.PlaneGeometry(1, 1),
    solid({ map: willowMap(), side: T.DoubleSide, alphaTest: 0.45 }),
    leafCurtains,
    true,
  );
  instanced(parent, new T.IcosahedronGeometry(1, 1), solid(), rockShrubs, true);
  instanced(
    parent,
    new T.ConeGeometry(1, 1, 3),
    solid({ side: T.DoubleSide }),
    grass,
  );
  instanced(parent, new T.IcosahedronGeometry(1, 0), solid(), flowers);
  for (const u of [0.104, 0.842]) {
    const pts = plazaTrees
      .filter((p) => Math.abs(p[0] - squareFrame(u, 0.5)[0]) < 3)
      .map(([x, z], i) => [x, z, 3.1 + (i % 2) * 0.44, 0.35 + i * 0.075]);
    const grove = makeNearbyTrees(pts);
    const [x, z] = squareFrame(u, 0.51);
    grove.update(x, z, true);
    for (const m of grove.group.children) m.castShadow = true;
    parent.add(grove.group);
  }
  const cells = new Map();
  for (const [x, z] of bankGrove) {
    const gx = Math.floor((x - 498) / 52),
      gz = Math.floor((z - 239) / 53),
      key = gx + ":" + gz;
    if (!cells.has(key))
      cells.set(key, {
        x: 498 + (gx + 0.5) * 52,
        z: 239 + (gz + 0.5) * 53,
        points: [],
      });
    cells.get(key).points.push([x, z, 3.36 + random() * 1.2, random()]);
  }
  for (const cell of cells.values()) {
    const grove = makeNearbyTrees(cell.points);
    grove.update(cell.x, cell.z, true);
    for (const m of grove.group.children) m.castShadow = true;
    parent.add(grove.group);
  }
}

export function addGardenDetail(scene) {
  const base = new T.Group();
  base.name = "绿园、求是广场与晨读园地表";
  scene.add(base);
  surfaces(base);
  makeWater(base);
  shoreAndSeats(base);
  const vegetation = new T.Group();
  vegetation.name = "荷塘与广场植物";
  base.add(vegetation);
  lotus(vegetation);
  planting(vegetation);
  return vegetation;
}

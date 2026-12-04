import * as T from "./vendor/three.module.min.js";
import { furnishingBatch, addLeafClusters } from "./site-furniture.js";

// Outdoor details visible in the university's 2021 finished-building photographs:
// https://zwb.buaa.edu.cn/info/1289/3243.htm
// Trace the fence along the indentation of the mapped campus boundary; keep
// the footway and its northeastern gate open. Planting and well sizes are estimates.
const fenceRuns = [
  [
    [653.04, 98.83],
    [669.52, 98.49],
  ],
  [
    [669.52, 98.49],
    [670.46, 143.91],
  ],
  [
    [670.46, 143.91],
    [734.55, 140.99],
  ],
];
const well = { x: 620.65, z: 141.76, width: 9.75, depth: 3.28, yaw: 0.029 };
function corner(x, z, w, d, yaw = 0) {
  const c = Math.cos(yaw),
    s = Math.sin(yaw);
  return [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ].map(([a, b]) => [
    x + (a * w * c) / 2 + (b * d * s) / 2,
    z - (a * w * s) / 2 + (b * d * c) / 2,
  ]);
}
export const labWellOpening = corner(
  well.x,
  well.z,
  well.width,
  well.depth,
  well.yaw,
);
const beds = [
  [653.0, 117.4, 3.8, 8.4, 0.028],
  [664.85, 105.3, 4.9, 6.0, 0.03],
  [665.75, 125.15, 4.5, 9.4, 0.03],
  [643.9, 141.3, 6.9, 3.0, 0.029],
];
const lamps = [
  [655.6, 120.7],
  [661.25, 107.6],
  [662.35, 130.65],
  [640.35, 138.9],
];
export const labCourtObstacles = [
  {
    points: corner(
      well.x,
      well.z,
      well.width + 0.33,
      well.depth + 0.33,
      well.yaw,
    ),
  },
  ...lamps.map(([x, z]) => ({ points: corner(x, z, 0.29, 0.29) })),
  ...beds.map(([x, z, w, d, r]) => ({ points: corner(x, z, w, d, r) })),
  ...fenceRuns.map(([a, b]) => ({
    points: corner(
      (a[0] + b[0]) / 2,
      (a[1] + b[1]) / 2,
      Math.hypot(b[0] - a[0], b[1] - a[1]),
      0.34,
      -Math.atan2(b[1] - a[1], b[0] - a[0]),
    ),
  })),
];
// Grey forecourts meet the mapped footways on Campus North Road. Narrow grass
// strips remain on either side of the south entrance as in the frontal photograph.
const forecourts = [
  [
    [658.1, 177.54],
    [684.6, 176.8],
    [685.15, 197.12],
    [658.67, 197.88],
  ],
  [
    [615.3, 193.8],
    [735.5, 190.15],
    [735.7, 197.2],
    [615.48, 200.12],
  ],
  [
    [648, 98.7],
    [669.6, 98.4],
    [670.64, 143.7],
    [735.26, 140.81],
    [735.4, 145.25],
    [657, 148.5],
    [649.08, 148.77],
    [649.04, 134],
    [648, 134],
  ],
  [
    [612.7, 134.7],
    [649.04, 133.12],
    [649.62, 147.71],
    [613.13, 149.45],
  ],
];
function addPaving(group) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 512;
  const g = canvas.getContext("2d");
  g.fillStyle = "#9c9b95";
  g.fillRect(0, 0, 512, 512);
  const palette = ["#cac9c1", "#c6c4be", "#cfcfc7", "#c0c2ba", "#c8c5bd"];
  for (let j = 0; j < 8; j++)
    for (let i = -1; i < 8; i++) {
      g.fillStyle =
        palette[(i + 8 + j * 3 + (((i + 1) * j) % 3)) % palette.length];
      g.fillRect(i * 64 + (j % 2) * 32 + 1.2, j * 64 + 1.2, 62.4, 62.4);
    }
  let n = 94;
  for (let i = 0; i < 12000; i++) {
    n = (Math.imul(n, 1664525) + 1013904223) >>> 0;
    g.fillStyle = i % 2 ? "#797a7312" : "#f2ece41a";
    g.fillRect(n % 512, (n >>> 12) % 512, 1.6, 1);
  }
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.anisotropy = 8;
  const material = new T.MeshLambertMaterial({ map: tex, side: T.DoubleSide });
  const pos = [],
    uv = [];
  forecourts.forEach((points, i) => {
    const shape = points.map(([x, z]) => new T.Vector2(x, z)),
      holes =
        i === 3 ? [labWellOpening.map(([x, z]) => new T.Vector2(x, z))] : [];
    const triangles = T.ShapeUtils.triangulateShape(shape, holes),
      vertices = [...shape, ...holes.flat()];
    for (const tri of triangles)
      for (const k of [tri[2], tri[1], tri[0]]) {
        const { x, y: z } = vertices[k];
        pos.push(x, -0.025 + i * 0.001, z);
        uv.push((x - 0.028 * z) / 5.8, (z + 0.028 * x) / 5.8);
      }
  });
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  geometry.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  geometry.computeVertexNormals();
  const mesh = new T.Mesh(geometry, material);
  mesh.receiveShadow = true;
  group.add(mesh);
}
export function drawLabCourtPlan(ctx) {
  ctx.save();
  function polygon(points, color) {
    ctx.beginPath();
    points.forEach(([x, z], i) => (i ? ctx.lineTo(x, z) : ctx.moveTo(x, z)));
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  }
  for (const pts of forecourts) polygon(pts, "#d8d7c9");
  polygon(labWellOpening, "#88a9a2");
  for (const b of beds) polygon(corner(...b), "#91ac78");
  for (const [a, b] of fenceRuns) {
    ctx.beginPath();
    ctx.moveTo(...a);
    ctx.lineTo(...b);
    ctx.strokeStyle = "#606b63";
    ctx.lineWidth = 0.7;
    ctx.stroke();
  }
  ctx.restore();
}
export function addLabCourt(scene) {
  const group = new T.Group();
  group.name = "五号楼与第一馆之间的实验楼庭院";
  scene.add(group);
  addPaving(group);
  const batch = furnishingBatch(group);
  const { box, glow, foliage, pole } = batch;
  const length = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
  function beam(a, b, y, w, h, color) {
    box(
      (a[0] + b[0]) / 2,
      y,
      (a[1] + b[1]) / 2,
      length(a, b),
      h,
      w,
      color,
      -Math.atan2(b[1] - a[1], b[0] - a[0]),
    );
  }
  for (const [a, b] of fenceRuns) {
    const l = length(a, b),
      n = Math.ceil(l / 2.4),
      at = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    beam(a, b, 0.21, 0.38, 0.42, "#a79e90");
    beam(a, b, 0.435, 0.41, 0.065, "#c0b9ad");
    for (const h of [0.61, 1.52, 1.73]) beam(a, b, h, 0.042, 0.045, "#424a43");
    for (let i = 0; i <= n; i++) {
      const [x, z] = at(i / n);
      box(x, 1.15, z, 0.087, 1.56, 0.087, "#42453d");
      box(x, 1.95, z, 0.115, 0.05, 0.115, "#687066");
      if (i === n) break;
      for (let j = 1; j <= 12; j++) {
        const [u, v] = at((i + j / 13) / n);
        box(u, 1.15, v, 0.026, 1.4, 0.026, "#444b42");
      }
    }
  }
  // Recess with a masonry curb, steel glass clamps and top rail.
  const pit = new T.Group();
  pit.position.set(well.x, 0, well.z);
  pit.rotation.y = well.yaw;
  group.add(pit);
  const pitBatch = furnishingBatch(pit),
    w = well.width,
    d = well.depth;
  pitBatch.box(0, -2.42, 0, w, 0.14, d, "#7d8281");
  const panels = [];
  for (const [span, yaw, x, z] of [
    [w, 0, 0, -d / 2],
    [w, 0, 0, d / 2],
    [d, Math.PI / 2, -w / 2, 0],
    [d, Math.PI / 2, w / 2, 0],
  ]) {
    const c = Math.cos(yaw),
      s = Math.sin(yaw),
      p = (u) => [x + c * u, z - s * u];
    pitBatch.box(x, -1.14, z, span + 0.12, 2.53, 0.14, "#a6aaa1", yaw);
    pitBatch.box(x, 0.1, z, span + 0.2, 0.2, 0.3, "#bec0b7", yaw);
    pitBatch.box(x, 1.13, z, span + 0.12, 0.066, 0.072, "#a7b2b0", yaw);
    const n = Math.ceil(span / 1.65);
    for (let i = 0; i <= n; i++) {
      const [px, pz] = p((i / n - 0.5) * span);
      pitBatch.box(px, 0.65, pz, 0.045, 1.01, 0.056, "#8c9896", yaw);
      if (i === n) continue;
      const [x2, z2] = p(((i + 0.5) / n - 0.5) * span);
      panels.push([x2, 0.64, z2, span / n - 0.055, 0.83, 0.025, yaw]);
    }
  }
  for (let i = -3; i <= 3; i++)
    pitBatch.box(i * 1.18, -1.9, -d / 2 + 0.105, 0.071, 0.9, 0.07, "#465858");
  pitBatch.box(0, -1.72, -d / 2 + 0.07, w - 0.6, 1.05, 0.03, "#647d7f");
  pitBatch.finish();
  const glass = new T.InstancedMesh(
      new T.BoxGeometry(),
      new T.MeshStandardMaterial({
        color: "#8bb7a9",
        transparent: true,
        opacity: 0.38,
        roughness: 0.32,
        depthWrite: false,
      }),
      panels.length,
    ),
    dummy = new T.Object3D();
  panels.forEach(([x, y, z, w, h, d, r], i) => {
    dummy.position.set(x, y, z);
    dummy.rotation.y = r;
    dummy.scale.set(w, h, d);
    dummy.updateMatrix();
    glass.setMatrixAt(i, dummy.matrix);
  });
  pit.add(glass);
  const treeClusters = [];
  let seed = 2357;
  const random = () =>
    ((seed = (Math.imul(seed, 1664525) + 1013904223) | 0) >>> 0) / 4294967296;
  for (const [cx, cz, w, d, r] of beds) {
    box(cx, 0.09, cz, w, 0.18, d, "#bab8ad", r);
    box(cx, 0.21, cz, w - 0.18, 0.1, d - 0.18, "#7b8954", r);
    for (let i = 0; i < w * d * 1.65; i++) {
      const x = cx + (random() - 0.5) * (w - 0.5),
        z = cz + (random() - 0.5) * (d - 0.5),
        h = 0.2 + random() * 0.21;
      foliage(
        x,
        0.27 + h * 0.5,
        z,
        0.25 + random() * 0.18,
        h,
        0.34,
        ["#7c9458", "#829854", "#677e4a", "#92a25e"][i % 4],
        random() * 6,
      );
      if (i % 6 === 0)
        foliage(
          x,
          0.3 + h,
          z,
          0.14,
          0.07,
          0.16,
          ["#af7b8b", "#be939d"][i % 2],
          random() * 6,
        );
    }
    if (d > 5) {
      pole(cx, 2.1, cz, 0.102, 3.74, "#83796a");
      for (let k = 0; k < 6; k++) {
        const theta = k * 2.4;
        treeClusters.push({
          x: cx + Math.cos(theta) * 0.67,
          y: 3.56 + k * 0.39,
          z: cz + Math.sin(theta) * 0.68,
          w: 0.88,
          h: 1.14,
          d: 0.86,
          angle: theta,
        });
      }
    }
  }
  for (const [x, z] of lamps) {
    box(x, 0.41, z, 0.18, 0.82, 0.16, "#5d665e");
    glow(x, 0.69, z, 0.186, 0.19, 0.166, "#e4e1c8");
    box(x, 0.8, z, 0.22, 0.039, 0.19, "#62695f");
  }
  addLeafClusters(group, treeClusters);
  batch.finish();
}

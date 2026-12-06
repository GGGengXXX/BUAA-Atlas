import * as T from "three";
import { paving, pavingTexture } from "../../kit/paving.js";
import {
  newMainBusStopOrigin, newMainBusStopYaw, newMainBusStopWorld as world,
  newMainBusStopLocal as local, newMainBusStopPlan,
} from "./newmain-bus-stop-plan.ts";

// Academy Road, New Main Building. North is the foot of the ascent. Three
// consecutive OSM ways 739533800–802 are explicitly steps and incline=up.
// Floor 1 contains the conference centre. The public square on its roof and
// four lateral bridges are shown in the university's floor-2 plan (pp.10–11).
// https://yzb.buaa.edu.cn/kaochangjiaoshishiyi2019.pdf
// https://sem.buaa.edu.cn/info/1066/13069.htm (documented 2023 inscription)
// https://cce.buaa.edu.cn/info/1013/1051.htm (painted risers and handrails)
// https://rse.buaa.edu.cn/info/1122/4084.htm (2025 stair photograph)
// https://commons.wikimedia.org/wiki/File:New_Main_Build.jpg
const [ox, oz] = newMainBusStopOrigin,
  angle = newMainBusStopYaw;
const PI = Math.PI;
// Photo-scaled, not surveyed. Each riser and its physical walking level share
// the same dimensions. The original map's 3.3 m was a one-storey heuristic.
export const newMainRoofHeight = 5.25;
const low = 0.45,
  halfWidth = 11.65,
  deckTop = newMainRoofHeight;
const flights = [
  { start: 0, end: 2.06, count: 3, from: 0, to: low, width: 24.06 },
  {
    start: 33.16,
    end: 49.04,
    count: 32,
    from: low,
    to: deckTop,
    width: halfWidth * 2,
  },
];
const firstApronEnd = flights[1].start,
  topLandingStart = flights[1].end;
const edgePoints = [
  [-33.71, 60.62],
  [36.21, 61.54],
  [35.36, 123.95],
  [-34.56, 123.03],
];
const edgeAt = (u, north) =>
  north
    ? 60.62 + ((u + 33.71) * 0.92) / 69.92
    : 123.03 + ((u + 34.56) * 0.92) / 69.92;
const westEdge = (v) => -33.71 - ((v - 60.62) * 0.85) / 62.41;
const eastEdge = (v) => 36.21 - ((v - 61.54) * 0.85) / 62.41;
const onDeck = (u, v) =>
  v >= edgeAt(u, true) - 0.06 &&
  v <= edgeAt(u, false) + 0.06 &&
  u >= westEdge(v) - 0.06 &&
  u <= eastEdge(v) + 0.06;
const between = (x, a, b) => x >= a && x <= b;
const bridges = [
  { x1: -70.05, x2: -32.89, z1: 74.81, z2: 78.83 },
  { x1: 34.18, x2: 61.93, z1: 74.52, z2: 78.48 },
  { x1: -70.3, x2: -32.98, z1: 115.61, z2: 119.64 },
  { x1: 34.17, x2: 59.97, z1: 115.67, z2: 119.71 },
  { x1: -4.03, x2: 1.42, z1: 122.64, z2: 155.37 },
];
const onBridge = (u, v) =>
  bridges.some((b) => between(u, b.x1, b.x2) && between(v, b.z1, b.z2));
const beds = [];
for (const side of [-1, 1])
  for (const row of [0, 1, 2, 3])
    beds.push({
      u: side * 15.3,
      v: [68.4, 84.7, 97.2, 109.6][row],
      w: 18.7,
      d: 8.8,
    });
const courtTrees = [-1, 1].flatMap((side) => [
  { u: side * 19, v: 27, w: 1.15, d: 1.15 },
  { u: side * 27, v: 27, w: 1.15, d: 1.15 },
  { u: side * 43, v: 65, w: 1.15, d: 1.15 },
  { u: side * 43, v: 103, w: 1.15, d: 1.15 },
]);
// The two tree rows leave the crossings and the central entrance axis clear.
const streetTrees = [
  -102, -89, -76, -62, -49, -36, -29, 29, 39, 49, 58, 78, 91, 104,
].flatMap((u) => [-30.65, -19.1].map((v) => ({ u, v, w: 0.84, d: 0.84 })));
// 校园南路实景中，门洞两侧近处树冠越过路缘，但中央通路完全可见。
const entryTrees = [-39, -26, 24, 36].map((u, i) =>
  ({ u, v: [3.8, 3.2, 1.4, 5.0][i], w: 1.1, d: 1.1, mature: true }));
const forecourtSeats = [18, 24.5, 31].map((u) => ({
  u,
  v: 0.8,
  w: 4.7,
  d: 1.05,
}));
const obstacles = [...beds, ...courtTrees, ...streetTrees, ...entryTrees, ...forecourtSeats];
export function replacesNewMainTree(x, z) {
  const [u, v] = local(x, z);
  return (
    (Math.abs(u) < 110 && v > -35 && v < 3) ||
    (Math.abs(u) < 57 && v >= 3 && v < 125)
  );
}
export const newMainObstaclePoints = obstacles.map(({ u, v, w, d }) =>
  [
    [u - w / 2, v - d / 2],
    [u + w / 2, v - d / 2],
    [u + w / 2, v + d / 2],
    [u - w / 2, v + d / 2],
  ].map((p) => world(...p)),
);
export function insideNewMainCourt(x, z) {
  const [u, v] = local(x, z);
  return (
    (Math.abs(u) < 34 && v >= 5 && v < 51) ||
    (u > -66 && u < 60 && v >= 51 && v < 151)
  );
}
function near(x, z) {
  return x > 866 && x < 1011 && z > 593 && z < 757;
}
function inBed(u, v) {
  return obstacles.some(
    (b) =>
      Math.abs(u - b.u) < b.w / 2 + 0.02 && Math.abs(v - b.v) < b.d / 2 + 0.02,
  );
}
// Visibility along a lateral bridge has to be evaluated on its chosen storey.
export const newMainNorthFoot = world(0, -2);
export const newMainTopLanding = world(0, 62.1);
export function bridgeToDeck(p, level) {
  if (level < deckTop - 0.3 || !near(...p)) return null;
  const [u, v] = local(...p);
  if (onDeck(u, v)) return null;
  const b = bridges.find(
    (b) => between(u, b.x1, b.x2) && between(v, b.z1, b.z2),
  );
  if (!b) return null;
  const midV = (b.z1 + b.z2) * 0.5,
    midU = (b.x1 + b.x2) * 0.5;
  if (b.z2 > 130)
    return [
      p,
      world(midU, v),
      world(midU, 120),
      world(0, 120),
      newMainTopLanding,
    ];
  return [p, world(u, midV), world(0, midV), newMainTopLanding];
}

// 在二层选择花池之间的横向通道接入中轴，同时保留桥下的同一平面坐标。
export function newMainDeckPath(p, level, clear) {
  if (level < deckTop - 0.24 || newMainFloor(...p, level) !== deckTop) return null;
  const [u, v] = local(...p);
  const bridge = bridgeToDeck(p, level);
  const side = Math.sign(u) * 27.3;
  const options = bridge ? [bridge] : [[p, world(0, v), newMainTopLanding]];
  if (!bridge && onDeck(u, v)) {
    for (const across of [62.4, 76.7, 91, 103.4, 117.6]) {
      options.push([p, world(u, across), world(0, across), newMainTopLanding]);
      options.push([p, world(side, v), world(side, across), world(0, across), newMainTopLanding]);
    }
  }
  const distance = (points) => points.slice(1).reduce((sum, [x, z], i) =>
    sum + Math.hypot(x - points[i][0], z - points[i][1]), 0);
  return options.sort((a, b) => distance(a) - distance(b)).find((points) =>
    points.slice(1).every((point, i) => clear(points[i], point, deckTop))) ?? null;
}

export function newMainStairPath(p, level) {
  if (level <= 0 || level >= deckTop || newMainFloor(...p, level) !== level) return null;
  const [u, v] = local(...p);
  if (v < 0 || v > topLandingStart || Math.abs(u) > halfWidth) return null;
  return [p, world(0, v), newMainNorthFoot];
}
export function drawNewMainPlan(ctx) {
  const outline = (points, fill) => {
    ctx.beginPath();
    points.forEach(([u, v], i) => {
      const [x, z] = world(u, v);
      i ? ctx.lineTo(x, z) : ctx.moveTo(x, z);
    });
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
  };
  outline(edgePoints, "#dbd4bd");
  for (const b of bridges)
    outline(
      [
        [b.x1, b.z1],
        [b.x2, b.z1],
        [b.x2, b.z2],
        [b.x1, b.z2],
      ],
      "#c7c6b4",
    );
  for (const b of beds)
    outline(
      [
        [b.u - b.w / 2, b.v - b.d / 2],
        [b.u + b.w / 2, b.v - b.d / 2],
        [b.u + b.w / 2, b.v + b.d / 2],
        [b.u - b.w / 2, b.v + b.d / 2],
      ],
      "#97ac80",
    );
  for (const f of flights) {
    outline(
      [
        [-f.width / 2, f.start],
        [f.width / 2, f.start],
        [f.width / 2, f.end],
        [-f.width / 2, f.end],
      ],
      "#cad1c2",
    );
    for (let i = 0; i < f.count; i += 2) {
      const v = f.start + ((f.end - f.start) * i) / f.count;
      const a = world(-f.width / 2, v),
        b = world(f.width / 2, v);
      ctx.beginPath();
      ctx.moveTo(...a);
      ctx.lineTo(...b);
      ctx.strokeStyle = "#738985";
      ctx.lineWidth = 0.34;
      ctx.stroke();
    }
  }
}
export function newMainPointBlocked(x, z) {
  if (!near(x, z)) return false;
  return inBed(...local(x, z));
}
function heightAt(u, v, previousY) {
  if (onDeck(u, v)) return deckTop;
  if (onBridge(u, v))
    return previousY == null || previousY > deckTop - 0.45 ? deckTop : 0;
  if (v < 0 || v > edgeAt(u, true) + 0.14 || Math.abs(u) > halfWidth + 0.39)
    return 0;
  for (const f of flights) {
    if (between(v, f.start, f.end) && Math.abs(u) <= f.width / 2 + 0.01) {
      const n = Math.min(
        f.count,
        1 + Math.floor(((v - f.start) / (f.end - f.start)) * f.count),
      );
      return f.from + ((f.to - f.from) * n) / f.count;
    }
  }
  if (Math.abs(u) > halfWidth + 0.01) return 0;
  if (between(v, flights[0].end, firstApronEnd)) return low;
  if (between(v, topLandingStart, edgeAt(u, true) + 0.12)) return deckTop;
  return 0;
}
export function newMainFloor(x, z, previousY) {
  return near(x, z) ? heightAt(...local(x, z), previousY) : 0;
}
export function canTraverseNewMain(from, to, previousY) {
  if (
    Math.max(from[0], to[0]) < 866 ||
    Math.min(from[0], to[0]) > 1011 ||
    Math.max(from[1], to[1]) < 593 ||
    Math.min(from[1], to[1]) > 757
  )
    return true;
  const a = local(...from),
    b = local(...to);
  const du = b[0] - a[0],
    dv = b[1] - a[1],
    n = Math.max(1, Math.ceil(Math.hypot(du, dv) / 0.35));
  let previous = heightAt(a[0], a[1], previousY);
  if (inBed(...a)) return false;
  for (let i = 1; i <= n; i++) {
    const u = a[0] + (du * i) / n,
      v = a[1] + (dv * i) / n;
    if (inBed(u, v)) return false;
    const next = heightAt(u, v, previous);
    // Narrow approach steps meet ground on all three sides. Above the low
    // landing the stone sidewalls and bridge rails prevent a lateral drop.
    if (Math.abs(next - previous) > 0.24) return false;
    previous = next;
  }
  return true;
}

function canvasTexture(w, h, draw) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  draw(canvas.getContext("2d"), w, h);
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}
function riserArtwork() {
  return canvasTexture(2048, 704, (g, w, h) => {
    const bg = g.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, "#248e81");
    bg.addColorStop(0.27, "#1878ac");
    bg.addColorStop(0.58, "#23588c");
    bg.addColorStop(1, "#27527a");
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#3597b6";
    g.beginPath();
    g.moveTo(0, h * 0.54);
    g.bezierCurveTo(w * 0.21, h * 0.72, w * 0.27, h * 0.04, w * 0.56, h * 0.13);
    g.bezierCurveTo(w * 0.36, h * 0.15, w * 0.27, h * 0.9, 0, h * 0.82);
    g.fill();
    g.fillStyle = "#2b9a74";
    g.beginPath();
    g.moveTo(0, h * 0.83);
    g.quadraticCurveTo(w * 0.42, h * 0.59, w, h * 0.94);
    g.lineTo(w, h);
    g.lineTo(0, h);
    g.fill();
    // An original graphic on the vertical risers only. These graphics change
    // between school events, while the horizontal granite treads stay exposed.
    g.fillStyle = "#e7bd4a";
    g.beginPath();
    g.moveTo(w * 0.79, 0);
    g.bezierCurveTo(w * 0.87, h * 0.08, w * 0.96, h * 0.24, w, h * 0.4);
    g.lineTo(w, h * 0.49);
    g.bezierCurveTo(w * 0.95, h * 0.28, w * 0.86, h * 0.11, w * 0.79, 0);
    g.fill();
    g.fillStyle = "#f2f1da";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.font = 'bold 138px "Microsoft YaHei","Noto Sans CJK SC",sans-serif';
    g.fillText("传 承 红 色 基 因", w * 0.47, h * 0.31);
    g.fillText("矢 志 空 天 报 国", w * 0.52, h * 0.74);
  });
}
function graniteMap() {
  const tex = canvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = "#dedacc";
    g.fillRect(0, 0, w, h);
    let seed = 417;
    const rand = () =>
      (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    for (let i = 0; i < 5100; i++) {
      g.fillStyle = i % 2 ? "rgba(100,98,88,.13)" : "rgba(255,254,238,.28)";
      g.fillRect(rand() * w, rand() * h, 1, 1);
    }
    g.fillStyle = "#b6b3a8";
    g.fillRect(0, 0, w, 1.5);
    g.fillRect(0, h / 2, w, 1.1);
    g.fillRect(0, 0, 1.4, h / 2);
    g.fillRect(w / 2, h / 2, 1.4, h / 2);
  });
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  return tex;
}

export function addNewMainStairs(scene) {
  const root = new T.Group();
  root.name = "新主楼大台阶 · 二层中央广场";
  root.position.set(ox, 0, oz);
  root.rotation.y = angle;
  scene.add(root);
  const cube = new T.BoxGeometry(),
    pole = new T.CylinderGeometry(1, 1, 1, 10),
    sphere = new T.SphereGeometry(1, 12, 7);
  const treeTop = new T.ConeGeometry(1, 1, 13);
  const standard = new T.MeshStandardMaterial({ roughness: 0.8 });
  const metal = new T.MeshStandardMaterial({
    roughness: 0.37,
    metalness: 0.37,
  });
  const light = new T.MeshBasicMaterial({ color: 0xffffff });
  const batches = new Map(),
    transform = new T.Object3D(),
    up = new T.Vector3(0, 1, 0);
  const tile = graniteMap(),
    pavement = new T.MeshStandardMaterial({
      map: tile,
      roughness: 0.84,
      side: T.DoubleSide,
    });
  const topPos = [],
    topUV = [];
  function place(geo, mat, color, x, y, z, w, h, d, rx = 0, ry = 0, rz = 0) {
    const key = geo.id + "/" + mat.id;
    if (!batches.has(key)) batches.set(key, { geo, mat, values: [] });
    transform.position.set(x, y, z);
    transform.scale.set(w, h, d);
    transform.rotation.set(rx, ry, rz);
    transform.updateMatrix();
    batches
      .get(key)
      .values.push([transform.matrix.clone(), new T.Color(color)]);
  }
  function box(x, y, z, w, h, d, color, mat = standard) {
    place(cube, mat, color, x, y, z, w, h, d);
  }
  function rail(a, b, r, color = "#929c99") {
    const dir = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]),
      len = dir.length();
    if (len < 0.001) return;
    const rr = new T.Euler().setFromQuaternion(
      new T.Quaternion().setFromUnitVectors(up, dir.normalize()),
    );
    place(
      pole,
      metal,
      color,
      (a[0] + b[0]) / 2,
      (a[1] + b[1]) / 2,
      (a[2] + b[2]) / 2,
      r,
      len,
      r,
      rr.x,
      rr.y,
      rr.z,
    );
  }
  function tiled(points, y, positions = topPos, uv = topUV, repeat = 2.8) {
    for (const i of [0, 2, 1, 0, 3, 2]) {
      const [x, z] = points[i];
      positions.push(x, y, z);
      uv.push(x / repeat, z / repeat);
    }
  }
  function patch(x1, x2, z1, z2, y) {
    tiled(
      [
        [x1, z1],
        [x2, z1],
        [x2, z2],
        [x1, z2],
      ],
      y,
    );
  }
  const plazaPaving = new T.MeshLambertMaterial({
    map: pavingTexture("terrace"),
    side: T.DoubleSide,
  });
  const groundP = [],
    groundUV = [];
  function gridPatch(x0, x1, z0, z1, y) {
    const corners = [
      [x0, z0],
      [x1, z0],
      [x1, z1],
      [x0, z1],
    ];
    tiled(corners, y, groundP, groundUV, paving.terrace.repeat);
  }
  gridPatch(-34, 34, -3, 0, 0.043);
  gridPatch(-34, -12, 0, 43, 0.043);
  gridPatch(12, 34, 0, 43, 0.043);
  gridPatch(-halfWidth, halfWidth, flights[0].end, firstApronEnd, low + 0.021);
  const artPos = [],
    artUV = [];
  for (const f of flights) {
    const dz = (f.end - f.start) / f.count,
      dy = (f.to - f.from) / f.count;
    for (let i = 0; i < f.count; i++) {
      const z = f.start + dz * i,
        y = f.from + dy * (i + 1),
        left = -f.width / 2,
        right = f.width / 2;
      box(0, y / 2 - 0.006, z + dz / 2, f.width, y - 0.006, dz, "#bcbaae");
      patch(left, right, z, z + dz, y + 0.003);
      if (f === flights[1]) {
        // A single atlas is sampled continuously over successive risers.
        const lo = i / f.count,
          hi = (i + 1) / f.count;
        const verts = [
          [left, y - dy, z - 0.002, 1, lo],
          [right, y - dy, z - 0.002, 0, lo],
          [right, y, z - 0.002, 0, hi],
          [left, y, z - 0.002, 1, hi],
        ];
        for (const j of [0, 2, 1, 0, 3, 2]) {
          artPos.push(...verts[j].slice(0, 3));
          artUV.push(...verts[j].slice(3));
        }
      }
      if (i % 4 === 1 && f === flights[1])
        for (const side of [-1, 1]) {
          place(
            pole,
            metal,
            "#9ca39c",
            side * 9.12,
            y + 0.012,
            z + dz * 0.53,
            0.098,
            0.012,
            0.098,
          );
          place(
            pole,
            light,
            "#dce4cd",
            side * 9.12,
            y + 0.02,
            z + dz * 0.53,
            0.072,
            0.008,
            0.072,
          );
        }
    }
  }
  function surface(pts, uv, mat, name) {
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(pts, 3));
    geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    geo.computeVertexNormals();
    const mesh = new T.Mesh(geo, mat);
    mesh.name = name;
    mesh.receiveShadow = true;
    root.add(mesh);
  }
  surface(
    artPos,
    artUV,
    new T.MeshBasicMaterial({ map: riserArtwork(), side: T.DoubleSide }),
    "彩绘踢面",
  );
  box(
    0,
    low / 2 - 0.005,
    (flights[0].end + firstApronEnd) / 2,
    halfWidth * 2,
    low - 0.01,
    firstApronEnd - flights[0].end,
    "#bdb9ab",
  );
  patch(-halfWidth, halfWidth, flights[0].end, firstApronEnd, low + 0.002);
  const topEnd = edgeAt(halfWidth, true) + 0.39;
  box(
    0,
    deckTop - 0.29,
    (topLandingStart + topEnd) / 2,
    halfWidth * 2,
    0.58,
    topEnd - topLandingStart,
    "#c0bcaa",
  );
  // 二层平台 1 实拍中，大台阶的上平台和中央广场连续铺设同一方格石材。
  gridPatch(-halfWidth, halfWidth, topLandingStart, topEnd, deckTop + 0.016);
  // Inclined concrete parapets and a stainless handrail at either side.
  for (const side of [-1, 1]) {
    const x = side * (halfWidth + 0.13),
      f = flights[1];
    const dz = f.end - f.start,
      dy = f.to - f.from;
    const angle = -Math.atan2(dy, dz);
    place(
      cube,
      standard,
      "#d1ccbd",
      x,
      (low + deckTop) / 2 + 0.32,
      (f.start + f.end) / 2,
      0.27,
      0.64,
      Math.hypot(dy, dz),
      angle,
    );
    const points = [
      [f.start, low],
      [f.end, deckTop],
      [topEnd, deckTop],
    ];
    for (let i = 0; i < points.length - 1; i++) {
      const [z1, h1] = points[i],
        [z2, h2] = points[i + 1];
      rail([x, h1 + 1.03, z1], [x, h2 + 1.03, z2], 0.046);
      for (let j = 0; j < Math.ceil((z2 - z1) / 2.35); j++) {
        const a = j / Math.ceil((z2 - z1) / 2.35);
        rail(
          [x, h1 + (h2 - h1) * a + 0.3, z1 + (z2 - z1) * a],
          [x, h1 + (h2 - h1) * a + 1.01, z1 + (z2 - z1) * a],
          0.025,
        );
      }
    }
    box(
      x,
      deckTop + 0.235,
      (f.end + topEnd) / 2,
      0.27,
      0.47,
      topEnd - f.end,
      "#cbc6b9",
    );
  }
  // Preserve the lower courtyard beneath the four access links. From above
  // their decks join the same level as the public square without a jump.
  function galleryRail(x1, z1, x2, z2) {
    const dx = x2 - x1,
      dz = z2 - z1,
      len = Math.hypot(dx, dz);
    const n = Math.max(1, Math.ceil(len / 2.4));
    for (let i = 0; i <= n; i++) {
      const a = i / n;
      rail(
        [x1 + dx * a, deckTop + 0.11, z1 + dz * a],
        [x1 + dx * a, deckTop + 1.02, z1 + dz * a],
        0.031,
      );
    }
    for (const h of [0.5, 1.02])
      rail(
        [x1, deckTop + h, z1],
        [x2, deckTop + h, z2],
        h === 1.02 ? 0.046 : 0.024,
      );
  }
  for (const b of bridges) {
    const w = b.x2 - b.x1,
      d = b.z2 - b.z1;
    box(
      (b.x1 + b.x2) / 2,
      deckTop - 0.19,
      (b.z1 + b.z2) / 2,
      w,
      0.38,
      d,
      "#b5b4aa",
    );
    patch(b.x1, b.x2, b.z1, b.z2, deckTop + 0.004);
    if (w > d) {
      galleryRail(b.x1, b.z1, b.x2, b.z1);
      galleryRail(b.x1, b.z2, b.x2, b.z2);
    } else {
      galleryRail(b.x1, b.z1, b.x1, b.z2);
      galleryRail(b.x2, b.z1, b.x2, b.z2);
    }
  }
  tiled(edgePoints, deckTop + 0.017, groundP, groundUV, paving.terrace.repeat);
  surface(groundP, groundUV, plazaPaving, "北入口与二层广场方格铺地");
  function parapet(a, b) {
    const dx = b[0] - a[0],
      dz = b[1] - a[1],
      len = Math.hypot(dx, dz),
      r = Math.atan2(dx, dz);
    if (len < 0.05) return;
    for (const [h, thick, w] of [
      [0.13, 0.24, 0.47],
      [0.98, 0.18, 0.36],
    ]) {
      place(
        cube,
        standard,
        "#a5a59a",
        (a[0] + b[0]) / 2,
        deckTop + h,
        (a[1] + b[1]) / 2,
        w,
        thick,
        len,
        0,
        r,
      );
    }
    const n = Math.ceil(len / 2.7);
    for (let i = 0; i <= n; i++) {
      const f = i / n;
      box(
        a[0] + dx * f,
        deckTop + 0.55,
        a[1] + dz * f,
        0.24,
        0.87,
        0.24,
        "#a4a498",
      );
    }
  }
  for (const [u1, u2] of [
    [-33.71, -halfWidth - 0.24],
    [halfWidth + 0.24, 36.21],
  ])
    parapet([u1, edgeAt(u1, true)], [u2, edgeAt(u2, true)]);
  for (const [u1, u2] of [
    [-34.56, -4.05],
    [1.44, 35.36],
  ])
    parapet([u1, edgeAt(u1, false)], [u2, edgeAt(u2, false)]);
  for (const side of [-1, 1]) {
    const edge = side < 0 ? westEdge : eastEdge;
    for (const [z1, z2] of [
      [61.2, 74.42],
      [79.0, 115.5],
      [119.84, 123.2],
    ])
      parapet([edge(z1), z1], [edge(z2), z2]);
  }
  // Both banks of the raised walk repeat the same sequence of lawn, low
  // skylight and potted conifer. Leave the gaps aligned with the gallery doors.
  for (const b of beds) {
    const side = Math.sign(b.u),
      inner = b.u - side * (b.w / 2 - 1.1);
    box(b.u, deckTop + 0.10, b.v, b.w, 0.20, b.d, "#a5a18b");
    box(b.u, deckTop + 0.23, b.v, b.w - 0.24, 0.10, b.d - 0.24, "#68824a");
    box(
      b.u,
      deckTop + 0.53,
      b.v + b.d * 0.36,
      b.w - 1.2,
      0.43,
      0.68,
      "#536b38",
    );
    const skyX = b.u - side * 1.6;
    box(skyX, deckTop + 0.45, b.v, 4.1, 0.24, 2.8, "#e0dfcd");
    box(skyX, deckTop + 0.62, b.v, 3.8, 0.12, 2.48, "#87a6b3", metal);
    box(inner, deckTop + 0.65, b.v, 1.15, 0.62, 1.15, "#956b4c");
    for (let i = 0; i < 3; i++)
      place(
        treeTop,
        standard,
        ["#365e50", "#447563", "#54816b"][i],
        inner,
        deckTop + 1.48 + i * 0.65,
        b.v,
        1.08 - i * 0.24,
        1.8 - i * 0.23,
        1.08 - i * 0.24,
      );
  }
  // 内庭旧照与二层平台全景可见钢架沿外侧栏杆布置，避开横向连桥口。
  // https://commons.wikimedia.org/wiki/File:New_Main_Build.jpg
  // https://www.720yun.com/vr/b9ejzgwnvv6?s=15110317
  for (const side of [-1, 1])
    for (const v of [68.4, 109.6]) {
      const x = side * 31.9;
      for (const dx of [-1.5, 1.5])
        for (const dz of [-1.5, 1.5])
          box(
            x + dx,
            deckTop + 1.85,
            v + dz,
            0.14,
            3.35,
            0.14,
            "#566262",
            metal,
          );
      for (const k of [-1.5, 1.5]) {
        box(x + k, deckTop + 3.55, v, 0.16, 0.19, 3.16, "#566262", metal);
        box(x, deckTop + 3.55, v + k, 3.16, 0.19, 0.16, "#566262", metal);
      }
    }
  for (const z of [65, 72.9, 81.1, 89.1, 93.5, 101.6, 105.5, 114, 120])
    box(0, deckTop + 0.031, z, 11.8, 0.018, 0.25, "#a7a899");
  // The apron opens directly onto the road between the two planted verges.
  const driveP = [], driveUV = [];
  tiled([[-28, -41.9], [28, -41.9], [28, -2.9], [-28, -2.9]],
    0.029, driveP, driveUV, paving.entranceDrive.repeat);
  surface(driveP, driveUV, new T.MeshLambertMaterial({ map: pavingTexture("entranceDrive"), side: T.DoubleSide }),
    "北门洞路面");
  for (let u = -26.5; u < 27; u += 3.15)
    box(u, 0.031, -15.45, 1.62, 0.005, 0.12, "#dbd6c9");
  const [stopWest, stopEast] = newMainBusStopPlan.vergeOpening;
  const [crossingWest, crossingEast] = newMainBusStopPlan.crossing;
  // 站台和 A 座过街通道两侧以石缘收边，仅在连续长绿带布置沿街绿篱。
  for (const [west, east] of [[-106.5, -27.5], [27.5, stopWest],
    [stopEast, crossingWest], [crossingEast, 106.5]]) {
    const width = east - west, center = (west + east) / 2;
    box(center, 0.034, -8.7, width, 0.08, 9.7, "#c5bda9");
    if (width > 0.6) box(center, 0.091, -8.7, width - 0.6, 0.045, 9.1, "#83a35b");
    if (width >= 12) box(center, 0.19, -5.3, width - 2.3, 0.19, 0.7, "#658f57");
  }
  for (const { u, v, w, d } of forecourtSeats) {
    box(u, 0.47, v, w, 0.18, d, "#dddccc");
    for (const side of [-1, 1])
      box(u + side * w * 0.34, 0.21, v, 0.33, 0.4, d * 0.8, "#636d76");
  }
  const crown = new T.IcosahedronGeometry(1, 1);
  const crownClusters = [
    [0, 5.95, 0, 3.20, "#4c742f"], [-1.25, 7.1, 0.06, 2.68, "#769547"],
    [1.65, 6.64, -0.94, 2.4, "#5e8436"], [-2.06, 5.79, 0.27, 1.91, "#507537"],
    [0.35, 7.21, 1.7, 2.25, "#7e9a49"], [1.55, 5.53, 1.12, 1.92, "#567c3c"],
    [1.18, 8.05, 0.18, 2.17, "#7a994c"], [0.11, 8.33, -1.3, 1.95, "#769845"],
  ];
  for (const { u, v, mature } of [...courtTrees, ...streetTrees, ...entryTrees]) {
    box(u, 0.09, v, 2.35, 0.18, 2.35, "#babca9");
    box(u, 2.47, v, 0.58, 4.66, 0.58, "#7a6654");
    const spread = mature ? 1.46 : 1;
    const height = (mature ? 1.52 : 0.91) + 0.24 * Math.abs(Math.sin(u + v));
    for (const [x, y, z, r, tint] of crownClusters)
      place(
        crown,
        standard,
        tint,
        u + x * spread,
        y * height,
        v + z * spread,
        r * spread,
        r * 0.9 * height,
        r * spread,
        0,
        v * 0.31,
        0,
      );
  }
  for (const side of [-1, 1])
    for (const v of [72.5, 88.4, 101.3, 113.3]) {
      const u = side * 27.1;
      box(u, deckTop + 0.46, v, 1.04, 0.11, 2.12, "#8b6b58");
      box(u, deckTop + 0.22, v, 0.68, 0.42, 1.49, "#a3a394");
    }
  surface(topPos, topUV, pavement, "花岗岩踏面及二层广场");
  for (const batch of batches.values()) {
    const mesh = new T.InstancedMesh(batch.geo, batch.mat, batch.values.length);
    batch.values.forEach(([m, col], i) => {
      mesh.setMatrixAt(i, m);
      mesh.setColorAt(i, col);
    });
    mesh.castShadow = batch.mat !== light;
    mesh.receiveShadow = true;
    root.add(mesh);
  }
  return root;
}

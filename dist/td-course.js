import * as T from "./vendor/three.module.min.js";
import { areas, buildings } from "./geography.js";

// Xueyuan Road campus, east edge of the blue athletics field. The university's
// illustrated walkthrough shows the north entrance, bronze letters on a blue
// canopy, green chain-link fence, red course and ten apparatus in this order.
// https://www.thepaper.cn/newsDetail_forward_9650942 (Beihang's published photographs)
// https://www.ee.buaa.edu.cn/info/1118/16136.htm (event held on this campus)
// https://global.buaa.edu.cn/en/text/Beihang-Map-2015__International-Division-marked.pdf
// OSM stadium/court data © OpenStreetMap contributors, ODbL. OSM 265008351
// is an OUTDOOR fenced sporting area despite the building=yes tag. Door nodes
// 11824022103 and 11824022102 are respectively the north and south openings.
// The mapped pair of shaped basins at stage 7 and the room/raised platform
// near the south gate corroborate the direction. Intermediate pitches are
// reconstructed from photographs and relative order, not an equipment survey.
const north = [494.8, 611.8],
  south = [502.9, 794.9];
const length = Math.hypot(south[0] - north[0], south[1] - north[1]);
const ux = (south[0] - north[0]) / length,
  uz = (south[1] - north[1]) / length;
const heading = Math.atan2(ux, uz);
function point(x, s) {
  return [
    +(north[0] + uz * x + ux * s).toFixed(3),
    +(north[1] - ux * x + uz * s).toFixed(3),
  ];
}
function local(p) {
  return [
    (p[0] - north[0]) * uz - (p[1] - north[1]) * ux,
    (p[0] - north[0]) * ux + (p[1] - north[1]) * uz,
  ];
}
const outline = areas.find((a) => a.id === "265008351").points;
const footprint = outline.map(local);
const equipmentRoom = buildings.find((b) => b.id === "1215950374");
const basins = areas.filter(
  (a) => a.id === "1215950375" || a.id === "1215950376",
);
const stationList = [
  ["连跳矮墙", 15.5],
  ["肋木屏障", 34],
  ["组合双杠", 47],
  ["V型坡沟", 63],
  ["组合云梯", 81],
  ["独木桥和梅花桩", 99],
  ["跳跃水池", 119],
  ["翻越板墙", 132.8],
  ["鱼跃龙门", 143.8],
  ["登上攀下台", 159.7],
];
export const tdStations = stationList.map(([name, metres], index) => ({
  index: index + 1,
  name,
  metres,
  center: point(-0.45, metres),
  view: point(4.28, metres - 2.1),
}));
export const tdCourse = {
  id: "265008351",
  name: "体能锻炼走廊（TD线）",
  length,
  nominalWidth: 8,
  entrance: north,
  exit: south,
  entranceView: point(0.1, -6.8),
  entranceHeading: heading - Math.PI,
  exitView: point(0.1, length + 5),
  exitHeading: heading,
  stations: tdStations,
};
export function tdStationAt(x, z) {
  if (x < 488 || x > 512 || z < 611 || z > 796) return null;
  const [across, along] = local([x, z]);
  if (across < -4.6 || across > 4.6 || along < 8 || along > 169) return null;
  return tdStations.reduce((nearest, s) =>
    Math.abs(s.metres - along) < Math.abs(nearest.metres - along) ? s : nearest,
  );
}
// The side walk stays inside the chain-link perimeter, outside both ponds
// and outside the footprint of the equipment room. Between room and fence
// there is only ~1 m, retain the explicit intermediate vertices here.
const inside = [
  north,
  point(1.75, 3),
  point(4.24, 7),
  ...tdStations.map((st) => st.view),
  point(4.33, 165.6),
  point(4.1, 174),
  point(1.9, 179),
  south,
];
export const tdCourseRoads = [
  {
    id: "td-north-apron",
    name: "TD线北入口",
    kind: "path",
    width: 2.2,
    points: [[486.6, 598.8], [494.3, 598.5], tdCourse.entranceView, north],
  },
  {
    id: "td-inside",
    name: "TD线参观侧道",
    kind: "path",
    width: 1.0,
    points: inside,
  },
  {
    id: "td-south-apron",
    name: "TD线南出口",
    kind: "path",
    width: 2.2,
    points: [south, tdCourse.exitView, [494.5, 801]],
  },
];
// The fence is split at both public openings. Use these same pieces for the
// rendered mesh and collision, including the existing slight bends of the east side.
const eastR = [
  [5.91, -0.04],
  [5.19, 36.57],
  [4.63, 69.57],
  [4.81, 126.54],
  [4.6, 183.38],
];
const westR = [
  [-4.5, -0.1],
  [-5.0, 183.16],
];
const ends = [
  [
    [westR[0][0], -0.1],
    [-2.45, 0],
  ],
  [[2.45, 0], eastR[0]],
  [
    [westR[1][0], length],
    [-1.85, length],
  ],
  [[1.85, length], eastR.at(-1)],
];
const fences = [
  ...eastR.slice(1).map((b, i) => [eastR[i], b]),
  [westR[0], westR[1]],
  ...ends,
];
export const tdFenceBarriers = fences.map(([a, b]) => {
  const dx = b[0] - a[0],
    ds = b[1] - a[1],
    l = Math.hypot(dx, ds),
    v = (-ds / l) * 0.055,
    w = (dx / l) * 0.055;
  return {
    points: [
      point(a[0] + v, a[1] + w),
      point(b[0] + v, b[1] + w),
      point(b[0] - v, b[1] - w),
      point(a[0] - v, a[1] - w),
    ],
    holes: [],
  };
});

// Body-height obstacles within the ten training areas. Overhead ladder bars are
// traversable underneath, while their feet, the low walls and the chest-height
// parallel bars occupy the same positions as the drawing below.
const equipment = [];
function solid(x, s, w, d) {
  equipment.push({
    points: [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ].map(([i, j]) => point(x + (i * w) / 2, s + (j * d) / 2)),
  });
}
for (const s of [11.6, 15.3, 19]) solid(-0.53, s, 7.25, 0.41);
for (const s of [33.1, 34.8]) solid(-0.4, s, 6.98, 0.14);
for (const x of [-3.48, -2.86, -1.82, -1.2, -0.16, 0.46, 1.5, 2.12])
  solid(x, 47.3, 0.11, 7.16);
for (const x of [-3.7, -1.45, 0.8, 2.9])
  for (const s of [75.4, 85.2]) solid(x, s, 0.16, 0.16);
solid(-0.78, 99.6, 0.25, 8.86);
for (let i = 0; i < 7; i++)
  for (const x of [-3.28, -2.08, 0.65, 2.08])
    solid(x, 95.7 + i * 1.22 + (x > 0 ? 0.28 : 0), 0.36, 0.36);
for (const s of [132.8, 142, 145.5]) solid(-0.48, s, 7.14, 0.31);
export const tdEquipmentBarriers = equipment;
function canvasMap(w, h, paint) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  paint(c.getContext("2d"), w, h);
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
export function addTDCourse(scene) {
  const root = new T.Group();
  root.name = "学院路体能锻炼走廊";
  root.position.set(north[0], 0, north[1]);
  root.rotation.y = heading;
  scene.add(root);
  const boxes = [],
    rods = [],
    tri = [],
    col = [],
    wire = [],
    wireUV = [];
  const blue = "#58a4bf",
    rail = "#4b9dbc",
    wall = "#ceb180",
    green = "#44705e",
    concrete = "#a9b0a9";
  const Y = new T.Vector3(0, 1, 0);
  function box(x, y, s, w, h, d, tint) {
    boxes.push({ p: [x, y, s], scale: [w, h, d], tint });
  }
  function rod(a, b, r, tint) {
    const delta = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]),
      l = delta.length();
    if (!l) return;
    rods.push({
      p: a.map((v, i) => (v + b[i]) / 2),
      scale: [r, l, r],
      q: new T.Quaternion().setFromUnitVectors(Y, delta.normalize()),
      tint,
    });
  }
  function face(a, b, c, tint) {
    const color = new T.Color(tint);
    tri.push(...a, ...b, ...c);
    for (let j = 0; j < 3; j++) col.push(color.r, color.g, color.b);
  }
  function quad(a, b, c, d, tint) {
    face(a, b, c, tint);
    face(a, c, d, tint);
  }
  function surface(ring, y, tint) {
    const v = ring.map(([x, z]) => new T.Vector2(x, z));
    for (const tr of T.ShapeUtils.triangulateShape(v, [])) {
      const [a, b, c] = tr.map((i) => [v[i].x, y, v[i].y]);
      face(c, b, a, tint);
    }
  }
  function floorAt(x, s, w, d, y, tint) {
    box(x, y - 0.025, s, w, 0.05, d, tint);
  }
  function sign(value, w, h, x, y, z, ink, bg) {
    const map = canvasMap(
      960,
      Math.max(84, Math.round((960 * h) / w)),
      (c, cw, ch) => {
        if (bg) {
          c.fillStyle = bg;
          c.fillRect(0, 0, cw, ch);
        }
        c.textAlign = "center";
        c.textBaseline = "middle";
        c.font =
          "bold " +
          Math.round(ch * 0.8) +
          'px "KaiTi","STKaiti","Microsoft YaHei",serif';
        c.shadowColor = "rgba(37,39,32,.7)";
        c.shadowOffsetX = 2;
        c.shadowOffsetY = 3;
        c.fillStyle = ink;
        c.fillText(value, cw / 2, ch * 0.5, cw * 0.98);
      },
    );
    const m = new T.Mesh(
      new T.PlaneGeometry(w, h),
      new T.MeshBasicMaterial({
        map,
        transparent: true,
        alphaTest: 0.1,
        depthWrite: false,
      }),
    );
    m.position.set(x, y, z);
    m.rotation.y = Math.PI;
    root.add(m);
  }
  // Concave polygon excludes neither station 7 nor the service room: their
  // separately modelled geometry and floor finish rise above this rubber base.
  const rubber = canvasMap(192, 192, (c, w, h) => {
    const bits = c.createImageData(w, h);
    let seed = 86278;
    for (let i = 0; i < bits.data.length; i += 4) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const fleck = (seed >>> 24) / 8 - 16;
      bits.data.set(
        [165 + fleck, 94 + fleck * 0.81, 70 + fleck * 0.74, 255],
        i,
      );
    }
    c.putImageData(bits, 0, 0);
  });
  rubber.wrapS = rubber.wrapT = T.RepeatWrapping;
  const groundGeom = new T.BufferGeometry(),
    groundPositions = [],
    groundUV = [];
  for (const ids of T.ShapeUtils.triangulateShape(
    footprint.map(([x, z]) => new T.Vector2(x, z)),
    [],
  )) {
    for (const i of ids.slice().reverse()) {
      const [x, z] = footprint[i];
      groundPositions.push(x, 0.095, z);
      groundUV.push(x / 1.7, z / 1.7);
    }
  }
  groundGeom.setAttribute(
    "position",
    new T.Float32BufferAttribute(groundPositions, 3),
  );
  groundGeom.setAttribute("uv", new T.Float32BufferAttribute(groundUV, 2));
  groundGeom.computeVertexNormals();
  const track = new T.Mesh(
    groundGeom,
    new T.MeshLambertMaterial({ map: rubber, side: T.DoubleSide }),
  );
  track.receiveShadow = true;
  root.add(track);
  for (const a of basins) surface(a.points.map(local), 0.103, "#6b8a87");
  const meshTex = canvasMap(64, 64, (c) => {
    c.clearRect(0, 0, 64, 64);
    c.strokeStyle = "#7f9a87";
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(0, 32);
    c.lineTo(32, 0);
    c.lineTo(64, 32);
    c.lineTo(32, 64);
    c.closePath();
    c.stroke();
  });
  meshTex.wrapS = meshTex.wrapT = T.RepeatWrapping;
  for (const [a, b] of fences) {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const height = 2.7;
    for (const [t, y] of [
      [0, 0.12],
      [1, 0.12],
      [1, height],
      [0, 0.12],
      [1, height],
      [0, height],
    ]) {
      wire.push(a[0] + (b[0] - a[0]) * t, y, a[1] + (b[1] - a[1]) * t);
      wireUV.push((t * len) / 0.18, y / 0.18);
    }
    for (const y of [0.16, height])
      rod([a[0], y, a[1]], [b[0], y, b[1]], 0.041, green);
    const n = Math.ceil(len / 3);
    for (let j = 0; j <= n; j++) {
      const t = j / n,
        x = a[0] + (b[0] - a[0]) * t,
        s = a[1] + (b[1] - a[1]) * t;
      rod([x, 0.1, s], [x, height + 0.06, s], 0.049, green);
    }
  }
  // The field-side photograph shows a translucent blue barrel canopy on the
  // north approach and free-standing gilt characters along its curved lip.
  for (const x of [-3.85, 3.85])
    for (const s of [0.6, 5.4]) rod([x, 0.11, s], [x, 3.08, s], 0.084, blue);
  for (let i = 0; i < 18; i++) {
    const x = -4.2 + (i * 8.4) / 18,
      b = x + 8.4 / 18,
      h = 3.08 + 0.72 * (1 - (x / 4.2) ** 2),
      k = 3.08 + 0.72 * (1 - (b / 4.2) ** 2);
    quad(
      [x, h, 0.28],
      [b, k, 0.28],
      [b, k, 5.65],
      [x, h, 5.65],
      i % 3 ? "#3896b8" : "#4da3c0",
    );
    for (const s of [0.23, 5.7]) rod([x, h, s], [b, k, s], 0.06, "#7d8f92");
    if (i % 3 === 0) rod([x, h, 0.23], [x, h, 5.7], 0.04, "#9bb6bc");
  }
  // Each character follows the curved steel eave. The lettering is a single
  // texture, shaped by the panel below for one draw call.
  const titleMap = canvasMap(1024, 132, (c, w, h) => {
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.font = 'bold 92px "KaiTi","STKaiti","Microsoft YaHei",serif';
    for (const [i, ch] of [..."北航体能锻炼走廊"].entries()) {
      const u = (i + 0.5) / 8;
      c.fillStyle = "#674e26";
      c.fillText(ch, w * u + 2, 66 + 2);
      c.fillStyle = "#ddbc72";
      c.fillText(ch, w * u, 66);
    }
  });
  const title = new T.PlaneGeometry(8.4, 0.75, 20, 1),
    ap = title.attributes.position;
  for (let i = 0; i < ap.count; i++) {
    const x = ap.getX(i);
    ap.setY(i, ap.getY(i) + 3.42 + 0.72 * (1 - (x / 4.2) ** 2));
  }
  {
    const m = new T.Mesh(
      title,
      new T.MeshBasicMaterial({
        map: titleMap,
        transparent: true,
        alphaTest: 0.15,
        side: T.DoubleSide,
      }),
    );
    m.position.z = 0.18;
    m.rotation.y = Math.PI;
    root.add(m);
  }
  sign("安全提示", 1.18, 0.43, -2.99, 2.19, -0.02, "#f0ece0", "#357c8f");

  // Per-station positions and colours follow the university's documentary;
  // the east-hand recess keeps a connected, inspectable bypass.
  // 1 — repeated low vault walls across the direction of travel.
  for (const s of [11.6, 15.3, 19]) {
    box(-0.53, 0.48, s, 7.18, 0.76, 0.38, wall);
    box(-0.53, 0.882, s, 7.25, 0.06, 0.41, "#d9c299");
  }
  // 2 — double climbing screens, each panel carrying multiple horizontal rungs.
  for (const s of [33.1, 34.8]) {
    for (const x of [-3.82, -1.5, 0.8, 3.02])
      rod([x, 0.12, s], [x, 2.46, s], 0.065, blue);
    for (const y of [0.45, 0.8, 1.15, 1.5, 1.85, 2.2, 2.45])
      rod([-3.85, y, s], [3.06, y, s], 0.048, blue);
  }
  // 3 — parallel bars across a shallow, pale-floored section.
  floorAt(-0.53, 47.3, 7.15, 7.35, 0.13, "#bfbbaa");
  for (const x of [-3.48, -2.86, -1.82, -1.2, -0.16, 0.46, 1.5, 2.12]) {
    for (const s of [43.75, 50.85])
      rod([x, 0.14, s], [x, 1.21, s], 0.043, rail);
    rod([x, 1.21, 43.72], [x, 1.21, 50.88], 0.055, blue);
  }
  // 4 — V-shaped side slopes with an exposed red channel at the bottom.
  for (const x of [-3.65, -1.41, 0.83]) {
    quad(
      [x, 0.9, 58],
      [x + 0.84, 0.15, 58],
      [x + 0.84, 0.15, 67.3],
      [x, 0.9, 67.3],
      "#a3c5c9",
    );
    quad(
      [x + 1.36, 0.15, 58],
      [x + 2.15, 0.9, 58],
      [x + 2.15, 0.9, 67.3],
      [x + 1.36, 0.15, 67.3],
      "#85b7c3",
    );
    face([x, 0.9, 58], [x + 0.84, 0.15, 58], [x, 0.15, 58], "#6da4b3");
  }
  // 5 — overhead climbing ladders with several adjacent bays.
  for (const x of [-3.7, -1.45, 0.8, 2.9]) {
    for (const s of [75.4, 85.2]) rod([x, 0.12, s], [x, 2.71, s], 0.069, rail);
    rod([x, 2.71, 75.4], [x, 2.71, 85.2], 0.065, blue);
  }
  for (let s = 75.5; s < 85.3; s += 0.48)
    rod([-3.7, 2.7, s], [2.9, 2.7, s], 0.045, blue);
  // 6 — a narrow beam alongside staggered blue stepping posts.
  floorAt(-0.46, 99.6, 7.3, 9.25, 0.135, "#78928c");
  box(-0.78, 0.49, 99.6, 0.22, 0.19, 8.86, "#94745e");
  for (let i = 0; i < 7; i++)
    for (const x of [-3.28, -2.08, 0.65, 2.08]) {
      const s = 95.7 + i * 1.22 + (x > 0 ? 0.28 : 0),
        h = 0.42 + (i % 3) * 0.037;
      rod([x, 0.15, s], [x, h, s], 0.195, blue);
      rod([x, h, s], [x, h + 0.035, s], 0.195, "#aa846b");
    }
  // 7 — the two distinct stepped water obstacles are separate surveyed ways.
  for (const a of basins) {
    const r = a.points.map(local);
    for (let i = 0; i < r.length; i++) {
      const p = r[i],
        q = r[(i + 1) % r.length];
      rod([p[0], 0.124, p[1]], [q[0], 0.124, q[1]], 0.052, "#8d7f6d");
    }
  }
  // 8 — solid vault wall. The school photographs show both sand and blue surfaces.
  box(-0.48, 0.96, 132.8, 7.1, 1.72, 0.28, "#88b6c2");
  box(-0.48, 1.84, 132.8, 7.14, 0.06, 0.31, "#b5c7c4");
  // 9 — rounded cut-through openings, genuine holes in the wall geometry.
  for (const s of [142.0, 145.5]) {
    const sh = new T.Shape();
    sh.moveTo(-4.02, 0.12);
    sh.lineTo(3.05, 0.12);
    sh.lineTo(3.05, 1.66);
    sh.lineTo(-4.02, 1.66);
    sh.closePath();
    for (const x of [-2.95, -0.62, 1.82]) {
      const hole = new T.Path();
      hole.absellipse(x, 0.82, 0.5, 0.5, 0, Math.PI * 2, true);
      sh.holes.push(hole);
    }
    const g = new T.ExtrudeGeometry(sh, {
      depth: 0.2,
      bevelEnabled: false,
      curveSegments: 20,
    });
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i += 3)
      face(
        ...[i, i + 1, i + 2].map((j) => [p.getX(j), p.getY(j), p.getZ(j) + s]),
        s < 144 ? "#99bcc4" : wall,
      );
    g.dispose();
  }
  // 10 — retain the mapped one-storey equipment room and use the surveyed
  // outline for its deck. The approach ramp, side steps and rails express the
  // documented 登上攀下台; chamber use and dimensions remain in geography.js.
  const room = equipmentRoom.points.map(local),
    deck = equipmentRoom.height;
  surface(room, deck + 0.02, "#9db5b7");
  for (let i = 0; i < room.length; i++) {
    const a = room[i],
      b = room[(i + 1) % room.length];
    quad(
      [a[0], 0.1, a[1]],
      [b[0], 0.1, b[1]],
      [b[0], deck, b[1]],
      [a[0], deck, a[1]],
      "#86aebe",
    );
  }
  quad(
    [-3.65, 0.12, 150.4],
    [1.52, 0.12, 150.4],
    [1.52, deck + 0.02, 157.05],
    [-3.65, deck + 0.02, 157.05],
    "#a6b5b8",
  );
  for (let i = 0; i < 23; i++) {
    const t = i / 23;
    rod(
      [-3.64, 0.14 + t * (deck - 0.1), 150.4 + t * 6.65],
      [1.48, 0.14 + t * (deck - 0.1), 150.4 + t * 6.65],
      0.023,
      "#bec6bc",
    );
  }
  for (let i = 1; i <= 13; i++) {
    const t = i / 13;
    box(
      2.28,
      0.1 + ((deck - 0.1) * t) / 2,
      150.4 + ((i - 0.5) * 6.65) / 13,
      1.42,
      (deck - 0.1) * t,
      6.65 / 13,
      "#9fb6bd",
    );
  }
  for (const x of [-3.7, 3.05]) {
    for (const s of [157.1, 164.5])
      rod([x, deck, s], [x, deck + 1.06, s], 0.065, blue);
    rod([x, deck + 1.06, 157.1], [x, deck + 1.06, 164.55], 0.065, blue);
    rod([x, 0.12, 165.1], [x, deck + 1.0, 165.1], 0.059, blue);
    rod([x + 0.46, 0.12, 165.1], [x + 0.46, deck + 1.0, 165.1], 0.055, blue);
    for (let y = 0.38; y < deck + 1; y += 0.32)
      rod([x, y, 165.11], [x + 0.46, y, 165.11], 0.034, blue);
  }
  const fixed = new T.MeshStandardMaterial({ roughness: 0.78 });
  function inst(geo, parts) {
    const mesh = new T.InstancedMesh(geo, fixed, parts.length),
      o = new T.Object3D(),
      c = new T.Color();
    parts.forEach((p, i) => {
      o.position.fromArray(p.p);
      o.scale.fromArray(p.scale);
      p.q ? o.quaternion.copy(p.q) : o.quaternion.identity();
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
      mesh.setColorAt(i, c.set(p.tint));
    });
    mesh.receiveShadow = true;
    mesh.castShadow = true;
    mesh.computeBoundingSphere();
    root.add(mesh);
  }
  inst(new T.BoxGeometry(), boxes);
  inst(new T.CylinderGeometry(1, 1, 1, 12), rods);
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(tri, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  const structure = new T.Mesh(
    g,
    new T.MeshStandardMaterial({
      vertexColors: true,
      side: T.DoubleSide,
      roughness: 0.82,
    }),
  );
  structure.castShadow = true;
  structure.receiveShadow = true;
  root.add(structure);
  const ng = new T.BufferGeometry();
  ng.setAttribute("position", new T.Float32BufferAttribute(wire, 3));
  ng.setAttribute("uv", new T.Float32BufferAttribute(wireUV, 2));
  const grids = new T.Mesh(
    ng,
    new T.MeshBasicMaterial({
      map: meshTex,
      color: "#8d9f94",
      alphaTest: 0.24,
      side: T.DoubleSide,
    }),
  );
  root.add(grids);
  return root;
}

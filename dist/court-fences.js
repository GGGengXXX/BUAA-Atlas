import * as T from "./vendor/three.module.min.js";
import { areas } from "./geography.js";

// OSM way 190426948: the four open nodes and the locked metal gate belong
// to the compound, not to its fifteen individual basketball courts.
// https://www.openstreetmap.org/way/190426948
// https://bhhq.buaa.edu.cn/info/1019/2778.htm
// https://news.buaa.edu.cn/info/1004/57418.htm (green mesh, posts, mid-rail)
// Heights, bay spacing, mesh pitch and clear opening widths are visual estimates.
const perimeter = areas.find((area) => area.id === "190426948").points;
const height = 3.15;
const nominalBay = 3.05;
const distance = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
const edges = perimeter.map((a, index) => {
  const b = perimeter[(index + 1) % perimeter.length];
  const length = distance(a, b);
  return { a, length, dx: (b[0] - a[0]) / length, dz: (b[1] - a[1]) / length };
});
function pointAt(edge, along, inset = 0) {
  return [
    edge.a[0] + along * edge.dx + inset * edge.dz,
    edge.a[1] + along * edge.dz - inset * edge.dx,
  ];
}
const mappedGates = [
  ["north", "篮球场北入口", 3, [565.5, 626.0], 2.25, "12183249160", true],
  ["volleyball", "排球场连通口", 0, [558.3, 640.7], 1.85, "12183249157", true],
  ["tennis", "网球场连通口", 0, [559.7, 674.5], 1.85, "12183249158", true],
  ["football", "小足球场连通口", 0, [560.2, 686.5], 2.15, "12183249159", true],
  ["east", "东侧锁闭铁门", 2, [608.9, 633.0], 3.0, "12829966653", false],
];
export const courtFenceGates = mappedGates.map(
  ([id, name, side, surveyed, width, node, open]) => {
    const edge = edges[side];
    const along =
      (surveyed[0] - edge.a[0]) * edge.dx + (surveyed[1] - edge.a[1]) * edge.dz;
    return {
      id,
      name,
      side,
      along,
      width,
      open,
      source: "https://www.openstreetmap.org/node/" + node,
      point: pointAt(edge, along),
      inside: pointAt(edge, along, 2.0),
      outside: pointAt(edge, along, -2.0),
    };
  },
);

const spans = [];
for (const [side, edge] of edges.entries()) {
  let start = 0;
  const gates = courtFenceGates
    .filter((g) => g.side === side)
    .sort((a, b) => a.along - b.along);
  for (const gate of gates) {
    const end = gate.along - gate.width / 2;
    spans.push({ edge, start, end });
    start = end + gate.width;
    if (!gate.open) spans.push({ edge, start: end, end: start, gate });
  }
  spans.push({ edge, start, end: edge.length });
}

export const courtFenceObstacles = spans.map(({ edge, start, end }, i) => ({
  id: "basketball-fence-" + i,
  points: [
    pointAt(edge, start - 0.045, -0.14),
    pointAt(edge, start - 0.045, 0.14),
    pointAt(edge, end + 0.045, 0.14),
    pointAt(edge, end + 0.045, -0.14),
  ],
}));

export const courtFenceViews = {
  north: { point: [563.8, 620.5], heading: -2.84, pitch: 0.04, camera: "eye" },
  west: { point: [555.2, 681.9], heading: -2.25, pitch: 0.04, camera: "eye" },
  east: { point: [613.0, 635.2], heading: 1.08, pitch: 0.07, camera: "eye" },
};

// Walking graph only. The two apron approaches join exact OSM sidewalk
// vertices. On the playing surface walkers circulate just inside the perimeter.
const [north, volleyball, tennis, football] = courtFenceGates;
const westSpine = [
  pointAt(edges[0], 2.0, 2.0),
  volleyball.inside,
  tennis.inside,
  football.inside,
  pointAt(edges[0], edges[0].length - 2.0, 2.0),
];
// Two small mapped buildings indent the east touchline at z=680–696.
const eastSpine = [
  pointAt(edges[2], 2.0, 2.0),
  pointAt(edges[2], 90, 2.0),
  pointAt(edges[2], 95, 5.5),
  pointAt(edges[2], 111, 5.5),
  pointAt(edges[2], 117, 2.0),
  pointAt(edges[2], edges[2].length - 2.0, 2.0),
];
const routeLines = [
  [[613.1, 632.8], [612.6, 622.1], north.outside],
  [[611.7, 593.8], [564.4, 595.7], north.outside],
  [north.outside, north.point, north.inside],
  [north.inside, ...westSpine, ...eastSpine, north.inside],
  ...[volleyball, tennis, football].map((g) => [g.outside, g.point, g.inside]),
];
export const courtPassageRoads = routeLines.map((points, i) => ({
  id: "basketball-walk-" + i,
  kind: "path",
  width: 1.5,
  points,
}));

// Bake the original diamond weave once. Alpha-weighted mipmaps preserve the
// green cast at distance without a grid of aliased lines or a solid wall.
function wireTexture() {
  const size = 128;
  const data = new Uint8Array(size * size * 4);
  const seam = (n) => Math.abs(n - Math.round(n));
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = (x + 0.5) / size;
      const v = (y + 0.5) / size;
      const fall = seam(u + v);
      const rise = seam(u - v);
      const strand = Math.min(fall, rise);
      const alpha = Math.min(1, Math.max(0, (0.046 - strand) * 91));
      const shine =
        (fall < rise ? 1 : 0.36) *
        Math.max(0, 1 - Math.abs(strand - 0.017) * 49);
      const k = (y * size + x) * 4;
      data[k] = 32 + 28 * shine;
      data[k + 1] = 83 + 38 * shine;
      data[k + 2] = 67 + 34 * shine;
      data[k + 3] = Math.round(alpha * 243);
    }
  }
  const tex = new T.DataTexture(data, size, size);
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.magFilter = T.LinearFilter;
  tex.minFilter = T.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

export function addCourtFences(scene) {
  const group = new T.Group();
  group.name = "学院路东侧篮球场围网";
  const steel = [],
    galvanized = [],
    positions = [],
    uvs = [],
    indices = [];
  const up = new T.Vector3(0, 1, 0);
  const unit = new T.Vector3();
  const midpoint = new T.Vector3();
  const rotation = new T.Quaternion();
  const scale = new T.Vector3();
  const postKeys = new Set();

  function tube(target, a, y1, b, y2, radius) {
    unit.set(b[0] - a[0], y2 - y1, b[1] - a[1]);
    scale.set(radius, unit.length(), radius);
    rotation.setFromUnitVectors(up, unit.normalize());
    midpoint.set((a[0] + b[0]) / 2, (y1 + y2) / 2, (a[1] + b[1]) / 2);
    target.push(new T.Matrix4().compose(midpoint, rotation, scale));
  }
  function post(p, jamb) {
    const key = p.map((v) => v.toFixed(3)).join(",");
    if (postKeys.has(key)) return;
    postKeys.add(key);
    const radius = jamb ? 0.055 : 0.039;
    tube(steel, p, 0.06, p, height + 0.045, radius);
    tube(steel, p, height + 0.045, p, height + 0.07, radius * 1.08);
    tube(galvanized, p, 0.075, p, 0.105, radius * 2.0);
  }
  function meshPanel(a, b, low, high) {
    const index = positions.length / 3;
    const w = distance(a, b) / 0.12;
    const h = (high - low) / 0.154;
    positions.push(
      a[0],
      low,
      a[1],
      b[0],
      low,
      b[1],
      b[0],
      high,
      b[1],
      a[0],
      high,
      a[1],
    );
    uvs.push(0, 0, w, 0, w, h, 0, h);
    indices.push(index, index + 1, index + 2, index, index + 2, index + 3);
  }
  function shutGate(edge, start, end) {
    const center = (start + end) / 2;
    for (const [u, v] of [
      [start + 0.085, center - 0.022],
      [center + 0.022, end - 0.085],
    ]) {
      const a = pointAt(edge, u),
        b = pointAt(edge, v);
      tube(steel, a, 0.15, a, height - 0.09, 0.027);
      tube(steel, b, 0.15, b, height - 0.09, 0.027);
      for (const y of [0.15, 1.32, height - 0.09])
        tube(steel, a, y, b, y, 0.025);
      meshPanel(a, b, 0.17, height - 0.11);
    }
    for (const t of [start + 0.065, end - 0.065]) {
      const p = pointAt(edge, t);
      for (const y of [0.62, 2.35]) tube(galvanized, p, y, p, y + 0.14, 0.026);
    }
    tube(
      galvanized,
      pointAt(edge, center - 0.15, -0.045),
      1.16,
      pointAt(edge, center + 0.14, -0.045),
      1.16,
      0.019,
    );
  }
  for (const { edge, start, end, gate } of spans) {
    if (gate) {
      shutGate(edge, start, end);
      continue;
    }
    const n = Math.max(1, Math.round((end - start) / nominalBay));
    const a = pointAt(edge, start),
      b = pointAt(edge, end);
    for (let i = 0; i <= n; i++)
      post(pointAt(edge, start + ((end - start) * i) / n), !i || i === n);
    for (const [y, r] of [
      [0.16, 0.008],
      [1.56, 0.022],
      [height, 0.027],
    ])
      tube(steel, a, y, b, y, r);
    meshPanel(a, b, 0.16, height);
  }
  function tubes(name, matrices, color) {
    const obj = new T.InstancedMesh(
      new T.CylinderGeometry(1, 1, 1, 8),
      new T.MeshStandardMaterial({ color, roughness: 0.66, metalness: 0.24 }),
      matrices.length,
    );
    obj.name = name;
    matrices.forEach((matrix, i) => obj.setMatrixAt(i, matrix));
    obj.computeBoundingSphere();
    obj.castShadow = true;
    obj.receiveShadow = true;
    group.add(obj);
  }
  tubes("包塑钢围网立柱及横撑", steel, 0x356751);
  tubes("柱脚、门轴与插销", galvanized, 0x727d72);
  const meshGeometry = new T.BufferGeometry();
  meshGeometry.setAttribute(
    "position",
    new T.Float32BufferAttribute(positions, 3),
  );
  meshGeometry.setAttribute("uv", new T.Float32BufferAttribute(uvs, 2));
  meshGeometry.setIndex(indices);
  meshGeometry.computeVertexNormals();
  const net = new T.Mesh(
    meshGeometry,
    new T.MeshLambertMaterial({
      map: wireTexture(),
      side: T.DoubleSide,
      transparent: true,
      depthWrite: false,
    }),
  );
  net.name = "绿色菱形包塑勾花网";
  net.material.forceSinglePass = true;
  group.add(net);
  scene.add(group);
  return group;
}

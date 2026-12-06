import { northPlazaRoadIds } from "./north/north-plaza.js";
import { trimGroundRibbons } from "../engine/campus-floor.js";
import { courtFenceGates } from "./court-fences.js";
import { campusWalkingRoads as roads } from "./main/main-passages.js";
import { paving, pavingTexture, roadEdgeWidth } from "../kit/paving.js";
import * as T from "three";
import { buildings } from "../data/geography.js";

const surfaces = {
  apron: { type: "sidewalk", depth: 0 },
  sidewalk: { type: "sidewalk", depth: -1 },
  curb: { color: "#c5c1b4", depth: -2 },
  path: { type: "path", depth: -2 },
  asphalt: { type: "asphalt", depth: -3 },
  stripe: { color: "#e8e6da", depth: -4 },
  brick: { type: "brick", depth: -2 },
  gate: { type: "gate", depth: -5 },
};
const groundAngle = -0.033;
const gateAngle = Math.PI / 4 - 0.036;

// Layers share world-aligned UVs at bends and intersections. Road widths are in metres.
export function addStreetSurfaces(scene, renderer) {
  const buckets = new Map();
  const groundRoads = roads.filter((road) => !northPlazaRoadIds.has(road.id));
  const junctions = new Map();
  for (const road of groundRoads) {
    if (road.kind === "path") continue;
    for (let i = 1; i < road.points.length; i++) {
      const a = road.points[i - 1], b = road.points[i];
      const dx = b[0] - a[0], dz = b[1] - a[1];
      const len = Math.hypot(dx, dz);
      if (len < 0.01) continue;
      for (const point of [a, b]) {
        const key = point.join(",");
        if (!junctions.has(key)) junctions.set(key, []);
        junctions.get(key).push({ x: dx / len, z: dz / len, width: road.width });
      }
    }
  }
  function clearance(point, dx, dz) {
    let distance = 0;
    for (const direction of junctions.get(point.join(",")) ?? []) {
      const crossing = Math.abs(dx * direction.z - dz * direction.x);
      if (crossing > 0.66) distance = Math.max(distance, direction.width / 2 + 1);
    }
    return distance;
  }
  function vertex(key, x, y, z) {
    if (!buckets.has(key)) {
      const repeat = paving[surfaces[key].type]?.repeat ?? 1;
      const angle = key === "gate" ? gateAngle : groundAngle;
      buckets.set(key, {
        p: [], uv: [], c: Math.cos(angle) / repeat, s: Math.sin(angle) / repeat,
      });
    }
    const b = buckets.get(key);
    b.p.push(x, y, z);
    b.uv.push(b.c * x + b.s * z, b.s * x - b.c * z);
  }
  function strip(key, a, b, width, y) {
    const dx = b[0] - a[0],
      dz = b[1] - a[1],
      l = Math.hypot(dx, dz);
    if (l < 0.01) return;
    const ox = ((-dz / l) * width) / 2,
      oz = ((dx / l) * width) / 2;
    for (const [p, s] of [
      [a, 1],
      [b, 1],
      [a, -1],
      [a, -1],
      [b, 1],
      [b, -1],
    ])
      vertex(key, p[0] + ox * s, y, p[1] + oz * s);
  }
  function ribbon(key, points, width, y) {
    for (let i = 0; i < points.length; i++) {
      const p = points[i];
      if (i) strip(key, points[i - 1], p, width, y);
      for (let k = 0; k < 12; k++) {
        vertex(key, p[0], y, p[1]);
        for (const n of [k + 1, k]) {
          const t = (n * Math.PI) / 6;
          vertex(
            key,
            p[0] + (Math.cos(t) * width) / 2,
            y,
            p[1] + (Math.sin(t) * width) / 2,
          );
        }
      }
    }
  }
  for (const b of buildings) {
    if (
      ["1368385730", "1368385740", "1368385731"].includes(b.id) ||
      !b.name ||
      b.kind === "gym" ||
      /看台/.test(b.name)
    )
      continue;
    const closed = [...b.points, b.points[0]];
    ribbon("apron", closed, b.kind === "academic" ? 5.2 : 3.2, -0.052);
  }
  // Paved forecourts meet the mapped road outside each entrance.
  for (const [a, b, w] of [
    [[818, 550], [878, 549], 14],
    [[906, 550], [951, 549], 13],
    [[778, 541], [805, 540], 12],
    [[927, 178], [957, 177], 14],
    [[807.99, 177.84], [808.83, 198.5], 22.5],
    [[413, 202.4], [484, 200.5], 6.2],
    [[329, 161], [357, 160], 6],
  ])
    strip("apron", a, b, w, -0.05);
  // Old East Gate apron. Keep it inside the existing road/entrance geometry.
  strip("gate", [1056.1, 262.5], [1073.0, 261.9], 29.4, 0.006);
  // 校名石两侧仅补齐车道与门外广场之间的铺装断口。
  strip("gate", [1042.4, 253.2], [1056.2, 253.2], 4.55, 0.004);
  strip("gate", [1043.1, 272.1], [1056.2, 272.04], 4.55, 0.004);
  // Red-brick apron between the south-road sidewalk and the sports entrances.
  strip("brick", [549, 609.9], [598, 608.1], 25, -0.018);
  const northGate = courtFenceGates.find(({ id }) => id === "north");
  const approach = northGate.point.map((edge, i) => edge + 2.6 * (northGate.outside[i] - edge));
  strip("path", approach, northGate.point, northGate.width, -0.01);
  for (const r of groundRoads) {
    const path = r.kind === "path",
      y = path ? -0.034 : -0.024;
    ribbon("sidewalk", r.points, r.width + roadEdgeWidth(r), -0.045);
    if (!path) ribbon("curb", r.points, r.width + 0.3, -0.037);
    ribbon(path ? "path" : "asphalt", r.points, r.width, y);
    if (r.kind !== "street" || r.width < 8) continue;
    let station = 0;
    for (let i = 1; i < r.points.length; i++) {
      const a = r.points[i - 1],
        b = r.points[i],
        dx = b[0] - a[0],
        dz = b[1] - a[1],
        len = Math.hypot(dx, dz);
      if (len < 0.01) continue;
      const nx = dx / len, nz = dz / len;
      const lo = clearance(a, nx, nz), hi = len - clearance(b, nx, nz);
      function paint(from, to, offset, width) {
        if (to <= from) return;
        strip(
          "stripe",
          [a[0] + nx * from - nz * offset, a[1] + nz * from + nx * offset],
          [a[0] + nx * to - nz * offset, a[1] + nz * to + nx * offset],
          width,
          -0.012,
        );
      }
      const verge = r.width / 2 - 0.26;
      const paintStart = lo > 0 && hi - lo > 9 ? lo + 4.2 : lo;
      const paintEnd = hi < len && hi - lo > 9 ? hi - 4.2 : hi;
      // Crisp zebra crosswalks and stop bars at major street intersections.
      function crosswalk(at, dir) {
        const span = Math.max(0.8, verge - 0.55);
        const step = 0.88;
        for (let off = -span; off <= span + 0.01; off += step) {
          paint(at - 1.35, at + 1.35, off, 0.42);
        }
        const stopAt = at + dir * 2.25;
        const laneLo = dir > 0 ? -verge + 0.25 : 0.25;
        const laneHi = dir > 0 ? -0.25 : verge - 0.25;
        strip(
          "stripe",
          [a[0] + nx * stopAt - nz * laneLo, a[1] + nz * stopAt + nx * laneLo],
          [a[0] + nx * stopAt - nz * laneHi, a[1] + nz * stopAt + nx * laneHi],
          0.26,
          -0.012,
        );
      }
      if (lo > 0 && hi - lo > 9) crosswalk(lo + 1.35, 1);
      if (hi < len && hi - lo > 9) crosswalk(hi - 1.35, -1);
      for (const offset of [-verge, verge]) paint(paintStart, paintEnd, offset, 0.11);
      for (
        let mark = Math.ceil((station - 2.5) / 9) * 9;
        mark < station + len;
        mark += 9
      ) {
        paint(
          Math.max(paintStart, mark - station),
          Math.min(paintEnd, mark + 2.5 - station),
          0,
          0.13,
        );
      }
      station += len;
    }
  }
  const maps = new Map();
  const anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  for (const [key, { p, uv }] of buckets) {
    const { type, color, depth } = surfaces[key];
    if (type && !maps.has(type)) maps.set(type, pavingTexture(type, anisotropy));
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
    g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    g.computeVertexNormals();
    const m = new T.MeshLambertMaterial({
      side: T.DoubleSide,
      ...(type ? { map: maps.get(type) } : { color }),
    });
    // Depth bias preserves the metre-scale surface order in the distant orthographic view.
    m.polygonOffset = true;
    m.polygonOffsetFactor = -1;
    m.polygonOffsetUnits = depth;
    trimGroundRibbons(m);
    const mesh = new T.Mesh(g, m);
    mesh.receiveShadow = true;
    scene.add(mesh);
  }
}

import { northPlazaRoadIds } from "./north-plaza.js";
import { trimGroundRibbons } from "./campus-floor.js";
import { campusWalkingRoads as roads } from "./main-passages.js";
import * as T from "./vendor/three.module.min.js";
import { buildings } from "./geography.js";

function surfaceTexture(kind, renderer) {
  const canvas = document.createElement("canvas"),
    size = 256;
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d"),
    img = ctx.createImageData(size, size);
  let seed = 9471;
  const random = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const base =
    kind === "asphalt"
      ? [129, 131, 126]
      : kind === "edge"
        ? [174, 174, 162]
        : [188, 182, 164];
  for (let i = 0; i < img.data.length; i += 4) {
    const n = (random() - 0.5) * (kind === "asphalt" ? 32 : 18);
    for (let j = 0; j < 3; j++) img.data[i + j] = base[j] + n;
    img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  if (kind !== "asphalt") {
    const h = 32,
      w = 64;
    for (let j = 0; j <= Math.ceil(size / h); j++)
      for (let i = -1; i <= size / w; i++) {
        const x = i * w + ((j % 2) * w) / 2,
          y = j * h;
        ctx.fillStyle = "rgba(60,59,51," + (0.02 + random() * 0.055) + ")";
        ctx.fillRect(x, y, w, 32);
        ctx.fillStyle = "rgba(74,74,64,.30)";
        ctx.fillRect(x, y, 1.4, 32);
        ctx.fillRect(x, y, w, 1.4);
        ctx.fillStyle = "rgba(234,231,211,.38)";
        ctx.fillRect(x + 1.6, y + 1.6, w - 2, 1);
      }
  }
  const t = new T.CanvasTexture(canvas);
  t.colorSpace = T.SRGBColorSpace;
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  return t;
}
// Layers share world-aligned UVs at bends and intersections. Survey widths are in metres.
export function addStreetSurfaces(scene, renderer) {
  const buckets = new Map();
  function vertex(key, x, y, z) {
    if (!buckets.has(key)) buckets.set(key, { p: [], uv: [] });
    const b = buckets.get(key);
    b.p.push(x, y, z);
    b.uv.push(x / 3.2, -z / 3.2);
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
  for (const r of roads) {
    if (northPlazaRoadIds.has(r.id)) continue;
    const path = r.kind === "path",
      y = path ? -0.034 : -0.024;
    ribbon("edge", r.points, r.width + (path ? 0.33 : 1.75), -0.045);
    if (r.name === "校园南路" && r.kind === "street") {
      for (let i = 1; i < r.points.length; i++) {
        const a = r.points[i - 1],
          b = r.points[i],
          mid = (a[0] + b[0]) / 2;
        ribbon(
          mid > 815 && mid < 1070 ? "southAsphalt" : "asphalt",
          [a, b],
          r.width,
          y,
        );
      }
    } else ribbon(path ? "paving" : "asphalt", r.points, r.width, y);
    if (r.kind !== "street" || r.width < 8) continue;
    let station = 0;
    for (let i = 1; i < r.points.length; i++) {
      const a = r.points[i - 1],
        b = r.points[i],
        dx = b[0] - a[0],
        dz = b[1] - a[1],
        len = Math.hypot(dx, dz);
      if (!len) continue;
      for (
        let mark = Math.ceil((station - 2.5) / 9) * 9;
        mark < station + len;
        mark += 9
      ) {
        const lo = Math.max(0, mark - station),
          hi = Math.min(len, mark + 2.5 - station);
        if (hi <= lo) continue;
        strip(
          "stripe",
          [a[0] + (dx * lo) / len, a[1] + (dz * lo) / len],
          [a[0] + (dx * hi) / len, a[1] + (dz * hi) / len],
          0.12,
          -0.012,
        );
      }
      station += len;
    }
  }
  for (const [key, { p, uv }] of buckets) {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
    g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    g.computeVertexNormals();
    const m = new T.MeshLambertMaterial({
      side: T.DoubleSide,
      ...(key === "stripe"
        ? { color: "#d9d6bf" }
        : key === "southAsphalt"
          ? { color: "#596573", map: surfaceTexture("asphalt", renderer) }
          : { map: surfaceTexture(key, renderer) }),
    });
    // Depth bias preserves the metre-scale surface order in the distant orthographic view.
    m.polygonOffset = true;
    m.polygonOffsetFactor = -1;
    m.polygonOffsetUnits = {
      apron: 0,
      edge: -1,
      paving: -2,
      asphalt: -3,
      southAsphalt: -3,
      stripe: -4,
    }[key];
    trimGroundRibbons(m);
    const mesh = new T.Mesh(g, m);
    mesh.receiveShadow = true;
    scene.add(mesh);
  }
}

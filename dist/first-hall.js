import * as T from "./vendor/three.module.min.js";
import { buildings } from "./geography.js";

// 北航总务部竣工照片、规划图及东立面效果图
// https://zwb.buaa.edu.cn/info/1289/3243.htm
// https://zwb.buaa.edu.cn/__local/A/9E/6F/B19C532D1AF43CB10A7A2511393_B96778EE_C136A.png
// https://www.openstreetmap.org/way/814254433
// Five storeys are documented. Storey/trim heights are proportional estimates.
// The east wing setback and equipment layout follow the overhead World Imagery
// view at 39.9842N, 116.3420E. All rendered materials are generated locally.
export const firstHallId = "814254433";
export const firstHallViews = {
  corner: { point: [665.8, 144.8], heading: 0.75, pitch: 0.32, camera: "eye" },
  courtyard: {
    point: [662.0, 117.0],
    heading: 1.18,
    pitch: 0.24,
    camera: "eye",
  },
  south: {
    point: [631.93, 140.35],
    heading: 0.042,
    pitch: 0.17,
    camera: "eye",
  },
};
const footprint = buildings.find((b) => b.id === firstHallId).points;
const W = 33.32,
  D = 45.86,
  mainW = 28.22;
function site(u, v) {
  const a = u / W,
    b = v / D;
  return [0, 1].map(
    (k) =>
      (1 - b) * (footprint[3][k] * (1 - a) + footprint[2][k] * a) +
      b * (footprint[0][k] * (1 - a) + footprint[1][k] * a),
  );
}
function wallFrame(a, b) {
  const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const dx = (b[0] - a[0]) / length,
    dz = (b[1] - a[1]) / length;
  return {
    length,
    point: (t, offset) => [
      a[0] + t * dx + offset * dz,
      a[1] + t * dz - offset * dx,
    ],
  };
}
const courtyardWall = wallFrame(site(W, 2.18), site(W, D - 2.18));
const portalWidth = 16.1;
const pierStations = [-1, 1].map(
  (side) => courtyardWall.length / 2 + side * (portalWidth / 2 - 0.21),
);
export const firstHallPierObstacles = pierStations.map((station, index) => ({
  id: firstHallId + "-pier-" + index,
  points: [
    [-0.33, 0.84],
    [0.33, 0.84],
    [0.33, 0],
    [-0.33, 0],
  ].map(([t, offset]) => courtyardWall.point(station + t, offset)),
}));
function texture(size, repeat, paint) {
  const pixels = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const col = paint(x / size, y / size, x, y);
      const k = 4 * (x + y * size);
      for (let channel = 0; channel < 3; channel++)
        pixels[k + channel] = Math.max(0, Math.min(255, col[channel]));
      pixels[k + 3] = 255;
    }
  const t = new T.DataTexture(pixels, size, size);
  t.colorSpace = T.SRGBColorSpace;
  if (repeat) t.wrapS = t.wrapT = T.RepeatWrapping;
  t.magFilter = T.LinearFilter;
  t.minFilter = T.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 8;
  t.needsUpdate = true;
  return t;
}
function materials() {
  const stone = texture(256, true, (u, v, x, y) => {
    const seam = x < 2 || y < 2 ? 24 : x === 2 || y === 2 ? 9 : 0;
    const grain = ((Math.imul(x + 17, y + 39) ^ Math.imul(y, 97)) & 7) - 4;
    const n = 247 - seam + grain + 1.4 * Math.sin(u * 29 + v * 24);
    return [n, n - 1, n - 4];
  });
  const glass = texture(160, false, (u, v) => {
    const skyline = 0.17 + 0.043 * Math.sin(u * 8) + 0.02 * Math.sin(u * 26);
    const shade = Math.min(1, Math.max(0, (skyline - v) * 10)) * -7;
    const cloud =
      Math.max(0, Math.sin(7 * u + 9 * v) + Math.cos(3 * u - 13 * v) - 0.75) *
      5;
    return [
      89 + v * 73 + shade + cloud,
      116 + v * 72 + shade + cloud,
      139 + v * 69 + shade + cloud,
    ];
  });
  return {
    stone: new T.MeshStandardMaterial({
      map: stone,
      vertexColors: true,
      roughness: 0.9,
    }),
    trim: new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.72 }),
    glass: new T.MeshStandardMaterial({
      map: glass,
      vertexColors: true,
      roughness: 0.45,
      metalness: 0.055,
    }),
    roof: new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.88 }),
  };
}

export function addFirstHall(scene) {
  const group = new T.Group();
  group.name = "学院路第一馆";
  const mats = materials(),
    batches = {};
  for (const key of Object.keys(mats))
    batches[key] = { p: [], n: [], c: [], uv: [], idx: [] };
  const colors = new Map();
  const v1 = new T.Vector3(),
    v2 = new T.Vector3();
  function quad(type, color, a, b, c, d) {
    const bag = batches[type],
      offset = bag.p.length / 3;
    const across = v1.set(c[0] - b[0], c[1] - b[1], c[2] - b[2]);
    const along = v2.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const width = across.length(),
      height = along.length();
    if (!width || !height) return;
    const normal = along.cross(across).normalize();
    const col = colors.get(color) ?? new T.Color(color);
    colors.set(color, col);
    for (const p of [a, b, c, d]) {
      bag.p.push(...p);
      bag.n.push(normal.x, normal.y, normal.z);
      bag.c.push(col.r, col.g, col.b);
    }
    const s = type === "stone" ? width / 1.17 : 1;
    const t = type === "stone" ? height / 1.06 : 1;
    bag.uv.push(0, 0, 0, t, s, t, s, 0);
    bag.idx.push(
      offset,
      offset + 1,
      offset + 2,
      offset,
      offset + 2,
      offset + 3,
    );
  }
  function volume(ring, low, high, type, color) {
    const a = ring.map(([x, z]) => [x, low, z]);
    const b = ring.map(([x, z]) => [x, high, z]);
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      quad(type, color, a[i], b[i], b[j], a[j]);
    }
    quad(type, color, b[0], b[3], b[2], b[1]);
    quad(type, color, a[0], a[1], a[2], a[3]);
  }
  function slab(u1, u2, v1, v2, low, high, type, color) {
    volume(
      [site(u1, v1), site(u2, v1), site(u2, v2), site(u1, v2)],
      low,
      high,
      type,
      color,
    );
  }
  function face(u1, v1, u2, v2) {
    return wallFrame(site(u1, v1), site(u2, v2));
  }
  function panel(f, t, width, low, high, inner, outer, type, color) {
    const l = t - width / 2,
      r = t + width / 2;
    volume(
      [
        f.point(l, outer),
        f.point(r, outer),
        f.point(r, inner),
        f.point(l, inner),
      ],
      low,
      high,
      type,
      color,
    );
  }
  const stone = "#e6e9e7",
    reveal = "#c4ccca",
    sill = "#c3cac8";
  const dark = "#333c3d",
    spandrel = "#465154",
    metal = "#647071";
  const floors = [0.12, 4.24, 8.33, 12.42, 16.5, 20.58];
  slab(0, mainW, 0, D, 0.03, 21.86, "stone", stone);
  slab(mainW - 0.15, W, 2.18, D - 2.18, 0.03, 20.88, "stone", stone);
  const south = face(mainW, D, 0, D);
  const north = face(0, 0, mainW, 0);
  const east = courtyardWall;
  const west = face(0, D, 0, 0);
  const endWidth = south.length;
  const sideLength = east.length;

  function doorBank(f, t, width, count, top, outer) {
    panel(f, t, width, 0.1, top, outer - 0.1, outer, "trim", dark);
    const bay = (width - 0.18) / count;
    for (let i = 0; i < count; i++) {
      const c = t + (i + 0.5 - count / 2) * bay;
      panel(
        f,
        c,
        bay - 0.085,
        0.3,
        2.35,
        outer,
        outer + 0.035,
        "glass",
        "#bdcbca",
      );
      panel(
        f,
        c,
        bay - 0.085,
        2.46,
        top - 0.095,
        outer,
        outer + 0.035,
        "glass",
        "#d1dcdd",
      );
      panel(
        f,
        c,
        bay - 0.08,
        0.13,
        0.33,
        outer + 0.025,
        outer + 0.055,
        "trim",
        "#65716e",
      );
      const handle = c + (i % 2 === 0 ? 1 : -1) * (bay / 2 - 0.16);
      panel(
        f,
        handle,
        0.035,
        0.9,
        1.5,
        outer + 0.05,
        outer + 0.12,
        "trim",
        "#bec5ba",
      );
    }
  }
  function windows(f, count, frontage) {
    const bay = (f.length - 0.38) / count;
    for (let i = 0; i < count; i++) {
      const center = 0.19 + bay * (i + 0.5);
      const w = bay * (frontage === "east" ? 0.63 : 0.56);
      for (let floor = 0; floor < 5; floor++) {
        if (frontage === "east" && floor < 2 && Math.abs(i - 4) < 2) continue;
        if (frontage === "south" && floor === 0 && i === 2) {
          // Mapped node [631.64,133.59] sits in a ground-floor window bay.
          const sw = footprint[0],
            se = footprint[1];
          const u = ((631.64 - sw[0]) / (se[0] - sw[0])) * W;
          doorBank(f, endWidth * (1 - u / mainW), 2.45, 2, 3.43, 0.22);
          continue;
        }
        const base = floors[floor],
          top = floors[floor + 1];
        const bottom = base + (floor ? 0.29 : 0.54),
          head = top - 0.31;
        panel(
          f,
          center,
          w + 0.19,
          bottom - 0.12,
          head + 0.12,
          -0.01,
          0.16,
          "trim",
          reveal,
        );
        panel(f, center, w, bottom, head, 0.12, 0.21, "trim", dark);
        panel(
          f,
          center,
          w - 0.12,
          bottom + 0.085,
          bottom + 0.33,
          0.21,
          0.235,
          "trim",
          spandrel,
        );
        const tone = ["#e1e8e7", "#cad7da", "#e8edee", "#d7dede"][
          (i * 3 + floor) % 4
        ];
        panel(
          f,
          center,
          w - 0.15,
          bottom + 0.35,
          head - 0.09,
          0.21,
          0.236,
          "glass",
          tone,
        );
        panel(
          f,
          center + w * 0.095,
          0.037,
          bottom + 0.32,
          head - 0.06,
          0.238,
          0.258,
          "trim",
          metal,
        );
        panel(
          f,
          center,
          w - 0.1,
          head - 0.55,
          head - 0.515,
          0.236,
          0.259,
          "trim",
          metal,
        );
        panel(
          f,
          center,
          w + 0.16,
          bottom - 0.12,
          bottom - 0.045,
          0.03,
          0.31,
          "trim",
          sill,
        );
      }
    }
    panel(f, f.length / 2, f.length, 4.17, 4.35, -0.02, 0.27, "trim", sill);
    panel(
      f,
      f.length / 2,
      f.length,
      0.11,
      0.33,
      -0.03,
      0.07,
      "stone",
      "#a7a9a1",
    );
  }
  windows(east, 9, "east");
  windows(south, 6, "south");
  windows(north, 6, "north");
  windows(west, 10, "west");
  // The short return between the two roof lines has one narrow glazed bay.
  for (const f of [
    face(mainW, 0, mainW, 2.18),
    face(mainW, D - 2.18, mainW, D),
  ]) {
    for (let floor = 0; floor < 5; floor++) {
      const low = floors[floor] + 0.45,
        high = floors[floor + 1] - 0.33;
      panel(
        f,
        f.length / 2,
        f.length - 0.28,
        low,
        high,
        0.025,
        0.13,
        "trim",
        dark,
      );
      panel(
        f,
        f.length / 2,
        f.length - 0.42,
        low + 0.26,
        high - 0.08,
        0.13,
        0.15,
        "glass",
        "#d6deda",
      );
    }
  }
  // Glazed two-storey entrance facing the courtyard. Its piers stand at
  // the outer edge of the slab, leaving a clear sheltered path to the doors.
  const middle = sideLength / 2,
    portalW = portalWidth;
  panel(east, middle, portalW, 0.09, 7.77, -0.04, 0.25, "trim", dark);
  const screenWidth = portalW - 0.95;
  for (let j = 0; j < 10; j++) {
    const c = middle + ((j - 4.5) * screenWidth) / 10,
      w = screenWidth / 10 - 0.052;
    panel(east, c, w, 3.14, 5.11, 0.25, 0.276, "glass", "#c1cecc");
    panel(east, c, w, 5.26, 7.35, 0.25, 0.276, "glass", "#d4dedb");
    if (j < 3 || j > 6)
      panel(east, c, w, 0.38, 3.0, 0.25, 0.276, "glass", "#a3b6b1");
  }
  doorBank(east, middle, screenWidth * 0.4, 4, 3.07, 0.29);
  panel(east, middle, portalW + 0.45, 7.37, 8.35, 0.0, 0.84, "stone", stone);
  for (const station of pierStations)
    panel(east, station, 0.66, 0.11, 7.61, 0.0, 0.84, "stone", stone);
  panel(east, middle, portalW - 1.0, 4.11, 4.32, 0.16, 2.0, "trim", "#7d8986");
  panel(east, middle, portalW - 1.0, 4.32, 4.42, 0.16, 2.04, "trim", "#c3ccc6");
  for (let j = 0; j <= 5; j++)
    panel(
      east,
      middle + (j - 2.5) * 2.6,
      0.1,
      3.97,
      4.12,
      0.2,
      1.91,
      "trim",
      "#697774",
    );

  // Stepped cream cornice, darker attic openings and closely spaced modillions
  // on the slightly taller pavilion show up clearly from the southeast corner.
  slab(-0.09, mainW + 0.09, -0.12, D + 0.12, 20.55, 20.77, "trim", "#d4d1c2");
  for (const [f, count] of [
    [south, 13],
    [north, 13],
    [west, 21],
  ]) {
    for (let i = 0; i < count; i++) {
      const t = ((i + 0.5) * f.length) / count;
      panel(f, t, 0.74, 20.82, 21.4, 0.005, 0.062, "trim", "#6d756e");
      panel(f, t, 0.54, 20.87, 21.38, 0.062, 0.075, "trim", "#515951");
    }
    const teeth = Math.round(f.length / 0.68);
    for (let j = 0; j < teeth; j++)
      panel(
        f,
        ((j + 0.5) * f.length) / teeth,
        0.24,
        21.48,
        21.74,
        0.04,
        0.43,
        "stone",
        stone,
      );
  }
  slab(-0.37, mainW + 0.37, -0.4, D + 0.4, 21.69, 21.83, "trim", "#bcbbae");
  slab(-0.49, mainW + 0.49, -0.52, D + 0.52, 21.83, 22.02, "stone", "#ede9d8");
  slab(-0.52, mainW + 0.52, -0.55, D + 0.55, 22.02, 22.1, "trim", "#92968d");
  slab(mainW, W + 0.28, 1.9, D - 1.9, 20.7, 20.94, "trim", "#cfcec1");
  slab(mainW, W + 0.34, 1.84, D - 1.84, 20.94, 21.02, "trim", "#949991");
  slab(0.29, mainW - 0.29, 0.3, D - 0.3, 22.1, 22.12, "roof", "#909387");
  slab(mainW + 0.22, W - 0.22, 2.46, D - 2.46, 21.02, 21.04, "roof", "#bab8a9");
  for (const [u1, u2, v1, v2] of [
    [8.9, 21.5, 7.0, 18.7],
    [10.8, 21.6, 24.5, 34.7],
  ]) {
    slab(u1, u2, v1, v2, 22.1, 23.48, "stone", "#bfc0b1");
    slab(
      u1 - 0.14,
      u2 + 0.14,
      v1 - 0.14,
      v2 + 0.14,
      23.48,
      23.6,
      "roof",
      "#d2cfbd",
    );
  }
  function vent(u, v, w, d) {
    slab(u, u + w, v, v + d, 22.12, 22.37, "roof", "#687269");
    slab(
      u + 0.08,
      u + w - 0.08,
      v + 0.08,
      v + d - 0.08,
      22.37,
      22.94,
      "roof",
      "#bfc2b6",
    );
    const n = Math.max(4, Math.round(d / 0.25));
    for (let i = 1; i < n; i++) {
      const z = v + (i * d) / n;
      slab(
        u + 0.26,
        u + w - 0.26,
        z - 0.046,
        z + 0.046,
        22.94,
        22.96,
        "roof",
        "#758078",
      );
    }
  }
  for (let i = 0; i < 7; i++) vent(1.25, 2.2 + i * 2.05, 3.8, 1.58);
  for (let i = 0; i < 4; i++) vent(1.38, 34.2 + i * 2.04, 3.25, 1.55);
  for (let i = 0; i < 3; i++) vent(11.85 + i * 3.2, 36.5, 2.25, 6.4);

  for (const [type, data] of Object.entries(batches)) {
    const geometry = new T.BufferGeometry();
    geometry.setAttribute("position", new T.Float32BufferAttribute(data.p, 3));
    geometry.setAttribute("normal", new T.Float32BufferAttribute(data.n, 3));
    geometry.setAttribute("color", new T.Float32BufferAttribute(data.c, 3));
    geometry.setAttribute("uv", new T.Float32BufferAttribute(data.uv, 2));
    geometry.setIndex(data.idx);
    geometry.computeBoundingSphere();
    const mesh = new T.Mesh(geometry, mats[type]);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
  }
  scene.add(group);
  return group;
}

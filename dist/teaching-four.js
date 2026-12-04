import * as T from "./vendor/three.module.min.js";
import { buildings } from "./geography.js";

// Renovated south elevation and hall, 24 October 2025.
// https://zwb.buaa.edu.cn/info/1538/5263.htm
// https://zwb.buaa.edu.cn/__local/4/24/28/A70D127D2E596494A199FFE7EDB_4B7A1E9F_2EEC7.jpeg
// https://zwb.buaa.edu.cn/__local/5/00/DB/3C3DBC7B25CF23B600B7C0F1F4C_72022B43_1ABF4.jpeg
// The four-storey bar, three-storey side wings and ground-level porch align with
// OSM way 265003801 and overhead imagery. Heights and joinery are photo estimates.
const id = "265003801";
const building = buildings.find((b) => b.id === id);
const origin = [807.99, 177.84];
const yaw = Math.atan2(0.9, 24.1),
  co = Math.cos(yaw),
  si = Math.sin(yaw);
const world = (x, z) => [
  origin[0] + co * x + si * z,
  origin[1] - si * x + co * z,
];
const local = ([x, z]) => [
  (x - origin[0]) * co - (z - origin[1]) * si,
  (x - origin[0]) * si + (z - origin[1]) * co,
];
const pierCenters = [-10.62, -6.78, -2.27, 2.27, 6.78, 10.62];
const pierDepth = 0.85,
  pierWidth = 0.69,
  pierZ = -0.43,
  rear = -5.91;
const landing = 0.65,
  stairFront = 1.78,
  tread = 0.35;
const doors = [-4.52, 0, 4.52],
  skin = "#e6ddc9",
  edge = "#d2c5b1",
  base = "#c6bbaa";
const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
const fourGround = [0, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15].map(
  (i) => building.points[i],
);

export function fourGroundShapes(b) {
  if (b.id !== id) return [b];
  return [
    { ...b, points: fourGround },
    ...pierCenters.map((x, i) => ({
      id: id + "-porch-pier-" + i,
      points: [
        [x - pierWidth / 2, pierZ - pierDepth / 2],
        [x + pierWidth / 2, pierZ - pierDepth / 2],
        [x + pierWidth / 2, pierZ + pierDepth / 2],
        [x - pierWidth / 2, pierZ + pierDepth / 2],
      ].map(([u, v]) => world(u, v)),
    })),
  ];
}
export function fourFloor(x, z) {
  const [u, v] = local([x, z]);
  if (Math.abs(u) > 12.1 || v < rear - 0.06 || v > stairFront) return 0;
  return v <= 0.03
    ? landing
    : Math.min(5, 1 + Math.floor((stairFront - v) / tread)) * 0.13;
}
export const fourViews = {
  elevation: {
    point: world(0, 29.8),
    heading: yaw,
    pitch: 0.17,
    camera: "eye",
  },
  south: { point: [808.6, 193.6], heading: yaw, pitch: 0.38, camera: "eye" },
  porch: { point: [808.3, 183.3], heading: yaw, pitch: 0.2, camera: "eye" },
  threshold: {
    point: world(0, -3.65),
    heading: yaw,
    pitch: 0.13,
    camera: "eye",
  },
};

function texture(w, h, draw, repeat = false) {
  const p = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const c = draw((x + 0.5) / w, (y + 0.5) / h, x, y),
        i = 4 * (x + w * y);
      for (let j = 0; j < 3; j++) p[i + j] = clamp(c[j], 0, 255);
      p[i + 3] = 255;
    }
  const t = new T.DataTexture(p, w, h);
  if (repeat) t.wrapS = t.wrapT = T.RepeatWrapping;
  t.colorSpace = T.SRGBColorSpace;
  t.magFilter = T.LinearFilter;
  t.minFilter = T.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 8;
  t.needsUpdate = true;
  return t;
}
function hash(x, y) {
  let n = Math.imul(x + 721, 174997) + Math.imul(y + 413, 257053);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}
function noise(x, y) {
  const a = Math.floor(x),
    b = Math.floor(y),
    u = x - a,
    v = y - b;
  const smooth = (q) => q * q * (3 - 2 * q),
    s = smooth(u),
    t = smooth(v);
  return (
    (hash(a, b) * (1 - s) + hash(a + 1, b) * s) * (1 - t) +
    (hash(a, b + 1) * (1 - s) + hash(a + 1, b + 1) * s) * t
  );
}
function facadeMaterials() {
  const stone = texture(
    256,
    256,
    (u, v, x, y) => {
      const h = Math.min(v, 1 - v),
        offset = y > 127 ? 0.5 : 0;
      const side = (u + offset) % 1,
        vertical = Math.min(side, 1 - side);
      const seam =
        Math.min(h, Math.abs(v - 0.5)) < 0.0035
          ? 17
          : vertical < 0.0028
            ? 12
            : 0;
      const n = 248 - seam + (hash(x, y) - 0.5) * 6 + noise(u * 9, v * 5) * 1.8;
      return [n, n - 0.5, n - 1.2];
    },
    true,
  );
  const reflected = texture(512, 256, (u, v) => {
    const layers =
      noise(u * 12 + 0.5, v * 6) * 0.45 +
      noise(u * 38, v * 27) * 0.3 +
      noise(u * 104, v * 78) * 0.16 +
      noise(u * 230, v * 153) * 0.09;
    const skyline = 0.55 + 0.21 * Math.sin(u * 9.1) + 0.1 * Math.sin(u * 29.8);
    const leaves = clamp((skyline - v + layers - 0.47) * 4.6, 0, 1);
    const lit = clamp((layers - 0.47) * 8, 0, 1),
      sky = [135 + 29 * v, 165 + 23 * v, 175 + 23 * v];
    const tree = [40 + 15 * lit, 64 + 19 * lit, 63 + 13 * lit];
    return sky.map((c, i) => c * (1 - leaves) + tree[i] * leaves);
  });
  const lattice = texture(
    96,
    96,
    (u, v) => {
      const a = (u * 4) % 1,
        b = (v * 4) % 1,
        m = Math.min(a, b, 1 - a, 1 - b);
      const cross =
        m < 0.09 ||
        ((Math.abs(a - 0.5) < 0.062 || Math.abs(b - 0.5) < 0.062) && m < 0.23);
      const k = hash(Math.floor(u * 93), Math.floor(v * 93)) * 9;
      return cross
        ? [157 + k, 79 + k, 66 + k]
        : [91 + k * 0.6, 40 + k * 0.5, 38 + k * 0.5];
    },
    true,
  );
  return {
    wall: new T.MeshLambertMaterial({ map: stone, vertexColors: true }),
    solid: new T.MeshLambertMaterial({ vertexColors: true }),
    glass: new T.MeshStandardMaterial({
      map: reflected,
      vertexColors: true,
      roughness: 0.39,
      metalness: 0.08,
    }),
    screen: new T.MeshLambertMaterial({ map: lattice, vertexColors: true }),
    doorGlass: new T.MeshStandardMaterial({
      color: "#aebfb8",
      transparent: true,
      opacity: 0.31,
      depthWrite: false,
      roughness: 0.44,
      metalness: 0.08,
      side: T.DoubleSide,
    }),
  };
}
function makeBuilder(group, mats) {
  const batches = {};
  for (const t of Object.keys(mats))
    batches[t] = { p: [], n: [], colors: [], uv: [], ind: [] };
  const colCache = new Map(),
    v1 = new T.Vector3(),
    v2 = new T.Vector3();
  function quad(a, b, c, d, type, color, uvRect = null) {
    const pack = batches[type],
      i = pack.p.length / 3;
    v1.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    v2.set(c[0] - b[0], c[1] - b[1], c[2] - b[2]);
    const h = v1.length(),
      w = v2.length();
    if (h < 0.0001 || w < 0.0001) return;
    v1.cross(v2).normalize();
    const tint = colCache.get(color) ?? new T.Color(color);
    colCache.set(color, tint);
    for (const p of [a, b, c, d]) {
      pack.p.push(...p);
      pack.n.push(v1.x, v1.y, v1.z);
      pack.colors.push(tint.r, tint.g, tint.b);
    }
    const [l, bottom, r, top] =
      uvRect ?? (type === "wall" ? [0, 0, w / 2.54, h / 1.48] : [0, 0, 1, 1]);
    pack.uv.push(l, bottom, l, top, r, top, r, bottom);
    pack.ind.push(i, i + 1, i + 2, i, i + 2, i + 3);
  }
  function rect(x, y, z, w, h, d, style = "solid", color = skin) {
    const a = x - w / 2,
      b = x + w / 2,
      e = z - d / 2,
      f = z + d / 2,
      l = y - h / 2,
      t = y + h / 2;
    quad([a, l, e], [a, t, e], [b, t, e], [b, l, e], style, color);
    quad([b, l, e], [b, t, e], [b, t, f], [b, l, f], style, color);
    quad([b, l, f], [b, t, f], [a, t, f], [a, l, f], style, color);
    quad([a, l, f], [a, t, f], [a, t, e], [a, l, e], style, color);
    quad([a, t, e], [a, t, f], [b, t, f], [b, t, e], style, color);
    quad([a, l, e], [b, l, e], [b, l, f], [a, l, f], style, color);
  }
  function finish() {
    for (const [type, b] of Object.entries(batches)) {
      if (!b.ind.length) continue;
      const g = new T.BufferGeometry();
      g.setAttribute("position", new T.Float32BufferAttribute(b.p, 3));
      g.setAttribute("normal", new T.Float32BufferAttribute(b.n, 3));
      g.setAttribute("color", new T.Float32BufferAttribute(b.colors, 3));
      g.setAttribute("uv", new T.Float32BufferAttribute(b.uv, 2));
      g.setIndex(b.ind);
      g.computeBoundingSphere();
      const mesh = new T.Mesh(g, mats[type]);
      mesh.castShadow = type !== "doorGlass";
      mesh.receiveShadow = true;
      group.add(mesh);
    }
  }
  return { quad, rect, finish };
}

// A face is ordered from the observer's right to left for consistent winding.
// x/z are local metres; v increases toward the southern courtyard.
function wallFace(x, z, axis, sign, len) {
  return {
    x,
    z,
    axis,
    sign,
    len,
    at: (u, offset) =>
      axis === "x" ? [x + u, z + sign * offset] : [x + sign * offset, z + u],
  };
}
function drawHall(group) {
  const mats = facadeMaterials();
  const { quad, rect, finish } = makeBuilder(group, mats);
  function at(f, u, low, high, w, inner, outer, type, color) {
    const [x, z] = f.at(u, (inner + outer) / 2);
    rect(
      x,
      (low + high) / 2,
      z,
      f.axis === "x" ? w : outer - inner,
      high - low,
      f.axis === "x" ? outer - inner : w,
      type,
      color,
    );
  }
  function flat(f, u, low, high, w, out, type, color, uv = null) {
    const sign = f.axis === "x" ? -f.sign : f.sign;
    const a = f.at(u - (sign * w) / 2, out),
      b = f.at(u + (sign * w) / 2, out);
    quad(
      [a[0], low, a[1]],
      [a[0], high, a[1]],
      [b[0], high, b[1]],
      [b[0], low, b[1]],
      type,
      color,
      uv,
    );
  }
  function faceBody(f, low, high) {
    flat(f, 0, low, high, f.len, 0, "wall", skin);
  }
  const front = wallFace(0, rear, "x", 1, 75.82),
    north = wallFace(0, -29.45, "x", -1, 75.82);
  const roofHeight = 15.95,
    wingHeight = 12.38;
  // OSM includes the single-storey porch in the plan. Satellite and the
  // continuous third-/fourth-floor window rows show a single straight wall behind it.
  for (const [a, b] of [
    [-37.91, -7.32],
    [7.32, 37.91],
  ])
    flat(front, (a + b) / 2, 0.03, roofHeight, b - a, 0, "wall", skin);
  flat(front, 0, 6.28, roofHeight, 14.64, 0, "wall", skin);
  faceBody(north, 0.03, roofHeight);
  for (const side of [-1, 1])
    faceBody(
      wallFace(side * 37.91, -17.68, "z", side, 23.54),
      0.03,
      roofHeight,
    );
  rect(0, roofHeight - 0.12, -17.68, 75.82, 0.24, 23.54, "solid", "#9a9c90");

  function mould(f, u, w, level, parts) {
    for (const [dy, h, extension, tint] of parts)
      at(f, u, level + dy, level + dy + h, w, -0.035, extension, "solid", tint);
  }
  function ledges(f, h, tall) {
    mould(f, 0, f.len, 0.08, [
      [0, 0.43, 0.065, base],
      [0.43, 0.1, 0.13, "#dfd2bf"],
    ]);
    mould(f, 0, f.len, h - 0.59, [
      [0, 0.12, 0.2, "#baa994"],
      [0.12, 0.15, 0.32, "#e6dbc7"],
      [0.27, 0.12, 0.42, "#c4b59f"],
      [0.39, 0.18, 0.48, "#e9dfcb"],
      [0.57, 0.09, 0.51, "#b7ae9f"],
    ]);
    if (tall)
      mould(f, 0, f.len, 12.03, [
        [0, 0.17, 0.15, "#cdbfab"],
        [0.17, 0.09, 0.25, "#e3d7c4"],
      ]);
  }
  function stoneRelief(f, u, center, w) {
    const x = w / 2;
    for (const side of [-1, 1])
      at(
        f,
        u + side * x,
        center - 0.41,
        center + 0.41,
        0.042,
        0.021,
        0.055,
        "solid",
        "#d4c9b6",
      );
    for (const side of [-1, 1])
      at(
        f,
        u,
        center + side * 0.41 - 0.022,
        center + side * 0.41 + 0.022,
        w,
        0.021,
        0.055,
        "solid",
        "#d4c9b6",
      );
    for (let i = 0; i < 3; i++) {
      const width = [0.25, 0.44, 0.19][i];
      at(
        f,
        u,
        center + 0.014 + i * 0.044,
        center + 0.041 + i * 0.044,
        width,
        0.033,
        0.07,
        "solid",
        "#c5baa4",
      );
    }
  }
  function window(f, u, low, high, w, seed, top = false) {
    const steel = top ? "#59615c" : "#505954",
      y = top ? high - 0.48 : high - 0.58;
    at(
      f,
      u,
      low - 0.095,
      high + 0.075,
      w + 0.14,
      0.002,
      0.07,
      "solid",
      "#abac9d",
    );
    at(f, u, low, high, w, 0.067, 0.092, "solid", "#3b4946");
    const off = hash(seed, 57) * 0.66,
      v = top ? 0.29 : 0.02;
    flat(
      f,
      u,
      low + 0.078,
      high - 0.075,
      w - 0.13,
      0.103,
      "glass",
      top ? "#e6e8df" : "#e0e7db",
      [off, v, off + 0.29, 0.95],
    );
    at(f, u, y - 0.024, y + 0.023, w - 0.085, 0.103, 0.137, "solid", steel);
    const cols = top ? 2 : 3;
    for (let i = 1; i < cols; i++)
      at(
        f,
        u + w * (i / cols - 0.5),
        low + 0.018,
        high - 0.02,
        0.038,
        0.103,
        0.133,
        "solid",
        steel,
      );
    at(
      f,
      u,
      low - 0.092,
      low - 0.023,
      w + 0.18,
      0.011,
      0.17,
      "solid",
      "#d1c8b5",
    );
  }
  function longFace(f, isFront) {
    ledges(f, roofHeight, true);
    const pitch = f.len / 19;
    for (let n = 0; n < 19; n++) {
      const u = (n - 9) * pitch;
      for (let floor = 0; floor < 3; floor++) {
        if (isFront && floor < 2 && Math.abs(u) < 11.75) continue;
        const y = 0.95 + floor * 3.91;
        window(f, u, y, y + 2.19, 2.74, n * 7 + floor);
        if (floor > 0) stoneRelief(f, u, y - 0.81, 2.68);
      }
    }
    const topPitch = f.len / 38;
    for (let i = 0; i < 38; i++) {
      const u = (i - 18.5) * topPitch;
      const pair = [3.5, 4.5, 15.5, 16.5].includes(Math.abs(i - 18.5));
      if (pair) {
        at(f, u, 12.68, 14.69, 1.54, 0.01, 0.085, "solid", "#bdaf9f");
        flat(
          f,
          u,
          12.75,
          14.62,
          1.38,
          0.093,
          "screen",
          "#fff9ec",
          [0, 0, 1.25, 1.8],
        );
      } else window(f, u, 12.75, 14.63, 1.46, 128 + i, true);
    }
    for (const u of [-33.92, -21.94, -13.97, 13.97, 21.94, 33.92]) {
      at(f, u, 0.51, 12.22, 0.62, 0.002, 0.14, "wall", "#ece2cf");
      at(f, u, 11.91, 12.2, 0.8, 0.014, 0.23, "solid", "#d7c9b3");
    }
    // Thin rainwater leaders against the masonry; keep clear of the windows.
    for (const u of [-29.93, -9.98, 9.98, 29.93])
      at(f, u, 0.6, 15.31, 0.092, 0.09, 0.22, "solid", "#d1c5ad");
  }
  longFace(front, true);
  longFace(north, false);
  function wing(x, width, side) {
    const depth = 40.2,
      centerZ = -17.44,
      far = wallFace(x + (side * width) / 2, centerZ, "z", side, depth);
    rect(x, wingHeight / 2, centerZ, width, wingHeight, depth, "wall", skin);
    const endFaces = [
      wallFace(x, centerZ + depth / 2, "x", 1, width),
      wallFace(x, centerZ - depth / 2, "x", -1, width),
    ];
    for (const f of [...endFaces, far]) {
      ledges(f, wingHeight, false);
      const n = f === far ? 8 : 4,
        spacing = (f.len - 0.57) / n;
      for (let k = 0; k < n; k++) {
        const u = (k + 0.5 - n / 2) * spacing;
        for (let floor = 0; floor < 3; floor++) {
          const y = 0.9 + floor * 3.74;
          // The mapped east door is in the middle of this long side.
          if (side > 0 && f === far && floor === 0 && Math.abs(u + 3.1) < 2.2)
            continue;
          window(
            f,
            u,
            y,
            y + 2.2,
            f === far ? 2.08 : 2.18,
            k + floor * 19 + 48,
          );
        }
      }
      for (let j = 1; j < n; j++) {
        const u = (j - n / 2) * spacing;
        at(f, u, 0.44, wingHeight - 0.51, 0.36, 0.006, 0.13, "wall", "#e7dfce");
      }
    }
    const innerX = x - (side * width) / 2;
    for (const [a, b] of [
      [centerZ - depth / 2, -29.45],
      [rear, centerZ + depth / 2],
    ]) {
      const f = wallFace(innerX, (a + b) / 2, "z", -side, b - a);
      ledges(f, wingHeight, false);
      for (let j = 0; j < 2; j++)
        for (let k = 0; k < 3; k++)
          window(
            f,
            ((j - 0.5) * (b - a)) / 2,
            0.9 + 3.74 * k,
            3.1 + 3.74 * k,
            1.76,
            31 + j + 4 * k,
          );
    }
    rect(
      x,
      wingHeight + 0.05,
      centerZ,
      width + 0.64,
      0.1,
      depth + 0.65,
      "solid",
      "#c6bdab",
    );
    rect(
      x,
      wingHeight + 0.117,
      centerZ,
      width - 0.52,
      0.045,
      depth - 0.52,
      "solid",
      "#848a7f",
    );
    if (side > 0) {
      const eastLocal = local([863.74, 155.28]),
        u = eastLocal[1] - centerZ;
      at(far, u, 0.1, 3.1, 2.4, 0.005, 0.11, "solid", "#776b59");
      for (let j = 0; j < 2; j++) {
        const k = u + (j - 0.5) * 1.1;
        at(far, k, 0.15, 2.92, 1.035, 0.11, 0.15, "solid", "#8b7764");
        flat(
          far,
          k,
          0.59,
          2.49,
          0.76,
          0.157,
          "glass",
          "#dce2d6",
          [0.34, 0.04, 0.64, 0.86],
        );
      }
      mould(far, u, 2.77, 3.03, [
        [0, 0.13, 0.22, edge],
        [0.13, 0.1, 0.27, skin],
      ]);
    }
  }
  wing(-47.48, 19.15, -1);
  wing(47.22, 18.62, 1);
  for (const [x, z, w, d] of [
    [-22, -21.1, 5.3, 2.3],
    [-5.3, -23.8, 6.7, 2.2],
    [12.2, -19.8, 6.2, 2.4],
  ]) {
    rect(x, 16.27, z, w, 0.64, d, "solid", "#a4a89a");
    rect(x, 16.64, z, w + 0.15, 0.1, d + 0.18, "solid", "#c1c2b5");
  }

  // Rear wall of the open colonnade. Three pairs of bronze doors have narrow
  // sidelights, separate transoms and shallow rectangular panelling.
  const jamb = wallFace(0, rear + 0.06, "x", 1, 23.6);
  for (const [l, r] of [
    [-7.32, -6.14],
    [-2.9, -1.62],
    [1.62, 2.9],
    [6.14, 7.32],
  ])
    at(jamb, (l + r) / 2, 0.0, 6.32, r - l, -0.08, 0.13, "wall", skin);
  for (const x of doors) {
    const w = 3.22,
      metal = "#846e55";
    for (const side of [-1, 1])
      at(
        jamb,
        x + (side * w) / 2,
        0.63,
        6.24,
        0.16,
        0.07,
        0.24,
        "solid",
        "#b5a58b",
      );
    for (const [low, high] of [
      [0.63, 0.75],
      [3.35, 3.48],
      [4.23, 4.43],
      [6.07, 6.24],
    ])
      at(jamb, x, low, high, w, 0.07, 0.24, "solid", metal);
    let left = x - 1.54;
    for (const [j, paneW] of [0.41, 1.13, 1.13, 0.41].entries()) {
      const c = left + paneW / 2;
      left += paneW;
      at(
        jamb,
        c,
        0.69,
        1.64,
        paneW,
        0.1,
        0.22,
        "solid",
        j % 2 ? "#9b8268" : "#937e64",
      );
      for (const side of [-1, 1])
        at(
          jamb,
          c + side * paneW * 0.46,
          1.46,
          3.39,
          0.068,
          0.11,
          0.23,
          "solid",
          metal,
        );
      flat(jamb, c, 1.58, 3.3, paneW - 0.12, 0.211, "doorGlass", "#ffffff");
      for (const side of [-1, 1])
        at(
          jamb,
          c + side * paneW * 0.36,
          0.86,
          1.46,
          0.028,
          0.217,
          0.25,
          "solid",
          "#baa185",
        );
      for (const y of [0.87, 1.44])
        at(
          jamb,
          c,
          y,
          y + 0.025,
          paneW * 0.74,
          0.217,
          0.25,
          "solid",
          "#b6a186",
        );
      if (j === 1 || j === 2)
        at(
          jamb,
          c + (j === 1 ? 1 : -1) * 0.23,
          1.48,
          1.93,
          0.047,
          0.223,
          0.32,
          "solid",
          "#cbb99a",
        );
    }
    flat(jamb, x, 3.48, 4.2, 3.12, 0.119, "doorGlass", "#ffffff");
    flat(jamb, x, 4.43, 6.07, 3.07, 0.113, "doorGlass", "#ffffff");
    for (let j = -2; j <= 2; j++)
      at(jamb, x + j * 0.53, 3.49, 4.2, 0.028, 0.12, 0.17, "solid", metal);
    for (const y of [3.76, 4.03, 5.0])
      at(jamb, x, y, y + 0.034, 3.1, 0.12, 0.17, "solid", metal);
    for (const j of [-1, 1])
      at(jamb, x + j * 0.53, 4.42, 6.07, 0.046, 0.12, 0.17, "solid", metal);
  }
  for (const x of [-8.65, 8.65]) {
    at(jamb, x, 2.45, 3.66, 1.22, 0.1, 0.19, "solid", "#514941");
    for (let j = 0; j < 4; j++)
      at(
        jamb,
        x - 0.28 + j * 0.18,
        2.79,
        3.31,
        0.025,
        0.192,
        0.205,
        "solid",
        "#8a7c65",
      );
  }
  at(jamb, -8.65, 1.98, 2.26, 0.82, 0.13, 0.19, "solid", "#b09b77");
  // Seen through the doors: white lobby, black skirting, paired columns and
  // the stair in the centre of the opposite wall (2025 completed interior).
  rect(0, 0.59, -10.84, 14.62, 0.13, 10.14, "solid", "#d9d6c8");
  rect(0, 6.43, -10.84, 14.62, 0.27, 10.14, "solid", "#e6e6db");
  for (const x of [-7.22, 7.22]) {
    rect(x, 3.56, -10.96, 0.2, 5.85, 10.15, "solid", "#e2e3db");
    rect(x * 0.987, 0.78, -10.95, 0.045, 0.27, 10.15, "solid", "#41413c");
  }
  rect(0, 3.46, -16.03, 14.49, 5.79, 0.2, "solid", "#d1d3c9");
  for (const x of [-4.3, 4.3])
    rect(x, 2.07, -15.87, 1.36, 2.68, 0.12, "solid", "#967856");
  for (let i = 0; i < 16; i++)
    rect(
      0,
      0.65 + (i + 1) * 0.088,
      -15.77 + (15 - i) * 0.228,
      3.48,
      (i + 1) * 0.176,
      0.24,
      "solid",
      "#b9b6a6",
    );
  for (const side of [-1, 1]) {
    rect(side * 6.36, 3.62, -11.33, 1.77, 0.27, 9.32, "solid", "#e0e1d7");
    rect(side * 4.53, 3.62, -15.27, 5.56, 0.27, 1.57, "solid", "#dbddd2");
    rect(side * 6.36, 3.91, -11.33, 1.77, 0.35, 9.32, "solid", "#e1e2d8");
    rect(side * 4.53, 3.91, -15.27, 5.56, 0.35, 1.57, "solid", "#e1e2d8");
    rect(side * 5.54, 4.12, -11.33, 0.12, 0.1, 9.34, "solid", "#784f40");
    rect(side * 4.53, 4.12, -14.5, 5.58, 0.1, 0.12, "solid", "#784f40");
    // Slender rails lead the eye back to the central stair.
    for (let j = 0; j < 14; j++) {
      const z = -15.75 + (13 - j) * 0.259,
        top = 1.54 + (j + 1) * 0.187;
      rect(side * 1.72, top - 0.22, z, 0.044, 0.44, 0.044, "solid", "#64645d");
      rect(side * 1.72, top, z, 0.07, 0.067, 0.28, "solid", "#815e4c");
    }
  }
  const cols = new T.InstancedMesh(
    new T.CylinderGeometry(0.32, 0.34, 5.65, 18),
    new T.MeshLambertMaterial({ color: "#e9e9dd" }),
    2,
  );
  for (let j = 0; j < 2; j++)
    cols.setMatrixAt(
      j,
      new T.Matrix4().makeTranslation((j - 0.5) * 6.85, 3.47, -13.78),
    );
  cols.castShadow = cols.receiveShadow = true;
  group.add(cols);
  for (const x of [-3.8, 0, 3.8])
    for (const z of [-9.35, -12.55])
      rect(x, 6.265, z, 1.51, 0.042, 1.45, "solid", "#f4f2df");

  // Five granite treads, a single landing and six solid, individually collidable
  // square piers. The visitor can move freely between the outer and rear planes.
  rect(
    0,
    landing / 2,
    (rear + 0.03) / 2,
    24.2,
    landing,
    0.03 - rear,
    "solid",
    "#bcbab1",
  );
  for (let j = 0; j < 5; j++) {
    const z = stairFront - (j + 0.5) * tread,
      h = (j + 1) * 0.13;
    rect(
      0,
      h / 2,
      z,
      24.2,
      h,
      tread + 0.005,
      "solid",
      j % 2 ? "#c2c0b8" : "#b9b9b3",
    );
    rect(0, h - 0.025, z + tread / 2, 24.23, 0.045, 0.035, "solid", "#d5d1c7");
  }
  for (const x of pierCenters) {
    rect(x, 3.87, pierZ, pierWidth, 6.44, pierDepth, "wall", "#e7dbc5");
    rect(
      x,
      6.82,
      pierZ,
      pierWidth + 0.13,
      0.21,
      pierDepth + 0.12,
      "solid",
      "#d5c8b0",
    );
    rect(
      x,
      7.05,
      pierZ,
      pierWidth + 0.26,
      0.2,
      pierDepth + 0.22,
      "solid",
      "#ebdfc7",
    );
  }
  rect(0, 7.23, -2.91, 22.72, 0.53, 6.18, "wall", skin);
  rect(0, 7.58, -2.92, 22.96, 0.17, 6.36, "solid", "#caba9e");
  rect(0, 7.79, -2.91, 23.32, 0.25, 6.57, "wall", "#e6dac4");
  rect(0, 8.01, -2.91, 23.64, 0.17, 6.74, "solid", "#c7b89f");
  // The stepped underside is visible from the near-door camera.
  for (const x of [-8.7, -4.52, 0, 4.52, 8.7])
    rect(x, 6.94, -2.91, 3.43, 0.042, 3.97, "solid", "#ddd3be");
  if (typeof document !== "undefined") {
    const c = document.createElement("canvas");
    c.width = 112;
    c.height = 320;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#53483d";
    ctx.fillRect(0, 0, 112, 320);
    ctx.strokeStyle = "#8a7861";
    ctx.lineWidth = 3;
    ctx.strokeRect(5, 5, 102, 310);
    ctx.font = '58px "Microsoft YaHei",sans-serif';
    ctx.fillStyle = "#e6d8b5";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    [..."四号楼"].forEach((ch, i) => ctx.fillText(ch, 56, 67 + 91 * i));
    const tex = new T.CanvasTexture(c);
    tex.colorSpace = T.SRGBColorSpace;
    const plate = new T.Mesh(
      new T.PlaneGeometry(0.46, 1.6),
      new T.MeshLambertMaterial({ map: tex }),
    );
    plate.position.set(2.27, 4.25, 0.013);
    group.add(plate);
  }
  finish();
}

function leafSpray() {
  // An original small twig with pointed leaves. Alpha-tested leaf groups keep
  // the sightline between a pruned crown and the windows open at walking height.
  const size = 96,
    pixels = new Uint8Array(size * size * 4);
  const leaves = [];
  for (let i = 0; i < 5; i++) {
    for (const sign of [-1, 1]) {
      const s = 0.18 + 0.123 * i;
      leaves.push({
        x: 0.49 + sign * (0.13 - 0.009 * i),
        y: s + 0.04,
        dx: sign * (0.18 - 0.012 * i),
        dy: 0.09 + i * 0.005,
        r: 0.071 - 0.005 * i,
        shade: 178 + Math.round(hash(i, sign + 3) * 70),
      });
    }
  }
  leaves.push({ x: 0.5, y: 0.84, dx: 0, dy: 0.123, r: 0.052, shade: 241 });
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const u = (x + 0.5) / size,
        v = (y + 0.5) / size,
        k = 4 * (y * size + x);
      if (Math.abs(u - 0.49) < 0.008 && v > 0.07 && v < 0.85) {
        pixels[k] = 138;
        pixels[k + 1] = 148;
        pixels[k + 2] = 100;
        pixels[k + 3] = 255;
      }
      for (const l of leaves) {
        const len = Math.hypot(l.dx, l.dy),
          a = ((u - l.x) * l.dx + (v - l.y) * l.dy) / len;
        const side = ((u - l.x) * l.dy - (v - l.y) * l.dx) / len;
        const width = l.r * Math.max(0, 1 - (a / len) ** 2);
        if (Math.abs(side) > width || Math.abs(a) > len) continue;
        const s = clamp(
          l.shade + (side < 0 ? -13 : 3) + (Math.abs(side) < 0.007 ? 15 : 0),
          0,
          255,
        );
        pixels[k] = s;
        pixels[k + 1] = s;
        pixels[k + 2] = s * 0.94;
        pixels[k + 3] = 255;
      }
    }
  const t = new T.DataTexture(pixels, size, size);
  t.colorSpace = T.SRGBColorSpace;
  t.magFilter = T.LinearFilter;
  t.minFilter = T.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
}
function entrancePlanting(group) {
  const plants = new T.Group();
  plants.name = "四号楼南门矮篱与修剪乔木";
  const wood = [],
    leaves = [],
    hedge = [],
    transform = new T.Object3D(),
    up = new T.Vector3(0, 1, 0);
  let k = 0;
  const rand = () => hash(++k, 7243);
  function save(batch, x, y, z, sx, sy, sz, rx, ry, rz, color) {
    transform.position.set(x, y, z);
    transform.scale.set(sx, sy, sz);
    transform.rotation.set(rx, ry, rz);
    transform.updateMatrix();
    batch.push([transform.matrix.clone(), color]);
  }
  function branch(a, b, r, color) {
    const d = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const len = d.length();
    transform.quaternion.setFromUnitVectors(up, d.normalize());
    transform.position.set(
      (a[0] + b[0]) / 2,
      (a[1] + b[1]) / 2,
      (a[2] + b[2]) / 2,
    );
    transform.scale.set(r, len, r);
    transform.updateMatrix();
    wood.push([transform.matrix.clone(), color]);
  }
  const treeColors = [
    0x607f3f, 0x809447, 0x677f3b, 0x8c9d4f, 0x758e42, 0x97a85a,
  ];
  const hedgeColors = [0x506842, 0x526f3b, 0x71804b, 0x657b43, 0x75854d];
  function scatter(x, y, z, w, h, d, n, palette, scale) {
    for (let i = 0; i < n; i++) {
      const phi = rand() * Math.PI * 2,
        v = rand() * 2 - 1,
        r = Math.cbrt(rand());
      const rr = Math.sqrt(1 - v * v) * r,
        s = scale * (0.64 + 0.68 * rand());
      save(
        leaves,
        x + w * Math.cos(phi) * rr,
        y + h * v * r,
        z + d * Math.sin(phi) * rr,
        s * 0.97,
        s * 1.25,
        1,
        rand() * 0.96 - 0.44,
        rand() * Math.PI * 2,
        (rand() - 0.5) * 1.4,
        palette[Math.floor(rand() * palette.length)],
      );
    }
  }
  for (const side of [-1, 1]) {
    const x = side * 16.55,
      z = -0.11 + side * 0.12,
      top = 4.97 + rand() * 0.37;
    branch([x, 0, z], [x + 0.06, 2.72, z - 0.025], 0.078, 0x6b604d);
    branch(
      [x + 0.06, 2.72, z - 0.025],
      [x + 0.13, top + 0.12, z + 0.035],
      0.039,
      0x706650,
    );
    for (let j = 0; j < 13; j++) {
      const phi = j * 2.399 + side * 0.5,
        level = j / 13,
        reach = (1.28 - 0.82 * level) * (0.89 + 0.17 * rand());
      const bx = x + Math.cos(phi) * reach,
        bz = z + Math.sin(phi) * reach,
        y = 2.32 + level * 2.47;
      branch(
        [x + 0.06, y - 0.51, z],
        [bx, y + 0.26, bz],
        0.029 - level * 0.014,
        0x6c624d,
      );
      for (let f = 0; f < 3; f++) {
        const ang = phi + (f - 1) * 0.65,
          tx = bx + Math.cos(ang) * 0.3,
          tz = bz + Math.sin(ang) * 0.3;
        branch([bx, y + 0.26, bz], [tx, y + 0.64, tz], 0.012, 0x6c634c);
        scatter(tx, y + 0.62, tz, 0.52, 0.46, 0.48, 18, treeColors, 0.39);
      }
    }
    scatter(x + 0.12, top, z, 0.8, 0.6, 0.68, 82, treeColors, 0.42);
    for (let j = 0; j < 46; j++) {
      const px = side * (12.81 + j * 0.547),
        pz = -3.83 + (rand() - 0.5) * 0.15;
      const low = 0.26 + rand() * 0.055;
      save(
        hedge,
        px,
        low,
        pz,
        0.49 + rand() * 0.1,
        0.31 + rand() * 0.065,
        0.45 + rand() * 0.09,
        0,
        rand() * 3,
        0,
        hedgeColors[Math.floor(rand() * hedgeColors.length)],
      );
      scatter(px, 0.54, pz, 0.43, 0.12, 0.41, 12, hedgeColors, 0.25);
    }
  }
  function inst(name, geometry, material, batch) {
    const o = new T.InstancedMesh(geometry, material, batch.length),
      tint = new T.Color();
    for (let i = 0; i < batch.length; i++) {
      o.setMatrixAt(i, batch[i][0]);
      o.setColorAt(i, tint.set(batch[i][1]));
    }
    o.name = name;
    o.castShadow = o.receiveShadow = true;
    o.computeBoundingSphere();
    plants.add(o);
  }
  inst(
    "树干与分枝",
    new T.CylinderGeometry(0.7, 1, 1, 6),
    new T.MeshLambertMaterial(),
    wood,
  );
  inst(
    "矮篱",
    new T.IcosahedronGeometry(1, 1),
    new T.MeshLambertMaterial(),
    hedge,
  );
  inst(
    "枝顶叶簇",
    new T.PlaneGeometry(1, 1),
    new T.MeshLambertMaterial({
      map: leafSpray(),
      alphaTest: 0.32,
      side: T.DoubleSide,
    }),
    leaves,
  );
  group.add(plants);
  group.userData.vegetation = plants;
}
export function addTeachingFour(scene, b = building) {
  if (b.id !== id) return;
  const group = new T.Group();
  group.name = "四号楼 · 竣工南立面与门廊";
  group.position.set(origin[0], 0, origin[1]);
  group.rotation.y = yaw;
  drawHall(group);
  entrancePlanting(group);
  scene.add(group);
  return group;
}

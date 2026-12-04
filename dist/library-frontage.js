import * as T from "./vendor/three.module.min.js";

// South elevation observations:
// https://xyh.buaa.edu.cn/info/1194/3319.htm (frontal photograph)
// https://commons.wikimedia.org/wiki/File:BUAA_LIB.jpg (oblique photograph)
// OSM way 88777864 and entrance node 12672763750. The footprint, azimuth
// and entrance are mapped. Section dimensions are estimated from the photographs.
const base = [637.7, 333.6],
  dx = 731.5 - base[0],
  dz = 331.0 - base[1];
const span = Math.hypot(dx, dz),
  angle = -Math.atan2(dz, dx),
  co = Math.cos(angle),
  si = Math.sin(angle);
const center = 46.6;
function world(u, v) {
  return [base[0] + co * u + si * v, base[1] - si * u + co * v];
}
function local(x, z) {
  return [
    co * (x - base[0]) - si * (z - base[1]),
    si * (x - base[0]) + co * (z - base[1]),
  ];
}

// Preserve the narrow west annex and the northern fabric. The original
// one-piece ground floor formerly closed the door and filled the open portico.
export function libraryRearFootprint(points) {
  return [
    ...points.slice(0, 3),
    world(0, -12.15),
    world(span, -12.15),
    ...points.slice(6),
  ];
}

export function libraryApproachHeight(x, z) {
  const [u, v] = local(x, z),
    s = u - center;
  if (s >= 13.6 && s <= 24.9 && v >= 0.86 && v <= 3.28)
    return 0.51 * Math.max(0, Math.min(1, (24.9 - s) / 10.95));
  if (s < -13.75 || s > 13.8 || v < -0.34 || v > 4.64) return 0;
  if (v < 2.83) return 0.51;
  return Math.max(0, (4 - Math.floor((v - 2.83) / 0.455)) * 0.102);
}
export const libraryFrontViews = {
  forecourt: {
    id: "library-south-front",
    name: "图书馆南立面",
    point: [685, 370.9],
    heading: 0.02,
    pitch: 0.23,
    distance: 3.4,
  },
  canopy: {
    id: "library-south-door",
    name: "图书馆南门",
    point: [686.3, 338.6],
    heading: 0.028,
    pitch: 0.13,
    distance: 2.5,
  },
};

function randomSequence(seed) {
  return () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
}
function texture(w, h, draw, repeat = false) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d"), w, h);
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat) t.wrapS = t.wrapT = T.RepeatWrapping;
  return t;
}
function tiles(dark) {
  const rnd = randomSequence(dark ? 93 : 255);
  return texture(
    256,
    256,
    (c, w, h) => {
      const n = dark ? 8 : 4,
        m = dark ? 16 : 4;
      c.fillStyle = dark ? "#465363" : "#939b9e";
      c.fillRect(0, 0, w, h);
      for (let row = 0; row < m; row++)
        for (let col = -1; col < n; col++) {
          const x = (col * w) / n + (dark && row % 2 ? w / n / 2 : 0),
            y = (row * h) / m,
            t = Math.floor(rnd() * (dark ? 7 : 12));
          c.fillStyle = dark
            ? `rgb(${67 + t},${79 + t},${96 + t})`
            : `rgb(${185 + t},${192 + t},${194 + t})`;
          c.fillRect(x + 0.9, y + 0.8, w / n - 1.4, h / m - 1.4);
          if (!dark) {
            c.fillStyle = "rgba(246,246,232,.39)";
            c.fillRect(x + 1, y + 1, w / n - 2, 1);
          }
        }
      for (let i = 0; i < 3300; i++) {
        c.fillStyle = i % 2 ? "rgba(55,60,61,.06)" : "rgba(232,238,236,.08)";
        c.fillRect(rnd() * w, rnd() * h, 1, 1);
      }
    },
    true,
  );
}
function glassMap(blue) {
  const rng = randomSequence(blue ? 18962 : 773);
  return texture(1024, 512, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, blue ? "#527e9b" : "#587586");
    g.addColorStop(0.43, blue ? "#608fa3" : "#7e9197");
    g.addColorStop(0.68, blue ? "#427181" : "#5d7880");
    g.addColorStop(1, blue ? "#274853" : "#3f5558");
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    // The lower part of the glazing picks up the trees opposite the entrance.
    for (let i = 0; i < 9400; i++) {
      const x = rng() * w,
        top = 0.72 + 0.068 * Math.sin(x * 0.009) + 0.026 * Math.cos(x * 0.092),
        y = top + rng() * (1 - top);
      c.fillStyle = i % 4 ? "rgba(44,69,63,.20)" : "rgba(97,113,90,.17)";
      c.fillRect(x, y * h, 1 + rng() * 5, 4 + rng() * 10);
    }
    for (let i = 0; i < 14; i++) {
      const x = (i * w) / 13;
      c.fillStyle = "rgba(205,218,216,.10)";
      c.fillRect(x, 0, 2 + rng() * 2, h);
      if (i % 3 === 1) {
        c.fillStyle = "rgba(40,57,63,.15)";
        c.fillRect(x + 3, 0, w / 32, h);
      }
    }
    c.fillStyle = "rgba(221,234,231,.25)";
    for (let i = 0; i < 12; i++)
      c.fillRect(i * 103, 111 + 8 * Math.sin(i), 29, 1.5);
  });
}
function plazaStone() {
  const rng = randomSequence(542);
  return texture(
    256,
    256,
    (c, w, h) => {
      c.fillStyle = "#a7a9a3";
      c.fillRect(0, 0, w, h);
      for (let j = 0; j < 8; j++)
        for (let i = 0; i < 8; i++) {
          const n = Math.floor(rng() * 11);
          c.fillStyle = `rgb(${174 + n},${175 + n},${165 + n})`;
          c.fillRect(i * 32 + 1, j * 32 + 1, 31, 31);
        }
      c.fillStyle = "#898e91";
      c.fillRect(0, 0, w, 5);
      c.fillRect(0, 0, 5, h);
      for (let i = 0; i < 4700; i++) {
        c.fillStyle = i % 2 ? "rgba(69,72,70,.12)" : "rgba(234,237,217,.22)";
        c.fillRect(rng() * w, rng() * h, 1, 1);
      }
    },
    true,
  );
}
function buffer() {
  return { p: [], uv: [] };
}
function quad(buf, pts, coords) {
  for (const i of [0, 1, 2, 0, 2, 3]) {
    buf.p.push(...pts[i]);
    buf.uv.push(...coords[i]);
  }
}
function panel(buf, u0, u1, y0, y1, z, uscale, vscale = uscale) {
  quad(
    buf,
    [
      [u0, y0, z],
      [u1, y0, z],
      [u1, y1, z],
      [u0, y1, z],
    ],
    [
      [u0 / uscale, y0 / vscale],
      [u1 / uscale, y0 / vscale],
      [u1 / uscale, y1 / vscale],
      [u0 / uscale, y1 / vscale],
    ],
  );
}
function horizon(buf, u0, u1, v0, v1, y, scale) {
  quad(
    buf,
    [
      [u0, y, v0],
      [u0, y, v1],
      [u1, y, v1],
      [u1, y, v0],
    ],
    [
      [u0 / scale, v0 / scale],
      [u0 / scale, v1 / scale],
      [u1 / scale, v1 / scale],
      [u1 / scale, v0 / scale],
    ],
  );
}
function facing(buf, a, b, y0, y1, offset, scale) {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  quad(
    buf,
    [
      [a[0], y0, a[1]],
      [b[0], y0, b[1]],
      [b[0], y1, b[1]],
      [a[0], y1, a[1]],
    ],
    [
      [offset / scale, y0 / scale],
      [(offset + len) / scale, y0 / scale],
      [(offset + len) / scale, y1 / scale],
      [offset / scale, y1 / scale],
    ],
  );
  return len;
}
function faceGlass(buf, u0, u1, y0, y1, z) {
  quad(
    buf,
    [
      [u0, y0, z],
      [u1, y0, z],
      [u1, y1, z],
      [u0, y1, z],
    ],
    [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ],
  );
}

export function addLibraryFrontage(scene) {
  const group = new T.Group();
  group.name = "学院路图书馆 · 南门与求是广场前庭";
  group.position.set(base[0], 0, base[1]);
  group.rotation.y = angle;
  scene.add(group);
  const walls = buffer(),
    aluminium = buffer(),
    clear = buffer(),
    blue = buffer(),
    paving = buffer(),
    boxes = [],
    rods = [],
    object = new T.Object3D();
  const silver = "#c8cdcb",
    gunmetal = "#465566",
    steel = "#a8b4b2",
    bright = "#d6dad4";
  function box(u, y, v, w, h, d, col, rot = 0) {
    boxes.push([u, y, v, w, h, d, col, rot]);
  }
  function rod(a, b, r, color) {
    const p = new T.Vector3(...a),
      q = new T.Vector3(...b),
      dir = q.clone().sub(p);
    object.position.lerpVectors(p, q, 0.5);
    object.quaternion.setFromUnitVectors(
      new T.Vector3(0, 1, 0),
      dir.clone().normalize(),
    );
    object.scale.set(r, dir.length(), r);
    object.updateMatrix();
    rods.push([object.matrix.clone(), color]);
  }
  function beam(u0, u1, y, z, h, d, col) {
    box((u0 + u1) / 2, y, z, u1 - u0, h, d, col);
  }
  function cloth(u0, u1, y0, y1, v) {
    const step = 0.2;
    faceGlass(clear, u0, u1, y0, y1, v - 0.075);
    for (let y = y0 + 0.07; y < y1; y += step)
      beam(u0, u1, y, v, 0.056, 0.095, "#868e8e");
  }
  function border(u0, u1, y0, y1, v, cols, rows) {
    for (let i = 0; i <= cols; i++)
      box(
        u0 + ((u1 - u0) * i) / cols,
        (y0 + y1) / 2,
        v,
        0.074,
        y1 - y0,
        0.095,
        "#9aa4a5",
      );
    for (let j = 0; j <= rows; j++)
      beam(u0, u1, y0 + ((y1 - y0) * j) / rows, v, 0.069, 0.091, "#9eaaaa");
  }
  const left = center - 13.65,
    right = center + 13.65;
  // Top/back and ends of the south bar. Its silver centre rises above the
  // wings, just as the photographed parapet does when seen from the square.
  for (const [lo, hi, h] of [
    [0, center - 22, 19.65],
    [center - 22, center + 22, 22.4],
    [center + 22, span, 19.65],
  ]) {
    horizon(aluminium, lo, hi, -15.65, -3.3, h, 5.2);
    facing(aluminium, [hi, -15.65], [lo, -15.65], 0, h, 0, 5.2);
    for (const u of [lo, hi])
      facing(aluminium, [u, -15.65], [u, -3.3], 0, h, 0, 5.2);
  }
  for (const [lo, hi] of [
    [0, left],
    [right, span],
  ]) {
    // Deep, graphite-framed reading-room windows have distinctly blue glazing.
    const facadeZ = -3.78;
    panel(walls, lo, hi, 0, 16.57, facadeZ, 2.2);
    for (let floor = 0; floor < 3; floor++) {
      const y0 = 0.4 + floor * 3.85,
        y1 = y0 + 3.12;
      faceGlass(blue, lo + 0.18, hi - 0.18, y0, y1, facadeZ + 0.08);
      const count = Math.max(2, Math.round((hi - lo) / 3.65));
      border(lo + 0.18, hi - 0.18, y0, y1, facadeZ + 0.13, count, 1);
      for (let i = 0; i <= count; i++)
        box(
          lo + ((hi - lo) * i) / count,
          (y1 + y0) / 2,
          facadeZ + 0.61,
          0.39,
          y1 - y0 + 0.22,
          1.28,
          gunmetal,
        );
      beam(lo, hi, y0 - 0.1, facadeZ + 0.5, 0.23, 1.17, "#7e8889");
      if (floor === 2)
        beam(lo, hi, y1 + 0.24, facadeZ + 0.39, 0.47, 1.0, silver);
      for (const y of [y0 + 0.75, y0 + 0.94])
        beam(lo, hi, y, facadeZ + 0.25, 0.039, 0.047, "#a9b2ad");
    }
    const n = Math.round((hi - lo) / 2.62);
    for (let j = 0; j < n; j++) {
      const u = lo + ((j + 0.5) * (hi - lo)) / n;
      faceGlass(blue, u - 0.47, u + 0.47, 12.66, 15.97, facadeZ + 0.09);
      box(u, 14.43, facadeZ + 0.14, 0.96, 0.075, 0.082, "#a7b1b0");
    }
    panel(aluminium, lo, hi, 16.04, 19.65, -3.44, 5.2);
    faceGlass(blue, lo + 0.22, hi - 0.22, 17.47, 18.65, -3.36);
    border(lo + 0.22, hi - 0.22, 17.47, 18.65, -3.29, n, 1);
    cloth(lo + 0.22, hi - 0.22, 16.89, 17.44, -3.34);
    beam(lo, hi, 19.64, -3.47, 0.19, 0.55, silver);
  }
  // These are joined, stepped masonry shoulders, with a curved inner panel.
  // A pair of free-standing cylindrical columns would leave a gap to the atrium.
  const profile = [
    [-31.0, -4.05],
    [-31.0, -1.48],
    [-28.47, -0.68],
    [-25.55, -0.13],
    [-23.26, 0.03],
    [-23.2, -0.45],
    [-21, -0.36],
    [-19.15, -0.54],
    [-17.22, -0.92],
    [-15.45, -1.41],
    [-13.64, -2.36],
    [-13.64, -4.12],
  ];
  for (const mirror of [1, -1]) {
    const pts = profile.map(([u, v]) => [center + mirror * u, v]);
    let distance = 0;
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1],
        b = pts[i];
      const len = facing(walls, a, b, 0.28, 17.88, distance, 2.25);
      facing(aluminium, a, b, 17.88, 19.21, distance, 4.1);
      facing(aluminium, a, b, 0, 0.29, distance, 4.1);
      if (i >= 8 && i <= 10) {
        const av = [a[0], a[1] + 0.029],
          bv = [b[0], b[1] + 0.029];
        quad(
          blue,
          [
            [av[0], 0.32, av[1]],
            [bv[0], 0.32, bv[1]],
            [bv[0], 10.67, bv[1]],
            [av[0], 10.67, av[1]],
          ],
          [
            [0, 0],
            [1, 0],
            [1, 1],
            [0, 1],
          ],
        );
        for (const y of [0.34, 3.88, 7.41, 10.68])
          rod(
            [av[0], y, av[1] + 0.03],
            [bv[0], y, bv[1] + 0.03],
            0.067,
            "#475e66",
          );
        rod(
          [av[0], 0.34, av[1] + 0.03],
          [av[0], 10.7, av[1] + 0.03],
          0.067,
          "#475e66",
        );
      }
      distance += len;
    }
    const poly = pts.map(([u, v]) => new T.Vector2(u, v));
    for (const triangle of T.ShapeUtils.triangulateShape(poly, []))
      for (const index of triangle) {
        const [u, v] = pts[index];
        aluminium.p.push(u, 19.21, v);
        aluminium.uv.push(u / 4.1, v / 4.1);
      }
  }
  const highL = center - 21.9,
    highR = center + 21.9;
  panel(aluminium, highL, highR, 17.03, 22.4, -3.01, 5.2);
  faceGlass(clear, highL + 0.2, highR - 0.2, 19.62, 20.84, -2.94);
  border(highL + 0.2, highR - 0.2, 19.62, 20.84, -2.87, 15, 1);
  cloth(highL + 0.2, highR - 0.2, 18.09, 19.47, -2.86);
  for (let j = 0; j <= 7; j++)
    box(
      highL + ((highR - highL) * j) / 7,
      19.27,
      -2.74,
      0.22,
      4.32,
      0.36,
      bright,
    );
  beam(highL, highR, 22.36, -2.89, 0.24, 0.54, silver);
  // Low glass screen over the roof edge is visible against the sky.
  for (let u = highL + 1.3; u < highR - 1; u += 2.05)
    rod([u, 22.43, -3.8], [u, 22.99, -3.8], 0.026, "#a8b9b7");
  beam(highL + 1.25, highR - 1.25, 22.97, -3.8, 0.035, 0.044, "#b5c2c0");
  faceGlass(clear, left, right, 6.74, 13.8, -2.63);
  border(left, right, 6.74, 13.8, -2.51, 12, 3);
  cloth(left, right, 13.88, 17.19, -2.58);
  for (const u of [left, left + 4.65, right - 4.65, right])
    box(u, 12.08, -2.46, 0.24, 10.48, 0.39, silver);
  for (const y of [6.68, 13.85, 17.28])
    beam(left, right, y, -2.56, 0.22, 0.49, silver);
  // Glazed vestibule set between dark lower jambs. The real entrance node
  // falls inside the central door bank, close to its eastern double door.
  const entryL = center - 9.9,
    entryR = center + 9.9;
  faceGlass(clear, left, right, 0.51, 6.64, -0.15);
  border(left, right, 0.51, 6.64, -0.05, 11, 2);
  for (const side of [-1, 1]) {
    box(center + side * 11.42, 3.55, 0.47, 1.95, 6.15, 1.34, gunmetal);
    box(center + side * 11.42, 0.68, 0.5, 2.04, 0.34, 1.43, silver);
  }
  for (let i = 0; i < 5; i++) {
    const u = entryL + ((i + 0.5) * (entryR - entryL)) / 5;
    faceGlass(clear, u - 1.22, u + 1.22, 0.55, 3.23, 0.015);
    border(u - 1.22, u + 1.22, 0.55, 3.23, 0.07, 2, 1);
    for (const off of [-0.14, 0.14])
      rod([u + off, 1.39, 0.11], [u + off, 1.89, 0.11], 0.019, "#d7d8d1");
  }
  for (const u of [center - 8.35, center + 8.35]) {
    rod([u, 0.51, 1.02], [u, 6.26, 1.02], 0.125, steel);
    rod([u, 0.51, 1.36], [u, 6.26, 1.36], 0.092, bright);
  }
  // The soffit reads as a white grid with glass panels, not a solid slab.
  const canopyL = center - 17.7,
    canopyR = center + 17.7,
    canopyBack = -1.61,
    canopyFront = 3.92;
  const roofGlass = buffer();
  for (let j = 0; j < 9; j++) {
    const s = canopyL + ((canopyR - canopyL) * j) / 9,
      e = canopyL + ((canopyR - canopyL) * (j + 1)) / 9;
    box(
      s,
      6.55,
      (canopyBack + canopyFront) / 2,
      0.17,
      0.24,
      canopyFront - canopyBack,
      bright,
    );
    horizon(
      roofGlass,
      s + 0.08,
      e - 0.08,
      canopyBack + 0.12,
      canopyFront - 0.12,
      6.66,
      2.45,
    );
  }
  box(
    canopyR,
    6.55,
    (canopyBack + canopyFront) / 2,
    0.17,
    0.24,
    canopyFront - canopyBack,
    bright,
  );
  for (let i = 0; i <= 4; i++)
    beam(
      canopyL,
      canopyR,
      6.54,
      canopyBack + ((canopyFront - canopyBack) * i) / 4,
      0.15,
      0.17,
      bright,
    );
  beam(canopyL - 0.1, canopyR + 0.1, 6.65, canopyFront, 0.22, 0.3, "#d4d7d3");
  beam(
    canopyL - 0.1,
    canopyR + 0.1,
    6.52,
    canopyFront + 0.076,
    0.069,
    0.13,
    "#8d9693",
  );
  // Three shallow landings and a railed accessible approach run along the
  // entrance's eastern side. The name boulder is supplied by garden-detail.
  beam(center - 13.75, center + 13.8, 0.255, 1.25, 0.51, 3.18, "#adada4");
  for (let i = 0; i < 4; i++) {
    const h = (4 - i) * 0.102;
    beam(
      center - 13.75,
      center + 13.8,
      h / 2,
      3.058 + i * 0.455,
      h,
      0.46,
      "#b9b9ad",
    );
    beam(
      center - 13.75,
      center + 13.8,
      h - 0.018,
      3.265 + i * 0.455,
      0.037,
      0.056,
      "#d2d0bf",
    );
  }
  const ramp = buffer(),
    a = center + 13.62,
    b = center + 24.9,
    z1 = 0.86,
    z2 = 3.28;
  quad(
    ramp,
    [
      [a, 0.51, z1],
      [a, 0.51, z2],
      [b, 0.015, z2],
      [b, 0.015, z1],
    ],
    [
      [0, 0],
      [0, 0.5],
      [3, 0.5],
      [3, 0],
    ],
  );
  for (const z of [z1, z2]) {
    for (let j = 0; j <= 7; j++) {
      const t = j / 7,
        u = a + (b - a) * t,
        y = 0.51 * (1 - t);
      rod([u, y, z], [u, y + 0.85, z], 0.027, "#c0c6bf");
    }
    for (const h of [0.42, 0.82])
      rod([a, 0.51 + h, z], [b, h, z], 0.025, "#c6cbc4");
  }
  horizon(paving, 0, span, -3.7, 8.6, 0.026, 4.8);
  function make(buf, mat) {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(buf.p, 3));
    g.setAttribute("uv", new T.Float32BufferAttribute(buf.uv, 2));
    g.computeVertexNormals();
    const m = new T.Mesh(g, mat);
    m.receiveShadow = true;
    m.castShadow = true;
    group.add(m);
    return m;
  }
  const mat = (map) => new T.MeshLambertMaterial({ map, side: T.DoubleSide });
  make(walls, mat(tiles(true)));
  make(aluminium, mat(tiles(false)));
  make(clear, mat(glassMap(false)));
  make(blue, mat(glassMap(true)));
  const pavingMat = mat(plazaStone());
  make(paving, pavingMat).castShadow = false;
  make(ramp, pavingMat);
  make(
    roofGlass,
    new T.MeshLambertMaterial({
      color: "#9cafac",
      transparent: true,
      opacity: 0.44,
      side: T.DoubleSide,
      depthWrite: false,
    }),
  ).castShadow = false;
  const batch = (geom, items, matrices) => {
    const m = new T.InstancedMesh(
      geom,
      new T.MeshLambertMaterial(),
      items.length,
    );
    items.forEach((it, i) => {
      if (matrices) {
        m.setMatrixAt(i, it[0]);
        m.setColorAt(i, new T.Color(it[1]));
      } else {
        const [x, y, z, w, h, d, c, rot] = it;
        object.position.set(x, y, z);
        object.rotation.set(0, rot, 0);
        object.scale.set(w, h, d);
        object.updateMatrix();
        m.setMatrixAt(i, object.matrix);
        m.setColorAt(i, new T.Color(c));
      }
    });
    m.receiveShadow = true;
    m.castShadow = true;
    group.add(m);
  };
  batch(new T.BoxGeometry(), boxes, false);
  batch(new T.CylinderGeometry(1, 1, 1, 10), rods, true);
  return group;
}

import * as T from "three";
import { libraryLocalPoint, librarySouth, libraryWorldPoint } from "./library-geometry.ts";

const { origin, rotation, span, center, wing, shoulder, atrium, entry, canopy, landing, ramp } = librarySouth;

// Preserve the narrow west annex and the northern fabric. The original
// one-piece ground floor formerly closed the door and filled the open portico.
export function libraryRearFootprint(points) {
  return [
    ...points.slice(0, 3),
    libraryWorldPoint(0, -12.15),
    libraryWorldPoint(span, -12.15),
    ...points.slice(6),
  ];
}

export function libraryApproachHeight(x, z) {
  const [u, v] = libraryLocalPoint(x, z);
  if (u >= landing.leftU && u <= landing.rightU && v >= landing.backV) {
    if (v < landing.frontV) return landing.topY;
    const step = landing.stepCount - Math.floor((v - landing.frontV) / landing.stepDepth);
    if (step > 0) return step * landing.topY / (landing.stepCount + 1);
  }
  if (u >= ramp.startU && u <= ramp.endU && v >= ramp.nearV && v <= ramp.farV)
    return T.MathUtils.lerp(ramp.topY, ramp.endY, (u - ramp.startU) / (ramp.endU - ramp.startU));
  return 0;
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
      c.fillStyle = dark ? "#4b535b" : "#a7adaf";
      c.fillRect(0, 0, w, h);
      for (let row = 0; row < m; row++)
        for (let col = -1; col < n; col++) {
          const x = (col * w) / n + (dark && row % 2 ? w / n / 2 : 0),
            y = (row * h) / m,
            t = Math.floor(rnd() * (dark ? 7 : 12));
          c.fillStyle = dark
            ? `rgb(${79 + t},${88 + t},${100 + t})`
            : `rgb(${202 + t},${207 + t},${208 + t})`;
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
function glassMap(blue, ground = false) {
  const rng = randomSequence(blue ? 18962 : 773);
  return texture(1024, 512, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h);
    const palette = ground ? ["#577078", "#465a5c", "#374c4e", "#273f40"] :
      blue ? ["#6693ad", "#558da3", "#427488", "#2b5060"] :
      ["#7896a2", "#708990", "#4f707a", "#344f53"];
    for (const [i, stop] of [0, 0.43, 0.68, 1].entries()) g.addColorStop(stop, palette[i]);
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
  group.position.set(origin[0], 0, origin[1]);
  group.rotation.y = rotation;
  scene.add(group);
  const walls = buffer(),
    aluminium = buffer(),
    clear = buffer(),
    blue = buffer(),
    vestibule = buffer(),
    paving = buffer(),
    boxes = [],
    rods = [],
    object = new T.Object3D();
  const silver = "#d7dcd9",
    gunmetal = "#58636e",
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
  const left = center - atrium.width / 2,
    right = center + atrium.width / 2,
    highL = center - atrium.roofWidth / 2,
    highR = center + atrium.roofWidth / 2;
  // 南侧高檐向两翼逐级降低。最外侧收口是通高转角玻璃。
  for (const [lo, hi, h] of [
    [0, wing.roofInset, wing.returnY],
    [wing.roofInset, highL, wing.roofY],
    [highL, highR, atrium.roofY],
    [highR, span - wing.roofInset, wing.roofY],
    [span - wing.roofInset, span, wing.returnY],
  ]) {
    horizon(aluminium, lo, hi, -15.65, -3.3, h, 5.2);
    facing(aluminium, [hi, -15.65], [lo, -15.65], 0, h, 0, 5.2);
    for (const u of [lo, hi])
      facing(aluminium, [u, -15.65], [u, -3.3], 0, h, 0, 5.2);
  }
  for (const [lo, hi, topLo, topHi] of [
    [wing.returnWidth, left, wing.roofInset, highL],
    [right, span - wing.returnWidth, highR, span - wing.roofInset],
  ]) {
    const facadeZ = wing.wallV;
    let wallY = 0;
    for (const [y0, y1] of wing.readingWindows) {
      panel(walls, lo, hi, wallY, y0, facadeZ, 2.2);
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
      for (const y of [y0 + 0.75, y0 + 0.94])
        beam(lo, hi, y, facadeZ + 0.25, 0.039, 0.047, "#a9b2ad");
      wallY = y1;
    }
    panel(aluminium, lo, hi, wallY, wing.slotWindows[0], facadeZ + 0.44, 5.2);
    const n = Math.round((hi - lo) / 2.55);
    let last = lo;
    for (let j = 0; j < n; j++) {
      const u = lo + ((j + 0.5) * (hi - lo)) / n;
      const [sill, head] = wing.slotWindows;
      panel(walls, last, u - 0.58, sill, head, facadeZ, 2.2);
      faceGlass(blue, u - 0.58, u + 0.58, sill, head, facadeZ - 0.04);
      border(u - 0.58, u + 0.58, sill, head, facadeZ + 0.01, 1, 2);
      last = u + 0.58;
    }
    panel(walls, last, hi, ...wing.slotWindows, facadeZ, 2.2);
    panel(aluminium, lo, hi, wing.slotWindows[1], 24.22, -3.44, 5.2);
    const [sill, head] = wing.clerestory;
    panel(aluminium, topLo, topHi, head, wing.roofY, -3.44, 5.2);
    faceGlass(blue, topLo, topHi, sill, head, -3.38);
    border(topLo, topHi, sill, head, -3.29, Math.max(2, Math.round((topHi - topLo) / 2.5)), 1);
    cloth(topLo, topHi, 24.22, sill, -3.34);
    beam(topLo, topHi, wing.roofY, -3.47, 0.19, 0.55, silver);
  }
  panel(aluminium, wing.returnWidth, wing.roofInset, 24.22, wing.returnY, -3.44, 5.2);
  panel(aluminium, span - wing.roofInset, span - wing.returnWidth, 24.22, wing.returnY, -3.44, 5.2);
  for (const [lo, hi] of [[0, wing.returnWidth], [span - wing.returnWidth, span]]) {
    faceGlass(blue, lo, hi, 0.38, 24.2, wing.wallV);
    border(lo, hi, 0.38, 24.2, wing.wallV + 0.12, 2, 12);
    panel(aluminium, lo, hi, 24.2, wing.returnY, wing.wallV, 5.2);
    const u = lo === 0 ? lo : hi;
    facing(blue, [u, -8.3], [u, wing.wallV], 0.38, 24.2, 0, 5.1);
    box(u, wing.returnY / 2, wing.wallV, 0.19, wing.returnY, 0.21, silver);
  }
  for (const mirror of [1, -1]) {
    const pts = shoulder.offsets.map(([u, v]) => [center + mirror * u, v]);
    const [glassSill, glassHead] = shoulder.glassY;
    let distance = 0;
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1],
        b = pts[i];
      const len = facing(walls, a, b, glassHead, shoulder.bandY, distance, 2.25);
      facing(aluminium, a, b, shoulder.bandY, shoulder.parapetY, distance, 4.1);
      facing(aluminium, a, b, 0, glassSill, distance, 4.1);
      if (i === 9 || i === 10) {
        const av = [a[0], a[1] + 0.029],
          bv = [b[0], b[1] + 0.029];
        quad(
          blue,
          [
            [av[0], glassSill, av[1]],
            [bv[0], glassSill, bv[1]],
            [bv[0], glassHead, bv[1]],
            [av[0], glassHead, av[1]],
          ],
          [
            [0, 0],
            [1, 0],
            [1, 1],
            [0, 1],
          ],
        );
        for (const y of [glassSill, 3.78, 7.1, 10.42, glassHead])
          rod(
            [av[0], y, av[1] + 0.03],
            [bv[0], y, bv[1] + 0.03],
            0.067,
            "#475e66",
          );
        rod(
          [av[0], glassSill, av[1] + 0.03],
          [av[0], glassHead, av[1] + 0.03],
          0.067,
          "#475e66",
        );
      } else facing(walls, a, b, glassSill, glassHead, distance, 2.25);
      distance += len;
    }
    const poly = pts.map(([u, v]) => new T.Vector2(u, v));
    for (const triangle of T.ShapeUtils.triangulateShape(poly, []))
      for (const index of triangle) {
        const [u, v] = pts[index];
        aluminium.p.push(u, shoulder.parapetY, v);
        aluminium.uv.push(u / 4.1, v / 4.1);
      }
  }
  panel(aluminium, highL, highR, 22.0, 24.35, -3.01, 5.2);
  panel(aluminium, highL, highR, 27.85, atrium.roofY, -3.01, 5.2);
  panel(aluminium, left, right, 21.96, 23.76, -2.46, 5.2);
  faceGlass(blue, highL, highR, 24.35, 27.85, -2.99);
  border(highL, highR, 24.35, 27.85, -2.87, 18, 2);
  cloth(highL, highR, 24.35, 26.27, -2.88);
  for (let u = highL; u < highR; u += 3.8)
    box(u, 25.64, -2.74, 0.22, 4.44, 0.36, bright);
  beam(highL, highR, atrium.roofY, -2.89, 0.24, 0.54, silver);
  panel(aluminium, highL + 1.25, highR - 1.25, atrium.roofY, atrium.roofScreenY, -3.63, 4.2);
  for (let u = highL + 1.3; u < highR - 1; u += 1.42)
    rod([u, atrium.roofY, -3.60], [u, atrium.roofScreenY, -3.60], 0.035, "#858e90");
  const [atriumSill, atriumHead] = atrium.glassY;
  faceGlass(clear, left, right, atriumSill, atriumHead, atrium.wallV);
  border(left, right, atriumSill, atriumHead, atrium.wallV + 0.12, 13, 4);
  cloth(left, right, ...atrium.louverY, atrium.wallV + 0.05);
  for (const u of [left, center - 7.45, center + 7.45, right])
    box(u, 15.52, atrium.wallV + 0.17, 0.23, 13.48, 0.39, silver);
  for (const y of [atriumSill, atriumHead + 0.12, 22.02])
    beam(left, right, y, atrium.wallV + 0.09, 0.27, 0.53, silver);
  // 门洞位于退进弧墙之间。上部玻璃跨过三组带边框的独立双开门。
  const entryL = center - entry.vestibuleWidth / 2,
    entryR = center + entry.vestibuleWidth / 2;
  const [firstDoor, , lastDoor] = entry.doorCenters;
  const halfDoor = entry.doorWidth / 2;
  for (const [u0, u1] of [[entryL, firstDoor - halfDoor], [lastDoor + halfDoor, entryR]]) {
    faceGlass(vestibule, u0, u1, entry.threshold, entry.doorHeadY, -0.15);
    border(u0, u1, entry.threshold, entry.doorHeadY, -0.05, 2, 1);
  }
  faceGlass(vestibule, entryL, entryR, entry.doorHeadY, atriumSill, -0.15);
  border(entryL, entryR, entry.doorHeadY, atriumSill, -0.05, 9, 3);
  for (const side of [-1, 1]) {
    box(center + side * 10.83, 4.33, entry.jambV, 2.44, 7.64, 1.34, gunmetal);
    box(center + side * 10.83, 0.65, entry.jambV + 0.03, 2.45, 0.3, 1.43, silver);
  }
  for (const u of entry.doorCenters) {
    faceGlass(vestibule, u - halfDoor, u + halfDoor, entry.threshold, entry.doorHeadY, entry.doorV);
    border(u - halfDoor, u + halfDoor, entry.threshold, entry.doorHeadY, entry.doorV + 0.055, 2, 1);
    for (const off of [-0.14, 0.14])
      rod([u + off, 1.39, 0.11], [u + off, 1.89, 0.11], 0.019, "#d7d8d1");
  }
  for (const u of [center - 7.1, center + 7.1]) {
    box(u, 4.13, 1.25, 0.39, 7.24, 0.51, steel);
    box(u, 7.76, 1.25, 0.71, 0.23, 0.78, bright);
  }
  // 玻璃雨棚由浅色框架跨过入口，白色前梁和内层横梁在仰视时同时可见。
  const canopyL = center - canopy.width / 2,
    canopyR = center + canopy.width / 2,
    canopyBack = canopy.backV,
    canopyFront = canopy.frontV;
  const roofGlass = buffer();
  for (let j = 0; j < 9; j++) {
    const s = canopyL + ((canopyR - canopyL) * j) / 9,
      e = canopyL + ((canopyR - canopyL) * (j + 1)) / 9;
    box(
      s,
      canopy.edgeY - 0.54,
      (canopyBack + canopyFront) / 2,
      0.17,
      0.35,
      canopyFront - canopyBack,
      bright,
    );
    horizon(
      roofGlass,
      s + 0.08,
      e - 0.08,
      canopyBack + 0.12,
      canopyFront - 0.12,
      canopy.edgeY - 0.25,
      2.45,
    );
  }
  box(
    canopyR,
    canopy.edgeY - 0.54,
    (canopyBack + canopyFront) / 2,
    0.17,
    0.35,
    canopyFront - canopyBack,
    bright,
  );
  for (let i = 0; i <= 4; i++)
    beam(
      canopyL,
      canopyR,
      canopy.edgeY - 0.55,
      canopyBack + ((canopyFront - canopyBack) * i) / 4,
      0.26,
      0.21,
      bright,
    );
  beam(canopyL, canopyR, canopy.edgeY - 0.20, canopyFront, 0.43, 0.34, "#e0dfd7");
  beam(
    entryL,
    entryR,
    canopy.edgeY - 0.86,
    1.32,
    0.49,
    0.65,
    "#dbd9cd",
  );
  for (const u of [entryL, entryR]) {
    box(u, canopy.edgeY - 0.56, 1.13, 2.35, 0.65, canopyFront + 1.17, "#d7d5cb");
  }
  // 与步行标高使用同一组踏步和坡道数据，避免接近门槛时出现跳变。
  beam(landing.leftU, landing.rightU, landing.topY / 2,
    (landing.backV + landing.frontV) / 2, landing.topY, landing.frontV - landing.backV, "#adada4");
  for (let i = 0; i < landing.stepCount; i++) {
    const h = (landing.stepCount - i) * landing.topY / (landing.stepCount + 1);
    const stepV = landing.frontV + i * landing.stepDepth;
    beam(
      landing.leftU,
      landing.rightU,
      h / 2,
      stepV + landing.stepDepth / 2,
      h,
      landing.stepDepth,
      "#b9b9ad",
    );
    beam(
      landing.leftU,
      landing.rightU,
      h - 0.018,
      stepV + landing.stepDepth - 0.025,
      0.037,
      0.056,
      "#d2d0bf",
    );
  }
  const rampSurface = buffer(),
    { startU: a, endU: b, nearV: z1, farV: z2, topY, endY } = ramp;
  quad(
    rampSurface,
    [
      [a, topY, z1],
      [a, topY, z2],
      [b, endY, z2],
      [b, endY, z1],
    ],
    [
      [0, 0],
      [0, 0.5],
      [3, 0.5],
      [3, 0],
    ],
  );
  for (const z of [z1, z2]) {
    quad(paving, [[a, 0, z], [b, 0, z], [b, endY, z], [a, topY, z]],
      [[0, 0], [3, 0], [3, endY], [0, topY]]);
    for (let j = 0; j <= 7; j++) {
      const t = j / 7,
        u = a + (b - a) * t,
        y = T.MathUtils.lerp(topY, endY, t);
      rod([u, y, z], [u, y + 0.85, z], 0.027, "#c0c6bf");
    }
    for (const h of [0.42, 0.82])
      rod([a, topY + h, z], [b, endY + h, z], 0.025, "#c6cbc4");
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
  // 南立面背向场景太阳，叠加少量同色漫反射近似广场和天空的补光。
  const mat = (map, bounce = 0) => new T.MeshLambertMaterial({
    map,
    side: T.DoubleSide,
    emissive: bounce ? 0xffffff : 0,
    emissiveMap: bounce ? map : null,
    emissiveIntensity: bounce,
  });
  make(walls, mat(tiles(true), 0.36));
  make(aluminium, mat(tiles(false), 0.33));
  make(clear, mat(glassMap(false), 0.15));
  make(blue, mat(glassMap(true), 0.19));
  make(vestibule, mat(glassMap(false, true), 0.09));
  const pavingMat = mat(plazaStone());
  make(paving, pavingMat).castShadow = false;
  make(rampSurface, pavingMat);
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

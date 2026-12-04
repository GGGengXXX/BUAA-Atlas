import * as T from "./vendor/three.module.min.js";
import { buildings } from "./geography.js";

// Geometry is original. Footprints and entrance nodes © OpenStreetMap contributors (ODbL).
// BUAA campus directory confirms the shop occupies the eastern ground floor of Heyi:
// https://www.buaa.edu.cn/info/1065/1759.htm (also shows racks, cases and blue pallets).
// BUAA's 2021 photo pair explicitly captioned 学院路校区南区宿舍楼、合一楼 shows
// Heyi's inset three-light windows, louvre and silver letters and the compound-curved
// white canopy and blue identification on Student Dormitory 7. Scroll to the historical
// section: https://www.sohu.com/a/492156174_434501
// Entrances use the surveyed nodes. Window pitches, sign positions and interior displays
// are approximations. The model does not assume an entrance in the untagged south wall.
const heyi = buildings.find((b) => b.id === "190427810");
const height = heyi.height;
const eastDoors = [
  { point: [361.9, 459.7], node: "12673023130" },
  { point: [363.6, 494.9], node: "11824030824" },
  { point: [364.1, 518.4], node: "12673023134", market: true },
];
const westDoors = [
  { point: [326.9, 457.6], node: "12673023146" },
  { point: [328.6, 507.1], node: "12673023145" },
];
export const heyiViews = [
  { id: "190427810", name: "合一楼东厅", point: [371.8, 459.4], heading: 1.6 },
  {
    id: "1368385730",
    name: "物美超市（合一楼）",
    point: [373.3, 518.1],
    heading: 1.6,
  },
  {
    id: "190427801",
    name: "学生7公寓南门",
    point: [503.5, 446.2],
    heading: 0.028,
  },
];

function frame(p, q) {
  const length = Math.hypot(q[0] - p[0], q[1] - p[1]);
  const x = (q[0] - p[0]) / length,
    z = (q[1] - p[1]) / length;
  return {
    length,
    angle: Math.atan2(-z, x),
    at(t, d = 0) {
      return [p[0] + x * t - z * d, p[1] + z * t + x * d];
    },
    along(point) {
      return (point[0] - p[0]) * x + (point[1] - p[1]) * z;
    },
  };
}

function bentFrontage(first, last) {
  const joint = first.length;
  return {
    joint,
    length: joint + last.length,
    angleAt: (t) => (t < joint ? first.angle : last.angle),
    at: (t, d = 0) => (t < joint ? first.at(t, d) : last.at(t - joint, d)),
    along(point) {
      const t = first.along(point);
      return t <= joint ? t : joint + last.along(point);
    },
  };
}

export function addHeyiComplex(scene) {
  const group = new T.Group();
  group.name = "合一楼、物美合一楼店与学生7公寓南门";
  const solid = [],
    cladding = [],
    windowGlass = [],
    glass = [],
    positions = [],
    fills = [];
  function block(f, t, d, y, w, depth, h, color, transparent = false) {
    if (f.joint > t - w / 2 + 0.001 && f.joint < t + w / 2 - 0.001) {
      for (const [a, b] of [
        [t - w / 2, f.joint],
        [f.joint, t + w / 2],
      ]) {
        block(f, (a + b) / 2, d, y, b - a, depth, h, color, transparent);
      }
      return;
    }
    if (color === stone && w > 6) {
      const n = Math.ceil(w / 5);
      for (let i = 0; i < n; i++)
        block(f, t + ((i + 0.5) / n - 0.5) * w, d, y, w / n, depth, h, color);
      return;
    }
    const [x, z] = f.at(t, d);
    const target = transparent
      ? glass
      : color === stone
        ? cladding
        : windowColors.has(color)
          ? windowGlass
          : solid;
    target.push([x, y, z, w, h, depth, f.angleAt?.(t) ?? f.angle, color]);
  }
  function quad(f, points, color) {
    const c = new T.Color(color);
    for (const i of [0, 1, 2, 0, 2, 3]) {
      const [t, d, y] = points[i],
        [x, z] = f.at(t, d);
      positions.push(x, y, z);
      fills.push(c.r, c.g, c.b);
    }
  }
  function sign(f, t, d, y, w, h, title, ink, background = null) {
    const c = document.createElement("canvas");
    c.width = 768;
    c.height = Math.max(86, Math.round((c.width * h) / w));
    const ctx = c.getContext("2d");
    if (background) {
      ctx.fillStyle = background;
      ctx.fillRect(0, 0, c.width, c.height);
    }
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font =
      "700 " +
      Math.round(c.height * 0.79) +
      'px "Microsoft YaHei", "Noto Sans CJK SC", sans-serif';
    ctx.shadowColor = "rgba(30,36,40,.65)";
    ctx.shadowOffsetX = 1.8;
    ctx.shadowOffsetY = 3;
    ctx.fillStyle = ink;
    ctx.fillText(title, c.width / 2, c.height * 0.51, c.width * 0.94);
    const texture = new T.CanvasTexture(c);
    texture.colorSpace = T.SRGBColorSpace;
    const mesh = new T.Mesh(
      new T.PlaneGeometry(w, h),
      new T.MeshBasicMaterial({
        map: texture,
        transparent: true,
        depthWrite: false,
        alphaTest: 0.1,
      }),
    );
    const [x, z] = f.at(t, d);
    mesh.position.set(x, y, z);
    mesh.rotation.y = f.angleAt?.(t) ?? f.angle;
    group.add(mesh);
  }
  const trim = "#222930",
    reveal = "#626974",
    stone = "#a6a8ac",
    mortar = "#95999b";
  const windowColors = new Set([
    "#6c8290",
    "#82929d",
    "#758994",
    "#80909b",
    "#95a4ae",
  ]);
  function windowBay(f, t, y, w, h, index) {
    block(f, t, 0.007, y, w + 0.12, 0.09, h + 0.12, reveal);
    block(f, t, 0.07, y, w, 0.09, h, trim);
    // Beihang's close-up shows three dark mullioned lower lights with three
    // transoms above them; a louvred ventilator replaces selected transoms.
    const pane = w / 3,
      bottom = h * 0.71,
      top = h - bottom;
    for (let k = 0; k < 3; k++) {
      const px = t + (k - 1) * pane;
      block(
        f,
        px,
        0.125,
        y - top / 2,
        pane - 0.065,
        0.028,
        bottom - 0.07,
        ["#6c8290", "#82929d", "#758994", "#80909b"][(index + k) % 4],
      );
      const vent = k === 2 && index % 3 === 1;
      block(
        f,
        px,
        0.126,
        y + bottom / 2,
        pane - 0.065,
        0.028,
        top - 0.07,
        vent ? "#45484a" : "#95a4ae",
      );
      if (vent)
        for (let j = 0; j < 5; j++)
          block(
            f,
            px,
            0.146,
            y + bottom / 2 + (j - 2) * 0.072,
            pane - 0.095,
            0.022,
            0.024,
            "#858888",
          );
    }
    block(f, t, 0.13, y - h / 2 - 0.058, w + 0.17, 0.25, 0.105, "#babbbc");
  }
  const wallFaces = heyi.points.map((p, i) =>
    frame(p, heyi.points[(i + 1) % heyi.points.length]),
  );
  // Keep the eastern wall as one frontage; the original outline bends 0.2m at
  // the middle entrance. Door frames below are positioned on their own surveyed
  // node instead of moving that doorway to the nearest repeated window bay.
  const east = bentFrontage(wallFaces[2], wallFaces[3]);
  const west = wallFaces[0],
    south = wallFaces[1],
    north = wallFaces[4];
  function frontage(f, doors) {
    const entries = doors
      .map((entry) => ({
        ...entry,
        t: f.along(entry.point),
        half: entry.market ? 6 : 2.55,
      }))
      .sort((a, b) => a.t - b.t);
    // No opaque box behind the openings: the wall stops at each jamb.
    let start = 0;
    function fillGround(left, right) {
      if (right <= left) return;
      block(f, (left + right) / 2, -0.12, 1.55, right - left, 0.24, 3.1, stone);
      const n = Math.floor((right - left) / 4.9);
      for (let j = 0; j < n; j++)
        windowBay(
          f,
          left + ((j + 0.5) * (right - left)) / n,
          1.72,
          Math.min(3.15, (right - left) / n - 0.95),
          1.72,
          j + 1,
        );
    }
    for (const e of entries) {
      fillGround(start, e.t - e.half);
      start = e.t + e.half;
    }
    fillGround(start, f.length);
    block(
      f,
      f.length / 2,
      -0.13,
      (height + 3.1) / 2,
      f.length,
      0.26,
      height - 3.1,
      stone,
    );
    block(
      f,
      f.length / 2,
      -0.01,
      height + 0.06,
      f.length,
      0.47,
      0.17,
      "#bfc0c1",
    );
    const n = Math.round(f.length / 4.8),
      pitch = f.length / n;
    for (let col = 0; col < n; col++) {
      const x = (col + 0.5) * pitch;
      for (let level = 1; level < 4; level++)
        windowBay(
          f,
          x,
          level * 3.3 + 1.54,
          pitch * 0.73,
          1.85,
          col + level * 2,
        );
      if (col > 0)
        block(
          f,
          col * pitch,
          0.015,
          (height + 3.12) / 2,
          0.021,
          0.025,
          height - 3.12,
          mortar,
        );
    }
    for (const y of [3.21, 6.53, 9.82, 12.95])
      block(f, f.length / 2, 0.018, y, f.length, 0.034, 0.027, mortar);
    for (const e of entries) {
      // Anchor each opening to the recorded door on even the slightly bent east wall.
      const at = f.at(e.t),
        gap = Math.hypot(e.point[0] - at[0], e.point[1] - at[1]);
      const outward = east === f ? gap : 0;
      buildEntrance(f, e.t, outward, e.half, e.market);
    }
  }
  function glazedDoor(f, t, d, w, h) {
    for (const a of [-w / 2, 0, w / 2])
      block(f, t + a, d, 1.36, 0.068, 0.09, h, trim);
    block(f, t, d, h - 0.07, w, 0.1, 0.1, "#5b646a");
    block(f, t, d, 0.15, w, 0.09, 0.19, "#777d7f");
    for (const s of [-1, 1]) {
      block(
        f,
        t + (s * w) / 4,
        d,
        1.4,
        w / 2 - 0.08,
        0.025,
        2.45,
        "#96afb7",
        true,
      );
      block(f, t + s * 0.12, d + 0.07, 1.1, 0.036, 0.075, 0.43, "#c0c4c0");
    }
  }
  function buildEntrance(f, t, d, half, market) {
    const depth = market ? 7.3 : 3.8,
      width = half * 2;
    block(
      f,
      t,
      -depth / 2,
      0.08,
      width,
      depth,
      0.14,
      market ? "#d4d1b9" : "#b7b9b6",
    );
    block(f, t, -depth / 2, 3.03, width, depth, 0.14, "#e0dfd3");
    block(
      f,
      t,
      -depth,
      1.48,
      width,
      0.16,
      2.93,
      market ? "#284458" : "#aaaead",
    );
    for (const s of [-1, 1])
      block(
        f,
        t + s * (half - 0.055),
        -depth / 2,
        1.5,
        0.12,
        depth,
        2.99,
        market ? "#d4d2c8" : "#babbb7",
      );
    const doorW = market ? 2.12 : 2.6;
    glazedDoor(f, t, d - 0.17, doorW, 2.73);
    for (const s of [-1, 1]) {
      const paneW = half - doorW / 2;
      block(
        f,
        t + s * (doorW / 2 + paneW / 2),
        d - 0.13,
        1.49,
        paneW - 0.08,
        0.032,
        2.88,
        "#b0c4c8",
        true,
      );
      block(
        f,
        t + s * (half - 0.045),
        d - 0.12,
        1.53,
        0.09,
        0.12,
        3.06,
        "#606771",
      );
      block(
        f,
        t + s * (doorW / 2 + paneW / 2),
        d - 0.12,
        0.22,
        paneW,
        0.15,
        0.28,
        "#a1a5a4",
      );
      if (market)
        block(f, t + s * (half - 1.7), d - 0.13, 1.5, 0.07, 0.1, 2.8, trim);
    }
    block(f, t, d + 0.1, 2.96, width + 0.12, 0.54, 0.2, "#929a9d");
    for (let j = 1; j <= Math.floor(depth / 2); j++) {
      block(f, t, -j * 1.85, 2.93, 2, 0.32, 0.05, "#f7eecb");
    }
    if (market) {
      sign(f, t, d + 0.24, 3.24, 5.6, 0.52, "物美超市", "#fbfbef", "#aa353a");
      storeDisplay(f, t);
    } else {
      // Floor-atrium designation from the dining directory; interior table
      // grouping is indicative. Do not put merchandising on the public street.
      for (const s of [-1, 1]) {
        block(f, t + s * 1.48, -2.1, 0.81, 1.27, 0.8, 0.1, "#d6be92");
        block(f, t + s * 1.48, -2.1, 0.44, 0.18, 0.49, 0.68, "#7d8780");
        for (const q of [-1, 1])
          block(
            f,
            t + s * 1.48,
            -2.1 + q * 0.55,
            0.48,
            1.14,
            0.28,
            0.09,
            "#bb9c72",
          );
      }
    }
  }
  function storeDisplay(f, t) {
    // The directory interior shows a pale tiled floor, blue rear wall,
    // aluminium fridge line, front pallet displays and low grocery gondolas.
    for (const s of [-1, 1]) {
      const x = t + s * 3.15;
      for (let row = 0; row < 4; row++) {
        const y = 0.44 + row * 0.34;
        block(f, x, -3.8, y, 2.8, 0.92, 0.065, "#d4d0bb");
        for (let k = 0; k < 9; k++)
          block(
            f,
            x - 1.18 + k * 0.29,
            -3.46,
            y + 0.14,
            0.22,
            0.24,
            0.24,
            ["#cc6551", "#e5b64e", "#91a465", "#af5660", "#e2d4a3"][
              (k + 2 * row + (s + 1)) % 5
            ],
          );
      }
      block(f, x, -3.9, 0.83, 0.12, 0.16, 1.53, "#85867a");
      block(f, x, -1.58, 0.16, 1.22, 0.98, 0.17, "#2e6585");
      for (let i = 0; i < 3; i++)
        for (let j = 0; j < 2; j++)
          block(
            f,
            x + (j - 0.5) * 0.52,
            -1.6,
            0.34 + i * 0.28,
            0.49,
            0.69,
            0.25,
            i % 2 ? "#e4e3d5" : "#86718a",
          );
    }
    for (let j = 0; j < 4; j++) {
      const x = t - 3.75 + j * 2.5;
      block(f, x, -6.73, 1.35, 2.2, 0.67, 2.34, "#b3bdba");
      block(f, x, -6.35, 1.32, 1.95, 0.06, 1.93, "#577476");
      for (let a = 0; a < 4; a++) {
        block(f, x, -6.28, 0.63 + a * 0.41, 1.9, 0.05, 0.04, "#dad9bd");
        for (let k = 0; k < 6; k++)
          block(
            f,
            x - 0.78 + k * 0.31,
            -6.25,
            0.76 + a * 0.41,
            0.19,
            0.04,
            0.2,
            ["#ba695e", "#a5b78d", "#d7bf67"][(a + k) % 3],
          );
      }
    }
  }
  frontage(east, eastDoors);
  frontage(west, westDoors);
  frontage(south, []);
  frontage(north, []);
  sign(
    east,
    east.along(eastDoors[0].point),
    0.22,
    6.52,
    7.55,
    1.15,
    "合 一 楼",
    "#eeefeb",
  );
  // Flat roof is supported by the actual OSM shell; no duplicate upper store.
  const outline = heyi.points,
    center = outline.reduce(
      (a, p) => [a[0] + p[0] / outline.length, a[1] + p[1] / outline.length],
      [0, 0],
    );
  const roof = new T.Color("#8e9294");
  outline.forEach((p, i) => {
    for (const v of [p, outline[(i + 1) % outline.length], center]) {
      positions.push(v[0], height + 0.01, v[1]);
      fills.push(roof.r, roof.g, roof.b);
    }
  });
  // Recorded parcel locker and benches south of Heyi. No mapped entrance on
  // this short wall; the directory does not establish a south-facing grocery.
  const street = frame([345.3, 540.2], [346.3, 540.2]);
  block(street, 0, 0, 1.04, 2.66, 0.62, 1.98, "#a2a9a4");
  for (let k = 0; k < 6; k++)
    for (let j = 0; j < 4; j++) {
      block(
        street,
        (k - 2.5) * 0.42,
        0.325,
        0.38 + j * 0.41,
        0.39,
        0.025,
        0.38,
        k === 3 && j === 2 ? "#354952" : "#b6bcb4",
      );
      block(
        street,
        (k - 2.5) * 0.42 + 0.11,
        0.347,
        0.41 + j * 0.41,
        0.05,
        0.015,
        0.024,
        "#6f756f",
      );
    }
  for (const p of [
    [362, 544.4],
    [367.8, 544.2],
  ]) {
    const f = frame(p, [p[0] + 1, p[1] - 0.03]);
    block(f, 0, 0, 0.46, 1.7, 0.44, 0.11, "#a38669");
    for (const s of [-0.62, 0.62])
      block(f, s, 0, 0.23, 0.15, 0.4, 0.42, "#606a67");
  }

  // Dorm 7 is the specific blue-lettered entrance in BUAA's photo pair.
  // Its south doorway is OSM node 12673023124: https://www.openstreetmap.org/node/12673023124
  const dorm = frame([503.3, 439], [504.3, 438.973]);
  for (let j = 0; j < 3; j++)
    block(
      dorm,
      0,
      1.06 + j * 0.28,
      (0.13 * (3 - j)) / 2,
      7.9,
      0.65,
      0.13 * (3 - j),
      "#b6afa4",
    );
  block(dorm, 0, 0.47, 0.22, 8.05, 0.94, 0.44, "#c5bfb4");
  for (const s of [-1, 1]) {
    block(dorm, s * 4.06, 0.33, 2.33, 1.6, 0.94, 4.55, "#9aa4b5");
    block(dorm, s * 3.23, 0.64, 1.69, 0.23, 0.52, 2.65, "#eeeae0");
    block(dorm, s * 2.0, 0.18, 1.56, 1.59, 0.24, 2.25, "#d6d4ca");
  }
  block(dorm, 0, 0.22, 1.65, 2.41, 0.28, 2.42, "#52636c");
  for (const s of [-1, 1]) {
    block(dorm, s * 0.56, 0.38, 1.57, 0.99, 0.04, 2.09, "#809196");
    block(dorm, s * 0.18, 0.43, 1.47, 0.043, 0.07, 0.35, "#d3d7d4");
  }
  // Segmented curved fascia and soffit; a continuous shallow convex bow
  // places the centrally mounted identification forward of the flanking piers.
  for (let i = 0; i < 16; i++) {
    const a = -3.5 + (i * 7) / 16,
      b = a + 7 / 16;
    const fa = 0.56 + 1.08 * (1 - (a / 3.5) ** 2),
      fb = 0.56 + 1.08 * (1 - (b / 3.5) ** 2);
    quad(
      dorm,
      [
        [a, fa, 2.91],
        [b, fb, 2.91],
        [b, fb, 3.99],
        [a, fa, 3.99],
      ],
      "#e8e7de",
    );
    quad(
      dorm,
      [
        [a, 0.05, 2.91],
        [b, 0.05, 2.91],
        [b, fb, 2.91],
        [a, fa, 2.91],
      ],
      "#d7d5c9",
    );
    quad(
      dorm,
      [
        [a, fa, 3.99],
        [b, fb, 3.99],
        [b, 0.05, 3.99],
        [a, 0.05, 3.99],
      ],
      "#e2e0d6",
    );
  }
  sign(dorm, 0, 1.66, 3.48, 4.84, 0.79, "学生7公寓", "#17549b");

  function instances(entries, material) {
    const mesh = new T.InstancedMesh(
      new T.BoxGeometry(1, 1, 1),
      material,
      entries.length,
    );
    const obj = new T.Object3D(),
      color = new T.Color();
    entries.forEach(([x, y, z, w, h, d, angle, c], i) => {
      obj.position.set(x, y, z);
      obj.scale.set(w, h, d);
      obj.rotation.y = angle;
      obj.updateMatrix();
      mesh.setMatrixAt(i, obj.matrix);
      mesh.setColorAt(i, color.set(c));
    });
    mesh.receiveShadow = true;
    mesh.castShadow = !material.transparent;
    mesh.computeBoundingSphere();
    group.add(mesh);
  }
  instances(solid, new T.MeshStandardMaterial({ roughness: 0.8 }));
  // Draw the fine aggregate as a reusable material, with the measured panel
  // joints above supplying the larger scale. Street-facing windows carry a
  // soft sky reflection underneath their modelled mullions and louvres.
  const surface = document.createElement("canvas");
  surface.width = 192;
  surface.height = 192;
  const surfaceContext = surface.getContext("2d");
  const aggregate = surfaceContext.createImageData(192, 192);
  let random = 4619;
  for (let i = 0; i < aggregate.data.length; i += 4) {
    random = (Math.imul(random, 1664525) + 1013904223) >>> 0;
    const v = 234 + (random >>> 27) * 0.65;
    aggregate.data.set([v, v, v, 255], i);
  }
  surfaceContext.putImageData(aggregate, 0, 0);
  const grain = new T.CanvasTexture(surface);
  grain.colorSpace = T.SRGBColorSpace;
  instances(
    cladding,
    new T.MeshStandardMaterial({ map: grain, roughness: 0.87 }),
  );
  const pane = document.createElement("canvas");
  pane.width = 96;
  pane.height = 128;
  const pc = pane.getContext("2d");
  const sky = pc.createLinearGradient(0, 0, 19, 128);
  sky.addColorStop(0, "#b7cad5");
  sky.addColorStop(0.38, "#edf1f1");
  sky.addColorStop(0.72, "#d6e0df");
  sky.addColorStop(1, "#a6b5a8");
  pc.fillStyle = sky;
  pc.fillRect(0, 0, 96, 128);
  const gloss = new T.CanvasTexture(pane);
  gloss.colorSpace = T.SRGBColorSpace;
  instances(
    windowGlass,
    new T.MeshStandardMaterial({
      map: gloss,
      roughness: 0.32,
      metalness: 0.07,
    }),
  );
  instances(
    glass,
    new T.MeshStandardMaterial({
      transparent: true,
      opacity: 0.14,
      depthWrite: false,
      roughness: 0.19,
      metalness: 0.12,
    }),
  );
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("color", new T.Float32BufferAttribute(fills, 3));
  geometry.computeVertexNormals();
  const surfaces = new T.Mesh(
    geometry,
    new T.MeshStandardMaterial({
      vertexColors: true,
      side: T.DoubleSide,
      roughness: 0.8,
    }),
  );
  surfaces.receiveShadow = true;
  surfaces.castShadow = true;
  group.add(surfaces);
  scene.add(group);
}

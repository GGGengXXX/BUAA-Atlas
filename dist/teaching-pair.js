// North-facing former departmental buildings along the old teaching axis.
// Beihang, 24 October 2026: completed exteriors and close-ups, figures 9–11,
// 19–22 and 38–43. The aircraft coffers in figures 29–32 are indoors.
// https://www.thepaper.cn/newsDetail_forward_34327133
// The Beijing historical-building inventory describes four-storey centres,
// three-storey wings, six columns, three entrance treads, flowerbeds, south
// glazing, and the contrasting ornate vs. flat north porticos.
// https://peking.bjd.com.cn/content/s662479c1e4b0f6c5abd5d3cb.html
// https://xyh.buaa.edu.cn/__local/E/31/0D/B53356BBB65A8A8AD02D8AE3AA4_900191D9_106C147.pdf#page=34
// OSM footprints and surveyed entrance nodes © OpenStreetMap contributors.
// Vertical dimensions, exact window pitches and moulding profiles are
// estimates from the finished images. Both porticos are open at ground level.
import * as T from "./vendor/three.module.min.js";
import { buildings } from "./geography.js";

const unitHeight = 4.06;
const pierU = [-10.75, -6.44, -2.14, 2.14, 6.44, 10.75];
const pierV = -5.47,
  pierWidth = 0.73,
  pierDepth = 0.83;
const beds = [-9.67, 9.67],
  bedWidth = 3.87,
  bedDepth = 1.28,
  bedV = -6.04;
const landing = { half: 11.72, edge: -5.97, top: 0.45 };
const risers = [
  { edge: -7.12, top: 0.15 },
  { edge: -6.72, top: 0.3 },
  { edge: -6.32, top: 0.45 },
];
const stairHalf = 7.7;
const specs = [
  {
    id: "265004782",
    name: "一号楼",
    ornate: true,
    front: [14, 9],
    back: [3, 4],
    northDoor: [948.64, 363.61],
    southDoor: [951.62, 393.04],
    west: [0, 1, 2, 3, 14, 15],
    east: [9, 4, 5, 6, 7, 8],
    center: [14, 3, 4, 9],
    body: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 14, 15],
  },
  {
    id: "265004783",
    name: "二号楼",
    ornate: false,
    front: [12, 11],
    back: [5, 6],
    northDoor: [813.03, 374.39],
    southDoor: [814.41, 398.02],
    west: [0, 1, 2, 3, 4, 5, 12, 13],
    east: [11, 6, 7, 8, 9, 10],
    center: [12, 5, 6, 11],
    body: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13],
  },
];
function prepare(spec) {
  const building = buildings.find((b) => b.id === spec.id),
    ring = building.points;
  const [a, b] = spec.front.map((i) => ring[i]),
    dx = b[0] - a[0],
    dz = b[1] - a[1],
    len = Math.hypot(dx, dz);
  const co = dx / len,
    si = -dz / len,
    yaw = Math.atan2(si, co);
  const projection =
    (spec.northDoor[0] - a[0]) * co - (spec.northDoor[1] - a[1]) * si;
  const x0 = a[0] + co * projection,
    z0 = a[1] - si * projection;
  const world = (u, v) => [x0 + u * co + v * si, z0 - u * si + v * co];
  const local = ([x, z]) => [
    (x - x0) * co - (z - z0) * si,
    (x - x0) * si + (z - z0) * co,
  ];
  const rect = (u, v, w, d) =>
    [
      [-w, -d],
      [w, -d],
      [w, d],
      [-w, d],
    ].map(([du, dv]) => world(u + du / 2, v + dv / 2));
  const barriers = [
    ...pierU.map((u, i) => ({
      id: spec.id + "-pier-" + i,
      points: rect(u, pierV, pierWidth, pierDepth),
    })),
    ...beds.map((u, i) => ({
      id: spec.id + "-bed-" + i,
      points: rect(u, bedV, bedWidth, bedDepth),
    })),
  ];
  return {
    ...spec,
    ring,
    co,
    si,
    yaw,
    world,
    local,
    barriers,
    ground: spec.body.map((i) => ring[i]),
  };
}
const pair = specs.map(prepare);
export const teachingPairIds = new Set(pair.map((b) => b.id));
export function pairGroundShapes(building) {
  const b = pair.find((s) => s.id === building.id);
  if (!b) return [building];
  return [
    { ...building, points: b.ground },
    ...b.barriers.map((part) => ({
      ...building,
      ...part,
      name: "",
      holes: [],
    })),
  ];
}
export function teachingPairFloor(x, z) {
  for (const b of pair) {
    const [u, v] = b.local([x, z]);
    if (v > 0.04 || Math.abs(u) > landing.half || v < risers[0].edge) continue;
    if (v >= landing.edge) return landing.top;
    if (Math.abs(u) > stairHalf) continue;
    for (let i = risers.length - 1; i >= 0; i--)
      if (v >= risers[i].edge) return risers[i].top;
  }
  return 0;
}
export const teachingPairViews = pair.map((b) => {
  const behind = b.local(b.southDoor);
  return {
    id: b.id,
    name: b.name,
    road: b.world(0, -18.3),
    porch: b.world(0, -2.95),
    entrance: b.world(0, -0.14),
    rearRoad: b.world(behind[0], behind[1] + 12.5),
    rear: b.southDoor,
    heading: b.yaw - Math.PI,
  };
});

function windowTexture(top) {
  const c = document.createElement("canvas");
  c.width = 384;
  c.height = 384;
  const g = c.getContext("2d"),
    w = c.width,
    h = c.height;
  g.fillStyle = top ? "#efe9d9" : "#eee8da";
  g.fillRect(0, 0, w, h);
  // Render from scratch: lightly speckled sand finish, the cast spandrel
  // relief, deep window reveals, bronze/black frames and blue-green glass.
  let seed = top ? 43 : 81;
  const rnd = () =>
    ((seed = (Math.imul(seed, 1664525) + 1013904223) | 0) >>> 0) / 4294967296;
  for (let i = 0; i < 6000; i++) {
    g.fillStyle =
      rnd() > 0.5 ? "rgba(116,109,94,.09)" : "rgba(255,255,246,.22)";
    g.fillRect(rnd() * w, rnd() * h, 1 + rnd(), 1 + rnd());
  }
  const x = top ? 46 : 53,
    y = top ? 50 : 51,
    ww = w - 2 * x,
    hh = top ? 231 : 217;
  g.fillStyle = "#b3aa91";
  g.fillRect(x - 5, y - 4, ww + 10, hh + 10);
  g.fillStyle = "#756f5d";
  g.fillRect(x, y, ww, hh);
  const glass = g.createLinearGradient(0, y, ww, y + hh);
  glass.addColorStop(0, "#506c78");
  glass.addColorStop(0.28, "#63818c");
  glass.addColorStop(0.61, "#66858a");
  glass.addColorStop(1, "#485c56");
  g.fillStyle = glass;
  g.fillRect(x + 6, y + 6, ww - 12, hh - 12);
  g.save();
  g.beginPath();
  g.rect(x + 6, y + 6, ww - 12, hh - 12);
  g.clip();
  for (let i = 0; i < 22; i++) {
    const px = x + rnd() * ww,
      py = y + hh * (0.5 + rnd() * 0.58);
    g.fillStyle = "rgba(47,65,55,.10)";
    g.beginPath();
    g.ellipse(px, py, 18 + rnd() * 45, 10 + rnd() * 24, -0.64, 0, 2 * Math.PI);
    g.fill();
  }
  g.restore();
  g.fillStyle = "#393e39";
  g.fillRect(x + ww * 0.5 - 3, y + 4, 7, hh - 8);
  g.fillRect(x + 4, y + hh * 0.29, ww - 8, 7);
  g.fillStyle = "#bec0aa";
  g.fillRect(x + ww * 0.5 + 3, y + 6, 1, hh - 12);
  g.fillRect(x + 6, y + hh * 0.29 + 5, ww - 12, 1);
  g.fillStyle = "#c4bca7";
  g.fillRect(x - 8, y + hh + 6, ww + 16, 5);
  g.fillStyle = "rgba(112,101,82,.36)";
  g.fillRect(0, h - 2, w, 2);
  g.fillRect(0, 0, 1, h);
  if (!top) {
    function motif(oy, color) {
      const cx = w / 2,
        cy = 329 + oy;
      g.strokeStyle = color;
      g.lineWidth = 2.3;
      g.lineJoin = "round";
      for (const d of [-1, 1]) {
        g.beginPath();
        g.moveTo(cx, cy + 5);
        g.lineTo(cx + d * 11, cy + 10);
        g.lineTo(cx + d * 16, cy + 6);
        g.lineTo(cx + d * 12, cy + 3);
        g.lineTo(cx + d * 27, cy + 3);
        g.lineTo(cx + d * 34, cy - 4);
        g.lineTo(cx + d * 26, cy - 4);
        g.stroke();
      }
      g.strokeRect(cx - 5, cy - 5, 10, 7);
    }
    motif(1.8, "#b7ae94");
    motif(-0.4, "#f7efda");
  }
  const tx = new T.CanvasTexture(c);
  tx.colorSpace = T.SRGBColorSpace;
  tx.wrapS = tx.wrapT = T.RepeatWrapping;
  tx.anisotropy = 4;
  return tx;
}
function letteringTexture() {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 512;
  const g = c.getContext("2d");
  for (let i = 0; i < 2; i++) {
    const x = i * 128;
    g.fillStyle = "#473e33";
    g.fillRect(x, 0, 124, 510);
    g.strokeStyle = "#a18557";
    g.lineWidth = 3;
    g.strokeRect(x + 8, 7, 108, 494);
    g.fillStyle = "#c4a365";
    g.font = '46px "KaiTi","STKaiti",serif';
    g.textAlign = "center";
    for (const [k, char] of [...(i ? "二号楼" : "一号楼")].entries())
      g.fillText(char, x + 62, 179 + k * 92);
    g.strokeStyle = "#9b855c";
    g.lineWidth = 2;
    g.beginPath();
    g.arc(x + 62, 72, 26, 0, 2 * Math.PI);
    g.stroke();
  }
  // Inscription, vertical, right to left, after Beihang's close-up (figure 11).
  g.fillStyle = "#7b6f53";
  g.fillRect(270, 3, 750, 498);
  g.fillStyle = "#c6c3a7";
  g.fillRect(289, 22, 712, 460);
  let seed = 79;
  const rand = () =>
    ((seed = (Math.imul(seed, 1664525) + 1013904223) | 0) >>> 0) / 4294967296;
  for (let i = 0; i < 9000; i++) {
    g.fillStyle =
      rand() > 0.5 ? "rgba(112,124,107,.19)" : "rgba(223,232,211,.27)";
    g.fillRect(
      292 + rand() * 705,
      22 + rand() * 456,
      1 + rand() * 3,
      1 + rand() * 3,
    );
  }
  g.fillStyle = "#646750";
  g.textAlign = "center";
  function column(chars, x, y, step, size) {
    g.font = size + 'px "KaiTi","STKaiti",serif';
    [...chars].forEach((ch, i) => g.fillText(ch, x, y + i * step));
  }
  column("奠基", 889, 188, 126, 103);
  column("紀念", 745, 188, 126, 103);
  column("公元一九", 619, 138, 71, 53);
  column("五三年六", 537, 138, 71, 53);
  column("月一日立", 455, 138, 71, 53);
  const tx = new T.CanvasTexture(c);
  tx.colorSpace = T.SRGBColorSpace;
  tx.anisotropy = 8;
  return tx;
}

export function addTeachingPair(scene) {
  const group = new T.Group();
  group.name = "一号、二号教学楼";
  scene.add(group);
  const geometries = {
    solid: new T.BoxGeometry(1, 1, 1),
    leaf: new T.IcosahedronGeometry(1, 0),
  };
  const matrices = { solid: [], leaf: [] },
    working = new T.Object3D(),
    tint = new T.Color();
  const materials = {
    wall: new T.MeshLambertMaterial({
      color: 0xffffff,
      vertexColors: true,
      side: T.DoubleSide,
    }),
    normal: new T.MeshLambertMaterial({
      map: windowTexture(false),
      side: T.DoubleSide,
    }),
    top: new T.MeshLambertMaterial({
      map: windowTexture(true),
      side: T.DoubleSide,
    }),
    lettering: new T.MeshBasicMaterial({
      map: letteringTexture(),
      side: T.DoubleSide,
    }),
  };
  const data = Object.fromEntries(
    Object.keys(materials).map((k) => [
      k,
      { pos: [], uv: [], color: [], idx: [] },
    ]),
  );
  const plaster = 0xf0e9d8,
    stone = 0xdad1bc,
    bevel = 0xcebea1,
    dark = 0x51473c,
    wood = 0x977447,
    gold = 0xb79455,
    pane = 0x526e70,
    maroon = 0x5e4235,
    cornice = 0xf4ead5;
  for (const b of pair) {
    const localRing = b.ring.map(b.local),
      front = b.front.map((i) => localRing[i]);
    const [rearU, rearV] = b.local(b.southDoor),
      rear = b.back.map((i) => localRing[i]);
    function point(u, y, v) {
      const [x, z] = b.world(u, v);
      return [x, y, z];
    }
    function addItem(type, u, y, v, w, h, d, color, ry = 0, rx = 0, rz = 0) {
      working.position.fromArray(point(u, y, v));
      working.rotation.set(rx, b.yaw + ry, rz, "YXZ");
      working.scale.set(w, h, d);
      working.updateMatrix();
      matrices[type].push([working.matrix.clone(), new T.Color(color)]);
    }
    const box = (u, y, v, w, h, d, color, ry = 0, rx = 0, rz = 0) =>
      addItem("solid", u, y, v, w, h, d, color, ry, rx, rz);
    function poly(kind, vertices, uv, idx, color = plaster) {
      const d = data[kind],
        offset = d.pos.length / 3;
      tint.set(color);
      for (const p of vertices) {
        d.pos.push(...point(...p));
        d.color.push(tint.r, tint.g, tint.b);
      }
      d.uv.push(...uv);
      d.idx.push(...idx.map((i) => i + offset));
    }
    function quad(
      kind,
      vertices,
      repeat = 1,
      color = plaster,
      uv = [0, 0, repeat, 0, repeat, 1, 0, 1],
    ) {
      poly(kind, vertices, uv, [0, 1, 2, 0, 2, 3], color);
    }
    function wall(a, c, lo, hi, kind, col = plaster, width = 3.95) {
      const repeats = Math.max(
        1,
        Math.round(Math.hypot(c[0] - a[0], c[1] - a[1]) / width),
      );
      quad(
        kind,
        [
          [a[0], lo, a[1]],
          [c[0], lo, c[1]],
          [c[0], hi, c[1]],
          [a[0], hi, a[1]],
        ],
        repeats,
        col,
      );
    }
    function beam(a, c, y, height, depth, col, outset = 0) {
      const dx = c[0] - a[0],
        dz = c[1] - a[1],
        len = Math.hypot(dx, dz),
        ry = -Math.atan2(dz, dx);
      box(
        (a[0] + c[0]) / 2 + (dz / len) * outset,
        y,
        (a[1] + c[1]) / 2 - (dx / len) * outset,
        len,
        height,
        depth,
        col,
        ry,
      );
    }
    function slice(a, c, t) {
      return [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t];
    }
    function steppedWall(a, c, n, side) {
      const lo = Math.min(a[0], c[0]),
        hi = Math.max(a[0], c[0]);
      const cut = side === "north" ? [0, 11.75] : [rearU, 3.18];
      const cuts = side ? [lo, cut[0] - cut[1], cut[0] + cut[1], hi] : [];
      for (let f = 0; f < n; f++) {
        const bottom = f * unitHeight,
          top = (f + 1) * unitHeight,
          style = f === 3 ? "top" : "normal";
        if (!side) {
          wall(a, c, bottom, top, style);
          continue;
        }
        for (let j = 1; j < cuts.length; j++) {
          const left = slice(a, c, (cuts[j - 1] - a[0]) / (c[0] - a[0])),
            right = slice(a, c, (cuts[j] - a[0]) / (c[0] - a[0]));
          const inside =
            cuts[j - 1] >= cut[0] - cut[1] && cuts[j] <= cut[0] + cut[1];
          const plain = inside && (side === "north" ? f < 2 : f < 3);
          wall(
            left,
            right,
            bottom,
            top,
            plain ? "wall" : style,
            plaster,
            f === 3 ? 2.45 : 4.0,
          );
        }
      }
    }
    function mass(indices, levels, center) {
      const ring = indices.map((i) => localRing[i]);
      const h = levels * unitHeight,
        roofVerts = ring.map(([u, v]) => [u, h + 0.12, v]);
      const tri = T.ShapeUtils.triangulateShape(
        ring.map((p) => new T.Vector2(...p)),
        [],
      ).flat();
      poly(
        "wall",
        roofVerts,
        ring.flatMap(([u, v]) => [u * 0.1, v * 0.1]),
        tri,
        0x9f9d8f,
      );
      for (let i = 0; i < ring.length; i++) {
        const a = ring[i],
          c = ring[(i + 1) % ring.length],
          len = Math.hypot(c[0] - a[0], c[1] - a[1]);
        const atFront =
          (center && a === front[0] && c === front[1]) ||
          (center && a === front[1] && c === front[0]);
        const atRear =
          center &&
          ((a === rear[0] && c === rear[1]) ||
            (a === rear[1] && c === rear[0]));
        if (
          !center &&
          b.center.includes(indices[i]) &&
          b.center.includes(indices[(i + 1) % ring.length])
        )
          continue;
        steppedWall(a, c, levels, atFront ? "north" : atRear ? "south" : null);
        beam(a, c, 0.22, 0.44, 0.11, 0xbeb7a4);
        beam(a, c, h - 0.18, 0.27, 0.36, stone);
        beam(a, c, h + 0.07, 0.21, b.ornate ? 0.91 : 0.69, cornice);
        beam(
          a,
          c,
          h + 0.18,
          0.075,
          b.ornate ? 1.03 : 0.78,
          b.ornate ? maroon : bevel,
        );
        if (b.ornate && len > 3) {
          const count = Math.round(len / 0.52),
            ang = -Math.atan2(c[1] - a[1], c[0] - a[0]);
          for (let k = 0; k < count; k++) {
            const p = slice(a, c, (k + 0.5) / count);
            box(p[0], h - 0.065, p[1], 0.14, 0.25, 0.92, 0xc7b79b, ang);
            box(p[0], h - 0.077, p[1], 0.146, 0.18, 1.01, maroon, ang);
          }
        }
      }
    }
    mass(b.west, 3, false);
    mass(b.east, 3, false);
    mass(b.center, 4, true);

    // The six full-height piers support a two-storey porch, independent of
    // the four-storey teaching block. No wall occupies the mapped projection.
    box(
      0,
      landing.top / 2,
      landing.edge / 2,
      landing.half * 2,
      landing.top,
      -landing.edge,
      stone,
    );
    risers.forEach((r, i) => {
      const next = risers[i + 1]?.edge || landing.edge;
      box(
        0,
        r.top / 2,
        (r.edge + next) / 2,
        2 * stairHalf,
        r.top,
        next - r.edge,
        0xc5c0b4,
      );
    });
    for (const [i, u] of pierU.entries()) {
      box(u, 3.79, pierV, pierWidth - 0.015, 6.68, pierDepth - 0.015, 0x857d6c);
      for (let k = 0; k < 5; k++)
        box(
          u,
          0.45 + (k + 0.5) * 1.337,
          pierV,
          pierWidth,
          1.32,
          pierDepth,
          plaster,
        );
      if (b.ornate) {
        for (let k = 0; k < 3; k++)
          box(
            u,
            6.72 + k * 0.135,
            pierV,
            0.83 + k * 0.23,
            0.14,
            1.03 + k * 0.12,
            plaster,
          );
      }
      if (i === 1 || i === 4) {
        box(u, 3.35, pierV - 0.46, 0.095, 0.3, 0.1, dark);
        box(u, 3.42, pierV - 0.53, 0.13, 0.19, 0.13, 0xeee0b3);
        box(u, 3.55, pierV - 0.53, 0.18, 0.06, 0.18, dark);
      }
    }
    for (const u of beds) {
      box(u, 0.22, bedV, bedWidth, 0.44, bedDepth, 0xc2bcae);
      box(u, 0.437, bedV, bedWidth - 0.11, 0.023, bedDepth - 0.12, 0x786d56);
      for (let j = 0; j < 20; j++) {
        const x = u + ((j % 10) - 4.5) * 0.36,
          z = bedV + (Math.floor(j / 10) - 0.5) * 0.46;
        addItem(
          "leaf",
          x,
          0.52 + ((j * 7) % 5) * 0.016,
          z,
          0.18,
          0.14,
          0.19,
          [0x7d8763, 0x6a7953, 0x77835a][j % 3],
          j * 0.8,
        );
      }
    }
    function entryDoor(u, v, dir, wide = 3.05, top = 3.57) {
      // v is the wall plane, dir points outward.
      const brass = wood;
      box(u, 2.05, v + dir * 0.05, wide + 0.18, top - 0.45, 0.105, brass);
      for (let j = 0; j < 4; j++) {
        const x = u + (j - 1.5) * wide * 0.25,
          dw = wide * 0.25 - 0.035;
        box(x, 1.85, v + dir * 0.108, dw, 2.78, 0.11, wood);
        box(x, 2.13, v + dir * 0.174, dw - 0.14, 1.67, 0.033, pane);
        box(x, 1.05, v + dir * 0.174, dw - 0.13, 0.59, 0.034, 0x88704c);
        box(x, 1.04, v + dir * 0.194, dw - 0.24, 0.45, 0.016, 0x9f8055);
        for (const px of [-0.18, 0.18])
          box(x + px, 0.63, v + dir * 0.185, 0.067, 0.097, 0.018, gold);
        for (let k = 0; k < 3; k++)
          box(
            x + (k - 1) * 0.151,
            2.13,
            v + dir * 0.193,
            0.022,
            1.67,
            0.018,
            0xa38b67,
          );
        box(
          x + (j % 2 ? -0.21 : 0.21),
          1.55,
          v + dir * 0.222,
          0.025,
          0.39,
          0.053,
          gold,
        );
      }
      box(u, 3.43, v + dir * 0.117, wide, 0.4, 0.052, 0x455451);
      for (let j = 0; j < 13; j++)
        box(
          u + ((j - 6) * wide) / 13,
          3.43,
          v + dir * 0.153,
          0.024,
          0.34,
          0.026,
          wood,
        );
    }
    for (const u of [-4.28, 0, 4.28]) {
      entryDoor(u, -0.075, -1);
      box(u, 4.96, -0.045, 3.18, 1.98, 0.1, wood);
      box(u, 4.96, -0.104, 2.99, 1.78, 0.052, pane);
      for (const dx of [-0.93, 0, 0.93])
        box(u + dx, 4.96, -0.151, 0.046, 1.75, 0.04, dark);
      box(u, 5.43, -0.151, 2.99, 0.046, 0.04, dark);
    }
    for (const u of [-9.0, 9.0]) {
      box(u, 3.14, -0.073, 0.96, 1.31, 0.12, dark);
      for (const v of [-0.28, 0, 0.28])
        box(u + v, 3.14, -0.15, 0.11, 1.1, 0.045, 0x8a7962);
      for (const y of [2.85, 3.12, 3.45])
        box(u, y, -0.15, 0.85, 0.077, 0.045, 0x8a7962);
    }
    // Plain layered soffit for no. 2. The exposed tusks, bracket arms,
    // dark rafter ends and slightly upturned corners belong to no. 1.
    box(0, 7.18, -2.93, 22.38, 0.46, 5.88, plaster);
    if (!b.ornate) {
      [
        [7.41, 22.92, 6.26, 0.23],
        [7.64, 23.45, 6.56, 0.23],
        [7.91, 23.83, 6.87, 0.31],
        [8.11, 24.12, 7.1, 0.1],
      ].forEach(([y, w, d, h]) => box(0, y, -3.07, w, h, d, cornice));
    } else {
      box(0, 7.49, -2.91, 22.95, 0.3, 5.98, cornice);
      for (let i = -11; i <= 11; i++) {
        const x = i * 0.94;
        box(x, 7.55, -5.95, 0.28, 0.31, 0.55, maroon);
        box(x, 7.64, -5.97, 0.48, 0.125, 0.61, cornice);
        for (const s of [-1, 1]) {
          box(
            x + s * 0.205,
            7.68,
            -5.98,
            0.12,
            0.37,
            0.55,
            cornice,
            0,
            0,
            -s * 0.58,
          );
          box(
            x + s * 0.206,
            7.65,
            -6.28,
            0.061,
            0.22,
            0.036,
            maroon,
            0,
            0,
            -s * 0.58,
          );
        }
      }
      for (let j = -29; j <= 29; j++) {
        const u = j * 0.403,
          lift = 0.026 * Math.pow(Math.max(0, Math.abs(u) - 9.6), 2);
        box(u, 7.94 + lift, -3.02, 0.2, 0.24, 6.74, 0xd9c59d);
        box(u, 7.94 + lift, -6.4, 0.206, 0.22, 0.11, maroon);
      }
      box(0, 8.107, -3.02, 20.0, 0.16, 6.94, cornice);
      box(0, 8.222, -3.02, 20, 0.066, 6.98, maroon);
      box(0, 8.264, -3.02, 20.0, 0.024, 6.78, 0xbcb7a6);
      for (const s of [-1, 1])
        for (let j = 0; j < 4; j++) {
          const x = 10.0 + (j + 0.5) * 0.485,
            lift = 0.032 * (x - 10) ** 2;
          box(
            s * x,
            8.107 + lift,
            -3.02,
            0.49,
            0.16,
            6.94,
            cornice,
            0,
            0,
            s * (x - 10) * 0.059,
          );
          box(
            s * x,
            8.222 + lift,
            -3.02,
            0.49,
            0.066,
            6.98,
            maroon,
            0,
            0,
            s * (x - 10) * 0.059,
          );
          box(
            s * x,
            8.264 + lift,
            -3.02,
            0.49,
            0.024,
            6.78,
            0xbcb7a6,
            0,
            0,
            s * (x - 10) * 0.059,
          );
        }
    }
    for (const x of [-8.6, -4.3, 0, 4.3, 8.6])
      box(x, 6.935, -2.9, 0.13, 0.021, 0.13, 0xfcf3d3);

    // Relative to the north-facing front, the foundation stone sits low on
    // the right-hand return as seen by an arriving visitor (the west side).
    function sign(u, y, v, w, h, uv) {
      const [a, c, d, e] = uv;
      quad(
        "lettering",
        [
          [u + w / 2, y - h / 2, v],
          [u - w / 2, y - h / 2, v],
          [u - w / 2, y + h / 2, v],
          [u + w / 2, y + h / 2, v],
        ],
        1,
        0xffffff,
        [a, c, d, c, d, e, a, e],
      );
    }
    const signX = -2.14;
    box(signX, 3.76, pierV - pierDepth / 2 - 0.034, 0.48, 1.7, 0.07, dark);
    sign(
      signX,
      3.76,
      pierV - pierDepth / 2 - 0.075,
      0.45,
      1.66,
      b.ornate ? [0.002, 0.006, 0.12, 0.994] : [0.127, 0.006, 0.245, 0.994],
    );
    if (b.ornate) {
      box(-9.94, 0.835, -0.08, 1.15, 0.77, 0.14, 0x796c54);
      sign(-9.94, 0.835, -0.156, 1.11, 0.734, [0.265, 0.024, 0.993, 0.992]);
    }
    // South secondary entrance, as seen in the finished photo of no. 2.
    // The historical inventory also documents the upper glass wall of no. 1.
    entryDoor(rearU, rearV + 0.045, 1, 3.12, 3.55);
    for (const du of [-1.66, 0, 1.66]) {
      box(rearU + du, 7.75, rearV + 0.096, 1.31, 7.9, 0.12, 0x5e5043);
      box(rearU + du, 7.75, rearV + 0.173, 1.17, 7.75, 0.045, 0x466570);
      for (let j = 0; j < 7; j++)
        box(
          rearU + du,
          4.03 + j * 1.2,
          rearV + 0.209,
          1.17,
          0.078,
          0.052,
          0x594c40,
        );
      box(rearU + du - 0.32, 7.75, rearV + 0.213, 0.051, 7.7, 0.045, 0x594c40);
    }
  }
  for (const [k, d] of Object.entries(data)) {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(d.pos, 3));
    g.setAttribute("uv", new T.Float32BufferAttribute(d.uv, 2));
    if (k === "wall")
      g.setAttribute("color", new T.Float32BufferAttribute(d.color, 3));
    g.setIndex(d.idx);
    g.computeVertexNormals();
    g.computeBoundingSphere();
    group.add(new T.Mesh(g, materials[k]));
  }
  const mat = new T.MeshLambertMaterial({ color: 0xffffff });
  for (const [name, list] of Object.entries(matrices)) {
    const mesh = new T.InstancedMesh(geometries[name], mat, list.length);
    list.forEach(([matrix, color], i) => {
      mesh.setMatrixAt(i, matrix);
      mesh.setColorAt(i, color);
    });
    mesh.computeBoundingSphere();
    group.add(mesh);
  }
  return group;
}

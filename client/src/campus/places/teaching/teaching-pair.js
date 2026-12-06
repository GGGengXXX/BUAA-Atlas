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
import * as T from "three";
import { buildings } from "../../data/geography.js";
import { paving, pavingTexture } from "../../kit/paving.js";
import { oldMainFacadeCuts } from "../main/old-main-plan.ts";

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
// 竣工照中的柱廊后三组木门和独立气窗。宽度、标高及砌体深度按照片估计。
const entryBays = [-4.28, 0, 4.28];
const northOpenings = entryBays.flatMap((u) => [
  { u, width: 3.12, bottom: landing.top, top: 3.92, kind: "door" },
  { u, width: 3.26, bottom: 4.24, top: 6.21, kind: "transom" },
]);
const northWallDepth = 0.34;
const southWallDepth = 0.31;
const rearThreshold = 0.04;
const southDoorOpening = { u: 0, width: 3.42, bottom: rearThreshold, top: 3.16, kind: "door" };
const southOpenings = [
  southDoorOpening,
  ...[-2.1, 0, 2.1].map((u) => ({ u, width: 1.49, bottom: 4.13, top: 11.55, kind: "transom" })),
].sort((a, b) => a.u - b.u);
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
    rearTrees: [{ u: -4.58, v: 3.6, h: 11.8 }, { u: 4.90, v: 4.4, h: 10.9 }],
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
  const [rearA, rearB] = spec.back.map((i) => local(ring[i]));
  const [rearU] = local(spec.southDoor);
  const rearVAt = (u) => rearA[1] + (rearB[1] - rearA[1]) * (u - rearA[0]) / (rearB[0] - rearA[0]);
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
  for (const [i, tree] of (spec.rearTrees ?? []).entries()) {
    barriers.push({ id: spec.id + "-south-tree-" + i,
      points: rect(rearU + tree.u, rearVAt(rearU) + tree.v, 0.43, 0.41) });
  }
  return {
    ...spec,
    ring,
    co,
    si,
    yaw,
    world,
    local,
    rearU,
    rearVAt,
    barriers,
    ground: spec.body.map((i) => ring[i]),
  };
}
const pair = specs.map(prepare);
export const teachingPairIds = new Set(pair.map((b) => b.id));

// 供以后室内对位使用。立面分带来自模型，尚未核实各层室内完成面。
export function teachingPairEntranceFrame(id) {
  const b = pair.find((s) => s.id === id);
  if (!b) return null;
  return {
    footprint: b.ground.map((p) => [...p]),
    origin: b.world(0, 0),
    along: [b.co, -b.si],
    inward: [b.si, b.co],
    facadeBandElevations: [0, unitHeight, 2 * unitHeight, 3 * unitHeight, 4 * unitHeight],
    northOpenings: northOpenings.map(({ u, ...opening }) => ({
      ...opening,
      outside: b.world(u, 0),
      inside: b.world(u, northWallDepth),
    })),
    southOpenings: southOpenings.map(({ u: offset, ...opening }) => {
      const u = b.rearU + offset;
      const v = b.rearVAt(u);
      return { ...opening, outside: b.world(u, v), inside: b.world(u, v - southWallDepth) };
    }),
  };
}

// 竣工照片可见这段前坪中间没有独立路灯，保留门廊自身的壁灯。
export function inTeachingPairForecourt(x, z) {
  return pair.some((b) => {
    const [u, v] = b.local([x, z]);
    return Math.abs(u) < 13.4 && v < -6.8 && v > -19;
  });
}

export function replacesTeachingPairTree(x, z) {
  return pair.some((b) => {
    if (!b.rearTrees) return false;
    const [u, v] = b.local([x, z]);
    return Math.abs(u - b.rearU) < 7.5 && v > b.rearVAt(b.rearU) && v < b.rearVAt(b.rearU) + 13;
  });
}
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

function entryGlassTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const g = canvas.getContext("2d");
  const light = g.createLinearGradient(0, 0, 0, 128);
  light.addColorStop(0, "#879fae");
  light.addColorStop(0.39, "#536f7c");
  light.addColorStop(1, "#2b3c35");
  g.fillStyle = light;
  g.fillRect(0, 0, 128, 128);
  g.fillStyle = "#667d55";
  for (let i = 0; i < 110; i++) {
    const x = ((i * 499) % 379) / 3;
    const y = 83 + 16 * Math.sin(i * 1.39) + (i * 17 % 43);
    g.globalAlpha = 0.11 + (i % 4) * 0.06;
    g.beginPath();
    g.ellipse(x, y, 2 + (i * 13 % 9), 1 + (i * 7 % 5), -0.8, 0, 2 * Math.PI);
    g.fill();
  }
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  return map;
}

export function addTeachingPair(scene) {
  const group = new T.Group();
  group.name = "一号、二号教学楼";
  scene.add(group);
  const geometries = {
    solid: new T.BoxGeometry(1, 1, 1),
    leaf: new T.IcosahedronGeometry(1, 0),
    crown: new T.IcosahedronGeometry(1, 1),
  };
  const matrices = { solid: [], leaf: [], crown: [] },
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
    paving: new T.MeshLambertMaterial({ map: pavingTexture("square"), side: T.DoubleSide }),
    entryGlass: new T.MeshLambertMaterial({ map: entryGlassTexture(), side: T.DoubleSide }),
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
  const plaster = 0xf2eee0,
    stone = 0xdad1bc,
    bevel = 0xcebea1,
    dark = 0x51473c,
    wood = 0xa48043,
    gold = 0xc29d51,
    maroon = 0x5e4235,
    cornice = 0xf4ead5;
  for (const b of pair) {
    const localRing = b.ring.map(b.local),
      front = b.front.map((i) => localRing[i]);
    const { rearU, rearVAt } = b;
    const rearV = rearVAt(rearU), rear = b.back.map((i) => localRing[i]);
    const rearOpenings = southOpenings.map((opening) => ({ ...opening, u: opening.u + rearU }));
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
    function glazed(u, y, v, width, height) {
      const a = u - width / 2, b = u + width / 2;
      const lo = y - height / 2, hi = y + height / 2;
      quad("entryGlass", [[a, lo, v], [b, lo, v], [b, hi, v], [a, hi, v]]);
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
    function entryWall(left, right, bottom, top, openings, vAt, depth) {
      let u = left[0];
      for (const opening of openings) {
        const a = opening.u - opening.width / 2;
        const b = opening.u + opening.width / 2;
        if (opening.top <= bottom || opening.bottom >= top) continue;
        const av = vAt(a), bv = vAt(b);
        const sill = Math.max(bottom, opening.bottom), lintel = Math.min(top, opening.top);
        wall([u, vAt(u)], [a, av], bottom, top, "wall");
        if (bottom < sill) wall([a, av], [b, bv], bottom, sill, "wall");
        if (lintel < top) wall([a, av], [b, bv], lintel, top, "wall");
        for (const [x, v] of [[a, av], [b, bv]])
          quad("wall", [[x, sill, v], [x, sill, v + depth], [x, lintel, v + depth], [x, lintel, v]], 1, stone);
        for (const y of [opening.bottom, opening.top]) {
          if (y >= bottom && y < top)
            quad("wall", [[a, y, av], [b, y, bv], [b, y, bv + depth], [a, y, av + depth]], 1, stone);
        }
        u = b;
      }
      wall([u, vAt(u)], right, bottom, top, "wall");
    }
    function steppedWall(a, c, n, side) {
      const lo = Math.min(a[0], c[0]),
        hi = Math.max(a[0], c[0]);
      const cut = side === "north" ? [0, 11.75] : [rearU, 3.18];
      const cuts = side ? [lo, cut[0] - cut[1], cut[0] + cut[1], hi] : [];
      const length = Math.hypot(c[0] - a[0], c[1] - a[1]);
      const [portal] = oldMainFacadeCuts(b.id, b.world(...a), b.world(...c));
      for (let f = 0; f < n; f++) {
        const bottom = f * unitHeight,
          top = (f + 1) * unitHeight,
          style = f === 3 ? "top" : "normal";
        if (!side) {
          if (portal && bottom < portal[3] && top > portal[2]) {
            const [left, right, sill, head] = portal;
            const l = slice(a, c, left / length), r = slice(a, c, right / length);
            if (left > 0.001) wall(a, l, bottom, top, style);
            if (right < length - 0.001) wall(r, c, bottom, top, style);
            if (sill > bottom) wall(l, r, bottom, sill, style);
            if (head < top) wall(l, r, head, top, style);
          } else wall(a, c, bottom, top, style);
          continue;
        }
        for (let j = 1; j < cuts.length; j++) {
          const left = slice(a, c, (cuts[j - 1] - a[0]) / (c[0] - a[0])),
            right = slice(a, c, (cuts[j] - a[0]) / (c[0] - a[0]));
          const inside =
            cuts[j - 1] >= cut[0] - cut[1] && cuts[j] <= cut[0] + cut[1];
          const plain = inside && (side === "north" ? f < 2 : f < 3);
          if (plain) {
            if (side === "north") entryWall(left, right, bottom, top, northOpenings, () => 0, northWallDepth);
            else entryWall(left, right, bottom, top, rearOpenings, rearVAt, -southWallDepth);
            continue;
          }
          wall(
            left,
            right,
            bottom,
            top,
            style,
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

    function pavedApproach(u0, v0, u1, v1) {
      const corners = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
      quad("paving", corners.map(([u, v]) => [u, 0.032, v]), 1, plaster,
        corners.flatMap((point) => point.map((n) => n / paving.square.repeat)));
    }
    pavedApproach(-12.3, -13.8, 12.3, risers[0].edge + 0.08);
    pavedApproach(rearU - 2.22, rearV - 0.09, rearU + 2.22, rearV + 12.7);
    // 南门实拍中的两棵乔木分列甬道两侧，门前中轴净空。
    for (const { u: dx, v: dz, h } of b.rearTrees ?? []) {
      const u = rearU + dx, v = rearV + dz;
      box(u, h * 0.37, v, 0.31, h * 0.74, 0.28, 0x80725a);
      const colors = dx < 0 ? [0x687a59, 0x5f714d, 0x74835b] : [0x84965c, 0x6a804f, 0x91a366];
      for (const side of [-1, 1]) for (let i = 0; i < 3; i++) {
        const yaw = side * (0.55 + i * 0.3);
        box(u + side * (0.47 + i * 0.09), h * (0.58 + i * 0.12), v,
          0.1, h * 0.28, 0.095, 0x73664e, 0, i * 0.26, -yaw);
      }
      for (let i = 0; i < 12; i++) {
        const a = i * 2.4, radial = 0.68 + (i % 3) * 0.53;
        const y = h * (0.74 + (i % 5) * 0.062);
        addItem("crown", u + Math.cos(a) * radial, y, v + Math.sin(a) * radial,
          1.38, 0.95 + (i % 4) * 0.24, 1.41, colors[i % 3], a);
      }
    }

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
        // 近照中柱头向每个开间伸出三阶，压低矩形门洞上方的净空。
        for (const side of [-1, 1]) for (let k = 0; k < 3; k++) {
          const reach = 0.27 + k * 0.16;
          box(u + side * (pierWidth + reach) / 2, 6.52 + k * 0.14,
            pierV + 0.18, reach, 0.145, 1.28, plaster);
        }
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
    function entryDoor(u, v, dir, wide, bottom, top) {
      // v is the wall plane, dir points outward.
      const scale = (top - bottom) / (northOpenings[0].top - landing.top);
      const y = (original) => bottom + (original - landing.top) * scale;
      const topRail = top - 0.17;
      box(u, (top + bottom) / 2, v + dir * 0.05, wide + 0.08, top - bottom, 0.105, wood);
      for (let j = 0; j < 4; j++) {
        const x = u + (j - 1.5) * wide * 0.25,
          dw = wide * 0.25 - 0.035;
        box(x, y(1.93), v + dir * 0.108, dw, 2.95 * scale, 0.11, wood);
        glazed(x, y(2.26), v + dir * 0.175, dw - 0.14, 1.82 * scale);
        box(x, y(1.05), v + dir * 0.174, dw - 0.13, 0.59 * scale, 0.034, 0x88704c);
        box(x, y(1.04), v + dir * 0.194, dw - 0.24, 0.45 * scale, 0.016, 0x9f8055);
        for (const px of [-0.18, 0.18])
          box(x + px, y(0.63), v + dir * 0.185, 0.067, 0.097 * scale, 0.018, gold);
        for (let k = 0; k < 3; k++)
          box(
            x + (k - 1) * 0.151,
            y(2.26),
            v + dir * 0.193,
            0.022,
            1.82 * scale,
            0.018,
            0xa38b67,
          );
        box(
          x + (j % 2 ? -0.21 : 0.21),
          y(1.55),
          v + dir * 0.222,
          0.025,
          0.39 * scale,
          0.053,
          gold,
        );
      }
      box(u, topRail, v + dir * 0.117, wide - 0.1, 0.34, 0.052, 0x455451);
      for (let j = 0; j < 13; j++)
        box(
          u + ((j - 6) * wide) / 13,
          topRail,
          v + dir * 0.153,
          0.024,
          0.34,
          0.026,
          wood,
        );
    }
    for (const { u, kind, width, bottom, top } of northOpenings) {
      if (kind === "door") {
        entryDoor(u, northWallDepth, -1, width, bottom, top);
        continue;
      }
      const y = (bottom + top) / 2, height = top - bottom;
      box(u, y, northWallDepth - 0.04, width + 0.025, height + 0.025, 0.12, wood);
      glazed(u, y, northWallDepth - 0.112, width - 0.20, height - 0.18);
      for (const dx of [-0.93, 0, 0.93])
        box(u + dx, y, northWallDepth - 0.15, 0.057, height - 0.15, 0.04, gold);
      box(u, top - 0.43, northWallDepth - 0.15, width - 0.20, 0.048, 0.04, dark);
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
    // 二号楼南立面竣工照显示木门接近室外铺地，门上三条独立暗铜框通高窗。
    // 一号楼南面同类高窗已有历史建筑档案，细部分格暂沿用估算。
    for (const { u, kind, width, bottom, top } of rearOpenings) {
      const v = rearVAt(u) - southWallDepth;
      if (kind === "door") {
        entryDoor(u, v, 1, width, bottom, top);
        continue;
      }
      const h = top - bottom, y = (bottom + top) / 2;
      box(u, y, v + 0.045, width + 0.03, h + 0.025, 0.11, dark);
      glazed(u, y, v + 0.108, width - 0.09, h - 0.09);
      for (let j = 1; j < 9; j++)
        box(u, bottom + (j * h) / 9, v + 0.14, width - 0.08, 0.052, 0.065, maroon);
      box(u - 0.22, y, v + 0.14, 0.043, h - 0.06, 0.065, maroon);
    }
    for (const dx of [-2.19, 2.19]) {
      const u = rearU + dx, v = rearVAt(u);
      box(u, 3.39, v + 0.075, 0.084, 0.28, 0.15, dark);
      box(u, 3.41, v + 0.16, 0.127, 0.21, 0.15, 0xd8cbb5);
      box(u, 3.56, v + 0.16, 0.168, 0.055, 0.19, dark);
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

import * as T from "three";
import { furnishingBatch } from "../../kit/site-furniture.js";
import { mainYaw } from "./main-front-plan.js";
import { inRect, oldMainWorld } from "./old-main-layout.ts";
import { addSigns, beam, light, rail, solid, stairs } from "./old-main-interior.js";
import { oldMainCores, oldMainEastWindows, oldMainMEntrySteps, oldMainUpperFlights, oldMainUpperFloors,
  upperRoomFixtures, upperRoomRows, upperRoomTiers } from "./old-main-upper-plan.ts";

const finish = {
  plaster: "#eee9e1", stone: "#c5bcae", oak: "#b18b62", walnut: "#6b4837",
  darkOak: "#684d3d", ceiling: "#dedbd4", terrazzo: "#b2aeaa", skirt: "#77736d",
  dark: "#383d3e", board: "#366757", silver: "#aaaba8", cream: "#f0ece1",
  white: "#f5f0e5", blue: "#224972", frame: "#353a3a", black: "#222626",
};

function interiorFill(shader) {
  // 按表面的本色模拟室内灯具的漫反射，不改变校园其他物体的光照。
  shader.fragmentShader = shader.fragmentShader.replace("#include <emissivemap_fragment>",
    "#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * vec3(0.34, 0.30, 0.27);");
}

function mark(events, text, x, z, y, yaw, width = 1.8) {
  events.push({ text, x, z, y, yaw, span: width });
}

function edgeWall(batch, a, b, y, top, panel = finish.plaster) {
  beam(batch, a, b, y, top, 0.15, panel);
  beam(batch, a, b, y, y + 0.15, 0.177, finish.skirt);
  beam(batch, a, b, y + 0.15, y + 0.82, 0.168, "#d9d0c1");
  beam(batch, a, b, y + 0.81, y + 0.845, 0.188, finish.stone);
}

function interiorWall(batch, a, b, floor) {
  const room = floor.rooms.find(({ area }) =>
    Math.abs(a[0] - area[2]) < 0.001 && Math.abs(b[0] - area[2]) < 0.001 &&
    (a[1] + b[1]) / 2 >= area[1] && (a[1] + b[1]) / 2 <= area[3]);
  const windows = room ? oldMainEastWindows.filter((w) => w.room === room.label && w.level === floor.level) : [];
  const panel = room?.kind === "hall" ? "#b99e80" : room?.kind === "meeting" ? "#d7c4ae" : finish.plaster;
  if (!windows.length) {
    edgeWall(batch, a, b, floor.y, floor.ceiling, panel);
    return;
  }
  const x = a[0], low = Math.min(a[1], b[1]), high = Math.max(a[1], b[1]);
  const cuts = [low, high, ...windows.flatMap(({ z, width }) => [z - width / 2, z + width / 2])
    .filter((z) => low < z && z < high)].sort((a, b) => a - b);
  for (const [i, start] of cuts.slice(0, -1).entries()) {
    const end = cuts[i + 1], midpoint = (start + end) / 2;
    const p = [x, start], q = [x, end];
    const window = windows.find(({ width, z }) => Math.abs(midpoint - z) < width / 2);
    if (!window) {
      edgeWall(batch, p, q, floor.y, floor.ceiling, panel);
      continue;
    }
    const bottom = Math.max(floor.y + 0.69, window.bottom), top = Math.min(floor.ceiling - 0.04, window.top);
    edgeWall(batch, p, q, floor.y, bottom, panel);
    beam(batch, p, q, top, floor.ceiling, 0.15, panel);
    solid(batch, [x - 0.11, start, window.x + 0.22, end], bottom - 0.062, bottom, finish.stone);
    solid(batch, [x - 0.05, start, window.x + 0.17, end], top, top + 0.052, finish.stone);
  }
}

function stairwell(batch, floor, signs) {
  for (const core of oldMainCores.filter(({ min, max }) => floor.level >= min && floor.level <= max)) {
    const { bounds: [a, b, c, d], min, max, name } = core;
    const y = floor.y, head = floor.level === max ? floor.ceiling : oldMainUpperFloors[floor.level].y;
    for (const [p, q] of [[[a, b], [c, b]], [[a, b], [a, d]], [[c, b], [c, d]]])
      edgeWall(batch, p, q, y, head + 0.06);
    light(batch, (a + c) / 2, b + 0.78, head - 0.31, Math.PI / 2);
    const room = name.startsWith("主 M") ? "主 M" : "主楼";
    const label = floor.level === min ? `${room} ${floor.level}F · 上楼` :
      floor.level === max ? `${room} ${floor.level}F · 下楼` : `${room} ${floor.level}F · 楼梯`;
    mark(signs, label, (a + c) / 2, d + 0.03, y + 2.51, 0);
    if (floor.level === min) {
      solid(batch, core.bounds, y - 0.24, y - 0.016, finish.terrazzo);
      rail(batch, [(a + c) / 2 + 0.20, y, d - 0.07], [c - 0.04, y, d - 0.07]);
    }
    if (floor.level === max) rail(batch, [a + 0.04, y, d - 0.07], [(a + c) / 2 - 0.20, y, d - 0.07]);
  }
  for (const flight of oldMainUpperFlights.filter(({ index }) => index === floor.level)) {
    const { core, stairs: treads, lo, hi, middle, lower, upper, landing } = flight;
    stairs(batch, treads);
    const [a, b, c, d] = core.bounds, turn = landing[3];
    const center = (a + c) / 2;
    for (const x of [a + 0.12, lower[2] - 0.02])
      rail(batch, [x, lo, d - 0.03], [x, middle, turn + 0.03]);
    for (const x of [upper[0] + 0.02, c - 0.12])
      rail(batch, [x, middle, turn + 0.03], [x, hi, d - 0.03]);
    for (const [i, { area, y }] of treads.entries()) {
      if (i === 12) continue;
      const edge = i < 12 ? area[3] : area[1];
      beam(batch, [area[0] + 0.07, edge], [area[2] - 0.07, edge], y, y + 0.008, 0.044, finish.skirt);
    }
    rail(batch, [a + 0.12, middle, turn], [a + 0.12, middle, b + 0.13]);
    rail(batch, [c - 0.12, middle, turn], [c - 0.12, middle, b + 0.13]);
    beam(batch, [center - 0.34, b + 0.02], [center + 0.34, b + 0.02],
      middle + 1.32, middle + 1.63, 0.045, finish.stone);
    mark(signs, `${floor.level} ↔ ${floor.level + 1}`, center, b + 0.051, middle + 1.49, 0, 0.69);
  }
}

function doorway(batch, r, y, ceiling, signs) {
  const [a, b, c, d] = r.door;
  const [x, z] = [(a + c) / 2, (b + d) / 2];
  const vertical = c - a < d - b;
  const side = vertical ? -1 : r.via[1] < r.area[1] ? -1 : 1;
  const endpoints = vertical ? [[x, b], [x, d]] : [[a, z], [c, z]];
  for (const [a, b] of endpoints) batch.box(a, y + 1.15, b, 0.11, 2.30, 0.11, finish.walnut);
  beam(batch, ...endpoints, y + 2.25, y + 2.34, 0.34, finish.walnut);
  beam(batch, ...endpoints, y + 2.34, ceiling, 0.16, finish.plaster);
  mark(signs, r.label, x + (vertical ? side * 0.20 : 0), z + (vertical ? 0 : side * 0.20),
    y + 2.52, vertical ? -Math.PI / 2 : side > 0 ? 0 : Math.PI);
}

function screen(batch, x, y, z, w, h, suspend = false) {
  batch.box(x, y, z, w + 0.078, h + 0.076, 0.105, finish.black);
  batch.glow(x, y, z + 0.058, w, h, 0.013, suspend ? "#dce4e8" : "#ebe8dd");
  batch.glow(x, y - h * 0.37, z + 0.067, w * 0.93, h * 0.11, 0.006, "#e3d9cc");
}

function classFront(batch, r, y, ceiling) {
  const [a, b, c] = r.area;
  const x = (a + c) / 2, w = c - a;
  const old = r.kind === "heritage", m = r.kind === "mLecture", pair = r.label === "主321";
  const panels = pair ? [[x - w * 0.32, 2.16], [x + w * 0.32, 2.16]] : [[x + w * 0.20, 2.6]];
  batch.box(x, y + 1.5, b + 0.08, Math.min(w - 0.4, 9.5), 2.75, 0.115, m ? finish.cream : finish.oak);
  const boardX = pair ? x : x - w * 0.10;
  const bw = Math.min(6.9, w * (pair ? 0.39 : 0.46));
  batch.box(boardX, y + 1.65, b + 0.16, bw, 1.72, 0.12, finish.silver);
  batch.box(boardX, y + 1.65, b + 0.233, bw - 0.11, 1.60, 0.026, finish.board);
  batch.box(boardX, y + 1.65, b + 0.256, bw - 0.11, 0.030, 0.024, "#a2ac9f");
  batch.box(boardX, y + 0.77, b + 0.245, bw + 0.02, 0.04, 0.074, finish.silver);
  for (const [px, width] of panels)
    screen(batch, px, Math.min(y + 1.94, ceiling - 0.90), b + 0.24, width, 1.53);
  batch.box(x - 0.45, y + 0.59, b + 1.21, 1.18, 1.16, 0.60, old ? "#904c2d" : finish.oak);
  batch.box(x - 0.45, y + 1.18, b + 1.21, 1.30, 0.07, 0.67, old ? finish.walnut : finish.silver);
  batch.box(x - 0.75, y + 1.34, b + 1.21, 0.45, 0.26, 0.10, finish.black, 0, -0.14);
}

function lecture(batch, r, y, ceiling) {
  const [a, b, c, d] = r.area;
  const old = r.kind === "heritage", m = r.kind === "mLecture", auditorium = r.kind === "hall";
  const wood = old ? "#a95e39" : m ? "#d8c6a3" : "#eff0ea";
  const upholstery = auditorium ? "#e0d9cc" : old ? "#a55b39" : m ? "#e6d7b3" : "#a8adab";
  if (!auditorium) classFront(batch, r, y, ceiling);
  for (const { tier, y: rise } of upperRoomTiers(r)) {
    solid(batch, tier, y, y + rise, old ? "#a9a29a" : "#bdb9b1");
    beam(batch, [tier[0], tier[1]], [tier[2], tier[1]], y + rise - 0.035, y + rise + 0.002, 0.065, finish.skirt);
  }
  for (const row of upperRoomRows(r)) {
    const y0 = y + row.y;
    for (const [a, b, c, d] of row.seats) {
      const z = (b + d) / 2;
      const count = Math.max(2, Math.floor((c - a) / (auditorium ? 0.67 : m ? 0.78 : 0.78)));
      const pitch = (c - a) / count;
      if (!auditorium) {
        const depth = Math.min(m ? 0.31 : 0.44, (d - b) * 0.54);
        batch.box((a + c) / 2, y0 + 0.73, b + depth / 2, c - a - 0.03, 0.049, depth, wood);
        batch.box((a + c) / 2, y0 + 0.54, b + depth * 0.22, c - a - 0.04, m ? 0.27 : 0.16, 0.035,
          m ? "#999896" : old ? finish.walnut : "#a0a3a1");
        for (const x of [a + 0.10, c - 0.10])
          batch.box(x, y0 + 0.34, b + depth * 0.47, 0.048, 0.68, depth * 0.85, finish.frame);
      }
      for (let i = 0; i < count; i++) {
        const x = a + pitch * (i + 0.5), back = auditorium ? d - 0.12 : d - 0.05;
        batch.box(x, y0 + 0.435, z + (auditorium ? 0.025 : (d - b) * 0.19), pitch * 0.67,
          0.105, Math.min(0.41, (d - b) * 0.56), upholstery);
        batch.box(x, y0 + 0.71, back, pitch * 0.63, auditorium ? 0.54 : 0.39, 0.065, upholstery, 0, 0.10);
        batch.box(x, y0 + 0.23, z, 0.064, 0.46, Math.min(0.33, d - b), finish.silver);
        if (auditorium)
          for (const side of [-1, 1]) {
            const xx = x + side * pitch * 0.31;
            batch.box(xx, y0 + 0.56, z, 0.046, 0.07, 0.27, "#999791");
            batch.box(xx, y0 + 0.26, z - 0.12, 0.035, 0.52, 0.037, finish.silver, 0, 0.14);
          }
      }
    }
  }

  if (auditorium) {
    const slats = Math.ceil((c - a) / 0.15);
    for (let i = 0; i < slats; i++) {
      const x = a + (i + 0.5) * (c - a) / slats;
      batch.box(x, ceiling - 0.115, (b + d) / 2, 0.076, 0.15, d - b, finish.darkOak);
      if (i % 12 === 3 || i % 12 === 4)
        for (let z = b + 3 + i % 3; z < d; z += 3.52)
          batch.glow(x, ceiling - 0.203, z, 0.032, 0.024, 1.92, "#ffedcd");
    }
    for (let x = a + 0.45; x < c; x += 0.22)
      batch.box(x, y + 1.43, b + 0.11, 0.074, 2.86, 0.14, finish.oak);
    batch.box(c - 2.17, y + 0.61, b + 1.43, 0.67, 1.21, 0.50, finish.oak);
    batch.box(c - 2.17, y + 1.23, b + 1.43, 0.80, 0.065, 0.59, finish.darkOak);
    return;
  }

  if (m) {
    for (let x = a + 0.61; x < c; x += 0.61)
      batch.box(x, ceiling - 0.048, (b + d) / 2, 0.013, 0.013, d - b, finish.silver);
    for (let z = b + 0.61; z < d; z += 0.61)
      batch.box((a + c) / 2, ceiling - 0.047, z, c - a, 0.013, 0.013, finish.silver);
    for (let x = a + 2.5; x < c - 1.4; x += 5.2)
      for (let z = b + 2.19; z < d - 0.65; z += 2.75)
        batch.glow(x, ceiling - 0.085, z, 2.1, 0.07, 0.62, "#f9f6ed");
  } else {
    for (let x = a + 2.1; x < c; x += 4.55)
      for (let z = b + 2.10; z < d; z += 4.23)
        batch.glow(x, ceiling - 0.085, z, 0.07, 0.035, 3.48, "#f9f6ed");
  }
  if (m || r.label === "主321") {
    for (let x = a + 2.38; x < c - 1.1; x += m ? 7.91 : Math.max(8.2, c - a - 4.76)) {
      const z = b + (d - b) * 0.40;
      batch.box(x, ceiling - 0.34, z, 0.06, 0.65, 0.06, finish.frame);
      screen(batch, x, ceiling - 0.66, z + 0.08, m ? 1.44 : 1.58, 0.74, true);
    }
  }
}

function exhibition(batch, r, y, ceiling) {
  const [a, b, c, d] = r.area;
  const width = c - a, depth = d - b, mid = (a + c) / 2;
  batch.box(mid, ceiling - 0.052, (b + d) / 2, width, 0.12, depth, "#242728");
  for (let x = a + 0.16, i = 0; x < c; x += 0.285, i++)
    batch.box(x, ceiling - 0.168, (b + d) / 2, i % 9 === 0 ? 0.11 : 0.028,
      0.16, depth - 0.16, i % 9 === 0 ? "#dad8cf" : "#bcb9b4");
  for (const z of [b + 0.23, b + depth * 0.48, d - 0.24])
    batch.box(mid, ceiling - 0.23, z, width - 0.13, 0.15, 0.35, "#f1eee7");
  for (let x = a + 1.0; x < c; x += 2.18)
    for (let z = b + 1.75; z < d - 1.4; z += 2.65) {
      batch.box(x, ceiling - 0.29, z, 0.09, 0.18, 0.12, "#353132");
      batch.glow(x, ceiling - 0.385, z, 0.071, 0.012, 0.074, "#fae4bc");
    }
  // 竣工照片的展开书页背景墙与带折角的黑色反射带。
  const fold = [[a + 0.21, b + 0.46], [mid - 0.31, b + 1.1], [c - 0.20, b + 0.40]];
  for (let i = 1; i < fold.length; i++) {
    beam(batch, fold[i - 1], fold[i], y + 0.12, ceiling - 0.39, 0.15, "#f4f0e6");
    beam(batch, fold[i - 1], fold[i], y + 0.14, y + 0.19, 0.19, "#d1cfc8");
  }
  for (let z = b + 2.3; z < d - 2.15; z += 2.44) {
    batch.box(c - 0.44, y + 1.61, z, 0.14, 1.64, 2.24, "#252e30");
    batch.box(c - 0.535, y + 1.87, z, 0.027, 0.024, 2.15, "#586065");
    batch.box(c - 0.45, y + 0.76, z, 0.23, 0.09, 2.29, "#e8e5d9");
  }
}

function lounge(batch, r, y, ceiling) {
  const [a, b, c, d] = r.area;
  const [bench, island, green] = upperRoomFixtures(r);
  const [l, n, h, s] = bench;
  solid(batch, [l, n, h, s], y, y + 0.43, "#b9b6b2");
  solid(batch, [l + 0.53, n + 0.46, h, s - 0.36], y + 0.43, y + 0.63, finish.blue);
  solid(batch, [l + 0.46, n + 0.42, l + 0.75, s - 0.36], y + 0.62, y + 1.07, finish.blue);
  solid(batch, [l, n, l + 0.45, s], y + 0.43, y + 0.88, "#a8aaa6");
  for (let z = n + 0.86; z < s - 0.4; z += 2.47) {
    batch.pole(l + 0.2, y + 1.26, z, 0.033, 0.95, "#64714a");
    batch.foliage(l + 0.2, y + 1.92, z, 0.47, 0.49, 0.59, "#668450");
    batch.foliage(l + 0.15, y + 2.28, z - 0.16, 0.37, 0.44, 0.34, "#7c935c");
  }
  const [p, q, t, v] = island;
  solid(batch, island, y + 0.77, y + 0.89, "#ddc6a8");
  for (let z = q + 0.52; z < v; z += 1.48) {
    batch.box(t - 0.32, y + 0.39, z, 0.071, 0.78, 0.23, finish.silver);
    batch.pole(p + 0.23, y + 0.354, z - 0.3, 0.08, 0.71, "#aeb7b9");
    batch.pole(p + 0.23, y + 0.73, z - 0.3, 0.214, 0.08, "#c3cbc9");
  }
  for (let z = green[1] + 1; z < green[3] - 0.2; z += 2.6)
    for (let i = 0; i < 13; i++) {
      const angle = i * 2.4, radius = Math.sqrt(i / 13) * 0.71;
      batch.foliage(c - 0.57 - (i % 3) * 0.075, y + 1.57 + Math.sin(angle) * radius,
        z + Math.cos(angle) * radius, 0.17, 0.28, 0.31, ["#71894e", "#4d7639", "#7d924b"][i % 3]);
    }
  for (let i = 0; i < 9; i++) {
    const x = c - 5.2 + i * 0.45, top = y + (i + 1) * 0.15;
    solid(batch, [x, b + 0.31, x + 0.45, b + 1.72], y, top, "#aba9a5");
    batch.glow(x + 0.23, top - 0.027, b + 1.741, 0.44, 0.031, 0.024, "#f4f1df");
  }
  batch.box(c - 2.54, y + 0.435, d - 3.7, 0.72, 0.87, 0.76, "#bd6a46");
  batch.box(c - 2.54, y + 0.67, d - 3.35, 0.74, 0.61, 0.10, "#c47a54");
  for (let z = b + 2.0; z < d - 1.4; z += 4.05)
    batch.glow((a + c) / 2, ceiling - 0.13, z, c - a - 1.2, 0.06, 0.047, "#fcf3dd");
}

function meeting(batch, r, y, ceiling) {
  const [[a, b, c, d]] = upperRoomFixtures(r);
  const x = (a + c) / 2, z = (b + d) / 2, width = c - a, depth = d - b;
  const tableDepth = Math.min(2.15, depth - 0.54);
  batch.box(x, y + 0.75, z, width - 0.31, 0.074, tableDepth, "#d0af87");
  batch.box(x, y + 0.791, z, width - 0.65, 0.014, 0.25, "#4f4e4b");
  for (let x = a + 0.77; x < c - 0.59; x += 0.93) {
    for (const s of [-1, 1]) {
      const zz = z + s * (tableDepth / 2 + 0.2);
      batch.box(x, y + 0.45, zz, 0.47, 0.09, 0.46, "#7c8979");
      batch.box(x, y + 0.70, zz + s * 0.21, 0.48, 0.51, 0.058, "#7c8979");
    }
    batch.pole(x + 0.17, y + 0.835, z - 0.46, 0.047, 0.076, finish.cream);
  }
  batch.box(r.area[2] - 0.17, y + 1.52, z, 0.10, 2.58, Math.min(3.72, d - b), "#e4ded2");
  batch.box(r.area[2] - 0.237, y + 1.68, z, 0.089, 1.27, 2.24, finish.black);
  batch.glow(r.area[2] - 0.287, y + 1.68, z, 0.014, 1.13, 2.10, "#566a8f");
  batch.glow(x, ceiling - 0.13, z, width, 0.073, 0.19, "#fff4df");
}

function roomSurfaces(group) {
  const themes = {
    exhibit: ["#c8bdac", "#e4dccc", 0.034, 1.14],
    lounge: ["#b7b5ad", "#d4d0c4", 0.036, 0.76],
    hall: ["#777579", "#a6a0a2", 0.3, 0.65],
  };
  for (const [kind, [ground, grain, contrast, period]] of Object.entries(themes)) {
    const quads = [], uv = [];
    for (const { rooms, y } of oldMainUpperFloors) {
      for (const room of rooms.filter((r) => r.kind === kind)) {
        const [a, b, c, d] = room.area;
        for (const [x, z] of [[a, b], [a, d], [c, b], [c, b], [a, d], [c, d]]) {
          quads.push(x, y + 0.009, z);
          uv.push(x / period, z / period);
        }
      }
    }
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 128;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = ground;
    ctx.fillRect(0, 0, 128, 128);
    ctx.globalAlpha = contrast;
    ctx.fillStyle = grain;
    for (let i = 0; i < 1450; i++) {
      const hash = i * i * 13 + i * 19;
      ctx.fillRect(hash % 127, (Math.floor(hash / 127) * 97) % 127, i % 5 === 0 ? 2 : 1, 1);
    }
    if (kind !== "hall") {
      ctx.globalAlpha = 0.36;
      ctx.strokeStyle = "#665e52";
      ctx.strokeRect(0, 0, 128, 128);
    }
    const map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace;
    map.wrapS = map.wrapT = T.RepeatWrapping;
    const geometry = new T.BufferGeometry();
    geometry.setAttribute("position", new T.Float32BufferAttribute(quads, 3));
    geometry.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    geometry.computeVertexNormals();
    const mesh = new T.Mesh(geometry, new T.MeshLambertMaterial({
      map, emissive: "#625747", emissiveIntensity: 0.25,
    }));
    mesh.receiveShadow = true;
    group.add(mesh);
  }
}

export function addOldMainUpper(scene) {
  const group = new T.Group();
  const [x, z] = oldMainWorld(0, 0);
  group.position.set(x, 0, z);
  group.rotation.y = mainYaw - Math.PI / 2;
  group.name = "老主楼高层与主 M 室内";
  scene.add(group);
  roomSurfaces(group);

  for (const floor of oldMainUpperFloors) {
    const level = new T.Group(), batch = furnishingBatch(level), signs = [];
    level.name = `主楼群 · ${floor.level} 层室内`;
    group.add(level);
    const { y, ceiling } = floor;
    for (const slab of floor.slabs) {
      solid(batch, slab, y - 0.24, y, floor.level === 6 ? "#a5a09c" : finish.terrazzo);
      solid(batch, slab, ceiling, ceiling + 0.13, finish.ceiling);
    }
    for (const [a, b] of floor.walls) {
      const midpoint = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      if (floor.voids.some((area) => inRect(midpoint, area))) continue;
      if (floor.level === 1 && midpoint[0] < -88.0 && midpoint[1] > -2 && midpoint[1] < 1.65) continue;
      if (floor.level === 2 && midpoint[0] > -24.05 && Math.abs(midpoint[1]) < 2.43) continue;
      interiorWall(batch, a, b, floor);
    }
    for (const area of floor.sections) {
      const [a, b, c, d] = area, wide = c - a >= d - b;
      const length = wide ? c - a : d - b;
      for (let t = 2.1; t < length; t += 5.30) {
        light(batch, wide ? a + t : (a + c) / 2, wide ? (b + d) / 2 : b + t,
          ceiling - 0.14, wide ? Math.PI / 2 : 0);
      }
    }
    if (floor.level === 1) {
      stairs(batch, oldMainMEntrySteps);
      mark(signs, "主 M", -88.37, -0.18, y + 2.62, -Math.PI / 2, 1.65);
      mark(signs, "主M101 / 102 →", -85.12, 2.25, y + 2.12, Math.PI, 2.05);
    }
    for (const r of floor.rooms) {
      doorway(batch, r, y, ceiling, signs);
      if (r.kind === "exhibit") exhibition(batch, r, y, ceiling);
      else if (r.kind === "lounge") lounge(batch, r, y, ceiling);
      else if (r.kind === "meeting") meeting(batch, r, y, ceiling);
      else lecture(batch, r, y, ceiling);
      for (const window of oldMainEastWindows.filter((w) => w.room === r.label && w.level === floor.level)) {
        const [,,x] = r.area;
        const { z, width, bottom, top } = window;
        for (const sign of [-1, 1]) {
          const jamb = z + sign * width / 2;
          batch.box((x + window.x) / 2, (bottom + top) / 2, jamb,
            Math.max(0.09, window.x - x), top - bottom, 0.059, finish.stone);
        }
        if (r.kind === "hall" || r.kind === "meeting")
          batch.box(x - 0.045, y + (bottom - y) * 0.48, z, 0.083, 0.52, width * 0.75, finish.oak);
      }
    }
    if (floor.level >= 3)
      mark(signs, `${floor.level}F · 中楼梯`, -20.02, -9.03, y + 2.43, -Math.PI / 2, 1.26);
    stairwell(batch, floor, signs);
    addSigns(level, signs);
    batch.finish();
    for (const mesh of level.children) {
      if (!mesh.isInstancedMesh || !mesh.material.isMeshLambertMaterial) continue;
      mesh.material.onBeforeCompile = interiorFill;
    }
  }
}

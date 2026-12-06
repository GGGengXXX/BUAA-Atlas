import * as T from "three";
import { furnishingBatch } from "../../../kit/site-furniture.js";
import {
  classroomFront, doorLeaf, doorRect, flightTreads, threeEnvelopes, threeFloors, threeLiftLocal, threeLiftRect,
  threeRoofDeck, threeSlab, threeSouthDoors, threeSouthWall, threeWingRoofDeck,
  wallParts, type Rect,
} from "./plan.ts";

const COLORS = {
  plaster: "#f0ece1", trim: "#a49379", floor: "#aba6a0", skirting: "#686662",
  exposed: "#ad9d89", rail: "#73513e", door: "#775947", frames: "#b3895b",
  board: "#335b51", table: "#b89361", steel: "#474d49", lift: "#8c9898",
};

type Batch = ReturnType<typeof furnishingBatch>;
type Sign = { text: string; x: number; y: number; z: number; yaw: number; width: number };

function solid(batch: Batch, [x0, z0, x1, z1]: Rect, bottom: number, top: number, color: string) {
  if (x1 <= x0 || z1 <= z0 || top <= bottom) return;
  batch.box((x0 + x1) / 2, (bottom + top) / 2, (z0 + z1) / 2, x1 - x0, top - bottom, z1 - z0, color);
}

function rail(batch: Batch, x0: number, z0: number, y0: number, x1: number, z1: number, y1: number) {
  const dx = x1 - x0, dz = z1 - z0, dy = y1 - y0;
  const run = Math.hypot(dx, dz);
  if (run < 0.001) return;
  const yaw = Math.atan2(dx, dz);
  batch.box((x0 + x1) / 2, (y0 + y1) / 2 + 0.98, (z0 + z1) / 2,
    0.065, 0.062, Math.hypot(run, dy), COLORS.rail, yaw, -Math.atan2(dy, run));
  const count = Math.ceil(run / 0.93);
  for (let k = 0; k <= count; k++) {
    const t = k / count;
    batch.box(x0 + dx * t, y0 + dy * t + 0.46, z0 + dz * t, 0.048, 0.92, 0.048, COLORS.steel);
  }
}

function addSigns(parent: T.Group, signs: Sign[]) {
  const columns = 8, cellWidth = 180, cellHeight = 58;
  const canvas = document.createElement("canvas");
  canvas.width = columns * cellWidth;
  canvas.height = Math.ceil(signs.length / columns) * cellHeight;
  const ctx = canvas.getContext("2d")!;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = '600 30px "PingFang SC", "Microsoft YaHei", sans-serif';
  const positions: number[] = [], uv: number[] = [];
  for (const [i, plate] of signs.entries()) {
    const x = i % columns * cellWidth, y = Math.floor(i / columns) * cellHeight;
    ctx.fillStyle = "#294842";
    ctx.fillRect(x, y, cellWidth, cellHeight);
    ctx.fillStyle = "#f5eee0";
    ctx.fillText(plate.text, x + cellWidth / 2, y + cellHeight / 2 + 1, cellWidth - 15);
    const c = Math.cos(plate.yaw), s = Math.sin(plate.yaw);
    for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) {
      const offset = (u - 0.5) * plate.width;
      positions.push(plate.x + c * offset, plate.y + (v - 0.5) * 0.20, plate.z - s * offset);
      uv.push((x + 0.5 + u * (cellWidth - 1)) / canvas.width, 1 - (y + cellHeight - 0.5 - v * (cellHeight - 1)) / canvas.height);
    }
  }
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  const mesh = new T.Mesh(geometry, new T.MeshBasicMaterial({ map: texture }));
  mesh.name = "三号楼 · 教室与楼层门牌";
  parent.add(mesh);
}

/** 与现有外立面共用局部米制坐标。门洞、梯段和碰撞取同一份平面。 */
export function addTeachingThreeInterior(parent: T.Group) {
  const root = new T.Group();
  root.name = "三号楼 · 四层可步行室内";
  const batch = furnishingBatch(root);
  const signs: Sign[] = [];
  for (const [i, envelope] of threeEnvelopes.entries()) {
    const deck = i ? threeWingRoofDeck : threeRoofDeck;
    solid(batch, envelope, deck - threeSlab, deck, COLORS.plaster);
  }
  for (const floor of threeFloors) {
    const { y, number } = floor;
    const ceiling = (threeFloors[number]?.y ?? threeRoofDeck) - threeSlab;
    for (const slab of floor.slabs) solid(batch, slab, y - threeSlab, y, COLORS.floor);
    if (number === 1) {
      // 底层梯间地面可见，步行仍沿梯段的有效踏面。
      for (const opening of floor.stairOpenings) solid(batch, opening, y - threeSlab, y, COLORS.floor);
    }
    for (const wall of floor.walls) {
      const upper = number === 3 && (Math.abs(wall.fixed) >= 38 ||
        (wall.axis === "u" && (wall.from < -38 || wall.to > 38))) ? threeWingRoofDeck - threeSlab : ceiling;
      for (const part of wallParts(wall)) {
        solid(batch, part, y, upper, COLORS.plaster);
        const [a, n, b, s] = part;
        solid(batch, [a - 0.013, n - 0.013, b + 0.013, s + 0.013], y + 0.005, y + 0.105, COLORS.skirting);
      }
      for (const door of wall.doors) {
        const [a, n, b, s] = doorRect(wall, door);
        const head = y + 2.32;
        solid(batch, [a, n, b, s], head, upper, COLORS.plaster);
        if (wall.axis === "u") {
          for (const x of [a, b]) solid(batch, [x - 0.044, n - 0.026, x + 0.044, s + 0.026], y, head, COLORS.door);
          solid(batch, [a, n - 0.026, b, s + 0.026], head - 0.086, head, COLORS.door);
        } else {
          for (const z of [n, s]) solid(batch, [a - 0.026, z - 0.044, b + 0.026, z + 0.044], y, head, COLORS.door);
          solid(batch, [a - 0.026, n, b + 0.026, s], head - 0.086, head, COLORS.door);
        }
        const leaf = doorLeaf(wall, door);
        if (leaf) solid(batch, leaf, y + 0.03, head - 0.10, COLORS.frames);
      }
    }
    for (const room of floor.classrooms) {
      const { name, area: [a, n, b, s], door } = room;
      const sign: Sign = { text: name, x: door!.center, y: y + 2.53, z: door!.fixed - door!.inward * 0.113,
        yaw: door!.inward < 0 ? 0 : Math.PI, width: 0.66 };
      if (door!.axis === "v") {
        sign.x = door!.fixed - door!.inward * 0.113;
        sign.z = door!.center;
        sign.yaw = -door!.inward * Math.PI / 2;
      }
      signs.push(sign);
      const { axis, facing, lo, hi, acrossLo, acrossHi } = classroomFront(room);
      const line = facing === 1 ? hi - 0.16 : lo + 0.16;
      const front = (along: number, across: number) => axis === "v" ? [across, along] : [along, across];
      const center = (acrossLo + acrossHi) / 2;
      const [x, z] = front(line, center), [fx, fz] = front(line - facing * 0.050, center);
      const width = Math.min(5.1, acrossHi - acrossLo - 1.15), yaw = axis === "u" ? Math.PI / 2 : 0;
      // 将黑板靠在侧墙，沿窗的自然采光面留出通道。
      batch.box(x, y + 2.04, z, width + 0.11, 1.24, 0.085, COLORS.door, yaw);
      batch.box(fx, y + 2.04, fz, width, 1.11, 0.055, COLORS.board, yaw);
      const roomCeiling = number === 3 && (b <= -37.88 || a >= 38.10) ? threeWingRoofDeck - threeSlab : ceiling;
      for (const z of [n + (s - n) / 3, n + 2 * (s - n) / 3]) {
        const x = (a + b) / 2;
        batch.box(x, roomCeiling - 0.14, z, 1.95, 0.12, 0.27, "#b6b6a8");
        batch.glow(x, roomCeiling - 0.208, z, 1.86, 0.023, 0.21, "#f7efd5");
      }
    }
    for (const { x, z, width, axis, facing } of floor.desks) {
      const add = (across: number, along: number, height: number, w: number, h: number, d: number, color: string) => {
        const [px, pz] = axis === "v" ? [x + across, z + facing * along] : [x + facing * along, z + across];
        batch.box(px, y + height, pz, w, h, d, color, axis === "u" ? Math.PI / 2 : 0);
      };
      add(0, 0.20, 0.76, width, 0.07, 0.59, COLORS.table);
      for (const side of [-1, 1]) {
        add(side * (width / 2 - 0.095), 0.20, 0.37, 0.065, 0.74, 0.48, COLORS.steel);
        add(side * width * 0.23, -0.31, 0.43, 0.36, 0.055, 0.34, COLORS.table);
        add(side * width * 0.23, -0.48, 0.65, 0.36, 0.33, 0.055, COLORS.rail);
        for (const edge of [-0.135, 0.135]) {
          add(side * width * 0.23 + edge, -0.39, 0.22, 0.038, 0.44, 0.26, COLORS.steel);
        }
      }
    }
    for (const [a, n, b, s] of floor.corridors) {
      const v = (n + s) / 2;
      for (let u = a + 2.8; u < b - 1; u += 5.2) {
        batch.box(u, ceiling - 0.14, v, 1.60, 0.12, 0.34, "#b6b6a8");
        batch.glow(u, ceiling - 0.208, v, 1.47, 0.021, 0.27, "#f1e9cd");
      }
    }
    for (const stair of floor.stairs) {
      solid(batch, stair.landing, stair.middle - 0.23, stair.middle, COLORS.exposed);
      for (const flight of [stair.lower, stair.upper]) {
        for (const { area, y: tread } of flightTreads(flight)) {
          solid(batch, area, tread - 0.25, tread, COLORS.exposed);
          const [a, n, b, s] = area;
          const z = flight.start > flight.end ? s : n;
          solid(batch, [a, z - 0.014, b, z + 0.014], tread - 0.021, tread + 0.003, COLORS.skirting);
        }
        for (const u of [flight.left + 0.015, flight.right - 0.015])
          rail(batch, u, flight.start, flight.low, u, flight.end, flight.high);
      }
      const [a, n, b, s] = stair.landing;
      rail(batch, a + 0.04, n + 0.08, stair.middle, b - 0.04, n + 0.08, stair.middle);
      rail(batch, a + 0.04, n + 0.08, stair.middle, a + 0.04, s, stair.middle);
      rail(batch, b - 0.04, n + 0.08, stair.middle, b - 0.04, s, stair.middle);
    }
    if (number === 1 || number === 4) {
      for (const [a, , b, s] of floor.stairOpenings) {
        const mid = (a + b) / 2;
        rail(batch, (number === 1 ? mid : a) + 0.06, s + 0.02, y, (number === 1 ? b : mid) - 0.06, s + 0.02, y);
      }
    }
    if (floor.hallVoid) {
      const [a, n, b, s] = floor.hallVoid;
      for (const v of [n - 0.045, s + 0.045]) rail(batch, a, v, y, b, v, y);
    }
    const [l, n, r, s] = threeLiftRect, [u] = threeLiftLocal;
    for (const x of [l + 0.12, r - 0.12])
      batch.box(x, y + 1.15, (n + s) / 2, 0.036, 2.30, s - n - 0.23, COLORS.lift);
    batch.box(u, y + 1.15, n + 0.13, r - l - 0.21, 2.30, 0.038, "#9badaa");
    batch.box(u, y + 2.36, (n + s) / 2, r - l - 0.23, 0.07, s - n - 0.26, "#d3d0bc");
    batch.glow(u, y + 2.315, (n + s) / 2, 1.48, 0.021, 0.53, "#efecd5");
    batch.box(r - 0.15, y + 1.35, s - 0.53, 0.06, 0.44, 0.20, "#3d514f");
    signs.push({ text: `${number} 层 · 电梯`, x: u, y: y + 2.54, z: s + 0.117, yaw: 0, width: 1.16 });
    for (const { name, area: [a, , b, v] } of floor.rooms.filter(({ kind }) => kind === "stair")) {
      const center = (a + b) / 2, top = y + 2.46;
      for (const u of [center - 0.42, center + 0.42])
        batch.box(u, (top + ceiling) / 2, v + 0.17, 0.022, ceiling - top, 0.027, COLORS.steel);
      signs.push({ text: name, x: center, y: y + 2.36, z: v + 0.19, yaw: 0, width: 1.04 });
    }
  }
  // 门厅抛光水磨石和暖色藻井按 2020 竣工照复原。藻井细分尺寸待量测。
  const hall = threeFloors[0].rooms.find(({ kind }) => kind === "hall")!;
  const [a, n, b, s] = hall.area;
  for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) {
    const x = a + (b - a) * (i + 0.5) / 5, z = n + (s - n) * (j + 0.5) / 4;
    batch.box(x, 0.484, z, (b - a) / 5 - 0.018, 0.012, (s - n) / 4 - 0.018,
      ["#bcb8af", "#a9a7a0", "#c7b8a5"][(i + 2 * j) % 3]);
  }
  const coffer = threeFloors[2].y - threeSlab - 0.17;
  for (let u = -6; u <= 7; u += 2.55) batch.box(u, coffer, -11.4, 0.15, 0.25, 9.1, "#bf9e72");
  for (let v = -15.9; v < -6.5; v += 2.23) batch.box(0.65, coffer, v, 13.0, 0.25, 0.14, "#bf9e72");
  for (const { u } of threeSouthDoors.filter((door) => door.secondary)) {
    solid(batch, [u - 1.2, threeSouthWall, u + 1.2, threeSouthWall + 0.64], 0, 0.48, COLORS.exposed);
    for (let j = 0; j < 3; j++) solid(batch,
      [u - 1.2, threeSouthWall + 0.64 + j * 0.32, u + 1.2, threeSouthWall + 0.64 + (j + 1) * 0.32],
      0, 0.36 - 0.12 * j, COLORS.exposed);
  }
  batch.finish();
  // 室内灯具的漫反射补光随各自材质颜色变化，不增加全校灯光 pass。
  for (const child of root.children) {
    if (!(child instanceof T.InstancedMesh) || !(child.material instanceof T.MeshLambertMaterial)) continue;
    child.material.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace("#include <opaque_fragment>",
        "outgoingLight += diffuseColor.rgb * vec3(0.32, 0.29, 0.24);\n#include <opaque_fragment>");
    };
  }
  addSigns(root, signs);
  parent.add(root);
}

import * as T from "three";
import { furnishingBatch } from "../../kit/site-furniture.js";
import { mainYaw, foyerHeight } from "./main-front-plan.js";
import {
  oldMainBridgeShapes, oldMainBridgeWindows, oldMainCeiling, oldMainFacadeCuts, oldMainInterior,
  oldMainRoomFixtures, oldMainRooms,
  oldMainSecondFloor, oldMainStairs, oldMainThreeStairs, oldMainThreeThreshold, oldMainWorld,
} from "./old-main-plan.ts";
import { threeBridgeDoor, threeOrigin, threeYaw } from "../teaching/teaching-three/plan.ts";

const floor = oldMainSecondFloor;
const ceiling = oldMainCeiling;
const color = {
  plaster: "#eee6d5", stone: "#c5b9a7", floor: "#acaaa1", base: "#8d8274",
  wood: "#705442", frame: "#645e4d", trim: "#ddd1b9", rail: "#6a5140",
  light: "#fff3d6", sign: "#474439", wainscot: "#cdc1ad",
};
const [x, z] = oldMainWorld(0, 0);
const yaw = mainYaw - Math.PI / 2;

export function solid(batch, [a, b, c, d], bottom, top, tint) {
  batch.box((a + c) / 2, (bottom + top) / 2, (b + d) / 2, c - a, top - bottom, d - b, tint);
}
export function beam(batch, a, b, bottom, top, depth, tint) {
  const dx = b[0] - a[0], dz = b[1] - a[1];
  if (Math.hypot(dx, dz) < 0.008) return;
  batch.box((a[0] + b[0]) / 2, (bottom + top) / 2, (a[1] + b[1]) / 2,
    Math.hypot(dx, dz), top - bottom, depth, tint, -Math.atan2(dz, dx));
}

export function light(batch, x, z, y, rotation = 0) {
  batch.box(x, y + 0.09, z, 0.36, 0.15, 1.26, color.trim, rotation);
  batch.glow(x, y, z, 0.25, 0.03, 1.15, color.light, rotation);
}

export function addSigns(group, entries) {
  const width = 384, height = 90;
  const atlas = document.createElement("canvas");
  const columns = 4;
  atlas.width = width * columns;
  atlas.height = height * Math.ceil(entries.length / columns);
  const ctx = atlas.getContext("2d");
  const positions = [], uv = [];
  entries.forEach(({ text, x, z, y, yaw, span = 1.6 }, i) => {
    const u = (i % columns) * width, v = Math.floor(i / columns) * height;
    ctx.fillStyle = color.sign;
    ctx.fillRect(u, v, width, height);
    ctx.strokeStyle = "#b5a382";
    ctx.lineWidth = 3;
    ctx.strokeRect(u + 7, v + 7, width - 14, height - 14);
    ctx.font = '500 42px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#f5ead7";
    ctx.fillText(text, u + width / 2, v + height / 2 + 2, width - 34);
    for (const [s, t] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) {
      positions.push(x + (s - 0.5) * span * Math.cos(yaw), y + (t - 0.5) * 0.29,
        z - (s - 0.5) * span * Math.sin(yaw));
      uv.push((u + 1 + s * (width - 2)) / atlas.width, 1 - (v + height - 1 - t * (height - 2)) / atlas.height);
    }
  });
  const texture = new T.CanvasTexture(atlas);
  texture.colorSpace = T.SRGBColorSpace;
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  group.add(new T.Mesh(geometry, new T.MeshBasicMaterial({ map: texture })));
}

export function stairs(batch, steps) {
  for (const { area, y, base } of steps) {
    solid(batch, area, base, y, color.floor);
    const [a, b, c, d] = area;
    if (c - a > 0.45) continue;
    solid(batch, [a + 0.012, b + 0.07, a + 0.038, d - 0.07], y, y + 0.007, color.base);
    solid(batch, [c - 0.038, b + 0.07, c - 0.012, d - 0.07], y, y + 0.007, color.base);
  }
}
export function rail(batch, a, b) {
  const dx = b[0] - a[0], dz = b[2] - a[2], dy = b[1] - a[1];
  const run = Math.hypot(dx, dz);
  batch.box((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 0.94, (a[2] + b[2]) / 2,
    0.075, 0.06, Math.hypot(run, dy), color.rail, Math.atan2(dx, dz), -Math.atan2(dy, run));
  const n = Math.ceil(run / 0.74);
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    batch.box(a[0] + t * dx, a[1] + t * dy + 0.47, a[2] + t * dz,
      0.042, 0.94, 0.042, color.frame);
  }
}

function addFinishes(group, batch) {
  const decks = [], ceilings = [], glass = [];
  for (const [a, b, c, d] of oldMainInterior.slabs) {
    for (const [x, z] of [[a, b], [a, d], [c, b], [a, d], [c, d], [c, b]]) {
      decks.push(x, floor + 0.003, z);
      ceilings.push(x, ceiling - 0.004, z);
    }
  }
  for (const { id, ring } of oldMainBridgeShapes) {
    const shape = ring.map(([x, z]) => new T.Vector2(x, z));
    for (const [a, b, c] of T.ShapeUtils.triangulateShape(shape, []))
      for (const i of [c, b, a]) {
        decks.push(shape[i].x, floor, shape[i].y);
        ceilings.push(shape[i].x, 8.65, shape[i].y);
      }

    for (let i = 0; i < ring.length; i++) {
      const a = ring[i], b = ring[(i + 1) % ring.length];
      const dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz);
      const direction = Math.sign(T.ShapeUtils.area(shape));
      const along = (t, inset = 0) => [a[0] + (dx * t - dz * inset * direction) / len,
        a[1] + (dz * t + dx * inset * direction) / len];
      const aw = oldMainWorld(...a), bw = oldMainWorld(...b);
      const windows = oldMainBridgeWindows(aw, bw);
      const openings = [...windows.map(({ left, right, bottom, top }) => [left, right, bottom, top]),
        ...oldMainFacadeCuts(id, aw, bw)];
      const cuts = [...new Set([0, len, ...openings.flatMap(([a, b]) => [a, b])])].sort((a, b) => a - b);
      for (let j = 1; j < cuts.length; j++) {
        const left = cuts[j - 1], right = cuts[j], mid = (left + right) / 2;
        const p = along(left, 0.06), q = along(right, 0.06);
        const opening = openings.find(([l, r]) => l < mid && mid < r);
        if (!opening || opening[2] > floor + 0.01) {
          beam(batch, p, q, floor, opening?.[2] ?? 8.65, 0.084, color.plaster);
          beam(batch, p, q, floor, floor + 0.12, 0.12, color.base);
        }
        if (opening) beam(batch, p, q, opening[3], 8.65, 0.084, color.plaster);
      }
      for (const { left, right, bottom, top } of windows) {
        beam(batch, along(left - 0.10), along(right + 0.10), bottom - 0.09, bottom + 0.036, 0.24, color.trim);
        beam(batch, along(left - 0.06), along(right + 0.06), top - 0.045, top + 0.045, 0.14, color.trim);
        beam(batch, along(left), along(right), top - 0.45, top - 0.40, 0.073, color.frame);
        const [l, r] = [along(left), along(right)];
        for (const t of [left, left + (right - left) / 3, right - (right - left) / 3, right]) {
          const [x, z] = along(t);
          batch.box(x, (bottom + top) / 2, z, 0.067, top - bottom, 0.075, color.frame, -Math.atan2(dz, dx));
        }
        glass.push(l[0], bottom, l[1], r[0], bottom, r[1], r[0], top, r[1],
          l[0], bottom, l[1], r[0], top, r[1], l[0], top, l[1]);
      }
    }
  }
  function surface(positions, material) {
    const geometry = new T.BufferGeometry();
    geometry.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
    const uv = [];
    for (let i = 0; i < positions.length; i += 3) uv.push(positions[i] / 1.2, positions[i + 2] / 1.2);
    geometry.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    geometry.computeVertexNormals();
    const mesh = new T.Mesh(geometry, material);
    mesh.receiveShadow = true;
    group.add(mesh);
  }
  const tile = document.createElement("canvas");
  tile.width = tile.height = 128;
  const ctx = tile.getContext("2d");
  ctx.fillStyle = "#b9ad98";
  ctx.fillRect(0, 0, 128, 128);
  ctx.fillStyle = "#a89b87";
  ctx.fillRect(0, 0, 1.5, 128);
  ctx.fillRect(0, 0, 128, 1.5);
  ctx.fillRect(0, 64, 128, 1.2);
  ctx.fillRect(64, 0, 1.2, 128);
  for (let i = 0; i < 960; i++) {
    ctx.fillStyle = i % 3 ? "#8d817126" : "#ede4d687";
    const n = i * i * 19 + i * 5;
    ctx.fillRect(n % 127, (Math.floor(n / 127) * 53) % 127, i % 5 ? 1 : 2, 1);
  }
  const tileMap = new T.CanvasTexture(tile);
  tileMap.colorSpace = T.SRGBColorSpace;
  tileMap.wrapS = tileMap.wrapT = T.RepeatWrapping;
  surface(decks, new T.MeshLambertMaterial({ map: tileMap, emissive: "#615747",
    emissiveIntensity: 0.32, side: T.DoubleSide }));
  surface(ceilings, new T.MeshLambertMaterial({ color: color.plaster, emissive: "#8e826f",
    emissiveIntensity: 0.39, side: T.DoubleSide }));
  surface(glass, new T.MeshLambertMaterial({ color: "#a0b1ac", transparent: true,
    opacity: 0.24, depthWrite: false, side: T.DoubleSide }));
  for (let z = -106; z < -65; z += 6.1) light(batch, -21.4, z, 8.49);
  for (let z = 68; z < 116; z += 6.2) light(batch, -22.45 + (z - 68) * 0.022, z, 8.49);
  for (const [x, z] of [[-26, -111.6], [-16.7, -111.0], [-26, 118.75], [-16, 118.85]])
    light(batch, x, z, 8.49, Math.PI / 2);
}

function furnishRooms(batch) {
  for (const { kind, bounds } of oldMainRoomFixtures) {
    const [a, b, c, d] = bounds;
    const x = (a + c) / 2, z = (b + d) / 2;
    if (kind === "exhibit") {
      const bay = (c - a) / 3;
      for (let i = 0; i < 3; i++) {
        const x = a + (i + 0.5) * bay;
        batch.box(x, floor + 0.41, z, bay - 0.14, 0.81, d - b - 0.1, color.wood);
        batch.box(x, floor + 0.83, z, bay - 0.1, 0.055, d - b - 0.07, color.stone);
        batch.box(x, floor + 1.38, z, bay - 0.2, 1.03, 0.09, color.frame);
        batch.box(x, floor + 1.38, z - 0.056, bay - 0.31, 0.92, 0.025, color.trim);
        for (let line = 0; line < 4; line++)
          batch.box(x, floor + 1.55 - line * 0.105, z - 0.073,
            (bay - 0.59) * (line === 3 ? 0.61 : 1), 0.019, 0.009, color.base);
      }
      continue;
    }
    const width = c - a - 0.3, depth = 1.27;
    batch.box(x, floor + 0.76, z, width, 0.085, depth, "#806451");
    for (const end of [-1, 1]) {
      batch.box(x + end * (width / 2 - 0.32), floor + 0.36, z, 0.11, 0.72, 0.86, color.wood);
      for (let i = 0; i < 3; i++) {
        const px = x + (i - 1) * (width / 3), pz = z + end * 1.0;
        batch.box(px, floor + 0.46, pz, 0.45, 0.075, 0.41, color.rail);
        batch.box(px, floor + 0.68, pz + end * 0.19, 0.45, 0.44, 0.052, color.rail);
        for (const u of [-0.18, 0.18])
          batch.box(px + u, floor + 0.22, pz, 0.038, 0.44, 0.35, color.frame);
      }
    }
  }
}

export function addOldMainInterior(scene) {
  const group = new T.Group();
  group.name = "老主楼 · 大堂楼梯、二层和两座玻璃连廊";
  group.position.set(x, 0, z);
  group.rotation.y = yaw;
  scene.add(group);
  const batch = furnishingBatch(group);
  for (const slab of oldMainInterior.slabs) {
    solid(batch, slab, floor - 0.23, floor, color.floor);
    solid(batch, slab, ceiling, ceiling + 0.14, color.plaster);
  }
  for (const [a, b] of oldMainInterior.walls) {
    beam(batch, a, b, floor, ceiling, 0.13, color.plaster);
    beam(batch, a, b, floor + 0.14, floor + 0.82, 0.139, color.wainscot);
    beam(batch, a, b, floor + 0.82, floor + 0.858, 0.161, color.stone);
    beam(batch, a, b, floor, floor + 0.14, 0.146, color.base);
    beam(batch, a, b, ceiling - 0.08, ceiling, 0.157, color.trim);
  }
  for (let z = -47.7; z < 48; z += 5.35) {
    light(batch, -22.02, z, ceiling - 0.16);
    beam(batch, [-23.77, z], [-20.27, z], floor + 0.001, floor + 0.008, 0.03, color.stone);
  }
  for (let x = -83; x < -25; x += 5.9) {
    light(batch, x, -52.2, ceiling - 0.16, Math.PI / 2);
    light(batch, x, 51.8, ceiling - 0.16, Math.PI / 2);
  }
  for (let x = -8; x < 53; x += 5.45)
    light(batch, x, 118.7, ceiling - 0.16, Math.PI / 2);
  addFinishes(group, batch);
  stairs(batch, oldMainStairs);
  const high = oldMainStairs[12].y;
  for (const side of [-1.12, 1.12]) rail(batch, [-14.02, foyerHeight, side], [-18.8, high, side]);
  for (const side of [1.79, 4.28]) rail(batch, [-18.8, high, side], [-15.12, floor, side]);
  rail(batch, [-20.37, high, -1.12], [-20.37, high, 4.28]);
  solid(batch, [-20.54, -1.38, -20.45, 4.56], foyerHeight, ceiling, color.plaster);
  solid(batch, [-20.47, -1.38, -14.08, -1.25], foyerHeight, ceiling, color.plaster);
  solid(batch, [-20.47, 4.42, -15.38, 4.53], foyerHeight, floor, color.plaster);
  light(batch, -18.5, 0, 5.24, Math.PI / 2);

  const signs = [
    { x: -14.04, z: 0, y: 4.15, yaw: Math.PI / 2, text: "二层 · 南北连廊" },
    { x: -23.913, z: 2.65, y: 7.52, yaw: Math.PI / 2, span: 2.18, text: "← 一号楼　 三号楼 →" },
    { x: -22, z: -51.65, y: 8.1, yaw: 0, text: "北连廊 · 三号楼" },
    { x: -22.42, z: 59.8, y: 8.1, yaw: Math.PI, text: "南连廊 · 一号楼" },
    { x: -21.45, z: -109.65, y: 8.18, yaw: 0, text: "三号楼 →" },
    { x: -21.45, z: 117.45, y: 8.18, yaw: Math.PI, text: "← 一号楼" },
  ];
  for (const { name, area, door } of oldMainRooms) {
    const [a, b, c, d] = door;
    const x = (a + c) / 2, z = (b + d) / 2;
    const eastWest = c - a < d - b;
    const midX = (area[0] + area[2]) / 2, midZ = (area[1] + area[3]) / 2;
    const view = eastWest ? Math.sign(x - midX) : Math.sign(z - midZ);
    const rotation = eastWest ? view * Math.PI / 2 : view > 0 ? 0 : Math.PI;
    const ends = eastWest ? [[x, b], [x, d]] : [[a, z], [c, z]];
    for (const [px, pz] of ends)
      batch.box(px, floor + 1.1, pz, 0.082, 2.2, 0.082, color.wood);
    beam(batch, ...ends, floor + 2.15, floor + 2.24, 0.22, color.wood);
    signs.push({ x: x + (eastWest ? view * 0.22 : 0), z: z + (eastWest ? 0 : view * 0.22),
      y: floor + 2.49, yaw: rotation, text: name.split(" · ")[1] });
    light(batch, midX - 2.2, midZ, ceiling - 0.16, Math.PI / 2);
    light(batch, midX + 2.2, midZ, ceiling - 0.16, Math.PI / 2);
  }
  furnishRooms(batch);
  addSigns(group, signs);
  batch.finish();
  for (const mesh of group.children) {
    if (!mesh.isInstancedMesh || !mesh.material.isMeshLambertMaterial) continue;
    mesh.material.emissive.set("#71604b");
    mesh.material.emissiveIntensity = 0.25;
  }

  const portal = new T.Group();
  portal.name = "三号楼西翼 · 二层连廊短梯";
  portal.position.set(threeOrigin[0], 0, threeOrigin[1]);
  portal.rotation.y = threeYaw;
  scene.add(portal);
  const north = furnishingBatch(portal);
  stairs(north, oldMainThreeStairs);
  solid(north, oldMainThreeThreshold, floor - 0.23, floor + 0.008, color.floor);
  const first = oldMainThreeStairs[0].area[2], last = oldMainThreeStairs.at(-1).area[0];
  for (const side of [-1, 1]) {
    const z = threeBridgeDoor.v + side * (threeBridgeDoor.width / 2 - 0.11);
    rail(north, [first, threeBridgeDoor.floor, z], [last, floor, z]);
    north.box(threeBridgeDoor.u + 0.11, (floor + threeBridgeDoor.top) / 2, z,
      0.44, threeBridgeDoor.top - floor, 0.11, color.wood);
  }
  north.box(threeBridgeDoor.u + 0.11, threeBridgeDoor.top - 0.055, threeBridgeDoor.v,
    0.44, 0.11, threeBridgeDoor.width, color.wood);
  north.finish();
}

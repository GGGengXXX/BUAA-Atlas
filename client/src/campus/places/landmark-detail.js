import * as T from "three";
import { buildings } from "../data/geography.js";
import { mappedDoors } from "../data/entrances.js";
import { paving, pavingTexture } from "../kit/paving.js";
import { northBridge, northPortal } from "./newmain/podium.js";

// East and south are the ground-plane axes. A façade frame runs from a to b;
// normalSign chooses its visible side. Elevations and offsets are in metres.
function facade(a, b, normalSign) {
  const dx = b[0] - a[0];
  const dz = b[1] - a[1];
  const length = Math.hypot(dx, dz);
  const ux = dx / length;
  const uz = dz / length;
  const nx = -uz * normalSign;
  const nz = ux * normalSign;
  return {
    length,
    yaw: -Math.atan2(uz, ux),
    at(along, outward) {
      return [
        a[0] + ux * along + nx * outward,
        a[1] + uz * along + nz * outward,
      ];
    },
  };
}

const colors = {
  limestone: "#c9bda8",
  paleStone: "#dfd6c3",
  sill: "#c7bba6",
  mortar: "#978b79",
  eave: "#665540",
  bracket: "#b99b57",
  trim: "#e2d8bf",
  plinth: "#a79f93",
  glass: "#364d59",
  skyGlass: "#577a8e",
  blueGlass: "#64859a",
  frame: "#505a5b",
  libraryStone: "#c9cccb",
  libraryFrame: "#aab5b6",
  libDark: "#404e50",
  pinkStone: "#c8b4a9",
  steel: "#899292",
  darkMetal: "#546063",
};

// Batch per landmark for frustum culling, with a second material for glass.
function batch() {
  const solid = [],
    panes = [];
  function put(
    f,
    u,
    h,
    depth,
    width,
    height,
    thickness,
    color,
    isGlass = false,
  ) {
    const [x, z] = f.at(u, depth);
    (isGlass ? panes : solid).push([
      x,
      h,
      z,
      width,
      height,
      thickness,
      f.yaw,
      color,
    ]);
  }
  function band(f, h, depth, height, thickness, color, extra = 0) {
    put(f, f.length / 2, h, depth, f.length + extra, height, thickness, color);
  }
  return { solid, panes, put, band };
}

function layeredEave(batch, f, h, bracketPitch = 0.86) {
  // The restored roof has a deep shaded soffit, pale coping and repeated ochre
  // brackets. The profile is shallow enough to follow each measured façade turn.
  batch.band(f, h - 0.48, 0.28, 0.3, 0.7, colors.sill);
  batch.band(f, h - 0.21, 0.51, 0.2, 1.06, colors.trim);
  batch.band(f, h + 0.04, 0.62, 0.3, 1.21, colors.eave);
  batch.band(f, h + 0.27, 0.78, 0.16, 1.54, colors.trim, 0.24);
  const count = Math.floor(f.length / bracketPitch);
  for (let i = 0; i < count; i++) {
    batch.put(
      f,
      ((i + 0.5) * f.length) / count,
      h - 0.02,
      1.12,
      0.28,
      0.28,
      0.3,
      colors.bracket,
    );
  }
}

function mainWings(batch) {
  // Return the eaves around the two historic wings, retaining the irregular OSM outline.
  for (const b of buildings.filter((b) =>
    ["265004778", "265004779"].includes(b.id),
  )) {
    const ring = b.points;
    let area = 0;
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i],
        c = ring[(i + 1) % ring.length];
      area += a[0] * c[1] - c[0] * a[1];
    }
    const outward = area > 0 ? -1 : 1;
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i],
        c = ring[(i + 1) % ring.length];
      const f = facade(a, c, outward);
      if (f.length < 3.5) continue;
      layeredEave(batch, f, b.height, 1.05);
      if (f.length > 16) {
        // Shallow masonry courses articulate the base and the transition to the top floor.
        batch.band(f, 4.3, 0.16, 0.3, 0.42, colors.sill);
        batch.band(f, 17.8, 0.2, 0.26, 0.52, colors.paleStone);
        const count = Math.round(f.length / 4.45);
        for (let j = 0; j <= count; j++)
          batch.put(
            f,
            (j * f.length) / count,
            11.1,
            0.11,
            0.47,
            12.9,
            0.29,
            colors.limestone,
          );
      }
    }
  }
}

function skybridge(batch) {
  // 北航招生网「新主楼」夜景和 720 云校园南路均可见浅色格梁与深色凹格。
  // 分格覆盖跨中，端部与两侧保留整面石材。按照片估计比例。
  const [nw, ne, se, sw] = northPortal;
  const at = (u, v) => nw.map((_, i) =>
    (1 - v) * ((1 - u) * nw[i] + u * ne[i]) + v * ((1 - u) * sw[i] + u * se[i]));
  const underside = northBridge.baseHeight;
  const grid = { left: 0.055, right: 0.945, front: 0.22, back: 0.86, cols: 13, rows: 5 };
  const { left, right, front, back, cols, rows } = grid;
  for (let col = 0; col <= cols; col++) {
    const u = left + (right - left) * col / cols;
    batch.band(facade(at(u, front), at(u, back), 1), underside - 0.34,
      0, 0.61, 0.71, colors.paleStone);
  }
  for (let row = 0; row <= rows; row++) {
    const v = front + (back - front) * row / rows;
    batch.band(facade(at(left, v), at(right, v), 1), underside - 0.36,
      0, 0.63, 0.73, colors.paleStone);
  }
  for (const v of [0.035, 0.19, 0.9, 0.965]) {
    batch.band(facade(at(0, v), at(1, v), 1), underside - 0.12,
      0, 0.25, 0.42, colors.sill);
  }
  for (const side of [facade(nw, sw, -1), facade(ne, se, 1)]) {
    batch.band(side, underside / 2, 0.026, underside, 0.08, "#c3af99");
    for (const u of [0.20, 0.37, 0.55, 0.72, 0.88].map((t) => t * side.length)) {
      batch.put(side, u, underside / 2, 0.074, 0.035, underside, 0.018, "#978879");
      for (let row = 0; row < 9; row++) for (let slat = 0; slat < 4; slat++) {
        batch.put(side, u + 0.65, 2.7 + row * 3.67 + slat * 0.27, 0.082,
          1.39, 0.10, 0.023, "#766f65");
      }
    }
    for (const t of [0.07, 0.94])
      batch.put(side, side.length * t, underside / 2, 0.094,
        0.78, underside, 0.045, colors.glass, true);
  }
  // 西南高位内庭原照中，G 座门墩朝院的一面有连续的深色玻璃带。
  // https://commons.wikimedia.org/wiki/File:New_Main_Build.jpg
  const westCourtFace = facade(northBridge.points[3], sw, 1);
  const center = westCourtFace.length * 0.65;
  for (const y of [4.4, 12.2, 20, 27.8, 34.5]) {
    const height = y > 30 ? 4.5 : 7.05;
    batch.put(westCourtFace, center, y, 0.035, 3.45, height + 0.2, 0.10, colors.sill);
    batch.put(westCourtFace, center, y, 0.095, 3.15, height, 0.035, colors.glass, true);
    for (const offset of [-0.52, 0.52]) {
      batch.put(westCourtFace, center + offset, y, 0.126, 0.06, height, 0.04, colors.steel);
    }
    batch.put(westCourtFace, center, y, 0.126, 3.15, 0.07, 0.04, colors.steel);
  }
}

function pediment(scene, f, u, y, width, rise, fill, round = false, depth = 0.24) {
  const outline = new T.Shape();
  outline.moveTo(-width / 2, 0);
  if (round) outline.quadraticCurveTo(0, rise * 2, width / 2, 0);
  else {
    outline.lineTo(0, rise);
    outline.lineTo(width / 2, 0);
  }
  outline.closePath();
  const mesh = new T.Mesh(new T.ShapeGeometry(outline, 12),
    new T.MeshLambertMaterial({ color: fill, side: T.DoubleSide }));
  const [x, z] = f.at(u, depth);
  mesh.position.set(x, y, z);
  mesh.rotation.y = f.yaw;
  mesh.receiveShadow = true;
  scene.add(mesh);
}

function entranceName(scene, f, u, y, width, name, ink = "#82703c") {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 96;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#dbd4bb";
  ctx.fillRect(0, 0, 512, 96);
  ctx.font = '600 63px "Songti SC", serif';
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = ink;
  ctx.fillText([...name].join("　"), 256, 49, 478);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  const board = new T.Mesh(new T.PlaneGeometry(width, 0.77), new T.MeshLambertMaterial({ map }));
  const [x, z] = f.at(u, 1.29);
  board.position.set(x, y, z);
  board.rotation.y = f.yaw;
  scene.add(board);
}

// 校友之家南立面实拍（北航发布，2022 年）和 720 云 15110330。
// 西翼两层，东侧高体量有五个弧顶开间。平面基于 OSM，分界与开间按照片估算。
const alumniWing = { fraction: 0.365, height: 8.53 };
export function alumniHouseVolumes(building) {
  const [nw, sw, se, ne] = building.points;
  const split = (west, east) => west.map((value, i) => value + (east[i] - value) * alumniWing.fraction);
  const north = split(nw, ne), south = split(sw, se);
  const finish = { roofColor: "#bdb3a0" };
  return [
    { ...building, ...finish, points: [nw, sw, south, north], height: alumniWing.height, wallFloors: 2 },
    { ...building, ...finish, points: [north, south, se, ne], wallFloors: 5 },
  ];
}

function alumniSouthFacade(batch, scene, building) {
  const f = facade(building.points[1], building.points[2], 1);
  const door = mappedDoors[building.id][0];
  const entry = Math.hypot(door[0] - building.points[1][0], door[1] - building.points[1][1]);
  const wing = f.length * alumniWing.fraction;
  const cream = "#e4d4ba", trim = "#efe0c5", brick = "#a95949";
  const pane = "#50636d", dark = "#34424b", metal = "#884d37";
  const put = batch.put;
  const strip = (left, right, y, out, thick, depth, color = trim) =>
    put(f, (left + right) / 2, y, out, right - left, thick, depth, color);

  strip(0, wing, alumniWing.height / 2, 0.1, alumniWing.height, 0.22, cream);
  strip(wing, f.length, building.height / 2, 0.1, building.height, 0.22, cream);
  strip(0, f.length, 0.28, 0.24, 0.56, 0.45);
  strip(wing, f.length, 9.66, 0.32, 0.32, 0.62);
  strip(0, wing + 0.1, 8.50, 0.43, 0.28, 0.9);
  strip(wing - 0.31, f.length + 0.19, 19.82, 0.43, 0.28, 1.1);
  strip(wing, f.length, 17.28, 0.37, 0.25, 0.69);

  function glazing(u, y, width, height, lower = false) {
    put(f, u, y, 0.237, width + 0.23, height + 0.2, 0.13, lower ? metal : trim);
    put(f, u, y, 0.324, width, height, 0.055, pane, true);
    put(f, u, y, 0.37, 0.075, height, 0.047, lower ? metal : "#a89983");
    put(f, u, y + height * 0.22, 0.37, width, 0.065, 0.047, lower ? metal : "#a89983");
    put(f, u, y - height * 0.54, 0.37, width + 0.32, 0.14, 0.45, trim);
  }

  function lowerBay(u, screenY = 7.33) {
    glazing(u, 2.46, 2.16, 4.24, true);
    put(f, u, screenY, 0.23, 2.52, 2.3, 0.095, trim);
    for (const offset of [-0.61, 0, 0.61]) {
      put(f, u + offset, screenY, 0.295, 0.46, 1.76, 0.035, dark, true);
      for (const tilt of [-0.45, 0.45]) {
        const [x, z] = f.at(u + offset, 0.324);
        batch.solid.push([x, screenY, z, 0.085, 1.58, 0.032, f.yaw, trim, tilt]);
      }
    }
  }

  for (let i = 0; i < 3; i++) {
    const u = (i + 0.5) * wing / 3;
    lowerBay(u, 6.52);
    put(f, (i + 1) * wing / 3 - 0.6, 4.12, 0.33, 0.44, 8.05, 0.44, trim);
  }

  // 门额在从西数第二个弧顶开间下方，南立面红砖带在浅色壁柱之间。
  const pitch = (f.length - entry - 1.1) / 3.48;
  for (let i = 0; i < 5; i++) {
    const u = entry + (i - 1) * pitch;
    put(f, u - pitch / 2, 8.9, 0.3, 0.7, 16.72, 0.51, trim);
    put(f, u - pitch / 2, 16.88, 0.43, 0.98, 0.59, 0.59, trim);
    put(f, u - pitch * 0.03, i === 1 ? 14.68 : 10.07, 0.36, 0.77,
      i === 1 ? 4.76 : 13.65, 0.42, brick);
    for (const y of [11.12, 13.37, 15.54]) {
      const left = u - 1.05, right = u + 1.83;
      glazing(left, y, 1.46, 1.22);
      glazing(right, y, 1.34, 1.22);
    }
    pediment(scene, f, u, 17.55, 4.86, 1.87, trim, true, 0.4);
    pediment(scene, f, u, 17.55, 4.34, 1.53, dark, true, 0.42);
    pediment(scene, f, u, 17.55, 2.15, 0.94, trim, true, 0.44);
    if (i !== 1) lowerBay(u);
  }
  put(f, f.length - 0.36, 8.88, 0.3, 0.7, 16.72, 0.51, trim);

  put(f, entry, 3.21, 0.31, 6.54, 6.38, 0.21, dark);
  put(f, entry, 2.77, 0.46, 4.45, 5.55, 0.17, pane, true);
  for (const offset of [-2.1, -1.76, 1.76, 2.1])
    put(f, entry + offset, 2.83, 0.67, 0.126, 5.62, 0.13, metal);
  put(f, entry, 5.52, 0.76, 4.48, 0.18, 0.22, metal);
  for (const offset of [-3.05, 3.05]) {
    put(f, entry + offset, 3.39, 0.69, 1.12, 6.77, 1.18, trim);
    put(f, entry + offset, 0.52, 0.74, 1.51, 1.05, 1.49, cream);
    put(f, entry + offset, 6.18, 0.79, 1.31, 0.49, 1.44, trim);
  }
  put(f, entry, 8.17, 0.75, 9.57, 2.94, 0.98, trim);
  put(f, entry, 9.86, 0.79, 10.12, 0.44, 1.18, trim);
  entranceName(scene, f, entry, 8.17, 5.42, "校友之家", "#bb9a40");
  put(f, entry, 0.085, 1.37, 8.08, 0.17, 2.9, "#cfc2ab");
  put(f, entry, 0.037, 2.02, 8.48, 0.074, 2.8, "#ded0b5");
  // 道路边界和门前双色铺面按入口照片估算，铺层留在地面步行高度内。
  const roadWidth = f.length + 6, roadDepth = 8;
  const asphalt = pavingTexture("entranceDrive");
  asphalt.repeat.set(roadWidth / paving.entranceDrive.repeat, roadDepth / paving.entranceDrive.repeat);
  const drive = new T.Mesh(new T.PlaneGeometry(roadWidth, roadDepth), new T.MeshLambertMaterial({ map: asphalt }));
  const [roadX, roadZ] = f.at(f.length / 2, 7.57);
  drive.position.set(roadX, 0.022, roadZ);
  drive.rotation.set(-Math.PI / 2, f.yaw, 0, "YXZ");
  drive.receiveShadow = true;
  scene.add(drive);
  put(f, f.length / 2, 0.015, 1.84, f.length + 2, 0.03, 3.75, "#d7c9b4");
  put(f, entry, 0.019, 3.53, 10.6, 0.034, 0.86, "#b89b84");
}

function publicBuildings(batch, scene) {
  // 办公楼的五层灰墙、白窗套、三角山花和浅石门廊见全景 15110289。
  // 校友之家西、南侧外观见全景 15110330 及校方改造报道。
  const office = buildings.find((b) => b.id === "190444295");
  const alumni = buildings.find((b) => b.id === "265003797");
  const stone = "#d4c7b1", glass = "#687e87";
  if (office) {
    const f = facade(office.points[5], office.points[7], 1);
    const u = f.length * 0.5;
    const y = office.height;
    const put = batch.put;
    for (const row of [0.32, y - 0.26, y + 0.05])
      batch.band(f, row, 0.12, 0.33, 0.38, stone);
    for (const shift of [-6.2, -2.1, 2.1, 6.2])
      put(f, u + shift, y / 2 + 1, 0.14, 0.43, y - 1.1, 0.38, stone);
    for (const shift of [-4.2, 0, 4.2]) for (let level = 1; level < 5; level++) {
      const windowY = 2.3 + level * 3.36;
      put(f, u + shift, windowY, 0.18, 2.34, 1.77, 0.16, stone);
      put(f, u + shift, windowY, 0.28, 2.04, 1.48, 0.062, glass, true);
      put(f, u + shift, windowY - 0.94, 0.26, 2.52, 0.25, 0.54, stone);
      put(f, u + shift, windowY, 0.34, 0.063, 1.48, 0.06, stone);
    }
    pediment(scene, f, u, y + 0.12, 13.1, 1.22, stone);
    put(f, u, y + 0.19, 0.25, 13.46, 0.28, 0.47, stone);
    put(f, u, y + 1.95, 0.12, 0.08, 1.42, 0.08, "#d9dbd4");
    put(f, u, 3.90, 0.70, 12.4, 0.63, 1.18, stone);
    for (const shift of [-5.64, -2.05, 2.05, 5.64])
      put(f, u + shift, 1.72, 0.75, 0.55, 3.4, 0.55, stone);
    put(f, u, 1.62, 0.26, 3.75, 3.18, 0.15, glass, true);
    put(f, u, 0.09, 0.62, 12.55, 0.18, 1.42, "#bfbaaa");
    entranceName(scene, f, u, 3.87, 5.8, "办公楼");
  }
  if (alumni) alumniSouthFacade(batch, scene, alumni);
}

export function addLandmarkDetails(scene, newMainShell) {
  const box = new T.BoxGeometry(1, 1, 1);
  const solid = new T.MeshLambertMaterial({ color: 0xffffff });
  const glass = new T.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.36,
    metalness: 0.15,
  });
  const matrix = new T.Object3D(),
    color = new T.Color();
  for (const [name, detail] of [
    ["主南与主北", mainWings],
    ["办公楼与校友之家", (data) => publicBuildings(data, scene)],
    ["新主楼高位连桥", skybridge],
  ]) {
    const data = batch();
    detail(data);
    for (const [instances, material] of [
      [data.solid, solid],
      [data.panes, glass],
    ]) {
      if (!instances.length) continue;
      const mesh = new T.InstancedMesh(box, material, instances.length);
      mesh.name = name;
      instances.forEach(([x, y, z, w, h, d, yaw, paint, roll = 0], i) => {
        matrix.position.set(x, y, z);
        matrix.rotation.set(0, yaw, roll, "YXZ");
        matrix.scale.set(w, h, d);
        matrix.updateMatrix();
        mesh.setMatrixAt(i, matrix.matrix);
        mesh.setColorAt(i, color.set(paint));
      });
      mesh.computeBoundingSphere();
      mesh.castShadow = material === solid;
      mesh.receiveShadow = true;
      (detail === skybridge ? newMainShell : scene).add(mesh);
    }
  }
}

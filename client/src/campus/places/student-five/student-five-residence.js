import * as T from "three";
import {
  fiveCorridor, fiveCorridorCenter, fiveFacilities, fiveFloorCount, fiveLiftApproach,
  fiveLiftCabin, fiveLocal, fiveResidenceHeight, fiveRoomAt, fiveRooms, fiveVestibule,
  fiveServicePassage, fiveStairLayout, fiveStairs, fiveWetRoomLayout, fiveX, fiveYaw, fiveZ,
} from "./student-five-plan.js";

const cream = "#e6dfcb", ceiling = "#eee8d9", green = "#6a8881";
const trim = "#36566b", steel = "#9daeb2", oak = "#c7915c";
const wallH = 2.77;
const deck = "#a5a6a0";
const blanket = ["#517f89", "#b2765c", "#7c8b9f", "#799479"];
const curtain = ["#b9c5b1", "#e1d1ac", "#a5bac6"];
const signCols = 6, signRows = Math.ceil(fiveRooms.length / signCols);
const font = '"PingFang SC", "Microsoft YaHei", sans-serif';
const boxGeometry = new T.BoxGeometry();

function addBoxes(parent, parts, receiveShadow = false) {
  const boxes = new T.InstancedMesh(boxGeometry, new T.MeshLambertMaterial(), parts.length);
  const transform = new T.Object3D(), color = new T.Color();
  parts.forEach(([u, y, v, w, h, d, tint], index) => {
    transform.position.set(u, y, v);
    transform.scale.set(w, h, d);
    transform.updateMatrix();
    boxes.setMatrixAt(index, transform.matrix);
    boxes.setColorAt(index, color.set(tint));
  });
  boxes.receiveShadow = receiveShadow;
  parent.add(boxes);
}
function canvasTexture(w, h) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 4;
  return { texture, g: canvas.getContext("2d") };
}
function sign(parent, u, y, v, w, h, map, rotation = 0, cell) {
  const geometry = new T.PlaneGeometry(w, h);
  if (cell) {
    const [x, row] = cell, uv = geometry.getAttribute("uv");
    for (let i = 0; i < uv.count; i++)
      uv.setXY(i, (x + uv.getX(i)) / signCols, (signRows - 1 - row + uv.getY(i)) / signRows);
  }
  const mesh = new T.Mesh(geometry, new T.MeshBasicMaterial({ map }));
  mesh.rotation.y = rotation;
  mesh.position.set(u, y, v);
  parent.add(mesh);
}
function placard(label, background = "#244657") {
  const { texture, g } = canvasTexture(512, 128);
  g.fillStyle = background;
  g.fillRect(0, 0, 512, 128);
  g.fillStyle = "#f6e9cf";
  g.font = `700 57px ${font}`;
  g.textAlign = "center";
  g.fillText(label, 256, 84, 474);
  return texture;
}
function floorTiles(parent, u, v, w, d, base, line, size) {
  const { texture, g } = canvasTexture(128, 128);
  g.fillStyle = line;
  g.fillRect(0, 0, 128, 128);
  g.fillStyle = base;
  g.fillRect(1, 1, 126, 126);
  for (let i = 0; i < 90; i++) {
    g.fillStyle = i % 2 ? "#ffffff1d" : "#53627627";
    g.fillRect((i * 43) % 124 + 2, (i * 59) % 124 + 2, 2, 1);
  }
  texture.wrapS = texture.wrapT = T.RepeatWrapping;
  texture.repeat.set(w / size, d / size);
  const floor = new T.Mesh(new T.PlaneGeometry(w, d), new T.MeshLambertMaterial({ map: texture }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(u, 0.01, v);
  parent.add(floor);
}

export function addFiveResidence(scene) {
  const root = new T.Group();
  root.name = "5公寓 · 宿舍楼层";
  root.position.set(fiveX, 0, fiveZ);
  root.rotation.y = fiveYaw;
  scene.add(root);

  const interior = new T.Group(), first = new T.Group(), upper = new T.Group();
  interior.add(first, upper);
  root.add(interior);
  const solid = [], firstParts = [], upperParts = [], exterior = [];
  const add = (u, y, v, w, h, d, color) => solid.push([u, y, v, w, h, d, color]);
  const alight = [], glass = [], balconyInteriors = [];
  const west = fiveCorridor.left, east = fiveCorridor.right;
  const hallW = east - west, hallU = (west + east) / 2;
  const frontWall = fiveCorridor.near - 0.095;
  const backWall = fiveCorridor.far + 0.095;
  const lamp = (u, v, w = 1.5) => alight.push([u, wallH - 0.062, v, w, 0.046, 0.21, "#fcf0d5"]);
  const tile = (u, v, w, d, base, line, size) =>
    floorTiles(interior, u, v, w, d, base, line, size);

  function slab(left, right, near, far) {
    const u = (left + right) / 2, v = (near + far) / 2;
    add(u, -0.08, v, right - left, 0.16, far - near, deck);
    add(u, wallH + 0.065, v, right - left, 0.13, far - near, ceiling);
  }
  const slabLeft = west - 0.125, slabRight = east + 0.125;
  const shaftEnd = fiveStairLayout(fiveStairs[0]).bottom;
  slab(slabLeft, slabRight, shaftEnd, 14.58);
  let slabStart = slabLeft;
  for (const { area } of fiveStairs) {
    slab(slabStart, area.left, 0.06, shaftEnd);
    slabStart = area.right;
  }
  slab(slabStart, slabRight, 0.06, shaftEnd);
  add(38.85, -0.08, -3.84, 7.4, 0.16, 7.84, deck);
  add(38.85, wallH + 0.065, -3.84, 7.4, 0.13, 7.84, ceiling);
  tile(hallU, fiveCorridorCenter, hallW, 2.12, "#adb5ad", "#7e8b89", 0.60);
  for (const u of [west, east]) {
    add(u, wallH / 2, fiveCorridorCenter, 0.16, wallH, 2.30, cream);
    add(u, 0.39, fiveCorridorCenter, 0.19, 0.78, 2.30, green);
  }
  for (let u = west + 1.8; u < east; u += 3.85) lamp(u, fiveCorridorCenter);

  // Corridor partitions have real openings at the dorm doors and the two
  // circulation routes. The same opening rectangles drive collision.
  function partition(left, right, v, height = wallH, bottom = 0, parts = solid) {
    if (right <= left) return;
    const u = (left + right) / 2;
    parts.push([u, bottom + height / 2, v, right - left, height, 0.18, cream]);
    if (!bottom) parts.push([u, 0.37, v, right - left, 0.74, 0.205, green]);
  }
  for (const north of [true, false]) {
    const v = north ? frontWall : backWall;
    const openings = fiveRooms.filter((r) => r.north === north).map((r) => r.entry);
    if (north) openings.push(fiveVestibule, fiveLiftApproach, fiveServicePassage,
      ...fiveFacilities.filter((space) => space.kind !== "wash").map((space) => space.entry));
    let left = west;
    for (const opening of openings.sort((a, b) => a.left - b.left)) {
      partition(left, opening.left, v);
      partition(opening.left, opening.right, v, wallH - 2.19, 2.19);
      left = opening.right;
    }
    partition(left, east, v);
  }
  partition(fiveVestibule.left, fiveVestibule.right, frontWall, wallH, 0, upperParts);
  const vestibuleWidth = fiveVestibule.right - fiveVestibule.left;
  floorTiles(first, 0, 3.12, vestibuleWidth, 6.24, "#bfbba8", "#8b9890", 0.62);
  for (const u of [fiveVestibule.left, fiveVestibule.right]) {
    firstParts.push([u, wallH / 2, 3.05, 0.17, wallH, 6.1, cream]);
    firstParts.push([u, 0.42, 3.05, 0.2, 0.84, 6.1, green]);
  }
  firstParts.push([0, wallH - 0.07, 3.8, 1.37, 0.045, 0.21, "#fcf0d5"]);

  const roomNumbers = canvasTexture(signCols * 200, signRows * 80);
  const sideWalls = new Set();
  for (const [index, r] of fiveRooms.entries()) {
    const v = (r.near + r.far) / 2, north = r.north, turn = north ? 0 : Math.PI;
    const width = r.right - r.left;
    const doorWall = north ? frontWall : backWall;
    for (const u of [r.left, r.right]) {
      const key = (north ? "N" : "S") + u.toFixed(3);
      if (sideWalls.has(key)) continue;
      sideWalls.add(key);
      add(u, wallH / 2, v, 0.16, wallH, r.far - r.near, cream);
      add(u, 0.08, v, 0.19, 0.16, r.far - r.near, trim);
    }
    for (const u of [r.center - 0.67, r.center + 0.67])
      add(u, 1.08, doorWall, 0.075, 2.16, 0.20, trim);
    add(r.center, 2.17, doorWall, 1.42, 0.078, 0.23, oak);
    const leafU = (r.leaf.left + r.leaf.right) / 2;
    const leafV = (r.leaf.near + r.leaf.far) / 2;
    add(leafU, 1.04, leafV, r.leaf.right - r.leaf.left, 2.07, r.leaf.far - r.leaf.near, "#a47c59");
    add(leafU - 0.044, 1.01, north ? r.leaf.near + 0.12 : r.leaf.far - 0.12,
      0.062, 0.064, 0.11, steel);
    sign(interior, r.center, 2.39, doorWall + (north ? 0.105 : -0.105), 0.62, 0.24,
      roomNumbers.texture, turn, [index % signCols, Math.floor(index / signCols)]);
    add(r.center, 0.019, north ? doorWall - 0.58 : doorWall + 0.58, 0.97, 0.026, 0.62,
      index % 2 ? "#8d8273" : "#748b84");

    lamp(r.center, north ? 3.73 : 10.55, 1.5);
    const curtainParts = [];
    for (const [side, pane] of r.panes.entries()) {
      const paneW = pane.right - pane.left, paneU = (pane.left + pane.right) / 2;
      glass.push([paneU, 1.44, r.balcony, paneW, 2.23, 0.025, "#9fc7ce"]);
      add(paneU, 0.28, r.balcony, paneW, 0.37, 0.12, green);
      add(paneU, 2.59, r.balcony, paneW, 0.10, 0.12, trim);
      add(paneU, 1.38, r.balcony, 0.054, 2.35, 0.095, trim);
      // 窗帘收在固定侧窗外沿，阳台门洞和视线仍留出净宽。
      const inRoom = r.balcony + (north ? 0.10 : -0.10);
      const outer = side === 0 ? pane.left : pane.right;
      const direction = side === 0 ? 1 : -1;
      const pulled = Math.min(paneW * (0.29 + (index % 3) * 0.065), 0.28);
      curtainParts.push([paneU, 2.52, inRoom, paneW, 0.024, 0.032, steel]);
      for (let fold = 0; fold < 4; fold++) {
        curtainParts.push([outer + direction * pulled * (fold + 0.5) / 4, 1.50, inRoom,
          pulled / 4, 1.92, fold % 2 ? 0.042 : 0.064, curtain[index % curtain.length]]);
      }
    }
    solid.push(...curtainParts);
    for (const u of [r.center - 0.75, r.center + 0.75])
      add(u, 1.37, r.balcony, 0.057, 2.60, 0.115, trim);
    add(r.center, 2.59, r.balcony, 1.56, 0.10, 0.12, trim);
    add(r.center, 0.022, r.balcony, width, 0.035, 0.11, oak);

    for (const [slot, bed] of r.beds.entries()) {
      const { u, v: z, chair, beddingHeight, side: inside, transverse } = bed;
      const textile = blanket[(slot + index) % blanket.length];
      const frame = (x, y, v, w, h, d, color) =>
        add(u + (x - u) * transverse, y, v, w * transverse, h, d, color);
      for (const x of [-0.48, 0.48]) for (const dz of [-0.91, 0.91])
        frame(u + x, 0.99, z + dz, 0.057, 1.96, 0.056, trim);
      frame(u, 1.68, z, 1.08, 0.13, 1.96, oak);
      frame(u, 1.78, z, 0.96, 0.12, 1.86, "#e9dfc6");
      frame(u, beddingHeight - 0.038, z - 0.18, 0.96, 0.076, 1.43, textile);
      frame(u, 1.89, z + 0.63, 0.62, 0.10, 0.36, "#f7e9cf");
      frame(u, 1.901, z + 0.40, 0.92, 0.017, 0.055, "#ded2b9");
      frame(u + inside * 0.52, 1.97, z + 0.23, 0.054, 0.13, 1.36, trim);
      for (const dz of [-0.85, 0.85]) frame(u, 1.98, z + dz, 1.02, 0.12, 0.058, trim);
      // 台灯和书籍放在桌面靠墙端，保持座椅、梯子和交互位置外露。
      frame(u - inside * 0.12, 0.72, z + 0.10, 0.79, 0.07, 1.47, oak);
      const lampU = u - inside * 0.29;
      const lampV = z + (slot < 2 ? -0.46 : 0.48);
      const booksV = z + (slot < 2 ? 0.48 : -0.43);
      frame(lampU, 0.77, lampV, 0.19, 0.026, 0.15, trim);
      frame(lampU, 0.93, lampV - 0.03, 0.027, 0.30, 0.027, trim);
      frame(lampU + inside * 0.038, 1.08, lampV, 0.16, 0.048, 0.13, textile);
      frame(lampU + inside * 0.038, 1.053, lampV, 0.106, 0.012, 0.09, "#f5ead0");
      frame(u - inside * 0.26, 0.776, booksV, 0.23, 0.035, 0.29, "#a76e59");
      frame(u - inside * 0.22, 0.808, booksV + 0.03, 0.20, 0.030, 0.25, "#e8dcc1");
      for (let book = 0; book < 3; book++)
        frame(u - inside * (0.23 + book * 0.065), 0.855 + (book % 2) * 0.022, booksV + 0.24,
          0.055, 0.20 + (book % 2) * 0.044, 0.13, blanket[(book + slot) % blanket.length]);
      frame(u - inside * 0.30, 0.34, z + 0.55, 0.37, 0.68, 0.42, "#ae805e");
      for (const y of [0.16, 0.32, 0.49]) frame(u - inside * 0.10, y, z + 0.55, 0.025, 0.038, 0.18, trim);
      add(chair.u, chair.height - 0.0285, chair.v, 0.43 * transverse, 0.057, 0.43, textile);
      add(chair.u + inside * 0.19 * transverse, chair.height + 0.147, chair.v, 0.05, 0.35, 0.41, textile);
      for (const dx of [-0.14, 0.14]) for (const dz of [-0.15, 0.15])
        add(chair.u + dx * transverse, chair.height / 2, chair.v + dz, 0.041, chair.height, 0.041, trim);
      for (const dz of [-0.83, -0.53]) frame(u + inside * 0.50, 0.9, z + dz, 0.05, 1.8, 0.05, steel);
      for (const y of [0.31, 0.58, 0.85, 1.12, 1.39, 1.66])
        frame(u + inside * 0.50, y, z - 0.68, 0.053, 0.049, 0.33, steel);
    }

    // Permanent balconies stay visible outside, while the detailed occupied
    // storey is reused at the player's elevation.
    const edge = north ? 0.19 : 14.49, inner = north ? 0.17 : 14.50;
    for (let level = 1; level <= fiveFloorCount; level++) {
      const y = fiveResidenceHeight(level);
      const depth = Math.abs(r.balcony - inner);
      exterior.push([r.center, y - 0.079, (inner + r.balcony) / 2, width - 0.19, 0.15, depth, deck]);
      exterior.push([r.center, y - 0.11, edge, width - 0.24, 0.059, 0.10, "#80949d"]);
      exterior.push([r.center, y + 0.96, edge, width - 0.56, 0.068, 0.09, trim]);
      exterior.push([r.center, y + 0.998, edge, width - 0.52, 0.020, 0.106, "#79939d"]);
      exterior.push([r.center, y + 0.23, edge, width - 0.56, 0.065, 0.08, steel]);
      for (let k = 0; k < 10; k++)
        exterior.push([r.left + 0.31 + (k / 9) * (width - 0.62), y + 0.59, edge, 0.045, 0.74, 0.048, steel]);
      const backdrop = (balconyInteriors[level] ||= []);
      backdrop.push(...curtainParts.map(([u, localY, v, w, h, d, tint]) => [u, y + localY, v, w, h, d, tint]));
      const recess = r.balcony + (north ? 2.66 : -2.66);
      const innerV = (r.balcony + recess) / 2;
      backdrop.push([r.center, y - 0.07, innerV, width, 0.14, 2.66, deck],
        [r.center, y + wallH + 0.055, innerV, width, 0.11, 2.66, ceiling],
        [r.center, y + wallH / 2, recess, width, wallH, 0.10, cream],
        [r.left, y + wallH / 2, innerV, 0.12, wallH, 2.66, cream],
        [r.right, y + wallH / 2, innerV, 0.12, wallH, 2.66, cream],
        [r.center, y + 2.59, r.balcony, width, 0.10, 0.12, trim],
        [r.center, y + wallH - 0.05, recess + (north ? -0.36 : 0.36), 0.86, 0.06, 0.19, "#f4e8cb"]);
      for (const side of [-1, 1]) {
        const bed = r.beds.find((bed) => bed.side === side && (north ? bed.v < 3 : bed.v > 11));
        backdrop.push([r.center + side * 0.75, y + 1.37, r.balcony, 0.057, 2.60, 0.115, trim],
          [bed.u, y + 1.68, bed.v, 1.08 * bed.transverse, 0.13, 1.96, oak],
          [bed.u, y + 1.80, bed.v, 0.96 * bed.transverse, 0.12, 1.81, blanket[index % blanket.length]],
          [bed.u, y + 0.72, bed.v + 0.10, 0.79 * bed.transverse, 0.07, 1.47, oak]);
        for (const x of [-0.48, 0.48]) for (const z of [-0.91, 0.91])
          backdrop.push([bed.u + x * bed.transverse, y + 0.99, bed.v + z, 0.057, 1.96, 0.056, trim]);
      }
    }
  }

  const washPassage = fiveServicePassage;
  const passageU = (washPassage.left + washPassage.right) / 2;
  const sideWall = (u, near, far, top = wallH, bottom = 0) => {
    if (far > near) add(u, bottom + top / 2, (near + far) / 2, 0.16, top, far - near, cream);
  };
  tile(passageU, (washPassage.near + fiveCorridor.near) / 2,
    washPassage.right - washPassage.left, fiveCorridor.near - washPassage.near,
    "#adb5ad", "#7e8b89", 0.60);
  sideWall(washPassage.right + 0.08, washPassage.near, frontWall);
  partition(35.27, washPassage.right + 0.08, washPassage.near);
  sign(interior, passageU, 2.39, frontWall + 0.105, 1.36, 0.32, placard("洗漱间"));
  for (const v of [-5.65, -1.55, 2.55, 5.23]) lamp(passageU, v, 0.89);

  const stairParts = [];
  const stairTurn = placard("← 下楼     上楼 →");
  function buildStair(space) {
    const { u, area: { left, right, near, far } } = space;
    const { up, down, bottom, turn, rise, stepCount, treadDepth } = fiveStairLayout(space);
    const width = right - left;
    const part = (...box) => stairParts.push(box);
    const guard = (lane, y) => {
      const w = lane.right - lane.left;
      for (const x of [lane.left + 0.06, lane.right - 0.06])
        part(x, y + 0.51, bottom + 0.06, 0.055, 1.02, 0.055, trim);
      for (const height of [0.47, 1.0])
        part(lane.u, y + height, bottom + 0.06, w - 0.06, 0.06, 0.065, trim);
    };
    for (let level = 1; level <= fiveFloorCount; level++) {
      const base = fiveResidenceHeight(level);
      const ceilingY = level < fiveFloorCount ? fiveResidenceHeight(level + 1) : base + wallH;
      const height = ceilingY - base;
      const wallBase = level === 1 ? base - 0.20 : base;
      const wallCenter = (wallBase + ceilingY) / 2;
      for (const x of [left - 0.08, right + 0.08])
        part(x, wallCenter, (near + frontWall) / 2, 0.16, ceilingY - wallBase, frontWall - near, cream);
      part(u, wallCenter, near - 0.07, width + 0.30, ceilingY - wallBase, 0.16, cream);
      part(u, base + 0.018, (far + bottom) / 2, width, 0.035, far - bottom, "#a5b3b2");
      if (level === 1) guard(down, base);
      if (level === fiveFloorCount) {
        guard(up, base);
        continue;
      }
      part(u, base + height / 2 - 0.084, (near + turn) / 2, width, 0.168, turn - near, deck);
      sign(root, u, base + height / 2 + 1.48, near + 0.02, 1.64, 0.36, stairTurn);
      for (const [lane, upward] of [[up, true], [down, false]]) {
        const w = lane.right - lane.left;
        const railU = upward ? lane.right + 0.045 : lane.left - 0.045;
        for (let step = 0; step < stepCount; step++) {
          const y = upward ? base + rise * (step + 1) : ceilingY - rise * (step + 1);
          const z = bottom - (step + 0.5) * treadDepth;
          part(lane.u, y - 0.10, z, w, 0.20, treadDepth + 0.002, "#aab3b4");
          part(lane.u, y - 0.013, z + treadDepth * (upward ? 0.42 : -0.42), w, 0.032, 0.046, "#526a76");
          part(railU, y + 0.45, z, 0.038, 0.90, 0.038, trim);
          part(railU, y + 0.89, z, 0.064, 0.05, treadDepth + 0.02, trim);
        }
      }
    }
  }

  function basin(u, v, tapU, tapV) {
    add(u, 0.41, v, 0.46, 0.76, 0.46, "#709694");
    add(u, 0.82, v, 0.55, 0.09, 0.55, "#ece8d6");
    add(u, 0.868, v, 0.33, 0.01, 0.35, "#91a9ab");
    add(u + tapU * 0.22, 0.94, v + tapV * 0.22, 0.042, 0.15, 0.042, steel);
    add(u + tapU * 0.16, 1.01, v + tapV * 0.16, tapU ? 0.16 : 0.042, 0.03, tapV ? 0.16 : 0.042, steel);
  }
  for (const space of fiveFacilities) {
    const { area, entry, u, v, kind } = space;
    const { left, right, near, far } = area;
    if (kind === "stair") {
      buildStair(space);
      sign(interior, u, 2.40, frontWall + 0.105, 0.97, 0.25, placard(space.label));
      continue;
    }
    const wash = kind === "wash";
    const width = right - left;
    tile(u, v, width + 0.13, far - near + 0.11, "#c5d1cc", "#82928d", 0.38);
    const wallLeft = left - 0.08, wallRight = wash ? washPassage.left : right + 0.08;
    sideWall(wallLeft, near, wash ? far + 0.07 : frontWall);
    if (wash) {
      sideWall(wallRight, near, entry.near);
      sideWall(wallRight, entry.far, far + 0.08);
      sideWall(wallRight, entry.near, entry.far, wallH - 2.19, 2.19);
      partition(wallLeft, wallRight, far + 0.075);
      sign(interior, wallRight + 0.09, 2.40, v, 0.96, 0.25, placard(space.label), Math.PI / 2);
    } else {
      sideWall(wallRight, near, frontWall);
      sign(interior, u, 2.40, frontWall + 0.105, 0.97, 0.25,
        placard("厕所", "#39645d"));
    }
    partition(wallLeft, wallRight, near - 0.07);
    lamp(u, v, 0.95);

    const fixtures = fiveWetRoomLayout(space);
    if (wash) {
      for (const z of fixtures.rows) for (const x of fixtures.bowls) {
        const side = Math.sign(z - v);
        basin(x, z, 0, side);
        add(x, 1.52, side < 0 ? near + 0.037 : far - 0.037, 0.57, 0.75, 0.045, "#a0bec5");
      }
    } else {
      const divider = "#789593";
      const stallW = fixtures.stallEdge - left;
      for (const z of [near, ...fixtures.stalls.map(({ end }) => end)])
        add(left + stallW / 2, 0.99, z, stallW, 1.73, 0.065, divider);
      for (const { start, center } of fixtures.stalls) {
        add(fixtures.stallEdge - 0.33, 0.99, start + 0.07, 0.65, 1.72, 0.052, "#5e7f7d");
        add(fixtures.stallEdge - 0.13, 0.97, start + 0.105, 0.074, 0.042, 0.057, steel);
        add(left + 0.25, 0.27, center, 0.44, 0.30, 0.34, "#eee9db");
        add(left + 0.14, 0.52, center, 0.22, 0.38, 0.36, "#eee9db");
        add(left + 0.32, 0.435, center, 0.37, 0.046, 0.36, "#f7f1df");
        add(left + 0.35, 0.46, center, 0.21, 0.01, 0.20, "#91a9ab");
      }
      basin(right - 0.25, fixtures.sink, 1, 0);
      add(right - 0.04, 1.51, fixtures.sink, 0.055, 0.74, 0.55, "#a0bec5");
      for (const z of fixtures.urinals) {
        add(right - 0.085, 0.82, z, 0.16, 0.48, 0.34, "#eee9db");
        add(right - 0.175, 0.66, z, 0.31, 0.17, 0.38, "#eee9db");
        add(right - 0.204, 0.75, z, 0.15, 0.015, 0.23, "#91a9ab");
        add(right - 0.11, 1.10, z, 0.075, 0.13, 0.057, steel);
      }
    }
  }

  const liftU = (fiveLiftCabin.left + fiveLiftCabin.right) / 2;
  const through = (fiveLiftCabin.near + fiveLiftApproach.far) / 2;
  for (const wallU of [fiveLiftCabin.left, fiveLiftCabin.right]) {
    add(wallU, wallH / 2, through, 0.17, wallH, fiveLiftApproach.far - fiveLiftCabin.near, steel);
    add(wallU, 1.02, 3.53, 0.21, 0.061, 1.72, trim);
  }
  add(liftU, wallH / 2, fiveLiftCabin.near, 2.16, wallH, 0.17, "#9daeb4");
  add(liftU, 0.024, 3.53, 2.08, 0.044, 2.12, "#4b6069");
  add(liftU, 0.034, 4.61, 2.02, 0.041, 0.16, steel);
  for (const u of [liftU - 0.95, liftU + 0.95])
    add(u, 1.08, 4.62, 0.15, 2.16, 0.15, "#647987");
  add(liftU, 2.26, 4.62, 2.12, 0.25, 0.18, trim);
  add(liftU + 0.70, 1.44, fiveLiftCabin.near + 0.11, 0.25, 0.70, 0.055, trim);
  for (let k = 0; k < fiveFloorCount; k++)
    add(liftU + 0.70, 1.20 + k * 0.08, fiveLiftCabin.near + 0.146, 0.11, 0.048, 0.026, steel);
  lamp(liftU, 3.56, 1.7);

  const liftSign = canvasTexture(512, 128);
  sign(interior, liftU, 2.4, frontWall + 0.105, 1.55, 0.39, liftSign.texture);
  sign(interior, liftU, 2.20, fiveLiftCabin.near + 0.105, 0.81, 0.21, liftSign.texture);
  const directions = canvasTexture(768, 128);
  directions.g.fillStyle = "#244657";
  directions.g.fillRect(0, 0, 768, 128);
  directions.g.font = `700 47px ${font}`;
  directions.g.fillStyle = "#f6e9cf";
  directions.g.textAlign = "center";
  directions.g.fillText("宿舍走廊     电梯 →", 384, 79);
  sign(first, 0, 2.47, frontWall - 0.3, 2.68, 0.45, directions.texture, Math.PI);

  addBoxes(interior, solid);
  addBoxes(first, firstParts);
  addBoxes(upper, upperParts);
  addBoxes(root, exterior, true);
  addBoxes(root, stairParts);
  for (let level = 1; level <= fiveFloorCount; level++) {
    const group = new T.Group();
    addBoxes(group, balconyInteriors[level]);
    root.add(group);
    balconyInteriors[level] = group;
  }
  const glow = new T.InstancedMesh(boxGeometry, new T.MeshBasicMaterial({ color: "#fff2dc" }), alight.length);
  const form = new T.Object3D();
  alight.forEach(([x, y, z, w, h, d], i) => {
    form.position.set(x, y, z);
    form.scale.set(w, h, d);
    form.updateMatrix();
    glow.setMatrixAt(i, form.matrix);
  });
  interior.add(glow);
  const glazing = new T.MeshLambertMaterial({
    color: "#9dbed0", transparent: true, opacity: 0.32, depthWrite: false,
  });
  for (const [u, y, v, w, h, d] of glass) {
    const mesh = new T.Mesh(boxGeometry, glazing);
    mesh.position.set(u, y, v);
    mesh.scale.set(w, h, d);
    interior.add(mesh);
  }
  const lights = Array.from({ length: 3 }, () => new T.PointLight("#ffedda", 5, 5.3, 2));
  interior.add(...lights);

  let shown = 0;
  function show(level, x = fiveX, z = fiveZ) {
    if (shown !== level) {
      shown = level;
      interior.position.y = fiveResidenceHeight(level);
      first.visible = level === 1;
      upper.visible = !first.visible;
      for (let f = 1; f <= fiveFloorCount; f++) balconyInteriors[f].visible = f !== level;
      const { g, texture } = roomNumbers;
      g.fillStyle = "#244456";
      g.fillRect(0, 0, signCols * 200, signRows * 80);
      g.fillStyle = "#f9edcc";
      g.font = "700 48px sans-serif";
      g.textAlign = "center";
      fiveRooms.forEach((r, i) => g.fillText(level * 100 + r.number,
        (i % signCols) * 200 + 100, Math.floor(i / signCols) * 80 + 57));
      texture.needsUpdate = true;
      const lift = liftSign.g;
      lift.fillStyle = "#243d53";
      lift.fillRect(0, 0, 512, 128);
      lift.fillStyle = "#eaf4d8";
      lift.font = `700 59px ${font}`;
      lift.textAlign = "center";
      lift.fillText(`电梯  ·  ${level}F`, 256, 84);
      liftSign.texture.needsUpdate = true;
    }
    const [u, v] = fiveLocal(x, z);
    const room = fiveRoomAt(u, v);
    const facility = fiveFacilities.find(({ area }) =>
      u >= area.left && u <= area.right && v >= area.near && v <= area.far);
    lights[0].position.set(
      room ? room.center : u, 1.98, room ? (room.near + room.far) / 2
        : facility || u > washPassage.left ? v : Math.max(1.6, Math.min(fiveCorridorCenter, v)),
    );
    lights[1].position.set(u - 3.8, 2.02, fiveCorridorCenter);
    lights[2].position.set(u + 3.8, 2.02, fiveCorridorCenter);
  }
  show(1);
  return { show };
}

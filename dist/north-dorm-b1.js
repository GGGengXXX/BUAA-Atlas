// Public areas of the south building of Beihang's north dormitory complex.
// Local u points east, v points south, exactly as in north-plaza.js.
// Beihang's construction record (images 44–47, retained bricks and two lights):
// https://m.thepaper.cn/newsDetail_forward_2567683
// Beihang's 2022 retrospective, images 35–38: finished B1 facade, sill,
// plaque, white banded piers, metal door and original lanterns. Image 39
// in that article is a SEPARATE reproduction in the university museum.
// https://www.sohu.com/a/594056870_434501
// https://p0.itc.cn/images03/20221020/7ee8a270ce2d4b7199fe6662de6f01e1.jpeg
// https://p7.itc.cn/images03/20221020/51a7f3e0044c44fa859bb87889b09bee.jpeg
// Corridor dimensions, facade scale, exhibit layout, laundry window and
// appliance arrangement are reconstructed for walking, not surveyed. Exhibit
// illustrations below are original diagrams, not archival photographs.
import * as T from "./vendor/three.module.min.js";

const floorY = -3.85,
  ceiling = 3.19;
const walls = 0xd9d8cb,
  base = 0x938c80,
  white = 0xe8e5da;
const frames = 0x888e8c,
  dark = 0x393e3a,
  metal = 0xb0b3af;

function stoneFinish() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 192;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#f5f5f2";
  ctx.fillRect(0, 0, 192, 192);
  let state = 3237;
  const sample = () =>
    ((state = (Math.imul(state, 1664525) + 1013904223) | 0) >>> 0) / 4294967296;
  for (let i = 0; i < 5600; i++) {
    const tone = Math.floor(155 + sample() * 95);
    ctx.fillStyle =
      "rgba(" +
      tone +
      "," +
      tone +
      "," +
      (tone - 3) +
      "," +
      (0.12 + sample() * 0.34) +
      ")";
    const w = 0.4 + sample() * 1.7;
    ctx.fillRect(sample() * 192, sample() * 192, w, 0.6 + w * sample());
  }
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

function lettering() {
  const canvas = document.createElement("canvas");
  canvas.width = 1536;
  canvas.height = 1024;
  const ctx = canvas.getContext("2d");
  const font = '"Microsoft YaHei","Noto Sans CJK SC",sans-serif';
  function field(x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  }
  function type(text, x, y, size, color, align = "left", family = font) {
    ctx.fillStyle = color;
    ctx.font = "600 " + size + "px " + family;
    ctx.textAlign = align;
    ctx.fillText(text, x, y);
  }
  // Metal plaque built into the transom of the memorial vestibule.
  field(0, 0, 1024, 165, "#746c60");
  const sheen = ctx.createLinearGradient(0, 0, 0, 165);
  sheen.addColorStop(0, "#615c54");
  sheen.addColorStop(0.56, "#979184");
  sheen.addColorStop(1, "#666158");
  field(8, 8, 1008, 149, sheen);
  type(
    "北航十三女生公寓",
    514,
    116,
    85,
    "#514522",
    "center",
    '"KaiTi","STKaiti",serif',
  );
  type(
    "北航十三女生公寓",
    511,
    112,
    85,
    "#d8b56a",
    "center",
    '"KaiTi","STKaiti",serif',
  );

  // Documentary captions and a new line elevation based on the 1957 block.
  for (let i = 0; i < 3; i++) {
    const x = i * 512,
      y = 250;
    field(x, y, 510, 478, "#dddbca");
    field(x + 14, y + 14, 482, 450, "#f0eddf");
    type(
      ["旧楼初建", "六十载青砖", "重返十三楼"][i],
      x + 40,
      y + 80,
      39,
      "#393f37",
    );
    type(["1957", "2016", "2019"][i], x + 39, y + 138, 38, "#855c40");
    const top = y + 182;
    field(x + 40, top, 427, 160, "#c7c8b8");
    ctx.save();
    ctx.beginPath();
    ctx.rect(x + 40, top, 427, 160);
    ctx.clip();
    if (i === 1) {
      for (let row = 0; row < 7; row++)
        for (let col = -1; col < 12; col++) {
          const tone = ["#858676", "#919181", "#838276", "#a39c87", "#949485"][
            (col + 14 + row * 2) % 5
          ];
          field(
            x + 40 + col * 46 + (row % 2) * 23,
            top + row * 24,
            43,
            21,
            tone,
          );
        }
    } else {
      const ox = x + 57,
        oy = top + 139;
      field(ox, oy - 100, 390, 100, "#a5a694");
      field(ox - 5, oy - 103, 400, 6, "#666e62");
      for (let row = 0; row < 3; row++)
        for (let col = 0; col < 14; col++) {
          const px = ox + 6 + col * 27.5,
            py = oy - 91 + row * 29;
          field(px, py, 14, 19, "#e4e0d0");
          field(px + 2, py + 2, 10, 14, "#727d73");
          field(px + 6, py + 2, 1, 15, "#c7c4b4");
        }
      field(ox + 148, oy - 52, 96, 52, "#d8d4c3");
      field(ox + 144, oy - 57, 104, 7, "#667266");
      field(ox + 178, oy - 38, 35, 38, "#717668");
    }
    ctx.restore();
    type(
      [
        "原十三号学生公寓始建。",
        "北区改造时保存了旧楼用砖。",
        "老门柱上的两盏灯重新亮起。",
      ][i],
      x + 39,
      y + 393,
      23,
      "#53594e",
    );
  }
  field(1032, 0, 480, 160, "#456361");
  type("自助洗衣房", 1272, 105, 65, "#f4f1df", "center");
  field(0, 770, 750, 180, "#eeeddf");
  type("原十三号公寓楼纪念门斗", 30, 840, 46, "#534c42");
  type("旧楼用砖与门灯在此保存", 32, 906, 32, "#767267");
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

export function addDormBasement(group) {
  const room = new T.Group();
  room.name = "学十三公寓 · 地下一层公共空间";
  room.position.y = floorY;
  group.add(room);
  // Bake interior illumination into the batches: daylight at the court portal,
  // warm pools at the former entrance, then cool ceiling lights in the laundry.
  // No scene-wide light slots or shadow maps are needed for a below-grade room.
  const batches = new Map(),
    obj = new T.Object3D(),
    tint = new T.Color();
  const block = new T.BoxGeometry(1, 1, 1);
  const tube = new T.CylinderGeometry(1, 1, 1, 24);
  const hoop = new T.TorusGeometry(1, 0.126, 8, 32);
  const hex = (top, bottom) => new T.CylinderGeometry(top, bottom, 1, 6);
  const lanternGlass = hex(0.83, 0.57),
    cap = hex(0.1, 1),
    cup = hex(0.95, 0.2);
  const ball = new T.SphereGeometry(1, 10, 6);
  const opaque = new T.MeshBasicMaterial({ color: 0xffffff });
  const stone = new T.MeshBasicMaterial({
    color: 0xffffff,
    map: stoneFinish(),
    vertexColors: true,
  });
  const luminous = new T.MeshBasicMaterial({
    color: 0xffffff,
    toneMapped: false,
  });
  const glass = new T.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.16,
    depthWrite: false,
  });
  const facetShade = (g) => {
    if (g.getAttribute("color")) return;
    const colors = [],
      normals = g.getAttribute("normal");
    for (let i = 0; i < normals.count; i++) {
      const nx = normals.getX(i),
        ny = normals.getY(i),
        nz = normals.getZ(i);
      const f = 0.78 + 0.105 * ny + 0.07 * nx - 0.045 * nz;
      colors.push(f, f, f);
    }
    g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  };
  opaque.vertexColors = true;
  function part(
    geometry,
    material,
    x,
    y,
    z,
    sx,
    sy,
    sz,
    color,
    rx = 0,
    ry = 0,
    rz = 0,
  ) {
    if (!batches.has(material)) batches.set(material, new Map());
    const list = batches.get(material);
    if (!list.has(geometry)) list.set(geometry, []);
    obj.position.set(x, y, z);
    obj.rotation.set(rx, ry, rz);
    obj.scale.set(sx, sy, sz);
    obj.updateMatrix();
    tint.set(color);
    if (material === opaque || material === stone) {
      facetShade(geometry);
      const edgeDistance = Math.min(Math.abs(z - 60), Math.abs(z - 66));
      const wash =
        0.95 +
        0.12 *
          Math.exp(-Math.pow((x - 28) / 4, 2) - Math.pow((z - 57) / 6, 2)) +
        0.08 * Math.min(edgeDistance, 2) -
        0.045 *
          Math.cos((x - 15) * 1.61) *
          Math.exp(-Math.pow((z - 63) / 3, 2));
      tint.multiplyScalar(wash);
    }
    list.get(geometry).push([obj.matrix.clone(), tint.clone()]);
  }
  const box = (x, y, z, w, h, d, c, mat = opaque) =>
    part(block, mat, x, y, z, w, h, d, c);
  const cyl = (x, y, z, r, h, c, rx = 0) =>
    part(tube, opaque, x, y, z, r, h, r, c, rx);
  const strip = (x, y, z, w, h, d) => box(x, y, z, w, h, d, 0xf1eeda, luminous);
  const colorTile = [
    0xbdb9ad, 0xc1bdaf, 0xc2bfb3, 0xbebbae, 0xc5c1b5, 0xc4bfb1,
  ];
  function floorAndCeiling(a, b, c, d, step, laundry = false) {
    box((a + b) / 2, -0.067, (c + d) / 2, b - a, 0.122, d - c, 0x938e83);
    const nx = Math.ceil((b - a) / step),
      nz = Math.ceil((d - c) / step);
    const w = (b - a) / nx,
      h = (d - c) / nz;
    for (let i = 0; i < nx; i++)
      for (let j = 0; j < nz; j++)
        box(
          a + (i + 0.5) * w,
          -0.009,
          c + (j + 0.5) * h,
          w - 0.007,
          0.018,
          h - 0.007,
          laundry
            ? [0xb9bfbc, 0xbcc2bd, 0xb6bdb8][(i + 2 * j) % 3]
            : colorTile[(i * 31 + j * 11 + i * j) % colorTile.length],
          stone,
        );
    box((a + b) / 2, ceiling + 0.046, (c + d) / 2, b - a, 0.1, d - c, 0x8d918a);
    const gx = Math.ceil((b - a) / 1.19),
      gz = Math.ceil((d - c) / 1.19);
    for (let i = 0; i < gx; i++)
      for (let j = 0; j < gz; j++) {
        const w = (b - a) / gx,
          h = (d - c) / gz;
        box(
          a + (i + 0.5) * w,
          ceiling,
          c + (j + 0.5) * h,
          w - 0.012,
          0.025,
          h - 0.012,
          laundry ? 0xe8e8dc : 0xd9dcd2,
        );
      }
  }
  function wallX(a, b, v, side, low = 0, high = ceiling) {
    const z = v + side * 0.084;
    box(
      (a + b) / 2,
      (low + high) / 2,
      z,
      b - a + 0.006,
      high - low,
      0.166,
      walls,
    );
    if (low === 0)
      box((a + b) / 2, 0.071, v + side * 0.004, b - a, 0.142, 0.023, base);
  }
  function wallZ(u, a, b, side) {
    box(
      u + side * 0.084,
      ceiling / 2,
      (a + b) / 2,
      0.166,
      ceiling,
      b - a + 0.006,
      walls,
    );
    box(u + side * 0.004, 0.071, (a + b) / 2, 0.023, 0.142, b - a, base);
  }
  floorAndCeiling(26, 30, 55.1, 60, 0.75);
  floorAndCeiling(12, 43, 60, 66, 0.8);
  floorAndCeiling(36, 43, 66, 72, 0.5, true);
  wallZ(26, 55.1, 60, -1);
  wallZ(30, 55.1, 60, 1);
  wallX(12, 26, 60, -1);
  wallX(30, 43, 60, -1);
  wallZ(12, 60, 66, -1);
  wallZ(43, 60, 66, 1);
  wallX(12, 36.27, 66, 1);
  wallX(37.86, 38.1, 66, 1);
  wallX(40.4, 40.68, 66, 1);
  wallX(42.6, 43, 66, 1);
  wallX(38.1, 40.4, 66, 1, 2.39);
  wallZ(36, 66, 72, -1);
  wallZ(43, 66, 72, 1);
  wallX(36, 43, 72, 1);
  // A real opening for the door; the adjacent windows have low sills.
  for (const [a, b] of [
    [36.27, 37.86],
    [40.68, 42.6],
  ]) {
    wallX(a, b, 66, 1, 0, 0.8);
    wallX(a, b, 66, 1, 2.36);
    for (const x of [a + 0.035, b - 0.035, (a + b) / 2])
      box(x, 1.58, 66.07, 0.052, 1.58, 0.097, frames);
    for (const y of [0.82, 1.96, 2.335])
      box((a + b) / 2, y, 66.07, b - a, 0.055, 0.1, frames);
    box((a + b) / 2, 1.58, 66.075, b - a - 0.075, 1.45, 0.012, 0x95c4c5, glass);
    box((a + b) / 2, 0.795, 66.035, b - a + 0.08, 0.065, 0.29, 0x9d9e92);
  }
  for (const x of [38.13, 40.37])
    box(x, 1.19, 66.06, 0.065, 2.38, 0.14, frames);
  box(39.25, 2.36, 66.06, 2.3, 0.065, 0.14, frames);
  // Rub rails at shoulder level and wall fixtures give approaching visitors
  // a sense of scale; keep the ends clear of both corridors.
  for (const [a, b, z] of [
    [12.2, 25.7, 60.035],
    [30.3, 42.8, 60.035],
    [17.4, 35.8, 65.97],
  ]) {
    box((a + b) / 2, 0.92, z, b - a, 0.09, 0.046, 0xb8b6a6);
    box(
      (a + b) / 2,
      0.95,
      z + (z < 63 ? 0.026 : -0.026),
      b - a,
      0.013,
      0.008,
      0xcbcabe,
    );
  }
  for (const u of [14.8, 18.7, 22.6, 26.5, 30.4, 34.3, 38.2, 42.0]) {
    for (const v of [61.4, 64.6]) {
      box(u, ceiling - 0.025, v, 0.98, 0.04, 0.3, 0xa9afa8);
      strip(u, ceiling - 0.052, v, 0.91, 0.013, 0.235);
    }
  }
  for (const [x, z] of [
    [28, 57.4],
    [37.8, 67.7],
    [41.1, 67.7],
    [37.8, 70.4],
    [41.1, 70.4],
  ]) {
    box(x, ceiling - 0.026, z, 0.6, 0.048, 0.6, 0xaeb4ac);
    strip(x, ceiling - 0.057, z, 0.54, 0.018, 0.54);
  }

  // The east face is the memorial facade. Four white piers divide its three
  // bays. Leave an uninterrupted opening through the middle to the west bay.
  const face = 14.36;
  const brickPalette = [
    0x88877a, 0x797a71, 0x9b9789, 0x817f72, 0x999483, 0x72766e, 0x898777,
    0x989283,
  ];
  function bricks(z0, z1, bottom, top) {
    const width = z1 - z0,
      height = top - bottom;
    box(
      face - 0.144,
      (bottom + top) / 2,
      (z0 + z1) / 2,
      0.28,
      height,
      width,
      0x575a52,
    );
    const rows = Math.max(1, Math.round(height / 0.079));
    const dy = height / rows;
    for (let j = 0; j < rows; j++) {
      const pitch = 0.239,
        start = z0 - ((j % 2) * pitch) / 2;
      for (let i = 0; start + i * pitch < z1 - 0.003; i++) {
        const a = Math.max(z0, start + i * pitch),
          b = Math.min(z1, start + (i + 1) * pitch);
        if (b - a < 0.018) continue;
        const key = i * 29 + j * 17 + i * j;
        box(
          face + 0.008 + (key % 3) * 0.001,
          bottom + (j + 0.5) * dy,
          (a + b) / 2,
          0.022,
          dy - 0.009,
          b - a - 0.009,
          brickPalette[key % brickPalette.length],
        );
      }
    }
  }
  // Actual finished hall uses one metal cross frame per side window, a
  // soldier-course sill and an aluminum entrance. Its open leaves are folded
  // in the depth of the frame so the passage stays traversable.
  for (const [a, b] of [
    [60.38, 62.09],
    [63.91, 65.62],
  ]) {
    const l = a + 0.27,
      r = b - 0.27;
    bricks(a, l, 0, 2.4);
    bricks(r, b, 0, 2.4);
    bricks(l, r, 0, 0.8);
    box(face + 0.042, 0.835, (l + r) / 2, 0.31, 0.14, r - l + 0.095, 0x6d7065);
    const count = Math.round((r - l) / 0.085);
    for (let i = 0; i < count; i++)
      box(
        face + 0.055,
        0.842,
        l + ((i + 0.5) * (r - l)) / count,
        0.32,
        0.135,
        (r - l) / count - 0.009,
        brickPalette[(i * 5) % 8],
      );
    for (const z of [l + 0.024, (l + r) / 2, r - 0.024])
      box(face - 0.042, 1.64, z, 0.075, 1.52, 0.045, frames);
    for (const y of [0.91, 1.92, 2.375])
      box(face - 0.042, y, (l + r) / 2, 0.075, 0.047, r - l, frames);
    box(
      face - 0.065,
      1.64,
      (l + r) / 2,
      0.012,
      1.43,
      r - l - 0.08,
      0x9cb4b2,
      glass,
    );
  }
  for (const z of [60.35, 62.06, 63.94, 65.65]) {
    box(face + 0.036, 1.2, z, 0.4, 2.4, 0.247, 0x6b6960);
    for (let k = 0; k < 6; k++)
      box(face + 0.043, (k + 0.5) * 0.4, z, 0.397, 0.388, 0.258, white);
    box(face + 0.064, 0.077, z, 0.45, 0.154, 0.292, base);
  }
  box(face - 0.035, 2.475, 63, 0.62, 0.18, 5.65, white);
  box(face - 0.035, 2.704, 63, 0.39, 0.32, 5.51, 0xa6a49a);
  for (const z of [60.38, 61.75, 64.25, 65.62])
    box(face + 0.07, 2.7, z, 0.2, 0.35, 0.105, white);
  box(face + 0.012, 2.907, 63, 0.53, 0.085, 5.63, white);
  box(face + 0.019, 2.997, 63, 0.55, 0.085, 2.63, white);
  box(face - 0.105, 2.208, 63, 0.074, 0.067, 1.59, frames);
  for (const z of [62.2, 63.8]) {
    box(face - 0.1, 1.13, z, 0.08, 2.24, 0.062, frames);
    box(face - 0.47, 1.09, z, 0.7, 2.13, 0.039, 0x9cbfc0, glass);
    for (const x of [face - 0.15, face - 0.81])
      box(x, 1.09, z, 0.043, 2.15, 0.052, frames);
    for (const y of [0.08, 0.86, 2.13])
      box(face - 0.47, y, z, 0.7, 0.064, 0.055, frames);
  }
  const warm = 0xfadd97;
  for (const z of [62.06, 63.94]) {
    box(face + 0.264, 1.79, z, 0.061, 0.239, 0.116, dark);
    box(face + 0.36, 1.74, z, 0.2, 0.041, 0.057, dark);
    part(cup, opaque, face + 0.452, 1.83, z, 0.105, 0.139, 0.105, dark);
    part(
      lanternGlass,
      luminous,
      face + 0.452,
      2.03,
      z,
      0.126,
      0.292,
      0.126,
      warm,
    );
    part(cap, opaque, face + 0.452, 2.235, z, 0.144, 0.122, 0.144, dark);
    part(ball, opaque, face + 0.452, 2.311, z, 0.022, 0.042, 0.022, dark);
    for (let k = 0; k < 6; k++) {
      const a = (k * Math.PI) / 3;
      const lower = new T.Vector3(
        face + 0.452 + 0.07 * Math.sin(a),
        1.886,
        z + 0.07 * Math.cos(a),
      );
      const upper = new T.Vector3(
        face + 0.452 + 0.103 * Math.sin(a),
        2.175,
        z + 0.103 * Math.cos(a),
      );
      const mid = lower.clone().lerp(upper, 0.5),
        v = upper.clone().sub(lower);
      const q = new T.Quaternion().setFromUnitVectors(
        new T.Vector3(0, 1, 0),
        v.clone().normalize(),
      );
      const e = new T.Euler().setFromQuaternion(q);
      part(
        block,
        opaque,
        mid.x,
        mid.y,
        mid.z,
        0.012,
        v.length(),
        0.012,
        dark,
        e.x,
        e.y,
        e.z,
      );
    }
  }

  // Front-loading machines on a plinth, facing north toward the door/window.
  for (let i = 0; i < 12; i++)
    for (let j = 0; j < 5; j++) {
      const tw = 7 / 12;
      box(
        36 + (i + 0.5) * tw,
        (j + 0.5) * 0.31,
        71.987,
        tw - 0.008,
        0.305,
        0.022,
        [0xd2d8d1, 0xd7dcd5, 0xd5dad3][(i * 7 + j) % 3],
      );
    }
  box(39.5, 1.56, 71.97, 7, 0.032, 0.034, 0x99a8a1);
  box(39.54, 0.085, 71.3, 5.97, 0.17, 1.17, 0x9b9c91);
  for (const [i, x] of [37.24, 38.39, 39.54, 40.69, 41.84].entries()) {
    const z = 71.32,
      front = z - 0.42;
    box(x, 0.7, z, 0.93, 1.08, 0.83, 0xe2e1d7);
    box(x, 0.72, front, 0.88, 0.99, 0.045, 0xdadcd3);
    box(x, 1.105, front - 0.028, 0.837, 0.16, 0.035, 0xbac1bb);
    box(x - 0.235, 1.11, front - 0.048, 0.238, 0.072, 0.013, 0xf2f1e7);
    box(x + 0.126, 1.115, front - 0.051, 0.145, 0.055, 0.011, 0x354540);
    box(
      x + 0.117,
      1.117,
      front - 0.058,
      0.074,
      0.017,
      0.004,
      0x8fd9bf,
      luminous,
    );
    cyl(x - 0.004, 1.11, front - 0.066, 0.055, 0.043, metal, Math.PI / 2);
    cyl(x, 0.687, front - 0.041, 0.308, 0.052, 0x656c69, Math.PI / 2);
    part(hoop, opaque, x, 0.687, front - 0.075, 0.254, 0.254, 0.254, 0xb9c2c0);
    cyl(x, 0.687, front - 0.077, 0.222, 0.018, 0x455352, Math.PI / 2);
    cyl(
      x,
      0.651,
      front - 0.093,
      0.145,
      0.014,
      i % 2 ? 0x647370 : 0x697672,
      Math.PI / 2,
    );
    for (let j = 0; j < 9; j++) {
      const a = (j * 2 * Math.PI) / 9;
      cyl(
        x + 0.1 * Math.cos(a),
        0.651 + 0.1 * Math.sin(a),
        front - 0.104,
        0.011,
        0.005,
        0x374843,
        Math.PI / 2,
      );
    }
    box(x + 0.245, 0.686, front - 0.098, 0.045, 0.104, 0.043, 0x8d9691);
    box(x, 0.241, front - 0.03, 0.77, 0.036, 0.016, 0xa8afa7);
  }
  for (const x of [36.95, 41.89]) {
    box(x, 1.03, 69.5, 0.61, 0.07, 1.5, 0xc3c0af);
    for (const dx of [-0.23, 0.23])
      for (const dz of [-0.64, 0.64])
        box(x + dx, 0.5, 69.5 + dz, 0.043, 0.99, 0.045, frames);
  }

  // A single atlas is shared by the door sign, window lettering, caption
  // and the three illustrated public-history panels.
  const pos = [],
    uv = [],
    index = [];
  function sign(x, y, z, w, h, yaw, x0, y0, x1, y1) {
    const dx = (Math.cos(yaw) * w) / 2,
      dz = (-Math.sin(yaw) * w) / 2,
      b = pos.length / 3;
    pos.push(
      x - dx,
      y - h / 2,
      z - dz,
      x + dx,
      y - h / 2,
      z + dz,
      x + dx,
      y + h / 2,
      z + dz,
      x - dx,
      y + h / 2,
      z - dz,
    );
    uv.push(
      x0 / 1536,
      1 - y1 / 1024,
      x1 / 1536,
      1 - y1 / 1024,
      x1 / 1536,
      1 - y0 / 1024,
      x0 / 1536,
      1 - y0 / 1024,
    );
    index.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
  sign(face + 0.175, 2.725, 63, 2.39, 0.345, Math.PI / 2, 2, 2, 1022, 162);
  sign(39.25, 2.66, 65.985, 1.27, 0.35, Math.PI, 1033, 1, 1510, 159);
  sign(16.07, 1.61, 60.041, 1.23, 0.29, 0, 2, 771, 749, 949);
  for (let i = 0; i < 3; i++) {
    const x = 18.82 + i * 2.18;
    box(x, 1.64, 60.052, 1.62, 1.45, 0.074, 0x6f7064);
    sign(x, 1.64, 60.092, 1.58, 1.41, 0, i * 512 + 2, 252, i * 512 + 507, 726);
  }
  const signs = new T.BufferGeometry();
  signs.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  signs.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  signs.setIndex(index);
  const labels = new T.Mesh(
    signs,
    new T.MeshBasicMaterial({ map: lettering(), toneMapped: false }),
  );
  labels.name = "门匾、展陈及洗衣房标识";
  room.add(labels);
  for (const [material, set] of batches)
    for (const [geometry, items] of set) {
      const mesh = new T.InstancedMesh(geometry, material, items.length);
      items.forEach(([matrix, color], i) => {
        mesh.setMatrixAt(i, matrix);
        mesh.setColorAt(i, color);
      });
      mesh.computeBoundingSphere();
      room.add(mesh);
    }
  // Feathered contact shade under the old masonry and the laundry fittings.
  // These are painted into one static floor mesh, parallel to the floor.
  const shadowCanvas = document.createElement("canvas");
  shadowCanvas.width = shadowCanvas.height = 64;
  const sc = shadowCanvas.getContext("2d"),
    grad = sc.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, "rgba(59,52,42,.30)");
  grad.addColorStop(0.52, "rgba(59,52,42,.18)");
  grad.addColorStop(1, "rgba(59,52,42,0)");
  sc.fillStyle = grad;
  sc.fillRect(0, 0, 64, 64);
  const shadowMap = new T.CanvasTexture(shadowCanvas);
  shadowMap.colorSpace = T.SRGBColorSpace;
  const shadowMesh = new T.InstancedMesh(
    new T.PlaneGeometry(1, 1),
    new T.MeshBasicMaterial({
      map: shadowMap,
      transparent: true,
      depthWrite: false,
      toneMapped: false,
    }),
    7,
  );
  [
    [14.38, 61.08, 1.5, 2.7],
    [14.38, 64.92, 1.5, 2.7],
    [39.54, 71.2, 7.2, 2],
    [36.95, 69.5, 1.34, 2.2],
    [41.89, 69.5, 1.34, 2.2],
    [16.15, 60.12, 7.7, 0.55],
    [21.6, 60.13, 6.5, 0.52],
  ].forEach(([x, z, w, d], i) => {
    obj.rotation.set(-Math.PI / 2, 0, 0);
    obj.position.set(x, 0.004, z);
    obj.scale.set(w, d, 1);
    obj.updateMatrix();
    shadowMesh.setMatrixAt(i, obj.matrix);
  });
  shadowMesh.computeBoundingSphere();
  room.add(shadowMesh);
  return room;
}

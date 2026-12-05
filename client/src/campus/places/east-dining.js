import * as T from "three";
import { buildings } from "../data/geography.js";

// 北航餐饮指南实拍烘焙坊南立面，招牌上方可见竖瓷砖、宽窄窗及管线：
// https://www.buaa.edu.cn/info/1065/1756.htm
// 迎新照片中的通高银框窗与蓝玻璃门斗按靠北入口推定为东立面：
// https://www.sohu.com/a/337933978_773872
// 窗格尺寸由实拍估算，入口和外墙轮廓沿用 OSM way 190427995。
const hall = buildings.find((b) => b.id === "190427995");
const [nw, sw, se, ne] = hall.points;
const faces = [
  { key: "south", a: sw, b: se, entrance: 38.57, bays: 10 },
  { key: "east", a: se, b: ne, entrance: 20.8, bays: 6 },
  { key: "north", a: ne, b: nw, entrance: 16.2, bays: 10 },
  { key: "west", a: nw, b: sw, bays: 6 },
];
const berry = "#876553";
// 烘焙坊雨篷上方从西至东为宽窗、窄窗、宽窗。
const bakeryUpperWindows = [
  { x: 3.43, w: 2.64 },
  { x: 6.76, w: 1.02 },
  { x: 11.0, w: 2.62 },
];

function texture(canvas) {
  const t = new T.CanvasTexture(canvas);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

function seedRandom(seed) {
  return () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
}

function bakeWall(face, length, height, paneList) {
  const canvas = document.createElement("canvas");
  // Power-of-two widths keep the very fine ceramic bond stable across mip levels.
  canvas.width = length > 30 ? 2048 : 1024;
  canvas.height = 768;
  const c = canvas.getContext("2d");
  c.scale(canvas.width / length, canvas.height / height);
  const random = seedRandom(139 + face.bays);
  const rect = (x, y, w, h, color) => {
    c.fillStyle = color;
    c.fillRect(x, height - y - h, w, h);
  };
  rect(0, 0, length, height, "#bcbab0");
  // The photograph resolves upright, narrow white tiles with dark fine joints.
  for (let x = 0; x < length; x += 0.123)
    for (let y = 0; y < height; y += 0.29) {
      const v = Math.floor(random() * 13);
      rect(
        x + 0.008,
        y + 0.009,
        0.115,
        0.28,
        `rgb(${205 + v},${204 + v},${196 + v})`,
      );
    }
  for (let x = 0; x < length; x += 2.6) rect(x, 0, 0.017, height, "#a6a499");
  // Soft weathering beneath sills, drawn once into the material.
  for (let i = 0; i < 460; i++)
    rect(
      random() * length,
      random() * height,
      0.014 + random() * 0.022,
      0.12 + random() * 0.92,
      "rgba(122,115,102,.10)",
    );

  for (const p of paneList) {
    const x = p.x - p.w / 2,
      y = p.y,
      w = p.w,
      h = p.h;
    rect(x - 0.1, y - 0.11, w + 0.2, h + 0.22, "#b2b0a6");
    rect(x - 0.045, y - 0.037, w + 0.09, h + 0.08, "#545a58");
    const glass = c.createLinearGradient(0, height - y - h, 0, height - y);
    glass.addColorStop(0, p.door ? "#455a5e" : p.grid ? "#849bb6" : "#8596a2");
    glass.addColorStop(0.47, p.door ? "#71827e" : p.grid ? "#688097" : "#aeb8bd");
    glass.addColorStop(1, p.door ? "#505648" : p.grid ? "#344451" : "#7a817a");
    rect(x, y, w, h, glass);
    if (p.grid) {
      // 东窗的竖框较细，紧密的横框把通高反光分成许多窄玻璃格。
      const rowHeight = h / 12;
      for (let row = 0; row < 12; row++) {
        const z = y + row * rowHeight;
        rect(x, z, w, rowHeight, row % 3 === 1 ? "rgba(17,30,54,.23)" : "rgba(204,218,232,.11)");
        rect(x, z, w, 0.048, "#a9b4bb");
        rect(x, z + 0.046, w, 0.027, "#56626d");
      }
      for (let col = 0; col <= 3; col++)
        rect(x + w * col / 3 - 0.018, y, 0.049, h, "#aeb6b7");
      continue;
    }
    c.save();
    c.beginPath();
    c.rect(x, height - y - h, w, h);
    c.clip();
    // The bright upper-storey panes reflect mostly sky. The ground-floor panes
    // pick up the shaded treeline opposite; each elevation uses a continuous skyline.
    const curtain =
      p.y > 5 && (Math.floor(p.x * 2) + Math.round(p.y)) % 4 !== 2;
    if (curtain) {
      rect(x, y, w, h * 0.72, "rgba(220,222,221,.76)");
    } else {
      for (let k = 0; k < 175; k++) {
        const px = random(),
          skyline = 0.13 + 0.09 * Math.sin((x + px * w) * 1.4);
        const py = random() * skyline;
        rect(
          x + px * w,
          y + py * h,
          w * (0.008 + random() * 0.019),
          h * (0.009 + random() * 0.022),
          k % 5 ? "rgba(59,71,55,.24)" : "rgba(113,120,97,.26)",
        );
      }
    }
    for (let k = 0; k < 3; k++)
      rect(
        x + w * (0.12 + k * 0.31),
        y + h * 0.84,
        w * 0.18,
        0.013,
        "rgba(237,233,211,.48)",
      );
    if (!p.door && (p.x * 0.83 + p.y) % 3 < 1.6) {
      const shade = h * (0.18 + random() * 0.47);
      rect(x, y + h - shade, w, shade, "rgba(207,202,187,.62)");
      for (let k = 0; k < shade; k += 0.047)
        rect(x, y + h - k, w, 0.009, "rgba(99,103,95,.16)");
    }
    if (p.door) {
      for (const v of [0.43, 0.57])
        rect(x + v * w, y + 0.78, 0.035, 0.54, "#dedbd1");
      rect(x, y + 0.92, w, 0.041, "rgba(215,219,211,.65)");
    }
    c.restore();
    const cols = p.door ? 2 : Math.max(2, Math.round(w / 0.89));
    for (let i = 0; i <= cols; i++) {
      const x0 = x + (i * w) / cols;
      rect(x0 - 0.022, y, 0.046, h, "#d2d4cf");
      rect(x0 + 0.022, y, 0.016, h, "#717974");
    }
    rect(x, y + h * (p.door ? 0.8 : 0.7), w, 0.065, "#d2d5ce");
    rect(x, y + 0.012, w, 0.045, "#d5d6ce");
    rect(x, y + h - 0.048, w, 0.048, "#d5d6ce");
  }
  // This is an actual cutaway. The separately modelled bakery occupies the interior.
  if (face.key === "south") c.clearRect(0, height - 4.7, 14.8, 4.8);
  if (face.key === "west") c.clearRect(length - 2.04, height - 4.7, 2.1, 4.8);
  return texture(canvas);
}

function pathTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 256;
  const c = canvas.getContext("2d"),
    data = c.createImageData(256, 256),
    rng = seedRandom(18213);
  for (let i = 0; i < data.data.length; i += 4) {
    const n = rng() * 28 + (rng() > 0.97 ? 11 : 0);
    data.data[i] = 110 + n;
    data.data[i + 1] = 110 + n;
    data.data[i + 2] = 104 + n;
    data.data[i + 3] = 255;
  }
  c.putImageData(data, 0, 0);
  const t = texture(canvas);
  t.wrapS = t.wrapT = T.RepeatWrapping;
  return t;
}

function directory() {
  const cvs = document.createElement("canvas");
  cvs.width = 256;
  cvs.height = 384;
  const c = cvs.getContext("2d");
  c.fillStyle = "#e2dfd4";
  c.fillRect(0, 0, 256, 384);
  c.fillStyle = "#4d625c";
  c.fillRect(0, 0, 256, 64);
  c.font = '600 30px "Microsoft YaHei",sans-serif';
  c.fillStyle = "#fff";
  c.fillText("东区食堂", 19, 44);
  for (const [i, v] of [
    "3F  航味餐厅",
    "2F  教工食堂",
    "1F  学二食堂",
  ].entries()) {
    c.fillStyle = "#555f59";
    c.font = '23px "Microsoft YaHei",sans-serif';
    c.fillText(v, 19, 119 + i * 86);
    c.fillStyle = "#b4b5a8";
    c.fillRect(18, 146 + i * 86, 218, 1);
  }
  return texture(cvs);
}

export function addEastDining(scene) {
  const group = new T.Group();
  group.name = "东区食堂 · 学二食堂楼";
  scene.add(group);
  const boxItems = [],
    roofFans = [],
    apron = { p: [], uv: [] };
  const obj = new T.Object3D();
  function frame(face) {
    const [ax, az] = face.a,
      dx = face.b[0] - ax,
      dz = face.b[1] - az,
      length = Math.hypot(dx, dz),
      ux = dx / length,
      uz = dz / length;
    return {
      length,
      angle: -Math.atan2(uz, ux),
      at(s, depth) {
        return [ax + ux * s - uz * depth, az + uz * s + ux * depth];
      },
    };
  }
  function box(x, y, z, w, h, d, color, angle = 0) {
    boxItems.push([x, y, z, w, h, d, color, angle]);
  }
  function faceBox(f, s, y, off, w, h, d, col) {
    const [x, z] = f.at(s, off);
    box(x, y, z, w, h, d, col, f.angle);
  }
  function eastEntrance(f, midpoint) {
    const width = 3.65;
    const depth = 0.92;
    const silver = "#a6aaab";
    const blue = "#4b627f";
    const plinth = "#858787";
    for (const s of [-1, 1]) {
      const edge = midpoint + s * width / 2;
      faceBox(f, edge, 1.72, depth / 2, 0.045, 3.44, depth, blue);
      faceBox(f, edge, 0.43, depth / 2, 0.09, 0.63, depth, plinth);
      for (const y of [0.76, 1.57, 2.4, 3.38])
        faceBox(f, edge, y, depth / 2, 0.056, 0.041, depth, silver);
      faceBox(f, edge, 1.72, depth, 0.074, 3.44, 0.074, silver);
      faceBox(f, midpoint + s * 1.4, 1.98, depth, 0.8, 2.72, 0.049, blue);
      faceBox(f, midpoint + s * 1.4, 0.44, depth, 0.8, 0.64, 0.054, plinth);
      for (const y of [0.77, 1.56, 2.4])
        faceBox(f, midpoint + s * 1.4, y, depth + 0.03, 0.85, 0.047, 0.043, silver);
      faceBox(f, midpoint + s * 0.98, 1.72, depth, 0.065, 3.44, 0.08, silver);
    }
    faceBox(f, midpoint, 3.073, depth, 2.0, 0.66, 0.055, blue);
    faceBox(f, midpoint, 2.745, depth + 0.03, width, 0.049, 0.041, silver);
    faceBox(f, midpoint, 3.51, depth / 2, width + 0.4, 0.17, depth + 0.22, "#bfbfb7");
    faceBox(f, midpoint, 0.036, 1.24, width + 0.26, 0.072, 0.34, "#a8a79e");
  }
  for (const face of faces) {
    const f = frame(face),
      length = f.length,
      h = hall.height,
      panes = [],
      pitch = length / face.bays;
    function framedPane(pane) {
      const { x, y, w, h: ph } = pane;
      panes.push(pane);
        faceBox(f, x, y - 0.05, 0.12, w + 0.17, 0.095, 0.25, "#c6c5b9");
        faceBox(f, x, y + ph + 0.075, 0.076, w + 0.16, 0.13, 0.14, "#c8c7bc");
        for (const k of [-1, 1])
          faceBox(
            f,
            x + k * (w / 2 + 0.036),
            y + ph / 2,
            0.072,
            0.077,
            ph,
            0.15,
            "#c2c2b7",
          );
    }
    if (face.key === "east") {
      for (let bay = 0; bay < 5; bay++)
        framedPane({ x: 2.48 + bay * 3.15, y: 0.94, w: 2.43, h: 9.95, grid: true });
      for (const [y, depth] of [[13.37, 0.37], [13.66, 0.59], [13.94, 0.81]])
        faceBox(f, length / 2, y, depth / 2, length + depth, 0.22, depth, "#cfcbc0");
      eastEntrance(f, face.entrance);
    } else {
      for (let level = 0; level < 3; level++) {
        for (let bay = 0; bay < face.bays; bay++) {
          const x = pitch * (bay + 0.5);
          if (face.key === "south" && x < 15.6 && level < 2) continue;
          if (!level && face.key === "west" && x > length - 3.5) continue;
          if (!level && face.entrance && Math.abs(x - face.entrance) < 3.3) continue;
          framedPane({
            x,
            w: bay % 4 === 3 ? 1.55 : Math.min(pitch - 0.92, 3.1),
            y: [0.93, 5.43, 9.64][level],
            h: [2.12, 2.36, 2.35][level],
          });
        }
      }
      if (face.key === "south")
        for (const pane of bakeryUpperWindows) framedPane({ ...pane, y: 5.43, h: 2.36 });
    }
    // Sills and coping stop precisely at the bakery threshold.
    const lo = face.key === "south" ? 14.83 : 0,
      hi = face.key === "west" ? length - 2.06 : length;
    faceBox(f, (lo + hi) / 2, 0.2, 0.071, hi - lo, 0.38, 0.14, "#9a9a90");
    faceBox(f, length / 2, h - 0.17, 0.1, length + 0.08, 0.23, 0.24, "#c8c4b7");
    faceBox(f, length / 2, h + 0.015, -0.08, length + 0.1, 0.11, 0.38, berry);
    if (face.entrance) {
      const midpoint = face.entrance;
      panes.push({ x: midpoint, y: 0.095, w: 2.5, h: 2.65, door: true });
      for (const s of [-1, 1])
        faceBox(f, midpoint + s * 1.31, 1.43, 0.1, 0.11, 2.83, 0.24, "#bfc2bb");
      faceBox(f, midpoint, 2.85, 0.17, 2.82, 0.15, 0.41, "#b8b8ac");
      faceBox(f, midpoint, 0.058, 0.43, 3.0, 0.112, 0.85, "#a7a79c");
      faceBox(f, midpoint, 0.037, 0.94, 3.12, 0.072, 0.27, "#aaa99f");
    }
    const wall = new T.Mesh(
      new T.PlaneGeometry(length, h),
      new T.MeshLambertMaterial({
        map: bakeWall(face, length, h, panes),
        alphaTest: 0.5,
      }),
    );
    const [cx, cz] = f.at(length / 2, 0.044);
    wall.position.set(cx, h / 2, cz);
    wall.rotation.y = f.angle;
    wall.receiveShadow = true;
    group.add(wall);
    if (face.key === "east") {
      const sign = new T.Mesh(
        new T.PlaneGeometry(0.57, 0.845),
        new T.MeshLambertMaterial({ map: directory() }),
      );
      const [sx, sz] = f.at(face.entrance + 1.92, 0.095);
      sign.position.set(sx, 1.59, sz);
      sign.rotation.y = f.angle;
      group.add(sign);
    }
    if (face.key === "south" || face.key === "east") {
      // Asphalt up to the mapped pedestrian streets. The photographed south edge
      // carries a slim line of muted red pavers along the foot of the façade.
      const edge = face.key === "south" ? 12.0 : 4.55;
      const corners = [
        [0, 0.03],
        [length, 0.03],
        [length, edge],
        [0, edge],
      ];
      for (const i of [0, 2, 1, 0, 3, 2]) {
        const [s, o] = corners[i],
          [x, z] = f.at(s, o);
        apron.p.push(x, -0.043, z);
        apron.uv.push(x / 2.6, z / 2.6);
      }
      if (face.key === "south")
        for (let s = 0.25; s < length; s += 0.48)
          faceBox(
            f,
            s,
            0.002,
            2.18,
            0.463,
            0.031,
            0.23,
            s % 1.72 > 0.83 ? "#9b7f70" : "#8e776b",
          );
    }
  }
  const south = frame(faces[0]);
  // Outdoor conduit, small service enclosures and the rectangular head of a
  // metal duct are visible above the storefront in the school's photograph.
  faceBox(south, 9.2, 8.53, 0.092, 0.077, 7.62, 0.13, "#aca99c");
  for (const y of [5.16, 6.82, 8.72, 10.7])
    faceBox(south, 9.2, y, 0.145, 0.17, 0.057, 0.09, "#8c8c83");
  for (const [s, y, w] of [
    [0.94, 5.16, 0.27],
    [1.64, 5.26, 0.44],
  ]) {
    faceBox(south, s, y, 0.135, w, 0.37, 0.24, "#aaa99e");
    faceBox(south, s, y - 0.27, 0.13, 0.032, 0.26, 0.08, "#777c72");
  }
  faceBox(south, 11.93, 7.74, 0.23, 0.57, 0.31, 0.47, "#9ba2a0");
  faceBox(south, 11.93, 7.55, 0.39, 0.55, 0.1, 0.22, "#747d79");
  // Aerial photographs show the service plant concentrated over the western roof.
  // Keep the lower bank behind the parapet; individual casings are representative.
  for (const [s, d, w, l] of [
    [4.6, -10.4, 2.2, 2.7],
    [5.1, -15.3, 2.25, 3.1],
    [9.9, -16.0, 2.6, 2.9],
    [11.2, -9.9, 2.5, 2.8],
    [13.4, -15.1, 1.9, 2.2],
  ]) {
    const [x, z] = south.at(s, d);
    box(x, 14.46, z, w, 0.86, l, "#a6a59c", south.angle);
    box(x, 14.93, z, w + 0.12, 0.095, l + 0.1, "#b9b8ab", south.angle);
    roofFans.push([x, 15.0, z, 0.45, 0.065]);
    for (const k of [-0.58, 0, 0.58])
      faceBox(south, s + k, 14.52, d + l * 0.5, 0.33, 0.42, 0.047, "#7b7e75");
  }
  const batches = new T.InstancedMesh(
    new T.BoxGeometry(1, 1, 1),
    new T.MeshLambertMaterial(),
    boxItems.length,
  );
  boxItems.forEach(([x, y, z, w, h, d, col, a], i) => {
    obj.position.set(x, y, z);
    obj.rotation.set(0, a, 0);
    obj.scale.set(w, h, d);
    obj.updateMatrix();
    batches.setMatrixAt(i, obj.matrix);
    batches.setColorAt(i, new T.Color(col));
  });
  batches.castShadow = true;
  batches.receiveShadow = true;
  group.add(batches);
  const fans = new T.InstancedMesh(
    new T.CylinderGeometry(1, 1, 1, 16),
    new T.MeshLambertMaterial({ color: "#6c706b" }),
    roofFans.length,
  );
  roofFans.forEach(([x, y, z, r, h], i) => {
    obj.position.set(x, y, z);
    obj.rotation.set(0, 0, 0);
    obj.scale.set(r, h, r);
    obj.updateMatrix();
    fans.setMatrixAt(i, obj.matrix);
  });
  group.add(fans);
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(apron.p, 3));
  geo.setAttribute("uv", new T.Float32BufferAttribute(apron.uv, 2));
  geo.computeVertexNormals();
  const lane = new T.Mesh(
    geo,
    new T.MeshLambertMaterial({
      map: pathTexture(),
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
      side: T.DoubleSide,
    }),
  );
  lane.receiveShadow = true;
  group.add(lane);
  return group;
}

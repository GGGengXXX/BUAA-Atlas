import * as T from "three";
import { buildings } from "../../data/geography.js";
import { furnishingBatch } from "../../kit/site-furniture.js";

// BUAA's completion photographs show the shallow south portico and the
// contrast between the tall top-floor frieze and the more widely spaced windows.
// https://zwb.buaa.edu.cn/info/1098/2683.htm
export const teachingThreeId = "265003803";
const building = buildings.find((b) => b.id === teachingThreeId);
const yaw = Math.atan2(0.9, 23.6),
  c = Math.cos(yaw),
  s = Math.sin(yaw),
  origin = [942.73, 173.05];
const world = (u, v) => [origin[0] + c * u + s * v, origin[1] - s * u + c * v];
const local = (x, z) => [
  c * (x - origin[0]) - s * (z - origin[1]),
  s * (x - origin[0]) + c * (z - origin[1]),
];
const ring = (a, b, c, d) =>
  [
    [a, c],
    [b, c],
    [b, d],
    [a, d],
  ].map((p) => world(...p));
const piers = [-10.2, -6.52, -2.19, 2.19, 6.52, 10.2];
export function threeGroundShapes(b) {
  return [
    { ...b, points: b.points.filter((_, i) => i !== 5 && i !== 6) },
    ...piers.map((u) => ({
      ...b,
      points: ring(u - 0.41, u + 0.41, -1.33, -0.49),
    })),
  ];
}
export function threeFloor(x, z) {
  if (x < 928 || x > 958 || z < 166 || z > 179) return 0;
  const [u, v] = local(x, z);
  if (Math.abs(u) > 11.7 || v < -6.15 || v > 2.38) return 0;
  if (v <= 1.1) return 0.48;
  return Math.max(0, 0.48 - 0.12 * Math.ceil((v - 1.1) / 0.32));
}
function sign(group, text, x, y, z, width, height) {
  const cv = document.createElement("canvas");
  cv.width = 176;
  cv.height = 540;
  const g = cv.getContext("2d");
  g.fillStyle = "#3d352e";
  g.fillRect(0, 0, 176, 540);
  g.strokeStyle = "#b68a5e";
  g.lineWidth = 10;
  g.strokeRect(5, 5, 166, 530);
  g.strokeStyle = "#aa865f";
  g.lineWidth = 2;
  g.strokeRect(16, 16, 144, 508);
  g.beginPath();
  g.arc(88, 69, 35, 0, Math.PI * 2);
  g.stroke();
  g.fillStyle = "#ceb183";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.font = "bold 25px serif";
  g.fillText("北航", 88, 70);
  g.font = 'bold 81px "KaiTi","Microsoft YaHei",serif';
  Array.from(text).forEach((a, i) => g.fillText(a, 88, 177 + i * 124));
  const t = new T.CanvasTexture(cv);
  t.colorSpace = T.SRGBColorSpace;
  const m = new T.Mesh(
    new T.PlaneGeometry(width, height),
    new T.MeshLambertMaterial({ map: t }),
  );
  m.position.set(x, y, z);
  group.add(m);
}
export function addTeachingThree(scene) {
  const group = new T.Group();
  group.name = "三号楼 · 一九五四年教学楼";
  group.position.set(origin[0], 0, origin[1]);
  group.rotation.y = yaw;
  scene.add(group);
  const batch = furnishingBatch(group),
    { box } = batch;
  const stone = "#d8c6ab",
    shade = "#b4a086",
    edge = "#e7d7bd",
    ochre = "#ba996e",
    sash = "#3f4541";
  const shell = [
    [-37.88, 38.1, -29.5, -6.1, 17.1],
    [-56.8, -37.83, -37.5, 2.26, 13.82],
    [38.09, 56.53, -36.7, 2.62, 13.82],
  ];
  const glazing = [];
  let index = 0;
  function frame(f, x, y, d, w, h, depth, color) {
    const [px, pz] = f.pt(x, d);
    box(px, y, pz, w, h, depth, color, f.rot);
  }
  function facade(x, z, rot, span) {
    const cos = Math.cos(rot),
      sin = Math.sin(rot);
    return {
      span,
      rot,
      pt: (u, d) => [x + u * cos + d * sin, z - u * sin + d * cos],
    };
  }
  function window(f, u, y, w, h, n) {
    frame(f, u, y, 0.045, w + 0.25, h + 0.22, 0.13, "#bfaf96");
    frame(f, u, y, 0.12, w + 0.065, h + 0.07, 0.067, sash);
    const [x, z] = f.pt(u, 0.18);
    glazing.push({ x, z, rot: f.rot, y, w: w - 0.07, h: h - 0.07, i: index++ });
    for (let k = 1; k < n; k++)
      frame(f, u + w * (k / n - 0.5), y, 0.2, 0.06, h, 0.06, sash);
    frame(f, u, y + h * 0.18, 0.207, w, 0.06, 0.06, sash);
    frame(f, u, y - h / 2 - 0.095, 0.17, w + 0.37, 0.115, 0.35, edge);
  }
  for (const [a, b, back, front, height] of shell) {
    const w = b - a,
      d = front - back,
      cx = (a + b) / 2,
      cz = (front + back) / 2,
      big = height > 15;
    box(cx, height / 2, cz, w, height, d, stone);
    const faces = [
      facade(cx, front, 0, w),
      facade(cx, back, Math.PI, w),
      facade(b, cz, Math.PI / 2, d),
      facade(a, cz, -Math.PI / 2, d),
    ];
    box(cx, 0.42, cz, w + 0.16, 0.84, d + 0.17, "#afa18b");
    box(cx, height - 0.4, cz, w + 0.6, 0.35, d + 0.61, edge);
    box(cx, height - 0.16, cz, w + 1.16, 0.19, d + 1.14, ochre);
    box(cx, height + 0.025, cz, w + 1.22, 0.17, d + 1.2, "#797c71");
    for (const [i, f] of faces.entries()) {
      if (big && i >= 2) continue;
      const count = big ? 15 : i >= 2 ? 8 : 4,
        pitch = f.span / count;
      for (const y of [0.88, 4.65, 8.57])
        frame(f, 0, y, 0.067, f.span + 0.06, 0.094, 0.13, "#c9b99f");
      for (let j = 0; j < count; j++) {
        const u = (j + 0.5) * pitch - f.span / 2;
        if (
          !big &&
          ((cx < 0 && i === 2) || (cx > 0 && i === 3)) &&
          Math.abs(u) < 11.35
        )
          continue;
        for (const y of [2.6, 6.54, 10.43]) {
          if (big && i === 0 && Math.abs(u) < 10.4 && y < 8.0) continue;
          window(f, u, y, Math.min(3.1, pitch * 0.68), big ? 2.06 : 2.18, 3);
        }
      }
      for (let j = 0; j < Math.floor(f.span / 0.51); j++)
        frame(
          f,
          (j + 0.5) * 0.51 - f.span / 2,
          height - 0.48,
          0.38,
          0.135,
          0.25,
          0.36,
          "#a68b60",
        );
      if (big) {
        frame(f, 0, 12.78, 0.12, f.span + 0.38, 0.34, 0.43, edge);
        const bays = 40,
          gap = f.span / bays;
        for (let j = 0; j < bays; j++) {
          const u = (j + 0.5) * gap - f.span / 2;
          if ([14, 15, 24, 25].includes(j)) {
            frame(f, u, 14.9, 0.12, gap * 0.8, 1.7, 0.1, "#80504b");
            for (let k = -2; k <= 2; k++)
              frame(f, u + k * 0.237, 14.9, 0.19, 0.056, 1.64, 0.05, "#c49c8b");
            for (let k = -2; k <= 2; k++)
              frame(
                f,
                u,
                14.9 + k * 0.31,
                0.19,
                gap * 0.77,
                0.05,
                0.06,
                "#bf9386",
              );
          } else window(f, u, 14.9, gap * 0.73, 1.72, 1);
        }
      }
    }
  }
  // 校方竣工照中六柱支承独立的翘角檐，额枋下可见成对的浅色短托。
  // 门廊尺寸用 17.1 米主体檐高和实拍估算。
  // https://www.thepaper.cn/newsDetail_forward_34327133
  box(0, 0.232, -2.51, 23.4, 0.464, 7.22, "#adab9e");
  for (let i = 0; i < 3; i++)
    box(
      0,
      (0.36 - i * 0.12) / 2,
      1.1 + (i + 0.5) * 0.32,
      23.4,
      0.36 - i * 0.12,
      0.32,
      "#c1bbaa",
    );
  for (const u of piers) {
    box(u, 3.64, -0.91, 0.8, 6.36, 0.82, edge);
    box(u, 0.59, -0.91, 1.01, 0.22, 1.06, shade);
    box(u, 6.61, -0.91, 1.0, 0.26, 1.04, edge);
    for (const side of [-1, 1]) for (let row = 0; row < 3; row++) {
      const reach = 0.24 + row * 0.16;
      box(u + side * (0.8 + reach) / 2, 6.31 + row * 0.14, -0.78, reach, 0.14, 1.04, edge);
    }
  }
  for (const u of [-4.37, 0, 4.37]) {
    box(u, 3.34, -6.025, 3.55, 5.53, 0.23, "#b7a186");
    box(u, 3.32, -5.86, 3.03, 5.03, 0.19, "#534b3e");
    box(u, 4.74, -5.74, 2.79, 1.67, 0.065, "#46534f");
    for (const side of [-1, 1]) {
      box(u + side * 0.7, 2.11, -5.73, 1.32, 2.81, 0.08, "#695644");
      box(u + side * 0.7, 2.33, -5.67, 1.05, 1.89, 0.04, "#53615b");
      box(u + side * 0.17, 1.9, -5.6, 0.058, 0.42, 0.074, "#c1b39a");
    }
    box(u, 3.75, -5.69, 3.12, 0.19, 0.165, edge);
  }
  box(0, 6.97, -2.85, 22.35, 0.47, 7.34, edge);
  box(0, 7.36, -2.85, 22.5, 0.21, 7.56, "#645646");
  for (let i = -11; i <= 11; i++) {
    const u = i * 0.95;
    box(u, 7.28, 0.87, 0.46, 0.165, 0.54, edge);
    box(u, 7.13, 0.83, 0.25, 0.18, 0.49, edge);
  }
  for (let i = -25; i <= 25; i++) {
    const u = i * 0.466;
    const lift = 0.032 * Math.max(0, Math.abs(u) - 8.8) ** 2;
    box(u, 7.52 + lift, -2.85, 0.468, 0.22, 7.94, edge);
    box(u, 7.43 + lift, 1.16, 0.205, 0.19, 0.19, "#674e3a");
    box(u, 7.67 + lift, 1.18, 0.468, 0.10, 0.21, "#dfd7c4");
  }
  sign(group, "三号楼", 6.52, 3.12, -0.478, 0.46, 1.66);
  // Reflections run vertically through individual sash panes. The texture atlas
  // introduces subdued, repeatable variation across the elevation.
  const cv = document.createElement("canvas");
  cv.width = 512;
  cv.height = 256;
  const g = cv.getContext("2d");
  for (let i = 0; i < 8; i++) {
    const x = i * 64,
      sky = g.createLinearGradient(0, 0, 0, 256);
    sky.addColorStop(0, i % 3 === 0 ? "#92a3ab" : "#82959d");
    sky.addColorStop(0.44, "#657b7d");
    sky.addColorStop(1, "#425651");
    g.fillStyle = sky;
    g.fillRect(x, 0, 64, 256);
    g.fillStyle = "rgba(44,61,46,.34)";
    g.beginPath();
    g.moveTo(x, 256);
    for (let j = 0; j <= 64; j += 2)
      g.lineTo(
        x + j,
        179 +
          29 * Math.sin((x + j) * 0.041) +
          11 * Math.cos((x + j) * 0.32) +
          6 * Math.sin(j * 1.12),
      );
    g.lineTo(x + 64, 256);
    g.fill();
    if (i === 3 || i === 6) {
      g.fillStyle = "rgba(200,194,168,.46)";
      g.fillRect(x, 0, 64, i === 3 ? 83 : 158);
    }
  }
  const tex = new T.CanvasTexture(cv);
  tex.colorSpace = T.SRGBColorSpace;
  const positions = [],
    uv = [];
  for (const q of glazing) {
    const x = (Math.cos(q.rot) * q.w) / 2,
      z = (-Math.sin(q.rot) * q.w) / 2,
      lo = ((q.i % 8) + 0.02) / 8,
      hi = ((q.i % 8) + 0.98) / 8;
    for (const [i, j] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, -1],
      [1, 1],
      [-1, 1],
    ]) {
      positions.push(q.x + i * x, q.y + (j * q.h) / 2, q.z + i * z);
      uv.push(i < 0 ? lo : hi, j < 0 ? 0 : 1);
    }
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  geometry.computeVertexNormals();
  group.add(new T.Mesh(geometry, new T.MeshLambertMaterial({ map: tex })));
  batch.finish();
}

import * as T from "three";
import { furnishingBatch } from "../../kit/site-furniture.js";
import { addTeachingThreeInterior } from "./teaching-three/interior.ts";
import { subtractRect, threeBridgeDoor, threeEnvelopes, threeId, threeLocal, threeOrigin, threeSecondaryEntryHeight,
  threeSouthDoors, threeSouthWall, threeWorld, threeYaw } from "./teaching-three/plan.ts";

// BUAA's completion photographs show the shallow south portico and the
// contrast between the tall top-floor frieze and the more widely spaced windows.
// https://zwb.buaa.edu.cn/info/1098/2683.htm
export const teachingThreeId = threeId;
const ring = (a, b, c, d) =>
  [
    [a, c],
    [b, c],
    [b, d],
    [a, d],
  ].map((p) => threeWorld(...p));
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
  if (x < 899 || x > 987 || z < 164 || z > 179) return 0;
  const [u, v] = threeLocal(x, z);
  const sideEntry = threeSecondaryEntryHeight(u, v);
  if (sideEntry) return sideEntry;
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
  group.position.set(threeOrigin[0], 0, threeOrigin[1]);
  group.rotation.y = threeYaw;
  scene.add(group);
  const batch = furnishingBatch(group),
    { box } = batch;
  const stone = "#d8c6ab",
    shade = "#b4a086",
    edge = "#e7d7bd",
    ochre = "#ba996e",
    sash = "#3f4541";
  const shell = threeEnvelopes.map(([a, back, b, front], i) => [a, b, back, front, i ? 13.82 : 17.1]);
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
      cuts: [],
      pt: (u, d) => [x + u * cos + d * sin, z - u * sin + d * cos],
    };
  }
  function window(f, u, y, w, h, n) {
    f.cuts.push([u - w / 2, y - h / 2, u + w / 2, y + h / 2]);
    for (const side of [-1, 1]) {
      frame(f, u + side * (w / 2 + 0.038), y, 0.075, 0.16, h + 0.16, 0.12, "#bfaf96");
      frame(f, u, y + side * (h / 2 + 0.02), 0.075, w, 0.12, 0.12, "#bfaf96");
      frame(f, u + side * (w / 2 - 0.03), y, 0.128, 0.07, h, 0.09, sash);
      frame(f, u, y + side * (h / 2 - 0.03), 0.128, w, 0.07, 0.09, sash);
    }
    const [x, z] = f.pt(u, 0.18);
    glazing.push({ x, z, rot: f.rot, y, w: w - 0.07, h: h - 0.07, i: index++ });
    for (let k = 1; k < n; k++)
      frame(f, u + w * (k / n - 0.5), y, 0.2, 0.06, h, 0.06, sash);
    frame(f, u, y + h * 0.18, 0.207, w, 0.06, 0.06, sash);
    frame(f, u, y - h / 2 - 0.095, 0.17, w + 0.37, 0.115, 0.35, edge);
  }
  function envelope(f, left, right, height) {
    const pieces = f.cuts.reduce((parts, cut) => parts.flatMap((part) => subtractRect(part, cut)),
      [[left, 0, right, 0.84], [left, 0.84, right, height]]);
    for (const [a, low, b, top] of pieces)
      frame(f, (a + b) / 2, (low + top) / 2, -0.25, b - a, top - low, 0.5,
        top <= 0.84 ? "#afa18b" : stone);
  }
  for (const [a, b, back, front, height] of shell) {
    const w = b - a,
      d = front - back,
      cx = (a + b) / 2,
      cz = (front + back) / 2,
      big = height > 15;
    const faces = [
      facade(cx, front, 0, w),
      facade(cx, back, Math.PI, w),
      facade(b, cz, Math.PI / 2, d),
      facade(a, cz, -Math.PI / 2, d),
    ];
    box(cx, height - 0.4, cz, w + 0.6, 0.35, d + 0.61, edge);
    box(cx, height - 0.16, cz, w + 1.16, 0.19, d + 1.14, ochre);
    box(cx, height + 0.025, cz, w + 1.22, 0.17, d + 1.2, "#797c71");
    for (const [i, f] of faces.entries()) {
      if (big && i >= 2) {
        frame(f, 0, (height + 13.82) / 2, -0.25, d, height - 13.82, 0.50, stone);
        continue;
      }
      if (big && i === 0) {
        for (const { u, width, height, secondary } of threeSouthDoors) {
          const top = 0.48 + height;
          f.cuts.push([u - cx - width / 2, 0.47, u - cx + width / 2, top]);
          if (secondary) {
            for (const side of [-1, 1]) frame(f, u - cx + side * width / 2, (top + 0.48) / 2, 0.035,
              0.16, height, 0.23, shade);
            frame(f, u - cx, top, 0.03, width + 0.16, 0.17, 0.23, edge);
          }
        }
      }
      const bridge = i === 3 && a === threeBridgeDoor.u && {
        center: threeBridgeDoor.v - cz, half: threeBridgeDoor.width / 2,
        floor: threeBridgeDoor.floor, top: threeBridgeDoor.top,
      };
      if (bridge)
        f.cuts.push([bridge.center - bridge.half, bridge.floor - 0.015,
          bridge.center + bridge.half, bridge.top]);
      const count = big ? 15 : i >= 2 ? 8 : 4,
        pitch = f.span / count;
      for (let j = 0; j < count; j++) {
        const u = (j + 0.5) * pitch - f.span / 2;
        if (
          !big &&
          ((cx < 0 && i === 2) || (cx > 0 && i === 3)) &&
          Math.abs(u) < 11.35
        )
          continue;
        for (const y of [2.6, 6.54, 10.43]) {
          if (bridge && y === 6.54 && Math.abs(u - bridge.center) < bridge.half + pitch * 0.38) continue;
          if (big && i === 0 && Math.abs(u) < 10.4 && y < 8.0) continue;
          if (big && i === 0 && y === 2.6 && threeSouthDoors.some((door) =>
            door.secondary && Math.abs(u + cx - door.u) < (door.width + Math.min(3.1, pitch * 0.68)) / 2 + 0.30)) continue;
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
      for (const y of [0.88, 4.65, 8.57]) {
        const spans = f.cuts.reduce((parts, cut) => parts.flatMap((part) => subtractRect(part, cut)),
          [[-f.span / 2, y - 0.047, f.span / 2, y + 0.047]]);
        for (const [l, low, r, top] of spans)
          frame(f, (l + r) / 2, (low + top) / 2, 0.067, r - l, top - low, 0.13, "#c9b99f");
      }
      if (big && i === 0) {
        for (const { u, secondary } of threeSouthDoors) if (!secondary) window(f, u - cx, 4.74, 2.79, 1.60, 2);
      }
      const joinsBody = !big && ((cx < 0 && i === 2) || (cx > 0 && i === 3));
      if (joinsBody) {
        const [, n, , south] = threeEnvelopes[0];
        const componentA = i === 2 ? cz - south : n - cz;
        const componentB = i === 2 ? cz - n : south - cz;
        envelope(f, -f.span / 2, componentA, height);
        envelope(f, componentB, f.span / 2, height);
      } else envelope(f, -f.span / 2, f.span / 2, height);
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
  for (const { u, width, height, secondary } of threeSouthDoors) {
    if (secondary) continue;
    for (const side of [-1, 1]) {
      box(u + side * width / 2, 0.48 + height / 2, threeSouthWall + 0.06, 0.23, height, 0.25, "#b7a186");
      box(u + side * (width / 2 - 0.13), 1.89, threeSouthWall - 0.48, 0.10, 2.82, 0.90, "#695644");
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
  group.add(new T.Mesh(geometry, new T.MeshLambertMaterial({ map: tex, transparent: true,
    opacity: 0.44, depthWrite: false, side: T.DoubleSide })));
  batch.finish();
  addTeachingThreeInterior(group);
}

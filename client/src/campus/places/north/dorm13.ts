import { buildings } from "../../data/geography.js";

// 北航总务部 2019 年建设实录中的南立面和庭院照片
// https://zwb.buaa.edu.cn/info/1308/3500.htm
// 对照 https://hibuaa.com/ 的南侧门洞。净宽、净高、窗距和颜色均为估算。
// 门洞中心对齐 OSM 两段断开的步道，南北墙略不平行，分别插值。
export const dorm13 = "949452369";
const ring = buildings.find((b) => b.id === dorm13)!.points;
const width = 14.4,
  clear = 6.15;
function portal(a: number[], b: number[], x: number) {
  return [x - width / 2, x + width / 2].map((u) => [
    u,
    a[1] + ((b[1] - a[1]) * (u - a[0])) / (b[0] - a[0]),
  ]);
}
const south = portal(ring[1], ring[2], 449.1);
const court = portal(ring[6], ring[5], 448.7);
export const overhead13 = { points: [south[0], south[1], court[1], court[0]] };
export const wings = [
  [ring[0], ring[1], south[0], court[0], ring[6], ring[7]],
  [south[1], ring[2], ring[3], ring[4], ring[5], court[1]],
];
export const arcade = {
  id: "dorm13-arcade",
  name: "十三公寓过街门洞",
  kind: "path",
  width,
  points: [
    [449.1, 200.5],
    [448.7, 182.4],
  ],
};

type Edge = {
  x: number;
  z: number;
  l: number;
  ux: number;
  uz: number;
  nx: number;
  nz: number;
  rot: number;
};
type Wall = (
  e: Edge,
  t: number,
  offset: number,
  y: number,
  w: number,
  h: number,
  d: number,
  tint: string,
) => void;
type Box = (
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  rot: number,
  tint: string,
) => void;

// 复用街区实例批次。整层铝板作底，细竖缝、凸窗台和深色百叶形成阴影。
export function dress13(
  edges: Edge[],
  height: number,
  wall: Wall,
  box: Box,
  doors: number[][],
) {
  const step = height / 7;
  const glass = ["#527087", "#638298", "#425768", "#708899", "#506577"];
  for (const [i, e] of edges.entries()) {
    const face = i === 1 ? south : i === 5 ? court : null;
    const start = face
      ? Math.min(...face.map(([x, z]) => (x - e.x) * e.ux + (z - e.z) * e.uz))
      : 0;
    const end = face
      ? start + Math.hypot(face[1][0] - face[0][0], face[1][1] - face[0][1])
      : 0;
    const entries = doors
      .filter(([x, z]) => Math.abs((x - e.x) * e.nx + (z - e.z) * e.nz) < 0.1)
      .map(([x, z]) => (x - e.x) * e.ux + (z - e.z) * e.uz)
      .filter((t) => t > 0 && t < e.l);
    wall(e, e.l / 2, 0, height + 0.18, e.l + 0.12, 0.42, 0.26, "#bfc6cc");
    const sections = face
      ? [
          [0, start, 0],
          [start, end, clear],
          [end, e.l, 0],
        ]
      : [[0, e.l, 0]];
    for (const [a, b, base] of sections) {
      const n = Math.max(1, Math.round((b - a) / 3.65)),
        bay = (b - a) / n;
      // 庭院侧两个大厅入口贯通。保留上部窗列和门楣。
      const gate = i === 5 && !base ? (a === 0 ? 479 : 416) : null;
      const mid = gate === null ? 0 : (gate - e.x) / e.ux;
      if (gate !== null) {
        for (const [l, r] of [
          [a, mid - 1.38],
          [mid + 1.38, b],
        ])
          wall(e, (l + r) / 2, -0.07, 1.49, r - l, 2.98, 0.14, "#b9bfc4");
        for (const s of [-1, 1])
          wall(e, mid + s * 1.38, 0.08, 1.5, 0.09, 3, 0.2, "#465665");
        wall(e, mid, 0.08, 3, 2.85, 0.13, 0.2, "#465665");
      }
      const bottom = gate === null ? base : 2.98;
      wall(
        e,
        (a + b) / 2,
        -0.07,
        (height + bottom) / 2,
        b - a,
        height - bottom,
        0.14,
        "#b9bfc4",
      );
      if (!base && gate === null)
        wall(e, (a + b) / 2, 0.02, 0.24, b - a, 0.48, 0.07, "#747d86");
      for (let f = base ? 2 : gate !== null ? 1 : 0; f < 7; f++)
        wall(
          e,
          (a + b) / 2,
          0.008,
          f * step + 0.5,
          b - a,
          0.035,
          0.012,
          "#7b8389",
        );
      for (let j = 0; j < n; j++) {
        const t = a + (j + 0.5) * bay,
          h = height - base;
        const blind = j % 2 === 1 && i !== 0 && i !== 2;
        wall(
          e,
          t - bay / 2,
          0.01,
          (height + bottom) / 2,
          0.028,
          height - bottom,
          0.018,
          "#727b80",
        );
        if (blind && (gate === null || Math.abs(t - bay / 2 - mid) > 1.8)) {
          wall(
            e,
            t - bay / 2,
            0.048,
            base + h / 2,
            0.59,
            h - 0.18,
            0.09,
            "#444c50",
          );
          for (let k = 1; k < h / 0.36; k++)
            wall(
              e,
              t - bay / 2,
              0.102,
              base + k * 0.36,
              0.59,
              0.032,
              0.045,
              "#778086",
            );
        }
        // 两侧山墙留较大的实墙面。
        if ((i === 0 || i === 2) && j !== 1 && j !== n - 2) continue;
        for (let f = base ? 2 : 0; f < 7; f++) {
          if (!f && gate !== null && Math.abs(t - mid) < 2.6) continue;
          if (!f && entries.some((d) => Math.abs(d - t) < 2.45)) continue;
          const y = f * step + 1.73,
            w = Math.min(2.04, bay - 0.85);
          wall(e, t, 0.04, y, w + 0.22, 2.08, 0.09, "#535e68");
          wall(e, t, 0.1, y, w + 0.11, 1.99, 0.08, "#d6dce0");
          wall(
            e,
            t,
            0.143,
            y,
            w,
            1.88,
            0.012,
            glass[(j * 3 + f * 7 + i) % glass.length],
          );
          wall(e, t, 0.16, y + 0.47, w, 0.065, 0.045, "#d1d9de");
          wall(
            e,
            t + (j % 2 ? 1 : -1) * 0.33,
            0.16,
            y,
            0.062,
            1.92,
            0.045,
            "#d1d9de",
          );
          wall(e, t, 0.14, y - 1.02, w + 0.25, 0.085, 0.34, "#a3adb4");
        }
      }
    }
    for (const t of entries) {
      wall(e, t, 0.06, 1.55, 3, 3.1, 0.22, "#465665");
      for (const side of [-1, 1]) {
        wall(e, t + side * 0.68, 0.18, 1.25, 1.26, 2.36, 0.04, "#698394");
        wall(e, t + side * 0.14, 0.23, 1.15, 0.045, 0.56, 0.07, "#e1e2da");
      }
      wall(e, t, 0.68, 3.18, 3.65, 0.16, 1.5, "#818e96");
    }
  }
  const depth = south[0][1] - court[0][1],
    z = (south[0][1] + court[0][1]) / 2;
  const yaw = Math.atan2(0.4, depth);
  box(448.9, clear + 0.08, z, width, 0.16, depth + 0.12, yaw, "#939da5");
  box(448.9, 0.018, z, width, 0.036, depth, yaw, "#b3b1a8");
  for (const side of [-1, 1]) {
    const x = 448.9 + side * (width / 2 + 0.05);
    for (const [lo, hi, y, h] of [
      [-depth / 2, -1.2, 0, clear],
      [1.2, depth / 2, 0, clear],
      [-1.2, 1.2, 2.7, clear - 2.7],
    ]) {
      const t = (lo + hi) / 2;
      box(
        x + t * Math.sin(yaw),
        y + h / 2,
        z + t * Math.cos(yaw),
        0.13,
        h,
        hi - lo,
        yaw,
        "#929ba2",
      );
    }
    for (let k = 4; k < 7; k++)
      box(x - side * 0.075, k * 0.9, z, 0.025, 0.035, depth, yaw, "#656e75");
  }
  for (let k = -2; k <= 2; k++) {
    box(
      448.9 + k * 0.08,
      clear - 0.05,
      z + k * 3.6,
      width,
      0.12,
      0.18,
      yaw,
      "#79828a",
    );
    for (const side of [-1, 1])
      box(
        448.9 + side * 4,
        clear - 0.13,
        z + k * 3.6,
        1.2,
        0.035,
        0.16,
        yaw,
        "#fff4cd",
      );
  }
}

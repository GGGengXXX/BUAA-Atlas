/** 中心取自 OSM 1390933430，南北花廊暂放在主路两个支路口，待实测。 */
export type Point = [number, number];
export const center: Point = [451.9, 294.15];
export const huts: Point[] = [
  [449.9, 250],
  [454.4, 341],
];
// 两条廊在路口共用四根角柱。柱位也用于步行碰撞。
export const half = 1.52,
  bay = 3.15,
  bays = 3;
export const posts: Point[] = [];
for (const side of [-half, half]) {
  for (let k = 0; k <= bays; k++)
    for (const sign of [-1, 1]) {
      const along = sign * (half + k * bay);
      posts.push([side, along]);
      if (k) posts.push([along, side]);
    }
}
export const polar = (r: number, t: number): Point => [
  center[0] + r * Math.sin(t),
  center[1] + r * Math.cos(t),
];
export const seats = Array.from(
  { length: 8 },
  (_, i) => ((i + 0.5) * Math.PI) / 4,
);
function rect(x: number, z: number, w: number, d: number, t = 0) {
  return {
    points: [
      [-w, -d],
      [w, -d],
      [w, d],
      [-w, d],
    ].map(([a, b]) => [
      x + a * Math.cos(t) + b * Math.sin(t),
      z - a * Math.sin(t) + b * Math.cos(t),
    ]),
  };
}
export const gardenBarriers = [
  {
    points: Array.from({ length: 32 }, (_, i) =>
      polar(5.55, (i * Math.PI) / 16),
    ),
  },
  ...huts.flatMap(([x, z]) =>
    posts.map(([u, v]) => rect(x + u, z + v, 0.15, 0.15)),
  ),
  ...seats.map((t) => rect(...polar(11, t), 1.08, 0.32, t)),
  ...seats
    .filter((_, i) => i % 2 === 0)
    .map((t) => rect(...polar(11, t + 0.15), 0.13, 0.13)),
];
// 复用主路的端点，确保环路两侧都接入原有步行图。
const ring = Array.from({ length: 24 }, (_, i) =>
  polar(8.1, (i * Math.PI) / 12),
);
export const gardenRoads = [
  { points: [...ring, ring[0]] },
  { points: [[451.5, 282], ring[12]] },
  { points: [[452.7, 306.5], ring[0]] },
  { points: [[463.7, 293.3], ring[6]] },
];
export function clearGardenAxis(x: number, z: number) {
  return (
    Math.hypot(x - center[0], z - center[1]) < 14 ||
    huts.some(([a, b]) => Math.abs(x - a) < 19 && Math.abs(z - b) < 3.5) ||
    huts.some(
      ([a, b]) =>
        Math.max(Math.abs(x - a), Math.abs(z - b)) < 12 &&
        Math.min(Math.abs(x - a), Math.abs(z - b)) < 2.35,
    ) ||
    (z > 215 && z < 366 && Math.abs(x - 452 - (z - 294) * 0.046) < 3.4)
  );
}

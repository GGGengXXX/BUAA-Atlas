// 学院路 TD 线坐标与可互动器械。站位沿用校方实拍的建模尺寸。
export type TDPoint = [across: number, height: number, along: number];
type Point = [number, number];

export const tdNorth: Point = [494.8, 611.8];
export const tdSouth: Point = [502.9, 794.9];
export const tdLength = Math.hypot(tdSouth[0] - tdNorth[0], tdSouth[1] - tdNorth[1]);
const sin = (tdSouth[0] - tdNorth[0]) / tdLength;
const cos = (tdSouth[1] - tdNorth[1]) / tdLength;
export const tdYaw = Math.atan2(sin, cos);
export function tdPoint(x: number, s: number): Point {
  return [
    +(tdNorth[0] + cos * x + sin * s).toFixed(3),
    +(tdNorth[1] - sin * x + cos * s).toFixed(3),
  ];
}
export function tdLocal([x, z]: Point): Point {
  return [cos * (x - tdNorth[0]) - sin * (z - tdNorth[1]),
    sin * (x - tdNorth[0]) + cos * (z - tdNorth[1])];
}

export const tdLowWalls = [11.6, 15.3, 19];
export const tdLadders = [33.1, 34.8];
export const tdBars = { rails: [-3.48, -2.86, -1.82, -1.2, -0.16, 0.46, 1.5, 2.12], start: 43.72, end: 50.88, top: 1.21 };
export const tdHighWall = { s: 132.8, top: 1.87 };
export const tdPosts = Array.from({ length: 7 }, (_, row) =>
  [-3.28, -2.08, 0.65, 2.08].map((u): TDPoint => [
    u, 0.455 + (row % 3) * 0.037, 95.7 + row * 1.22 + (u > 0 ? 0.28 : 0),
  ]),
);
export const tdDeck = { north: 150.4, rampEnd: 157.05, ladder: 165.1, ladderX: 3.28 };

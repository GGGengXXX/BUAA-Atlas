// 玩法摆位：器材车停在篮球场北入口外的东侧，保留两根门柱之间的通道。
export const BALL_RACK = { x: 567.35, z: 623.95 };
export const RACK_SIZE = { width: 1.48, depth: 0.66, height: 0.87 };
const left = BALL_RACK.x - RACK_SIZE.width / 2;
const right = BALL_RACK.x + 0.9; // 含东侧推车把手。
const front = BALL_RACK.z - RACK_SIZE.depth / 2;
const back = BALL_RACK.z + RACK_SIZE.depth / 2;
export const rackObstacle = { points: [[left, front], [right, front], [right, back], [left, back]] };
export const rackStop = {
  id: "basketball-rack",
  name: "篮球借用点",
  category: "运动 · 单人投篮",
  point: [566.65, 622.45],
  heading: 2.84,
  distance: 5.6,
  pitch: 0.25,
  explicitCamera: "follow",
  detail: "北门外的球车可取还篮球。带球穿过入口，在球场上投篮练习。",
};

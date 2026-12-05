import type { PropPlacement } from "./schema.ts";

/**
 * 每种道具的占地尺寸 [宽(东西), 深(南北)]（米，rot = 0 时）以及是否阻挡行走。
 * 与 props.ts 的几何分开，保证寻路/碰撞测试不需要加载 three。
 * 新增道具：在这里登记占地，在 props.ts 写外观。
 */
type Size = (p: PropPlacement) => [number, number];
const num = (p: PropPlacement, key: string, fallback: number) =>
  typeof p[key] === "number" ? (p[key] as number) : fallback;
const fixed = (w: number, d: number): Size => () => [w, d];
const always = () => true, never = () => false;

export const PROP_FOOTPRINTS: Record<string, { size: Size; solid: (p: PropPlacement) => boolean; wall?: boolean }> = {
  desk: { size: (p) => [num(p, "w", 1.2), 0.45], solid: always },
  chair: { size: fixed(0.42, 0.42), solid: never },
  stool: { size: fixed(0.32, 0.32), solid: never },
  lectern: { size: fixed(0.9, 0.55), solid: always },
  platform: { size: (p) => [num(p, "w", 6), num(p, "d", 1.5)], solid: never },
  blackboard: { size: (p) => [num(p, "w", 4), 0.08], solid: never, wall: true },
  screen: { size: (p) => [num(p, "w", 2.4), 0.06], solid: never, wall: true },
  notice: { size: (p) => [num(p, "w", 1.2), 0.04], solid: never, wall: true },
  sign: { size: (p) => [num(p, "w", 1.6), 0.06], solid: never, wall: true },
  clock: { size: fixed(0.36, 0.06), solid: never, wall: true },
  radiator: { size: (p) => [num(p, "w", 1.2), 0.2], solid: never, wall: true },
  bookshelf: { size: (p) => [num(p, "w", 3), num(p, "d", 0.45)], solid: always },
  readingTable: { size: (p) => [num(p, "w", 2.4), num(p, "d", 1.2)], solid: always },
  counter: { size: (p) => [num(p, "w", 3), num(p, "d", 0.7)], solid: always },
  gate: { size: fixed(0.3, 1.2), solid: always },
  diningTable: { size: (p) => [num(p, "w", 1.6), 0.8], solid: always },
  servingLine: { size: (p) => [num(p, "w", 4), 0.8], solid: always },
  trayRack: { size: fixed(1.2, 0.5), solid: always },
  plant: { size: fixed(0.5, 0.5), solid: always },
  bench: { size: (p) => [num(p, "w", 1.6), 0.4], solid: always },
  vending: { size: fixed(0.9, 0.8), solid: always },
  waterDispenser: { size: fixed(0.4, 0.4), solid: always },
  stairs: { size: (p) => [num(p, "w", 2), num(p, "d", 4)], solid: always },
  computerDesk: { size: (p) => [num(p, "w", 1.4), 0.7], solid: always },
  person: { size: fixed(0.45, 0.45), solid: always },
  rug: { size: (p) => [num(p, "w", 2), num(p, "d", 1.2)], solid: never },
  cabinet: { size: (p) => [num(p, "w", 1), num(p, "d", 0.45)], solid: always },
  extinguisher: { size: fixed(0.3, 0.2), solid: always },
  podiumSeat: { size: fixed(0.5, 0.5), solid: never },
  loftBed: { size: fixed(0.95, 2.05), solid: always },
  wardrobe: { size: fixed(0.9, 0.6), solid: always },
};

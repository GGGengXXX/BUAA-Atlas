import {serviceRooms,serviceBlocked,serviceStops} from "./dorm13-service-plan.ts";
/** 贡献者提供的三层示意图和东厅照片。仅公共空间，尺寸、楼梯坡度及西厅为估算。
 * 与专属立面共用校园米坐标，三层起跨门洞连通，四至七层暂沿用三层布局，待现场核对。 */
export type Point = [number, number];
export const verified = false;
import { H, levels, liftWall, liftDoors, cabinFloor } from "./dorm13-lift.ts";
export { H, levels, liftWall, liftDoors };
export const halls = [416, 479];
export const spines = [401, 495];
// 从庭院向南进东厅，左手为东，梯门朝南，与朝北的寝室门相对。两台并列，候梯厅尺寸按现场示意图估算。
export const liftPoint: Point = [484.8, 188.6];
export function liftAt13(x: number, z: number, y: number) {
  const f = levels.findIndex((h) => Math.abs(h - y) < 0.15);
  return f >= 0 &&
    x >= 482 &&
    x <= 487.6 &&
    z >= liftWall + 0.18 &&
    z <= liftPoint[1] + 0.2 &&
    flat(x, z, f)
    ? f + 1
    : 0;
}
export const outside: Point = [479, 179.5];
export type Rect = [number, number, number, number];
export const rooms: Rect[][] = levels.map((_, f) => {
  const r: Rect[] =
    f >= 2
      ? [[393, 505, 189.8, 192.2]]
      : [
          [393, 441.45, 189.8, 192.2],
          [456.15, 505, 189.8, 192.2],
        ];
  for (const [i, x] of spines.entries()) {
    const h = halls[i];
    r.push(
      [x - 1.2, x + 1.2, 176, 191],
      [i ? 484 : 393, i ? 504 : 407, 175.8, 178.1],
    );
    if (f === 0) r.push([h - 3, h + 3, i ? 181.6 : 182.8, 191]);
    if (f === 1) r.push([h - 3, h + 3, 187.8, 191]);
    if (f > 0) r.push([i ? 491 : x - 5, x + 5, 182.8, 185.1]);
  }
  // 首层入口左侧一直敞开到井道边，地面、墙体与步行范围共用边界。
  if (!f) r.push([482, 482.3, 181.6, liftWall]);
  r.push([482, 487.6, liftWall, 191], [487.6, 490.8, 188, 189.8]);
  r.push(...serviceRooms);
  return r;
});
export const stairs = spines.flatMap((x) =>
  levels.slice(0, -1).map((_, f) => ({ x: x + (f % 2 ? 3.1 : -3.1), f })),
);
export const riseAt = (z: number) =>
  Math.max(0, Math.min(1, (189.8 - z) / 4.7));
export function flat(x: number, z: number, f: number) {
  if (
    !f &&
    ((Math.abs(x - 479) < 1.27 && z >= 179.8 && z < 182) ||
      (Math.abs(x - 416) < 1.27 && z >= 181.4 && z < 183) ||
      (Math.abs(z - 191) < 0.97 &&
        ((x >= 441.4 && x <= 442.4) || (x >= 455.6 && x <= 456.2))))
  )
    return true;
  if (
    !f &&
    ((z < 182.1 && Math.abs(x - 479) < 3 && Math.abs(x - 479) > 1.27) ||
      (z < 183.2 && Math.abs(x - 416) < 3 && Math.abs(x - 416) > 1.27))
  )
    return false;
  if(serviceBlocked(x,z))return false;
  return rooms[f]?.some(([a, b, c, d]) => x >= a && x <= b && z >= c && z <= d);
}
export function surface(x: number, z: number, y: number): number | null {
  if (y < -0.45 || x < 392 || x > 506 || z < 165 || z > 199) return null;
  if (
    x >= 486.66 &&
    x <= 487.72 &&
    z >= 187.9 &&
    z <= 189.9 &&
    Math.abs(z - 188.9) > 0.76
  )
    return null;
  if (y < 0.55 && x >= 482 && x < 482.31 && z < 182.1) return null;
  if (cabinFloor(x, z, y)) return y;
  if (z >= liftWall && z < liftWall + 0.18 && x >= 482 && x <= 487.6)
    return null;
  // 东厅折返梯。中间栏杆只在半层平台断开，不能从两个梯段之间横穿。
  if (x > 487.68 && x < 490.72 && z >= 183.8 && z < 188) {
    if (z > 185.2 && Math.abs(x - 489.2) < 0.11) return null;
    const t = Math.min(1, (188 - z) / 2.8);
    const offset = ((x < 489.2 ? t : 2 - t) * H) / 2;
    const base = Math.round((y - offset) / H);
    const h = base * H + offset;
    return base >= 0 && base < levels.length - 1 && Math.abs(h - y) < 0.55
      ? h
      : null;
  }
  for (const s of stairs)
    if (Math.abs(x - s.x) < 0.86 && z > 185.1 && z < 189.8) {
      const h = H * (s.f + riseAt(z));
      if (Math.abs(y - h) < 0.55) return h;
    }
  const f = Math.round(y / H);
  return Math.abs(y - f * H) < 0.55 && flat(x, z, f) ? f * H : null;
}
export function inside13(x: number, z: number, y: number) {
  return surface(x, z, y) !== null;
}
export function crosses(a: Point, b: Point, y: number) {
  const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.09);
  for (let i = 0; i <= n; i++) {
    const t = i / (n || 1),
      x = a[0] + (b[0] - a[0]) * t,
      z = a[1] + (b[1] - a[1]) * t;
    const next = surface(x, z, y);
    if (next === null) return null;
    y = next;
  }
  return y;
}
// 路径只沿公共走廊和梯段，节点高度区分重叠楼层。
type Node = [Point, number];
const nodes: Node[] = [];
for (const [f, y] of levels.entries()) {
  for(const p of serviceStops)nodes.push([p,y]);
  for (const x of spines)
    for (const z of [177, 184, 191]) if (flat(x, z, f)) nodes.push([[x, z], y]);
  for (const x of liftDoors) nodes.push([[x, liftWall + 0.55], y]);
  for (const x of [488.4, 490]) {
    nodes.push([[x, 188.9], y]);
    if (f < levels.length - 1) nodes.push([[x, 184.55], y + H / 2]);
  }
  nodes.push([liftPoint, y], [[liftPoint[0], 191], y]);
  for (const x of halls) nodes.push([[x, 191], y]);
}
for (const s of stairs)
  nodes.push([[s.x, 191], s.f * H], [[s.x, 184], (s.f + 1) * H]);
nodes.push(
  [[416, 183], 0],
  [[479, 182], 0],
  [[456.4, 191], 0],
  [[441.2, 191], 0],
);
function linked([a, y]: Node, [b, h]: Node) {
  if (Math.abs(y - h) > 0.1 && Math.abs(a[0] - b[0]) > 1.72) return false;
  const end = crosses(a, b, y);
  return end !== null && Math.abs(end - h) < 0.12;
}
let links: boolean[][] | undefined;
export function indoorRoute(
  a: Point,
  b: Point,
  y: number,
  h: number,
): Point[] | null {
  links ??= nodes.map((a) => nodes.map((b) => linked(a, b)));
  const list: Node[] = [...nodes, [a, y], [b, h]],
    start = nodes.length,
    end = start + 1;
  const cost = list.map(() => Infinity),
    prev = list.map(() => -1),
    seen = new Set<number>();
  cost[start] = 0;
  while (true) {
    let i = -1;
    for (let j = 0; j < list.length; j++)
      if (!seen.has(j) && cost[j] < (i < 0 ? Infinity : cost[i])) i = j;
    if (i < 0) return null;
    if (i === end) break;
    seen.add(i);
    for (let j = 0; j < list.length; j++) {
      if (seen.has(j)) continue;
      const p = list[i][0],
        q = list[j][0],
        d = cost[i] + Math.hypot(p[0] - q[0], p[1] - q[1]);
      if (d < cost[j] && (links[i]?.[j] ?? linked(list[i], list[j]))) {
        cost[j] = d;
        prev[j] = i;
      }
    }
  }
  const path: Point[] = [];
  for (let i = end; i >= 0; i = prev[i]) path.unshift(list[i][0]);
  return path;
}
// 门外节点留在普通路网内，避免递归进入室内寻路。
export const exits: [Point, Point][] = [
  [[479, 182], outside],
  [
    [456.4, 191],
    [455, 191],
  ],
  [
    [441.2, 191],
    [443, 191],
  ],
  [
    [416, 183],
    [416, 181],
  ],
];

// 西看台的局部 u 朝东、v 朝南，原点在看台前缘中点。
// 平面沿用 OSM 579096423，楼梯与标高按校方照片估算。尺度对应图纸 A-01、A-02。
type Point = [number, number];
type Interval = [number, number];

const x = 389.95, z = 702.4, angle = Math.atan2(7.7, 174.6);
const c = Math.cos(angle), s = Math.sin(angle);
export const grandstandFrame = {
  x, z, angle, c, s,
  p(u: number, y: number, v: number): [number, number, number] {
    return [x + c * u + s * v, y, z - s * u + c * v];
  },
};
export function grandstandPoint(u: number, v: number): Point {
  const [east, , south] = grandstandFrame.p(u, 0, v);
  return [east, south];
}
function local(east: number, south: number): Point {
  return [c * (east - x) - s * (south - z), s * (east - x) + c * (south - z)];
}

export const halfLength = 87.2;
export const backEdge = -18.7;
export const stepRise = 0.17;
export const rowDepth = 0.8;
export const entryTread = 0.34;
export const rowsPerTier = 8;
export const tierRise = rowsPerTier * 2 * stepRise;
export const entryRun = rowsPerTier * 2 * entryTread;
export const entryWidth = 2.6;
export const aisleWidth = 1.7;
export const entryStairs = [-82.5, -22, 22, 82.5];
export const tierStairs = [-82.5, -62, -42, -22, 22, 42, 62, 82.5];
export const tierStarts = [-2.3, -10.7];
export const centerBox = { front: -15.1, halfWidth: 17.6, top: 11.55 };
export const officialsParapet = { u: -10.98, depth: 0.55, halfWidth: 16.7 };
export const rearPavilions = [-66, -41, 41, 66].map((v) => ({
  west: -22.65, east: backEdge, north: v - 3.75, south: v + 3.75,
}));
export const rearPavilionBarriers = rearPavilions.map(({ west, east, north, south }) => ({
  points: [grandstandPoint(west, north), grandstandPoint(east, north),
    grandstandPoint(east, south), grandstandPoint(west, south)],
}));
export const decks = [
  { west: tierStarts[0], east: 0, y: tierRise },
  { west: tierStarts[1], east: -8.7, y: 2 * tierRise },
  { west: backEdge, east: -17.1, y: 3 * tierRise },
];

export function betweenStairs(centers: number[], width: number): Interval[] {
  const spans: Interval[] = [];
  let start = -halfLength;
  for (const center of centers) {
    spans.push([start, center - width / 2]);
    start = center + width / 2;
  }
  spans.push([start, halfLength]);
  return spans;
}

export const crossRails = [
  { u: -0.08, y: decks[0].y, spans: betweenStairs(entryStairs, entryWidth) },
  { u: -8.66, y: decks[1].y, spans: betweenStairs(tierStairs, aisleWidth) },
  { u: -18.62, y: decks[2].y, spans: betweenStairs([], 0) },
];

// 清掉会伸进看台与后侧小屋的程序生成树冠，保留看台背后的绿化。
export function replacesGrandstandPlanting(east: number, south: number, radius: number) {
  const [u, v] = local(east, south);
  const crown = radius * 0.95;
  return (Math.abs(v) < halfLength && u + crown > backEdge && u < 0) ||
    rearPavilions.some(({ west, east, north, south }) =>
      u + crown > west && u - crown < east && v + crown > north && v - crown < south);
}

export const entrySideRails = entryStairs.flatMap((center) =>
  [-1, 1].map((side) => center + side * (entryWidth / 2 - 0.07)));
const railClearance = 0.11;
const contact = 1e-6;
export const maxGrandstandStep = 0.22;

function within(u: number, low: number, high: number) {
  return u >= low - contact && u <= high + contact;
}
function inStair(v: number, centers: number[], width: number) {
  return centers.some((center) => Math.abs(v - center) <= width / 2);
}
function stairHeight(run: number, tread: number, count: number) {
  return Math.min(count, Math.floor(Math.max(0, run + contact) / tread) + 1) * stepRise;
}

export function grandstandWalkSurface(east: number, south: number, previousY: number) {
  const [u, v] = local(east, south);
  if (!within(u, backEdge, entryRun) || Math.abs(v) > halfLength) return undefined;
  let y: number;
  if (u > 0) {
    if (!inStair(v, entryStairs, entryWidth)) return undefined;
    if (entrySideRails.some((edge) => Math.abs(v - edge) < railClearance)) return null;
    y = stairHeight(entryRun - u, entryTread, rowsPerTier * 2);
  } else {
    if (Math.abs(v) > halfLength - 0.19 ||
        (u < centerBox.front + 0.14 && Math.abs(v) < centerBox.halfWidth + 0.14) ||
        (Math.abs(u - officialsParapet.u) < officialsParapet.depth / 2 + 0.05 &&
          Math.abs(v) < officialsParapet.halfWidth + 0.08) ||
        crossRails.some((rail) => Math.abs(rail.u - u) < railClearance &&
          rail.spans.some(([a, b]) => within(v, a - railClearance, b + railClearance)))) return null;
    const deck = decks.find(({ west, east }) => within(u, west, east));
    if (deck) {
      y = deck.y;
    } else {
      const tier = u > decks[1].east ? 0 : 1;
      const run = tierStarts[tier] - u;
      y = decks[tier].y + (inStair(v, tierStairs, aisleWidth)
        ? stairHeight(run, rowDepth / 2, rowsPerTier * 2)
        : stairHeight(run, rowDepth, rowsPerTier) * 2);
    }
  }
  return Math.abs(y - previousY) <= maxGrandstandStep ? y : null;
}

// 斜着看楼梯时，前进通常同时带有横向分量。沿梯段走时在边缘滑动，横向输入仍可走入座席。
export function guideGrandstandStep(from: Point, to: Point): Point {
  const [u, v] = local(...from), [nextU, nextV] = local(...to);
  const forward = Math.abs(nextU - u);
  if (forward <= Math.abs(nextV - v)) return to;

  const approachesFlight = (west: number, east: number) =>
    within(u, west - 0.3, east + 0.3) || within(nextU, west, east);
  const entry = approachesFlight(0, entryRun);
  const tier = tierStarts.some((east) => approachesFlight(east - rowsPerTier * rowDepth, east));
  if (!entry && !tier) return to;

  const width = entry ? entryWidth : aisleWidth;
  const center = (entry ? entryStairs : tierStairs)
    .find((value) => Math.abs(v - value) <= width / 2 + contact);
  if (center === undefined) return to;

  const margin = entry ? 0.20 : railClearance + 0.02;
  const limit = Math.max(width / 2 - margin, Math.abs(v - center) - forward);
  const guidedV = Math.min(center + limit, Math.max(center - limit, nextV));
  return guidedV === nextV ? to : grandstandPoint(nextU, guidedV);
}

// 求线段在看台和梯脚包围盒内的参数区间，长路线只在这里逐步检查标高。
export function grandstandCrossing(from: Point, to: Point): Interval | null {
  const a = local(...from), b = local(...to);
  let enter = 0, leave = 1;
  for (const [axis, min, max] of [[0, backEdge, entryRun], [1, -halfLength, halfLength]]) {
    const delta = b[axis] - a[axis];
    if (Math.abs(delta) < contact) {
      if (!within(a[axis], min, max)) return null;
      continue;
    }
    const first = (min - a[axis]) / delta, last = (max - a[axis]) / delta;
    enter = Math.max(enter, Math.min(first, last));
    leave = Math.min(leave, Math.max(first, last));
    if (enter > leave) return null;
  }
  return [enter, leave];
}

function closest(v: number, centers: number[]) {
  return centers.reduce((best, value) => Math.abs(value - v) < Math.abs(best - v) ? value : best);
}

// 从任一可走踏面向下汇入地面。后通道在包厢两侧，通过分区梯回到贯通的中通道。
export function grandstandPathToGround(point: Point, floor: number): Point[] | null {
  if (floor < stepRise / 2 || grandstandWalkSurface(...point, floor) == null) return null;
  const [u, v] = local(...point);
  const entry = closest(v, entryStairs);
  const path: Point[] = [point];
  const add = (u: number, v: number) => path.push(grandstandPoint(u, v));
  if (u > 0) {
    add(u, entry);
  } else {
    const deck = decks.find(({ west, east }) => within(u, west, east));
    const aisle = closest(v, tierStairs);
    if (deck === decks[2] || u < decks[1].west) {
      add(u, aisle);
      add(-9.7, aisle);
      add(-9.7, entry);
    } else if (deck === decks[1]) {
      add(-9.7, v);
      add(-9.7, entry);
    } else if (u < decks[0].west) {
      add(u, aisle);
      add(-1.15, aisle);
    }
    add(-1.15, entry);
  }
  add(entryRun + 0.8, entry);
  return path;
}

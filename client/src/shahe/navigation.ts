import { areas, buildings, campusOutline, library, local, mirrorPyramids, rect, shaheBusStop, site, southGate, sportsCourtBounds, type Point } from "./data/campus.ts";
import { libraryFurniture, libraryWalls } from "./library-plan.ts";

const radius = 0.31;
const grid = 3.2;
const cell = 48;

type Edge = [Point, Point];
function edges(ring: Point[]): Edge[] {
  return ring.map((point, i) => [point, ring[(i + 1) % ring.length]!]);
}
export function inside([x, z]: Point, ring: Point[]) {
  let hit = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [a, b] = ring[i]!, [c, d] = ring[j]!;
    if ((b > z) !== (d > z) && x < (c - a) * (z - b) / (d - b) + a) hit = !hit;
  }
  return hit;
}
export function edgeDistance([x, z]: Point, [[a, b], [c, d]]: Edge) {
  const dx = c - a, dz = d - b;
  const t = Math.max(0, Math.min(1, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(x - a - t * dx, z - b - t * dz);
}
const campusEdges = edges(campusOutline);
const stop = shaheBusStop;
const shelterObstacles = [
  rect(stop.back - 0.11, stop.center - 7.28, stop.back + 0.12, stop.center + 7.28),
  ...stop.benches.map(([a, b]) => rect(stop.back - 0.62, stop.center + a, stop.back, stop.center + b)),
  ...stop.kiosks.map((v) => rect(stop.back - 0.35, stop.center + v - 0.46, stop.back, stop.center + v + 0.46)),
  rect(stop.back - 0.33, stop.center + stop.widePanel - 1.76, stop.back, stop.center + stop.widePanel + 1.76),
  ...stop.columns.map((v) => rect(stop.front - 0.085, stop.center + v - 0.08,
    stop.front + 0.085, stop.center + v + 0.08)),
  ...[-7.66, 7.66].flatMap((v) => [stop.front, stop.back].map((u) =>
    rect(u - 0.13, stop.center + v - 0.13, u + 0.13, stop.center + v + 0.13))),
];
const obstacles = [
  ...buildings.filter(({ id }) => id !== library.id).map(({ points }) => points),
  ...areas.filter(({ kind }) => kind === "water" || kind === "construction").map(({ points }) => points),
  ...[...libraryWalls, ...libraryFurniture].map((box) => rect(...box)),
  ...shelterObstacles,
  ...mirrorPyramids.map((u) => rect(u - 4, -17.3, u + 4, -10.7)),
  ...southGate.towers.flatMap(([u, , w]) => [
    rect(u! - w! / 2, southGate.v - 2.2, u! - w! / 2 + 1.72, southGate.v + 2.2),
    rect(u! + w! / 2 - 1.72, southGate.v - 2.2, u! + w! / 2, southGate.v + 2.2),
  ]),
  ...sportsCourtBounds.flatMap(([u, v, r, t]) => {
    const middle = (v + t) / 2;
    return [rect(u, v - 0.07, r, v + 0.07), rect(u, t - 0.07, r, t + 0.07),
      rect(r - 0.07, v, r + 0.07, t), rect(u - 0.07, v, u + 0.07, middle - 2.35),
      rect(u - 0.07, middle + 2.35, u + 0.07, t)];
  }),
  rect(15.6, 509.15, 38.2, 512.42), // 南门校名石
  rect(22.4, 327.3, 25.4, 330.3), // 大钟基座
];
const buckets = new Map<string, { ring: Point[]; border: Edge[] }[]>();
for (const ring of obstacles) {
  const x = ring.map((p) => p[0]), z = ring.map((p) => p[1]);
  const item = { ring, border: edges(ring) };
  for (let i = Math.floor((Math.min(...x) - radius) / cell); i <= Math.floor((Math.max(...x) + radius) / cell); i++) {
    for (let j = Math.floor((Math.min(...z) - radius) / cell); j <= Math.floor((Math.max(...z) + radius) / cell); j++) {
      const key = i + "," + j;
      if (!buckets.has(key)) buckets.set(key, []);
      buckets.get(key)!.push(item);
    }
  }
}
export function isWalkable(p: Point) {
  if (!p.every(Number.isFinite) || !inside(p, campusOutline)) return false;
  if (campusEdges.some((edge) => edgeDistance(p, edge) < radius)) return false;
  const nearby = buckets.get(Math.floor(p[0] / cell) + "," + Math.floor(p[1] / cell));
  return !nearby?.some(({ ring, border }) =>
    inside(p, ring) || border.some((edge) => edgeDistance(p, edge) < radius));
}
const distance = (p: Point, q: Point) => Math.hypot(p[0] - q[0], p[1] - q[1]);
export function canWalkSegment(from: Point, to: Point) {
  const steps = Math.max(1, Math.ceil(distance(from, to) / 0.48));
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    if (!isWalkable([from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t])) return false;
  }
  return true;
}

export function slideMove(position: Point, dx: number, dz: number): Point {
  const end: Point = [position[0] + dx, position[1] + dz];
  if (canWalkSegment(position, end)) return end;
  // 按校区主轴分解，沿成排楼墙和水池边滑动。
  const [u, v] = local(position), [uEnd, vEnd] = local(end);
  const candidates = [site(uEnd, v), site(u, vEnd)].sort((a, b) => distance(b, position) - distance(a, position));
  for (const p of candidates) if (canWalkSegment(position, p)) return p;
  let lo = 0, hi = 1;
  for (let i = 0; i < 6; i++) {
    const t = (lo + hi) / 2;
    if (canWalkSegment(position, [position[0] + dx * t, position[1] + dz * t])) lo = t;
    else hi = t;
  }
  return [position[0] + dx * lo, position[1] + dz * lo];
}

interface SearchNode { i: number; j: number; cost: number; rank: number; previous?: SearchNode }
const steps: Point[] = [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [-1, 1], [1, -1], [1, 1]];

class Queue {
  private nodes: SearchNode[] = [];
  push(node: SearchNode) {
    let i = this.nodes.length;
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (this.nodes[parent]!.rank <= node.rank) break;
      this.nodes[i] = this.nodes[parent]!;
      i = parent;
    }
    this.nodes[i] = node;
  }
  pop() {
    const head = this.nodes[0];
    const tail = this.nodes.pop();
    if (!tail || !this.nodes.length) return head;
    let i = 0;
    for (let child = 1; child < this.nodes.length; child = i * 2 + 1) {
      if (child + 1 < this.nodes.length && this.nodes[child + 1]!.rank < this.nodes[child]!.rank) child++;
      if (this.nodes[child]!.rank >= tail.rank) break;
      this.nodes[i] = this.nodes[child]!;
      i = child;
    }
    this.nodes[i] = tail;
    return head;
  }
}
const key = (i: number, j: number) => i * 4096 + j;
const world = ({ i, j }: { i: number; j: number }) => site(i * grid, j * grid);
const cached = new Map<number, boolean>();
function openCell(i: number, j: number) {
  const cellId = key(i, j);
  let open = cached.get(cellId);
  if (open === undefined) {
    open = isWalkable(world({ i, j }));
    cached.set(cellId, open);
  }
  return open;
}

function anchors(point: Point) {
  const [u, v] = local(point);
  const i = Math.round(u / grid), j = Math.round(v / grid);
  return [[0, 0], ...steps].map(([du, dv]) => ({ i: i + du!, j: j + dv! }))
    .filter((p) => openCell(p.i, p.j) && canWalkSegment(point, world(p)));
}

export function routeBetween(from: Point, to: Point): Point[] | null {
  if (canWalkSegment(from, to)) return distance(from, to) < 0.001 ? [from] : [from, to];
  if (!isWalkable(from) || !isWalkable(to)) return null;
  const goal = new Set(anchors(to).map(({ i, j }) => key(i, j)));
  if (!goal.size) return null;
  const pending = new Queue();
  const best = new Map<number, number>();
  for (const start of anchors(from)) {
    const p = world(start), cost = distance(from, p);
    best.set(key(start.i, start.j), cost);
    pending.push({ ...start, cost, rank: cost + distance(p, to) });
  }
  for (let next = pending.pop(); next; next = pending.pop()) {
    if (next.cost > best.get(key(next.i, next.j))!) continue;
    if (goal.has(key(next.i, next.j))) {
      const chain: Point[] = [to];
      for (let node: SearchNode | undefined = next; node; node = node.previous) chain.push(world(node));
      chain.push(from);
      chain.reverse();
      const smooth: Point[] = [from];
      for (let i = 0; i < chain.length - 1;) {
        let j = Math.min(i + 48, chain.length - 1);
        while (j > i + 1 && !canWalkSegment(chain[i]!, chain[j]!)) j--;
        smooth.push(chain[j]!);
        i = j;
      }
      return smooth.filter((p, i) => !i || distance(p, smooth[i - 1]!) > 0.001);
    }
    const p = world(next);
    for (const [di, dj] of steps) {
      const i = next.i + di, j = next.j + dj, id = key(i, j);
      const cost = next.cost + Math.hypot(di, dj) * grid;
      if (cost >= (best.get(id) ?? Infinity) || !openCell(i, j)) continue;
      const q = world({ i, j });
      if (!canWalkSegment(p, q)) continue;
      best.set(id, cost);
      pending.push({ i, j, cost, rank: cost + distance(q, to), previous: next });
    }
  }
  return null;
}

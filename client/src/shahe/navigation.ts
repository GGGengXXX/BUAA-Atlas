import { areas, buildings, campusOutline, library, local, mirrorPyramids, rect, shaheBusStop, site, southGate, sportsCourtBounds, type Point } from "./data/campus.ts";
import { boxAt, floorByHeight, libraryFloorAt, libraryStairs, librarySupport } from "./library-plan.ts";
import { newMainBusStopPlan } from "../campus/places/newmain/newmain-bus-stop-plan.ts";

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
const [busU, busV] = stop.parking;
const { width: busWidth, length: busLength } = newMainBusStopPlan.coach;
function stopHeight(point: Point) {
  const [u, v] = local(point), [left, north, right, south] = stop.platform;
  return left <= u && u <= right && north <= v && v <= south ? stop.platformHeight : 0;
}
export function shaheFloorAt(x: number, z: number, previous = 0) {
  return stopHeight([x, z]) || libraryFloorAt(x, z, previous);
}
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
  ...shelterObstacles,
  rect(busU - busWidth / 2, busV - busLength / 2, busU + busWidth / 2, busV + busLength / 2),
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
function onCampusGround(p: Point) {
  if (!p.every(Number.isFinite) || !inside(p, campusOutline)) return false;
  if (campusEdges.some((edge) => edgeDistance(p, edge) < radius)) return false;
  const nearby = buckets.get(Math.floor(p[0] / cell) + "," + Math.floor(p[1] / cell));
  return !nearby?.some(({ ring, border }) =>
    inside(p, ring) || border.some((edge) => edgeDistance(p, edge) < radius));
}
const distance = (p: Point, q: Point) => Math.hypot(p[0] - q[0], p[1] - q[1]);
const libraryEnvelope = rect(library.left-1,library.north-1,library.right+1,library.south+1);
const libMinX=Math.min(...libraryEnvelope.map(p=>p[0])), libMaxX=Math.max(...libraryEnvelope.map(p=>p[0]));
const libMinZ=Math.min(...libraryEnvelope.map(p=>p[1])), libMaxZ=Math.max(...libraryEnvelope.map(p=>p[1]));
const outsideLibrary=(a:Point,b:Point)=>
  Math.max(a[0],b[0])<libMinX || Math.min(a[0],b[0])>libMaxX ||
  Math.max(a[1],b[1])<libMinZ || Math.min(a[1],b[1])>libMaxZ;
function supportAt(p: Point, y: number) {
  const height=librarySupport(...p, y);
  return height===undefined ? (onCampusGround(p) ? 0 : null) : height;
}
export function isWalkable(p: Point, y = 0) {
  return p.every(Number.isFinite) && supportAt(p,y)!==null;
}

export function traceHeight(from: Point, to: Point, floor: number, levelOnly = false) {
  if (![...from,...to,floor].every(Number.isFinite)) return null;
  const outdoor=floor===0 && outsideLibrary(from,to);
  const count=Math.max(1,Math.ceil(distance(from,to)/(outdoor?0.48:0.27)));
  let height=floor;
  for (let i=0;i<=count;i++) {
    const t=i/count;
    const p:Point=[from[0]+(to[0]-from[0])*t,from[1]+(to[1]-from[1])*t];
    const next=outdoor ? (onCampusGround(p)?0:null):supportAt(p,height);
    if (next===null || (levelOnly && Math.abs(floor-next)>0.018)) return null;
    height=next;
  }
  return levelOnly || height !== 0 ? height : stopHeight(to);
}
export function canWalkSegment(from: Point, to: Point, y = 0) {
  return traceHeight(from,to,y)!==null;
}

export function slideMove(position: Point, dx: number, dz: number, y = 0): Point {
  const end: Point = [position[0] + dx, position[1] + dz];
  if (canWalkSegment(position, end,y)) return end;
  // 按校区主轴分解，沿成排楼墙、楼梯和水池边滑动。
  const [u, v] = local(position), [uEnd, vEnd] = local(end);
  const candidates = [site(uEnd, v), site(u, vEnd)].sort((a, b) => distance(b, position) - distance(a, position));
  for (const p of candidates) if (canWalkSegment(position, p,y)) return p;
  let lo = 0, hi = 1;
  for (let i = 0; i < 6; i++) {
    const t = (lo + hi) / 2;
    if (canWalkSegment(position, [position[0] + dx * t, position[1] + dz * t],y)) lo = t;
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
const cached = new Map<string, Map<number, boolean>>();
const libraryVicinity = [91, -10, 179, 118] as const;
const closeToLibrary = (p:Point) => {
  const [u,v]=local(p);
  return u>libraryVicinity[0] && u<libraryVicinity[2] && v>libraryVicinity[1] && v<libraryVicinity[3];
};

function levelRoute(from: Point, to: Point, y:number): Point[] | null {
  const clear = (a:Point,b:Point) => traceHeight(a,b,y,true)!==null;
  if (clear(from,to)) return distance(from,to)<0.001 ? [from] : [from,to];
  if (!clear(from,from) || !clear(to,to)) return null;
  const size = y!==0 || (closeToLibrary(from) && closeToLibrary(to)) ? 1.25 : grid;
  const world=({i,j}:{i:number;j:number})=>site(i*size,j*size);
  const cacheId=y+":"+size;
  const cellCache=cached.get(cacheId) ?? new Map<number,boolean>();
  cached.set(cacheId,cellCache);
  const openCell=(i:number,j:number)=>{
    const id=key(i,j);
    let result=cellCache.get(id);
    if (result===undefined) {
      const p=world({i,j});
      const floor=supportAt(p,y);
      result=floor!==null && Math.abs(y-floor)<=0.018;
      cellCache.set(id,result);
    }
    return result;
  };
  function anchors(point: Point) {
    const [u,v]=local(point);
    const x=Math.round(u/size), z=Math.round(v/size);
    const nodes=[];
    for (let i=x-2;i<=x+2;i++) {
      for (let j=z-2;j<=z+2;j++) {
        const node={i,j};
        if (openCell(i,j) && clear(point,world(node))) nodes.push(node);
      }
    }
    return nodes;
  }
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
        while (j > i + 1 && !clear(chain[i]!, chain[j]!)) j--;
        smooth.push(chain[j]!);
        i = j;
      }
      return smooth.filter((p, i) => !i || distance(p, smooth[i - 1]!) > 0.001);
    }
    const p = world(next);
    for (const [di, dj] of steps) {
      const i = next.i + di, j = next.j + dj, id = key(i, j);
      const cost = next.cost + Math.hypot(di, dj) * size;
      if (cost >= (best.get(id) ?? Infinity) || !openCell(i, j)) continue;
      const q = world({ i, j });
      if (!clear(p, q)) continue;
      best.set(id, cost);
      pending.push({ i, j, cost, rank: cost + distance(q, to), previous: next });
    }
  }
  return null;
}

// 角色在楼梯半途改选目的地时，先沿原楼梯接到某一层的前室。
function leaveStair(point:Point, y:number, desired:number) {
  const p=local(point);
  for (const stair of libraryStairs) {
    if (y<stair.lower.y-0.1 || y>stair.upper.y+0.1) continue;
    const flightIndex=stair.flights.findIndex(({box,low,high})=>boxAt(p,box,0.04)&&y>=low-0.15&&y<=high+0.15);
    const onLanding=stair.landing && Math.abs(y-stair.landing.y)<0.15 && boxAt(p,stair.landing.box,0.04);
    if (flightIndex<0 && !onLanding) continue;
    const up=desired>=y, path=stair.path.map(v=>site(...v));
    const points=[point];
    if (path.length===2) points.push(path[up?1:0]!);
    else if (onLanding) {
      points.push(...(up ? path.slice(3) : path.slice(0,3).reverse()));
    } else if (flightIndex===0) points.push(...(up ? path.slice(1) : path.slice(0,1)));
    else points.push(...(up ? path.slice(-1) : path.slice(0,-1).reverse()));
    let height=y;
    for (let i=1;i<points.length;i++) {
      const next=traceHeight(points[i-1]!,points[i]!,height);
      if (next===null) break;
      height=next;
    }
    const expected=(up?stair.upper:stair.lower).y;
    if (Math.abs(expected-height)<0.12) return { points, y:expected };
  }
  return null;
}

export function routeBetween(from: Point, to: Point, yFrom = 0, yTo = 0): Point[] | null {
  if (yFrom === stopHeight(from)) yFrom = 0;
  if (yTo === stopHeight(to)) yTo = 0;
  const dest=floorByHeight(yTo);
  let floor=floorByHeight(yFrom), at=from;
  const chain:Point[]=[from];
  if (Math.abs(yFrom-floor.y)>0.018) {
    const exit=leaveStair(from,yFrom,dest.y);
    if (!exit) return null;
    chain.push(...exit.points.slice(1));
    at=chain.at(-1)!;
    floor=floorByHeight(exit.y);
  }
  while (floor!==dest) {
    const up=floor.y<dest.y;
    const candidates=libraryStairs.filter(stair=>(up?stair.lower:stair.upper)===floor)
      .map(stair=>{
        const path=stair.path.map(p=>site(...p));
        if (!up) path.reverse();
        return {next:up?stair.upper:stair.lower,path};
      });
    const cost=(path:Point[])=>distance(at,path[0]!)+distance(to,path.at(-1)!)*0.45;
    candidates.sort((a,b)=>cost(a.path)-cost(b.path));
    let found=false;
    for (const {next,path} of candidates) {
      const approach=levelRoute(at,path[0]!,floor.y);
      if (!approach) continue;
      let height:number|null=floor.y;
      for (let i=1;i<path.length && height!==null;i++) height=traceHeight(path[i-1]!,path[i]!,height);
      if (height===null || Math.abs(height-next.y)>0.08) continue;
      chain.push(...approach.slice(1),...path.slice(1));
      floor=next;
      at=path.at(-1)!;
      found=true;
      break;
    }
    if (!found) return null;
  }
  const finish=levelRoute(at,to,dest.y);
  return finish ? [...chain,...finish.slice(1)] : null;
}

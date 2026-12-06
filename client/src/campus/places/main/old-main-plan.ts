import { buildings } from "../../data/geography.js";
import { mainYaw, foyerHeight } from "./main-front-plan.js";
import { threeBridgeDoor, threeLocal, threeWorld } from "../teaching/teaching-three/plan.ts";
import { PLAYER_RADIUS } from "../../../interiors/engine/nav.ts";

import { inRect, layoutCells, oldMainLocal, oldMainWorld, spanInRect,
  type Point, type Pose, type Rect, type Stair } from "./old-main-layout.ts";
import { oldMainLevels, oldMainSecondConnections, oldMainUpperFacadeCuts, oldMainUpperLocation,
  oldMainUpperPaths, oldMainUpperStairAt, oldMainUpperSurface, oldMainUpperViews } from "./old-main-upper-plan.ts";
export { oldMainWorld, oldMainLocal } from "./old-main-layout.ts";
const eps = 0.00001;
export const oldMainSecondFloor = oldMainLevels[1];
export const oldMainCeiling = 8.45;
export const oldMainVerified = false;
const second = oldMainSecondFloor;
const stepLimit = 0.22;


const corridors: Rect[] = [
  [-24, -54.3, -20.05, 53.95],
  [-86, -54.3, -15, -50.1],
  [-85.5, 49.7, -15.7, 53.95],
  [-23.38, -65.0, -19.45, -52.3],
  [-24.45, 51.4, -20.52, 64.1],
  [-22.3, 4.3, -14.35, 7.65],
  [-15.38, 1.65, -14.35, 7.65],
  [-13.05, 116.82, 53.2, 120.65],
];
const bridgeShapes = ["1390953496", "1390953493"].map((id) => {
  const ring = buildings.find((building) => building.id === id)!.points
    .map(([x, z]) => oldMainLocal(x, z));
  return { id, ring };
});
export const oldMainBridgeShapes = bridgeShapes;

export const oldMainRooms = [
  { name: "主北 · 研讨室", area: [-45.3, -61.6, -32.2, -54.61], door: [-40.08, -54.72, -38.42, -54.27] },
  { name: "主北 · 展陈室", area: [-67, -49.79, -53.2, -42.8], door: [-61.08, -50.14, -59.42, -49.67] },
  { name: "主楼 · 研讨室", area: [-19.73, -32.5, -4.05, -24.65], door: [-20.10, -29.68, -19.64, -27.96] },
  { name: "主楼 · 陈列室", area: [-19.73, 27.35, -4.15, 35.2], door: [-20.10, 29.75, -19.64, 31.47] },
  { name: "主南 · 研讨室", area: [-56.6, 54.26, -43.85, 61.3], door: [-50.85, 53.89, -49.15, 54.36] },
  { name: "主南 · 展陈室", area: [-72.4, 42, -60.45, 49.39], door: [-67.26, 49.29, -65.60, 49.75] },
  { name: "一号楼 · 西翼研讨室", area: [-8.6, 106.4, 5.6, 116.51], door: [-3.62, 116.42, -1.9, 116.87] },
  { name: "一号楼 · 二层房间", area: [13.8, 120.96, 27.2, 124.65], door: [19.6, 120.61, 21.32, 121.06] },
] satisfies { name: string; area: Rect; door: Rect }[];
export const oldMainRoomFixtures: { kind: "exhibit" | "table"; bounds: Rect }[] = [
  { kind: "table", bounds: [-45, -60.7, -40.9, -57.4] },
  { kind: "exhibit", bounds: [-65.9, -44.1, -57.5, -43] },
  { kind: "table", bounds: [-14.8, -31.75, -9.4, -29] },
  { kind: "exhibit", bounds: [-12.25, 33.8, -5.75, 34.98] },
  { kind: "table", bounds: [-55.75, 56.9, -51.4, 59.95] },
  { kind: "exhibit", bounds: [-71.35, 42.28, -64.15, 43.5] },
  { kind: "table", bounds: [0, 108.4, 4.5, 111.5] },
];
const flatAreas: Rect[] = [...corridors, ...oldMainSecondConnections,
  ...oldMainRooms.flatMap(({ area, door }) => [area, door])];
const foyerApproach: Rect = [-14.12, -1.24, -12.5, 1.24];
const lowerFlight: Rect = [-18.8, -1.24, -14.03, 1.24];
const upperFlight: Rect = [-18.8, 1.65, -15.10, 4.42];
const halfLanding: Rect = [-20.48, -1.24, -18.8, 4.42];
const middle = (foyerHeight + second) / 2;

function stairFlight(area: Rect, from: number, to: number, count: number, descendingX: boolean): Stair[] {
  return Array.from({ length: count }, (_, index) => {
    const [left, n, right, s] = area;
    const i = descendingX ? count - 1 - index : index;
    return {
      area: [left + (right - left) * i / count, n, left + (right - left) * (i + 1) / count, s],
      base: from + (to - from) * index / count - 0.24,
      y: from + (to - from) * (index + 1) / count,
    };
  });
}
export const oldMainStairs: Stair[] = [
  ...stairFlight(lowerFlight, foyerHeight, middle, 12, true),
  { area: halfLanding, y: middle, base: middle - 0.24 },
  ...stairFlight(upperFlight, middle, second, 12, false),
];
const threeDoorV = threeBridgeDoor.v;
const threeWest = threeBridgeDoor.u;
const threeStairEnd = -51.6;
const threeStairWidth = threeBridgeDoor.width / 2 - 0.06;
const threeJoin: Rect = [threeWest - 0.72, threeDoorV - threeStairWidth, threeStairEnd + 0.23, threeDoorV + threeStairWidth];
const threeFlight: Rect = [threeStairEnd - 3.12, threeJoin[1], threeStairEnd, threeJoin[3]];
export const oldMainThreeStairs: Stair[] = stairFlight(threeFlight, threeBridgeDoor.floor, second, 8, true);
export const oldMainThreeThreshold: Rect = [threeJoin[0], threeJoin[1], threeFlight[0], threeJoin[3]];
export const oldMainThreeEntry: Pose = { point: threeWorld(threeStairEnd + 0.65, threeDoorV), floor: threeBridgeDoor.floor };
export const oldMainFoyerEntry: Pose = { point: oldMainWorld(-11.9, 0), floor: foyerHeight };

function inRing([x, z]: Point, ring: Point[]) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [a, b] = ring[i], [c, d] = ring[j];
    if ((b > z) !== (d > z) && x < (c - a) * (z - b) / (d - b) + a) inside = !inside;
  }
  return inside;
}
const northTip: Rect = [-12.25, -113.35, -9.86, -108.78];
const southTip: Rect = [-13.2, 116.24, -10.7, 121.0];
const horizontalPad: Point[] = [[0, 0], [PLAYER_RADIUS, 0], [-PLAYER_RADIUS, 0], [0, PLAYER_RADIUS], [0, -PLAYER_RADIUS]];
const near = (x: number, z: number) => x > 799 && x < 965 && z > 145 && z < 401;
function onFlat(point: Point) {
  if (oldMainRoomFixtures.some(({ bounds }) => inRect(point, bounds, -PLAYER_RADIUS))) return false;
  return horizontalPad.every(([dx, dz]) => {
    const q: Point = [point[0] + dx, point[1] + dz];
    return flatAreas.some((r) => inRect(q, r)) || inRect(q, northTip) || inRect(q, southTip) ||
      bridgeShapes.some(({ ring }) => inRing(q, ring));
  });
}

export function oldMainStairAt(x: number, z: number, floor: number) {
  if (!near(x, z)) return false;
  const p = oldMainLocal(x, z);
  if (oldMainUpperStairAt(p, floor)) return true;
  if (floor < foyerHeight - stepLimit || floor > second + stepLimit) return false;
  const q = threeLocal(x, z);
  return [lowerFlight, upperFlight, halfLanding].some((r) => inRect(p, r, -0.26)) || inRect(q, threeFlight, -0.26);
}

/** 返回可落脚的楼面。null 为本段范围内的墙或无楼板，undefined 交回校园地面。 */
export function oldMainWalkSurface(x: number, z: number, previous: number): number | null | undefined {
  if (!near(x, z)) return undefined;
  const p = oldMainLocal(x, z);
  const upper = oldMainUpperSurface(p, previous);
  if (upper !== undefined) return upper;
  if (previous > second + stepLimit || previous < foyerHeight - stepLimit) return undefined;
  const q = threeLocal(x, z);
  if (previous >= threeBridgeDoor.floor - stepLimit && inRect(q, threeJoin)) {
    const step = oldMainThreeStairs.find(({ area }) => inRect(q, area));
    const height = step?.y ?? (q[0] < threeFlight[0] ? second : threeBridgeDoor.floor);
    return Math.abs(q[1] - threeDoorV) <= threeStairWidth - PLAYER_RADIUS &&
      Math.abs(height - previous) <= stepLimit + eps ? height : null;
  }
  for (const { area, y } of oldMainStairs) {
    if (inRect(p, area) && Math.abs(y - previous) <= stepLimit + eps) {
      const safe = horizontalPad.every(([a, b]) => {
        const sample: Point = [p[0] + a, p[1] + b];
        return [lowerFlight, upperFlight, halfLanding, foyerApproach].some((r) => inRect(sample, r)) ||
          flatAreas.some((r) => inRect(sample, r));
      });
      if (safe) return y;
    }
  }
  if (Math.abs(previous - second) <= stepLimit + eps && onFlat(p)) return second;
  if (Math.abs(previous - foyerHeight) <= stepLimit && inRect(p, foyerApproach) &&
      Math.abs(p[1]) < foyerApproach[3] - PLAYER_RADIUS) return foyerHeight;
  if (Math.abs(previous - second) <= stepLimit &&
      p[0] >= -91 && p[0] <= 54 && p[1] >= -115 && p[1] <= 125) return null;
  return undefined;
}

export function oldMainLocation(x: number, z: number, floor: number): string | null {
  if (oldMainWalkSurface(x, z, floor) == null) return null;
  const p = oldMainLocal(x, z);
  const upper = oldMainUpperLocation(p, floor);
  if (upper) return upper;
  if (inRect(threeLocal(x, z), threeJoin)) return "三号楼 · 西翼连廊入口";
  if (oldMainStairAt(x, z, floor) || inRect(p, foyerApproach)) return "老主楼 · 楼梯";
  const room = oldMainRooms.find(({ area }) => inRect(p, area));
  if (room) return room.name;
  if (p[1] > 113 && p[0] > -12) return "一号楼 · 二层走廊";
  if (p[1] < -63.5) return "北连廊 · 通往三号楼";
  if (p[1] > 62.8) return "南连廊 · 通往一号楼";
  return p[1] < -47 ? "主北 · 二层" : p[1] > 47 ? "主南 · 二层" : "老主楼 · 二层";
}

const pose = (x: number, z: number, floor: number = second): Pose => ({ point: oldMainWorld(x, z), floor });
const atNorthTurn = pose(-21.45, -111.12);
const atSouthTurn = pose(-21.5, 118.9);
const oldSpineX = -22.03;
const northSplit = pose(oldSpineX, -52.2), southSplit = pose(oldSpineX, 51.75);
const landingSplit = pose(oldSpineX, 6);
const home = [pose(oldSpineX, -9.15), pose(oldSpineX, -0.26), landingSplit];
const northBranch = [northSplit, pose(-85.2, -52.2)];
const southBranch = [southSplit, pose(-84.8, 51.75)];
const oneBranch = [pose(-10.1, 118.9), pose(52.1, 118.9)];
const lowerRooms = oldMainRooms.map(({ area, door }) => {
  const x = (door[0] + door[2]) / 2, z = (door[1] + door[3]) / 2;
  const px = Math.max(area[0] + 0.6, Math.min(area[2] - 0.6, x));
  const pz = Math.max(area[1] + 0.6, Math.min(area[3] - 0.6, z));
  const via = [2 * x - px, 2 * z - pz] as Point;
  let hub: Pose;
  if (z > 113) {
    hub = pose(via[0], 118.9);
    oneBranch.push(hub);
  } else if (z < -47) {
    hub = pose(via[0], -52.2);
    northBranch.push(hub);
  } else if (z > 47) {
    hub = pose(via[0], 51.75);
    southBranch.push(hub);
  } else {
    hub = pose(oldSpineX, via[1]);
    home.push(hub);
  }
  return [hub, pose(...via), pose(px, pz)];
});
const byX = (a: Pose, b: Pose) => a.point[0] - b.point[0];
const byZ = (a: Pose, b: Pose) => a.point[1] - b.point[1];
const paths = [
  [oldMainThreeEntry, { point: threeWorld(threeWest - 0.35, threeDoorV), floor: second },
    atNorthTurn, pose(-21.42, -63.2), northSplit, ...home.sort(byZ), southSplit,
    pose(-22.37, 63.3), atSouthTurn, ...oneBranch.sort(byX)],
  [oldMainFoyerEntry, pose(-13.8, 0, foyerHeight), pose(-19.55, 0, middle),
    pose(-19.55, 3.03, middle), pose(-14.79, 3.03), pose(-14.79, 6), landingSplit],
  northBranch.sort(byX), southBranch.sort(byX), ...lowerRooms, ...oldMainUpperPaths,
].map((path) => path.flatMap((p, i) => {
  const next = path[i + 1];
  if (!next || Math.abs(p.floor - next.floor) > 0.006) return [p];
  const dx = next.point[0] - p.point[0], dz = next.point[1] - p.point[1];
  const count = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 17));
  return Array.from({ length: count }, (_, j): Pose => j === 0 ? p :
    { point: [p.point[0] + dx * j / count, p.point[1] + dz * j / count], floor: p.floor });
}));
const nodes: Pose[] = [];
const index = new Map<string, number>();
function nodeIndex(p: Pose) {
  const key = [...p.point.map((n) => n.toFixed(4)), p.floor.toFixed(4)].join(",");
  const result = index.get(key);
  if (result !== undefined) return result;
  nodes.push(p);
  index.set(key, nodes.length - 1);
  return nodes.length - 1;
}
const edges = paths.flatMap((path) => path.slice(1).map((p, i) => [nodeIndex(path[i]), nodeIndex(p)]))
  .filter(([a, b]) => a !== b);
export function oldMainRoute(from: Pose, to: Pose, canTraverse: (from: Pose, to: Pose) => boolean): Point[] | null {
  if (canTraverse(from, to)) return [from.point, to.point];
  const graph = [...nodes, from, to];
  const start = nodes.length, end = start + 1;
  const network = [...edges];
  for (const extra of [start, end]) {
    const source = graph[extra];
    for (const [i, node] of nodes.entries()) {
      const distance = Math.hypot(source.point[0] - node.point[0], source.point[1] - node.point[1]);
      if (distance > (Math.abs(source.floor - node.floor) > 0.006 ? 8 : 20)) continue;
      if (canTraverse(source, node) && canTraverse(node, source)) network.push([extra, i]);
    }
  }
  const remaining = new Set(graph.keys());
  const distances = graph.map((_, i) => i === start ? 0 : Infinity);
  const previous = graph.map(() => -1);
  while (remaining.size) {
    const current = [...remaining].reduce((a, b) => distances[a] <= distances[b] ? a : b);
    if (!Number.isFinite(distances[current])) return null;
    if (current === end) {
      const path: Point[] = [];
      for (let i = end; i >= 0; i = previous[i]) path.unshift(graph[i].point);
      return path;
    }
    remaining.delete(current);
    for (const [a, b] of network) {
      const next = current === a ? b : current === b ? a : -1;
      if (!remaining.has(next)) continue;
      const p = graph[current].point, q = graph[next].point;
      const distance = distances[current] + Math.hypot(p[0] - q[0], p[1] - q[1]);
      if (distance < distances[next]) { distances[next] = distance; previous[next] = current; }
    }
  }
  return null;
}

const views = [
  { id: "old-main-second", name: "老主楼二层", p: pose(-22.03, 6), heading: mainYaw - Math.PI / 2 },
  { id: "old-main-north-bridge", name: "老主楼北连廊", p: pose(-21.45, -112.4), heading: mainYaw + Math.PI },
  { id: "old-main-south-bridge", name: "老主楼南连廊", p: pose(-21.5, 118.9), heading: mainYaw + Math.PI },
  { id: "old-main-teaching-one", name: "一号楼二层 · 西翼", p: pose(-5.1, 118.9), heading: mainYaw },
];
export const oldMainViews = [...views.map(({ p, ...view }) => ({
  ...view, ...p, category: "教学区 · 主楼室内",
  explicitCamera: "eye", pitch: 0.1, verified: oldMainVerified,
  detail: "沿现有两座连廊步行到三号楼和一号楼。门位、标高和房间布局为建模推定。",
  source: "https://zwb.buaa.edu.cn/info/1244/3982.htm",
})), ...oldMainUpperViews];

const bridgesMouths: Rect[] = [
  [-23.65, -65.08, -19.2, -64.94], [-24.7, 64.04, -20.35, 64.19],
  [-13.13, 116.6, -12.94, 120.9], [-15.44, 1.59, -15.06, 4.48],
  [-25.31, -2.52, -25.20, 2.42], [-20.17, -10.03, -14.4, -9.89],
];
export const oldMainInterior = (() => {
  const { slabs, walls } = layoutCells(flatAreas);
  return { slabs, walls: walls.filter(([a, b]) => !bridgesMouths.some((r) =>
    inRect([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], r))) };
})();

const facadeZones: Record<string, Rect[]> = {
  "265004775": [corridors[0]],
  "265004778": [corridors[0], corridors[3]],
  "265004779": [corridors[0], corridors[4]],
  "265004782": [southTip, [6.05, 116.82, 7.2, 120.65]],
  "1390953496": [corridors[3], [-12.25, -113.68, -9.86, -111.13]],
  "1390953493": [corridors[4], southTip],
};
export function oldMainFacadeCuts(id: string, a: Point, b: Point): [number, number, number, number][] {
  const upper = oldMainUpperFacadeCuts(id, a, b);
  const zones = facadeZones[id];
  if (!zones) return upper;
  const localA = oldMainLocal(...a), localB = oldMainLocal(...b);
  const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
  return [...zones.flatMap((r): [number, number, number, number][] => {
    const t = spanInRect(localA, localB, r);
    return t ? [[t[0] * length, t[1] * length, second - 0.012, 8.09]] : [];
  }), ...upper];
}

export function oldMainBridgeWindows(a: Point, b: Point) {
  const [x, z] = oldMainLocal(...a), [c, d] = oldMainLocal(...b);
  const length = Math.hypot(c - x, d - z);
  if (length < 12) return [];
  const count = Math.floor(length / 3.6), gap = length / count;
  return Array.from({ length: count }, (_, i) => {
    const mid = (i + 0.5) * gap;
    return { left: mid - 1.15, right: mid + 1.15, bottom: second + 0.82, top: second + 2.28 };
  });
}

// 近景树冠包含偏心枝叶，缩小紧贴连廊的树冠，保留树干的地图坐标。
export function oldMainBridgeTreeRadius(x: number, z: number, radius: number) {
  if (x < 853 || x > 900 || z < 145 || z > 403) return radius;
  const [px, pz] = oldMainLocal(x, z);
  let clear = radius * 1.65;
  for (const { ring } of bridgeShapes) {
    for (const [i, [a, b]] of ring.entries()) {
      const [c, d] = ring[(i + 1) % ring.length];
      const dx = c - a, dz = d - b;
      const t = Math.max(0, Math.min(1, ((px - a) * dx + (pz - b) * dz) / (dx * dx + dz * dz)));
      clear = Math.min(clear, Math.hypot(px - a - t * dx, pz - b - t * dz));
    }
  }
  return Math.max(0.85, clear / 1.65);
}

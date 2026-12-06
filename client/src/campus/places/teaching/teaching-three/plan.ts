import source from "../../../../../../art-source/teaching-three/structure.json" with { type: "json" };
import { parseLayout, type Layout } from "../../../../interiors/engine/layout.ts";
import { findPath, PLAYER_RADIUS } from "../../../../interiors/engine/nav.ts";

type Point = [number, number];
export type Rect = readonly [number, number, number, number];
type Axis = "u" | "v";
type RoomKind = "classroom" | "hall" | "vestibule" | "stair" | "lift" | "service" | "unlabelled";
interface Door { axis: Axis; fixed: number; center: number; width: number; inward: 1 | -1 }
interface Room { name: string; kind: RoomKind; area: Rect; door?: Door }
interface Wall { axis: Axis; fixed: number; from: number; to: number; doors: Door[]; thickness: number }
interface Desk { x: number; z: number; width: number; axis: Axis; facing: 1 | -1; bounds: Rect }
interface Flight { left: number; right: number; start: number; end: number; low: number; high: number }
interface Stair {
  name: string;
  opening: Rect;
  lower: Flight;
  upper: Flight;
  landing: Rect;
  middle: number;
  path: Point[];
}

export const threeVerified = source.verified;
export const threeId = source.buildingId;
export const threeOrigin = source.coordinates.atlasAnchorXZ as Point;
export const threeYaw = Math.atan2(0.9, 23.6);
const cos = Math.cos(threeYaw), sin = Math.sin(threeYaw);
const [x0, z0] = threeOrigin;
const rad = PLAYER_RADIUS;
const eps = 0.00001;
const stepLimit = 0.22;
const doorWidth = 1.48;
export const threeSlab = source.slabThickness;
const rect = ([a, b, c, d]: number[]): Rect => [a, b, c, d];
export const threeEnvelopes = [source.envelope.body, source.envelope.westWing, source.envelope.eastWing].map(rect);
export const threeRoofDeck = source.envelope.centralRoofDeck;
export const threeWingRoofDeck = source.envelope.wingRoofDeck;
export const threeLiftRect = rect(source.liftPlaceholder);
export const threeLiftLocal: Point = [(threeLiftRect[0] + threeLiftRect[2]) / 2, -25.8];
export const threePortico = source.portico;
export const threeSouthWall = source.portico.southWallV;
export const threeSouthDoors = [
  ...threePortico.doorU.map((u) => ({ u, width: 2.86, height: 3.25, secondary: false })),
  ...source.floors[0].southBand.filter((band) => band[3] === "vestibule").map(([a, b]) =>
    ({ u: (Number(a) + Number(b)) / 2, width: 1.90, height: 2.52, secondary: true })),
].sort((a, b) => a.u - b.u);
export const threeEntry = threeWorld(0, -8.1);
export const threeOutside = threeWorld(0, 2.72);
export const threeLiftPoint = threeWorld(...threeLiftLocal);
const [corridorNorth, corridorSouth] = source.mainCorridorV;
const corridorMid = (corridorNorth + corridorSouth) / 2;
const [bodyWest, bodyNorth, bodyEast, bodySouth] = threeEnvelopes[0];
const [shaftWest, shaftNorth, shaftEast, shaftSouth] = threeLiftRect;
const elevations = source.floors.map(({ finishedY }) => finishedY);
// 主北连廊贴在西翼中廊端部。此处的踏步和门口高度随连廊模型估算。
export const threeBridgeDoor = {
  u: threeEnvelopes[1][0], v: corridorMid, width: 2.64,
  floor: elevations[1], top: elevations[2] - threeSlab - 0.06,
};

export function threeWorld(u: number, v: number): Point {
  return [x0 + cos * u + sin * v, z0 - sin * u + cos * v];
}
export function threeLocal(x: number, z: number): Point {
  return [(x - x0) * cos - (z - z0) * sin, (x - x0) * sin + (z - z0) * cos];
}
function contains(rect: Rect, u: number, v: number, extra = 0) {
  return u >= rect[0] - extra - eps && u <= rect[2] + extra + eps &&
    v >= rect[1] - extra - eps && v <= rect[3] + extra + eps;
}
const midpoint = (a: number, b: number) => (a + b) / 2;
const length = (a: Point, b: Point) => Math.hypot(b[0] - a[0], b[1] - a[1]);
const poseAtDoor = ({ axis, fixed, center, inward }: Door, dist: number): Point =>
  axis === "u" ? [center, fixed + inward * dist] : [fixed + inward * dist, center];
const horizontal = (v: number, a: number, b: number, doors: Door[] = []): Wall =>
  ({ axis: "u", fixed: v, from: a, to: b, doors, thickness: source.wallSketchThickness.interior });
const vertical = (u: number, a: number, b: number, doors: Door[] = []): Wall =>
  ({ axis: "v", fixed: u, from: a, to: b, doors, thickness: source.wallSketchThickness.interior });
function roomDoor(axis: Axis, fixed: number, center: number, inward: 1 | -1, width = doorWidth): Door {
  return { axis, fixed, center, inward, width };
}
function room(name: string, kind: RoomKind, area: Rect, door?: Door): Room {
  return { name, kind, area, door };
}
function wallRect(wall: Wall, a: number, b: number): Rect {
  const lo = wall.fixed - wall.thickness / 2, hi = wall.fixed + wall.thickness / 2;
  return wall.axis === "u" ? [a, lo, b, hi] : [lo, a, hi, b];
}
export function wallParts(wall: Wall) {
  let from = wall.from;
  const parts: Rect[] = [];
  for (const { center, width } of wall.doors) {
    parts.push(wallRect(wall, from, center - width / 2));
    from = center + width / 2;
  }
  if (from < wall.to) parts.push(wallRect(wall, from, wall.to));
  return parts;
}
export const doorRect = (wall: Wall, door: Door): Rect =>
  wallRect(wall, door.center - door.width / 2, door.center + door.width / 2);
export function doorLeaf(wall: Wall, door: Door): Rect | null {
  if (wall.axis === "u" && wall.fixed === shaftSouth) return null;
  const [a, n, b, s] = doorRect(wall, door);
  return wall.axis === "u"
    ? [a + 0.035, door.inward > 0 ? s : n - 0.70, a + 0.097, door.inward > 0 ? s + 0.70 : n]
    : [door.inward > 0 ? b : a - 0.64, n + 0.035, door.inward > 0 ? b + 0.64 : a, n + 0.09];
}

export function subtractRect(rect: Rect, [a, b, c, d]: Rect): Rect[] {
  const [x, z, r, t] = rect;
  a = Math.max(a, x); b = Math.max(b, z); c = Math.min(c, r); d = Math.min(d, t);
  if (a >= c || b >= d) return [rect];
  return ([[x, z, a, t], [c, z, r, t], [a, z, c, b], [a, d, c, t]] as Rect[])
    .filter(([x1, z1, x2, z2]) => x2 - x1 > eps && z2 - z1 > eps);
}

function exteriorEdges(envelopes: Rect[]) {
  const walls: Wall[] = [];
  for (const axis of ["u", "v"] as const) {
    const i = axis === "u" ? 0 : 1, j = 1 - i;
    const positions = [...new Set(envelopes.flatMap((part) => [part[i], part[i + 2]]))].sort((a, b) => a - b);
    const bounds = new Set(envelopes.flatMap((part) => [part[j], part[j + 2]]));
    for (const fixed of bounds) {
      for (let k = 1; k < positions.length; k++) {
        const a = positions[k - 1], b = positions[k], mid = midpoint(a, b);
        const side = (offset: number) => envelopes.some((rect) => axis === "u"
          ? contains(rect, mid, fixed + offset) : contains(rect, fixed + offset, mid));
        const minus = side(-0.03), plus = side(0.03);
        if (minus === plus) continue;
        const thickness = source.wallSketchThickness.exterior;
        const doors = axis === "u" && fixed === bodySouth && minus && envelopes.length > 1
          ? threeSouthDoors.filter(({ u }) => u > a && u < b).map(({ u, width }) => roomDoor(axis, fixed, u, -1, width)) : [];
        walls.push({ axis, fixed: fixed + (plus ? 1 : -1) * thickness / 2, from: a, to: b, doors, thickness });
      }
    }
  }
  return walls;
}

function makeStairs(level: number): Stair[] {
  if (level >= elevations.length) return [];
  const low = elevations[level - 1], high = elevations[level], middle = midpoint(low, high);
  return source.stairs.map(({ name, void: bounds }) => {
    const [a, n, b, f] = bounds;
    const center = midpoint(a, b), turn = f - source.stairFlight.run - 0.75, start = f - 0.75;
    const lower = { left: a + 0.12, right: center - 0.13, start, end: turn, low, high: middle };
    const upper = { left: center + 0.13, right: b - 0.12, start: turn, end: start, low: middle, high };
    const west = midpoint(lower.left, lower.right), east = midpoint(upper.left, upper.right);
    const turnCenter = midpoint(n, turn);
    return { name, opening: [a, n, b, start], lower, upper, landing: [a, n, b, turn], middle,
      path: [[west, corridorMid], [west, turnCenter], [east, turnCenter], [east, corridorMid]] };
  });
}

export const stairSteps = source.stairFlight.stepsPerFlight;
export function flightTreads(flight: Flight) {
  const { left, right, start, end, low, high } = flight;
  return Array.from({ length: stairSteps }, (_, i) => {
    const a = start + (end - start) * i / stairSteps, b = start + (end - start) * (i + 1) / stairSteps;
    return { area: [left, Math.min(a, b), right, Math.max(a, b)] as Rect, y: low + (high - low) * (i + 1) / stairSteps };
  });
}

function designFloor(floor: (typeof source.floors)[number]) {
  const number = floor.number;
  const envelopes = number === 4 ? [threeEnvelopes[0]] : threeEnvelopes;
  const walls: Wall[] = [];
  const rooms: Room[] = [];
  const corridors: Rect[] = [[envelopes.at(1)?.[0] ?? bodyWest, corridorNorth, envelopes.at(2)?.[2] ?? bodyEast, corridorSouth]];
  const northKinds: RoomKind[] = ["stair", "service", "unlabelled", "lift", "stair", "unlabelled", "service", "stair"];
  source.northBand.forEach((name, i) => {
    const a = source.northBandU[i], b = source.northBandU[i + 1], kind = northKinds[i];
    const door = kind === "stair" ? undefined : roomDoor("u", corridorNorth, midpoint(a, b), -1);
    rooms.push(room(name, kind, [a, bodyNorth, b, corridorNorth], door));
    if (i > 0) walls.push(vertical(a, bodyNorth, corridorNorth));
    if (door) walls.push(horizontal(corridorNorth, a, b, [door]));
  });
  for (const [index, [start, end, name, kind]] of floor.southBand.entries()) {
    const a = Number(start), b = Number(end);
    if (index > 0) walls.push(vertical(a, corridorSouth, bodySouth));
    if (kind === "void") continue;
    const door = kind ? undefined : roomDoor("u", corridorSouth, midpoint(a, b), 1);
    rooms.push(room(String(name), kind === "hall" || kind === "vestibule" ? kind : "classroom",
      [a, corridorSouth, b, bodySouth], door));
    if (door) walls.push(horizontal(corridorSouth, a, b, [door]));
  }
  for (const [index, [a, n, b, s]] of envelopes.slice(1).entries()) {
    const seam = index === 0 ? b : a;
    walls.push(vertical(seam, bodyNorth, corridorNorth), vertical(seam, corridorSouth, bodySouth));
    if (floor.wingRooms) {
      const [northName, southName] = floor.wingRooms[index];
      const northDoor = roomDoor("u", corridorNorth, midpoint(a, b), -1);
      const southDoor = roomDoor("u", corridorSouth, midpoint(a, b), 1);
      rooms.push(room(northName, "classroom", [a, n, b, corridorNorth], northDoor),
        room(southName, "classroom", [a, corridorSouth, b, s], southDoor));
      walls.push(horizontal(corridorNorth, a, b, [northDoor]), horizontal(corridorSouth, a, b, [southDoor]));
      continue;
    }
    const grid = floor.wingGrids![index];
    const [l, r] = grid.branch;
    corridors.push([l, n, r, corridorNorth], [l, corridorSouth, r, s]);
    for (const [strip, north, south] of [[grid.outer, grid.northOuter, grid.southOuter],
      [grid.inner, grid.northInner, grid.southInner]] as const) {
      const [left, right] = strip;
      const onWest = right <= l + eps, divider = onWest ? right : left;
      for (const { labels, start, end, edge } of [
        { labels: north, start: n, end: corridorNorth, edge: corridorNorth },
        { labels: south, start: corridorSouth, end: s, edge: corridorSouth },
      ]) {
        const doors: Door[] = [];
        const depth = (end - start) / labels.length;
        for (const [i, label] of labels.entries()) {
          const startV = start + i * depth, endV = startV + depth;
          if (i > 0) walls.push(horizontal(startV, left, right));
          const door = roomDoor("v", divider, midpoint(startV, endV), onWest ? -1 : 1, 1.38);
          doors.push(door);
          rooms.push(room(label || "未标注房间", label ? "classroom" : "unlabelled", [left, startV, right, endV], door));
        }
        walls.push(horizontal(edge, left, right), vertical(divider, start, end, doors));
      }
    }
  }
  walls.push(vertical(shaftWest, shaftNorth, shaftSouth), vertical(shaftEast, shaftNorth, shaftSouth),
    horizontal(shaftNorth, shaftWest, shaftEast), horizontal(shaftSouth, shaftWest, shaftEast,
      [roomDoor("u", shaftSouth, threeLiftLocal[0], -1, 1.62)]));

  const stairs = makeStairs(number);
  const treads = stairs.map((stair) => ({ stair, steps: [...flightTreads(stair.lower), ...flightTreads(stair.upper)] }));
  // 楼梯前的楼层平台连通两梯段。楼板在梯段和半层平台上方断开。
  const stairOpenings = source.stairs.map(({ void: [a, n, b, f] }) => [a, n, b, f - 0.75] as Rect);
  const hallVoid = floor.hallVoid as Rect | undefined;
  const slabs = [...stairOpenings, ...(hallVoid ? [hallVoid] : [])]
    .reduce((pieces, cut) => pieces.flatMap((rect) => subtractRect(rect, cut)), envelopes);
  const desks = rooms.filter((room) => room.kind === "classroom").flatMap(classroomDesks);
  const exteriorWalls = exteriorEdges(number === 1 ? threeEnvelopes : envelopes)
    .map((wall) => {
      if (number === 1) return wall;
      const bridge = number === 2 && wall.axis === "v" &&
        Math.abs(wall.fixed - wall.thickness / 2 - threeBridgeDoor.u) < eps &&
        wall.from < threeBridgeDoor.v && wall.to > threeBridgeDoor.v;
      return { ...wall, doors: bridge ?
        [roomDoor("v", wall.fixed, threeBridgeDoor.v, 1, threeBridgeDoor.width)] : [] };
    });
  const blockers = [...walls.flatMap((wall) => [...wallParts(wall), ...wall.doors.flatMap((door) => {
    const leaf = doorLeaf(wall, door);
    return leaf ? [leaf] : [];
  })]),
    ...exteriorWalls.flatMap(wallParts),
    ...desks.map(({ bounds }) => bounds)];
  // 栏杆高度与洞口边缘共用；防止人物沿窗边或主廊斜切入挑空。
  if (hallVoid) {
    const [a, n, b, s] = hallVoid;
    blockers.push([a, n - 0.045, b, n + 0.045], [a, s - 0.045, b, s + 0.045]);
  }
  return { number, y: floor.finishedY, sourcePage: floor.sourcePage, envelopes, walls, rooms, desks, corridors,
    stairs, stairOpenings, treads, hallVoid, slabs, blockers, exteriorWalls,
    classrooms: rooms.filter((room) => room.kind === "classroom").map((room) => ({
      ...room, inside: poseAtDoor(room.door!, 0.75), outside: poseAtDoor(room.door!, -0.70),
    })),
  };
}

export function classroomFront({ area: [a, n, b, s], door }: Room) {
  const axis: Axis = door?.axis === "v" ? "v" : "u";
  const facing: 1 | -1 = axis === "v"
    ? (n <= -36.65 ? 1 : -1) : (a >= bodyEast - eps ? -1 : 1);
  const [lo, hi, acrossLo, acrossHi] = axis === "v" ? [n, s, a, b] : [a, b, n, s];
  return { axis, facing, lo, hi, acrossLo, acrossHi };
}

function classroomDesks(room: Room): Desk[] {
  const { axis, facing, lo, hi, acrossLo, acrossHi } = classroomFront(room);
  const result: Desk[] = [];
  const mid = midpoint(acrossLo, acrossHi), span = acrossHi - acrossLo;
  for (let run = lo + 1.57; run < hi - 1.55; run += 1.52) {
    if (room.door && Math.abs(run - room.door.center) < 1.36) continue;
    for (const side of [-1, 1]) {
      const width = Math.min(2.16, span / 2 - 1.65);
      if (width < 0.82) continue;
      for (let gap = 1.12 + width / 2; gap < span / 2 - width / 2 - 0.45; gap += width + 0.84) {
        const cross = mid + side * gap;
        const [x, z] = axis === "v" ? [cross, run] : [run, cross];
        const [rx, rz] = axis === "v" ? [width / 2, 0.58] : [0.58, width / 2];
        result.push({ x, z, axis, width, facing, bounds: [x - rx, z - rz, x + rx, z + rz] });
      }
    }
  }
  return result;
}

export const threeFloors = source.floors.map(designFloor);
export type ThreeFloor = (typeof threeFloors)[number];
export function threeLevel(height: number) {
  const index = elevations.findIndex((y) => Math.abs(height - y) < 0.002);
  return index + 1;
}
const allStairs = threeFloors.flatMap(({ treads }) => treads);
const stairOpenings = threeFloors[0].stairOpenings;
const nearBuilding = (x: number, z: number) => Math.abs(x - x0) < 61 && z > z0 - 41 && z < z0 + 4;
export function threeStairAt(x: number, z: number) {
  return nearBuilding(x, z) && stairOpenings.some((rect) => contains(rect, ...threeLocal(x, z), 0.19));
}

function allowedOnFloor(floor: ThreeFloor, u: number, v: number) {
  const threshold = floor.number === 1 && v >= threeSouthWall - 0.01 && v <= threeSouthWall + 0.36 &&
    threeSouthDoors.some((door) => Math.abs(u - door.u) < door.width / 2 - rad);
  return (threshold || floor.envelopes.some((rect) => contains(rect, u, v))) &&
    !floor.stairOpenings.some((rect) => contains(rect, u, v, -eps)) &&
    !(floor.hallVoid && contains(floor.hallVoid, u, v, rad)) &&
    !floor.blockers.some((rect) => contains(rect, u, v, rad));
}

/** undefined 表示交还校园步行，null 表示本楼的墙、家具或无楼板。 */
export function threeWalkSurface(x: number, z: number, previousY: number): number | null | undefined {
  if (!nearBuilding(x, z)) return undefined;
  const [u, v] = threeLocal(x, z);
  const threshold = v >= threeSouthWall - 0.01 && v <= threeSouthWall + 0.36 &&
    threeSouthDoors.some((door) => Math.abs(u - door.u) < door.width / 2);
  if (!threshold && !threeEnvelopes.some((rect) => contains(rect, u, v, 0.10))) return undefined;
  let best: number | null = null;
  let delta = stepLimit + eps;
  const consider = (y: number) => {
    const next = Math.abs(y - previousY);
    if (next <= delta) { delta = next; best = y; }
  };
  for (const floor of threeFloors) {
    if (Math.abs(floor.y - previousY) > stepLimit + eps) continue;
    if (allowedOnFloor(floor, u, v)) consider(floor.y);
  }
  if (stairOpenings.some((rect) => contains(rect, u, v))) {
    for (const { stair, steps } of allStairs) {
      if (!contains(stair.opening, u, v) || u < stair.opening[0] + rad || u > stair.opening[2] - rad ||
          v < stair.opening[1] + rad) continue;
      if (contains(stair.landing, u, v)) consider(stair.middle);
      for (const { area, y } of steps) {
        if (u < area[0] + rad * 0.5 || u > area[2] - rad * 0.5) continue;
        if (contains(area, u, v)) consider(y);
      }
    }
  }
  return best;
}

export function threeSecondaryEntryHeight(u: number, v: number) {
  if (v < threeSouthWall || v > threeSouthWall + 1.65 ||
      !threeSouthDoors.some((door) => door.secondary && Math.abs(u - door.u) <= 1.20)) return 0;
  return v < threeSouthWall + 0.64 ? 0.48 :
    Math.max(0, 0.48 - 0.12 * Math.ceil((v - (threeSouthWall + 0.64)) / 0.32));
}

export function threeElevatorAt(x: number, z: number, y: number) {
  const level = threeLevel(y);
  return level && nearBuilding(x, z) && contains(threeLiftRect, ...threeLocal(x, z), -0.20) ? level : 0;
}

export function threeLocation(x: number, z: number, height: number) {
  if (!nearBuilding(x, z)) return null;
  const [u, v] = threeLocal(x, z);
  if (!threeEnvelopes.some((rect) => contains(rect, u, v))) return null;
  const level = threeLevel(height);
  if (!level) {
    const stairIndex = stairOpenings.findIndex((rect) => contains(rect, u, v));
    return stairIndex >= 0 && threeWalkSurface(x, z, height) != null
      ? { level: 0, label: source.stairs[stairIndex].name } : null;
  }
  const floor = threeFloors[level - 1];
  if (!floor.envelopes.some((rect) => contains(rect, u, v))) return null;
  if (threeElevatorAt(x, z, height)) return { level, label: "电梯" };
  const room = floor.rooms.find(({ area }) => contains(area, u, v));
  return { level, label: room?.kind === "classroom" ? `${room.name} 教室` : room?.name || "主走廊" };
}

export function threeSpawn(level = 1, classroom?: string) {
  const floor = threeFloors[level - 1];
  if (!floor) return null;
  const room = floor.classrooms.find(({ name }) => name === classroom);
  if (classroom && !room) return null;
  const front = room && classroomFront(room);
  const heading = front ? threeYaw + (front.axis === "u" ? -front.facing * Math.PI / 2 : front.facing > 0 ? Math.PI : 0) :
    threeYaw + (level > 1 ? Math.PI : 0);
  return { point: room ? threeWorld(...room.inside) : level === 1 ? threeEntry : threeLiftPoint,
    floor: floor.y, heading, name: `三号楼 · ${room ? `${room.name} 教室` : `${level} 层`}` };
}

const storedNav = new Map<number, Layout>();
const gridStart: Point = [-57, -38];
const gridStep = 0.5;
const toGrid = ([u, v]: Point): Point => [u - gridStart[0], v - gridStart[1]];
const fromGrid = ([x, z]: Point): Point => [x + gridStart[0], z + gridStart[1]];
function getNav(floor: ThreeFloor) {
  const cached = storedNav.get(floor.number);
  if (cached) return cached;
  const grid = Array.from({ length: 83 }, (_, r) => Array.from({ length: 229 }, (_, c) =>
    allowedOnFloor(floor, gridStart[0] + c * gridStep, gridStart[1] + r * gridStep) ? "." : "#").join(""));
  const layout = parseLayout({ grid, spawns: { entrance: { at: [0, 0], facing: 0 } } });
  storedNav.set(floor.number, layout);
  return layout;
}
function clearFloor(floor: ThreeFloor, a: Point, b: Point) {
  const n = Math.max(1, Math.ceil(length(a, b) / 0.09));
  for (let i = 0; i <= n; i++) {
    if (!allowedOnFloor(floor, a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n)) return false;
  }
  return true;
}
function floorRoute(floor: ThreeFloor, from: Point, to: Point): Point[] | null {
  if (clearFloor(floor, from, to)) return [from, to];
  const raster = getNav(floor);
  const snap = (point: Point) => {
    const [u, v] = toGrid(point).map((value) => Math.round(value / gridStep) * gridStep);
    return [[0, 0], [0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5], [0.5, 0.5], [-0.5, 0.5], [0.5, -0.5], [-0.5, -0.5]]
      .map(([a, b]) => [u + a, v + b] as Point).filter((p) => clearFloor(floor, point, fromGrid(p)))
      .sort((a, b) => length(point, fromGrid(a)) - length(point, fromGrid(b)))[0];
  };
  const a = snap(from), b = snap(to);
  if (!a || !b) return null;
  const path = findPath(raster, a, b);
  if (!path) return null;
  const points = [from, fromGrid(a), ...path.map(fromGrid), to];
  return points.every((point, i) => !i || clearFloor(floor, points[i - 1], point)) ? points : null;
}

export function threeRoute(from: Point, to: Point, start: number, end: number): Point[] | null {
  const route: Point[] = [];
  let a = threeLocal(...from);
  const dir = Math.sign(end - start);
  for (let level = start; level !== end; level += dir) {
    const stair = threeFloors[Math.min(level, level + dir) - 1].stairs[1];
    const stairRoute = dir > 0 ? stair.path : [...stair.path].reverse();
    const approach = floorRoute(threeFloors[level - 1], a, stairRoute[0]);
    if (!approach) return null;
    route.push(...approach, ...stairRoute);
    a = stairRoute.at(-1)!;
  }
  const final = floorRoute(threeFloors[end - 1], a, threeLocal(...to));
  return final ? [...route, ...final].filter((p, i, list) => !i || length(list[i - 1], p) > eps)
    .map(([u, v]) => threeWorld(u, v)) : null;
}

import { mappedDoors } from "../../data/entrances.js";
import { fiveGradeHalfStorey } from "./student-five-market-plan.js";

export const fiveFloorCount = 7;
const storey = 3.05;
export const fiveResidenceHeight = (level) => fiveGradeHalfStorey + (level - 1) * storey;
export function fiveResidenceLevel(height) {
  const level = Math.round((height - fiveGradeHalfStorey) / storey) + 1;
  return level >= 1 && level <= fiveFloorCount &&
    Math.abs(height - fiveResidenceHeight(level)) < 0.08 ? level : 0;
}

export const [fiveX, fiveZ, fiveOutward] = mappedDoors["190427809"][0];
export const fiveYaw = ((fiveOutward + 180) * Math.PI) / 180;
const c = Math.cos(fiveYaw), s = Math.sin(fiveYaw);
export function fiveWorld(u, v) {
  return [fiveX + c * u + s * v, fiveZ - s * u + c * v];
}
export function fiveLocal(x, z) {
  return [(x - fiveX) * c - (z - fiveZ) * s, (x - fiveX) * s + (z - fiveZ) * c];
}
export function fiveRectangle(left, right, near, far) {
  return {
    left, right, near, far,
    points: [[left, near], [right, near], [right, far], [left, far]]
      .map(([u, v]) => fiveWorld(u, v)),
  };
}
function contains({ left, right, near, far }, u, v) {
  return u >= left && u <= right && v >= near && v <= far;
}

export const fiveCorridor = fiveRectangle(-19.96, 42.52, 6.23, 8.32);
export const fiveCorridorCenter = (fiveCorridor.near + fiveCorridor.far) / 2;
export const fiveVestibule = fiveRectangle(-1.58, 1.58, 0.27, 6.38);
export const fiveEntryHall = fiveRectangle(-1.38, 1.38, -0.16, 0.41);
const liftU = -3.56;
export const fiveLiftCabin = fiveRectangle(-4.62, -2.50, 2.47, 4.62);
export const fiveLiftApproach = fiveRectangle(-4.53, -2.59, 4.48, 6.37);
export const fiveElevatorPoint = fiveWorld(liftU, 3.54);
export const fiveElevatorHeading = fiveYaw + Math.PI;
export const fiveVestibuleJunction = fiveWorld(0, fiveCorridorCenter);
export const fiveLiftJunction = fiveWorld(liftU, fiveCorridorCenter);

export const fiveServicePassage = fiveRectangle(37.85, 39.45, -7.65, 6.42);
const passageU = (fiveServicePassage.left + fiveServicePassage.right) / 2;
function facility(id, label, kind, left, right, near, far) {
  const area = fiveRectangle(left, right, near, far);
  const u = (left + right) / 2, v = (near + far) / 2;
  const wash = kind === "wash";
  const entry = wash
    ? fiveRectangle(right - 0.16, fiveServicePassage.left + 0.10, v - 0.60, v + 0.60)
    : fiveRectangle(u - 0.60, u + 0.60, far - 0.14, fiveCorridor.near + 0.15);
  const point = fiveWorld(u, kind === "stair" ? far - 0.76 : wash ? v : 3.48);
  return { id, label, kind, area, entry, point, u, v };
}
export const fiveFacilities = [
  facility("west-stair", "西楼梯间", "stair", -19.88, -17.19, 0.35, 6.08),
  facility("toilet-lift", "电梯侧厕所", "toilet", 4.29, 6.68, 0.35, 6.08),
  facility("toilet-518", "518 对面厕所", "toilet", 12.08, 14.55, 0.35, 6.08),
  facility("inner-wash", "洗漱间 1", "wash", 35.35, 37.72, -3.42, 0.24),
  facility("outer-wash", "洗漱间 2", "wash", 35.35, 37.72, -7.50, -3.62),
  facility("east-stair", "东楼梯间", "stair", 39.61, 42.40, 0.35, 6.08),
];
export const fiveStairs = fiveFacilities.filter(({ kind }) => kind === "stair");

export function fiveWetRoomLayout({ kind, area }) {
  const { left, right, near, far } = area;
  if (kind === "wash") return {
    rows: [near + 0.29, far - 0.29], bowls: [left + 0.39, left + 1.09, left + 1.79],
    obstacles: [fiveRectangle(left, right, near, near + 0.57),
      fiveRectangle(left, right, far - 0.57, far)],
  };
  const stallEdge = left + 0.94;
  const stallPitch = (far - near - 0.76) / 5;
  const stalls = Array.from({ length: 5 }, (_, i) => {
    const start = near + stallPitch * i;
    return { start, end: start + stallPitch, center: start + stallPitch / 2 };
  });
  return {
    stallEdge, stalls, sink: far - 0.62, urinals: [far - 1.46, far - 2.22, far - 2.98],
    obstacles: [
      ...stalls.flatMap(({ start, center }) => [
        fiveRectangle(left, stallEdge, start - 0.035, start + 0.035),
        fiveRectangle(left, left + 0.55, center - 0.19, center + 0.19),
      ]),
      fiveRectangle(left, stallEdge, stalls.at(-1).end - 0.035, stalls.at(-1).end + 0.035),
      fiveRectangle(right - 0.52, right, far - 0.94, far - 0.30),
      ...[far - 1.46, far - 2.22, far - 2.98].map((v) =>
        fiveRectangle(right - 0.34, right, v - 0.22, v + 0.22)),
    ],
  };
}
const facilityObstacles = fiveFacilities.filter(({ kind }) => kind !== "stair")
  .flatMap((space) => fiveWetRoomLayout(space).obstacles);

export function fiveStairLayout({ area, u }) {
  const stepCount = 8;
  const rise = storey / (2 * stepCount);
  const bottom = area.far - 1.17, turn = area.near + 1.12;
  const treadDepth = (bottom - turn) / stepCount;
  const centerGap = 0.13;
  const lane = (left, right) => ({ left, right, u: (left + right) / 2 });
  return { stepCount, rise, bottom, turn, treadDepth,
    up: lane(area.left, u - centerGap), down: lane(u + centerGap, area.right) };
}

// Each plan coordinate can have several treads above one another. Retain the
// nearest reachable height so a player stays on their own flight at the turn.
export function fiveStairHeight(x, z, previousY) {
  if (previousY < fiveResidenceHeight(1) - 0.01 || previousY > fiveResidenceHeight(fiveFloorCount) + 0.01)
    return null;
  const [u, v] = fiveLocal(x, z);
  const stair = fiveStairs.find(({ area }) => contains(area, u, v));
  if (!stair) return null;
  const { stepCount, rise, bottom, turn, treadDepth, up, down } = fiveStairLayout(stair);
  let offset;
  if (v >= bottom) offset = 0;
  else if (v <= turn) offset = storey / 2;
  else {
    const step = Math.min(stepCount, 1 + Math.floor((bottom - v) / treadDepth));
    if (u <= up.right) offset = step * rise;
    else if (u >= down.left) offset = -step * rise;
    else return null;
  }
  const ground = fiveResidenceHeight(1);
  const height = ground + offset + Math.round((previousY - ground - offset) / storey) * storey;
  return height >= ground - 0.01 && height <= fiveResidenceHeight(fiveFloorCount) + 0.01 &&
    Math.abs(height - previousY) <= rise + 0.035 ? height : null;
}

export function inFiveStairwell(x, z) {
  const local = fiveLocal(x, z);
  return fiveStairs.some(({ area }) => contains(area, ...local));
}

export function inFiveStairFlight(x, z) {
  const [u, v] = fiveLocal(x, z);
  return fiveStairs.some((stair) => v < fiveStairLayout(stair).bottom && contains(stair.area, u, v));
}

export function fiveWalkStorey(height) {
  if (height < fiveResidenceHeight(1) - 0.01 || height > fiveResidenceHeight(fiveFloorCount) + 0.01) return 0;
  return Math.round((height - fiveResidenceHeight(1)) / storey) + 1;
}

const seatHeight = 0.375;
const beddingHeight = 1.908;
function bedStation(u, v, side, center, compact) {
  const transverse = compact ? 0.80 : 1;
  const chair = { u: u + side * (compact ? 0.25 : 0.47), v: v - 0.04, height: seatHeight };
  const innerBound = u + side * (compact ? 0.49 : 0.87);
  const outerBound = u - side * (compact ? 0.46 : 0.58);
  const standU = compact ? center - side * 0.13 : u + side * 1.06;
  const cameraU = compact ? center : u + side * 1.72;
  const pose = (u, v, height, yaw, cameraU, cameraV, cameraY, targetY) => ({
    point: fiveWorld(u, v), height, yaw,
    camera: fiveWorld(cameraU, cameraV), cameraY, targetY,
  });
  return {
    u, v, side, chair, beddingHeight, transverse,
    bounds: fiveRectangle(Math.min(innerBound, outerBound), Math.max(innerBound, outerBound),
      v - 0.99, v + 0.99),
    stand: fiveWorld(standU, v + 0.04),
    sit: pose(chair.u - side * 0.075, chair.v, chair.height, fiveYaw + side * Math.PI / 2,
      cameraU, chair.v + 1.18, 1.19, 0.86),
    sleep: {
      ...pose(u, v - 0.70, beddingHeight, fiveYaw,
        compact ? center : u + side * 1.51, v + 0.54, 2.55, 2.12),
      target: fiveWorld(u, v - 0.09),
    },
  };
}

function row(first, width, count, north, firstNumber) {
  return Array.from({ length: count }, (_, i) => {
    const left = first + width * i, right = left + width;
    const center = (left + right) / 2;
    const compact = north;
    const near = north ? 0.22 : fiveCorridor.far + 0.19;
    const far = north ? fiveCorridor.near - 0.19 : 14.43;
    const door = north ? (far + fiveCorridor.near) / 2 : (near + fiveCorridor.far) / 2;
    const balcony = north ? 1.54 : 13.06;
    const leaf = fiveRectangle(center + 0.625, center + 0.697,
      north ? far - 0.94 : near, north ? far : near + 0.94);
    const beds = [], stationInset = compact ? 0.54 : 0.69;
    for (const u of [left + stationInset, right - stationInset]) {
      for (const v of north ? [2.66, 4.67] : [9.63, 11.64]) {
        beds.push(bedStation(u, v, u < center ? 1 : -1, center, compact));
      }
    }
    return {
      north, left, right, center, near, far, door, balcony, beds, leaf,
      number: firstNumber + 2 * i,
      room: fiveRectangle(left + 0.08, right - 0.08, near, far),
      entry: fiveRectangle(center - 0.64, center + 0.64, door - 0.26, door + 0.26),
      panes: [
        fiveRectangle(left + 0.07, center - 0.73, balcony - 0.075, balcony + 0.075),
        fiveRectangle(center + 0.73, right - 0.07, balcony - 0.075, balcony + 0.075),
      ],
      corridorPoint: fiveWorld(center, fiveCorridorCenter),
      doorPoint: fiveWorld(center, door),
    };
  });
}
const room518DoorU = fiveFacilities.find((space) => space.id === "toilet-518").u;
const evenStart = -19.88;
const evenWestWidth = (room518DoorU - evenStart) / 8.5;
const evenEastStart = evenStart + 9 * evenWestWidth;
export const fiveRooms = [
  ...row(-17.10, 3, 4, true, 1),
  ...row(1.58, 2.63, 1, true, 9),
  ...row(6.76, (12.00 - 6.76) / 2, 2, true, 11),
  ...row(14.63, (35.07 - 14.63) / 8, 8, true, 15),
  ...row(evenStart, evenWestWidth, 9, false, 2),
  ...row(evenEastStart, (42.42 - evenEastStart) / 6, 6, false, 20),
];
export const fiveExampleRoom = fiveRooms.find((room) => !room.north && room.number === 10);
export const fiveRoomPoint = fiveWorld(fiveExampleRoom.center, fiveExampleRoom.near + 0.69);
export const fiveRoomHeading = fiveYaw + Math.PI;
export const fiveRoom518 = fiveRooms.find((room) => room.number === 18);
export const fiveRoom518View = fiveWorld(fiveRoom518.center, fiveCorridor.far - 0.17);

const shared = [fiveCorridor, fiveLiftCabin, fiveLiftApproach, fiveServicePassage,
  ...fiveFacilities.flatMap(({ area, entry }) => [area, entry]),
  ...fiveRooms.flatMap((r) => [r.room, r.entry])];
export const fiveResidenceAreas = {
  first: [...shared, fiveVestibule, fiveEntryHall],
  upper: shared,
};
export const fiveRoomObstacles = [...facilityObstacles,
  ...fiveRooms.flatMap((r) => [r.leaf, ...r.panes, ...r.beds.map((b) => b.bounds)])];
export function insideFiveResidence(x, z, level) {
  const [u, v] = fiveLocal(x, z);
  if (v < -7.65 || v > 14.43 || u < fiveCorridor.left || u > fiveCorridor.right) return false;
  const rooms = level === 1 ? fiveResidenceAreas.first : fiveResidenceAreas.upper;
  return rooms.some((area) => contains(area, u, v));
}
export function elevatorAt(x, z, height) {
  const level = fiveResidenceLevel(height);
  return level && contains(fiveLiftCabin, ...fiveLocal(x, z)) ? level : 0;
}

export function fiveRoomAt(u, v) {
  return fiveRooms.find((r) => contains(r.room, u, v));
}
export function fiveFurnitureAt(x, z, height) {
  if (!fiveResidenceLevel(height)) return null;
  const [u, v] = fiveLocal(x, z);
  const room = fiveRoomAt(u, v);
  if (!room) return null;
  let closest = null, reach = 1.22;
  for (const bed of room.beds) {
    const distance = Math.hypot(x - bed.stand[0], z - bed.stand[1]);
    if (distance < reach) {
      reach = distance;
      closest = bed;
    }
  }
  return closest;
}
export function fiveRoomLabel(x, z, level) {
  const [u, v] = fiveLocal(x, z);
  const room = fiveRoomAt(u, v);
  if (room) return `${level * 100 + room.number} 宿舍`;
  const facility = fiveFacilities.find(({ area }) => contains(area, u, v));
  if (facility) return facility.kind === "toilet" ? "厕所" : facility.label;
  if (contains(fiveServicePassage, u, v) && v < fiveCorridor.near) return "洗漱间通道";
  if (contains(fiveLiftCabin, u, v)) return "电梯";
  if (contains(fiveLiftApproach, u, v)) return "电梯厅";
  return "宿舍走廊";
}

// Any walkable position can reach the main corridor by the centre of its
// own doorway, opening or elevator approach, without a cross-floor path.
export function fiveRouteToCorridor(point) {
  const [u, v] = fiveLocal(...point);
  if (contains(fiveLiftCabin, u, v) || contains(fiveLiftApproach, u, v)) {
    return [point, fiveWorld(liftU, v), fiveLiftJunction];
  }
  if (contains(fiveVestibule, u, v) || contains(fiveEntryHall, u, v)) {
    return [point, fiveWorld(0, v), fiveVestibuleJunction];
  }
  const facility = fiveFacilities.find(({ area, entry }) => contains(area, u, v) || contains(entry, u, v));
  if (facility?.kind === "wash") {
    return [point, fiveWorld(u, facility.v), fiveWorld(passageU, facility.v),
      fiveWorld(passageU, fiveCorridorCenter)];
  }
  if (facility?.kind === "toilet") {
    const { stallEdge, stalls } = fiveWetRoomLayout(facility);
    const stall = u < stallEdge && stalls.find(({ start, end }) => v > start && v < end);
    const exitV = stall ? stall.center : v;
    return [point, fiveWorld(u, exitV), fiveWorld(facility.u, exitV), fiveWorld(facility.u, fiveCorridorCenter)];
  }
  if (facility) return [point, fiveWorld(facility.u, v), fiveWorld(facility.u, fiveCorridorCenter)];
  if (contains(fiveServicePassage, u, v)) return [point, fiveWorld(passageU, v), fiveWorld(passageU, fiveCorridorCenter)];
  const room = fiveRooms.find((r) => contains(r.room, u, v) || contains(r.entry, u, v));
  return room ? [point, fiveWorld(room.center, v), room.doorPoint, room.corridorPoint]
    : [point, fiveWorld(u, fiveCorridorCenter)];
}

export function fiveBalconyCuts(a, b, side) {
  const [aU] = fiveLocal(...a), [bU] = fiveLocal(...b);
  const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const along = (u) => ((u - aU) / (bU - aU)) * length;
  return fiveRooms.filter((r) => r.north === (side === "north")).flatMap((room) => {
    const lo = Math.min(along(room.left + 0.32), along(room.right - 0.32));
    const hi = Math.max(along(room.left + 0.32), along(room.right - 0.32));
    return Array.from({ length: fiveFloorCount }, (_, i) => {
      const y = fiveResidenceHeight(i + 1);
      return [lo, hi, y + 0.14, y + 2.59];
    });
  });
}

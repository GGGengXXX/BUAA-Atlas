import {gardenBarriers,gardenRoads} from "../places/garden-axis-plan.ts";
import {shopWalls} from "../places/drinks.js";
import { rackObstacle } from "../../basketball/ball-rack.ts";
import { inside13, crosses, indoorRoute, exits } from "../places/north/dorm13-plan.ts";
import {
  insideSouthTwenty,
  southTwentyCrosses,
  southTwentyEntry,
  southTwentyOutside,
  southTwentyRoute,
} from "../places/south-twenty/plan.ts";
import { dorm13, wings } from "../places/north/dorm13.ts";
import { courtyardFixtures, teachingGroundShapes } from "../places/teaching/teaching-blocks.js";
import { threeFloor } from "../places/teaching/teaching-three.js";
import { threeEntry, threeLocation, threeOutside, threeRoute,
  threeStairAt, threeWalkSurface } from "../places/teaching/teaching-three/plan.ts";
import { axisBarriers } from "../places/axis/axis-refinements.js";
import { zhixingObstacles } from "../places/zhixing/zhixing-plan.js";
import {
  newMainObstaclePoints,
  newMainPointBlocked,
  canTraverseNewMain,
  newMainFloor,
  newMainDeckPath,
  newMainStairPath,
  newMainNorthFoot,
} from "../places/newmain/newmain-stairs.js";
import { newMainBusStopObstacles } from "../places/newmain/newmain-bus-stop-plan.ts";
import { courtPassageRoads, courtFenceObstacles } from "../places/court-fences.js";
import {
  tdCourseRoads,
  tdFenceBarriers,
  tdEquipmentBarriers,
} from "../places/td-course.js";
import { mainGroundShape, mainObstacleDetails } from "../places/main/main-front-plan.js";
import { oldMainFoyerEntry, oldMainLocation, oldMainRoute, oldMainStairAt,
  oldMainThreeEntry, oldMainWalkSurface } from "../places/main/old-main-plan.ts";
import { oldMainMOutside } from "../places/main/old-main-upper-plan.ts";
import { walkingHeight } from "./walking-height.js";
import { museumApproachBarriers } from "../places/museum-access.js";
import { sportsApproachBarriers } from "../places/sports-detail.js";
import { stadiumGateRoads, stadiumPerimeterBarriers } from "../places/stadium/perimeter.ts";
import {
  grandstandCrossing, grandstandPathToGround, grandstandWalkSurface, guideGrandstandStep,
  maxGrandstandStep, rearPavilionBarriers,
} from "../places/stadium/grandstand-plan.ts";
import {
  fiveFloor,
  fiveMarketObstacles,
  fiveMarketStreetHoles,
  fiveMarketWalkHoles,
  marketEntranceFor,
  marketPathToHall,
  marketStairObstacles,
} from "../places/student-five/student-five-market-plan.js";
import { fiveLobbyLanding, fiveLobbyObstacles } from "../places/student-five/student-five-lobby.js";
import {
  fiveResidenceAreas,
  fiveResidenceLevel,
  fiveRoomObstacles,
  fiveRouteToCorridor,
  fiveStairHeight,
  fiveVestibuleJunction,
  fiveWalkStorey,
  insideFiveResidence,
  inFiveStairFlight,
  inFiveStairwell,
} from "../places/student-five/student-five-plan.js";
import {
  inDormBasement,
  canTraverseNorthPlaza,
  northPlazaRoute,
} from "../places/north/north-plaza.js";
import { campusWalkingRoads as roads, mainPassages } from "../places/main/main-passages.js";
import { areas, buildings, campusOutline } from "../data/geography.js";
import { northPortalSupports, newMainPodiumGround, newMainATowerGround } from "../places/newmain/podium.js";
import {
  NEW_MAIN_CONCOURSE_BRIDGES, canTraverseNewMainConcourse, newMainConcourseContains, newMainConcourseFloorAtHeight,
  routeThroughNewMainConcourse,
} from "../places/newmain/newmain-concourse.js";
import { zoneAt } from "./zones.js";

// All positions are [east, south] in local campus metres.
// routeBetween(stops[9].approach, stops[0].approach) walks from 东门 to 主楼.
// slideMove(position, dx, dy) applies a continuous swept movement, with wall sliding.
const EPS = 1e-7;
const CELL = 42;
const distance = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
const interpolate = (a, b, t) => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
];
const valid = (p) =>
  Array.isArray(p) && p.length === 2 && p.every(Number.isFinite);

function edges(ring) {
  return ring.map((a, i) => {
    const b = ring[(i + 1) % ring.length];
    return {
      a,
      b,
      minX: Math.min(a[0], b[0]),
      minY: Math.min(a[1], b[1]),
      maxX: Math.max(a[0], b[0]),
      maxY: Math.max(a[1], b[1]),
    };
  });
}

function makePolygon(shape) {
  const points = shape.points;
  return {
    boundary: edges(points),
    holes: (shape.holes || []).map(edges),
    top: shape.top,
    minX: Math.min(...points.map((p) => p[0])),
    minY: Math.min(...points.map((p) => p[1])),
    maxX: Math.max(...points.map((p) => p[0])),
    maxY: Math.max(...points.map((p) => p[1])),
  };
}
const campus = makePolygon({ points: campusOutline });
const fiveBuilding = buildings.find((b) => b.id === "190427809");
const fiveLayers = [
  { layer: "street", holes: fiveMarketStreetHoles },
  { layer: "market", holes: fiveMarketWalkHoles },
  { layer: "first", holes: fiveResidenceAreas.first.map((a) => a.points) },
  { layer: "upper", holes: fiveResidenceAreas.upper.map((a) => a.points) },
].map(({ layer, holes }) => ({ ...makePolygon({ ...fiveBuilding, holes }), layer }));
function layerFor(floor) {
  const level = fiveWalkStorey(floor);
  return level > 1 ? "upper" : level === 1 ? "first" : floor < 0 ? "market" : "street";
}
function applies(barrier, layer, floor) {
  if (barrier.top !== undefined && floor >= barrier.top) return false;
  return !barrier.layer || barrier.layer === layer ||
    (barrier.layer === "residential" && (layer === "first" || layer === "upper"));
}
// The upper bridge has no ground collision. The validated ground-level podium
// parts remove its northern opening, the seven towers and their inner courtyard.
const barriers = [
  ...gardenBarriers,
  ...buildings
    .filter(
      (b) =>
        ![
          "553445440",
          "190427809",
          "r7940925-p1",
          "1368385740",
          "1368385730",
          "1368385731",
        ].includes(b.id) && !mainPassages.some((p) => p.buildingId === b.id),
    )
    .flatMap((b) =>
      b.id === dorm13
        ? wings.map((points) => ({ points }))
        : b.id === "553445438"
        ? [newMainATowerGround]
        : teachingGroundShapes(b),
    ),
  ...courtyardFixtures,
  ...mainPassages.flatMap((p) => p.supports),
  ...newMainPodiumGround,
  ...northPortalSupports,
  ...axisBarriers,
  ...zhixingObstacles,
  ...tdFenceBarriers,
  ...tdEquipmentBarriers,
  ...courtFenceObstacles,
  ...shopWalls,
  rackObstacle,
  ...newMainObstaclePoints.map((points) => ({ points })),
  ...newMainBusStopObstacles,
  ...mainObstacleDetails,
  ...museumApproachBarriers,
  ...sportsApproachBarriers,
  ...stadiumPerimeterBarriers,
  ...rearPavilionBarriers,
  ...fiveLobbyObstacles,
  ...marketStairObstacles,
  ...areas.filter((a) => a.kind === "water"),
].map((b) =>
  makePolygon(b.id === "265004775" ? mainGroundShape(b) : b),
);
barriers.push(...fiveLayers, ...fiveRoomObstacles.map((b) => ({
  ...makePolygon(b), layer: "residential",
})), ...fiveMarketObstacles.map((b) => ({
  ...makePolygon(b), layer: "market",
})));

const cellMap = new Map();
const cellKey = (x, y) => x + "," + y;
for (const b of barriers) {
  for (let y = Math.floor(b.minY / CELL); y <= Math.floor(b.maxY / CELL); y++)
    for (
      let x = Math.floor(b.minX / CELL);
      x <= Math.floor(b.maxX / CELL);
      x++
    ) {
      const key = cellKey(x, y);
      if (!cellMap.has(key)) cellMap.set(key, []);
      cellMap.get(key).push(b);
    }
}

// 1 inside, 0 on the outline, -1 outside. Boundary contact allows a character
// to slide along a wall without entering the interior.
function ringLocation(p, ring) {
  const [x, y] = p;
  let inside = false;
  for (const { a, b, minX, minY, maxX, maxY } of ring) {
    if (y < minY - EPS || y > maxY + EPS) continue;
    const dx = b[0] - a[0],
      dy = b[1] - a[1];
    const cross = dx * (y - a[1]) - dy * (x - a[0]);
    if (
      x >= minX - EPS &&
      x <= maxX + EPS &&
      Math.abs(cross) <= EPS * Math.max(1, Math.abs(dx) + Math.abs(dy))
    )
      return 0;
    if (a[1] > y !== b[1] > y && x < a[0] + (dx * (y - a[1])) / dy)
      inside = !inside;
  }
  return inside ? 1 : -1;
}

function inObstacle(p, b) {
  if (p[0] < b.minX || p[0] > b.maxX || p[1] < b.minY || p[1] > b.maxY)
    return false;
  return (
    ringLocation(p, b.boundary) === 1 &&
    b.holes.every((r) => ringLocation(p, r) < 0)
  );
}

export function isWalkable(p, floor = 0) {
  if (!valid(p)) return false;
  const grandstand = grandstandWalkSurface(...p, floor);
  if (grandstand !== undefined) return grandstand !== null;
  const oldMain = oldMainWalkSurface(...p, floor);
  if (oldMain != null) return true;
  const teachingThree = threeWalkSurface(...p, floor);
  if (teachingThree !== undefined) return teachingThree !== null;
  if (oldMain === null) return false;
  return inside13(...p,floor)||insideSouthTwenty(...p,floor)||outsideWalkable(p,floor);
}
function outsideWalkable(p,floor){
  const zone = zoneAt(p[0], p[1], floor);
  if (zone) return zone.walkable(p[0], p[1]);
  const concourse = newMainConcourseFloorAtHeight(floor);
  if (concourse && p[0] > 812 && p[0] < 1064 && p[1] > 590 && p[1] < 808) {
    if (newMainConcourseContains(...p, concourse)) return true;
    if (concourse > 2) return false;
  }
  if (ringLocation(p, campus.boundary) < 0) return false;
  if (newMainPointBlocked(...p)) return false;
  if (fiveWalkStorey(floor) && inFiveStairwell(...p) && fiveStairHeight(...p, floor) === null)
    return false;
  if (floor < -1.9 && inDormBasement(...p)) return true;
  const nearby =
    cellMap.get(cellKey(Math.floor(p[0] / CELL), Math.floor(p[1] / CELL))) ||
    [];
  const layer = layerFor(floor);
  return !nearby.some((b) => applies(b, layer, floor) && inObstacle(p, b));
}

function trace(a, b, floor = 0) {
  const dx = b[0] - a[0],
    dy = b[1] - a[1],
    len2 = dx * dx + dy * dy;
  const x0 = Math.min(a[0], b[0]),
    y0 = Math.min(a[1], b[1]);
  const x1 = Math.max(a[0], b[0]),
    y1 = Math.max(a[1], b[1]);
  const events = [{ t: 0 }, { t: 1 }];
  function event(t, edge) {
    if (t >= -EPS && t <= 1 + EPS)
      events.push({ t: Math.max(0, Math.min(1, t)), edge });
  }
  function cross(ring) {
    for (const e of ring) {
      if (
        x0 > e.maxX + EPS ||
        x1 < e.minX - EPS ||
        y0 > e.maxY + EPS ||
        y1 < e.minY - EPS
      )
        continue;
      const ex = e.b[0] - e.a[0],
        ey = e.b[1] - e.a[1];
      const qx = e.a[0] - a[0],
        qy = e.a[1] - a[1],
        det = dx * ey - dy * ex;
      if (Math.abs(det) < EPS) {
        if (len2 > EPS && Math.abs(qx * dy - qy * dx) < EPS) {
          event((qx * dx + qy * dy) / len2, e);
          event(((qx + ex) * dx + (qy + ey) * dy) / len2, e);
        }
        continue;
      }
      const u = (qx * dy - qy * dx) / det;
      if (u >= -EPS && u <= 1 + EPS) event((qx * ey - qy * ex) / det, e);
    }
  }
  cross(campus.boundary);
  // Testing boxes once is cheaper than enumerating all street-crossed grid
  // cells, especially for long edge-to-edge route requests.
  const layer = layerFor(floor);
  for (const barrier of barriers) {
    if (
      !applies(barrier, layer, floor) ||
      x0 > barrier.maxX + EPS ||
      x1 < barrier.minX - EPS ||
      y0 > barrier.maxY + EPS ||
      y1 < barrier.minY - EPS
    )
      continue;
    cross(barrier.boundary);
    for (const ring of barrier.holes) cross(ring);
  }
  events.sort((a, b) => a.t - b.t);
  const cuts = [];
  for (const e of events) {
    const last = cuts[cuts.length - 1];
    if (last && Math.abs(last.t - e.t) <= EPS) {
      if (e.edge) last.edges.push(e.edge);
    } else cuts.push({ t: e.t, edges: e.edge ? [e.edge] : [] });
  }
  const spans = [];
  for (let i = 0; i + 1 < cuts.length; i++) {
    const start = cuts[i],
      end = cuts[i + 1];
    spans.push({
      start: start.t,
      end: end.t,
      edges: start.edges,
      // 室外长线段按建筑外轮廓切分，不能用落在楼内走廊的中点放行整段。
      open: outsideWalkable(interpolate(a, b, (start.t + end.t) / 2), floor),
    });
  }
  return spans;
}

function levelPassage(a, b, floor) {
  return canTraverseNewMain(a, b, floor) && canTraverseNorthPlaza(a, b, floor);
}
// 起点或终点在室内 zone 里：按 0.1 米步长逐点检查（zone 与校园的交界处也能平滑衔接）。
function zoneSegment(from, to, floor) {
  const steps = Math.max(1, Math.ceil(distance(from, to) / 0.1));
  for (let i = 0; i <= steps; i++)
    if (!isWalkable(interpolate(from, to, i / steps), floor)) return false;
  return true;
}
const touchesZone = (from, to, floor) =>
  valid(from) && valid(to) && (zoneAt(from[0], from[1], floor) || zoneAt(to[0], to[1], floor));

function touchesNewMainConcourse(from, to, floor) {
  const level = newMainConcourseFloorAtHeight(floor);
  return level && valid(from) && valid(to) &&
    (newMainConcourseContains(...from, level) || newMainConcourseContains(...to, level)) ? level : null;
}
function crossesNewMainMouth(inside, outside) {
  return NEW_MAIN_CONCOURSE_BRIDGES.some(({ point, deckPoint }) => {
    if (distance(inside, point) > 1.8 || distance(outside, point) > 1.8) return false;
    const dx = deckPoint[0] - point[0], dz = deckPoint[1] - point[1];
    const along = ([x, z]) => (x - point[0]) * dx + (z - point[1]) * dz;
    return along(inside) <= EPS && along(outside) >= -EPS;
  });
}
function concourseSegment(from, to, floor, level) {
  if (canTraverseNewMainConcourse(from, to, level)) return true;
  if (level !== 2) return false;
  const steps = Math.max(1, Math.ceil(distance(from, to) / 0.09));
  let last = from, lastInside = newMainConcourseContains(...from, level);
  for (let i = 0; i <= steps; i++) {
    const point = interpolate(from, to, i / steps);
    const inside = newMainConcourseContains(...point, level);
    if (inside !== lastInside &&
        !(inside ? crossesNewMainMouth(point, last) : crossesNewMainMouth(last, point))) return false;
    if (!inside && (Math.abs(newMainFloor(...point, floor) - floor) > 0.01 ||
        !isWalkable(point, floor))) return false;
    last = point;
    lastInside = inside;
  }
  return true;
}

function touchesTeachingThree(from, to, floor) {
  return valid(from) && valid(to) && (threeWalkSurface(...from, floor) !== undefined ||
    threeWalkSurface(...to, floor) !== undefined);
}
function teachingThreeSegment(from, to, floor) {
  const steps = Math.max(1, Math.ceil(distance(from, to) / 0.08));
  for (let i = 0; i <= steps; i++) {
    const point = interpolate(from, to, i / steps);
    const support = oldMainWalkSurface(...point, floor) ?? threeWalkSurface(...point, floor);
    if (support === null || (support === undefined && !isWalkable(point, floor))) return false;
    floor = support ?? threeFloor(...point);
  }
  return true;
}

function touchesOldMain(from, to, floor) {
  return valid(from) && valid(to) && (oldMainWalkSurface(...from, floor) != null ||
    oldMainWalkSurface(...to, floor) != null || oldMainStairAt(...from, floor) || oldMainStairAt(...to, floor));
}
function oldMainSegment(from, to, floor) {
  const count = Math.max(1, Math.ceil(distance(from, to) / 0.075));
  for (let i = 0; i <= count; i++) {
    const point = interpolate(from, to, i / count);
    if (!isWalkable(point, floor)) return null;
    const next = walkingHeight(...point, floor);
    if (Math.abs(next - floor) > 0.22) return null;
    floor = next;
  }
  return floor;
}
const oldMainRouteSegment = (from, to) => {
  const end = oldMainSegment(from.point, to.point, from.floor);
  return end !== null && Math.abs(end - to.floor) < 0.012;
};

function grandstandSegment(from, to, floor, [enter, leave]) {
  const length = distance(from, to);
  const pad = Math.min(0.5, 0.025 / Math.max(length, EPS));
  const start = Math.max(0, enter - pad), end = Math.min(1, leave + pad);
  const first = interpolate(from, to, start), last = interpolate(from, to, end);
  if (start > 0 && (!isWalkable(from, floor) || !trace(from, first, floor).every((span) => span.open)))
    return false;

  const samples = Math.max(1, Math.ceil((end - start) * length / 0.055));
  let onStand = false;
  for (let i = 0; i <= samples; i++) {
    const p = interpolate(first, last, i / samples);
    const support = grandstandWalkSurface(...p, floor);
    if (support === null) return false;
    if (support !== undefined) {
      floor = support;
      onStand = true;
    } else {
      if (onStand && Math.abs(floor) > maxGrandstandStep) return false;
      if (onStand) floor = 0;
      if (!isWalkable(p, floor)) return false;
      onStand = false;
    }
  }
  return end === 1 || (isWalkable(to, floor) && trace(last, to, floor).every((span) => span.open));
}

export function canWalkSegment(from, to, floor = 0) {
  if(!valid(from)||!valid(to))return false;
  if (touchesOldMain(from, to, floor)) return oldMainSegment(from, to, floor) !== null;
  if (touchesTeachingThree(from, to, floor)) return teachingThreeSegment(from, to, floor);
  const a=inside13(...from,floor),b=inside13(...to,floor);
  if(a||b){
    if(a&&crosses(from,to,floor)!==null)return true;
    if(floor>.45||a===b)return false;
    return zoneSegment(from,to,floor);
  }
  const a20 = insideSouthTwenty(...from, floor), b20 = insideSouthTwenty(...to, floor);
  if (a20 || b20) {
    if (a20 && southTwentyCrosses(from, to, floor) !== null) return true;
    if (floor > 0.45 || a20 === b20) return false;
    return zoneSegment(from, to, floor);
  }
  const concourse = touchesNewMainConcourse(from, to, floor);
  if (concourse) return concourseSegment(from, to, floor, concourse);
  if (touchesZone(from, to, floor)) return zoneSegment(from, to, floor);
  if (!levelPassage(from, to, floor)) return false;
  const grandstand = grandstandCrossing(from, to);
  if (grandstand) return grandstandSegment(from, to, floor, grandstand);
  if (!isWalkable(from, floor) || !isWalkable(to, floor)) return false;
  return (
    distance(from, to) < EPS ||
    trace(from, to, floor).every((span) => span.open)
  );
}

export function slideMove(from, dx, dy, floor = 0, manualInput = false) {
  if(!valid(from)||!Number.isFinite(dx)||!Number.isFinite(dy))return from;
  if(inside13(...from,floor)||inside13(from[0]+dx,from[1]+dy,floor)){
    for(const p of [[from[0]+dx,from[1]+dy],[from[0]+dx,from[1]],[from[0],from[1]+dy]])
      if(canWalkSegment(from,p,floor))return p;
    return from;
  }
  if (insideSouthTwenty(...from, floor) || insideSouthTwenty(from[0] + dx, from[1] + dy, floor)) {
    for (const p of [[from[0] + dx, from[1] + dy], [from[0] + dx, from[1]], [from[0], from[1] + dy]])
      if (canWalkSegment(from, p, floor)) return p;
    return from;
  }
  const destination = [from[0] + dx, from[1] + dy];
  if (touchesOldMain(from, destination, floor)) {
    const length = Math.hypot(dx, dy);
    const walkingOnStairs = oldMainStairAt(...from, floor) || oldMainStairAt(...destination, floor);
    const scale = walkingOnStairs && length > 0.16 ? 0.16 / length : 1;
    const x = from[0] + dx * scale, z = from[1] + dy * scale;
    for (const to of [[x, z], [x, from[1]], [from[0], z]])
      if (oldMainSegment(from, to, floor) !== null) return to;
    return from;
  }
  if (touchesTeachingThree(from, destination, floor)) {
    const length = Math.hypot(dx, dy);
    // 台阶附近每帧最多横跨一级，步行高度使用上一帧的踏面。
    if (length > 0.16 && (threeStairAt(...from) || threeStairAt(...destination))) {
      dx *= 0.16 / length;
      dy *= 0.16 / length;
    }
    for (const to of [[from[0] + dx, from[1] + dy], [from[0] + dx, from[1]], [from[0], from[1] + dy]])
      if (teachingThreeSegment(from, to, floor)) return to;
    return from;
  }
  const concourse = touchesNewMainConcourse(from, destination, floor);
  if (concourse || touchesZone(from, destination, floor)) {
    for (const to of [[from[0] + dx, from[1] + dy], [from[0] + dx, from[1]], [from[0], from[1] + dy]])
      if (concourse ? concourseSegment(from, to, floor, concourse) : zoneSegment(from, to, floor))
        return to;
    return from;
  }
  if (!isWalkable(from, floor) || !Number.isFinite(dx) || !Number.isFinite(dy))
    return from;
  let length = Math.hypot(dx, dy);
  if (length < EPS) return from;
  if (grandstandCrossing(from, destination)) {
    // 一帧内最多走过一个踏面，步行高度和碰撞依次落到同一级。
    const scale = Math.min(1, 0.22 / length);
    const target = [from[0] + dx * scale, from[1] + dy * scale];
    const guided = manualInput ? guideGrandstandStep(from, target) : target;
    for (const to of [guided, [guided[0], from[1]], [from[0], guided[1]]])
      if (canWalkSegment(from, to, floor)) return to;
    return from;
  }
  // Let walkingHeight settle on the next tread before moving across another.
  if (length > 0.24 && fiveWalkStorey(floor) &&
      (inFiveStairFlight(...from) || inFiveStairFlight(from[0] + dx, from[1] + dy))) {
    dx *= 0.24 / length;
    dy *= 0.24 / length;
    length = 0.24;
  }
  const to = [from[0] + dx, from[1] + dy];
  if (!levelPassage(from, to, floor)) {
    for (const side of [
      [from[0] + dx, from[1]],
      [from[0], from[1] + dy],
    ])
      if (distance(from, side) > EPS && canWalkSegment(from, side, floor))
        return side;
    return from;
  }
  const obstruction = trace(from, to, floor).find((s) => !s.open);
  if (!obstruction) return isWalkable(to, floor) ? to : from;
  const safe = interpolate(
    from,
    to,
    Math.max(0, obstruction.start - 0.015 / length),
  );
  const rest = [to[0] - safe[0], to[1] - safe[1]];
  let result = safe,
    best = 0;
  for (const e of obstruction.edges) {
    const tx = e.b[0] - e.a[0],
      ty = e.b[1] - e.a[1],
      len = Math.hypot(tx, ty);
    if (len < EPS) continue;
    const ux = tx / len,
      uy = ty / len,
      travel = rest[0] * ux + rest[1] * uy;
    const candidate = [safe[0] + ux * travel, safe[1] + uy * travel];
    const next = trace(safe, candidate, floor).find((s) => !s.open);
    const pos = next
      ? interpolate(
          safe,
          candidate,
          Math.max(0, next.start - 0.015 / Math.max(Math.abs(travel), EPS)),
        )
      : candidate;
    const moved = distance(safe, pos);
    if (
      moved > best &&
      isWalkable(pos, floor) &&
      levelPassage(from, pos, floor)
    ) {
      best = moved;
      result = pos;
    }
  }
  return result;
}

let network;
function getNetwork() {
  if (network) return network;
  const points = [],
    links = [],
    segments = [],
    originalNodes = new Map();
  function node(p, shared) {
    const key = p[0] + "," + p[1];
    if (shared && originalNodes.has(key)) return originalNodes.get(key);
    const id = points.length;
    points.push(p);
    links.push([]);
    if (shared) originalNodes.set(key, id);
    return id;
  }
  for (const road of [...roads,...gardenRoads, ...tdCourseRoads, ...courtPassageRoads, ...stadiumGateRoads]) {
    for (let j = 1; j < road.points.length; j++) {
      const a = road.points[j - 1],
        b = road.points[j];
      if (distance(a, b) < EPS) continue;
      // Only the source's shared vertices create junctions. A geometric crossing
      // or a close endpoint on another road never creates an artificial link.
      const intervals = [];
      for (const span of trace(a, b))
        if (span.open) {
          const tail = intervals[intervals.length - 1];
          if (tail && Math.abs(tail.end - span.start) < EPS)
            tail.end = span.end;
          else intervals.push({ start: span.start, end: span.end });
        }
      for (const { start, end } of intervals) {
        const p = start === 0 ? a : interpolate(a, b, start),
          q = end === 1 ? b : interpolate(a, b, end);
        const len = distance(p, q);
        if (
          len < 0.025 ||
          !canTraverseNewMain(p, q, 0) ||
          !canTraverseNewMain(q, p, 0)
        )
          continue;
        const u = node(p, start === 0),
          v = node(q, end === 1);
        links[u].push([v, len]);
        links[v].push([u, len]);
        segments.push({ a: p, b: q, u, v, len });
      }
    }
  }
  network = { points, links, segments };
  return network;
}

function projection(p, edge) {
  const { a, b, len } = edge;
  const t = Math.max(
    0,
    Math.min(
      1,
      ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) /
        (len * len),
    ),
  );
  const point = t === 0 ? a : t === 1 ? b : interpolate(a, b, t);
  return { edge, t, point, distance: distance(p, point) };
}

function nearest(p, visible) {
  if (!valid(p)) return null;
  const candidates = getNetwork().segments.map((e) => projection(p, e));
  candidates.sort((a, b) => a.distance - b.distance);
  return candidates.find((c) => !visible || canWalkSegment(p, c.point)) || null;
}

// A geometric projection for map picking; inputs inside a building or outside
// the campus are valid here. Paths themselves require two walkable endpoints.
export function nearestRoad(point) {
  const snap = nearest(point, false);
  return snap ? [...snap.point] : null;
}

function distinct(points) {
  const out = [];
  for (const p of points)
    if (!out.length || distance(p, out[out.length - 1]) > EPS) out.push([...p]);
  return out;
}

// A courtyard or junction can touch several independently surveyed road segments.
// Include all nearby visible entrances in the route cost instead of committing to one.
function streetEntries(point) {
  const sorted = getNetwork()
    .segments.map((edge) => projection(point, edge))
    .sort((a, b) => a.distance - b.distance);
  const near = [];
  for (const c of sorted) {
    if (near.length && c.distance > near[0].distance + 24) break;
    if (canWalkSegment(point, c.point)) near.push(c);
  }
  return near;
}
function streetRoute(from, to) {
  const starts = streetEntries(from),
    ends = streetEntries(to);
  if (!starts.length || !ends.length) return null;
  const { links, points } = getNetwork(),
    n = points.length;
  const cost = new Float64Array(n).fill(Infinity),
    prev = new Int32Array(n).fill(-1),
    entry = new Array(n),
    visited = new Uint8Array(n);
  let best = Infinity,
    tail = null,
    exitNode = -1,
    sameEdge = null;
  const endsAt = new Map();
  function sides(c) {
    return [
      [c.edge.u, c.t * c.edge.len],
      [c.edge.v, (1 - c.t) * c.edge.len],
    ];
  }
  for (const c of ends)
    for (const [v, along] of sides(c)) {
      const extra = c.distance + along;
      if (extra < (endsAt.get(v)?.extra ?? Infinity))
        endsAt.set(v, { extra, c });
    }
  for (const c of starts) {
    for (const e of ends)
      if (c.edge === e.edge) {
        const len = c.distance + Math.abs(c.t - e.t) * c.edge.len + e.distance;
        if (len < best) {
          best = len;
          sameEdge = [from, c.point, e.point, to];
        }
      }
    for (const [v, along] of sides(c)) {
      if (c.distance + along < cost[v]) {
        cost[v] = c.distance + along;
        entry[v] = c;
      }
    }
  }
  while (true) {
    let here = -1,
      cheapest = best;
    for (let v = 0; v < n; v++)
      if (!visited[v] && cost[v] < cheapest) {
        here = v;
        cheapest = cost[v];
      }
    if (here < 0) break;
    visited[here] = 1;
    const end = endsAt.get(here);
    if (end && cheapest + end.extra < best) {
      best = cheapest + end.extra;
      tail = end.c;
      exitNode = here;
      sameEdge = null;
    }
    for (const [v, along] of links[here])
      if (cheapest + along < cost[v]) {
        cost[v] = cheapest + along;
        prev[v] = here;
        entry[v] = entry[here];
      }
  }
  if (sameEdge) return distinct(sameEdge);
  if (exitNode < 0) return null;
  const chain = [];
  for (let v = exitNode; v >= 0; v = prev[v]) chain.push(points[v]);
  return distinct([
    from,
    entry[exitNode].point,
    ...chain.reverse(),
    tail.point,
    to,
  ]);
}
// An unmapped courtyard may need a turn around a wing before a street is visible.
// Search visible corners of solid footprints; every candidate leg uses the same
// continuous collision test as the keyboard controller.
function courtyardRoute(from, to, margin) {
  const minX = Math.min(from[0], to[0]) - margin,
    maxX = Math.max(from[0], to[0]) + margin;
  const minY = Math.min(from[1], to[1]) - margin,
    maxY = Math.max(from[1], to[1]) + margin;
  const nodes = [from, to];
  for (const b of barriers) {
    if (b.maxX < minX || b.minX > maxX || b.maxY < minY || b.minY > maxY)
      continue;
    for (const ring of [b.boundary, ...b.holes])
      for (let i = 0; i < ring.length; i++) {
        const { a, b: q } = ring[i],
          p = ring[(i + ring.length - 1) % ring.length].a;
        if (a[0] < minX || a[0] > maxX || a[1] < minY || a[1] > maxY) continue;
        const left = distance(p, a),
          right = distance(a, q);
        if (!left || !right) continue;
        const dx = (p[0] - a[0]) / left + (q[0] - a[0]) / right,
          dy = (p[1] - a[1]) / left + (q[1] - a[1]) / right;
        const length = Math.hypot(dx, dy);
        if (length < 0.05) continue;
        for (const s of [-0.19, 0.19]) {
          const corner = [a[0] + (s * dx) / length, a[1] + (s * dy) / length];
          if (isWalkable(corner)) nodes.push(corner);
        }
      }
  }
  const cost = new Float64Array(nodes.length).fill(Infinity),
    prev = new Int32Array(nodes.length).fill(-1),
    done = new Uint8Array(nodes.length);
  cost[0] = 0;
  while (true) {
    let here = -1,
      best = Infinity;
    for (let i = 0; i < nodes.length; i++)
      if (!done[i]) {
        const estimate = cost[i] + distance(nodes[i], to);
        if (estimate < best) {
          best = estimate;
          here = i;
        }
      }
    if (here < 0) return null;
    if (here === 1) {
      const route = [];
      for (let i = 1; i >= 0; i = prev[i]) route.push(nodes[i]);
      return route.reverse();
    }
    done[here] = 1;
    for (let i = 1; i < nodes.length; i++)
      if (!done[i]) {
        const next = cost[here] + distance(nodes[here], nodes[i]);
        if (next < cost[i] && canWalkSegment(nodes[here], nodes[i])) {
          cost[i] = next;
          prev[i] = here;
        }
      }
  }
}
function atGradeRoute(from, to) {
  if (!isWalkable(from) || !isWalkable(to)) return null;
  const len = distance(from, to);
  if (len < EPS) return [[...from]];
  if (len <= 48 && canWalkSegment(from, to)) return [from, to];
  const street = streetRoute(from, to);
  if (street) {
    const walked = street.reduce(
      (sum, p, i) => (i ? sum + distance(p, street[i - 1]) : 0),
      0,
    );
    if (len <= 65 && walked > len * 1.75 + 8) {
      const shortcut = courtyardRoute(from, to, 30);
      if (
        shortcut &&
        shortcut.reduce(
          (sum, p, i) => (i ? sum + distance(p, shortcut[i - 1]) : 0),
          0,
        ) < walked
      )
        return shortcut;
    }
    return street;
  }
  if (canWalkSegment(from, to)) return [from, to];
  return courtyardRoute(from, to, 36) || courtyardRoute(from, to, 90);
}

export function routeBetween(from, to, startFloor = 0, endFloor = 0) {
  if (!isWalkable(from, startFloor) || !isWalkable(to, endFloor)) return null;
  const teachingFrom = threeLocation(...from, startFloor);
  const teachingTo = threeLocation(...to, endFloor);
  const mainFrom = oldMainLocation(...from, startFloor);
  const mainTo = oldMainLocation(...to, endFloor);
  if (mainFrom || mainTo) {
    const a = { point: from, floor: startFloor }, b = { point: to, floor: endFloor };
    if (mainFrom && mainTo) return oldMainRoute(a, b, oldMainRouteSegment);
    const inside = mainFrom ? a : b, outside = mainFrom ? b : a;
    const teaching = mainFrom ? teachingTo : teachingFrom;
    const mainPlace = mainFrom || mainTo;
    const mainM = mainPlace.startsWith("主 M") || mainPlace.startsWith("主M");
    const forPortal = (portal) => {
      const local = oldMainRoute(inside, portal, oldMainRouteSegment);
      if (!local) return null;
      const onward = teaching ? (teaching.level ?
        threeRoute(portal.point, outside.point, 2, teaching.level) : null) :
        routeBetween(portal.point, outside.point, portal.floor, outside.floor);
      return onward ? distinct([...local, ...onward]) : null;
    };
    const portals = teaching ? [oldMainThreeEntry] : mainM ? [oldMainMOutside, oldMainFoyerEntry] : [oldMainFoyerEntry];
    const length = (path) => path.slice(1).reduce((sum, p, i) => sum + distance(path[i], p), 0);
    const points = portals.map(forPortal).filter(Boolean).sort((a, b) => length(a) - length(b))[0];
    if (!points) return null;
    return mainFrom ? points : points.reverse();
  }
  if (teachingFrom && teachingTo)
    return teachingFrom.level && teachingTo.level ? threeRoute(from, to, teachingFrom.level, teachingTo.level) : null;
  if (teachingFrom || teachingTo) {
    const inside = teachingFrom || teachingTo;
    if (!inside.level) return null;
    const exterior = teachingFrom ? to : from;
    const interior = teachingFrom ? from : to;
    const exteriorFloor = teachingFrom ? endFloor : startFloor;
    const street = routeBetween(exterior, threeOutside, exteriorFloor);
    const room = threeRoute(threeEntry, interior, 1, inside.level);
    if (!street || !room || !teachingThreeSegment(threeOutside, threeEntry, 0)) return null;
    const points = distinct([...street, ...room]);
    return teachingFrom ? points.reverse() : points;
  }
  const a13=inside13(...from,startFloor),b13=inside13(...to,endFloor);
  if(a13||b13){
    if(a13&&b13)return indoorRoute(from,to,startFloor,endFloor);
    if(b13)return routeBetween(to,from,endFloor,startFloor)?.reverse()??null;
    let best=null,cost=Infinity;
    for(const [door,out] of exits){
      const inner=indoorRoute(from,door,startFloor,0);
      if(!inner||!canWalkSegment(door,out))continue;
      const outer=routeBetween(out,to,0,endFloor);
      if(!outer)continue;
      const path=[...inner,...outer],d=path.slice(1).reduce((s,p,i)=>s+distance(path[i],p),0);
      if(d<cost){best=path;cost=d}
    }
    return best;
  }
  const a20 = insideSouthTwenty(...from, startFloor), b20 = insideSouthTwenty(...to, endFloor);
  if (a20 || b20) {
    if (a20 && b20) return southTwentyRoute(from, to, startFloor, endFloor);
    if (b20) return routeBetween(to, from, endFloor, startFloor)?.reverse() ?? null;
    const inner = southTwentyRoute(from, southTwentyEntry, startFloor, 0);
    if (!inner || !canWalkSegment(southTwentyEntry, southTwentyOutside, 0)) return null;
    const outer = routeBetween(southTwentyOutside, to, 0, endFloor);
    if (!outer) return null;
    return distinct([...inner, ...outer]);
  }
  const fromLevel = touchesNewMainConcourse(from, from, startFloor);
  const toLevel = touchesNewMainConcourse(to, to, endFloor);
  if (fromLevel && toLevel) {
    if (fromLevel !== toLevel) return null;
    return canWalkSegment(from, to, startFloor) ? distinct([from, to]) :
      routeThroughNewMainConcourse(from, to, fromLevel);
  }
  if (fromLevel || toLevel) {
    if ((fromLevel || toLevel) !== 2) return null;
    const inside = fromLevel ? from : to;
    const outside = fromLevel ? to : from;
    const insideFloor = fromLevel ? startFloor : endFloor;
    const outsideFloor = fromLevel ? endFloor : startFloor;
    const bridges = [...NEW_MAIN_CONCOURSE_BRIDGES].sort((a, b) =>
      distance(inside, a.point) + distance(outside, a.deckPoint) -
      distance(inside, b.point) - distance(outside, b.deckPoint));
    for (const { point, deckPoint } of bridges) {
      if (!canWalkSegment(point, deckPoint, insideFloor)) continue;
      const hall = routeThroughNewMainConcourse(inside, point, 2);
      if (!hall) continue;
      const court = routeBetween(deckPoint, outside, insideFloor, outsideFloor);
      if (!court) continue;
      const route = distinct([...hall, ...court]);
      return fromLevel ? route : route.reverse();
    }
    return null;
  }
  const zoneFrom = zoneAt(from[0], from[1], startFloor), zoneTo = zoneAt(to[0], to[1], endFloor);
  if (zoneFrom || zoneTo) {
    // 室内段交给 zone 寻路，经门外落脚点与校园路网相接。
    if (zoneFrom && zoneFrom === zoneTo) return zoneFrom.route(from, to);
    const route = [];
    let start = from, floor = startFloor;
    if (zoneFrom) {
      const inside = zoneFrom.route(from, zoneFrom.doorOutside);
      if (!inside) return null;
      route.push(...inside);
      start = zoneFrom.doorOutside;
      floor = zoneFrom.y;
    }
    const end = zoneTo ? zoneTo.doorOutside : to;
    const outside = routeBetween(start, end, floor, zoneTo ? zoneTo.y : endFloor);
    if (!outside) return null;
    route.push(...outside);
    if (zoneTo) {
      const inside = zoneTo.route(zoneTo.doorOutside, to);
      if (!inside) return null;
      route.push(...inside);
    }
    return distinct(route);
  }
  const fromStand = grandstandPathToGround(from, startFloor);
  const toStand = grandstandPathToGround(to, endFloor);
  if (fromStand || toStand) {
    if (fromStand && toStand && canWalkSegment(from, to, startFloor)) return distinct([from, to]);
    const ground = routeBetween(fromStand?.at(-1) ?? from, toStand?.at(-1) ?? to,
      fromStand ? 0 : startFloor, toStand ? 0 : endFloor);
    return ground ? distinct([...(fromStand || []), ...ground, ...(toStand?.reverse() || [])]) : null;
  }
  const fromDormLevel = fiveResidenceLevel(startFloor),
    toDormLevel = fiveResidenceLevel(endFloor);
  const fromDorm = fromDormLevel && insideFiveResidence(...from, fromDormLevel),
    toDorm = toDormLevel && insideFiveResidence(...to, toDormLevel);
  if (fromDorm && toDorm) {
    if (fromDormLevel !== toDormLevel) return null;
    if (canWalkSegment(from, to, startFloor)) return distinct([from, to]);
    return distinct([...fiveRouteToCorridor(from), ...fiveRouteToCorridor(to).reverse()]);
  }
  if (fromDorm || toDorm) {
    const level = fromDorm ? fromDormLevel : toDormLevel;
    if (level !== 1) return null;
    const interior = fromDorm ? from : to;
    const exterior = fromDorm ? to : from;
    const exteriorFloor = fromDorm ? endFloor : startFloor;
    const outside = routeBetween(exterior, fiveLobbyLanding, exteriorFloor);
    if (!outside) return null;
    const entry = fiveRouteToCorridor(interior);
    const route = distinct([...outside, fiveVestibuleJunction, ...entry.reverse()]);
    return fromDorm ? route.reverse() : route;
  }
  const fromDeck = newMainDeckPath(from, startFloor, canWalkSegment),
    toDeck = newMainDeckPath(to, endFloor, canWalkSegment);
  if (fromDeck && toDeck) {
    return canWalkSegment(from, to, startFloor) ? distinct([from, to]) :
      distinct([...fromDeck, ...toDeck.slice().reverse()]);
  }
  if (fromDeck || toDeck) {
    const other = fromDeck ? to : from;
    const otherFloor = fromDeck ? endFloor : startFloor;
    // 二层与地面只经北侧大台阶连接。下层庭院路径从台阶脚开始计算。
    const ground = routeBetween(newMainNorthFoot, other, 0, otherFloor);
    if (!ground) return null;
    const route = distinct([...(fromDeck || toDeck), ...ground]);
    return fromDeck ? route : route.reverse();
  }
  const fromStair = newMainStairPath(from, startFloor);
  const toStair = newMainStairPath(to, endFloor);
  if (fromStair && toStair && canWalkSegment(from, to, startFloor)) return distinct([from, to]);
  if (fromStair || toStair) {
    const groundFrom = fromStair ? newMainNorthFoot : from;
    const groundTo = toStair ? newMainNorthFoot : to;
    const ground = routeBetween(groundFrom, groundTo, fromStair ? 0 : startFloor, toStair ? 0 : endFloor);
    return ground ? distinct([...(fromStair || []), ...ground, ...(toStair?.reverse() || [])]) : null;
  }
  const fromMarket = startFloor < 0 && fiveFloor(...from, startFloor) < 0;
  const toMarket = endFloor < 0 && fiveFloor(...to, endFloor) < 0;
  if (fromMarket && toMarket) {
    if (canWalkSegment(from, to, startFloor)) return distinct([from, to]);
    return distinct([...marketPathToHall(from), ...marketPathToHall(to).reverse()]);
  }
  if (fromMarket || toMarket) {
    const interior = fromMarket ? from : to;
    const exterior = fromMarket ? to : from;
    const exteriorFloor = fromMarket ? endFloor : startFloor;
    const entrance = marketEntranceFor(interior, exterior);
    const outside = routeBetween(exterior, entrance.outside, exteriorFloor);
    if (!outside) return null;
    const route = distinct([
      ...outside, entrance.first, entrance.hall, ...marketPathToHall(interior).reverse(),
    ]);
    return fromMarket ? route.reverse() : route;
  }
  if (
    Math.max(from[0], to[0]) < 387 ||
    Math.min(from[0], to[0]) > 506 ||
    Math.max(from[1], to[1]) < 115 ||
    Math.min(from[1], to[1]) > 203
  )
    return atGradeRoute(from, to);
  return northPlazaRoute(from, to, startFloor, endFloor, atGradeRoute);
}

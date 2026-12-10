import {cars,cabinAt,liftDoors,liftWall} from "../places/north/dorm13-lift.ts";
import { inside13,H,liftPoint } from "../places/north/dorm13-plan.ts";
import { insideSouthTwenty, southTwentyLabel } from "../places/south-twenty/plan.ts";
import { fiveFurnitureAt, fiveResidenceLevel, fiveRoomLabel, fiveWalkStorey,
  insideFiveResidence, inFiveStairwell } from "../places/student-five/student-five-plan.js";
import { marketPlace } from "../places/student-five/student-five-market-plan.js";
import { threeLocation } from "../places/teaching/teaching-three/plan.ts";
import { tdStationAt } from "../places/td-course.js";
import { createTDChallenge, tdForwardYaw, tdStageStart, tdStages } from "../places/td-challenge.ts";
import { oldMainLocation } from "../places/main/old-main-plan.ts";
import { drawDormBasementPlan, northPlazaFloor } from "../places/north/north-plaza.js";
import { walkingHeight } from "./walking-height.js";
import {
  campusWalkingRoads as roads,
  planBuildings,
  markOverhead,
} from "../places/main/main-passages.js";
import { neighborhoodViews } from "../data/neighborhoods.js";
import { bounds, buildings, stops, areas } from "../data/geography.js";
import { canWalkSegment, isWalkable, nearestRoad, routeBetween, slideMove } from "./walk-network.js";
import { zoneAt } from "./zones.js";
import { transports } from "../../avatar/transports.js";
import { createFlight, createObstacleSampler, stepFlight } from "./flight.ts";
import {
  NEW_MAIN_CONCOURSE_LINKS, newMainConcourseContains, newMainConcourseFloorAtHeight,
} from "../places/newmain/newmain-concourse.js";

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const walkSpeed = transports.get("walk").speed;
const runSpeed = 5.8;
const jumpSpeed = 3.25;
const gravity = 10.4;
const airtime = 2 * jumpSpeed / gravity;
const landingTime = 0.16;
const stations = Object.fromEntries(stops.map((s) => [s.id, s]));
// World x points east and z points south. Each shot looks back toward the real frontage.
const viewpoints = {
  main: { point: [920.3, 274.2], heading: 1.31, distance: 4.8, pitch: 0.15 },
  library: { point: [683, 370], heading: 0.025 },
  newmain: {
    point: [940.2, 606.3],
    heading: -3.03,
    overviewDistance: 68,
    pitch: 0.26,
  },
  museum: { point: [849, 579.5], heading: 0.02, pitch: 0.15 },
  gate: { point: [1063.8, 262.6], heading: Math.PI / 2 },
  square: { point: [658.6, 417.2], heading: -0.352, pitch: 0.32 },
  garden: { point: [585.4, 305.2], heading: 0.9914, pitch: 0.25 },
  gym: { point: [748.1, 612.8], heading: Math.PI, pitch: 0.22 },
  stadium: { point: [491.2, 715.3], heading: 1.46, pitch: 0.31 },
  hall: { point: [932, 574.5], heading: 0.04, pitch: 0.19 },
};
for (const v of neighborhoodViews) viewpoints[v.id] = v;
const walkingPlaces = [
  ...stops.map((s) => ({
    ...s,
    point: viewpoints[s.id]?.point || s.approach,
    floor: viewpoints[s.id]?.floor || 0,
    hasRecord: true,
  })),
  ...neighborhoodViews,
];
function drawStaticLayer(k, campus) {
  const { planBuildings: footprints, roads: paths, areas: land, markOverhead: drawOverhead } =
    campus ?? { planBuildings, roads, areas, markOverhead };
  let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
  for (const item of [...footprints, ...paths])
    for (const [px, pz] of item.points) {
      x0 = Math.min(x0, px); z0 = Math.min(z0, pz);
      x1 = Math.max(x1, px); z1 = Math.max(z1, pz);
    }
  x0 -= 160; z0 -= 120; x1 += 160; z1 += 120;
  const canvas = document.createElement("canvas");
  canvas.width = Math.ceil((x1 - x0) * k);
  canvas.height = Math.ceil((z1 - z0) * k);
  const b = canvas.getContext("2d");
  b.setTransform(k, 0, 0, k, -x0 * k, -z0 * k);
  b.fillStyle = "#cbd8be";
  b.fillRect(x0, z0, x1 - x0, z1 - z0);
  function polygon(pts, color) {
    b.fillStyle = color;
    b.beginPath();
    pts.forEach(([p, q], i) => (i ? b.lineTo(p, q) : b.moveTo(p, q)));
    b.closePath();
    b.fill();
  }
  const surfaces = campus
    ? { park: "#a9bf9e", water: "#8eb8b6", forest: "#9db792", square: "#e9e5d3",
      stadium: "#c18e79", soccer: "#90b888", basketball: "#8aaeb0", tennis: "#95aab5",
      volleyball: "#c1a88d", construction: "#cabba1" }
    : { park: "#a9bf9e", water: "#8eb8b6" };
  for (const a of land) {
    if (surfaces[a.kind]) polygon(a.points, surfaces[a.kind]);
  }
  for (const r of paths) {
    b.strokeStyle = r.kind === "path" ? "#edf0d9" : "#f5f2e5";
    b.lineWidth = Math.max(2, r.width);
    b.beginPath();
    r.points.forEach(([p, q], i) => (i ? b.lineTo(p, q) : b.moveTo(p, q)));
    b.stroke();
  }
  for (const item of footprints) {
    polygon(item.points, item.kind === "housing" ? "#c68391" : item.kind === "gym" ? "#76adb3" : "#d39a69");
    for (const hole of item.holes || []) polygon(hole, "#cbd8be");
  }
  drawOverhead?.(b);
  return { canvas, x0, z0 };
}
function setupMiniMap(campus, places) {
  let staticLayer;
  const cv = document.querySelector("#walk-mini"),
    ctx = cv.getContext("2d"),
    base = document.createElement("canvas");
  base.width = 240;
  base.height = 174;
  return function draw(x, z, yaw, path, floor, isPlane = false) {
    const w = cv.width,
      h = cv.height,
      k = 0.81;
    const b = base.getContext("2d");
    // 静态底图（绿地、道路、建筑）只栅格化一次，之后每帧按位置贴图。
    staticLayer ??= drawStaticLayer(k, campus);
    b.setTransform(1, 0, 0, 1, 0, 0);
    b.fillStyle = "#cbd8be";
    b.fillRect(0, 0, w, h);
    b.drawImage(staticLayer.canvas, Math.round(w / 2 + (staticLayer.x0 - x) * k), Math.round(h / 2 + (staticLayer.z0 - z) * k));
    b.setTransform(k, 0, 0, k, w / 2 - x * k, h / 2 - z * k);
    campus?.drawWalkPlan?.(b, x, z, floor);
    if (!campus && floor < -1.9 && x < 510 && z < 205) drawDormBasementPlan(b);
    const level = !campus && newMainConcourseFloorAtHeight(floor);
    if (level && newMainConcourseContains(x, z, level)) {
      b.beginPath();
      for (const { start, end } of NEW_MAIN_CONCOURSE_LINKS) {
        b.moveTo(...start);
        b.lineTo(...end);
      }
      b.strokeStyle = "#526b51";
      b.lineWidth = 2.5 / k;
      b.stroke();
    }
    if (path.length) {
      b.beginPath();
      b.moveTo(x, z);
      for (const [px, pz] of path) b.lineTo(px, pz);
      b.lineWidth = 4 / k;
      b.strokeStyle = "#f3f4d8";
      b.stroke();
      b.lineWidth = 2 / k;
      b.strokeStyle = "#137e76";
      b.stroke();
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(base, 0, 0);
    if (document.getElementById("labels-toggle").checked) {
      ctx.font = 'bold 16px "Microsoft YaHei",sans-serif';
      ctx.lineWidth = 3;
      ctx.strokeStyle = "#f4eee0";
      ctx.fillStyle = "#4c5049";
      const occupied = [];
      for (const p of places) {
        if (p.mapMarker === false) continue;
        const anchor = p.labelPoint || p.point;
        const px = w / 2 + (anchor[0] - x) * k,
          py = h / 2 + (anchor[1] - z) * k;
        if (
          px < 8 ||
          py < 16 ||
          px > w - 14 ||
          py > h - 12 ||
          Math.hypot(px - w / 2, py - h / 2) < 26
        )
          continue;
        const text = p.name.split(" · ")[0],
          tw = ctx.measureText(text).width;
        const left = clamp(px - tw / 2, 4, w - tw - 4);
        if (
          occupied.some(
            (r) =>
              left < r[0] + r[2] + 3 &&
              left + tw > r[0] - 3 &&
              Math.abs(py - r[1]) < 18,
          )
        )
          continue;
        ctx.strokeText(text, left, py);
        ctx.fillText(text, left, py);
        occupied.push([left, py, tw]);
        if (occupied.length === 2) break;
      }
    }
    ctx.fillStyle = "#1e3542";
    ctx.fillRect(w - 22, 3, 19, 22);
    ctx.fillStyle = "#e6f0e2";
    ctx.font = "bold 16px sans-serif";
    ctx.fillText("N", w - 18, 20);
    ctx.save();
    ctx.translate(w / 2, h / 2);
    ctx.rotate(-yaw);
    ctx.beginPath();
    if (isPlane) {
      ctx.moveTo(0, -13);
      ctx.lineTo(2.4, -4);
      ctx.lineTo(13, 1.5);
      ctx.lineTo(13, 4.5);
      ctx.lineTo(2.4, 2.5);
      ctx.lineTo(2, 9);
      ctx.lineTo(6, 11.5);
      ctx.lineTo(6, 13.5);
      ctx.lineTo(0, 11.8);
      ctx.lineTo(-6, 13.5);
      ctx.lineTo(-6, 11.5);
      ctx.lineTo(-2, 9);
      ctx.lineTo(-2.4, 2.5);
      ctx.lineTo(-13, 4.5);
      ctx.lineTo(-13, 1.5);
      ctx.lineTo(-2.4, -4);
    } else {
      ctx.moveTo(0, -12);
      ctx.lineTo(7, 8);
      ctx.lineTo(0, 5);
      ctx.lineTo(-7, 8);
    }
    ctx.closePath();
    ctx.fillStyle = isPlane ? "#c93d34" : "#e9773f";
    ctx.strokeStyle = "#fff";
    ctx.lineWidth = isPlane ? 2 : 2.5;
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  };
}
export function startWalking({
  schedule,
  onArrival,
  groundPoint,
  notify,
  active,
  campus,
  onTransportChange,
  tdPanel,
  shuttle,
}) {
  const places = campus?.stops ?? walkingPlaces;
  const stationById = campus ? Object.fromEntries(places.map((s) => [s.id, s])) : stations;
  const views = campus ? stationById : viewpoints;
  const floorAt = campus?.floorAt ?? ((x, z, previous) =>
    northPlazaFloor(x, z, previous) || walkingHeight(x, z, previous));
  const route = campus?.routeBetween ?? routeBetween;
  const move = campus?.slideMove ?? slideMove;
  const flightBounds = campus?.bounds ?? bounds;
  const roofHeightAt = createObstacleSampler(campus?.buildings ?? buildings);
  const checkWalkable = campus?.isWalkable ?? isWalkable;
  let riding = -1;
  const isIndoorsAt = (px, pz, py) =>
    campus
      ? Boolean(campus.indoors?.(px, pz, py))
      : Boolean(
          py < -0.5 ||
          riding >= 0 ||
          inside13(px, pz, py) ||
          insideSouthTwenty(px, pz, py) ||
          oldMainLocation(px, pz, py) ||
          threeLocation(px, pz, py) ||
          (newMainConcourseFloorAtHeight(py) &&
            newMainConcourseContains(px, pz, newMainConcourseFloorAtHeight(py))) ||
          (fiveResidenceLevel(py) && insideFiveResidence(px, pz, fiveResidenceLevel(py))) ||
          (inFiveStairwell(px, pz) && fiveWalkStorey(py)) ||
          zoneAt(px, pz, py),
        );
  let x = 940,
    z = 272,
    floor = 0,
    bearing = 1.62,
    avatarYaw = 1.62,
    targetYaw = avatarYaw,
    phase = 0.25,
    motion = 0,
    velocityX = 0,
    velocityZ = 0,
    jumpQueued = false,
    jump = null,
    landing = 0,
    rest = null,
    transport = "walk",
    rideMode = null,
    rideBlend = 0,
    rideDistance = 0,
    rideLean = 0,
    flight = null,
    flightOrbitYaw = 0,
    flightOrbitPitch = 0,
    savedGroundDistance = 4.6,
    lastSafeGround = [940, 272, 0],
    lastBoundaryToast = 0,
    controlVertical = 0,
    distance = 12.5,
    isoDistance = 12.5,
    pitch = 0.28,
    cameraMode = "follow",
    preferredCamera = null;
  let path = [],
    keys = new Set(),
    last = 0,
    nextMini = 0,
    walking = false,
    thumb = null,
    lastZone = null,
    currentCustom = null,
    destinationName = "",
    arrival = null,
    trackHeading = true,
    shotCamera = null;
  const $ = (s) => document.querySelector(s),
    mini = setupMiniMap(campus, places);
  const td = campus ? null : createTDChallenge();
  let tdTouchForward = false;
  function refreshTD() {
    tdPanel?.update(transport === "walk" && !rest ? td : null, [x, z], path.length > 0);
  }
  function useTD() {
    if (!td || !active() || rest || jump || jumpQueued || transport !== "walk") return false;
    if (td.active) {
      td.press("vault");
      refreshTD();
      schedule();
      return true;
    }
    const offer = td.offer([x, z]);
    if (!offer || path.length) return false;
    const { stage, ready, complete } = offer;
    if (complete) td.reset();
    const point = tdStageStart(stage);
    if (!ready || !canWalkSegment([x, z], point, floor)) {
      const navigating = navigate(point, stage.name);
      refreshTD();
      return navigating;
    }
    stop();
    [x, z] = point;
    floor = floorAt(x, z, 0);
    bearing = avatarYaw = targetYaw = tdForwardYaw;
    td.begin(stage);
    refreshTD();
    schedule();
    return true;
  }
  function leaveTD() {
    const point = td?.cancel();
    if (!point) return false;
    stop();
    [x, z] = point;
    floor = floorAt(x, z, 0);
    refreshTD();
    schedule();
    return true;
  }
  function tdStep(side) {
    if (!td?.active) return;
    td.press(side);
    refreshTD();
    schedule();
  }
  function stop() {
    shotCamera = null;
    keys.clear();
    arrival = null;
    path = [];
    thumb = null;
    tdTouchForward = false;
    controlVertical = 0;
    walking = false;
    velocityX = velocityZ = motion = 0;
    phase = 0.25;
    jumpQueued = false;
    jump = null;
    landing = 0;
    rideMode = transport === "walk" ? null : transport;
    rideBlend = rideMode ? 1 : 0;
    if (!rideMode) rideDistance = 0;
    rideLean = 0;
    if (flight) {
      flight.airspeed = 0;
      flight.pitchInput = flight.rollInput = flight.yawInput = 0;
    }
    targetYaw = avatarYaw;
    last = 0;
    $("#walk-stick").style.transform = "";
  }
  function stopResting() {
    if (!rest) return false;
    rest = null;
    nextMini = 0;
    schedule();
    return true;
  }
  function useFurniture(kind) {
    if (campus) return false;
    if (kind === "stand") return stopResting();
    if (rest || jump || jumpQueued || transport !== "walk" ||
        (kind !== "sit" && kind !== "sleep")) return false;
    const furniture = fiveFurnitureAt(x, z, floor);
    if (!furniture || !canWalkSegment([x, z], furniture.stand, floor)) return false;
    stop();
    [x, z] = furniture.stand;
    rest = { kind, ...furniture[kind], orbitYaw: 0, orbitPitch: 0, zoom: 1 };
    nextMini = 0;
    schedule();
    return true;
  }
  function nearestLandingSpot() {
    const snapped = !campus ? nearestRoad([x, z]) : null;
    if (snapped && checkWalkable(snapped, 0)) return snapped;
    const candidate = places
      .filter((p) => (p.floor || 0) >= -0.5 && p.point && checkWalkable(p.point, 0))
      .sort((a, b) => Math.hypot(a.point[0] - x, a.point[1] - z) - Math.hypot(b.point[0] - x, b.point[1] - z))[0];
    if (candidate) return [...candidate.point];
    return [lastSafeGround[0], lastSafeGround[1]];
  }
  function setTransport(mode) {
    if (shuttle?.isOnboard()) return false;
    if (mode === transport) return true;
    if (td?.active) {
      notify?.("退出本关后可切换载具");
      return false;
    }
    if (rest) {
      notify?.("起身后再切换载具");
      return false;
    }
    if (!transports.has(mode)) return false;
    if (jump || jumpQueued) {
      notify?.("落地后再切换载具");
      return false;
    }
    if (mode === "plane") {
      if (isIndoorsAt(x, z, floor)) {
        notify?.("请到室外空旷处再驾驶飞机");
        return false;
      }
      lastSafeGround = [x, z, floor];
      savedGroundDistance = distance;
      path = [];
      arrival = null;
      velocityX = velocityZ = 0;
      flight = createFlight(floor, avatarYaw);
      flightOrbitYaw = 0;
      flightOrbitPitch = 0;
      controlVertical = 0;
      bearing = avatarYaw;
      distance = clamp(Math.max(distance, 12), 6.5, 42);
      pitch = 0.24;
      transport = "plane";
      rideMode = "plane";
      onTransportChange?.("plane");
      schedule();
      return true;
    }
    if (transport === "plane") {
      const groundLevel = Math.max(0, floorAt(x, z, 0));
      const safelyLanded =
        (!flight || (!flight.airborne && flight.altitude <= groundLevel + 0.35)) &&
        checkWalkable([x, z], groundLevel);
      if (!safelyLanded) {
        const [lx, lz] = nearestLandingSpot();
        x = lx;
        z = lz;
        floor = floorAt(x, z, 0);
        notify?.("已安全降落到附近路面");
      } else {
        floor = groundLevel;
      }
      flight = null;
      flightOrbitYaw = 0;
      flightOrbitPitch = 0;
      controlVertical = 0;
      distance = clamp(savedGroundDistance, 3.2, 6);
    }
    transport = mode;
    if (mode !== "walk") rideMode = mode;
    onTransportChange?.(mode);
    schedule();
    return true;
  }
  function arrivalCamera(view) {
    distance = clamp(view?.distance ?? 4.6, 3.2, 6);
    isoDistance = view?.overviewDistance ?? distance;
    pitch = view?.pitch ?? 0.19;
    setCamera(
      view?.explicitCamera ||
        preferredCamera ||
        (view?.overviewDistance ? "iso" : "follow"),
    );
  }
  const occupied=cars.map(()=>false);
  function liftAction(i,action,level){
    if(campus || riding>=0)return;
    const car=cars[i];
    if(action==="enter"||action==="exit"){
      setTransport("walk");
      return navigate([liftDoors[i],liftWall+(action==="enter"?-1.36:2.2)],action==="enter"?"轿厢":"候梯厅",null,floor);
    }
    if(!car.call(level,action==="ride"))return;
    stop();
    if(action==="ride"){
      riding=i;
      bearing=avatarYaw=targetYaw=Math.PI;
      pitch=.26;
    }
    schedule();
  }
  function go(id, custom) {
    if (shuttle?.isOnboard()) return;
    riding=-1;
    const s = stationById[id];
    const view = custom || views[id];
    const pos = view?.point || s?.approach;
    if (!pos) return;
    td?.cancel();
    rest = null;
    currentCustom = custom || null;
    [x, z] = pos;
    floor = floorAt(x, z, view?.floor || 0);
    bearing = view?.heading ?? 0.6;
    // Face the arriving visitor at the main square; turn toward the first step.
    avatarYaw = !campus && id === "main" ? bearing + Math.PI - 0.42 : bearing;
    arrivalCamera(view);
    if (cameraMode === "iso") bearing += 0.53;
    if (transport === "plane") {
      if (isIndoorsAt(x, z, floor)) {
        transport = "walk";
        rideMode = null;
        flight = null;
        onTransportChange?.("walk");
      } else {
        flight = createFlight(floor, avatarYaw);
        flightOrbitYaw = 0;
        flightOrbitPitch = 0;
        lastSafeGround = [x, z, floor];
        bearing = avatarYaw;
        distance = clamp(Math.max(distance, 12), 6.5, 42);
        pitch = 0.24;
      }
    }
    stop();
    rideDistance = 0;
    nextMini = 0;
    refreshTD();
    schedule();
  }
  function look(dx, dy) {
    if (shuttle?.isOnboard()) {
      shuttle.look(-dx * 0.006, -dy * 0.004);
      schedule();
      return;
    }
    shotCamera = null;
    trackHeading = false;
    if (rest) {
      rest.orbitYaw = clamp(rest.orbitYaw - dx * 0.006, -1, 1);
      rest.orbitPitch = clamp(rest.orbitPitch + dy * 0.003, -0.4, 0.4);
    } else if (transport === "plane" && flight) {
      flightOrbitYaw -= dx * 0.006;
      if (cameraMode === "eye") {
        flightOrbitYaw = clamp(flightOrbitYaw, -1.45, 1.45);
        flightOrbitPitch = clamp(flightOrbitPitch - dy * 0.004, -0.52, 0.68);
      } else {
        pitch = clamp(pitch + dy * 0.003, -0.35, 0.95);
      }
    } else {
      bearing -= dx * 0.006;
      pitch = clamp(pitch + dy * 0.003, -0.14, 0.85);
    }
    schedule();
  }
  function zoom(f) {
    if (rest) rest.zoom = clamp(rest.zoom * f, 0.75, 1.25);
    else if (cameraMode === "iso") isoDistance = clamp(isoDistance * f, 3, 150);
    else if (transport === "plane") distance = clamp(distance * f, 5.5, 72);
    else distance = clamp(distance * f, 3, 36);
    schedule();
  }
  function setCamera(mode) {
    cameraMode = mode;
    if (mode === "eye" && transport === "plane") {
      flightOrbitYaw = 0;
      flightOrbitPitch = 0;
    }
  }
  function cameraView() {
    if (shuttle?.isOnboard()) {
      shuttle.toggleView();
      schedule();
      return;
    }
    const order = ["follow", "iso", "eye"];
    preferredCamera = order[(order.indexOf(cameraMode) + 1) % order.length];
    setCamera(preferredCamera);
    schedule();
  }
  function aim(px, py) {
    if (shuttle?.isOnboard() || rest || td?.active || (transport === "plane" && flight?.airborne)) return;
    const hit = groundPoint(px, py, floor);
    if (!hit) return;
    navigate(hit.point, "目的地", null, hit.floor);
  }
  function finishArrival() {
    if (!arrival) return;
    const { id, view } = arrival;
    arrival = null;
    currentCustom = view?.name && view?.point ? view : null;
    arrivalCamera(view);
    bearing = (view?.heading ?? bearing) + (cameraMode === "iso" ? 0.53 : 0);
    targetYaw = avatarYaw = bearing;
    nextMini = 0;
    onArrival?.(id);
  }
  function navigate(
    target,
    label = "目的地",
    arrivalInfo = null,
    endFloor = arrivalInfo?.view?.floor || 0,
  ) {
    if (shuttle?.isOnboard() || td?.active) return false;
    const waypoints = route([x, z], target, floor, endFloor);
    if (!waypoints) {
      notify("这个位置无法步行到达，请点入口外的路面");
      return false;
    }
    stopResting();
    arrival = arrivalInfo;
    if (waypoints.length < 2) {
      path = [];
      finishArrival();
      notify("已在" + label);
      schedule();
      return true;
    }
    velocityX = velocityZ = 0;
    path = waypoints.slice(1);
    trackHeading = true;
    destinationName = label;
    nextMini = 0;
    schedule();
    return true;
  }
  function canBoardShuttle() {
    return transport === "walk" && riding < 0 && !rest && !jump && !td?.active && shuttle?.canBoard([x, z], floor);
  }
  function boardShuttle() {
    if (!canBoardShuttle() || !shuttle.board()) return false;
    stop();
    refreshTD();
    schedule();
    return true;
  }
  function leaveShuttle() {
    const point = shuttle?.leave();
    if (!point) return false;
    [x, z] = point;
    floor = floorAt(x, z, 0);
    currentCustom = { id: shuttle.stop.id, name: shuttle.stop.name, point };
    bearing = avatarYaw = shuttle.stop.yaw;
    setCamera("eye");
    pitch = 0.28;
    stop();
    nextMini = 0;
    onArrival?.(shuttle.stop.id);
    schedule();
    return true;
  }
  function key(e, down) {
    if (down && (e.ctrlKey || e.metaKey || e.altKey)) return false;
    const k = e.code === "Space" ? " " : e.key.toLowerCase();
    if (shuttle?.isOnboard()) {
      if (["w", "a", "s", "d", "arrowup", "arrowleft", "arrowdown", "arrowright"].includes(k)) {
        if (down) keys.add(k);
        else keys.delete(k);
      } else if (down && !e.repeat) {
        if (k === "f") {
          if (shuttle.snapshot().phase === "arrived") leaveShuttle();
          else if (!shuttle.snapshot().seatId) shuttle.sit();
        } else if (k === "escape") leaveShuttle();
        else if (k === "g") shuttle.depart();
        else if (k === "v") shuttle.toggleView();
        else if (k !== " ") return false;
      }
      e.preventDefault();
      schedule();
      return true;
    }
    if (down && !e.repeat && k === "f" && boardShuttle()) {
      e.preventDefault();
      return true;
    }
    if (down && !e.repeat) {
      const nearVault = k === " " && td?.offer([x, z]);
      if ((k === "escape" && leaveTD()) || (k === "f" && useTD()) ||
          (k === " " && (td?.active || (nearVault?.ready && !nearVault.complete &&
            nearVault.stage.moves[0].control === "vault")) && useTD())) {
        e.preventDefault();
        return true;
      }
      if (td?.active && (k === "a" || k === "arrowleft" || k === "d" || k === "arrowright")) {
        tdStep(k === "a" || k === "arrowleft" ? "left" : "right");
        e.preventDefault();
        return true;
      }
    }
    if (td?.active && (k === " " || k === "a" || k === "d" || k === "arrowleft" || k === "arrowright"))
      return false;
    const flightOnly = transport === "plane" && ["c", "x", "r"].includes(k);
    if (
      !flightOnly &&
      ![
        "w",
        "a",
        "s",
        "d",
        "arrowleft",
        "arrowright",
        "arrowup",
        "arrowdown",
        "shift",
        "q",
        "e",
        "v",
        " ",
      ].includes(k)
    )
      return false;
    if (!down && !keys.has(k)) return false;
    if (rest && down) {
      if (["w", "a", "s", "d", "arrowup", "arrowleft", "arrowdown", "arrowright"].includes(k))
        stopResting();
      else if (k !== "q" && k !== "e") {
        e.preventDefault();
        return true;
      }
    }
    if (down) {
      if (!e.repeat && !keys.has(k)) {
        if (k === "v") cameraView();
        if (k === " " && !jump && transport === "walk") jumpQueued = true;
        if (k === "r" && transport === "plane") {
          flightOrbitYaw = 0;
          flightOrbitPitch = 0;
        }
      }
      keys.add(k);
    } else keys.delete(k);
    e.preventDefault();
    schedule();
    return true;
  }
  function tick(time) {
    const dt = last ? Math.min(0.15, Math.max(0, (time - last) / 1000)) : 0.016;
    last = time;
    if (shuttle?.isOnboard()) {
      const input = (a, b) => Number(keys.has(a) || keys.has(b));
      shuttle.advance(dt, {
        forward: input("w", "arrowup") - input("s", "arrowdown") - (thumb?.y || 0),
        right: input("d", "arrowright") - input("a", "arrowleft") + (thumb?.x || 0),
      });
      const state = shuttle.snapshot();
      [x, z] = state.point;
      floor = 0;
      bearing = state.yaw + state.lookYaw + Math.PI / 2;
      return {
        x, z, floor, bearing, avatarYaw: bearing, vx: 0, vz: 0, clock: time / 1000, speed: state.speed,
        rest: null, inLift: false, riding: -1, canRest: false, motion: 0, rideMode: null, transport: "walk",
        flight: null, shuttle: state, live: true,
      };
    }
    shuttle?.advance(dt);
    const shuttleState = shuttle?.snapshot();
    if (transport === "plane" && flight) {
      refreshTD();
      const prevX = x, prevZ = z;
      const flightInput = {
        pitch:
          Number(keys.has("w") || keys.has("arrowup")) -
          Number(keys.has("s") || keys.has("arrowdown")) -
          (thumb?.y || 0),
        roll:
          Number(keys.has("a") || keys.has("arrowleft")) -
          Number(keys.has("d") || keys.has("arrowright")) -
          (thumb?.x || 0),
        yaw: Number(keys.has("q")) - Number(keys.has("e")),
        vertical: clamp(
          Number(keys.has(" ")) - Number(keys.has("c")) + controlVertical,
          -1,
          1,
        ),
        boost: keys.has("shift"),
        brake: keys.has("x"),
        level: keys.has("r"),
      };
      if (flightInput.level) {
        const snap = Math.exp(-8 * dt);
        flightOrbitYaw *= snap;
        flightOrbitPitch *= snap;
      }
      const step = stepFlight(flight, [x, z], flightInput, dt, {
        bounds: flightBounds,
        floorAt,
        roofHeightAt,
      });
      x = step.x;
      z = step.z;
      floor = flight.groundY;
      avatarYaw = targetYaw = flight.yaw;
      bearing = flight.yaw + flightOrbitYaw;
      rideMode = "plane";
      rideBlend = clamp(rideBlend + dt / 0.28, 0, 1);
      if (!flight.airborne) rideDistance += step.travelled;
      rideLean = flight.roll;
      walking = step.travelled > 0.0001;
      motion = 0;
      if (flight.hitBoundary && time - lastBoundaryToast > 2200) {
        lastBoundaryToast = time;
        notify?.("已到达校园空域边界");
      }
      const agl = Math.max(0, flight.altitude - floor);
      if (time >= nextMini || !lastZone) {
        mini(x, z, flight.yaw, [], floor, true);
        $("#walk-cancel").hidden = true;
        $("#walk-progress").textContent = "";
        nextMini = time + 110;
        const nearest = (currentCustom ? [currentCustom, ...places] : places)
          .filter((s) => (s.floor || 0) >= -1.9)
          .map((s) => [s, Math.hypot(s.point[0] - x, s.point[1] - z)])
          .sort((a, b) => a[1] - b[1])[0];
        lastZone = nearest[0].name;
        const zoneShort = lastZone.split(" · ")[0];
        $("#walk-location").textContent = agl > 1.5
          ? `${zoneShort}上空 · ${Math.round(flight.altitude)}m`
          : `${lastZone}附近 · 北京一号`;
        document.querySelector("#walk-title").textContent = agl > 1.5
          ? `${zoneShort}上空`
          : lastZone;
      }
      const live = Boolean(step.live || rideBlend < 1 || shuttleState?.live);
      if (!live) {
        last = 0;
        mini(x, z, flight.yaw, [], floor, true);
      }
      return {
        shuttle: shuttleState,
        x,
        z,
        bearing,
        avatarYaw,
        vx: dt > 0 ? (x - prevX) / dt : 0,
        vz: dt > 0 ? (z - prevZ) / dt : 0,
        floor,
        rest: null,
        inLift: false,
        riding: -1,
        canRest: false,
        phase,
        motion: 0,
        stride: 0,
        rideMode,
        rideBlend,
        rideDistance,
        rideLean,
        speed: flight.airspeed,
        transport,
        flight: { ...flight },
        flightOrbitYaw,
        flightOrbitPitch,
        jumpHeight: 0,
        jumpProgress: null,
        landing: 0,
        clock: time / 1000,
        walking,
        eye: cameraMode === "eye",
        iso: cameraMode === "iso",
        path: [],
        distance: cameraMode === "iso" ? isoDistance : distance,
        pitch,
        live,
      };
    }
    if (!campus) {
      for(const [i,car] of cars.entries()){
        // 离开门槛后再关门，人在轿厢或门口时保持开启。
        const nearby=Math.abs(floor-car.y)<.2 && Math.abs(x-liftDoors[i])<3.7 && z<liftWall+4.1;
        if(cabinAt(x,z,floor)===i)occupied[i]=true;
        if(car.phase==="open" && (!nearby || (occupied[i] && z>liftWall+.65))){
          occupied[i]=false;
          car.close();
        }
        car.tick(dt);
      }
      if(riding>=0){
        const car=cars[riding];
        floor=car.y;
        keys.clear();thumb=null;path=[];jumpQueued=false;
        nextMini=0;
        if(!car.passenger){
          riding=-1;
          history.replaceState(null,"","#walk=dorm13-lift&floor="+car.level);
          notify("已到 "+car.level+" 层，可以走出电梯");
        }
      }
    }
    if (jumpQueued && (campus || cabinAt(x,z,floor)<0)) {
      jump = { floor, time: 0 };
      landing = 0;
    }
    jumpQueued = false;
    // 朝向角增大时向左转。
    const rotation = Number(keys.has("q")) - Number(keys.has("e"));
    if (rotation) {
      trackHeading = false;
      shotCamera = null;
    }
    if (shotCamera) {
      const delta = shotCamera.bearing - bearing;
      const angle = Math.atan2(Math.sin(delta), Math.cos(delta));
      const blend = 1 - Math.exp(-12 * dt);
      bearing += angle * blend;
      pitch += (shotCamera.pitch - pitch) * blend;
      if (Math.abs(angle) < 0.008 && Math.abs(shotCamera.pitch - pitch) < 0.008) shotCamera = null;
    }
    if (rest) rest.orbitYaw = clamp(rest.orbitYaw + rotation * dt * 1.7, -1, 1);
    else bearing += rotation * dt * 1.7;
    let front =
      Number(keys.has("w") || keys.has("arrowup")) -
      Number(keys.has("s") || keys.has("arrowdown")) -
      (thumb?.y || 0);
    let side =
      Number(keys.has("d") || keys.has("arrowright")) -
      Number(keys.has("a") || keys.has("arrowleft")) +
      (thumb?.x || 0);
    let dx = 0,
      dz = 0;
    const input = Math.hypot(front, side);
    const movingManually = !td?.active && input > 0.015;
    const stickAmount = thumb ? Math.hypot(thumb.x, thumb.y) : 0;
    const rideSpeed = transport === "walk" ? null : transports.get(transport).speed;
    const footSpeed = keys.has("shift")
      ? runSpeed
      : walkSpeed + (runSpeed - walkSpeed) * clamp((stickAmount - 0.78) / 0.22, 0, 1);
    const speed = rideSpeed ?? footSpeed;
    if (movingManually || (!path.length && (velocityX || velocityZ))) {
      if (movingManually) {
        path = [];
        arrival = null;
      }
      const norm = Math.max(1, input);
      const targetX =
        ((side * Math.cos(bearing) - front * Math.sin(bearing)) * speed) / norm;
      const targetZ =
        ((-side * Math.sin(bearing) - front * Math.cos(bearing)) * speed) /
        norm;
      // Keep takeoff momentum with no input and give steering less bite in the air.
      const steering = jump ? (movingManually ? 5 : 0) : (movingManually ? 14 : 26);
      const blend = 1 - Math.exp(-steering * dt);
      velocityX += (targetX - velocityX) * blend;
      velocityZ += (targetZ - velocityZ) * blend;
      if (!movingManually && Math.hypot(velocityX, velocityZ) < 0.025)
        velocityX = velocityZ = 0;
      dx = velocityX * dt;
      dz = velocityZ * dt;
    } else if (path.length) {
      let [a, b] = path[0],
        len = Math.hypot(a - x, b - z);
      if (len < 0.00001) {
        path.shift();
        if (!path.length) finishArrival();
      } else {
        const d = Math.min(len, (rideSpeed ?? 4) * dt);
        dx = ((a - x) * d) / len;
        dz = ((b - z) * d) / len;
      }
    }
    const before = [x, z];
    const tdFrame = td?.step(dt, front > 0.35 || tdTouchForward);
    if (tdFrame) {
      [x, z] = tdFrame.point;
      floor = tdFrame.finished ? floorAt(x, z, 0) : tdFrame.y;
      targetYaw = avatarYaw = tdFrame.yaw;
      if (tdFrame.finished) {
        tdTouchForward = false;
        notify?.(td.completed === tdStages.length ? "TD 线全线通关" : "本关完成");
        refreshTD();
      }
    } else if (dx || dz) {
      [x, z] = move([x, z], dx, dz, floor, movingManually);
      floor = campus?.continuousHeight?.(before, [x, z], floor) ?? floorAt(x, z, floor);
      if (
        path.length &&
        dt > 0 &&
        Math.hypot(x - before[0], z - before[1]) < 0.000001
      ) {
        path = [];
        arrival = null;
        notify("前方有障碍，请重新选择目标");
      }
    }
    const travelled = Math.hypot(x - before[0], z - before[1]);
    landing = Math.max(0, landing - dt / landingTime);
    let jumpHeight = 0;
    if (jump) {
      jump.time += dt;
      jumpHeight = jump.floor + jumpSpeed * jump.time - 0.5 * gravity * jump.time ** 2 - floor;
      if (jump.time > 0 && jumpHeight <= 0) {
        jumpHeight = 0;
        jump = null;
        landing = 1;
      }
    }
    walking = travelled > 0.0001;
    const speedOnGround = dt > 0 ? travelled / dt : 0;
    const amplitude = clamp(speedOnGround / walkSpeed, 0, 1) +
      clamp((speedOnGround - walkSpeed) / (runSpeed - walkSpeed), 0, 1);
    motion += (amplitude - motion) * (1 - Math.exp(-16 * dt));
    if (!walking && motion < 0.006) {
      motion = 0;
      if (!jump) phase = 0.25;
    }
    // Metres per full left/right cycle. The renderer uses the same length for
    // the planted foot's backwards travel relative to the moving avatar.
    const stride = 1.10 * Math.min(motion, 1) + 0.94 * Math.max(0, motion - 1);
    if (walking) {
      if (!tdFrame) targetYaw = Math.atan2(before[0] - x, before[1] - z);
      if (!jump) phase = (phase + travelled / Math.max(0.42, stride)) % 1;
      if (!tdFrame && trackHeading && path.length && cameraMode !== "iso") {
        const turn = targetYaw - bearing;
        bearing +=
          Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-4 * dt));
      }
    }
    const turn = Math.atan2(
      Math.sin(targetYaw - avatarYaw),
      Math.cos(targetYaw - avatarYaw),
    );
    avatarYaw += turn * (1 - Math.exp(-16 * dt));
    rideBlend = clamp(rideBlend + (rideSpeed ? dt / 0.28 : -dt / 0.24), 0, 1);
    if (rideBlend > 0) {
      rideDistance += travelled;
      const lean = clamp(turn * 0.9, -0.21, 0.21) * clamp(speedOnGround / 4, 0, 1);
      rideLean += (lean - rideLean) * (1 - Math.exp(-12 * dt));
    } else if (!rideSpeed) {
      rideMode = null;
      rideDistance = rideLean = 0;
    }
    if (time >= nextMini || !lastZone) {
      mini(x, z, bearing, path, floor);
      const cancel = $("#walk-cancel");
      cancel.hidden = !path.length;
      if (path.length) {
        let metres = 0,
          prev = [x, z];
        for (const p of path) {
          metres += Math.hypot(p[0] - prev[0], p[1] - prev[1]);
          prev = p;
        }
        $("#walk-progress").textContent =
          destinationName + " · " + Math.ceil(metres) + " 米";
      } else $("#walk-progress").textContent = "";
      nextMini = time + 110;
      const nearest = (
        currentCustom ? [currentCustom, ...places] : places
      )
        .filter((s) => (s.floor || 0) < -1.9 === floor < -1.9)
        .map((s) => [
          s,
          Math.hypot(
            s.point[0] - x,
            s.point[1] - z,
            2 * ((s.floor || 0) - floor),
          ),
        ])
        .sort((a, b) => a[1] - b[1])[0];
      lastZone = nearest[0].name;
      refreshTD();
      const station = !campus && tdStationAt(x, z);
      const residence = !campus && fiveResidenceLevel(floor);
      const onStairs = !campus && !residence && fiveWalkStorey(floor) && inFiveStairwell(x, z);
      const shop = !campus && marketPlace(x, z, floor);
      const mainLevel = !campus && newMainConcourseFloorAtHeight(floor);
      const inConcourse = mainLevel && newMainConcourseContains(x, z, mainLevel);
      const teachingThree = !campus && threeLocation(x, z, floor);
      const oldMain = !campus && oldMainLocation(x, z, floor);
      const dorm20 = !campus && southTwentyLabel(x, z, floor);
      const campusLocation = campus?.walkLocation?.(x, z, floor);
      $("#walk-location").textContent = campusLocation || oldMain || dorm20 || (teachingThree
        ? `三号楼 · ${teachingThree.level ? `${teachingThree.level} 层 · ` : ""}${teachingThree.label}`
        : inConcourse
        ? `新主楼 · ${mainLevel} 层连廊`
        : (!campus && (riding >= 0 || inside13(x, z, floor)))
          ? `学生13公寓 · ${Math.round(floor / H) + 1}F`
          : onStairs
        ? `5公寓 · ${fiveRoomLabel(x, z, 0)}`
        : residence && insideFiveResidence(x, z, residence)
        ? `5公寓 · ${residence}F · ${fiveRoomLabel(x, z, residence)}`
        : shop
          ? shop
          : station
          ? "TD走廊 · " + station.name
        : floor < -1.9
          ? "地下一层 · " +
            (nearest[0].id === "north-dorm-b1"
              ? "十三楼纪念门斗"
              : lastZone.replace("负一层", "").split(" · ")[0])
          : (floor >= 5.2 ? "二层平台 · " : "") + lastZone + "附近");
      document.querySelector("#walk-title").textContent = campusLocation || (oldMain ? oldMain.split(" · ")[0] : dorm20 ? "南区 20 公寓" : teachingThree ?
        "三号楼" : inConcourse ? `新主楼 · ${mainLevel} 层连廊` : lastZone);
    }
    const live = Boolean(
      shotCamera || (!campus && cars.some(car=>car.live)) || walking ||
        shuttleState?.live ||
        tdFrame?.driving ||
        motion ||
        jump ||
        landing ||
        velocityX ||
        velocityZ ||
        Math.abs(turn) > 0.005 ||
        rotation ||
        movingManually ||
        (rideSpeed ? rideBlend < 1 : rideBlend > 0) ||
        Math.abs(rideLean) > 0.002 ||
        path.length,
    );
    if (!live) {
      last = 0;
      $("#walk-cancel").hidden = true;
      $("#walk-progress").textContent = "";
      mini(x, z, bearing, path, floor);
    }
    // 落在桩顶时，身后的桩会挡住贴地跟随镜头。抬高镜头以看清脚下和下一桩。
    const tdBalanceView = tdFrame?.pose.motion === "step";
    return {
      shuttle: shuttleState,
      x,
      z,
      bearing: tdBalanceView ? bearing + 0.33 : bearing,
      avatarYaw,
      vx: dt > 0 ? (x - before[0]) / dt : 0,
      vz: dt > 0 ? (z - before[1]) / dt : 0,
      floor,
      rest,
      inLift: !campus && (riding>=0 || cabinAt(x,z,floor)>=0),
      riding,
      canRest: !campus && !rest && !jump && transport === "walk" && Boolean(fiveFurnitureAt(x, z, floor)),
      phase,
      motion,
      stride,
      rideMode,
      rideBlend,
      rideDistance,
      rideLean,
      speed: speedOnGround,
      transport,
      flight: null,
      flightOrbitYaw: 0,
      flightOrbitPitch: 0,
      tdPose: tdFrame?.pose,
      jumpHeight,
      jumpProgress: jump ? clamp(jump.time / airtime, 0, 1) : null,
      landing,
      clock: motion || jump || landing ? time / 1000 : 0,
      walking,
      eye: cameraMode === "eye" && !tdFrame,
      iso: tdBalanceView || cameraMode === "iso",
      path,
      distance: tdBalanceView ? 6.5 : cameraMode === "iso" ? isoDistance : distance,
      pitch,
      live,
    };
  }
  const joy = $("#walk-pad"),
    stick = $("#walk-stick");
  function joystick(e) {
    const r = joy.getBoundingClientRect();
    let x = (e.clientX - r.left - r.width / 2) / (r.width * 0.38),
      y = (e.clientY - r.top - r.height / 2) / (r.height * 0.38);
    const radius = Math.hypot(x, y);
    const scale = radius > 0.1 ? clamp((radius - 0.1) / 0.9, 0, 1) / radius : 0;
    thumb = { x: x * scale, y: y * scale };
    if (scale) stopResting();
    stick.style.transform =
      "translate(" + thumb.x * 21 + "px," + thumb.y * 21 + "px)";
    schedule();
  }
  joy.onpointerdown = (e) => {
    joy.setPointerCapture(e.pointerId);
    joystick(e);
  };
  joy.onpointermove = (e) => {
    if (joy.hasPointerCapture(e.pointerId)) joystick(e);
  };
  joy.onpointerup = joy.onpointercancel = () => {
    thumb = null;
    stick.style.transform = "";
    schedule();
  };
  if (tdPanel) {
    const refocus = () => $("#map").focus({ preventScroll: true });
    tdPanel.action.onclick = () => { useTD(); refocus(); };
    tdPanel.exit.onclick = () => { leaveTD(); refocus(); };
    tdPanel.left.onclick = () => { tdStep("left"); refocus(); };
    tdPanel.right.onclick = () => { tdStep("right"); refocus(); };
    function holdForward(held) {
      tdTouchForward = held;
      schedule();
    }
    tdPanel.forward.onpointerdown = (event) => {
      tdPanel.forward.setPointerCapture(event.pointerId);
      holdForward(true);
    };
    tdPanel.forward.onlostpointercapture = () => { holdForward(false); refocus(); };
  }
  $("#walk-cancel").onclick = () => {
    path = [];
    arrival = null;
    nextMini = 0;
    schedule();
  };
  window.addEventListener("keydown", (e) => {
    if (
      active() &&
      !document.querySelector("dialog[open]") &&
      !["INPUT", "SELECT", "TEXTAREA"].includes(e.target.tagName) &&
      !e.target.isContentEditable &&
      !(e.target.tagName === "BUTTON" && (e.code === "Space" || e.key === " "))
    )
      key(e, true);
  });
  window.addEventListener("keyup", (e) => {
    if (active()) key(e, false);
  });
  window.addEventListener("blur", stop);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stop();
  });
  return {
    go,
    frameTarget(point) {
      if (rest) return;
      const d = Math.hypot(x - point.x, z - point.z);
      trackHeading = false;
      shotCamera = {
        bearing: Math.atan2(x - point.x, z - point.z),
        pitch: cameraMode === "eye" ? Math.min(0.82, 0.28 + (point.y - floor - 1.55) * 0.78 / Math.max(1, d)) : 0.36,
      };
      schedule();
    },
    liftAction,
    setTransport,
    useFurniture,
    canBoardShuttle,
    boardShuttle,
    leaveShuttle,
    walkTrail(points, view) {
      if (shuttle?.isOnboard() || td?.active) return;
      stopResting();
      path = points.slice(1);
      arrival = { id: view.id, view };
      destinationName = view.name;
      trackHeading = true;
      nextMini = 0;
      schedule();
    },
    navigateTo(id, custom) {
      if (transport === "plane" && flight?.airborne) {
        notify?.("飞行中请直接驾驶，或点击地图传送");
        return false;
      }
      const place = custom || views[id] || stationById[id];
      const target = place?.point || place?.approach;
      if (!target) return false;
      return navigate(
        target,
        custom?.name || stationById[id]?.name || place.name,
        { id, view: place },
      );
    },
    setFlightVertical(dir) {
      controlVertical = clamp(dir, -1, 1);
      schedule();
    },
    levelFlight() {
      if (flight) {
        flight.pitch = 0;
        flight.roll = 0;
        flightOrbitYaw = 0;
        flightOrbitPitch = 0;
        schedule();
      }
    },
    look,
    zoom,
    aim,
    tick,
    stop,
    cameraView,
    toggleCockpit() {
      preferredCamera = cameraMode === "eye" ? "follow" : "eye";
      setCamera(preferredCamera);
      schedule();
    },
    overview: () => [x, z, flight ? flight.altitude : floor],
    get bearing() {
      return bearing;
    },
    get transport() {
      return transport;
    },
  };
}

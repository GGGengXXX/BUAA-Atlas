import {setupDrinks} from "./campus/ui/drinks.js";
import { travelMap } from "./campus/engine/travel-map.js";
import { buildingView } from "./campus/engine/building-entry.js";
import { neighborhoodViews, neighborhoodMapViews, closeViews } from "./campus/data/neighborhoods.js";
import { applyHeightEvidence, heightEvidence } from "./campus/data/height-evidence.js";
import { stops, buildings } from "./campus/data/geography.js";
import { isWalkable } from "./campus/engine/walk-network.js";
import { startMap } from "./campus/engine/map.js";
import {cars,nearestCar,cabinAt,liftWall} from "./campus/places/north/dorm13-lift.ts";
import { liftAt13, levels as dorm13Levels } from "./campus/places/north/dorm13-plan.ts";
import { loadFacadeSkins } from "./campus/data/facade-skins.js";
import { elevatorAt, fiveFloorCount, fiveResidenceHeight, fiveStairs, fiveYaw } from "./campus/places/student-five/student-five-plan.js";
import { threeElevatorAt, threeFloors, threeLiftPoint, threeSpawn, threeYaw } from "./campus/places/teaching/teaching-three/plan.ts";
import { interiorSpawn } from "./interiors/index.ts";
import { session } from "./net/session.ts";
import {
  NEW_MAIN_CONCOURSE_FLOORS, newMainConcourseContains, newMainConcourseFloorAtHeight, newMainConcourseHeight,
  newMainConcourseLanding, routeThroughNewMainConcourse,
} from "./campus/places/newmain/newmain-concourse.js";
// Use published heights first, then the model scaled to the documented storeys.
applyHeightEvidence(buildings);
const skins = await loadFacadeSkins();
const $ = (selector) => document.querySelector(selector);
const dialog = $("#modal");
const stopsById = new Map(stops.map((p) => [p.id, p]));
const viewsById = new Map(neighborhoodViews.map((p) => [p.id, p]));
const buildingsById = new Map(buildings.map((p) => [p.id, p]));
const mapped = new Set([
  ...stops.map((p) => p.buildingId),
  ...neighborhoodViews.map((p) => p.buildingId || p.id),
]);
const places = [
  ...stops.map((p) => ({ id: p.id, name: p.name, mapPoint: [p.x, p.y] })),
  ...neighborhoodMapViews.map((p) => ({
    id: p.id,
    name: p.name,
    mapPoint: p.labelPoint || p.point,
  })),
  ...buildings
    .filter((b) => b.name && !mapped.has(b.id))
    .map((b) => ({
      id: b.id,
      name: b.name,
      mapPoint: b.points.reduce(
        (sum, [x, z]) => [
          sum[0] + x / b.points.length,
          sum[1] + z / b.points.length,
        ],
        [0, 0],
      ),
    })),
];
let toastTimer;
function notify(message) {
  $("#toast").textContent = message;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => ($("#toast").textContent = ""), 2800);
}
function move(id, view, hash) {
  if (dialog.open) dialog.close();
  explorer.walkTo(id, view);
  history.replaceState(null, "", hash);
  $("#map").focus({ preventScroll: true });
}
function visit(id, index) {
  const building = buildingsById.get(id);
  let view = viewsById.get(id);
  if (!view && !stopsById.has(id) && building) view = buildingView(building);
  if (!view && !stopsById.has(id)) return false;
  const shot = closeViews[id]?.[index];
  if (shot && view) view = { ...view, ...shot, explicitCamera: "eye" };
  move(
    id,
    view,
    "#walk=" + encodeURIComponent(id) + (shot ? "&view=" + index : ""),
  );
  return true;
}
function visitPoint(point) {
  if (!point.every(Number.isFinite) || !isWalkable(point)) {
    $("#map-message").textContent = "这里无法落脚，请点附近的路面或地标。";
    return false;
  }
  move(
    "ground",
    { id: "ground", name: "地图落点", point },
    "#point=" + point.join(","),
  );
  return true;
}
function openMap() {
  if (dialog.open || explorer.shuttle?.isOnboard()) return;
  explorer.stopWalking();
  $("#travel-map").replaceChildren();
  $("#map-message").textContent = "";
  dialog.showModal();
  travelMap(
    $("#travel-map"),
    explorer.playerPosition(),
    visit,
    visitPoint,
    places,
  );
}
$("#open-map").onclick = openMap;
dialog.querySelector(".close").onclick = () => dialog.close();
dialog.addEventListener("keydown", (e) => {
  if (e.key.toLowerCase() === "m" && !e.repeat) {
    e.preventDefault();
    e.stopPropagation();
    dialog.close();
  }
});
$("#layers").onclick = () => {
  $("#layer-menu").hidden = !$("#layer-menu").hidden;
};
const drinkPrompt=setupDrinks();
const lift = $("#five-lift"), liftOpen = $("#five-lift-open");
const liftStatus = $("#five-lift-status"), liftDisplay = $("#five-lift-level");
const liftClose = $("#five-lift-close");
const liftBuildingName = $("#lift-building-name");
const chair = $("#five-chair"), bed = $("#five-bed"), rise = $("#five-rise");
const riseLabel = rise.querySelector("span");
const newMainLevels = $("#newmain-levels");
const newMainLevelsOpen = $("#newmain-levels-open");
const newMainLevel = $("#newmain-level");
const newMainWing = $("#newmain-wing");
const newMainWings = [..."ABCDEFG"];
let rideTimer = 0;
let rideClock = 0;

function visitDorm13Lift(level) {
  move("dorm13-lift", { ...viewsById.get("dorm13-lift"), floor: dorm13Levels[level-1] },
    "#walk=dorm13-lift&floor=" + level);
}
function visitNewMainConcourse(level, wing) {
  const floor = newMainConcourseHeight(level);
  if (!floor || !newMainWings.includes(wing)) return false;
  const point = newMainConcourseLanding(wing);
  const onward = newMainConcourseLanding(wing === "D" ? "E" : "D");
  const route = routeThroughNewMainConcourse(point, onward, level);
  const [lookX, lookZ] = route?.find(([x, z]) => Math.hypot(x - point[0], z - point[1]) > 0.3) ?? onward;
  const heading = Math.atan2(point[0] - lookX, point[1] - lookZ);
  move("newmain-concourse", {
    name: `新主楼 · ${wing}座 · ${level}层`, point, floor, heading,
    explicitCamera: "eye", pitch: 0.27,
  }, `#walk=newmain-concourse&floor=${level}&wing=${wing}`);
  return true;
}
newMainLevel.replaceChildren(...NEW_MAIN_CONCOURSE_FLOORS.map(({ floor }) =>
  new Option(floor + " 层", floor)));
newMainWing.replaceChildren(...newMainWings.map((wing) => new Option(wing + " 座", wing)));
function openNewMainLevels() {
  if (newMainLevels.open) return;
  if (dialog.open) dialog.close();
  explorer.stopWalking();
  const [x, z, y] = explorer.playerPosition();
  const level = newMainConcourseFloorAtHeight(y);
  newMainLevel.value = level && newMainConcourseContains(x, z, level) ? level : 2;
  newMainWing.value = newMainWings.reduce((best, wing) => {
    const a = newMainConcourseLanding(wing), b = newMainConcourseLanding(best);
    return Math.hypot(a[0] - x, a[1] - z) < Math.hypot(b[0] - x, b[1] - z) ? wing : best;
  }, "A");
  newMainLevels.showModal();
}
newMainLevelsOpen.onclick = openNewMainLevels;
$("#newmain-levels-map").onclick = openNewMainLevels;
newMainLevels.querySelector("form").addEventListener("submit", (event) => {
  if (event.submitter?.value !== "visit") return;
  event.preventDefault();
  newMainLevels.close();
  visitNewMainConcourse(Number(newMainLevel.value), newMainWing.value);
});
$("#newmain-plaza-exit").onclick = () => {
  newMainLevels.close();
  visit("newmain-plaza");
};

function visitElevator(level) {
  move("five-elevator", { ...viewsById.get("five-elevator"), floor: fiveResidenceHeight(level) },
    "#walk=five-elevator" + (level === 1 ? "" : "&floor=" + level));
}
function visitTeachingElevator(level) {
  const floor = threeFloors[level - 1];
  if (!floor) return false;
  move("teaching-three-elevator", {
    name: `三号楼 · ${level} 层电梯`, point: threeLiftPoint, floor: floor.y,
    heading: threeYaw + Math.PI, explicitCamera: "eye", pitch: 0.27,
  }, `#interior=teaching-three&floor=${level}&spawn=elevator`);
  return true;
}
const lifts = [
  { name: "三号楼", count: threeFloors.length, at: threeElevatorAt, arrive: visitTeachingElevator },
  { name: "5 公寓", count: fiveFloorCount, at: elevatorAt, arrive: visitElevator },
];
function liftAt(position) {
  for (const station of lifts) {
    const level = station.at(...position);
    if (level) return { station, level };
  }
  return null;
}
function visitStair(stair, level) {
  move("five-stair", {
    name: `5公寓 · ${stair.label}`, point: stair.point, floor: fiveResidenceHeight(level),
    explicitCamera: "eye", heading: fiveYaw, pitch: 0.28,
  }, `#walk=five-stair&stair=${stair.id}&floor=${level}`);
}
function updateLiftPanel(current) {
  liftDisplay.textContent = current + "F";
  for (const button of liftButtons) {
    const here = Number(button.value) === current;
    button.disabled = here || Boolean(rideTimer);
    if (here) button.setAttribute("aria-current", "true");
    else button.removeAttribute("aria-current");
  }
}
const exitLift=$("#dorm13-exit");
exitLift.onclick=()=>{
  const i=cabinAt(...explorer.playerPosition());
  if(i>=0&&cars[i].phase==="open")explorer.liftAction(i,"exit");
};
function liftPrompt(x,z,floor,riding){
  const inside=cabinAt(x,z,floor);
  const landing=liftAt13(x,z,floor);
  const i=riding>=0?riding:inside>=0?inside:nearestCar(x);
  const car=cars[i];
  const open=car.phase==="open"&&Math.abs(car.y-floor)<.03;
  const boarding=inside>=0&&z<liftWall-.48;
  exitLift.hidden=inside<0||!open;
  liftOpen.hidden=riding<0&&inside<0&&!landing&&!liftAt([x,z,floor]);
  liftOpen.disabled=riding>=0||Boolean((landing||inside>=0)&&car.live);
  let label="选择楼层";
  if(riding>=0)label=car.phase==="closing"?"正在关门":car.phase==="opening"?"到站开门":car.level+"F · 前往 "+(dorm13Levels.indexOf(car.target)+1)+"F";
  else if(!boarding&&(landing||inside>=0))label=car.live?"等待电梯 · "+car.level+"F":open?"走进电梯":"呼叫电梯";
  if(liftOpen.firstChild.nodeValue!==label+" ")liftOpen.firstChild.nodeValue=label+" ";
}
function openLift() {
  if (explorer.mode !== "walk" || document.querySelector("dialog[open]")) return;
  const pos = explorer.playerPosition();
  const inside=cabinAt(...pos);
  const landing=liftAt13(...pos);
  if((landing||inside>=0)&&(inside<0||pos[1]>=liftWall-.48)){
    const i=nearestCar(pos[0]),car=cars[i];
    if(!car.live)explorer.liftAction(i,car.phase==="open"&&Math.abs(car.y-pos[2])<.03?"enter":"call",landing);
    return;
  }
  const dorm13=inside>=0&&cars[inside].phase==="open"?cars[inside].level:0;
  const entry = liftAt(pos);
  const current = dorm13 || entry?.level;
  if (!current) return;
  const count = dorm13 ? dorm13Levels.length : entry.station.count;
  liftBuildingName.textContent = dorm13 ? "13 公寓 · 东厅" : entry.station.name;
  lift.dataset.floorCount = count;
  for (const button of liftButtons) button.hidden = Number(button.value) > count;
  explorer.stopWalking();
  liftStatus.textContent = dorm13 ? "选择楼层（4–7 层暂按 3 层布局）" : "选择楼层";
  updateLiftPanel(current);
  lift.showModal();
}
const liftButtons = Array.from({ length: Math.max(fiveFloorCount, dorm13Levels.length, threeFloors.length) }, (_, i) => {
  const level = i + 1, button = document.createElement("button");
  button.type = "button";
  button.textContent = level + "F";
  button.value = level;
  button.setAttribute("aria-label", level + " 层");
  button.onclick = () => {
    const pos = explorer.playerPosition();
    const i=cabinAt(...pos);
    if(i>=0){
      if(pos[1]>=liftWall-.48||cars[i].phase!=="open"||level===cars[i].level)return;
      finishLift();
      explorer.liftAction(i,"ride",level);
      return;
    }
    const current = liftAt(pos);
    if (rideTimer || !current || current.level === level || level > current.station.count) return;
    liftStatus.textContent = "前往 " + level + " 层";
    lift.classList.add("is-riding");
    liftClose.disabled = true;
    const steps = Math.abs(level - current.level);
    const isTeachingThree = current.station.at === threeElevatorAt;
    if (isTeachingThree) {
      const direction = Math.sign(level - current.level);
      let displayed = current.level;
      rideClock = setInterval(() => {
        displayed += direction;
        liftDisplay.textContent = displayed + "F";
        if (displayed === level) clearInterval(rideClock);
      }, 430);
    }
    rideTimer = setTimeout(() => {
      finishLift();
      current.station.arrive(level);
      notify("已到 " + level + " 层");
    }, isTeachingThree ? 320 + steps * 430 : 430 + steps * 110);
    updateLiftPanel(current.level);
  };
  $("#five-lift-floors").append(button);
  return button;
});
function finishLift() {
  clearTimeout(rideTimer);
  clearInterval(rideClock);
  rideTimer = 0;
  rideClock = 0;
  lift.classList.remove("is-riding");
  liftClose.disabled = false;
  if (lift.open) lift.close();
}
liftOpen.onclick = openLift;
liftClose.onclick = () => lift.close();
lift.addEventListener("cancel", (event) => {
  if (rideTimer) event.preventDefault();
});
function useFurniture(kind) {
  if (explorer.mode !== "walk" || document.querySelector("dialog[open]")) return;
  if (explorer.useFurniture(kind)) $("#map").focus({ preventScroll: true });
}
chair.onclick = () => useFurniture("sit");
bed.onclick = () => useFurniture("sleep");
rise.onclick = () => useFurniture("stand");
window.addEventListener("keydown", (event) => {
  if (event.repeat || event.defaultPrevented || event.target.isContentEditable ||
      ["INPUT", "SELECT", "TEXTAREA"].includes(event.target.tagName)) return;
  const key = event.key.toLowerCase();
  if(document.querySelector("dialog[open]"))return;
  if(key==="f" && explorer.mode==="walk" && !$("#drink-buy").hidden)$("#drink-buy").click();
  else if (key === "f" && !liftOpen.hidden && !liftOpen.disabled) openLift();
  else if ((key === "f" || key === "escape") && !rise.hidden) useFurniture("stand");
  else if (key === "f" && !chair.hidden) useFurniture("sit");
  else if (key === "r" && !bed.hidden) useFurniture("sleep");
});
const explorer = startMap({
  skins,
  openTravel: openMap,
  onWalkPosition: ({ x, z, floor, riding, rest, canRest, avatarYaw, motion, rideMode, flight, shuttle }) => {
    if (shuttle?.onboard) {
      drinkPrompt(x, z, Infinity);
      liftOpen.hidden = exitLift.hidden = newMainLevelsOpen.hidden = chair.hidden = bed.hidden = rise.hidden = true;
      return;
    }
    session().report({
      scene: "campus",
      x,
      z,
      y: flight ? flight.altitude : floor,
      heading: avatarYaw ?? 0,
      anim: flight?.airborne ? "fly" : motion > 1 ? "run" : motion > 0.05 ? "walk" : "idle",
      ride: rideMode ?? "walk",
      pitch: flight?.pitch,
      roll: flight?.roll,
    });
    drinkPrompt(x, z, flight ? Infinity : floor);
    if (flight) liftOpen.hidden = true;
    else liftPrompt(x, z, floor, riding);
    newMainLevelsOpen.hidden = Boolean(flight) || !(x > 805 && x < 1066 && z > 565 && z < 803);
    chair.hidden = bed.hidden = !canRest;
    rise.hidden = !rest;
    if (rest) riseLabel.textContent = rest.kind === "sleep" ? "起床" : "起身";
  },
  openExtra: visit,
  select: visit,
  inspect: (b) => visit(b.id),
  notify,
  status: (t) => ($("#state").textContent = t + " · 学院路校区"),
});
function visitLink() {
  if (explorer.shuttle?.isOnboard()) return;
  if (lift.open) finishLift();
  const params = new URLSearchParams(location.hash.slice(1));
  if (params.get("interior") === "teaching-three") {
    const room = params.get("room");
    const level = Number(params.get("floor") ?? room?.[0] ?? 1);
    if (params.get("spawn") === "elevator" && visitTeachingElevator(level)) return;
    const view = threeSpawn(level, room ?? undefined) ?? threeSpawn();
    if (view) move("teaching-three", { ...view, explicitCamera: "eye", pitch: 0.28 }, location.hash);
    return;
  }
  // #interior=<id>：直接站到某个室内的入口处（室内与校园是同一个空间）。
  const room = params.get("interior") && interiorSpawn(params.get("interior"), params.get("spawn") || undefined);
  if (room) {
    move("ground", { id: "ground", name: room.name, point: room.point, floor: room.floor, heading: room.heading,
      explicitCamera: "follow", distance: 3.4 }, location.hash);
    return;
  }
  const storey = Number(params.get("floor"));
  if (params.get("walk")==="dorm13-lift" && Number.isInteger(storey) && storey>=1 && storey<=dorm13Levels.length) {
    visitDorm13Lift(storey);
    return;
  }
  if (params.get("walk") === "newmain-concourse" &&
      visitNewMainConcourse(storey, (params.get("wing") ?? "A").toUpperCase())) return;
  if (Number.isInteger(storey) && storey >= 1 && storey <= fiveFloorCount) {
    if (params.get("walk") === "five-elevator") {
      visitElevator(storey);
      return;
    }
    if (params.get("walk") === "five-stair") {
      const stair = fiveStairs.find(({ id }) => id === params.get("stair"));
      if (stair) {
        visitStair(stair, storey);
        return;
      }
    }
  }
  const coords = params.get("point");
  if (
    coords &&
    /^-?\d+(?:\.\d+)?,-?\d+(?:\.\d+)?$/.test(coords) &&
    visitPoint(coords.split(",").map(Number))
  )
    return;
  const index = params.get("view");
  if (
    !visit(
      params.get("walk"),
      index !== null && /^\d+$/.test(index) ? Number(index) : undefined,
    )
  )
    visit("main");
}
visitLink();
window.addEventListener("hashchange", visitLink);
// 开发调试入口：控制台里用 __atlas.explorer / __atlas.session 检查状态。
if (import.meta.env?.DEV) window.__atlas = { explorer, session: session() };

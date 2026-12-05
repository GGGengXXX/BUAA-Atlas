import { travelMap } from "./campus/engine/travel-map.js";
import { buildingView } from "./campus/engine/building-entry.js";
import { neighborhoodViews, closeViews } from "./campus/data/neighborhoods.js";
import { heightEvidence } from "./campus/data/height-evidence.js";
import { stops, buildings } from "./campus/data/geography.js";
import { isWalkable } from "./campus/engine/walk-network.js";
import { startMap } from "./campus/engine/map.js";
import { liftAt13, levels as dorm13Levels } from "./campus/places/north/dorm13-plan.ts";
import { elevatorAt, fiveFloorCount, fiveResidenceHeight, fiveStairs, fiveYaw } from "./campus/places/student-five/student-five-plan.js";
import { interiorSpawn } from "./interiors/index.ts";
import { session } from "./net/session.ts";
// Use published heights first, then the model scaled to the documented storeys.
for (const b of buildings) {
  const source = heightEvidence[b.id];
  if (!source) continue;
  if (source.meters != null) {
    b.height = source.meters;
    b.heightSource = "height";
  } else if (b.heightSource !== "height") {
    b.height = source.modelHeight ?? Number((source.levels * 3.3).toFixed(1));
    b.heightSource = "levels";
  }
  b.levels = source.levels;
}
const icons = {
  campus:
    '<path d="M2 20h20M3 18h18M4 18V9h5v9m6 0V9h5v9M9 18V6l3-3 3 3v12M7 11v1m0 2v1m10-4v1m0 2v1M11 9h2m-2 3h2m-2 6v-3h2v3"/>',
  plus: '<path d="M5 12h14m-7-7v14"/>',
  minus: '<path d="M5 12h14"/>',
  fit: '<path d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6"/>',
  layers: '<path d="m12 3 10 5-10 5L2 8zM3 12l9 5 9-5M3 16l9 5 9-5"/>',
  mouse: '<rect x="6" y="2" width="12" height="20" rx="6"/><path d="M12 5v4"/>',
  rotate: '<path d="M4 10a8 8 0 1 1 1.3 7M4 5v5h5"/>',
};
function icon(k) {
  return (
    '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">' +
    icons[k] +
    "</svg>"
  );
}
document
  .querySelectorAll("[data-i]")
  .forEach((el) => (el.outerHTML = icon(el.dataset.i)));
const skins = {};
await Promise.all(
  Object.entries({
    main: "main-window",
    modern: "newmain-facade",
  }).map(async ([key, file]) => {
    const img = new Image();
    img.src = "./photos/" + file + ".jpg";
    try {
      await img.decode();
      skins[key] = img;
    } catch {
      /* The vector facade remains available if an optional texture is unavailable. */
    }
  }),
);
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
  ...neighborhoodViews.map((p) => ({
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
  if (dialog.open) return;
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
const lift = $("#five-lift"), liftOpen = $("#five-lift-open");
const liftStatus = $("#five-lift-status"), liftDisplay = $("#five-lift-level");
const liftClose = $("#five-lift-close");
const chair = $("#five-chair"), bed = $("#five-bed"), rise = $("#five-rise");
const riseLabel = rise.querySelector("span");
let rideTimer = 0;

function visitDorm13Lift(level) {
  move("dorm13-lift", { ...viewsById.get("dorm13-lift"), floor: dorm13Levels[level-1] },
    "#walk=dorm13-lift&floor=" + level);
}
function visitElevator(level) {
  move("five-elevator", { ...viewsById.get("five-elevator"), floor: fiveResidenceHeight(level) },
    "#walk=five-elevator" + (level === 1 ? "" : "&floor=" + level));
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
function openLift() {
  if (explorer.mode !== "walk" || document.querySelector("dialog[open]")) return;
  const pos = explorer.playerPosition();
  const dorm13 = liftAt13(...pos);
  const current = dorm13 || elevatorAt(...pos);
  if (!current) return;
  lift.querySelector(".five-lift-head span").textContent = dorm13 ? "13 公寓 · 东厅" : "5 公寓";
  for (const button of liftButtons) button.hidden = Number(button.value) > (dorm13 ? dorm13Levels.length : fiveFloorCount);
  explorer.stopWalking();
  liftStatus.textContent = dorm13 ? "选择楼层（4–7 层暂按 3 层布局）" : "选择楼层";
  updateLiftPanel(current);
  lift.showModal();
}
const liftButtons = Array.from({ length: Math.max(fiveFloorCount, dorm13Levels.length) }, (_, i) => {
  const level = i + 1, button = document.createElement("button");
  button.type = "button";
  button.textContent = level + "F";
  button.value = level;
  button.setAttribute("aria-label", level + " 层");
  button.onclick = () => {
    const pos = explorer.playerPosition();
    const dorm13 = liftAt13(...pos);
    if (dorm13 && level>dorm13Levels.length) return;
    const current = dorm13 || elevatorAt(...pos);
    if (rideTimer || !current || current === level) return;
    liftStatus.textContent = "前往 " + level + " 层";
    lift.classList.add("is-riding");
    liftClose.disabled = true;
    rideTimer = setTimeout(() => {
      finishLift();
      if (dorm13) visitDorm13Lift(level);
      else visitElevator(level);
      notify("已到 " + level + " 层");
    }, 430 + Math.abs(level - current) * 110);
    updateLiftPanel(current);
  };
  $("#five-lift-floors").append(button);
  return button;
});
function finishLift() {
  clearTimeout(rideTimer);
  rideTimer = 0;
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
  if (key === "f" && !liftOpen.hidden) openLift();
  else if ((key === "f" || key === "escape") && !rise.hidden) useFurniture("stand");
  else if (key === "f" && !chair.hidden) useFurniture("sit");
  else if (key === "r" && !bed.hidden) useFurniture("sleep");
});
const explorer = startMap({
  skins,
  openTravel: openMap,
  onWalkPosition: ({ x, z, floor, rest, canRest, avatarYaw, motion }) => {
    session().report({ scene: "campus", x, z, y: floor, heading: avatarYaw ?? 0,
      anim: motion > 1 ? "run" : motion > 0.05 ? "walk" : "idle" });
    liftOpen.hidden = !liftAt13(x,z,floor) && !elevatorAt(x, z, floor);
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
  if (lift.open) finishLift();
  const params = new URLSearchParams(location.hash.slice(1));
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

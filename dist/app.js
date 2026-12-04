import { travelMap } from "./travel-map.js";
import { buildingView } from "./building-entry.js";
import { neighborhoodViews, closeViews } from "./neighborhoods.js";
import { heightEvidence } from "./height-evidence.js";
import { stops, buildings } from "./geography.js";
import { isWalkable } from "./walk-network.js";
import { startMap } from "./map.js";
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
const explorer = startMap({
  skins,
  openTravel: openMap,
  openExtra: visit,
  select: visit,
  inspect: (b) => visit(b.id),
  notify,
  status: (t) => ($("#state").textContent = t + " · 学院路校区"),
});
function visitLink() {
  const params = new URLSearchParams(location.hash.slice(1));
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

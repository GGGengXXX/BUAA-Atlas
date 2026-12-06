import type { Scene } from "three";
import { startMap } from "../campus/engine/map.js";
import { travelMap } from "../campus/engine/travel-map.js";
import { addArchitecture } from "./architecture.ts";
import {
  areas, bounds, buildings, campusOutline, center, projection, roads, stops, type Point, type Stop,
} from "./data/campus.ts";
import { addLandscape } from "./landscape.ts";
import { addLibrary } from "./library.ts";
import { libraryIndoors } from "./library-plan.ts";
import { canWalkSegment, isWalkable, routeBetween, slideMove } from "./navigation.ts";
import { extent, groundGeometry, makeGround, makeTrees, paintSky } from "./terrain.ts";

const startId = "mirror";
const name = "沙河校区";
const campus = {
  areas, bounds, buildings, campusOutline, center, projection, roads, stops, extent,
  makeGround, makeTrees, groundGeometry, paintSky, startId, name,
  planBuildings: buildings,
  sunOffset: [-430, 640, 590],
  floorAt: () => 0,
  indoors: libraryIndoors,
  canWalkSegment,
  routeBetween,
  slideMove,
  buildScene(scene: Scene) {
    addArchitecture(scene);
    addLibrary(scene);
    return addLandscape(scene);
  },
};
const $ = <El extends HTMLElement = HTMLElement>(selector: string) => document.querySelector<El>(selector)!;
const dialog = $<HTMLDialogElement>("#modal");
const selector = $<HTMLSelectElement>("#shahe-places");
const places = new Map(stops.map((place) => [place.id, place]));
const toast = $("#toast");
let toastTimer: ReturnType<typeof setTimeout>;

document.title = "北航漫游 · 沙河校区";
$(".map-area").setAttribute("aria-label", "沙河校区互动地图");
$(".map-title h2").textContent = name;
$(".walk-place .eyebrow").textContent = name;
$("#modal-title").textContent = "沙河校区地图";
$("#walk-location").textContent = "天空之镜附近";
$("#xueyuan-map-links").hidden = true;
$("#shahe-panorama").hidden = false;
$("#shahe-map-tools").hidden = false;
selector.replaceChildren(...stops.map(({ id, name }) => new Option(name, id)));

function notify(message: string) {
  toast.textContent = message;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toast.textContent = ""; }, 2800);
}
function go(place: Stop | { id: string; name: string; point: Point }, hash: string) {
  dialog.close();
  explorer.walkTo(place.id, place);
  history.replaceState(null, "", hash);
  $("#map").focus({ preventScroll: true });
}
function visit(id: string) {
  const place = places.get(id);
  if (!place) return false;
  selector.value = id;
  go(place, "#walk=" + encodeURIComponent(id));
  return true;
}
function visitPoint(point: Point) {
  if (!isWalkable(point)) {
    $("#map-message").textContent = "这里无法落脚，请点附近的路面或地标。";
    return false;
  }
  go({ id: "ground", name: "地图落点", point }, "#point=" + point.join(","));
  return true;
}
function openTravel() {
  if (dialog.open) return;
  explorer.stopWalking();
  $("#travel-map").replaceChildren();
  $("#map-message").textContent = "";
  dialog.showModal();
  travelMap($("#travel-map"), explorer.playerPosition(), visit, visitPoint, stops, campus);
}
const explorer = startMap({
  campus,
  skins: undefined,
  onWalkPosition: undefined,
  select: visit,
  inspect(building: { id: string; name?: string }) {
    const place = stops.find(({ buildingId }) => buildingId === building.id);
    if (place) visit(place.id);
    else if (building.name) notify(building.name);
  },
  notify,
  status: (text: string) => { $("#state").textContent = text + " · " + name; },
  openExtra: visit,
  openTravel,
  onArrival(id: string) {
    const place = places.get(id);
    if (!place) return;
    selector.value = id;
    history.replaceState(null, "", "#walk=" + id);
  },
});
$("#open-map").onclick = openTravel;
$("#layers").onclick = () => { $("#layer-menu").hidden = !$("#layer-menu").hidden; };
dialog.querySelector<HTMLButtonElement>(".close")!.onclick = () => dialog.close();
dialog.addEventListener("keydown", (e) => {
  if (e.key.toLowerCase() === "m" && !e.repeat && e.target !== selector) {
    e.preventDefault();
    e.stopPropagation();
    dialog.close();
  }
});
$("#shahe-visit").onclick = () => visit(selector.value);
$("#shahe-walk").onclick = () => {
  const place = places.get(selector.value);
  if (!place) return;
  if (explorer.followRoute(place.id, place)) {
    dialog.close();
    $("#map").focus({ preventScroll: true });
  } else {
    $("#map-message").textContent = "当前无法步行前往，可以使用传送。";
  }
};
for (const button of document.querySelectorAll<HTMLButtonElement>("#shahe-map-tools [data-mode]")) {
  button.addEventListener("click", () => {
    const mode = button.dataset.mode!;
    dialog.close();
    if (mode === "model" || mode === "plan") explorer.fit();
    $("#map").focus({ preventScroll: true });
  });
}

function visitLink() {
  const params = new URLSearchParams(location.hash.slice(1));
  const coords = params.get("point");
  if (coords && /^-?\d+(?:\.\d+)?,-?\d+(?:\.\d+)?$/.test(coords)) {
    const [x, z] = coords.split(",").map(Number);
    if (visitPoint([x!, z!])) return;
  }
  if (params.get("interior") === "shahe-library" && visit("library-atrium")) return;
  if (!visit(params.get("walk") ?? startId)) visit(startId);
}
visitLink();
window.addEventListener("hashchange", visitLink);
if (import.meta.env.DEV) Object.assign(window, { __atlas: { explorer, campus: "shahe" } });

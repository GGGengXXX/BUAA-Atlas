import type { Scene } from "three";
import { startMap } from "../campus/engine/map.js";
import { travelMap } from "../campus/engine/travel-map.js";
import { addArchitecture } from "./architecture.ts";
import {
  areas, bounds, buildings, campusOutline, center, projection, roads, site, stops as campusStops, type Point, type Stop,
} from "./data/campus.ts";
import { addLandscape } from "./landscape.ts";
import { addLibrary } from "./library.ts";
import { boxRing, floorByHeight, libraryDestinations, libraryIndoors, libraryLocation } from "./library-plan.ts";
import { canWalkSegment, isWalkable, routeBetween, shaheFloorAt, slideMove, traceHeight } from "./navigation.ts";
import { extent, groundGeometry, makeGround, makeTrees, paintSky } from "./terrain.ts";

const startId = "mirror";
const name = "沙河校区";
const libraryStops: Stop[] = libraryDestinations.map(({id,name,u,v,lookU,lookV,floor})=>{
  const point=site(u,v), [a,b]=site(lookU,lookV);
  return {id,name,point,mapPoint:point,x:point[0],y:point[1],floor,
    mapMarker:false,heading:Math.atan2(point[0]-a,point[1]-b),pitch:0.07,explicitCamera:"eye"};
});
const stops=[...campusStops,...libraryStops];
function drawWalkPlan(ctx:CanvasRenderingContext2D,x:number,z:number,floor:number) {
  if (!libraryLocation(x,z,floor)) return;
  const plan=floorByHeight(floor);
  const path=(points:Point[])=>{
    points.forEach(([u,v],i)=>{
      const [a,b]=site(u,v);
      if(i) ctx.lineTo(a,b); else ctx.moveTo(a,b);
    });
    ctx.closePath();
  };
  ctx.save();
  ctx.beginPath();
  path(boxRing(plan.bounds));
  ctx.fillStyle="#efe4d2";
  ctx.fill();
  ctx.beginPath();
  for (const {ring} of plan.holes) path(ring);
  ctx.fillStyle="#b1aa9b";
  ctx.fill();
  ctx.beginPath();
  for (const {box} of plan.walls) path(boxRing(box));
  ctx.lineWidth=0.9;
  ctx.strokeStyle="#7a6e62";
  ctx.stroke();
  ctx.restore();
}
const campus = {
  areas, bounds, buildings, campusOutline, center, projection, roads, stops, extent,
  makeGround, makeTrees, groundGeometry, paintSky, startId, name,
  planBuildings: buildings,
  sunOffset: [-430, 640, 590],
  floorAt: shaheFloorAt,
  walkLocation: libraryLocation,
  drawWalkPlan,
  isWalkable,
  continuousHeight: traceHeight,
  walkLightLevels: (height: number) => height < -0.5 ? [1.48, 0.0] : undefined,
  indoors: libraryIndoors,
  canWalkSegment,
  routeBetween,
  slideMove,
  buildScene(scene: Scene) {
    addArchitecture(scene);
    const updateLibrary=addLibrary(scene);
    const landscape=addLandscape(scene);
    return {
      ...landscape,
      updateView(x:number,z:number,close:boolean) {
        landscape.updateView(x,z,close);
        updateLibrary(x,z);
      },
    };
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
const groundLibraryIds = new Set(["library-atrium", "library-dome"]);
const outdoor = document.createElement("optgroup");
outdoor.label = "沙河校区";
outdoor.append(...campusStops.filter(({ id }) => !groundLibraryIds.has(id))
  .map(({ id, name }) => new Option(name, id)));
const indoor = document.createElement("optgroup");
indoor.label = "沙河图书馆楼层";
const floorMenu = [
  ...libraryStops.filter(place => place.floor! < 0),
  ...campusStops.filter(({ id }) => groundLibraryIds.has(id)),
  ...libraryStops.filter(place => place.floor! > 0),
];
indoor.append(...floorMenu.map(({ id, name }) => new Option(name, id)));
selector.replaceChildren(outdoor, indoor);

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
  if (dialog.open || explorer.shuttle?.isOnboard()) return;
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
  if (explorer.shuttle?.isOnboard()) return;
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

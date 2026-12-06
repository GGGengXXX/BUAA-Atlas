import { mappedDoors } from "../../data/entrances.js";
import { buildings } from "../../data/geography.js";
import { newMainBusStopLocal } from "./newmain-bus-stop-plan.ts";
import { newMainPodiumHeight } from "./newmain-shell.js";

// New Main Building, Beihang Xueyuan Road campus. Local east/south metres.
// Footprints © OpenStreetMap contributors (ODbL 1.0), see ../GEOGRAPHY.md.
// The north portal runs from the campus road to the open courtyard, between G and A.
// The podium omits the entire portal, courtyard and seven tower footprints.
// Split into simple rings along tower cutouts for stable triangulation.
export const podiumParts = [
  {"points":[[825.2423,675.45],[828.1329,675.45],[827.5,649.8],[867.5,648.8],[868.1575,675.45],[873.4817,675.45],[872.6,648.3],[900.7765,646.746],[900.7,644.5],[827.6,646.8],[826.6,614.6],[899.6,612.2],[899.3638,605.2633],[822.8,608.0]],"holes":[]},
  {"points":[[1046.6,600.0],[971.4174,602.6876],[971.6,608.0],[1043.9,605.6],[1044.9,637.6],[972.7,640.0],[972.8493,644.3435],[1001.6,644.2],[1002.6022,675.45],[1006.2373,675.45],[1005.4,642.6],[1043.5,641.6],[1044.3615,675.45],[1049.3319,675.45]],"holes":[]},
  {"points":[[1049.3319,675.45],[1044.3615,675.45],[1045.2,708.4],[1007.1,709.3],[1006.2373,675.45],[1002.6022,675.45],[1003.8,712.8],[1004.5,735.8],[1005.0,748.9],[978.2561,749.75],[1008.3462,749.75],[1007.8,714.0],[1044.9,713.5],[1045.4546,749.75],[1052.0223,749.75]],"holes":[]},
  {"points":[[873.4817,675.45],[868.1575,675.45],[869.2,717.7],[829.2,718.7],[828.1329,675.45],[825.2423,675.45],[827.9326,749.75],[829.7802,749.75],[829.3,721.3],[869.2,720.6],[869.692,749.75],[875.8945,749.75]],"holes":[]},
  {"points":[[1052.0223,749.75],[1045.4546,749.75],[1045.7981,772.2],[1052.8351,772.2]],"holes":[]},
  {"points":[[1008.3462,749.75],[978.2561,749.75],[876.0,753.0],[875.8945,749.75],[869.692,749.75],[870.0709,772.2],[876.1636,772.2],[875.8,756.7],[1005.1,753.6],[1005.5364,772.2],[1008.6892,772.2]],"holes":[]},
  {"points":[[829.7802,749.75],[827.9326,749.75],[828.7455,772.2],[830.1591,772.2]],"holes":[]},
  {"points":[[1053.4,787.8],[1052.8351,772.2],[1045.7981,772.2],[1046.0,785.4],[1008.9,786.0],[1008.6892,772.2],[1005.5364,772.2],[1005.9,787.7],[876.6,790.8],[876.1636,772.2],[870.0709,772.2],[870.4,791.7],[830.5,792.4],[830.1591,772.2],[828.7455,772.2],[829.6,795.8],[941.5,791.8]],"holes":[]},
];

// A 座北门位于裙房外墙之后。首层留出短门廊，门槛后的塔楼仍阻挡步行。
const aTower = buildings.find(({ id }) => id === "553445438");
const [, [doorX]] = mappedDoors[aTower.id];
const doorWest = doorX - 1.82, doorEast = doorX + 1.82, doorHeight = 3.28;
const eastPodium = podiumParts[1].points;
const [eastNorth, westNorth, westSouth, eastSouth] = eastPodium;
const onEdge = (a, b, x) => [x, a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0])];
const nwDoor = onEdge(westNorth, eastNorth, doorWest);
const neDoor = onEdge(westNorth, eastNorth, doorEast);
const swDoor = onEdge(westSouth, eastSouth, doorWest);
const seDoor = onEdge(westSouth, eastSouth, doorEast);
const backDoor = ([x, z]) => [x, z + 0.09];
export const newMainANorthPorch = {
  height: doorHeight,
  corners: [nwDoor, neDoor, backDoor(seDoor), backDoor(swDoor)].map((p) => newMainBusStopLocal(...p)),
};
const eastPodiumGround = [
  { points: [nwDoor, westNorth, westSouth, swDoor] },
  { points: [eastNorth, neDoor, seDoor, ...eastPodium.slice(3)] },
];
export const newMainPodiumGround = podiumParts.flatMap((part) => part.points === eastPodium ? eastPodiumGround : [part]);
export const newMainATowerGround = {
  points: [...aTower.points, seDoor, backDoor(seDoor), backDoor(swDoor), swDoor],
};

export function newMainANorthDoorCuts(id, points, edge, height) {
  if (id === "r7940925-p1" && points === eastPodium && (edge === 0 || edge === 2)) {
    const a = points[edge], b = points[edge + 1];
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const offsets = [doorWest, doorEast].map((x) => ((x - a[0]) / (b[0] - a[0])) * length);
    return [[Math.min(...offsets), Math.max(...offsets), 0, doorHeight]];
  }
  if (id === aTower.id && height === newMainPodiumHeight && edge === points.length - 1) {
    const [a, b] = [points.at(-1), points[0]];
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
    return [[(doorEast - a[0]) / (b[0] - a[0]) * length, (doorWest - a[0]) / (b[0] - a[0]) * length, 0, doorHeight]];
  }
  return [];
}

// Engineering records report a 56.7 × 32.4 m steel truss and installation at 41 m.
// The two OSM tower façades lie ~72 m apart. This strip includes their approximate
// connecting end sections; the Beijing construction chronicle places the double-storey truss at 37 m.
// https://zjw.beijing.gov.cn/bjjs/gcjs/sznj/zjcg/sz/10934391/2021020215490162055.pdf#page=73
// The two-storey link is overhead. Its ground projection is walkable.
export const northBridge = {
  points: [[899.6,612.2],[971.6,608.0],[972.7,640.0],[900.7,644.5]],
  baseHeight: 37,
  height: 48,
};

// 马波《形式源于功能——北航新主楼的建设理念》记录门洞净宽约 57 米。
// 两侧门墩位于原 OSM 塔座和门洞净宽之间。南北边分别以整桥中心内切。
// https://www.51wendang.com/doc/8dd04cda99eef0e57c20aec4
const [nw, ne, se, sw] = northBridge.points;
function openingEdge(west, east) {
  const length = Math.hypot(east[0] - west[0], east[1] - west[1]);
  const inset = (1 - 57 / length) / 2;
  const at = (t) => west.map((value, i) => value + (east[i] - value) * t);
  return [at(inset), at(1 - inset)];
}
const [openingNW, openingNE] = openingEdge(nw, ne);
const [openingSW, openingSE] = openingEdge(sw, se);
export const northPortal = [openingNW, openingNE, openingSE, openingSW];
export const northPortalSupports = [
  { points: [nw, openingNW, openingSW, sw], height: northBridge.baseHeight },
  { points: [openingNE, ne, se, openingSE], height: northBridge.baseHeight },
];

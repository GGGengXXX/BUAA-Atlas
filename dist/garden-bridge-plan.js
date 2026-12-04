import { areas, roads } from "./geography.js";

// HiBUAA's public garden view shows a short crossing on the southwest
// perimeter. Fit it to surveyed path nodes. The inlet is an estimate.
const north = [542, 325.7], south = [545.6, 344.8];
export const gardenCrossing = {
  id: "garden-stone-bridge", name: "绿园石拱桥", kind: "path",
  width: 3.2, points: [north, south],
};
export const bridgeLength = Math.hypot(south[0] - north[0], south[1] - north[1]);
export const bridgeYaw = Math.atan2(north[1] - south[1], south[0] - north[0]);
const c = Math.cos(bridgeYaw), s = Math.sin(bridgeYaw);
export function bridgeWorld(u, v = 0) {
  const d = u + bridgeLength / 2;
  return [north[0] + d * c + v * s, north[1] - d * s + v * c];
}
export function bridgeLocal(x, z) {
  return [(x - north[0]) * c - (z - north[1]) * s - bridgeLength / 2,
    (x - north[0]) * s + (z - north[1]) * c];
}
export const halfSpan = 7.2, landing = 1.6, steps = 14, rise = 0.16;
export const tread = (halfSpan - landing) / steps;
export const apron = 0.16;
export function deckHeight(u) {
  const d = Math.abs(u);
  if (d >= halfSpan) return apron * Math.max(0, Math.min(1, (bridgeLength / 2 - d) / 2));
  return apron + rise * Math.min(steps, 1 + Math.floor((halfSpan - d) / tread));
}
export function gardenFloor(x, z) {
  if (x < north[0] - 2 || x > south[0] + 2 || z < north[1] - 2 || z > south[1] + 2) return 0;
  const [u, v] = bridgeLocal(x, z);
  return Math.abs(v) <= 1.8 ? deckHeight(u) : 0;
}
function strip(v1, v2) {
  return [bridgeWorld(-halfSpan, v1), bridgeWorld(halfSpan, v1),
    bridgeWorld(halfSpan, v2), bridgeWorld(-halfSpan, v2)];
}
export const bridgeOpening = strip(-1.36, 1.36);
export const bridgeRails = [strip(-1.82, -1.36), strip(1.36, 1.82)]
  .map((points) => ({ points }));

// Keep the source survey intact. Extend the west shore under the arch
// into a small pool. Maps, water, planting and collision share this ring.
const inlet = [
  [545.8, 331.7], [541.1, 333.1], [538.2, 331.6], [534.1, 332.2],
  [532.4, 334.6], [532.8, 338.3], [535.5, 340.4], [539, 340],
  [541.6, 338.9], [545.1, 338.2],
];
export const gardenAreas = areas.map((area) => area.id !== "r11949167" ? area : {
  ...area,
  points: area.points.flatMap(([x, z]) => x === 545.1 && z === 338.2 ? inlet : [[x, z]]),
});

// Replace the bend between the two landings. Split the way so paving
// stops at the stairs and the navigation graph has nodes at both ends.
export const gardenRoads = roads.flatMap((road) => {
  if (road.id !== "1368385735") return [road];
  const i = road.points.findIndex(([x, z]) => x === north[0] && z === north[1]);
  return [gardenCrossing, { ...road, points: road.points.slice(i) }];
});

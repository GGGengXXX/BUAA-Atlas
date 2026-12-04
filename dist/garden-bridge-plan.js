// The source pond outline omits the crossing. Tie the reconstructed causeway
// to existing path junctions. Span, rise and exact alignment are estimates.
const west = [536.3, 308.4], east = [585.4, 305.2];
export const gardenCrossing = {
  id: "garden-stone-bridge", name: "绿园石拱桥", kind: "path",
  width: 3.2, points: [west, east],
};
export const bridgeLength = Math.hypot(east[0] - west[0], east[1] - west[1]);
export const bridgeYaw = Math.atan2(west[1] - east[1], east[0] - west[0]);
const c = Math.cos(bridgeYaw), s = Math.sin(bridgeYaw);
export function bridgeWorld(u, v = 0) {
  const d = u + bridgeLength / 2;
  return [west[0] + d * c + v * s, west[1] - d * s + v * c];
}
export function bridgeLocal(x, z) {
  return [(x - west[0]) * c - (z - west[1]) * s - bridgeLength / 2,
    (x - west[0]) * s + (z - west[1]) * c];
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
  if (x < 535 || x > 587 || z < 302 || z > 312) return 0;
  const [u, v] = bridgeLocal(x, z);
  return Math.abs(v) <= 1.8 ? deckHeight(u) : 0;
}
export const bridgeOpening = [
  bridgeWorld(-24, -1.36), bridgeWorld(24, -1.36),
  bridgeWorld(24, 1.36), bridgeWorld(-24, 1.36),
];

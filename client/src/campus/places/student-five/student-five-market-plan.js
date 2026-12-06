// Local u increases east, local v increases north from the existing south stair.
export const marketOrigin = [604.75, 566.04];
export const marketYaw = Math.atan2(0.11, 7.13);
const c = Math.cos(marketYaw), s = Math.sin(marketYaw);
export const fiveGradeHalfStorey = 1.55;
export const fiveMarketFloor = -fiveGradeHalfStorey;
export const marketCeiling = fiveGradeHalfStorey - 0.18;
export const marketRisers = 9;

export function marketWorld(u, v) {
  return [marketOrigin[0] + u * c - v * s, marketOrigin[1] - u * s - v * c];
}
export function marketLocal(x, z) {
  const dx = x - marketOrigin[0], dz = z - marketOrigin[1];
  return [dx * c - dz * s, -dx * s - dz * c];
}
function box(left, right, near, far) {
  return { left, right, near, far, points: [
    marketWorld(left, near), marketWorld(right, near),
    marketWorld(right, far), marketWorld(left, far),
  ] };
}
function has(box, u, v) {
  return u >= box.left && u <= box.right && v >= box.near && v <= box.far;
}

export const marketHall = box(-52.0, 1.34, 5.95, 8.85);
export const marketCenter = (marketHall.near + marketHall.far) / 2;
const shaftHalf = 1.32;
const walkHalf = 1.18;
function entrance(u, top, bottom, street) {
  const step = (bottom - top) / marketRisers;
  return {
    u, top, bottom, step, street,
    half: shaftHalf,
    outside: marketWorld(u, street),
    first: marketWorld(u, top + step * 0.5),
    hall: marketWorld(u, marketCenter),
    area: box(u - walkHalf, u + walkHalf, Math.min(top, marketCenter) - 0.04,
      Math.max(top, marketCenter) + 0.04),
  };
}
export const fiveSouthMarketEntrance = entrance(0, 0, 3.015, -1.45);
export const fiveNorthMarketEntrance = entrance(-49.6, 17.57, 13.92, 19.1);
// 航味星语侧便道接现有道路南缘的铺装。
export const northMarketPavingEnd = 26.68;
const entrances = [fiveSouthMarketEntrance, fiveNorthMarketEntrance];
export const fiveMarketLevels = Array.from(
  { length: marketRisers }, (_, i) => (fiveMarketFloor * (i + 1)) / marketRisers,
);
export const northMarketDoor = {
  // The above-grade lintel fits beneath the ground-floor balcony slab.
  point: marketWorld(fiveNorthMarketEntrance.u, 14.75), half: shaftHalf, top: 1.27,
};
export const marketShell = box(-53.05, 1.34, 2.60, 14.12);
export const fiveMarketTileCuts = [
  box(-shaftHalf, shaftHalf, -0.025, marketShell.near),
  marketShell,
  box(fiveNorthMarketEntrance.u - shaftHalf, fiveNorthMarketEntrance.u + shaftHalf,
    marketShell.far, fiveNorthMarketEntrance.top),
].map((r) => r.points);
const northEdge = fiveNorthMarketEntrance.u;
export const fiveMarketGroundHole = [
  [-shaftHalf, -0.025], [shaftHalf, -0.025], [shaftHalf, marketShell.far],
  [northEdge + shaftHalf, marketShell.far], [northEdge + shaftHalf, fiveNorthMarketEntrance.top],
  [northEdge - shaftHalf, fiveNorthMarketEntrance.top], [northEdge - shaftHalf, marketShell.far],
  [marketShell.left, marketShell.far], [marketShell.left, marketShell.near],
  [-shaftHalf, marketShell.near],
].map(([u, v]) => marketWorld(u, v));

export const marketNorthGuards = [-1, 1].map((side) => {
  const center = northEdge + side * (shaftHalf + 0.09);
  return box(center - 0.09, center + 0.09, 14.67, fiveNorthMarketEntrance.top + 0.06);
});

function shop(id, label, subtitle, tint, u, side, width = 8.45) {
  const front = side > 0 ? marketHall.far : marketHall.near;
  const back = side > 0 ? 12.75 : 2.83;
  // Positive v is north, on the left when walking east from the north stairs.
  return { id, label, subtitle, tint, u, side, front, back,
    left: u - width / 2, right: u + width / 2,
    inside: box(u - width / 2 + 0.13, u + width / 2 - 0.13,
      Math.min(front, back) + 0.10, Math.max(front, back) - 0.10),
    door: box(u - 1.10, u + 1.10, front - 0.20, front + 0.20),
    point: marketWorld(u, front + side * 0.87),
    backing: box(u - width / 2 + 0.24, u + width / 2 - 0.24,
      Math.min(back, back - side * 1.10), Math.max(back, back - side * 1.10)),
  };
}
export const marketShops = [
  shop("print", "打印店", "打印 · 复印 · 装订", "#497780", -39.40, -1, 8.25),
  shop("laundry", "洗衣房", "洗衣 · 烘干", "#527a99", -39.40, 1),
  shop("repair", "手机维修", "检测 · 维修", "#586b90", -27.65, -1),
  shop("flowers", "花店", "鲜花 · 绿植", "#7c655f", -27.65, 1),
  shop("supplies", "文具日用", "文具 · 日用品", "#8c774d", -15.90, -1),
  shop("snacks", "零食店", "零食 · 饮品", "#8a5349", -15.90, 1),
];
const wumartDoor = box(-2.67, 0.90, marketHall.far - 0.19, marketHall.far + 0.24);
const wumartRoom = box(-11.51, 1.19, marketHall.far + 0.12, 13.71);
export const wumart = {
  inside: wumartRoom, door: wumartDoor, front: marketHall.far, back: 13.83,
  left: -11.65, right: 1.34, u: -0.88, aisle: 11.18,
  point: marketWorld(-4.6, 11.18),
};
const retail = [wumart, ...marketShops];
const supermarketShelves = [9.61, 12.7].map((v) => box(-11.18, -2.87, v - 0.35, v + 0.35));
export const fiveMarketObstacles = [...marketShops.map((shop) => shop.backing), ...supermarketShelves];
export const marketStairObstacles = marketNorthGuards;
const lowerAreas = [
  ...entrances.map((e) => e.area),
  marketHall,
  ...retail.flatMap((shop) => [shop.inside, shop.door]),
];
export const fiveMarketWalkHoles = lowerAreas.map((r) => r.points);
// A player at street grade can approach the first tread without being able
// to walk above the floor of the arcade through the exterior building wall.
export const fiveMarketStreetHoles = [
  box(-walkHalf, walkHalf, -0.30, 0.49),
].map((r) => r.points);

export const fiveMarketHallView = marketWorld(-44.9, marketCenter);
export const fiveAisle = wumart.point;
export function fiveFloor(x, z, fromFloor = 0) {
  if (x < 549 || x > 607 || z < 547 || z > 567) return 0;
  const [u, v] = marketLocal(x, z);
  for (const e of entrances) {
    const step = (v - e.top) / e.step;
    if (Math.abs(u - e.u) <= walkHalf && step >= 0 && step < marketRisers)
      return fiveMarketLevels[Math.floor(step)];
  }
  if (fromFloor < 0 && lowerAreas.some((r) => has(r, u, v))) {
    if (v < fiveSouthMarketEntrance.top || v > fiveNorthMarketEntrance.top) return 0;
    return fiveMarketFloor;
  }
  return 0;
}

export function marketPathToHall(point) {
  const [u, v] = marketLocal(...point);
  for (const e of entrances)
    if (has(e.area, u, v)) return [point, marketWorld(e.u, v), e.hall];
  if (has(wumart.inside, u, v) || has(wumart.door, u, v)) {
    const aisle = marketWorld(u, wumart.aisle);
    return [point, aisle, marketWorld(wumart.u, wumart.aisle), marketWorld(wumart.u, marketCenter)];
  }
  const shop = marketShops.find((s) => has(s.inside, u, v) || has(s.door, u, v));
  if (shop) return [point, marketWorld(shop.u, v), marketWorld(shop.u, marketCenter)];
  return [point, marketWorld(u, marketCenter)];
}
export function marketEntranceFor(inside, outside) {
  const cost = (e) => Math.hypot(e.outside[0] - outside[0], e.outside[1] - outside[1]) +
    Math.hypot(e.hall[0] - inside[0], e.hall[1] - inside[1]);
  return cost(entrances[0]) <= cost(entrances[1]) ? entrances[0] : entrances[1];
}
export function marketPlace(x, z, fromFloor) {
  if (fromFloor >= 0 || !fiveFloor(x, z, fromFloor)) return null;
  const [u, v] = marketLocal(x, z);
  if (has(wumart.inside, u, v)) return "学五物美";
  const shop = marketShops.find((s) => has(s.inside, u, v));
  return shop?.label || "学五地下商业走廊";
}
export function nearMarketExitTree(x, z) {
  const [u, v] = marketLocal(x, z);
  const lateral = Math.abs(u - northEdge);
  return (lateral < 3.2 && v >= 14.5 && v <= 21.2) ||
    (lateral < 1.58 && v > 21.2 && v <= northMarketPavingEnd);
}

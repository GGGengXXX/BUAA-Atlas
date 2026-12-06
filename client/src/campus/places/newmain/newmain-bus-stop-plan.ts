type Point = [number, number];
type Footprint = { name: string; u: number; v: number; width: number; depth: number; top: number };

// 与新主楼北台阶共用的米制坐标系。
export const newMainBusStopOrigin: Point = [939.9, 597.3];
export const newMainBusStopYaw = Math.atan2(2.2, 61.0);
const c = Math.cos(newMainBusStopYaw), s = Math.sin(newMainBusStopYaw);
export function newMainBusStopWorld(u: number, v: number): Point {
  return [newMainBusStopOrigin[0] + c * u + s * v, newMainBusStopOrigin[1] - s * u + c * v];
}
export function newMainBusStopLocal(x: number, z: number): Point {
  const dx = x - newMainBusStopOrigin[0], dz = z - newMainBusStopOrigin[1];
  return [c * dx - s * dz, s * dx + c * dz];
}

export const newMainBusStopPlan = {
  site: { west: 35.8, east: 59.2, north: -13.6, south: -3.1 },
  platform: { west: 36.2, east: 58.8, north: -12.6, south: -3.2, height: 0.14 },
  // 西坡沿保留绿地的北缘接驳，坡脚伸至现有人行道铺面。
  approach: { west: 34, north: -15.68, westLanding: -13.6 },
  vergeOpening: [35.5, 59.5],
  crossing: [60, 72],
  shelter: { west: 39.3, east: 55.7, north: -10.25, south: -6.95, top: 3.38 },
  bays: [[38, 58], [73, 91]],
  coach: { length: 11.8, width: 2.55, sill: 0.42, roof: 3.30, wheelRadius: 0.50 },
} as const;

export const newMainBusStopCoaches = [
  { name: "BH207", plate: "京A·HK207", u: 48, v: -1.25 },
  { name: "BH208", plate: "京A·HK208", u: 82, v: -1.25 },
] as const;

export const newMainBusStopPanels = [
  { u: 41.2, width: 1.13, title: "仰望星空", subtitle: "BEIHANG UNIVERSITY", planet: "#517ad3" },
  { u: 47.5, width: 3.6, title: "学院路 ⇄ 沙河", subtitle: "两校区校车乘车点 · 新主楼 A 座北侧", planet: "#437fa1" },
  { u: 53.8, width: 1.13, title: "空天报国", subtitle: "BEIHANG UNIVERSITY", planet: "#b16b6d" },
] as const;

export const newMainBusStopKiosk = {
  name: "智慧校车电子站牌", u: 37.6, v: -8.2, width: 0.38, depth: 1.04, top: 2.38,
  caseWidth: 0.24, faceWidth: 0.94,
} as const;
export const newMainBusStopBenchCenters = [43.7, 51.3] as const;
export const newMainBusStopBin = {
  name: "分类垃圾箱", u: 56.55, v: -9.81, width: 0.86, depth: 0.41, top: 0.98,
} as const;
export const newMainBusStopFrames = [39.52, 39.87, 55.13, 55.48] as const;
export const newMainBusStopFrameFeet = [-9.87, -7.32] as const;
const queueWest = 42, queueEast = 52.8, queueBaseRadius = 0.135;
export const newMainBusStopQueue = {
  rows: [-6.07, -5.24, -4.41],
  baseRadius: queueBaseRadius,
  posts: Array.from({ length: 6 }, (_, i) =>
    queueWest + queueBaseRadius + i * (queueEast - queueWest - 2 * queueBaseRadius) / 5),
} as const;

const { site, platform, approach, coach } = newMainBusStopPlan;
const edgeTolerance = 1e-8;
const inside = (value: number, min: number, max: number) =>
  value >= min - edgeTolerance && value <= max + edgeTolerance;

export function newMainBusStopFloor(x: number, z: number): number {
  const [u, v] = newMainBusStopLocal(x, z);
  if (inside(u, platform.west, platform.east) && inside(v, approach.north, platform.south))
    return platform.height * Math.min(1, Math.max(0, (v - approach.north) / (platform.north - approach.north)));
  if (inside(u, approach.west, platform.west) && inside(v, approach.north, approach.westLanding))
    return platform.height * Math.max(0, (v - approach.north) / (platform.north - approach.north) -
      (platform.west - u) / (platform.west - approach.west));
  if (inside(u, site.west, site.east) && inside(v, site.north, site.south)) return 0.045;
  return 0;
}

const obstacles: Footprint[] = [
  ...newMainBusStopCoaches.map((bus) => ({
    ...bus, name: `校车 ${bus.name}`, width: coach.length, depth: coach.width, top: 3.54,
  })),
  ...newMainBusStopFrames.flatMap((u) => newMainBusStopFrameFeet.map((v) => ({
    name: "候车亭折角端框柱脚", u, v, width: 0.30, depth: 0.71, top: 3.24,
  }))),
  { name: "候车亭防风玻璃", u: 47.5, v: -10.15, width: 15.82, depth: 0.13, top: 3.24 },
  ...newMainBusStopPanels.map(({ u, width, title }) => ({
    name: `航空星空灯箱 · ${title}`, u, v: -9.90, width, depth: 0.34, top: 2.65,
  })),
  newMainBusStopKiosk,
  ...newMainBusStopBenchCenters.map((u) => ({
    name: "候车长椅", u, v: -9.09, width: 2.56, depth: 0.59, top: 1.08,
  })),
  newMainBusStopBin,
  ...newMainBusStopQueue.rows.flatMap((v) => [
    { name: "排队隔离带", u: (queueWest + queueEast) / 2, v,
      width: queueEast - queueWest - 2 * queueBaseRadius, depth: 0.02, top: 1.06 },
    ...newMainBusStopQueue.posts.map((u) => ({
      name: "排队立柱", u, v, width: 2 * queueBaseRadius, depth: 2 * queueBaseRadius, top: 1.06,
    })),
  ]),
  ...newMainBusStopQueue.rows.slice(0, 2).map((v) => ({
    name: "排队入口指引", u: newMainBusStopQueue.posts[0]!, v, width: 0.05, depth: 0.46, top: 1.28,
  })),
];

export const newMainBusStopObstacles = obstacles.map(({ name, u, v, width, depth, top }) => ({
  name, top,
  points: [
    newMainBusStopWorld(u - width / 2, v - depth / 2),
    newMainBusStopWorld(u + width / 2, v - depth / 2),
    newMainBusStopWorld(u + width / 2, v + depth / 2),
    newMainBusStopWorld(u - width / 2, v + depth / 2),
  ],
}));

function busStopView([u, v]: Point, [targetU, targetV]: Point, pitch: number) {
  return {
    point: newMainBusStopWorld(u, v),
    heading: Math.atan2(u - targetU, v - targetV) + newMainBusStopYaw,
    pitch,
  };
}

export const newMainBusStopView = {
  ...busStopView([34.0, -3.2], [47.8, -5.8], 0.30),
  explicitCamera: "eye",
};

export const newMainBusStopCloseViews = [
  { label: "大台阶与校车站全景", ...busStopView([11.5, -24], [30, 4], 0.31) },
  { label: "东侧站台与校车车队", ...busStopView([58.2, -6.5], [46.5, -2.5], 0.29) },
];

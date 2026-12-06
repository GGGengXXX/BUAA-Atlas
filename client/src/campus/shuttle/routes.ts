import { shaheBusStop, site, south, southGate } from "../../shahe/data/campus.ts";
import { newMainBusStopWorld, newMainBusStopYaw } from "../places/newmain/newmain-bus-stop-plan.ts";

export type ShuttleCampus = "xueyuan" | "shahe";
export type ShuttlePoint = [number, number];
export type ShuttleLeg = `${ShuttleCampus}-${"depart" | "arrive"}`;
export const campusNames = { xueyuan: "学院路", shahe: "沙河" } as const;
export const shuttleStops = {
  xueyuan: {
    point: newMainBusStopWorld(48, -1.25),
    exit: newMainBusStopWorld(43.4, -3.85),
    name: "新主楼校车站", yaw: newMainBusStopYaw, id: "newmain-bus-stop",
  },
  shahe: {
    point: site(...shaheBusStop.parking),
    exit: site(...shaheBusStop.alighting),
    name: "沙河校车站", yaw: Math.atan2(-south[1], south[0]), id: "bus-stop",
  },
} as const;

export const aisle = { minX: -4.15, maxX: 4.35, halfWidth: 0.26, entryX: -4.03, eyeY: 2.62 };
const seatColumns = [
  { id: "lw", title: "左窗", z: 0.88, window: true, yaw: 35 * Math.PI / 180 },
  { id: "la", title: "左过道", z: 0.49, window: false, yaw: 0 },
  { id: "ra", title: "右过道", z: -0.49, window: false, yaw: 0 },
  { id: "rw", title: "右窗", z: -0.88, window: true, yaw: -35 * Math.PI / 180 },
] as const;
export const shuttleSeats = Array.from({ length: 8 }, (_, i) =>
  seatColumns.map((column) => ({
    ...column, id: `${i + 1}-${column.id}`, row: i + 1,
    label: `第 ${i + 1} 排${column.title}`, x: -3.44 + i * 1.04, y: 2.26,
  }))).flat();

export const otherCampus = (campus: ShuttleCampus): ShuttleCampus => campus === "shahe" ? "xueyuan" : "shahe";
export const toCoachWorld = (point: ShuttlePoint, yaw: number, x: number, z: number): ShuttlePoint =>
  [point[0] + Math.cos(yaw) * x + Math.sin(yaw) * z, point[1] - Math.sin(yaw) * x + Math.cos(yaw) * z];

type Knot = { point: ShuttlePoint; name?: string; trim?: number };
type Sample = { point: ShuttlePoint; tangent: ShuttlePoint; distance: number; curvature: number; name: string; time: number; speed: number };
export type ShuttleRoute = { length: number; duration: number; samples: Sample[] };
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const lerp = (a: ShuttlePoint, b: ShuttlePoint, t: number): ShuttlePoint => [mix(a[0], b[0], t), mix(a[1], b[1], t)];
const dist = (a: ShuttlePoint, b: ShuttlePoint) => Math.hypot(b[0] - a[0], b[1] - a[1]);
const unit = (a: ShuttlePoint, b: ShuttlePoint): ShuttlePoint => {
  const length = dist(a, b) || 1;
  return [(b[0] - a[0]) / length, (b[1] - a[1]) / length];
};
const ramp = (v: number, limit: number) => Math.min(v, limit);

function buildRoute(knots: Knot[], departing = false): ShuttleRoute {
  const samples: Sample[] = [];
  let at = knots[0]!.point, name = knots[0]!.name ?? "";
  const append = (point: ShuttlePoint, tangent: ShuttlePoint, curvature = 0) => {
    const last = samples.at(-1);
    const distance = last ? last.distance + dist(last.point, point) : 0;
    if (!last || distance > last.distance + 1e-7)
      samples.push({ point, tangent, distance, curvature, name, time: 0, speed: 0 });
  };
  append(at, unit(at, knots[1]!.point));
  const line = (end: ShuttlePoint) => {
    const count = Math.ceil(dist(at, end) / 0.5), tangent = unit(at, end);
    for (let i = 1; i <= count; i++) append(lerp(at, end, i / count), tangent);
    at = end;
  };
  for (let i = 1; i < knots.length - 1; i++) {
    const before = knots[i - 1]!.point, knot = knots[i]!, after = knots[i + 1]!.point;
    const p = knot.point, inbound = dist(before, p), outbound = dist(p, after);
    const trim = Math.min(knot.trim ?? 7, inbound * 0.42, outbound * 0.42);
    const start = lerp(p, before, trim / inbound), end = lerp(p, after, trim / outbound);
    line(start);
    name = knot.name ?? name;
    const count = Math.max(4, Math.ceil(trim * 6));
    for (let n = 1; n <= count; n++) {
      const t = n / count, a = lerp(start, p, t), b = lerp(p, end, t);
      const dx = b[0] - a[0], dz = b[1] - a[1];
      const ddx = end[0] - 2 * p[0] + start[0], ddz = end[1] - 2 * p[1] + start[1];
      const curvature = (dx * ddz - dz * ddx) / (2 * Math.hypot(dx, dz) ** 3);
      append(lerp(a, b, t), unit(a, b), curvature);
    }
    at = end;
  }
  line(knots.at(-1)!.point);
  const length = samples.at(-1)!.distance;
  // 用双向加速度包络限制弯道和停车速度，再把实景段统一到约 42 秒。
  const speeds = samples.map((p) => Math.min(24, Math.sqrt(3.4 / Math.max(0.0001, Math.abs(p.curvature)))));
  speeds[0] = departing ? 0 : 10;
  speeds[speeds.length - 1] = departing ? 10 : 0;
  for (let i = 1; i < speeds.length; i++) {
    const dx = samples[i]!.distance - samples[i - 1]!.distance;
    speeds[i] = ramp(speeds[i]!, Math.sqrt(speeds[i - 1]! ** 2 + 2 * 3.4 * dx));
  }
  for (let i = speeds.length - 2; i >= 0; i--) {
    const dx = samples[i + 1]!.distance - samples[i]!.distance;
    speeds[i] = ramp(speeds[i]!, Math.sqrt(speeds[i + 1]! ** 2 + 2 * 4.1 * dx));
  }
  for (let i = 1; i < samples.length; i++) {
    const a = samples[i - 1]!, b = samples[i]!;
    b.time = a.time + 2 * (b.distance - a.distance) / (speeds[i - 1]! + speeds[i]!);
  }
  const duration = 42;
  const scale = duration / samples.at(-1)!.time;
  samples.forEach((sample, i) => {
    sample.time *= scale;
    sample.speed = speeds[i]! / scale;
  });
  return { length, duration, samples };
}
const x = (x: number, z: number, name?: string, trim?: number): Knot => ({ point: [x, z], name, trim });
const s = (u: number, v: number, name?: string, trim?: number): Knot => ({ point: site(u, v), name, trim });
const xs = (u: number, v: number, name?: string, trim?: number): Knot => ({ point: newMainBusStopWorld(u, v), name, trim });
const eastRoad = [x(1031.3, 484.8, "东侧大道 · 第六馆"), x(1029.8, 405.9, "校园中路"),
  x(1027.7, 348.3, "主楼东侧", 6), x(1044.5, 343.0, "星空之路", 7)];

export const shuttleRoutes: Record<ShuttleLeg, ShuttleRoute> = {
  "xueyuan-depart": buildRoute([
    xs(48, -1.25, "新主楼校车站"), xs(42, -1.25), xs(37, -1.58), xs(11, -1.58),
    x(939.9, 597.3, "新主楼北侧大台阶", 8),
    x(938.9, 572.4, "校园南路 · 晨兴音乐厅", 9), x(1033.4, 568.8, "校园南路东段", 9), ...eastRoad,
    x(1043.1, 272.1, "东门广场南侧", 5.5), x(1054.5, 272.1, "学院路东门南车道", 2), x(1086, 271),
  ], true),
  "shahe-arrive": buildRoute([
    s(53.2, 551.5, "高教园南三街"), s(51.75, 509, "沙河南门东车道", 2), s(48.6, 487.9),
    s(46.8, 398.6, "大钟广场与南湖", 9), s(185.2, 396.5, "教学区南路"), s(235.2, 395.7, "教五路口", 9),
    s(235.9, 314.4, "东区主干道 · 沙河综合馆"), s(237.2, 213.8, "沙河图书馆"),
    s(shaheBusStop.parking[0], 194.5, "沙河校车站"), s(...shaheBusStop.parking),
  ]),
  "shahe-depart": buildRoute([
    s(...shaheBusStop.parking, "沙河校车站"), s(shaheBusStop.parking[0], 171), s(237.4, 123, "沙河图书馆", 7),
    s(185.4, 125.6, "教学区北路", 8), s(185.2, 396.5, "教学区南路", 9), s(10.4, 400.2, "沙河南轴", 9),
    s(...southGate.westDrive[0], "南门广场"), s(...southGate.westDrive[1], "沙河南门西车道", 2),
    s(...southGate.westDrive[2], "高教园南三街"),
  ], true),
  "xueyuan-arrive": buildRoute([
    x(1086, 252.8, "学院路"), x(1054.5, 253.2, "学院路东门北车道", 2), x(1042.4, 253.2, "东门广场北侧", 5.5),
    x(1045.6, 343, "星空之路", 7), ...eastRoad.slice(0, 3).reverse(),
    x(1033.4, 568.8, "校园南路东段", 9), x(1003.3, 570, "校园南路 · 新主楼", 6),
    x(1004.4, 595.3, "新主楼 A 座北过街口", 6),
    xs(56.5, -1.25, "新主楼校车站", 3), xs(48, -1.25),
  ]),
};

function bracket(route: ShuttleRoute, value: number, field: "distance" | "time") {
  const list = route.samples;
  let lo = 0, hi = list.length - 1;
  const target = Math.max(0, Math.min(value, list[hi]![field]));
  while (hi - lo > 1) {
    const mid = (hi + lo) >> 1;
    if (list[mid]![field] < target) lo = mid;
    else hi = mid;
  }
  const a = list[lo]!, b = list[hi]!;
  return { a, b, t: (target - a[field]) / (b[field] - a[field]) };
}

export function sampleShuttleRoute(route: ShuttleRoute, distance: number) {
  const { a, b, t } = bracket(route, distance, "distance");
  const tangent = lerp(a.tangent, b.tangent, t);
  return {
    point: lerp(a.point, b.point, t), tangent,
    yaw: Math.atan2(tangent[1], -tangent[0]),
    curvature: mix(a.curvature, b.curvature, t),
    name: t > 0.5 ? b.name : a.name,
  };
}
export function shuttleDistanceAt(route: ShuttleRoute, time: number) {
  const { a, b, t } = bracket(route, time, "time");
  return a.distance + (b.time - a.time) * t * (a.speed + (b.speed - a.speed) * t / 2);
}

import { mainYaw, foyerHeight } from "./main-front-plan.js";
import { inRect, layoutCells, oldMainLocal, oldMainWorld, spanInRect,
  type Point, type Pose, type Rect, type Stair } from "./old-main-layout.ts";
import { PLAYER_RADIUS } from "../../../interiors/engine/nav.ts";

// 续用体量参考模型的完成面。平面和梯井位置尚未实测。
export const oldMainLevels = [foyerHeight, 5.75, 9.70, 13.65, 17.60, 21.55] as const;
export const oldMainUpperVerified = false;
const step = 0.215;
const mainSpine: Rect = [-24.03, -54.3, -20.05, 53.95];
const towerSpine: Rect = [-24.03, -22.8, -20.05, 22.6];
const northSpine: Rect = [-86, -54.3, -15, -50.1];
const southSpine: Rect = [-85.5, 49.7, -15.7, 53.95];
const mSpine: Rect = [-88.02, -2.45, -24, 2.36];
const mJoin: Rect = [-25.8, -2.43, -23.8, 2.32];
const mThreshold: Rect = [-88.43, -1.98, -87.25, 1.63];
const f2MainLanding: Rect = [-21.02, -9.95, -14.46, -8.07];
export const oldMainSecondConnections = [
  f2MainLanding, [-25.25, -2.43, -23.65, 2.32] as Rect,
];

type RoomKind = "lecture" | "heritage" | "mLecture" | "exhibit" | "lounge" | "hall" | "meeting" | "seminar";
type Room = { label: string; area: Rect; door: Rect; via: Point; inside: Point;
  kind: RoomKind; rises: number; rows: number; source?: string; };
const renovation = "https://zwb.buaa.edu.cn/info/1244/3982.htm";
const exam = "https://yzb.buaa.edu.cn/kaochangjiaoshishiyi2019.pdf";
const sources = {
  "321": "https://news.buaa.edu.cn/info/1002/68529.htm",
  "323": "https://xsc.buaa.edu.cn/info/1262/8673.htm",
  "318": "https://math.buaa.edu.cn/info/1296/5521.htm",
  "502": "https://news.buaa.edu.cn/info/1004/61170.htm",
  "601": "https://news.buaa.edu.cn/info/1002/61679.htm",
  "605": "https://bhhq.buaa.edu.cn/info/1015/3167.htm",
  "M101": "https://xsc.buaa.edu.cn/info/1262/8939.htm",
  "M301": "https://mba.buaa.edu.cn/__local/3/C7/44/C3574039AA04939472C73ED7077_E772EF8F_5638C.pdf",
};

function room(label: string, area: Rect, side: "W" | "N" | "S", at: number, kind: RoomKind,
  rows = 0, rises = 0, source?: string): Room {
  const [a, b, c, d] = area;
  const half = kind === "exhibit" || kind === "lounge" || kind === "hall" ? 1.20 : 0.96;
  if (side === "W") return { label, area, kind, source, rows, rises,
    door: [a - 0.43, at - half, a + 0.06, at + half], via: [a - 1.17, at], inside: [a + 0.72, at] };
  if (side === "N") return { label, area, kind, source, rows, rises,
    door: [at - half, b - 0.41, at + half, b + 0.06], via: [at, b - 1.08], inside: [at, b + 0.69] };
  return { label, area, kind, source, rows, rises,
    door: [at - half, d - 0.06, at + half, d + 0.45], via: [at, d + 1.14], inside: [at, d - 0.72] };
}
const westRoom = (label: string, from: number, to: number, kind: RoomKind, rows = 0, rises = 0,
  source?: string, right = -1.18) =>
  room(label, [-19.73, from, right, to], "W", to - 1.30, kind, rows, rises, source);
const wingRooms: Record<number, Room[]> = {
  3: [
    room("主北307", [-75.6, -49.77, -60.5, -42.3], "N", -72.8, "seminar", 4, 0, exam + "#page=3"),
    room("主北305", [-59.9, -49.77, -46.0, -42.3], "N", -57.4, "seminar", 4),
    room("主北303", [-45.4, -49.77, -30.5, -42.3], "N", -42.8, "seminar", 4),
    room("主南305", [-71.2, 54.26, -56.1, 61.4], "N", -68.3, "seminar", 4),
    room("主南301", [-47.9, 54.26, -30, 61.4], "N", -45.4, "seminar", 4),
  ],
  4: [
    room("主北 · 四层教室", [-67.1, -49.77, -49.1, -42.4], "N", -62.6, "seminar", 4),
    ...[
      ["主南405", -73, -60], ["主南403", -59.4, -46.0], ["主南401", -45.4, -31.2],
    ].map(([label, a, c]) => room(String(label), [Number(a), 54.26, Number(c), 61.4],
      "N", Number(a) + 2.95, "seminar", 4, 0, exam + "#page=4")),
  ],
  5: [
    room("主北 · 五层研讨空间", [-69.5, -49.77, -52.9, -42.3], "N", -66.7, "meeting"),
    room("主南 · 五层研讨空间", [-58.3, 54.26, -42.1, 61.45], "N", -55.3, "meeting"),
  ],
};
const houseRooms: Record<number, Room[]> = {
  3: [
    westRoom("主323", -43.2, -25.25, "lecture", 8, 0, sources["323"], -2.25),
    westRoom("主321", 2.8, 20.78, "lecture", 9, 0, sources["321"]),
    westRoom("主318", 25.0, 40.86, "seminar", 7, 0, sources["318"], -2.95),
  ],
  4: [
    westRoom("保留阶梯教室", -43.2, -25.25, "heritage", 9, 0.15, renovation, -2.25),
    westRoom("主楼 · 四层研讨教室", 3.1, 20.62, "seminar", 6),
    westRoom("主楼 · 四层教学空间", 25.2, 41.5, "meeting", 0, 0, renovation, -2.95),
  ],
  5: [
    westRoom("五层展厅", -42.9, -24.6, "exhibit", 0, 0, renovation, -2.35),
    westRoom("五层共享休闲区", 1.32, 21.74, "lounge", 0, 0, renovation),
    westRoom("主502", 26.0, 43.4, "seminar", 6, 0, sources["502"], -2.95),
  ],
  6: [
    room("主601", [-19.73, -22.68, -1.15, -16.65], "W", -19.7, "meeting", 0, 0, sources["601"]),
    westRoom("六层多功能报告厅", -7.79, 11.57, "hall", 9, 0, renovation, -0.6),
    westRoom("主605", 12.0, 21.81, "meeting", 0, 0, sources["605"]),
  ],
};
const mRooms: Record<number, Room[]> = {
  1: [
    room("主M102", [-78.1, -20.62, -64.0, -2.77], "S", -75.6, "mLecture", 9, 0.17, exam + "#page=2"),
    room("主M101", [-62.9, -13.0, -29.4, -2.77], "S", -59.2, "mLecture", 7, 0.17, sources.M101),
  ],
  2: [
    room("主M202", [-78.1, -20.62, -64.0, -2.77], "S", -75.6, "mLecture", 9, 0.17, exam + "#page=2"),
    room("主M201", [-62.9, -13.0, -29.4, -2.77], "S", -59.2, "mLecture", 7, 0.17),
    room("主M204", [-84.8, 2.68, -66.2, 19.3], "N", -81.8, "seminar", 8),
    room("主M203", [-63.55, 2.68, -29.4, 12.2], "N", -60.5, "seminar", 5),
  ],
  3: [
    room("主M302", [-78.1, -20.62, -64.0, -2.77], "S", -75.6, "mLecture", 9, 0.17, exam + "#page=3"),
    room("主M301", [-62.9, -13.0, -29.4, -2.77], "S", -59.2, "mLecture", 7, 0.17, sources.M301),
  ],
  4: [
    room("主M402", [-78.1, -20.62, -64, -2.77], "S", -75.6, "mLecture", 9, 0.17, exam + "#page=4"),
    room("主M401", [-62.9, -13.0, -29.4, -2.77], "S", -59.2, "mLecture", 7, 0.17),
    room("主M404", [-84.8, 2.68, -66.2, 19.3], "N", -81.8, "seminar", 8),
    room("主M403", [-63.55, 2.68, -29.4, 12.2], "N", -60.5, "seminar", 5),
  ],
};

type Core = { bounds: Rect; min: number; max: number; name: string };
export const oldMainCores: Core[] = [
  { bounds: [-20.04, -16.35, -14.51, -9.95], min: 2, max: 6, name: "老主楼 · 中楼梯" },
  { bounds: [-86.12, -9.48, -80.02, -2.21], min: 1, max: 4, name: "主 M · 西楼梯" },
];
const [mainCore, mCore] = oldMainCores;
const landingFor = ({ bounds: [a, , c, d] }: Core): Rect =>
  [a - 0.51, d, c + 0.045, d + 1.91];
function coreFlights(core: Core, index: number) {
  const [a, b, c, d] = core.bounds, center = (a + c) / 2, rear = b + 1.48;
  const lo = oldMainLevels[index - 1], hi = oldMainLevels[index], middle = (lo + hi) / 2;
  const lower: Rect = [a, rear, center - 0.16, d], upper: Rect = [center + 0.16, rear, c, d];
  const landing: Rect = [a, b, c, rear];
  const west = (a + lower[2]) / 2, east = (upper[0] + c) / 2;
  const treads = (rect: Rect, base: number, top: number, north: boolean): Stair[] => {
    const [a, b, c, d] = rect;
    return Array.from({ length: 12 }, (_, i) => {
      const n = north ? 11 - i : i;
      return { area: [a, b + (d - b) * n / 12, c, b + (d - b) * (n + 1) / 12],
        base: base + (top - base) * i / 12 - 0.21, y: base + (top - base) * (i + 1) / 12 };
    });
  };
  return { core, index, lo, hi, middle, lower, upper, landing, west, east,
    stairs: [...treads(lower, lo, middle, true), { area: landing, y: middle, base: middle - 0.24 },
      ...treads(upper, middle, hi, false)] };
}
export const oldMainUpperFlights = oldMainCores.flatMap((core) =>
  Array.from({ length: core.max - core.min }, (_, i) => coreFlights(core, core.min + i)));

const mStepStart = -91.95, mStepEnd = -88.03;
const mGroundApproach: Rect = [-92.56, -1.97, mStepEnd, 1.62];
export const oldMainMEntrySteps: Stair[] = Array.from({ length: 9 }, (_, i) => ({
  area: [mStepStart + (mStepEnd - mStepStart) * i / 9, -1.97,
    mStepStart + (mStepEnd - mStepStart) * (i + 1) / 9, 1.62],
  y: (i + 1) * foyerHeight / 9, base: 0,
}));
const worldPose = ([x, z]: Point, floor: number): Pose => ({ point: oldMainWorld(x, z), floor });
export const oldMainMOutside = worldPose([-92.35, -0.26], 0);

export function upperRoomRows(room: Room) {
  const [a, b, c, d] = room.area;
  const first = b + 2.52, final = d - (room.rises ? 3.12 : 1.80);
  const pitch = room.rows ? (final - first) / room.rows : 0;
  const width = c - a, gap = width > 22 ? 1.38 : 1.18;
  const blocks = width > 22 ? 3 : 2;
  const start = a + 1.1, blockWidth = (width - 2.2 - gap * (blocks - 1)) / blocks;
  return Array.from({ length: room.rows }, (_, i) => {
    const z = first + pitch * i;
    // 北侧讲台标高保持为本层面。阶梯由前向后升高。
    return { y: (i + 1) * room.rises,
      tier: [a, z, c, z + pitch] as Rect,
      seats: Array.from({ length: blocks }, (_, j) => {
        const x = start + j * (blockWidth + gap);
        const setback = Math.min(0.26, pitch * 0.20);
        return [x, z + setback, x + blockWidth, z + pitch - setback] as Rect;
      }) };
  });
}
function roomFixtures(r: Room): Rect[] {
  const [a, b, c, d] = r.area;
  const mid = (a + c) / 2;
  if (r.rows) return [...upperRoomRows(r).flatMap(({ seats }) => seats),
    r.kind === "hall" ? [c - 2.59, b + 1.07, c - 1.75, b + 1.79] :
      [mid - 1.15, b + 0.86, mid + 0.26, b + 1.57]];
  if (r.kind === "meeting") return [[a + 2.5, b + 1.12, c - 2.75, d - 1.85]];
  if (r.kind === "lounge") return [[a + 1.4, b + 2.0, a + 4.0, d - 3.9],
    [mid + 0.55, b + 3.5, mid + 2.2, d - 3.0], [c - 1.25, b + 1, c - 0.45, d - 2.7],
    [c - 5.2, b + 0.28, c - 1.11, b + 1.76], [c - 2.96, d - 4.14, c - 2.10, d - 3.21]];
  if (r.kind === "exhibit") return [[a + 0.38, b + 0.32, c - 0.38, b + 1.42],
    [c - 1.12, b + 2, c - 0.18, d - 1]];
  return [];
}
export const upperRoomFixtures = roomFixtures;

export function upperRoomTiers(r: Room) {
  if (!r.rises) return [];
  const rows = upperRoomRows(r);
  const [a, , c, end] = r.area;
  const rear = rows.at(-1)!.tier[3];
  // 后排到同层门槛留出逐级下降的过道。
  const returnTreads = Array.from({ length: r.rows }, (_, i) => ({
    y: (r.rows - i) * r.rises,
    tier: [a, rear + i * 0.178, c, Math.min(end, rear + (i + 1) * 0.178)] as Rect,
    seats: [] as Rect[],
  }));
  return [...rows, ...returnTreads];
}

export const oldMainUpperFloors = oldMainLevels.map((y, idx) => {
  const level = idx + 1;
  const m = level <= 4, house = level >= 3;
  const mHall = level === 1 ? [mSpine[0], mSpine[1], -29.2, mSpine[3]] as Rect : mSpine;
  const sections: Rect[] = [
    ...(m ? [mHall, landingFor(mCore)] : []),
    ...(level === 1 ? [mThreshold] : []),
    ...(level >= 2 && level <= 4 ? [mJoin] : []),
    ...(house ? [level === 6 ? towerSpine : mainSpine, landingFor(mainCore)] : []),
    ...(level >= 3 && level <= 5 ? [northSpine, southSpine] : []),
  ];
  const rooms = [...(houseRooms[level] ?? []), ...(wingRooms[level] ?? []), ...(mRooms[level] ?? [])];
  const geometryAreas = [...sections, ...rooms.flatMap(({ area, door }) => [area, door])];
  const areas = level === 2 ? [...geometryAreas, f2MainLanding] : geometryAreas;
  const voids = oldMainCores.filter(({ min, max }) => level >= min && level <= max)
    .map(({ bounds }) => bounds);
  const { slabs, walls } = layoutCells(geometryAreas, voids);
  const fixtures = rooms.flatMap(roomFixtures);
  const tiers = rooms.flatMap(upperRoomTiers);
  return { level, y, ceiling: level === 6 ? 25.25 : oldMainLevels[idx + 1] - 0.35,
    sections, rooms, areas, voids, slabs, walls, fixtures, tiers };
});

// 复用现有东立面三段的窗列。外侧开洞和内侧窗洞采用同一窗框中心。
const eastFronts = [
  { width: 47.24, columns: 11, height: 26.5, storeys: 6, u: 0, x: 0 },
  { width: 23.65, columns: 6, height: 21.75, storeys: 5, u: 35.47, x: -2.15 },
  { width: 23.65, columns: 6, height: 21.75, storeys: 5, u: -35.47, x: -2.15 },
];
export const oldMainEastWindows = eastFronts.flatMap(({ width: span, columns, height, storeys, u: center, x }) => {
  const bay = span / columns, rise = (height - 0.45) / storeys;
  return oldMainUpperFloors.filter(({ level }) => level >= 3 && level <= storeys).flatMap(({ level, rooms }) =>
    Array.from({ length: columns }, (_, i) => {
      const u = center - span / 2 + (i + 0.5) * bay, z = -u;
      const width = bay * (level === storeys ? 0.62 : 0.59);
      const y = 0.475 + (level - 0.5) * rise, h = rise * 0.61;
      const room = rooms.find((room) => room.area[2] < x && x - room.area[2] < 0.86 &&
        z - width / 2 > room.area[1] + 0.15 && z + width / 2 < room.area[3] - 0.15);
      return room ? [{ room: room.label, level, u, z, x, width, bottom: y - h / 2, top: y + h / 2 }] : [];
    }).flat());
});

const pad: Point[] = [[0, 0], [PLAYER_RADIUS, 0], [-PLAYER_RADIUS, 0], [0, PLAYER_RADIUS], [0, -PLAYER_RADIUS]];
function inCore(point: Point, { bounds: [a, b, c] }: Core) {
  return point[0] >= a + PLAYER_RADIUS && point[0] <= c - PLAYER_RADIUS && point[1] >= b + PLAYER_RADIUS;
}
function inNeighborhood([x, z]: Point) {
  return x >= -93.5 && x < 6.8 && z > -75 && z < 75;
}
export function oldMainUpperStairAt(p: Point, floor: number) {
  if (!inNeighborhood(p)) return false;
  return oldMainCores.some((core) => floor >= oldMainLevels[core.min - 1] - step &&
    floor <= oldMainLevels[core.max - 1] + step && inRect(p, core.bounds, -0.27)) ||
    floor <= foyerHeight + step && inRect(p, mGroundApproach, -0.21);
}

export function oldMainUpperSurface(p: Point, previous: number): number | null | undefined {
  if (!inNeighborhood(p) || previous < -step || previous > 23) return undefined;
  const steps = p[0] < -87.99 ? oldMainMEntrySteps :
    oldMainUpperFlights.filter(({ lo, hi, core }) =>
      lo - step <= previous && previous <= hi + step && inCore(p, core) && inRect(p, core.bounds))
      .flatMap(({ stairs }) => stairs);
  for (const { area, y } of steps) {
    const lateral = p[0] < -88 ? Math.abs(p[1] + 0.175) < 1.59 : true;
    if (lateral && inRect(p, area) && Math.abs(y - previous) <= step) return y;
  }
  const match = oldMainUpperFloors.find(({ y }) => Math.abs(y - previous) < 1.65);
  if (match) {
    const { y, areas, voids, tiers, fixtures } = match;
    const interior = pad.every(([dx, dz]) => {
      const pos: Point = [p[0] + dx, p[1] + dz];
      return areas.some((r) => inRect(pos, r)) || voids.some((r) => inRect(pos, r));
    });
    const shaft = voids.some((r) => inRect(p, r, 0.0001));
    const height = y + (tiers.find(({ tier }) => inRect(p, tier))?.y ?? 0);
    if (interior && !shaft && Math.abs(height - previous) <= step &&
        !fixtures.some((r) => inRect(p, r, -PLAYER_RADIUS * 0.85))) return height;
  }
  const [x, z] = p;
  if (previous > oldMainLevels[1] + step ||
      (previous > step && x < -24.23 && z > -22.8 && z < 21.4)) return null;
  return undefined;
}

export function oldMainUpperLocation(p: Point, y: number) {
  if (oldMainUpperSurface(p, y) == null) return null;
  if (oldMainUpperStairAt(p, y)) {
    const core = oldMainCores.find(({ bounds }) => inRect(p, bounds, -0.27));
    return core?.name ?? "主 M · 西门";
  }
  const floor = oldMainUpperFloors.find((floor) => Math.abs(floor.y - y) < 1.65);
  if (!floor) return "主 M · 西门";
  return floor.rooms.find(({ area }) => inRect(p, area))?.label ??
    (p[0] < -25 && Math.abs(p[1]) < 22 ? `主 M · ${floor.level} 层` :
      p[1] < -47 ? `主北 · ${floor.level} 层` : p[1] > 47 ? `主南 · ${floor.level} 层` : `老主楼 · ${floor.level} 层`);
}

const pathAt = (y: number, points: Point[]) => points.map((p) => worldPose(p, y));
function aislePaths(room: Room, y: number): Pose[][] {
  if (!room.rows) return [];
  const seats = upperRoomRows(room)[0].seats;
  const [a, b, c, d] = room.area;
  const aisles = [a + 0.55, ...seats.slice(1).map(([x], i) => (x + seats[i][2]) / 2), c - 0.55];
  const rear = d - 0.72, front = b + 2.13;
  const entryAtFront = room.via[1] < b;
  const join: Point = [room.inside[0], entryAtFront ? front : rear];
  const along = (z: number) => [
    ...aisles.map((x): Point => [x, z]),
    ...(z === join[1] ? [join] : []),
  ].sort((a, b) => a[0] - b[0]);
  return [pathAt(y, [room.inside, join]), pathAt(y, along(rear)),
    ...aisles.map((x) => pathAt(y, [[x, rear], [x, front]])),
    pathAt(y, along(front))];
}

const mainX = -22.03, mZ = -0.26;
function floorPaths({ level, y, rooms }: (typeof oldMainUpperFloors)[number]): Pose[][] {
  const paths: Pose[][] = [];
  const north = level >= 3 && level <= 5 ? [-84.5, mainX] : [];
  const south = level >= 3 && level <= 5 ? [-83.8, mainX] : [];
  const main = level >= 3 ? (level === 6 ? [-21.0, 21.1] : [-52.2, 51.75]) : [];
  const m = level <= 4 ? [-86.8, level === 1 ? -30.3 : mainX] : [];
  if (level >= 3 && level <= 4) main.push(mZ);
  for (const r of rooms) {
    const [x, z] = r.via;
    let hub: Point;
    if (r.label.startsWith("主M")) {
      m.push(x);
      hub = [x, mZ];
    } else if (z < -47) {
      north.push(x);
      hub = [x, -52.2];
    } else if (z > 47) {
      south.push(x);
      hub = [x, 51.75];
    } else {
      main.push(z);
      hub = [mainX, z];
    }
    paths.push(pathAt(y, [hub, r.via, r.inside]), ...aislePaths(r, y));
  }
  for (const core of oldMainCores.filter(({ min, max }) => level >= min && level <= max)) {
    const [a, , c, d] = core.bounds, center = (a + c) / 2;
    const z = d + 0.80;
    const hub: Point = core === mCore ? [center, mZ] : [mainX, z];
    if (core === mCore) m.push(center);
    else main.push(z);
    const approachX = [(a + center - 0.16) / 2, (center + 0.16 + c) / 2];
    const approach = approachX.filter((_, i) => i === 0 ? level < core.max : level > core.min);
    for (const x of approach) paths.push(pathAt(y, [hub, [x, z]]));
  }
  const sort = (values: number[]) => [...new Set(values)].sort((a, b) => a - b);
  if (north.length) paths.push(pathAt(y, sort(north).map((x) => [x, -52.2])));
  if (south.length) paths.push(pathAt(y, sort(south).map((x) => [x, 51.75])));
  if (m.length) paths.push(pathAt(y, sort(m).map((x) => [x, mZ])));
  if (main.length) paths.push(pathAt(y, sort(main).map((z) => [mainX, z])));
  return paths;
}

export const oldMainUpperPaths: Pose[][] = [
  [oldMainMOutside, worldPose([-86.8, mZ], foyerHeight)],
  ...oldMainUpperFlights.map(({ core, lo, hi, west, east, landing, middle }) => {
    const d = core.bounds[3], turn = (landing[1] + landing[3]) / 2;
    return [worldPose([west, d + 0.8], lo), worldPose([west, turn], middle),
      worldPose([east, turn], middle), worldPose([east, d + 0.8], hi)];
  }),
  ...oldMainUpperFloors.flatMap(floorPaths),
];

export function oldMainUpperFacadeCuts(id: string, a: Point, b: Point): [number, number, number, number][] {
  if (!["265004775", "265004776", "265004778", "265004779"].includes(id)) return [];
  const p = oldMainLocal(...a), q = oldMainLocal(...b);
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const slots: { rect: Rect; y: number; height: number }[] = [];
  if (id === "265004776") slots.push({ rect: [-88.16, -1.96, -87.3, 1.62], y: foyerHeight, height: 2.72 });
  for (const { level, y } of oldMainUpperFloors) {
    if (level >= 2 && level <= 4 && (id === "265004775" || id === "265004776"))
      slots.push({ rect: mJoin, y, height: 2.52 });
    if (level >= 3 && level <= 5 && id !== "265004776")
      slots.push({ rect: mainSpine, y, height: 2.65 });
  }
  const passages = slots.flatMap(({ rect, y, height }): [number, number, number, number][] => {
    const t = spanInRect(p, q, rect);
    return t ? [[t[0] * len, t[1] * len, y - 0.022, y + height]] : [];
  });
  if (id !== "265004775" || Math.abs(p[0] - q[0]) >= 1) return passages;
  const windows = oldMainEastWindows.flatMap(({ x, z, width, bottom, top }): [number, number, number, number][] => {
    const t = spanInRect(p, q, [x - 0.53, z - width / 2, x + 0.53, z + width / 2]);
    return t ? [[t[0] * len, t[1] * len, bottom, top]] : [];
  });
  return [...passages, ...windows];
}

const yawNorth = mainYaw - Math.PI / 2;
const views = [
  { id: "old-main-main-stairs", label: "老主楼中楼梯 · 二层", at: [-18.65, -9.19] as Point, level: 2, heading: yawNorth },
  { id: "old-main-third", label: "老主楼三层", at: [-22.03, 8] as Point, level: 3, heading: yawNorth },
  { id: "old-main-fourth", label: "老主楼四层", at: [-22.03, -29.1] as Point, level: 4, heading: yawNorth },
  { id: "old-main-fifth", label: "老主楼五层", at: [-22.03, -20.2] as Point, level: 5, heading: yawNorth },
  { id: "old-main-sixth", label: "老主楼六层", at: [-22.03, 6] as Point, level: 6, heading: yawNorth },
  { id: "old-main-m", label: "主 M 西门大厅", at: [-84.9, -0.2] as Point, level: 1, heading: mainYaw + Math.PI },
  { id: "old-main-m-2", label: "主 M 二层", at: [-75.7, -0.2] as Point, level: 2, heading: mainYaw + Math.PI },
  { id: "old-main-m-3", label: "主 M 三层", at: [-75.7, -0.2] as Point, level: 3, heading: mainYaw + Math.PI },
  { id: "old-main-m-4", label: "主 M 四层", at: [-75.7, -0.2] as Point, level: 4, heading: mainYaw + Math.PI },
];
const roomsInView: Record<string, string> = {
  "主321": "old-main-321", "主323": "old-main-323", "五层展厅": "old-main-gallery",
  "五层共享休闲区": "old-main-lounge", "六层多功能报告厅": "old-main-auditorium",
  "主601": "old-main-601", "主605": "old-main-605", "主502": "old-main-502",
  "主M101": "old-main-m101", "主M301": "old-main-m301", "保留阶梯教室": "old-main-historical-classroom",
};
function roomView(r: Room, y: number) {
  const [a, b, c, d] = r.area, mid = (a + c) / 2;
  if (r.kind === "mLecture") return { ...worldPose([mid + 3.4, b + 1.91], y), heading: yawNorth + Math.PI + 0.15 };
  if (r.kind === "meeting") return { ...worldPose(r.inside, y), heading: mainYaw + Math.PI - 0.03 };
  if (r.kind === "lounge") return { ...worldPose([mid - 2.00, d - 0.86], y), heading: yawNorth - 0.20 };
  if (r.kind === "hall") return { ...worldPose([a + 2.1, d - 0.74], y), heading: yawNorth - 0.57 };
  return { ...worldPose([mid - 2.3, d - 0.76], y), heading: yawNorth - 0.17 };
}
export const oldMainUpperViews = [
  ...views.map(({ id, label, level, at, heading }) => ({ id, name: label, ...worldPose(at, oldMainLevels[level - 1]), heading,
    source: level === 1 ? exam + "#page=2" : renovation })),
  ...oldMainUpperFloors.flatMap(({ y, rooms }) => rooms.filter((r) => r.label in roomsInView)
    .map((r) => ({ id: roomsInView[r.label], name: r.label, ...roomView(r, y),
      source: r.source ?? renovation }))),
].map((view) => ({ ...view, category: "教学区 · 主楼室内", explicitCamera: "eye", pitch: 0.11,
  verified: oldMainUpperVerified, detail: "按公开照片重建可辨认的装修和陈设，楼层平面与门位为建模推定。" }));

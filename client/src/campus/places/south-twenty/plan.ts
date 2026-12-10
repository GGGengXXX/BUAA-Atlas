import building from "./data/building.json" with { type: "json" };
import room from "./data/room.json" with { type: "json" };

export type Point = [number, number];

/** 宿主建筑在 geography.js 中的 OSM ID（南区 20 公寓）。 */
export const southTwentyBuildingId = "407857810";

/**
 * 对位至 geography.js 中 20 公寓四顶点中心与东西向长边倾角：
 * points: [[380.6,467.8],[381.1,481.2],[435.3,479.3],[434.8,466.0]]
 */
export const southTwentyOrigin: Point = [407.95, 473.575];
export const southTwentyYaw = Math.atan2(1.85, 54.2); // ≈ +0.03412 rad
const cosY = Math.cos(southTwentyYaw);
const sinY = Math.sin(southTwentyYaw);

const roomWidth = room.room.footprint.width; // 3.5
const roomDepth = room.room.footprint.depth; // 5.6
const corridorWidth = building.corridor.width; // 2.4
const corridorHalf = corridorWidth / 2; // 1.2
const bayCount = building.bays.north.length; // 15
export const southTwentyLength = bayCount * roomWidth; // 52.5
export const southTwentyDepth = roomDepth * 2 + corridorWidth; // 13.6
const halfLength = southTwentyLength / 2; // 26.25
const halfDepth = southTwentyDepth / 2; // 6.8

const stairFit = room.amenities.stairwell.fit;
const lobbyRef = building.entryLobby.reference;
const lobbyFit = building.entryLobby.fit;

/**
 * 标高对齐：主入口门厅（entryLobby.low = -0.45）贴齐校园室外地面 y = 0，
 * 一楼室内地坪抬高 0.45m（室内三步台阶），各层层高 3.2m。
 */
export const southTwentyBaseY = lobbyRef.steps * lobbyFit.stepRise; // 0.45
export const southTwentyFloorHeight = building.floors.floorHeight; // 3.2
export const southTwentyFloorCount = building.floors.count; // 4
export const southTwentyLevels = Array.from(
  { length: southTwentyFloorCount },
  (_, i) => southTwentyBaseY + i * southTwentyFloorHeight,
);

const mainSlot = building.entrance.items.find((item) => item.variant === "main")!.slot; // 4
const stairSlots = building.bays.south
  .map((bay, index) => (bay === "stair" ? index : -1))
  .filter((index) => index >= 0); // [4, 10]

export function bayCenterU(slot: number) {
  return -halfLength + (slot + 0.5) * roomWidth;
}

/** 局部 (u, v) → 校园世界坐标 (x, z)。 */
export function southTwentyToWorld(u: number, v: number): Point {
  return [
    southTwentyOrigin[0] + u * cosY + v * sinY,
    southTwentyOrigin[1] - u * sinY + v * cosY,
  ];
}

/** 校园世界坐标 (x, z) → 20 公寓局部坐标 (u, v)。 */
export function southTwentyToLocal(x: number, z: number): Point {
  const dx = x - southTwentyOrigin[0];
  const dz = z - southTwentyOrigin[1];
  return [dx * cosY - dz * sinY, dx * sinY + dz * cosY];
}

/** 建筑实体占地多边形（用于室外障碍与点击判定）。 */
export const southTwentyFootprint: Point[] = [
  southTwentyToWorld(-halfLength, -halfDepth),
  southTwentyToWorld(-halfLength, halfDepth),
  southTwentyToWorld(halfLength, halfDepth),
  southTwentyToWorld(halfLength, -halfDepth),
];

const mainSlotU = bayCenterU(mainSlot); // -10.5
// 主入口门前室外接驳点（位于南侧门前铺装之外，贴近校园南侧东西步道）
export const southTwentyOutside: Point = southTwentyToWorld(mainSlotU, halfDepth + 2.6);
// 主入口门内前室原点（y = 0）
export const southTwentyEntry: Point = southTwentyToWorld(mainSlotU, halfDepth - 0.55);

// 开放可步入参观的宿舍号（与 build/building.ts 中的 openDormRooms 同步）
const openDormRooms = new Set([106, 206, 305, 306, 307, 308, 309, 310, 406]);

// 楼梯与前室关键 v 坐标（南侧开间旋转 PI 后，v = 4.0 - z_room）
const vRoomNorth = -(corridorHalf + roomDepth / 2); // -4.0
const vRoomSouth = corridorHalf + roomDepth / 2; // +4.0
const vStairFront = vRoomSouth - (roomDepth / 2 - stairFit.frontLandingDepth); // 2.56
const vStairSwitchback = vStairFront + stairFit.stepsPerFlight * stairFit.tread; // 5.09
const vLobbyStepsStart = vStairFront + lobbyRef.steps * lobbyFit.tread; // 3.43

function roomNumberOnFloor(ref: number, floor: number) {
  return floor * building.numbering.floorMultiplier + (ref % building.numbering.floorMultiplier);
}

/** 房间内部步行区检查（不含走廊）：判断在 floor (1..4) 的给定局部坐标是否可走。 */
function walkableRoomAt(u: number, v: number, floor: number): boolean {
  const slot = Math.floor((u + halfLength) / roomWidth);
  if (slot < 0 || slot >= bayCount) return false;
  const side: "north" | "south" = v < 0 ? "north" : "south";
  const bay = building.bays[side][slot];
  const uCenter = bayCenterU(slot);
  const du = u - uCenter;
  const distFromCorridor = Math.abs(v) - corridorHalf; // 0 = 走廊内墙边, 5.6 = 外墙边

  // 走廊与房间墙厚门洞过渡带（-0.25 <= distFromCorridor < 0.30）：无缝衔接走廊中心，同时防止穿墙。
  if (distFromCorridor >= -0.25 && distFromCorridor < 0.30) {
    if (bay === "stair") return Math.abs(du) < 0.72;
    if (bay === "shower" || bay === "laundry") return Math.abs(du) < 0.42;
    if (typeof bay === "number") {
      return openDormRooms.has(roomNumberOnFloor(bay, floor)) && Math.abs(du) < 0.42;
    }
    return false;
  }

  if (typeof bay === "number") {
    if (!openDormRooms.has(roomNumberOnFloor(bay, floor))) return false;
    // 四人宿舍：左右两侧摆上床下桌（宽约 0.9m），留出宽敞中央过道（宽 ~1.4m）与窗前空地
    return Math.abs(du) < 0.78 && distFromCorridor >= 0.25 && distFromCorridor <= roomDepth - 0.55;
  }

  if (bay === "shower") {
    // 公共淋浴间中央通道与门内区域
    return Math.abs(du) < 1.15 && distFromCorridor >= 0.25 && distFromCorridor <= roomDepth - 0.65;
  }

  if (bay === "laundry") {
    // 洗衣间中央活动区；朝向相邻卫生间侧留出横向通道
    return Math.abs(du) < 1.05 && distFromCorridor >= 0.25 && distFromCorridor <= roomDepth - 0.75;
  }

  if (bay === "toilet") {
    // 卫生间从相邻洗衣间进入，允许在过道区活动
    return Math.abs(du) < 1.1 && distFromCorridor >= 0.6 && distFromCorridor <= roomDepth - 0.75;
  }

  return false;
}

/** 洗衣间与相邻卫生间的连通门洞（南侧 slot 2↔3 及 slot 12↔11）。 */
function inLaundryToiletLink(u: number, v: number): boolean {
  if (v < corridorHalf + 0.55 || v > corridorHalf + 2.2) return false;
  // slot 2/3 分界线在 u = -halfLength + 3 * 3.5 = -15.75
  // slot 11/12 分界线在 u = -halfLength + 12 * 3.5 = +15.75
  return Math.abs(u - (-15.75)) < 0.75 || Math.abs(u - 15.75) < 0.75;
}

/**
 * 查询 20 公寓内（或门前过渡带）某点的可行走地面高度；不在室内可走区返回 null。
 */
export function southTwentySurface(x: number, z: number, previousY = 0): number | null {
  if (previousY < -0.5 || previousY > southTwentyLevels[southTwentyFloorCount - 1] + 1.2) return null;
  const [u, v] = southTwentyToLocal(x, z);
  // 快速外包围盒剔除（含主入口南侧门口缓冲）
  if (Math.abs(u) > halfLength + 0.6 || v < -halfDepth - 0.5 || v > halfDepth + 1.0) return null;

  // 1) 主入口大门及一楼门厅（y = 0 → 三步台阶 → 1F 0.45m）
  const duMain = u - mainSlotU;
  if (previousY < southTwentyBaseY + 0.65 && Math.abs(duMain) <= roomWidth / 2 - 0.15) {
    // 门外铺装到门槛过渡（v ∈ [6.6, 7.6]，只开放门洞宽度 ±0.72m）
    if (v > halfDepth - 0.2 && v <= halfDepth + 0.9 && Math.abs(duMain) < 0.72) {
      return 0;
    }
    // 一楼门厅低平台（v ∈ [vLobbyStepsStart, 6.8]，y = 0）
    if (v >= vLobbyStepsStart && v <= halfDepth - 0.05 && Math.abs(duMain) < 1.55) {
      return 0;
    }
    // 一楼门厅三步台阶（位于西半侧 duMain ∈ [-1.62, +0.34]，从 vLobbyStepsStart(0) 升至 vStairFront(0.45)）
    if (v >= vStairFront && v < vLobbyStepsStart && duMain >= -1.62 && duMain <= 0.34) {
      const t = (vLobbyStepsStart - v) / (vLobbyStepsStart - vStairFront);
      const h = t * southTwentyBaseY;
      if (Math.abs(previousY - h) < 0.6) return h;
    }
  }

  // 2) 两座双跑楼梯间（西楼梯 slot 4、东楼梯 slot 10）
  for (const slot of stairSlots) {
    const uCenter = bayCenterU(slot);
    const du = u - uCenter;
    if (Math.abs(du) > roomWidth / 2 - 0.12) continue;
    if (v < corridorHalf - 0.25 || v > halfDepth - 0.12) continue;

    // 2a) 各层楼梯前平台（v ∈ [0.95, 2.56]，无缝衔接走廊）
    if (v <= vStairFront) {
      // 与走廊交界门洞处（v ∈ [0.95, 1.48]）限制在双扇防火门洞宽度内
      if (v < corridorHalf + 0.28 && Math.abs(du) > 0.74) return null;
      const floorIndex = Math.round((previousY - southTwentyBaseY) / southTwentyFloorHeight);
      if (floorIndex >= 0 && floorIndex < southTwentyFloorCount) {
        const floorY = southTwentyLevels[floorIndex];
        if (Math.abs(previousY - floorY) < 0.65) return floorY;
      }
      return null;
    }

    // 2b) 双跑梯段（v ∈ [2.56, 5.09]）：东侧上行（du > 0.20）、西侧继续上行回本层上方（du < -0.20）
    if (v > vStairFront && v <= vStairSwitchback) {
      const t = (v - vStairFront) / (vStairSwitchback - vStairFront); // 0 = 北(低), 1 = 南(折返平台)
      const halfRise = southTwentyFloorHeight / 2; // 1.6
      if (du >= 0.22 && du <= roomWidth / 2 - 0.14) {
        // 东侧梯段：level → level + 0.5
        const offset = t * halfRise;
        const level = Math.round((previousY - southTwentyBaseY - offset) / southTwentyFloorHeight);
        if (level >= 0 && level < southTwentyFloorCount - 1) {
          const h = southTwentyBaseY + level * southTwentyFloorHeight + offset;
          if (Math.abs(previousY - h) < 0.7) return h;
        }
      } else if (du <= -0.22 && du >= -(roomWidth / 2 - 0.14)) {
        // 西侧梯段：level + 0.5 → level + 1（越往北越高）
        const offset = (2 - t) * halfRise;
        const level = Math.round((previousY - southTwentyBaseY - offset) / southTwentyFloorHeight);
        if (level >= 0 && level < southTwentyFloorCount - 1) {
          const h = southTwentyBaseY + level * southTwentyFloorHeight + offset;
          if (Math.abs(previousY - h) < 0.7) return h;
        }
      }
      return null;
    }

    // 2c) 半层折返平台（v ∈ [5.09, 6.68]）
    if (v > vStairSwitchback && v <= halfDepth - 0.12) {
      const halfRise = southTwentyFloorHeight / 2;
      const level = Math.round((previousY - southTwentyBaseY - halfRise) / southTwentyFloorHeight);
      if (level >= 0 && level < southTwentyFloorCount - 1) {
        const h = southTwentyBaseY + level * southTwentyFloorHeight + halfRise;
        if (Math.abs(previousY - h) < 0.7) return h;
      }
      return null;
    }
  }

  // 3) 各层室内平层（走廊 + 开放宿舍 + 淋浴间 + 洗衣间 + 卫生间）
  const floorIndex = Math.round((previousY - southTwentyBaseY) / southTwentyFloorHeight);
  if (floorIndex < 0 || floorIndex >= southTwentyFloorCount) return null;
  const floorY = southTwentyLevels[floorIndex];
  if (Math.abs(previousY - floorY) > 0.65) return null;

  // 3a) 东西贯通走廊（留出两侧墙边距）
  if (Math.abs(u) <= halfLength - 0.35 && Math.abs(v) <= corridorHalf - 0.18) {
    return floorY;
  }

  // 3b) 走廊墙门洞及各房间室内
  if (inLaundryToiletLink(u, v) || walkableRoomAt(u, v, floorIndex + 1)) {
    return floorY;
  }

  return null;
}

export function insideSouthTwenty(x: number, z: number, y = 0) {
  return southTwentySurface(x, z, y) !== null;
}

/** 粗略判断是否在 20 公寓建筑占地轮廓内部（用于室外阻挡排除与穿墙防护）。 */
export function inSouthTwentyBounds(x: number, z: number, pad = 0.2) {
  const [u, v] = southTwentyToLocal(x, z);
  return Math.abs(u) <= halfLength + pad && Math.abs(v) <= halfDepth + pad;
}

/** 线段步进检查：确保在 20 公寓内移动不穿墙、不错层。 */
export function southTwentyCrosses(a: Point, b: Point, y: number): number | null {
  const dist = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const steps = Math.max(1, Math.ceil(dist / 0.12));
  let curY = y;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const px = a[0] + (b[0] - a[0]) * t;
    const pz = a[1] + (b[1] - a[1]) * t;
    const next = southTwentySurface(px, pz, curY);
    if (next === null) return null;
    if (Math.abs(next - curY) > 0.55) return null;
    curY = next;
  }
  return curY;
}

/** 返回玩家当前所在的 20 公寓中文楼层与房间名（用于顶部位置状态栏）。 */
export function southTwentyLabel(x: number, z: number, y: number): string | null {
  if (!insideSouthTwenty(x, z, y)) return null;
  const [u, v] = southTwentyToLocal(x, z);
  if (y < southTwentyBaseY - 0.12) return "20公寓 · 一楼入口前室";
  const floorIndex = Math.max(
    0,
    Math.min(southTwentyFloorCount - 1, Math.floor((y - southTwentyBaseY + 0.55) / southTwentyFloorHeight)),
  );
  const floor = floorIndex + 1;
  if (Math.abs(v) <= corridorHalf) return `20公寓 · ${floor}F 走廊`;
  const slot = Math.max(0, Math.min(bayCount - 1, Math.floor((u + halfLength) / roomWidth)));
  const bay = building.bays[v < 0 ? "north" : "south"][slot];
  if (typeof bay === "number") return `20公寓 · ${roomNumberOnFloor(bay, floor)}宿舍`;
  if (bay === "stair") return `20公寓 · ${floor}F 楼梯间`;
  if (bay === "shower") return `20公寓 · ${floor}F 淋浴间`;
  if (bay === "laundry") return `20公寓 · ${floor}F 洗衣间`;
  if (bay === "toilet") return `20公寓 · ${floor}F 卫生间`;
  return `20公寓 · ${floor}F`;
}

// ── 室内多层路网寻路（Dijkstra） ──────────────────────────────────────
type Node = [Point, number];
const navNodes: Node[] = [];

// 主入口门槛 → 前室低区 → 台阶底 → 台阶顶
navNodes.push(
  [southTwentyToWorld(mainSlotU, halfDepth + 0.5), 0],
  [southTwentyToWorld(mainSlotU, halfDepth - 0.55), 0],
  [southTwentyToWorld(mainSlotU - 0.6, vLobbyStepsStart + 0.25), 0],
  [southTwentyToWorld(mainSlotU - 0.6, vStairFront - 0.25), southTwentyBaseY],
);

for (let f = 0; f < southTwentyFloorCount; f++) {
  const y = southTwentyLevels[f];
  const floor = f + 1;
  // 每开间走廊中心点
  for (let s = 0; s < bayCount; s++) {
    const u = bayCenterU(s);
    navNodes.push([southTwentyToWorld(u, 0), y]);

    // 开放宿舍内部点
    const nBay = building.bays.north[s];
    if (typeof nBay === "number" && openDormRooms.has(roomNumberOnFloor(nBay, floor))) {
      navNodes.push([southTwentyToWorld(u, -corridorHalf - 1.8), y]);
    }
    const sBay = building.bays.south[s];
    if (typeof sBay === "number" && openDormRooms.has(roomNumberOnFloor(sBay, floor))) {
      navNodes.push([southTwentyToWorld(u, corridorHalf + 1.8), y]);
    } else if (sBay === "shower") {
      navNodes.push([southTwentyToWorld(u, corridorHalf + 1.8), y]);
    } else if (sBay === "laundry") {
      navNodes.push([southTwentyToWorld(u, corridorHalf + 1.4), y]);
    } else if (sBay === "toilet") {
      navNodes.push([southTwentyToWorld(u, corridorHalf + 1.4), y]);
    }
  }
  // 楼梯间前平台与上下跑节点
  for (const s of stairSlots) {
    const u = bayCenterU(s);
    navNodes.push([southTwentyToWorld(u, 1.9), y]);
    if (f < southTwentyFloorCount - 1) {
      const midY = y + southTwentyFloorHeight / 2;
      const nextY = southTwentyLevels[f + 1];
      navNodes.push(
        [southTwentyToWorld(u + 0.9, 2.25), y],
        [southTwentyToWorld(u + 0.9, vStairSwitchback + 0.5), midY],
        [southTwentyToWorld(u - 0.9, vStairSwitchback + 0.5), midY],
        [southTwentyToWorld(u - 0.9, 2.25), nextY],
      );
    }
  }
}

let navAdj: number[][] | undefined;

function canLinkNodes(a: Node, b: Node) {
  const dy = Math.abs(a[1] - b[1]);
  const dist = Math.hypot(a[0][0] - b[0][0], a[0][1] - b[0][1]);
  if (dist > 7.5) return false;
  if (dy > 1.8) return false;
  const endY = southTwentyCrosses(a[0], b[0], a[1]);
  return endY !== null && Math.abs(endY - b[1]) < 0.25;
}

function getNavAdj() {
  if (!navAdj) {
    navAdj = navNodes.map(() => []);
    for (let i = 0; i < navNodes.length; i++) {
      for (let j = i + 1; j < navNodes.length; j++) {
        if (canLinkNodes(navNodes[i], navNodes[j]) && canLinkNodes(navNodes[j], navNodes[i])) {
          navAdj[i].push(j);
          navAdj[j].push(i);
        }
      }
    }
  }
  return navAdj;
}

export function southTwentyRoute(from: Point, to: Point, yFrom: number, yTo: number): Point[] | null {
  // 直达短路
  const direct = southTwentyCrosses(from, to, yFrom);
  if (direct !== null && Math.abs(direct - yTo) < 0.25) return [from, to];

  const adj = getNavAdj();
  const n = navNodes.length;
  const startIdx = n;
  const endIdx = n + 1;
  const all: Node[] = [...navNodes, [from, yFrom], [to, yTo]];
  const edges: number[][] = [...adj.map((list) => [...list]), [], []];

  for (let i = 0; i < n; i++) {
    if (canLinkNodes(all[startIdx], all[i])) edges[startIdx].push(i);
    if (canLinkNodes(all[i], all[endIdx])) edges[i].push(endIdx);
  }

  const dist = new Float64Array(n + 2).fill(Infinity);
  const prev = new Int32Array(n + 2).fill(-1);
  const used = new Uint8Array(n + 2);
  dist[startIdx] = 0;

  for (let step = 0; step < n + 2; step++) {
    let best = -1;
    for (let i = 0; i < n + 2; i++) {
      if (!used[i] && (best < 0 || dist[i] < dist[best])) best = i;
    }
    if (best < 0 || !Number.isFinite(dist[best])) break;
    if (best === endIdx) break;
    used[best] = 1;
    for (const next of edges[best]) {
      const a = all[best];
      const b = all[next];
      const w = Math.hypot(a[0][0] - b[0][0], a[0][1] - b[0][1]) + Math.abs(a[1] - b[1]) * 1.4;
      if (dist[best] + w < dist[next]) {
        dist[next] = dist[best] + w;
        prev[next] = best;
      }
    }
  }

  if (!Number.isFinite(dist[endIdx])) return null;
  const out: Point[] = [];
  for (let cur = endIdx; cur >= 0; cur = prev[cur]) out.push(all[cur][0]);
  return out.reverse();
}

// ── 校园导览点位与深链接坐标 ──────────────────────────────────────────
// 306 宿舍位于北排 slot 3 (u = -14.0), 3F (y = 6.85)
export const southTwentyRoom306Point: Point = southTwentyToWorld(bayCenterU(3), -corridorHalf - 1.5);
export const southTwentyRoom306Floor = southTwentyLevels[2]; // 3F (6.85)

// 3F 淋浴间位于南排 slot 1 (u = -21.0), 3F (y = 6.85)
export const southTwentyShowerPoint: Point = southTwentyToWorld(bayCenterU(1), corridorHalf + 1.7);

// 3F 洗衣间位于南排 slot 2 (u = -17.5), 3F (y = 6.85)
export const southTwentyLaundryPoint: Point = southTwentyToWorld(bayCenterU(2), corridorHalf + 1.5);

export const southTwentyViews = [
  {
    id: "south-20",
    name: "南区 20 公寓",
    category: "南区 · 学生宿舍",
    point: southTwentyOutside,
    heading: -southTwentyYaw, // 面朝北偏西看向南侧主入口
    distance: 10,
    detail: "南区四层学生公寓，从南侧主入口可直入楼梯间，漫游四层走廊、宿舍与洗漱公共区。",
  },
  {
    id: "south-20-room",
    name: "20 公寓 · 306 宿舍",
    category: "室内 · 四人宿舍",
    point: southTwentyRoom306Point,
    floor: southTwentyRoom306Floor,
    heading: -southTwentyYaw, // 朝北看床桌与窗景
    distance: 2.2,
    detail: "南区 20 公寓三层四人宿舍，完整保留上床下桌、储物柜、书桌教材与可透视外窗。",
  },
  {
    id: "south-20-shower",
    name: "20 公寓 · 3F 淋浴间",
    category: "室内 · 公共设施",
    point: southTwentyShowerPoint,
    floor: southTwentyRoom306Floor,
    heading: Math.PI - southTwentyYaw, // 朝南看淋浴隔间与梳妆台
    distance: 2.2,
    detail: "南区 20 公寓三层公共淋浴间，含储物柜、梳妆镜台与淋浴隔间。",
  },
];

export { vRoomNorth, vRoomSouth };

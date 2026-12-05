import { cellAt, cellCenter, isWallLike, passable, type Layout } from "./layout.ts";
import { findPath, PLAYER_RADIUS } from "./nav.ts";
import type { InteriorMeta } from "./schema.ts";

/**
 * 把室内网格放进校园世界：根据 meta.entrance（地图上实测的门位置与朝外方向）和网格里
 * 出口格（`D`）所在的边，自动算出平移和旋转。world = origin + R(θ) · local。
 * 返回的对象实现 campus/engine/zones.js 约定的 zone 接口。
 */
type P = [number, number];

/** 门外过渡带长度（米）：从网格外缘伸出，跨过外墙与校园地面衔接。 */
const APRON = 1.0;
/** 网格外缘比建筑外墙往里缩的距离，避免与楼体外墙重面闪烁。 */
const INSET = 0.05;

export interface Side {
  name: "N" | "E" | "S" | "W";
  /** 该边朝外方向在本地坐标中的角度（度，0 = 南，90 = 东，与 entrances.js 一致）。 */
  angle: number;
  normal: P;
}
const SIDES: Record<Side["name"], Side> = {
  S: { name: "S", angle: 0, normal: [0, 1] },
  E: { name: "E", angle: 90, normal: [1, 0] },
  N: { name: "N", angle: 180, normal: [0, -1] },
  W: { name: "W", angle: 270, normal: [-1, 0] },
};

export function sideOf(l: Layout, index: number): Side | null {
  const c = index % l.cols, r = Math.floor(index / l.cols);
  if (r === l.rows - 1) return SIDES.S;
  if (r === 0) return SIDES.N;
  if (c === 0) return SIDES.W;
  if (c === l.cols - 1) return SIDES.E;
  return null;
}

export interface PlacedZone {
  id: string;
  name: string;
  building?: string;
  y: number;
  origin: P;
  /** 旋转角（弧度），world = origin + R(θ)·local。 */
  theta: number;
  layout: Layout;
  doorOutside: P;
  facadeOpenings: Array<{ building: string; a: P; b: P; bottom: number; top: number }>;
  toLocal(x: number, z: number): P;
  toWorld(x: number, z: number): P;
  claims(x: number, z: number): boolean;
  walkable(x: number, z: number): boolean;
  floorAt(x: number, z: number): number;
  route(from: P, to: P): P[] | null;
}

export function placeInterior(meta: InteriorMeta, layout: Layout, y = 0): PlacedZone {
  const doors = layout.exits.filter((e) => e.exit === "campus");
  if (!doors.length) throw new Error(`${meta.id}：网格里没有通往室外的门（D）`);
  const side = sideOf(layout, doors[0].index);
  if (!side || doors.some((d) => sideOf(layout, d.index) !== side))
    throw new Error(`${meta.id}：室外门必须在网格同一条外边上`);
  const t = layout.tile;
  const centers = doors.map((d) => cellCenter(layout, d.index));
  const door: P = [centers.reduce((s, p) => s + p[0], 0) / centers.length, centers.reduce((s, p) => s + p[1], 0) / centers.length];
  const anchor: P = [door[0] + side.normal[0] * (t / 2 + INSET), door[1] + side.normal[1] * (t / 2 + INSET)];
  const theta = ((side.angle - meta.entrance.outward) * Math.PI) / 180;
  const cos = Math.cos(theta), sin = Math.sin(theta);
  const rot = (x: number, z: number): P => [x * cos - z * sin, x * sin + z * cos];
  const [ax, az] = rot(...anchor);
  const origin: P = [meta.entrance.point[0] - ax, meta.entrance.point[1] - az];
  const toWorld = (x: number, z: number): P => {
    const [rx, rz] = rot(x, z);
    return [origin[0] + rx, origin[1] + rz];
  };
  const toLocal = (x: number, z: number): P => {
    const dx = x - origin[0], dz = z - origin[1];
    return [dx * cos + dz * sin, -dx * sin + dz * cos];
  };

  const minX = -t / 2, maxX = (layout.cols - 0.5) * t, minZ = -t / 2, maxZ = (layout.rows - 0.5) * t;
  const inGrid = (lx: number, lz: number) => lx >= minX && lx < maxX && lz >= minZ && lz < maxZ;
  // 门外过渡带：门洞宽度 × APRON，沿门所在边向外。
  const along = side.normal[0] === 0 ? 0 : 1; // 0：门沿 x 方向排开；1：沿 z
  const span = centers.map((p) => p[along]);
  const lo = Math.min(...span) - t / 2, hi = Math.max(...span) + t / 2;
  const inApron = (lx: number, lz: number) => {
    const u = along === 0 ? lx : lz;
    const out = side.normal[0] * lx + side.normal[1] * lz;
    const edge = side.name === "S" ? maxZ : side.name === "E" ? maxX : side.name === "N" ? -minZ : -minX;
    return u >= lo && u <= hi && out >= edge - 1e-9 && out <= edge + APRON;
  };
  const doorCells = new Set(doors.map((d) => d.index));
  const r = PLAYER_RADIUS;
  const probes: P[] = [[r, 0], [-r, 0], [0, r], [0, -r], [r * 0.7, r * 0.7], [-r * 0.7, r * 0.7], [r * 0.7, -r * 0.7], [-r * 0.7, -r * 0.7]];

  /** 室内：脚下格可走、身体一圈不碰墙和道具；门外过渡带：左右不碰门框（再往外交给校园）。 */
  function walkable(x: number, z: number) {
    const [lx, lz] = toLocal(x, z);
    if (!inGrid(lx, lz)) {
      const u = along === 0 ? lx : lz;
      return inApron(lx, lz) && u >= lo + r && u <= hi - r;
    }
    const center = cellAt(layout, lx, lz);
    if (center < 0 || layout.solid[center]) return false;
    return probes.every(([px, pz]) => {
      const qx = lx + px, qz = lz + pz;
      if (!inGrid(qx, qz)) return inApron(qx, qz);
      return passable(layout, center, cellAt(layout, qx, qz));
    });
  }

  function floorAt(x: number, z: number) {
    const [lx, lz] = toLocal(x, z);
    const i = inGrid(lx, lz) ? cellAt(layout, lx, lz) : -1;
    return y + (i >= 0 ? layout.height[i] : 0);
  }

  const doorOutside = toWorld(anchor[0] + side.normal[0] * 1.2, anchor[1] + side.normal[1] * 1.2);
  const nearestDoor = (lx: number, lz: number): P => {
    let best = centers[0], d = Infinity;
    for (const p of centers) {
      const dd = Math.hypot(p[0] - lx, p[1] - lz);
      if (dd < d) [best, d] = [p, dd];
    }
    return best;
  };

  function route(from: P, to: P): P[] | null {
    let a = toLocal(...from), b = toLocal(...to);
    const pre: P[] = [from], post: P[] = [];
    if (!inGrid(...a)) {
      a = nearestDoor(...a);
      pre.push(toWorld(...a));
    }
    if (!inGrid(...b)) {
      post.push(to);
      b = nearestDoor(...b);
    }
    const path = findPath(layout, a, b);
    if (!path) return null;
    return [...pre, ...path.map((p) => toWorld(...p)), ...post];
  }

  // 外墙开洞：网格外圈的窗与门，换算到建筑外墙所在的线上。
  const facadeOpenings: PlacedZone["facadeOpenings"] = [];
  if (meta.building) {
    const edges: Array<{ side: Side; cells: number[] }> = [
      { side: SIDES.N, cells: Array.from({ length: layout.cols }, (_, c) => c) },
      { side: SIDES.S, cells: Array.from({ length: layout.cols }, (_, c) => (layout.rows - 1) * layout.cols + c) },
      { side: SIDES.W, cells: Array.from({ length: layout.rows }, (_, r) => r * layout.cols) },
      { side: SIDES.E, cells: Array.from({ length: layout.rows }, (_, r) => r * layout.cols + layout.cols - 1) },
    ];
    for (const { side: s, cells } of edges) {
      type Run = { kind: string; first: number; last: number };
      let run = null as Run | null;
      const flush = () => {
        if (!run) return;
        const [x0, z0] = cellCenter(layout, run.first), [x1, z1] = cellCenter(layout, run.last);
        const out = t / 2 + INSET, half = t / 2;
        const ext = (x: number, z: number, sign: number): P =>
          s.normal[0] === 0 ? [x + sign * half, z + s.normal[1] * out] : [x + s.normal[0] * out, z + sign * half];
        const door = run.kind === "door";
        facadeOpenings.push({
          building: meta.building!,
          a: toWorld(...ext(x0, z0, -1)),
          b: toWorld(...ext(x1, z1, 1)),
          bottom: y + (door ? 0 : 0.9),
          top: y + (door ? 2.2 : 2.5),
        });
        run = null;
      };
      for (const i of cells.slice(1, -1)) {
        const cell = layout.cells[i];
        const kind = cell.type === "window" || cell.type === "glass" ? "window" : doorCells.has(i) ? "door" : "";
        const cur = run as Run | null;
        if (!kind || cur?.kind !== kind) flush();
        const open = run as Run | null;
        if (kind) run = open ? { ...open, last: i } : { kind, first: i, last: i };
      }
      flush();
    }
  }

  return {
    id: meta.id,
    name: meta.name,
    building: meta.building,
    y,
    origin,
    theta,
    layout,
    doorOutside,
    facadeOpenings,
    toLocal,
    toWorld,
    claims: (x, z) => {
      const [lx, lz] = toLocal(x, z);
      return inGrid(lx, lz) || inApron(lx, lz);
    },
    walkable,
    floorAt,
    route,
  };
}

export { isWallLike };

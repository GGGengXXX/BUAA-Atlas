import { mainLocal, mainWorld } from "./main-front-plan.js";

export type Point = [number, number];
export type Rect = [number, number, number, number];
export type Edge = [Point, Point];
export type Pose = { point: Point; floor: number };
export type Stair = { area: Rect; y: number; base: number };

const eps = 0.00001;
export const oldMainWorld = (x: number, z: number): Point => mainWorld(-z, x) as Point;
export function oldMainLocal(x: number, z: number): Point {
  const [u, v] = mainLocal(x, z);
  return [v, -u];
}

export function inRect([x, z]: Point, r: Rect, pad = 0) {
  return x >= r[0] + pad - eps && x <= r[2] - pad + eps && z >= r[1] + pad - eps && z <= r[3] - pad + eps;
}
// 楼板片与边界墙共用平面。楼梯井和挑空处从楼板中扣除。
export function layoutCells(rects: Rect[], voids: Rect[] = []) {
  const xs = [...new Set([...rects, ...voids].flatMap(([a, , b]) => [a, b]))].sort((a, b) => a - b);
  const zs = [...new Set([...rects, ...voids].flatMap(([, a, , b]) => [a, b]))].sort((a, b) => a - b);
  const slabs: Rect[] = [], walls: Edge[] = [];
  const filled = zs.slice(0, -1).map((z, j) => xs.slice(0, -1).map((x, i) => {
    const p: Point = [(x + xs[i + 1]) / 2, (z + zs[j + 1]) / 2];
    return rects.some((r) => inRect(p, r)) && !voids.some((r) => inRect(p, r));
  }));
  const columns = new Map<string, Rect>();
  for (const [j, row] of filled.entries()) {
    let runStart: number | null = null;
    for (const [i, inside] of row.entries()) {
      if (!inside) continue;
      const x = xs[i], z = zs[j], a = xs[i + 1], b = zs[j + 1];
      runStart ??= x;
      if (!row[i + 1]) {
        const left = runStart, key = `${left}:${a}`;
        const latest = columns.get(key);
        if (latest && latest[3] === z) latest[3] = b;
        else {
          const slab: Rect = [left, z, a, b];
          slabs.push(slab);
          columns.set(key, slab);
        }
        runStart = null;
      }
      if (!row[i - 1]) walls.push([[x, z], [x, b]]);
      if (!row[i + 1]) walls.push([[a, z], [a, b]]);
      if (!filled[j - 1]?.[i]) walls.push([[x, z], [a, z]]);
      if (!filled[j + 1]?.[i]) walls.push([[x, b], [a, b]]);
    }
  }
  return { slabs, walls };
}
export function spanInRect(a: Point, b: Point, r: Rect): Point | null {
  let first = 0, last = 1;
  for (const i of [0, 1]) {
    const d = b[i] - a[i];
    if (Math.abs(d) < eps) {
      if (a[i] < r[i] || a[i] > r[i + 2]) return null;
      continue;
    }
    const lo = (r[i] - a[i]) / d, hi = (r[i + 2] - a[i]) / d;
    first = Math.max(first, Math.min(lo, hi));
    last = Math.min(last, Math.max(lo, hi));
  }
  return last > first + eps ? [first, last] : null;
}


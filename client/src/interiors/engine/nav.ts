import { cellAt, cellCenter, passable, type Layout } from "./layout.ts";

export const PLAYER_RADIUS = 0.2;

/** 圆形角色与格子障碍的滑动碰撞：分轴移动，撞墙时沿墙滑动。 */
export function slide(l: Layout, x: number, z: number, dx: number, dz: number): [number, number] {
  const nx = blocked(l, x, z, x + dx, z) ? x : x + dx;
  const nz = blocked(l, x, z, nx, z + dz) ? z : z + dz;
  return [nx, nz];
}

function blocked(l: Layout, fx: number, fz: number, x: number, z: number): boolean {
  const from = cellAt(l, fx, fz);
  const r = PLAYER_RADIUS;
  for (const [ox, oz] of [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r], [r * 0.7, r * 0.7], [-r * 0.7, r * 0.7], [r * 0.7, -r * 0.7], [-r * 0.7, -r * 0.7]]) {
    const i = cellAt(l, x + ox, z + oz);
    if (i === from) continue;
    if (i < 0 || !passable(l, from < 0 ? i : from, i)) return true;
  }
  return false;
}

/** 8 邻接 A* 寻路，返回格中心路径（局部米坐标），并做视线拉直。 */
export function findPath(l: Layout, from: [number, number], to: [number, number]): Array<[number, number]> | null {
  const start = cellAt(l, ...from), goal = cellAt(l, ...to);
  if (start < 0 || goal < 0 || l.solid[goal]) return null;
  const n = l.cols * l.rows;
  const g = new Float32Array(n).fill(Infinity), came = new Int32Array(n).fill(-1);
  const open: number[] = [start];
  const f = new Float32Array(n).fill(Infinity);
  const h = (i: number) => Math.hypot((i % l.cols) - (goal % l.cols), Math.floor(i / l.cols) - Math.floor(goal / l.cols));
  g[start] = 0;
  f[start] = h(start);
  const closed = new Uint8Array(n);
  while (open.length) {
    let best = 0;
    for (let k = 1; k < open.length; k++) if (f[open[k]] < f[open[best]]) best = k;
    const cur = open.splice(best, 1)[0];
    if (cur === goal) break;
    closed[cur] = 1;
    const cc = cur % l.cols, cr = Math.floor(cur / l.cols);
    for (let dr = -1; dr <= 1; dr++)
      for (let dc = -1; dc <= 1; dc++) {
        if (!dr && !dc) continue;
        const c = cc + dc, r = cr + dr;
        if (c < 0 || r < 0 || c >= l.cols || r >= l.rows) continue;
        const next = r * l.cols + c;
        if (closed[next] || !passable(l, cur, next)) continue;
        // 斜走不能切墙角
        if (dr && dc && (!passable(l, cur, cr * l.cols + c) || !passable(l, cur, r * l.cols + cc))) continue;
        const cost = g[cur] + (dr && dc ? Math.SQRT2 : 1);
        if (cost < g[next]) {
          g[next] = cost;
          f[next] = cost + h(next);
          came[next] = cur;
          if (!open.includes(next)) open.push(next);
        }
      }
  }
  if (start !== goal && came[goal] < 0) return null;
  const cells: number[] = [];
  for (let i = goal; i >= 0 && i !== start; i = came[i]) cells.push(i);
  cells.reverse();
  const points = cells.map((i) => cellCenter(l, i));
  if (points.length) points[points.length - 1] = to;
  // 视线拉直：能直接走到的中间点删掉。
  const out: Array<[number, number]> = [];
  let anchor = from;
  for (let k = 0; k < points.length; k++) {
    const next = points[k + 1];
    if (next && clearLine(l, anchor, next)) continue;
    out.push(points[k]);
    anchor = points[k];
  }
  return out;
}

export function clearLine(l: Layout, a: [number, number], b: [number, number]): boolean {
  const steps = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / (l.tile * 0.25));
  let prev = cellAt(l, ...a);
  for (let s = 1; s <= steps; s++) {
    const t = s / steps;
    const x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t;
    for (const [ox, oz] of [[PLAYER_RADIUS, 0], [-PLAYER_RADIUS, 0], [0, PLAYER_RADIUS], [0, -PLAYER_RADIUS]]) {
      const i = cellAt(l, x + ox, z + oz);
      if (i < 0 || (i !== prev && !passable(l, prev, i))) return false;
    }
    prev = cellAt(l, x, z);
  }
  return true;
}

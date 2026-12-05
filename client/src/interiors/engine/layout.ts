import { DEFAULT_LEGEND, MAX_STEP, STEP_HEIGHT, type CellSpec, type InteriorDef, type PropPlacement } from "./schema.ts";
import { PROP_FOOTPRINTS } from "./footprints.ts";

/** 解析后的网格。纯数据，不依赖 three，可在 Node 测试中使用。 */
export interface Layout {
  cols: number;
  rows: number;
  tile: number;
  wallHeight: number;
  cells: CellSpec[];
  /** 每格地面高度（米）。 */
  height: Float32Array;
  /** 每格是否被墙或道具占据。 */
  solid: Uint8Array;
  /** 网格默认地面材质。 */
  floorOf: (i: number) => string;
  exits: Array<{ index: number; exit: string; label: string }>;
}

export const DIRS = [
  [0, -1], // N
  [1, 0], // E
  [0, 1], // S
  [-1, 0], // W
] as const;

export function isWallLike(c: CellSpec | undefined): boolean {
  return !c || c.type === "wall" || c.type === "window" || c.type === "void" || c.type === "glass";
}

export function parseLayout(def: InteriorDef): Layout {
  const tile = def.tile ?? 0.5;
  const rows = def.grid.length;
  const cols = def.grid[0]?.length ?? 0;
  const legend = { ...DEFAULT_LEGEND, ...def.legend };
  const cells: CellSpec[] = [];
  def.grid.forEach((line, r) => {
    if (line.length !== cols) throw new Error(`grid 第 ${r} 行长度 ${line.length}，应为 ${cols}`);
    for (const ch of line) {
      const spec = legend[ch];
      if (!spec) throw new Error(`grid 第 ${r} 行出现未定义字符 "${ch}"`);
      cells.push(spec);
    }
  });
  const height = new Float32Array(rows * cols);
  if (def.heights) {
    if (def.heights.length !== rows) throw new Error("heights 行数必须与 grid 相同");
    def.heights.forEach((line, r) => {
      if (line.length !== cols) throw new Error(`heights 第 ${r} 行长度不对`);
      for (let c = 0; c < cols; c++) {
        const d = line[c] === "." ? 0 : Number(line[c]);
        if (!Number.isInteger(d)) throw new Error(`heights 第 ${r} 行出现非数字 "${line[c]}"`);
        height[r * cols + c] = d * STEP_HEIGHT;
      }
    });
  }
  const solid = new Uint8Array(rows * cols);
  cells.forEach((c, i) => {
    if (c.type !== "floor" && c.type !== "door") solid[i] = 1;
  });
  for (const p of def.props ?? []) markProp(p, solid, cols, rows);
  const exits = cells.flatMap((c, index) => (c.exit ? [{ index, exit: c.exit, label: c.label ?? "离开" }] : []));
  // 默认地面材质：取最常见的相邻地面材质，门洞沿用它。
  const floorOf = (i: number) => cells[i].floor ?? "terrazzo";
  return { cols, rows, tile, wallHeight: def.wallHeight ?? 3.2, cells, height, solid, floorOf, exits };
}

/** 道具占据的格子：与道具在两个方向上的重叠都至少 MIN_OVERLAP 格才算占据，避免把过道堵死。 */
const MIN_OVERLAP = 0.35;
export function propCells(p: PropPlacement, cols: number, rows: number, tile = 0.5): number[] {
  const fp = PROP_FOOTPRINTS[p.kind];
  if (!fp) throw new Error(`未知道具 ${p.kind}`);
  const [w, d] = fp.size(p);
  const quarter = ((p.rot ?? 0) / 90) % 2 === 1;
  const sx = (quarter ? d : w) / tile, sz = (quarter ? w : d) / tile;
  const [cx, cz] = p.at;
  const overlap = (cell: number, center: number, size: number) =>
    Math.min(cell + 0.5, center + size / 2) - Math.max(cell - 0.5, center - size / 2);
  const need = (size: number) => Math.min(MIN_OVERLAP, size * 0.5);
  const out: number[] = [];
  for (let r = Math.floor(cz - sz / 2); r <= Math.ceil(cz + sz / 2); r++)
    for (let c = Math.floor(cx - sx / 2); c <= Math.ceil(cx + sx / 2); c++)
      if (r >= 0 && c >= 0 && r < rows && c < cols && overlap(c, cx, sx) >= need(sx) && overlap(r, cz, sz) >= need(sz))
        out.push(r * cols + c);
  return out;
}

function markProp(p: PropPlacement, solid: Uint8Array, cols: number, rows: number) {
  if (!PROP_FOOTPRINTS[p.kind]?.solid(p)) return;
  for (const i of propCells(p, cols, rows)) solid[i] = 1;
}

/** 局部坐标（米）→ 格索引；越界返回 -1。 */
export function cellAt(l: Layout, x: number, z: number): number {
  const c = Math.floor(x / l.tile + 0.5), r = Math.floor(z / l.tile + 0.5);
  return c < 0 || r < 0 || c >= l.cols || r >= l.rows ? -1 : r * l.cols + c;
}

export function cellCenter(l: Layout, i: number): [number, number] {
  return [(i % l.cols) * l.tile, Math.floor(i / l.cols) * l.tile];
}

export function floorHeight(l: Layout, x: number, z: number): number {
  const i = cellAt(l, x, z);
  return i < 0 ? 0 : l.height[i];
}

/** 能否从 a 格走到 b 格：b 不是障碍且台阶不高于 MAX_STEP。 */
export function passable(l: Layout, from: number, to: number): boolean {
  return to >= 0 && !l.solid[to] && Math.abs(l.height[to] - l.height[from]) <= MAX_STEP;
}

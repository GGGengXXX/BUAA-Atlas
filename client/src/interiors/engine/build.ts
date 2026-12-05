import * as T from "three";
import { DIRS, isWallLike, type Layout } from "./layout.ts";
import { CEILING, FRAME, GLASS, PX, WALLS, floorPixel } from "./materials.ts";
import { buildProp } from "./props.ts";
import type { CellSpec, InteriorDef, WallKind } from "./schema.ts";
import { VoxelBuilder } from "./voxels.ts";

/**
 * 室内几何（本地坐标，原点为第 0 行第 0 列格中心）。调用方负责放到世界坐标。
 * 不透明部分全部合并进少数几个网格，玻璃单独用半透明材质，室外能透过窗户看到室内。
 * 室内使用不受日照影响的 MeshBasicMaterial：颜色里已烘焙面明暗，相当于室内开着灯。
 */
export interface BuiltInterior {
  group: T.Group;
  stats: { triangles: number; meshes: number };
  dispose(): void;
}

export function buildInterior(def: InteriorDef, l: Layout): BuiltInterior {
  const solid = new T.MeshBasicMaterial({ vertexColors: true });
  const glass = new T.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.3, depthWrite: false });
  const group = new T.Group();
  const meshes: T.Mesh[] = [];
  const add = (b: VoxelBuilder, material: T.Material = solid) => {
    if (b.empty) return;
    const m = b.mesh(material);
    meshes.push(m);
    group.add(m);
  };
  const { cols, rows, tile } = l;
  const H = l.wallHeight;
  const at = (c: number, r: number): CellSpec | undefined =>
    c < 0 || r < 0 || c >= cols || r >= rows ? undefined : l.cells[r * cols + c];
  const walkable = (c: CellSpec | undefined) => !!c && (c.type === "floor" || c.type === "door");

  // ---- 地面：每格 PX×PX 个像素，按行合并同色像素 ----
  const floorKind = (c: number, r: number): string => {
    const cell = at(c, r)!;
    if (cell.floor) return cell.floor;
    for (const [dx, dz] of DIRS) {
      const n = at(c + dx, r + dz);
      if (n?.type === "floor" && n.floor) return n.floor;
    }
    return "terrazzo";
  };
  const floor = new VoxelBuilder();
  const px = tile / PX;
  const color = new T.Color();
  for (let gz = 0; gz < rows * PX; gz++) {
    let run: { x0: number; hex: number; y: number } | null = null;
    const flush = (gx: number) => {
      if (!run) return;
      const z0 = gz * px - tile / 2;
      floor.flat(run.x0 * px - tile / 2, z0, gx * px - tile / 2, z0 + px, run.y, run.hex);
      run = null;
    };
    for (let gx = 0; gx < cols * PX; gx++) {
      const c = Math.floor(gx / PX), r = Math.floor(gz / PX), cell = at(c, r);
      if (!walkable(cell)) {
        flush(gx);
        continue;
      }
      color.copy(floorPixel(floorKind(c, r), gx, gz));
      // 贴墙一圈压暗（假 AO），窗前提亮（阳光）。
      const sx = gx % PX, sz = gz % PX;
      for (const [k, [dx, dz]] of DIRS.entries()) {
        const n = at(c + dx, r + dz);
        const d = k === 0 ? sz : k === 1 ? PX - 1 - sx : k === 2 ? PX - 1 - sz : sx;
        if (isWallLike(n) && n?.type !== "void" && d < 2) color.multiplyScalar(d === 0 ? 0.8 : 0.9);
        if (n?.type === "window") color.multiplyScalar(1.06);
      }
      const hex = color.getHex(), y = l.height[r * cols + c] + 0.002;
      if (run && run.hex === hex && run.y === y) continue;
      flush(gx);
      run = { x0: gx, hex, y };
    }
    flush(cols * PX);
  }
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      const h = l.height[r * cols + c];
      if (h > 0 && walkable(at(c, r))) floor.box(c * tile, 0, r * tile, tile, h, tile, "#8b8377", 0b011110);
    }
  add(floor);

  // ---- 墙、窗、柱、门框 ----
  const walls = new VoxelBuilder(), panes = new VoxelBuilder();
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      const cell = at(c, r)!;
      if (cell.type === "floor" || cell.type === "void") continue;
      const x = c * tile, z = r * tile;
      const kind: WallKind = cell.wall ?? "plaster-green";
      const thin = DIRS.some(([dx, dz]) => walkable(at(c + dx, r + dz)) && walkable(at(c - dx, r - dz)))
        ? (cell.type === "window" ? 0.3 : 0.2) : 1;
      if (cell.type === "pillar") wallStack(walls, x, z, tile * 0.95, tile * 0.95, H, cell.wall ?? "plaster-white");
      else if (cell.type === "wall") wallStack(walls, x, z, tile, tile, H, kind);
      else if (cell.type === "window") {
        const sill = 0.9, head = 2.5;
        wallStack(walls, x, z, tile, tile, sill, kind);
        walls.box(x, sill, z, tile, 0.05, tile, "#e4e1d8");
        walls.box(x, head, z, tile, H - head, tile, WALLS[kind].upper);
        // 窗框：竖梃 + 横档；玻璃半透明
        const across = DIRS.findIndex(([dx, dz]) => !isWallLike(at(c + dx, r + dz)) || at(c + dx, r + dz)?.type === "void");
        const alongX = across === 0 || across === 2 || across < 0;
        const fw = alongX ? 0.04 : tile * 0.2, fd = alongX ? tile * 0.2 : 0.04;
        walls.box(x - (alongX ? tile / 2 - 0.02 : 0), sill + 0.05, z - (alongX ? 0 : tile / 2 - 0.02), fw, head - sill - 0.05, fd, FRAME);
        walls.box(x, 1.65, z, alongX ? tile : tile * 0.2, 0.04, alongX ? tile * 0.2 : tile, FRAME);
        panes.box(x, sill + 0.05, z, alongX ? tile : 0.02, head - sill - 0.05, alongX ? 0.02 : tile, GLASS);
      } else if (cell.type === "glass") {
        walls.box(x, 0, z, tile, 0.1, tile * thin, "#5d666c").box(x, 2.4, z, tile, H - 2.4, tile * thin, "#5d666c");
        panes.box(x, 0.1, z, tile, 2.3, 0.02, "#bcdde6");
      } else if (cell.type === "door") {
        walls.box(x, 2.2, z, tile, H - 2.2, tile, WALLS[kind].upper);
      }
    }
  add(walls);
  add(panes, glass);

  // ---- 吊顶与灯盘：从室外透过窗户、在室内抬头都能看到 ----
  const ceiling = new VoxelBuilder();
  for (let r = 0; r < rows; r++) {
    let start = -1;
    for (let c = 0; c <= cols; c++) {
      const inside = c < cols && at(c, r)!.type !== "void";
      if (inside && start < 0) start = c;
      if (!inside && start >= 0) {
        const x0 = (start - 0.5) * tile, x1 = (c - 0.5) * tile;
        ceiling.box((x0 + x1) / 2, H, r * tile, x1 - x0, 0.02, tile, CEILING, 32);
        start = -1;
      }
    }
  }
  for (let r = 3; r < rows - 2; r += 6)
    for (let c = 3; c < cols - 2; c += 6)
      if (walkable(at(c, r))) ceiling.box(c * tile, H - 0.03, r * tile, 1.2, 0.03, 0.3, "#fffdf0", 32);
  add(ceiling);

  // ---- 道具 ----
  const props = new VoxelBuilder();
  for (const p of def.props ?? []) {
    const [cx, cz] = p.at;
    const y = l.height[Math.round(cz) * cols + Math.round(cx)] ?? 0;
    buildProp(props, p, cx * tile, y, cz * tile);
  }
  add(props);

  return {
    group,
    stats: { triangles: meshes.reduce((s, m) => s + m.geometry.attributes.position.count / 3, 0), meshes: meshes.length },
    dispose() {
      for (const m of meshes) m.geometry.dispose();
      solid.dispose();
      glass.dispose();
    },
  };
}

/** 一格墙：踢脚线、墙裙、腰线、上部墙面。 */
function wallStack(b: VoxelBuilder, x: number, z: number, w: number, d: number, h: number, kind: WallKind) {
  const p = WALLS[kind];
  const layers: Array<[number, number, string]> = [
    [0, 0.12, p.skirting],
    [0.12, p.dado, p.lower],
    [p.dado, p.dado + 0.05, p.stripe],
    [p.dado + 0.05, Infinity, p.upper],
  ];
  for (const [y0, y1, col] of layers) {
    const top = Math.min(y1, h);
    if (top > y0) b.box(x, y0, z, w, top - y0, d, col, top === h ? 0b011111 : 0b011110);
  }
}

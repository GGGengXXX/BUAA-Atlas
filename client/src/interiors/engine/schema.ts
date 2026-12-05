/**
 * 室内场景的数据格式。一个室内 = 一张 ASCII 网格 + 道具清单 + 出入口。
 *
 * 坐标约定（与校园一致）：网格第 0 行在最北，列向东增加。
 * 局部坐标 x = 列 × tile（向东，米），z = 行 × tile（向南，米）。
 * 道具 rot：使用者面朝的方向，0 = 北，90 = 东，180 = 南，270 = 西。
 * 室内与校园在同一个三维空间：网格按 meta.entrance 自动放进所在建筑，人可以直接从门走进去，
 * 室外的人也能透过窗户看到室内。
 */

/** 地面材质，见 materials.ts。 */
export type FloorKind =
  | "terrazzo" | "terrazzo-dark" | "wood" | "tile" | "tile-warm" | "carpet-blue" | "carpet-red"
  | "concrete" | "mat" | "rubber" | "marble";

/** 墙面配色。 */
export type WallKind = "plaster-green" | "plaster-blue" | "plaster-cream" | "plaster-white" | "wood-panel" | "glass" | "brick";

export interface CellSpec {
  /** 墙、窗、柱、门、地面或空白（建筑外，不渲染也不可走）。 */
  type: "wall" | "window" | "pillar" | "door" | "floor" | "void" | "glass";
  floor?: FloorKind;
  wall?: WallKind;
  /** 出口：目前只有 `campus`（这格是通往室外的门洞，必须位于网格外边）。 */
  exit?: string;
  /** 出口提示文字。 */
  label?: string;
}

export interface PropPlacement {
  /** 道具种类，见 props.ts 的 PROPS。 */
  kind: string;
  /** 道具中心所在的格坐标 [列, 行]，可以是小数。 */
  at: [number, number];
  /** 使用者面朝方向（度），只支持 0/90/180/270。 */
  rot?: 0 | 90 | 180 | 270;
  /** 道具参数，例如 { w: 3 } 表示 3 米长的书架。 */
  [param: string]: unknown;
}

export interface Spawn {
  at: [number, number];
  /** 人物朝向（度），0 = 北。 */
  facing: number;
}

export interface InteriorDef {
  /** 每格边长（米），默认 0.5。 */
  tile?: number;
  /** 墙高（米），默认 3.2。 */
  wallHeight?: number;
  /** 室内网格。所有行必须等长。 */
  grid: string[];
  /** 字符 → 格子定义。会与 DEFAULT_LEGEND 合并。 */
  legend?: Record<string, CellSpec>;
  /** 可选的地面高度层，每个字符是 0-9 的台阶数（× 0.15 米），`.` 表示 0。 */
  heights?: string[];
  props?: PropPlacement[];
  /** 具名出生点；`entrance` 是从室外进入时的默认位置。 */
  spawns: Record<string, Spawn> & { entrance: Spawn };
}

export interface InteriorMeta {
  /** 与目录名一致，kebab-case。 */
  id: string;
  name: string;
  /** 所在建筑（geography.js 的建筑 id）。引擎会在这栋楼的外墙上为门窗开洞。 */
  building: string;
  /**
   * 室外门：门在外墙上的位置（校园坐标）与朝外方向（度，0 = 南，90 = 东，与 entrances.js 一致）。
   * 室内网格按这扇门自动对位旋转，网格里的 `D` 格就落在这里。
   */
  entrance: { point: [number, number]; outward: number };
  /** 是否经过实地/照片核对；未核对的布局请保持 false。 */
  verified: boolean;
  /** 布局依据：照片、平面图、新闻报道等链接或说明。 */
  sources: string[];
  /** 维护者 GitHub 用户名，方便并行开发时找人。 */
  owners?: string[];
}

export const STEP_HEIGHT = 0.15;
export const MAX_STEP = 0.35;

export const DEFAULT_LEGEND: Record<string, CellSpec> = {
  "#": { type: "wall" },
  "=": { type: "window" },
  "o": { type: "pillar" },
  "|": { type: "glass" },
  " ": { type: "void" },
  ".": { type: "floor" },
  "d": { type: "door" },
  "D": { type: "door", exit: "campus", label: "出门" },
};

export function defineInterior(def: InteriorDef): InteriorDef {
  return def;
}
export function defineMeta(meta: InteriorMeta): InteriorMeta {
  return meta;
}

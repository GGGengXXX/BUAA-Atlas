import * as T from "three";
import type { FloorKind, WallKind } from "./schema.ts";

/** 每格地面切成 PX × PX 个“像素”，再由 pattern 决定颜色。 */
export const PX = 8;
/** 图案按 4 像素/格设计，S 把它换算到当前精度。 */
const S = PX / 4;

/** 稳定的整数哈希噪声，0..1。 */
export function hash(x: number, y: number, seed = 0): number {
  let h = (x * 374761393 + y * 668265263 + seed * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

const c = (hex: string) => new T.Color(hex);
const out = new T.Color();

/** 地面图案：gx/gz 是全局像素坐标。返回颜色（复用同一个对象，调用方需立刻使用）。 */
export function floorPixel(kind: FloorKind | string, gx: number, gz: number): T.Color {
  const n = hash(gx, gz);
  const line = (v: number, every: number) => v % Math.round(every * S) === 0;
  switch (kind) {
    case "terrazzo": // 老楼的水磨石：米灰底、碎石点、每米一道铜条
      if (line(gx, 8) || line(gz, 8)) return out.set("#b49a66");
      return out.set(n > 0.94 ? "#8f8a80" : n > 0.87 ? "#e2ddd1" : n > 0.5 ? "#cbc5b7" : "#c7c1b3");
    case "terrazzo-dark":
      if (line(gx, 8) || line(gz, 8)) return out.set("#9c8558");
      return out.set(n > 0.92 ? "#6e6a63" : n > 0.84 ? "#b9b3a6" : n > 0.5 ? "#9d978b" : "#99938a");
    case "wood": { // 错缝地板：板宽 0.25 米
      const w = Math.round(2 * S), row = Math.floor(gz / w), seam = (gx + row * 5 * S) % Math.round(12 * S) === 0;
      if (gz % w === 0) return out.set("#8e6040");
      return out.set(seam ? "#7c5132" : row % 2 ? (n > 0.8 ? "#b5814f" : "#b07c4f") : n > 0.8 ? "#ab774b" : "#a77349");
    }
    case "tile": // 600 灰白地砖
      if (line(gx, 5) || line(gz, 5)) return out.set("#b3b2aa");
      return out.set(n > 0.96 ? "#cfcec6" : "#dddcd4");
    case "tile-warm":
      if (line(gx, 5) || line(gz, 5)) return out.set("#b8a28a");
      return out.set(n > 0.96 ? "#d6c6b0" : "#e3d5c1");
    case "marble":
      if (line(gx, 8) || line(gz, 8)) return out.set("#cdc8be");
      return out.set(n > 0.92 ? "#d8d3ca" : (Math.floor(gx / (8 * S)) + Math.floor(gz / (8 * S))) % 2 ? "#ece8e0" : "#e4dfd5");
    case "carpet-blue":
      return out.set(n > 0.8 ? "#56677d" : n > 0.2 ? "#5f7189" : "#6c7e96");
    case "carpet-red":
      return out.set(n > 0.8 ? "#8a4a46" : n > 0.2 ? "#97534d" : "#a35d55");
    case "concrete":
      return out.set(n > 0.85 ? "#8d8d87" : "#a19f98");
    case "rubber":
      return out.set(n > 0.85 ? "#3f6a57" : "#4a7a63");
    case "mat":
      return out.set(Math.floor(gz / S) % 2 ? "#4a4744" : "#5a5652");
    default:
      return out.set("#ff00ff");
  }
}

export interface WallPalette {
  skirting: string;
  lower: string;
  stripe: string;
  upper: string;
  cap: string;
  /** 墙裙高度（米）。 */
  dado: number;
}

/** 墙面配色。国内老教学楼最典型的是“绿墙裙 + 白墙”。 */
export const WALLS: Record<WallKind, WallPalette> = {
  "plaster-green": { skirting: "#3e4f47", lower: "#7fa595", stripe: "#56786a", upper: "#ece8dc", cap: "#3b3d40", dado: 1.2 },
  "plaster-blue": { skirting: "#3e4752", lower: "#8aa3bb", stripe: "#617b94", upper: "#eceae3", cap: "#3b3d40", dado: 1.2 },
  "plaster-cream": { skirting: "#6b5b49", lower: "#d9c9a8", stripe: "#b9a684", upper: "#f0e9da", cap: "#3b3d40", dado: 1.0 },
  "plaster-white": { skirting: "#6d6d6a", lower: "#e6e4dd", stripe: "#d2d0c8", upper: "#efede7", cap: "#3b3d40", dado: 0.15 },
  "wood-panel": { skirting: "#4a3423", lower: "#9b6d45", stripe: "#7a5232", upper: "#e9e1d0", cap: "#3b3d40", dado: 2.1 },
  glass: { skirting: "#4b5459", lower: "#9fc3cf", stripe: "#6d8792", upper: "#a9cdd8", cap: "#3b3d40", dado: 0.1 },
  brick: { skirting: "#5a3a2e", lower: "#a5583f", stripe: "#8c4733", upper: "#b8664a", cap: "#3b3d40", dado: 3.5 },
};

export const GLASS = c("#a8d0e0");
export const CEILING = c("#ecebe6");
export const FRAME = c("#f2f0ea");

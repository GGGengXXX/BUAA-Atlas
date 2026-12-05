/**
 * 画质档位。URL `?quality=low|medium|high` 或 localStorage `atlas.quality` 可覆盖自动判断。
 * 渲染模块只读这里的数值，不要自己判断设备。
 */
export type QualityLevel = "low" | "medium" | "high";

export interface QualityPreset {
  level: QualityLevel;
  /** 室外渲染的最大像素比。 */
  pixelRatio: number;
  antialias: boolean;
  shadows: boolean;
  shadowMapSize: number;
  /** 室外细节按屏幕尺寸剔除的阈值（物体半径 / 距离）。越大剔除越多。 */
  detailCull: number;
}

const presets: Record<QualityLevel, QualityPreset> = {
  low: { level: "low", pixelRatio: 1, antialias: false, shadows: false, shadowMapSize: 1024, detailCull: 0.012 },
  medium: { level: "medium", pixelRatio: 1.5, antialias: true, shadows: true, shadowMapSize: 2048, detailCull: 0.006 },
  high: { level: "high", pixelRatio: 1.8, antialias: true, shadows: true, shadowMapSize: 2048, detailCull: 0.003 },
};

function detect(): QualityLevel {
  if (typeof navigator === "undefined") return "high";
  const nav = navigator as Navigator & { deviceMemory?: number };
  const touch = typeof matchMedia === "function" && matchMedia("(pointer: coarse)").matches;
  if ((nav.deviceMemory ?? 8) <= 3 || (nav.hardwareConcurrency ?? 8) <= 4) return "low";
  return touch ? "medium" : "high";
}

function requested(): QualityLevel | null {
  if (typeof location === "undefined") return null;
  const value = new URLSearchParams(location.search).get("quality") ??
    (typeof localStorage !== "undefined" ? localStorage.getItem("atlas.quality") : null);
  return value === "low" || value === "medium" || value === "high" ? value : null;
}

export const quality: QualityPreset = presets[requested() ?? detect()];

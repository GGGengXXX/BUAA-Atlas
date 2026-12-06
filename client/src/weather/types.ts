/**
 * 天气系统的核心类型、北京校区坐标、WMO 天气码映射、北京太阳高度计算，
 * 以及 8 种天气 × 3 种昼夜时段（白昼/晨昏/夜晚）的完整配色与外景参数。
 */

export type WeatherId =
  | "clear"
  | "cloudy"
  | "overcast"
  | "fog"
  | "rain"
  | "storm"
  | "snow"
  | "dust";

export type TimeOfDay = "day" | "dusk" | "night";
export type TimeOfDayMode = "auto" | TimeOfDay;
export type WeatherMode = "live" | WeatherId;

export interface CampusGeo {
  id: "xueyuan" | "shahe";
  district: string;
  label: string;
  latitude: number;
  longitude: number;
}

/** 北航两校区真实经纬度（用于请求北京海淀 / 昌平实时气象）。 */
export const CAMPUS_GEO: Record<"xueyuan" | "shahe", CampusGeo> = {
  xueyuan: {
    id: "xueyuan",
    district: "北京 · 海淀",
    label: "学院路校区",
    latitude: 39.9818,
    longitude: 116.3474,
  },
  shahe: {
    id: "shahe",
    district: "北京 · 昌平",
    label: "沙河校区",
    latitude: 40.1558,
    longitude: 116.2715,
  },
};

export interface WeatherMeta {
  id: WeatherId;
  label: string;
  shortLabel: string;
  summary: string;
}

export const WEATHER_LIST: readonly WeatherMeta[] = [
  { id: "clear", label: "晴朗", shortLabel: "晴", summary: "北京蓝天，光照清透、影调明快" },
  { id: "cloudy", label: "多云", shortLabel: "多云", summary: "高积云游移，日光柔和通透" },
  { id: "overcast", label: "阴天", shortLabel: "阴", summary: "厚重灰白云幕，冷调散射光" },
  { id: "fog", label: "雾霾", shortLabel: "雾霾", summary: "乳白轻雾笼罩，远景渐隐入岚" },
  { id: "rain", label: "小雨", shortLabel: "雨", summary: "细雨斜织，路面湿润泛出积水反光" },
  { id: "storm", label: "雷阵雨", shortLabel: "雷雨", summary: "乌云压顶、疾雨电闪，路灯提前点亮" },
  { id: "snow", label: "飘雪", shortLabel: "雪", summary: "雪花纷扬，屋顶檐口、树冠与路边积雪" },
  { id: "dust", label: "沙尘", shortLabel: "沙尘", summary: "赭黄浮尘漫卷，暖沙霾笼罩校园" },
];

export const WEATHER_BY_ID: Record<WeatherId, WeatherMeta> = Object.fromEntries(
  WEATHER_LIST.map((item) => [item.id, item]),
) as Record<WeatherId, WeatherMeta>;

export interface BeijingWeatherReading {
  /** 气象数据对应的原始或归类天气。 */
  weather: WeatherId;
  /** 中文原始天气现象描述（例如“晴朗”“小雪”“中雨”“重度雾霾”）。 */
  description: string;
  /** 气温（°C）。 */
  temperature: number;
  /** 体感温度（°C）。 */
  apparentTemperature: number;
  /** 相对湿度（%）。 */
  humidity: number;
  /** 10 米风速（km/h）。 */
  windSpeed: number;
  /** 风向（气象来向，0=北、90=东、180=南、270=西）。 */
  windDirection: number;
  /** 云量（0..100%）。 */
  cloudCover: number;
  /** 能见度（米），可选。 */
  visibility: number | null;
  /** 降水量（mm）。 */
  precipitation: number;
  /** 降雪量（cm）。 */
  snowfall: number;
  /** 空气 PM2.5（μg/m³），可选。 */
  pm25: number | null;
  /** 空气沙尘浓度（μg/m³），可选。 */
  dustConcentration: number | null;
  /** WMO 天气解释码。 */
  wmoCode: number;
  /** API 返回的昼夜标志。 */
  isDay: boolean;
  /** 观测时间（ISO 字符串或北京时刻）。 */
  observedAt: string;
  /** 拉取时间戳（ms）。 */
  fetchedAt: number;
  /** 数据来源状态。 */
  source: "live" | "cache" | "fallback";
  /** 所在区县标签。 */
  district: string;
}

/** 渲染器实际消费的连续视觉目标参数（各天气可平滑插值）。 */
export interface WeatherVisualSpec {
  /** 天空渐变色（天顶 / 中空 / 地平线 / 地平线下）。 */
  skyTop: string;
  skyMid: string;
  skyHorizon: string;
  skyBottom: string;
  /** 平面鸟瞰背景色。 */
  mapSky: string;
  /** 雾色与雾浓度（步行地面 / 等轴测 / 高空飞行）。 */
  fogColor: string;
  fogDensity: number;
  fogIsoDensity: number;
  fogFlightDensity: number;
  /** 太阳/月亮主光颜色与强度。 */
  sunColor: string;
  sunIntensity: number;
  /** 半球光天光色、地面反射色与强度。 */
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
  /** 渲染器曝光补偿。 */
  exposure: number;
  /** 云层覆盖度 (0..1)、明度与冷暖底色。 */
  cloudCover: number;
  cloudColor: string;
  cloudShadowColor: string;
  /** 日轮 / 月轮强度与色温，星光可见度。 */
  celestialColor: string;
  celestialGlow: number;
  starOpacity: number;
  /** 室外全局色彩氛围：色调乘数与饱和度系数。 */
  surfaceTint: [number, number, number];
  surfaceSaturation: number;
  /** 室外物理特效权重（均在 0..1）。 */
  snowAmount: number;
  wetness: number;
  dustAmount: number;
  /** 夜景 / 暗天暖色窗光与路灯光晕强度 (0..1)。 */
  nightGlow: number;
  /** 降水与风场参数。 */
  rainIntensity: number;
  snowIntensity: number;
  dustParticleIntensity: number;
  mistIntensity: number;
  lightningRate: number;
  windStrength: number;
}

export interface WeatherControllerState {
  mode: WeatherMode;
  weather: WeatherId;
  timeMode: TimeOfDayMode;
  timeOfDay: TimeOfDay;
  /** 北京当前太阳高度角（弧度），用于真实太阳方位。 */
  solarElevation: number;
  /** 北京当前太阳方位角（弧度，0=北，顺时针向东）。 */
  solarAzimuth: number;
  beijingTimeLabel: string;
  live: BeijingWeatherReading | null;
  loading: boolean;
  error: string | null;
}

/**
 * 8 种天气的“白昼基准”视觉与配色方案。
 * 每种天气都有显著区分的天空、光照、雾效、建筑与植被色彩倾向以及地表物理效果。
 */
export const WEATHER_DAY_PRESETS: Record<WeatherId, WeatherVisualSpec> = {
  clear: {
    skyTop: "#2b73d6",
    skyMid: "#6cb1ee",
    skyHorizon: "#cbe3fa",
    skyBottom: "#849ba3",
    mapSky: "#d4e5f5",
    fogColor: "#c6dff5",
    fogDensity: 0.00072,
    fogIsoDensity: 0.00032,
    fogFlightDensity: 0.00028,
    sunColor: "#fff1d4",
    sunIntensity: 2.65,
    hemiSky: "#b6d8ff",
    hemiGround: "#7b91a6",
    hemiIntensity: 1.24,
    exposure: 1.04,
    cloudCover: 0.14,
    cloudColor: "#ffffff",
    cloudShadowColor: "#c8dbed",
    celestialColor: "#fff8e0",
    celestialGlow: 1.0,
    starOpacity: 0,
    surfaceTint: [1.02, 1.01, 0.98],
    surfaceSaturation: 1.06,
    snowAmount: 0,
    wetness: 0,
    dustAmount: 0,
    nightGlow: 0,
    rainIntensity: 0,
    snowIntensity: 0,
    dustParticleIntensity: 0,
    mistIntensity: 0,
    lightningRate: 0,
    windStrength: 0.22,
  },
  cloudy: {
    skyTop: "#497eb8",
    skyMid: "#8db2d6",
    skyHorizon: "#d6e2ee",
    skyBottom: "#8d9aa3",
    mapSky: "#d4dfe9",
    fogColor: "#cddae6",
    fogDensity: 0.00105,
    fogIsoDensity: 0.00046,
    fogFlightDensity: 0.00042,
    sunColor: "#fff3df",
    sunIntensity: 1.82,
    hemiSky: "#c5d9ef",
    hemiGround: "#84919a",
    hemiIntensity: 1.38,
    exposure: 1.01,
    cloudCover: 0.54,
    cloudColor: "#f7fafd",
    cloudShadowColor: "#9eb3c7",
    celestialColor: "#fff6dc",
    celestialGlow: 0.55,
    starOpacity: 0,
    surfaceTint: [0.98, 0.99, 1.01],
    surfaceSaturation: 0.95,
    snowAmount: 0,
    wetness: 0,
    dustAmount: 0,
    nightGlow: 0,
    rainIntensity: 0,
    snowIntensity: 0,
    dustParticleIntensity: 0,
    mistIntensity: 0,
    lightningRate: 0,
    windStrength: 0.35,
  },
  overcast: {
    skyTop: "#758391",
    skyMid: "#9faab5",
    skyHorizon: "#ced5dc",
    skyBottom: "#8f969c",
    mapSky: "#cfd6dc",
    fogColor: "#cbd2d9",
    fogDensity: 0.0019,
    fogIsoDensity: 0.00085,
    fogFlightDensity: 0.00075,
    sunColor: "#e6edf2",
    sunIntensity: 0.62,
    hemiSky: "#dce4ec",
    hemiGround: "#91979c",
    hemiIntensity: 1.62,
    exposure: 0.98,
    cloudCover: 0.88,
    cloudColor: "#d9e0e7",
    cloudShadowColor: "#7e8b98",
    celestialColor: "#e8eef5",
    celestialGlow: 0.14,
    starOpacity: 0,
    surfaceTint: [0.94, 0.96, 1.0],
    surfaceSaturation: 0.78,
    snowAmount: 0,
    wetness: 0.08,
    dustAmount: 0,
    nightGlow: 0.06,
    rainIntensity: 0,
    snowIntensity: 0,
    dustParticleIntensity: 0,
    mistIntensity: 0.12,
    lightningRate: 0,
    windStrength: 0.32,
  },
  fog: {
    skyTop: "#aeb6b2",
    skyMid: "#c8ceca",
    skyHorizon: "#dde1db",
    skyBottom: "#b3b7b0",
    mapSky: "#d7dbd4",
    fogColor: "#d6dad4",
    fogDensity: 0.0058,
    fogIsoDensity: 0.0024,
    fogFlightDensity: 0.0015,
    sunColor: "#f2ece0",
    sunIntensity: 0.42,
    hemiSky: "#e0e4de",
    hemiGround: "#a4a8a1",
    hemiIntensity: 1.56,
    exposure: 0.99,
    cloudCover: 0.76,
    cloudColor: "#e3e6e1",
    cloudShadowColor: "#b4bab4",
    celestialColor: "#f6efe2",
    celestialGlow: 0.18,
    starOpacity: 0,
    surfaceTint: [0.98, 0.99, 0.96],
    surfaceSaturation: 0.70,
    snowAmount: 0,
    wetness: 0.12,
    dustAmount: 0.08,
    nightGlow: 0.15,
    rainIntensity: 0,
    snowIntensity: 0,
    dustParticleIntensity: 0,
    mistIntensity: 0.92,
    lightningRate: 0,
    windStrength: 0.12,
  },
  rain: {
    skyTop: "#52677c",
    skyMid: "#7c90a3",
    skyHorizon: "#b0beca",
    skyBottom: "#73828e",
    mapSky: "#b2c0cc",
    fogColor: "#a8b7c4",
    fogDensity: 0.0026,
    fogIsoDensity: 0.00105,
    fogFlightDensity: 0.00095,
    sunColor: "#dce8f4",
    sunIntensity: 0.58,
    hemiSky: "#b8cde0",
    hemiGround: "#74838e",
    hemiIntensity: 1.48,
    exposure: 0.99,
    cloudCover: 0.88,
    cloudColor: "#bcc8d4",
    cloudShadowColor: "#5e7083",
    celestialColor: "#d4e2f0",
    celestialGlow: 0.06,
    starOpacity: 0,
    surfaceTint: [0.91, 0.96, 1.03],
    surfaceSaturation: 0.90,
    snowAmount: 0,
    wetness: 0.82,
    dustAmount: 0,
    nightGlow: 0.24,
    rainIntensity: 0.68,
    snowIntensity: 0,
    dustParticleIntensity: 0,
    mistIntensity: 0.30,
    lightningRate: 0,
    windStrength: 0.52,
  },
  storm: {
    skyTop: "#2b3b4f",
    skyMid: "#475970",
    skyHorizon: "#728496",
    skyBottom: "#465564",
    mapSky: "#6f7f91",
    fogColor: "#697b8c",
    fogDensity: 0.0038,
    fogIsoDensity: 0.0015,
    fogFlightDensity: 0.0012,
    sunColor: "#b4c9e0",
    sunIntensity: 0.42,
    hemiSky: "#8ca4bd",
    hemiGround: "#52606e",
    hemiIntensity: 1.32,
    exposure: 0.96,
    cloudCover: 0.96,
    cloudColor: "#7e8fa3",
    cloudShadowColor: "#2d3b4c",
    celestialColor: "#a8bed6",
    celestialGlow: 0,
    starOpacity: 0,
    surfaceTint: [0.86, 0.92, 1.04],
    surfaceSaturation: 0.85,
    snowAmount: 0,
    wetness: 1.0,
    dustAmount: 0,
    nightGlow: 0.68,
    rainIntensity: 1.0,
    snowIntensity: 0,
    dustParticleIntensity: 0,
    mistIntensity: 0.46,
    lightningRate: 1.0,
    windStrength: 0.92,
  },
  snow: {
    skyTop: "#7c94b0",
    skyMid: "#b2c3d6",
    skyHorizon: "#dfe7f0",
    skyBottom: "#c4d0dc",
    mapSky: "#dbe4ee",
    fogColor: "#dbe3ec",
    fogDensity: 0.0025,
    fogIsoDensity: 0.0010,
    fogFlightDensity: 0.00085,
    sunColor: "#f3f7ff",
    sunIntensity: 0.86,
    hemiSky: "#dce9f7",
    hemiGround: "#cdd9e5",
    hemiIntensity: 1.56,
    exposure: 1.02,
    cloudCover: 0.84,
    cloudColor: "#f1f5fa",
    cloudShadowColor: "#9fb1c4",
    celestialColor: "#ffffff",
    celestialGlow: 0.22,
    starOpacity: 0,
    surfaceTint: [0.94, 0.98, 1.06],
    surfaceSaturation: 0.80,
    snowAmount: 0.94,
    wetness: 0.12,
    dustAmount: 0,
    nightGlow: 0.16,
    rainIntensity: 0,
    snowIntensity: 0.88,
    dustParticleIntensity: 0,
    mistIntensity: 0.26,
    lightningRate: 0,
    windStrength: 0.36,
  },
  dust: {
    skyTop: "#8f6f47",
    skyMid: "#c79e65",
    skyHorizon: "#e2c493",
    skyBottom: "#b39468",
    mapSky: "#dec296",
    fogColor: "#d6b582",
    fogDensity: 0.0045,
    fogIsoDensity: 0.0019,
    fogFlightDensity: 0.0013,
    sunColor: "#f5c57c",
    sunIntensity: 0.98,
    hemiSky: "#e4c28e",
    hemiGround: "#9f825b",
    hemiIntensity: 1.40,
    exposure: 0.97,
    cloudCover: 0.46,
    cloudColor: "#e6caa0",
    cloudShadowColor: "#9c7a4c",
    celestialColor: "#ffdf9e",
    celestialGlow: 0.42,
    starOpacity: 0,
    surfaceTint: [1.10, 0.98, 0.78],
    surfaceSaturation: 0.76,
    snowAmount: 0,
    wetness: 0,
    dustAmount: 0.85,
    nightGlow: 0.22,
    rainIntensity: 0,
    snowIntensity: 0,
    dustParticleIntensity: 0.95,
    mistIntensity: 0.42,
    lightningRate: 0,
    windStrength: 0.88,
  },
};

function parseHex(hex: string): [number, number, number] {
  const n = Number.parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function toHex(r: number, g: number, b: number): string {
  const clampByte = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  return (
    "#" +
    ((1 << 24) | (clampByte(r) << 16) | (clampByte(g) << 8) | clampByte(b))
      .toString(16)
      .slice(1)
  );
}

function blendHex(a: string, b: string, t: number): string {
  const ca = parseHex(a);
  const cb = parseHex(b);
  return toHex(
    ca[0] + (cb[0] - ca[0]) * t,
    ca[1] + (cb[1] - ca[1]) * t,
    ca[2] + (cb[2] - ca[2]) * t,
  );
}

/**
 * 结合天气与昼夜时段（白昼 / 晨昏 / 夜晚）生成完整的场景视觉规格。
 * 夜晚保持可读的清冷月光 + 路灯/建筑暖光对比，避免校园漆黑看不清建筑。
 */
export function resolveWeatherVisual(
  weather: WeatherId,
  timeOfDay: TimeOfDay,
): WeatherVisualSpec {
  const base = WEATHER_DAY_PRESETS[weather];
  if (timeOfDay === "day") return { ...base, surfaceTint: [...base.surfaceTint] };

  if (timeOfDay === "dusk") {
    const clearLike = weather === "clear" || weather === "cloudy";
    const snowy = weather === "snow";
    const dusty = weather === "dust";
    const skyTop = clearLike
      ? blendHex(base.skyTop, "#293b6b", 0.65)
      : blendHex(base.skyTop, "#3c3b52", 0.58);
    const skyMid = clearLike
      ? blendHex(base.skyMid, "#c47463", 0.52)
      : dusty
        ? blendHex(base.skyMid, "#b87442", 0.55)
        : blendHex(base.skyMid, "#8a6d74", 0.52);
    const skyHorizon = clearLike
      ? "#f2a96b"
      : snowy
        ? blendHex(base.skyHorizon, "#e3b3a0", 0.45)
        : dusty
          ? "#d99252"
          : blendHex(base.skyHorizon, "#c48e76", 0.48);
    const skyBottom = blendHex(base.skyBottom, "#4d4554", 0.55);
    const fogColor = clearLike
      ? "#ddb295"
      : snowy
        ? "#cfc2c8"
        : blendHex(base.fogColor, "#b88a78", 0.46);
    return {
      ...base,
      skyTop,
      skyMid,
      skyHorizon,
      skyBottom,
      mapSky: blendHex(base.mapSky, "#d4b59e", 0.42),
      fogColor,
      sunColor: "#ffad63",
      sunIntensity: Math.max(0.22, base.sunIntensity * 0.72),
      hemiSky: clearLike ? "#e8a88a" : blendHex(base.hemiSky, "#b5959b", 0.52),
      hemiGround: snowy ? "#9aa0b3" : blendHex(base.hemiGround, "#5b525c", 0.55),
      hemiIntensity: base.hemiIntensity * 0.84,
      exposure: base.exposure * 0.98,
      cloudColor: clearLike ? "#ffd2a6" : blendHex(base.cloudColor, "#d9a28d", 0.52),
      cloudShadowColor: blendHex(base.cloudShadowColor, "#4c435a", 0.55),
      celestialColor: "#ffbe73",
      celestialGlow: Math.min(1, base.celestialGlow * 1.15),
      starOpacity: clearLike ? 0.18 : 0.04,
      surfaceTint: [
        base.surfaceTint[0] * 1.09,
        base.surfaceTint[1] * 0.95,
        base.surfaceTint[2] * 0.84,
      ],
      surfaceSaturation: base.surfaceSaturation * 1.04,
      nightGlow: Math.max(base.nightGlow, 0.52),
    };
  }

  // timeOfDay === "night"
  const clearLike = weather === "clear" || weather === "cloudy";
  const snowy = weather === "snow";
  const dusty = weather === "dust";
  const stormLike = weather === "storm" || weather === "rain";
  const skyTop = clearLike
    ? "#091326"
    : snowy
      ? "#1b283d"
      : dusty
        ? "#2a231b"
        : "#101926";
  const skyMid = clearLike
    ? "#132645"
    : snowy
      ? "#2b3d57"
      : dusty
        ? "#433425"
        : stormLike
          ? "#182433"
          : "#202c3d";
  const skyHorizon = clearLike
    ? "#223c63"
    : snowy
      ? "#475c78"
      : dusty
        ? "#5c4832"
        : stormLike
          ? "#253445"
          : "#334254";
  const skyBottom = "#0d1624";
  const fogColor = snowy
    ? "#42536b"
    : dusty
      ? "#4d3d2c"
      : clearLike
        ? "#1f3554"
        : "#253344";

  return {
    ...base,
    skyTop,
    skyMid,
    skyHorizon,
    skyBottom,
    mapSky: snowy ? "#3b4c63" : "#1f3147",
    fogColor,
    fogDensity: base.fogDensity * (weather === "clear" ? 1.12 : 1.02),
    sunColor: snowy ? "#cde2fa" : "#b0d0f4",
    sunIntensity: clearLike ? 0.84 : snowy ? 0.62 : 0.40,
    hemiSky: snowy ? "#8aa8cc" : dusty ? "#8f785c" : "#6f92bd",
    hemiGround: snowy ? "#687a91" : "#3e4f63",
    hemiIntensity: snowy ? 1.16 : 1.06,
    exposure: snowy ? 1.02 : 1.00,
    cloudColor: snowy ? "#667c98" : dusty ? "#66523b" : "#394f68",
    cloudShadowColor: "#142030",
    celestialColor: "#edf5ff",
    celestialGlow: clearLike ? 0.84 : weather === "snow" ? 0.18 : 0.09,
    starOpacity: weather === "clear" ? 0.95 : weather === "cloudy" ? 0.45 : 0.04,
    surfaceTint: snowy
      ? [0.84, 0.92, 1.08]
      : dusty
        ? [0.92, 0.82, 0.68]
        : [0.80, 0.89, 1.08],
    surfaceSaturation: base.surfaceSaturation * 0.86,
    nightGlow: 1.0,
  };
}

/**
 * 将 WMO 天气代码 + 空气质量（PM2.5 / 沙尘）+ 能见度归类为校园天气场景与中文描述。
 * 参考 WMO Weather interpretation codes (WW) 与北京典型气象特征。
 */
export function classifyBeijingWeather(input: {
  wmoCode: number;
  cloudCover?: number;
  pm25?: number | null;
  dust?: number | null;
  visibility?: number | null;
  precipitation?: number;
  snowfall?: number;
}): { weather: WeatherId; description: string } {
  const code = Math.round(input.wmoCode);
  const pm25 = input.pm25 ?? null;
  const dust = input.dust ?? null;
  const vis = input.visibility ?? null;
  const snowfall = input.snowfall ?? 0;
  const precipitation = input.precipitation ?? 0;

  // 1. 强对流雷暴 (WMO 95..99)
  if (code >= 95) {
    return {
      weather: "storm",
      description: code >= 96 ? "雷阵雨伴冰雹" : "雷阵雨",
    };
  }

  // 2. 降雪 (WMO 71..77, 85..86 或明确降雪量)
  if (
    (code >= 71 && code <= 77) ||
    code === 85 ||
    code === 86 ||
    snowfall >= 0.08
  ) {
    const desc =
      code === 75 || code === 86 || snowfall >= 1.0
        ? "大雪"
        : code === 73
          ? "中雪"
          : code === 77
            ? "米雪"
            : "小雪";
    return { weather: "snow", description: desc };
  }

  // 3. 强降雨 / 暴雨 (WMO 65, 82 或雨强较大)
  if (code === 65 || code === 82 || precipitation >= 7.5) {
    return { weather: "storm", description: code === 82 ? "强阵雨" : "大雨" };
  }

  // 4. 一般降雨 / 毛毛雨 / 冻雨 (WMO 51..67, 80..81)
  if (
    (code >= 51 && code <= 67) ||
    code === 80 ||
    code === 81 ||
    precipitation >= 0.2
  ) {
    const desc =
      code >= 51 && code <= 57
        ? "毛毛雨"
        : code === 63 || code === 81
          ? "中雨"
          : code === 66 || code === 67
            ? "冻雨"
            : code === 80
              ? "阵雨"
              : "小雨";
    return { weather: "rain", description: desc };
  }

  // 5. 北京典型沙尘天气（沙尘浓度高或沙尘伴低能见度）
  if (dust !== null && dust >= 140) {
    return {
      weather: "dust",
      description: dust >= 320 ? "沙尘暴" : "扬沙浮尘",
    };
  }

  // 6. 雾 / 雾霾 (WMO 45, 48 或 PM2.5 重度污染 / 极低能见度)
  if (code === 45 || code === 48) {
    return {
      weather: "fog",
      description: code === 48 ? "冻雾" : "大雾",
    };
  }
  if (pm25 !== null && pm25 >= 115) {
    return {
      weather: "fog",
      description: pm25 >= 180 ? "重度雾霾" : "轻度雾霾",
    };
  }
  if (vis !== null && vis < 3500) {
    return { weather: "fog", description: "轻雾" };
  }

  // 7. 阴 / 多云 / 晴 (WMO 0..3)
  if (code === 3 || (input.cloudCover !== undefined && input.cloudCover >= 85)) {
    return { weather: "overcast", description: "阴" };
  }
  if (
    code === 2 ||
    (code === 1 && (input.cloudCover ?? 0) >= 35) ||
    (input.cloudCover !== undefined && input.cloudCover >= 40)
  ) {
    return { weather: "cloudy", description: "多云" };
  }
  return {
    weather: "clear",
    description: code === 1 ? "晴间少云" : "晴",
  };
}

/**
 * 计算给定时刻（按北京东八区）在指定经纬度的太阳高度角、方位角与昼夜时段。
 * 采用简化太阳赤纬与时角算法，误差 < 1°，无外部依赖。
 */
export function computeBeijingSolar(
  date: Date = new Date(),
  latitude = CAMPUS_GEO.xueyuan.latitude,
  longitude = CAMPUS_GEO.xueyuan.longitude,
): {
  elevation: number;
  azimuth: number;
  timeOfDay: TimeOfDay;
  beijingHour: number;
  beijingMinute: number;
  beijingTimeLabel: string;
} {
  // 北京时间固定 UTC+8，无夏令时。
  const utcMs = date.getTime();
  const bjt = new Date(utcMs + 8 * 3600 * 1000);
  const yearStart = Date.UTC(bjt.getUTCFullYear(), 0, 1);
  const dayOfYear = Math.floor((bjt.getTime() - yearStart) / 86400000) + 1;
  const beijingHour = bjt.getUTCHours();
  const beijingMinute = bjt.getUTCMinutes();
  const hourDecimal = beijingHour + beijingMinute / 60 + bjt.getUTCSeconds() / 3600;

  const deg = Math.PI / 180;
  // 太阳赤纬（弧度）
  const gamma = ((2 * Math.PI) / 365) * (dayOfYear - 1 + (hourDecimal - 12) / 24);
  const decl =
    0.006918 -
    0.399912 * Math.cos(gamma) +
    0.070257 * Math.sin(gamma) -
    0.006758 * Math.cos(2 * gamma) +
    0.000907 * Math.sin(2 * gamma) -
    0.002697 * Math.cos(3 * gamma) +
    0.00148 * Math.sin(3 * gamma);

  // 均时差（分钟）
  const eqTime =
    229.18 *
    (0.000075 +
      0.001868 * Math.cos(gamma) -
      0.032077 * Math.sin(gamma) -
      0.014615 * Math.cos(2 * gamma) -
      0.040849 * Math.sin(2 * gamma));

  // 真太阳时（分钟），东八区标准经度 120°E
  const trueSolarMinutes = hourDecimal * 60 + eqTime + 4 * (longitude - 120);
  const hourAngle = ((trueSolarMinutes / 4) - 180) * deg;
  const lat = latitude * deg;

  const sinAlt =
    Math.sin(lat) * Math.sin(decl) +
    Math.cos(lat) * Math.cos(decl) * Math.cos(hourAngle);
  const elevation = Math.asin(Math.max(-1, Math.min(1, sinAlt)));

  const cosAlt = Math.max(1e-5, Math.cos(elevation));
  const cosAz = (Math.sin(decl) - Math.sin(lat) * sinAlt) / (Math.cos(lat) * cosAlt);
  let azimuth = Math.acos(Math.max(-1, Math.min(1, cosAz)));
  if (Math.sin(hourAngle) > 0) azimuth = Math.PI * 2 - azimuth;

  const elevDeg = elevation / deg;
  const timeOfDay: TimeOfDay =
    elevDeg >= 9 ? "day" : elevDeg >= -5.5 ? "dusk" : "night";

  const hh = String(beijingHour).padStart(2, "0");
  const mm = String(beijingMinute).padStart(2, "0");

  return {
    elevation,
    azimuth,
    timeOfDay,
    beijingHour,
    beijingMinute,
    beijingTimeLabel: `${hh}:${mm}`,
  };
}

/**
 * 将太阳方位角与高度角转为 Three.js 场景光源偏移（x 向东、z 向南、y 向上）。
 * 夜晚时转为柔和的月光高位偏移，确保建筑立面仍有清晰轮廓层次。
 */
export function sunOffsetFromAngles(
  elevation: number,
  azimuth: number,
  timeOfDay: TimeOfDay,
  fallback: readonly [number, number, number] = [540, 690, -425],
): [number, number, number] {
  const radius = 920;
  if (timeOfDay === "night") {
    // 月光取高仰角偏东南/西北柔和斜照，避免纯顶光平淡或贴地长影穿模。
    return [-460, 640, 480];
  }
  if (timeOfDay === "dusk") {
    // 晨昏取真实方位但将最低仰角钳制在 14° 以上，保证阴影质量与建筑立体感。
    const clampedEl = Math.max(0.24, Math.min(0.42, Math.abs(elevation) + 0.16));
    const horizontal = Math.cos(clampedEl) * radius;
    return [
      Math.sin(azimuth) * horizontal,
      Math.sin(clampedEl) * radius,
      -Math.cos(azimuth) * horizontal,
    ];
  }
  if (!Number.isFinite(elevation) || !Number.isFinite(azimuth)) {
    return [fallback[0], fallback[1], fallback[2]];
  }
  const clampedEl = Math.max(0.32, Math.min(1.22, elevation));
  const horizontal = Math.cos(clampedEl) * radius;
  return [
    Math.sin(azimuth) * horizontal,
    Math.sin(clampedEl) * radius,
    -Math.cos(azimuth) * horizontal,
  ];
}

export function isWeatherId(value: string | null | undefined): value is WeatherId {
  return Boolean(value && Object.prototype.hasOwnProperty.call(WEATHER_BY_ID, value));
}

export function isTimeOfDay(value: string | null | undefined): value is TimeOfDay {
  return value === "day" || value === "dusk" || value === "night";
}

/** 从 URL 查询参数或 hash 中解析初始天气与时段覆盖（如 `?weather=snow&tod=day`）。 */
export function parseWeatherUrlParams(search = "", hash = ""): {
  mode: WeatherMode;
  timeMode: TimeOfDayMode;
} {
  const sp = new URLSearchParams(search);
  const hp = new URLSearchParams(hash.startsWith("#") ? hash.slice(1) : hash);
  let mode: WeatherMode = "live";
  for (const raw of [sp.get("weather"), hp.get("weather")]) {
    const val = (raw ?? "").toLowerCase();
    if (val === "live" || isWeatherId(val)) {
      mode = val;
      break;
    }
  }
  let timeMode: TimeOfDayMode = "auto";
  for (const raw of [sp.get("tod"), hp.get("tod"), sp.get("time"), hp.get("time")]) {
    const val = (raw ?? "").toLowerCase();
    if (val === "auto" || isTimeOfDay(val)) {
      timeMode = val;
      break;
    }
  }
  return { mode, timeMode };
}

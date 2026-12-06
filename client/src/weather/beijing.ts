/**
 * 北京实时气象客户端（Open-Meteo Forecast + Air Quality，CC BY 4.0，无需 API Key，支持静态站 CORS）。
 * 按当前校区坐标（学院路海淀 / 沙河昌平）实时拉取天气，支持本地缓存、定时刷新、手动切换预览与离线回退。
 */

import {
  CAMPUS_GEO,
  classifyBeijingWeather,
  computeBeijingSolar,
  parseWeatherUrlParams,
  type BeijingWeatherReading,
  type CampusGeo,
  type TimeOfDayMode,
  type WeatherControllerState,
  type WeatherMode,
} from "./types.ts";

const REFRESH_INTERVAL_MS = 10 * 60 * 1000;
const SOLAR_TICK_MS = 60 * 1000;
const CACHE_MAX_AGE_MS = 90 * 60 * 1000;
const FETCH_TIMEOUT_MS = 6500;

export interface OpenMeteoForecastPayload {
  current?: {
    time?: string;
    temperature_2m?: number;
    apparent_temperature?: number;
    relative_humidity_2m?: number;
    is_day?: number;
    precipitation?: number;
    rain?: number;
    snowfall?: number;
    weather_code?: number;
    cloud_cover?: number;
    wind_speed_10m?: number;
    wind_direction_10m?: number;
    visibility?: number;
  };
}

export interface OpenMeteoAirPayload {
  current?: {
    pm2_5?: number;
    dust?: number;
  };
}

export function forecastUrlFor(geo: CampusGeo): string {
  const params = new URLSearchParams({
    latitude: geo.latitude.toFixed(4),
    longitude: geo.longitude.toFixed(4),
    current: [
      "temperature_2m",
      "apparent_temperature",
      "relative_humidity_2m",
      "is_day",
      "precipitation",
      "rain",
      "snowfall",
      "weather_code",
      "cloud_cover",
      "wind_speed_10m",
      "wind_direction_10m",
      "visibility",
    ].join(","),
    timezone: "Asia/Shanghai",
  });
  return `https://api.open-meteo.com/v1/forecast?${params.toString()}`;
}

export function airQualityUrlFor(geo: CampusGeo): string {
  const params = new URLSearchParams({
    latitude: geo.latitude.toFixed(4),
    longitude: geo.longitude.toFixed(4),
    current: "pm2_5,dust",
    timezone: "Asia/Shanghai",
  });
  return `https://air-quality-api.open-meteo.com/v1/air-quality?${params.toString()}`;
}

function finiteOr(value: unknown, fallback: number): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

function finiteOrNull(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

/** 将 Open-Meteo 响应解析为标准北京实时天气读数。纯函数，便于测试。 */
export function parseOpenMeteoResponse(
  forecast: OpenMeteoForecastPayload,
  air: OpenMeteoAirPayload | null,
  geo: CampusGeo,
  now = Date.now(),
): BeijingWeatherReading | null {
  const cur = forecast?.current;
  if (!cur || typeof cur.weather_code !== "number") return null;

  const wmoCode = cur.weather_code;
  const cloudCover = finiteOr(cur.cloud_cover, 0);
  const visibility = finiteOrNull(cur.visibility);
  const precipitation = finiteOr(cur.precipitation, finiteOr(cur.rain, 0));
  const snowfall = finiteOr(cur.snowfall, 0);
  const pm25 = finiteOrNull(air?.current?.pm2_5);
  const dustConcentration = finiteOrNull(air?.current?.dust);

  const classified = classifyBeijingWeather({
    wmoCode,
    cloudCover,
    pm25,
    dust: dustConcentration,
    visibility,
    precipitation,
    snowfall,
  });

  return {
    weather: classified.weather,
    description: classified.description,
    temperature: finiteOr(cur.temperature_2m, 16),
    apparentTemperature: finiteOr(cur.apparent_temperature, finiteOr(cur.temperature_2m, 16)),
    humidity: finiteOr(cur.relative_humidity_2m, 45),
    windSpeed: finiteOr(cur.wind_speed_10m, 8),
    windDirection: finiteOr(cur.wind_direction_10m, 330),
    cloudCover,
    visibility,
    precipitation,
    snowfall,
    pm25,
    dustConcentration,
    wmoCode,
    isDay: cur.is_day !== 0,
    observedAt: typeof cur.time === "string" ? cur.time : "",
    fetchedAt: now,
    source: "live",
    district: geo.district,
  };
}

/** 根据北京季节生成合理的离线回退读数（仅在无网络且无缓存时启用）。 */
export function fallbackBeijingReading(
  geo: CampusGeo,
  date: Date = new Date(),
): BeijingWeatherReading {
  const solar = computeBeijingSolar(date, geo.latitude, geo.longitude);
  const month = new Date(date.getTime() + 8 * 3600 * 1000).getUTCMonth() + 1;
  const typicalTemp =
    month <= 2 || month === 12
      ? 1
      : month <= 4
        ? 14
        : month <= 8
          ? 27
          : month <= 10
            ? 17
            : 6;
  return {
    weather: "clear",
    description: "晴朗",
    temperature: typicalTemp,
    apparentTemperature: typicalTemp - 1,
    humidity: 42,
    windSpeed: 9,
    windDirection: 325,
    cloudCover: 12,
    visibility: 18000,
    precipitation: 0,
    snowfall: 0,
    pm25: null,
    dustConcentration: null,
    wmoCode: 0,
    isDay: solar.timeOfDay !== "night",
    observedAt: solar.beijingTimeLabel,
    fetchedAt: date.getTime(),
    source: "fallback",
    district: geo.district,
  };
}

function cacheKey(campusId: CampusGeo["id"]): string {
  return `atlas.weather.beijing.${campusId}.v1`;
}

function readCachedReading(campusId: CampusGeo["id"], now = Date.now()): BeijingWeatherReading | null {
  try {
    if (typeof localStorage === "undefined") return null;
    const raw = localStorage.getItem(cacheKey(campusId));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as BeijingWeatherReading;
    if (!parsed || typeof parsed.fetchedAt !== "number" || typeof parsed.weather !== "string") {
      return null;
    }
    if (now - parsed.fetchedAt > CACHE_MAX_AGE_MS) return null;
    return { ...parsed, source: "cache" };
  } catch {
    return null;
  }
}

function writeCachedReading(campusId: CampusGeo["id"], reading: BeijingWeatherReading): void {
  try {
    if (typeof localStorage === "undefined") return;
    localStorage.setItem(cacheKey(campusId), JSON.stringify(reading));
  } catch {
    // 隐私模式或存储满时静默忽略。
  }
}

async function fetchJsonWithTimeout<T>(url: string, timeoutMs: number): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, {
      signal: controller.signal,
      headers: { Accept: "application/json" },
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return (await response.json()) as T;
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchBeijingWeather(
  campusId: CampusGeo["id"] = "xueyuan",
): Promise<BeijingWeatherReading> {
  const geo = CAMPUS_GEO[campusId];
  const [forecast, air] = await Promise.all([
    fetchJsonWithTimeout<OpenMeteoForecastPayload>(forecastUrlFor(geo), FETCH_TIMEOUT_MS),
    fetchJsonWithTimeout<OpenMeteoAirPayload>(airQualityUrlFor(geo), FETCH_TIMEOUT_MS).catch(
      () => null,
    ),
  ]);
  const parsed = parseOpenMeteoResponse(forecast, air, geo);
  if (!parsed) throw new Error("北京实时气象响应格式异常");
  writeCachedReading(campusId, parsed);
  return parsed;
}

export interface WeatherController {
  readonly state: WeatherControllerState;
  readonly geo: CampusGeo;
  setMode(mode: WeatherMode): void;
  setTimeMode(mode: TimeOfDayMode): void;
  refresh(): Promise<void>;
  subscribe(listener: (state: WeatherControllerState) => void): () => void;
  dispose(): void;
}

export function createBeijingWeatherController(
  campusId: CampusGeo["id"] = "xueyuan",
  options?: {
    search?: string;
    hash?: string;
    autoFetch?: boolean;
  },
): WeatherController {
  const geo = CAMPUS_GEO[campusId];
  const initial = parseWeatherUrlParams(
    options?.search ?? (typeof location !== "undefined" ? location.search : ""),
    options?.hash ?? (typeof location !== "undefined" ? location.hash : ""),
  );

  const cached = readCachedReading(campusId);
  const initialLive = cached ?? fallbackBeijingReading(geo);
  let mode: WeatherMode = initial.mode;
  let timeMode: TimeOfDayMode = initial.timeMode;
  let live: BeijingWeatherReading | null = initialLive;
  let loading = false;
  let error: string | null = null;

  const listeners = new Set<(state: WeatherControllerState) => void>();

  function buildState(date = new Date()): WeatherControllerState {
    const solar = computeBeijingSolar(date, geo.latitude, geo.longitude);
    const weather = mode === "live" ? (live?.weather ?? "clear") : mode;
    const timeOfDay = timeMode === "auto" ? solar.timeOfDay : timeMode;
    return {
      mode,
      weather,
      timeMode,
      timeOfDay,
      solarElevation: solar.elevation,
      solarAzimuth: solar.azimuth,
      beijingTimeLabel: solar.beijingTimeLabel,
      live,
      loading,
      error,
    };
  }

  let current = buildState();

  function emit() {
    current = buildState();
    for (const listener of listeners) listener(current);
  }

  let inFlight: Promise<void> | null = null;
  async function refresh() {
    if (inFlight) return inFlight;
    loading = true;
    error = null;
    emit();
    inFlight = (async () => {
      try {
        live = await fetchBeijingWeather(campusId);
        error = null;
      } catch (err) {
        error = err instanceof Error ? err.message : "实时气象暂不可用";
        if (!live) live = fallbackBeijingReading(geo);
      } finally {
        loading = false;
        inFlight = null;
        emit();
      }
    })();
    return inFlight;
  }

  const refreshTimer =
    options?.autoFetch !== false
      ? setInterval(() => {
          if (typeof document === "undefined" || document.visibilityState === "visible") {
            void refresh();
          }
        }, REFRESH_INTERVAL_MS)
      : null;

  const solarTimer =
    options?.autoFetch !== false
      ? setInterval(() => {
          emit();
        }, SOLAR_TICK_MS)
      : null;

  if (options?.autoFetch !== false) {
    void refresh();
  }

  return {
    get state() {
      return current;
    },
    geo,
    setMode(next) {
      if (mode === next) return;
      mode = next;
      emit();
      if (next === "live" && (!live || live.source !== "live" || Date.now() - live.fetchedAt > 180_000)) {
        void refresh();
      }
    },
    setTimeMode(next) {
      if (timeMode === next) return;
      timeMode = next;
      emit();
    },
    refresh,
    subscribe(listener) {
      listeners.add(listener);
      listener(current);
      return () => listeners.delete(listener);
    },
    dispose() {
      if (refreshTimer !== null) clearInterval(refreshTimer);
      if (solarTimer !== null) clearInterval(solarTimer);
      listeners.clear();
    },
  };
}

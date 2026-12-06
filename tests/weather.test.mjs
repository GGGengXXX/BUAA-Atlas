import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  CAMPUS_GEO,
  WEATHER_DAY_PRESETS,
  WEATHER_LIST,
  classifyBeijingWeather,
  computeBeijingSolar,
  parseWeatherUrlParams,
  resolveWeatherVisual,
  sunOffsetFromAngles,
} from "../client/src/weather/types.ts";
import {
  airQualityUrlFor,
  fallbackBeijingReading,
  forecastUrlFor,
  parseOpenMeteoResponse,
} from "../client/src/weather/beijing.ts";
import { planCampusSnowdrifts } from "../client/src/weather/snow-and-tracks.ts";
import { buildings as xueyuanBuildings } from "../client/src/campus/data/geography.js";
import { campusWalkingRoads as xueyuanRoads } from "../client/src/campus/places/main/main-passages.js";
import { buildings as shaheBuildings, roads as shaheRoads } from "../client/src/shahe/data/campus.ts";

test("WMO 天气码与北京空气质量正确映射至 8 种校园天气场景", () => {
  assert.equal(classifyBeijingWeather({ wmoCode: 0, cloudCover: 8 }).weather, "clear");
  assert.equal(classifyBeijingWeather({ wmoCode: 2, cloudCover: 55 }).weather, "cloudy");
  assert.equal(classifyBeijingWeather({ wmoCode: 3, cloudCover: 92 }).weather, "overcast");
  assert.equal(classifyBeijingWeather({ wmoCode: 45 }).weather, "fog");
  assert.equal(classifyBeijingWeather({ wmoCode: 1, pm25: 165 }).weather, "fog");
  assert.equal(classifyBeijingWeather({ wmoCode: 1, dust: 220 }).weather, "dust");
  assert.equal(classifyBeijingWeather({ wmoCode: 61, precipitation: 1.5 }).weather, "rain");
  assert.equal(classifyBeijingWeather({ wmoCode: 65, precipitation: 12 }).weather, "storm");
  assert.equal(classifyBeijingWeather({ wmoCode: 95 }).weather, "storm");
  assert.equal(classifyBeijingWeather({ wmoCode: 73, snowfall: 0.4 }).weather, "snow");
  assert.equal(classifyBeijingWeather({ wmoCode: 3, snowfall: 0.2 }).weather, "snow");
});

test("不同天气与昼夜时段的配色、雾效、光照与外景参数有清晰区分", () => {
  const skyTops = new Set();
  const fogColors = new Set();
  for (const { id } of WEATHER_LIST) {
    const day = resolveWeatherVisual(id, "day");
    const dusk = resolveWeatherVisual(id, "dusk");
    const night = resolveWeatherVisual(id, "night");
    skyTops.add(day.skyTop);
    fogColors.add(day.fogColor);
    assert.notEqual(day.skyHorizon, dusk.skyHorizon, `${id} 白昼与黄昏地平线色应有区分`);
    assert.notEqual(day.skyTop, night.skyTop, `${id} 白昼与夜晚天顶色应有区分`);
    assert.ok(night.nightGlow >= 0.9, `${id} 夜晚应开启路灯与窗光`);
  }
  assert.equal(skyTops.size, WEATHER_LIST.length, "8 种天气各自拥有独立天顶主色");
  assert.equal(fogColors.size, WEATHER_LIST.length, "8 种天气各自拥有独立雾色");
  assert.ok(WEATHER_DAY_PRESETS.snow.snowAmount > 0.85 && WEATHER_DAY_PRESETS.snow.snowIntensity > 0.7);
  assert.ok(WEATHER_DAY_PRESETS.rain.wetness > 0.65 && WEATHER_DAY_PRESETS.rain.rainIntensity > 0.5);
  assert.ok(WEATHER_DAY_PRESETS.storm.lightningRate > 0.8 && WEATHER_DAY_PRESETS.storm.wetness >= 0.95);
  assert.ok(WEATHER_DAY_PRESETS.dust.dustAmount > 0.7 && WEATHER_DAY_PRESETS.dust.surfaceTint[0] > WEATHER_DAY_PRESETS.dust.surfaceTint[2]);
  assert.ok(WEATHER_DAY_PRESETS.fog.fogDensity > WEATHER_DAY_PRESETS.clear.fogDensity * 5);
});

test("北京太阳高度角与昼夜时段计算按东八区准确判断", () => {
  // 北京夏至正午 12:30 (UTC 04:30)
  const noon = computeBeijingSolar(new Date("2026-06-21T04:30:00Z"));
  assert.equal(noon.timeOfDay, "day");
  assert.equal(noon.beijingTimeLabel, "12:30");
  assert.ok(noon.elevation > 1.0, "夏至正午太阳高度应高于 57°");

  // 北京冬夜 23:00 (UTC 15:00)
  const midnight = computeBeijingSolar(new Date("2026-12-06T15:00:00Z"));
  assert.equal(midnight.timeOfDay, "night");
  assert.equal(midnight.beijingTimeLabel, "23:00");
  assert.ok(midnight.elevation < -0.2);

  // 日落前后 (冬至北京约 16:50，UTC 08:50)
  const dusk = computeBeijingSolar(new Date("2026-12-06T08:50:00Z"));
  assert.equal(dusk.timeOfDay, "dusk");

  const daySun = sunOffsetFromAngles(noon.elevation, noon.azimuth, "day");
  const nightMoon = sunOffsetFromAngles(midnight.elevation, midnight.azimuth, "night");
  assert.ok(daySun[1] > 200 && nightMoon[1] > 400);
});

test("Open-Meteo 请求 URL、响应解析、离线回退与 URL 覆写参数正确", () => {
  const xueyuanUrl = forecastUrlFor(CAMPUS_GEO.xueyuan);
  const shaheUrl = forecastUrlFor(CAMPUS_GEO.shahe);
  assert.ok(xueyuanUrl.includes("39.9818") && xueyuanUrl.includes("116.3474"));
  assert.ok(shaheUrl.includes("40.1558") && shaheUrl.includes("116.2715"));
  const airUrl = new URL(airQualityUrlFor(CAMPUS_GEO.xueyuan));
  assert.equal(airUrl.searchParams.get("current"), "pm2_5,dust");

  const parsed = parseOpenMeteoResponse(
    {
      current: {
        time: "2026-12-06T14:00",
        temperature_2m: -2.4,
        apparent_temperature: -6.1,
        relative_humidity_2m: 78,
        is_day: 1,
        precipitation: 0.6,
        snowfall: 0.45,
        weather_code: 73,
        cloud_cover: 95,
        wind_speed_10m: 14.2,
        wind_direction_10m: 315,
        visibility: 4200,
      },
    },
    { current: { pm2_5: 28, dust: 5 } },
    CAMPUS_GEO.xueyuan,
    1700000000000,
  );
  assert.ok(parsed);
  assert.equal(parsed.weather, "snow");
  assert.equal(parsed.description, "中雪");
  assert.equal(parsed.temperature, -2.4);
  assert.equal(parsed.pm25, 28);
  assert.equal(parsed.source, "live");

  const fallback = fallbackBeijingReading(CAMPUS_GEO.shahe, new Date("2026-12-06T04:00:00Z"));
  assert.equal(fallback.source, "fallback");
  assert.equal(fallback.district, "北京 · 昌平");

  assert.deepEqual(parseWeatherUrlParams("?weather=snow&tod=night", ""), {
    mode: "snow",
    timeMode: "night",
  });
  assert.deepEqual(parseWeatherUrlParams("?weather=unknown", "#weather=rain&tod=dusk"), {
    mode: "rain",
    timeMode: "dusk",
  });
  assert.deepEqual(parseWeatherUrlParams("", ""), {
    mode: "live",
    timeMode: "auto",
  });
});

test("学院路与沙河校区的路边、墙脚与屋顶 3D 积雪堆分布合理且不侵占车行道中心", () => {
  for (const [label, roads, buildings] of [
    ["学院路", xueyuanRoads, xueyuanBuildings],
    ["沙河", shaheRoads, shaheBuildings],
  ]) {
    const drifts = planCampusSnowdrifts(roads, buildings, { maxCount: 900 });
    const roadside = drifts.filter((d) => d.kind === "roadside");
    const bases = drifts.filter((d) => d.kind === "building-base");
    const roofs = drifts.filter((d) => d.kind === "roof");
    assert.ok(roadside.length > 40, `${label} 应生成路边积雪堆`);
    assert.ok(bases.length > 20, `${label} 应生成建筑墙脚积雪`);
    assert.ok(roofs.length > 30, `${label} 应生成屋顶檐口积雪`);
    assert.ok(roofs.every((d) => d.y > 5), `${label} 屋顶积雪高度应在屋面之上`);
    assert.ok(roadside.every((d) => d.y === 0), `${label} 路边积雪应贴地放置`);
  }
});

test("天气面板容器不使用 data-mode，避免误触发地图模式切换", () => {
  const html = readFileSync(new URL("../client/index.html", import.meta.url), "utf8");
  const match = html.match(/<div[^>]*class="[^"]*weather-select[^"]*"[^>]*>/);
  assert.ok(match, "index.html 应包含 .weather-select 容器");
  assert.ok(match[0].includes('data-weather-mode="live"'), "应使用 data-weather-mode 标记实时同步状态");
  assert.equal(/\bdata-mode=/.test(match[0]), false, "不得使用裸 data-mode 以免触发 map.js 的 [data-mode] 切换");
});

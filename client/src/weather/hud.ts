/**
 * 校园实时天气 HUD 控件：
 * - 顶栏精简胶囊：实时展示北京当前校区气象（图标 + 天气 + 气温）或当前预览天气；
 * - 展开面板：北京实时气象遥测卡（温度、体感、湿度、风速风向、PM2.5/能见度、北京时间、手动刷新）、
 *   一键同步北京实时按钮、8 种天气布景切换网格，以及 4 档昼夜时段（实时/白昼/黄昏/夜晚）。
 */

import {
  WEATHER_BY_ID,
  WEATHER_LIST,
  type TimeOfDayMode,
  type WeatherControllerState,
  type WeatherId,
} from "./types.ts";
import type { WeatherController } from "./beijing.ts";

const WEATHER_ICONS: Record<WeatherId, string> = {
  clear:
    '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.5M12 19v2.5M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M2.5 12H5M19 12h2.5M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8"/>',
  cloudy:
    '<path d="M8.5 17.5h9a3.5 3.5 0 0 0 .6-6.95A5 5 0 0 0 8.4 9.2 3.8 3.8 0 0 0 8.5 17.5Z"/><path d="M6.2 7.4A3.2 3.2 0 0 1 11.4 5M4 9.5H2.8M6.2 4.3l-.9-.9"/>',
  overcast:
    '<path d="M6.5 17.5h11a3.8 3.8 0 0 0 .5-7.55A5.4 5.4 0 0 0 7.4 8.6a4.2 4.2 0 0 0-.9 8.9Z"/>',
  fog:
    '<path d="M6 12.5h11.5a3.2 3.2 0 0 0 .3-6.38A4.8 4.8 0 0 0 8.3 5.4a3.6 3.6 0 0 0-2.3 7.1Z"/><path d="M3.5 15.8h17M5 19h14"/>',
  rain:
    '<path d="M6.5 13.5h11a3.5 3.5 0 0 0 .4-6.97A5 5 0 0 0 8.1 5.6a3.9 3.9 0 0 0-1.6 7.9Z"/><path d="m9 16.2-1 3.3M13 16.2l-1 3.3M17 16.2l-1 3.3"/>',
  storm:
    '<path d="M6.2 13.2h11.3a3.4 3.4 0 0 0 .4-6.77A4.9 4.9 0 0 0 8.2 5.4a3.8 3.8 0 0 0-2 7.8Z"/><path d="m12.8 13.5-2.3 4h2.5l-1.6 3.8M7.5 16.4l-.8 2.6M16.8 16.4l-.8 2.6"/>',
  snow:
    '<path d="M6.5 13.2h11a3.4 3.4 0 0 0 .4-6.77A4.9 4.9 0 0 0 8.2 5.4a3.8 3.8 0 0 0-1.7 7.8Z"/><path d="M8.5 16.2v3.6M6.9 17.1l3.2 1.8M10.1 17.1l-3.2 1.8M15.5 16.2v3.6M13.9 17.1l3.2 1.8M17.1 17.1l-3.2 1.8"/>',
  dust:
    '<path d="M3 9h11.5a2.5 2.5 0 1 0-2.2-3.6M3 13.5h15a2.4 2.4 0 1 1-2.1 3.5M4.5 18h6.5"/><circle cx="19" cy="9" r="0.8" fill="currentColor"/><circle cx="15" cy="19" r="0.8" fill="currentColor"/>',
};

const NIGHT_CLEAR_ICON =
  '<path d="M18.5 14.8A7.2 7.2 0 0 1 9.2 5.5a7.2 7.2 0 1 0 9.3 9.3Z"/><path d="M16.8 5.2v2.4M15.6 6.4H18"/>';

const TIME_OPTIONS: readonly { id: TimeOfDayMode; label: string }[] = [
  { id: "auto", label: "实时" },
  { id: "day", label: "白昼" },
  { id: "dusk", label: "黄昏" },
  { id: "night", label: "夜晚" },
];

const WEATHER_HINTS: Record<WeatherId, string> = {
  clear: "晴空高照 · 建筑与绿树影调明朗通透",
  cloudy: "云层随北京实风游移 · 光影柔和自然",
  overcast: "厚重灰白云幕 · 冷色调柔和漫射光",
  fog: "轻雾弥漫校园 · 远处塔楼渐隐入岚",
  rain: "地面湿润泛出积水反光 · 走过或骑行会溅起水花",
  storm: "暴雨电闪雷鸣 · 积水映闪电，校园路灯与窗光亮起",
  snow: "屋顶与路边覆盖积雪 · 行走留脚印、骑车留轮胎辙",
  dust: "北京春沙漫卷 · 赭黄浮尘与地表落灰笼罩校园",
};

function weatherIconSvg(weather: WeatherId, isNightClear = false): string {
  const path = isNightClear && weather === "clear" ? NIGHT_CLEAR_ICON : WEATHER_ICONS[weather];
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`;
}

function windCompassLabel(deg: number): string {
  const dirs = ["北", "东北", "东", "东南", "南", "西南", "西", "西北"];
  const idx = Math.round((((deg % 360) + 360) % 360) / 45) % 8;
  return `${dirs[idx]!}风`;
}

export interface WeatherPickerHandle {
  close(): void;
  dispose(): void;
}

export function mountWeatherPicker(
  area: HTMLElement,
  canvas: HTMLCanvasElement,
  controller: WeatherController,
): WeatherPickerHandle {
  const root = area.querySelector<HTMLElement>(".weather-select");
  if (!root) {
    return { close() {}, dispose() {} };
  }

  const toggle = root.querySelector<HTMLButtonElement>(".weather-toggle")!;
  const currentSlot = toggle.querySelector<HTMLElement>(".weather-current")!;
  const panel = root.querySelector<HTMLElement>(".weather-panel")!;
  const districtEl = panel.querySelector<HTMLElement>(".weather-district")!;
  const refreshBtn = panel.querySelector<HTMLButtonElement>(".weather-refresh")!;
  const liveSummaryEl = panel.querySelector<HTMLElement>(".weather-live-card")!;
  const liveSyncBtn = panel.querySelector<HTMLButtonElement>(".weather-live-btn")!;
  const presetsWrap = panel.querySelector<HTMLElement>(".weather-presets")!;
  const timeWrap = panel.querySelector<HTMLElement>(".weather-times")!;
  const hintEl = panel.querySelector<HTMLElement>(".weather-hint")!;

  const presetButtons = new Map<WeatherId, HTMLButtonElement>();
  for (const item of WEATHER_LIST) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "weather-chip";
    btn.dataset.weather = item.id;
    btn.innerHTML = `${weatherIconSvg(item.id)}<span>${item.label}</span>`;
    btn.title = item.summary;
    btn.onclick = (event) => {
      controller.setMode(item.id);
      if (event.detail) canvas.focus({ preventScroll: true });
    };
    presetsWrap.append(btn);
    presetButtons.set(item.id, btn);
  }

  const timeButtons = new Map<TimeOfDayMode, HTMLButtonElement>();
  for (const item of TIME_OPTIONS) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "weather-time-btn";
    btn.textContent = item.label;
    btn.onclick = (event) => {
      controller.setTimeMode(item.id);
      if (event.detail) canvas.focus({ preventScroll: true });
    };
    timeWrap.append(btn);
    timeButtons.set(item.id, btn);
  }

  liveSyncBtn.onclick = () => {
    controller.setMode("live");
  };

  refreshBtn.onclick = () => {
    void controller.refresh();
  };

  function open(value: boolean) {
    panel.hidden = !value;
    toggle.setAttribute("aria-expanded", String(value));
  }

  toggle.onclick = (event) => {
    const show = panel.hidden;
    open(show);
    if (show && !event.detail) {
      liveSyncBtn.focus();
    }
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if (panel.hidden) return;
    if (event.key === "Escape") {
      event.preventDefault();
      open(false);
      toggle.focus();
    }
  };
  root.addEventListener("keydown", onKeyDown);

  const onDocPointerDown = (event: PointerEvent) => {
    if (!panel.hidden && !root.contains(event.target as Node)) open(false);
  };
  document.addEventListener("pointerdown", onDocPointerDown);

  const onFocusOut = (event: FocusEvent) => {
    if (event.relatedTarget && !root.contains(event.relatedTarget as Node)) open(false);
  };
  root.addEventListener("focusout", onFocusOut);

  function render(state: WeatherControllerState) {
    const meta = WEATHER_BY_ID[state.weather];
    const isNightClear = state.weather === "clear" && state.timeOfDay === "night";
    const tempText = state.live ? `${Math.round(state.live.temperature)}°C` : "";
    const pillTitle =
      state.mode === "live"
        ? `${state.live?.description ?? meta.shortLabel}${tempText ? ` ${tempText}` : ""}`
        : `${meta.label}${state.timeOfDay === "night" ? " · 夜" : state.timeOfDay === "dusk" ? " · 昏" : ""}`;

    currentSlot.innerHTML = `${weatherIconSvg(state.weather, isNightClear)}<span>${pillTitle}</span>`;
    root!.dataset.weatherMode = state.mode === "live" ? "live" : "manual";
    toggle.setAttribute(
      "aria-label",
      state.mode === "live"
        ? `北京实时天气：${pillTitle}，点击切换布景`
        : `天气布景预览：${pillTitle}，点击切换`,
    );

    districtEl.textContent = `${controller.geo.district} · 北京时间 ${state.beijingTimeLabel}`;
    refreshBtn.disabled = state.loading;
    refreshBtn.classList.toggle("is-spinning", state.loading);

    liveSyncBtn.setAttribute("aria-pressed", String(state.mode === "live"));

    if (state.live) {
      const l = state.live;
      const badge =
        state.loading
          ? "正在同步…"
          : l.source === "live"
            ? "实时同步"
            : l.source === "cache"
              ? "缓存读数"
              : "离线默认";
      const metrics = [
        `体感 ${Math.round(l.apparentTemperature)}°`,
        `湿度 ${Math.round(l.humidity)}%`,
        `${windCompassLabel(l.windDirection)} ${Math.round(l.windSpeed)}km/h`,
      ];
      if (l.pm25 !== null) metrics.push(`PM2.5 ${Math.round(l.pm25)}`);
      else if (l.visibility !== null) metrics.push(`能见度 ${(l.visibility / 1000).toFixed(1)}km`);

      liveSummaryEl.innerHTML = `
        <div class="weather-live-main">
          ${weatherIconSvg(l.weather, l.weather === "clear" && !l.isDay)}
          <strong>${Math.round(l.temperature)}°C</strong>
          <div>
            <b>${l.description}</b>
            <small>${badge}${state.error && l.source !== "live" ? " · 网络受限" : ""}</small>
          </div>
        </div>
        <div class="weather-live-metrics">${metrics.map((m) => `<span>${m}</span>`).join("")}</div>
      `;
    }

    for (const [id, btn] of presetButtons) {
      const pressed = state.mode === id;
      btn.setAttribute("aria-pressed", String(pressed));
      btn.classList.toggle("is-active-scene", state.weather === id);
    }

    for (const [id, btn] of timeButtons) {
      btn.setAttribute("aria-pressed", String(state.timeMode === id));
    }

    hintEl.textContent = WEATHER_HINTS[state.weather];
  }

  const unsubscribe = controller.subscribe(render);

  return {
    close: () => open(false),
    dispose() {
      unsubscribe();
      root.removeEventListener("keydown", onKeyDown);
      root.removeEventListener("focusout", onFocusOut);
      document.removeEventListener("pointerdown", onDocPointerDown);
    },
  };
}

import { transports } from "../../avatar/transports.js";

const symbols = {
  walk: '<circle cx="15" cy="4.5" r="2"/><path d="m6 12 4-3 4-1 3 4 4 1M14 8l-2 7 4 3 1 4M12 15l-3 5-4 2"/>',
  skateboard: '<path d="M2 10l3 3h14l3-3M8 13v2m8-2v2"/><circle cx="7" cy="17" r="2"/><circle cx="17" cy="17" r="2"/>',
  scooter: '<path d="M5 18h10l3-13h3m-4 8 3 5"/><circle cx="4" cy="18" r="2"/><circle cx="20" cy="18" r="2"/>',
  balance: '<rect x="2" y="12" width="4" height="8" rx="1"/><rect x="18" y="12" width="4" height="8" rx="1"/><path d="M6 16h12m-6 0V7m-3 0h6l1-3H8l1 3Z"/>',
  bike: '<circle cx="5" cy="16" r="4"/><circle cx="19" cy="16" r="4"/><path d="M5 16l4-8 4 8H5m4-6h7m-3 6 4-8 2 8M7 8h5m5 0-1-3h4"/>',
  ebike: '<circle cx="5" cy="17" r="3"/><circle cx="19" cy="17" r="3"/><path d="m5 17 4-5h3v5H5m7-2h3l2-7 2 9M8 9h5m4-1-1-3h4"/><path d="m13 8-2 3h3l-2 3"/>',
  plane: '<path d="M12 2.5v19M12 8 3 12.5v2l9-2 9 2v-2L12 8ZM8 7.5v3.6M16 7.5v3.6M8.5 19.5l3.5-1.4 3.5 1.4"/>',
};

function icon(mode) {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${symbols[mode]}</svg>`;
}

export function mountTransportPicker(area, canvas, setTransport) {
  const picker = area.querySelector(".ride-select");
  const toggle = picker.querySelector(".ride-toggle");
  const current = toggle.querySelector(".ride-current");
  const panel = picker.querySelector(".ride-panel");
  const choices = picker.querySelector(".ride-choices");
  const jumpHint = document.querySelector("#walk-keys");
  const walkingLabel = canvas.getAttribute("aria-label");
  const fastest = Math.max(...Array.from(transports.values(), ({ speed }) => speed));
  let selected;
  const options = new Map();
  const formatSpeed = new Intl.NumberFormat("zh-CN", {
    minimumFractionDigits: 1, maximumFractionDigits: 1,
  });
  for (const [mode, { label, speed }] of transports) {
    const option = document.createElement("button");
    option.type = "button";
    const kmh = formatSpeed.format(speed * 3.6);
    option.setAttribute("aria-label", `${label}，游戏巡航速度 ${kmh} 公里每小时`);
    option.innerHTML = `${icon(mode)}<span class="ride-name">${label}</span>
      <span class="ride-track" aria-hidden="true"><i></i></span><span class="ride-speed">${kmh}</span>`;
    option.style.setProperty("--fill", `${(speed / fastest) * 100}%`);
    option.onclick = (event) => {
      if (!setTransport(mode)) return;
      select(mode);
      open(false);
      (event.detail ? canvas : toggle).focus({ preventScroll: true });
    };
    choices.append(option);
    options.set(mode, option);
  }
  function select(mode) {
    selected = mode;
    const { label } = transports.get(mode);
    current.innerHTML = `${icon(mode)}<span>${label}</span>`;
    toggle.setAttribute("aria-label", `选择载具，当前${label}`);
    for (const [key, button] of options)
      button.setAttribute("aria-pressed", String(key === mode));
    if (mode === "plane") {
      jumpHint.hidden = false;
      jumpHint.innerHTML =
        "<kbd>空格</kbd>/<kbd>C</kbd> 上升下降 · <kbd>W</kbd><kbd>S</kbd> 俯仰 · <kbd>A</kbd><kbd>D</kbd> 滚转 · <kbd>Q</kbd><kbd>E</kbd> 偏航 · <kbd>Shift</kbd> 加速 · <kbd>X</kbd> 悬停 · <kbd>R</kbd> 改平 · <kbd>V</kbd> 座舱视角";
      canvas.setAttribute(
        "aria-label",
        "北京一号飞行模式。空格与 C 上升下降，W/S 俯仰，A/D 滚转，Q/E 偏航，V 切换座舱视角，M 打开地图。",
      );
    } else if (mode === "walk") {
      jumpHint.hidden = false;
      jumpHint.innerHTML = "<kbd>空格</kbd> 跳跃 · <kbd>V</kbd> 视角";
      canvas.setAttribute("aria-label", walkingLabel);
    } else {
      jumpHint.hidden = false;
      jumpHint.innerHTML = "<kbd>V</kbd> 切换第一人称视角";
      canvas.setAttribute("aria-label", "校园骑行。方向键移动，拖动环视，按 V 切换视角，按 M 打开传送地图。");
    }
  }
  function open(value) {
    panel.hidden = !value;
    toggle.setAttribute("aria-expanded", String(value));
  }
  toggle.onclick = (event) => {
    const show = panel.hidden;
    open(show);
    if (show && !event.detail) options.get(selected).focus();
  };
  picker.addEventListener("keydown", (event) => {
    if (panel.hidden) return;
    if (event.key === "Escape") {
      event.preventDefault();
      open(false);
      toggle.focus();
      return;
    }
    const step = { ArrowUp: -1, ArrowLeft: -1, ArrowDown: 1, ArrowRight: 1 }[event.key];
    if (!step) return;
    event.preventDefault();
    event.stopPropagation();
    const buttons = Array.from(options.values());
    const focused = buttons.indexOf(event.target);
    const next = (focused + step + buttons.length) % buttons.length;
    (focused < 0 ? options.get(selected) : buttons[next]).focus();
  });
  document.addEventListener("pointerdown", (event) => {
    if (!panel.hidden && !picker.contains(event.target)) open(false);
  });
  picker.addEventListener("focusout", (event) => {
    if (event.relatedTarget && !picker.contains(event.relatedTarget)) open(false);
  });
  select("walk");
  return { close: () => open(false), sync: select };
}

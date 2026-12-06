import { campusNames, shuttleSeats } from "./routes.ts";
import type { ShuttleCampus } from "./routes.ts";
import type { ShuttleSnapshot } from "./controller.ts";

type Actions = {
  board(): void; sit(id: string): void; stand(): void; leave(): void;
  depart(): void; cycle(): void; view(): void; speed(): void;
};

const query = <E extends HTMLElement = HTMLElement>(id: string) => document.querySelector<E>("#shuttle-" + id)!;
const cornerName = (campus: ShuttleCampus) => campus === "xueyuan" ? "学院路东门" : "沙河南门";

export function mountShuttleHud(campus: ShuttleCampus, actions: Actions, canvas: HTMLElement) {
  const board = query<HTMLButtonElement>("board"), hud = query("hud");
  const status = query("status"), direction = query("direction"), speed = query("speed");
  const seats = query<HTMLSelectElement>("seats");
  const buttons = Object.fromEntries(["left", "right", "stand", "exit", "start", "cycle", "view", "rate"].map(
    (id) => [id, query<HTMLButtonElement>(id)],
  ));
  const { left, right, stand, exit, start, cycle, view, rate } = buttons;
  const startLabel = start.querySelector("span")!;
  const exitKey = exit.querySelector("kbd")!;
  let controlsKey = "";
  const setText = (node: HTMLElement, value: string) => {
    if (node.textContent !== value) node.textContent = value;
  };
  board.querySelector("span")!.textContent = `上车（前往${campusNames[campus === "shahe" ? "xueyuan" : "shahe"]}）`;
  function run(action: () => void) {
    action();
    canvas.focus({ preventScroll: true });
  }
  for (const [button, callback] of [
    [board, actions.board], [stand, actions.stand], [exit, actions.leave], [start, actions.depart],
    [cycle, actions.cycle], [view, actions.view], [rate, actions.speed],
  ] as const) button.onclick = () => run(callback);
  seats.append(new Option("选择座位", ""), ...shuttleSeats.map((seat) => new Option(seat.label, seat.id)));
  seats.onchange = () => {
    const id = seats.value;
    if (id) run(() => actions.sit(id));
  };

  return {
    update(state: ShuttleSnapshot | undefined, nearby: boolean, walking: boolean) {
      const visible = walking && Boolean(state?.onboard);
      board.hidden = !walking || !nearby;
      hud.hidden = !visible;
      hud.parentElement!.classList.toggle("is-on-shuttle", visible);
      if (!state || !visible) return;
      const routeFrom = state.leg.endsWith("arrive") ? campus === "shahe" ? "xueyuan" : "shahe" : campus;
      setText(direction, `BH207 · ${campusNames[routeFrom]} → ${campusNames[state.destination]}`);
      setText(speed, `${Math.round(state.speed * 3.6)} km/h`);
      const message = state.boarding ? "车门开启 · 请沿过道入座"
        : state.phase === "closing" ? state.locked ? "车门已关闭 · 准备发车" : "正在关闭车门"
        : state.phase === "arrived" ? `已到达${campusNames[campus]}校区 · ${state.segment} · ${state.canLeave ? "车门已打开" : "正在开启车门"}`
        : state.phase === "driving" ? state.segment
        : state.phase === "transfer" ? "校区间转场"
        : state.seatLabel ?? "沿过道走动，选择就近座位";
      setText(status, message);
      const key = [state.phase, state.canLeave, state.boarding, state.seatId, state.nearest[0]?.id, state.view, state.speedScale].join("/");
      if (controlsKey === key) return;
      controlsKey = key;
      const nearbySeats = [state.nearest[0]!, state.nearest[3]!] as const;
      [left, right].forEach((button, i) => {
        const seat = nearbySeats[i]!;
        button.hidden = !state.canLeave || Boolean(state.seatId);
        button.textContent = `坐下 · ${seat.label}`;
        button.onclick = () => run(() => actions.sit(seat.id));
      });
      stand.hidden = !state.canLeave || !state.seatId;
      exit.hidden = !state.canLeave;
      exitKey.textContent = state.phase === "arrived" ? "F" : "Esc";
      start.hidden = !state.canLeave;
      startLabel.textContent = state.phase === "arrived" ? "返程发车" : "启动发车";
      const selectable = !state.boarding && state.phase !== "closing" && state.phase !== "transfer";
      cycle.hidden = seats.hidden = !selectable;
      if (document.activeElement !== seats) seats.value = state.seatId ?? "";
      view.hidden = !state.seatId;
      view.textContent = state.view === "window" ? "跟车外景 V" : "车窗内 V";
      rate.hidden = state.phase !== "driving" && state.phase !== "closing";
      rate.textContent = `${state.speedScale}×`;
    },
  };
}

export function showShuttleTransfer(from: ShuttleCampus, to: ShuttleCampus) {
  query("transfer-text").textContent =
    `已驶出${cornerName(from)} · 经京藏高速前往${campusNames[to]}校区（约 25 km）`;
  query("transfer").hidden = false;
}

export function fadeShuttleTransfer() {
  const element = query("transfer");
  element.classList.add("shuttle-transfer-away");
  window.setTimeout(() => {
    element.hidden = true;
    element.classList.remove("shuttle-transfer-away");
  }, 420);
}

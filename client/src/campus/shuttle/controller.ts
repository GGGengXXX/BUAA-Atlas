import {
  aisle, campusNames, otherCampus, sampleShuttleRoute, shuttleDistanceAt, shuttleRoutes, shuttleSeats, shuttleStops,
  toCoachWorld,
} from "./routes.ts";
import type { ShuttleCampus, ShuttleLeg, ShuttlePoint } from "./routes.ts";
import type { TimeOfDay, WeatherId } from "../../weather/types.ts";

export type ShuttlePhase = "parked" | "aisle" | "seated" | "closing" | "driving" | "transfer" | "arrived";
export type ShuttleView = "window" | "chase";
export type ShuttleWeather = { weather: WeatherId; timeOfDay: TimeOfDay };
export type ShuttleTransfer = {
  from: ShuttleCampus; to: ShuttleCampus; seatId: string; view: ShuttleView; speedScale: 1 | 2;
  lookYaw: number; lookPitch: number; weather?: ShuttleWeather;
};
type Seat = (typeof shuttleSeats)[number];
type Input = { forward?: number; right?: number };
const findSeat = (id: string) => shuttleSeats.find((seat) => seat.id === id);
const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));
const ease = (v: number) => { const t = clamp(v, 0, 1); return t * t * (3 - 2 * t); };
const doorSeconds = 1.2;
const boardingSeconds = 1.47;
const defaultSeat = "1-lw";
const quickSeats = ["1-lw", "1-rw", "4-lw", "4-rw", "8-lw", "8-rw"];
const transferKey = "atlas.shuttle.BH207";
const weatherIds = ["clear", "cloudy", "overcast", "rain", "storm", "snow", "fog", "dust"];
const times = ["day", "dusk", "night"];

export function readShuttleArrival(campus: ShuttleCampus, storage: Pick<Storage, "getItem" | "removeItem">,
  params: URLSearchParams): ShuttleTransfer | null {
  if (params.get("shuttle") !== "arrive") return null;
  const fallback: ShuttleTransfer = {
    from: otherCampus(campus), to: campus, seatId: defaultSeat, view: "window", speedScale: 1,
    lookYaw: Math.PI * 35 / 180, lookPitch: 0,
  };
  try {
    const json = storage.getItem(transferKey);
    storage.removeItem(transferKey);
    if (!json) return fallback;
    const data = JSON.parse(json);
    if (data?.from !== fallback.from || data.to !== campus) return fallback;
    const w = data.weather;
    return {
      ...fallback,
      seatId: findSeat(data.seatId)?.id ?? fallback.seatId,
      view: data.view === "chase" ? "chase" : "window",
      speedScale: data.speedScale === 2 ? 2 : 1,
      lookYaw: Number.isFinite(data.lookYaw) ? data.lookYaw % (2 * Math.PI) : fallback.lookYaw,
      lookPitch: Number.isFinite(data.lookPitch) ? clamp(data.lookPitch, -1.38, 1.38) : 0,
      weather: weatherIds.includes(w?.weather) && times.includes(w?.timeOfDay) ? w : undefined,
    };
  } catch { return fallback; }
}

export function shuttleTransferUrl(current: string, data: ShuttleTransfer) {
  const url = new URL(current);
  if (data.to === "shahe") url.searchParams.set("campus", "shahe");
  else url.searchParams.delete("campus");
  url.searchParams.set("shuttle", "arrive");
  url.hash = "walk=" + shuttleStops[data.to].id;
  return url;
}
export function saveShuttleTransfer(storage: Pick<Storage, "setItem">, data: ShuttleTransfer) {
  storage.setItem(transferKey, JSON.stringify(data));
}

export function createShuttleController(campus: ShuttleCampus, incoming: ShuttleTransfer | null = null) {
  const stop = shuttleStops[campus];
  const destination = otherCampus(campus);
  let phase: ShuttlePhase = incoming ? "driving" : "parked";
  let leg: ShuttleLeg = `${campus}-${incoming ? "arrive" : "depart"}`;
  let view: ShuttleView = incoming?.view ?? "window";
  let speedScale: 1 | 2 = incoming?.speedScale ?? 1;
  let seat: Seat | undefined = incoming ? findSeat(incoming.seatId) ?? findSeat(defaultSeat) : undefined;
  let lookYaw = incoming?.lookYaw ?? Math.PI, lookPitch = incoming?.lookPitch ?? 0;
  let cabinX = aisle.entryX, cabinZ = 0, boarding = 0, door = 0, closing = 0, time = 0;
  let distance = 0, travelled = 0, speed = 0, steer = 0, lean = 0;

  const isOnboard = () => phase !== "parked";
  const isStopped = () => phase === "aisle" || phase === "seated" || phase === "arrived";
  const canLeave = () => isStopped() && boarding === 0 && door >= 0.999;
  const nearestSeats = () => {
    const row = clamp(1 + Math.round((cabinX - shuttleSeats[0]!.x) / 1.04), 1, 8);
    return shuttleSeats.filter((s) => s.row === row);
  };
  function look(yaw: number, pitch: number) {
    lookYaw = (lookYaw + yaw) % (2 * Math.PI);
    lookPitch = clamp(lookPitch + pitch, -1.38, 1.38);
  }
  function choose(next: Seat) {
    seat = next;
    cabinX = next.x;
    cabinZ = 0;
    lookYaw = next.yaw;
    lookPitch = 0;
    if (phase === "aisle") phase = "seated";
  }
  function sit(id?: string) {
    if (!isOnboard() || phase === "transfer" || phase === "closing" || boarding > 0) return false;
    const nearest = nearestSeats();
    const next = id ? findSeat(id) : nearest[Math.sin(lookYaw) >= 0 ? 0 : 3];
    if (!next) return false;
    choose(next);
    return true;
  }
  function board() {
    if (isOnboard()) return false;
    phase = "aisle";
    leg = `${campus}-depart`;
    boarding = boardingSeconds;
    cabinX = aisle.entryX; cabinZ = 0;
    lookYaw = Math.PI; lookPitch = 0;
    view = "window"; seat = undefined;
    time = distance = speed = steer = lean = 0;
    return true;
  }
  function stand() {
    if (!canLeave() || !seat) return false;
    cabinX = seat.x; cabinZ = 0; seat = undefined;
    if (phase === "seated") phase = "aisle";
    view = "window";
    return true;
  }
  function leave(): ShuttlePoint | null {
    if (!canLeave()) return null;
    phase = "parked";
    seat = undefined;
    return stop.exit;
  }
  function depart() {
    if (!canLeave()) return false;
    if (!seat) sit();
    phase = "closing";
    leg = `${campus}-depart`;
    closing = 0;
    time = distance = speed = steer = lean = 0;
    return true;
  }
  function advance(dt: number, input: Input = {}) {
    if (!Number.isFinite(dt) || dt <= 0) return;
    if (phase === "parked") {
      door = Math.max(0, door - dt * 1.65);
      return;
    }
    if (isStopped()) {
      door = Math.min(1, door + dt / doorSeconds);
      boarding = Math.max(0, boarding - dt);
      lean *= Math.exp(-7 * dt);
      steer *= Math.exp(-8 * dt);
    }
    const forward = input.forward ?? 0, right = input.right ?? 0;
    if (canLeave() && !seat) {
      cabinX = clamp(cabinX + (-Math.cos(lookYaw) * forward - Math.sin(lookYaw) * right) * dt * 1.42, aisle.minX, aisle.maxX);
      cabinZ = clamp(cabinZ + (Math.sin(lookYaw) * forward - Math.cos(lookYaw) * right) * dt * 1.42, -aisle.halfWidth, aisle.halfWidth);
    } else if (seat) look(-right * dt * 1.52, forward * dt * 1.14);
    if (phase === "closing") {
      closing += dt;
      door = Math.max(0, 1 - closing / doorSeconds);
      if (closing >= doorSeconds + 0.24) phase = "driving";
      return;
    }
    if (phase !== "driving") return;
    const route = shuttleRoutes[leg], previous = distance;
    time = Math.min(route.duration, time + dt * speedScale);
    distance = shuttleDistanceAt(route, time);
    travelled += distance - previous;
    const nextSpeed = (distance - previous) / (dt * speedScale);
    const acceleration = (nextSpeed - speed) / dt;
    lean += (clamp(-acceleration * 0.0032, -0.033, 0.033) - lean) * Math.min(1, dt * 4);
    speed = nextSpeed;
    const curvature = sampleShuttleRoute(route, distance).curvature;
    steer += (clamp(-Math.atan(curvature * 6.96), -0.48, 0.48) - steer) * Math.min(1, dt * 7);
    if (time >= route.duration) {
      phase = leg.endsWith("depart") ? "transfer" : "arrived";
      if (phase === "arrived") speed = 0;
    }
  }
  function snapshot() {
    const cruise = phase === "driving" || phase === "transfer";
    const segment = cruise ? sampleShuttleRoute(shuttleRoutes[leg], distance) : null;
    const point = segment?.point ?? stop.point, yaw = segment?.yaw ?? stop.yaw;
    const emerge = boarding > 0 ? ease((boardingSeconds - boarding - 0.43) / (boardingSeconds - 0.43)) : 1;
    const eyeX = seat?.x ?? (boarding > 0 ? -4.56 + (cabinX + 4.56) * emerge : cabinX);
    return {
      phase, leg, point, yaw, view, speedScale, lookYaw, lookPitch, speed, steer, lean, travelled, distance,
      onboard: isOnboard(), boarding: boarding > 0,
      doorOpen: ease(door), stopped: isStopped(),
      canLeave: canLeave(), seatId: seat?.id, seatLabel: seat?.label, nearest: nearestSeats(),
      eye: [eyeX, seat?.y ?? (1.66 + (aisle.eyeY - 1.66) * emerge),
        seat?.z ?? (boarding > 0 ? -1.92 + (cabinZ + 1.92) * emerge : cabinZ)] as const,
      destination: leg.endsWith("arrive") ? campus : destination,
      segment: segment?.name ?? stop.name,
      live: boarding > 0 || phase === "driving" || phase === "closing" || (phase === "parked" ? door > 0 : door < 1),
      locked: phase === "closing" && door === 0,
    };
  }
  return {
    campus, stop, destination, snapshot, isOnboard, look, advance, board, sit, stand, leave, depart,
    canBoard(point: ShuttlePoint, floor = 0) {
      const doorPoint = toCoachWorld(stop.point, stop.yaw, -4.57, -1.28);
      return !isOnboard() && Math.abs(floor) < 0.45 && Math.hypot(point[0] - doorPoint[0], point[1] - doorPoint[1]) <= 10;
    },
    cycleSeat() {
      const i = quickSeats.indexOf(seat?.id ?? "");
      return sit(quickSeats[(i + 1) % quickSeats.length]);
    },
    toggleView() { if (seat) view = view === "window" ? "chase" : "window"; },
    toggleSpeed() { speedScale = speedScale === 1 ? 2 : 1; },
    transfer(weather?: ShuttleWeather): ShuttleTransfer | null {
      return phase === "transfer" ? {
        from: campus, to: destination, seatId: seat?.id ?? defaultSeat, view, speedScale, lookYaw, lookPitch, weather,
      } : null;
    },
    seek(fraction: number) {
      if (phase !== "driving" && phase !== "closing") return false;
      door = 0;
      phase = "driving";
      time = clamp(fraction, 0, 1) * shuttleRoutes[leg].duration;
      distance = shuttleDistanceAt(shuttleRoutes[leg], time);
      travelled = distance;
      return true;
    },
    get destinationName() { return campusNames[destination]; },
  };
}
export type ShuttleController = ReturnType<typeof createShuttleController>;
export type ShuttleSnapshot = ReturnType<ShuttleController["snapshot"]>;

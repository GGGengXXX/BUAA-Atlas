import assert from "node:assert/strict";
import test from "node:test";
import { areas as xAreas, buildings as xBuildings } from "../client/src/campus/data/geography.js";
import { newMainObstaclePoints } from "../client/src/campus/places/newmain/newmain-stairs.js";
import { newMainBusStopObstacles } from "../client/src/campus/places/newmain/newmain-bus-stop-plan.ts";
import { northPortalSupports, podiumParts } from "../client/src/campus/places/newmain/podium.js";
import { axisBarriers } from "../client/src/campus/places/axis/axis-refinements.js";
import {
  areas as sAreas, buildings as sBuildings, local, rect, shaheBusStop, southGate,
} from "../client/src/shahe/data/campus.ts";
import { inside, isWalkable as shaheWalkable, shaheFloorAt } from "../client/src/shahe/navigation.ts";
import { isWalkable as xueyuanWalkable } from "../client/src/campus/engine/walk-network.js";
import { startWalking } from "../client/src/campus/engine/walk.js";
import {
  createShuttleController, readShuttleArrival, saveShuttleTransfer, shuttleTransferUrl,
} from "../client/src/campus/shuttle/controller.ts";
import {
  aisle, sampleShuttleRoute, shuttleDistanceAt, shuttleRoutes, shuttleSeats, shuttleStops, toCoachWorld,
} from "../client/src/campus/shuttle/routes.ts";

const rectangle = (a, b, c, d) => [[a, b], [c, b], [c, d], [a, d]];
const gateYaw = Math.PI / 2 + 0.036;
const eastGateLocal = ([x, z]) => [
  Math.cos(gateYaw) * (x - 1054) - Math.sin(gateYaw) * (z - 262.6),
  Math.sin(gateYaw) * (x - 1054) + Math.cos(gateYaw) * (z - 262.6),
];
const gateRectangle = (...bounds) => rectangle(...bounds).map(([x, z]) => toCoachWorld([1054, 262.6], gateYaw, x, z));
const xObstacles = [
  ...xBuildings.filter((b) => b.id !== "r7940925-p1"), ...xAreas.filter((a) => a.kind === "water"),
  ...podiumParts, ...northPortalSupports, ...axisBarriers,
  ...newMainObstaclePoints.map((points) => ({ points })),
  ...newMainBusStopObstacles.filter((b) => !b.name.includes("BH207")),
  { name: "东门校名石", points: gateRectangle(-5.9, -0.80, 5.9, 0.8) },
  { name: "东门花坛", points: gateRectangle(-7.48, 0, 7.48, 4.27) },
  ...[-1, 1].flatMap((side) => [[5.93, 7.25], [11.86, 17.78]].map(([a, b]) => ({
    name: "东门栅栏", points: gateRectangle(side * a, -1.15, side * b, -0.62),
  }))),
];
const sObstacles = [
  ...sBuildings, ...sAreas.filter((a) => a.kind === "water"),
  ...southGate.towers.map(([u, , w]) => ({
    name: "南门门楼及 3.45 米低梁", points: rect(u - w / 2, southGate.v - 2.24, u + w / 2, southGate.v + 2.24),
  })),
  { name: "沙河南门校名石", points: rect(15.6, 509.15, 38.2, 512.42) },
  { name: "大钟基座", points: rect(22.4, 327.3, 25.4, 330.3) },
];
const bounds = (ring) => {
  const x = ring.map((p) => p[0]), z = ring.map((p) => p[1]);
  return [Math.min(...x), Math.min(...z), Math.max(...x), Math.max(...z)];
};
const close = (a, b) => a[0] <= b[2] && a[1] <= b[3] && b[0] <= a[2] && b[1] <= a[3];
const cross = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
function overlaps(a, b) {
  return a.some((p) => inside(p, b)) || b.some((p) => inside(p, a)) ||
    a.some((p, i) => b.some((q, j) => {
      const r = a[(i + 1) % a.length], s = b[(j + 1) % b.length];
      return cross(p, r, q) * cross(p, r, s) < 0 && cross(q, s, p) * cross(q, s, r) < 0;
    }));
}

test("四段路线按弧长连续，车身和外摆后视镜避开建筑、车站及门洞低梁", () => {
  const gates = {
    "xueyuan-depart": [eastGateLocal, 0, -11.86, -7.25],
    "xueyuan-arrive": [eastGateLocal, 0, 7.25, 11.86],
    "shahe-arrive": [local, southGate.v, 49.1, 54.45],
    "shahe-depart": [local, southGate.v, -0.95, 4.5],
  };
  for (const [leg, route] of Object.entries(shuttleRoutes)) {
    const [frame, plane, low, high] = gates[leg];
    const obstacles = (leg.startsWith("xueyuan") ? xObstacles : sObstacles)
      .map(({ name, id, points }) => ({ name: name || id, points, box: bounds(points) }));
    let crossing = false;
    let previous;
    // 以半米间隔核查整辆车，覆盖每 2 米的验收采样并减少狭窄门洞漏检。
    for (let distance = 0; distance <= route.length; distance += 0.5) {
      const pose = sampleShuttleRoute(route, distance);
      const { point, tangent, yaw } = pose;
      if (previous) {
        assert.ok(Math.hypot(point[0] - previous.point[0], point[1] - previous.point[1]) <= 0.51, leg);
        assert.ok(tangent[0] * previous.tangent[0] + tangent[1] * previous.tangent[1] > 0.93, leg);
        if ((frame(previous.point)[1] - plane) * (frame(point)[1] - plane) <= 0) {
          const sideToSide = [-1.66, 1.66].map((z) => frame(toCoachWorld(point, yaw, 0, z))[0]);
          assert.ok(Math.min(...sideToSide) > low && Math.max(...sideToSide) < high, `${leg} 门洞净宽`);
          crossing = true;
        }
      }
      previous = pose;
      for (const dimensions of [[-5.9, -1.28, 5.9, 1.28], [-5.8, -1.66, -5.25, 1.66]]) {
        const body = rectangle(...dimensions).map(([x, z]) => toCoachWorld(point, yaw, x, z));
        const box = bounds(body);
        for (const obstacle of obstacles)
          if (close(box, obstacle.box)) assert.ok(!overlaps(body, obstacle.points), `${leg} ${distance} 米 · ${obstacle.name}`);
      }
    }
    assert.ok(crossing, `${leg} 须通过指定门洞`);
    assert.ok(Math.abs(shuttleDistanceAt(route, route.duration) - route.length) < 1e-7);
  }
});

function runUntil(bus, phase, seconds = 55) {
  for (let i = 0; i < seconds * 20 && bus.snapshot().phase !== phase; i++) bus.advance(0.05);
  assert.equal(bus.snapshot().phase, phase);
}
function storedSession() {
  const cache = new Map();
  return { getItem: (k) => cache.get(k) ?? null, setItem: (k, v) => cache.set(k, v), removeItem: (k) => cache.delete(k) };
}

test("学院路上车选座、关门、跨校区续接天气与视角，沙河停靠后可走动并下车", () => {
  const bus = createShuttleController("xueyuan");
  assert.equal(shuttleSeats.length, 32);
  assert.equal(new Set(shuttleSeats.map(({ id }) => id)).size, 32);
  assert.ok(bus.canBoard(shuttleStops.xueyuan.exit));
  assert.ok(!bus.canBoard([938.9, 572.4]));
  assert.ok(bus.board());
  bus.advance(0.56);
  assert.ok(bus.snapshot().boarding && bus.snapshot().doorOpen > 0 && bus.snapshot().doorOpen < 1);
  assert.equal(bus.depart(), false);
  bus.advance(0.94);
  assert.equal(bus.snapshot().doorOpen, 1);
  for (let i = 0; i < 26; i++) bus.advance(0.05, { forward: 1 });
  assert.ok(bus.snapshot().eye[0] > aisle.entryX + 1);
  assert.ok(bus.sit("3-lw"));
  assert.deepEqual(bus.snapshot().eye.slice(1), [2.26, 0.88]);
  bus.look(2.5, 0.28);
  assert.ok(bus.snapshot().lookYaw > 2.5);
  assert.ok(bus.stand());
  assert.ok(bus.sit("4-rw"));
  bus.look(-0.5, 0.24);
  bus.toggleView();
  bus.toggleSpeed();
  const seated = bus.snapshot();
  assert.ok(bus.depart());
  bus.advance(0.6);
  assert.equal(bus.snapshot().phase, "closing");
  assert.ok(bus.snapshot().doorOpen < 1);
  assert.equal(bus.leave(), null);
  runUntil(bus, "driving", 3);
  assert.equal(bus.snapshot().doorOpen, 0);
  runUntil(bus, "transfer", 24);
  assert.ok(bus.snapshot().point[0] > 1084);
  const weather = { weather: "snow", timeOfDay: "night" };
  const payload = bus.transfer(weather);
  const storage = storedSession();
  saveShuttleTransfer(storage, payload);
  const old = "https://example.test/atlas/?quality=high&weather=snow&time=night#walk=newmain-bus-stop";
  const url = new URL(shuttleTransferUrl(old, payload));
  assert.equal(url.searchParams.get("campus"), "shahe");
  assert.equal(url.searchParams.get("quality"), "high");
  assert.equal(url.searchParams.get("time"), "night");
  assert.equal(url.hash, "#walk=bus-stop");
  const incoming = readShuttleArrival("shahe", storage, url.searchParams);
  assert.deepEqual(incoming.weather, weather);
  assert.equal(incoming.seatId, seated.seatId);
  const atShahe = createShuttleController("shahe", incoming);
  const state = atShahe.snapshot();
  assert.deepEqual(state.eye, seated.eye);
  assert.equal(state.view, seated.view);
  assert.equal(state.lookYaw, seated.lookYaw);
  assert.equal(state.lookPitch, seated.lookPitch);
  assert.equal(state.speedScale, 2);
  assert.equal(state.doorOpen, 0);
  runUntil(atShahe, "arrived", 24);
  assert.equal(atShahe.leave(), null);
  atShahe.advance(1.3);
  assert.equal(atShahe.snapshot().doorOpen, 1);
  assert.ok(atShahe.stand());
  assert.ok(atShahe.sit("1-lw"));
  const exit = atShahe.leave();
  assert.deepEqual(exit, shuttleStops.shahe.exit);
  assert.ok(shaheWalkable(exit));
  assert.equal(shaheFloorAt(...exit), shaheBusStop.platformHeight);
  assert.equal(atShahe.snapshot().phase, "parked");
  atShahe.advance(0.8);
  assert.equal(atShahe.snapshot().doorOpen, 0);
});

test("沙河可直接搭乘返程，到学院路原泊位后开门，并可从默认到达链接续接", () => {
  const bus = createShuttleController("shahe");
  assert.ok(bus.board());
  bus.advance(1.5);
  assert.ok(bus.depart());
  assert.equal(bus.snapshot().seatId, "1-lw");
  runUntil(bus, "transfer");
  const transfer = bus.transfer();
  const url = new URL(shuttleTransferUrl("https://example.invalid/?campus=shahe", transfer));
  assert.ok(!url.searchParams.has("campus"));
  assert.equal(url.hash, "#walk=newmain-bus-stop");
  const fallback = readShuttleArrival("xueyuan", storedSession(), url.searchParams);
  assert.equal(fallback.seatId, "1-lw");
  const last = createShuttleController("xueyuan", fallback);
  runUntil(last, "arrived");
  assert.deepEqual(last.snapshot().point, shuttleStops.xueyuan.point);
  last.advance(1.3);
  assert.ok(xueyuanWalkable(last.leave()));
});

test("步行引擎把乘车键盘事件交给校车，并在下车后恢复地面位姿", (t) => {
  const nodes = new Map(), listeners = new Map();
  globalThis.window = { addEventListener: (name, callback) => listeners.set(name, callback) };
  globalThis.document = {
    createElement: () => ({ style: {} }),
    querySelector(selector) {
      if (selector === "dialog[open]") return null;
      if (!nodes.has(selector)) nodes.set(selector, { style: {}, getContext: () => ({}) });
      return nodes.get(selector);
    },
    addEventListener() {},
  };
  t.after(() => { delete globalThis.window; delete globalThis.document; });
  const shuttle = createShuttleController("shahe");
  const stop = { id: "bus-stop", name: "沙河校车站", point: shuttleStops.shahe.exit };
  const walker = startWalking({
    shuttle,
    schedule() {},
    active: () => true,
    campus: { stops: [stop], floorAt: shaheFloorAt, isWalkable: shaheWalkable },
  });
  walker.go(stop.id, stop);
  assert.ok(walker.canBoardShuttle());
  function key(key, down = true) {
    let prevented = false;
    listeners.get(down ? "keydown" : "keyup")({
      key, target: { tagName: "CANVAS" }, preventDefault() { prevented = true; },
    });
    assert.ok(prevented, key);
  }
  key("f");
  assert.ok(shuttle.isOnboard());
  let time = 50;
  for (let i = 0; i < 35; i++) walker.tick(time += 50);
  key("w");
  for (let i = 0; i < 13; i++) walker.tick(time += 50);
  key("w", false);
  assert.ok(shuttle.snapshot().eye[0] > aisle.entryX + 0.7);
  key("f");
  assert.ok(shuttle.snapshot().seatId);
  key("v");
  assert.equal(shuttle.snapshot().view, "chase");
  assert.equal(walker.tick(time += 50).live, true);
  key("Escape");
  assert.ok(!shuttle.isOnboard());
  assert.deepEqual(walker.overview(), [...stop.point, shaheBusStop.platformHeight]);
});

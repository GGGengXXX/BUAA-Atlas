import assert from "node:assert/strict";
import test from "node:test";
import { startWalking } from "../dist/walk.js";

function campusControls(t) {
  const noop = () => {};
  // The minimap still renders on walking ticks. Only the input and movement matter here.
  const brush = new Proxy({}, { get: () => noop });
  const pad = {
    setPointerCapture: noop,
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 100, height: 100 }),
  };
  const element = { style: {}, getContext: () => brush };
  const listeners = new Map();
  const previousDocument = globalThis.document,
    previousWindow = globalThis.window;
  t.after(() => {
    if (previousDocument === undefined) delete globalThis.document;
    else globalThis.document = previousDocument;
    if (previousWindow === undefined) delete globalThis.window;
    else globalThis.window = previousWindow;
  });
  globalThis.document = {
    querySelector: (selector) =>
      selector === "dialog[open]"
        ? null
        : selector === "#walk-pad"
          ? pad
          : element,
    getElementById: () => element,
    createElement: () => element,
    addEventListener: noop,
  };
  globalThis.window = {
    addEventListener: (name, handler) => listeners.set(name, handler),
  };
  const walker = startWalking({ schedule: noop, active: () => true });
  let time = 0;
  const tick = () => walker.tick((time += 16));
  const key = (type, key, options = {}) =>
    listeners.get(type)({
      key,
      target: { tagName: "CANVAS" },
      preventDefault: noop,
      ...options,
    });
  return { walker, pad, tick, key };
}

const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

test("campus movement eases into a turn, brakes, and clears held inputs on teleport", (t) => {
  const { walker, pad, tick, key } = campusControls(t);
  walker.go("main");
  const initial = tick();
  assert.equal(initial.iso || initial.eye, false);
  key("keydown", "w");
  const first = tick();
  assert.ok(
    distance(initial, first) > 0 && distance(initial, first) < 2.65 * 0.016,
  );
  assert.ok(Math.abs(first.avatarYaw - initial.avatarYaw) < 1);
  for (let i = 0; i < 25; i++) tick();
  const cruising = tick(),
    end = tick();
  assert.ok(Math.abs(distance(cruising, end) / 0.016 - 2.65) < 0.02);
  key("keyup", "w");
  for (let i = 0; i < 60; i++) tick();
  const stopped = tick();
  assert.ok(distance(stopped, end) < 0.15);
  assert.equal(stopped.live, false);
  assert.equal(stopped.motion, 0);
  pad.onpointerdown({ clientX: 51, clientY: 50, pointerId: 1 });
  assert.equal(distance(stopped, tick()), 0);
  pad.onpointerdown({ clientX: 88, clientY: 50, pointerId: 1 });
  for (let i = 0; i < 28; i++) tick();
  const run = tick();
  assert.ok(distance(run, tick()) / 0.016 > 5.7);
  key("keydown", "s");
  walker.go("main");
  const landed = tick();
  assert.equal(distance(initial, landed), 0);
  assert.equal(landed.live, false);
  assert.equal(distance(landed, tick()), 0);
  walker.cameraView();
  walker.go("library");
  assert.equal(tick().iso, true);
});

test("Space jumps once per ground press and keeps horizontal momentum in the air", (t) => {
  const { walker, tick, key } = campusControls(t);
  walker.go("main");
  const start = tick();
  key("keydown", " ", { code: "Space", target: { tagName: "BUTTON" } });
  assert.equal(tick().jumpHeight, 0);

  key("keydown", " ", { code: "Space" });
  const airborne = tick();
  assert.ok(airborne.jumpHeight > 0 && airborne.live);
  assert.equal(distance(start, airborne), 0);
  key("keyup", " ");
  key("keydown", " ");
  const arc = Array.from({ length: 60 }, tick);
  const apex = Math.max(...arc.map((state) => state.jumpHeight));
  assert.ok(apex > 0.49 && apex < 0.52);
  assert.equal(arc.filter((state) => state.landing === 1).length, 1);
  assert.equal(arc.at(-1).live, false);
  key("keydown", " ", { repeat: true });
  assert.equal(tick().jumpHeight, 0);
  key("keyup", " ");

  key("keydown", "d");
  key("keydown", "Shift");
  for (let i = 0; i < 15; i++) tick();
  key("keydown", " ");
  const takeoff = tick();
  key("keyup", "d");
  const flying = Array.from({ length: 10 }, tick).at(-1);
  assert.ok(flying.jumpHeight > takeoff.jumpHeight);
  assert.ok(distance(takeoff, flying) > 0.75);
  walker.go("main");
  const reset = tick();
  assert.equal(reset.jumpHeight, 0);
  assert.equal(reset.landing, 0);
  assert.equal(distance(start, reset), 0);
});

test("riding increases keyboard and route speeds, then eases back to the walking pose", (t) => {
  const { walker, tick, key } = campusControls(t);
  const speeds = [
    ["walk", 2.65, 4], ["skateboard", 4.6, 4.6], ["scooter", 5.5, 5.5],
    ["balance", 5.9, 5.9], ["bike", 6.5, 6.5], ["ebike", 8.3, 8.3],
  ];
  for (const [transport, manualSpeed, routeSpeed] of speeds) {
    walker.go("main");
    assert.equal(walker.setTransport(transport), true);
    const first = tick();
    const riding = transport !== "walk";
    if (transport === "skateboard") assert.ok(first.rideBlend > 0 && first.rideBlend < 1);

    key("keydown", "d");
    for (let i = 0; i < 26; i++) tick();
    const before = tick(), after = tick();
    assert.ok(Math.abs(distance(before, after) / 0.016 - manualSpeed) < 0.03);
    if (riding)
      assert.ok(Math.abs(after.rideDistance - before.rideDistance - distance(before, after)) < 1e-8);
    key("keyup", "d");

    walker.go("main");
    const start = tick();
    const point = [start.x + 1, start.z - 3];
    assert.equal(walker.navigateTo("test-route", { name: "测试终点", point }), true);
    assert.ok(Math.abs(distance(start, tick()) / 0.016 - routeSpeed) < 1e-8);
    const arrived = Array.from({ length: 80 }, tick).at(-1);
    assert.ok(Math.hypot(arrived.x - point[0], arrived.z - point[1]) < 1e-8);
    assert.equal(arrived.rideMode, riding ? transport : null);
    assert.equal(arrived.live, false);
  }

  key("keydown", " ");
  assert.equal(tick().jumpHeight, 0);
  key("keyup", " ");
  assert.equal(walker.setTransport("walk"), true);
  const dismount = tick();
  assert.equal(dismount.rideMode, "ebike");
  assert.ok(dismount.rideBlend > 0 && dismount.rideBlend < 1 && dismount.live);
  const onFoot = Array.from({ length: 20 }, tick).at(-1);
  assert.equal(onFoot.rideMode, null);
  assert.equal(onFoot.rideBlend, 0);
  key("keydown", " ");
  assert.ok(tick().jumpHeight > 0);
});

import assert from "node:assert/strict";
import test from "node:test";
import { startWalking } from "../dist/walk.js";

test("campus movement eases into a turn, brakes, and clears held inputs on teleport", (t) => {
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
  const key = (type, key) =>
    listeners.get(type)({
      key,
      target: { tagName: "CANVAS" },
      preventDefault: noop,
    });
  const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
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

import assert from "node:assert/strict";
import test from "node:test";
import { startWalking } from "../client/src/campus/engine/walk.js";
import { tdForwardYaw, tdStages, tdStageStart } from "../client/src/campus/places/td-challenge.ts";
import { fiveResidenceHeight, fiveRoomPoint } from "../client/src/campus/places/student-five/student-five-plan.js";
import { isWalkable } from "../client/src/campus/engine/walk-network.js";

function campusControls(t, campus) {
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
  const walker = startWalking({ schedule: noop, notify: noop, active: () => true, campus });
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

test("walking reports court velocity and lets a manual turn interrupt shot framing", (t) => {
  const { walker, tick, key } = campusControls(t);
  walker.go("basketball-rack");
  const start = tick();
  assert.equal(Math.hypot(start.vx, start.vz), 0);
  key("keydown", "w");
  const moving = tick();
  assert.ok(moving.vz > 0);
  assert.ok(Math.abs(moving.vz - (moving.z - start.z) / 0.016) < 1e-8);
  walker.go("basketball-rack");
  const reset = tick();
  assert.equal(Math.hypot(reset.vx, reset.vz), 0);
  const hoop = { x: reset.x, z: reset.z - 6, y: 3.05 };
  walker.frameTarget(hoop);
  const turning = tick();
  assert.ok(turning.bearing > 0 && turning.bearing < reset.bearing);
  const framed = Array.from({ length: 40 }, tick).at(-1);
  assert.ok(Math.abs(framed.bearing) < 0.01);
  walker.frameTarget({ ...hoop, x: reset.x + 4 });
  tick();
  walker.look(12, 0);
  const manual = tick().bearing;
  assert.equal(Array.from({ length: 40 }, tick).at(-1).bearing, manual);
});

test("Q turns left and E turns right in all walking views", (t) => {
  const { walker, tick, key } = campusControls(t);
  walker.go("main");
  for (const view of ["follow", "iso", "eye"]) {
    const before = tick();
    assert.equal(before.iso, view === "iso");
    assert.equal(before.eye, view === "eye");

    key("keydown", "q");
    const left = tick();
    key("keyup", "q");
    assert.ok(left.bearing > before.bearing, `Q should turn left in ${view} view`);

    key("keydown", "e");
    const right = tick();
    key("keyup", "e");
    assert.ok(right.bearing < left.bearing, `E should turn right in ${view} view`);
    walker.cameraView();
  }
});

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

test("the student can sit, sleep and return to the same clear aisle on upper floors", (t) => {
  const { walker, tick, key } = campusControls(t);
  walker.go("main");
  assert.equal(walker.useFurniture("sit"), false);
  const seventh = fiveResidenceHeight(7);
  walker.go("five-room", { point: fiveRoomPoint, floor: seventh, heading: Math.PI });
  const before = tick();
  assert.ok(before.canRest);
  assert.ok(walker.useFurniture("sit"));
  const seated = tick();
  assert.equal(seated.rest.kind, "sit");
  assert.equal(seated.floor, seventh);
  assert.ok(isWalkable([seated.x, seated.z], seated.floor));
  assert.equal(walker.setTransport("bike"), false);
  assert.equal(walker.useFurniture("sleep"), false);
  assert.ok(walker.useFurniture("stand"));
  assert.equal(tick().rest, null);

  assert.ok(walker.useFurniture("sleep"));
  const sleeping = tick();
  assert.equal(sleeping.rest.kind, "sleep");
  assert.equal(sleeping.floor, seventh);
  assert.equal(distance(seated, sleeping), 0);
  key("keydown", "w");
  assert.equal(tick().rest, null);
  key("keyup", "w");

  assert.ok(walker.useFurniture("sleep"));
  walker.go("main");
  assert.equal(tick().rest, null);
  assert.equal(tick().canRest, false);
});

test("dragging and zooming while resting move only the rest camera", (t) => {
  const { walker, tick, key } = campusControls(t);
  walker.go("five-room", { point: fiveRoomPoint, floor: fiveResidenceHeight(7), heading: Math.PI });
  for (const kind of ["sit", "sleep"]) {
    assert.ok(walker.useFurniture(kind));
    const before = tick();
    assert.equal(before.rest.orbitYaw, 0);
    assert.equal(before.rest.orbitPitch, 0);
    walker.look(-30, 40);
    walker.zoom(1.2);
    const after = tick();
    assert.equal(after.rest.kind, kind);
    assert.equal(after.rest.orbitYaw, 0.18);
    assert.equal(after.rest.orbitPitch, 0.12);
    assert.equal(after.rest.zoom, 1.2);
    assert.equal(after.bearing, before.bearing);
    assert.equal(distance(before, after), 0);
    assert.equal(after.floor, before.floor);
    key("keydown", "q");
    const leftOrbit = tick().rest.orbitYaw;
    key("keyup", "q");
    assert.ok(leftOrbit > 0.18);
    key("keydown", "e");
    assert.ok(tick().rest.orbitYaw < leftOrbit);
    key("keyup", "e");
    assert.ok(walker.useFurniture("stand"));
    const standing = tick();
    assert.equal(standing.rest, null);
    assert.equal(standing.bearing, before.bearing);
    assert.equal(standing.distance, before.distance);
  }
});

test("沙河步行控制使用独立地标、碰撞与高度", (t) => {
  const main = { id: "main", name: "沙河主楼", point: [440, 504], heading: 0, explicitCamera: "eye" };
  const target = { id: "ground", name: "北侧路面", point: [440, 500] };
  let planned;
  const { walker, tick } = campusControls(t, {
    stops: [main],
    planBuildings: [], roads: [{ points: [main.point, target.point] }], areas: [],
    floorAt: () => 0,
    routeBetween(from, to) {
      planned = [from, to];
      return planned;
    },
    slideMove: ([x, z], dx, dz) => [x + dx, Math.max(502, z + dz)],
  });
  walker.go("main");
  const start = tick();
  assert.deepEqual([start.x, start.z, start.floor], [440, 504, 0]);
  assert.ok(start.eye && !start.inLift);
  assert.equal(walker.navigateTo("ground", target), true);
  for (let i = 0; i < 80; i++) tick();
  const end = tick();
  assert.deepEqual(planned, [main.point, target.point]);
  assert.deepEqual([end.x, end.z, end.floor], [440, 502, 0]);
});

test("airplane supports ascent, descent, pitch, roll, yaw, hover, indoor guard and safe dismount", (t) => {
  const { walker, tick, key } = campusControls(t);
  // Cannot take off indoors inside Student 5 residence.
  walker.go("five-room", { point: fiveRoomPoint, floor: fiveResidenceHeight(7), heading: Math.PI });
  assert.equal(walker.setTransport("plane"), false);

  // Switch to airplane outdoors at Main Building square.
  walker.go("main");
  assert.equal(walker.setTransport("plane"), true);
  const parked = tick();
  assert.equal(parked.rideMode, "plane");
  assert.equal(parked.flight.airborne, false);
  assert.equal(parked.flight.gearDeploy, 1);

  // Ascend with Space and retract tricycle landing gear above 3.5m.
  key("keydown", " ", { code: "Space" });
  for (let i = 0; i < 45; i++) tick();
  const climbed = tick();
  assert.ok(climbed.flight.airborne);
  assert.ok(climbed.flight.altitude > 6, `altitude ${climbed.flight.altitude}`);
  assert.ok(climbed.flight.gearDeploy < 0.7);
  key("keyup", " ", { code: "Space" });

  // Pitch up (W) and pitch down (S).
  key("keydown", "w");
  for (let i = 0; i < 20; i++) tick();
  const pitchedUp = tick();
  assert.ok(pitchedUp.flight.pitch > 0.25, `pitch up ${pitchedUp.flight.pitch}`);
  key("keyup", "w");

  key("keydown", "s");
  for (let i = 0; i < 40; i++) tick();
  const pitchedDown = tick();
  assert.ok(pitchedDown.flight.pitch < -0.15, `pitch down ${pitchedDown.flight.pitch}`);
  key("keyup", "s");

  // Roll left (A) and roll right (D), with coordinated bank turn.
  const yawBeforeRoll = pitchedDown.flight.yaw;
  key("keydown", "a");
  for (let i = 0; i < 20; i++) tick();
  const rolledLeft = tick();
  assert.ok(rolledLeft.flight.roll > 0.35, `roll left ${rolledLeft.flight.roll}`);
  assert.ok(rolledLeft.flight.yaw > yawBeforeRoll, "left roll carves left turn");
  key("keyup", "a");

  key("keydown", "d");
  for (let i = 0; i < 40; i++) tick();
  const rolledRight = tick();
  assert.ok(rolledRight.flight.roll < -0.25, `roll right ${rolledRight.flight.roll}`);
  key("keyup", "d");

  // Level quickly with R, then test pure yaw left (Q) and yaw right (E).
  key("keydown", "r");
  for (let i = 0; i < 30; i++) tick();
  const levelled = tick();
  assert.ok(Math.abs(levelled.flight.pitch) < 0.08 && Math.abs(levelled.flight.roll) < 0.08);
  key("keyup", "r");

  const yawStart = levelled.flight.yaw;
  key("keydown", "q");
  for (let i = 0; i < 15; i++) tick();
  const yawedLeft = tick();
  assert.ok(yawedLeft.flight.yaw > yawStart + 0.25);
  key("keyup", "q");

  key("keydown", "e");
  for (let i = 0; i < 30; i++) tick();
  const yawedRight = tick();
  assert.ok(yawedRight.flight.yaw < yawStart - 0.15);
  key("keyup", "e");

  // Boost (Shift) and brake/hover (X).
  key("keydown", "Shift");
  for (let i = 0; i < 40; i++) tick();
  const boosted = tick();
  assert.ok(boosted.flight.airspeed > 25, `boosted speed ${boosted.flight.airspeed}`);
  key("keyup", "Shift");

  key("keydown", "x");
  for (let i = 0; i < 50; i++) tick();
  const hovered = tick();
  assert.ok(hovered.flight.airspeed < 2, `hover speed ${hovered.flight.airspeed}`);
  key("keyup", "x");

  // Descend with C reduces altitude cleanly.
  const altBeforeDescend = hovered.flight.altitude;
  key("keydown", "c");
  for (let i = 0; i < 20; i++) tick();
  const descended = tick();
  assert.ok(descended.flight.altitude < altBeforeDescend - 1.5);
  key("keyup", "c");

  // Switching to walk while airborne safely returns player to walkable ground.
  assert.equal(walker.setTransport("walk"), true);
  const dismounted = tick();
  assert.equal(dismounted.flight, null);
  assert.ok(isWalkable([dismounted.x, dismounted.z], dismounted.floor));
});


test("TD 线的 F 和空格逐道翻墙，退出攀爬回到起脚点", (t) => {
  const { walker, tick, key } = campusControls(t);
  const [vault, ladder] = tdStages;
  function tap(k) {
    key("keydown", k);
    key("keyup", k);
  }
  function advance(frames) {
    let state;
    for (let i = 0; i < frames; i++) state = tick();
    return state;
  }
  walker.go("ground", { point: tdStageStart(vault), heading: tdForwardYaw });
  tap("f");
  const first = advance(24);
  assert.equal(first.tdPose.motion, "vault");
  assert.ok(first.floor > 0.9);
  advance(36);
  key("keydown", "w");
  advance(56);
  key("keyup", "w");
  tap(" ");
  const second = advance(24);
  assert.equal(second.tdPose.motion, "vault");
  assert.ok(second.floor > 0.9);
  assert.ok(second.z > first.z + 3);

  const start = tdStageStart(ladder);
  walker.go("ground", { point: start, heading: tdForwardYaw });
  tap("f");
  key("keydown", "w");
  const climbing = advance(66);
  assert.ok(climbing.floor > 1);
  assert.equal(climbing.tdPose.motion, "climb");
  key("keyup", "w");
  assert.equal(advance(12).floor, climbing.floor);
  tap("Escape");
  const grounded = tick();
  assert.deepEqual([grounded.x, grounded.z, grounded.floor], [...start, 0]);
  assert.equal(grounded.tdPose, undefined);
});

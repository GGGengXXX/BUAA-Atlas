import assert from "node:assert/strict";
import test from "node:test";
import { createStudent } from "../client/src/avatar/student.js";
import { bicycleCrank } from "../client/src/avatar/ride-vehicles.js";
import { Vector3 } from "three";
import { fiveExampleRoom, fiveResidenceHeight } from "../client/src/campus/places/student-five/student-five-plan.js";

function studentWithCanvas(t) {
  const document = globalThis.document;
  globalThis.document = {
    createElement: () => ({
      getContext: () => ({
        createRadialGradient: () => ({ addColorStop() {} }),
        fillRect() {},
      }),
    }),
  };
  t.after(() => {
    if (document === undefined) delete globalThis.document;
    else globalThis.document = document;
  });

  return createStudent();
}

test("student shoes plant, lift and return to level when movement stops", (t) => {
  const { group, pose } = studentWithCanvas(t);
  const shoes = ["left-shoe", "right-shoe"].map((name) => group.getObjectByName(name));
  const vertex = new Vector3();
  const sole = (shoe) => {
    const mesh = shoe.children[0];
    const positions = mesh.geometry.attributes.position;
    let lowest = Infinity;
    for (let i = 0; i < positions.count; i++) {
      vertex.fromBufferAttribute(positions, i).applyMatrix4(mesh.matrixWorld);
      lowest = Math.min(lowest, vertex.y);
    }
    return lowest;
  };
  const near = (a, b) => assert.ok(Math.abs(a - b) < 0.00001, `${a} ≈ ${b}`);
  const floor = 0.48;
  const animate = (phase, motion, stride, floorAt = () => floor, jump = {}) => {
    pose({ x: 8, z: 12 - phase * stride, avatarYaw: 0, phase, motion, stride, clock: 0, ...jump },
      floor, floorAt);
    group.updateMatrixWorld(true);
  };

  animate(0.16, 1, 1.10);
  const plantedZ = shoes[0].getWorldPosition(vertex).z;
  animate(0.28, 1, 1.10);
  near(shoes[0].getWorldPosition(vertex).z, plantedZ);
  near(sole(shoes[0]), floor);
  assert.ok(sole(shoes[1]) > floor + 0.05);

  for (const [motion, stride] of [[1, 1.10], [2, 2.04]]) {
    for (let frame = 0; frame < 60; frame++) {
      animate(frame / 60, motion, stride);
      const lowest = Math.min(...shoes.map(sole));
      assert.ok(lowest >= floor - 0.00001);
      if (motion === 1) near(lowest, floor);
    }
  }

  animate(0.28, 1, 1.10, (x) => floor + (x < 8 ? 0.13 : 0));
  near(sole(shoes[0]), floor + 0.13);
  animate(0.25, 0, 0, () => floor, { jumpHeight: 0.5, jumpProgress: 0.5 });
  for (const shoe of shoes) assert.ok(sole(shoe) > floor + 0.5);
  animate(0.25, 0, 0, () => floor, { landing: 0.5 });
  for (const shoe of shoes) {
    near(sole(shoe), floor);
    assert.ok(shoe.parent.rotation.x < -0.5);
  }
  animate(0.25, 0, 0);
  for (const shoe of shoes) near(sole(shoe), floor);
});

test("only the selected vehicle renders, with rolling wheels and its own foot motion", (t) => {
  const { group, pose } = studentWithCanvas(t);
  const bicycle = group.getObjectByName("bicycle");
  const electric = group.getObjectByName("electric-bike");
  const shoes = ["left-shoe", "right-shoe"].map((name) => group.getObjectByName(name));
  const animate = (rideMode, rideDistance, rideLean = 0) => {
    pose({ x: 0, z: 0, avatarYaw: 0, phase: 0.25, stride: 0, motion: 0, clock: 0,
      rideMode, rideDistance, rideLean, rideBlend: rideMode ? 1 : 0 }, 0);
    group.updateMatrixWorld(true);
  };
  const foot = (i) => shoes[i].getWorldPosition(new Vector3());

  animate("bike", 0);
  assert.ok(bicycle.visible && !electric.visible);
  assert.ok(Math.abs(foot(1).y - foot(0).y - 2 * bicycleCrank.radius) < 1e-8);
  animate("bike", 1);
  const bikeWheel = bicycle.getObjectByName("front-wheel");
  assert.ok(Math.abs(bikeWheel.rotation.x + 1 / bikeWheel.position.y) < 1e-8);
  assert.ok(foot(0).z > bicycleCrank.z && foot(1).z < bicycleCrank.z);
  animate("bike", 1, 0.15);
  assert.ok(foot(0).x < -0.15 && foot(1).x < 0.05);

  animate("ebike", 0);
  assert.ok(!bicycle.visible && electric.visible);
  const restingFeet = [foot(0), foot(1)];
  animate("ebike", 2);
  assert.deepEqual([foot(0), foot(1)], restingFeet);
  const electricWheel = electric.getObjectByName("front-wheel");
  assert.ok(Math.abs(electricWheel.rotation.x + 2 / electricWheel.position.y) < 1e-8);

  animate(null, 0);
  assert.ok(!bicycle.visible && !electric.visible);
  assert.ok(foot(0).y < 0.1 && foot(1).y < 0.1);
});

test("standing rides roll their wheels, and only the kick-powered rides push off", (t) => {
  const { group, pose } = studentWithCanvas(t);
  const modes = ["balance", "scooter", "skateboard", "bicycle", "electric-bike"];
  const left = group.getObjectByName("left-shoe");
  const right = group.getObjectByName("right-shoe");
  const animate = (rideMode, rideDistance, rideLean = 0) => {
    pose({ x: 0, z: 0, avatarYaw: 0, phase: 0.25, stride: 1.1, motion: 1, clock: 0,
      rideMode, rideDistance, rideLean, rideBlend: 1 }, 0);
    group.updateMatrixWorld(true);
  };
  for (const [mode, kickDistance] of [["balance", 2.6], ["scooter", 2.6], ["skateboard", 2.16]]) {
    animate(mode, 0);
    const standingLeft = left.getWorldPosition(new Vector3());
    const standingRight = right.getWorldPosition(new Vector3());
    animate(mode, kickDistance);
    assert.deepEqual(modes.filter((name) => group.getObjectByName(name).visible), [mode]);
    const wheel = group.getObjectByName(mode).getObjectByName("rolling-wheel");
    assert.ok(Math.abs(wheel.rotation.x + kickDistance / wheel.position.y) < 1e-8);
    assert.ok(left.getWorldPosition(new Vector3()).distanceTo(standingLeft) < 1e-8);
    const pushing = right.getWorldPosition(new Vector3());
    if (mode === "balance") {
      assert.deepEqual(pushing, standingRight);
      animate(mode, kickDistance, 0.16);
      const up = new Vector3(0, 1, 0).transformDirection(group.getObjectByName(mode).matrixWorld);
      assert.ok(up.distanceTo(new Vector3(0, 1, 0)) < 1e-8);
    } else {
      assert.ok(pushing.x > standingRight.x + 0.08);
      assert.ok(pushing.y < standingRight.y - 0.045);
    }
  }
  pose({ rest: { kind: "sit", point: [0, 0], yaw: 0, height: 0.44 } }, 0);
  assert.ok(modes.every((name) => !group.getObjectByName(name).visible));
  assert.equal(right.rotation.y, 0);
});

test("the furniture poses seat both feet, raise the student onto the bed, and restore walking", (t) => {
  const { group, pose } = studentWithCanvas(t);
  const station = fiveExampleRoom.beds[0];
  const floor = fiveResidenceHeight(7);
  const shoes = ["left-shoe", "right-shoe"].map((name) => group.getObjectByName(name));
  const stance = { x: station.stand[0], z: station.stand[1], avatarYaw: 0, phase: 0.25,
    motion: 0, stride: 0, clock: 0 };
  const draw = (rest) => {
    pose({ ...stance, rest }, floor);
    group.updateMatrixWorld(true);
  };
  draw({ kind: "sit", ...station.sit });
  assert.equal(group.position.y, floor);
  for (const shoe of shoes) {
    assert.ok(shoe.parent.parent.rotation.x > 1);
    assert.ok(Math.abs(shoe.getWorldPosition(new Vector3()).y - floor - 0.083) < 1e-8);
  }
  draw({ kind: "sleep", ...station.sleep });
  assert.ok(group.position.y > floor + station.beddingHeight);
  for (const shoe of shoes) assert.ok(shoe.getWorldPosition(new Vector3()).y > floor + 1.8);
  draw();
  assert.equal(group.position.y, floor);
  for (const shoe of shoes) assert.ok(shoe.getWorldPosition(new Vector3()).y < floor + 0.1);
});

import assert from "node:assert/strict";
import test from "node:test";
import { canWalkSegment, isWalkable, routeBetween, slideMove } from "../client/src/campus/engine/walk-network.js";
import { walkingHeight } from "../client/src/campus/engine/walking-height.js";
import {
  threeElevatorAt, threeEntry, threeFloors, threeLiftPoint, threeLocation, threeOutside, threeSouthDoors,
  threeSouthWall, threeSpawn, threeVerified, threeWorld,
} from "../client/src/campus/places/teaching/teaching-three/plan.ts";

function walk(points, height) {
  assert.ok(points?.length >= 2, "缺少步行路线");
  let position = points[0];
  const heights = new Set([height]);
  for (const target of points.slice(1)) {
    for (let ticks = 0; ; ticks++) {
      const dx = target[0] - position[0], dz = target[1] - position[1];
      const distance = Math.hypot(dx, dz);
      if (distance < 1e-6) break;
      const travel = Math.min(1, 0.112 / distance);
      const next = slideMove(position, dx * travel, dz * travel, height);
      assert.ok(ticks < 2000 && Math.hypot(next[0] - position[0], next[1] - position[1]) > 1e-7,
        `人物卡在 ${position.map((n) => n.toFixed(2))}, 标高 ${height}, 目标 ${target}`);
      position = next;
      height = walkingHeight(...position, height);
      heights.add(height);
    }
  }
  return { position, height, heights };
}

test("三号楼五个南侧门可以从校园走进走出，门侧实墙保持碰撞", () => {
  assert.equal(threeVerified, false);
  assert.equal(threeSouthDoors.length, 5);
  const ground = threeFloors[0].y;
  for (const { u, secondary } of threeSouthDoors) {
    const outside = threeWorld(u, secondary ? threeSouthWall + 1.72 : 2.72);
    const inside = threeWorld(u, threeSouthWall - 1.24);
    assert.ok(isWalkable(outside));
    assert.ok(canWalkSegment(outside, inside));
    const entered = walk([outside, inside], 0);
    assert.equal(entered.height, ground);
    assert.equal(threeLocation(...entered.position, ground)?.level, 1);
    assert.equal(walk([inside, outside], ground).height, 0);
  }
  assert.equal(isWalkable(threeWorld(8.1, threeSouthWall - 0.25), ground), false);
});

test("西、中、东三组楼梯在一到四层之间逐级双向通行", () => {
  for (const [i, floor] of threeFloors.slice(0, -1).entries()) {
    assert.equal(floor.stairs.length, 3);
    for (const stair of floor.stairs) {
      const points = stair.path.map((point) => threeWorld(...point));
      const next = threeFloors[i + 1].y;
      const result = walk(points, floor.y);
      assert.equal(result.height, next, stair.name);
      assert.ok(result.heights.size >= 20, `${stair.name}没有经过逐级踏面`);
      assert.equal(walk([...points].reverse(), next).height, floor.y);
    }
  }
  const cross = routeBetween(threeOutside, threeLiftPoint, 0, threeFloors[3].y);
  assert.equal(walk(cross, 0).height, threeFloors[3].y);
  assert.equal(walk([...cross].reverse(), threeFloors[3].y).height, 0);
});

test("一至四层的电梯可从走廊进入及离开，每间有编号的教室都能往返", () => {
  assert.deepEqual(threeFloors.map((floor) => floor.classrooms.length), [22, 9, 9, 5]);
  for (const { number, y, classrooms } of threeFloors) {
    assert.equal(threeElevatorAt(...threeLiftPoint, y), number);
    assert.ok(isWalkable(threeLiftPoint, y));
    for (const { name, inside, outside } of classrooms) {
      const entry = threeWorld(...inside), hallway = threeWorld(...outside);
      assert.deepEqual(threeSpawn(number, name).point, entry);
      assert.ok(canWalkSegment(hallway, entry, y), `${name} 的门口`);
      const route = routeBetween(threeLiftPoint, entry, y, y);
      assert.ok(route, `${name} 的电梯到教室路线`);
      const entered = walk(route, y);
      assert.equal(threeLocation(...entered.position, entered.height).label, `${name} 教室`);
      const returned = walk([...route].reverse(), y);
      assert.equal(threeElevatorAt(...returned.position, returned.height), number);
    }
  }
  assert.equal(threeElevatorAt(...threeEntry, threeFloors[0].y), 0);
});

test("二层门厅挑空、四层翼楼和课桌碰撞不会被误当成楼面", () => {
  const [one, two, three, four] = threeFloors;
  assert.ok(isWalkable(threeWorld(0, -12), one.y));
  assert.ok(!isWalkable(threeWorld(0, -12), two.y));
  assert.ok(!canWalkSegment(threeWorld(0, -17.8), threeWorld(0, -12), two.y));
  assert.ok(isWalkable(threeWorld(-46, -18), three.y));
  assert.ok(!isWalkable(threeWorld(-46, -18), four.y));
  assert.ok(!isWalkable(threeWorld(two.desks[0].x, two.desks[0].z), two.y));
});

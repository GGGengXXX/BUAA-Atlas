import test from "node:test";
import assert from "node:assert/strict";
import { canWalkSegment, isWalkable, routeBetween, slideMove } from "../client/src/campus/engine/walk-network.js";
import { walkingHeight } from "../client/src/campus/engine/walking-height.js";
import {
  decks, entryRun, entryStairs, grandstandPoint, tierStairs,
} from "../client/src/campus/places/stadium/grandstand-plan.ts";
import { stadiumClock, stadiumGates } from "../client/src/campus/places/stadium/perimeter.ts";

test("体育馆北门台阶通向观众入口的平台", () => {
  const route = [[747, 618], [747, 626], [747, 629], [747, 634], [747, 636]];
  assert.equal(walkingHeight(...route[0]), 0);
  assert.equal(walkingHeight(...route.at(-1)), 3.6);
  for (let i = 1; i < route.length; i++) {
    assert.ok(walkingHeight(...route[i]) > walkingHeight(...route[i - 1]));
    assert.ok(canWalkSegment(route[i - 1], route[i]));
  }
  assert.equal(canWalkSegment(route.at(-1), [747, 637.15], 3.6), false);
  assert.equal(isWalkable([747, 640], 3.6), false);
});

test("游泳馆临街门槛与上方平台各用自己的标高", () => {
  assert.ok(canWalkSegment([654, 621], [654, 631]));
  assert.equal(walkingHeight(654, 631, 0), 0.09);
  assert.equal(canWalkSegment([654, 631], [654, 634], 0.09), false);
  assert.ok(canWalkSegment([654, 631], [654, 634], 4.05));
  assert.ok(canWalkSegment([683, 631], [683, 634], 4.05));
  assert.equal(walkingHeight(654, 634, 0.09), 0);
  assert.equal(walkingHeight(654, 634, 4.05), 4.05);
  assert.ok(walkingHeight(683, 629) > walkingHeight(683, 626));
  assert.equal(isWalkable([654, 642], 0.09), false);
});

function walkGrandstand(from, to, floor) {
  assert.ok(canWalkSegment(from, to, floor), `无法通行 ${from} → ${to} @ ${floor}`);
  const steps = Math.max(1, Math.ceil(Math.hypot(to[0] - from[0], to[1] - from[1]) / 0.10));
  let point = from;
  for (let i = 1; i <= steps; i++) {
    const next = from.map((value, j) => value + (to[j] - value) * i / steps);
    const actual = slideMove(point, next[0] - point[0], next[1] - point[1], floor);
    assert.ok(Math.hypot(actual[0] - next[0], actual[1] - next[1]) < 1e-5);
    point = actual;
    floor = walkingHeight(...point, floor);
  }
  return floor;
}

test("体育场西看台的四处入口和八条分区梯可双向通行", () => {
  for (const v of entryStairs) {
    const ground = grandstandPoint(entryRun + 0.8, v), front = grandstandPoint(-1.15, v);
    assert.equal(walkGrandstand(ground, front, 0), decks[0].y);
    assert.equal(walkGrandstand(front, ground, decks[0].y), 0);
  }
  for (const v of tierStairs) {
    const front = grandstandPoint(-1.15, v), middle = grandstandPoint(-9.7, v);
    const rear = grandstandPoint(-18, v);
    assert.equal(walkGrandstand(front, middle, decks[0].y), decks[1].y);
    assert.equal(walkGrandstand(middle, rear, decks[1].y), decks[2].y);
    assert.equal(walkGrandstand(rear, middle, decks[2].y), decks[1].y);
    assert.equal(walkGrandstand(middle, front, decks[1].y), decks[0].y);
  }
});

test("看台选点路线经过楼梯，栏杆和首层外墙阻挡捷径", () => {
  const street = grandstandPoint(entryRun + 0.8, -22);
  const rear = grandstandPoint(-18, -46);
  const roof = decks[2].y;
  for (const [start, end, floor, expected] of [[street, rear, 0, roof], [rear, street, roof, 0]]) {
    const route = routeBetween(start, end, floor, expected);
    assert.ok(route?.length > 3);
    let y = floor;
    for (let i = 1; i < route.length; i++)
      y = walkGrandstand(route[i - 1], route[i], y);
    assert.equal(y, expected);
  }
  assert.equal(isWalkable(grandstandPoint(-1.1, -10)), false);
  assert.equal(canWalkSegment(grandstandPoint(2, -10), grandstandPoint(-1, -10)), false);
  assert.equal(canWalkSegment(grandstandPoint(-1, -10), grandstandPoint(2, -10), decks[0].y), false);
  assert.equal(canWalkSegment(grandstandPoint(-18, -46), grandstandPoint(-19, -46), roof), false);
  assert.equal(canWalkSegment(grandstandPoint(-9.7, 0), grandstandPoint(-11.5, 0), decks[1].y), false);
  assert.equal(isWalkable(grandstandPoint(-20, -41)), false);
});

test("斜视下沿西看台梯道走到边缘仍能上下楼，横向输入可踏入座席", () => {
  const aisle = -22;
  const origin = grandstandPoint(0, 0);
  for (const [startU, offset, floor, destinationFloor, direction] of [
    [-9.7, 0, decks[1].y, decks[2].y, -1],
    [-12.7, 0.80, 6.46, decks[2].y, -1],
    [-18, 0, decks[2].y, decks[1].y, 1],
  ]) {
    const input = grandstandPoint(direction * 0.08 * Math.cos(0.53), 0.08 * Math.sin(0.53))
      .map((value, axis) => value - origin[axis]);
    let point = grandstandPoint(startU, aisle + offset);
    let y = floor;
    for (let i = 0; i < 180 && Math.abs(y - destinationFloor) > 1e-6; i++) {
      point = slideMove(point, ...input, y, true);
      y = walkingHeight(...point, y);
    }
    assert.ok(Math.abs(y - destinationFloor) < 1e-6, `梯道边缘停在标高 ${y}`);
  }

  const step = grandstandPoint(-12.7, aisle + 0.80);
  const seat = grandstandPoint(-12.7, aisle + 0.94);
  const input = seat.map((value, axis) => value - step[axis]);
  assert.deepEqual(slideMove(step, ...input, 6.46, true), seat);
});

test("田径场四处入口连通外围步道，南北围栏和钟塔基座有碰撞", () => {
  for (const { id, outside, inside, road } of stadiumGates) {
    assert.ok(canWalkSegment(outside, inside), id);
    assert.ok(canWalkSegment(inside, outside), id);
    assert.ok(routeBetween(road, inside), id);
  }
  assert.equal(canWalkSegment([445, 608], [445, 624]), false);
  assert.equal(canWalkSegment([440, 802], [440, 789]), false);
  assert.equal(isWalkable(stadiumClock.center), false);
  assert.ok(routeBetween([486.6, 598.8], [449, 701]));
});

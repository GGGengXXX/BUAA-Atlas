import test from "node:test";
import assert from "node:assert/strict";
import { canWalkSegment, isWalkable } from "../client/src/campus/engine/walk-network.js";
import { walkingHeight } from "../client/src/campus/engine/walking-height.js";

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

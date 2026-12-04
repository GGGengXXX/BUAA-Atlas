import assert from "node:assert/strict";
import test from "node:test";
import { canWalkSegment, isWalkable, routeBetween, slideMove } from "../dist/walk-network.js";
import { areas } from "../dist/geography.js";
import { inside } from "../dist/terrain.js";

test("the dry foot of the rockery blocks walking independently of the water", () => {
  const foot = [528, 335];
  const pond = areas.find((a) => a.id === "r11949167");
  assert.equal(inside(foot, pond.points), false);
  assert.equal(isWalkable(foot), false);
  const path = [526, 335];
  assert.ok(isWalkable(path));
  assert.equal(canWalkSegment(path, foot), false);
  const stopped = slideMove(path, 2, 0);
  assert.ok(isWalkable(stopped));
  assert.ok(stopped[0] < foot[0]);
});

test("the west bank remains open in both directions past the rockery", () => {
  const path = [[510.8, 336.5], [516.8, 336], [523.9, 339.3], [527.3, 345.3]];
  for (const points of [path, [...path].reverse()]) {
    for (let i = 1; i < points.length; i++)
      assert.ok(canWalkSegment(points[i - 1], points[i]));
    const route = routeBetween(points[0], points.at(-1));
    assert.ok(route);
    let length = 0;
    for (let i = 1; i < route.length; i++) {
      const [x, z] = route[i - 1], [u, v] = route[i];
      assert.ok(canWalkSegment(route[i - 1], route[i]));
      length += Math.hypot(x - u, z - v);
    }
    assert.ok(length < 30);
  }
});

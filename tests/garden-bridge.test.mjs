import test from "node:test";
import assert from "node:assert/strict";
import {
  bridgeWorld as p, bridgeLocal, gardenCrossing, bridgeLength,
  halfSpan, steps, tread, rise, apron,
} from "../dist/garden-bridge-plan.js";
import { canWalkSegment, isWalkable, routeBetween, slideMove } from "../dist/walk-network.js";
import { walkingHeight } from "../dist/walking-height.js";

test("both lakeside paths connect across the bridge in both directions", () => {
  const [west, east] = gardenCrossing.points;
  for (const [a, b] of [[west, east], [east, west]]) {
    assert.ok(canWalkSegment(a, b));
    assert.deepEqual(routeBetween(a, b), [a, b]);
    let pos = a, height = 0;
    for (let i = 1; i <= 250; i++) {
      const next = slideMove(pos, (b[0] - a[0]) / 250, (b[1] - a[1]) / 250, height);
      const nextHeight = walkingHeight(...next, height);
      assert.ok(Math.abs(nextHeight - height) <= rise + 1e-6);
      pos = next;
      height = nextHeight;
    }
    assert.ok(Math.hypot(pos[0] - b[0], pos[1] - b[1]) < 1e-6);
    assert.ok(height < 1e-6);
  }
});

test("both stair flights follow the rendered treads and meet a level crown", () => {
  for (const sign of [-1, 1]) {
    assert.ok(walkingHeight(...p(sign * bridgeLength / 2)) < 1e-6);
    for (let i = 0; i < steps; i++) {
      const u = sign * (halfSpan - (i + 0.5) * tread);
      assert.equal(walkingHeight(...p(u)), apron + (i + 1) * rise);
    }
  }
  assert.equal(walkingHeight(...p(0)), apron + steps * rise);
});

test("railings and open water block sideways movement even at the crown", () => {
  for (const sign of [-1, 1]) {
    assert.equal(isWalkable(p(0, sign * 2)), false);
    assert.equal(canWalkSegment(p(0), p(0, sign * 60)), false);
    assert.equal(canWalkSegment(p(-24, sign * 4), p(25, sign * 4)), false);
    const pos = slideMove(p(0), 0, sign * 4, walkingHeight(...p(0)));
    assert.ok(Math.abs(bridgeLocal(...pos)[1]) <= 1.361);
  }
});

test("navigation from the southeast path to the west bank uses the crossing", () => {
  const route = routeBetween([586, 325], [535, 306]);
  assert.ok(route);
  let length = 0;
  for (let i = 1; i < route.length; i++) {
    const a = route[i - 1], b = route[i];
    assert.ok(canWalkSegment(a, b));
    length += Math.hypot(a[0] - b[0], a[1] - b[1]);
  }
  assert.ok(length < 80);
});

import assert from "node:assert/strict";
import test from "node:test";
import { canWalkSegment, isWalkable } from "../client/src/campus/engine/walk-network.js";
import { walkingHeight } from "../client/src/campus/engine/walking-height.js";
import { museumAccess, museumEntryWorld } from "../client/src/campus/places/museum-access.js";

test("博物馆正门的八级台阶和两条坡道到达同一高度", () => {
  const { threshold, landing, steps, ramp, cheek } = museumAccess;
  const floor = (x, z) => walkingHeight(...museumEntryWorld(x, z));
  assert.ok(canWalkSegment(museumEntryWorld(0, 10), museumEntryWorld(0, 1.45)));
  assert.equal(floor(0, 10), 0);
  for (let i = 0; i < steps.count; i++) {
    const z = landing.front + (i + 0.5) * steps.tread;
    assert.ok(Math.abs(floor(0, z) - (1 - i / steps.count) * threshold) < 1e-8);
  }
  assert.equal(floor(0, 1.45), threshold);
  for (const side of [-1, 1]) {
    const z = (ramp.back + ramp.front) / 2;
    assert.ok(canWalkSegment(museumEntryWorld(side * (ramp.outer + 1), z), museumEntryWorld(0, z)));
    assert.ok(Math.abs(floor(side * (ramp.inner + ramp.outer) / 2, z) - threshold / 2) < 1e-8);
    assert.equal(isWalkable(museumEntryWorld(side * cheek.center, cheek.back + 1)), false);
  }
});

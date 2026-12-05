import assert from "node:assert/strict";
import test from "node:test";
import { mainPassages, campusWalkingRoads } from "../client/src/campus/places/main/main-passages.js";
import {
  isWalkable,
  canWalkSegment,
  routeBetween,
  slideMove,
} from "../client/src/campus/engine/walk-network.js";
import { neighborhoodViews } from "../client/src/campus/data/neighborhoods.js";
import { walkingHeight } from "../client/src/campus/engine/walking-height.js";
import { mainWorld, forecourtTrees, forecourtLamps } from "../client/src/campus/places/main/main-front-plan.js";

test("Main forecourt keeps the stair approach open and blocks trunks and lamps", () => {
  assert.ok(canWalkSegment(mainWorld(0, 18), mainWorld(0, 1)));
  assert.equal(walkingHeight(...mainWorld(0, 12)), 0);
  for (let i = 0; i < 9; i++) {
    const height = walkingHeight(...mainWorld(0, 9.88 - i * 0.4));
    assert.ok(Math.abs(height - (i + 1) * 0.18) < 1e-6);
  }
  assert.equal(walkingHeight(...mainWorld(0, 4)), 1.62);
  for (const [u, v] of [...forecourtTrees, ...forecourtLamps])
    assert.equal(isWalkable(mainWorld(u, v)), false);
});

const gap = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
function traverse(a, b) {
  const route = routeBetween(a, b);
  assert.ok(route, "missing route " + JSON.stringify([a, b]));
  let p = a,
    total = 0;
  for (const end of route.slice(1)) {
    assert.ok(canWalkSegment(p, end));
    const begin = p,
      delta = gap(begin, end),
      steps = Math.ceil(delta / 0.33);
    for (let i = 1; i <= steps; i++) {
      const q = begin.map((n, k) => n + ((end[k] - n) * i) / steps);
      p = slideMove(p, q[0] - p[0], q[1] - p[1]);
      assert.ok(gap(p, q) < 0.002, "movement caught at " + p);
    }
    total += delta;
  }
  assert.ok(gap(p, b) < 0.002);
  return total;
}
test("Both streets pass under the occupied upper corridors in both directions", () => {
  for (const [a, b, limit] of [
    [[862.4, 197.4], [942.6, 194.5], 82],
    [[796.8, 356.4], [885.7, 353.5], 91],
  ]) {
    assert.ok(traverse(a, b) < limit);
    assert.ok(traverse(b, a) < limit);
  }
  for (const { supports } of mainPassages)
    for (const { points } of supports) {
      const center = points.reduce(
        (a, p) => a.map((x, i) => x + p[i] / points.length),
        [0, 0],
      );
      assert.equal(isWalkable(center), false);
    }
});
test("Roads drawn around the old main building and the new west courtyard walk are continuous", () => {
  for (const road of campusWalkingRoads)
    for (let i = 1; i < road.points.length; i++) {
      const a = road.points[i - 1],
        b = road.points[i];
      if (a[0] > 785 && a[0] < 1035 && a[1] > 145 && a[1] < 389)
        assert.ok(canWalkSegment(a, b), road.id);
    }
  assert.ok(traverse([874.3, 650], [877.5, 751.3]) < 105);
});
test("Short courtyard clicks stay local; the bakery is connected from Main and both door approaches", () => {
  assert.ok(traverse([845, 285], [854, 290]) < 11);
  assert.ok(traverse([902, 283], [911, 288]) < 11);
  const counter = neighborhoodViews.find((p) => p.id === "bakery").point;
  assert.ok(traverse([920.3, 274.2], counter) < 800);
  assert.ok(traverse(counter, [564.55, 524.6]) < 22);
  assert.ok(traverse(counter, [570.1, 525.35]) < 23);
  assert.ok(walkingHeight(569.98, 523.4) > 0);
  assert.equal(isWalkable([570, 517]), false);
});

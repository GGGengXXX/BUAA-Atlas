import assert from "node:assert/strict";
import test from "node:test";
import { walkingHeight } from "../client/src/campus/engine/walking-height.js";
import { canWalkSegment, routeBetween, slideMove } from "../client/src/campus/engine/walk-network.js";
import {
  NEW_MAIN_CONCOURSE_BRIDGES, NEW_MAIN_CONCOURSE_FLOORS, newMainConcourseLanding,
} from "../client/src/campus/places/newmain/newmain-concourse.js";
import {
  newMainNorthFoot, newMainRoofHeight, newMainTopLanding,
} from "../client/src/campus/places/newmain/newmain-stairs.js";
import { northPortal, northPortalSupports } from "../client/src/campus/places/newmain/podium.js";

test("北门洞净宽 57 米，中轴通行而两侧门墩阻挡穿越", () => {
  const [nw, ne, se, sw] = northPortal;
  const mix = (a, b) => a.map((value, i) => (value + b[i]) / 2);
  const width = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  assert.ok(Math.abs(width(nw, ne) - 57) < 0.001);
  assert.ok(Math.abs(width(sw, se) - 57) < 0.001);
  const middle = mix(mix(nw, ne), mix(sw, se));
  assert.ok(canWalkSegment(newMainNorthFoot, middle, 0));
  for (const { points } of northPortalSupports) {
    const pier = mix(mix(points[0], points[1]), mix(points[2], points[3]));
    assert.equal(canWalkSegment(middle, pier, 0), false);
  }
});

test("新主楼二至六层的七座走廊均可到达，北门洞不跨越", () => {
  const wings = [..."ABCDEFG"].map(newMainConcourseLanding);
  for (const { height } of NEW_MAIN_CONCOURSE_FLOORS) {
    assert.equal(canWalkSegment(wings[0], wings.at(-1), height), false);
    for (const start of wings) {
      assert.equal(walkingHeight(...start, height), height);
      for (const end of wings) {
        const route = routeBetween(start, end, height, height);
        assert.ok(route);
        assert.ok(route.slice(1).every((point, i) => canWalkSegment(route[i], point, height)));
      }
    }
  }
  assert.equal(routeBetween(wings[0], wings[2], 9, 12.7), null);
});

function moveAlong(route, initialFloor) {
  let [from] = route;
  let floor = initialFloor;
  for (const to of route.slice(1)) {
    const steps = Math.max(1, Math.ceil(Math.hypot(to[0] - from[0], to[1] - from[1]) / 0.15));
    const dx = (to[0] - from[0]) / steps, dz = (to[1] - from[1]) / steps;
    for (let step = 0; step < steps; step++) {
      const next = slideMove(from, dx, dz, floor);
      assert.ok(Math.hypot(next[0] - from[0] - dx, next[1] - from[1] - dz) < 0.001);
      from = next;
      floor = walkingHeight(...from, floor);
    }
  }
  return floor;
}

test("二层桥口与平台和北台阶双向连通，出入口两侧保持碰撞", () => {
  for (const { point, deckPoint } of NEW_MAIN_CONCOURSE_BRIDGES)
    assert.ok(canWalkSegment(point, deckPoint, newMainRoofHeight));
  assert.equal(canWalkSegment([873.721288, 678.157758], [873.724172, 678.237706], newMainRoofHeight), false);
  for (const wing of "ABCDEFG") {
    const inside = newMainConcourseLanding(wing);
    for (const [outside, floor] of [[newMainNorthFoot, 0], [newMainTopLanding, newMainRoofHeight]]) {
      const outward = routeBetween(inside, outside, newMainRoofHeight, floor);
      const inward = routeBetween(outside, inside, floor, newMainRoofHeight);
      assert.ok(outward && inward, wing);
      assert.equal(moveAlong(outward, newMainRoofHeight), floor, wing);
      assert.equal(moveAlong(inward, floor), newMainRoofHeight, wing);
    }
  }
  const step = newMainNorthFoot.map((value, i) => value + (newMainTopLanding[i] - value) * (44 / 64.1));
  const lowerCourt = [894.7, 675.8];
  const onStair = walkingHeight(...step, 0);
  assert.ok(onStair > 0 && onStair < newMainRoofHeight);
  const stairRoute = routeBetween(step, lowerCourt, onStair, 0);
  assert.ok(stairRoute);
  assert.equal(moveAlong(stairRoute, onStair), 0);
});

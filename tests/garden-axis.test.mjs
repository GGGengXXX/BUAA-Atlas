import test from "node:test";
import assert from "node:assert/strict";
import {
  center,
  huts,
  posts,
  polar,
  seats,
} from "../client/src/campus/places/garden-axis-plan.ts";
import {
  isWalkable,
  canWalkSegment,
  routeBetween,
} from "../client/src/campus/engine/walk-network.js";

test("绿园南北两座花廊可以穿行，柱脚和圆坪石凳不可穿越", () => {
  for (const [x, z] of huts) {
    assert.ok(canWalkSegment([x, z - 5], [x, z + 5]));
    assert.ok(canWalkSegment([x-11,z],[x+11,z]));
    assert.ok(canWalkSegment([x,z-11],[x,z+11]));
    for (const [u, v] of posts) assert.equal(isWalkable([x + u, z + v]), false);
  }
  for (const t of seats) assert.equal(isWalkable(polar(11, t)), false);
});
test("圆坪两侧均可绕行，南北寻路避开雪松树池", () => {
  assert.equal(isWalkable(center), false);
  for (let i = 0; i < 24; i++)
    assert.ok(
      canWalkSegment(
        polar(8.1, (i * Math.PI) / 12),
        polar(8.1, ((i + 1) * Math.PI) / 12),
      ),
    );
  for (const [a, b] of [huts, [...huts].reverse()]) {
    assert.equal(canWalkSegment(a, b), false);
    const path = routeBetween(a, b);
    assert.ok(path);
    let length = 0;
    for (let i = 1; i < path.length; i++) {
      const p = path[i - 1],
        q = path[i];
      assert.ok(canWalkSegment(p, q));
      length += Math.hypot(q[0] - p[0], q[1] - p[1]);
    }
    assert.ok(length < 115);
  }
});

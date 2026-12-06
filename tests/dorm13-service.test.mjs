import test from "node:test";
import assert from "node:assert/strict";
import {
  levels,
  inside13,
  crosses,
  indoorRoute,
} from "../client/src/campus/places/north/dorm13-plan.ts";
import { serviceOrigins } from "../client/src/campus/places/north/dorm13-service-plan.ts";
test("十三公寓两翼七层均能从短廊右转进垃圾间，直行到茶水间并返回", () => {
  for (const x of serviceOrigins)
    for (const y of levels) {
      const hall = [x, 191],
        turn = [x, 193.58],
        bins = [x - 1.35, 193.58],
        water = [x - 0.56, 197];
      assert.equal(crosses(hall, turn, y), y);
      assert.equal(crosses(turn, bins, y), y);
      assert.equal(crosses(turn, [x, 196], y), y);
      for (const [a, b] of [
        [hall, bins],
        [bins, water],
        [water, hall],
      ]) {
        const path = indoorRoute(a, b, y, y);
        assert.ok(path);
        for (let i = 1; i < path.length; i++)
          assert.equal(crosses(path[i - 1], path[i], y), y);
      }
      for (const [u, v] of [
        [2.62, 1.32],
        [1.77, 5.36],
        [-0.39, 4.8],
        [0.76, 2.3],
      ])
        assert.equal(inside13(x - u, 192.2 + v, y), false);
    }
});

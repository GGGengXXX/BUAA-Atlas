import test from "node:test";
import assert from "node:assert/strict";
import {
  shops,
  shopViews,
  shopAt,
  changeBag,
} from "../client/src/campus/places/drinks.js";
import { mappedDoors } from "../client/src/campus/data/entrances.js";
import {
  isWalkable,
  canWalkSegment,
} from "../client/src/campus/engine/walk-network.js";
test("三台售货机均在面对入口的左侧，可走到柜前且不能穿柜", () => {
  assert.deepEqual(
    shops.map((s) => s.dorm),
    [7, 20, 21],
  );
  shops.forEach(({ x, z, dorm, face }, i) => {
    const [a, b, angle] =
      mappedDoors[
        { 7: "190427801", 20: "407857810", 21: "407857811" }[dorm]
      ][0];
    const t = (angle * Math.PI) / 180;
    assert.ok((x - a) * Math.cos(t) - (z - b) * Math.sin(t) < -2);
    const p = shopViews[i].point;
    assert.ok(isWalkable(p));
    assert.ok(canWalkSegment([a, b + face * 2.8], p));
    assert.ok(canWalkSegment(p, [x, z + face * 0.65]));
    assert.equal(shopAt(...p, 0).dorm, dorm);
    assert.ok(!shopAt(...p, 3));
    assert.ok(!shopAt(x, z - face, 0));
    assert.ok(!isWalkable([x, z]));
    assert.ok(!canWalkSegment(p, [x, z]));
  });
});
test("购买、重复购买与喝掉饮料，空包不会负数", () => {
  const bag = changeBag(changeBag({}, 1, 1), 1, 1);
  assert.equal(bag[1], 2);
  const empty = changeBag(changeBag(bag, 1, -1), 1, -1);
  assert.equal(changeBag(empty, 1, -1)[1], 0);
  assert.equal(changeBag(empty, 99, 1), empty);
});

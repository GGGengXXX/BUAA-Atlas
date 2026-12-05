import assert from "node:assert/strict";
import test from "node:test";
import {
  canWalkSegment,
  isWalkable,
  routeBetween,
} from "../client/src/campus/engine/walk-network.js";
import { planBuildings } from "../client/src/campus/places/main/main-passages.js";
import { buildings } from "../client/src/campus/data/geography.js";
import { mappedDoors } from "../client/src/campus/data/entrances.js";
import { dress13, dorm13 } from "../client/src/campus/places/north/dorm13.ts";

test("十三公寓南侧道路和庭院双向通行，两翼和下沉庭院边缘不能穿越", () => {
  const south = [449.2, 206.3],
    court = [448.7, 179.3];
  for (const [a, b] of [
    [south, court],
    [court, south],
  ]) {
    assert.ok(canWalkSegment(a, b));
    assert.deepEqual(routeBetween(a, b), [a, b]);
  }
  assert.equal(planBuildings.filter((b) => b.id === dorm13).length, 2);
  for (const x of [439, 459]) assert.equal(isWalkable([x, 190]), false);
  assert.equal(canWalkSegment(court, [448, 170]), false);
});

test("十三公寓南墙和庭院墙均留出两层门洞，立面实例数量受限", () => {
  const b = buildings.find((b) => b.id === dorm13);
  const edges = b.points.map(([x, z], i) => {
    const [a, d] = b.points[(i + 1) % b.points.length],
      l = Math.hypot(a - x, d - z);
    return {
      x,
      z,
      l,
      ux: (a - x) / l,
      uz: (d - z) / l,
      nx: (z - d) / l,
      nz: (a - x) / l,
      rot: 0,
    };
  });
  let count = 0;
  const above = new Set();
  dress13(
    edges,
    b.height,
    (e, t, offset, y, w, h) => {
      count++;
      if (![edges[1], edges[5]].includes(e)) return;
      if (Math.abs(e.x + t * e.ux - 449) < w / 2 + 6) {
        assert.ok(y - h / 2 >= 6);
        above.add(e);
      }
    },
    () => count++,
    mappedDoors[dorm13],
  );
  assert.equal(above.size, 2);
  assert.ok(count < 8500);
});

import {
  cars,
  Lift,
  cabinAt,
} from "../client/src/campus/places/north/dorm13-lift.ts";
import assert from "node:assert/strict";
import { walkingHeight } from "../client/src/campus/engine/walking-height.js";
import {
  inside13,
  liftAt13,
  liftPoint,
  liftDoors,
  liftWall,
  levels,
  rooms,
  exits,
} from "../client/src/campus/places/north/dorm13-plan.ts";
import test from "node:test";
import {
  canWalkSegment,
  isWalkable,
  routeBetween,
  slideMove,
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
  for (const x of [439, 459]) assert.equal(isWalkable([x, 188]), false);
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

test("十三公寓三层起横跨门洞，二层挑空，地下层不吸附到大厅", () => {
  assert.equal(inside13(479, 184, 3.3), false);
  assert.equal(inside13(479, 184, -3), false);
  for (const y of levels)
    assert.equal(canWalkSegment([439, 191], [459, 191], y), y >= 6.6);
  assert.equal(canWalkSegment([479, 205], [479, 179.5]), false);
  for (const [door, out] of exits) {
    assert.ok(canWalkSegment(door, out));
    assert.ok(canWalkSegment(out, door));
  }
});
test("从东厅经两翼楼梯和三层连廊往返西厅，逐步核对高度", () => {
  for (const [a, b] of [
    [
      [479, 183],
      [416, 184],
    ],
    [
      [416, 184],
      [479, 183],
    ],
  ]) {
    const { peak, y } = walkFloors(a, b, 0, 0);
    assert.equal(peak, 6.6);
    assert.equal(y, 0);
  }
});

test("东厅向南进门后左转到双电梯，各层候梯厅可往返走廊", () => {
  assert.ok(liftPoint[0] > 479 && liftPoint[1] > liftWall);
  assert.ok(canWalkSegment([479, 186.1], liftPoint, 0));
  assert.equal(liftDoors.length, 2);
  for (const [i, y] of levels.entries()) {
    for (const x of liftDoors) {
      assert.ok(x > 479);
      assert.equal(liftAt13(x, liftWall + 1, y), i + 1);
      assert.equal(inside13(x, liftWall - 1, y), false);
      assert.ok(canWalkSegment([x, 191], [x, liftWall + 1], y));
    }
    assert.equal(liftAt13(474, 186.1, y), 0);
    assert.equal(liftAt13(...liftPoint, y), i + 1);
    assert.equal(liftAt13(479, 186.1, y), 0);
    const hall = [479, 191];
    for (const [a, b] of [
      [hall, liftPoint],
      [liftPoint, hall],
    ]) {
      const route = routeBetween(a, b, y, y);
      assert.ok(route);
      for (let j = 1; j < route.length; j++)
        assert.ok(canWalkSegment(route[j - 1], route[j], y));
    }
  }
  for (const y of [-3, 1.6, 23.1]) assert.equal(liftAt13(...liftPoint, y), 0);
});

function walkFloors(a, b, start, end) {
  let p = a,
    y = start,
    peak = start;
  const route = routeBetween(a, b, start, end);
  assert.ok(route);
  for (const q of route.slice(1)) {
    assert.ok(canWalkSegment(p, q, y));
    const dx = q[0] - p[0],
      dz = q[1] - p[1],
      n = Math.ceil(Math.hypot(dx, dz) / 0.18);
    for (let i = 0; i < n; i++) {
      p = slideMove(p, dx / n, dz / n, y);
      const next = walkingHeight(...p, y);
      assert.ok(Math.abs(next - y) < 0.16);
      y = next;
      peak = Math.max(y, peak);
    }
    assert.ok(Math.hypot(q[0] - p[0], q[1] - p[1]) < 0.001);
  }

  return { peak, y };
}
test("四至七层暂按三层布局，两翼楼梯可逐层往返且七层封顶", () => {
  assert.equal(levels.length, 7);
  for (let f = 3; f < 7; f++) assert.deepEqual(rooms[f], rooms[2]);
  for (const x of [401, 495]) {
    const p = [x, 191],
      top = levels[6];
    assert.equal(walkFloors(p, p, 0, top).y, top);
    assert.equal(walkFloors(p, p, top, 0).y, 0);
    assert.equal(inside13(x, 191, 23.1), false);
  }
});

test("双梯独立呼叫，门全开才能步入，关门后升降，到站后从原轿厢走出", () => {
  for (const [i, car] of cars.entries()) {
    const x = liftDoors[i],
      outside = [x, liftWall + 1],
      inside = [x, liftWall - 1.36];
    try {
      assert.equal(car.call(8), false);
      assert.equal(car.call(7, true), false);
      assert.equal(canWalkSegment(outside, inside, 0), false);
      assert.ok(car.call(1));
      car.tick(0.4);
      assert.ok(car.gap > 0 && car.gap < 1);
      assert.equal(canWalkSegment(outside, inside, 0), false);
      car.tick(0.5);
      assert.ok(canWalkSegment(outside, inside, 0));
      assert.ok(routeBetween(liftPoint, inside, 0, 0));
      assert.equal(cabinAt(...inside, 0), i);
      assert.equal(canWalkSegment(outside, inside, levels[1]), false);
      assert.ok(car.call(7, true));
      car.tick(0.4);
      assert.equal(car.y, 0);
      assert.equal(car.call(2), false);
      assert.equal(canWalkSegment(inside, outside, 0), false);
      car.tick(0.5);
      car.tick(1);
      assert.ok(car.y > 0 && car.y < levels[6]);
      assert.equal(car.gap, 0);
      assert.equal(cars[1 - i].y, 0);
      car.tick(6);
      assert.equal(car.y, levels[6]);
      assert.equal(car.phase, "opening");
      car.tick(1);
      assert.equal(car.passenger, false);
      assert.ok(canWalkSegment(inside, outside, levels[6]));
      car.close();
      car.tick(1);
      assert.equal(car.phase, "idle");
      assert.ok(car.call(2));
      car.tick(1);
      car.tick(6);
      car.tick(1);
      assert.equal(car.level, 2);
      assert.ok(canWalkSegment(outside, inside, levels[1]));
    } finally {
      cars[i] = new Lift();
    }
  }
});

test("东厅折返梯经半层平台往返，各层不能横穿扶手", () => {
  for (let i = 0; i < 6; i++) {
    const low = levels[i],
      high = levels[i + 1],
      mid = (low + high) / 2;
    const path = [
      [488.4, 188.9, low],
      [488.4, 184.5, mid],
      [490, 184.5, mid],
      [490, 188.9, high],
    ];
    for (const points of [path, [...path].reverse()])
      for (let j = 1; j < points.length; j++) {
        const [x, z, y] = points[j - 1],
          [a, b, h] = points[j];
        assert.ok(canWalkSegment([x, z], [a, b], y));
        let height = y;
        for (let k = 1; k <= 48; k++) {
          const next = walkingHeight(
            x + ((a - x) * k) / 48,
            z + ((b - z) * k) / 48,
            height,
          );
          assert.ok(Math.abs(next - height) < 0.08);
          height = next;
        }
        assert.ok(Math.abs(height - h) < 0.001);
      }
    assert.equal(inside13(489.2, 186, mid), false);
    assert.ok(canWalkSegment(liftPoint, [488.4, 188.9], low));
  }
});

test("一楼进门左侧可直接斜走到两台梯前，无需绕向寝室走廊", () => {
  const entrance = [479, 182.85];
  for (const x of liftDoors) {
    const landing = [x, liftWall + 2.5];
    assert.ok(canWalkSegment(entrance, landing, 0));
    assert.ok(canWalkSegment(landing, entrance, 0));
  }
  assert.ok(canWalkSegment([479, 184.4], [486, 184.4], 0));
  assert.equal(inside13(482.6, liftWall - 0.4, 0), false);
});

import {
  courtyardFixtures,
  teachingGroundShapes,
} from "../dist/teaching-blocks.js";
import { courtFenceGates, courtFenceObstacles } from "../dist/court-fences.js";
import {
  tdCourseRoads,
  tdStations,
  tdEquipmentBarriers,
} from "../dist/td-course.js";
import { newMainTowerVolumes } from "../dist/newmain-shell.js";
import {
  insideNewMainCourt,
  newMainFloor,
  newMainRoofHeight,
} from "../dist/newmain-stairs.js";
import assert from "node:assert/strict";
import test from "node:test";
import { buildings } from "../dist/geography.js";
import { mappedDoors } from "../dist/entrances.js";
import { buildingView } from "../dist/building-entry.js";
import { neighborhoodViews, closeViews } from "../dist/neighborhoods.js";
import { northPlazaFloor, northPlazaViews } from "../dist/north-plaza.js";
import {
  canWalkSegment,
  isWalkable,
  routeBetween,
  slideMove,
} from "../dist/walk-network.js";
import { walkingHeight } from "../dist/walking-height.js";
function walkRoute(from, to) {
  let floor = from.floor || 0,
    position = from.point;
  const path = routeBetween(position, to.point, floor, to.floor || 0);
  assert.ok(path, from.id + " to " + to.id);
  for (const next of path.slice(1)) {
    assert.ok(canWalkSegment(position, next, floor), "segment to " + to.id);
    const dx = next[0] - position[0],
      dz = next[1] - position[1],
      n = Math.ceil(Math.hypot(dx, dz) / 0.65);
    for (let i = 0; i < n; i++) {
      position = slideMove(position, dx / n, dz / n, floor);
      floor =
        northPlazaFloor(...position, floor) ||
        walkingHeight(...position, floor);
    }
    assert.ok(
      Math.hypot(position[0] - next[0], position[1] - next[1]) < 0.01,
      "collision on route to " + to.id,
    );
  }
  assert.ok(
    Math.abs(floor - (to.floor || 0)) < 0.2,
    to.id + " end floor " + floor,
  );
}
test("Walk from Main to every curated neighbourhood entrance and inspect each close view", () => {
  for (const place of neighborhoodViews)
    walkRoute({ id: "main", point: [920.3, 274.2] }, place);
  for (const views of Object.values(closeViews))
    for (const shot of views)
      assert.ok(isWalkable(shot.point, shot.floor || 0), shot.label);
  for (const id of Object.keys(mappedDoors))
    assert.ok(
      isWalkable(buildingView(buildings.find((b) => b.id === id)).point),
      id,
    );
});
test("Upper and lower doors share plan coordinates but require a staircase", () => {
  const { cafe, market, west, east } = northPlazaViews;
  for (const [a, b] of [
    [east, cafe],
    [cafe, market],
    [market, west],
    [west, market],
    [market, cafe],
    [cafe, east],
  ])
    walkRoute(a, b);
  const overCafe = { id: "roof-over-cafe", point: cafe.point, floor: 0 };
  const route = routeBetween(overCafe.point, cafe.point, 0, cafe.floor);
  assert.ok(route.length >= 4);
  walkRoute(overCafe, cafe);
  walkRoute(cafe, overCafe);
});

test("Public entrance reaches the basement of Student 5 and returns to the street", () => {
  const store = neighborhoodViews.find((p) => p.id === "five-market-aisle");
  const front = neighborhoodViews.find((p) => p.id === "1368385731");
  walkRoute(front, store);
  walkRoute(store, front);
  assert.equal(isWalkable([593, 561.5]), false);
});

const place = (id) => neighborhoodViews.find((v) => v.id === id);
test("The north ascent reaches the roof garden and the bridge has two independent storeys", () => {
  const stairs = place("newmain-stairs"),
    deck = place("newmain-plaza");
  walkRoute(stairs, deck);
  walkRoute(deck, stairs);
  const point = [895, 675.7],
    top = { id: "upper west bridge", point, floor: newMainRoofHeight },
    under = { id: "under west bridge", point };
  assert.equal(newMainFloor(...point, 0), 0);
  assert.equal(newMainFloor(...point, newMainRoofHeight), newMainRoofHeight);
  walkRoute(deck, top);
  walkRoute(top, under);
  walkRoute(under, top);
  walkRoute(top, deck);
  assert.equal(canWalkSegment([941.4, 640], [919.2, 640], 3), false);
});
test("New Main's outside approach, cutaway and raised garden share a walkable axis", () => {
  const north = place("newmain-north");
  const entry = { id: "north-apron", point: [940.2, 606.3], floor: 0.45 };
  assert.equal(insideNewMainCourt(...north.point), false);
  assert.equal(insideNewMainCourt(...entry.point), true);
  assert.equal(insideNewMainCourt(...place("newmain-plaza").point), true);
  walkRoute(north, entry);
  walkRoute(entry, place("newmain-plaza"));
  for (const tower of buildings.filter(
    (b) => b.complexId === "r7940925" && b.height === 48,
  )) {
    const parts = newMainTowerVolumes(tower);
    assert.deepEqual(parts[0].points, tower.points);
    const upper = parts.find((p) => p.holes.length);
    assert.equal(upper.height, tower.height);
    assert.equal(upper.wallFloors + parts[0].wallFloors, 11);
    assert.equal(upper.baseHeight, parts[0].height);
  }
});

test("Each mapped court gate obeys its state and the solid wire spans block crossing", () => {
  for (const gate of courtFenceGates) {
    assert.equal(
      canWalkSegment(gate.outside, gate.inside),
      gate.open,
      gate.name,
    );
    if (gate.open)
      walkRoute({ id: gate.id, point: gate.outside }, place("courts"));
  }
  for (const {
    points: [a, b, c, d],
  } of courtFenceObstacles) {
    const x = (a[0] + c[0]) / 2,
      z = (a[1] + c[1]) / 2,
      dx = (b[0] - a[0]) * 5,
      dz = (b[1] - a[1]) * 5;
    assert.equal(canWalkSegment([x + dx, z + dz], [x - dx, z - dz]), false);
  }
});
test("TD's ten stations share a continuous public side walk between its gates", () => {
  const points = tdCourseRoads[1].points;
  assert.equal(tdStations.length, 10);
  assert.deepEqual(
    points.filter((p) => tdStations.some((s) => s.view === p)),
    tdStations.map((s) => s.view),
  );
  for (let i = 1; i < points.length; i++)
    assert.ok(canWalkSegment(points[i - 1], points[i]));
  for (const wall of tdEquipmentBarriers) {
    const [a, , b] = wall.points;
    assert.equal(isWalkable([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]), false);
  }
  walkRoute(place("td-line"), place("td-exit"));
});
test("The south dormitory's B1 public interior opens off the courtyard only on the lower floor", () => {
  const hall = place("north-dorm-b1"),
    laundry = place("north-dorm-laundry");
  assert.equal(isWalkable(hall.point, 0), false);
  assert.ok(isWalkable(hall.point, hall.floor));
  walkRoute(northPlazaViews.east, hall);
  walkRoute(hall, laundry);
  walkRoute(laundry, northPlazaViews.west);
  walkRoute(northPlazaViews.west, laundry);
  walkRoute(laundry, hall);
  walkRoute(hall, northPlazaViews.east);
});

test("Teaching block stairs rise between solid piers and lead to their respective landings", () => {
  for (const id of [
    "265004782",
    "265004783",
    "265003803",
    "265003801",
    "741501052",
  ]) {
    const landing = closeViews[id].find((v) => v.floor > 0);
    assert.equal(
      Number(walkingHeight(...landing.point).toFixed(2)),
      landing.floor,
      id,
    );
    walkRoute(place(id), { id: id + " porch", ...landing });
    const blocks = teachingGroundShapes(
      buildings.find((b) => b.id === id),
    ).slice(1);
    for (const { points } of blocks) {
      const [a, , c] = points;
      assert.equal(
        isWalkable([(a[0] + c[0]) / 2, (a[1] + c[1]) / 2]),
        false,
        id,
      );
    }
  }
  const x = 671.36;
  assert.deepEqual(
    [184, 183.45, 183.04, 182.65, 180.2].map((z) =>
      Number(walkingHeight(x, z).toFixed(2)),
    ),
    [0, 0.14, 0.28, 0.42, 0.42],
  );
});
test("The lab courtyard connects both buildings with solid planted beds, seating, railings and lightwell", () => {
  for (const { points } of courtyardFixtures) {
    const [a, , c] = points;
    assert.equal(isWalkable([(a[0] + c[0]) / 2, (a[1] + c[1]) / 2]), false);
  }
  walkRoute(place("741501052"), place("lab-court"));
  for (const shot of closeViews["lab-court"])
    walkRoute(place("814254433"), { id: shot.label, ...shot });
});

test("Zhixing's terraced forecourt connects to the street without crossing planters or walls", () => {
  const street = [607.3, 445];
  const entrance = [594.3, 445];
  assert.ok(canWalkSegment(street, entrance));
  assert.deepEqual([607.3, 603.55, 602.62, 601.70, 594.3].map((x) => walkingHeight(x, 445)),
    [0, 0.12, 0.24, 0.36, 0.48]);
  assert.ok(routeBetween(street, entrance, 0, 0.48));
  assert.equal(isWalkable([598.65, 428], 0.48), false);
  assert.equal(isWalkable([596.35, 417.4]), false);
  assert.equal(isWalkable([572, 427]), false);
});

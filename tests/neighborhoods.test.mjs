import {
  courtyardFixtures,
  teachingGroundShapes,
} from "../client/src/campus/places/teaching/teaching-blocks.js";
import { courtFenceGates, courtFenceObstacles } from "../client/src/campus/places/court-fences.js";
import {
  tdCourseRoads,
  tdStations,
  tdEquipmentBarriers,
} from "../client/src/campus/places/td-course.js";
import { newMainTowerVolumes } from "../client/src/campus/places/newmain/newmain-shell.js";
import {
  insideNewMainCourt,
  newMainFloor,
  newMainRoofHeight,
} from "../client/src/campus/places/newmain/newmain-stairs.js";
import assert from "node:assert/strict";
import test from "node:test";
import { buildings } from "../client/src/campus/data/geography.js";
import { mappedDoors } from "../client/src/campus/data/entrances.js";
import { buildingView } from "../client/src/campus/engine/building-entry.js";
import { neighborhoodViews, neighborhoodMapViews, closeViews } from "../client/src/campus/data/neighborhoods.js";
import { gardenStairs, northPlazaFloor, northPlazaViews } from "../client/src/campus/places/north/north-plaza.js";
import {
  canWalkSegment,
  isWalkable,
  routeBetween,
  slideMove,
} from "../client/src/campus/engine/walk-network.js";
import { walkingHeight } from "../client/src/campus/engine/walking-height.js";
import {
  fiveMarketFloor,
  fiveNorthMarketEntrance,
  fiveSouthMarketEntrance,
  marketCenter,
  marketLocal,
  marketShops,
  marketWorld,
} from "../client/src/campus/places/student-five/student-five-market-plan.js";
import {
  elevatorAt,
  fiveElevatorPoint,
  fiveFacilities,
  fiveFloorCount,
  fiveFurnitureAt,
  fiveLiftCabin,
  fiveLiftJunction,
  fiveLocal,
  fiveResidenceHeight,
  fiveRooms,
  fiveStairLayout,
  fiveStairs,
  fiveWetRoomLayout,
  fiveVestibuleJunction,
  fiveWorld,
} from "../client/src/campus/places/student-five/student-five-plan.js";
function walkRoute(from, to) {
  let floor = from.floor || 0,
    position = from.point;
  const path = routeBetween(position, to.point, floor, to.floor || 0);
  assert.ok(path, from.id + " to " + to.id);
  for (const next of path.slice(1)) {
    assert.ok(canWalkSegment(position, next, floor), "segment to " + to.id);
    const dx = next[0] - position[0],
      dz = next[1] - position[1],
      // 按步行帧采样，让标高在跨到下一级前落到当前的踏面。
      n = Math.ceil(Math.hypot(dx, dz) / 0.13);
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

const place = (id) => neighborhoodViews.find((v) => v.id === id);
test("学五地图只标出入口，室内观察点仍可访问", () => {
  const fiveViews = ["190427809", "five-market-north", "1368385731",
    "five-lobby", "five-elevator", "five-room", "five-market-hall", "five-market-aisle"];
  for (const id of fiveViews) assert.ok(place(id), id);
  assert.deepEqual(
    neighborhoodMapViews.filter(({ id }) => fiveViews.includes(id)).map(({ id }) => id),
    ["190427809", "1368385731", "five-market-north"],
  );
});
test("Student 5's north landing and south market straddle street grade", () => {
  const north = place("190427809"), lobby = place("five-lobby");
  const south = place("1368385731"), store = place("five-market-aisle");

  for (const [outside, inside, level] of [[north, lobby, 1.55], [south, store, -1.55]]) {
    assert.equal(walkingHeight(...outside.point), 0);
    assert.equal(walkingHeight(...inside.point, level), level);
    walkRoute(outside, inside);
    walkRoute(inside, outside);
  }
  // East stair's intermediate treads and the north flight both change height
  // gradually before the entrance. A character cannot climb the side wall.
  const northTread = walkingHeight(565.32, 548.3);
  const southTread = walkingHeight(604.73, 564.9);
  assert.ok(northTread > 0 && northTread < lobby.floor);
  assert.ok(southTread < 0 && southTread > store.floor);
  assert.equal(canWalkSegment([571.55, 550], [570, 550]), false);
  assert.equal(canWalkSegment([568, 551.5], [568, 552.65]), false);
  assert.equal(isWalkable([561.74, 551.33]), false); // Vending machine.
  assert.equal(isWalkable([593, 561.5]), false); // Dorm wall over the shop.

  walkRoute(lobby, store);
  walkRoute(store, lobby);
});
test("Student 5's half basement connects both exits, Wumart and all six shops", () => {
  const bakery = place("bakery");
  const south = place("1368385731");
  const north = place("five-market-north");
  const hall = place("five-market-hall");
  const store = place("five-market-aisle");
  const shops = marketShops.map((s) => ({ id: s.id, point: s.point, floor: fiveMarketFloor }));
  const walk = [bakery, north, hall, ...shops, south];
  for (let i = 1; i < walk.length; i++) {
    walkRoute(walk[i - 1], walk[i]);
    walkRoute(walk[i], walk[i - 1]);
  }
  walkRoute(hall, store);
  walkRoute(store, north);
  walkRoute(north, store);
  const bakeryToHall = routeBetween(bakery.point, hall.point, 0, hall.floor);
  assert.ok(bakeryToHall?.some(([x, z]) =>
    Math.hypot(x - fiveNorthMarketEntrance.first[0], z - fiveNorthMarketEntrance.first[1]) < 0.01,
  ));
  walkRoute(bakery, hall);
  const forward = [-Math.sin(hall.heading), -Math.cos(hall.heading)];
  const ahead = ([x, z]) => (x - hall.point[0]) * forward[0] + (z - hall.point[1]) * forward[1];
  const right = ([x, z]) => -(x - hall.point[0]) * forward[1] + (z - hall.point[1]) * forward[0];
  const shopsAlongHall = shops.toSorted((a, b) => ahead(a.point) - ahead(b.point));
  assert.ok(ahead(north.point) < 0 && ahead(south.point) > ahead(shopsAlongHall.at(-1).point));
  assert.ok(right(south.point) > 0);
  assert.deepEqual(shopsAlongHall.filter((s) => right(s.point) > 0).map((s) => s.id),
    ["print", "repair", "supplies"]);
  assert.deepEqual(shopsAlongHall.filter((s) => right(s.point) < 0).map((s) => s.id),
    ["laundry", "flowers", "snacks"]);
  const [u, v] = marketLocal(...fiveNorthMarketEntrance.first);
  assert.ok(v > marketCenter);
  assert.equal(u.toFixed(1), "-49.6");
  assert.ok(walkingHeight(...fiveNorthMarketEntrance.first) < 0);
  assert.ok(walkingHeight(...fiveSouthMarketEntrance.first) < 0);
  assert.equal(isWalkable(hall.point, 0), false);
  assert.equal(canWalkSegment(marketWorld(u + 2, 16.5), marketWorld(u, 16.5)), false);
});
test("Student 5's lift has a U-shaped approach and connects seven walkable storeys", () => {
  const entrance = place("five-lobby");
  const outside = place("190427809");
  const first = fiveResidenceHeight(1);
  const route = routeBetween(entrance.point, fiveElevatorPoint, first, first);
  for (const [x, z] of [fiveVestibuleJunction, fiveLiftJunction])
    assert.ok(route.some((p) => Math.hypot(p[0] - x, p[1] - z) < 0.01));
  assert.equal(elevatorAt(...fiveLiftJunction, first), 0);
  for (let level = 1; level <= fiveFloorCount; level++) {
    const floor = fiveResidenceHeight(level);
    const lift = { id: "lift-" + level, point: fiveElevatorPoint, floor };
    assert.equal(elevatorAt(...lift.point, floor), level);
    for (const room of fiveRooms) {
      assert.equal(room.beds.length, 4);
      const balcony = fiveWorld(room.center, room.north ? 0.65 : 13.8);
      walkRoute(lift, { id: "room-" + room.number, point: balcony, floor });
      for (const bed of room.beds)
        assert.equal(isWalkable(fiveWorld(bed.u, bed.v), floor), false);
      assert.equal(
        canWalkSegment(balcony, fiveWorld(room.center, room.north ? -1 : 15.2), floor),
        false,
      );
    }
    if (level > 1) {
      assert.equal(routeBetween(outside.point, lift.point, 0, floor), null);
      assert.equal(routeBetween(lift.point, lift.point, floor, first), null);
    }
  }
});

test("Student 5 has 30 rooms with the toilets opposite 518 and toward the lift", () => {
  assert.deepEqual(fiveRooms.filter((room) => room.north).map((room) => room.number),
    Array.from({ length: 15 }, (_, i) => i * 2 + 1));
  assert.deepEqual(fiveRooms.filter((room) => !room.north).map((room) => room.number),
    Array.from({ length: 15 }, (_, i) => i * 2 + 2));
  const room518 = fiveRooms.find((room) => room.number === 18);
  const [nearLift, opposite] = fiveFacilities.filter((space) => space.kind === "toilet");
  assert.ok(Math.abs(room518.center - opposite.u) < 1e-6);
  assert.ok(fiveLiftCabin.right < nearLift.u && fiveRooms.some((room) => room.north &&
    room.left >= nearLift.area.right && room.right <= opposite.area.left));
  for (const kind of ["toilet", "wash", "stair"])
    assert.equal(fiveFacilities.filter((space) => space.kind === kind).length, 2);

  for (const level of [1, 5, 7]) {
    const floor = fiveResidenceHeight(level);
    const landing = { id: "518", floor, point: room518.corridorPoint };
    for (const space of fiveFacilities) {
      assert.ok(space.area.far < room518.entry.near);
      const destination = { id: space.id, floor, point: space.point };
      walkRoute(landing, destination);
      walkRoute(destination, landing);
      if (space.kind === "toilet") {
        const fixtures = fiveWetRoomLayout(space);
        assert.equal(fixtures.stalls.length, 5);
        assert.equal(fixtures.urinals.length, 3);
        assert.ok(fixtures.stallEdge < space.u && fixtures.sink > fixtures.urinals[0]);
        for (const stall of fixtures.stalls)
          walkRoute(landing, { id: space.id + " stall", floor, point: fiveWorld(fixtures.stallEdge - 0.15, stall.center) });
      } else if (space.kind === "wash") {
        const fixtures = fiveWetRoomLayout(space);
        assert.equal(fixtures.rows.length, 2);
        assert.ok(fixtures.rows[0] < space.v && space.v < fixtures.rows[1]);
      }
    }
    for (const room of fiveRooms.filter((room) => room.north)) {
      for (const bed of room.beds) {
        assert.ok(canWalkSegment(room.doorPoint, bed.stand, floor));
        assert.equal(fiveFurnitureAt(...bed.stand, floor), bed);
        assert.ok(isWalkable(bed.sit.camera, floor));
        assert.ok(isWalkable(bed.sleep.camera, floor));
      }
    }
  }
});

test("Both five-apartment stairs climb and descend every storey by walking the switchback", () => {
  for (const stair of fiveStairs) {
    const { bottom, turn, up, down } = fiveStairLayout(stair);
    for (const [step, entry, exit] of [[1, up, down], [-1, down, up]]) {
      const start = step === 1 ? 1 : fiveFloorCount;
      const limit = step === 1 ? fiveFloorCount : 1;
      let floor = fiveResidenceHeight(start);
      let point = stair.point;
      function walkTo(u, v) {
        const target = fiveWorld(u, v);
        const n = Math.ceil(Math.hypot(target[0] - point[0], target[1] - point[1]) / 0.15);
        const dx = (target[0] - point[0]) / n, dz = (target[1] - point[1]) / n;
        for (let i = 0; i < n; i++) {
          point = slideMove(point, dx, dz, floor);
          floor = walkingHeight(...point, floor);
        }
        assert.ok(Math.hypot(target[0] - point[0], target[1] - point[1]) < 1e-4,
          `${stair.id} ${step} ${floor} at ${fiveLocal(...point)} heading to ${u},${v}`);
      }
      for (let level = start; level !== limit; level += step) {
        walkTo(entry.u, bottom + 0.47);
        walkTo(entry.u, turn - 0.36);
        assert.ok(Math.abs(floor - (fiveResidenceHeight(level) + 1.525 * step)) < 1e-4);
        walkTo(exit.u, turn - 0.36);
        walkTo(exit.u, bottom + 0.47);
        walkTo(stair.u, stair.area.far - 0.52);
        assert.ok(Math.abs(floor - fiveResidenceHeight(level + step)) < 1e-4);
      }
      assert.equal(canWalkSegment(fiveWorld(entry.u, bottom + 0.2), fiveWorld(entry.u, bottom - 0.2), floor), false);
      walkTo(stair.u, 7.1);
    }
  }
});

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
    const upper = parts.find((p) => p.height === tower.height && p.holes.length);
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

test("下沉花园四角折返梯可双向寻路，不能横穿中墙",()=>{
  assert.equal(gardenStairs.length,4);
  for(const {path} of gardenStairs){
    const top={id:"上口",point:path[0]},bottom={id:"环廊",point:path.at(-1),floor:-3.85};
    assert.ok(routeBetween(top.point,bottom.point,0,bottom.floor)?.length>=5);
    walkRoute(top,bottom);
    walkRoute(bottom,top);
    assert.equal(canWalkSegment(path[2],path[6],-1.925),false);
  }
});

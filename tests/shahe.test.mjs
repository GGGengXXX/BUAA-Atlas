import test from "node:test";
import assert from "node:assert/strict";
import { areas, buildings, library, local, midpoint, mirror, roads, shaheBusStop, site, stops } from "../client/src/shahe/data/campus.ts";
import { libraryDestinations, libraryEntrances, libraryFloors, libraryIndoors, libraryStairs } from "../client/src/shahe/library-plan.ts";
import { canWalkSegment, edgeDistance, isWalkable, routeBetween, slideMove, traceHeight } from "../client/src/shahe/navigation.ts";

const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const fromSite = (point) => site(...point);

test("沙河校园地标都有合法落点，可从天空之镜步行抵达", () => {
  const origin = stops.find(({ id }) => id === "mirror").point;
  assert.equal(new Set(stops.map(({ id }) => id)).size, stops.length);
  for (const stop of stops) {
    assert.equal(isWalkable(stop.point), true, stop.name);
    const path = routeBetween(origin, stop.point);
    assert.ok(path, stop.name);
    assert.deepEqual(path.at(-1), stop.point, stop.name);
    for (let i = 1; i < path.length; i++) {
      assert.equal(canWalkSegment(path[i - 1], path[i]), true, stop.name);
    }
  }
});

test("新图书馆的三扇门与一层相连，幕墙和楼梯有碰撞", () => {
  const lobby = site(135.2, 66.7);
  assert.equal(libraryIndoors(...lobby), true);
  for (const [direction, entry] of Object.entries(libraryEntrances)) {
    const outside = fromSite(entry);
    assert.equal(libraryIndoors(...outside), false, direction);
    const result = routeBetween(outside, lobby);
    assert.ok(result, direction);
    assert.ok(result.some((p) => libraryIndoors(...p)), direction);
    for (let i = 1; i < result.length; i++) {
      assert.ok(canWalkSegment(result[i - 1], result[i]), direction);
    }
  }
  assert.equal(canWalkSegment(site(135, 117), site(135, 98)), true);
  assert.equal(canWalkSegment(site(146, 115), site(146, 98)), false);
  assert.equal(isWalkable(site(155, 54)), false);
  const [x, z] = site(146, 115);
  const [targetX, targetZ] = site(146, 98);
  assert.ok(local(slideMove([x, z], targetX - x, targetZ - z))[1] >= library.south - 8.2 + 0.25);
});

test("天空之镜圆台和横过道连通，角色无法横切水池或越出校界", () => {
  const plaza = fromSite(mirror.center);
  assert.ok(distance(plaza, fromSite(local(plaza))) < 0.001);
  assert.ok(isWalkable(site(17.1, 51.5)));
  assert.ok(canWalkSegment(site(-5, 57.7), site(40, 57.7)));
  assert.equal(isWalkable(site(17.1, 35)), false);
  assert.equal(canWalkSegment(plaza, site(17.1, 20)), false);
  assert.equal(isWalkable(midpoint(areas.find(({ id }) => id === "439439988").points)), false);
  assert.equal(isWalkable(site(-480, 154)), false);
  assert.equal(isWalkable([NaN, 0]), false);
});

test("科研楼有实体碰撞，球场围栏保留地面进出通道", () => {
  assert.equal(isWalkable(midpoint(buildings.find(({ id }) => id === "research-2").points)), false);
  assert.equal(isWalkable(site(-360, 75)), false);
  assert.equal(canWalkSegment(site(250, 229), site(258, 229)), false);
  assert.equal(canWalkSegment(site(250, 265), site(258, 265)), true);
});

test("沙河校车站在教学区与东区球场之间的道路东侧，站棚前后碰撞正确", () => {
  const stop = stops.find(({ id }) => id === "bus-stop");
  const [u, v] = local(stop.mapPoint);
  const [left, north, right, south] = shaheBusStop.platform;
  const street = roads.filter(({id}) => ["992742374", "992742375", "1123122330"].includes(id));
  assert.ok(street.some(({points}) =>
    points.slice(1).some((b, i) => edgeDistance(stop.mapPoint, [points[i], b]) < 5)));
  assert.ok(Math.abs(u - left) < 1 && v > north && v < south);
  assert.ok(canWalkSegment(site(left + 0.63, 167), site(left + 0.63, 196)));
  assert.ok(isWalkable(site(244.0, 181.85)));
  assert.equal(canWalkSegment(site(244.0, 181.85), site(right + 1, 181.85)), false);
  assert.ok(distance(stop.mapPoint, [836.7, 601.7]) < 2);
});

function walkFloor(path, floor) {
  for (let i=1;i<path.length;i++) {
    floor=traceHeight(path[i-1],path[i],floor);
    assert.notEqual(floor,null,"路段中断");
  }
  return floor;
}

test("图书馆各楼层可从一楼进入并沿连续楼梯返回室外", () => {
  const lobby=site(135.2,69.5), exterior=site(135,117);
  for (const {id,u,v,floor} of libraryDestinations) {
    const point=site(u,v);
    assert.ok(isWalkable(point,floor),id);
    const inbound=routeBetween(lobby,point,0,floor);
    assert.ok(inbound,id);
    assert.equal(walkFloor(inbound,0),floor,id);
    const outbound=routeBetween(point,exterior,floor,0);
    assert.ok(outbound,id);
    assert.equal(walkFloor(outbound,floor),0,id);
  }
});

test("各楼梯支持双向行走和转向，楼板的中庭和采光井开洞阻挡跨越", () => {
  for (const {lower,upper,path} of libraryStairs) {
    const waypoints=path.map(fromSite);
    assert.equal(walkFloor(waypoints,lower.y),upper.y,lower.id+"-"+upper.id);
    assert.equal(walkFloor(waypoints.slice().reverse(),upper.y),lower.y);
  }
  const midpoint=site(132.72,42.1);
  const onStairs=traceHeight(site(132.72,52.6),midpoint,0);
  assert.ok(onStairs>0 && onStairs<libraryFloors[3].y);
  const after=site(129.9,70.9), route=routeBetween(midpoint,after,onStairs,libraryFloors[4].y);
  assert.ok(route);
  assert.equal(walkFloor(route,onStairs),libraryFloors[4].y);
  for (const f of libraryFloors.slice(3)) {
    assert.equal(isWalkable(site(...library.center),f.y),false,f.id);
    assert.equal(isWalkable(site(library.center[0],23.5),f.y),false,f.id);
  }
  assert.equal(isWalkable(site(180,60),libraryFloors.at(-1).y),false);
});

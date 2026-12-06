import assert from "node:assert/strict";
import test from "node:test";
import { roads as sourceRoads } from "../client/src/campus/data/geography.js";
import { canWalkSegment } from "../client/src/campus/engine/walk-network.js";
import { roadEdgeWidth } from "../client/src/campus/kit/paving.js";
import { campusWalkingRoads } from "../client/src/campus/places/main/main-passages.js";
import { roads as shaheRoads, shaheBusStop, site } from "../client/src/shahe/data/campus.ts";
import { canWalkSegment as canWalkShaheSegment, edgeDistance } from "../client/src/shahe/navigation.ts";

function checkCrossSection(canWalk, road, axis, station, span) {
  const endIndex = road.points.findIndex((end, i) =>
    i > 0 && (road.points[i - 1][axis] - station) * (end[axis] - station) < 0);
  assert.ok(endIndex > 0, road.id);
  const [a, b] = road.points.slice(endIndex - 1, endIndex + 1);
  const dx = b[0] - a[0], dz = b[1] - a[1];
  const t = (station - a[axis]) / (b[axis] - a[axis]);
  const x = a[0] + dx * t, z = a[1] + dz * t;
  const offset = span / (2 * Math.hypot(dx, dz));
  assert.ok(canWalk([x - dz * offset, z + dx * offset], [x + dz * offset, z - dx * offset]), road.id);
}

test("学院路校准断面沿用原路网，车行面与步行带可连续横穿", () => {
  for (const [id, axis, station, width, pavedWidth] of [
    ["42943243", 1, 130, 9.5, 13.5],
    ["88777868", 0, 544, 10.5, 14],
    ["1413416410", 0, 731, 10.5, 14.5],
  ]) {
    const road = campusWalkingRoads.find((entry) => entry.id === id);
    const original = sourceRoads.find((entry) => entry.id === id);
    assert.equal(road.points, original.points);
    assert.equal(road.width, width);
    assert.equal(road.width + roadEdgeWidth(road), pavedWidth);
    checkCrossSection(canWalkSegment, road, axis, station, pavedWidth);
  }
});

test("沙河主路与支路的尺度可区分，主路横断面保持连通", () => {
  for (const [id, axis, station, width, pavedWidth] of [
    ["791195279", 1, 468, 9, 15],
    ["992727793", 0, 605, 10, 15],
    ["992742376", 0, 894, 11, 14],
    ["992742375", 1, 578, 7.5, 14],
    ["992742374", 1, 677, 9, 13],
  ]) {
    const road = shaheRoads.find((entry) => entry.id === id);
    assert.equal(road.width, width);
    assert.equal(road.width + road.edgeWidth, pavedWidth);
    checkCrossSection(canWalkShaheSegment, road, axis, station, pavedWidth);
  }
  assert.equal(shaheRoads.find(({ id }) => id === "446085861").width, 4.5);
});

test("沙河校车站台沿街侧位于车行铺面边缘之外", () => {
  const [left, north, , south] = shaheBusStop.platform;
  for (const id of ["992742375", "992742374"]) {
    const road = shaheRoads.find((entry) => entry.id === id);
    for (const v of [north, (north + south) / 2, south]) {
      const point = site(left, v);
      assert.ok(road.points.slice(1).every((end, i) =>
        edgeDistance(point, [road.points[i], end]) > road.width / 2), id);
    }
  }
});

import assert from "node:assert/strict";
import test from "node:test";
import { buildings } from "../client/src/campus/data/geography.js";
import { fixedBuildingViews } from "../client/src/campus/data/building-comparisons.js";
import {
  inTeachingPairForecourt,
  teachingPairEntranceFrame,
  teachingPairFloor,
  teachingPairIds,
  teachingPairViews,
} from "../client/src/campus/places/teaching/teaching-pair.js";

test("一、二号楼北门的门槛、柱廊铺地和未来室内对位共享同一标高", () => {
  for (const id of teachingPairIds) {
    const frame = teachingPairEntranceFrame(id);
    const { entrance, porch } = teachingPairViews.find((view) => view.id === id);
    const doors = frame.northOpenings.filter((opening) => opening.kind === "door");
    assert.equal(doors.length, 3);
    assert.equal(teachingPairFloor(...entrance), doors[1].bottom);
    assert.equal(teachingPairFloor(...porch), doors[1].bottom);
    for (const { outside, inside } of doors) {
      assert.ok(Math.abs(Math.hypot(inside[0] - outside[0], inside[1] - outside[1]) - 0.34) < 1e-8);
      const [x, z] = outside.map((v, i) => v - frame.inward[i] * 10);
      assert.ok(inTeachingPairForecourt(x, z));
    }
  }
});

test("二号楼平进南门使用独立机位、实景和墙洞坐标", () => {
  const id = "265004783";
  const frame = teachingPairEntranceFrame(id);
  const doors = frame.southOpenings.filter((opening) => opening.kind === "door");
  assert.equal(doors.length, 1);
  const [{ outside, inside, bottom }] = doors;
  assert.ok(bottom <= 0.05);
  assert.ok(inside[1] < outside[1]);
  assert.equal(frame.southOpenings.filter((opening) => opening.kind === "transom").length, 3);
  const building = buildings.find((entry) => entry.id === id);
  const [north, , south] = fixedBuildingViews(building, buildings);
  assert.ok(north.eye[2] < frame.origin[1]);
  assert.ok(south.eye[2] > outside[1]);
  assert.notEqual(north.reference.image, south.reference.image);
});

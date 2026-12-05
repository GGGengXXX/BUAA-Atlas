import assert from "node:assert/strict";
import test from "node:test";
import { mappedDoors } from "../client/src/campus/data/entrances.js";
import { canWalkSegment } from "../client/src/campus/engine/walk-network.js";
import { walkingHeight } from "../client/src/campus/engine/walking-height.js";
import { libraryLocalPoint, librarySouth, libraryWorldPoint } from "../client/src/campus/places/library-geometry.ts";

test("图书馆南门洞与地图门点对齐，正门前可步行到平台", () => {
  const [u, v] = libraryLocalPoint(...mappedDoors[88777864][0].slice(0, 2));
  const { doorV, doorCenters, doorWidth, threshold } = librarySouth.entry;
  assert.ok(Math.abs(v - doorV) < 0.1);
  assert.ok(doorCenters.some((center) => Math.abs(u - center) < doorWidth / 2));
  const platform = libraryWorldPoint(u, 2);
  assert.ok(canWalkSegment(libraryWorldPoint(u, 9), platform));
  assert.equal(walkingHeight(...platform), threshold);
});

test("图书馆台阶和东侧坡道连接广场与同一门槛标高", () => {
  const { center, landing, ramp } = librarySouth;
  for (let i = 0; i < landing.stepCount; i++) {
    const v = landing.frontV + (i + 0.5) * landing.stepDepth;
    const expected = (landing.stepCount - i) * landing.topY / (landing.stepCount + 1);
    assert.ok(Math.abs(walkingHeight(...libraryWorldPoint(center, v)) - expected) < 1e-6);
  }
  const middleV = (ramp.nearV + ramp.farV) / 2;
  const start = libraryWorldPoint(ramp.startU + 0.1, middleV);
  const middle = libraryWorldPoint((ramp.startU + ramp.endU) / 2, middleV);
  const end = libraryWorldPoint(ramp.endU + 0.1, middleV);
  assert.ok(canWalkSegment(start, end));
  assert.ok(Math.abs(walkingHeight(...start) - ramp.topY) < 0.01);
  assert.ok(Math.abs(walkingHeight(...middle) - (ramp.topY + ramp.endY) / 2) < 1e-6);
  assert.equal(walkingHeight(...end), 0);
});

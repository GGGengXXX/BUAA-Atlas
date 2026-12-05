import assert from "node:assert/strict";
import test from "node:test";
import { buildings } from "../client/src/campus/data/geography.js";
import { comparisonFor, fixedBuildingViews } from "../client/src/campus/data/building-comparisons.js";
import { applyHeightEvidence } from "../client/src/campus/data/height-evidence.js";

test("每个建筑体量都有可复现的外立面和正北屋面机位", () => {
  const campus = buildings.map((b) => ({ ...b }));
  applyHeightEvidence(campus);
  for (const b of campus) {
    const views = fixedBuildingViews(b, campus);
    assert.deepEqual(views, fixedBuildingViews(b, campus), b.id);
    assert.ok(views.length >= 3, b.id);
    for (const view of views) {
      assert.equal(view.eye.length, 3, b.id);
      assert.equal(view.aim.length, 3, b.id);
      assert.ok([...view.eye, ...view.aim].every(Number.isFinite), b.id);
      assert.ok(view.span > 0 || view.fov > 0, b.id);
    }
    const roof = views.at(-1);
    assert.deepEqual([roof.eye[0], roof.eye[2]], [roof.aim[0], roof.aim[2]], b.id);
    const url = new URL(roof.reference.url);
    assert.equal(url.hostname, "server.arcgisonline.com", b.id);
    assert.equal(url.searchParams.get("size"), "960,720", b.id);
    const [west, south, east, north] = url.searchParams.get("bbox").split(",").map(Number);
    assert.ok(west < east && south < north, b.id);
  }
});

test("没有外立面来源的楼栋保持轮廓资料状态", () => {
  const campus = buildings.map((b) => ({ ...b }));
  const original = comparisonFor(campus.find((b) => b.id === "r7940925-p1"));
  const roof = original.photos.find((p) => new URL(p.url).searchParams.get("s") === "15110309");
  assert.equal(roof?.kind, "pano");
  for (const b of campus) {
    const record = comparisonFor(b);
    assert.equal(record.photos.length === 0, record.coverage === "map", b.id);
    assert.equal(new URL(record.footprint).hostname, "www.openstreetmap.org", b.id);
  }
});

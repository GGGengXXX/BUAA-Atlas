import assert from "node:assert/strict";
import test from "node:test";
import { comparePair } from "../art-source/compare-pair.mjs";

const landmarks = [
  { name: "左上", photo: [0, 0], model: [0.25, 0] },
  { name: "右上", photo: [0.5, 0], model: [0.75, 0] },
  { name: "右下", photo: [0.5, 0.5], model: [0.75, 0.5] },
  { name: "左下", photo: [0, 0.5], model: [0.25, 0.5] },
];

test("按画面对角线报告地标位移，并按相交面积计算反向轮廓的 IoU", () => {
  const report = comparePair({
    frameSize: [800, 600],
    landmarks,
    polygons: [{ name: "立面", landmarks: ["左下", "右下", "右上", "左上"] }],
    thresholds: { meanDistancePct: 20, maxDistancePct: 20, minPolygonIoUPct: 33 },
  });
  assert.equal(report.frameDiagonalPx, 1000);
  assert.equal(report.meanDistancePx, 200);
  assert.equal(report.maxDistancePct, 20);
  assert.ok(Math.abs(report.polygons[0].iouPct - 100 / 3) < 1e-10);
  assert.equal(report.pass, true);
});

test("检测超出阈值，只有配对色样才报告 ΔE76", () => {
  const report = comparePair({
    landmarks,
    swatches: [{ name: "色样", photo: [0, 0, 0], model: [255, 255, 255] }],
    thresholds: { maxMeanDeltaE: 99 },
  });
  assert.equal(report.pass, false);
  assert.ok(Math.abs(report.meanDeltaE76 - 100) < 1e-4);
  assert.deepEqual(report.checks.map(({ name, pass }) => ({ name, pass })), [{ name: "maxMeanDeltaE", pass: false }]);
  assert.equal(comparePair({ landmarks }).pass, null);
  assert.throws(() => comparePair({ landmarks, thresholds: { minPolygonIoUPct: 70 } }), /缺少阈值/);
});

test("禁止用交叉轮廓验证重叠率", () => {
  assert.throws(() => comparePair({
    landmarks,
    polygons: [{ name: "立面", landmarks: ["左上", "右下", "右上", "左下"] }],
  }), /沿边界顺序/);
});

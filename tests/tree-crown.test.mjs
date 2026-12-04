import assert from "node:assert/strict";
import test from "node:test";
import { crownGeometry, crownLobe } from "../dist/tree-crown.js";

test("crown keeps the original triangle budget and closes duplicated UV seams", () => {
  const geometry = crownGeometry();
  const { position, normal, color } = geometry.attributes;
  assert.equal(position.count / 3, 80);
  const vertices = new Map();
  for (let i = 0; i < position.count; i++) {
    const read = (a) => [a.getX(i), a.getY(i), a.getZ(i)];
    const key = read(normal).join(",");
    const value = [...read(position), ...read(color)];
    assert.ok(value.every(Number.isFinite));
    if (vertices.has(key)) assert.deepEqual(value, vertices.get(key));
    vertices.set(key, value);
  }
  assert.equal(vertices.size, 42);
});

test("tree proportions vary between seeds but stay stable across reloads", () => {
  for (let k = 0; k < 3; k++) {
    const a = crownLobe(0.25, k);
    assert.deepEqual(a, crownLobe(0.25, k));
    assert.notDeepEqual(a, crownLobe(0.75, k));
    for (let i = 0; i <= 100; i++) {
      const { width, height, depth, spread } = crownLobe(i / 100, k);
      assert.ok(Math.min(width, height, depth) > spread);
      assert.ok(Math.max(width, height, depth) <= 1);
    }
  }
});

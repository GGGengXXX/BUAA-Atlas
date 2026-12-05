import assert from "node:assert/strict";
import test from "node:test";
import { readdirSync } from "node:fs";
import { parseLayout, cellAt, cellCenter, propCells } from "../client/src/interiors/engine/layout.ts";
import { findPath, slide } from "../client/src/interiors/engine/nav.ts";
import { placeInterior } from "../client/src/interiors/engine/placement.ts";
import { PROP_FOOTPRINTS } from "../client/src/interiors/engine/footprints.ts";
import { PROPS } from "../client/src/interiors/engine/props.ts";
import { buildings } from "../client/src/campus/data/geography.js";
import { isWalkable } from "../client/src/campus/engine/walk-network.js";

const roomsDir = new URL("../client/src/interiors/rooms/", import.meta.url);
const ids = readdirSync(roomsDir).filter((d) => !d.startsWith("."));

function inside([x, z], poly) {
  let hit = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, zi] = poly[i], [xj, zj] = poly[j];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) hit = !hit;
  }
  return hit;
}

async function load(id) {
  const { meta } = await import(new URL(`${id}/meta.ts`, roomsDir));
  const { room } = await import(new URL(`${id}/room.ts`, roomsDir));
  const layout = parseLayout(room);
  return { meta, room, layout, zone: placeInterior(meta, layout, 0) };
}

test("每种道具同时登记了占地和外观", () => {
  assert.deepEqual(Object.keys(PROP_FOOTPRINTS).sort(), Object.keys(PROPS).sort());
});

for (const id of ids) {
  test(`室内 ${id}：网格合法、出生点可站、每个出口都走得到`, async () => {
    const { meta, room, layout } = await load(id);
    assert.equal(meta.id, id, "meta.id 必须与目录名一致");
    assert.ok(meta.name && meta.building && meta.sources?.length, "meta 需要名称、所在建筑与资料来源");
    assert.ok(layout.exits.length > 0, "至少要有一个出口");
    for (const p of room.props ?? []) assert.ok(PROP_FOOTPRINTS[p.kind], `未知道具 ${p.kind}`);
    for (const [name, spawn] of Object.entries(room.spawns)) {
      const at = [spawn.at[0] * layout.tile, spawn.at[1] * layout.tile];
      const i = cellAt(layout, ...at);
      assert.ok(i >= 0 && !layout.solid[i], `出生点 ${name} 落在障碍上`);
      for (const exit of layout.exits) {
        assert.ok(findPath(layout, at, cellCenter(layout, exit.index)), `从 ${name} 走不到出口格 ${exit.index}`);
      }
    }
  });

  test(`室内 ${id}：放进校园后位于所属建筑内，门外接得上校园路网`, async () => {
    const { meta, layout, zone } = await load(id);
    const host = buildings.find((b) => b.id === meta.building);
    assert.ok(host, `找不到建筑 ${meta.building}`);
    const t = layout.tile, w = (layout.cols - 0.5) * t, h = (layout.rows - 0.5) * t;
    for (const corner of [[-t / 2, -t / 2], [w, -t / 2], [w, h], [-t / 2, h]]) {
      const p = zone.toWorld(...corner);
      assert.ok(inside(p, host.points), `网格角 ${p.map((v) => v.toFixed(1))} 超出${host.name}的外轮廓`);
    }
    assert.ok(isWalkable(zone.doorOutside), `门外落脚点 ${zone.doorOutside} 不可步行`);
    const spawn = Object.values((await import(new URL(`${id}/room.ts`, roomsDir))).room.spawns)[0];
    const start = zone.toWorld(spawn.at[0] * t, spawn.at[1] * t);
    assert.ok(zone.walkable(...start), "出生点在世界坐标下不可走");
    assert.ok(zone.route(start, zone.doorOutside), "从室内走不到门外");
    assert.ok(zone.facadeOpenings.length > 0, "外墙应开出窗洞或门洞");
  });
}

test("道具占地按重叠取格，不会把 1 米宽的过道堵死", () => {
  const a = propCells({ kind: "diningTable", at: [20, 10], w: 1.6 }, 64, 40);
  const b = propCells({ kind: "diningTable", at: [25, 10], w: 1.6 }, 64, 40);
  const colsA = a.map((i) => i % 64), colsB = b.map((i) => i % 64);
  assert.ok(Math.min(...colsB) - Math.max(...colsA) >= 2);
});

test("滑动碰撞：撞墙沿墙滑动，不会穿墙", () => {
  const layout = parseLayout({
    grid: ["#####", "#...#", "#...#", "#####"],
    spawns: { entrance: { at: [2, 1], facing: 0 } },
  });
  const [x, z] = slide(layout, 1, 1, 0.2, -0.6);
  assert.equal(z, 1, "向北撞墙，z 不变");
  assert.ok(Math.abs(x - 1.2) < 1e-9, "x 方向继续滑动");
});

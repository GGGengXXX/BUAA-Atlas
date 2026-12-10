import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { buildings } from "../client/src/campus/data/geography.js";
import { walkingHeight } from "../client/src/campus/engine/walking-height.js";
import { canWalkSegment, isWalkable, routeBetween } from "../client/src/campus/engine/walk-network.js";
import { applyCampusPixelShading } from "../client/src/vendor/campus-open-suite/art-engine/pixel-shading.js";
import { applyCampusWatercolorMaterials } from "../client/src/campus/engine/campus-materials.ts";
import { auditCampusArt } from "../client/src/campus/engine/campus-art-audit.ts";
import {
  insideSouthTwenty,
  southTwentyBaseY,
  southTwentyBuildingId,
  southTwentyEntry,
  southTwentyLabel,
  southTwentyLaundryPoint,
  southTwentyLevels,
  southTwentyOrigin,
  southTwentyOutside,
  southTwentyRoom306Floor,
  southTwentyRoom306Point,
  southTwentyShowerPoint,
  southTwentyToWorld,
} from "../client/src/campus/places/south-twenty/plan.ts";
import { buildSouthTwenty } from "../client/src/campus/places/south-twenty/south-twenty.ts";

test("南区 20 公寓准确对位至 OSM 407857810，四层高程与校园地面连续衔接", () => {
  const b = buildings.find((item) => item.id === southTwentyBuildingId);
  assert.ok(b, "geography.js 中应存在 20 公寓");
  const cx = b.points.reduce((s, p) => s + p[0], 0) / b.points.length;
  const cz = b.points.reduce((s, p) => s + p[1], 0) / b.points.length;
  assert.ok(Math.hypot(cx - southTwentyOrigin[0], cz - southTwentyOrigin[1]) < 0.1);
  assert.ok(Math.abs(southTwentyBaseY - 0.45) < 1e-9);
  assert.equal(southTwentyLevels.length, 4);
  assert.equal(walkingHeight(...southTwentyEntry, 0), 0);
  assert.ok(Math.abs(walkingHeight(...southTwentyRoom306Point, southTwentyRoom306Floor) - 6.85) < 1e-6);
});

test("可以从校园道路走入 20 公寓主入口并跨楼层导航至 306 宿舍、淋浴间与洗衣间，且不可穿外墙", () => {
  assert.equal(isWalkable(southTwentyOutside, 0), true);
  assert.equal(isWalkable(southTwentyEntry, 0), true);
  assert.equal(canWalkSegment(southTwentyOutside, southTwentyEntry, 0), true);

  const toRoom = routeBetween(southTwentyOutside, southTwentyRoom306Point, 0, southTwentyRoom306Floor);
  assert.ok(toRoom && toRoom.length > 4, "应能从室外自动导航至 306 宿舍");

  const toShower = routeBetween(
    southTwentyRoom306Point,
    southTwentyShowerPoint,
    southTwentyRoom306Floor,
    southTwentyRoom306Floor,
  );
  assert.ok(toShower && toShower.length >= 3, "应能从 306 宿舍导航至 3F 淋浴间");

  const toLaundry = routeBetween(southTwentyOutside, southTwentyLaundryPoint, 0, southTwentyRoom306Floor);
  assert.ok(toLaundry && toLaundry.length > 4, "应能从室外导航至 3F 洗衣间");

  // 试图从北侧外墙直接穿进 1F 走廊必须被阻挡
  const northOutside = southTwentyToWorld(0, -8.5);
  const firstCorridor = southTwentyToWorld(0, 0);
  assert.equal(canWalkSegment(northOutside, firstCorridor, 0), false);
  assert.equal(insideSouthTwenty(...northOutside, 0), false);

  assert.equal(southTwentyLabel(...southTwentyEntry, 0), "20公寓 · 一楼入口前室");
  assert.equal(southTwentyLabel(...southTwentyRoom306Point, southTwentyRoom306Floor), "20公寓 · 306宿舍");
  assert.equal(southTwentyLabel(...southTwentyShowerPoint, southTwentyRoom306Floor), "20公寓 · 3F 淋浴间");
});

test("南区 20 公寓水彩合批模型无 NaN、无未覆盖材质，且支持远景室内细节 LOD", () => {
  const scene = new T.Scene();
  const dorm = buildSouthTwenty();
  scene.add(dorm);

  const stats = dorm.userData.stats;
  assert.ok(stats.shellDrawCalls <= 60, `建筑主体 draw calls 过高: ${stats.shellDrawCalls}`);
  assert.ok(stats.totalDrawCalls <= 120, `总 draw calls 过高: ${stats.totalDrawCalls}`);
  assert.ok(stats.totalTriangles < 600000, `总三角形超出合理范围: ${stats.totalTriangles}`);

  dorm.traverse((obj) => {
    if (obj instanceof T.Mesh) {
      assert.ok(Number.isFinite(obj.geometry.boundingSphere?.radius), "不应存在 NaN 几何体");
    }
  });

  // 远景 LOD 自动隐藏室内高细度陈设，近景及室内自动显示
  dorm.userData.updateLod(0, 0, false);
  assert.equal(dorm.userData.detailGroup.visible, false);
  dorm.userData.updateLod(southTwentyOrigin[0], southTwentyOrigin[1] + 20, false);
  assert.equal(dorm.userData.detailGroup.visible, true);

  applyCampusPixelShading(scene);
  applyCampusWatercolorMaterials(scene);
  const audit = auditCampusArt(scene);
  assert.deepEqual(audit.uncovered, [], `存在未覆盖水彩管线的材质: ${JSON.stringify(audit.uncovered)}`);
});

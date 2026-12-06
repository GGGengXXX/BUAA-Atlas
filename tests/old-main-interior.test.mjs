import test from "node:test";
import assert from "node:assert/strict";
import { buildings } from "../client/src/campus/data/geography.js";
import { canWalkSegment, isWalkable, routeBetween, slideMove } from "../client/src/campus/engine/walk-network.js";
import { walkingHeight } from "../client/src/campus/engine/walking-height.js";
import { oldMainBridgeShapes, oldMainFacadeCuts, oldMainFoyerEntry, oldMainLocal, oldMainRooms,
  oldMainSecondFloor, oldMainViews, oldMainWorld } from "../client/src/campus/places/main/old-main-plan.ts";
import { oldMainEastWindows, oldMainUpperPaths } from "../client/src/campus/places/main/old-main-upper-plan.ts";
import { threeFloors, threeLiftPoint, threeOutside } from "../client/src/campus/places/teaching/teaching-three/plan.ts";

function walk(route, floor) {
  assert.ok(route?.length > 1, "缺少步行路线");
  let point = route[0];
  const levels = new Set([floor]);
  for (const target of route.slice(1)) {
    for (let tick = 0; ; tick++) {
      const dx = target[0] - point[0], dz = target[1] - point[1], distance = Math.hypot(dx, dz);
      if (distance < 0.00001) break;
      const fraction = Math.min(1, 0.104 / distance);
      const next = slideMove(point, dx * fraction, dz * fraction, floor);
      assert.ok(tick < 3000 && Math.hypot(next[0] - point[0], next[1] - point[1]) > 0.000001,
        `步行受阻，本地坐标 ${oldMainLocal(...point).map(n => n.toFixed(2))}，标高 ${floor}，终点 ${target}`);
      point = next;
      floor = walkingHeight(...point, floor);
      levels.add(floor);
    }
  }
  return { floor, levels };
}

const oldMain = oldMainViews.find(({ id }) => id === "old-main-second");
const one = oldMainViews.find(({ id }) => id === "old-main-teaching-one");
const three = { point: threeLiftPoint, floor: threeFloors[1].y };
function between(a, b) {
  return routeBetween(a.point, b.point, a.floor, b.floor);
}

test("从东门廊经过老主楼大堂和逐级楼梯上二层，可原路返回", () => {
  const courtyard = { point: oldMainWorld(17, 0), floor: 0 };
  const out = walk(between(courtyard, oldMain), 0);
  assert.equal(out.floor, oldMainSecondFloor);
  assert.ok(out.levels.size >= 32);
  assert.equal(walk(between(oldMain, courtyard), oldMain.floor).floor, 0);
  assert.equal(walk(between(oldMainFoyerEntry, oldMain), oldMainFoyerEntry.floor).floor, oldMain.floor);
});

test("两座连廊双向贯通三号楼、老主楼和一号楼，三号楼端逐级换高", () => {
  for (const [a, b, min] of [[oldMain, three, 8], [three, one, 8], [one, oldMain, 1]]) {
    const forward = walk(between(a, b), a.floor);
    const reverse = walk(between(b, a), b.floor);
    assert.equal(forward.floor, b.floor);
    assert.equal(reverse.floor, a.floor);
    assert.ok(forward.levels.size >= min && reverse.levels.size >= min);
  }
  assert.equal(walk(between(one, { point: threeOutside, floor: 0 }), one.floor).floor, 0);
});

test("同一水平坐标可在桥下走路，连廊两侧不能踏空或穿进封闭房间", () => {
  for (const [road, end, across] of [
    [[874.6, 196.98], [881.2, 196.61], [862.4, 197.4]],
    [[881.7, 353.7], [885.7, 353.5], [862, 354.5]],
  ]) {
    assert.equal(walkingHeight(...road, 0), 0);
    assert.equal(walkingHeight(...road, oldMainSecondFloor), oldMainSecondFloor);
    assert.ok(canWalkSegment(across, end, 0));
    assert.ok(canWalkSegment(end, across, 0));
    assert.ok(!canWalkSegment(road, across, oldMainSecondFloor));
    assert.ok(!canWalkSegment(road, end, oldMainSecondFloor));
  }
  assert.equal(isWalkable(oldMainWorld(-16, 0), oldMainSecondFloor), false);
  const { area } = oldMainRooms[2];
  const room = { point: oldMainWorld((area[0] + area[2]) / 2, (area[1] + area[3]) / 2), floor: oldMainSecondFloor };
  assert.ok(!canWalkSegment(oldMainWorld(-22.1, -32), room.point, room.floor));
  assert.equal(walk(between(oldMain, room), oldMain.floor).floor, room.floor);
  assert.equal(isWalkable(oldMainWorld(-12, -30), room.floor), false);
});

test("立面只有接头和主楼内部连接带开洞，桥口标高高于桥下净空", () => {
  const required = ["265004775", "265004778", "265004779", "265004782", ...oldMainBridgeShapes.map(({ id }) => id)];
  for (const id of required) {
    const { points } = buildings.find((b) => b.id === id);
    const openings = points.flatMap((p, i) => oldMainFacadeCuts(id, p, points[(i + 1) % points.length]));
    assert.ok(openings.length, id);
    for (const [left, right, bottom, top] of openings) {
      assert.ok(right - left <= 5.6, id);
      assert.ok(bottom > 4.85 && top - bottom > 2.2, id);
    }
  }
});

const view = (id) => oldMainViews.find((v) => v.id === `old-main-${id}`);

test("老主楼从首层到六层可双向逐级步行，五层两翼和六层报告厅接入同一楼梯", () => {
  const foyer = oldMainFoyerEntry, six = view("auditorium");
  const route = between(foyer, six);
  const high = walk(route, foyer.floor);
  assert.equal(high.floor, six.floor);
  assert.ok(high.levels.size > 110, "一至六层应经过逐级踏面");
  assert.equal(walk(between(six, foyer), six.floor).floor, foyer.floor);
  for (const [x, z] of [[-83.5, -52.2], [-82, 51.75]]) {
    const five = { point: oldMainWorld(x, z), floor: view("fifth").floor };
    assert.equal(walk(between(six, five), six.floor).floor, five.floor);
  }
  assert.equal(isWalkable(oldMainWorld(-61, 51.75), six.floor), false, "六层没有外翼楼板");
  assert.ok(!canWalkSegment(view("sixth").point, oldMainWorld(-17.27, -13.45), six.floor));
});

test("主 M 可从西门走到四层，两个连接口在同层，南北连廊仍可到达", () => {
  const west = { point: oldMainWorld(-92.35, -0.26), floor: 0 };
  const m4 = view("m-4"), third = view("third"), m3 = view("m-3");
  const ascent = walk(between(west, m4), 0);
  assert.equal(ascent.floor, m4.floor);
  assert.ok(ascent.levels.size >= 79);
  assert.equal(walk(between(m4, west), m4.floor).floor, 0);
  for (const [a, b] of [[m3, third], [m4, view("fourth")], [view("m-2"), view("second")]]) {
    const result = walk(between(a, b), a.floor);
    assert.equal(result.floor, b.floor);
    assert.equal(result.levels.size, 1);
  }
  const south = view("south-bridge");
  assert.equal(walk(between(m4, south), m4.floor).floor, south.floor);
});

test("有照片的教室和展厅可访问，座席、展墙及楼梯井有碰撞", () => {
  for (const [from, labels] of [
    ["third", ["321", "323"]],
    ["fifth", ["gallery", "lounge"]],
    ["sixth", ["auditorium", "601"]],
    ["m", ["m101"]],
    ["m-3", ["m301"]],
  ]) {
    for (const id of labels) {
      const a = view(from), room = view(id);
      assert.equal(walk(between(a, room), a.floor).floor, room.floor, id);
      assert.ok(room.source.startsWith("https://"));
      assert.equal(room.verified, false);
    }
  }
  assert.equal(isWalkable(oldMainWorld(-17, 7), view("third").floor), false, "教室座席不可穿过");
  assert.equal(isWalkable(oldMainWorld(-18, -42), view("fifth").floor), false, "展厅背景墙不可穿过");
  assert.equal(isWalkable(oldMainWorld(-17.28, -13.2), view("third").floor), false, "楼梯井中间没有楼板");
});

test("高层路网的每段踏面、房门和座席通道都能双向走通", () => {
  for (const path of oldMainUpperPaths) {
    for (const [i, from] of path.slice(0, -1).entries()) {
      const to = path[i + 1];
      assert.ok(canWalkSegment(from.point, to.point, from.floor));
      assert.ok(canWalkSegment(to.point, from.point, to.floor));
    }
  }
  assert.ok(oldMainEastWindows.some(({ room }) => room === "六层多功能报告厅"));
});

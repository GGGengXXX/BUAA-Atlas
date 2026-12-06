import assert from "node:assert/strict";
import test from "node:test";
import { createTDChallenge, tdStageStart, tdStages } from "../client/src/campus/places/td-challenge.ts";
import { tdLength, tdPoint, tdPosts } from "../client/src/campus/places/td-layout.ts";
import { canWalkSegment, isWalkable, routeBetween } from "../client/src/campus/engine/walk-network.js";

test("六关可全程完成，每关结束后能从步道进入下一关", () => {
  const game = createTDChallenge();
  let point = tdPoint(0, -6.8);
  assert.equal(game.offer(point).stage, tdStages[0]);
  for (const [i, stage] of tdStages.entries()) {
    const start = tdStageStart(stage);
    assert.ok(routeBetween(point, start), stage.name);
    assert.equal(game.offer(start).ready, true);
    game.begin(stage);
    let frame;
    for (let n = 0; n < 600 && game.active; n++) {
      const { control } = game.current;
      if (["left", "right", "vault"].includes(control)) game.press(control);
      frame = game.step(0.05, true);
    }
    assert.ok(frame?.finished, stage.name);
    assert.equal(frame.y, 0, stage.name);
    assert.ok(isWalkable(frame.point), stage.name);
    assert.equal(game.completed, i + 1);
    point = frame.point;
  }
  assert.equal(game.offer(point).complete, true);
  assert.ok(routeBetween(point, tdPoint(0, tdLength + 5)));
  game.reset();
  assert.equal(game.completed, 0);
});

test("F 翻墙越过器械碰撞，攀爬松键停住且可退回起脚点", () => {
  const game = createTDChallenge();
  const [vault, ladder] = tdStages;
  const before = tdStageStart(vault);
  game.begin(vault);
  const air = game.step(0.38, false);
  assert.ok(air.y > 0.9);
  const land = game.step(0.5, false);
  assert.equal(land.y, 0);
  assert.equal(canWalkSegment(before, land.point), false);
  assert.deepEqual(game.step(0.2, false).point, land.point);

  game.begin(ladder);
  const climbing = game.step(0.94, true);
  assert.ok(climbing.y > 1);
  assert.equal(game.step(0.4, false).y, climbing.y);
  assert.deepEqual(game.cancel(), tdStageStart(ladder));
  assert.equal(game.active, false);
  assert.equal(game.completed, 0);
});

test("梅花桩落到交替站位，踩错一脚只重试这一关", () => {
  const game = createTDChallenge();
  const stage = tdStages.find(({ name }) => name === "梅花桩");
  game.begin(stage);
  game.press("left");
  const first = game.step(0.5, false);
  const [u, y, s] = tdPosts[0][3];
  assert.deepEqual(first.point, tdPoint(u, s));
  assert.equal(first.y, y);
  assert.equal(game.current.control, "right");
  game.press("left");
  assert.equal(game.current.retry, true);
  assert.deepEqual(game.step(0.15, false).point, tdStageStart(stage));
  assert.equal(game.completed, 0);
});

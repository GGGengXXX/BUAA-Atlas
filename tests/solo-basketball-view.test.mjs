import assert from "node:assert/strict";
import test from "node:test";
import { Scene, Vector3 } from "three";
import { SoloGame, BALL_RACK, SOLO_HOOPS } from "../client/src/basketball/solo-game.ts";
import { createSoloView } from "../client/src/basketball/solo-view.js";

const walker = (point, extra) => ({
  ...point, floor: 0, motion: 0, avatarYaw: 0, heading: 0, vx: 0, vz: 0, ...extra,
});

test("球箱在附近加载，取球和还球对应同一只球", () => {
  const scene = new Scene(), view = createSoloView(scene), game = new SoloGame();
  view.update(game, walker({ x: 940, z: 272 }), 0);
  assert.equal(scene.children.length, 0);
  const player = walker(BALL_RACK);
  view.update(game, player, 0);
  const stock = scene.getObjectByName("箱中的篮球"), ball = scene.getObjectByName("借出的篮球");
  assert.equal(stock.count, 8);
  assert(!ball.visible);
  game.interact(player);
  view.update(game, player, 120);
  assert.equal(stock.count, 7);
  assert(ball.visible);
  assert.equal(player.basketballPose.action, "dribble");
  const before = ball.position.y;
  view.update(game, player, 280);
  assert.notEqual(ball.position.y, before);
  game.interact(player);
  view.update(game, player, 300);
  assert.equal(stock.count, 8);
  assert(!ball.visible);
  view.dispose();
  assert.equal(scene.children.length, 0);
});

test("持球、双手投篮和上篮使用同一只球，飞行路径穿过真实篮圈", () => {
  for (const kind of ["shot", "layup"]) {
    const scene = new Scene(), view = createSoloView(scene), game = new SoloGame();
    const h = SOLO_HOOPS[0], d = kind === "layup" ? 2 : 5;
    const player = walker({ x: h.x + d * h.inwardX, z: h.z + d * h.inwardZ },
      { vx: -2.7 * h.inwardX, vz: -2.7 * h.inwardZ });
    game.interact(walker(BALL_RACK)); view.update(game, player, 0);
    assert(game.begin(player, 100)); view.update(game, player, 150);
    assert.equal(player.basketballPose.kind, kind);
    assert.equal(player.basketballPose.action, "gather");
    const release = kind === "layup" ? 180 : 800;
    assert(game.release(player, release));
    assert.equal(game.shot.made, true);
    const ball = scene.getObjectByName("借出的篮球");
    view.update(game, player, release + 100);
    assert.equal(player.basketballPose.action, "release");
    assert.equal(player.basketballPose.kind, kind);
    view.update(game, player, release + game.shot.rimMs);
    assert(ball.position.distanceTo(new Vector3(h.x,h.y,h.z)) < 1e-5);
    game.tick(release + game.shot.duration);
    view.update(game, player, release + game.shot.duration);
    assert.equal(ball.position.x, game.shot.landing.x);
    assert.equal(player.basketballPose, null);
    view.dispose();
  }
});

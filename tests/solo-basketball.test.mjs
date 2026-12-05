import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { BALL_RACK, METER_MS, SOLO_HOOPS, SoloGame, hoopAt, releaseOrigin } from "../client/src/basketball/solo-game.ts";
import { addSportsDetail } from "../client/src/campus/places/sports-detail.js";
import { isWalkable, canWalkSegment } from "../client/src/campus/engine/walk-network.js";
import { courtFenceGates } from "../client/src/campus/places/court-fences.js";
import { rackStop } from "../client/src/basketball/ball-rack.ts";

const first = SOLO_HOOPS[0];
const rackFront = { x: BALL_RACK.x, z: BALL_RACK.z - 1.2 };
test("北门外可以借球，球车有实体且入口仍能直行穿过", () => {
  const start = rackStop.point, gate = courtFenceGates.find(g => g.id === "north");
  assert.ok(isWalkable(start));
  assert.equal(isWalkable([BALL_RACK.x, BALL_RACK.z]), false);
  assert.equal(new SoloGame().canInteract({ x: start[0], z: start[1] }), "take");
  assert.ok(canWalkSegment(start, gate.inside));
  assert.ok(canWalkSegment(gate.outside, gate.inside));
});

function position(hoop, depth, side = 0) {
  return { x: hoop.x + hoop.inwardX * depth + hoop.inwardZ * side,
    z: hoop.z + hoop.inwardZ * depth - hoop.inwardX * side };
}
const ready = () => {
  const game = new SoloGame();
  assert.ok(game.interact(rackFront));
  return game;
};
function shoot(game, pose, duration, start = 1000) {
  assert.ok(game.begin(pose, start));
  assert.ok(game.release(pose, start + duration));
  return game.shot;
}

test("十五片球场的三十个目标各与原场景的十六段篮圈对齐，各自的落球点可达", () => {
  const scene = new T.Scene();
  addSportsDetail(scene);
  const struts = scene.getObjectByName("篮球网球排球与小足球场").children.find(m => m.isInstancedMesh);
  const center = new T.Vector3(), matrix = new T.Matrix4();
  const counts = new Map(SOLO_HOOPS.map(h => [h.id, 0]));
  for (let i = 0; i < struts.count; i++) {
    struts.getMatrixAt(i, matrix);
    center.setFromMatrixPosition(matrix);
    if (Math.abs(center.y - 3.05) > 0.001) continue;
    for (const hoop of SOLO_HOOPS) {
      if (Math.abs(Math.hypot(center.x - hoop.x, center.z - hoop.z) - 0.221) < 0.002)
        counts.set(hoop.id, counts.get(hoop.id) + 1);
    }
  }
  assert.equal(counts.size, 30);
  for (const hoop of SOLO_HOOPS) {
    assert.equal(counts.get(hoop.id), 16);
    const p = position(hoop, 4);
    assert.equal(hoopAt(p), hoop);
    for (const duration of [50, 680]) {
      const shot = shoot(ready(), p, duration);
      assert.ok(isWalkable([shot.landing.x, shot.landing.z]));
      assert.equal(hoopAt(shot.landing), hoop);
    }
  }
  assert.equal(hoopAt(rackFront), null);
  assert.equal(hoopAt(position(first, -1.1)), null);
});

test("篮下朝圈移动才触发上篮，原地、横移、后撤与远处跑动选择普通出手", () => {
  const game = ready(), near = position(first, 2.3);
  const approach = { vx: -first.inwardX * 3, vz: -first.inwardZ * 3 };
  for (const p of [near, {...near, vx: first.inwardX * 3, vz: first.inwardZ * 3},
    {...near, vx: first.inwardZ * 3, vz: -first.inwardX * 3},
    {...position(first, 5), ...approach}]) assert.equal(game.preview(p).kind, "shot");
  const running = { ...near, ...approach, heading: Math.PI };
  const preview = game.preview(running);
  assert.equal(preview.kind, "layup");
  assert.ok(game.begin(running, 100));
  assert.deepEqual(game.preview(near), preview);
  assert.ok(game.release(near, 160)); // 松手前停步，仍完成已经起手的上篮。
  assert.ok(game.shot.made);
  assert.deepEqual(game.ballPosition(160), releaseOrigin(near, first, "layup"));
  const board = game.ballPosition(160 + game.shot.rimMs * 0.73);
  assert.ok(board.y > first.y && (board.x - first.x) * first.inwardX + (board.z - first.z) * first.inwardZ < 0);
  assert.ok(Math.abs(game.ballPosition(160 + game.shot.rimMs).y - 3.05) < 1e-6);
  const gather = ready();
  assert.ok(gather.begin(running, 1000));
  assert.ok(gather.release(position(first, -0.45), 1230));
  assert.ok(gather.shot.made, "合法第二步跑过篮圈，不应吞掉整次上篮");
  const abort = ready();
  assert.ok(abort.begin(running, 1000));
  assert.equal(abort.release(position(first, -2), 1600), false);
});

test("绿区随篮距缩小，跨越三分线时平滑过渡", () => {
  const g = ready();
  const width = (pose) => {
    const [start, end] = g.preview(pose).window;
    return end - start;
  };
  const widths = [1, 2, 4.2, 6, 6.7, 6.8, 8, 10, 12].map(d => width(position(first, d)));
  assert.ok(widths[0] < 450 && widths.at(-1) >= 110);
  assert.ok(widths.slice(1).every((w, i) => w < widths[i]));
  assert.ok(widths[4] - widths[5] < 10);
  const approach = { vx: -first.inwardX * 3, vz: -first.inwardZ * 3 };
  const near = { ...position(first, 1), ...approach };
  const far = { ...position(first, 3.2), ...approach };
  assert.ok(width(far) < width(near));
  for (const p of [near, far]) {
    assert.ok(shoot(ready(), p, 80).made);
    assert.equal(shoot(ready(), p, 500).made, false);
  }
});

test("向外移动蓄力时，松手按当前篮距与屏幕绿区判定", () => {
  const near = position(first, 5.8), far = position(first, 7.2);
  const game = ready();
  const nearStart = game.preview(near).window[0];
  const farStart = game.preview(far).window[0];
  const releaseAt = Math.floor((nearStart + farStart) / 2);
  assert.ok(game.begin(near, 0));
  assert.equal(game.preview(far).window[0], farStart);
  assert.ok(game.release(far, releaseAt));
  assert.equal(game.shot.made, false);
  assert.equal(game.shot.feedback, "出手偏早");
  assert.ok(shoot(ready(), near, releaseAt).made);
});

test("蓄力提示与计分共用同一绿区，命中在过筐时只结算一次", () => {
  for (const [depth, expected] of [[4, 2], [8, 3]]) {
    const pose = position(first, depth), { window: [early, late], meterMax } = ready().preview(pose);
    assert.equal(meterMax, METER_MS);
    for (const [dt, made] of [[early - 1,false],[early,true],[680,true],[late,true],[late + 1,false]]) {
      const g = ready(), shot = shoot(g, pose, dt);
      assert.equal(shot.made, made);
      assert.equal(g.stats.attempts, 1);
      g.tick(shot.at + shot.rimMs - 1);
      assert.equal(g.lastResult, null);
      g.tick(shot.at + shot.rimMs);
      assert.deepEqual(g.stats, { attempts: 1, makes: Number(made), points: made ? expected : 0 });
      g.tick(shot.at + shot.duration);
      g.tick(shot.at + shot.duration + 5000);
      assert.equal(g.stats.points, made ? expected : 0);
      assert.equal(g.phase, "loose");
    }
  }
});

test("守在落点时，球首次触地就能自动续投，命中数只结算一次", () => {
  const g = ready(), pose = position(first, 4);
  const shot = shoot(g, pose, 680);
  const bounce = shot.at + shot.rimMs + (shot.duration - shot.rimMs) / 2;
  const feet = g.ballPosition(bounce);
  g.tick(bounce - 1, feet);
  assert.equal(g.phase, "flight");
  g.tick(bounce, feet);
  assert.equal(g.phase, "held");
  assert.equal(g.shot, null);
  g.tick(bounce + 5000, feet);
  assert.deepEqual(g.stats, { attempts: 1, makes: 1, points: 2 });
  assert.ok(g.begin(feet, bounce + 5100));
});

test("投失后从远处走近会自动捡球，其他楼层和器材车边不会自动收回", () => {
  const g = new SoloGame();
  g.tick(0, rackFront);
  assert.equal(g.phase, "rack");
  assert.ok(g.interact(rackFront));
  const shot = shoot(g, position(first, 8), 60), end = shot.at + shot.duration;
  g.tick(end, rackFront);
  assert.equal(g.phase, "loose");
  g.tick(end + 16, { ...shot.landing, floor: 3 });
  assert.equal(g.phase, "loose");
  g.tick(end + 32, { ...shot.landing, x: shot.landing.x + 1.7 });
  assert.equal(g.phase, "loose");
  g.tick(end + 48, { ...shot.landing, x: shot.landing.x + 1.6 });
  assert.equal(g.phase, "held");
  g.tick(end + 64, rackFront);
  assert.equal(g.phase, "held");
  assert.ok(g.interact(rackFront));
  assert.equal(g.phase, "rack");
  assert.deepEqual(g.stats, { attempts: 1, makes: 0, points: 0 });
});

test("需到箱边取还，到落点捡球或回箱补领；取消蓄力、切出球场不会凭空出手", () => {
  const g = new SoloGame(), p = position(first, 3.7);
  assert.equal(g.interact(p), false);
  assert.equal(g.begin(p, 0), false);
  assert.equal(g.interact({...rackFront, floor: 5}), false);
  assert.ok(g.interact(rackFront));
  assert.equal(g.begin(rackFront, 0), false);
  assert.ok(g.begin(p, 0)); assert.ok(g.cancelCharge());
  assert.equal(g.release(p, 681), false);
  assert.ok(g.begin(p, 0)); assert.equal(g.release(rackFront, 681), false);
  assert.equal(g.stats.attempts, 0);
  const shot = shoot(g, p, 650);
  assert.equal(g.interact(rackFront), false);
  g.tick(shot.at + shot.duration + 12000); // 浏览器切后台，跨过篮圈、反弹和落地。
  assert.deepEqual(g.stats, {attempts:1,makes:1,points:2});
  assert.equal(g.interact(position(first, 10)), false);
  assert.equal(g.canInteract(shot.landing), "pick");
  assert.ok(g.interact(shot.landing)); assert.equal(g.phase, "held");
  const next = shoot(g, p, 30, 20000); g.tick(next.at + next.duration);
  assert.equal(g.canInteract(rackFront), "recover");
  assert.ok(g.interact(rackFront)); assert.equal(g.phase,"held");
  assert.equal(g.canInteract(rackFront),"return"); assert.ok(g.interact(rackFront));
  assert.equal(g.phase,"rack"); assert.equal(g.ballPosition(25000), null);
});

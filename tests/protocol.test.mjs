import assert from "node:assert/strict";
import test from "node:test";
import { parseClientMessage, PROTOCOL_VERSION, LIMITS } from "../shared/src/index.ts";
import { World } from "../server/src/world.ts";

const state = (scene, x = 1) => ({ scene, x, z: 2, y: 0, heading: 0, anim: "idle" });

test("协议：只接受合法消息，名字与聊天被截断", () => {
  assert.equal(parseClientMessage("not json"), null);
  assert.equal(parseClientMessage(JSON.stringify({ t: "state", s: { scene: "moon", x: 1 } })), null);
  assert.equal(parseClientMessage(JSON.stringify({ t: "state", s: state("interior:Bad Id") })), null);
  assert.deepEqual(parseClientMessage(JSON.stringify({ t: "state", s: state("interior:library") })),
    { t: "state", s: state("interior:library") });
  const flying = { ...state("campus"), y: 36, ride: "plane", pitch: 0.25, roll: -0.4 };
  assert.deepEqual(parseClientMessage(JSON.stringify({ t: "state", s: flying })), { t: "state", s: flying });
  assert.equal(parseClientMessage(JSON.stringify({ t: "state", s: { ...flying, pitch: "high" } })), null);
  assert.equal(parseClientMessage(JSON.stringify({ t: "state", s: { ...flying, roll: null } })), null);
  const hello = parseClientMessage(JSON.stringify({ t: "hello", v: 1, profile: { name: "x".repeat(99), color: "red" } }));
  assert.equal(hello.profile.name.length, LIMITS.nameLength);
  assert.equal(hello.profile.color, undefined);
  assert.equal(parseClientMessage("x".repeat(LIMITS.maxMessageBytes + 1)), null);
});

function peer(id) {
  const inbox = [];
  return { id, inbox, send: (m) => inbox.push(m), close() { this.closed = true; } };
}

test("服务器：同场景互相可见，换场景时发 leave/join，限流", () => {
  let now = 0;
  const world = new World(() => now);
  const a = peer("a"), b = peer("b"), c = peer("c");
  for (const p of [a, b, c]) {
    world.connect(p);
    world.receive(p.id, { t: "hello", v: PROTOCOL_VERSION, profile: { name: p.id } });
  }
  world.receive("a", { t: "state", s: state("campus") });
  now += 1000;
  world.receive("b", { t: "state", s: state("campus") });
  now += 1000;
  world.receive("c", { t: "state", s: state("interior:library") });
  assert.ok(a.inbox.some((m) => m.t === "join" && m.id === "b"), "a 看到 b 加入");
  assert.ok(b.inbox.some((m) => m.t === "snapshot" && m.players.some((p) => p.id === "a")), "b 收到含 a 的快照");
  assert.ok(!a.inbox.some((m) => m.id === "c"), "不同场景互不可见");

  now += 1000;
  world.receive("b", { t: "state", s: state("interior:library") });
  assert.ok(a.inbox.some((m) => m.t === "leave" && m.id === "b"));
  assert.ok(c.inbox.some((m) => m.t === "join" && m.id === "b"));

  const before = c.inbox.length;
  now += 1;
  world.receive("b", { t: "state", s: state("interior:library", 5) });
  assert.equal(c.inbox.length, before, "过快的状态被限流丢弃");

  world.disconnect("b");
  assert.ok(c.inbox.some((m) => m.t === "leave" && m.id === "b"));
});

test("服务器：协议版本不符时拒绝", () => {
  const world = new World();
  const p = peer("x");
  world.connect(p);
  world.receive("x", { t: "hello", v: PROTOCOL_VERSION + 1, profile: { name: "x" } });
  assert.equal(p.inbox[0].t, "error");
  assert.ok(p.closed);
});

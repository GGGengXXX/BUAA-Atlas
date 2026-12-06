import { buildings } from "../data/geography.js";
import { tdBars, tdDeck, tdHighWall, tdLadders, tdLength, tdLocal, tdLowWalls, tdPoint, tdPosts, tdYaw } from "./td-layout.ts";
import type { TDPoint } from "./td-layout.ts";

type Control = "forward" | "vault" | "left" | "right" | "auto";
type Motion = "walk" | "vault" | "climb" | "support" | "step";
type Move = { control: Control; motion: Motion; seconds: number; points: TDPoint[]; lift?: number; backwards?: boolean };
type Stage = { name: string; action: string; moves: Move[] };
type Cursor = { stage: Stage; move: number; elapsed: number; armed: boolean; retry: boolean };
const deckY = buildings.find(({ id }) => id === "1215950374")!.height + 0.02;
const move = (control: Control, motion: Motion, seconds: number, points: TDPoint[], lift = 0): Move =>
  ({ control, motion, seconds, points, lift });
const onGround = (u: number, s: number): TDPoint => [u, 0, s];

function vaultWalls(): Move[] {
  const u = 2.1;
  return tdLowWalls.flatMap((s, i) => {
    const vault = move("vault", "vault", 0.78, [
      onGround(u, s - 0.95), [u, 0.52, s - 0.5], [u, 1.07, s - 0.05],
      [u, 0.88, s + 0.34], onGround(u, s + 0.9),
    ]);
    const next = tdLowWalls[i + 1];
    return next === undefined ? [vault] : [
      vault, move("forward", "walk", 0.73, [onGround(u, s + 0.9), onGround(u, next - 0.95)]),
    ];
  });
}

function climbWall(u: number, s: number, y: number, start = s - 1.0, end = s + 1.0): Move[] {
  const top: TDPoint = [u, y, s + 0.36];
  return [
    move("forward", "climb", 1.85, [
      onGround(u, start), [u, 0.15, s - 0.38], [u, y * 0.78, s - 0.37], [u, y, s - 0.22], top,
    ]),
    { ...move("forward", "climb", 1.30, [top, [u, y * 0.7, s + 0.41], onGround(u, s + 0.42), onGround(u, end)]), backwards: true },
  ];
}

function balancePosts(): Move[] {
  const steps: Move[] = [];
  let from = onGround(1.39, 94.78);
  for (const [i, row] of tdPosts.entries()) {
    // 人面向南时，场地局部 x 较大的一列在左手侧。
    const to = row[i % 2 ? 2 : 3];
    steps.push(move(i % 2 ? "right" : "left", "step", 0.45, [from, to], 0.31));
    from = to;
  }
  steps.push(move("auto", "step", 0.45, [from, onGround(1.39, 104.5)], 0.20));
  return steps;
}

const barX = (tdBars.rails[6] + tdBars.rails[7]) / 2;
const deckTop: TDPoint = [tdDeck.ladderX, deckY, tdDeck.ladder - 0.12];
export const tdStages: Stage[] = [
  { name: "连跳矮墙", action: "翻第一道矮墙", moves: vaultWalls() },
  { name: "肋木屏障", action: "抓住肋木", moves: tdLadders.flatMap((s, i) =>
    climbWall(2.05, s, 2.47, i ? s - 0.80 : s - 1, i ? s + 0.99 : tdLadders[1] - 0.80)) },
  { name: "组合双杠", action: "撑上双杠", moves: [
    move("forward", "support", 0.65, [onGround(barX, tdBars.start - 0.9), [barX, 0.45, tdBars.start + 0.1]]),
    move("forward", "support", 4.25, [[barX, 0.45, tdBars.start + 0.1], [barX, 0.45, tdBars.end - 0.05]]),
    move("forward", "support", 0.57, [[barX, 0.45, tdBars.end - 0.05], onGround(barX, tdBars.end + 0.95)]),
  ] },
  { name: "梅花桩", action: "开始踩桩", moves: balancePosts() },
  { name: "翻越板墙", action: "攀上板墙", moves: climbWall(2.05, tdHighWall.s, tdHighWall.top) },
  { name: "登上攀下台", action: "上攀爬台", moves: [
    move("forward", "walk", 5.3, [
      onGround(0.4, tdDeck.north - 0.95), onGround(0.4, tdDeck.north),
      [0.4, deckY, tdDeck.rampEnd], [0.4, deckY, tdDeck.rampEnd + 0.8],
      [tdDeck.ladderX, deckY, tdDeck.rampEnd + 1.6], deckTop,
    ]),
    { ...move("forward", "climb", 2.85, [deckTop, [tdDeck.ladderX, deckY, tdDeck.ladder + 0.41],
      [tdDeck.ladderX, 0.23, tdDeck.ladder + 0.41], onGround(tdDeck.ladderX, tdDeck.ladder + 1.12)]), backwards: true },
  ] },
];
export const tdForwardYaw = tdYaw + Math.PI;
export function tdStageStart(stage: Stage): [number, number] {
  const [u, , s] = stage.moves[0].points[0];
  return tdPoint(u, s);
}

export function createTDChallenge() {
  const cleared = new Set<Stage>();
  let cursor: Cursor | null = null;

  function offer(point: [number, number]) {
    const [u, s] = tdLocal(point);
    if (Math.abs(u) > 4.8 || s < -9 || s > tdLength + 4) return null;
    const near = tdStages.find((stage) => {
      const [x, z] = tdStageStart(stage);
      return Math.hypot(x - point[0], z - point[1]) < 1.25;
    });
    const next = tdStages.find((stage) => !cleared.has(stage));
    const stage = near && !cleared.has(near) ? near : next ?? tdStages[0];
    return { stage, ready: stage === near, complete: !next };
  }
  function begin(stage: Stage) {
    cursor = { stage, move: 0, elapsed: 0, armed: stage.moves[0].control === "vault", retry: false };
  }
  function cancel() {
    if (!cursor) return null;
    const point = tdStageStart(cursor.stage);
    cursor = null;
    return point;
  }
  function press(control: "vault" | "left" | "right") {
    if (!cursor || cursor.armed) return;
    const move = cursor.stage.moves[cursor.move];
    if (control === move.control) {
      cursor.armed = true;
      cursor.retry = false;
    } else if ((control === "left" || control === "right") &&
               (move.control === "left" || move.control === "right")) {
      const stage = cursor.stage;
      cursor = { stage, move: 0, elapsed: 0, armed: false, retry: true };
    }
  }
  function step(dt: number, forward: boolean) {
    if (!cursor) return null;
    const state = cursor;
    const move = state.stage.moves[state.move];
    const driving = state.armed || move.control === "auto" || (move.control === "forward" && forward);
    if (driving) state.elapsed = Math.min(move.seconds, state.elapsed + dt);
    const t = state.elapsed / move.seconds;
    const rhythm = state.elapsed * 1.7;
    const points = move.points;
    const offset = t * (points.length - 1);
    const i = Math.min(points.length - 2, Math.floor(offset));
    const amount = offset - i;
    const [u, y, s] = t === 1 ? points.at(-1)! :
      points[i].map((a, j) => a + (points[i + 1][j] - a) * amount) as TDPoint;
    const finished = t === 1 && state.move === state.stage.moves.length - 1;
    if (finished) {
      cleared.add(state.stage);
      cursor = null;
    } else if (t === 1) {
      state.move++;
      state.elapsed = 0;
      state.armed = false;
    }
    const lift = t === 1 ? 0 : (move.lift ?? 0) * Math.sin(t * Math.PI);
    const yaw = tdForwardYaw + (move.backwards ? Math.PI : 0);
    return {
      point: tdPoint(u, s), y: y + lift, yaw, driving, finished,
      pose: { motion: move.motion, progress: t, rhythm, side: move.control === "left" ? -1 : 1 },
    };
  }
  return {
    offer, begin, cancel, press, step,
    get active() { return cursor !== null; },
    get completed() { return cleared.size; },
    hasCleared: (stage: Stage) => cleared.has(stage),
    reset: () => { cleared.clear(); cursor = null; },
    get current() {
      if (!cursor) return null;
      const { stage, move, armed, retry } = cursor;
      return { stage, move, armed, retry, control: stage.moves[move].control };
    },
  };
}

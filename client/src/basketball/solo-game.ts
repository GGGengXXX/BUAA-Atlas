import { BALL_RACK } from "./ball-rack.ts";
import { COURT_LENGTH, RIM_OFFSET, hoopAt, type CourtPoint, type Hoop } from "./court-layout.ts";

export { BALL_RACK } from "./ball-rack.ts";
export { BASKETBALL_COURTS, SOLO_HOOPS, hoopAt } from "./court-layout.ts";

export const METER_MS = 1400;
const groundBallY = 0.078 + 0.12; // 场面高度加球半径
const firstBounce = 0.5; // 过筐到球停稳这段轨迹中，第一次触地的位置。
const rackReach = 2.15, ballReach = 1.65;
type Kind = "layup" | "shot";
type Phase = "rack" | "held" | "charging" | "flight" | "loose";
export interface SoloPose extends CourtPoint { floor?: number; vx?: number; vz?: number }
interface XYZ extends CourtPoint { y: number }
interface Aim {
  hoop: Hoop;
  kind: Kind;
  distance: number;
  window: [number, number];
  ideal: number;
  meterMax: number;
}
interface Result { made: boolean; points: number; kind: Kind; feedback: string }
export interface SoloShot extends Aim, Result {
  from: XYZ;
  landing: CourtPoint;
  at: number;
  duration: number;
  rimMs: number;
}
const distance = (a: CourtPoint, b: CourtPoint) => Math.hypot(a.x - b.x, a.z - b.z);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

function shotTiming(hoop: Hoop, kind: Kind, distance: number): Aim {
  // 5 米处额外容错减半。远投仍保留可操作的绿区，三分线只影响得分。
  const halfWidth = Math.round(45 + 165 / (1 + (distance / 5) ** 2));
  const ideal = kind === "layup" ? halfWidth : 680;
  return { hoop, kind, distance, ideal, window: [ideal - halfWidth, ideal + halfWidth], meterMax: METER_MS };
}

function aim(pose: SoloPose): Aim | null {
  const hoop = hoopAt(pose);
  if (!hoop || Math.abs(pose.floor ?? 0) > 0.6) return null;
  const d = distance(pose, hoop);
  const vx = pose.vx ?? 0, vz = pose.vz ?? 0;
  const speed = Math.hypot(vx, vz);
  // 采用实际向筐移动的速度；转身环视、原地站立或横着擦过篮下不会触发上篮。
  const closing = d > 0.1 ? (vx * (hoop.x - pose.x) + vz * (hoop.z - pose.z)) / d : 0;
  const layup = d <= 3.3 && speed >= 1.5 && closing >= 0.55 * speed;
  return shotTiming(hoop, layup ? "layup" : "shot", d);
}

export function releaseOrigin(pose: SoloPose, hoop: Hoop, kind: Kind): XYZ {
  const dx = hoop.x - pose.x, dz = hoop.z - pose.z, d = Math.hypot(dx, dz);
  const fx = d > 0.01 ? dx / d : -hoop.inwardX, fz = d > 0.01 ? dz / d : -hoop.inwardZ;
  const forward = kind === "layup" ? 0.29 : 0.27, right = kind === "layup" ? 0.23 : 0.12;
  return { x: pose.x + fx * forward - fz * right, z: pose.z + fz * forward + fx * right,
    y: (pose.floor ?? 0) + (kind === "layup" ? 1.56 : 1.43) };
}

function arc(a: XYZ, b: XYZ, t: number, rise: number): XYZ {
  return {x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t) + 4 * rise * t * (1 - t), z: lerp(a.z, b.z, t)};
}

/** 本地同一个球的连续轨迹：到板/筐、落地、反弹直到停住。 */
function flightBall(shot: SoloShot, now: number): XYZ {
  const elapsed = Math.max(0, now - shot.at), { hoop } = shot;
  const sideX = hoop.inwardZ, sideZ = -hoop.inwardX;
  const miss = shot.made ? 0 : 0.4;
  const rim = { x: hoop.x + sideX * miss, y: hoop.y, z: hoop.z + sideZ * miss };
  if (elapsed <= shot.rimMs) {
    const t = elapsed / shot.rimMs;
    if (shot.kind === "layup") {
      // 篮板前表面距篮圈中心 0.46 米，球心在距离板面一个半径处反弹。
      const board = { x: hoop.x - 0.34 * hoop.inwardX + 0.17 * sideX, y: 3.48,
        z: hoop.z - 0.34 * hoop.inwardZ + 0.17 * sideZ };
      return t < 0.73 ? arc(shot.from, board, t / 0.73, 0.26) : arc(board, rim, (t - 0.73) / 0.27, 0.05);
    }
    return arc(shot.from, rim, t, 0.55 + shot.distance * 0.135);
  }
  const t = Math.min(1, (elapsed - shot.rimMs) / (shot.duration - shot.rimMs));
  const fall = Math.min(t / firstBounce, 1), roll = Math.max(0, (t - 0.15) / 0.85);
  const hop = t <= firstBounce ? 0 : t < 0.79 ? (t - firstBounce) / (0.79 - firstBounce) : (t - 0.79) / 0.21;
  const y = lerp(rim.y, groundBallY, fall * fall) + 4 * (t < 0.79 ? 0.48 : 0.12) * hop * (1 - hop);
  return { x: lerp(rim.x, shot.landing.x, roll), y, z: lerp(rim.z, shot.landing.z, roll) };
}

export class SoloGame {
  phase: Phase = "rack";
  shot: SoloShot | null = null;
  stats = { attempts: 0, makes: 0, points: 0 };
  lastResult: Result | null = null;
  chargeAt = 0;
  private locked: Pick<Aim, "hoop" | "kind"> | null = null;
  private counted = false;

  canInteract(pose: SoloPose): "take" | "return" | "pick" | "recover" | null {
    if (Math.abs(pose.floor ?? 0) > 0.6) return null;
    if (this.phase === "loose" && this.shot && distance(pose, this.shot.landing) <= ballReach) return "pick";
    if (distance(pose, BALL_RACK) > rackReach) return null;
    if (this.phase === "rack") return "take";
    if (this.phase === "held") return "return";
    if (this.phase === "loose") return "recover";
    return null;
  }
  interact(pose: SoloPose): boolean {
    const action = this.canInteract(pose);
    if (!action) return false;
    this.phase = action === "return" ? "rack" : "held";
    this.shot = null;
    return true;
  }
  preview(pose: SoloPose): Aim | null {
    if (this.phase === "charging" && this.locked) {
      const { hoop, kind } = this.locked;
      return shotTiming(hoop, kind, distance(pose, hoop));
    }
    return this.phase === "held" ? aim(pose) : null;
  }
  begin(pose: SoloPose, now: number): boolean {
    if (this.phase !== "held") return false;
    const target = aim(pose);
    if (!target) return false;
    this.locked = target;
    this.chargeAt = now;
    this.phase = "charging";
    return true;
  }
  cancelCharge(): boolean {
    if (this.phase !== "charging") return false;
    this.locked = null;
    this.phase = "held";
    return true;
  }
  release(pose: SoloPose, now: number): boolean {
    if (this.phase !== "charging" || !this.locked) return false;
    const { hoop, kind } = this.locked;
    const d = distance(pose, hoop);
    const target = shotTiming(hoop, kind, d);
    this.cancelCharge();
    const depth = (pose.x - hoop.x) * hoop.inwardX + (pose.z - hoop.z) * hoop.inwardZ;
    // 跑过篮圈正下方再松手是合理的上篮步法。伸入端线外或离筐过远则取消。
    if (target.kind === "layup") {
      if (d > 4.1 || depth < RIM_OFFSET - COURT_LENGTH / 2) return false;
    } else if (hoopAt(pose) !== hoop) return false;
    if (Math.abs(pose.floor ?? 0) > 0.6) return false;
    const held = now - this.chargeAt, [early, late] = target.window;
    const made = held >= early && held <= late;
    const points = made ? (d >= 6.75 ? 3 : 2) : 0;
    const feedback = !made ? (held < early ? "出手偏早" : "出手偏晚")
      : target.kind === "layup" ? "擦板上篮命中" : points === 3 ? "三分命中" : "投篮命中";
    const from = releaseOrigin(pose, hoop, target.kind);
    const rimMs = target.kind === "layup" ? 580 : 630 + Math.round(Math.min(600, d * 37));
    const travel = made ? 1.25 : 2.1, side = made ? 0.45 : 1.2;
    this.shot = { ...target, made, points, feedback, from, at: now, rimMs, duration: rimMs + 1150,
      landing: { x: hoop.x + travel * hoop.inwardX + side * hoop.inwardZ,
        z: hoop.z + travel * hoop.inwardZ - side * hoop.inwardX } };
    this.stats.attempts++;
    this.lastResult = null;
    this.counted = false;
    this.phase = "flight";
    return true;
  }
  tick(now: number, player?: SoloPose): boolean {
    const shot = this.shot;
    if (!shot) return false;
    let changed = false;
    if (!this.counted && now >= shot.at + shot.rimMs) {
      this.counted = true;
      this.stats.makes += Number(shot.made);
      this.stats.points += shot.points;
      this.lastResult = { kind: shot.kind, made: shot.made, points: shot.points, feedback: shot.feedback };
      changed = true;
    }
    if (this.phase === "flight" && now >= shot.at + shot.duration) {
      this.phase = "loose";
      changed = true;
    }
    const groundAt = shot.at + lerp(shot.rimMs, shot.duration, firstBounce);
    if (player && Math.abs(player.floor ?? 0) <= 0.6 && now >= groundAt) {
      const ball = this.phase === "loose" ? shot.landing : flightBall(shot, now);
      if (distance(player, ball) <= ballReach) {
        this.phase = "held";
        this.shot = null;
        return true;
      }
    }
    return changed;
  }
  ballPosition(now: number): XYZ | null {
    if (!this.shot) return null;
    if (this.phase === "flight") return flightBall(this.shot, now);
    return this.phase === "loose" ? { ...this.shot.landing, y: groundBallY } : null;
  }
}

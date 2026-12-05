/**
 * 人物步态状态机：由位移推导 createStudent().pose() 需要的 phase / motion / stride / avatarYaw。
 * 室内与远端玩家共用；室外 walk.js 里有同样的公式（后续可迁移到这里）。
 */
export const WALK_SPEED = 2.65;
export const RUN_SPEED = 5.8;

export interface Gait {
  x: number;
  z: number;
  avatarYaw: number;
  phase: number;
  motion: number;
  stride: number;
  clock: number;
  rideMode: string;
}

export function createGait(x: number, z: number, yaw: number): Gait {
  return { x, z, avatarYaw: yaw, phase: 0.25, motion: 0, stride: 0, clock: 0, rideMode: "walk" };
}

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

/** 角色已经移动到 (x, z)；根据这一帧的位移更新步态。yaw 0 = 面朝北。 */
export function stepGait(g: Gait, x: number, z: number, dt: number, faceYaw?: number): Gait {
  const dx = x - g.x, dz = z - g.z, travelled = Math.hypot(dx, dz);
  const speed = dt > 0 ? travelled / dt : 0;
  const amplitude = clamp(speed / WALK_SPEED, 0, 1) + clamp((speed - WALK_SPEED) / (RUN_SPEED - WALK_SPEED), 0, 1);
  g.motion += (amplitude - g.motion) * (1 - Math.exp(-16 * dt));
  if (travelled < 1e-4 && g.motion < 0.006) {
    g.motion = 0;
    g.phase = 0.25;
  }
  g.stride = 1.1 * Math.min(g.motion, 1) + 0.94 * Math.max(0, g.motion - 1);
  let target = faceYaw ?? g.avatarYaw;
  if (travelled > 1e-4) {
    target = Math.atan2(-dx, -dz);
    g.phase = (g.phase + travelled / Math.max(0.42, g.stride)) % 1;
  }
  const turn = Math.atan2(Math.sin(target - g.avatarYaw), Math.cos(target - g.avatarYaw));
  g.avatarYaw += turn * (1 - Math.exp(-16 * dt));
  g.x = x;
  g.z = z;
  g.clock += dt;
  return g;
}

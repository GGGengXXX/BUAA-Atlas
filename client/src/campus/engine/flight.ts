export type Point2D = [number, number];

export interface BuildingVolume {
  points: Point2D[];
  holes?: Point2D[][];
  height?: number;
}

export interface FlightBounds {
  width: number;
  height: number;
}

export interface FlightInput {
  /** 俯仰输入：+1 抬头，-1 低头。 */
  pitch: number;
  /** 滚转输入：+1 左滚转，-1 右滚转。 */
  roll: number;
  /** 偏航输入：+1 左偏航，-1 右偏航。 */
  yaw: number;
  /** 直接升降输入：+1 上升，-1 下降。 */
  vertical: number;
  /** 加速（Shift）。 */
  boost: boolean;
  /** 减速 / 悬停（X）。 */
  brake: boolean;
  /** 快速改平（R）。 */
  level: boolean;
}

export interface FlightState {
  airborne: boolean;
  /** 世界海拔高度 y（米）。 */
  altitude: number;
  /** 正下方地面或屋面支撑高度（米）。 */
  groundY: number;
  /** 俯仰角（弧度），正值抬头爬升，负值低头俯冲。 */
  pitch: number;
  /** 滚转角（弧度），正值左倾，负值右倾。 */
  roll: number;
  /** 偏航角/航向（弧度），0 = 正北 (-z)，正值向左逆时针。 */
  yaw: number;
  /** 当前前向空速（米/秒）。 */
  airspeed: number;
  /** 当前垂直速率（米/秒）。 */
  verticalSpeed: number;
  /** 螺旋桨旋转角（弧度）。 */
  propAngle: number;
  /** 前三点起落架展开比例（1 = 完全放下，0 = 收起）。 */
  gearDeploy: number;
  /** 归一化油门（0..1），驱动双发油门推杆动画。 */
  throttle: number;
  /** 操纵面平滑偏转（-1..1）。 */
  pitchInput: number;
  rollInput: number;
  yawInput: number;
  /** 当前帧是否触及空域边界。 */
  hitBoundary: boolean;
}

export interface FlightEnvironment {
  bounds: FlightBounds;
  floorAt: (x: number, z: number, previous?: number) => number;
  roofHeightAt: (x: number, z: number) => number;
}

export interface FlightStepResult {
  x: number;
  z: number;
  travelled: number;
  live: boolean;
}

export const FLIGHT_CONFIG = {
  cruiseSpeed: 18,
  boostSpeed: 34,
  climbSpeed: 12,
  maxPitch: 1.05,
  maxRoll: 1.35,
  pitchRate: 1.45,
  rollRate: 2.05,
  yawRate: 1.55,
  bankTurnRate: 0.95,
  maxAltitude: 220,
  boundaryMargin: 80,
  gearRetractHeight: 3.5,
} as const;

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

function pointInRing(x: number, z: number, ring: Point2D[]): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [ax, az] = ring[i]!;
    const [bx, bz] = ring[j]!;
    if ((az > z) !== (bz > z) && x < ((bx - ax) * (z - az)) / (bz - az) + ax) {
      inside = !inside;
    }
  }
  return inside;
}

interface IndexedVolume {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  height: number;
  points: Point2D[];
  holes: Point2D[][];
}

/** 预计算建筑包围盒，在飞行时以微秒级开销查询正下方屋面高度。 */
export function createObstacleSampler(buildings: BuildingVolume[]): (x: number, z: number) => number {
  const indexed: IndexedVolume[] = [];
  for (const b of buildings) {
    if (!b.points?.length || !b.height || b.height <= 0) continue;
    let minX = Infinity;
    let maxX = -Infinity;
    let minZ = Infinity;
    let maxZ = -Infinity;
    for (const [px, pz] of b.points) {
      if (px < minX) minX = px;
      if (px > maxX) maxX = px;
      if (pz < minZ) minZ = pz;
      if (pz > maxZ) maxZ = pz;
    }
    indexed.push({
      minX,
      maxX,
      minZ,
      maxZ,
      height: b.height,
      points: b.points,
      holes: b.holes ?? [],
    });
  }
  return function roofHeightAt(x: number, z: number): number {
    let highest = 0;
    for (const v of indexed) {
      if (x < v.minX || x > v.maxX || z < v.minZ || z > v.maxZ) continue;
      if (v.height <= highest) continue;
      if (!pointInRing(x, z, v.points)) continue;
      if (v.holes.some((hole) => pointInRing(x, z, hole))) continue;
      highest = v.height;
    }
    return highest;
  };
}

export function createFlight(groundY: number, yaw: number): FlightState {
  const baseY = Math.max(0, groundY);
  return {
    airborne: false,
    altitude: baseY,
    groundY: baseY,
    pitch: 0,
    roll: 0,
    yaw,
    airspeed: 0,
    verticalSpeed: 0,
    propAngle: 0,
    gearDeploy: 1,
    throttle: 0.08,
    pitchInput: 0,
    rollInput: 0,
    yawInput: 0,
    hitBoundary: false,
  };
}

export function stepFlight(
  state: FlightState,
  position: Point2D,
  input: FlightInput,
  dt: number,
  env: FlightEnvironment,
): FlightStepResult {
  const [startX, startZ] = position;
  const controlBlend = 1 - Math.exp(-14 * dt);
  state.pitchInput += (clamp(input.pitch, -1, 1) - state.pitchInput) * controlBlend;
  state.rollInput += (clamp(input.roll, -1, 1) - state.rollInput) * controlBlend;
  state.yawInput += (clamp(input.yaw, -1, 1) - state.yawInput) * controlBlend;
  if (Math.abs(state.pitchInput) < 0.002 && !input.pitch) state.pitchInput = 0;
  if (Math.abs(state.rollInput) < 0.002 && !input.roll) state.rollInput = 0;
  if (Math.abs(state.yawInput) < 0.002 && !input.yaw) state.yawInput = 0;

  // 地面起飞：按上升（Space）、抬头（W/↑）或加速（Shift）即可离地进入飞行状态。
  if (!state.airborne && (input.vertical > 0.05 || input.pitch > 0.1 || input.boost)) {
    state.airborne = true;
  }

  // 偏航：Q 左偏航 (+)、E 右偏航 (-)；空中滚转附带协调转弯。
  state.yaw += input.yaw * FLIGHT_CONFIG.yawRate * dt;
  if (state.airborne) {
    const turnScale = clamp(state.airspeed / FLIGHT_CONFIG.cruiseSpeed, 0.25, 1.35);
    state.yaw += Math.sin(state.roll) * FLIGHT_CONFIG.bankTurnRate * turnScale * dt;
  }

  // 俯仰与滚转：空中支持直接操控与柔和气动自稳定；按 R 快速改平。
  if (state.airborne) {
    if (input.level) {
      const levelDecay = Math.exp(-9 * dt);
      state.pitch *= levelDecay;
      state.roll *= levelDecay;
    } else {
      if (Math.abs(input.pitch) > 0.01) {
        state.pitch = clamp(
          state.pitch + input.pitch * FLIGHT_CONFIG.pitchRate * dt,
          -FLIGHT_CONFIG.maxPitch,
          FLIGHT_CONFIG.maxPitch,
        );
      } else {
        const trim = input.vertical > 0.05 ? 0.12 : input.vertical < -0.05 ? -0.09 : 0;
        state.pitch += (trim - state.pitch) * (1 - Math.exp(-0.95 * dt));
      }
      if (Math.abs(input.roll) > 0.01) {
        state.roll = clamp(
          state.roll + input.roll * FLIGHT_CONFIG.rollRate * dt,
          -FLIGHT_CONFIG.maxRoll,
          FLIGHT_CONFIG.maxRoll,
        );
      } else {
        state.roll *= Math.exp(-1.05 * dt);
      }
    }
  } else {
    const settle = Math.exp(-12 * dt);
    state.pitch *= settle;
    state.roll *= settle;
  }
  if (Math.abs(state.pitch) < 0.002 && !input.pitch && !input.vertical) state.pitch = 0;
  if (Math.abs(state.roll) < 0.002 && !input.roll) state.roll = 0;

  // 空速与油门响应。
  const targetSpeed = !state.airborne
    ? 0
    : input.brake
      ? 0
      : input.boost
        ? FLIGHT_CONFIG.boostSpeed
        : FLIGHT_CONFIG.cruiseSpeed;
  const accelRate = targetSpeed > state.airspeed ? 3.2 : 4.4;
  state.airspeed += (targetSpeed - state.airspeed) * (1 - Math.exp(-accelRate * dt));
  if (targetSpeed === 0 && state.airspeed < 0.05) state.airspeed = 0;

  const targetThrottle = !state.airborne
    ? 0.08
    : input.brake
      ? 0.16
      : input.boost
        ? 1
        : 0.58;
  state.throttle += (targetThrottle - state.throttle) * (1 - Math.exp(-6 * dt));

  // 三维飞行速度：前向机头方向 + 独立垂直升降（Space / C）。
  const cosPitch = Math.cos(state.pitch);
  const vx = -Math.sin(state.yaw) * cosPitch * state.airspeed;
  const vz = -Math.cos(state.yaw) * cosPitch * state.airspeed;
  const vy = state.airborne
    ? Math.sin(state.pitch) * state.airspeed + input.vertical * FLIGHT_CONFIG.climbSpeed
    : 0;

  const minX = -FLIGHT_CONFIG.boundaryMargin;
  const maxX = env.bounds.width + FLIGHT_CONFIG.boundaryMargin;
  const minZ = -FLIGHT_CONFIG.boundaryMargin;
  const maxZ = env.bounds.height + FLIGHT_CONFIG.boundaryMargin;
  const rawX = startX + vx * dt;
  const rawZ = startZ + vz * dt;
  let nextX = clamp(rawX, minX, maxX);
  let nextZ = clamp(rawZ, minZ, maxZ);
  state.hitBoundary = nextX !== rawX || nextZ !== rawZ;

  // 建筑立面防穿模：低于屋顶高度侧面靠近建筑时沿外墙滑移，飞过屋顶则可掠顶或屋面起降。
  const wallClearance = 0.85;
  const targetRoof = env.roofHeightAt(nextX, nextZ);
  if (targetRoof > 0 && state.altitude < targetRoof - wallClearance) {
    const canSlideX = env.roofHeightAt(nextX, startZ) <= state.altitude + wallClearance;
    const canSlideZ = env.roofHeightAt(startX, nextZ) <= state.altitude + wallClearance;
    if (canSlideX) {
      nextZ = startZ;
    } else if (canSlideZ) {
      nextX = startX;
    } else {
      nextX = startX;
      nextZ = startZ;
    }
  }

  const terrainFloor = Math.max(0, env.floorAt(nextX, nextZ, 0));
  const roofY = env.roofHeightAt(nextX, nextZ);
  const supportY = Math.max(terrainFloor, roofY);
  state.groundY = supportY;

  const prevAlt = state.altitude;
  let nextAlt = clamp(state.altitude + vy * dt, supportY, FLIGHT_CONFIG.maxAltitude);

  // 接地判定：下降或平飞触地时平稳停落；如果持续按上升/抬头则继续起飞。
  if (state.airborne && nextAlt <= supportY + 0.02 && input.vertical <= 0 && input.pitch <= 0 && !input.boost) {
    nextAlt = supportY;
    if (vy <= 0.1 || state.altitude <= supportY + 0.05) {
      state.airborne = false;
      state.airspeed = 0;
      state.pitch = 0;
      state.roll = 0;
    }
  }
  state.altitude = nextAlt;
  state.verticalSpeed = dt > 0 ? (nextAlt - prevAlt) / dt : 0;

  // 北京一号标志性前三点可收放起落架：离地超过 3.5 米平滑收起，下降进近自动放下。
  const agl = state.altitude - supportY;
  const gearTarget = state.airborne && agl > FLIGHT_CONFIG.gearRetractHeight ? 0 : 1;
  state.gearDeploy += (gearTarget - state.gearDeploy) * (1 - Math.exp(-4.5 * dt));
  if (Math.abs(state.gearDeploy - gearTarget) < 0.003) state.gearDeploy = gearTarget;

  // 双发螺旋桨转速动画。
  const propSpin = state.airborne
    ? 24 + (state.airspeed / FLIGHT_CONFIG.cruiseSpeed) * 24
    : Math.abs(input.yaw) > 0.01 ? 14 : 0;
  state.propAngle = (state.propAngle + propSpin * dt) % (Math.PI * 2);

  const travelled = Math.hypot(nextX - startX, nextZ - startZ);
  const hasInput = Boolean(
    Math.abs(input.pitch) > 0.01 ||
    Math.abs(input.roll) > 0.01 ||
    Math.abs(input.yaw) > 0.01 ||
    Math.abs(input.vertical) > 0.01 ||
    input.boost ||
    input.brake ||
    input.level,
  );
  const settling =
    Math.abs(state.pitch) > 0.002 ||
    Math.abs(state.roll) > 0.002 ||
    Math.abs(state.pitchInput) > 0.002 ||
    Math.abs(state.rollInput) > 0.002 ||
    Math.abs(state.yawInput) > 0.002 ||
    Math.abs(state.gearDeploy - gearTarget) > 0.004;
  const live = Boolean(state.airborne || travelled > 0.0001 || hasInput || settling);

  return { x: nextX, z: nextZ, travelled, live };
}

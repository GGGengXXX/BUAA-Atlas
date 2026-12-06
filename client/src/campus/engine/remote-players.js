import { createStudent } from "../../avatar/student.js";
import { createGait, stepGait } from "../../avatar/gait.ts";

/**
 * 其他在线玩家的化身。室内外是同一个场景，所以站在室内的人，室外的人能透过窗户看到。
 * 位置按收到的状态平滑插值，步态由位移推导。
 */
export function createRemotePlayers(scene) {
  const avatars = new Map();
  let last = 0;
  return {
    /** 每帧调用；返回是否还有需要继续动画的远端玩家。 */
    update(time, players) {
      const dt = last ? Math.min(0.1, (time - last) / 1000) : 1 / 60;
      last = time;
      const seen = new Set();
      for (const p of players) {
        seen.add(p.id);
        let a = avatars.get(p.id);
        if (!a) {
          const avatar = createStudent();
          scene.add(avatar.group);
          a = {
            avatar,
            gait: createGait(p.state.x, p.state.z, p.state.heading),
            y: p.state.y,
            pitch: p.state.pitch ?? 0,
            roll: p.state.roll ?? 0,
            propAngle: 0,
          };
          avatars.set(p.id, a);
        }
        const k = 1 - Math.exp(-10 * dt);
        stepGait(a.gait, a.gait.x + (p.state.x - a.gait.x) * k, a.gait.z + (p.state.z - a.gait.z) * k, dt, p.state.heading);
        a.y += (p.state.y - a.y) * k;
        a.pitch += ((p.state.pitch ?? 0) - a.pitch) * k;
        a.roll += ((p.state.roll ?? 0) - a.roll) * k;
        const rideMode = p.state.ride && p.state.ride !== "walk" ? p.state.ride : null;
        const isPlane = rideMode === "plane";
        if (isPlane) a.propAngle = (a.propAngle + (p.state.anim === "fly" ? 36 : 8) * dt) % (Math.PI * 2);
        const flight = isPlane
          ? {
              airborne: p.state.anim === "fly" || a.y > 0.4,
              altitude: a.y,
              pitch: a.pitch,
              roll: a.roll,
              yaw: a.gait.avatarYaw,
              propAngle: a.propAngle,
              gearDeploy: a.y > 3.5 ? 0 : 1,
              pitchInput: 0,
              rollInput: 0,
              yawInput: 0,
            }
          : null;
        a.avatar.pose(
          {
            ...a.gait,
            rideMode,
            rideBlend: rideMode ? 1 : 0,
            flight,
          },
          isPlane ? 0 : a.y,
        );
      }
      for (const [id, a] of avatars)
        if (!seen.has(id)) {
          scene.remove(a.avatar.group);
          avatars.delete(id);
        }
      return avatars.size > 0;
    },
  };
}

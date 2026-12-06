/**
 * 客户端 ↔ 服务器的消息协议（单人模式下由 LocalTransport 在本机回环）。
 *
 * 约定：
 * - 所有消息都是 JSON 对象，必须带 `t`（类型）字段；新增字段只能追加、保持可选，
 *   破坏性修改需要提升 PROTOCOL_VERSION。
 * - 坐标沿用校园坐标系：x 向东、z 向南，单位米。室内与校园在同一个三维空间，室内的人也用校园坐标，
 *   scene 仍是 `campus`——这样室外的人能透过窗户看到室内的人。
 * - `scene` 是广播房间的稳定 id：目前只用 `campus`；`interior:<id>` 预留给将来与校园分离的独立场景。
 *   服务器按 scene 划分广播房间，只把同一场景的玩家状态发给彼此。
 */
export const PROTOCOL_VERSION = 1;

/** 场景 id：室外校园或某个室内场景。 */
export type SceneId = "campus" | `interior:${string}`;

/** 一帧可序列化的玩家状态，客户端以 ~10Hz 节流上报。 */
export interface PlayerState {
  scene: SceneId;
  x: number;
  z: number;
  /** 脚下地面高度（米）。 */
  y: number;
  /** 朝向，弧度；0 = 面向北（-z）。 */
  heading: number;
  /** 动画状态，供远端渲染：idle / walk / run / sit 等。 */
  anim: string;
  /** 载具：walk / bike / plane / ... */
  ride?: string;
  /** 飞行俯仰角（弧度），仅飞行载具上报。 */
  pitch?: number;
  /** 飞行滚转角（弧度），仅飞行载具上报。 */
  roll?: number;
}

export interface PlayerProfile {
  name: string;
  /** 外观色，十六进制。 */
  color?: string;
}

// ---- client → server ----
export type ClientMessage =
  | { t: "hello"; v: number; profile: PlayerProfile }
  | { t: "state"; s: PlayerState }
  | { t: "chat"; text: string }
  | { t: "ping"; at: number };

// ---- server → client ----
export type ServerMessage =
  | { t: "welcome"; v: number; id: string; tickRate: number }
  | { t: "snapshot"; players: Array<{ id: string; profile: PlayerProfile; s: PlayerState }> }
  | { t: "join"; id: string; profile: PlayerProfile; s: PlayerState }
  | { t: "state"; id: string; s: PlayerState }
  | { t: "leave"; id: string }
  | { t: "chat"; id: string; text: string; at: number }
  | { t: "pong"; at: number }
  | { t: "error"; code: string; message: string };

export const LIMITS = {
  /** 单条消息最大字节数，服务器超出即断开。 */
  maxMessageBytes: 4096,
  /** 客户端状态上报频率上限（Hz）。 */
  stateRate: 10,
  nameLength: 24,
  chatLength: 200,
} as const;

const finite = (n: unknown): n is number => typeof n === "number" && Number.isFinite(n);
const isScene = (s: unknown): s is SceneId =>
  s === "campus" || (typeof s === "string" && /^interior:[a-z0-9-]{1,48}$/.test(s));

export function isPlayerState(s: unknown): s is PlayerState {
  if (!s || typeof s !== "object") return false;
  const p = s as Record<string, unknown>;
  return isScene(p.scene) && finite(p.x) && finite(p.z) && finite(p.y) && finite(p.heading) &&
    typeof p.anim === "string" && p.anim.length <= 16 &&
    (p.ride === undefined || (typeof p.ride === "string" && p.ride.length <= 16)) &&
    (p.pitch === undefined || finite(p.pitch)) &&
    (p.roll === undefined || finite(p.roll));
}

/** 服务器端入口校验：不可信输入一律经过这里。返回 null 表示丢弃。 */
export function parseClientMessage(raw: string): ClientMessage | null {
  if (raw.length > LIMITS.maxMessageBytes) return null;
  let m: unknown;
  try {
    m = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!m || typeof m !== "object") return null;
  const msg = m as Record<string, unknown>;
  switch (msg.t) {
    case "hello": {
      const profile = msg.profile as Record<string, unknown> | undefined;
      if (!finite(msg.v) || !profile || typeof profile.name !== "string") return null;
      const name = profile.name.trim().slice(0, LIMITS.nameLength);
      const color = typeof profile.color === "string" && /^#[0-9a-f]{6}$/i.test(profile.color)
        ? profile.color : undefined;
      return { t: "hello", v: msg.v, profile: { name: name || "同学", color } };
    }
    case "state":
      return isPlayerState(msg.s) ? { t: "state", s: msg.s } : null;
    case "chat":
      return typeof msg.text === "string" && msg.text.trim()
        ? { t: "chat", text: msg.text.trim().slice(0, LIMITS.chatLength) } : null;
    case "ping":
      return finite(msg.at) ? { t: "ping", at: msg.at } : null;
    default:
      return null;
  }
}

export function encode(msg: ClientMessage | ServerMessage): string {
  return JSON.stringify(msg);
}

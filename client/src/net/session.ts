import {
  LIMITS,
  PROTOCOL_VERSION,
  type PlayerProfile,
  type PlayerState,
  type SceneId,
  type ServerMessage,
} from "@atlas/shared";
import { EventBus } from "../core/events.ts";
import { LocalTransport, WebSocketTransport, type Transport } from "./transport.ts";

export interface RemotePlayer {
  id: string;
  profile: PlayerProfile;
  state: PlayerState;
  /** 收到状态的本地时间，用于插值与超时清理。 */
  updated: number;
}

type SessionEvents = {
  ready: { id: string };
  join: RemotePlayer;
  leave: { id: string };
  chat: { id: string; text: string };
  /** 任何远端玩家状态变化（渲染层据此安排重绘）。 */
  update: void;
};

/**
 * 玩家会话：场景代码只调用 `report()` 上报自己的状态、读取 `others(scene)` 渲染其他人。
 * 是否联网由 URL `?server=wss://host/ws` 或 `?multiplayer=1`（同源 /ws）决定，默认单人。
 */
export class Session {
  readonly events = new EventBus<SessionEvents>();
  readonly players = new Map<string, RemotePlayer>();
  id = "local";
  private transport: Transport;
  private lastSent = 0;
  private pending: PlayerState | null = null;
  private timer: ReturnType<typeof setTimeout> | null = null;

  constructor(profile: PlayerProfile, url: string | null) {
    const hello = () => this.transport.send({ t: "hello", v: PROTOCOL_VERSION, profile });
    this.transport = url ? new WebSocketTransport(url, hello) : new LocalTransport();
    this.transport.onMessage((msg) => this.receive(msg));
    if (!url) hello();
  }

  get online(): boolean {
    return this.transport.kind === "websocket";
  }

  /** 每帧都可以调用；内部按协议频率节流，只发送最新状态。 */
  report(state: PlayerState): void {
    if (!this.online) return;
    this.pending = state;
    const wait = 1000 / LIMITS.stateRate - (performance.now() - this.lastSent);
    if (wait <= 0) this.flush();
    else if (!this.timer) this.timer = setTimeout(() => this.flush(), wait);
  }

  others(scene: SceneId): RemotePlayer[] {
    const out: RemotePlayer[] = [];
    for (const p of this.players.values()) if (p.state.scene === scene) out.push(p);
    return out;
  }

  private flush(): void {
    this.timer = null;
    if (!this.pending) return;
    this.transport.send({ t: "state", s: this.pending });
    this.pending = null;
    this.lastSent = performance.now();
  }

  private receive(msg: ServerMessage): void {
    const now = performance.now();
    switch (msg.t) {
      case "welcome":
        this.id = msg.id;
        this.events.emit("ready", { id: msg.id });
        break;
      case "snapshot":
        for (const p of msg.players) this.upsert(p.id, p.profile, p.s, now);
        break;
      case "join":
        this.upsert(msg.id, msg.profile, msg.s, now);
        break;
      case "state": {
        const p = this.players.get(msg.id);
        if (p) Object.assign(p, { state: msg.s, updated: now });
        break;
      }
      case "leave":
        this.players.delete(msg.id);
        this.events.emit("leave", { id: msg.id });
        break;
      case "chat":
        this.events.emit("chat", { id: msg.id, text: msg.text });
        break;
      case "error":
        console.warn("[atlas/net]", msg.code, msg.message);
        break;
    }
    if (msg.t === "snapshot" || msg.t === "join" || msg.t === "state" || msg.t === "leave") this.events.emit("update", undefined);
  }

  private upsert(id: string, profile: PlayerProfile, state: PlayerState, now: number) {
    const player = { id, profile, state, updated: now };
    this.players.set(id, player);
    this.events.emit("join", player);
  }
}

function serverUrl(): string | null {
  if (typeof location === "undefined") return null;
  const params = new URLSearchParams(location.search);
  const explicit = params.get("server");
  if (explicit && /^wss?:\/\//.test(explicit)) return explicit;
  if (params.get("multiplayer") === "1")
    return (location.protocol === "https:" ? "wss://" : "ws://") + location.host + "/ws";
  return null;
}

let shared: Session | null = null;
/** 全局唯一会话。 */
export function session(): Session {
  return (shared ??= new Session({ name: localStorage.getItem("atlas.name") || "同学" }, serverUrl()));
}

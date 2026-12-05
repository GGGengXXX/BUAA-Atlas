import {
  LIMITS,
  PROTOCOL_VERSION,
  type ClientMessage,
  type PlayerProfile,
  type PlayerState,
  type SceneId,
  type ServerMessage,
} from "@atlas/shared";

/**
 * 与网络无关的世界状态：谁在线、在哪个场景、最后状态是什么。
 * main.ts 只负责把 socket 接到这里；横向扩展时把 World 换成基于 Redis 等的实现即可。
 */
export interface Peer {
  id: string;
  send(msg: ServerMessage): void;
  close(code?: number, reason?: string): void;
}

interface Player {
  peer: Peer;
  profile: PlayerProfile | null;
  state: PlayerState | null;
  lastState: number;
}

export class World {
  private players = new Map<string, Player>();
  private now: () => number;

  constructor(now: () => number = Date.now) {
    this.now = now;
  }

  get size(): number {
    return this.players.size;
  }

  connect(peer: Peer): void {
    this.players.set(peer.id, { peer, profile: null, state: null, lastState: -Infinity });
  }

  disconnect(id: string): void {
    const player = this.players.get(id);
    if (!player) return;
    this.players.delete(id);
    if (player.state) this.broadcast(player.state.scene, { t: "leave", id }, id);
  }

  receive(id: string, msg: ClientMessage): void {
    const player = this.players.get(id);
    if (!player) return;
    if (msg.t === "hello") {
      if (msg.v !== PROTOCOL_VERSION) {
        player.peer.send({ t: "error", code: "version", message: `协议版本不匹配：服务器 ${PROTOCOL_VERSION}` });
        player.peer.close(4000, "version");
        return;
      }
      player.profile = msg.profile;
      player.peer.send({ t: "welcome", v: PROTOCOL_VERSION, id, tickRate: LIMITS.stateRate });
      return;
    }
    if (!player.profile) return; // 未握手的消息直接丢弃
    if (msg.t === "ping") {
      player.peer.send({ t: "pong", at: msg.at });
      return;
    }
    if (msg.t === "chat") {
      if (player.state) this.broadcast(player.state.scene, { t: "chat", id, text: msg.text, at: this.now() });
      return;
    }
    if (msg.t === "state") {
      const t = this.now();
      if (t - player.lastState < 1000 / LIMITS.stateRate / 2) return; // 限流：最多 2× 约定频率
      player.lastState = t;
      const previous = player.state;
      player.state = msg.s;
      if (!previous || previous.scene !== msg.s.scene) {
        if (previous) this.broadcast(previous.scene, { t: "leave", id }, id);
        this.broadcast(msg.s.scene, { t: "join", id, profile: player.profile, s: msg.s }, id);
        player.peer.send({ t: "snapshot", players: this.inScene(msg.s.scene, id) });
      } else {
        this.broadcast(msg.s.scene, { t: "state", id, s: msg.s }, id);
      }
    }
  }

  private inScene(scene: SceneId, except?: string) {
    const out: Array<{ id: string; profile: PlayerProfile; s: PlayerState }> = [];
    for (const [id, p] of this.players)
      if (id !== except && p.profile && p.state?.scene === scene) out.push({ id, profile: p.profile, s: p.state });
    return out;
  }

  private broadcast(scene: SceneId, msg: ServerMessage, except?: string): void {
    for (const [id, p] of this.players)
      if (id !== except && p.profile && p.state?.scene === scene) p.peer.send(msg);
  }
}

import { PROTOCOL_VERSION, encode, type ClientMessage, type ServerMessage } from "@atlas/shared";

/** 传输层只负责收发协议消息；Session 不关心底下是本机回环还是 WebSocket。 */
export interface Transport {
  send(msg: ClientMessage): void;
  onMessage(handler: (msg: ServerMessage) => void): void;
  close(): void;
  readonly kind: "local" | "websocket";
}

/** 单人模式：在本机模拟服务器的握手，不广播任何其他玩家。 */
export class LocalTransport implements Transport {
  readonly kind = "local";
  private handler: (msg: ServerMessage) => void = () => {};

  send(msg: ClientMessage): void {
    if (msg.t === "hello")
      queueMicrotask(() => this.handler({ t: "welcome", v: PROTOCOL_VERSION, id: "local", tickRate: 10 }));
    else if (msg.t === "ping") queueMicrotask(() => this.handler({ t: "pong", at: msg.at }));
  }

  onMessage(handler: (msg: ServerMessage) => void): void {
    this.handler = handler;
  }

  close(): void {}
}

/** 多人模式：连接 server/ 的 /ws。断线后指数退避重连。 */
export class WebSocketTransport implements Transport {
  readonly kind = "websocket";
  private socket: WebSocket | null = null;
  private handler: (msg: ServerMessage) => void = () => {};
  private queue: ClientMessage[] = [];
  private closed = false;
  private retry = 500;
  private url: string;
  private onOpen: () => void;

  constructor(url: string, onOpen: () => void) {
    this.url = url;
    this.onOpen = onOpen;
    this.connect();
  }

  private connect(): void {
    const socket = new WebSocket(this.url);
    this.socket = socket;
    socket.onopen = () => {
      this.retry = 500;
      this.onOpen();
      for (const msg of this.queue.splice(0)) socket.send(encode(msg));
    };
    socket.onmessage = (event) => {
      try {
        this.handler(JSON.parse(String(event.data)) as ServerMessage);
      } catch {
        /* 忽略无法解析的消息 */
      }
    };
    socket.onclose = () => {
      if (this.closed) return;
      setTimeout(() => this.connect(), this.retry);
      this.retry = Math.min(this.retry * 2, 15000);
    };
  }

  send(msg: ClientMessage): void {
    if (this.socket?.readyState === WebSocket.OPEN) this.socket.send(encode(msg));
    else if (msg.t !== "state") this.queue.push(msg); // 过期的位置不补发
  }

  onMessage(handler: (msg: ServerMessage) => void): void {
    this.handler = handler;
  }

  close(): void {
    this.closed = true;
    this.socket?.close();
  }
}

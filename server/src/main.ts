import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { createReadStream, existsSync, statSync } from "node:fs";
import { extname, join, normalize, resolve, sep } from "node:path";
import { randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";
import { WebSocketServer } from "ws";
import { LIMITS, encode, parseClientMessage } from "@atlas/shared";
import { World } from "./world.ts";

/**
 * 生产入口：托管 client 构建产物（client/dist），并在 /ws 提供多人在线通道。
 *   npm run build && npm run serve      →  http://127.0.0.1:8787/
 * 环境变量：PORT、HOST、STATIC_DIR、MAX_PLAYERS。
 */
const here = fileURLToPath(new URL(".", import.meta.url));
const port = Number(process.env.PORT) || 8787;
const host = process.env.HOST || "127.0.0.1";
const staticDir = resolve(process.env.STATIC_DIR || join(here, "../../client/dist"));
const maxPlayers = Number(process.env.MAX_PLAYERS) || 200;

const types: Record<string, string> = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8", ".json": "application/json", ".png": "image/png",
  ".jpg": "image/jpeg", ".webp": "image/webp", ".gif": "image/gif", ".svg": "image/svg+xml",
  ".mp4": "video/mp4", ".m4a": "audio/mp4", ".mp3": "audio/mpeg", ".srt": "text/plain; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
};

const world = new World();

function serveStatic(req: IncomingMessage, res: ServerResponse) {
  const url = new URL(req.url || "/", "http://localhost");
  if (url.pathname === "/healthz") {
    res.writeHead(200, { "content-type": "application/json" });
    res.end(JSON.stringify({ ok: true, players: world.size }));
    return;
  }
  let file = normalize(join(staticDir, decodeURIComponent(url.pathname)));
  if (file !== staticDir && !file.startsWith(staticDir + sep)) {
    res.writeHead(403).end();
    return;
  }
  if (existsSync(file) && statSync(file).isDirectory()) file = join(file, "index.html");
  if (!existsSync(file)) {
    res.writeHead(404, { "content-type": "text/plain; charset=utf-8" }).end("not found");
    return;
  }
  const hashed = /[.-][A-Za-z0-9_-]{8,}\.(js|css)$/.test(file);
  res.writeHead(200, {
    "content-type": types[extname(file)] || "application/octet-stream",
    "cache-control": hashed ? "public, max-age=31536000, immutable" : "no-cache",
  });
  createReadStream(file).pipe(res);
}

const http = createServer(serveStatic);
const wss = new WebSocketServer({ server: http, path: "/ws", maxPayload: LIMITS.maxMessageBytes });

wss.on("connection", (socket) => {
  if (world.size >= maxPlayers) {
    socket.close(4001, "full");
    return;
  }
  const id = randomUUID().slice(0, 8);
  world.connect({
    id,
    send: (msg) => socket.readyState === socket.OPEN && socket.send(encode(msg)),
    close: (code, reason) => socket.close(code, reason),
  });
  socket.on("message", (data, isBinary) => {
    if (isBinary) return;
    const msg = parseClientMessage(data.toString());
    if (msg) world.receive(id, msg);
  });
  socket.on("close", () => world.disconnect(id));
});

http.listen(port, host, () => {
  console.log(`BUAA Atlas server · http://${host}:${port}/  (static: ${staticDir})`);
});

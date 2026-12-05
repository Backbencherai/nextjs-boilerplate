// Nest Run server: Express serves dist/client and Socket.IO shares the same HTTP server (one origin).
import express from "express";
import { existsSync } from "node:fs";
import { createServer, Server as HttpServer } from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Server } from "socket.io";
import { GAME_CREDIT, GAME_TITLE } from "../shared/constants";
import type { RoomOptions } from "./room";
import { RoomManager } from "./rooms";

export interface StartedServer { http: HttpServer; io: Server; manager: RoomManager; port: number; close(): Promise<void> }

export async function startServer(opts: { port?: number; host?: string; roomOpts?: RoomOptions; debug?: boolean; serveClient?: boolean } = {}): Promise<StartedServer> {
  const app = express();
  app.disable("x-powered-by");
  const http = createServer(app);
  const io = new Server(http, { cors: { origin: false }, maxHttpBufferSize: 16_000, pingInterval: 10_000, pingTimeout: 8_000 });
  const manager = new RoomManager(io, opts.roomOpts, opts.debug ?? false);

  app.get("/healthz", (_req, res) => {
    let players = 0;
    for (const r of manager.rooms.values()) players += r.connectedCount;
    res.json({ ok: true, game: GAME_TITLE, credit: GAME_CREDIT, rooms: manager.rooms.size, players, uptime: Math.round(process.uptime()) });
  });

  if (opts.serveClient !== false) {
    const here = path.dirname(fileURLToPath(import.meta.url));
    const candidates = [path.resolve(here, "../client"), path.resolve(here, "../dist/client"), path.resolve(process.cwd(), "dist/client")];
    const clientDir = candidates.find((d) => existsSync(path.join(d, "index.html")));
    if (clientDir) {
      app.use("/assets", express.static(path.join(clientDir, "assets"), { immutable: true, maxAge: "1y" }));
      app.use(express.static(clientDir, { maxAge: "1h", index: "index.html" }));
      // invite links: /r/<slug> opens the SPA, which joins that room
      app.get(["/r/:slug", "/"], (_req, res) => res.sendFile(path.join(clientDir, "index.html")));
    } else {
      app.get("/", (_req, res) => res.type("text").send("Client not built. Run `npm run build`, or use `npm run dev` and open http://localhost:5173"));
    }
  }

  manager.start();
  const port = await new Promise<number>((resolve) => {
    http.listen(opts.port ?? 0, opts.host ?? "0.0.0.0", () => {
      const a = http.address();
      resolve(typeof a === "object" && a ? a.port : 0);
    });
  });
  return {
    http, io, manager, port,
    close: () => new Promise<void>((resolve) => { manager.stop(); io.close(); http.close(() => resolve()); }),
  };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const dev = process.env.NODE_ENV !== "production" && !!process.env.npm_lifecycle_event?.includes("dev");
  const port = Number(process.env.PORT || (dev ? process.env.SERVER_PORT || 3001 : 3000));
  startServer({ port, host: "0.0.0.0", debug: process.env.NEST_DEBUG === "1" }).then((s) => {
    console.log(`${GAME_TITLE} server listening on http://0.0.0.0:${s.port}  (health: /healthz)`);
  });
  const shutdown = () => process.exit(0);
  process.on("SIGTERM", shutdown);
  process.on("SIGINT", shutdown);
}

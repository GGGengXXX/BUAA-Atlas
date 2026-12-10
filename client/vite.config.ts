import { createServer, defineConfig } from "vite";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

// 静态站点：base 用相对路径，产物可以挂在 GitHub Pages 的 /campus/ 子目录，也可以由 server 直接托管。
export default defineConfig({
  base: "./",
  plugins: [
    {
      // 开发时用同一 URL 提供独立的 20 公寓模型。
      name: "south-20-dev",
      async configureServer(server) {
        const apartment = await createServer({
          configFile: false,
          root: fileURLToPath(new URL("../south-20/", import.meta.url)),
          base: "/south-20/",
          server: { middlewareMode: true, hmr: { server: server.httpServer ?? undefined } },
        });
        server.httpServer?.once("close", () => { void apartment.close(); });
        server.middlewares.use((req, res, next) => {
          if (req.url?.startsWith("/south-20/")) apartment.middlewares(req, res, next);
          else next();
        });
      },
    },
    {
      // 逐栋图册的本地校核截图存放于 art-source，不打包进发布站点。
      name: "local-comparison-photos",
      configureServer(server) {
        server.middlewares.use(async (req, res, next) => {
          const name = req.url?.match(/^\/__atlas-reference\/(720yun-\d{8}\.jpg)$/)?.[1];
          if (!name || req.method !== "GET") return next();
          const url = new URL(`../art-source/campus-comparison/references/${name}`, import.meta.url);
          try {
            const image = await readFile(url);
            res.setHeader("Content-Type", "image/jpeg");
            res.setHeader("Cache-Control", "no-cache");
            res.end(image);
          } catch (error) {
            next(error instanceof Error && "code" in error && error.code === "ENOENT" ? undefined : error);
          }
        });
      },
    },
    {
      // 开发服务器默认把 /promo/ 回退到校园首页；改为项目主页 public/promo/index.html（与打包后行为一致）。
      name: "promo-index",
      configureServer(server) {
        server.middlewares.use((req, _res, next) => {
          if (req.url === "/promo/" || req.url?.startsWith("/promo/?"))
            req.url = "/promo/index.html";
          next();
        });
      },
    },
  ],
  server: {
    port: Number(process.env.PORT) || 5173,
    strictPort: true,
    // 多人模式联调：把 /ws 转发到本地 server（npm run serve）。
    proxy: { "/ws": { target: "ws://127.0.0.1:8787", ws: true } },
  },
  build: {
    target: "es2022",
    outDir: "dist",
    emptyOutDir: true,
    chunkSizeWarningLimit: 1500,
    rollupOptions: {
      input: {
        campus: fileURLToPath(new URL("./index.html", import.meta.url)),
        comparison: fileURLToPath(new URL("./comparison.html", import.meta.url)),
      },
      output: {
        // three 单独成包，便于浏览器长期缓存。
        manualChunks(id) {
          if (id.includes("node_modules/three")) return "three";
        },
      },
    },
  },
});

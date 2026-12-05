import { defineConfig } from "vite";

// 静态站点：base 用相对路径，产物可以挂在 GitHub Pages 的 /campus/ 子目录，也可以由 server 直接托管。
export default defineConfig({
  base: "./",
  plugins: [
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
      output: {
        // three 单独成包，便于浏览器长期缓存。
        manualChunks(id) {
          if (id.includes("node_modules/three")) return "three";
        },
      },
    },
  },
});

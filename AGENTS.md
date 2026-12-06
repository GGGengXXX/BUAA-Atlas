# AGENTS.md

给在本仓库工作的 AI 编程助手（Codex、Claude Code 等）和新加入的开发者的速查说明。面向人的完整规范见 [README.md](README.md#开发规范) 与 [CONTRIBUTING.md](CONTRIBUTING.md)；两处冲突时以 README 为准，并顺手修正本文件。

## 项目一句话

北航学院路与沙河校区的三维漫游（Three.js r160）。npm workspaces 单仓库：`client/`（Vite 前端）、`server/`（Node 静态托管 + `/ws` 联机）、`shared/`（前后端共用的协议）。室内与校园在**同一个三维空间**：人从门直接走进楼里，室外能透过窗户看到室内。

## 命令（在仓库根目录执行，Node.js ≥ 24）

```sh
npm ci                 # 安装依赖
npm run dev            # Vite 开发服务器，默认 5173；PORT=xxxx 可改
npm test               # node --test tests/*.test.mjs
npm run typecheck      # tsc -p tsconfig.json
npm run build          # 输出到 client/dist/
npm run serve          # server/src/main.ts：托管 client/dist + /ws，默认 8787
npm run check          # typecheck + test + build，提交前必须通过
```

- Node 24 直接运行 `.ts`（类型擦除），测试和服务器不需要编译步骤。因此 TS 里只能用可擦除的语法：不要用 `enum`、`namespace`、参数属性（`constructor(private x)`），导入类型用 `import type`，本地导入写完整扩展名（`./layout.ts`）。
- 不要升级 `three`（固定 0.160.1，部分模块依赖 r160 的行为，例如 `InstancedMesh.getColorAt` 在没有颜色时返回 undefined）。
- 不要提交 `client/dist/`、`_site/`、`node_modules/`。

## 目录与改动范围

| 路径 | 内容 | 改动注意 |
| --- | --- | --- |
| `client/src/boot.js`、`client/src/main.js` | 校区入口、学院路界面和深链接 | |
| `client/src/shahe/` | 沙河底图、校区场景、地标和步行碰撞 | 使用独立的沙河米制坐标，建筑和道路的来源见 GEOGRAPHY.md |
| `client/src/campus/data/` | 地理数据（`geography.js` 由 OSM 生成）、门 `entrances.js`、照片来源 | 改数据要写来源 |
| `client/src/campus/engine/` | 公共引擎：`model.js` 场景、`walk*.js` 步行/路网/高度、`zones.js` 室内注册表、`instancing.js` | 影响所有地点，需补测试和性能对比 |
| `client/src/campus/places/<地点>/` | 各地点近景与可走区域 | 只改自己负责的地点 |
| `client/src/campus/kit/` | 可复用的室外构件 | |
| `client/src/interiors/engine/` | 室内引擎：网格解析、寻路、体素合并、道具、放进校园的坐标换算 | 公共引擎 |
| `client/src/interiors/rooms/<id>/` | 一个室内一个目录：`meta.ts` + `room.ts` | 新增室内只加目录，`index.ts` 自动发现 |
| `client/src/core/` | 事件总线、画质档位 `quality.ts` | |
| `client/src/net/`、`server/src/`、`shared/src/` | 联机：传输、会话、服务器世界、协议 | 见下文协议规则 |
| `client/public/` | 原样拷贝的静态资源（art、photos、promo 项目主页） | 新素材登记到 `ASSETS.md` |
| `tests/` | `node:test` 回归测试，直接 import 源码 | |

优先做最小、局部的改动；不要顺手重排或重写与任务无关的文件。新代码优先写 TypeScript，已有 `.js` 不必一次迁移。

## 必须遵守的约定

**坐标**
- 校园坐标单位米，x 向东、z 向南，y 向上，室外地面 y = 0。
- 门的朝外方向（`entrances.js`、`meta.entrance.outward`）：0 = 南、90 = 东、180 = 北、270 = 西。
- 步行引擎的 bearing：0 = 北，前进方向 `(-sin b, -cos b)`；Three 物体 `rotation.y` 与之差符号，改前先看相邻代码。
- 尺寸按实测或照片推算，估算值写在注释或 `meta.sources` 里。不要为了“好看”改变真实尺度。

**室内（zones）**
- 网格每字符 0.5 米、北在上；字符含义见 `interiors/engine/schema.ts` 的 `DEFAULT_LEGEND`。`D` = 通往室外的门，必须在网格外边；`=` = 窗。
- 网格要**铺满宿主建筑的轮廓**（外圈墙就是楼的外墙，距外墙不超过约 0.9 米），否则 `facadeOpeningsFor` 不会在楼体上开窗洞，室外看不到室内。
- 引擎按 `meta.entrance` 自动对位旋转（`placement.ts`：world = origin + R(θ)·local）。不要在 `room.ts` 里手写世界坐标。
- 新道具同时在 `props.ts`（外观）和 `footprints.ts`（占地）登记，测试会检查两者一致。
- 有专属立面模块的建筑（图书馆、主楼、北区食堂等，见 `neighborhood-detail.js` 的 `dedicated` 列表）不能自动开洞，暂不放室内。
- 未经实地核对的布局保持 `verified: false`。

**联机协议**
- 消息格式只在 `shared/src/protocol.ts` 定义。只能追加可选字段；破坏性修改必须提升 `PROTOCOL_VERSION` 并在 `tests/protocol.test.mjs` 补用例。
- 服务器把客户端输入一律当作不可信：校验、截断、限流都在 `parseClientMessage` 与 `server/src/world.ts` 里，别绕过。
- 默认单人；`?multiplayer=1` 或 `?server=wss://…` 才联网。

**性能**
- 画质相关判断只读 `core/quality.ts`，不要在业务模块里自行判断设备。
- 大量重复物体用 `InstancedMesh` 并交给 `engine/instancing.js` 分块；室内经 `voxels.ts` 合并，不要逐个道具 `new Mesh`。
- 预算（桌面 high）：约 250 次 draw call、150 万三角形以内。开发环境控制台：`__atlas.explorer.debug.renderer.info.render`。

## 验证改动

1. `npm run check` 必须全绿。修堵路、错层、穿模时补一条回归测试（参考 `tests/passages.test.mjs`、`tests/interiors.test.mjs`）。
2. 视觉或步行改动要在浏览器里实际看：`npm run dev`，用 `#walk=…` 或 `#interior=<id>` 直达，走一遍相关路线；室内改动还要从室外看窗、从门走进走出。沙河深链接在片段前加 `?campus=shahe`。
3. 开发环境有调试句柄 `window.__atlas`：`explorer.playerPosition()`、`explorer.walkTo("ground", { id: "ground", name, point: [x, z], heading })` 传送、`explorer.debug.scene` 拿 Three 场景。

## Git 与协作

- 分支：`dev`（日常）→ `main`（稳定，仅维护者合并）→ `deploy`（发布 Pages）。工作分支从最新 `dev` 签出，命名 `feat/`、`fix/`、`docs/`、`test/` + 任务号 + 主题，PR 目标选 `dev`。CI 的 `campus-tests` 与 `branch-flow` 必须通过。
- 没有得到明确要求时，不要提交、推送、改长期分支或开 PR。
- 提交信息用中文或英文都可以，一句话说清做了什么；一个 PR 只解决一个可验收的问题。
- 地图、照片等第三方素材必须在 `ASSETS.md` 记录来源与许可；文档与注释用中文。

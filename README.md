# BUAA-Atlas · 北航漫游

北京航空航天大学学院路与沙河校区的交互式三维校园。学院路从老主楼台阶前出发，沙河从天空之镜的圆形广场出发。通过左上角的校区链接可以来回切换。

- **项目主页**：https://gggengxxx.github.io/BUAA-Atlas/
- **在线三维漫游**：https://gggengxxx.github.io/BUAA-Atlas/campus/

## 参与共建

欢迎补实景、核对校园路线或修改模型。[认领校园任务](https://github.com/GGGengXXX/BUAA-Atlas/issues?q=is%3Aissue%20is%3Aopen%20label%3A%E5%BE%85%E8%AE%A4%E9%A2%86) · [报问题、提建议或分享资料](https://github.com/GGGengXXX/BUAA-Atlas/issues/new/choose) · [贡献指南](CONTRIBUTING.md)

本分支的校园渲染与植被改编自 Campus Open Suite，按其非商用、强共享、反垄断许可 v1.1 分发。Copyright (c) 2026 Campus Open Suite 发起人及核心维护团队。BUAA-Atlas 原有代码的 MIT 授权保存在 LICENSE-MIT，完整许可及修改范围见 [LICENSE](LICENSE) 与[素材清单](ASSETS.md)。[原仓库](https://github.com/chuqidai-dev/campus-open-suite)

## 协作开发规范

| 分支 | 用途 | 如何更新 |
| --- | --- | --- |
| `dev` | 日常开发与联调，贡献者从这里签出工作分支 | 功能、修复、资料、测试和文档通过 PR 合入 |
| `main` | 验收过的稳定版本，仓库默认分支 | 仅由 @GGGengXXX 合并本仓库 `dev → main` 的 PR |
| `deploy` | 已选定的发布快照，自动部署到 GitHub Pages（并可供局域网运行） | 仅由 @GGGengXXX 合并本仓库 `main → deploy` 的 PR |

### 开发者从 dev 开始

先搜索已有 Issue。认领空闲任务时，单独留言 `我来做` 即可开工。自己发现的问题也可以直接开 Issue，勾选「我来做」，从 `dev` 签出分支修复，再向 `dev` 提 PR。GitHub 会自动登记负责人并更新标签。

第一次将自己的 Fork 克隆到本地后，配置上游：

```sh
git remote add upstream https://github.com/GGGengXXX/BUAA-Atlas.git
```

每个新任务从最新的上游 `dev` 创建独立分支。下面用篮球场北门任务作例子：

```sh
git fetch upstream
git switch -c fix/2-court-north-gate upstream/dev
# 完成修改后运行测试，再提交本次改动
node --test tests/*.test.mjs
git add -p
git commit -m "修正篮球场北门通行范围"
git push -u origin fix/2-court-north-gate
```

新建的文件请按路径单独 `git add`。分支名建议用 `feat/`、`fix/`、`docs/` 或 `test/` 加任务号和简短主题。发起 PR 时将 **base 选为本仓库的 `dev`**，head 选自己的工作分支，在说明中关联 Issue。截图、来源和路线的验收方式见[贡献指南](CONTRIBUTING.md)。

### 维护者验收与发布

1. 在 `dev` PR 检查改动范围、资料来源、前后截图或步行路线。所有 PR 均须通过 `campus-tests` 与 `branch-flow`，并处理完评审讨论。
2. 一批任务联调完成后，由维护者从本仓库 `dev` 向 `main` 提稳定版 PR，列出本批任务和走查结果。对照验收后由 @GGGengXXX 合并并关闭对应 Issue。GitHub 的自动关闭关键词以默认分支为准。
3. 需要更新发布快照时，由维护者从本仓库 `main` 向 `deploy` 提 PR，记录要发布的稳定版提交。长期分支之间请选择 **Create a merge commit**，保留共同的提交历史。
4. 发布后的问题单独开修复分支，从 `dev` 起步，依次经过 `dev → main → deploy`。保留长期分支和提交记录，便于核对发布内容。

首批可以认领的任务包括[五号楼南门实拍](https://github.com/GGGengXXX/BUAA-Atlas/issues/1)、[篮球场北入口校对](https://github.com/GGGengXXX/BUAA-Atlas/issues/2)和[新北负一层走查](https://github.com/GGGengXXX/BUAA-Atlas/issues/3)。

## 操作

- 用 WASD 或方向键行走，按住 Shift 跑步，按空格跳跃。手机上轻推摇杆慢走，推到最外圈跑步。点可达地面后，角色沿校园路网前往。拖动或 Q / E 转向，V 在跟随、2.5D 斜俯视及第一人称之间切换。
- 点右上角当前载具，打开速度对比图，在步行、滑板、滑板车、九号平衡车、自行车和电动车之间切换。骑行时可用方向键、摇杆或点击路面移动。
- 点左上角的小地图或按 M 打开传送地图。点地点名称可到达入口，点可通行的路面可直接落脚。地图支持拖动、缩放，键盘可用方向键选择地点并按回车传送。
- 无 WebGL 时使用二维地图查看目标位置。

## 单人篮球

在传送地图选择「篮球借用点」，或打开校园页的 `#walk=basketball-rack`。东侧篮球场北门外放有一辆器材车，靠近按 **F** 取球。穿过北门，走到任一块篮球场，按住 **J** 并在绿色区域内松开即可跳投。触屏使用「取篮球」「投篮」等按钮。

从篮圈正面向它跑近，在约三米内轻点 **J** 会自动擦板上篮。站定、横移或向外跑时使用跳投。起手时锁定动作，蓄力中离篮筐越远，绿区越窄。跳投的理想松手时机始终在约 0.68 秒。篮球第一次触地后，走近球就会自动捡起。站在落点等球也能直接接着投。也可以回器材车收回或归还。弧内与上篮计 2 分，弧外计 3 分，练习统计仅保留在当次游玩中。

## 本地运行

需要 Node.js 24 及以上。在仓库根目录：

```sh
npm ci          # 安装依赖（Three.js、Vite、TypeScript、ws）
npm run dev     # 开发服务器，默认 http://127.0.0.1:5173/ ，改代码自动刷新
```

其他常用命令：

| 命令 | 作用 |
| --- | --- |
| `npm test` | 运行 `tests/` 下的全部回归测试（与 CI 相同） |
| `npm run typecheck` | TypeScript 类型检查 |
| `npm run build` | 打包静态站点到 `client/dist/` |
| `npm run preview` | 本地预览打包结果 |
| `npm run serve` | 启动 Node 服务器：托管 `client/dist/`，并在 `/ws` 提供多人联机通道（默认端口 8787） |
| `npm run check` | 提交前一次跑完类型检查、测试和打包 |

开发服务器的端口可用 `PORT=4291 npm run dev` 修改。局域网内其他设备访问时加 `-- --host`。项目主页在 `/promo/`。

## 生活区步行

从地图可以传送到航味星语、海棠咖啡厅、篮球场北门等地，也可以从新北区的楼梯步行往返地下一层。

## 沙河校区

从三维漫游页点击「沙河校区」，或在本地地址后添加 `?campus=shahe`。可分享 `?campus=shahe#walk=stadium` 等地标链接，`?campus=shahe#interior=shahe-library` 直达图书馆一层中庭。图书馆三个门和室外道路相接，支持手动进出与自动寻路。沙河地图提供地标传送、步行寻路、三维鸟瞰和平面地图。沙河当前提供单人游览。

沙河的地理与建筑依据见[沙河校区地理数据说明](GEOGRAPHY.md#沙河校区)和[公开资料核对记录](art-source/shahe-references.md)。

## 项目结构

npm workspaces 单仓库，分三个包：

```
client/                 浏览器端（Vite 打包，Three.js r160）
  index.html
  public/               原样拷贝的静态资源：art/ photos/ promo/
  src/
    boot.js             入口：按 ?campus= 选择校区
    main.js             学院路界面、路由与联机接入
    shahe/              沙河底图、地标、场景、步行碰撞与入口
    core/               与业务无关的基础设施：事件总线 events.ts、画质档位 quality.ts
    net/                联机客户端：transport.ts（WebSocket 重连）、session.ts（玩家状态上报/同步）
    avatar/             人物步态等可复用逻辑
    campus/
      data/             地理数据（geography.js 由 OSM 生成）、入口、照片、参考资料
      engine/           渲染与步行引擎：model.js（场景）、walk*.js（步行/路网/高度）、
                        zones.js（室内区域注册表）、instancing.js（实例化分块剔除）、map.js
      kit/              可复用的室外构件（铺装、街道家具）
      places/<地点>/     各地点的近景模型与可走区域，一人一目录
      ui/               界面组件
    interiors/
      engine/           室内引擎：网格解析、寻路、体素构建、道具、放进校园的坐标换算
      rooms/<id>/       每个室内一个目录：meta.ts（位置、来源、负责人）+ room.ts（网格、道具）
      index.ts          自动发现 rooms/*，注册为 zone
server/src/             Node 服务器：main.ts（HTTP 静态托管 + /ws）、world.ts（房间与广播逻辑）
shared/src/             前后端共用：protocol.ts（联机消息格式、校验、版本号）
tests/                  node:test 回归测试
```

## 开发规范

### 分工与目录所有权

- **一个地点/一个室内 = 一个目录**。改某栋楼的近景只动 `client/src/campus/places/<地点>/`；新增室内只新建 `client/src/interiors/rooms/<id>/`。这样多人并行时几乎不会改到同一个文件。
- `campus/engine/`、`interiors/engine/`、`core/`、`net/`、`shared/` 是公共引擎，改动会影响所有人。修改前先在 Issue 里说明，PR 要附性能对比（见下文）并补测试。
- 新代码优先写 TypeScript（`.ts`），已有 `.js` 模块可以逐步迁移，不要求一次改完。`npm run typecheck` 必须通过。
- 不要在业务代码里判断设备性能；需要按画质降级时读取 `core/quality.ts` 的档位（`?quality=low|medium|high` 可强制）。

### 坐标与尺度约定

- 校园坐标单位是**米**，x 向东、z 向南，原点与投影见 `campus/data/geography.js` 的 `projection`。y 向上，室外地面为 0。
- 门的朝外方向（`entrances.js`、室内 `meta.entrance.outward`）：0 = 南，90 = 东，180 = 北，270 = 西。
- 人物/步行引擎的朝向（bearing）：0 = 北，前进方向为 `(-sin b, -cos b)`。
- 尺寸以实测或照片推算为准，估算值在代码注释或 `meta.sources` 里写明。室内一格 0.5 米，墙高默认 3.2 米。

### 新增一个室内

室内和校园在**同一个三维空间**：人从门直接走进去，室外的人能透过窗户看到室内的人和陈设。

1. 在 `client/src/campus/data/entrances.js` 找到（或补上）这栋楼的门：位置和朝外方向。
2. 新建 `client/src/interiors/rooms/<id>/meta.ts`：`id` 与目录名一致，`building` 填 `geography.js` 里的建筑 id，`entrance` 填上一步的门，`sources` 写资料来源，`verified` 在实地核对前保持 `false`，`owners` 写自己的 GitHub 用户名。
3. 新建 `room.ts`：用 ASCII 网格画平面（北在上，每字符 0.5 米），字符含义见 `interiors/engine/schema.ts` 的 `DEFAULT_LEGEND`。`D` 是通往室外的门，必须画在网格外边；`=` 是窗。**网格应铺满楼体轮廓**：外圈墙就是楼的外墙，引擎会在楼的外墙上对应位置开出门洞和窗洞。
4. 道具用 `props` 列出，种类见 `interiors/engine/props.ts`；需要新道具时在 `props.ts` 加外观、在 `footprints.ts` 加占地。
5. 运行 `npm test`：测试会检查网格合法、出生点可站、出口走得到、网格四角都在楼体轮廓内、门外接得上校园路网。
6. `npm run dev` 后打开 `/#interior=<id>` 直达室内，再从室外走一遍门口。PR 附室内、室外看窗两张截图。

### 联机与部署

- 现在默认单人。加 `?multiplayer=1`（同源 `/ws`）或 `?server=wss://…` 连接服务器后，同一场景的玩家互相可见。
- 消息格式只在 `shared/src/protocol.ts` 定义，客户端与服务器共用；**改格式必须提升 `PROTOCOL_VERSION`**，并在 `tests/protocol.test.mjs` 补用例。服务器对所有输入做校验和限流，客户端发来的数据一律不可信。
- 部署：`npm ci && npm run build && npm run serve`。环境变量 `PORT`、`HOST`、`STATIC_DIR`、`MAX_PLAYERS`；健康检查 `GET /healthz`。只需要静态站点时（如 GitHub Pages），直接发布 `client/dist/`。

### 性能

- 渲染预算（桌面、画质 high）：一帧绘制调用不超过约 250 次、三角形不超过约 150 万。开发环境在控制台执行 `__atlas.explorer.debug.renderer.info.render` 查看。
- 大量重复物体用 `InstancedMesh`，并交给 `engine/instancing.js` 分块以便视锥剔除；静态小物件合并几何体。室内用 `interiors/engine/voxels.ts` 合并成少量网格，不要逐个道具建 `Mesh`。
- 改动公共引擎时，在 PR 里写明同一机位改动前后的帧时间、draw calls 和三角形数。

### 测试与提交

- 提交前运行 `npm run check`。修复堵路、错层或穿模时，给对应路线补一条回归测试。
- 一个 PR 解决一个可验收的问题；外观改动附同机位前后截图和实景依据，通行改动附路线和预期结果。
- 分支流程见上文「协作开发规范」，详细说明见[贡献指南](CONTRIBUTING.md)。

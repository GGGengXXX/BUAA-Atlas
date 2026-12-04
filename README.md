# 北航漫游

北京航空航天大学学院路校区的交互式三维校园。默认从老主楼台阶前开始，可用斜俯视沿街行走。可以沿路走到主楼台阶、去图书馆南门，或从新主楼内院观察北侧高位连桥。

## 参与共建

欢迎补实景、核对校园路线或修改模型。[认领校园任务](https://github.com/GGGengXXX/beihang-campus-atlas/issues?q=is%3Aissue%20is%3Aopen%20label%3A%E5%BE%85%E8%AE%A4%E9%A2%86) · [报问题、提建议或分享资料](https://github.com/GGGengXXX/beihang-campus-atlas/issues/new/choose) · [贡献指南](CONTRIBUTING.md)

原创代码采用 [MIT](LICENSE)。地图、照片和其他第三方素材的来源及许可见[素材清单](ASSETS.md)。

## 协作开发规范

| 分支 | 用途 | 如何更新 |
| --- | --- | --- |
| `dev` | 日常开发与联调，贡献者从这里签出工作分支 | 功能、修复、资料、测试和文档通过 PR 合入 |
| `main` | 验收过的稳定版本，仓库默认分支 | 仅由 @GGGengXXX 合并本仓库 `dev → main` 的 PR |
| `deploy` | 已选定的发布快照，可供局域网运行 | 仅由 @GGGengXXX 合并本仓库 `main → deploy` 的 PR；当前没有公网部署 |

### 开发者从 dev 开始

先搜索已有 Issue。认领空闲任务时，单独留言 `我来做` 即可开工。自己发现的问题也可以直接开 Issue，勾选「我来做」，从 `dev` 签出分支修复，再向 `dev` 提 PR。GitHub 会自动登记负责人并更新标签。

第一次将自己的 Fork 克隆到本地后，配置上游：

```sh
git remote add upstream https://github.com/GGGengXXX/beihang-campus-atlas.git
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

首批可以认领的任务包括[五号楼南门实拍](https://github.com/GGGengXXX/beihang-campus-atlas/issues/1)、[篮球场北入口校对](https://github.com/GGGengXXX/beihang-campus-atlas/issues/2)和[新北负一层走查](https://github.com/GGGengXXX/beihang-campus-atlas/issues/3)。

## 操作

- WASD、方向键或移动端摇杆行走，Shift 加速。点可达地面后，角色沿校园路网前往。拖动或 Q / E 转向，V 在跟随、2.5D 斜俯视及第一人称之间切换。
- M 或点小地图打开校园目的地地图。可以直接定位，也可选择“走过去”，沿地面指示和小地图路线抵达。“地标索引”支持按教学、住宿、餐饮、办事、运动等类别筛选，也可输入普通楼名，直接到附近道路上观察。
- 靠近地标按 F 查看实景。八个地标有来自 360教育在线的在线全景入口。主楼、博物馆等另有本地实拍可放大查看。在知行北楼可进入学生服务大厅，切换入口、等候区、服务窗口与自助区五个机位。
- 一号至五号教学楼、第一馆和五号楼北庭院可在地点面板选择近景。点「展开实景对照」，可并排查看当前漫步视角和校方发布的照片，实景图片需联网。
- 无 WebGL 时使用二维地图和本地实拍。在线全景需要能够连接 720 云及其内容服务。

## 本地运行

在本目录运行以下命令，然后访问 http://127.0.0.1:4176/ 。

```powershell
python -m http.server 4176 --bind 127.0.0.1 --directory dist
```

原生 JavaScript 和 Three.js 均随静态站点分发。[地理数据说明](GEOGRAPHY.md) 记录坐标、精度和来源。[立面模型](dist/landmark-detail.js)、[东门主轴与植被](dist/axis-scene.js)、[步行路网](dist/walk-network.js) 分别对应建筑近景、街景和连通性。[历史照片](dist/references.js) 与[补充角度](dist/additional-views.js) 记录本地照片署名与许可。步行、视角和大地图操作直接参考了 [HiBUAA](https://hibuaa.com/) 的公开体验。

## 生活区步行

大地图支持分类、别名搜索、缩放和拖动。搜索“航味星语”“新北咖啡厅”“海棠咖啡厅”或“物美”可选择店门或步行抵达。新北区两个楼梯口均可往返地下一层。按 F 查看附近地点的实景或资料，在航味星语、海棠咖啡馆、合一楼物美及四号楼可切换入口近景。

用同一局域网内的其他设备访问时，把上面命令中的绑定地址改为服务器的局域网 IPv4 地址，用相同地址和端口打开。

进入漫步后可在地标索引中搜索“新北宿舍负一层”“新主楼大台阶”“篮球场北门”或“TD线”。按 F 查看附近地点资料，步行去洗衣房、上二层广场，或沿 TD 参观侧道走到南口。

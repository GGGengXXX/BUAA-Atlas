# 参与北航漫游共建

熟悉学校就能帮忙。一张有朝向的实拍、一条可以复现的堵路路线，或一处门窗颜色的校正，都可以单独贡献。

## 从哪里开始

1. 在[待认领任务](https://github.com/GGGengXXX/BUAA-Atlas/issues?q=is%3Aissue%20is%3Aopen%20label%3A%E5%BE%85%E8%AE%A4%E9%A2%86)中选一个地点，或先搜索[现有 Issue](https://github.com/GGGengXXX/BUAA-Atlas/issues)再[报问题、提建议或分享资料](https://github.com/GGGengXXX/BUAA-Atlas/issues/new/choose)。
2. **认领已有任务**：看一下负责人和最近留言。空闲时，单独发一条 `我来做` 即可开始。多人同时认领，以最早的有效留言为准。GitHub 自动登记负责人，并把「待认领」换为「进行中」。
3. **自己提、自己修**：发现新问题时填写 Issue，勾选「我来做」后就可以从 `dev` 签出分支。用空白 Issue 的人也可以在创建后留言 `我来做`。只想报问题时，留空认领框，其他人可以接手。
4. **提交或交还**：在 PR 写 `Refs #任务号`，目标选本仓库 `dev`。资料也可以直接交在 Issue 里。中途想交还时，负责人单独留言 `交还任务`；任务空出后，下一位再留言认领。已提交的成果由维护者验收。

认领和开发可以直接开始。涉及同一地点的协作，请在原 Issue 商量分工。

优先还原真实校园。照片与记忆不一致时，在同一 Issue 记录日期、机位和不同说法，由维护者确定这次呈现的时期；估算尺寸请标明。素材使用见[许可清单](ASSETS.md)。

## 在本地复核

在仓库根目录执行（需要 Node.js 24）：

```sh
npm ci
npm run dev
```

打开终端里显示的地址（默认 <http://127.0.0.1:5173/>）。分享机位时复制地址中 `#walk=…` 的部分，其他人可在本机网址后粘贴。按 M 打开地图，点地点名称可直达相应入口。请记下站位、朝向和实际走过的起终点。

## 提交代码

按 [README 的分支规范](README.md#协作开发规范)从最新的上游 `dev` 签出独立分支，推到自己的 Fork，向本仓库 `dev` 发起 Pull Request。一个 PR 解决一个可验收的问题，说明中填 `Refs #任务号`，稳定版 PR 可用 `Closes #任务号`。建筑外观改动附同机位前后截图和实景依据；通行改动附路线、方向和预期能通过或应被阻挡的位置。

建筑近景在 `client/src/campus/places/<地点>/`，室内在 `client/src/interiors/rooms/<id>/`（新增室内的步骤见 [README 的开发规范](README.md#新增一个室内)）。地图与步行相关改动可查看 `client/src/campus/engine/walk-network.js`、`client/src/campus/engine/walking-height.js` 和 `tests/`。提交前在仓库根目录运行与 CI 相同的检查：

```sh
npm run check
```

它依次执行类型检查、`tests/` 回归测试和打包。修复堵路或错层时，给对应路线保留回归测试。原有原创代码保留 MIT 授权；本分支涉及 Campus Open Suite 的改编、集成及衍生版本分发须遵守 [LICENSE](LICENSE) 中的非商用、强共享、反垄断许可。第三方内容按[素材说明](ASSETS.md)记录授权。

## 谁来合并

日常改动经 PR 合入 `dev`。只有 **@GGGengXXX** 可以通过 PR 把 `dev` 合入 `main`，或把 `main` 合入 `deploy`。GitHub Actions 的 `campus-tests` 和 `branch-flow` 必须通过。涉及现场差异时，维护者再按 Issue 的机位和验收条件走查。争议和最终取舍留在对应 Issue 或 PR，方便下一位贡献者接手。

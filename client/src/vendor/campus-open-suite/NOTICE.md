# Campus Open Suite 来源与改动

Copyright (c) 2026 Campus Open Suite 发起人及核心维护团队（Project Maintainers）。

原仓库为 https://github.com/chuqidai-dev/campus-open-suite，固定提交为 `68ea377268633a8cce947ec3493a2ea157588e74`。本目录内容受随附 LICENSE 中的非商用、强共享、反垄断许可 v1.1 约束。

## 已接入的文件

- `art-engine/pixel-shading.js` 提供水彩色阶与建筑玻璃。
- `art-engine/pixel-pass.js` 提供深度描边、抗锯齿与调色。
- `art-engine/campus-ghibli-sky.js` 提供晴天水彩天空。
- `art-engine/campus-uniforms.js` 提供共享着色参数。
- `art-engine/campus-power-governor.js` 提供后处理采样数计算。
- `world-kits/campus-cozy-trees.js` 提供程序化树冠及材质。
- `world-kits/campus-material-presets.js` 提供干湿晕染、微像素色块与水面材质。
- `world-kits/campus-foliage-shading.js` 提取自上游 `campus-foliage-3to2.js` 的共享 GLSL 与材质补丁段，提供专属植物的水彩着色。

上述文件来自原仓库同名包的 `src/`。Three.js 引用改为项目固定的 `three@0.160.1`。树木共享参数直接引用 art-engine，避免间接加载上游整套地面系统。后处理的设备档位由 BUAA-Atlas 的 `core/quality.ts` 传入。

兼容性改动：后处理目标增加 8 位模板缓冲，以保留 Atlas 角色的模板描边；着色遍历跳过非材质对象；各树组共用世界太阳方向；去掉上游积雪代码中限定单校区的 x 坐标条件；水彩树使用自身积雪着色，已接入 Atlas 气象补丁的建筑表面不重复覆雪。

接入代码在 `campus/engine/campus-art.ts`。实例分块增加逐实例属性重排，以维持树冠与树皮色板对应关系。

`campus/engine/campus-materials.ts` 将上游粉墙的共享 DataTexture 按世界米制三平面映射叠加到全校常规受光表面，兼容没有 UV 的合并几何，保留原立面照片、道路标线和顶点固有色。玻璃、文字、人物和已有专用植被材质不重复覆盖。沙河天空之镜、南湖以及学院路绿园水面使用上游水彩水色纹理；现有岸线、反射相机与波纹保留。

第三轮将同一表面处理扩展到不透明、参与色调映射的 Basic 材质，包括预烘焙室内和印刷标识，保留其原亮度模型；发光标识、透明贴花、玻璃与角色维持专用处理。Basic 材质单独计算逆转置法线，支持非等比实例。

植物补丁扩展到 Lambert/Phong，保留原编译钩子和程序缓存键，去掉单校区积雪坐标限制，法线使用 Three.js 的逆转置结果。共享家具构件中的植物使用独立材质；其余地点仅自动识别全部呈叶色的球体、二十面体、十二面体和圆锥，克隆共享材质，避免误改石头和绿色街具。各地点枝端树冠移除旧透明叶片，保留枝端位置与尺度；绿园柳树、中央雪松和沙河图书馆庭院树改用上游程序化造型。绿园岸边花草的随机序列保持不变。

## 校园建模代码清单与后续依赖

上游 `packages/world-kits/src/` 的建筑部分包含 `campus-arch-kit.js`、`campus-blueprint-builder.js`、`blueprint-schema.js`、`campus-materials.js` 和 `campus-material-presets.js`。蓝图样板位于 `packages/world-kits/blueprints/`。

景观部分包含 `campus-water-kit.js`、`campus-garden-kit.js`、`campus-sports-kit.js`、`campus-prefab-kit.js`、`campus-cozy-trees.js`、`campus-foliage-3to2.js` 和 `campus-lawn-curbs.js`。街具与载具包含 `campus-bikes.js`、`campus-cars.js`、`campus-banner-lamp.js`、`campus-blue-tent.js`、`campus-ev-charger.js`、`campus-turnstiles.js` 和 `campus-vending.js`。

`packages/map-system/maps/starter-template/` 中的 `starter-plan.js` 是示范园区平面，`starter-buildings.js` 装配两栋示范建筑，`starter-surroundings.js` 装配道路、水体和植被，`starter-world.js` 汇总场景。建模质量检查与地图导入位于 `packages/workflow-tools/`。参考图与美术说明位于 `docs/images/` 和 `docs/ART_STYLE_GUIDE.md`。

该提交公开的地图包只有 starter-template。README 图集展示的完整北航新主楼、音乐厅、图书馆和绿园地图源码仍需补充，逐栋替换及同机位 99% 相似度验收尚待这些资料。

当前两个校区共用水彩表面、植被色阶、水色、天空、玻璃与描边管线。Atlas 的建筑体量、立面几何、路网、室内、街具及运动设施的物理构造继续保留；这次完成的是全地图画风接入，并不表示全部模型都来自上游，也不构成 99% 相似度证明。缺少完整北航模型仅限制具体建筑复刻与同机位相似度验收。

开发环境可在 URL 加 `artAudit=1`，从 `window.__atlas.explorer.debug.art.stats` 或隐藏的 `#campus-art-audit` 输出读取覆盖统计和主场景绘制数。检查包括隐藏楼层和远景；不能将明确列出的角色、发光标识、透明遮罩等专用处理误解为遗漏。未知的常规表面与自定义着色器会列入 `uncovered`，新地点应保持该列表为空。覆盖率只检查管线归属，视觉效果仍须实际查看。

## 本地验证记录（2026-12-08）

- 基线为 BUAA-Atlas `origin/dev` 的 `546c659`，参考源提交见上文。
- 1280 × 720 视口，`?quality=high&weather=clear&tod=day#walk=main`：原版场景 428 次绘制、1,751,427 个三角形；接入后场景 424 次绘制、1,666,317 个三角形。计数取主场景渲染完成时，不包含新增的全屏调色/抗锯齿阶段和按需立方体反射烘焙，不代表 GPU 帧耗时或帧率提升。该机位两个版本均超过仓库约 250 次绘制、150 万三角形的建议预算。
- 已实测学院路主楼、沙河天空之镜的白昼/夜景、低画质服务大厅门口双向通行和室外透窗可见室内。
- 中画质雪景已复查树冠覆雪及水面倒影，无浏览器错误日志。`npm run check` 的类型检查、140 项测试和生产构建均通过，`git diff --check` 无空白问题。
- 第二轮的星空之路构件对比（相同 40 个乔木树位、42 个灌木位和 26 个树池）：原模型 4 个网格、69,172 个三角形；上游水彩构件 4 个网格、11,792 个三角形。新的全场景表面纹理不增加网格或绘制批次，但每片元增加三平面纹理采样，不能仅凭几何数量推断帧率。
- 第二轮复查主楼、星空之路、绿园、沙河天空之镜和服务大厅门口；没有着色器错误，窗洞与门口通行正常。新增材质兼容测试后，`npm run check` 的类型检查、143 项测试和构建全部通过。
- 第三轮，1280 × 720、high、晴天白昼的同一主楼机位：411 次绘制、1,622,721 个三角形；相比原版 428 / 1,751,427 均下降，但仍超过仓库建议预算。统计口径同第一轮，不代表帧率测量。
- 第三轮全场景材质槽检查：学院路 high 1,574 个、沙河 high 815 个、沙河 low 781 个，`uncovered` 均为空。沙河天空之镜 high 白昼机位为 96 次绘制、705,606 个三角形；low 雪景为 73 / 521,934，天气和画质不同，不能作为同条件性能比较。
- 第三轮实看主楼、绿园湖岸与中央雪松、五号楼北庭院、十三公寓东厅入口、新主楼二层平台、篮球场北门、服务大厅、沙河天空之镜与图书馆中庭，以及夜景、低画质雪景。服务大厅门口双向通行与室外透窗可见室内保持正常。
- 学院路 low 雪景的 1,561 个材质槽同样没有未覆盖项，教学庭院树冠覆雪正常。最终 `npm run check` 的类型检查、147 项测试与生产构建通过；浏览器未发现着色器错误，`git diff --check` 通过。

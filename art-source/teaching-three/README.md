# 教学三号楼建筑空间复原

这是用于 Atlas 室内建模的建筑底模。保留 H 形轮廓、中部四层、东西翼三层、南侧六柱门廊、各层东西向主廊、三个楼梯位置、电梯厅和二层门厅挑空。模型属性 `verified` 为 `false`。 [三号楼校方修缮资料](https://zwb.buaa.edu.cn/info/1098/2683.htm) · [校园历史建筑档案](https://xyh.buaa.edu.cn/__local/E/31/0D/B53356BBB65A8A8AD02D8AE3AA4_900191D9_106C147.pdf#page=35)

| 文件 | 使用方式 |
| --- | --- |
| [Blender 模型](teaching-three.blend) | 装配场景按 F1–F4、屋面和南门廊分集合。切到「02 三号楼 · 分层检查」可旋转查看四层。分层场景引用装配集合，编辑在装配场景中完成。 |
| [GLB](teaching-three.glb) | 按装配标高导出。组名 `F1` 至 `F4` 保留，可分别隐藏。可用 Atlas 目前的 Three.js 版本加载。 |
| [A3 建筑图](../../output/pdf/teaching-three-architectural-study.pdf) | A-101 为一、二层，A-102 为三、四层，A-301 为南门厅剖面和分层轴测。打印时选实际大小，平面 1:400、剖面 1:200。 |
| [米制布局](structure.json) | 记录房间相邻关系、围护、标高、楼板洞口和 Atlas 对位。平面图与 Blender 生成器共用数据。 |

## 资料精度

- 校方公布建筑高 17.1 米，地上四层，结构形式记为混合结构。历史档案记录两翼三层，考场图第四层范围与之对应。 [校方修缮资料](https://zwb.buaa.edu.cn/info/1098/2683.htm) · [历史建筑档案](https://xyh.buaa.edu.cn/__local/E/31/0D/B53356BBB65A8A8AD02D8AE3AA4_900191D9_106C147.pdf#page=35)
- 修缮后的考场图确认楼层关系、走廊两侧的房间次序、电梯厅、三个楼梯和二层门厅上空。南门廊和首层主梯参考完工实拍。房间没有标名时以未命名保留。 [一、二层](https://yzb.buaa.edu.cn/2021beihangkaodianjiaoshishiyitu.pdf#page=9) · [三、四层](https://yzb.buaa.edu.cn/2021beihangkaodianjiaoshishiyitu.pdf#page=10) · [校方实拍图集](https://m.thepaper.cn/newsDetail_forward_9685220)
- 首层完成面暂与 Atlas 门廊平台对齐，其余完成面参考模型原有外窗带。外轮廓与 Atlas 的 OSM 轮廓对位，内墙、门窗开口、洞口边界、井道和梯段采用估算尺寸。模型没有地下层数据，连廊节点、主体承重柱网与梁板截面均待原图或实测。 [Atlas 外壳与入口](../../client/src/campus/places/teaching/teaching-three.js) · [室内资料索引](../campus-indoor-references.md)

## 接入 Atlas 的坐标

局部 `u` 沿建筑向东，`v` 沿建筑向南，`y` 向上。原点为南门廊轴线落到室外基准面的点。Blender 用 `(u, -v, y)`，GLB 用 `(u, y, v)`。在 Three.js 中给装配组设定以下变换即可和现有外壳对位。

```js
model.position.set(942.73, 0, 173.05);
model.rotation.y = Math.atan2(0.9, 23.6);
```

学院路场景直接读取同一份米制布局，按运行时门洞和梯段生成通行几何。南门可直接步入，西、中、东三组楼梯都连通一至四层，走进电梯后按 `F` 或点「选择楼层」。45 个有门牌号的房间可从本层走廊和电梯进出。`#interior=teaching-three` 直达首层门厅，`#interior=teaching-three&room=410` 直达 410 教室。可走版的门净宽、梯口、轿厢与家具布置是演示估算，对现场实测保持 `verified: false`。 [可走模型与平面](../../client/src/campus/places/teaching/teaching-three/plan.ts) · [通行测试](../../tests/teaching-three-interior.test.mjs)

## 重建文件

从仓库根目录运行。`blender` 为 Blender 可执行文件，绘图脚本依赖 Python 的 `reportlab`。macOS 默认使用系统黑体，其他系统可通过 `ATLAS_PDF_FONT` 和 `ATLAS_PDF_BOLD_FONT` 指定含简体字形的 TrueType 字体。

```sh
blender -b --python art-source/teaching-three/build_blender.py -- --renders tmp/pdfs
python3 art-source/teaching-three/draw_sheets.py
```

# 学院路老主楼群建模推定

三维模型以现有 Atlas 地图轮廓为底，按建筑轴向从东立面原点展开。x 向东，z 向南，y 向上，单位为米。室外广场为 ±0.00，首层门厅完成面沿用 Atlas 的 +1.62 m。楼层按 B1、F1–F6 组织。两翼及主 M 分别到五层、四层的建模范围来自公开房号和体量资料。两端可直通教学楼二层由用户现场信息补充，北端三号、四号楼和南端一号、二号楼按校方历史资料及 Atlas 端点定位。挑空范围、梯井、接头门宽、墙厚和楼层标高采用可修订的模型假设。

模型和图纸供 Atlas 数字重建。橙色内墙代表候选砌体墙线和推定隔墙。结构体系、承重构件、地下室边界和实际构造节点需要工程图纸或现场校核。资料出处和房号年代见 [老主楼资料索引](../old-main-building-references.md)。建筑轮廓采用 Atlas 内的 OpenStreetMap 数据，© OpenStreetMap contributors，ODbL 1.0。 [地图数据说明](../../GEOGRAPHY.md)

在仓库根目录用 Node 24 和带有 Shapely 2、Pillow、ReportLab、ezdxf 的 Python 生成文件。依赖由各工具环境管理。

```sh
python art-source/old-main-model/model.py
node art-source/old-main-model/export.mjs
python art-source/old-main-model/drawings.py
```

输出位于 `output/old-main-model/`。打开 `index.html` 可逐层观察或移动剖面。GLB 以米为单位，构件按楼层和类型分组。DXF 在模型空间平铺总图、分层平面、东立面、剖面和节点。PDF 是 12 张 A3 图纸。 `geometry.json` 是三维与图纸共用的中间几何。

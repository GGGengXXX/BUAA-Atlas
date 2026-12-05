# 代码、地图与图片的许可

项目维护者以 [MIT](LICENSE) 开放其有权授权的原创程序、测试、文档及 `art-source/postcards.py` 绘制的原创地标明信片。复用不同来源的内容时，请保留各自的署名和许可。一个 JS 文件也可能同时包含原创逻辑和 OSM 坐标。

| 内容 | 来源与使用条件 |
| --- | --- |
| Three.js | 本地分发的库保留上游 [MIT 许可证及版权声明](node_modules/three/LICENSE)。 |
| 地图数据 | © OpenStreetMap contributors。建筑轮廓、道路、门点等 OSM 数据及其派生数据库依 ODbL 1.0 分发。详见[数据范围和来源](GEOGRAPHY.md)及 [OSM 署名要求](https://www.openstreetmap.org/copyright)。 |
| 本地照片与立面贴图 | 原作者和许可因图片而异。复用时按[主照片索引](client/src/campus/data/references.js)、[补充照片索引](client/src/campus/data/additional-views.js)和[贴图加工说明](GEOGRAPHY.md)保留原作链接、作者、许可与修改说明。新主楼与博物馆的衍生贴图分别沿用 CC BY-SA 3.0 与 4.0。 |
| 屋顶题字与校徽 | `client/public/art/main-roof-name.png` 从 rainoo 的东门照片取字并重新排列，沿用 CC BY 2.0。`client/public/art/foyer-seal.png` 来源于北航官网，标识权利归相应权利人，项目 MIT 许可不涵盖该图。详见[资料说明](GEOGRAPHY.md)。 |
| 在线实景与参考网站 | [教学区实景索引](client/src/campus/data/teaching-photos.js)指向发布方照片；720 云全景使用原站播放器。HiBUAA 用作游览体验参考。这些原站资源的再分发取决于各自授权。 |

## 提交新照片或资料

只作校对时，可以直接提供公开原始链接、拍摄年份、站位和朝向。上传自己拍摄的照片供项目分发时，请写明原作者或署名方式、拍摄时间和具体许可（例如 CC BY 4.0）。使用他人素材请同时附原始授权依据。可识别的人脸、车牌或个人信息请先裁掉或打码。

准备合并的素材如有裁切、透视校正或取色，请在对应资料索引记录用途与改动。维护者只对自己或贡献者有权授权的部分授予许可。

### 绿园南北主路与中央圆坪（#53）

圆坪中心取自仓库 OpenStreetMap 面 1390933430，沿既有南北步道对齐。2026 年 12 月对照 [HiBUAA](https://hibuaa.com/) 的公开漫游画面，独立绘制常青树、石围边、环形铺地、座凳和路灯。未复制网站模型、贴图或代码。树种按雪松示意，尺度和配色为估算。根据现场反馈补两处小亭，暂置于南北两段支路口，采用四柱攒尖顶。位置、朝向及亭式均待照片核实。

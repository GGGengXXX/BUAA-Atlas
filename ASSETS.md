# 代码、地图与图片的许可

项目维护者以 [MIT](LICENSE) 开放其有权授权的原创程序、测试、文档及 `art-source/postcards.py` 绘制的原创地标明信片。复用不同来源的内容时，请保留各自的署名和许可。一个 JS 文件也可能同时包含原创逻辑和 OSM 坐标。

| 内容 | 来源与使用条件 |
| --- | --- |
| Three.js | 本地分发的库保留上游 [MIT 许可证及版权声明](node_modules/three/LICENSE)。 |
| 地图数据 | © OpenStreetMap contributors。建筑轮廓、道路、门点等 OSM 数据及其派生数据库依 ODbL 1.0 分发。详见[数据范围和来源](GEOGRAPHY.md)及 [OSM 署名要求](https://www.openstreetmap.org/copyright)。 |
| 实时气象与空气质量 | [Open-Meteo](https://open-meteo.com/)（Forecast API 与 Air Quality API，依据 CC BY 4.0 许可提供）。按学院路（海淀）与沙河（昌平）校区经纬度在浏览器端实时请求北京气象数据以驱动校园天气布景，无 API Key 且支持离线回退。 |
| 本地照片与立面贴图 | 原作者和许可因图片而异。复用时按[主照片索引](client/src/campus/data/references.js)、[补充照片索引](client/src/campus/data/additional-views.js)和[贴图加工说明](GEOGRAPHY.md)保留原作链接、作者、许可与修改说明。新主楼与博物馆的衍生贴图分别沿用 CC BY-SA 3.0 与 4.0。 |
| 屋顶题字与校徽 | `client/public/art/main-roof-name.png` 从 rainoo 的东门照片取字并重新排列，沿用 CC BY 2.0。`client/public/art/foyer-seal.png` 来源于北航官网，标识权利归相应权利人，项目 MIT 许可不涵盖该图。详见[资料说明](GEOGRAPHY.md)。 |
| 在线实景与参考网站 | [教学区实景索引](client/src/campus/data/teaching-photos.js)指向发布方照片；720 云全景使用原站播放器。HiBUAA 用作游览体验参考。这些原站资源的再分发取决于各自授权。 |
| 逐栋建筑对照 | [对照来源及机位](client/src/campus/data/building-comparisons.js)记录北航《漫校园》、校方或摄影者原图。`art-source/campus-comparison/references/720yun-*.jpg` 是为本地校核保留的 4:3 全景取景，原作者 360教育在线，来源为[北航《漫校园》／720 云](https://www.720yun.com/vr/b9ejzgwnvv6)。其中游泳馆 `15110338` 由公开播放器的画面投影为固定视角。截图权利归原权利人，参考图目录仅供本地查阅，未打包进发布站点。顶视影像由 [Esri World Imagery](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer) 按固定范围在线提供。模型取景由 Atlas 生成。 |

学院路教学三号楼的建筑底模与图纸为 Atlas 原创建模，轮廓对位沿用 © OpenStreetMap contributors 的 ODbL 1.0 数据。北航考场图和修缮实拍用于核对室内布局与外观，原图由各发布方保有，交付文件仅含链接与重绘图。 [模型与资料来源](art-source/teaching-three/README.md) · [OpenStreetMap 署名与许可](https://www.openstreetmap.org/copyright)

## 提交新照片或资料

只作校对时，可以直接提供公开原始链接、拍摄年份、站位和朝向。上传自己拍摄的照片供项目分发时，请写明原作者或署名方式、拍摄时间和具体许可（例如 CC BY 4.0）。使用他人素材请同时附原始授权依据。可识别的人脸、车牌或个人信息请先裁掉或打码。

准备合并的素材如有裁切、透视校正或取色，请在对应资料索引记录用途与改动。维护者只对自己或贡献者有权授权的部分授予许可。

### 学生13公寓外观

[总务部新北区建设实录](https://zwb.buaa.edu.cn/info/1308/3500.htm)用于核对铝板、窗列和门洞，[HiBUAA](https://hibuaa.com/)用于核对整体比例。图片和模型权利归原作者，未取得再分发许可，仓库未收录这些素材。外观由代码绘制，门洞尺寸与分格为估算。

### 学生 13 公寓公共空间（#49）

依据贡献者提供的东厅照片和一至三层现场示意图建模。原图仅作参照，未随项目发布。航空墙采用原创民航线稿，公告和报修牌为示意。一至三层连通关系按图，尺寸、楼梯形状、西厅装饰及未确认的门位为估算。仅供虚拟漫游，不作现实通行或疏散指引。

东厅电梯按现场反馈设置在进门左手侧，梯门朝南，与寝室门朝向相反，双梯并列参照楼层图。门饰和候梯厅尺寸为估算，电梯和楼梯通达一至七层。四至七层暂用三层公共空间布局，待现场核对。

双梯的轿厢、门扇、楼显和运行时间为漫游示意。门外呼梯，开门后走入轿厢再选层，关门运行，到站开门。

### 绿园南北主路与中央圆坪（#53）

圆坪中心取自仓库 OpenStreetMap 面 1390933430，沿既有南北步道对齐。2026 年 12 月对照 [HiBUAA](https://hibuaa.com/) 的公开漫游画面，独立绘制常青树、石围边、环形铺地、座凳和路灯。未复制网站模型、贴图或代码。树种按雪松示意，尺度和配色为估算。

绿园南北花廊依据贡献者提供的正面、左侧、右侧实拍重绘。两处暂沿用相同的白柱木格栅和十字布局，位置、朝向和尺度为估算。未收录原照。

## 沙河校区

沙河源数据位于 [OSM 矢量底图](client/src/shahe/data/osm.json)，来自 OpenStreetMap contributors，适用 ODbL 1.0。北航校园图、720 云全景及北京建院的图纸与照片用于核对，新加的模型、材质和铺装由代码生成。发布包不分发上述参考图像。 [矢量来源与比例](GEOGRAPHY.md#沙河校区) · [公开资料和图像署名](art-source/shahe-references.md) · [沙河图书馆图纸与实拍署名](art-source/shahe-library-references.md)

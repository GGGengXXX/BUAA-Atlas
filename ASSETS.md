# 代码、地图与图片的许可

项目原有原创程序、测试、文档及 `art-source/postcards.py` 绘制的原创地标明信片保留 [MIT](LICENSE-MIT) 授权。本分支集成 Campus Open Suite 后的衍生版本须同时满足其非商用、强共享、反垄断许可，详见 [LICENSE](LICENSE)。复用不同来源的内容时，请保留各自的署名和许可。一个 JS 文件也可能同时包含原创逻辑和 OSM 坐标。

| 内容 | 来源与使用条件 |
| --- | --- |
| Three.js | 本地分发的库保留上游 [MIT 许可证及版权声明](node_modules/three/LICENSE)。 |
| 地图数据 | © OpenStreetMap contributors。建筑轮廓、道路、门点等 OSM 数据及其派生数据库依 ODbL 1.0 分发。详见[数据范围和来源](GEOGRAPHY.md)及 [OSM 署名要求](https://www.openstreetmap.org/copyright)。 |
| 实时气象与空气质量 | [Open-Meteo](https://open-meteo.com/)（Forecast API 与 Air Quality API，依据 CC BY 4.0 许可提供）。按学院路（海淀）与沙河（昌平）校区经纬度在浏览器端实时请求北京气象数据以驱动校园天气布景，无 API Key 且支持离线回退。 |
| 本地照片与立面贴图 | 原作者和许可因图片而异。复用时按[主照片索引](client/src/campus/data/references.js)、[补充照片索引](client/src/campus/data/additional-views.js)和[贴图加工说明](GEOGRAPHY.md)保留原作链接、作者、许可与修改说明。新主楼与博物馆的衍生贴图分别沿用 CC BY-SA 3.0 与 4.0。 |
| 屋顶题字与校徽 | `client/public/art/main-roof-name.png` 从 rainoo 的东门照片取字并重新排列，沿用 CC BY 2.0。`client/public/art/foyer-seal.png` 来源于北航官网，标识权利归相应权利人，项目 MIT 许可不涵盖该图。详见[资料说明](GEOGRAPHY.md)。 |
| 新主楼校车站与校车 | 任务所附 2024 年校车侧后照、2020 年车队正面照及站台草图用于造型与位置校对。车辆涂装和站牌由代码绘制，照片仅供校对，发布包中不含照片。北航校名与校徽标识权利归相应权利人。 |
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

### 十三公寓东厅电梯与折返梯

依据贡献者提供的候梯厅、楼梯和前室实拍，以几何和程序纹理重绘，未收录原照。候梯厅照片标有 2F，各层暂共用装修，楼层字和轿厢显示分别更新。梯段尺寸、前室门位和开启角度为估算，保留原有其他楼梯。仅供校园漫游。

### 公寓售货机

据贡献者实拍用几何和 Canvas 重绘友宝双柜，未收录原照。7、20、21 公寓暂无室内，机位按楼外面对入口的左手边估放。品牌文字仅作场景识别。饮料和价格为示例，背包仅保存在本机，不接入支付或人脸识别。

### 十三公寓下沉花园四角楼梯

依据贡献者提供的夜景照片和四角位置说明，以程序几何绘制石质中墙、折返梯段、圆弧平台和玻璃护栏。原照片未收录。四处位置、镜像朝向、踏步数和尺寸为估算，沿用现有庭院高差及东西大台阶。

### 绿园南北主路与中央圆坪（#53）

圆坪中心取自仓库 OpenStreetMap 面 1390933430，沿既有南北步道对齐。2026 年 12 月对照 [HiBUAA](https://hibuaa.com/) 的公开漫游画面，独立绘制常青树、石围边、环形铺地、座凳和路灯。未复制网站模型、贴图或代码。树种按雪松示意，尺度和配色为估算。

绿园南北花廊依据贡献者提供的正面、左侧、右侧实拍重绘。两处暂沿用相同的白柱木格栅和十字布局，位置、朝向和尺度为估算。未收录原照。

### 十三公寓茶水间与垃圾存放处

依据贡献者提供的入口、垃圾间和窗边饮水区照片，以几何和程序绘制的标识重建。沿短廊右转进入垃圾间，直行到茶水间。两翼七层暂共用布局，位置、尺寸、窗景和陈设为示意。未收录原照。

### 南区 20 公寓

模型由 20 公寓项目贡献。四人宿舍、公共洗漱间与淋浴间参考贡献者提供的室内照片，原照仅作建模参考。模型数据保留来源等级，尺寸和未核实陈设含建模估算。门贴与教材封面由代码绘制，官网预览图取自本项目模型。

南区 20 公寓独立使用 Three.js r187，保留上游 MIT 版权与许可声明；校园场景继续使用 r160。

## 沙河校区

沙河源数据位于 [OSM 矢量底图](client/src/shahe/data/osm.json)，来自 OpenStreetMap contributors，适用 ODbL 1.0。北航校园图、720 云全景及北京建院的图纸与照片用于核对，新加的模型、材质和铺装由代码生成。发布包不分发上述参考图像。 [矢量来源与比例](GEOGRAPHY.md#沙河校区) · [公开资料和图像署名](art-source/shahe-references.md) · [沙河图书馆图纸与实拍署名](art-source/shahe-library-references.md)
## Campus Open Suite 渲染与植被

`campus-foliage-shading.js` 是同一提交中 `campus-foliage-3to2.js` 的共享 GLSL 段提取版，适配了 Lambert/Phong、编译钩子组合和两个校区的积雪范围，沿用下述署名与许可。

本分支采用 Campus Open Suite 的水彩着色、深度描边、天空、建筑玻璃、程序化树木，以及 `campus-material-presets.js` 生成的水彩微像素和水面纹理。Copyright (c) 2026 Campus Open Suite 发起人及核心维护团队（Project Maintainers）。原始提交为 `68ea377268633a8cce947ec3493a2ea157588e74`，许可为非商用、强共享、反垄断 v1.1，完整条款见 [LICENSE](client/src/vendor/campus-open-suite/LICENSE)。改动包含 Three.js 导入适配、统一画质、现有天气接入、世界米制材质映射和实例分块属性支持，详见 [NOTICE](client/src/vendor/campus-open-suite/NOTICE.md)。[原仓库](https://github.com/chuqidai-dev/campus-open-suite)

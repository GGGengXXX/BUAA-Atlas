# 学院路校区地理数据说明

地图以东门—主楼—图书馆—绿园一带为教学主轴。绿园西侧接住宅区，体育场和体育馆在校园南路以南，新主楼位于体育馆以东。以校方的双语平面图核对建筑名称、运动区与校门。 [学院路校区平面图](https://global.buaa.edu.cn/en/text/Beihang-Map-2015__International-Division-marked.pdf) · [校方关于教学与生活双轴线的说明](https://zwb.buaa.edu.cn/info/1289/3243.htm)

## 数据与授权

[校园矢量数据](client/src/campus/data/geography.js) 使用 © OpenStreetMap contributors 的开放地理数据，地图数据库及其本地坐标、分类、轮廓派生数据以 ODbL 1.0 提供。可直接下载站点的 `geography.js` 获取本版本用于绘图的全部矢量数据。 [OpenStreetMap 版权与署名](https://www.openstreetmap.org/copyright) · [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/)

从 OSM 公共地图 API 提取学院路校区及邻近街区，再按学院路校区 multipolygon 的外环裁切道路、选取面中心位于校界内的建筑与场地。此范围覆盖主要教学、生活、运动区，未包含单独位于大运村的公寓群。道路线保留公共节点以支持寻路。 [原始地图请求](https://www.openstreetmap.org/api/0.6/map?bbox=116.3320,39.9750,116.3500,39.9878) · [校园边界关系 18849853](https://www.openstreetmap.org/relation/18849853)

本地坐标以 WGS84 北纬 39.9852°、东经 116.3346° 为原点，向东为 x 正向，向南为 y 正向。在校区尺度内，经纬度采用局部平面近似，每经度 85,397 米，每纬度 111,034 米。坐标保留到 0.1 米便于共享路网节点，原始众包测绘的精度因位置而异。

## 空间与模型细节

| 对象 | 地图依据 |
| --- | --- |
| 主楼群 | 主楼、主南、主北及主 M 各有独立平面，能保留校方所述的对称 U 型布局。主楼东侧的北京一号飞机与北京二号火箭取自 OSM 实际雕塑节点。[主楼群改造](https://zwb.buaa.edu.cn/info/1244/3982.htm) · [主楼东侧景观](https://news.buaa.edu.cn/info/1002/65490.htm) |
| 图书馆与求是广场 | 分别沿图书馆实际轮廓及广场四边形绘制。广场在图书馆南侧，钱学森雕像位于广场东侧。[图书馆轮廓](https://www.openstreetmap.org/way/88777864) · [求是广场](https://www.openstreetmap.org/way/578293935) |
| 绿园 | 公园范围与园内步道按 OSM 几何绘制。将分属两个 way 的岸线拼合为封闭水面。水塘标有季节性，图中表示其已记录岸线。[水塘轮廓](https://www.openstreetmap.org/relation/11949167) · [校方春景实拍](https://news.buaa.edu.cn/info/1007/48178.htm) |
| 航空航天博物馆与晨兴音乐厅 | 依据各自轮廓保留博物馆位于音乐厅西北方的关系。[博物馆](https://www.openstreetmap.org/way/190444425) · [音乐厅](https://www.openstreetmap.org/way/190444423) |
| 体育场与体育馆 | 体育场保留外侧田径跑道、内侧足球场及运动区内的各类球场面。体育馆位于田径场以东、游泳馆旁。校方有学院路体育场蓝色跑道的活动记录。[田径场关系](https://www.openstreetmap.org/relation/10180556) · [学院路运动会](https://xsc.buaa.edu.cn/info/1262/5692.htm) · [体育馆轮廓](https://www.openstreetmap.org/way/190426330) |
| 新主楼 | OSM 总外环、内庭、A–G 各座与中心会议楼分别保留。塔楼之间的裙房由总环减去各分栋得到；渲染面需挖除 holes。校方给出七座塔楼、十一层、六层裙房和 48 米檐高。A–G 按该檐高建模；裙房按六层估算为 24 米。[新主楼几何](https://www.openstreetmap.org/relation/7940925) · [校方介绍](https://mba.buaa.edu.cn/info/1071/2490.htm) |
| 东门 | 使用主楼正东一侧、学院路旁标名“东门”的门址节点。[东门节点](https://www.openstreetmap.org/node/6924289496) |

数据含 153 个独立建筑轮廓和 1 个连接裙房，共 154 个体量，另有 275 段道路、50 个地面几何、48 个有 OSM 点位的树木与 5 处雕塑。球场面有些覆盖整片运动区，数量不等于校内球场个数。楼高字段 `heightSource` 区分明确高度（`height`）、按层数换算（`levels`）、按类别估算（`estimated`）。有具体高度依据的体量 8 个，按层数换算的体量 10 个，其余 136 个为示意高度。屋顶形状只在有形状记录或校方说明时收录。立面细节、树冠样式与道路宽度中的估计值用于校园漫游。

十个站点提供本地坐标和 WGS84 经纬度。多数地标标记采用确保位于多边形内部的代表点。新主楼标记设在内院，东门使用门址节点。`approach` 为相邻通行道上的接近点，用于游戏到达判定。十处接近点均位于同一连通路网。校园开放时段、实时施工与入口管理不在数据内。

## 新主楼北立面及周边参照

七座塔楼的地面轮廓沿用 OSM。斜俯视进入前庭后淡出外围塔楼，保留建筑轮廓，便于找到楼梯和连桥。

新主楼北立面的 A、G 座之间有一座高位双层钢桁架连桥。从校园南路看过去，可以透过桥下看见内院。[裙房和连桥模型](client/src/campus/places/newmain/podium.js) 从裙房平面挖出这段通廊，切除七个塔楼与中央庭院，拆为八个无孔、互不重叠的面。施工记录给出的桁架投影为 56.7 × 32.4 米；OSM 所绘两塔可见外壁间距约 72 米。模型保留实际地图平面中的塔楼间距，并以约 32 米进深绘制含两端衔接段的整座连桥。采用约 37 米桁架标高和 48 米檐口表达其比例。 [校方工程说明](https://mba.buaa.edu.cn/info/1071/2490.htm) · [施工团队技术总结](https://max.book118.com/html/2018/0117/149248972.shtm) · [校方一层平面](https://yzb.buaa.edu.cn/kaochangjiaoshishiyi2019.pdf#page=10)

博物馆与图书馆的漫游接近点取自各自南立面门点到相邻开放道路的垂足，分别为本地坐标 (849.6, 557.5) 和 (686.3, 335.6)。[博物馆主门](https://www.openstreetmap.org/node/6813608235) · [图书馆门点](https://www.openstreetmap.org/node/12672763750) · [校方实景照片](https://ev.buaa.edu.cn/Impression_of_Beihang.htm)

[校外参照道路](client/src/campus/data/context-roads.js) 来自同一份 OSM 原始数据，包含学院路、知春路、北四环中路与西路、大运村路等九条周边道路的 34 段中心线，按本地坐标裁切至邻近区域。道路宽度取标记车道数的估计值，缺少标注时按道路等级绘制。

学院路校区有清晰影像断面的主路分别校准车行铺面和步行铺装。校方交通图用于识别道路和通行用途，宽度依据正射影像中垂直于道路中心线的断面估算。OSM 原始数据保留用于生成底图，校准值在运行时应用。 [道路断面和取值依据](art-source/campus-road-references.md)

## 立面及影像参照

校园地图菜单可打开 `comparison.html`。每个建筑体量都有固定外部机位、东南高位和与卫星图同范围的北上顶视机位。可辨认的建筑实拍和只提供局部的组团全景分别注明。原图和模型相机按建筑角点、入口方向和地图轮廓对齐，机位坐标、已知楼层及估计高度在线显示。[逐栋机位和影像](client/src/campus/data/building-comparisons.js) · [标高依据](client/src/campus/data/height-evidence.js)

新主楼以北航全景的楼顶、北门洞与二层平台校对暖灰石材、灰绿玻璃、百叶设备罩和裙房屋面花园。D 座按内院实拍保留中央高体量和两侧上部开口，北门高连桥底部的格梁按夜景比例建模。外部走路标高仍以原来的二层平面和楼梯估算为准。[新主楼图纸及实景索引](art-source/new-main-building-references.md)

新主楼主体最高十一层。校方通告确认 A–G 座二至六层相通，漫游把五层公共走廊沿东、南、西三翼接通。可从校园地图的「新主楼连廊」选楼层和楼座，或从二层平台通过五座桥步行进入。北侧 A/G 高位连桥属于十、十一层，学校招标资料在这两层记录了 H 区房号。走廊宽度、内墙位置和三至六层标高按公开平面和外轮廓估算。[校方通告](https://news.buaa.edu.cn/info/1010/52474.htm) · [二层平面](https://yzb.buaa.edu.cn/kaochangjiaoshishiyi2019.pdf#page=11) · [设计师项目论文](https://www.51wendang.com/doc/0e08992fb009758212c11b55) · [校方招标资料第 83 页](https://zbcg.buaa.edu.cn/__local/3/49/09/4C84690BE0DBC4BB6CCDB431A77_60666434_CFD7E.pdf?e=.pdf#page=83)

立面、屋面材质和局部体量参照校方照片、Wikimedia Commons 历史照片及在线卫星影像。示意细节包括图书馆上部体量、体育馆折面屋顶、西区住宅屋脊和树冠。卫星影像用于视觉核对，发布包内只分发开放地理数据、获许可的照片及自绘资产。 [北航校园照片](https://ev.buaa.edu.cn/Impression_of_Beihang.htm) · [Esri World Imagery](https://www.arcgis.com/home/item.html?id=10df2279f9684e4a9f6a7f08febac2a9)

主楼的部分窗格纹理来自 brianchenming 的实拍，依 CC BY 2.0 使用。新主楼的石材窗墙采用 Nmnm77 的 [D 座立面原照](https://commons.wikimedia.org/wiki/File:SuiteDNewMainBuildingBUAA.JPG) 局部，经透视校正与裁切，衍生贴图沿用 [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/)。博物馆正立面由 Shujianyang 的实拍透视校正并裁切，衍生贴图沿用 CC BY-SA 4.0。原作、拍摄日期、作者及许可链接见 [照片资料](client/src/campus/data/references.js)。三维窗格重复间距为建模近似。

## 步行视角与实景校对

入口视角选在主楼前广场东侧的南侧步道。大道采用两条石材步道、中央草带、成行悬铃木和 36 处投影灯。树高、铺装分块、树池细部及灯具按照片近似。主楼前立面增加檐口、顶层窗列、柱式、门匾和台阶石栏；图书馆南面增加分层窗墙，新主楼连桥可从庭院或北立面辨认。[主楼景观改造](https://zwb.buaa.edu.cn/info/1368/3986.htm) · [主楼群修缮](https://zwb.buaa.edu.cn/info/1244/3982.htm)

校园步行路网使用 OSM 共享道路节点。自动步行保留真实道路的连通关系，角色手动移动受校界、实体建筑和水面的约束。新主楼北侧高位连桥下方保留通行开口。小地图中的树冠、窗格和铺装不具备测绘精度。

求是广场的分格石材、老东门的黄色网格及体育区入口的红砖采用原创程序纹理和已有校园地图坐标。砖缝、标线间距和局部铺装范围为视觉估计。主楼东侧花岗岩布局依据校方景观工程照片核对。[主楼室外景观工程](https://zwb.buaa.edu.cn/info/1368/3986.htm)

本版在轮廓原始属性上叠加 9 栋建筑的[校方高度或层数](client/src/campus/data/height-evidence.js)。有米数时使用原值，仅有层数时以每层 3.3 米换算。四号楼按中央主体层数表达；校友之家采用原北配楼屋面资料。页面的还原说明按应用上述依据后的建筑数据计算数量。

实拍全景使用[北航招生网](https://zs.buaa.edu.cn/)提供的[学院路校区《漫校园》](https://www.720yun.com/vr/b9ejzgwnvv6?s=15110324)原站播放器，作者 360教育在线，来源 720云。八处独立入口覆盖东门、主楼、图书馆、绿园、新主楼、博物馆、体育馆、体育场。拍摄时段各异。在线播放器保留原作链接和署名，本项目不重新分发全景素材。

## 校园近景和室内

- 西看台采用 OSM 的独立轮廓，跑道中心、直道方向和弯道半径拟合内场边界。顶篷、座区、场线及各类球网结合[后勤场地资料](https://bhhq.buaa.edu.cn/info/1019/2778.htm)、[北航英文网的操场照片](https://ev.buaa.edu.cn/Impression_of_Beihang.htm)和顶视影像复核。座椅数、装备款式和屋面折角为近似。
- 绿园水面和步道遵循地图轮廓。柳树、荷花、休憩点和广场铺装依据照片近似布置。图书馆入口的题名石、深色弧形侧墙和银白色檐带参见[北航校友会照片](https://xyh.buaa.edu.cn/info/1194/3319.htm)。
- 三号楼采用四层、17.1 米的校方数据和浅米色仿石立面。[三号楼改造项目](https://zwb.buaa.edu.cn/info/1298/3244.htm)列有历史和完工照片。新北区公寓的窗带参考[新北区建设实录](https://zwb.buaa.edu.cn/info/1308/3500.htm)。逸夫科学馆砖红色外皮及玻璃采光顶依据[校方维修改造记录](https://zwb.buaa.edu.cn/info/1285/3657.htm)。普通住宅的阳台、窗帘与空调、楼前停车区与路灯属于代表性陈设，未取得逐户、逐件调查资料。
- 博物馆、晨兴音乐厅和两座航空纪念碑参照校方实拍、建筑轮廓与[主楼群室外景观建设记录](https://zwb.buaa.edu.cn/info/1368/3986.htm)。三座人物雕塑按照片与题名重建外形，面貌及小尺度尺寸为近似。东门校名石正面的图像取自 rainoo 的 CC BY 2.0 照片，原作、许可和修改已列于地图中东门的实景档案。
- 知行北楼沿用 OSM 建筑轮廓和门点。格栅间距、台阶和近景尺寸为视觉估计。[北航发布的知行楼影像](https://m.sohu.com/a/1040362363_434501/)
- 知行北楼一层学生服务大厅的两排服务台、自助区、前台和席位布局参照[北航学生中心指南](https://xszx.buaa.edu.cn/info/1173/2234.htm)的平面图与实拍。三维部分为原创建模。机位用于观察，家具尺寸按照片推定。


## 主楼群过街通道与学二食堂

校园北路、校园中路与主楼群连廊交叉的原始道路标记为 `tunnel=building_passage`。补入的廊下道路、校正后的新主楼庭院环路由 [main-passages.js](client/src/campus/places/main/main-passages.js) 统一供路面、位置图和寻路使用；两层体量分别用于上层窗廊和地面桥墩。拱券、桥墩间距和细部尺寸依据校方照片估算。[主楼群连廊实景](https://www.thepaper.cn/newsDetail_forward_34327133) · [四号楼改造](https://zwb.buaa.edu.cn/info/1538/5263.htm)。新主楼北部双层桁架的位置依据[北京市建设志第 73 页](https://zjw.beijing.gov.cn/bjjs/gcjs/sznj/zjcg/sz/10934391/2021020215490162055.pdf#page=73)修订为 37 米。

老主楼从东侧大堂后方的折返梯上二层。北连廊接三号楼西翼，南连廊按地图轮廓接入一号楼西翼。桥面在 Atlas 坐标中为 5.75 米，桥底为 4.85 米。三号楼二层沿用其室内模型的 4.42 米，两段完成面通过西翼门内的短梯衔接。连廊平面来自 OSM，接头位置、楼梯和平面隔间为未实测的建模推定。楼板、门洞和步行判定共用尺寸。 [北连廊轮廓](https://www.openstreetmap.org/way/1390953496) · [南连廊轮廓](https://www.openstreetmap.org/way/1390953493) · [主楼改造与大堂实景](https://zwb.buaa.edu.cn/info/1244/3982.htm) · [老主楼步行平面](client/src/campus/places/main/old-main-plan.ts)

老主楼中楼梯从二层续接三至六层，主北与主南的可走廊道延伸至五层。主 M 西门接地面，西楼梯连通一至四层，二至四层按地图交接处推定与主楼相通。层高沿用体量参考模型，楼梯和门位尚未实测。主321、主323、主M101、主M301、五层展厅与休闲区、六层会议室与报告厅的家具及装修按校方照片建模。现有东立面窗列与相应室内窗洞共用定位。 [考场示意图](https://yzb.buaa.edu.cn/kaochangjiaoshishiyi2019.pdf#page=3) · [高层平面与逐室来源](client/src/campus/places/main/old-main-upper-plan.ts) · [主楼群实景参考](art-source/old-main-building-references.md)

航味星语建在东区食堂原建筑的一层西南角，店面、玻璃门窗、展柜、面包篮及吊顶均由本项目按实拍重建。窗格数、尺寸及陈列位置是近似值。食堂外围采用原始地图中的东、南、北门点位。[北航餐饮资料和内外景照片](https://www.buaa.edu.cn/info/1065/1756.htm) · [校方后勤改造记录](https://bhhq.buaa.edu.cn/info/1015/3350.htm) · [东区食堂地图](https://www.openstreetmap.org/way/190427995)。

## 生活区与教学楼的复核

- 学二食堂一层西南角设航味星语门面，使用独立展柜、面包陈列和四级台阶。合一楼的东侧物美与合一楼共用一栋建筑。南区学生 7 公寓使用现场照片中的弧形门楣和蓝色楼名。[北航餐饮指南](https://www.buaa.edu.cn/info/1065/1756.htm) · [北航商业服务指南](https://www.buaa.edu.cn/info/1065/1759.htm)
- 新北区地面与地下一层共用部分平面坐标。模型按 OSM 楼梯和步行线建模两部大台阶、环廊与草坪汀步。下沉庭院、玻璃栏杆与照明参照落成影像。地下深度约 3.85 米为模型估计。库迪北区店在东南角，天猫超市在西南侧。[北航建设实录](https://zwb.buaa.edu.cn/info/1308/3500.htm) · [校方咖啡厅目录](https://www.buaa.edu.cn/info/1065/1758.htm)
- 海棠园的店面按独立建筑轮廓、朝西的门点与艺文雅苑照片建模。建筑为两层，现名库迪咖啡海棠店。室内陈列参考历史照片，招牌结合现行店名重绘。四号楼采用 H 形轮廓、中间四层和两翼三层，南立面参照改造后的入口照片。[艺文雅苑](https://news.buaa.edu.cn/info/1002/18854.htm) · [四号楼工程资料](https://zwb.buaa.edu.cn/info/1538/5263.htm)
- 89 个具名建筑轮廓上共定位到 132 个 OSM 入口节点。普通建筑优先使用门点的外法线选取可站立的机位。普通门窗的尺寸、材质以及未标注的建筑高度仍为估算。[OpenStreetMap 数据许可](https://www.openstreetmap.org/copyright)

5 公寓北门沿用地图入口点位。北门上半层进入一楼，双侧宿舍沿横向走廊布置。进门后连续两次右转到电梯，电梯通往 1–7 层。各宿舍左右各两组上床下桌，中央过道通阳台。室内布局按口述建模，房间数量、编号和尺寸为示意。门边保留售货机。

学五物美由南侧偏东的公共出入口下半层进入。OSM 将店铺轮廓 1368385731 标注为 `level=-1`。模型将店铺地面设为街面下约 1.55 米，顶板设为街面上约 1.55 米，具体尺寸为估算。南侧公共出入口为节点 12673023142，楼梯 1390875755 接东西向通道 1390875754。商业街以航味星语斜对面的楼梯为入口，下楼左转后，首先遇到右侧打印店和左侧洗衣房，其后依次是右侧手机维修、左侧花店，右侧文具日用、左侧零食店。走廊末尾右转上楼至东南出口，左侧门洞通往学五物美。航味星语一侧楼梯的位置、各店铺开间及陈设均为示意。 [北航商业服务指南](https://www.buaa.edu.cn/info/1065/1759.htm)

物美入口的独立门头、墙脚百叶和铺装分界参照 HiBUAA 的公开场景。踏步扶手、店铺道具和宿舍软装采用本项目的程序化几何，位置及尺寸为估算。 [HiBUAA 学院路场景](https://hibuaa.com/)

### 有据可查的近景与楼层

- 新北南楼的十三楼纪念门斗在地下一层。旧砖、原门灯和金色字匾参照学校的改造记录。另一处负一层公共空间是自助洗衣房。通过下沉广场南侧接入二者，走廊长度、房间开间和机器数量为示意。[十三楼重建记录](https://m.thepaper.cn/newsDetail_forward_2567683) · [北航生活服务指南](https://m.thepaper.cn/newsDetail_forward_11473737)
- 新主楼北侧三段有上行标记的楼梯与一层会议中心、二层广场按学院路校区考场图对齐。平台模型标高 5.25 米，踏步尺寸与彩绘按公开照片估计，踢面图案参照特定年份。[北航新主楼楼层图](https://yzb.buaa.edu.cn/kaochangjiaoshishiyi2019.pdf#page=11) · [大台阶实拍](https://rse.buaa.edu.cn/info/1122/4084.htm)
- 十五片篮球场使用同一外围。北口、西侧三个连通口与东侧锁闭铁门按 OSM 节点定位，深绿色菱形网、中腰横杆与门扇按校方实拍绘制。网高、柱距、门洞宽度为照片估算。[校方球场实拍](https://news.buaa.edu.cn/info/1004/57418.htm) · [OSM 场地](https://www.openstreetmap.org/way/190426948)
- TD 体能锻炼走廊的南北门点相距约 183 米。十项器械以北航公布的参观次序为准；水池、器材室使用地图轮廓，其余器械位置由区段长度和照片推定。[校方图解](https://www.thepaper.cn/newsDetail_forward_9650942) · [OSM 走廊](https://www.openstreetmap.org/way/265008351)
- 老主楼东立面和大堂依据修缮后照片复建。屋顶汉字从本项目已署名的 rainoo 校门照片中提取并重新排列，沿用 CC BY 2.0。大堂地坪校徽使用北航官网标识。东门中轴铺装、校风石与旗台参照景观设计团队的项目记录。[主楼修缮](https://zwb.buaa.edu.cn/info/1244/3982.htm) · [官网校徽来源](https://www.buaa.edu.cn/images/logo.png) · [中轴景观](https://www.yuanyebei.com/bbs/forum.php?mod=viewthread&tid=20898)

- 一号楼和二号楼各自使用地图轮廓，北门柱间可以穿行。一号楼门廊的红椽、斗拱与奠基石，以及二号楼的水平檐口和南面长窗，参考学校发布的修缮前后照片。[一号楼、二号楼实景](https://www.thepaper.cn/newsDetail_forward_34327133)
- 三号楼的楼高采用校方公布的 17.1 米。四号楼南立面采用直线檐口、中部四层与侧翼三层，前方另建低门廊。门窗开间和台阶高度按各自竣工照估算。[三号楼项目](https://zwb.buaa.edu.cn/info/1298/3244.htm) · [三号楼实景](https://zwb.buaa.edu.cn/info/1098/2683.htm) · [四号楼实景](https://zwb.buaa.edu.cn/info/1538/5263.htm)
- 五号楼按四层工字形主体和两层通高南门廊建模。第一馆为五层矩形楼。窗间板、顶层窗列、庭院木座和玻璃栏板均参考组团竣工照。金属板和玻璃的颜色、栏杆间距及绿化设施的位置按照片估算。[五号楼与第一馆竣工图集](https://zwb.buaa.edu.cn/info/1289/3243.htm) · [项目资料](https://zwb.buaa.edu.cn/info/1248/3242.htm)
- 室内对位资料记录了教学一至四号楼、图书馆、体育馆和游泳馆的入口基准、可见墙洞和已核对的标高来源。两座博物馆的门槛及门框随专属几何登记。[教学楼入口](art-source/teaching-entrance-references.md) · [图书馆南立面](art-source/library-south-references.md) · [体育馆和游泳馆](art-source/sports-frontage-references.md) · [博物馆与逸夫科学馆](client/src/campus/places/museum-access.js)

## 沙河校区

沙河使用独立的米制平面，WGS84 原点为北纬 40.1574742°、东经 116.2571719°，向东为 x 正向，向南为 z 正向。每度纬度 111,034 米，每度经度 85,203 米。2026 年 12 月 5 日从 OpenStreetMap 公共 API 取样，按 way 353022942 导出校园边界内的建筑、道路、区域和标注点。原始快照可通过 `art-source/import-shahe-osm.py` 重新提取，OSM 数据授权为 ODbL 1.0。 [OSM API 原始范围](https://api.openstreetmap.org/api/0.6/map?bbox=116.2552,40.1467,116.272,40.1576) · [校区边界](https://www.openstreetmap.org/way/353022942) · [OSM 版权](https://www.openstreetmap.org/copyright)

[沙河底图](client/src/shahe/data/osm.json)有 48 条建筑轮廓、161 段道路（含外围路段）和 37 条地面区域。结合校方 2026 年导览图与工程资料补齐西区科研楼、学生 10/11 公寓、八号楼、沙河唯实等缺失体量，并按校方用途将原标作场地的游泳馆与室内跑廊建成建筑。五至七号楼按 2026 年主体封顶后的体量和围挡呈现，施工临时交通调整未接入漫游。举例状态、拍摄年份和项目高度原文见[沙河校区重建参考](art-source/shahe-references.md)。 [校方 2026 年迎新交通图](https://news.buaa.edu.cn/info/1010/69629.htm) · [五至七号楼建设计划](https://zwb.buaa.edu.cn/info/1508/5133.htm) · [封顶实景](https://news.buaa.edu.cn/info/1002/68625.htm) · [围挡平面图](https://news.buaa.edu.cn/info/1010/70461.htm)

沙河五段主路的车行面和两侧铺装依据正射影像断面校准。车行面在校车站台附近按路缘收束。 [沙河道路断面与取值](art-source/campus-road-references.md#沙河校区) · [图书馆一层建模依据](art-source/shahe-library-references.md)

天空之镜保留两池、横向穿行道、圆台和北端水景构件。主楼 A/B 座依据 60 米的一期工程资料，二期已标注的高层体量依据 54 米标高。沙河图书馆最高约 32 米，直径 25.2 米的穹顶位于六层屋面庭园内。六层地上和两层地下在同一个漫游场景里，三扇外门通向首层，楼梯连接各层。首层、二层、六层以公开平面为基准，楼板标高按剖面估读。地下一、二层与三至五层结合馆方导览、房号及实拍推定局部分隔。 [主楼工程介绍](https://zwb.buaa.edu.cn/info/1252/3987.htm) · [水景设计](https://www.fx361.com/page/2021/0126/7514120.shtml) · [图书馆竣工](https://zwb.buaa.edu.cn/info/1190/5175.htm) · [图书馆楼层资料](art-source/shahe-library-references.md)

东区运动场按已标注内场方向绘制赭色跑道和西看台，东区球场、南湖、蓝园、西边花园及航空航天博物馆室外草坪可步行到达。室外展机为依据公开展陈资料制作的代表性外形。路径根据校界、实体楼体、水面、施工地块和主要围栏计算。图书馆室内路径还核对楼板开洞、家具和楼梯高度。南湖与天空之镜的公共路线采用连续地面。 [北航《漫校园》原站](https://720yun.com/vr/b9ejzgwnvv6) · [校方博物馆室外展区](https://news.buaa.edu.cn/info/1004/65397.htm)

沙河校车站位于教三东侧、教学区与东区球场之间道路的东侧。站点根据截图红点和 OSM 站台节点 6924452127 对位，地图图标落在候车站台的临街边缘。棚架的斜撑、玻璃背板、灯箱比例和黄漆路缘参考用户提供的照片及手册第 8 页图表 7。候车棚尺寸为照片估算，灯箱图案为原创绘制。 [OSM 站台](https://www.openstreetmap.org/node/6924452127) · [北航乘车点公告](https://news.buaa.edu.cn/info/1010/45103.htm) · [北航沙河校区留学生手册](https://global.buaa.edu.cn/__local/3/AC/4B/92F9D99881224EB99D3029CC236_9947A252_2EFC54.pdf?e=.pdf#page=8)

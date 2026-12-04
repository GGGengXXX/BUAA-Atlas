# 学院路校区地理数据说明

地图以东门—主楼—图书馆—绿园一带为教学主轴。绿园西侧接住宅区，体育场和体育馆在校园南路以南，新主楼位于体育馆以东。以校方的双语平面图核对建筑名称、运动区与校门。 [学院路校区平面图](https://global.buaa.edu.cn/en/text/Beihang-Map-2015__International-Division-marked.pdf) · [校方关于教学与生活双轴线的说明](https://zwb.buaa.edu.cn/info/1289/3243.htm)

## 数据与授权

[校园矢量数据](dist/geography.js) 使用 © OpenStreetMap contributors 的开放地理数据，地图数据库及其本地坐标、分类、轮廓派生数据以 ODbL 1.0 提供。可直接下载站点的 `geography.js` 获取本版本用于绘图的全部矢量数据。 [OpenStreetMap 版权与署名](https://www.openstreetmap.org/copyright) · [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/)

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

新主楼北立面的 A、G 座之间有一座高位双层钢桁架连桥。从校园南路看过去，可以透过桥下看见内院。[裙房和连桥模型](dist/podium.js) 从裙房平面挖出这段通廊，切除七个塔楼与中央庭院，拆为八个无孔、互不重叠的面。施工记录给出的桁架投影为 56.7 × 32.4 米；OSM 所绘两塔可见外壁间距约 72 米。模型保留实际地图平面中的塔楼间距，并以约 32 米进深绘制含两端衔接段的整座连桥。采用约 40 米桥底和 48 米檐口表达其比例，桥底数值属于建模估计。 [校方工程说明](https://mba.buaa.edu.cn/info/1071/2490.htm) · [施工团队技术总结](https://max.book118.com/html/2018/0117/149248972.shtm) · [校方一层平面](https://yzb.buaa.edu.cn/kaochangjiaoshishiyi2019.pdf#page=10)

博物馆与图书馆的漫游接近点取自各自南立面门点到相邻开放道路的垂足，分别为本地坐标 (849.6, 557.5) 和 (686.3, 335.6)。[博物馆主门](https://www.openstreetmap.org/node/6813608235) · [图书馆门点](https://www.openstreetmap.org/node/12672763750) · [校方实景照片](https://ev.buaa.edu.cn/Impression_of_Beihang.htm)

[校外参照道路](dist/context-roads.js) 来自同一份 OSM 原始数据，包含学院路、知春路、北四环中路与西路、大运村路等九条周边道路的 34 段中心线，按本地坐标裁切至邻近区域。道路宽度取标记车道数的估计值，缺少标注时按道路等级绘制。


## 立面及影像参照

立面、屋面材质和局部体量参照校方照片、Wikimedia Commons 历史照片及在线卫星影像。示意细节包括图书馆上部体量、体育馆折面屋顶、西区住宅屋脊和树冠。卫星影像用于视觉核对，发布包内只分发开放地理数据、获许可的照片及自绘资产。 [北航校园照片](https://ev.buaa.edu.cn/Impression_of_Beihang.htm) · [Esri World Imagery](https://www.arcgis.com/home/item.html?id=10df2279f9684e4a9f6a7f08febac2a9)

主楼的部分窗格纹理来自 brianchenming 的实拍，依 CC BY 2.0 使用。新主楼的石材窗墙采用 Nmnm77 的 [D 座立面原照](https://commons.wikimedia.org/wiki/File:SuiteDNewMainBuildingBUAA.JPG) 局部，经透视校正与裁切，衍生贴图沿用 [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/)。博物馆正立面由 Shujianyang 的实拍透视校正并裁切，衍生贴图沿用 CC BY-SA 4.0。原作、拍摄日期、作者及许可链接见 [照片资料](dist/references.js)。三维窗格重复间距为建模近似。

## 步行视角与实景校对

入口视角选在主楼前广场东侧的南侧步道。大道采用两条石材步道、中央草带、成行悬铃木和 36 处投影灯。树高、铺装分块、树池细部及灯具按照片近似。主楼前立面增加檐口、顶层窗列、柱式、门匾和台阶石栏；图书馆南面增加分层窗墙，新主楼连桥可从庭院或北立面辨认。[主楼景观改造](https://zwb.buaa.edu.cn/info/1368/3986.htm) · [主楼群修缮](https://zwb.buaa.edu.cn/info/1244/3982.htm)

校园步行路网使用 OSM 共享道路节点。自动步行保留真实道路的连通关系，角色手动移动受校界、实体建筑和水面的约束。新主楼北侧高位连桥下方保留通行开口。小地图中的树冠、窗格和铺装不具备测绘精度。

本版在轮廓原始属性上叠加 9 栋建筑的[校方高度或层数](dist/height-evidence.js)。有米数时使用原值，仅有层数时以每层 3.3 米换算。四号楼按中央主体层数表达；校友之家采用原北配楼屋面资料。页面的还原说明按应用上述依据后的建筑数据计算数量。

实拍全景使用[北航招生网](https://zs.buaa.edu.cn/)提供的[学院路校区《漫校园》](https://www.720yun.com/vr/b9ejzgwnvv6?s=15110324)原站播放器，作者 360教育在线，来源 720云。八处独立入口覆盖东门、主楼、图书馆、绿园、新主楼、博物馆、体育馆、体育场。拍摄时段各异。在线播放器保留原作链接和署名，本项目不重新分发全景素材。

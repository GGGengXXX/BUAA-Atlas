# 北航沙河校区新图书馆室内重建资料

核对日期为 2026 年 12 月 5 日。对象是天空之镜东侧、2025 年 10 月 24 日正式开馆的沙河新馆。建筑面积 48,455 平方米，其中地上六层共 31,985 平方米，地下两层共 16,470 平方米，建筑高度 32 米。2019 年竞赛公告中的规划面积为 44,206 平方米。资料以 2025 年开馆的新馆为准，另有 2022 年发布的教二旧馆楼层图及科研楼阅览室资料。 [总务部竣工验收](https://zwb.buaa.edu.cn/info/1190/5175.htm) · [北航开馆报道](https://news.buaa.edu.cn/info/1002/67153.htm) · [北京建院项目](https://www.archiposition.com/items/4cf8a85099) · [施工招标面积分项](https://ggzyfw.beijing.gov.cn/jyxxzbhxrgs/20240116/4298131.html) · [2019 竞赛公告](https://www.tenderstream.com/assets/tenders/2019/201910/1572254382_851_designcompetitionforshahecampuslibraryofbeihanguniversity.pdf)

## 可直接查看的建筑图

北京建院叶依谦工作室和建筑与工程咨询院供稿。有方原文「设计图纸」段公开了下列 1080 像素宽图。首层、二层和六层可以描摹墙线、开洞、公共流线和主要家具。两张剖面可以互相校核，图纸未展示完整的工程尺寸链。颜色、照片和图纸权利归设计方及摄影者，本资料索引链接原始发布。 [北京建院项目原文](https://www.archiposition.com/items/4cf8a85099)

| 图 | 从图上能核对的内容 |
| --- | --- |
| 总平面 | 北侧主楼、东侧园路、南侧广场和西侧天空之镜帮助定向。屋面圆穹顶、南北矩形庭院、外墙和广场台阶可配准到校园地图。 [总平面图](https://image.archiposition.com/2026/01/41769738728.jpg) |
| 首层 | 南北门厅及闸机、西侧檐廊与入口、中央圆厅和偏北的大阶梯、四组内核、东侧成列的房间与外侧井道。中央阶梯两侧各有较窄的步行梯，南门与中庭之间可见成组自助服务设施预留。 [首层平面图](https://image.archiposition.com/2026/01/101769738730.jpg) |
| 二层 | 圆形中庭开口、接到北侧平台的大阶梯、南北两处矩形庭院、中央共享阅览区、外围阅览室及东侧小房间。西侧阅览室两端的小楼梯与实拍导览可互证。 [二层平面图](https://image.archiposition.com/2026/01/91769738732.jpg) · [北航实拍导览](https://m.thepaper.cn/newsDetail_forward_32060626) |
| 六层 | 南北两端阅览空间及西侧连续带围合开放屋面。中部可见圆形穹顶、绕穹顶的露天步道及南北矩形庭院。西边庭旁和东侧仍有若干内部空间和楼梯。 [六层平面图](https://image.archiposition.com/2026/01/41769738735.jpg) · [屋面实拍](https://image.archiposition.com/2026/01/101769738725.jpg) |
| 两向剖面 | 西侧双层边庭、B2/B1 结构楼板、首层大阶梯、二至五层环廊、六层外围体量、中间低于屋面最高处的穹顶。长向剖面另外出现一处朝 B1 下行的宽梯。 [横向剖面](https://image.archiposition.com/2026/01/71769738738.jpg) · [长向剖面](https://image.archiposition.com/2026/01/31769738737.jpg) |
| 体量分析和分层轴测 | 区分圆形中庭、南北两个采光庭院和西侧纵向边庭。分层轴测 GIF 有三个不同切片，可观察主要内核、首层家具和台阶，以及较高楼层的书架、环廊、庭院和研讨区。轴测帧不带明确楼层编号。 [采光空间分析](https://image.archiposition.com/2026/01/11769738678.jpg) · [室内空间剖切 GIF](https://image.archiposition.com/2026/01/61769738696.gif) |

## 平面配准与标高估读

- 建筑长轴沿沙河校区的南北轴。西侧朝天空之镜，北临主楼 A 座一带，南朝教学区和南湖方向。南、北、西三路入口都在图纸和设计说明中出现。西侧有檐廊，首层玻璃房间线退入柱列内；西侧楼上的边庭沿幕墙成带，不能用一个贯通八层的大洞代替。 [设计方总图和说明](https://www.archiposition.com/items/4cf8a85099) · [OSM 新馆轮廓](https://www.openstreetmap.org/way/741602101)
- 以总平面图上的主体屋面矩形为基准，外接框约为 **69 × 101 米**。估读方法是用图中 158 像素宽的圆穹顶校准官方 25.2 米直径，再换算约 435 × 635 像素的外框。现有 Atlas 的外框约 70.6 × 104.1 米，后续宜优先用总平面与 OSM 外墙对应点配准，不应把两组数字当作同一组施工尺寸。 [总平面图](https://image.archiposition.com/2026/01/41769738728.jpg) · [穹顶尺寸](https://news.buaa.edu.cn/info/1002/63457.htm) · [现有 Atlas 坐标](../client/src/shahe/data/campus.ts)
- 总平面屋面圆心从西边计约 **57%**，从北边计约 **50%**。按现有 Atlas 校园局部外框换算，约为 `u=140.0、v=57.3` 米，是平面配准初值。二层图圆洞宽约为外框宽的 42%，按目前外框约为 **30 米**，图中环廊开口与上方 **25.2 米**穹顶分别是两个控制量。首层至少有一组约 16 米宽的中轴阶梯，并位于圆厅北侧。 [总平面图](https://image.archiposition.com/2026/01/41769738728.jpg) · [二层平面图](https://image.archiposition.com/2026/01/91769738732.jpg) · [首层平面图](https://image.archiposition.com/2026/01/101769738730.jpg) · [校方穹顶数据](https://news.buaa.edu.cn/info/1002/63457.htm)
- 屋面总图中南北两处矩形井口约 **16 × 10 米**，位于圆心轴线的两端。首层图西边外柱列到内侧房间墙线约 **10 米**，其中还含檐下过渡和若干门洞。两项均为截图比例估计，实际净宽与门框尺寸需放大原图或实测。 [总平面图](https://image.archiposition.com/2026/01/41769738728.jpg) · [首层平面图](https://image.archiposition.com/2026/01/101769738730.jpg) · [西檐廊实拍](https://image.archiposition.com/2026/01/11769738671.jpg)
- 下表以首层主要楼板上表面为 0，并以两张剖面中可见的 25.2 米跨径作比例。横向图约 10 像素/米，长向图约 7.8 像素/米，两处图上楼板高度差分别换算。数值保留到约 0.1 米方便放置初模，建议给单层标高保留约 ±0.3 米的图上读数误差。标高是图上估读，需施工图或现场复核后再作为精确楼梯数据。 [横向剖面](https://image.archiposition.com/2026/01/71769738738.jpg) · [长向剖面](https://image.archiposition.com/2026/01/31769738737.jpg) · [官方穹顶和建筑高度](https://news.buaa.edu.cn/info/1002/63457.htm)

| 部位 | 相对首层楼板的估读标高 |
| --- | --- |
| B2 / B1 | −9.5～−9.7 米 / −5.3～−5.5 米 |
| 1F / 2F | 0 米 / +5.8～+6.0 米 |
| 3F / 4F | +10.2～+10.4 米 / +14.6～+14.8 米 |
| 5F / 6F | +19.1～+19.3 米 / +23.5～+23.7 米 |
| 穹顶 | 图上拱缘约 +26.1～+26.4 米，冠部约 +28 米；校方记载钢穹顶提升到五层顶部 28.31 米的位置，起吊参考点定义依据施工资料 |
| 建筑最高处 | 外围屋面与女儿墙接近官方总高 +32 米；六层室外庭院地坪与最高处之间有明显高度差 |

剖面还提供一个建模检查点。首层中央阶梯和西侧边庭占用不同剖面位置；模型应把可走斜梯、阶梯座席、栏杆、挑空和下层通道分别画出来。上部环廊也应保留南北庭院的开洞，不能逐层铺成实心矩形板。 [阶梯阅览区实景](https://image.archiposition.com/2026/01/51769738686.jpg) · [北航阶梯通往二层的实拍导览](https://m.thepaper.cn/newsDetail_forward_32060626) · [两向剖面与轴测](https://www.archiposition.com/items/4cf8a85099)

## 按楼层对照建筑图与实际用途

图书馆官网「服务指南 → 馆藏分布 → 沙河校区图书馆馆藏分布」的 2025 年 12 月 24 日更新列出房号、方位和馆藏类别。该页下方还有教二旧馆楼层图，使用时核对标题与日期。 [北航图书馆馆藏分布](https://lib.buaa.edu.cn/engine2/general/more?t=D8E5A1B61BFD695F48B8B2F3BDB968E540A50586DC4EB39E5FFE77492EB61D83AE0AD77971CD432A36F87843C5A08D82)

| 层 | 可以定位的空间与路线 | 复原仍缺少的依据 |
| --- | --- | --- |
| B2 | 密集档案库与密集书库。校方馆藏分布列 B201／202／203／208／209／210 为密集书库 1／2／3／6／7／8，公开书目另能核实 B215 为密集书库 10，剖面可校地下外包络、层高和部分楼梯井。开馆实拍显示密集架和库区装修。 [开馆实拍一](https://q3.itc.cn/q_70/images03/20251025/f603854e5348433ca2af770aaf18c9c4.jpeg) · [开馆实拍二](https://q7.itc.cn/q_70/images03/20251025/09078c4e974449a8896c9b41f05f943a.jpeg) · [北航一周年](https://news.buaa.edu.cn/info/1004/70089.htm) · [B215 馆藏记录](https://space.lib.buaa.edu.cn/mspace/searchDetailLocal/m01abab3dc81f5a791241fd11905041eb) | 房间形状、密集架方向、周转走廊和库区门位。 |
| B1 | 艺术馆在地下一层中部，校方资料给出约 2,500 平方米。走访图片足以区分传统书画展、连廊与较暗的沉浸式数字展厅。艺术馆开馆活动另使用新馆第一报告厅，设计方亦公布了报告厅实拍。 [党委宣传部艺术馆资料](https://xcb.buaa.edu.cn/info/1021/3505.htm) · [北航艺术馆开馆记录](https://news.buaa.edu.cn/info/1002/67161.htm) · [展厅步行导览](https://m.thepaper.cn/newsDetail_forward_32060626) · [报告厅实拍](https://image.archiposition.com/2026/01/61769738718.jpg) | 两类展厅与报告厅的相对位置、墙线、出入口、首层至 B1 的完整入口关系。展陈是特定时间的现场状态。 |
| 1F | 三个外部入口、闸机、圆形中庭、中央阶梯和咨询服务。真实运营导览指出西侧有咖啡和阅学空间，咖啡吧台采购面积为 18.64 平方米。东侧有智慧大屏，室内有自助查询、借还及打印。可通过圆厅、两侧通道、阶梯侧楼梯和内核建立首层公共路线。 [首层图](https://image.archiposition.com/2026/01/101769738730.jpg) · [校方导览](https://m.thepaper.cn/newsDetail_forward_32060626) · [咖啡厅照片](https://image.archiposition.com/2026/01/01769738720.jpg) · [北航总务部咖啡厅公告](https://zwb.buaa.edu.cn/__local/D/05/EF/8501DD76F40BB6065A08B79A920_5C25469F_2059F.pdf#page=1) | 服务台、闸机、固定家具和玻璃隔断的竣工尺寸。图书馆开放路线与 24 小时阅学空间的门禁边界另核。 |
| 2F | 中央阶梯上来后可至北侧 208 特色馆藏阅览室，逆时针到西侧北航学者文库与综合阅览区，再到南侧 201 新书阅览室。西侧两端的步梯可去三层。中庭和成组的家具可用公开平面描摹。 [二层图](https://image.archiposition.com/2026/01/91769738732.jpg) · [学校实拍路线](https://m.thepaper.cn/newsDetail_forward_32060626) · [一周年校方说明](https://news.buaa.edu.cn/info/1004/70089.htm) | 特色馆藏建设项目于 2026 年 12 月 4 日公布中标结果，尚未核到改造交付后的平面或照片。 [招标公告](https://zbcg.buaa.edu.cn/info/1024/62815.htm) · [中标公告](https://zbcg.buaa.edu.cn/info/1043/63081.htm) |
| 3F | 中央环廊和北、南、西阅览区，东侧研讨室，东、南侧可参考静音舱配置。馆藏分布可定位南 301、北 314，中央东西两区为外文阅览，南北两侧设报刊阅览。西南电梯厅南侧有 3 组 24 格、1 组 36 格的寄存柜。校方导览有西区步梯、球灯和三个方向的阅览室实拍。 [北航导览](https://m.thepaper.cn/newsDetail_forward_32060626) · [西区馆藏记录](https://space.lib.buaa.edu.cn/mspace/searchDetailLocal/m44773f811c3732593f57288f57baf319) · [南 301 馆藏记录](https://space.lib.buaa.edu.cn/mspace/searchDetailLocal/m2343320cb6d861056f1962e49c830c57) · [北 314 馆藏记录](https://space.lib.buaa.edu.cn/mspace/searchDetailLocal/mb928e7da0667115eb3812fea198045f7) · [寄存柜点位实拍](https://www.sohu.com/a/995580777_121106842) | 逐间墙体、门号、实装书架组及盲区。 |
| 4F | 校方确认中央加南北西的共同布局。馆藏目录明确有南 401、北 412 和西阅览区。可先用剖面和二层核心筒控制环廊、楼板和纵向通道。 [北航导览](https://m.thepaper.cn/newsDetail_forward_32060626) · [南 401 馆藏记录](https://space.lib.buaa.edu.cn/mspace/searchDetailLocal/m245aea04f9a3377adcc9fd8c8ac46fa8) · [北 412 馆藏记录](https://space.lib.buaa.edu.cn/mspace/searchDetailLocal/mb6dfa60b5419342c5ca351c3c03e080c) · [西区馆藏记录](https://space.lib.buaa.edu.cn/mspace/searchDetailLocal/m2e0c26314e57361c049fd6ec6f25ef25) | 完整逐房平面和走廊转角的竣工资料。 |
| 5F | 中央环廊、南北西阅览区、东部研讨带。馆藏目录明确有南 501、北 512、西阅览区。此层为围绕五层通高中庭的最上层阅读环廊。 [北航导览](https://m.thepaper.cn/newsDetail_forward_32060626) · [南 501 馆藏记录](https://space.lib.buaa.edu.cn/mspace/searchDetailLocal/m17d69199fa2ef5d7b9b5441b328efde4) · [北 512 馆藏记录](https://space.lib.buaa.edu.cn/mspace/searchDetailLocal/m2951f46baf53865234b8810b0789ed0d) · [西区馆藏记录](https://space.lib.buaa.edu.cn/mspace/searchDetailLocal/m98bae896bee05201a633dfe7ea804771) | 各房间精确用途分配与 6F 室外庭园在实际运营中的出入口。 |
| 6F | 南 601、北 613 阅览区，西区有党建专区和 J 类图书。屋面中部有圆形穹顶、两处矩形庭院、平台步道和室外阅读空间。开馆图文另有六层南北航空航天专区和西侧专题展区照片。 [六层图](https://image.archiposition.com/2026/01/41769738735.jpg) · [官方一周年报道](https://news.buaa.edu.cn/info/1004/70089.htm) · [图书馆开馆图文](https://www.sohu.com/a/947371615_121106842) · [屋面实拍](https://image.archiposition.com/2026/01/101769738725.jpg) | 室外读者开门状态、栏杆门位置和局部设备体量的实际尺寸。 |

第四、五层可以先依据重复核心筒、楼板与中庭开洞建立连续空间。依据二层图复制完整房间会把实际用途和开洞位置误当成已知。对地下展厅和库区应分别使用已核对的体量、画面和楼层用途，房间相对位置还需更完整的平面。 [北京建院剖面与轴测](https://www.archiposition.com/items/4cf8a85099) · [北航逐层导览](https://m.thepaper.cn/newsDetail_forward_32060626)

## 实景索引与材料线索

- 《漫校园》在「沙河校区 → 图书馆」有「图书馆西侧入口」「一楼大厅」「图书馆2楼」、两个「阅览室」及南侧入口、外角等机位。可用于校验一层朝上视角、二层栏板、阅览室吊顶和西檐廊尺度。全景作品后来加入了新馆，校区分组的旧发布年份不能作为这些新馆画面的拍摄时间。 [北航《漫校园》原站](https://720yun.com/vr/b9ejzgwnvv6) · [校区全景索引](shahe-references.md#全景使用与证据边界)
- 北航 2025 年 11 月的走访最适合补动线和家具位置，含从首层步入二层和西区去三层的路线。入口闸机、十二级台阶式座位、二层阅览室的长桌与台灯、西侧边庭球灯、触屏检索位置、三层小展和 B1 艺术馆图可逐项比对。报告中的“十二级”描述的是座席，侧边步行楼梯应按照片和剖面单独处理。 [北航逐层照片与路线](https://m.thepaper.cn/newsDetail_forward_32060626)
- 团委 2025 年 10 月 29 日的 26 秒实拍短片提供入口檐廊、闸机、穹顶、阅览桌和中央台阶的移动视角。 [北航团委短片页面](https://youth.buaa.edu.cn/info/1366/2332.htm)
- 总务部竣工照片含俯视、南西外立面、中庭、阅览、研讨区和屋顶花园；2024 年穹顶提升过程可用来区分施工阶段的钢壳形状与竣工后玻璃分格。北京建院稿的陈向飞实拍另有中庭、边庭、庭院旁阅读区、报告厅和咖啡厅细节。 [竣工照片组](https://zwb.buaa.edu.cn/info/1190/5175.htm) · [穹顶提升](https://news.buaa.edu.cn/info/1002/63457.htm) · [设计方照片组](https://www.archiposition.com/items/4cf8a85099)
- 中庭的连续暖木竖条、透明栏板和浅灰金属吊顶可从不同角度核对。西侧以折面竖向石材遮阳，南面透光，围绕两个庭院的读者空间属于采光系统的一部分。复现隔断时应保留这些从走廊到下层及室外的视线。 [圆形共享中庭照片](https://image.archiposition.com/2026/01/71769738682.jpg) · [边庭阅览](https://image.archiposition.com/2026/01/81769738698.jpg) · [中庭阅览](https://image.archiposition.com/2026/01/81769738700.jpg) · [邻庭院阅览](https://image.archiposition.com/2026/01/51769738702.jpg)
- B1 可比较典藏书画厅的明亮展墙和数字艺术展的深色展区。照片里的画作、展台和数字设备可作为相应展期布置参照。 [数字艺术展开幕展讯](https://www.buaa.edu.cn/info/1076/5718.htm) · [交通学院现场照片](https://transportation.buaa.edu.cn/info/1135/4839.htm) · [雅昌现场照片及展品尺寸](https://news.buaa.edu.cn/info/1006/67189.htm)

## 采购与补图线索

- **家具和静音舱。** 2025 年中标分项报价列出 33 类家具。双人、四人、六人阅览桌的规格分别是 1.00 × 1.20 × 0.75 米、1.80 × 1.20 × 0.75 米、2.70 × 1.20 × 0.75 米，采购 84、206、147 张。该批次 16 台双人静音舱的最小规格为宽 1.50 米、深 2.00 米、高 2.30 米。具体安装位置以实景和导览为准。 [配套家具中标公告](https://zbcg.buaa.edu.cn/info/1043/59166.htm) · [分项报价附件](https://zbcg.buaa.edu.cn/_mediafile/zbcg_new/2025/07/22/1vodq5tehz.vsb)
- **开架书架和方中庭。** 中标附件列钢木、实木、铁皮和塔型书架规格，还单列二层方中庭的 2 节书架、4 节矮柜架。开馆导览进一步将这组家具定位到中庭南侧休闲区。 [书架中标公告](https://zbcg.buaa.edu.cn/info/1043/59167.htm) · [分项报价附件](https://zbcg.buaa.edu.cn/_mediafile/zbcg_new/2025/07/22/1dx0lmwei0.vsb) · [开馆导览](https://www.sohu.com/a/947371615_121106842)
- **地下密集架。** 2024 年中标公告给出手动密集书架、报纸架和档案架的型号和采购面积，含带门和敞开书架。采购面积可用于估计家具规模，逐库架位走向仍待核对。 [密集架中标公告](https://zbcg.buaa.edu.cn/info/1043/55666.htm) · [型号及面积表](https://zbcg.buaa.edu.cn/_mediafile/zbcg_new/2024/11/06/2rjfwjuawc.vsb)
- **自助设备及座位。** 自助服务设备采购包括 4 台自助借还书机、6 个移动还书箱、22 台自助查询机和 30 台呼叫终端。预约系统另有 42 台 10～12 英寸的空间管理一体机和 2,200 台至少 4 英寸的电子墨水屏。2026 年校方统计全馆有 30 个研讨间、37 个研讨舱和 8 个电话舱。 [自助服务设备采购原件](https://chinabidding-pro.oss-cn-beijing.aliyuncs.com/20250702/dd704bfebf1b4e9abae67023b535e626.pdf#page=3) · [预约系统中标公告](https://zbcg.buaa.edu.cn/info/1043/59135.htm) · [预约系统规格附件](https://zbcg.buaa.edu.cn/_mediafile/zbcg_new/2025/06/26/146clbvb21.vsb) · [一周年校方统计](https://news.buaa.edu.cn/info/1004/70089.htm)
- **施工图与 BIM。** 北京建院的中标范围明确有初设、施工图和 BIM，公开的是中标说明。施工、家具、书架、特色馆藏及自助设备招采信息可用于追溯版本和配置。在已检查的公告、嵌入附件和公开项目报道中，未核到可逐间描摹的 B2、B1、3F、4F、5F 全层图或可下载的竣工 BIM/CAD。馆方 2026 年新生服务手册宣传提到馆舍布局，公开转载未带可用的电子版入口。2023 年北航举办过该馆建筑师讲座，活动页面可核对设计团队和前期资料日期。 [设计中标原件](https://zbcg.buaa.edu.cn/__local/3/1D/B0/83BF06C24F883B9B85F0C050B54_73A8C7CB_22C35.pdf#page=1) · [施工资格预审](https://zbcg.buaa.edu.cn/__local/9/96/E0/DEF0E454A3D60DCC1F4B70D8EAA_7BF74CBF_2A9AE.pdf#page=1) · [馆方服务手册宣传](https://www.sohu.com/a/1068652327_121106842) · [建筑师讲座](https://news.buaa.edu.cn/info/1002/58192.htm)

## 与当前 Atlas 模型的对照

当前一层模型使用照片估计的外壳、通用圆形层板、示意家具和三个可走入口。图纸核对后，优先校准中庭圆心、首层西檐廊、南北庭院、主阶梯所在的北侧、固定核心筒和真实楼板标高。编码时应让墙体、门洞、楼梯、挑空护栏、各层碰撞和路线读取同一份平面几何。后续缺图部分在地图和资料中保留推定标注，方便取得实际楼层图时更新。 [Atlas 平面](../client/src/shahe/library-plan.ts) · [现有模型](../client/src/shahe/library.ts) · [北京建院图纸](https://www.archiposition.com/items/4cf8a85099)

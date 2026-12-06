# 两校区道路尺度参考

## 取样方法

1. 用仓库的 [学院路 OSM 路网](../client/src/campus/data/geography.js) 定位直线段。在各取样点作与道路局部切线垂直的剖面，结合前后约 30 米内的清晰路缘判断连续路幅。路口展宽、临时停车和建筑入口广场单独辨认。 [OpenStreetMap 数据许可](https://www.openstreetmap.org/copyright)
2. 使用 Esri World Imagery 顶视影像。以 ArcGIS Export 返回的实际 EPSG:3857 `extent` 将像素转回经纬度，再换算为校区米制坐标。导出约 0.31–0.33 米/像素。Esri 的 Vantor 元数据列出的学院路影像拍摄日期为 2026-01-11，源影像分辨率约 0.50 米/像素，绝对定位精度约 8.47 米，以下估计取同一画面内的边到边相对距离，OSM 轴线偏移不单独作为移动路网的依据。 [ArcGIS Export 参数](https://developers.arcgis.com/rest/services-reference/enterprise/export-map/) · [学院路影像](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox=12950314.95%2C4862431.09%2C12951729.31%2C4863778.73&bboxSR=3857&imageSR=3857&size=3500%2C3330&format=jpg&f=image) · [学院路元数据](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/9/query?f=pjson&geometry=116.34316%2C39.979973&geometryType=esriGeometryPoint&inSR=4326&outFields=*&returnGeometry=false)
3. 表中车行铺面指连续主路面。可辨铺装总宽包含同一横断面的路侧步行带、硬路肩或浅色铺装，排除垂直停车位、树池及建筑广场。标出的区间已考虑 0.5–1 米左右的边缘判读差异。没有清晰边界的道路暂缺可靠宽度。北航公开资料可核对道路名称及交通用途，尚无公开横断面实测图。 [北航校内交通通告](https://news.buaa.edu.cn/info/1010/69629.htm) · [北航校园交通管理规定](https://bwc.buaa.edu.cn/info/1009/1554.htm) · [校方学院路地图](https://sem.buaa.edu.cn/__local/3/A5/28/A90B92FDF26266101A86BBA35C8_34756DB1_238318.pdf#page=9)

## 学院路校区

| 路段和 OSM Way | 取样点 `(x, z)` 米 | 车行铺面 | 可辨铺装总宽 | 影像观察 |
| --- | --- | --- | --- | --- |
| [校园南路西中段 88777868](https://www.openstreetmap.org/way/88777868) | `(544, 587.4)` | 约 10–11 米 | 约 12–14 米 | 运动场侧浅色铺装边沿可辨，树影影响另一侧个别位置。 |
| [校园南路体育场段 1413416410](https://www.openstreetmap.org/way/1413416410) | `(731, 580.4)` | 约 10–11 米 | 约 14–16 米 | 连续车行面与浅色侧缘可分。南侧垂直车位另计。 |
| [校园东路北段 42943243](https://www.openstreetmap.org/way/42943243) | `(599.8, 130)` | 约 9–10 米 | 约 13–14 米 | 硬铺装在车行带两侧分布不对称。 |
| [校园西路中段 42943244](https://www.openstreetmap.org/way/42943244) | `(299.5, 482)` | 约 9–11 米 | 边界受停车影响 | 浅色纵向车行带连续，横向停车位紧贴一侧。仓库原 9.5 米在可辨范围内。 |

南路西端、新主楼北门洞和南路东门一带有长投影或门区扩宽。北路四处横断面、中路五处横断面及科技园路三处横断面的车行边缘有较连续的遮挡。历史影像补见科技园路 `(806, 752)` 附近的纵向绿化分隔和另一侧独立铺装，北路教学区与新主楼北侧仍有较大遮挡。北航通知将体育馆东入口至逸夫楼路口的科技园路西侧划为临时大巴停靠段。新主楼北门洞与体育馆前场全景用于核对车行铺面、台阶和广场的相对位置。 [Wayback 2022-12-14](https://www.arcgis.com/home/item.html?id=0c361a688a5a453487021132c878e870) · [Wayback 2023-12-07](https://www.arcgis.com/home/item.html?id=5e37478f84c8469bac8b96526b1a7612) · [Wayback 2021-12-21](https://www.arcgis.com/home/item.html?id=534b917ee7c7472aa416f4b2f8b24f80) · [北航临时交通组织](https://news.buaa.edu.cn/info/1010/69629.htm) · [新主楼北门洞实景](https://www.720yun.com/vr/b9ejzgwnvv6?s=15110312) · [体育馆前场实景](https://www.720yun.com/vr/b9ejzgwnvv6?s=15110338)

模型采用校园南路西中段和体育场段车行铺面 10.5 米、校园东路北段 9.5 米。南路西中段的两侧铺装合计取 3.5 米，其余两段取 4 米，沿 OSM 轴线布置。

## 沙河校区

影像拍摄于 2026-01-12，源影像分辨率约 0.34 米/像素。 [沙河影像元数据](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/9/query?f=pjson&geometry=116.26644%2C40.153259&geometryType=esriGeometryPoint&inSR=4326&outFields=*&returnGeometry=false)

| 路段和 OSM Way | 取样点 `(x, z)` 米 | 车行铺面 | 可辨铺装总宽 | 影像观察 |
| --- | --- | --- | --- | --- |
| [图书馆东侧南北路 791195279](https://www.openstreetmap.org/way/791195279) | `(789.7, 468)`、`(804.6, 514)` | 约 8–9 米 | 约 14–16 米 | 直段可分出车行带与两侧边带。第二处靠近交叉口，采样在斑马线以外。 [正射影像](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox=12942655.01%2C4887986.71%2C12942826.11%2C4888296.27&bboxSR=3857&imageSR=3857&size=393%2C708&format=jpg&f=image) |
| [湖区南侧东西主路 992727793](https://www.openstreetmap.org/way/992727793) | `(406, 701.8)`、`(605, 627.9)` | 约 10–11 米 | 约 14–16 米 | 同一连续主路两处取样结果相近。 [正射影像](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox=12942162.14%2C4887613.72%2C12942824.54%2C4888086.57&bboxSR=3857&imageSR=3857&size=1521%2C1082&format=jpg&f=image) |
| [东区东西横路 992742376](https://www.openstreetmap.org/way/992742376) | `(894, 519.6)` | 约 10–12 米 | 约 13–15 米 | 可见大巴、斑马线和两侧路缘。仅一处清晰样本。 [正射影像](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox=12942300.63%2C4887605.09%2C12942914.69%2C4888368.54&bboxSR=3857&imageSR=3857&size=1410%2C1746&format=jpg&f=image) |
| [东南区南北主路 992742374](https://www.openstreetmap.org/way/992742374) | `(856.7, 677)`、`(890.6, 788)` | 约 9–10 米 | 约 12–14 米 | 北、南两处均可辨认路侧浅色带。 [正射影像](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox=12942689.55%2C4887573.88%2C12942910.29%2C4888022.13&bboxSR=3857&imageSR=3857&size=507%2C1025&format=jpg&f=image) |
| [东南区北端接路 992742375](https://www.openstreetmap.org/way/992742375) | `(826.2, 578)` | 边界不清 | 约 13–15 米 | 交叉口邻近段铺装可见，车行带和侧带颜色接近。 [正射影像](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox=12942655.01%2C4887986.71%2C12942826.11%2C4888296.27&bboxSR=3857&imageSR=3857&size=393%2C708&format=jpg&f=image) |
| [图书馆东南侧支路 446085861](https://www.openstreetmap.org/way/446085861) | `(783.2, 616)`、`(809.7, 698)` | 约 4.5–6 米 | 边带不清 | 两处都为较窄支路，仓库原 4.5 米在可辨范围内。 [北侧正射影像](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox=12942655.01%2C4887986.71%2C12942826.11%2C4888296.27&bboxSR=3857&imageSR=3857&size=393%2C708&format=jpg&f=image) · [南侧正射影像](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox=12942689.55%2C4887573.88%2C12942910.29%2C4888022.13&bboxSR=3857&imageSR=3857&size=507%2C1025&format=jpg&f=image) |

北航将图书馆东侧道路划作临时大巴停靠区，沙河校内交通标线采购也列有道路中心线、边缘线和机非分道线。公开采购清单的相关米数为施工总长度。 [北航临时交通组织](https://news.buaa.edu.cn/info/1010/69629.htm) · [沙河校区交通标线采购](https://zbcg.buaa.edu.cn/info/1049/2516.htm)

模型采用图书馆东侧南北路 9 米、湖区南侧东西主路 10 米、东区东西横路 11 米、东南区南北主路 9 米。东南区北端接路沿用车行铺面 7.5 米，两侧铺装合计 6.5 米。站台前的两段车行铺面均收在站台路缘外。

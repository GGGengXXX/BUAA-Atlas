import { stops, buildings, roads, areas, projection } from "./geography.js";
import { references } from "./references.js";
import { startMap } from "./map.js";

const icons = {
  campus:
    '<path d="M2 20h20M3 18h18M4 18V9h5v9m6 0V9h5v9M9 18V6l3-3 3 3v12M7 11v1m0 2v1m10-4v1m0 2v1M11 9h2m-2 3h2m-2 6v-3h2v3"/>',
  map: '<path d="m2 5 6-2 8 3 6-2v15l-6 2-8-3-6 2zM8 3v15m8-12v15"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.3 9a2.8 2.8 0 0 1 5.5.4c0 2.2-2.8 2.2-2.8 4.5m0 3h.01"/>',
  cube: '<path d="m12 2 9 5v10l-9 5-9-5V7zM3 7l9 5 9-5m-9 5v10"/>',
  plus: '<path d="M5 12h14m-7-7v14"/>',
  minus: '<path d="M5 12h14"/>',
  fit: '<path d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6"/>',
  layers: '<path d="m12 3 10 5-10 5L2 8zM3 12l9 5 9-5M3 16l9 5 9-5"/>',
  mouse: '<rect x="6" y="2" width="12" height="20" rx="6"/><path d="M12 5v4"/>',
  rotate: '<path d="M4 10a8 8 0 1 1 1.3 7M4 5v5h5"/>',
  pin: '<path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0Z"/><circle cx="12" cy="10" r="2.3"/>',
  target:
    '<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2"/><path d="M12 1v4m0 14v4M1 12h4m14 0h4"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 10v6m0-9h.01"/>',
  camera: '<path d="M3 7h4l2-3h6l2 3h4v13H3z"/><circle cx="12" cy="13" r="4"/>',
  route:
    '<circle cx="6" cy="6" r="2.3"/><circle cx="18" cy="18" r="2.3"/><path d="M8 6h6a3 3 0 0 1 0 6h-4a3 3 0 0 0 0 6h5"/>',
};
function icon(k) {
  return (
    '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">' +
    icons[k] +
    "</svg>"
  );
}
document
  .querySelectorAll("[data-i]")
  .forEach((el) => (el.outerHTML = icon(el.dataset.i)));
const $ = (s) => document.querySelector(s),
  content = $("#panel-content"),
  dialog = $("#modal");
const notes = {
  main: [
    "历史建筑",
    "从学院路东门向西望，主楼正对林荫大道。主南、主北与主楼围合成教学楼群，继续向西就是图书馆与绿园。",
  ],
  library: [
    "教学科研",
    "图书馆坐落在老教学区与绿园之间，南面临求是广场。站在广场上，可以对照历史照片辨认馆舍与钱学森像的位置。",
  ],
  garden: [
    "校园景观",
    "东西教学轴线延伸至绿园，与南北生活轴线相交。园内的水塘、步道与成片绿地，是从教学区走向生活区的过渡。",
  ],
  square: [
    "校园广场",
    "求是广场紧邻图书馆南侧。打开平面视图，可以看清广场边界、馆舍南立面与四周道路的关系。",
  ],
  museum: [
    "航空航天",
    "博物馆位于主楼群南侧，与晨兴音乐厅相邻。把地图转到南侧，可以辨认长条形馆舍与拱形入口。",
  ],
  hall: [
    "文化场馆",
    "晨兴音乐厅位于航空航天博物馆东南侧。两座场馆彼此相邻，向南便是新主楼所在的教学区域。",
  ],
  stadium: [
    "运动场地",
    "蓝色田径跑道环绕足球场，周边分布着球场和看台。从运动区向东，可以依次找到体育馆与新主楼。",
  ],
  newmain: [
    "教学科研",
    "七座十一层塔楼由六层裙房连接，围出中央庭院。校方记录的建筑檐高为 48 米，模型保留各座与中庭的边界。",
  ],
  gym: [
    "运动场馆",
    "体育馆在田径场以东、新主楼以西。这里曾是北京奥运会的比赛场馆，档案照片记录了 2008 年的场馆外观。",
  ],
  gate: [
    "校园入口",
    "东门位于学院路一侧，与教学主楼隔着一条林荫大道相望。由东门向西，是辨认学院路校区教学轴线的起点。",
  ],
};
const types = {
  main: "主楼群",
  library: "教学建筑",
  housing: "生活建筑",
  academic: "教学及配套",
  modern: "新主楼建筑群",
  museum: "博物馆",
  gym: "运动建筑",
  hall: "文化建筑",
  utility: "附属建筑",
};
const schoolMap =
  "https://global.buaa.edu.cn/en/text/Beihang-Map-2015__International-Division-marked.pdf";
const axis = "https://zwb.buaa.edu.cn/info/1289/3243.htm",
  mainGroup = "https://zwb.buaa.edu.cn/info/1244/3982.htm",
  newmain = "https://mba.buaa.edu.cn/info/1071/2490.htm";
const esc = (s) =>
  String(s).replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const link = (url, label) =>
  '<a target="_blank" rel="noopener noreferrer" href="' +
  esc(url) +
  '">' +
  esc(label) +
  "</a>";
const campusPhotos = "https://ev.buaa.edu.cn/Impression_of_Beihang.htm";
const documents = {
  main: [mainGroup, "校方资料 · 主楼群修缮后的外观"],
  library: [campusPhotos, "校方实景 · 学院路图书馆"],
  newmain: [newmain, "校方资料 · 新主楼塔楼和连桥"],
  museum: [campusPhotos, "校方实景 · 博物馆南立面"],
  garden: [
    "https://news.buaa.edu.cn/info/1007/48178.htm",
    "校方实景 · 绿园春景",
  ],
};
const earth = (lat, lon) =>
  "https://earth.google.com/web/search/" +
  Number(lat).toFixed(6) +
  "," +
  Number(lon).toFixed(6);
const osm = "https://www.openstreetmap.org/copyright";
let selected = "main",
  explorer,
  toastTimer;
function notify(t) {
  const n = $("#toast");
  n.textContent = t;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (n.textContent = ""), 2800);
}
function openModal(en, title, html) {
  $("#modal-en").textContent = en;
  $("#modal-title").textContent = title;
  $("#modal-content").innerHTML = html;
  if (!dialog.open) dialog.showModal();
}
dialog.querySelector(".close").onclick = () => dialog.close();
dialog.addEventListener("click", (e) => {
  if (e.target === dialog) {
    const r = dialog.getBoundingClientRect();
    if (
      e.clientX < r.left ||
      e.clientX > r.right ||
      e.clientY < r.top ||
      e.clientY > r.bottom
    )
      dialog.close();
  }
});
function nearest(x, y, omit) {
  return stops
    .filter((s) => s.id !== omit)
    .map((s) => ({ s, d: Math.hypot(s.x - x, s.y - y) }))
    .sort((a, b) => a.d - b.d)
    .slice(0, 2);
}
function neighbors(x, y, omit) {
  return (
    '<h4 class="section-label">' +
    icon("route") +
    '附近地标</h4><div class="near">' +
    nearest(x, y, omit)
      .map(
        ({ s, d }) =>
          '<button data-near="' +
          s.id +
          '">' +
          icon("pin") +
          esc(s.name) +
          "<small>约 " +
          Math.round(d) +
          " m</small></button>",
      )
      .join("") +
    "</div>"
  );
}
function bindNeighbors() {
  content
    .querySelectorAll("[data-near]")
    .forEach((b) => (b.onclick = () => choose(b.dataset.near, true)));
}
function evidence(s) {
  const ref = references[s.id];
  let photo = ref.photo
    ? '<img class="modal-photo" src="' +
      ref.photo +
      '" alt="' +
      esc(ref.title) +
      '"><p>' +
      esc(ref.title) +
      "，" +
      esc(ref.date.slice(0, 4)) +
      " 年。摄影：" +
      esc(ref.credit) +
      "。" +
      link(ref.licenseUrl, ref.license) +
      "。" +
      esc(ref.modifications) +
      (["main", "museum", "newmain"].includes(s.id)
        ? "；模型还使用按立面透视校正裁切的照片局部，沿用原作许可。"
        : "。") +
      "</p>"
    : "";
  openModal(
    "VISUAL REFERENCES",
    s.name + " · 实景对照",
    '<div class="copy">' +
      photo +
      '<ul class="refs"><li>' +
      link(ref.url, ref.photo ? "查看照片原件与拍摄资料" : ref.title) +
      "</li>" +
      (documents[s.id] ? "<li>" + link(...documents[s.id]) + "</li>" : "") +
      "<li>" +
      link(earth(s.lat, s.lon), "在 Google Earth 查看此坐标的影像") +
      "</li><li>" +
      link(
        "https://livingatlas.arcgis.com/wayback/#mapCenter=" +
          s.lon +
          "," +
          s.lat +
          "&mapZoom=18",
        "在 Esri Wayback 对照历年卫星影像",
      ) +
      "</li><li>" +
      link(schoolMap, "对照北航官方校园平面图（2015）") +
      "</li></ul><p>参考点采用 WGS84 经纬度 " +
      s.lat.toFixed(6) +
      "° N，" +
      s.lon.toFixed(6) +
      "° E。历史照片保留拍摄年代的建筑与植被状态。</p></div>",
  );
}
function choose(id, focus = false) {
  const s = stops.find((q) => q.id === id);
  if (!s) return;
  selected = id;
  const ref = references[id],
    i = stops.indexOf(s) + 1,
    b = buildings.find((q) => q.id === s.buildingId),
    a = notes[id];
  let height =
    id === "newmain"
      ? "48 m · 校方檐高"
      : b
        ? Number(b.height.toFixed(1)) +
          " m · " +
          ({
            estimated: "模型估算",
            height: "有高度资料",
            levels: "按层数换算",
          }[b.heightSource] || "模型估算")
        : null;
  const art = "./art/" + (id === "newmain" ? "new-main" : id) + ".png";
  content.innerHTML =
    '<figure class="photo"><img src="' +
    (ref.photo || art) +
    '" alt="' +
    esc(ref.photo ? ref.title : s.name + "地标示意图") +
    '"><figcaption>' +
    (ref.photo ? ref.date.slice(0, 4) + " 年实景" : "地标示意图") +
    "</figcaption></figure>" +
    '<div class="item-meta"><span class="tag">' +
    a[0] +
    '</span><span class="count">' +
    String(i).padStart(2, "0") +
    " / " +
    String(stops.length).padStart(2, "0") +
    '</span></div><h3 class="landmark-name">' +
    esc(s.name) +
    '</h3><p class="desc">' +
    a[1] +
    "</p>" +
    '<div class="action-row"><button class="action" id="focus">' +
    icon("target") +
    '定位地标</button><button class="secondary" id="ref">' +
    icon("camera") +
    "实景对照</button></div>" +
    '<h4 class="section-label">' +
    icon("layers") +
    '地图资料</h4><dl class="facts"><div><dt>轮廓来源</dt><dd>' +
    (id === "gate" ? "OSM 门址节点" : "OpenStreetMap") +
    "</dd></div>" +
    (height ? "<div><dt>主体高度</dt><dd>" + height + "</dd></div>" : "") +
    "<div><dt>经纬度</dt><dd>" +
    s.lon.toFixed(5) +
    "° E<br>" +
    s.lat.toFixed(5) +
    "° N</dd></div></dl>" +
    neighbors(s.x, s.y, id) +
    (ref.photo
      ? '<small class="photo-credit">摄影 ' +
        esc(ref.credit) +
        " · " +
        link(ref.licenseUrl, ref.license) +
        " · " +
        link(ref.url, "原作") +
        "</small>"
      : "");
  $("#focus").onclick = () => {
    explorer.select(id, true);
    bringMap();
  };
  $("#ref").onclick = () => evidence(s);
  bindNeighbors();
  explorer?.select(id, focus);
  if (focus) bringMap();
  $("#panel").scrollTop = 0;
}
function bringMap() {
  if (innerWidth <= 700)
    document
      .querySelector(".map-area")
      .scrollIntoView({ block: "start", behavior: "instant" });
}
function inspect(b) {
  explorer.selectBuilding(b);
  const pts = b.points,
    x = pts.reduce((a, p) => a + p[0], 0) / pts.length,
    y = pts.reduce((a, p) => a + p[1], 0) / pts.length,
    lat = projection.originLat - y / projection.metersPerDegreeLat,
    lon = projection.originLon + x / projection.metersPerDegreeLon;
  const heightText = {
    height: "有明确高度资料",
    levels: "由层数换算",
    estimated: "按建筑类别估算",
  }[b.heightSource];
  content.innerHTML =
    '<div class="item-meta"><span class="tag">' +
    (types[b.kind] || "校园建筑") +
    '</span></div><h3 class="landmark-name">' +
    esc(b.name || "校园建筑") +
    '</h3><p class="desc">该建筑按 OpenStreetMap 轮廓绘制。可切换平面视图查看它与道路和周边地标的位置。</p><dl class="facts"><div><dt>模型高度</dt><dd>' +
    Number(b.height.toFixed(1)) +
    " m</dd></div><div><dt>高度依据</dt><dd>" +
    heightText +
    '</dd></div></dl><div class="action-row" style="margin-top:16px"><button id="focus" class="action">' +
    icon("target") +
    '定位建筑</button><a target="_blank" rel="noopener" class="secondary" href="' +
    earth(lat, lon) +
    '">影像对照</a></div>' +
    neighbors(x, y, null);
  $("#focus").onclick = () => {
    explorer.focus(x, y);
    bringMap();
  };
  bindNeighbors();
  $("#panel").scrollTop = 0;
}
function catalog() {
  openModal(
    "LANDMARK INDEX",
    "地标索引",
    '<input class="search" type="search" placeholder="搜索地标或类别" aria-label="搜索地标或类别"><div id="rows"></div>',
  );
  const input = dialog.querySelector("input");
  function list() {
    const q = input.value.trim(),
      matched = stops.filter((s) =>
        (
          s.name +
          notes[s.id][0] +
          (s.id === "main" ? "老主楼 教学主楼" : "")
        ).includes(q),
      );
    $("#rows").innerHTML = matched.length
      ? matched
          .map(
            (s) =>
              '<button class="list-row" data-id="' +
              s.id +
              '">' +
              icon("pin") +
              esc(s.name) +
              "<small>" +
              notes[s.id][0] +
              "</small></button>",
          )
          .join("")
      : '<p class="empty">没有匹配的地标，试试“图书馆”或“运动”。</p>';
    $("#rows")
      .querySelectorAll("button")
      .forEach(
        (b) =>
          (b.onclick = () => {
            dialog.close();
            choose(b.dataset.id, true);
          }),
      );
  }
  input.oninput = list;
  list();
  if (innerWidth > 700) input.focus();
}
$("#catalog").onclick = catalog;
$("#map-tab").onclick = () => {
  bringMap();
  $("#map").focus({ preventScroll: true });
};
$("#prev").onclick = () =>
  choose(
    stops[
      (stops.findIndex((s) => s.id === selected) - 1 + stops.length) %
        stops.length
    ].id,
    true,
  );
$("#next").onclick = () =>
  choose(
    stops[(stops.findIndex((s) => s.id === selected) + 1) % stops.length].id,
    true,
  );
$("#layers").onclick = () => {
  const m = $("#layer-menu");
  m.hidden = !m.hidden;
  $("#layers").setAttribute("aria-expanded", String(!m.hidden));
};
$("#help").onclick = () =>
  openModal(
    "MAP CONTROLS",
    "使用指南",
    '<div class="copy"><h3>找到一栋楼</h3><p>点地图上的名称或建筑屋顶即可查看档案。也可以打开“地标索引”，搜索地点后直接定位。</p><h3>观察校园</h3><p>拖动平移，滚轮或双指捏合缩放。按住鼠标右键拖动可旋转和调整俯仰。触屏可用右下角的旋转按钮。点指北针朝向正北。</p><h3>核对位置与外观</h3><p>切换“平面”可对照建筑轮廓，点“实景对照”可查看地标照片、学校平面图和 Google Earth 影像。全览按钮可随时找回整个校区。</p><h3>键盘操作</h3><p>焦点在地图上时，方向键平移，Q / E 旋转，+ / − 缩放。Tab 选择控件，Enter 确认，Esc 关闭弹窗。</p></div>',
  );
$("#credits").onclick = () =>
  openModal(
    "DATA & SOURCES",
    "地图来源与还原说明",
    '<div class="copy"><h3>校区范围与平面</h3><p>本图覆盖学院路校区主校区，包含 ' +
      buildings.length +
      " 个建筑体量、" +
      roads.length +
      " 段道路及 " +
      areas.length +
      " 个场地。独立的大运村公寓群位于本图范围之外。</p><p>" +
      link(osm, "© OpenStreetMap contributors") +
      " · " +
      link("https://opendatacommons.org/licenses/odbl/1-0/", "ODbL 1.0") +
      ' · <a href="./geography.js" download>校园矢量数据</a> · <a href="./context-roads.js" download>周边路网</a> · <a href="./podium.js" download>连桥体量</a></p><h3>体量与外观</h3><p>8 个体量有明确高度，10 个按层数换算，136 个按类别估算。窗格、屋顶、展品、跑道线及补绘树冠为参考示意。立面与历史照片可逐点对照。</p><ul class="refs"><li>' +
      link(schoolMap, "北航国际合作部 · 学院路校区平面图（2015）") +
      "</li><li>" +
      link(axis, "北航总务部 · 教学轴线与历史教学区") +
      "</li><li>" +
      link(mainGroup, "北航总务部 · 主楼群") +
      "</li><li>" +
      link(newmain, "北航 · 新主楼结构与高度") +
      "</li></ul><h3>实景资料</h3><p>7 张历史实拍来自 Wikimedia Commons。各地标的“实景对照”列有拍摄年份、作者、原作和许可。其余 3 处以示意图配校方实景报道。</p><h3>参考项目</h3><p>" +
      link("https://hibuaa.com/", "HiBUAA 学院路像素校园") +
      "</p></div>",
  );
const skins = {};
await Promise.all(
  Object.entries({
    main: "main-window",
    modern: "newmain-window",
    museumFront: "museum-front",
  }).map(async ([key, file]) => {
    const img = new Image();
    img.src = "./photos/" + file + ".jpg";
    try {
      await img.decode();
      skins[key] = img;
    } catch {
      /* The vector facade remains available if an optional texture is unavailable. */
    }
  }),
);
choose("main");
explorer = startMap({
  skins,
  select: choose,
  inspect,
  notify,
  status: (t) => ($("#state").textContent = t + " · 学院路校区"),
});
explorer.select("main");

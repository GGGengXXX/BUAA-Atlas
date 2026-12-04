import { tdCourse, tdCourseRoads } from "./td-course.js";
import { campusWalkingRoads as roads } from "./main-passages.js";
import { travelMap } from "./travel-map.js";
import { buildingView } from "./building-entry.js";
import { neighborhoodViews, closeViews } from "./neighborhoods.js";
import { setupReality, hasStation } from "./reality.js";
import { attachPhotoComparison } from "./teaching-photos.js";
import { heightEvidence } from "./height-evidence.js";
import { stops, buildings, areas, projection } from "./geography.js";
import { references } from "./references.js";
import { startMap } from "./map.js";

// Use published heights first, then the model scaled to the documented storeys.
for (const b of buildings) {
  const source = heightEvidence[b.id];
  if (!source) continue;
  if (source.meters != null) {
    b.height = source.meters;
    b.heightSource = "height";
  } else if (b.heightSource !== "height") {
    b.height = source.modelHeight ?? Number((source.levels * 3.3).toFixed(1));
    b.heightSource = "levels";
  }
  b.levels = source.levels;
}
const heightCounts = Object.fromEntries(
  ["height", "levels", "estimated"].map((k) => [
    k,
    buildings.filter((b) => b.heightSource === k).length,
  ]),
);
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
    "白色石拱桥在荷塘西南角，沿环湖步道跨过小水口。沿环湖步道可到桥头，也可在地标索引搜索「东岸望桥」看桥洞和两侧石栏。",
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
  reality,
  toastTimer;
function notify(t) {
  const n = $("#toast");
  n.textContent = t;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (n.textContent = ""), 2800);
}
function openModal(en, title, html) {
  if (disposeRoom) {
    disposeRoom();
    disposeRoom = null;
  }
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
        ? "；模型还使用透视校正的立面局部。各贴图的作者与许可见还原说明。"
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
  extraSelected = null;
  if (focus && explorer && document.body.dataset.surface === "map")
    history.replaceState(null, "", "#walk=" + encodeURIComponent(id));
  if (document.body.dataset.surface === "real" && !hasStation(id))
    surface("map");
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
    (hasStation(id)
      ? '<button id="jump-real" class="secondary reality-compare">进入此地实拍全景</button>'
      : "") +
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
  const startHere = document.createElement("button");
  startHere.className = "secondary reality-compare";
  startHere.textContent = "从这里开始步行";
  startHere.onclick = () => {
    surface("map");
    explorer?.walkTo(id);
    bringMap();
  };
  content.querySelector(".action-row").after(startHere);
  if ($("#jump-real")) $("#jump-real").onclick = () => showReal(id, true);
  bindNeighbors();
  explorer?.select(id, focus && document.body.dataset.surface === "map");
  if (document.body.dataset.surface === "real") reality?.select(id);
  if (focus) bringMap();
  $("#panel").scrollTop = 0;
}
function bringMap() {
  if (innerWidth <= 700)
    document
      .querySelector(
        document.body.dataset.surface === "real" ? "#reality" : ".map-area",
      )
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
    levels: heightEvidence[b.id]?.modelHeight
      ? "依楼层与实景比例估算"
      : "由层数换算",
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
  const source = heightEvidence[b.id];
  if (source) {
    const row = document.createElement("p");
    row.className = "photo-credit";
    row.innerHTML = link(source.url, source.title);
    content.append(row);
  }
  const viewpoint = neighborhoodViews.find((s) => s.id === b.id);
  if (viewpoint) {
    const enter = document.createElement("button");
    enter.className = "secondary reality-compare";
    enter.textContent = "到楼前看看";
    enter.onclick = () => openPlace(b.id);
    content.querySelector(".action-row").after(enter);
  }
  if (b.id === "265006591") {
    const enter = document.createElement("button");
    enter.className = "action reality-compare";
    enter.id = "enter-service-hall";
    enter.textContent = "参观学生服务大厅";
    enter.onclick = openServiceHall;
    content.querySelector(".action-row").after(enter);
  }
  $("#focus").onclick = () => {
    if (explorer.mode === "walk") explorer.setMode("model");
    explorer.focus(x, y);
    bringMap();
  };
  bindNeighbors();
  $("#panel").scrollTop = 0;
}
let disposeRoom = null;
const serviceGuide =
  "https://xszx.buaa.edu.cn/__local/F/1D/09/879231FA994664C1FD25A153658_AF0C1D08_3A9A1E.pdf";
async function openServiceHall() {
  history.replaceState(null, "", "#walk=265006591&inside=1");
  dialog.classList.add("room-dialog");
  openModal(
    "STUDENT SERVICE HALL",
    "知行北楼一层 · 学生服务大厅",
    '<div id="hall-interior"></div><p class="photo-credit">空间及陈设按校方导览图与照片重建。' +
      link(serviceGuide, "查看学生服务大厅指南") +
      "</p>",
  );
  const container = $("#hall-interior");
  try {
    const { mountServiceHall } = await import("./service-hall.js");
    if (dialog.open && container.isConnected)
      disposeRoom = mountServiceHall(container);
  } catch {
    if (container.isConnected)
      container.innerHTML =
        "<p>此设备未能打开三维室内。" +
        link(serviceGuide, "查看校方实景与平面图") +
        "</p>";
  }
}
dialog.addEventListener("close", () => {
  if (dialog.open) return;
  disposeRoom?.();
  disposeRoom = null;
  if (
    dialog.classList.contains("room-dialog") &&
    location.hash.includes("inside=1")
  )
    history.replaceState(null, "", "#walk=265006591");
  dialog.classList.remove("room-dialog", "travel-dialog");
});
const byBuilding = new Map(buildings.map((b) => [b.id, b]));
const byExtra = new Map(neighborhoodViews.map((v) => [v.id, v]));
let extraSelected = null;
function openPlace(id, arrived = false) {
  if (stops.some((s) => s.id === id)) {
    choose(id, !arrived);
    if (arrived)
      history.replaceState(null, "", "#walk=" + encodeURIComponent(id));
    return;
  }
  const building = byBuilding.get(id),
    view = byExtra.get(id) || (building && buildingView(building));
  if (!view) return;
  extraSelected = id;
  history.replaceState(null, "", "#walk=" + encodeURIComponent(id));
  surface("map");
  if (building && !view.detail) inspect(building);
  else {
    content.innerHTML =
      '<div class="item-meta"><span class="tag">' +
      esc(view.category) +
      '</span></div><h3 class="landmark-name">' +
      esc(view.name) +
      '</h3><p class="desc">' +
      esc(view.detail || "") +
      "</p>" +
      (view.source
        ? '<p class="photo-credit">' +
          link(view.source, "查阅原始资料") +
          "</p>"
        : "");
    $("#panel").scrollTop = 0;
  }
  if (!arrived) explorer.walkTo(id, view);
  if (explorer.mode !== "walk") explorer.focus(view.point[0], view.point[1]);
  bringMap();
}
function indexGroup(name) {
  if (/超市|物美/.test(name)) return "生活";
  if (/咖啡/.test(name)) return "休闲";
  if (/食堂|合一楼|美食|小吃|餐厅|烘焙|航味星语/.test(name)) return "餐饮";
  if (/超市|咖啡|物美|Coffee|医院/.test(name)) return "生活";
  if (/公寓|住宅/.test(name)) return "住宿";
  if (/服务大厅|知行|行政/.test(name)) return "办事";
  if (/雕像|纪念碑|博物馆|校史馆|逸夫科学/.test(name)) return "校史";
  if (/球|体育|运动|泳|田径|TD|体能锻炼/.test(name)) return "运动";
  if (/楼|馆|教学|主北|主南|主M/.test(name)) return "教学";
  return "校园";
}
function catalog() {
  dialog.classList.add("travel-dialog");
  openModal(
    "CAMPUS INDEX",
    "地标索引",
    '<input class="search" type="search" placeholder="搜索楼名、食堂、雕塑…" aria-label="搜索校园地点"><div class="index-filters" aria-label="地点类别"></div><div class="travel-layout"><div id="travel-map"></div><div id="rows"></div></div>',
  );
  const input = dialog.querySelector("input"),
    filterBar = dialog.querySelector(".index-filters");
  const curated = [
    ...stops.map((s) => ({ id: s.id, name: s.name, category: notes[s.id][0] })),
    ...neighborhoodViews,
  ];
  const first = [
    "741501052",
    "814254433",
    "north-dorm-b1",
    "newmain-stairs",
    "court-north",
    "td-line",
  ];
  const rank = (p) =>
    first.includes(p.id) ? first.indexOf(p.id) : first.length;
  curated.sort((a, b) => rank(a) - rank(b));
  const exclude = new Set([
    ...curated.map((s) => s.id),
    ...neighborhoodViews.map((v) => v.buildingId).filter(Boolean),
    ...stops.map((s) => s.buildingId),
  ]);
  const places = [
    ...curated,
    ...buildings
      .filter((b) => b.name && !exclude.has(b.id))
      .map((b) => ({
        id: b.id,
        name: b.name,
        category: types[b.kind] || "校园建筑",
      })),
  ];
  for (const p of places) {
    const core = stops.find((s) => s.id === p.id),
      extra = byExtra.get(p.id),
      b = byBuilding.get(p.id);
    if (core) p.mapPoint = [core.x, core.y];
    else if (extra) p.mapPoint = extra.labelPoint || extra.point;
    else if (b)
      p.mapPoint = b.points.reduce(
        (c, v) => [
          c[0] + v[0] / b.points.length,
          c[1] + v[1] / b.points.length,
        ],
        [0, 0],
      );
  }
  const visit = (id) => {
    dialog.close();
    openPlace(id);
  };
  const follow = (id) => {
    const b = byBuilding.get(id),
      view = byExtra.get(id) || (b && buildingView(b));
    dialog.close();
    surface("map");
    explorer.followRoute(id, view);
    bringMap();
  };
  const updateMap = travelMap(
    $("#travel-map"),
    explorer.playerPosition(),
    visit,
    explorer.mode === "walk" ? follow : null,
  );
  let filter = "精选";
  function list() {
    const q = input.value.trim().toLocaleLowerCase();
    const matched = places.filter((s, i) => {
      if (!q && filter === "精选" && i >= curated.length) return false;
      if (filter !== "精选" && indexGroup(s.name) !== filter) return false;
      return (
        s.name +
        s.category +
        (s.aliases || "") +
        (s.id === "main" ? "老主楼 教学主楼" : "")
      )
        .toLocaleLowerCase()
        .includes(q);
    });
    updateMap(matched);
    $("#rows").innerHTML = matched.length
      ? matched
          .map(
            (s) =>
              '<div class="index-place"><button class="list-row" data-id="' +
              esc(s.id) +
              '">' +
              icon("pin") +
              esc(s.name) +
              "<small>" +
              esc(s.category) +
              "</small></button>" +
              (explorer.mode === "walk"
                ? '<button class="route-there" data-route="' +
                  esc(s.id) +
                  '" aria-label="从当前位置步行到' +
                  esc(s.name) +
                  '">走过去</button>'
                : "") +
              "</div>",
          )
          .join("")
      : '<p class="empty">当前分类里没有找到这个地点。</p>';
  }
  for (const text of [
    "精选",
    "教学",
    "住宿",
    "餐饮",
    "休闲",
    "生活",
    "办事",
    "运动",
    "校史",
    "校园",
  ]) {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = text;
    b.setAttribute("aria-pressed", String(text === filter));
    b.onclick = () => {
      filter = text;
      for (const e of filterBar.children)
        e.setAttribute("aria-pressed", String(e === b));
      list();
    };
    filterBar.append(b);
  }
  $("#rows").onclick = (e) => {
    const routeButton = e.target.closest("[data-route]");
    if (routeButton) {
      follow(routeButton.dataset.route);
      return;
    }
    const b = e.target.closest("[data-id]");
    if (b) {
      dialog.close();
      openPlace(b.dataset.id);
    }
  };
  input.oninput = list;
  list();
  if (innerWidth > 700) dialog.querySelector(".close").focus();
}
$("#catalog").onclick = catalog;
$("#walk-key-map").onclick = catalog;
function showCloseView(place, index) {
  const shot = closeViews[place.id]?.[index];
  if (!shot) return;
  if (dialog.open) dialog.close();
  surface("map");
  explorer.walkTo(place.id, { ...place, ...shot, shotCamera: "eye" });
  history.replaceState(
    null,
    "",
    "#walk=" + encodeURIComponent(place.id) + "&view=" + index,
  );
}
function placeRecord(id) {
  const place = byExtra.get(id);
  if (!place) return showReal(id, false);
  const building = byBuilding.get(place.buildingId || id);
  const point = place.labelPoint || place.point;
  const lat = projection.originLat - point[1] / projection.metersPerDegreeLat;
  const lon = projection.originLon + point[0] / projection.metersPerDegreeLon;
  openModal(
    "学院路校区",
    place.name,
    '<div class="copy"><p>' +
      esc(place.category) +
      "</p><p>" +
      esc(place.detail || "从大地图可查看该建筑的位置和步行路线。") +
      '</p><ul class="refs">' +
      (place.source
        ? "<li>" + link(place.source, "查看原始资料与实景") + "</li>"
        : "") +
      (building && /^\d+$/.test(building.id)
        ? "<li>" +
          link(
            "https://www.openstreetmap.org/way/" + building.id,
            "查看建筑轮廓",
          ) +
          "</li>"
        : "") +
      "<li>" +
      link(earth(lat, lon), "在 Google Earth 对照位置") +
      "</li></ul></div>",
  );
  attachPhotoComparison(place, $("#modal-content .refs"), () =>
    explorer?.captureWalkView(),
  );
  const nextVisit = {
    741501052: [["绕到北庭院", "lab-court"]],
    "lab-court": [["沿庭院走到第一馆", "814254433"]],
    814254433: [["去五号楼南门", "741501052"]],
    949452369: [["步行到负一层纪念门斗", "north-dorm-b1"]],
    "north-east-stairs": [["下楼去十三楼纪念门斗", "north-dorm-b1"]],
    "north-dorm-b1": [
      ["走到负一层洗衣房", "north-dorm-laundry"],
      ["从西侧台阶回地面", "north-west-stairs"],
    ],
    "north-dorm-laundry": [["走到十三楼纪念门斗", "north-dorm-b1"]],
    "newmain-stairs": [["沿大台阶上二层", "newmain-plaza"]],
    "newmain-plaza": [["沿大台阶下到北侧", "newmain-stairs"]],
    "court-north": [["从北门走进篮球场", "courts"]],
  };
  if (nextVisit[id]) {
    const row = document.createElement("div");
    row.className = "place-shots";
    for (const [label, target] of nextVisit[id]) {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = label;
      button.onclick = () => {
        dialog.close();
        surface("map");
        explorer.followRoute(target, byExtra.get(target));
        bringMap();
      };
      row.append(button);
    }
    $("#modal-content .refs").before(row);
  }
  if (id === "td-line") {
    const row = document.createElement("div"),
      button = document.createElement("button");
    row.className = "place-shots";
    button.type = "button";
    button.textContent = "沿参观侧道走到南口";
    button.onclick = () => {
      dialog.close();
      surface("map");
      explorer.walkTo(id, place);
      explorer.walkTrail(
        [tdCourse.entranceView, ...tdCourseRoads[1].points, tdCourse.exitView],
        byExtra.get("td-exit"),
      );
      bringMap();
    };
    row.append(button);
    $("#modal-content .refs").before(row);
  }
  if (closeViews[id]) {
    const row = document.createElement("div");
    row.className = "place-shots";
    for (const [index, shot] of closeViews[id].entries()) {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = shot.label;
      button.onclick = () => showCloseView(place, index);
      row.append(button);
    }
    $("#modal-content .refs").before(row);
  }
}
function surface(which) {
  document.body.dataset.surface = which;
  for (const [id, type] of [
    ["map-tab", "map"],
    ["real-tab", "real"],
  ]) {
    const btn = document.getElementById(id);
    btn.classList.toggle("active", which === type);
    btn.setAttribute("aria-pressed", String(which === type));
  }
  explorer?.setVisible(which === "map");
  if (which === "map") {
    reality?.close();
    $("#state").textContent =
      (explorer?.mode === "walk" ? "校园漫步" : "校园地图") + " · 学院路校区";
  } else {
    $("#state").textContent = "实景对照 · 学院路校区";
    $("#coords").textContent = "";
  }
}
function showReal(id, play = false) {
  if (!hasStation(id)) {
    evidence(stops.find((s) => s.id === id));
    return;
  }
  surface("real");
  choose(id, false);
  if (play) reality.playInitial();
  bringMap();
}
$("#map-tab").onclick = () => {
  surface("map");
  if (explorer?.mode === "walk") {
    if (extraSelected) openPlace(extraSelected);
    else explorer.walkTo(selected);
  }
  bringMap();
  $("#map").focus({ preventScroll: true });
};
$("#real-tab").onclick = () => {
  const here = explorer?.mode === "walk" && explorer.nearbyPlace();
  if (here && byExtra.has(here)) placeRecord(here);
  else
    showReal(
      hasStation(here) ? here : hasStation(selected) ? selected : "main",
    );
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
    '<div class="copy"><h3>在校园里走走</h3><p>WASD 或方向键移动，Shift 加速，点可达的路面会沿道路前往。拖动转向，Q / E 环视，V 切换跟随、2.5D 和第一人称。手机可用左下摇杆。按 M 或点左上角小地图打开校园目的地地图，地标索引可直达地点，点「走过去」会沿路步行。</p><h3>现场对照</h3><p>在地标附近按 F 或点实景按钮。教学楼可展开校方照片，与当前视角并排查看。设有全景的地标可打开 720 云实拍机位。照片及全景需要联网。</p><h3>找到一栋楼</h3><p>点地图上的名称或建筑屋顶即可查看档案。也可以打开“地标索引”，搜索地点后直接定位。</p><h3>观察校园</h3><p>拖动平移，滚轮或双指捏合缩放。按住鼠标右键拖动可旋转和调整俯仰。触屏可用右下角的旋转按钮。点指北针朝向正北。</p><h3>核对位置与外观</h3><p>切换“平面”可对照建筑轮廓，点“实景对照”可查看地标照片、学校平面图和 Google Earth 影像。全览按钮可随时找回整个校区。</p><h3>键盘操作</h3><p>焦点在地图上时，方向键平移，Q / E 旋转，+ / − 缩放。Tab 选择控件，Enter 确认，Esc 关闭弹窗。</p></div>',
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
      ' · <a href="./geography.js" download>校园矢量数据</a> · <a href="./context-roads.js" download>周边路网</a> · <a href="./podium.js" download>连桥体量</a></p><h3>体量与外观</h3><p>' +
      heightCounts.height +
      " 个体量有明确高度，" +
      heightCounts.levels +
      " 个按层数换算，" +
      heightCounts.estimated +
      ' 个按类别估算。精细模型参照校方照片及场地轮廓重建。缺少逐面测绘的窗格、材质、植物和设施位置保留近似。立面与历史照片可逐点对照。</p><ul class="refs"><li>' +
      link(schoolMap, "北航国际合作部 · 学院路校区平面图（2015）") +
      "</li><li>" +
      link(axis, "北航总务部 · 教学轴线与历史教学区") +
      "</li><li>" +
      link(
        "https://zwb.buaa.edu.cn/info/1308/3500.htm",
        "新北区学生公寓建设实录",
      ) +
      "</li><li>" +
      link(
        "https://zwb.buaa.edu.cn/info/1285/3657.htm",
        "逸夫科学馆外立面改造",
      ) +
      "</li><li>" +
      link("https://bhhq.buaa.edu.cn/info/1019/2778.htm", "体育场地配置") +
      "</li><li>" +
      link(serviceGuide, "知行北楼一层 · 学生服务大厅指南") +
      "</li><li>" +
      link(mainGroup, "北航总务部 · 主楼群") +
      "</li><li>" +
      link(newmain, "北航 · 新主楼结构与高度") +
      "</li></ul><h3>实景资料</h3><p>本地实拍来自 Wikimedia Commons，全景来自 360教育在线在 720云发布并由北航招生网链接的《漫校园》。各地标的“实景对照”列有拍摄年份、作者、原作和许可。新主楼立面使用 Nmnm77 摄影的《SuiteDNewMainBuildingBUAA.JPG》局部，经裁切与透视校正，沿用 CC BY-SA 3.0。" +
      link(
        "https://commons.wikimedia.org/wiki/File:SuiteDNewMainBuildingBUAA.JPG",
        "立面照片原作",
      ) +
      "。</p><h3>参考项目</h3><p>" +
      link("https://hibuaa.com/", "HiBUAA 学院路像素校园") +
      "</p></div>",
  );
const skins = {};
await Promise.all(
  Object.entries({
    main: "main-window",
    modern: "newmain-facade",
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
reality = setupReality({
  onSelect: (id) => choose(id, true),
  onModel: (id) => {
    surface("map");
    choose(id, false);
    explorer.walkTo(id);
    bringMap();
  },
  onSources: (id) => evidence(stops.find((s) => s.id === id)),
});
choose("main");
explorer = startMap({
  skins,
  openExtra: openPlace,
  onArrival: (id) => openPlace(id, true),
  openTravel: catalog,
  openReal: (id) => (id === "265006591" ? openServiceHall() : placeRecord(id)),
  select: choose,
  inspect,
  notify,
  status: (t) => ($("#state").textContent = t + " · 学院路校区"),
});
function visitLink() {
  const params = new URLSearchParams(location.hash.slice(1));
  const id = params.get("walk");
  if (
    id &&
    (byExtra.has(id) || byBuilding.has(id) || stops.some((s) => s.id === id))
  ) {
    openPlace(id);
    const index = params.get("view");
    if (closeViews[id] && index !== null && /^\d+$/.test(index))
      showCloseView(byExtra.get(id), Number(index));
    if (id === "265006591" && params.get("inside") === "1") openServiceHall();
  } else explorer.walkTo("main");
}
visitLink();
window.addEventListener("hashchange", visitLink);
dialog.addEventListener("keydown", (e) => {
  if (
    e.key.toLowerCase() === "m" &&
    !e.repeat &&
    dialog.classList.contains("travel-dialog") &&
    e.target.tagName !== "INPUT"
  ) {
    e.preventDefault();
    e.stopPropagation();
    dialog.close();
  }
});

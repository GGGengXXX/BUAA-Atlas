import { stops } from "../data/geography.js";
import { references } from "../data/references.js";
import { additionalViews } from "../data/additional-views.js";

// Scene numbers and titles come from the public tour linked by Beihang Admissions.
const stations = {
  main: {
    description:
      "沿东门的林荫道望向主楼，红色校名、连续檐线和石柱门廊构成了教学轴线的正面。",
    views: [["主楼正面", 15110324]],
  },
  gate: {
    description: "从学院路进入东门，透过两排行道树，可以辨认尽头的教学主楼。",
    views: [["东门口", 15110279]],
  },
  library: {
    description:
      "站在求是广场北侧，观察图书馆南立面的弧形实墙、玻璃门厅和入口雨棚。",
    views: [["图书馆", 15110302]],
  },
  garden: {
    description: "沿池边小径进入绿园，可以在园内和水岸两个机位之间切换。",
    views: [
      ["绿园", 15110291],
      ["绿园池塘", 15110292],
    ],
  },
  newmain: {
    description: "从庭院观察塔楼和高位连桥，再到楼顶俯瞰新主楼与校园的关系。",
    views: [
      ["新主楼", 15110307],
      ["楼顶 A 区", 15110309],
    ],
  },
  museum: {
    description: "从南立面的拱形入口进入博物馆，接着走到大厅与飞机展厅。",
    views: [
      ["博物馆门口", 15110340],
      ["博物馆大厅", 15110341],
      ["飞机厅 A", 15110342],
    ],
  },
  stadium: {
    description: "从主席台看田径场，再切换到足球场，比较运动区的两个视角。",
    views: [
      ["体育场主席台", 15110336],
      ["足球场", 15110337],
    ],
  },
  gym: {
    description:
      "从馆外观察体育馆，再进入游泳馆。档案照片保留了奥运会期间的场馆外观。",
    views: [
      ["体育馆（秋）", 15110339],
      ["游泳馆", 15110338],
    ],
  },
};
export const hasStation = (id) => Boolean(stations[id]);
const ordered = [
  "main",
  "gate",
  "library",
  "garden",
  "newmain",
  "museum",
  "stadium",
  "gym",
];
const $ = (s) => document.querySelector(s);
const tourUrl = (id) => "https://www.720yun.com/vr/b9ejzgwnvv6?s=" + id;
function photosFor(id) {
  const archive = references[id];
  return [...(additionalViews[id] || []), ...(archive?.photo ? [archive] : [])];
}
function sourceLink(url, label) {
  const a = document.createElement("a");
  a.href = url;
  a.textContent = label;
  a.target = "_blank";
  a.rel = "noopener noreferrer";
  return a;
}
export function setupReality({ onSelect, onModel, onSources }) {
  let current = "main",
    playing = false,
    zoom = 1,
    dx = 0,
    dy = 0,
    drag = null;
  const guide = $("#station-list"),
    view = $("#photo-view"),
    image = $("#real-photo"),
    frameStage = $("#pano-stage"),
    mount = $("#pano-mount");
  const frameBar = document.createElement("select");
  frameBar.id = "scene-choice";
  frameBar.setAttribute("aria-label", "全景机位");
  $(".pano-bar").insertAdjacentElement("afterend", frameBar);
  const choices = new Map();
  for (const id of ordered) {
    const stop = stops.find((s) => s.id === id),
      button = document.createElement("button"),
      photo = photosFor(id)[0];
    button.className = "station";
    button.dataset.station = id;
    if (photo) {
      const thumb = new Image();
      thumb.src = photo.photo;
      thumb.alt = "";
      thumb.loading = "lazy";
      button.append(thumb);
    } else {
      const symbol = document.createElement("span");
      symbol.className = "station-symbol";
      symbol.textContent = "360°";
      button.append(symbol);
    }
    const caption = document.createElement("span"),
      title = document.createElement("strong"),
      type = document.createElement("small");
    title.textContent = stop.name;
    type.textContent =
      stations[id].views.length > 1
        ? stations[id].views.length + " 个全景机位"
        : "实拍全景";
    caption.append(title, type);
    button.append(caption);
    button.onclick = () => onSelect(id);
    guide.append(button);
    choices.set(id, button);
  }
  function updateTransform() {
    const maxX = Math.max(0, (view.clientWidth * (zoom - 1)) / 2),
      maxY = Math.max(0, (view.clientHeight * (zoom - 1)) / 2);
    dx = Math.max(-maxX, Math.min(maxX, dx));
    dy = Math.max(-maxY, Math.min(maxY, dy));
    image.style.transform =
      "translate(" + dx + "px," + dy + "px) scale(" + zoom + ")";
    view.classList.toggle("zoomed", zoom > 1);
    $("#pic-minus").disabled = zoom <= 1;
    $("#pic-plus").disabled = zoom >= 3;
  }
  function magnify(n) {
    zoom = Math.max(1, Math.min(3, n));
    updateTransform();
  }
  $("#pic-plus").onclick = () => magnify(zoom + 0.5);
  $("#pic-minus").onclick = () => magnify(zoom - 0.5);
  $("#pic-fit").onclick = () => {
    view.classList.toggle("fit");
    magnify(1);
  };
  view.onkeydown = (e) => {
    if (e.key === "+" || e.key === "=") {
      e.preventDefault();
      magnify(zoom + 0.5);
    } else if (e.key === "-") {
      e.preventDefault();
      magnify(zoom - 0.5);
    }
  };
  view.onpointerdown = (e) => {
    if (zoom <= 1) return;
    view.setPointerCapture(e.pointerId);
    drag = [e.clientX, e.clientY, dx, dy];
  };
  view.onpointermove = (e) => {
    if (!drag) return;
    dx = drag[2] + e.clientX - drag[0];
    dy = drag[3] + e.clientY - drag[1];
    updateTransform();
  };
  view.onpointerup = view.onpointercancel = () => (drag = null);
  function close() {
    playing = false;
    frameStage.hidden = true;
    mount.replaceChildren();
  }
  function play(sceneId) {
    playing = true;
    const scene =
      stations[current].views.find((v) => String(v[1]) === String(sceneId)) ||
      stations[current].views[0];
    const url = tourUrl(scene[1]);
    $("#pano-original").href = url;
    frameBar.replaceChildren();
    for (const [label, id] of stations[current].views) {
      frameBar.add(new Option(label, String(id)));
    }
    frameBar.value = String(scene[1]);
    frameBar.hidden = stations[current].views.length <= 1;
    const iframe = document.createElement("iframe");
    iframe.title = scene[0] + " · 360教育在线实拍全景";
    iframe.allowFullscreen = true;
    iframe.allow = "fullscreen; gyroscope; accelerometer";
    iframe.referrerPolicy = "strict-origin-when-cross-origin";
    iframe.src = url;
    mount.replaceChildren(iframe);
    frameStage.hidden = false;
    $("#close-vr").textContent = photosFor(current).length
      ? "返回照片"
      : "返回观察点";
  }
  frameBar.onchange = () => play(frameBar.value);
  $("#close-vr").onclick = () => {
    close();
    if (!photosFor(current).length) onSelect("main");
  };
  $("#launch-vr").onclick = () => play(stations[current].views[0][1]);
  $("#in-model").onclick = () => onModel(current);
  $("#view-sources").onclick = () => onSources(current);
  function showPhoto(i) {
    const pics = photosFor(current),
      p = pics[i];
    view.classList.remove("fit");
    magnify(1);
    if (!p) {
      image.removeAttribute("src");
      image.alt = "";
      image.hidden = true;
      $("#real-credit").textContent = "";
      $("#real-meta").textContent = "运动场地 · 校园实拍";
      return;
    }
    image.hidden = false;
    image.src = p.photo;
    image.alt = p.title;
    const date = String(p.date || "").slice(0, 4);
    $("#real-meta").textContent =
      (date ? date + " 年实拍" : "校园实拍") + "  /  " + p.title;
    $("#real-credit").replaceChildren(
      document.createTextNode("摄影 " + p.credit + " · "),
      sourceLink(p.licenseUrl, p.license),
      document.createTextNode(" · "),
      sourceLink(p.url, "原片"),
    );
    document
      .querySelectorAll(".other-view")
      .forEach((btn, n) => btn.setAttribute("aria-pressed", String(n === i)));
  }
  function select(id) {
    if (!stations[id]) return;
    const previousPlaying = playing;
    close();
    current = id;
    const s = stops.find((s) => s.id === id),
      pics = photosFor(id);
    $("#real-title").textContent = id === "main" ? "教学主楼" : s.name;
    $("#real-detail").textContent = stations[id].description;
    for (const [key, btn] of choices)
      btn.setAttribute("aria-current", String(key === id));
    const list = $("#extra-photos");
    list.replaceChildren();
    list.hidden = pics.length < 2;
    if (pics.length > 1) {
      const h = document.createElement("h3");
      h.textContent = "其他实拍角度";
      list.append(h);
      pics.forEach((p, i) => {
        const b = document.createElement("button");
        b.className = "other-view";
        b.textContent = p.title;
        b.onclick = () => {
          close();
          showPhoto(i);
        };
        list.append(b);
      });
    }
    showPhoto(0);
    if (previousPlaying || !pics.length) play(stations[id].views[0][1]);
  }
  select("main");
  return {
    select,
    close,
    playInitial() {
      play(stations[current].views[0][1]);
    },
  };
}

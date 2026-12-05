import { buildings } from "./campus/data/geography.js";
import { comparisonFor, fixedBuildingViews, referenceCoverage } from "./campus/data/building-comparisons.js";
import { loadFacadeSkins } from "./campus/data/facade-skins.js";
import { applyHeightEvidence } from "./campus/data/height-evidence.js";
import { makeGround, makeTrees } from "./campus/engine/terrain.js";
import { makeModel } from "./campus/engine/model.js";

const $ = (id) => document.getElementById(id);
const modelCanvas = $("model");
const width = 960, height = 720;
const byId = new Map(buildings.map((b) => [b.id, b]));
const evidence = new Map(buildings.map((b) => [b.id, comparisonFor(b)]));
const priority = (coverage) => ["direct", "context", "map"].indexOf(coverage);
const ordered = [...buildings].sort((a, b) =>
  priority(evidence.get(a.id).coverage) - priority(evidence.get(b.id).coverage) ||
  Number(!a.name) - Number(!b.name) || a.name.localeCompare(b.name, "zh-CN", { numeric: true }),
);
const count = (type) => buildings.filter((b) => evidence.get(b.id).coverage === type).length;
$("inventory").textContent = [
  buildings.length + " 个建筑体量",
  count("direct") + " 有立面实拍",
  count("context") + " 有组团或局部实景",
].join(" · ");

applyHeightEvidence(buildings);
let selected, views = [], view, sources = [], model, frame = 0;
const labelFor = (b) => b.id === "265003797" ? "校友之家（原北配楼）" :
  b.name || "未命名建筑 " + b.id;
const heightLabels = { height: "资料标高", levels: "按楼层或图纸换算", estimated: "示意高度" };
const format = (point) => point.map((n) => Number(n.toFixed(2))).join(", ");

function render() {
  if (!model || !view) return;
  model.renderReference(view, width, height);
  $("model-preview").src = modelCanvas.toDataURL("image/webp", 0.88);
  $("model-preview").hidden = false;
}

function schedule() {
  if (!frame) frame = requestAnimationFrame(() => {
    frame = 0;
    render();
  });
}

const frozenSceneIds = new Set(["15110309", "15110312", "15110317", "15110330", "15110338"]);

function staticPhoto(source, primary) {
  if (source.kind !== "pano") return { ...source, primary };
  if (!import.meta.env.DEV) return null;
  const scene = new URL(source.url).searchParams.get("s");
  if (!primary || !frozenSceneIds.has(scene)) return null;
  return {
    title: source.title, image: `/__atlas-reference/720yun-${scene}.jpg`, primary,
    credit: "北航《漫校园》 · 360教育在线 / 720云",
  };
}

function original() {
  const source = sources[Number($("photo").value)];
  const pane = $("original");
  const link = $("source");
  $("source-credit").textContent = source?.credit ?? "";
  link.hidden = !source?.url;
  pane.replaceChildren();
  if (!source) {
    const p = document.createElement("p");
    p.className = "placeholder";
    p.textContent = "这个机位暂无静态实景图。";
    pane.append(p);
    return;
  }
  if (source.url) {
    link.href = source.url;
    link.textContent = source.credit ? " · 图片出处 ↗" : "图片出处 ↗";
  }
  const element = document.createElement("img");
  element.referrerPolicy = "no-referrer";
  element.alt = source.title;
  element.onerror = () => {
    if (!element.isConnected) return;
    const p = document.createElement("p");
    p.textContent = "实景图暂时无法载入。";
    element.replaceWith(p);
  };
  element.src = source.image;
  pane.append(element);
}

function setView(index) {
  view = views[index] ?? views[0];
  $("view").value = views.indexOf(view);
  const row = evidence.get(selected.id);
  const primary = view.reference ? [view.reference] : [];
  const referenceAsset = view.reference?.image ?? view.reference?.url;
  const alternatives = view.span ? [] : row.photos.filter((p) => (p.image ?? p.url) !== referenceAsset);
  sources = [...primary, ...alternatives].map((source) => staticPhoto(source, source === view.reference)).filter(Boolean);
  $("photo").replaceChildren(...(sources.length
    ? sources.map((p, i) => new Option(p.primary ? p.title : p.title + "（参考取景）", String(i)))
    : [new Option("暂无可比实拍", "")]));
  $("photo").disabled = sources.length < 2;
  $("camera").textContent = view.span
    ? "正北朝上 · 同范围正射取景 · 纵向 " + Number(view.span.toFixed(1)) + " 米"
    : "站位 (" + format(view.eye) + ")  ·  看向 (" + format(view.aim) + ")  ·  垂直视场 " + view.fov + "°";
  const url = new URL(location.href);
  url.searchParams.set("building", selected.id);
  url.searchParams.set("view", String(views.indexOf(view)));
  url.searchParams.delete("photo");
  history.replaceState(null, "", url);
  original();
  schedule();
}

function sourceLink(title, url) {
  const a = document.createElement("a");
  a.textContent = title + " ↗";
  a.href = url;
  a.rel = "noopener";
  a.target = "_blank";
  return a;
}

function select(building, index) {
  selected = building;
  views = fixedBuildingViews(building, buildings);
  const row = evidence.get(building.id);
  $("building-title").textContent = labelFor(building);
  $("evidence").textContent = referenceCoverage[row.coverage];
  $("dimensions").textContent = [
    building.id,
    "模型高 " + Number(building.height.toFixed(1)) + " 米",
    heightLabels[building.heightSource],
    ...(building.levels ? [(building.id === "190427034" ? "主体 " : "") + building.levels + " 层"] :
      row.height?.lowerBoundLevels ? ["记录至少 " + row.height.lowerBoundLevels + " 层"] : []),
  ].filter(Boolean).join(" · ");
  $("view").replaceChildren(...views.map((v, i) => new Option(v.label, String(i))));
  const links = [sourceLink("建筑轮廓", row.footprint)];
  if (row.height && !row.height.url.includes("720yun.com")) links.push(sourceLink(row.height.title, row.height.url));
  const details = document.createElement("p");
  details.textContent = row.coverage === "map"
    ? "固定取景可复查模型。屋面、立面与实际高度需实景或图纸补证。"
    : "模型相机根据原图和地图估计。场景拍摄日期、光照和镜头投影会影响比较。";
  $("footnotes").replaceChildren(...links, details);
  for (const button of $("list").querySelectorAll("button")) {
    button.setAttribute("aria-current", String(button.dataset.id === selected.id));
  }
  setView(index ?? (row.coverage === "map" ? views.length - 1 : 0));
}

function list() {
  const query = $("query").value.trim().toLocaleLowerCase("zh-CN");
  const filter = $("coverage").value;
  const rows = ordered.filter((b) =>
    (!filter || evidence.get(b.id).coverage === filter) &&
    (labelFor(b) + " " + b.id).toLocaleLowerCase("zh-CN").includes(query),
  );
  const buttons = rows.map((b) => {
    const button = document.createElement("button");
    const dot = document.createElement("span");
    dot.className = "dot";
    dot.setAttribute("aria-hidden", "true");
    button.type = "button";
    button.dataset.id = b.id;
    button.dataset.coverage = evidence.get(b.id).coverage;
    button.setAttribute("aria-current", String(b.id === selected?.id));
    button.append(dot, labelFor(b));
    button.onclick = () => select(b);
    return button;
  });
  $("list").replaceChildren(...buttons);
  if (!buttons.length) $("list").textContent = "没有符合条件的楼栋。";
}

const params = new URLSearchParams(location.search);
$("query").addEventListener("input", list);
$("coverage").addEventListener("change", list);
$("view").addEventListener("change", () => setView(Number($("view").value)));
$("photo").addEventListener("change", () => {
  const url = new URL(location.href);
  url.searchParams.set("photo", $("photo").value);
  history.replaceState(null, "", url);
  original();
});
$("download").addEventListener("click", () => {
  const filename = "atlas-" + selected.id + "-view-" + views.indexOf(view) + ".png";
  render();
  modelCanvas.toBlob((blob) => {
    if (!blob) return;
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });
});
list();
select(byId.get(params.get("building")) ?? byId.get("r7940925-p1"),
  params.has("view") ? Number(params.get("view")) : undefined);
const sourceIndex = Number(params.get("photo"));
if (params.has("photo") && Number.isInteger(sourceIndex) && sources[sourceIndex]) {
  $("photo").value = String(sourceIndex);
  $("photo").dispatchEvent(new Event("change"));
}

try {
  model = makeModel(modelCanvas, makeGround(), makeTrees(), await loadFacadeSkins(), schedule);
  model.resize(width, height);
  render();
  $("model-status").hidden = true;
  $("download").disabled = false;
  if (import.meta.env.DEV) {
    window.__atlasComparison = {
      capture(id, viewIndex = 0, pose) {
        const b = byId.get(id);
        if (!b) return null;
        const camera = pose ?? fixedBuildingViews(b, buildings)[viewIndex];
        if (!camera) return null;
        const stats = model.renderReference(camera, width, height);
        return { width, height, stats, data: modelCanvas.toDataURL("image/webp", 0.85) };
      },
    };
  }
} catch (error) {
  $("model-status").textContent = "当前浏览器无法渲染模型，仍可查阅原始资料。";
  console.error("逐栋对照初始化失败", error);
}

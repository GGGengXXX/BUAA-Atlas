import { createHash } from "node:crypto";
import { mkdir, mkdtemp, readFile, readdir, rename, rm, writeFile } from "node:fs/promises";
import { basename, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { setTimeout as delay } from "node:timers/promises";
import { buildings } from "../client/src/campus/data/geography.js";
import { comparisonFor, fixedBuildingViews, referenceCoverage } from "../client/src/campus/data/building-comparisons.js";
import { applyHeightEvidence } from "../client/src/campus/data/height-evidence.js";
import { additionalViews } from "../client/src/campus/data/additional-views.js";
import { references } from "../client/src/campus/data/references.js";

// 截图前启动 Vite 和开启远程调试的 Chromium。
// --index-only 只更新索引；--reuse 保留现存截图，重拍指定建筑及发生变化的机位。
const { values: options, positionals: requested } = parseArgs({
  allowPositionals: true,
  options: {
    url: { type: "string", default: "http://127.0.0.1:5173/comparison.html" },
    cdp: { type: "string", default: "http://127.0.0.1:9222" },
    out: { type: "string", default: fileURLToPath(new URL("campus-comparison/", import.meta.url)) },
    "index-only": { type: "boolean", default: false },
    reuse: { type: "boolean", default: false },
  },
});
if (options["index-only"] && options.reuse) throw new Error("请在 --index-only 和 --reuse 中选择一种更新方式");
const output = resolve(options.out);
const imageFolder = join(output, "images");
const referenceFolder = join(output, "references");
const indexFile = join(output, "index.html");
const ifAbsent = (value) => (error) => {
  if (error.code === "ENOENT") return value;
  throw error;
};
const [referenceNames, measurementJSON, imageNames, previousIndex] = await Promise.all([
  readdir(referenceFolder).catch(ifAbsent([])),
  readFile(join(referenceFolder, "pairs.json"), "utf8").catch(ifAbsent("{}")),
  readdir(imageFolder).catch(ifAbsent([])),
  readFile(indexFile, "utf8").catch(ifAbsent("")),
]);
const localReferences = new Set(referenceNames);
const availableImages = new Set(imageNames);
const measurements = JSON.parse(measurementJSON);
const oldData = previousIndex.match(/<script type="application\/json" id="comparison-data">(.*?)<\/script>/s);
const previousViews = oldData ? JSON.parse(oldData[1]).buildings.flatMap(({ views }) => views) : [];
const previousPoses = new Map(previousViews.map(({ filename, pose, hasModel }) =>
  [filename, hasModel === false ? null : JSON.stringify(pose)]));
const campus = buildings.map((building) => ({ ...building }));
applyHeightEvidence(campus);
const requestedIds = new Set(requested);
for (const id of requested) {
  if (!campus.some((building) => building.id === id)) throw new Error("未知建筑编号 " + id);
}
const subset = requested.length && !options.reuse && !options["index-only"]
  ? campus.filter((building) => requestedIds.has(building.id)) : campus;
const archive = new Map(
  [...Object.values(references), ...Object.values(additionalViews).flat()]
    .filter((source) => source.originalTitle)
    .map((source) => [source.url, source]),
);
const heightLabels = { height: "资料标高", levels: "按楼层或图纸换算", estimated: "示意高度" };
const supplementalFiles = new Map();
const previousSupplemental = new Map(previousViews.filter(({ filename }) => filename.startsWith("new-main-view-"))
  .map(({ label, filename }) => [label, filename]));
const captures = new Map();
let supplementalNumber = 0;

function original(source, northUp = false) {
  if (source.kind === "pano") {
    const scene = new URL(source.url).searchParams.get("s");
    const filename = "720yun-" + scene + ".jpg";
    return {
      title: source.title,
      scene,
      image: localReferences.has(filename) ? "references/" + filename : undefined,
      credit: source.credit ?? "北航《漫校园》 · 360教育在线 / 720云",
      license: source.license,
      licenseUrl: source.licenseUrl,
    };
  }
  const licensed = archive.get(source.url);
  const localFile = licensed && basename(licensed.photo);
  const image = localFile && localReferences.has(localFile) ? "references/" + localFile :
    licensed ? "https://commons.wikimedia.org/wiki/Special:FilePath/" + encodeURIComponent(licensed.originalTitle) + "?width=960" :
    source.image;
  return {
    title: licensed?.title ?? source.title,
    url: source.url,
    image,
    fit: source.fit,
    satellite: northUp,
    credit: source.credit ?? licensed?.credit,
    license: licensed?.license,
    licenseUrl: licensed?.licenseUrl,
  };
}

function viewRecord(building, { label, reference, referenceSceneId, pose }, index, last, evidence) {
  const { id } = building;
  let filename = id + (index === 0 ? "-exterior.webp" : "-north-up.webp");
  if (index > 0 && index < last && building.complexId !== "r7940925") {
    filename = id + "-view-" + index + ".webp";
  } else if (index > 0 && index < last) {
    // 新主楼组团共用机位图，添加机位时保留已导出的文件名。
    const key = JSON.stringify(pose);
    filename = supplementalFiles.get(key);
    if (!filename) {
      filename = previousSupplemental.get(label);
      if (!filename || captures.has(filename)) {
        do {
          filename = "new-main-view-" + ++supplementalNumber + ".webp";
        } while (captures.has(filename) || previousPoses.has(filename) || availableImages.has(filename));
      }
    }
    supplementalFiles.set(key, filename);
  }
  if (!captures.has(filename)) captures.set(filename, { id, index, pose });
  const source = reference ? original(reference, Boolean(pose.span)) :
    !pose.span ? evidence.photos.map((photo) => original(photo)).find((photo) => photo.image) : undefined;
  return { label, filename, pose, source, explicitReference: Boolean(reference), referenceSceneId };
}

function exportViews(building, views, evidence) {
  const frames = [];
  const seen = new Map();
  const last = views.length - 1;
  for (const [index, view] of views.entries()) {
    if (index !== 0 && index !== last && !view.reference) continue;
    const { label, reference, referenceSceneId, ...pose } = view;
    const key = JSON.stringify(pose);
    const previous = seen.get(key);
    if (previous) {
      if (reference && !previous.explicitReference) {
        previous.source = original(reference, Boolean(pose.span));
        previous.explicitReference = true;
        previous.referenceSceneId = referenceSceneId;
      }
      continue;
    }
    const frame = viewRecord(building, { label, reference, referenceSceneId, pose }, index, last, evidence);
    seen.set(key, frame);
    frames.push(frame);
  }
  return frames;
}

const coverageCode = Object.keys(referenceCoverage);
const inventory = subset.map((building) => {
  const evidence = comparisonFor(building);
  const views = fixedBuildingViews(building, campus);
  const height = evidence.height;
  const heightEvidence = height?.url?.startsWith("https://www.720yun.com/") ? { ...height, url: undefined } : height;
  return {
    id: building.id,
    name: building.id === "265003797" ? "校友之家（原北配楼）" : building.name || "未命名建筑 " + building.id,
    mapName: building.name,
    coverage: evidence.coverage,
    height: Number(building.height.toFixed(1)),
    heightLabel: heightLabels[building.heightSource],
    levels: building.levels,
    heightEvidence,
    footprint: evidence.footprint,
    views: exportViews(building, views, evidence),
  };
});

function hasLocalReference({ hasModel, explicitReference, source }) {
  return Boolean(hasModel && explicitReference && source?.scene && source.image);
}

const imageDigests = new Map();
function imageDigest(file) {
  if (!imageDigests.has(file)) {
    imageDigests.set(file, readFile(join(output, file)).then((bytes) => createHash("sha256").update(bytes).digest("hex")));
  }
  return imageDigests.get(file);
}

async function measuredViews(building) {
  const candidates = building.views.filter(hasLocalReference);
  for (const view of candidates) {
    const scene = view.referenceSceneId ?? view.source.scene;
    const data = measurements?.[building.id + "/" + scene];
    if (!data) continue;
    if (data.filename ? data.filename !== view.filename : candidates.some((candidate) =>
      candidate !== view && (candidate.referenceSceneId ?? candidate.source.scene) === scene)) continue;
    const [modelDigest, referenceDigest] = await Promise.all([
      imageDigest("images/" + view.filename), imageDigest(view.source.image),
    ]);
    if (data.modelSha256 !== modelDigest || data.referenceSha256 !== referenceDigest) continue;
    const { pass, meanDistancePct, maxDistancePct } = data;
    if (!Number.isFinite(meanDistancePct) || !Number.isFinite(maxDistancePct) ||
        meanDistancePct < 0 || maxDistancePct < meanDistancePct || maxDistancePct > 100) continue;
    const polygons = Array.isArray(data.polygons) ? data.polygons.filter((polygon) =>
      typeof polygon?.name === "string" && Number.isFinite(polygon.iouPct) && polygon.iouPct >= 0 && polygon.iouPct <= 100) : [];
    const deltaE = data.meanDeltaE76 ?? data.meanDeltaE;
    view.measurement = {
      pass: pass === true && Number.isFinite(deltaE) && polygons.length ? true : pass === false ? false : null,
      meanDistancePct,
      maxDistancePct,
      polygons,
      meanDeltaE: Number.isFinite(deltaE) && deltaE >= 0 ? deltaE : undefined,
      note: typeof data.note === "string" ? data.note : undefined,
    };
  }
  building.verified = candidates.filter((view) => view.measurement?.pass).length;
  building.views.sort((a, b) => Number(Boolean(b.measurement?.pass)) - Number(Boolean(a.measurement?.pass)));
}

function reuseCaptures() {
  const forced = new Set(inventory.filter(({ id }) => requestedIds.has(id)).flatMap(({ views }) =>
    views.map(({ filename }) => filename)));
  return [...captures].filter(([filename, { pose }]) => forced.has(filename) ||
    !availableImages.has(filename) || previousPoses.get(filename) !== JSON.stringify(pose));
}

async function browserRequest(path, method = "GET") {
  const response = await fetch(new URL(path, options.cdp), { method, signal: AbortSignal.timeout(5000) });
  if (!response.ok) throw new Error("Chrome 调试端口请求失败 " + response.status + " " + path);
  return response;
}

async function openCDP(url) {
  const socket = new WebSocket(url);
  await new Promise((done, fail) => {
    const timer = setTimeout(() => {
      socket.close();
      fail(new Error("连接 Chrome 调试页超时"));
    }, 5000);
    socket.addEventListener("open", () => { clearTimeout(timer); done(); }, { once: true });
    socket.addEventListener("error", () => { clearTimeout(timer); fail(new Error("无法连接 Chrome 调试页")); }, { once: true });
  });
  let sequence = 0;
  const pending = new Map();
  socket.addEventListener("message", ({ data }) => {
    const message = JSON.parse(data);
    const handlers = pending.get(message.id);
    if (!handlers) return;
    const { done, fail, timer } = handlers;
    clearTimeout(timer);
    pending.delete(message.id);
    if (message.error) fail(new Error(message.error.message));
    else done(message.result);
  });
  socket.addEventListener("close", () => {
    for (const { fail, timer } of pending.values()) {
      clearTimeout(timer);
      fail(new Error("Chrome 调试页已关闭"));
    }
    pending.clear();
  });
  function command(method, params = {}) {
    return new Promise((done, fail) => {
      const id = ++sequence;
      const timer = setTimeout(() => {
        pending.delete(id);
        fail(new Error("Chrome 调试命令超时 " + method));
      }, 20000);
      pending.set(id, { done, fail, timer });
      socket.send(JSON.stringify({ id, method, params }));
    });
  }
  return {
    command,
    close: () => socket.close(),
    async evaluate(expression) {
      const { result, exceptionDetails } = await command("Runtime.evaluate", {
        expression, returnByValue: true, awaitPromise: true,
      });
      if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text);
      return result.value;
    },
  };
}

async function takeScreenshots(folder, entries) {
  const page = await (await browserRequest("/json/new?about:blank", "PUT")).json();
  let cdp;
  try {
    cdp = await openCDP(page.webSocketDebuggerUrl);
    const url = new URL(options.url);
    url.searchParams.set("building", campus.find((building) => comparisonFor(building).coverage === "map").id);
    url.searchParams.set("view", "0");
    url.searchParams.set("quality", "high");
    await cdp.command("Network.enable");
    await cdp.command("Network.setBlockedURLs", {
      urls: [
        "ws://" + url.host + "/*", "wss://" + url.host + "/*",
        "https://www.720yun.com/*", "https://fonts.googleapis.com/*", "https://server.arcgisonline.com/*",
      ],
    });
    await cdp.command("Emulation.setDeviceMetricsOverride", {
      width: 1440, height: 960, deviceScaleFactor: 1, mobile: false,
    });
    const navigation = await cdp.command("Page.navigate", { url: url.href });
    if (navigation.errorText) throw new Error(navigation.errorText);
    const deadline = Date.now() + 45000;
    while (!(await cdp.evaluate("Boolean(window.__atlasComparison)").catch(() => false))) {
      if (Date.now() >= deadline) {
        const status = await cdp.evaluate("document.querySelector('#model-status')?.textContent");
        throw new Error("固定机位页面未就绪 " + (status ?? url.href));
      }
      await delay(150);
    }
    let done = 0;
    for (const [filename, { id, index, pose }] of entries) {
      const args = [id, index, pose].map((arg) => JSON.stringify(arg)).join(",");
      const shot = await cdp.evaluate("window.__atlasComparison.capture(" + args + ")");
      const prefix = "data:image/webp;base64,";
      if (shot?.width !== 960 || shot.height !== 720 || !shot.stats?.calls || !shot.data?.startsWith(prefix)) {
        throw new Error("无效的固定机位截图 " + filename);
      }
      const bytes = Buffer.from(shot.data.slice(prefix.length), "base64");
      if (bytes.byteLength < 1000 || bytes.toString("ascii", 8, 12) !== "WEBP") {
        throw new Error("空白或损坏的 WebP 截图 " + filename);
      }
      await writeFile(join(folder, filename), bytes);
      done++;
      if (done % 20 === 0 || done === entries.length) console.log("已保存 " + done + " / " + entries.length + " 张截图");
    }
  } finally {
    cdp?.close();
    await browserRequest("/json/close/" + page.id).catch((error) => console.warn(error.message));
  }
}

function makeIndex(screenshots) {
  const modelCredits = [
    ["主楼窗格纹理", references.main],
    ["新主楼石材及窗墙贴图", additionalViews.newmain[0]],
    ["博物馆立面贴图", references.museum],
    ["东门校名石贴图及主楼屋顶题字", references.gate],
  ].map(([label, { credit, url, license, licenseUrl }]) => ({ label, credit, url, license, licenseUrl }));
  const data = JSON.stringify({
    labels: referenceCoverage,
    buildings: inventory,
    screenshots,
    modelCredits,
  }).replaceAll("<", "\\u003c");
  return String.raw`<!doctype html>
<html lang="zh-CN">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="referrer" content="no-referrer">
<title>北航学院路校区 · 逐栋实景对照</title>
<style>
  :root { color-scheme: light; --ink: #142b39; --muted: #51636d; --navy: #142d3b; --paper: #f4f1e9; --line: #b7c0bf; --accent: #9a442c; --serif: "Songti SC", "Noto Serif CJK SC", "SimSun", serif; --sans: "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif; }
  * { box-sizing: border-box; }
  html { background: var(--paper); color: var(--ink); font: 15px/1.58 var(--sans); }
  body, h1, h2, h3, p, figure { margin: 0; }
  a { color: #1d536c; text-underline-offset: .18em; overflow-wrap: anywhere; }
  a:hover, button:hover { color: var(--accent); }
  :focus-visible { outline: 3px solid #bd6040; outline-offset: 2px; }
  button, input, select { font: inherit; color: inherit; }
  button, select { cursor: pointer; }
  [hidden] { display: none !important; }
  .masthead { background: var(--navy); color: #f9f3e7; border-bottom: 4px solid #bc6545; }
  .shell { max-width: 98rem; margin: 0 auto; padding: 0 clamp(.9rem, 3vw, 3.1rem); }
  .masthead .shell { padding-block: clamp(.7rem, 1.55vw, 1.25rem); }
  .campus { font-size: .91rem; color: #d5dfdd; }
  h1, h2 { font-family: var(--serif); font-weight: 700; line-height: 1.23; }
  h1 { font-size: clamp(1.8rem, 3.5vw, 2.75rem); letter-spacing: -.04em; margin: .1rem 0 .24rem; }
  h2 { font-size: clamp(1.55rem, 3.35vw, 2.35rem); letter-spacing: -.025em; }
  .inventory { color: #e1e6de; font-size: .91rem; }
  .layout { display: grid; grid-template-columns: minmax(12rem, 16rem) minmax(0, 1fr); gap: clamp(1.1rem, 3vw, 3rem); padding: 1rem 0 3rem; }
  .controls { align-self: start; position: sticky; top: 1.3rem; }
  .controls label { display: block; font-weight: 650; font-size: .8rem; margin: 0 0 .22rem; }
  input, select { border: 1px solid #a4b2b5; border-radius: .15rem; background: #fcfbf7; padding: .46rem; width: 100%; min-width: 0; }
  .controls > div { margin-bottom: .8rem; }
  .controls option { padding: .36rem .3rem; }
  .controls option:checked { background: var(--navy); color: white; }
  .filter-count { color: var(--muted); font-size: .82rem; margin-top: .3rem; }
  .building-head { border-bottom: 1px solid var(--line); padding: .14rem 0 .65rem; }
  .chip { display: inline-block; border-left: .22rem solid #607783; background: #e2e8e7; padding: .16rem .48rem; margin-bottom: .44rem; font-size: .78rem; font-weight: 670; }
  .chip.direct { border-color: #416b56; background: #dbe9d9; }
  .chip.context { border-color: #a46a2c; background: #f1e2c9; }
  .dimensions, .guidance { font-size: .88rem; color: var(--muted); margin-top: .35rem; }
  .sources { display: flex; flex-wrap: wrap; gap: .25rem 1.2rem; font-size: .84rem; margin-top: .55rem; }
  .shot { margin: .8rem 0 1.75rem; }
  h3 { font-size: clamp(1.04rem, 2.5vw, 1.21rem); line-height: 1.3; }
  .shot-status { margin: .22rem 0 .48rem; color: #74401d; font-size: .83rem; font-weight: 650; }
  .shot-status.verified { color: #2b5a43; }
  .shot-status.neutral { color: var(--muted); }
  .measurement { margin: .4rem 0 .55rem; color: var(--muted); font-size: .86rem; }
  .camera { color: var(--muted); font-size: .83rem; margin: .2rem 0 .65rem; }
  .pair { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: clamp(.55rem, 2vw, 1.05rem); align-items: start; }
  .field { min-width: 0; border: 1px solid var(--line); background: #fbfaf5; }
  .field.single { max-width: 40rem; }
  .field-title { padding: .45rem .6rem; font-weight: 650; font-size: .83rem; border-bottom: 1px solid var(--line); }
  .model-title { color: #e9f0ea; background: var(--navy); border-color: var(--navy); }
  .media { display: block; background: #e7e9e1; }
  .media img { display: block; width: 100%; height: auto; aspect-ratio: 4 / 3; object-fit: contain; }
  .media-error { padding: .65rem; color: var(--muted); }
  .source-bar { padding: .5rem .6rem; font-size: .83rem; }
  .source-bar .credit { color: var(--muted); overflow-wrap: anywhere; }
  .site-footer { border-top: 1px solid var(--line); padding: .85rem 0 1.8rem; font-size: .8rem; color: var(--muted); }
  .site-footer details { margin-top: .45rem; }
  .site-footer summary { cursor: pointer; }
  @media (max-width: 58rem) {
    .layout { grid-template-columns: minmax(10rem, 13rem) minmax(0, 1fr); gap: .9rem; }
  }
  @media (max-width: 45rem) {
    .layout { display: block; }
    .controls { display: grid; position: static; grid-template-columns: minmax(0, 1fr) minmax(0, .9fr); gap: 0 .55rem; margin-bottom: .95rem; }
    .controls > div:last-child { grid-column: 1 / -1; margin-bottom: 0; }
    .building-head { padding-bottom: .7rem; }
  }
</style>
<header class="masthead">
  <div class="shell">
    <p class="campus">BUAA Atlas · 北航学院路校区</p>
    <h1>逐栋实景对照</h1>
    <p class="inventory" id="inventory"></p>
  </div>
</header>
<main class="shell">
  <div class="layout">
    <aside class="controls" aria-label="查找建筑">
      <div><label for="search">建筑名称或编号</label><input id="search" type="search" placeholder="例如 图书馆" autocomplete="off"></div>
      <div><label for="filter">对照范围</label><select id="filter"><option value="">全部建筑</option></select></div>
      <div><label for="building">选择建筑</label><select id="building"></select><p id="result" class="filter-count" role="status"></p></div>
    </aside>
    <section id="report" aria-labelledby="name"></section>
    <noscript>启用 JavaScript 后可浏览楼栋和固定机位截图。</noscript>
  </div>
  <footer class="site-footer">
    <p>模型截图与本地实拍帧可离线查看。标注在线的照片和顶视影像由来源网站加载。轮廓 © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap 贡献者</a>。</p>
    <details><summary>模型照片素材署名</summary><ul id="model-credits"></ul></details>
  </footer>
</main>
<script type="application/json" id="comparison-data">` + data + String.raw`</script>
<script>
  "use strict";
  const $ = (id) => document.getElementById(id);
  const { buildings, labels, screenshots, modelCredits } = JSON.parse($("comparison-data").textContent);
  let shown;
  let shownVerified;
  const directions = ["北", "东北", "东", "东南", "南", "西南", "西", "西北"];
  const coverageNote = {
    direct: "已有可见立面的原始资料。取景点按照片或地图估计，拍摄时间、光照和投影有差异。",
    context: "原始资料只覆盖组团或局部。该体量的完整立面仍待查证。",
    map: "尚无可核对该体量立面的实拍。正北俯视用于核对平面与可见屋顶，立面和细部仍待查证。",
  };
  const make = (tag, text, cls) => {
    const item = document.createElement(tag);
    if (text) item.textContent = text;
    if (cls) item.className = cls;
    return item;
  };
  function link(text, url) {
    const a = make("a", text);
    a.href = url;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    return a;
  }
  function describeCamera({ eye, aim, fov, span }) {
    if (span) return "正北朝上 · 同范围正射取景 · 纵向 " + span.toFixed(1) + " 米";
    const bearing = (Math.atan2(aim[0] - eye[0], eye[2] - aim[2]) * 180 / Math.PI + 360) % 360;
    const point = (xyz) => xyz.map((n) => Number(n.toFixed(2))).join(", ");
    return "朝向 " + directions[Math.round(bearing / 45) % 8] + " " + (Math.round(bearing) % 360) + "° · 站位 (" + point(eye) +
      ") · 看向 (" + point(aim) + ") · 垂直视场 " + fov + "°";
  }
  function imageLink(image, title, errorText, fit) {
    const open = link("", image);
    open.className = "media";
    const picture = make("img");
    picture.alt = title;
    picture.width = 960;
    picture.height = 720;
    if (fit === "cover") picture.style.objectFit = "cover";
    picture.onerror = () => open.replaceWith(make("p", errorText, "media-error"));
    open.append(picture);
    picture.src = image;
    return open;
  }
  function originalPanel(source) {
    const panel = make("figure", "", "field");
    const title = source.satellite ? "卫星顶视影像 · 在线" :
      source.image.startsWith("references/") ? "实景照片" : "实景照片 · 在线";
    const details = make("div", "", "source-bar");
    const citation = make("p");
    if (source.url && source.url !== source.image) citation.append(link(source.title, source.url));
    else citation.textContent = source.title;
    if (source.scene) citation.append(" · 场景 " + source.scene);
    details.append(citation);
    const credit = make("p", source.credit, "credit");
    if (source.license) {
      if (source.credit) credit.append(" · ");
      credit.append(source.licenseUrl ? link(source.license, source.licenseUrl) : source.license);
    }
    if (credit.textContent) details.append(credit);
    panel.append(make("figcaption", title, "field-title"),
      imageLink(source.image, source.title, "照片暂时无法载入。", source.fit), details);
    return panel;
  }
  function measurementText({ meanDistancePct, maxDistancePct, polygons, meanDeltaE }) {
    const pct = (value) => value.toFixed(1) + "%";
    return [
      "地标点偏移（相对画面对角线）平均 " + pct(meanDistancePct) + "，最大 " + pct(maxDistancePct),
      ...polygons.map(({ name, iouPct }) => name + "轮廓交并比 " + pct(iouPct)),
      meanDeltaE === undefined ? "" : "色样平均 ΔE76 " + meanDeltaE.toFixed(1),
    ].filter(Boolean).join(" · ");
  }
  function shotSection(building, shot) {
    const section = make("section", "", "shot");
    const { hasModel, source, explicitReference, measurement } = shot;
    const status = measurement?.pass === true ? "已通过形状及色样复核" : measurement?.pass === false ? "实测仍有偏差" :
      measurement ? "已测量 · 局部对位" : !hasModel ? "暂无此机位的模型截图" :
      !source?.image ? "暂无此机位的实景照片" : source.satellite ? "仅供屋面和平面轮廓核对" :
      explicitReference ? "同机位候选 · 待测量" : "参考照片 · 拍摄角度未配准";
    const tone = measurement?.pass ? " verified" : !hasModel || !source?.image || source.satellite ? " neutral" : "";
    section.append(make("h3", shot.label), make("p", status, "shot-status" + tone));
    if (!hasModel) return section;
    const model = make("figure", "", "field");
    model.append(make("figcaption", "模型截图", "field-title model-title"),
      imageLink("images/" + shot.filename, building.name + " · " + shot.label, "模型截图暂时无法载入。"));
    if (source?.image) {
      const pair = make("div", "", "pair");
      pair.append(originalPanel(source), model);
      section.append(pair);
    } else {
      model.classList.add("single");
      section.append(model);
    }
    if (measurement) section.append(make("p", measurementText(measurement), "measurement"));
    if (measurement?.note) section.append(make("p", measurement.note, "measurement"));
    section.append(make("p", describeCamera(shot.pose), "camera"));
    return section;
  }
  function selectBuilding(building) {
    const verified = $("filter").value === "verified";
    if (building === shown && verified === shownVerified) return;
    shown = building;
    shownVerified = verified;
    const head = make("header", "", "building-head");
    const title = make("h2", building.name);
    title.id = "name";
    const evidence = building.heightEvidence;
    const levels = building.levels ? (building.id === "190427034" ? "主体 " : "") + building.levels + " 层" :
      evidence?.lowerBoundLevels ? "资料记录至少 " + evidence.lowerBoundLevels + " 层" : "";
    const dimensions = [building.id, "模型高 " + building.height + " 米", building.heightLabel, levels].filter(Boolean);
    const sources = make("div", "", "sources");
    sources.append(link("OSM 建筑轮廓 ↗", building.footprint));
    if (evidence?.url) sources.append(link(evidence.title + " ↗", evidence.url));
    else if (evidence?.title) sources.append(make("span", evidence.title));
    head.append(make("p", labels[building.coverage], "chip " + building.coverage), title,
      make("p", dimensions.join(" · "), "dimensions"), make("p", coverageNote[building.coverage], "guidance"), sources);
    const views = verified ? building.views.filter((shot) => shot.measurement?.pass) : building.views;
    $("report").replaceChildren(head, ...views.map((shot) => shotSection(building, shot)));
  }
  function searchResults(id = location.hash.slice(1)) {
    const query = $("search").value.trim().toLocaleLowerCase("zh-CN");
    const evidence = $("filter").value;
    const matching = buildings.filter((b) => (!evidence || (evidence === "verified" ? b.verified : evidence === b.coverage)) &&
      (b.name + " " + b.mapName + " " + b.id).toLocaleLowerCase("zh-CN").includes(query));
    $("building").replaceChildren(...matching.map((b) => new Option(b.name, b.id)));
    $("result").textContent = matching.length ? "共 " + matching.length + " 栋" : "没有符合条件的建筑";
    const picked = matching.find((b) => b.id === id) ?? matching[0];
    $("building").disabled = !picked;
    $("report").hidden = !picked;
    if (!picked) return;
    $("building").value = picked.id;
    selectBuilding(picked);
  }
  const media = matchMedia("(max-width: 45rem)");
  const size = () => { $("building").size = media.matches ? 1 : 12; };
  size();
  media.addEventListener("change", size);
  const paired = buildings.reduce((total, building) => total + building.views.filter((view) =>
    view.hasModel && view.explicitReference && view.source?.image && !view.source.satellite).length, 0);
  const verified = buildings.reduce((total, building) => total + building.verified, 0);
  if (verified) $("filter").append(new Option("仅看实测通过的配对", "verified"));
  $("filter").append(...Object.entries(labels).map(([code, label]) => new Option(label, code)));
  $("search").oninput = () => searchResults($("building").value);
  $("filter").onchange = () => searchResults($("building").value);
  $("building").onchange = () => {
    const id = $("building").value;
    selectBuilding(buildings.find((building) => building.id === id));
    location.hash = id;
  };
  window.addEventListener("hashchange", () => {
    const id = location.hash.slice(1);
    if (shown?.id === id) return;
    if (!Array.from($("building").options).some((option) => option.value === id)) {
      $("search").value = $("filter").value = "";
    }
    searchResults(id);
  });
  $("inventory").textContent = [
    buildings.length + " 个建筑体量",
    screenshots + " 张固定截图",
    paired + " 组带实景照片",
    ...(verified ? [verified + " 组实测通过"] : []),
  ].join(" · ");
  for (const source of modelCredits) {
    const credit = make("li", source.label + " · ");
    credit.append(link(source.credit, source.url), " · ", link(source.license, source.licenseUrl));
    $("model-credits").append(credit);
  }
  searchResults();
</script>
</html>
`;
}

await mkdir(output, { recursive: true });
const staging = await mkdtemp(join(output, ".capture-"));
try {
  const entries = options["index-only"] ? [] : options.reuse ? reuseCaptures() : [...captures];
  if (entries.length) {
    await takeScreenshots(staging, entries);
    await mkdir(imageFolder, { recursive: true });
    for (const [filename] of entries) {
      await rename(join(staging, filename), join(imageFolder, filename));
      availableImages.add(filename);
    }
  }
  const indexedImages = new Set();
  for (const building of inventory) {
    for (const view of building.views) {
      const stale = options["index-only"] && previousPoses.has(view.filename) &&
        previousPoses.get(view.filename) !== JSON.stringify(view.pose);
      view.hasModel = availableImages.has(view.filename) && !stale;
      if (view.hasModel) indexedImages.add(view.filename);
    }
    await measuredViews(building);
  }
  inventory.sort((a, b) => b.verified - a.verified ||
    Number(!a.views.some(hasLocalReference)) - Number(!b.views.some(hasLocalReference)) ||
    coverageCode.indexOf(a.coverage) - coverageCode.indexOf(b.coverage) ||
    Number(!a.mapName) - Number(!b.mapName) ||
    a.name.localeCompare(b.name, "zh-CN", { numeric: true }));
  const screenshots = indexedImages.size;
  await writeFile(join(staging, "index.html"), makeIndex(screenshots));
  await rename(join(staging, "index.html"), indexFile);
  console.log(inventory.length + " 个建筑体量 · " + screenshots + " 张截图 · " + indexFile);
} finally {
  await rm(staging, { recursive: true, force: true });
}

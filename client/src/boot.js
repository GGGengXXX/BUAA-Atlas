import { afterPaint, createStartupScreen } from "./startup.ts";

const icons = {
  campus:
    '<path d="M2 20h20M3 18h18M4 18V9h5v9m6 0V9h5v9M9 18V6l3-3 3 3v12M7 11v1m0 2v1m10-4v1m0 2v1M11 9h2m-2 3h2m-2 6v-3h2v3"/>',
  plus: '<path d="M5 12h14m-7-7v14"/>',
  minus: '<path d="M5 12h14"/>',
  fit: '<path d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6"/>',
  layers: '<path d="m12 3 10 5-10 5L2 8zM3 12l9 5 9-5M3 16l9 5 9-5"/>',
  mouse: '<rect x="6" y="2" width="12" height="20" rx="6"/><path d="M12 5v4"/>',
  rotate: '<path d="M4 10a8 8 0 1 1 1.3 7M4 5v5h5"/>',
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
const url = new URL(location.href);
if (url.searchParams.get("shuttle") === "arrive")
  document.querySelector("#shuttle-transfer").hidden = false;
const shahe = url.searchParams.get("campus") === "shahe";
const otherCampus = shahe ? "学院路校区" : "沙河校区";
url.hash = "";
if (shahe) url.searchParams.delete("campus");
else url.searchParams.set("campus", "shahe");

for (const link of document.querySelectorAll("[data-other-campus]")) {
  link.textContent = otherCampus;
  link.href = url.href;
  link.setAttribute("aria-label", "切换到" + otherCampus);
}
document.body.dataset.campus = shahe ? "shahe" : "xueyuan";
const startup = createStartupScreen(shahe ? "沙河校区" : "学院路校区", new URLSearchParams(location.search).get("shuttle") === "arrive");
try {
  await afterPaint();
  if (shahe) await import("./shahe/start.ts");
  else await import("./main.js");
  await startup.ready();
} catch (error) {
  startup.fail(error);
}

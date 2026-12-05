import { BALL_RACK, METER_MS } from "./solo-game.ts";
import "./solo-hud.css";

const itemLabels = { take: "取篮球", return: "还球", pick: "捡球", recover: "取回篮球" };
const actionLabels = { layup: "上篮", shot: "跳投" };

function text(node, value) {
  if (node.textContent !== value) node.textContent = value;
}

/** 界面只读取本地游戏状态。命中区域、出手类型和实际判定均来自同一个 preview。 */
export function createSoloHUD(parent, actions) {
  const panel = document.createElement("section");
  panel.className = "solo-basket-hud";
  panel.hidden = true;
  panel.setAttribute("aria-label", "篮球练习");
  panel.innerHTML = `
    <header><strong></strong><span data-stat></span></header>
    <p data-hint></p>
    <div class="solo-power" hidden aria-hidden="true">
      <i data-window></i><i data-ideal></i><i data-cursor></i>
    </div>
    <div class="solo-basket-actions">
      <button type="button" data-action="interact" aria-keyshortcuts="F"><span></span><kbd>F</kbd></button>
      <button type="button" data-action="shoot" aria-keyshortcuts="J"><span></span><kbd>J</kbd></button>
    </div>
    <p class="solo-shot-result" role="status" aria-live="polite"></p>`;
  parent.append(panel);
  const title = panel.querySelector("strong"), stat = panel.querySelector("[data-stat]");
  const hint = panel.querySelector("[data-hint]"), result = panel.querySelector("[role=status]");
  const meter = panel.querySelector(".solo-power"), band = meter.querySelector("[data-window]");
  const ideal = meter.querySelector("[data-ideal]"), cursor = meter.querySelector("[data-cursor]");
  const item = panel.querySelector("[data-action=interact]"), shoot = panel.querySelector("[data-action=shoot]");
  const itemText = item.querySelector("span"), shootText = shoot.querySelector("span");
  const listeners = new AbortController();
  const listen = (target, type, handler) => target.addEventListener(type, handler, { signal: listeners.signal });
  let game = null, input = null;
  const percent = ms => 100 * Math.max(0, Math.min(1, ms / METER_MS)) + "%";

  function modalOpen() {
    return Boolean(document.querySelector("dialog[open], .ride-panel:not([hidden])"));
  }
  function canUse() {
    return !panel.hidden && parent.classList.contains("is-walking") &&
      document.body.dataset.surface === "map" && !document.hidden && !modalOpen();
  }
  function cancel() {
    if (input === null && game?.phase !== "charging") return;
    input = null;
    actions.cancel();
  }
  function begin(source, at) {
    if (input !== null || shoot.hidden || !canUse()) return false;
    actions.begin(at);
    if (game?.phase !== "charging") return false;
    input = source;
    return true;
  }
  function release(source, at) {
    if (input !== source) return;
    input = null;
    if (canUse()) actions.release(at);
    else actions.cancel();
  }
  function hide() {
    cancel();
    panel.hidden = true;
  }
  function update(next, pose, now) {
    game = next;
    if (input !== null && (modalOpen() || game.phase !== "charging")) cancel();
    const phase = game.phase;
    const use = game.canInteract(pose);
    const atRack = Math.hypot(pose.x - BALL_RACK.x, pose.z - BALL_RACK.z);
    const farFromBall = phase === "loose" && game.shot &&
      Math.hypot(pose.x - game.shot.landing.x, pose.z - game.shot.landing.z) > 28;
    const preview = (phase === "held" || phase === "charging") ? game.preview(pose) : null;
    const offCourt = phase === "held" && !preview && atRack > 22;
    if ((phase === "rack" && !use && atRack > 6) || ((farFromBall || offCourt) && !use)) {
      if (!panel.hidden) hide();
      return;
    }
    panel.hidden = false;
    const label = actionLabels[preview?.kind];
    const charging = phase === "charging";
    text(title, phase === "rack" ? "篮球收纳筐" : label || "篮球练习");
    text(stat, phase === "rack" && !game.stats.attempts ? "" :
      "命中 " + game.stats.makes + "/" + game.stats.attempts + " · " + game.stats.points + " 分");
    item.hidden = !use || charging;
    shoot.hidden = !preview;
    if (use) text(itemText, itemLabels[use]);
    if (preview) {
      text(shootText, label);
      text(hint, preview.kind === "layup" ? "向篮下突破，轻点即可上篮。" : "按住后在绿区松手。跑向篮下时可轻点上篮。");
      const [early, late] = preview.window;
      band.style.left = percent(early);
      band.style.width = percent(late - early);
      ideal.style.left = percent(preview.ideal);
      cursor.style.left = percent(charging ? now - game.chargeAt : 0);
    } else if (phase === "rack") {
      text(hint, use ? "取一个球，到场上试投。" : "走到球筐旁取球。");
    } else if (phase === "held") {
      text(hint, "已持球，走进篮球场即可投篮。");
    } else if (phase === "flight") {
      text(hint, (actionLabels[game.shot?.kind] || "投篮") + "出手");
    } else if (phase === "loose") {
      text(hint, use === "recover" ? "可在这里收回场上的球。" :
        use === "pick" ? "球在脚边，捡起再投。" : "跟上落球，走近后捡球。");
    }
    meter.hidden = !preview;
    text(result, phase === "rack" ? "" : game.lastResult?.feedback ?? "");
  }

  listen(item, "click", () => { if (canUse() && !item.hidden) actions.interact(); });
  listen(shoot, "pointerdown", e => {
    if (e.button !== 0 || !begin(e.pointerId, e.timeStamp)) return;
    e.preventDefault();
    shoot.setPointerCapture(e.pointerId);
  });
  listen(shoot, "pointerup", e => release(e.pointerId, e.timeStamp));
  for (const type of ["pointercancel", "lostpointercapture"]) {
    listen(shoot, type, e => { if (input === e.pointerId) cancel(); });
  }
  listen(window, "keydown", e => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.isComposing ||
        e.target.closest?.("input, select, textarea, [contenteditable=true]")) return;
    const shootKey = e.code === "KeyJ" || (e.target === shoot && (e.code === "Space" || e.code === "Enter"));
    const itemKey = e.code === "KeyF";
    if ((!shootKey && !itemKey) || !canUse() || (shootKey ? shoot.hidden : item.hidden)) return;
    e.preventDefault();
    if (!e.repeat) {
      if (shootKey) begin(e.code, e.timeStamp);
      else actions.interact();
    }
  });
  listen(window, "keyup", e => {
    if (input === e.code) { e.preventDefault(); release(e.code, e.timeStamp); }
  });
  listen(window, "blur", cancel);
  listen(document, "visibilitychange", () => { if (document.hidden) cancel(); });
  listen(document, "focusin", () => { if (input !== null && modalOpen()) cancel(); });
  return { update, hide, dispose() { hide(); listeners.abort(); panel.remove(); } };
}

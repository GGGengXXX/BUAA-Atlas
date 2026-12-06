import { tdStages } from "../places/td-challenge.ts";

export function setupTDPanel() {
  const panel = document.querySelector("#td-challenge");
  if (!panel) return null;
  const $ = (id) => panel.querySelector(id);
  const count = $("#td-count"), stage = $("#td-stage"), hint = $("#td-hint");
  const progress = $("#td-progress"), action = $("#td-action"), actionLabel = $("#td-action-label");
  const forward = $("#td-forward"), left = $("#td-left"), right = $("#td-right"), exit = $("#td-leave");
  const marks = tdStages.map(({ name }) => {
    const mark = document.createElement("span");
    mark.title = name;
    progress.append(mark);
    return mark;
  });

  function update(challenge, point, routing) {
    const current = challenge?.current;
    const offer = current ? null : challenge?.offer(point);
    panel.hidden = !current && !offer;
    if (panel.hidden) return;
    const total = tdStages.length;
    count.textContent = `${challenge.completed}/${total} 关`;
    marks.forEach((mark, i) => {
      mark.classList.toggle("is-cleared", challenge.hasCleared(tdStages[i]));
      mark.classList.toggle("is-current", tdStages[i] === (current?.stage ?? offer?.stage));
    });
    const control = current?.control;
    const stepping = control === "left" || control === "right";
    const vault = control === "vault" && !current.armed;
    stage.textContent = offer?.complete ? "全线通关" : (current?.stage ?? offer.stage).name;
    action.hidden = current ? !vault : routing;
    actionLabel.textContent = current ? "翻越" : offer.complete ? "再挑战" :
      offer.ready ? offer.stage.action : "前往" + offer.stage.name;
    forward.hidden = control !== "forward";
    left.hidden = right.hidden = !stepping;
    left.dataset.next = String(control === "left" && !current?.armed);
    right.dataset.next = String(control === "right" && !current?.armed);
    exit.hidden = !current;

    let message = "完成器械挑战，沿东侧步道前往下一关。";
    if (offer?.complete) message = "六关全部完成。";
    if (routing) message = "步行前往起脚点。";
    if (current) {
      if (stepping) message = current.retry ? "踩错方向，回到起点。先踩左桩。" :
        current.armed ? "落稳后再踩下一桩。" : control === "left" ? "下一步踩左桩。" : "下一步踩右桩。";
      else if (control === "vault") message = vault ? "按 F 或空格，撑手翻过矮墙。" : "翻越中";
      else if (current.stage.name === "组合双杠") message = "按住 W，双手交替撑杠向前。";
      else if (current.stage.name === "连跳矮墙") message = "按住 W，走到下一道矮墙。";
      else if (control === "auto") message = "踩桩完成，落地。";
      else message = "按住 W 继续，松开可停在当前位置。";
    }
    if (hint.textContent !== message) hint.textContent = message;
  }
  return { update, action, forward, left, right, exit };
}

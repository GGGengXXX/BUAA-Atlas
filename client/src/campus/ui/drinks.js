import { drinks, shopAt, changeBag } from "../places/drinks.js";
import { bottle } from "../places/drinks-model.js";
import "../../styles/drinks.css";
export function setupDrinks() {
  const buy = document.querySelector("#drink-buy"),
    bagButton = document.querySelector("#drink-bag");
  const dialog = document.createElement("dialog");
  dialog.id = "drink-shop";
  dialog.setAttribute("aria-labelledby", "drink-title");
  document.body.append(dialog);
  const key = "atlas.drinks.v1";
  let bag = {},
    near,
    shop,
    selected = -1,
    stored = true;
  try {
    const data = JSON.parse(localStorage.getItem(key));
    drinks.forEach((_, i) => {
      if (Number.isSafeInteger(data?.[i]) && data[i] > 0) bag[i] = data[i];
    });
  } catch {
    stored = false;
  }
  function count() {
    const n = Object.values(bag).reduce((a, b) => a + b, 0);
    bagButton.hidden = !n;
    bagButton.textContent = "饮料包 · " + n;
  }
  count();
  function change(i, d) {
    bag = changeBag(bag, i, d);
    try {
      localStorage.setItem(key, JSON.stringify(bag));
      stored = true;
    } catch {
      stored = false;
    }
    count();
  }
  function action(parent, text, fn, cls = "") {
    const el = document.createElement("button");
    el.type = "button";
    el.className = cls;
    el.textContent = text;
    el.onclick = fn;
    parent.append(el);
    return el;
  }
  function render(message = "") {
    dialog.innerHTML =
      '<header><div><small></small><h2 id="drink-title"></h2></div></header><section></section><div class="checkout"><div role="status"></div></div>';
    dialog.querySelector("small").textContent = shop
      ? "友宝 UBOX　/　" + shop.dorm + " 公寓"
      : "校园漫游";
    dialog.querySelector("h2").textContent = shop ? "选一瓶饮料" : "我的饮料包";
    action(dialog.querySelector("header"), "关闭", () => dialog.close());
    const list = dialog.querySelector("section"),
      foot = dialog.querySelector(".checkout");
    drinks.forEach(([name, price, , , size], i) => {
      if (!shop && !bag[i]) return;
      const btn = action(list, "", () => {
        if (shop) {
          selected = i;
          render();
          listFocus(i);
        } else {
          change(i, -1);
          render("喝掉了" + name + "。");
          dialog.querySelector("button").focus();
        }
      });
      btn.append(bottle(i));
      const info = document.createElement("span");
      info.textContent = name;
      const sub = document.createElement("small");
      sub.textContent = shop
        ? size + "　¥" + price
        : "剩 " + bag[i] + " 瓶 · 喝一瓶";
      info.append(sub);
      btn.append(info);
      if (shop) btn.setAttribute("aria-pressed", String(i === selected));
    });
    function listFocus(i) {
      dialog
        .querySelectorAll("section button")
        [i]?.focus({ preventScroll: true });
    }
    foot.firstChild.textContent =
      message + (!stored ? " 本次记录仅在当前页面有效。" : "");
    if (shop) {
      const note = document.createElement("small");
      note.textContent = "模拟购买 · 示例价格，无需刷脸或付款";
      foot.append(note);
      const confirm = action(
        foot,
        selected < 0
          ? "请选择饮料"
          : "确认购买 " + drinks[selected][0] + "　¥" + drinks[selected][1],
        () => {
          if (selected < 0) return;
          const i = selected;
          selected = -1;
          change(i, 1);
          render(drinks[i][0] + " 已放入饮料包。");
          dialog.querySelector(".bag-link").focus();
        },
        "confirm",
      );
      confirm.disabled = selected < 0;
      action(foot, "查看饮料包", () => open(null), "bag-link");
    } else if (!Object.values(bag).some(Boolean))
      list.textContent = "饮料包空了";
  }
  function open(s) {
    shop = s;
    selected = -1;
    render();
    if (!dialog.open) dialog.showModal();
    dialog.querySelector("button").focus();
  }
  buy.onclick = () => {
    if (near) open(near);
  };
  bagButton.onclick = () => open(null);
  window.addEventListener("hashchange", () => dialog.close());
  return (x, z, y) => {
    near = shopAt(x, z, y);
    buy.hidden = !near;
    if (dialog.open && shop && near !== shop) dialog.close();
  };
}

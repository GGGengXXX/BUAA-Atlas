/** 首屏加载独立于三维模块，在下载和构建校园之前即可显示。 */
export function createStartupScreen(campus: string, shuttleArrival = false) {
  const screen = document.querySelector<HTMLElement>("#startup");
  const message = screen?.querySelector<HTMLElement>(".startup-message");
  const title = screen?.querySelector<HTMLElement>("h2");
  const note = screen?.querySelector<HTMLElement>(".startup-note");
  const retry = screen?.querySelector<HTMLButtonElement>(".startup-retry");
  const main = document.querySelector("main");
  // 乘校车跨校区已有专属转场，只在首次打开和普通校区切换时显示校园插画。
  if (screen && shuttleArrival) screen.hidden = true;
  // 保护正在初始化的界面，完成后恢复原先的可交互状态。
  const covered = [...document.body.children].filter((el): el is HTMLElement =>
    el instanceof HTMLElement && el !== screen && !["SCRIPT", "NOSCRIPT"].includes(el.tagName) && !el.inert);
  for (const el of covered) el.inert = true;
  main?.setAttribute("aria-busy", "true");
  if (message) message.textContent = `正在准备${campus}…`;
  if (retry) retry.onclick = () => location.reload();

  return {
    async ready() {
      if (message) message.textContent = "正在展开校园…";
      // 地图的首帧已在模块初始化时排入队列；跨过两帧再撤去遮罩，避免露出空白画布。
      await afterPaint();
      if (screen) screen.classList.add("is-leaving");
      main?.removeAttribute("aria-busy");
      for (const el of covered) el.inert = false;
      document.querySelector<HTMLCanvasElement>("#map")?.focus({ preventScroll: true });
      const remove = () => screen?.remove();
      screen?.addEventListener("transitionend", remove, { once: true });
      // 减少动态效果、后台页面或过渡被取消时也能清理，不留下遮挡层。
      window.setTimeout(remove, 500);
    },
    fail(error: unknown) {
      console.error("校园加载失败", error);
      if (screen) { screen.hidden = false; screen.dataset.state = "error"; }
      if (title) title.textContent = "校园暂时没能展开";
      if (message) message.textContent = "请检查网络连接，然后再试一次。";
      if (note) note.textContent = "重试会重新加载当前校区。";
      main?.removeAttribute("aria-busy");
      if (retry) { retry.hidden = false; retry.focus(); }
    },
  };
}

/** 让浏览器先绘制并启动 CSS 合成动画，再执行较重的场景初始化。 */
export function afterPaint(): Promise<void> {
  return new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
}

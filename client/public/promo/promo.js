const places = {
  main: ["主楼", "沿东门主轴走到老主楼的石阶前。", "像素角色沿广场步行走向北航主楼", "main"],
  campus: ["新主楼", "走上北侧大台阶，穿过二层中央广场，抬头看高位连桥。", "从斜上方俯瞰新主楼的塔楼、连桥和中央广场", "newmain-plaza"],
  library: ["图书馆", "从校园路绕到图书馆南门，看看临街的玻璃立面。", "从空中俯看北航图书馆和南侧入口", "library"],
  garden: ["绿园", "钻进树荫，在林间慢走一会儿。", "绿园树荫下的三维校园场景", "garden"],
};

const vehicles = {
  skateboard: "滑板",
  scooter: "滑板车",
  balance: "平衡车",
  bicycle: "自行车",
  "electric-bike": "电动车",
};

function bindSelector(group, select) {
  if (!group) return;
  const buttons = [...group.querySelectorAll("[data-choice]")];
  for (const button of buttons) {
    button.addEventListener("click", () => {
      for (const option of buttons) option.setAttribute("aria-pressed", String(option === button));
      select(button.dataset.choice);
    });
  }
}

const campus = document.querySelector('[data-gallery="places"]');
if (campus) {
  const campusImage = campus.querySelector("img");
  const campusTitle = campus.querySelector("[data-title]");
  const campusDescription = campus.querySelector("[data-description]");
  const destination = campus.querySelector("[data-destination]");
  const baseHref = destination.getAttribute("href").split("#")[0];
  bindSelector(document.querySelector('[data-select="places"]'), (key) => {
    const [title, description, alt, stop] = places[key];
    campusImage.src = "./media/" + key + ".webp";
    campusImage.alt = alt;
    campusTitle.textContent = title;
    campusDescription.textContent = description;
    destination.href = baseHref + "#walk=" + stop;
    destination.textContent = "前往" + title + " →";
  });
}

// 载具：左侧模型、右侧骑行视频与图标按钮始终对应同一种载具；卡片区可左右滑动切换。
const vehicleGallery = document.querySelector('[data-gallery="vehicles"]');
const vehicleGroup = document.querySelector('[data-select="vehicles"]');
if (vehicleGallery && vehicleGroup) {
  const order = Object.keys(vehicles);
  const buttons = [...vehicleGroup.querySelectorAll("[data-choice]")];
  const vehicleImage = vehicleGallery.querySelector("img");
  const vehicleTitle = vehicleGallery.querySelector("[data-title]");
  const vehicleIndex = vehicleGallery.querySelector("[data-index]");
  const ride = document.querySelector("[data-ride]");
  const rideVideo = ride?.querySelector("video");
  const rideTitle = ride?.querySelector("[data-ride-title]");
  const pair = document.querySelector('[data-swipe="vehicles"]');
  let current = buttons.find((b) => b.getAttribute("aria-pressed") === "true")?.dataset.choice ?? order[0];

  function selectVehicle(key, direction = 0) {
    if (!vehicles[key] || key === current) return;
    current = key;
    const title = vehicles[key];
    for (const button of buttons) button.setAttribute("aria-pressed", String(button.dataset.choice === key));
    vehicleImage.src = "./media/product-" + key + ".webp";
    vehicleImage.alt = "BUAA-Atlas 的" + title + "三维模型";
    vehicleTitle.textContent = title;
    vehicleIndex.textContent = order.indexOf(key) + 1 + " / " + order.length;
    if (rideVideo) {
      rideVideo.poster = "./media/ride-" + key + ".webp";
      rideVideo.dataset.src = "./media/ride-" + key + ".mp4";
      rideVideo.setAttribute("aria-label", "骑" + title + "沿东门主轴前行的演示");
      if (rideVideo.getAttribute("src")) rideVideo.src = rideVideo.dataset.src;
      rideTitle.textContent = title + " · 东门主轴";
      syncMotionFrames();
    }
    if (pair && direction) {
      pair.dataset.slide = direction > 0 ? "next" : "prev";
      pair.classList.remove("sliding");
      void pair.offsetWidth;
      pair.classList.add("sliding");
    }
  }
  function step(direction) {
    const i = order.indexOf(current);
    selectVehicle(order[(i + direction + order.length) % order.length], direction);
  }

  for (const button of buttons) {
    button.addEventListener("click", () => {
      const direction = Math.sign(order.indexOf(button.dataset.choice) - order.indexOf(current));
      selectVehicle(button.dataset.choice, direction);
    });
  }
  vehicleGroup.addEventListener("keydown", (event) => {
    const direction = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (!direction) return;
    event.preventDefault();
    step(direction);
    buttons.find((b) => b.dataset.choice === current)?.focus();
  });

  // 横向滑动（触屏或鼠标拖动）切换上一种 / 下一种载具；纵向滑动仍交给页面滚动。
  if (pair) {
    let start = null;
    pair.addEventListener("pointerdown", (event) => {
      if (event.button !== 0 || event.target.closest("button, a")) return;
      start = { x: event.clientX, y: event.clientY };
    });
    pair.addEventListener("pointerup", (event) => {
      if (!start) return;
      const dx = event.clientX - start.x, dy = event.clientY - start.y;
      start = null;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.2) step(dx < 0 ? 1 : -1);
    });
    pair.addEventListener("pointercancel", () => { start = null; });
    pair.addEventListener("dragstart", (event) => event.preventDefault());
    pair.addEventListener("animationend", () => pair.classList.remove("sliding"));
  }
}

const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

const storyVideo = document.querySelector("#video video");
const audioControl = document.querySelector(".audio-select");
if (storyVideo && audioControl) {
  const audioMenu = audioControl.querySelector("select");
  const audioTracks = storyVideo.audioTracks;

  function syncFilmAudio() {
    audioControl.hidden = !audioTracks || audioTracks.length !== audioMenu.options.length;
    if (audioControl.hidden) return;
    const enabled = Array.from(audioTracks).findIndex((track) => track.enabled);
    if (enabled !== -1) audioMenu.value = String(enabled);
  }

  storyVideo.addEventListener("loadedmetadata", syncFilmAudio);
  audioTracks?.addEventListener("change", syncFilmAudio);
  audioMenu.addEventListener("change", () => {
    if (audioControl.hidden) return;
    const selection = Number(audioMenu.value);
    for (const [index, track] of Array.from(audioTracks).entries()) {
      if (index !== selection) track.enabled = false;
    }
    audioTracks[selection].enabled = true;
  });
}
const motionFrames = new Map();
const motionThreshold = 0.35;
const motionObserver = new IntersectionObserver((entries) => {
  for (const entry of entries) {
    const frame = motionFrames.get(entry.target);
    if (!frame) continue;
    frame.inView = entry.intersectionRatio >= motionThreshold;
    frame.sync();
  }
}, { threshold: motionThreshold });

function syncMotionFrames() {
  for (const frame of motionFrames.values()) frame.sync();
}

for (const frame of document.querySelectorAll(".motion-frame")) {
  const video = frame.querySelector("video");
  const toggle = frame.querySelector(".motion-toggle");
  const subject = frame.dataset.motionLabel ??
    (frame.closest(".room-motion") ? "宿舍动画" : "骑行动画");
  let preference;

  const state = {
    inView: false,
    sync() {
      if (!state.inView || document.hidden ||
          !(preference ?? !reducedMotion.matches)) {
        video.pause();
        return;
      }
      if (!video.src) video.src = video.dataset.src;
      if (video.paused) video.play().catch(() => {});
    },
  };

  function syncButton() {
    toggle.toggleAttribute("data-playing", !video.paused);
    toggle.setAttribute("aria-label", (video.paused ? "播放" : "暂停") + subject);
  }

  toggle.addEventListener("click", () => {
    preference = video.paused;
    state.inView = true;
    state.sync();
  });
  video.addEventListener("play", syncButton);
  video.addEventListener("pause", syncButton);
  motionFrames.set(frame, state);
  motionObserver.observe(frame);
}

reducedMotion.addEventListener("change", syncMotionFrames);
document.addEventListener("visibilitychange", syncMotionFrames);

const copyPrompt = document.querySelector(".copy-prompt");
if (copyPrompt && navigator.clipboard?.writeText) {
  copyPrompt.hidden = false;
  copyPrompt.addEventListener("click", async () => {
    const status = document.querySelector(".copy-status");
    try {
      await navigator.clipboard.writeText(document.querySelector("#agent-prompt").textContent);
      status.textContent = "Copied";
      setTimeout(() => { status.textContent = ""; }, 2000);
    } catch {
      status.textContent = "请手动选中复制";
    }
  });
}

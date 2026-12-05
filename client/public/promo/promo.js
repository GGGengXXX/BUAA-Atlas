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

const vehicleGallery = document.querySelector('[data-gallery="vehicles"]');
if (vehicleGallery) {
  const vehicleImage = vehicleGallery.querySelector("img");
  const vehicleTitle = vehicleGallery.querySelector("[data-title]");
  bindSelector(document.querySelector('[data-select="vehicles"]'), (key) => {
    const title = vehicles[key];
    vehicleImage.src = "./media/product-" + key + ".webp";
    vehicleImage.alt = "BUAA-Atlas 的" + title + "三维模型";
    vehicleTitle.textContent = title;
  });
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

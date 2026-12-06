import { startSoloBasketball } from "../../basketball/solo-play.js";
import { planBuildings as defaultPlanBuildings, markOverhead as defaultMarkOverhead } from "../places/main/main-passages.js";
import { neighborhoodMapViews } from "../data/neighborhoods.js";
import { startWalking } from "./walk.js";
import { setupTDPanel } from "../ui/td-panel.js";
import { mountTransportPicker } from "./transport-picker.js";
import { bounds as defaultBounds, buildings as defaultBuildings, stops as defaultStops, projection as defaultProjection } from "../data/geography.js";
import { extent as defaultExtent, makeGround as defaultGround, makeTrees as defaultTrees, pathFor, inside } from "./terrain.js";
import { makeModel } from "./model.js";
import { createRemotePlayers } from "./remote-players.js";
import { session } from "../../net/session.ts";
import { createBeijingWeatherController } from "../../weather/beijing.ts";
import { mountWeatherPicker } from "../../weather/hud.ts";
import {
  createShuttleController, readShuttleArrival, saveShuttleTransfer, shuttleTransferUrl,
} from "../shuttle/controller.ts";
import { fadeShuttleTransfer, mountShuttleHud, showShuttleTransfer } from "../shuttle/hud.ts";

const clamp = (n, lo, hi) => Math.max(lo, Math.min(n, hi));
const halfPi = Math.PI / 2,
  bearing0 = 0.56,
  elevation0 = 0.69;
export function startMap({
  select,
  inspect,
  notify,
  status,
  skins,
  openExtra,
  openTravel,
  onArrival,
  onWalkPosition,
  campus,
}) {
  const { bounds, buildings, stops, projection, extent, makeGround, makeTrees,
    planBuildings, markOverhead, center, name, startId } = campus ?? {
    bounds: defaultBounds, buildings: defaultBuildings, stops: defaultStops,
    projection: defaultProjection, extent: defaultExtent, makeGround: defaultGround, makeTrees: defaultTrees,
    planBuildings: defaultPlanBuildings, markOverhead: defaultMarkOverhead,
    name: "学院路校区", startId: "main",
  };
  const canvas = document.querySelector("#map"),
    area = canvas.parentElement,
    markers = document.querySelector("#markers");
  const flat = document.createElement("canvas");
  flat.className = "flat-map";
  flat.setAttribute("aria-hidden", "true");
  flat.style.cssText =
    "position:absolute;inset:0;pointer-events:none;width:100%;height:100%;";
  canvas.after(flat);
  const ground = makeGround(),
    treePoints = makeTrees(),
    ctx = flat.getContext("2d");
  const v = {
    x: center?.[0] ?? 675,
    y: center?.[1] ?? 448,
    bearing: bearing0,
    tilt: elevation0,
    span: 540,
    trees: true,
  };
  let width = 0,
    height = 0,
    model,
    mode = "walk",
    active = startId,
    labels = true,
    frame = 0,
    motion = null,
    selectedRoof = null,
    ready = false;
  let renderError = false;
  try {
    model = makeModel(canvas, ground, treePoints, skins, schedule, campus);
  } catch (error) {
    console.info("三维渲染不可用，使用平面地图。", error);
    mode = "plan";
    renderError = true;
    v.bearing = 0;
    v.tilt = halfPi;
  }
  const remotes = model && !campus ? createRemotePlayers(model.scene) : null;
  if (!campus) session().events.on("update", () => schedule());
  const shuttleCampus = campus ? "shahe" : "xueyuan";
  const incomingShuttle = readShuttleArrival(shuttleCampus, {
    getItem: (key) => sessionStorage.getItem(key),
    removeItem: (key) => sessionStorage.removeItem(key),
  }, new URLSearchParams(location.search));
  const shuttle = model ? createShuttleController(shuttleCampus, incomingShuttle) : null;
  let transportPicker;
  const walker = startWalking({
    campus,
    shuttle,
    tdPanel: campus ? null : setupTDPanel(),
    schedule,
    onArrival,
    notify,
    onTransportChange: (nextMode) => transportPicker?.sync(nextMode),
    active: () => mode === "walk" && document.body.dataset.surface === "map",
    groundPoint: (x, y, floor) =>
      model?.groundPoint(x, y, width, height, floor),
  });
  const solo = model && !campus ? startSoloBasketball(model.scene, area, schedule, walker.frameTarget) : null;
  transportPicker = mountTransportPicker(area, canvas, walker.setTransport);
  const shuttleAction = (action) => (...args) => {
    const result = action?.(...args);
    schedule();
    return result;
  };
  const shuttleActions = {
    board: walker.boardShuttle, leave: walker.leaveShuttle,
    sit: shuttleAction(shuttle?.sit), stand: shuttleAction(shuttle?.stand),
    depart: shuttleAction(shuttle?.depart), cycle: shuttleAction(shuttle?.cycleSeat),
    view: shuttleAction(shuttle?.toggleView), speed: shuttleAction(shuttle?.toggleSpeed),
  };
  const shuttleHud = mountShuttleHud(shuttleCampus, shuttleActions, canvas);
  let resumeShuttle = Boolean(incomingShuttle);
  let changingCampus = false;
  const weatherController = createBeijingWeatherController(campus ? "shahe" : "xueyuan");
  if (incomingShuttle?.weather) {
    weatherController.setMode(incomingShuttle.weather.weather);
    weatherController.setTimeMode(incomingShuttle.weather.timeOfDay);
  }
  let firstWeatherSync = true;
  weatherController.subscribe((weatherState) => {
    model?.setWeather(weatherState, firstWeatherSync);
    firstWeatherSync = false;
    schedule();
  });
  const weatherPicker = mountWeatherPicker(area, canvas, weatherController);
  const flightHud = document.querySelector("#flight-hud");
  const flightHorizon = document.querySelector("#flight-horizon");
  const flightAlt = document.querySelector("#flight-alt");
  const flightSpd = document.querySelector("#flight-spd");
  const flightPit = document.querySelector("#flight-pit");
  const flightRol = document.querySelector("#flight-rol");
  const flightHdg = document.querySelector("#flight-hdg");
  const flightViewBtn = document.querySelector("#flight-view");
  const flightUpBtn = document.querySelector("#flight-up");
  const flightDownBtn = document.querySelector("#flight-down");
  const flightLevelBtn = document.querySelector("#flight-level");
  if (flightUpBtn && flightDownBtn) {
    for (const [btn, dir] of [[flightUpBtn, 1], [flightDownBtn, -1]]) {
      btn.onpointerdown = (e) => {
        e.preventDefault();
        btn.setPointerCapture(e.pointerId);
        walker.setFlightVertical(dir);
      };
      btn.onpointerup = btn.onpointercancel = () => {
        walker.setFlightVertical(0);
        canvas.focus({ preventScroll: true });
      };
    }
  }
  if (flightLevelBtn) {
    flightLevelBtn.onclick = () => {
      walker.levelFlight();
      canvas.focus({ preventScroll: true });
    };
  }
  if (flightViewBtn) {
    flightViewBtn.onclick = () => {
      walker.toggleCockpit();
      canvas.focus({ preventScroll: true });
    };
  }
  function updateFlightHud(state) {
    if (!flightHud) return;
    const f = state?.rideMode === "plane" ? state.flight : null;
    flightHud.hidden = !f;
    if (!f) return;
    const pitchDeg = Math.round((f.pitch * 180) / Math.PI);
    const rollDeg = Math.round((f.roll * 180) / Math.PI);
    const hdgDeg = (Math.round(((-f.yaw * 180) / Math.PI) % 360) + 360) % 360;
    const pitchPx = clamp((f.pitch / 1.05) * 14, -14, 14);
    flightHorizon?.setAttribute(
      "transform",
      `rotate(${(-f.roll * 180) / Math.PI} 24 24) translate(0 ${pitchPx.toFixed(1)})`,
    );
    if (flightAlt) flightAlt.textContent = `${Math.round(f.altitude)}m`;
    if (flightSpd) flightSpd.textContent = `${Math.round(f.airspeed * 3.6)}km/h`;
    if (flightPit) flightPit.textContent = `${pitchDeg > 0 ? "+" : ""}${pitchDeg}°`;
    if (flightRol) flightRol.textContent = rollDeg === 0 ? "0°" : `${rollDeg > 0 ? "L" : "R"}${Math.abs(rollDeg)}°`;
    if (flightHdg) flightHdg.textContent = `${String(hdgDeg).padStart(3, "0")}°`;
    if (flightViewBtn) flightViewBtn.textContent = state.eye ? "追尾" : "座舱";
  }
  let visible = true;
  const pins = new Map(),
    stopLookup = new Map(stops.map((s) => [s.id, s]));
  const mappedPlaces = [
    ...stops.filter((stop) => stop.mapMarker !== false),
    ...(campus ? [] : neighborhoodMapViews).map((place) => ({
      ...place,
      x: place.labelPoint?.[0] ?? place.point[0],
      y: place.labelPoint?.[1] ?? place.point[1],
      extra: true,
      buildingId: place.buildingId || place.id,
    })),
  ];
  for (const s of mappedPlaces) {
    const button = document.createElement("button");
    button.className = "marker";
    button.setAttribute("aria-label", "查看" + s.name);
    button.innerHTML = '<span class="point"></span>';
    button.append(!campus && s.id === "museum" ? "航空航天博物馆" : s.name);
    button.addEventListener("click", () =>
      s.extra ? openExtra(s.id) : select(s.id, false),
    );
    markers.append(button);
    pins.set(s.id, button);
  }
  const shapes = planBuildings.map((b) => {
    const p = pathFor(b.points);
    (b.holes || []).forEach((h) => p.addPath(pathFor(h)));
    return p;
  });
  function project(x, y, h = 0) {
    if (mode === "model") return model.project(x, y, h, width, height);
    let dx = x - v.x,
      dy = y - v.y,
      c = Math.cos(v.bearing),
      s = Math.sin(v.bearing),
      k = height / v.span;
    return [
      width / 2 + (dx * c - dy * s) * k,
      height / 2 + (dx * s + dy * c) * k,
    ];
  }
  function unproject(px, py) {
    let sx = ((px - width / 2) * v.span) / height,
      sy = ((py - height / 2) * v.span) / height / Math.sin(v.tilt),
      c = Math.cos(v.bearing),
      s = Math.sin(v.bearing);
    return [v.x + c * sx + s * sy, v.y - s * sx + c * sy];
  }
  function drawFlat() {
    const d = flat.width / width;
    ctx.setTransform(d, 0, 0, d, 0, 0);
    ctx.fillStyle = "#dce0d4";
    ctx.fillRect(0, 0, width, height);
    ctx.translate(width / 2, height / 2);
    ctx.scale(height / v.span, height / v.span);
    ctx.rotate(v.bearing);
    ctx.translate(-v.x, -v.y);
    ctx.drawImage(ground, extent.x, extent.y, extent.w, extent.h);
    if (v.trees) {
      for (const [x, y, r] of treePoints) {
        ctx.beginPath();
        ctx.arc(x, y, r * 0.82, 0, Math.PI * 2);
        ctx.fillStyle = "#89a67d";
        ctx.fill();
      }
    }
    for (let i = 0; i < shapes.length; i++) {
      const b = planBuildings[i],
        p = shapes[i],
        highlight =
          b.id === selectedRoof || (active === "newmain" && b.complexId);
      ctx.fillStyle = highlight
        ? "#c2a87a"
        : b.kind === "modern"
          ? "#b3b7b4"
          : b.kind === "housing"
            ? "#c9bcab"
            : "#c9c9ba";
      ctx.strokeStyle = highlight ? "#9e7949" : "#969e92";
      ctx.lineWidth = highlight ? 1.7 : 0.72;
      ctx.fill(p, "evenodd");
      ctx.stroke(p);
    }
    markOverhead?.(ctx);
  }
  function schedule() {
    if (!frame) frame = requestAnimationFrame(draw);
  }
  function completeShuttleArrival() {
    resumeShuttle = false;
    const url = new URL(location.href);
    url.searchParams.delete("shuttle");
    history.replaceState(null, "", url);
    fadeShuttleTransfer();
  }
  function draw(time) {
    frame = 0;
    if (!width || !height || !visible) return;
    if (motion) {
      const k = clamp((time - motion.time) / motion.duration, 0, 1),
        t = 1 - Math.pow(1 - k, 3);
      for (const name of Object.keys(motion.to))
        v[name] = motion.from[name] + (motion.to[name] - motion.from[name]) * t;
      if (k >= 1) motion = null;
    }
    flat.hidden = mode !== "plan";
    canvas.style.opacity = mode === "plan" ? "0" : "1";
    if (resumeShuttle && mode !== "walk") completeShuttleArrival();
    if (mode === "walk") {
      const state = walker.tick(time);
      updateFlightHud(state);
      shuttleHud.update(state.shuttle, Boolean(walker.canBoardShuttle()), true);
      onWalkPosition?.(state);
      const othersMoving = remotes?.update(time, session().others("campus"));
      const ballMoving = state.shuttle?.onboard ? (solo?.hide(), false) : solo?.update(state, time);
      const weatherLive = model.renderWalk(state, width, height, v.trees);
      if (resumeShuttle) completeShuttleArrival();
      if (!changingCampus && state.shuttle?.phase === "transfer") {
        const { weather, timeOfDay } = weatherController.state;
        const transfer = shuttle.transfer({ weather, timeOfDay });
        changingCampus = true;
        try {
          saveShuttleTransfer(sessionStorage, transfer);
        } catch {
          notify("浏览器未允许保存座位，将用默认座位接续行程。");
        }
        showShuttleTransfer(transfer.from, transfer.to);
        window.setTimeout(() => location.replace(shuttleTransferUrl(location.href, transfer)), 1500);
      }
      document.querySelector("#coords").textContent =
        (
          projection.originLat -
          state.z / projection.metersPerDegreeLat
        ).toFixed(5) +
        "° N  /  " +
        (
          projection.originLon +
          state.x / projection.metersPerDegreeLon
        ).toFixed(5) +
        "° E";
      if (state.live || othersMoving || ballMoving || weatherLive) schedule();
      return;
    }
    shuttleHud.update(undefined, false, false);
    const overviewLive = mode === "model" ? model.render(v, width, height) : (drawFlat(), false);
    const occupied = [],
      reserve = (el) => {
        const a = el.getBoundingClientRect(),
          o = area.getBoundingClientRect();
        return [
          a.left - o.left - 3,
          a.top - o.top - 3,
          a.right - o.left + 3,
          a.bottom - o.top + 3,
        ];
      };
    for (const sel of [
      ".map-title",
      ".compass-wrap",
      ".map-buttons",
      ".map-bottom",
    ])
      occupied.push(reserve(document.querySelector(sel)));
    const sOrder = [...mappedPlaces].sort(
      (a, b) => (b.id === active) - (a.id === active),
    );
    for (const s of sOrder) {
      const pin = pins.get(s.id);
      pin.classList.toggle("selected", s.id === active);
      pin.setAttribute("aria-pressed", String(s.id === active));
      const b = buildings.find((b) => b.id === s.buildingId),
        elev =
          mode === "model" ? (s.id === "newmain" ? 27 : b?.height || 0) + 4 : 0;
      const [cx, cy] = project(s.x, s.y, elev);
      const w = pin.dataset.pw ? Number(pin.dataset.pw) : 0;
      // Only measure once. Hidden labels are still keyboard-accessible through the catalog.
      if (!w) {
        pin.hidden = false;
        pin.dataset.pw = pin.offsetWidth;
      }
      const pw = Number(pin.dataset.pw),
        x = cx - pw / 2,
        y = cy - 29,
        box = [x - 2, y - 2, x + pw + 2, y + 27];
      let overlap = occupied.some(
        (r) => r[0] < box[2] && r[2] > box[0] && r[1] < box[3] && r[3] > box[1],
      );
      pin.hidden =
        !labels ||
        x < 1 ||
        y < 1 ||
        x + pw > width - 1 ||
        y + 23 > height - 1 ||
        overlap;
      if (!pin.hidden) {
        pin.style.transform =
          "translate(" + Math.round(x) + "px," + Math.round(y) + "px)";
        occupied.push(box);
      }
    }
    document
      .querySelector("#needle")
      .setAttribute(
        "transform",
        "rotate(" + (v.bearing * 180) / Math.PI + " 18 18)",
      );
    const ideal = (74 * v.span) / height;
    const meters = [5, 10, 20, 50, 100, 200, 500].reduce((a, b) =>
      Math.abs(b - ideal) < Math.abs(a - ideal) ? b : a,
    );
    document.querySelector("#scale-bar").style.width =
      (meters * height) / v.span + "px";
    document.querySelector("#scale-text").textContent = meters + " m";
    document.querySelector("#coords").textContent =
      (projection.originLat - v.y / projection.metersPerDegreeLat).toFixed(5) +
      "° N  /  " +
      (projection.originLon + v.x / projection.metersPerDegreeLon).toFixed(5) +
      "° E";
    if (motion || overviewLive) schedule();
  }
  function limit() {
    v.x = clamp(v.x, -15, bounds.width + 15);
    v.y = clamp(v.y, -15, bounds.height + 15);
    v.span = clamp(v.span, 65, 1900);
  }
  function animate(to) {
    const from = {};
    for (const k of Object.keys(to)) from[k] = v[k];
    motion = {
      from,
      to,
      time: performance.now(),
      duration: matchMedia("(prefers-reduced-motion: reduce)").matches
        ? 1
        : 370,
    };
    schedule();
  }
  function pan(dx, dy) {
    const a = unproject(0, 0),
      b = unproject(dx, dy);
    v.x += a[0] - b[0];
    v.y += a[1] - b[1];
    limit();
  }
  function zoom(factor, px = width / 2, py = height / 2) {
    if (mode === "walk") {
      walker.zoom(factor);
      return;
    }
    motion = null;
    const a = unproject(px, py);
    v.span = clamp(v.span * factor, 65, 1900);
    const b = unproject(px, py);
    v.x += a[0] - b[0];
    v.y += a[1] - b[1];
    limit();
    schedule();
  }
  function setMode(newMode) {
    if (shuttle?.isOnboard() && model && newMode !== "walk") return;
    if (newMode !== "plan" && !model) {
      notify("当前设备使用平面地图，可继续查看全部地标。");
      return;
    }
    if (newMode !== mode) {
      if (mode === "walk") {
        solo?.hide();
        transportPicker.close();
        weatherPicker.close();
        if (flightHud) flightHud.hidden = true;
        const [x, y] = walker.overview();
        v.x = x;
        v.y = y;
        v.span = 480;
        walker.stop();
      }
      mode = newMode;
      v.bearing = newMode === "model" ? bearing0 : 0;
      v.tilt = newMode === "model" ? elevation0 : halfPi;
      motion = null;
    }
    document
      .querySelectorAll("[data-mode]")
      .forEach((b) =>
        b.setAttribute("aria-pressed", String(b.dataset.mode === mode)),
      );
    area.classList.toggle("is-walking", mode === "walk");
    document.body.classList.toggle("is-walking", mode === "walk");
    document.querySelector(".map-tip span").textContent =
      mode === "walk"
        ? "WASD 移动 · 拖动环视 · 点路面前往"
        : "拖动平移 · 右键旋转 · 滚轮缩放";
    status(
      mode === "walk" ? "校园漫步" : mode === "model" ? "校园鸟瞰" : "平面地图",
    );
    schedule();
  }
  function resize() {
    const r = area.getBoundingClientRect();
    width = r.width;
    height = r.height;
    if (!ready) {
      if (!campus && width < 510) {
        v.x = 775;
        v.y = 326;
      }
      v.span =
        width < 510
          ? 540
          : Math.min(695, Math.max(495, (880 * height) / width));
      ready = true;
    }
    const d = Math.min(devicePixelRatio || 1, 2);
    flat.width = Math.round(width * d);
    flat.height = Math.round(height * d);
    model?.resize(width, height);
    schedule();
  }
  new ResizeObserver(resize).observe(area);
  resize();
  const activePointers = new Map();
  let sequence = null;
  const pos = (e) => {
    const r = canvas.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  };
  canvas.oncontextmenu = (e) => e.preventDefault();
  canvas.onpointerdown = (e) => {
    if (e.button > 2) return;
    motion = null;
    canvas.focus({ preventScroll: true });
    canvas.setPointerCapture(e.pointerId);
    const p = pos(e);
    activePointers.set(e.pointerId, p);
    if (activePointers.size === 1)
      sequence = { p, drag: false, rotate: e.button === 2 || e.shiftKey };
    else if (sequence) sequence.drag = true;
  };
  canvas.onpointermove = (e) => {
    if (!activePointers.has(e.pointerId) || !sequence) return;
    let old = activePointers.get(e.pointerId),
      p = pos(e),
      other = [...activePointers.entries()].find(
        ([id]) => id !== e.pointerId,
      )?.[1];
    activePointers.set(e.pointerId, p);
    if (other) {
      const d1 = Math.hypot(old[0] - other[0], old[1] - other[1]),
        d2 = Math.hypot(p[0] - other[0], p[1] - other[1]);
      if (d1 > 3 && d2 > 3)
        zoom(d1 / d2, (p[0] + other[0]) / 2, (p[1] + other[1]) / 2);
      if (mode !== "walk") pan((p[0] - old[0]) / 2, (p[1] - old[1]) / 2);
      schedule();
      return;
    }
    if (Math.hypot(p[0] - sequence.p[0], p[1] - sequence.p[1]) > 3)
      sequence.drag = true;
    if (sequence.drag) {
      if (mode === "walk") {
        walker.look(p[0] - old[0], p[1] - old[1]);
        return;
      }
      if (sequence.rotate) {
        v.bearing -= (p[0] - old[0]) * 0.007;
        if (mode === "model")
          v.tilt = clamp(v.tilt + (p[1] - old[1]) * 0.005, 0.27, 1.39);
      } else pan(p[0] - old[0], p[1] - old[1]);
      schedule();
    }
  };
  function pick(px, py) {
    if (mode === "walk") {
      walker.aim(px, py);
      return;
    }
    const groundPoint = unproject(px, py),
      c = Math.cos(v.bearing),
      s = Math.sin(v.bearing),
      ray = mode === "model" ? 1 / Math.tan(v.tilt) : 0;
    const ordered = [...buildings].sort((a, b) => b.height - a.height);
    for (const b of ordered) {
      const q = [
        groundPoint[0] + s * b.height * ray,
        groundPoint[1] + c * b.height * ray,
      ];
      if (!inside(q, b.points) || (b.holes || []).some((h) => inside(q, h)))
        continue;
      const stop =
        stops.find((p) => p.buildingId === b.id) ||
        (b.complexId && stopLookup.get("newmain"));
      if (stop) select(stop.id, false);
      else inspect(b);
      return;
    }
    const near = stops.find(
      (p) => Math.hypot(p.x - groundPoint[0], p.y - groundPoint[1]) < 17,
    );
    if (near) select(near.id, false);
  }
  canvas.onpointerup = (e) => {
    if (!activePointers.has(e.pointerId)) return;
    const p = pos(e);
    if (
      activePointers.size === 1 &&
      sequence &&
      !sequence.drag &&
      !sequence.rotate
    )
      pick(...p);
    activePointers.delete(e.pointerId);
    if (!activePointers.size) sequence = null;
  };
  canvas.onpointercancel = (e) => {
    activePointers.delete(e.pointerId);
    if (!activePointers.size) sequence = null;
  };
  canvas.addEventListener(
    "wheel",
    (e) => {
      e.preventDefault();
      zoom(Math.exp(clamp(e.deltaY, -190, 190) * 0.0018), ...pos(e));
    },
    { passive: false },
  );
  canvas.onkeydown = (e) => {
    if (mode === "walk") return;
    const k = e.key.toLowerCase();
    if (
      ![
        "arrowleft",
        "arrowright",
        "arrowup",
        "arrowdown",
        "q",
        "e",
        "+",
        "=",
        "-",
      ].includes(k)
    )
      return;
    e.preventDefault();
    motion = null;
    if (k === "q" || k === "e") v.bearing += k === "q" ? -0.15 : 0.15;
    else if (k === "+" || k === "=" || k === "-")
      zoom(k === "-" ? 1.2 : 1 / 1.2);
    else
      pan(
        k === "arrowleft" ? 35 : k === "arrowright" ? -35 : 0,
        k === "arrowup" ? 35 : k === "arrowdown" ? -35 : 0,
      );
    schedule();
  };
  document.querySelector("#zoom-in").onclick = () => zoom(0.78);
  document.querySelector("#zoom-out").onclick = () => zoom(1 / 0.78);
  document.querySelector("#north").onclick = () =>
    animate({ bearing: Math.round(v.bearing / (2 * Math.PI)) * 2 * Math.PI });
  document.querySelector("#rotate").onclick = () =>
    mode === "walk"
      ? walker.look(-70, 0)
      : animate({ bearing: v.bearing + Math.PI / 6 });
  document.querySelector("#walk-mini-open").onclick = openTravel;
  function fit() {
    if (mode === "walk") setMode("model");
    const pts = [
        [0, 0],
        [bounds.width, 0],
        [bounds.width, bounds.height],
        [0, bounds.height],
      ],
      c = Math.cos(v.bearing),
      s = Math.sin(v.bearing);
    const xx = pts.map(([x, y]) => x * c - y * s),
      yy = pts.map(([x, y]) => (x * s + y * c) * Math.sin(v.tilt));
    animate({
      x: bounds.width / 2,
      y: bounds.height / 2,
      span: Math.min(
        1900,
        Math.max(
          ((Math.max(...xx) - Math.min(...xx)) * height) / width,
          Math.max(...yy) - Math.min(...yy),
        ) * 1.04,
      ),
    });
  }
  document.querySelector("#overview").onclick = fit;
  document.querySelector("#labels-toggle").onchange = (e) => {
    labels = e.target.checked;
    schedule();
  };
  document.querySelector("#trees-toggle").onchange = (e) => {
    v.trees = e.target.checked;
    schedule();
  };
  document
    .querySelectorAll("[data-mode]")
    .forEach((b) => (b.onclick = () => setMode(b.dataset.mode)));
  canvas.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    model = null;
    setMode("plan");
    notify("三维渲染暂停，已切换到平面地图。");
  });
  window.addEventListener("keydown", (e) => {
    if (
      e.key.toLowerCase() !== "m" ||
      e.repeat ||
      shuttle?.isOnboard() ||
      document.body.dataset.surface !== "map" ||
      document.querySelector("dialog[open]") ||
      ["INPUT", "SELECT", "TEXTAREA"].includes(e.target.tagName)
    )
      return;
    e.preventDefault();
    openTravel();
  });
  setMode(mode);
  if (renderError)
    setTimeout(() => notify("此设备使用平面地图，可浏览全部地标。"), 500);
  return {
    /** 调试用：three 场景与渲染器。 */
    get debug() {
      return model?.debug;
    },
    shuttle: shuttle ? {
      ...shuttleActions,
      isOnboard: shuttle.isOnboard,
      snapshot: shuttle.snapshot,
      seek: shuttleAction(shuttle.seek),
    } : null,
    weather: {
      get state() {
        return weatherController.state;
      },
      setMode: (next) => weatherController.setMode(next),
      setTimeMode: (next) => weatherController.setTimeMode(next),
      refresh: () => weatherController.refresh(),
      snapshot: () => model?.weatherSnapshot?.() ?? null,
    },
    setMode,
    fit,
    stopWalking: walker.stop,
    setTransport: walker.setTransport,
    cameraView: walker.cameraView,
    toggleCockpit: walker.toggleCockpit,
    liftAction:walker.liftAction,
    useFurniture: walker.useFurniture,
    walkTrail: walker.walkTrail,
    playerPosition: walker.overview,
    setVisible(value) {
      visible = value;
      if (!visible) {
        solo?.hide();
        transportPicker.close();
        weatherPicker.close();
        walker.stop();
        motion = null;
      } else schedule();
    },
    followRoute(id, view) {
      if (!model) return false;
      setMode("walk");
      return walker.navigateTo(id, view);
    },
    walkTo(id, view) {
      if (shuttle?.isOnboard()) return;
      if (!model) {
        setMode("plan");
        walker.go(id, view);
        this.select(id, true);
        if (view?.point) this.focus(...view.point);
        return;
      }
      setMode("walk");
      walker.go(id, view);
      active = id;
      document.querySelector("#walk-title").textContent =
        view?.name || stopLookup.get(id)?.name || name;
      schedule();
    },
    select(id, focus = false) {
      active = id;
      const stop = stopLookup.get(id);
      selectedRoof = stop?.buildingId || null;
      if (focus && stop && mode === "walk") {
        this.walkTo(id);
        return;
      }
      if (focus && stop)
        animate({ x: stop.x, y: stop.y, span: Math.min(v.span, 235) });
      else schedule();
    },
    selectBuilding(b) {
      active = null;
      selectedRoof = b.id;
      schedule();
    },
    focus(x, y) {
      animate({ x, y, span: Math.min(v.span, 225) });
    },
    get mode() {
      return mode;
    },
  };
}

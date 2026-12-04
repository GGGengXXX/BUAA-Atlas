import { neighborhoodViews } from "./neighborhoods.js";
import * as T from "./vendor/three.module.min.js";
import { stops, buildings, roads, areas } from "./geography.js";
import { routeBetween, slideMove } from "./walk-network.js";

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const stations = Object.fromEntries(stops.map((s) => [s.id, s]));
// World x points east and z points south. Each shot looks back toward the real frontage.
const viewpoints = {
  main: { point: [960.5, 272.4], heading: 1.51 },
  library: { point: [683, 370], heading: 0.025 },
  newmain: { point: [938.7, 733], heading: 0.015 },
  museum: { point: [849, 579.5], heading: 0.02, pitch: 0.15 },
  gate: { point: [1063.8, 262.6], heading: Math.PI / 2 },
  square: { point: [658.6, 417.2], heading: -0.352, pitch: 0.32 },
  garden: { point: [585.4, 305.2], heading: 0.9914, pitch: 0.25 },
  gym: { point: [819.25, 680.99], heading: 1.49, pitch: 0.34 },
  stadium: { point: [491.2, 715.3], heading: 1.46, pitch: 0.31 },
  hall: { point: [932, 574.5], heading: 0.04, pitch: 0.19 },
};
for (const v of neighborhoodViews) viewpoints[v.id] = v;
const walkingPlaces = [
  ...stops.map((s) => ({
    ...s,
    point: viewpoints[s.id]?.point || s.approach,
    hasRecord: true,
  })),
  ...neighborhoodViews,
];
export function createStudent() {
  const group = new T.Group(),
    body = new T.Group();
  group.add(body);
  const cube = new T.BoxGeometry(1, 1, 1),
    mats = new Map();
  function part(parent, color, x, y, z, w, h, d) {
    if (!mats.has(color)) mats.set(color, new T.MeshLambertMaterial({ color }));
    const obj = new T.Mesh(cube, mats.get(color));
    obj.position.set(x, y, z);
    obj.scale.set(w, h, d);
    obj.castShadow = true;
    obj.receiveShadow = true;
    parent.add(obj);
    return obj;
  }
  const skin = "#ddad88",
    jacket = "#3d7090",
    trousers = "#384754",
    hair = "#3b322f";
  part(body, jacket, 0, 1.01, 0, 0.43, 0.49, 0.27);
  part(body, "#578caa", 0, 1.25, -0.11, 0.36, 0.1, 0.08);
  part(body, skin, 0, 1.47, -0.015, 0.295, 0.33, 0.27);
  part(body, hair, 0, 1.62, 0, 0.32, 0.11, 0.29);
  part(body, hair, 0, 1.51, 0.12, 0.31, 0.17, 0.07);
  part(body, hair, -0.112, 1.57, -0.12, 0.1, 0.09, 0.08);
  for (const s of [-1, 1])
    part(body, "#413733", s * 0.073, 1.49, -0.153, 0.029, 0.035, 0.018);
  part(body, "#b38d58", 0, 1.0, 0.2, 0.3, 0.34, 0.16);
  part(body, "#d5b480", 0, 0.94, 0.285, 0.23, 0.135, 0.035);
  const arms = [],
    legs = [];
  for (const s of [-1, 1]) {
    const arm = new T.Group();
    arm.position.set(s * 0.255, 1.22, 0);
    body.add(arm);
    part(arm, jacket, 0, -0.14, 0, 0.14, 0.28, 0.16);
    part(arm, skin, 0, -0.31, 0, 0.11, 0.15, 0.13);
    arms.push(arm);
    const leg = new T.Group();
    leg.position.set(s * 0.109, 0.79, 0);
    body.add(leg);
    part(leg, trousers, 0, -0.32, 0, 0.175, 0.64, 0.2);
    part(leg, "#e7e4d3", 0, -0.695, -0.03, 0.18, 0.15, 0.27);
    legs.push(leg);
  }
  const shade = document.createElement("canvas");
  shade.width = shade.height = 64;
  const c = shade.getContext("2d"),
    light = c.createRadialGradient(32, 32, 2, 32, 32, 32);
  light.addColorStop(0, "rgba(34,47,41,.42)");
  light.addColorStop(0.5, "rgba(35,47,40,.22)");
  light.addColorStop(1, "rgba(35,47,40,0)");
  c.fillStyle = light;
  c.fillRect(0, 0, 64, 64);
  const shadow = new T.Mesh(
    new T.PlaneGeometry(1.35, 1.05),
    new T.MeshBasicMaterial({
      map: new T.CanvasTexture(shade),
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.07;
  group.add(shadow);
  return {
    group,
    pose(x, z, yaw, phase, walking) {
      group.position.set(x, 0, z);
      group.rotation.y = yaw;
      body.position.y = walking ? Math.abs(Math.sin(phase)) * 0.038 : 0;
      for (let i = 0; i < 2; i++) {
        let a = walking ? Math.sin(phase + (i ? Math.PI : 0)) * 0.56 : 0;
        legs[i].rotation.x = a;
        arms[i].rotation.x = -a * 0.78;
      }
    },
  };
}
function setupMiniMap() {
  const cv = document.querySelector("#walk-mini"),
    ctx = cv.getContext("2d"),
    base = document.createElement("canvas");
  base.width = 240;
  base.height = 174;
  return function draw(x, z, yaw) {
    const w = cv.width,
      h = cv.height,
      k = 0.81;
    const b = base.getContext("2d");
    b.setTransform(k, 0, 0, k, w / 2 - x * k, h / 2 - z * k);
    b.fillStyle = "#cbd8be";
    b.fillRect(x - w / k, z - h / k, (w * 2) / k, (h * 2) / k);
    function polygon(pts, color) {
      b.fillStyle = color;
      b.beginPath();
      pts.forEach(([p, q], i) => (i ? b.lineTo(p, q) : b.moveTo(p, q)));
      b.closePath();
      b.fill();
    }
    for (const a of areas)
      if (a.kind === "water" || a.kind === "park")
        polygon(a.points, a.kind === "water" ? "#8eb8b6" : "#a9bf9e");
    for (const r of roads) {
      b.strokeStyle = r.kind === "path" ? "#edf0d9" : "#f5f2e5";
      b.lineWidth = Math.max(2, r.width);
      b.beginPath();
      r.points.forEach(([p, q], i) => (i ? b.lineTo(p, q) : b.moveTo(p, q)));
      b.stroke();
    }
    for (const item of buildings) polygon(item.points, "#9baca2");
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(base, 0, 0);
    ctx.save();
    ctx.translate(w / 2, h / 2);
    ctx.rotate(-yaw);
    ctx.beginPath();
    ctx.moveTo(0, -12);
    ctx.lineTo(7, 8);
    ctx.lineTo(0, 5);
    ctx.lineTo(-7, 8);
    ctx.closePath();
    ctx.fillStyle = "#e9773f";
    ctx.strokeStyle = "#fff";
    ctx.lineWidth = 2.5;
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  };
}
export function startWalking({
  schedule,
  interact,
  groundPoint,
  notify,
  active,
}) {
  let x = 940,
    z = 272,
    bearing = 1.62,
    avatarYaw = 1.62,
    phase = 0,
    distance = 12.5,
    pitch = 0.28,
    eye = false;
  let path = [],
    keys = new Set(),
    last = 0,
    nextMini = 0,
    walking = false,
    activeId = "",
    thumb = null,
    lastZone = null,
    currentCustom = null;
  const $ = (s) => document.querySelector(s),
    mini = setupMiniMap(),
    hint = $("#walk-interact");
  function stop() {
    keys.clear();
    path = [];
    thumb = null;
    walking = false;
    last = 0;
    $("#walk-stick").style.transform = "";
  }
  function go(id, custom) {
    const s = stations[id];
    const view = custom || viewpoints[id];
    const pos = view?.point || s?.approach;
    if (!pos) return;
    currentCustom = custom || null;
    [x, z] = pos;
    bearing = view?.heading ?? 0.6;
    avatarYaw = bearing;
    distance = view?.distance ?? (id === "newmain" ? 14 : 9.4);
    pitch = view?.pitch ?? 0.28;
    eye = false;
    stop();
    nextMini = 0;
    schedule();
  }
  function look(dx, dy) {
    bearing -= dx * 0.006;
    pitch = clamp(pitch + dy * 0.003, -0.14, 0.85);
    schedule();
  }
  function zoom(f) {
    distance = clamp(distance * f, 3, 28);
    schedule();
  }
  function cameraView() {
    eye = !eye;
    schedule();
  }
  function aim(px, py) {
    const hit = groundPoint(px, py);
    if (!hit) return;
    const route = routeBetween([x, z], hit);
    if (!route || route.length < 2) {
      notify("请点道路或广场上的可达位置");
      return;
    }
    path = route.slice(1);
    schedule();
  }
  function key(e, down) {
    const k = e.key.toLowerCase();
    if (
      ![
        "w",
        "a",
        "s",
        "d",
        "arrowleft",
        "arrowright",
        "arrowup",
        "arrowdown",
        "shift",
        "q",
        "e",
        "v",
        "f",
        " ",
      ].includes(k)
    )
      return false;
    if (down) {
      keys.add(k);
      if (!e.repeat) {
        if (k === "v") cameraView();
        if ((k === "f" || k === " ") && activeId) interact(activeId);
      }
    } else keys.delete(k);
    e.preventDefault();
    schedule();
    return true;
  }
  function tick(time) {
    let dt = last ? Math.min(0.05, (time - last) / 1000) : 0.016;
    last = time;
    const rotation = Number(keys.has("e")) - Number(keys.has("q"));
    bearing += rotation * dt * 1.7;
    let front =
      Number(keys.has("w") || keys.has("arrowup")) -
      Number(keys.has("s") || keys.has("arrowdown")) -
      (thumb?.y || 0);
    let side =
      Number(keys.has("d") || keys.has("arrowright")) -
      Number(keys.has("a") || keys.has("arrowleft")) +
      (thumb?.x || 0);
    let dx = 0,
      dz = 0,
      speed = keys.has("shift") ? 8.2 : 4.15,
      movingManually = Math.hypot(front, side) > 0.025;
    if (movingManually) {
      path = [];
      const len = Math.max(1, Math.hypot(front, side));
      dx =
        ((side * Math.cos(bearing) - front * Math.sin(bearing)) / len) *
        speed *
        dt;
      dz =
        ((-side * Math.sin(bearing) - front * Math.cos(bearing)) / len) *
        speed *
        dt;
    } else if (path.length) {
      let [a, b] = path[0],
        len = Math.hypot(a - x, b - z);
      if (len < 0.18) {
        path.shift();
      } else {
        const d = Math.min(len, speed * 1.45 * dt);
        dx = ((a - x) * d) / len;
        dz = ((b - z) * d) / len;
      }
    }
    const before = [x, z];
    if (dx || dz) {
      [x, z] = slideMove([x, z], dx, dz);
      if (path.length && Math.hypot(x - before[0], z - before[1]) < 0.001)
        path = [];
    }
    walking = Math.hypot(x - before[0], z - before[1]) > 0.002;
    if (walking) {
      avatarYaw = Math.atan2(before[0] - x, before[1] - z);
      phase += dt * (speed > 5 ? 12 : 8);
    }
    if (time >= nextMini || !lastZone) {
      mini(x, z, bearing);
      nextMini = time + 110;
      const nearest = (
        currentCustom ? [currentCustom, ...walkingPlaces] : walkingPlaces
      )
        .map((s) => [s, Math.hypot(s.point[0] - x, s.point[1] - z)])
        .sort((a, b) => a[1] - b[1])[0];
      lastZone = nearest[0].name;
      const atHall = nearest[0].id === "265006591";
      activeId =
        (nearest[0].hasRecord || atHall) && nearest[1] < (atHall ? 30 : 64)
          ? nearest[0].id
          : "";
      $("#walk-location").textContent = lastZone + "附近";
      hint.hidden = !activeId;
      document.querySelector("#walk-title").textContent = lastZone;
      hint.textContent = activeId
        ? atHall
          ? "参观学生服务大厅"
          : "查看" + lastZone + "实景"
        : "";
    }
    const live = Boolean(walking || rotation || movingManually || path.length);
    if (!live) last = 0;
    return {
      x,
      z,
      bearing,
      avatarYaw,
      phase,
      walking,
      eye,
      distance,
      pitch,
      live,
    };
  }
  const joy = $("#walk-pad"),
    stick = $("#walk-stick");
  function joystick(e) {
    const r = joy.getBoundingClientRect();
    let x = (e.clientX - r.left - r.width / 2) / (r.width * 0.38),
      y = (e.clientY - r.top - r.height / 2) / (r.height * 0.38);
    const len = Math.max(1, Math.hypot(x, y));
    thumb = { x: x / len, y: y / len };
    stick.style.transform =
      "translate(" + thumb.x * 21 + "px," + thumb.y * 21 + "px)";
    schedule();
  }
  joy.onpointerdown = (e) => {
    joy.setPointerCapture(e.pointerId);
    joystick(e);
  };
  joy.onpointermove = (e) => {
    if (joy.hasPointerCapture(e.pointerId)) joystick(e);
  };
  joy.onpointerup = joy.onpointercancel = () => {
    thumb = null;
    stick.style.transform = "";
    schedule();
  };
  hint.onclick = () => {
    if (activeId) interact(activeId);
  };
  $("#walk-view").onclick = cameraView;
  window.addEventListener("keydown", (e) => {
    if (
      active() &&
      !document.querySelector("dialog[open]") &&
      !["INPUT", "SELECT", "TEXTAREA"].includes(e.target.tagName) &&
      !(e.target.tagName === "BUTTON" && e.key === " ")
    )
      key(e, true);
  });
  window.addEventListener("keyup", (e) => {
    if (active()) key(e, false);
  });
  window.addEventListener("blur", stop);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stop();
  });
  return {
    go,
    look,
    zoom,
    aim,
    tick,
    stop,
    cameraView,
    overview: () => [x, z],
    get bearing() {
      return bearing;
    },
  };
}

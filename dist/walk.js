import { tdStationAt } from "./td-course.js";
import { drawDormBasementPlan, northPlazaFloor } from "./north-plaza.js";
import { walkingHeight } from "./walking-height.js";
import {
  campusWalkingRoads as roads,
  planBuildings,
  markOverhead,
} from "./main-passages.js";
import { neighborhoodViews } from "./neighborhoods.js";
import { stops, areas } from "./geography.js";
import { routeBetween, slideMove } from "./walk-network.js";

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const stations = Object.fromEntries(stops.map((s) => [s.id, s]));
// World x points east and z points south. Each shot looks back toward the real frontage.
const viewpoints = {
  main: { point: [920.3, 274.2], heading: 1.31, distance: 4.8, pitch: 0.15 },
  library: { point: [683, 370], heading: 0.025 },
  newmain: {
    point: [940.2, 606.3],
    heading: -3.03,
    overviewDistance: 68,
    pitch: 0.26,
  },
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
    floor: viewpoints[s.id]?.floor || 0,
    hasRecord: true,
  })),
  ...neighborhoodViews,
];
function setupMiniMap() {
  const cv = document.querySelector("#walk-mini"),
    ctx = cv.getContext("2d"),
    base = document.createElement("canvas");
  base.width = 240;
  base.height = 174;
  return function draw(x, z, yaw, path, floor) {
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
    for (const item of planBuildings) {
      polygon(
        item.points,
        item.kind === "housing"
          ? "#c68391"
          : item.kind === "gym"
            ? "#76adb3"
            : "#d39a69",
      );
      for (const hole of item.holes || []) polygon(hole, "#cbd8be");
    }
    markOverhead(b);
    if (floor < -1.9 && x < 510 && z < 205) drawDormBasementPlan(b);
    if (path.length) {
      b.beginPath();
      b.moveTo(x, z);
      for (const [px, pz] of path) b.lineTo(px, pz);
      b.lineWidth = 4 / k;
      b.strokeStyle = "#f3f4d8";
      b.stroke();
      b.lineWidth = 2 / k;
      b.strokeStyle = "#137e76";
      b.stroke();
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(base, 0, 0);
    if (document.getElementById("labels-toggle").checked) {
      ctx.font = 'bold 16px "Microsoft YaHei",sans-serif';
      ctx.lineWidth = 3;
      ctx.strokeStyle = "#f4eee0";
      ctx.fillStyle = "#4c5049";
      const occupied = [];
      for (const p of walkingPlaces) {
        const anchor = p.labelPoint || p.point;
        const px = w / 2 + (anchor[0] - x) * k,
          py = h / 2 + (anchor[1] - z) * k;
        if (
          px < 8 ||
          py < 16 ||
          px > w - 14 ||
          py > h - 12 ||
          Math.hypot(px - w / 2, py - h / 2) < 26
        )
          continue;
        const text = p.name.split(" · ")[0],
          tw = ctx.measureText(text).width;
        const left = clamp(px - tw / 2, 4, w - tw - 4);
        if (
          occupied.some(
            (r) =>
              left < r[0] + r[2] + 3 &&
              left + tw > r[0] - 3 &&
              Math.abs(py - r[1]) < 18,
          )
        )
          continue;
        ctx.strokeText(text, left, py);
        ctx.fillText(text, left, py);
        occupied.push([left, py, tw]);
        if (occupied.length === 2) break;
      }
    }
    ctx.fillStyle = "#1e3542";
    ctx.fillRect(w - 22, 3, 19, 22);
    ctx.fillStyle = "#e6f0e2";
    ctx.font = "bold 16px sans-serif";
    ctx.fillText("N", w - 18, 20);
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
  onArrival,
  groundPoint,
  notify,
  active,
}) {
  let x = 940,
    z = 272,
    floor = 0,
    bearing = 1.62,
    avatarYaw = 1.62,
    targetYaw = avatarYaw,
    phase = 0,
    motion = 0,
    velocityX = 0,
    velocityZ = 0,
    distance = 12.5,
    isoDistance = 12.5,
    pitch = 0.28,
    cameraMode = "follow",
    preferredCamera = null;
  let path = [],
    keys = new Set(),
    last = 0,
    nextMini = 0,
    walking = false,
    thumb = null,
    lastZone = null,
    currentCustom = null,
    destinationName = "",
    arrival = null,
    trackHeading = true;
  const $ = (s) => document.querySelector(s),
    mini = setupMiniMap();
  function stop() {
    keys.clear();
    arrival = null;
    path = [];
    thumb = null;
    walking = false;
    velocityX = velocityZ = motion = 0;
    targetYaw = avatarYaw;
    last = 0;
    $("#walk-stick").style.transform = "";
  }
  function arrivalCamera(view) {
    distance = clamp(view?.distance ?? 4.6, 3.2, 6);
    isoDistance = view?.overviewDistance ?? distance;
    pitch = view?.pitch ?? 0.19;
    setCamera(
      view?.explicitCamera ||
        preferredCamera ||
        (view?.overviewDistance ? "iso" : "follow"),
    );
  }
  function go(id, custom) {
    const s = stations[id];
    const view = custom || viewpoints[id];
    const pos = view?.point || s?.approach;
    if (!pos) return;
    currentCustom = custom || null;
    [x, z] = pos;
    floor =
      northPlazaFloor(x, z, view?.floor || 0) ||
      walkingHeight(x, z, view?.floor || 0);
    bearing = view?.heading ?? 0.6;
    // Face the arriving visitor at the main square; turn toward the first step.
    avatarYaw = id === "main" ? bearing + Math.PI - 0.42 : bearing;
    arrivalCamera(view);
    if (cameraMode === "iso") bearing += 0.53;
    stop();
    nextMini = 0;
    schedule();
  }
  function look(dx, dy) {
    trackHeading = false;
    bearing -= dx * 0.006;
    pitch = clamp(pitch + dy * 0.003, -0.14, 0.85);
    schedule();
  }
  function zoom(f) {
    if (cameraMode === "iso") isoDistance = clamp(isoDistance * f, 3, 150);
    else distance = clamp(distance * f, 3, 36);
    schedule();
  }
  function setCamera(mode) {
    cameraMode = mode;
  }
  function cameraView() {
    const order = ["follow", "iso", "eye"];
    preferredCamera = order[(order.indexOf(cameraMode) + 1) % order.length];
    setCamera(preferredCamera);
    schedule();
  }
  function aim(px, py) {
    const hit = groundPoint(px, py, floor);
    if (!hit) return;
    navigate(hit.point, "目的地", null, hit.floor);
  }
  function finishArrival() {
    if (!arrival) return;
    const { id, view } = arrival;
    arrival = null;
    currentCustom = view?.name && view?.point ? view : null;
    arrivalCamera(view);
    bearing = (view?.heading ?? bearing) + (cameraMode === "iso" ? 0.53 : 0);
    targetYaw = avatarYaw = bearing;
    nextMini = 0;
    onArrival?.(id);
  }
  function navigate(
    target,
    label = "目的地",
    arrivalInfo = null,
    endFloor = arrivalInfo?.view?.floor || 0,
  ) {
    const route = routeBetween([x, z], target, floor, endFloor);
    if (!route) {
      notify("这个位置无法步行到达，请点入口外的路面");
      return false;
    }
    arrival = arrivalInfo;
    if (route.length < 2) {
      path = [];
      finishArrival();
      notify("已在" + label);
      schedule();
      return true;
    }
    velocityX = velocityZ = 0;
    path = route.slice(1);
    trackHeading = true;
    destinationName = label;
    nextMini = 0;
    schedule();
    return true;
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
      ].includes(k)
    )
      return false;
    if (down) {
      keys.add(k);
      if (!e.repeat) {
        if (k === "v") cameraView();
      }
    } else keys.delete(k);
    e.preventDefault();
    schedule();
    return true;
  }
  function tick(time) {
    let dt = last ? Math.min(0.15, Math.max(0, (time - last) / 1000)) : 0.016;
    last = time;
    const rotation = Number(keys.has("e")) - Number(keys.has("q"));
    if (rotation) trackHeading = false;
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
      dz = 0;
    const input = Math.hypot(front, side);
    const movingManually = input > 0.015;
    const stickAmount = thumb ? Math.hypot(thumb.x, thumb.y) : 0;
    const speed = keys.has("shift")
      ? 5.8
      : 2.65 + 3.15 * clamp((stickAmount - 0.78) / 0.22, 0, 1);
    if (movingManually || (!path.length && (velocityX || velocityZ))) {
      if (movingManually) {
        path = [];
        arrival = null;
      }
      const norm = Math.max(1, input);
      const targetX =
        ((side * Math.cos(bearing) - front * Math.sin(bearing)) * speed) / norm;
      const targetZ =
        ((-side * Math.sin(bearing) - front * Math.cos(bearing)) * speed) /
        norm;
      const blend = 1 - Math.exp(-(movingManually ? 14 : 26) * dt);
      velocityX += (targetX - velocityX) * blend;
      velocityZ += (targetZ - velocityZ) * blend;
      if (!movingManually && Math.hypot(velocityX, velocityZ) < 0.025)
        velocityX = velocityZ = 0;
      dx = velocityX * dt;
      dz = velocityZ * dt;
    } else if (path.length) {
      let [a, b] = path[0],
        len = Math.hypot(a - x, b - z);
      if (len < 0.00001) {
        path.shift();
        if (!path.length) finishArrival();
      } else {
        const d = Math.min(len, 4.0 * dt);
        dx = ((a - x) * d) / len;
        dz = ((b - z) * d) / len;
      }
    }
    const before = [x, z];
    if (dx || dz) {
      [x, z] = slideMove([x, z], dx, dz, floor);
      floor = northPlazaFloor(x, z, floor) || walkingHeight(x, z, floor);
      if (
        path.length &&
        dt > 0 &&
        Math.hypot(x - before[0], z - before[1]) < 0.000001
      ) {
        path = [];
        arrival = null;
        notify("前方有障碍，请重新选择目标");
      }
    }
    const travelled = Math.hypot(x - before[0], z - before[1]);
    walking = travelled > 0.0001;
    const speedOnGround = dt > 0 ? travelled / dt : 0;
    const amplitude = clamp(speedOnGround / 4.5, 0, 1);
    motion += (amplitude - motion) * (1 - Math.exp(-16 * dt));
    if (!walking && motion < 0.006) motion = 0;
    if (walking) {
      targetYaw = Math.atan2(before[0] - x, before[1] - z);
      phase += travelled * (3.9 - 1.12 * amplitude);
      if (trackHeading && path.length && cameraMode !== "iso") {
        const turn = targetYaw - bearing;
        bearing +=
          Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-4 * dt));
      }
    }
    const turn = Math.atan2(
      Math.sin(targetYaw - avatarYaw),
      Math.cos(targetYaw - avatarYaw),
    );
    avatarYaw += turn * (1 - Math.exp(-16 * dt));
    if (time >= nextMini || !lastZone) {
      mini(x, z, bearing, path, floor);
      const cancel = $("#walk-cancel");
      cancel.hidden = !path.length;
      if (path.length) {
        let metres = 0,
          prev = [x, z];
        for (const p of path) {
          metres += Math.hypot(p[0] - prev[0], p[1] - prev[1]);
          prev = p;
        }
        $("#walk-progress").textContent =
          destinationName + " · " + Math.ceil(metres) + " 米";
      } else $("#walk-progress").textContent = "";
      nextMini = time + 110;
      const nearest = (
        currentCustom ? [currentCustom, ...walkingPlaces] : walkingPlaces
      )
        .filter((s) => (s.floor || 0) < -1.9 === floor < -1.9)
        .map((s) => [
          s,
          Math.hypot(
            s.point[0] - x,
            s.point[1] - z,
            2 * ((s.floor || 0) - floor),
          ),
        ])
        .sort((a, b) => a[1] - b[1])[0];
      lastZone = nearest[0].name;
      const station = tdStationAt(x, z);
      $("#walk-location").textContent = station
        ? "TD走廊 · " + station.name
        : floor < -1.9
          ? "地下一层 · " +
            (nearest[0].id === "north-dorm-b1"
              ? "十三楼纪念门斗"
              : lastZone.replace("负一层", "").split(" · ")[0])
          : (floor >= 5.2 ? "二层平台 · " : "") + lastZone + "附近";
      document.querySelector("#walk-title").textContent = lastZone;
    }
    const live = Boolean(
      walking ||
        motion ||
        velocityX ||
        velocityZ ||
        Math.abs(turn) > 0.005 ||
        rotation ||
        movingManually ||
        path.length,
    );
    if (!live) {
      last = 0;
      $("#walk-cancel").hidden = true;
      $("#walk-progress").textContent = "";
      mini(x, z, bearing, path, floor);
    }
    return {
      x,
      z,
      bearing,
      avatarYaw,
      floor,
      phase,
      motion,
      clock: motion ? time / 1000 : 0,
      walking,
      eye: cameraMode === "eye",
      iso: cameraMode === "iso",
      path,
      distance: cameraMode === "iso" ? isoDistance : distance,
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
    const radius = Math.hypot(x, y);
    const scale = radius > 0.1 ? clamp((radius - 0.1) / 0.9, 0, 1) / radius : 0;
    thumb = { x: x * scale, y: y * scale };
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
  $("#walk-cancel").onclick = () => {
    path = [];
    arrival = null;
    nextMini = 0;
    schedule();
  };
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
    walkTrail(points, view) {
      path = points.slice(1);
      arrival = { id: view.id, view };
      destinationName = view.name;
      trackHeading = true;
      nextMini = 0;
      schedule();
    },
    navigateTo(id, custom) {
      const place = custom || viewpoints[id] || stations[id];
      const target = place?.point || place?.approach;
      if (!target) return false;
      return navigate(
        target,
        custom?.name || stations[id]?.name || place.name,
        { id, view: place },
      );
    },
    look,
    zoom,
    aim,
    tick,
    stop,
    cameraView,
    overview: () => [x, z, floor],
    get bearing() {
      return bearing;
    },
  };
}

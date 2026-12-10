import { drawDormBasementPlan } from "../places/north/north-plaza.js";
import {
  campusWalkingRoads,
  planBuildings as defaultPlanBuildings,
  markOverhead as defaultMarkOverhead,
} from "../places/main/main-passages.js";
import { areas as defaultAreas, bounds as defaultBounds, campusOutline as defaultOutline } from "../data/geography.js";

// The travel map shares metre coordinates with the walk controller.
export function travelMap(container, position, visit, visitPoint, choices, campus) {
  const { areas, bounds, campusOutline, roads, planBuildings, markOverhead } = campus ?? {
    areas: defaultAreas, bounds: defaultBounds, campusOutline: defaultOutline,
    roads: campusWalkingRoads, planBuildings: defaultPlanBuildings, markOverhead: defaultMarkOverhead,
  };
  const canvas = document.createElement("canvas");
  canvas.width = bounds.width;
  canvas.height = bounds.height;
  canvas.setAttribute("aria-label", "校园传送地图。方向键选择地点，回车传送。");
  canvas.tabIndex = 0;
  container.append(canvas);
  const base = document.createElement("canvas");
  base.width = canvas.width;
  base.height = canvas.height;
  const g = base.getContext("2d"),
    ctx = canvas.getContext("2d");
  const trace = (points) => {
    g.beginPath();
    points.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  };
  const polygon = (points, color) => {
    trace(points);
    g.closePath();
    g.fillStyle = color;
    g.fill();
  };
  g.fillStyle = "#e3e8db";
  g.fillRect(0, 0, base.width, base.height);
  polygon(campusOutline, "#eff0dd");
  for (const a of areas)
    polygon(
      a.points,
      {
        park: "#abe0a6",
        grass: "#bcdca8",
        water: "#72bbb9",
        pitch: "#9ac4a8",
        stadium: "#99c2b8",
      }[a.kind] || "#d3dfba",
    );
  for (const road of roads) {
    if (road.context) continue;
    trace(road.points);
    g.lineWidth = road.width + 1;
    g.lineCap = "round";
    g.lineJoin = "round";
    g.strokeStyle = road.kind === "path" ? "#fcfaf0" : "#b6bcac";
    g.stroke();
  }
  for (const b of planBuildings) {
    const path = new Path2D();
    for (const ring of [b.points, ...(b.holes || [])]) {
      ring.forEach(([x, y], i) => (i ? path.lineTo(x, y) : path.moveTo(x, y)));
      path.closePath();
    }
    const fill =
      b.kind === "housing"
        ? "#e3a2a2"
        : b.kind === "gym"
          ? "#86bdc2"
          : b.kind === "modern"
            ? "#d99e68"
            : "#e4bc82";
    g.fillStyle = fill;
    g.fill(path, "evenodd");
    g.lineWidth = 1.8;
    g.strokeStyle = "#8c8b77";
    g.stroke(path);
  }
  markOverhead?.(g);
  let selected = null,
    labelHits = [];
  let zoom = 1,
    centerX = canvas.width / 2,
    centerY = canvas.height / 2;
  const clamp = (n, a, b) => Math.max(a, Math.min(n, b));
  const bounded = () => {
    centerX = clamp(
      centerX,
      canvas.width / (2 * zoom),
      canvas.width - canvas.width / (2 * zoom),
    );
    centerY = clamp(
      centerY,
      canvas.height / (2 * zoom),
      canvas.height - canvas.height / (2 * zoom),
    );
  };
  function draw() {
    ctx.setTransform(
      zoom,
      0,
      0,
      zoom,
      canvas.width / 2 - centerX * zoom,
      canvas.height / 2 - centerY * zoom,
    );
    ctx.drawImage(base, 0, 0);
    if (!campus && (
      (position?.[2] < -1.9 && position[0] < 510 && position[1] < 205) ||
      selected?.id.startsWith("north-dorm-")
    ))
      drawDormBasementPlan(ctx);
    const placed = [];
    labelHits = [];
    for (const p of choices) {
      const [x, y] = p.mapPoint;
      ctx.beginPath();
      ctx.arc(x, y, p === selected ? 10 : 6, 0, 2 * Math.PI);
      ctx.fillStyle = p === selected ? "#d26132" : "#255e54";
      ctx.fill();
      ctx.lineWidth = 2.8;
      ctx.strokeStyle = "white";
      ctx.stroke();
    }
    const priority = [
      "north-dorm-b1",
      "south-20",
      "newmain-stairs",
      "basketball-rack",
      "court-north",
      "td-line",
      "bakery",
      "main",
      "gate",
      "north-passage",
      "newmain",
      "garden",
      "stadium",
      "library",
      "265006591",
    ];
    const rank = (p) =>
      p === selected
        ? -1
        : priority.includes(p.id)
          ? priority.indexOf(p.id)
          : priority.length;
    const order = [...choices].sort((a, b) => rank(a) - rank(b));
    const labelHeight = 28 / Math.sqrt(zoom);
    ctx.font = "600 " + 22 / Math.sqrt(zoom) + "px Microsoft YaHei,sans-serif";
    ctx.textBaseline = "middle";
    for (const p of order) {
      const label = p.name
          .split(" · ")[0]
          .replace("北京航空航天博物馆", "航空航天博物馆"),
        w = ctx.measureText(label).width + 12;
      const x = Math.max(
          2,
          Math.min(canvas.width - w - 2, p.mapPoint[0] - w / 2),
        ),
        y = p.mapPoint[1] - labelHeight - 8 / zoom;
      if (
        placed.some(
          (r) =>
            x < r.x + r.w + 8 &&
            x + w > r.x - 8 &&
            y < r.y + labelHeight + 2 &&
            y + labelHeight + 2 > r.y,
        )
      )
        continue;
      placed.push({ x, y, w });
      labelHits.push({ x, y, w, h: labelHeight, p });
      ctx.fillStyle = p === selected ? "#265a50" : "rgba(255,255,245,.87)";
      ctx.fillRect(x, y, w, labelHeight);
      ctx.fillStyle = p === selected ? "white" : "#2c443e";
      ctx.fillText(label, x + 6, y + labelHeight / 2);
    }
    if (position) {
      const [x, y] = position;
      ctx.beginPath();
      ctx.arc(x, y, 8, 0, Math.PI * 2);
      ctx.fillStyle = "#f16b3d";
      ctx.fill();
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = 3;
      ctx.stroke();
    }
  }
  function pointAt(e) {
    const r = canvas.getBoundingClientRect();
    return [
      centerX + (((e.clientX - r.left) / r.width - 0.5) * canvas.width) / zoom,
      centerY + (((e.clientY - r.top) / r.height - 0.5) * canvas.height) / zoom,
    ];
  }
  function changeZoom(next, around) {
    const old = zoom;
    zoom = clamp(next, 1, 4);
    if (around) {
      centerX = around[0] + ((centerX - around[0]) * old) / zoom;
      centerY = around[1] + ((centerY - around[1]) * old) / zoom;
    }
    bounded();
    draw();
  }
  const controls = document.createElement("div");
  controls.className = "travel-controls";
  container.append(controls);
  for (const [title, label, action] of [
    ["放大校园地图", "＋", () => changeZoom(zoom * 1.5)],
    ["缩小校园地图", "−", () => changeZoom(zoom / 1.5)],
    ["校区全览", "全览", () => changeZoom(1)],
  ]) {
    const b = document.createElement("button");
    b.type = "button";
    b.title = title;
    b.setAttribute("aria-label", title);
    b.textContent = label;
    b.onclick = action;
    controls.append(b);
  }
  canvas.onwheel = (e) => {
    e.preventDefault();
    changeZoom(zoom * Math.exp(-e.deltaY * 0.002), pointAt(e));
  };
  let drag = null;
  canvas.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0) return;
    canvas.setPointerCapture(e.pointerId);
    drag = {
      x: e.clientX,
      y: e.clientY,
      cx: centerX,
      cy: centerY,
      moved: false,
    };
  };
  canvas.onpointermove = (e) => {
    if (!drag || !canvas.hasPointerCapture(e.pointerId)) return;
    const dx = e.clientX - drag.x,
      dy = e.clientY - drag.y;
    if (Math.hypot(dx, dy) < 5 && !drag.moved) return;
    drag.moved = true;
    const r = canvas.getBoundingClientRect();
    centerX = drag.cx - (dx * canvas.width) / r.width / zoom;
    centerY = drag.cy - (dy * canvas.height) / r.height / zoom;
    bounded();
    draw();
  };
  canvas.onpointercancel = () => {
    drag = null;
  };
  canvas.onpointerup = (e) => {
    if (!drag) return;
    const moved = drag.moved;
    drag = null;
    if (moved) return;
    const rect = canvas.getBoundingClientRect(),
      [x, y] = pointAt(e);
    const label = labelHits.find(
      (r) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h,
    );
    if (label) {
      visit(label.p.id);
      return;
    }
    const items = choices
      .map((p) => ({ p, d: Math.hypot(p.mapPoint[0] - x, p.mapPoint[1] - y) }))
      .sort((a, b) => a.d - b.d);
    if (
      items[0]?.d <
      Math.min(16, Math.max(7, (10 * canvas.width) / rect.width / zoom))
    ) {
      visit(items[0].p.id);
      return;
    }
    visitPoint([+x.toFixed(2), +y.toFixed(2)]);
  };
  canvas.onkeydown = (e) => {
    if (e.key === "Enter" && selected) {
      e.preventDefault();
      visit(selected.id);
      return;
    }
    if (!["ArrowRight", "ArrowLeft", "ArrowDown", "ArrowUp"].includes(e.key))
      return;
    e.preventDefault();
    const forward = e.key === "ArrowRight" || e.key === "ArrowDown";
    const next = selected ? choices.indexOf(selected) + (forward ? 1 : -1) : 0;
    selected = choices[(next + choices.length) % choices.length];
    [centerX, centerY] = selected.mapPoint;
    bounded();
    draw();
    document.querySelector("#map-message").textContent = selected.name;
  };
  draw();
  canvas.focus({ preventScroll: true });
}

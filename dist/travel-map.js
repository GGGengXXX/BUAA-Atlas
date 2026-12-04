import { drawDormBasementPlan } from "./north-plaza.js";
import { rockeryFootprint } from "./garden-rockery.js";
import {
  campusWalkingRoads as roads,
  planBuildings,
  markOverhead,
} from "./main-passages.js";
import { areas, bounds, campusOutline } from "./geography.js";

// The travel map shares metre coordinates with the walk controller.
export function travelMap(container, position, visit, follow) {
  const canvas = document.createElement("canvas"),
    readout = document.createElement("div");
  canvas.width = bounds.width;
  canvas.height = bounds.height;
  canvas.setAttribute("aria-label", "校园目的地地图，亦可在地点列表中选择");
  readout.className = "travel-destination";
  container.append(canvas, readout);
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
  polygon(rockeryFootprint, "#92958e");
  for (const road of roads) {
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
  markOverhead(g);
  let choices = [],
    selected = null,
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
    if (
      (position?.[2] < -1.9 && position[0] < 510 && position[1] < 205) ||
      selected?.id.startsWith("north-dorm-")
    )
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
      "newmain-stairs",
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
    ctx.font = "600 22px Microsoft YaHei,sans-serif";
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
        y = p.mapPoint[1] - 36;
      if (
        placed.some(
          (r) =>
            x < r.x + r.w + 8 &&
            x + w > r.x - 8 &&
            y < r.y + 30 &&
            y + 30 > r.y,
        )
      )
        continue;
      placed.push({ x, y, w });
      labelHits.push({ x, y, w, p });
      ctx.fillStyle = p === selected ? "#265a50" : "rgba(255,255,245,.87)";
      ctx.fillRect(x, y, w, 28);
      ctx.fillStyle = p === selected ? "white" : "#2c443e";
      ctx.fillText(label, x + 6, y + 14);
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
  function pick(p) {
    selected = p;
    readout.replaceChildren();
    const title = document.createElement("strong");
    title.textContent = p.name;
    readout.append(title);
    for (const [label, fn] of [
      ["到这里", visit],
      ["走过去", follow],
    ]) {
      if (!fn) continue;
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = label;
      button.onclick = () => fn(p.id);
      readout.append(button);
    }
    draw();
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
      (r) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + 28,
    );
    if (label) {
      pick(label.p);
      return;
    }
    const items = choices
      .map((p) => ({ p, d: Math.hypot(p.mapPoint[0] - x, p.mapPoint[1] - y) }))
      .sort((a, b) => a.d - b.d);
    if (items[0]?.d < Math.max(14, (20 * canvas.width) / rect.width / zoom))
      pick(items[0].p);
  };
  return (items) => {
    choices = items.filter((p) => p.mapPoint);
    selected = null;
    readout.replaceChildren();
    draw();
  };
}

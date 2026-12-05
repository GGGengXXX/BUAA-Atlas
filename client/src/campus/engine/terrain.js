import { campusWalkingRoads as roads, planBuildings } from "../places/main/main-passages.js";
import { areas, buildings, campusOutline, bounds, trees } from "../data/geography.js";

import { contextRoads } from "../data/context-roads.js";
import { paving, roadEdgeWidth } from "../kit/paving.js";

export function inside([x, y], ring) {
  let result = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [a, b] = ring[i],
      [c, d] = ring[j];
    if (b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a)
      result = !result;
  }
  return result;
}
export function pathFor(points) {
  const path = new Path2D();
  points.forEach(([x, y], i) => (i ? path.lineTo(x, y) : path.moveTo(x, y)));
  path.closePath();
  return path;
}
function rng(seed) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
const pad = 110;
export const extent = {
  x: -pad,
  y: -pad,
  w: bounds.width + 2 * pad,
  h: bounds.height + 2 * pad,
};
export function makeGround() {
  const canvas = document.createElement("canvas"),
    res = 2.4;
  canvas.width = Math.round(extent.w * res);
  canvas.height = Math.round(extent.h * res);
  const c = canvas.getContext("2d");
  c.scale(res, res);
  c.translate(pad, pad);
  const fill = (points, color) => {
    c.fillStyle = color;
    c.fill(pathFor(points));
  };
  c.fillStyle = "#d7e2df";
  c.fillRect(-pad, -pad, extent.w, extent.h);
  c.strokeStyle = "#d0d7cb";
  c.lineWidth = 0.6;
  for (let i = 0; i < Math.max(extent.w, extent.h); i += 32) {
    c.beginPath();
    c.moveTo(i, -pad);
    c.lineTo(i, extent.h);
    c.moveTo(-pad, i);
    c.lineTo(extent.w, i);
    c.stroke();
  }
  fill(campusOutline, "#95ab83");
  const random = rng(1630);
  c.save();
  c.clip(pathFor(campusOutline));
  for (let i = 0; i < 24000; i++) {
    c.fillStyle =
      random() > 0.5 ? "rgba(253,249,208,.09)" : "rgba(86,118,68,.07)";
    c.fillRect(
      random() * bounds.width,
      random() * bounds.height,
      1 + random() * 5,
      1 + random() * 3,
    );
  }
  c.restore();
  const surfaceColor = (key) => `rgb(${paving[key].color.join(",")})`;
  const colors = {
    park: "#819e76",
    grass: "#8ca576",
    water: "#75b4c1",
    square: surfaceColor("square"),
    track: "#c7c8bc",
    soccer: "#78a16e",
    basketball: "#aa8a77",
    tennis: "#82a899",
    volleyball: "#9ba99b",
    pitch: "#95ac87",
  };
  function court(area) {
    const points = area.points;
    let angle = 0,
      len = 0;
    points.forEach(([x, y], i) => {
      let [a, b] = points[(i + 1) % points.length];
      let d = Math.hypot(a - x, b - y);
      if (d > len) {
        len = d;
        angle = Math.atan2(b - y, a - x);
      }
    });
    const cos = Math.cos(angle),
      sin = Math.sin(angle),
      projected = points.map(([x, y]) => [
        x * cos + y * sin,
        -x * sin + y * cos,
      ]);
    let xs = projected.map((p) => p[0]),
      ys = projected.map((p) => p[1]);
    let x0 = Math.min(...xs),
      x1 = Math.max(...xs),
      y0 = Math.min(...ys),
      y1 = Math.max(...ys);
    c.save();
    c.clip(pathFor(points));
    c.rotate(angle);
    c.translate((x0 + x1) / 2, (y0 + y1) / 2);
    let w = x1 - x0 - 3,
      h = y1 - y0 - 3;
    c.strokeStyle = "#e6e9d1";
    c.lineWidth = 0.65;
    if (area.kind === "track") {
      // The field boundary includes the apron. Inset the oval inside that surveyed perimeter.
      // Lanes follow the surveyed oval infield below. This polygon also covers the grandstand apron.
      c.restore();
      return;
    } else if (area.kind === "soccer") {
      if (points.length > 18) {
        w = Math.min(104, w);
        h = Math.min(65, h);
      }
      for (let x = -w / 2; x < w / 2; x += w / 12) {
        c.fillStyle = "rgba(239,244,204,.11)";
        c.fillRect(x, -h / 2, w / 24, h);
      }
      c.strokeRect(-w / 2, -h / 2, w, h);
      c.beginPath();
      c.arc(0, 0, Math.min(w, h) * 0.13, 0, Math.PI * 2);
      c.stroke();
      for (const s of [-1, 1]) {
        c.strokeRect(
          (s * w) / 2 - (s === 1 ? w * 0.15 : 0),
          -h * 0.29,
          w * 0.15,
          h * 0.58,
        );
        c.strokeRect(
          (s * w) / 2 - (s === 1 ? w * 0.05 : 0),
          -h * 0.14,
          w * 0.05,
          h * 0.28,
        );
      }
    } else {
      const parts = Math.max(
        1,
        Math.round(w / (area.kind === "basketball" ? 28 : 26)),
      );
      const cw = w / parts;
      for (let i = 0; i < parts; i++) {
        const x = -w / 2 + i * cw + 0.7;
        c.strokeRect(x, -h / 2 + 0.7, cw - 1.4, h - 1.4);
        c.beginPath();
        c.moveTo(x + cw / 2, -h / 2);
        c.lineTo(x + cw / 2, h / 2);
        c.stroke();
        if (area.kind === "basketball") {
          c.beginPath();
          c.arc(x + cw / 2, 0, 2, 0, 7);
          c.stroke();
        } else if (area.kind === "tennis") {
          c.strokeRect(x + cw * 0.17, -h * 0.36, cw * 0.66, h * 0.72);
        }
      }
    }
    if (area.kind === "soccer") {
      c.beginPath();
      c.moveTo(0, -h / 2);
      c.lineTo(0, h / 2);
      c.stroke();
    }
    c.restore();
  }
  for (const a of areas) {
    if (a.kind === "soccer" && a.points.length > 18) {
      const oval = pathFor(a.points);
      c.strokeStyle = "#527aa2";
      c.lineWidth = 16;
      c.stroke(oval);
      for (let j = 7; j >= 1; j--) {
        c.strokeStyle = "#d2dce0";
        c.lineWidth = j * 2 + 0.24;
        c.stroke(oval);
        c.strokeStyle = "#577fa3";
        c.lineWidth = j * 2 - 0.37;
        c.stroke(oval);
      }
    }
    fill(a.points, colors[a.kind] || "#becbb3");
    if (
      ["track", "soccer", "basketball", "tennis", "volleyball"].includes(a.kind)
    )
      court(a);
  }
  for (const b of planBuildings) {
    const p = pathFor(b.points);
    (b.holes || []).forEach((h) => p.addPath(pathFor(h)));
    c.lineWidth = 4;
    c.strokeStyle = "#d6d4c8";
    c.stroke(p);
    c.fillStyle = "#c4c6ba";
    c.fill(p, "evenodd");
  }
  c.lineJoin = "round";
  c.lineCap = "round";
  function roadLine(r, color, w) {
    c.beginPath();
    r.points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.strokeStyle = color;
    c.lineWidth = w;
    c.stroke();
  }
  const sidewalk = surfaceColor("sidewalk"), path = surfaceColor("path");
  const asphalt = surfaceColor("asphalt");
  for (const r of roads) roadLine(r, sidewalk, r.width + roadEdgeWidth(r));
  for (const r of roads) if (r.kind === "path") roadLine(r, path, r.width);
  for (const r of roads) if (r.kind !== "path") roadLine(r, asphalt, r.width);
  for (const r of contextRoads) roadLine(r, sidewalk, r.width + 1.3);
  for (const r of contextRoads) roadLine(r, "#646867", r.width);
  c.setLineDash([4, 5]);
  for (const r of roads)
    if (r.kind === "street" && r.width >= 8) roadLine(r, "#d6d7c9", 0.6);
  c.setLineDash([]);
  return canvas;
}
export function makeTrees() {
  // Recorded positions plus explicitly representative canopy in mapped green spaces and along roads.
  const mask = document.createElement("canvas");
  mask.width = bounds.width;
  mask.height = bounds.height;
  const c = mask.getContext("2d", { willReadFrequently: true });
  c.fillStyle = "white";
  c.fill(pathFor(campusOutline));
  c.fillStyle = "black";
  c.strokeStyle = "black";
  for (const a of areas)
    if (!["grass", "park"].includes(a.kind)) c.fill(pathFor(a.points));
  for (const b of buildings) {
    c.lineWidth = 6;
    const p = pathFor(b.points);
    c.fill(p);
    c.stroke(p);
  }
  for (const r of roads) {
    c.lineWidth = r.width + 2;
    c.beginPath();
    r.points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.stroke();
  }
  const pixels = c.getImageData(0, 0, mask.width, mask.height).data,
    random = rng(52021);
  const result = [],
    used = new Set();
  function plant(x, y, recorded = false) {
    let key = Math.floor(x / 7) + "," + Math.floor(y / 7);
    if (x < 0 || x >= mask.width || y < 0 || y >= mask.height || used.has(key))
      return;
    if (
      !recorded &&
      pixels[4 * (Math.floor(x) + Math.floor(y) * mask.width)] < 235
    )
      return;
    used.add(key);
    result.push([x, y, 3.1 + random() * 2.4, random()]);
  }
  trees.forEach((p) => plant(p[0], p[1], true));
  for (const a of areas.filter((a) => ["park", "grass"].includes(a.kind))) {
    const xs = a.points.map((p) => p[0]),
      ys = a.points.map((p) => p[1]);
    const x0 = Math.min(...xs),
      x1 = Math.max(...xs),
      y0 = Math.min(...ys),
      y1 = Math.max(...ys);
    for (let x = x0; x < x1; x += 8)
      for (let y = y0; y < y1; y += 8) {
        let pos = [x + random() * 7, y + random() * 7];
        if (random() < 0.64 && inside(pos, a.points)) plant(...pos);
      }
  }
  for (const r of roads.filter((r) => r.kind !== "path"))
    for (let i = 1; i < r.points.length; i++) {
      const [x, y] = r.points[i - 1],
        [a, b] = r.points[i];
      const dx = a - x,
        dy = b - y,
        l = Math.hypot(dx, dy);
      for (let k = 5; k < l; k += 12 + random() * 5) {
        for (const s of [-1, 1])
          if (random() < 0.76) {
            const off = s * (r.width / 2 + 3.1);
            plant(
              x + (dx * k) / l - (dy / l) * off,
              y + (dy * k) / l + (dx / l) * off,
            );
          }
      }
    }
  // 校友之家南入口实景可见西侧一株高冠乔木。位置与树高按照片估算。
  result.push([854, 52.2, 10.5, 0.29]);
  return result;
}

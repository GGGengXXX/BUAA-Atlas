import * as T from "three";
import { newMainRoofHeight } from "./newmain-stairs.js";

// 北航 2020 年出入口通告确认 A–G 座的 2–6 层联通。
// https://news.buaa.edu.cn/info/1010/52474.htm
// 2019 年考场图第 11 页标示二层中央广场两侧的四段桥与南侧连接。
// https://yzb.buaa.edu.cn/kaochangjiaoshishiyi2019.pdf#page=11
// 走廊宽度、座间接合与 3–6 层标高按 OSM 轮廓估计，室内尺寸未实测。
export const NEW_MAIN_CONCOURSE_FLOORS = [
  { floor: 2, height: newMainRoofHeight },
  { floor: 3, height: 9.0 },
  { floor: 4, height: 12.7 },
  { floor: 5, height: 16.4 },
  { floor: 6, height: 20.1 },
];

// 坐标轴与中心广场及现有架空桥一致，u 向东，v 向南。
const originX = 939.9, originZ = 597.3;
const angle = Math.atan2(2.2, 61.0);
const c = Math.cos(angle), s = Math.sin(angle);
const world = (u, v) => [originX + c * u + s * v, originZ - s * u + c * v];
const local = (x, z) => [
  (x - originX) * c - (z - originZ) * s,
  (x - originX) * s + (z - originZ) * c,
];
const west = -83.7, east = 69.6, south = 165;
const half = 1.65, ceiling = 2.95, epsilon = 1e-7;
const nodes = {
  G: [-48, 30], northwest: [west, 30], westNorth: [west, 76.82],
  F: [west, 95], westSouth: [west, 117.625], E: [west, 144], southwest: [west, south],
  D: [-1.305, south], southeast: [east, south], C: [east, 144], eastSouth: [east, 117.69],
  B: [east, 95], eastNorth: [east, 76.5], northeast: [east, 30], A: [39.5, 30],
};
const landings = "GFEDCBA";
const aroundCourt = Object.keys(nodes);
const mouths = [
  { id: "bridgeWestNorth", join: "westNorth", wing: "F", point: [-68.95, 76.82], deck: [-33.5, 76.82] },
  { id: "bridgeWestSouth", join: "westSouth", wing: "F", point: [-69.1, 117.625], deck: [-33.8, 117.625] },
  { id: "bridgeEastNorth", join: "eastNorth", wing: "B", point: [59.6, 76.5], deck: [35.7, 76.5] },
  { id: "bridgeEastSouth", join: "eastSouth", wing: "B", point: [59.45, 117.69], deck: [35.25, 117.69] },
  { id: "bridgeSouth", join: "D", wing: "D", point: [-1.305, 153.35], deck: [-1.305, 123] },
];
const bridgeEnds = new Set(mouths.map(({ id }) => id));
for (const { id, point } of mouths) nodes[id] = point;

function link(from, to) {
  const a = nodes[from], b = nodes[to];
  const horizontal = a[1] === b[1];
  const axis = horizontal ? 0 : 1;
  const low = a[axis] < b[axis] ? from : to;
  const high = low === from ? to : from;
  const lo = nodes[low][axis] - (bridgeEnds.has(low) ? 0 : half);
  const hi = nodes[high][axis] + (bridgeEnds.has(high) ? 0 : half);
  return {
    from, to, a, b,
    rect: horizontal ? [lo, a[1] - half, hi, a[1] + half] : [a[0] - half, lo, a[0] + half, hi],
  };
}

const spine = aroundCourt.slice(1).map((to, i) => link(aroundCourt[i], to));
const secondFloor = [...spine, ...mouths.map(({ join, id }) => link(join, id))];
export const NEW_MAIN_CONCOURSE_LINKS = spine.map(({ from, to, a, b }) => ({
  from, to, start: world(...a), end: world(...b),
}));
export const NEW_MAIN_CONCOURSE_BRIDGES = mouths.map(({ wing, point, deck }) => ({
  wing, point: world(...point), deckPoint: world(...deck),
}));

export function newMainConcourseHeight(floor) {
  return NEW_MAIN_CONCOURSE_FLOORS.find((entry) => entry.floor === floor)?.height ?? null;
}

export function newMainConcourseFloorAtHeight(y) {
  return NEW_MAIN_CONCOURSE_FLOORS.find(({ height }) => Math.abs(y - height) <= 0.24)?.floor ?? null;
}

export function newMainConcourseLanding(wing) {
  return typeof wing === "string" && wing.length === 1 && landings.includes(wing) ? world(...nodes[wing]) : null;
}

function floorLinks(floor) {
  if (floor === 2) return secondFloor;
  return newMainConcourseHeight(floor) === null ? [] : spine;
}

function inRect(u, v, [u0, v0, u1, v1]) {
  return u >= u0 - epsilon && u <= u1 + epsilon && v >= v0 - epsilon && v <= v1 + epsilon;
}

export function newMainConcourseContains(x, z, floor) {
  const [u, v] = local(x, z);
  return floorLinks(floor).some(({ rect }) => inRect(u, v, rect));
}

function nearestLink(p, links) {
  let best = null;
  for (const entry of links) {
    const { a, b } = entry;
    const point = p.map((value, i) => Math.max(Math.min(a[i], b[i]), Math.min(Math.max(a[i], b[i]), value)));
    const distance = Math.hypot(point[0] - p[0], point[1] - p[1]);
    if (!best || distance < best.distance) best = { entry, point, distance };
  }
  return best;
}

export function nearestNewMainConcoursePoint(x, z, floor) {
  const best = nearestLink(local(x, z), floorLinks(floor));
  return best ? world(...best.point) : null;
}

function intervalInRect(a, b, rect) {
  let from = 0, to = 1;
  for (const i of [0, 1]) {
    const delta = b[i] - a[i];
    const low = rect[i] - epsilon, high = rect[i + 2] + epsilon;
    if (Math.abs(delta) < epsilon) {
      if (a[i] < low || a[i] > high) return null;
      continue;
    }
    const start = (low - a[i]) / delta, end = (high - a[i]) / delta;
    from = Math.max(from, Math.min(start, end));
    to = Math.min(to, Math.max(start, end));
    if (from > to) return null;
  }
  return [from, to];
}

function coveredIntervals(a, b, links) {
  const hits = links.map(({ rect }) => intervalInRect(a, b, rect)).filter(Boolean).sort((p, q) => p[0] - q[0]);
  const merged = [];
  for (const [from, to] of hits) {
    const last = merged.at(-1);
    if (last && from <= last[1] + epsilon) last[1] = Math.max(last[1], to);
    else merged.push([from, to]);
  }
  return merged;
}

export function canTraverseNewMainConcourse(from, to, floor) {
  const [first] = coveredIntervals(local(...from), local(...to), floorLinks(floor));
  return !!first && first[0] <= epsilon && first[1] >= 1 - epsilon;
}

export function routeThroughNewMainConcourse(from, to, floor) {
  if (!newMainConcourseContains(...from, floor) || !newMainConcourseContains(...to, floor)) return null;
  if (canTraverseNewMainConcourse(from, to, floor)) return [from, to];
  const links = floorLinks(floor);
  const first = nearestLink(local(...from), links), last = nearestLink(local(...to), links);
  const exits = [last.entry.from, last.entry.to];
  const pending = [first.entry.from, first.entry.to];
  const previous = new Map(pending.map((id) => [id, null]));
  for (const id of pending) {
    if (exits.includes(id)) {
      const middle = [];
      for (let next = id; next; next = previous.get(next)) middle.push(world(...nodes[next]));
      const points = [from, world(...first.point), ...middle.reverse(), world(...last.point), to];
      return points.filter((point, i) => i === 0 || Math.hypot(point[0] - points[i - 1][0], point[1] - points[i - 1][1]) > epsilon);
    }
    for (const entry of links) {
      if (entry === first.entry || entry === last.entry) continue;
      const next = entry.from === id ? entry.to : entry.to === id ? entry.from : null;
      if (!next || previous.has(next)) continue;
      previous.set(next, id);
      pending.push(next);
    }
  }
  return null;
}

// 塔楼、裙房各用独立体量。在通廊与体量分界相交处同步开洞。
export function newMainConcourseFacadeCuts(from, to, baseHeight, height) {
  const a = local(...from), b = local(...to);
  const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const cuts = [];
  for (const { floor, height: level } of NEW_MAIN_CONCOURSE_FLOORS) {
    const bottom = Math.max(baseHeight, level - 0.025), top = Math.min(height, level + ceiling);
    if (bottom >= top) continue;
    for (const [start, end] of coveredIntervals(a, b, floorLinks(floor))) {
      if (length * (end - start) > 0.015) cuts.push([start * length, end * length, bottom, top]);
    }
  }
  return cuts;
}

function surfaceData(links) {
  const rects = links.map(({ rect }) => rect);
  const grid = (axis) => [...new Set(rects.flatMap((rect) => [rect[axis], rect[axis + 2]]))].sort((a, b) => a - b);
  const us = grid(0), vs = grid(1);
  const cells = us.slice(1).map((u, i) => vs.slice(1).map((v, j) => (
    rects.some((rect) => inRect((us[i] + u) / 2, (vs[j] + v) / 2, rect))
  )));
  const surfaces = [];
  for (let i = 0; i < cells.length; i++) {
    for (let j = 0; j < cells[i].length; j++) {
      if (!cells[i][j]) continue;
      const ring = [[us[i], vs[j]], [us[i], vs[j + 1]], [us[i + 1], vs[j + 1]], [us[i + 1], vs[j]]];
      const neighbors = [cells[i - 1]?.[j], cells[i][j + 1], cells[i + 1]?.[j], cells[i][j - 1]];
      const walls = ring.flatMap((a, k) => {
        const b = ring[(k + 1) % ring.length], midpoint = a.map((coord, axis) => (coord + b[axis]) / 2);
        const opening = links === secondFloor && mouths.some(({ point, join }) => {
          const along = point[0] === nodes[join][0] ? 1 : 0;
          return a[along] === b[along] && Math.abs(midpoint[along] - point[along]) < epsilon &&
            Math.abs(midpoint[1 - along] - point[1 - along]) < half;
        });
        return neighbors[k] || opening ? [] : [[a, b]];
      });
      surfaces.push({ ring, walls });
    }
  }
  return surfaces;
}

export function buildNewMainConcourse(group) {
  const positions = [], colors = [], lightPositions = [];
  const color = {
    floor: new T.Color("#a5a29a"), wall: new T.Color("#ddd2bf"), wallBase: new T.Color("#88877c"),
    trim: new T.Color("#636e6c"), ceiling: new T.Color("#c8c1b2"), tile: new T.Color("#827f77"),
  };
  function quad(target, points, tint) {
    for (const i of [0, 1, 2, 0, 2, 3]) {
      const [u, y, v] = points[i], [x, z] = world(u, v);
      target.push(x, y, z);
      if (tint) colors.push(tint.r, tint.g, tint.b);
    }
  }
  function plane(ring, y, tint, reverse = false) {
    quad(positions, (reverse ? [...ring].reverse() : ring).map(([u, v]) => [u, y, v]), tint);
  }
  function wall([a, b], bottom, top, tint) {
    quad(positions, [[a[0], bottom, a[1]], [b[0], bottom, b[1]], [b[0], top, b[1]], [a[0], top, a[1]]], tint);
  }
  const upperSurfaces = surfaceData(spine);
  for (const { floor, height } of NEW_MAIN_CONCOURSE_FLOORS) {
    for (const { ring, walls } of floor === 2 ? surfaceData(secondFloor) : upperSurfaces) {
      plane(ring, height, color.floor);
      plane(ring, height + ceiling, color.ceiling, true);
      for (const edge of walls) {
        wall(edge, height, height + 0.13, color.trim);
        wall(edge, height + 0.13, height + 0.93, color.wallBase);
        wall(edge, height + 0.93, height + 0.98, color.trim);
        wall(edge, height + 0.98, height + ceiling, color.wall);
      }
    }
    for (const { a, b } of floorLinks(floor)) {
      const along = a[0] === b[0] ? 1 : 0;
      const lo = Math.min(a[along], b[along]), hi = Math.max(a[along], b[along]);
      const count = Math.max(1, Math.round((hi - lo) / 6.2));
      const cross = a[1 - along];
      for (let i = 0; i < count; i++) {
        const mid = lo + ((i + 0.5) * (hi - lo)) / count;
        const rect = (length, width) => {
          const corners = [[mid - length, cross - width], [mid - length, cross + width], [mid + length, cross + width], [mid + length, cross - width]];
          return along === 0 ? corners : corners.map(([u, v]) => [v, u]);
        };
        plane(rect(0.025, half - 0.02), height + 0.003, color.tile);
        quad(lightPositions, rect(0.74, 0.10).map(([u, v]) => [u, height + ceiling - 0.012, v]));
      }
    }
  }
  function mesh(vertices, material, name) {
    const geometry = new T.BufferGeometry();
    geometry.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
    const result = new T.Mesh(geometry, material);
    result.name = name;
    group.add(result);
    return geometry;
  }
  const geometry = mesh(positions, new T.MeshLambertMaterial({ side: T.DoubleSide, vertexColors: true }), "新主楼 2–6 层连廊");
  geometry.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  mesh(lightPositions, new T.MeshBasicMaterial({ color: "#fff1d8", side: T.DoubleSide }), "新主楼连廊照明");

  if (typeof document === "undefined") return;
  // 35 块楼层导向牌共用一张图集和一个网格。
  const canvas = document.createElement("canvas");
  const tileWidth = 128, tileHeight = 64;
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");
  const signs = [], uvs = [];
  for (const [row, { floor, height }] of NEW_MAIN_CONCOURSE_FLOORS.entries()) {
    for (const [column, wing] of [...landings].entries()) {
      const x = column * tileWidth, y = row * tileHeight;
      ctx.fillStyle = "#783e32";
      ctx.fillRect(x, y, tileWidth, tileHeight);
      ctx.fillStyle = "#ab7765";
      ctx.fillRect(x + 71, y + 15, 1, 34);
      ctx.fillStyle = "#fff3df";
      ctx.font = "700 25px sans-serif";
      ctx.textBaseline = "middle";
      ctx.fillText(`${wing} 座`, x + 10, y + 34);
      ctx.fillText(`${floor}F`, x + 83, y + 34);

      const [u, v] = nodes[wing], span = 0.86, inset = half - 0.012;
      let left, right;
      if ("GDA".includes(wing)) {
        left = [u + span, v + inset];
        right = [u - span, v + inset];
      } else if ("FE".includes(wing)) {
        left = [u - inset, v + span];
        right = [u - inset, v - span];
      } else {
        left = [u + inset, v - span];
        right = [u + inset, v + span];
      }
      quad(signs, [left, right, right, left].map(([a, b], i) => [a, height + (i < 2 ? 1.72 : 2.28), b]));
      const u0 = (x + 1) / canvas.width, u1 = (x + tileWidth - 1) / canvas.width;
      const v0 = 1 - (y + tileHeight - 1) / canvas.height, v1 = 1 - (y + 1) / canvas.height;
      uvs.push(u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1);
    }
  }
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  mesh(signs, new T.MeshBasicMaterial({ map, side: T.DoubleSide }), "新主楼楼层导向牌")
    .setAttribute("uv", new T.Float32BufferAttribute(uvs, 2));
}

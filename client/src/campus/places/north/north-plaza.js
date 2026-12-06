import { gardenCorners, cornerCrossing, buildCorner } from "./garden-stairs.js";
import { addDormBasement } from "./north-dorm-b1.js";
import * as T from "three";
import { roads, buildings } from "../../data/geography.js";
import { inside } from "../../engine/terrain.js";
import { paving, pavingTexture } from "../../kit/paving.js";

// BUAA's completion photos, especially the lower walk, planting and lights:
// https://zwb.buaa.edu.cn/info/1308/3500.htm
// 北航官方报道中的阶梯扶手及地面层收边：
// https://image.thepaper.cn/depository/image/11/654/554.jpg
// https://image.thepaper.cn/depository/image/11/654/570.jpg
// The current café is in B1, below the east stairs, at the southeast corner.
// https://www.buaa.edu.cn/info/1065/1758.htm
// https://zwb.buaa.edu.cn/info/1193/4632.htm
// The southwest supermarket: https://www.buaa.edu.cn/info/1065/1759.htm
// Footprints, levels and stairs: © OpenStreetMap contributors, ODbL.
// Ways 1368385739–741, 1388527797, 1388527802, 1388527805–810,
// 1390344466–469 and 1390621145. The basement depth is estimated.
const floorY = -3.85;
const angle = Math.atan2(1, 55.8);
const co = Math.cos(angle),
  si = Math.sin(angle);
function world(u, v) {
  return [411.6 + co * u + si * v, 126.8 - si * u + co * v];
}
function local(x, z) {
  const dx = x - 411.6,
    dz = z - 126.8;
  return [co * dx - si * dz, si * dx + co * dz];
}
export const northDormPoint = world;
const rect = (a, b, c, d) => ({ a, b, c, d });
const has = (r, u, v) => u >= r.a && u <= r.b && v >= r.c && v <= r.d;
const court = rect(-0.85, 56.8, -1, 50.1);
export const gardenStairs = gardenCorners(court, floorY, world);
const westStair = { start: -20.05, end: 0.02, v: 24.31 };
const eastStair = { start: 76.53, end: 55.8, v: 22.9 };
const stairs = [westStair, eastStair];
const halfStair = 3.72;
const stairHoles = [
  rect(-20.05, -6.22, 24.31 - halfStair, 24.31 + halfStair),
  rect(62.1, 76.53, 22.9 - halfStair, 22.9 + halfStair),
];
const ring = (r) =>
  [
    [r.a, r.c],
    [r.b, r.c],
    [r.b, r.d],
    [r.a, r.d],
  ].map(([u, v]) => world(u, v));
export const northPlazaHoles = [court, ...stairHoles].map(ring);
export const northPlazaRoadIds = new Set([
  "1388527797",
  "1388527802",
  "1388527805",
  "1388527806",
  "1388527807",
  "1388527808",
  "1388527809",
  "1388527810",
  "1390344466",
  "1390344467",
  "1390344468",
  "1390344469",
]);
const outer = rect(-5.02, 71.4, -5.65, 55.1);
const cafeApproach = rect(55.7, 80.66, 22.8, 40.9);
const planted = rect(1.99, 53.26, 2.74, 46.86);
export function drawDormBasementPlan(ctx) {
  ctx.save();
  function fillRect(r, color) {
    const points = ring(r);
    ctx.beginPath();
    points.forEach(([x, z], i) => (i ? ctx.lineTo(x, z) : ctx.moveTo(x, z)));
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  }
  fillRect(outer, "#cfc8b5");
  fillRect(planted, "#a3be88");
  for (const r of dormRooms) fillRect(r, "#f4e6c8");
  for (const s of stairs) {
    const a = Math.min(s.start, s.end),
      b = Math.max(s.start, s.end);
    fillRect(rect(a, b, s.v - halfStair, s.v + halfStair), "#c2afa0");
    for (let u = a; u <= b; u += 1.35)
      fillRect(rect(u, u + 0.25, s.v - halfStair, s.v + halfStair), "#797f71");
  }
  for (const c of gardenStairs) {
    ctx.beginPath();
    c.path.forEach(([x, z], i) => (i ? ctx.lineTo(x, z) : ctx.moveTo(x, z)));
    ctx.strokeStyle = "#86634c";
    ctx.lineWidth = 0.8;
    ctx.stroke();
  }
  ctx.restore();
}
function hill(u, v) {
  if (!has(planted, u, v)) return 0;
  const boundary = Math.min(
    (u - planted.a) / 4,
    (planted.b - u) / 4,
    (v - planted.c) / 4,
    (planted.d - v) / 4,
    1,
  );
  return (
    Math.max(0, boundary) *
    (0.12 +
      1.24 * Math.exp(-((u - 18) ** 2 / 104 + (v - 23) ** 2 / 158)) +
      0.99 * Math.exp(-((u - 37) ** 2 / 96 + (v - 32) ** 2 / 131)))
  );
}
function stairAt(u, v) {
  return stairs.find(
    (s) =>
      Math.abs(v - s.v) <= halfStair &&
      u >= Math.min(s.start, s.end) - 0.01 &&
      u <= Math.max(s.start, s.end) + 0.01,
  );
}
// 此处仅描述南栋负一层。上方地面层的过街门洞独立通行。
const dormRooms = [
  rect(26.14, 29.86, 54.9, 60.27),
  rect(12.28, 42.71, 60.15, 65.85),
  rect(38.18, 40.33, 65.7, 66.25),
  rect(36.32, 42.71, 66.16, 70.33),
];
const dormFixtures = [
  rect(14.07, 14.62, 60.18, 62.23),
  rect(14.07, 14.62, 63.77, 65.82),
  rect(36.6, 37.3, 68.71, 70.29),
  rect(41.53, 42.25, 68.71, 70.29),
];
function inDorm(u, v) {
  return (
    dormRooms.some((r) => has(r, u, v)) &&
    !dormFixtures.some((r) => has(r, u, v))
  );
}
// A long click or a slow frame must not skip a narrow door pier or a table.
function crossesDormFixture(a, b) {
  if (Math.max(a[1], b[1]) < 59.8 || Math.min(a[1], b[1]) > 72) return false;
  return dormFixtures.some((r) => {
    let lo = 0,
      hi = 1;
    for (const [i, min, max] of [
      [0, r.a, r.b],
      [1, r.c, r.d],
    ]) {
      const delta = b[i] - a[i];
      if (Math.abs(delta) < 1e-9) {
        if (a[i] < min || a[i] > max) return false;
        continue;
      }
      const t1 = (min - a[i]) / delta,
        t2 = (max - a[i]) / delta;
      lo = Math.max(lo, Math.min(t1, t2));
      hi = Math.min(hi, Math.max(t1, t2));
      if (lo > hi) return false;
    }
    return true;
  });
}
export function inDormBasement(x, z) {
  return x > 421 && x < 458 && z > 179 && z < 201 && inDorm(...local(x, z));
}
export const dormB1Views = [
  {
    id: "north-dorm-b1",
    name: "新北宿舍负一层 · 十三楼纪念门斗",
    aliases: "学生13公寓负一层 地下一层 B1 公主楼 宿舍地下",
    point: world(19.6, 62.99),
    heading: Math.PI / 2 + angle,
    pitch: 0.29,
    category: "住宿 · 学生13公寓",
    detail:
      "从下沉庭院南侧入楼，沿负一层公共走廊可以看到原十三楼的纪念门斗。门斗以拆楼时留存的老砖重建，两盏门柱灯也保留了下来。",
    source: "https://m.thepaper.cn/newsDetail_forward_2567683",
  },
  {
    id: "north-dorm-laundry",
    name: "学生13公寓负一层洗衣房",
    aliases: "新北宿舍洗衣房 B1",
    point: world(39.15, 67.6),
    heading: Math.PI + angle,
    pitch: 0.23,
    category: "住宿 · 生活服务",
    detail:
      "洗衣房位于学生13公寓负一层。模型将它连接到公共走廊，房间尺寸和设备排布为示意。",
    source: "https://m.thepaper.cn/newsDetail_forward_11473737",
  },
].map((v) => ({ ...v, camera: "eye", floor: floorY, distance: 3.1 }));
const near = (x, z) => x >= 388 && x <= 505 && z >= 117 && z <= 201;
function below(u, v) {
  return has(outer, u, v) || has(cafeApproach, u, v) || inDorm(u, v);
}
export function northPlazaFloor(x, z, previousY = 0) {
  if (!near(x, z)) return 0;
  const [u, v] = local(x, z),
    st = stairAt(u, v);
  for (const c of gardenStairs) {
    const stair = c.sample(u, v);
    if (stair) return stair.height;
  }
  if (st) {
    // The short bottom section is covered by the ground-level promenade.
    const covered =
      st === westStair ? u > -6.22 && u < court.a : u < 62.1 && u > court.b;
    if (covered && previousY > -0.68) return 0;
    return (
      floorY * Math.max(0, Math.min(1, (u - st.start) / (st.end - st.start)))
    );
  }
  if (has(court, u, v)) return floorY + hill(u, v);
  return previousY < -0.75 && below(u, v) ? floorY : 0;
}
export function replacesNorthPlazaTree(x, z) {
  if (!near(x, z)) return false;
  const [u, v] = local(x, z);
  return has(outer, u, v) || Boolean(stairAt(u, v));
}
export function canTraverseNorthPlaza(from, to, previousY = 0) {
  if (
    Math.max(from[0], to[0]) < 388 ||
    Math.min(from[0], to[0]) > 505 ||
    Math.max(from[1], to[1]) < 117 ||
    Math.min(from[1], to[1]) > 201
  )
    return true;
  const dx = to[0] - from[0],
    dz = to[1] - from[1],
    n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.7));
  let y = northPlazaFloor(from[0], from[1], previousY);
  if (y < -1.9 && crossesDormFixture(local(...from), local(...to)))
    return false;
  const start = local(...from),
    end = local(...to);
  const nearby = gardenStairs.filter(
    (c) =>
      Math.min(start[0], end[0]) <= c.u + 1.8 &&
      Math.max(start[0], end[0]) >= c.u - 1.8 &&
      Math.min(start[1], end[1]) <= c.v + 5.1 &&
      Math.max(start[1], end[1]) >= c.v - 5.1,
  );
  let last = start;
  for (let i = 1; i <= n; i++) {
    if (nearby.length) {
      const next = local(from[0] + (dx * i) / n, from[1] + (dz * i) / n);
      if (nearby.some((c) => !cornerCrossing(c, last, next, y))) return false;
      last = next;
    }
    const next = northPlazaFloor(
      from[0] + (dx * i) / n,
      from[1] + (dz * i) / n,
      y,
    );
    if (Math.abs(next - y) > 0.6) return false;
    y = next;
  }
  return true;
}

export const northPlazaViews = {
  cafe: {
    id: "north-cafe",
    name: "新北咖啡厅 · 库迪咖啡",
    point: [477, 170.5],
    heading: -1.877,
    pitch: 0.18,
    distance: 3.1,
    floor: floorY,
  },
  market: {
    id: "north-market",
    name: "天猫超市（新北区）",
    point: [412.4, 178.15],
    heading: 1.595,
    pitch: 0.16,
    distance: 2.7,
    floor: floorY,
  },
  courtyard: {
    id: "north-courtyard",
    name: "新北区下沉广场",
    point: [465, 149.0],
    heading: 1.664,
    pitch: 0.23,
    distance: 4.2,
    floor: floorY,
  },
  east: {
    id: "north-east-stairs",
    name: "新北区东侧大台阶",
    point: [492, 148],
    heading: 1.601,
    pitch: 0.31,
    distance: 3.5,
    floor: 0,
  },
  west: {
    id: "north-west-stairs",
    name: "新北区西侧大台阶",
    point: [388, 151.6],
    heading: -1.584,
    pitch: 0.31,
    distance: 3.5,
    floor: 0,
  },
};
const separation = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const adjacentBuildings = buildings
  .filter((b) =>
    b.points.some(([x, z]) => x > 350 && x < 536 && z > 79 && z < 221),
  )
  .map((b) => b.points);
const basementRing = [
  [412, 151.3],
  [412.2, 162.3],
  [412.5, 175.7],
  world(1, 51.7),
  world(28, 51.7),
  [452, 175],
  world(41, 51.7),
  world(55, 51.7),
  [468.4, 174.6],
  [467.9, 148.7],
  [467.7, 142.4],
  [467.4, 125.8],
  world(55, -2.4),
  world(1, -2.4),
  [411.6, 126.8],
  [412, 151.3],
];

// Check a connector in its own storey. Straight lines between nearby road
// coordinates are invalid when they cross a retaining wall, a shop or an upper
// stair opening. A sloped lawn still counts as B1.
function sameStorey(path, level, checkBuildings = false) {
  if (!path?.length) return false;
  let y = level;
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1],
      b = path[i],
      len = separation(a, b);
    if (!canTraverseNorthPlaza(a, b, y)) return false;
    if (
      !near(...a) &&
      !near(...b) &&
      (Math.max(a[0], b[0]) < 388 ||
        Math.min(a[0], b[0]) > 505 ||
        Math.max(a[1], b[1]) < 117 ||
        Math.min(a[1], b[1]) > 201)
    )
      continue;
    const count = Math.max(1, Math.ceil(len / 0.7));
    for (let j = 0; j <= count; j++) {
      const p = [
        a[0] + ((b[0] - a[0]) * j) / count,
        a[1] + ((b[1] - a[1]) * j) / count,
      ];
      const next = northPlazaFloor(...p, y);
      if ((level === 0 && next < -0.13) || (level !== 0 && next > -0.8))
        return false;
      if (
        checkBuildings &&
        !(level < 0 && inDormBasement(...p)) &&
        adjacentBuildings.some((r) => inside(p, r))
      )
        return false;
      y = next;
    }
  }
  return true;
}
const routeLength = (path) =>
  path.slice(1).reduce((sum, p, i) => sum + separation(path[i], p), 0);
const uniquePath = (path) =>
  path.filter((p, i) => !i || separation(p, path[i - 1]) > 0.015);

let plazaNetwork;
function makePlazaNetwork() {
  if (plazaNetwork) return plazaNetwork;
  const nodes = [],
    links = [],
    keys = new Map();
  function index(p, level) {
    const k = p.map((n) => n.toFixed(1)).join(",") + ":" + level;
    if (keys.has(k)) return keys.get(k);
    const id = nodes.length;
    nodes.push({ p, level });
    links.push([]);
    keys.set(k, id);
    return id;
  }
  function connect(a, b) {
    links[a].push({ to: b, cost: separation(nodes[a].p, nodes[b].p) });
    links[b].push({ to: a, cost: separation(nodes[a].p, nodes[b].p) });
  }
  function line(points, level, validate = false) {
    for (let i = 1; i < points.length; i++) {
      if (
        (validate || level === floorY) &&
        !sameStorey([points[i - 1], points[i]], level, true)
      )
        continue;
      connect(index(points[i - 1], level), index(points[i], level));
    }
  }
  line(basementRing, floorY);
  const hall = world(28, 63),
    junction = world(39.2, 63);
  line(
    [
      [452, 175],
      world(28, 52.8),
      world(28, 56),
      hall,
      junction,
      world(39.2, 67.6),
    ],
    floorY,
  );
  line([hall, world(20, 63), world(13.2, 63)], floorY);
  // Under the arcades, all three premises can be approached without entering
  // the buildings. Both ends join the B1 loop.
  line(
    [
      [467.9, 148.7],
      [467.7, 157.6],
      [477, 165.3],
      [477, 170.5],
      [477, 174.7],
      [468.4, 174.6],
    ],
    floorY,
  );
  line(
    [
      [412.5, 175.7],
      [412.4, 178.15],
      [415.5, 178.3],
      world(28, 51.7),
      [452, 175],
    ],
    floorY,
  );
  line(
    [
      [411.6, 126.8],
      [409.6, 127.35],
      [409.5, 130.3],
      [412, 151.3],
    ],
    floorY,
  );
  for (const r of roads) {
    if (
      [
        "1388527806",
        "1388527807",
        "1388527808",
        "1388527809",
        "1388527810",
      ].includes(r.id)
    )
      line(r.points, floorY);
    if (
      [
        "1316321961",
        "1316321962",
        "1316321963",
        "1316321964",
        "1388527796",
        "1388527800",
        "1388527801",
        "1388527811",
      ].includes(r.id)
    )
      line(r.points, 0, true);
  }
  const mouths = [
    [392, 151.5],
    [488.5, 148],
  ];
  const feet = [
    [412, 151.3],
    [467.9, 148.7],
  ];
  const exits = mouths.map((p, i) => {
    const high = index(p, 0),
      low = index(feet[i], floorY);
    connect(high, low);
    return { high, low, stair: stairs[i] };
  });
  for (const c of gardenStairs) {
    const ids = c.path.map((p, i) =>
      index(p, i === 0 ? 0 : i === c.path.length - 1 ? floorY : "turn"),
    );
    for (let i = 1; i < ids.length; i++) connect(ids[i - 1], ids[i]);
    const high = ids[0],
      low = ids.at(-1);
    for (const [id, n] of nodes.entries()) {
      if (
        n.level !== floorY ||
        id === low ||
        separation(n.p, nodes[low].p) > 23
      )
        continue;
      if (sameStorey([n.p, nodes[low].p], floorY, true)) connect(low, id);
    }
    exits.push({ high, low, corner: c, ids });
  }
  // A few paired surveys differ by one rounding unit. Deduplicate their
  // topological vertices without connecting superimposed storeys.
  for (let i = 0; i < nodes.length; i++)
    for (let j = i + 1; j < nodes.length; j++)
      if (
        nodes[i].level === nodes[j].level &&
        separation(nodes[i].p, nodes[j].p) < 0.24
      )
        connect(i, j);
  return (plazaNetwork = { nodes, links, exits });
}

// Same contract as the ordinary campus router. Broad and corner stairs
// connect the above-ground and B1 networks. The callback is the original
// at-grade route function (do not pass the wrapped routeBetween).
export function northPlazaRoute(
  from,
  to,
  startFloor = 0,
  endFloor = 0,
  atGradeRoute,
) {
  if (
    !Array.isArray(from) ||
    !Array.isArray(to) ||
    ![...from, ...to].every(Number.isFinite)
  )
    return null;
  const sy = northPlazaFloor(...from, startFloor),
    ey = northPlazaFloor(...to, endFloor);
  if (separation(from, to) < 0.015 && Math.abs(sy - ey) < 0.16)
    return [[...from]];
  const { nodes, links, exits } = makePlazaNetwork();
  if (sy >= -0.13 && ey >= -0.13) {
    const route = atGradeRoute?.(from, to);
    if (sameStorey(route, 0)) return route;
  }
  function access(p, y) {
    const nodesTo = [],
      [u, v] = local(...p),
      st = stairAt(u, v);
    const turn = exits.find((e) => e.corner?.sample(u, v));
    if (turn)
      return turn.ids
        .filter((id) => canTraverseNorthPlaza(p, nodes[id].p, y))
        .map((id) => ({
          id,
          path: [p, nodes[id].p],
          cost: separation(p, nodes[id].p),
        }));
    if (st && y < -0.1 && y > floorY + 0.14) {
      const exit = exits.find((q) => q.stair === st);
      return [exit.high, exit.low].map((id) => ({
        id,
        path: [p, nodes[id].p],
        cost: separation(p, nodes[id].p),
      }));
    }
    const level = y < -0.35 ? floorY : 0;
    const nearNodes = nodes
      .map((n, id) => ({ id, ds: separation(n.p, p) }))
      .filter((q) => nodes[q.id].level === level)
      .sort((a, b) => a.ds - b.ds);
    for (const { id, ds } of nearNodes) {
      if (ds > 24 || nodesTo.length >= 4) break;
      if (sameStorey([p, nodes[id].p], level, true))
        nodesTo.push({ id, path: [p, nodes[id].p], cost: ds });
    }
    if (level === 0) {
      for (const { high } of exits) {
        if (nodesTo.some((n) => n.id === high)) continue;
        const direct =
          separation(p, nodes[high].p) < 24 &&
          sameStorey([p, nodes[high].p], 0, true);
        const path = direct
          ? [p, nodes[high].p]
          : atGradeRoute?.(p, nodes[high].p);
        if (sameStorey(path, 0))
          nodesTo.push({ id: high, path, cost: routeLength(path) });
      }
    }
    return nodesTo;
  }
  const starts = access(from, sy),
    ends = access(to, ey);
  if (!starts.length || !ends.length) return null;
  const costs = nodes.map(() => Infinity),
    prev = nodes.map(() => -1),
    entered = nodes.map(() => null),
    done = new Set();
  for (const q of starts)
    if (q.cost < costs[q.id]) {
      costs[q.id] = q.cost;
      entered[q.id] = q;
    }
  while (done.size < nodes.length) {
    let v = -1;
    for (let i = 0; i < nodes.length; i++)
      if (
        !done.has(i) &&
        Number.isFinite(costs[i]) &&
        (v < 0 || costs[i] < costs[v])
      )
        v = i;
    if (v < 0) break;
    done.add(v);
    for (const q of links[v]) {
      if (costs[v] + q.cost >= costs[q.to]) continue;
      costs[q.to] = costs[v] + q.cost;
      prev[q.to] = v;
      entered[q.to] = entered[v];
    }
  }
  const reachable = ends
    .filter((q) => Number.isFinite(costs[q.id]))
    .sort((a, b) => costs[a.id] + a.cost - costs[b.id] - b.cost);
  if (!reachable.length) return null;
  const end = reachable[0],
    middle = [];
  for (let at = end.id; at !== -1; at = prev[at]) middle.push(nodes[at].p);
  return uniquePath([
    ...entered[end.id].path,
    ...middle.reverse(),
    ...end.path.slice().reverse(),
  ]);
}

function createTexture(w, h, paint, repeat = false) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  paint(canvas.getContext("2d"), w, h);
  const t = new T.CanvasTexture(canvas);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 6;
  if (repeat) t.wrapS = t.wrapT = T.RepeatWrapping;
  return t;
}
function randomGenerator(seed) {
  return () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
}
function lawnMap() {
  const random = randomGenerator(54);
  return createTexture(
    256,
    256,
    (c, w, h) => {
      c.fillStyle = "#83975c";
      c.fillRect(0, 0, w, h);
      for (let i = 0; i < 11500; i++) {
        c.fillStyle = i % 3 ? "rgba(65,86,44,.21)" : "rgba(190,175,103,.35)";
        c.fillRect(random() * w, random() * h, 1.5, 3.7);
      }
    },
    true,
  );
}
function signMap(name, sub, color) {
  return createTexture(1024, 150, (c, w, h) => {
    c.fillStyle = color;
    c.fillRect(0, 0, w, h);
    c.textAlign = "center";
    c.fillStyle = "#fffaf0";
    c.font = '600 67px "Microsoft YaHei",sans-serif';
    c.fillText(name, w / 2, 83);
    c.font = '24px Arial,"Microsoft YaHei",sans-serif';
    c.fillText(sub, w / 2, 124);
  });
}
function blockMap() {
  return createTexture(1024, 512, (c, w, h) => {
    const gradient = c.createLinearGradient(0, 0, 0, h);
    gradient.addColorStop(0, "#455351");
    gradient.addColorStop(0.41, "#79857a");
    gradient.addColorStop(1, "#8d8a74");
    c.fillStyle = gradient;
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 18; i++) {
      c.fillStyle = i % 3 ? "#6a7165" : "#778071";
      c.fillRect(i * 61, 216 + Math.sin(i) * 24, 12, 121);
      c.fillStyle = "#bcb8a4";
      c.fillRect(i * 61 + 18, 296 + Math.cos(i * 2) * 8, 34, 5);
    }
    for (let i = 0; i <= 8; i++) {
      c.fillStyle = "#616b69";
      c.fillRect(i * 128 - 3, 0, 7, h);
    }
    c.fillRect(0, 141, w, 6);
  });
}
function cafeWallMap() {
  return createTexture(1024, 288, (c, w, h) => {
    const gradient = c.createLinearGradient(0, 0, 0, h);
    gradient.addColorStop(0, "#aa8c70");
    gradient.addColorStop(0.21, "#dbc4a2");
    gradient.addColorStop(1, "#b99973");
    c.fillStyle = gradient;
    c.fillRect(0, 0, w, h);
    const rng = randomGenerator(3903);
    for (let x = 0; x < w; x += 6) {
      c.fillStyle = "rgba(71,44,25," + (0.08 + rng() * 0.1) + ")";
      c.fillRect(x, 0, 1, h);
    }
    c.fillStyle = "#f7e9ca";
    c.font = "600 29px Arial,sans-serif";
    c.fillText("COTTI COFFEE", 631, 76);
    for (const y of [123, 184]) {
      c.fillStyle = "#745a43";
      c.fillRect(638, y, 320, 5);
      c.fillStyle = "#f0ddab";
      c.fillRect(640, y + 5, 316, 2);
      for (let j = 0; j < 12; j++) {
        const x = 644 + j * 25,
          hh = 12 + rng() * 10;
        c.fillStyle = ["#a64738", "#d9c49e", "#8c785e", "#e9dfc6"][j % 4];
        c.fillRect(x, y - hh, 13, hh);
        c.fillStyle = "#ebe1c8";
        c.fillRect(x + 2, y - hh + 4, 8, 3);
      }
    }
  });
}
function youngCanopyMap() {
  return createTexture(256, 320, (c, w, h) => {
    const random = randomGenerator(45316),
      clusters = [];
    function branch(x, y, dir, length, thickness, generations) {
      const ex = x + Math.sin(dir) * length,
        ey = y - Math.cos(dir) * length;
      c.lineWidth = thickness;
      c.strokeStyle = "#6d725b";
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(ex, ey);
      c.stroke();
      if (generations > 0) {
        branch(
          ex,
          ey,
          dir - (0.25 + random() * 0.37),
          length * (0.6 + random() * 0.1),
          thickness * 0.66,
          generations - 1,
        );
        branch(
          ex,
          ey,
          dir + (0.28 + random() * 0.36),
          length * (0.61 + random() * 0.09),
          thickness * 0.66,
          generations - 1,
        );
      }
      if (generations <= 2) clusters.push([ex, ey]);
    }
    branch(w * 0.5, h * 0.95, -0.05, 82, 5.0, 5);
    branch(w * 0.5, h * 0.81, -0.54, 65, 3.7, 4);
    branch(w * 0.49, h * 0.76, 0.53, 64, 3.7, 4);
    for (const [x, y] of clusters)
      for (let j = 0; j < 25; j++) {
        const dir = random() * Math.PI * 2,
          r = Math.sqrt(random()) * 16;
        c.fillStyle = ["#708d49", "#819f55", "#a0af69", "#677e45", "#8a9c60"][
          j % 5
        ];
        c.beginPath();
        c.ellipse(
          x + Math.cos(dir) * r,
          y + Math.sin(dir) * r,
          1.8 + random() * 2.4,
          2.7 + random() * 3.4,
          dir,
          0,
          Math.PI * 2,
        );
        c.fill();
      }
  });
}
function plane(group, material, u, y, v, w, h, rot = 0) {
  const pane = new T.Mesh(new T.PlaneGeometry(w, h), material);
  pane.position.set(u, y, v);
  pane.rotation.y = rot;
  pane.receiveShadow = true;
  group.add(pane);
}
function quadBuffer() {
  return { points: [], uv: [] };
}
function quad(buf, a, b, c, d, scale) {
  for (const p of [a, d, b, b, d, c]) {
    buf.points.push(...p);
    buf.uv.push(p[0] / scale, p[2] / scale);
  }
}
function surface(group, buf, map) {
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(buf.points, 3));
  geo.setAttribute("uv", new T.Float32BufferAttribute(buf.uv, 2));
  geo.computeVertexNormals();
  const mesh = new T.Mesh(
    geo,
    new T.MeshLambertMaterial({ map, side: T.DoubleSide }),
  );
  mesh.receiveShadow = true;
  group.add(mesh);
}

export function addNorthPlaza(scene) {
  const group = new T.Group();
  group.name = "新北区 · 下沉广场与库迪咖啡北区店";
  group.position.set(411.6, 0, 126.8);
  group.rotation.y = angle;
  scene.add(group);
  addDormBasement(group);
  const boxes = [],
    poles = [],
    glass = [],
    crowns = [],
    obj = new T.Object3D();
  const box = (x, y, z, w, h, d, color, rot = 0, roll = 0) =>
    boxes.push([x, y, z, w, h, d, color, rot, 0, roll]);
  const post = (x, y, z, w, h, d, col) =>
    poles.push([x, y, z, w, h, d, col, 0]);
  const floor = quadBuffer(),
    grass = quadBuffer();
  function slab(r, y) {
    quad(
      floor,
      [r.a, y, r.c],
      [r.b, y, r.c],
      [r.b, y, r.d],
      [r.a, y, r.d],
      paving.lowerWalk.repeat,
    );
  }
  slab(outer, floorY);
  slab(rect(71.4, 84, outer.c, outer.d), floorY);
  slab(rect(-7.8, outer.a, outer.c, outer.d), floorY);
  const gx = 40,
    gz = 36;
  for (let i = 0; i < gx; i++)
    for (let j = 0; j < gz; j++) {
      function corner(ii, jj) {
        const u = planted.a + ((planted.b - planted.a) * ii) / gx,
          v = planted.c + ((planted.d - planted.c) * jj) / gz;
        return [u, floorY + 0.055 + hill(u, v), v];
      }
      quad(
        grass,
        corner(i, j),
        corner(i + 1, j),
        corner(i + 1, j + 1),
        corner(i, j + 1),
        2.15,
      );
    }
  surface(group, floor, pavingTexture("lowerWalk"));
  surface(group, grass, lawnMap());
  // Retaining walls close the basement all the way to the platform above.
  // Leave only the documented east and west stair tunnels open in this shell.
  const skin = createTexture(
    512,
    256,
    (c, w, h) => {
      c.fillStyle = "#b4b3a7";
      c.fillRect(0, 0, w, h);
      for (let j = 0; j < 8; j++)
        for (let i = 0; i < 12; i++) {
          c.fillStyle = "rgba(93,98,90,.18)";
          c.fillRect((i * w) / 12, 0, 1, h);
          c.fillRect(0, (j * h) / 8, w, 0.7);
        }
      for (let i = 0; i < 3; i++) {
        const x = 17 + i * 168;
        c.fillStyle = "#707871";
        c.fillRect(x, 48, 139, 197);
        const g = c.createLinearGradient(0, 51, 0, 244);
        g.addColorStop(0, "#7b8580");
        g.addColorStop(0.58, "#a2a699");
        g.addColorStop(1, "#757d71");
        c.fillStyle = g;
        c.fillRect(x + 4, 52, 131, 188);
        c.fillStyle = "#626b63";
        c.fillRect(x + 67, 51, 3, 190);
        c.fillRect(x + 3, 114, 133, 3);
        c.fillStyle = "#c0bfb1";
        c.fillRect(x - 4, 244, 148, 5);
      }
    },
    true,
  );
  const walls = quadBuffer();
  function perimeter(u1, v1, u2, v2) {
    const length = Math.hypot(u2 - u1, v2 - v1),
      p = [
        [u1, floorY - 0.08, v1],
        [u2, floorY - 0.08, v2],
        [u2, 0.02, v2],
        [u1, 0.02, v1],
      ];
    for (const i of [0, 1, 2, 0, 2, 3]) {
      walls.points.push(...p[i]);
      walls.uv.push(i === 1 || i === 2 ? length / 8 : 0, i > 1 ? 1 : 0);
    }
  }
  perimeter(-7.8, outer.c, 84, outer.c);
  perimeter(84, outer.d, 30, outer.d);
  perimeter(26, outer.d, -7.8, outer.d);
  perimeter(-7.8, outer.c, -7.8, westStair.v - halfStair);
  perimeter(-7.8, westStair.v + halfStair, -7.8, outer.d);
  perimeter(84, outer.c, 84, outer.d);
  for (const v of [westStair.v - halfStair, westStair.v + halfStair])
    perimeter(westStair.start, v, court.a, v);
  for (const v of [eastStair.v - halfStair, eastStair.v + halfStair])
    perimeter(eastStair.start, v, court.b, v);
  perimeter(
    westStair.start,
    westStair.v + halfStair,
    westStair.start,
    westStair.v - halfStair,
  );
  perimeter(
    eastStair.start,
    eastStair.v - halfStair,
    eastStair.start,
    eastStair.v + halfStair,
  );
  surface(group, walls, skin);
  const alloy = "#a8b0b8",
    concrete = "#b4b3a9";
  const promenade = quadBuffer();
  // The tops stay beneath grade. Only the two documented open stair flights
  // interrupt this ceiling; each inner landing continues below the promenade.
  function soffit(a, b, c, d) {
    box((a + b) / 2, -0.27, (c + d) / 2, b - a, 0.38, d - c, concrete);
    // Lay the upper paving on the same closed intervals as the roof below.
    b = Math.min(b, eastStair.start);
    if (b <= a) return;
    const y = 0.011;
    quad(
      promenade,
      [a, y, c],
      [b, y, c],
      [b, y, d],
      [a, y, d],
      paving.sidewalk.repeat,
    );
  }
  soffit(court.a, court.b, outer.c, court.c);
  soffit(court.a, court.b, court.d, outer.d);
  soffit(-7.8, court.a, outer.c, stairHoles[0].c);
  soffit(-7.8, court.a, stairHoles[0].d, outer.d);
  soffit(stairHoles[0].b, court.a, stairHoles[0].c, stairHoles[0].d);
  soffit(court.b, 84, outer.c, stairHoles[1].c);
  soffit(court.b, 84, stairHoles[1].d, outer.d);
  soffit(court.b, stairHoles[1].a, stairHoles[1].c, stairHoles[1].d);
  soffit(stairHoles[1].b, 84, stairHoles[1].c, stairHoles[1].d);
  surface(group, promenade, pavingTexture("sidewalk"));
  // 下沉庭院开口正面用分块的灰色金属板包边，背后承接原有地面层顶板。
  function fascia(x1, z1, x2, z2) {
    const length = Math.hypot(x2 - x1, z2 - z1);
    const count = Math.ceil(length / 1.36);
    const rot = -Math.atan2(z2 - z1, x2 - x1);
    for (let i = 0; i < count; i++) {
      const t = (i + 0.5) / count;
      box(
        x1 + (x2 - x1) * t, -0.39, z1 + (z2 - z1) * t,
        length / count - 0.018, 0.76, 0.095, "#aeb8c3", rot,
      );
    }
  }
  fascia(court.a, court.c - 0.04, court.b, court.c - 0.04);
  fascia(court.a, court.d + 0.04, court.b, court.d + 0.04);
  fascia(court.a - 0.04, court.c, court.a - 0.04, court.d);
  fascia(court.b + 0.04, court.c, court.b + 0.04, court.d);

  // 地面层围护为通透玻璃栏杆，宽阶梯的两侧各有随坡下降的扶手。
  function rail(x1, z1, x2, z2, base = 0) {
    const len = Math.hypot(x2 - x1, z2 - z1),
      n = Math.ceil(len / 2.25),
      rot = -Math.atan2(z2 - z1, x2 - x1);
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      post(
        x1 + (x2 - x1) * t,
        base + 0.53,
        z1 + (z2 - z1) * t,
        0.043,
        1.06,
        0.043,
        "#959e98",
      );
    }
    box(
      (x1 + x2) / 2,
      base + 1.08,
      (z1 + z2) / 2,
      len,
      0.055,
      0.061,
      alloy,
      rot,
    );
    box(
      (x1 + x2) / 2,
      base + 0.1,
      (z1 + z2) / 2,
      len,
      0.067,
      0.08,
      "#9fa39c",
      rot,
    );
    glass.push([
      (x1 + x2) / 2,
      base + 0.575,
      (z1 + z2) / 2,
      len,
      0.86,
      0.027,
      "#8ba7a1",
      rot,
    ]);
  }
  for (const v of [court.c, court.d]) {
    let start = court.a;
    for (const c of gardenStairs.filter((c) => c.v === v)) {
      const x = c.u - c.side * 0.98;
      rail(start, v, x - 0.82, v);
      start = x + 0.82;
      buildCorner(c, boxes, glass, post);
    }
    rail(start, v, court.b, v);
  }
  rail(court.a, court.c, court.a, court.d);
  rail(court.b, court.c, court.b, court.d);
  for (const [i, st] of stairs.entries()) {
    const count = 27,
      step = (st.end - st.start) / count,
      dy = -floorY / count;
    for (let k = 0; k < count; k++) {
      const u = st.start + (k + 0.5) * step,
        top = -(k + 1) * dy;
      box(
        u,
        top - 0.105,
        st.v,
        Math.abs(step) + 0.008,
        0.21,
        halfStair * 2,
        "#aaa99d",
      );
      box(
        u + step * 0.4,
        top + 0.004,
        st.v,
        0.037,
        0.018,
        halfStair * 2 - 0.05,
        "#c4c1b0",
      );
    }
    const r = stairHoles[i];
    for (const v of [r.c, r.d]) {
      rail(r.a, v, r.b, v);
      box(
        (r.a + r.b) / 2,
        floorY / 2 - 0.01,
        v,
        r.b - r.a,
        -floorY,
        0.16,
        "#aaa99f",
      );
    }
    const run = st.end - st.start;
    const countPosts = Math.ceil(Math.abs(run) / 1.82);
    const slope = Math.atan(floorY / run);
    for (const v of [st.v - halfStair + 0.22, st.v + halfStair - 0.22]) {
      for (let j = 0; j <= countPosts; j++) {
        const t = j / countPosts;
        post(st.start + run * t, floorY * t + 0.48, v, 0.032, 0.96, 0.032, "#8a969e");
      }
      for (const y of [0.48, 0.96]) {
        box(
          (st.start + st.end) / 2, floorY / 2 + y, v,
          Math.hypot(run, floorY), 0.052, 0.067, alloy, 0, slope,
        );
      }
    }
    for (const off of [-halfStair - 0.48, halfStair + 0.48]) {
      post(st.start, 0.995, st.v + off, 0.055, 1.95, 0.055, "#565d56");
      post(st.start, 2.0, st.v + off, 0.29, 0.08, 0.29, "#8d9086");
    }
  }
  // Circular concrete supports and drainage slots, down at the lower walk.
  for (const u of [-0.6, 7.6, 15.8, 24, 32.2, 40.4, 48.6, 56.6])
    for (const v of [-1.05, 50.2])
      post(u, (floorY - 0.34) / 2, v, 0.29, -floorY - 0.34, 0.29, "#a4a398");
  for (const v of [6.8, 14.8, 31.8, 40.4])
    for (const u of [-0.9, 56.9])
      post(u, (floorY - 0.34) / 2, v, 0.29, -floorY - 0.34, 0.29, "#a4a398");
  for (let u = 2.1; u < 53; u += 0.62)
    for (const v of [2.36, 47.15])
      box(u, floorY + 0.009, v, 0.045, 0.014, 0.33, "#72766e");
  for (let v = 2.8; v < 46.9; v += 0.62)
    for (const u of [1.6, 53.62])
      box(u, floorY + 0.01, v, 0.33, 0.014, 0.045, "#72766e");
  // Stone pads follow each bend of the five mapped paths. The grass rises
  // gently beneath them, as in the photos of the finished courtyard.
  for (const road of roads.filter((r) =>
    [
      "1388527806",
      "1388527807",
      "1388527808",
      "1388527809",
      "1388527810",
    ].includes(r.id),
  )) {
    let leftover = 0.39;
    for (let i = 1; i < road.points.length; i++) {
      const [u, v] = local(...road.points[i - 1]),
        [eu, ev] = local(...road.points[i]),
        dx = eu - u,
        dz = ev - v,
        len = Math.hypot(dx, dz);
      if (len < 0.015) continue;
      while (leftover < len) {
        const x = u + (dx * leftover) / len,
          z = v + (dz * leftover) / len;
        box(
          x,
          floorY + 0.092 + hill(x, z),
          z,
          0.88,
          0.083,
          0.48,
          "#cdcdbd",
          Math.atan2(dx, dz),
        );
        leftover += 0.91;
      }
      leftover -= len;
    }
  }
  function lamp(u, v) {
    post(u, 1.32, v, 0.073, 2.64, 0.073, "#4a514b");
    post(u, 2.69, v, 0.17, 0.14, 0.17, "#d5ccb0");
    post(u, 2.78, v, 0.38, 0.055, 0.38, "#f0e3bd");
    post(u, 2.83, v, 0.4, 0.041, 0.4, "#505851");
  }
  for (const u of [2.8, 22.6, 42.6]) for (const v of [-2.1, 51.5]) lamp(u, v);
  const random = randomGenerator(10855);
  for (const [u, v, h] of [
    [8.3, 9.8, 3.5],
    [14.5, 15.1, 4.1],
    [22.6, 7.3, 3.3],
    [39.6, 8.5, 4.1],
    [46.3, 12, 3.7],
    [10.4, 36.5, 3.65],
    [18.5, 41.7, 3.85],
    [37.7, 43.6, 3.35],
    [42.2, 37.2, 3.65],
  ]) {
    const base = floorY + hill(u, v);
    post(u, base + h * 0.4, v, 0.078, h * 0.8, 0.078, "#77775e");
    const direction = random() * Math.PI;
    for (let j = 0; j < 3; j++)
      crowns.push([
        u,
        base + h * 0.64,
        v,
        3.6 + random() * 0.5,
        h * 1.22,
        1,
        "#ffffff",
        direction + (j * Math.PI) / 3,
      ]);
    for (let j = 0; j < 3; j++) {
      const a = direction + (j * Math.PI * 2) / 3;
      poles.push([
        u + 0.29 * Math.sin(a),
        base + 0.68,
        v + 0.29 * Math.cos(a),
        0.031,
        1.48,
        0.031,
        "#7f745d",
        a,
        -0.43,
      ]);
    }
  }
  // Set the shop at the mapped basement corner, under the east deck, with a
  // two-sided façade, interior counter, stools and coffee-making equipment.
  const shopGeometry = buildShop();
  for (const s of shopGeometry) {
    const [u, v] = local(...s.at);
    front(u, v, s.w, s.yaw, s.type);
  }
  function front(x, z, w, rot, type) {
    const ux = Math.cos(rot),
      uz = -Math.sin(rot),
      nx = Math.sin(rot),
      nz = Math.cos(rot);
    const at = (along, depth) => [
      x + ux * along + nx * depth,
      z + uz * along + nz * depth,
    ];
    function item(s, y, d, ww, hh, dd, col) {
      const [u, v] = at(s, d);
      box(u, y, v, ww, hh, dd, col, rot);
    }
    const material = (map) =>
      new T.MeshLambertMaterial({ map, side: T.DoubleSide });
    const sign =
      type === "cafe"
        ? ["库迪咖啡", "COTTI COFFEE", "#ac392d"]
        : type === "market"
          ? ["天猫超市", "校园生活服务", "#604d46"]
          : ["健身房", "新北区学生公寓", "#5e6a64"];
    if (type === "cafe") {
      const decor = at(0, -1.87),
        backdrop = cafeWallMap();
      plane(
        group,
        new T.MeshLambertMaterial({
          map: backdrop,
          emissiveMap: backdrop,
          emissive: "#958575",
          emissiveIntensity: 0.5,
        }),
        decor[0],
        floorY + 1.5,
        decor[1],
        w - 0.05,
        2.85,
        rot,
      );
      item(0, floorY + 0.03, -0.98, w + 0.05, 0.06, 2.1, "#bcae99");
      for (const side of [-1, 1])
        item(side * w * 0.5, floorY + 1.52, -1.05, 0.12, 3.04, 2.18, "#bbb6a7");
      item(0, floorY + 2.98, -1.05, w, 0.15, 2.22, "#c1beac");
      for (const along of [-3.0, -0.92, 1.12, 3.08])
        item(along, floorY + 2.88, -1.03, 0.89, 0.035, 0.08, "#f7ecc5");
      item(0, floorY + 1.46, -1.96, w, 2.9, 0.14, "#c4b7a0");
      item(-1.0, floorY + 0.51, -1.05, w * 0.47, 1.02, 0.57, "#aaa08d");
      item(-1, floorY + 1.04, -1.04, w * 0.48, 0.07, 0.65, "#dbd8c4");
      for (const off of [-2.0, -1.56]) {
        item(off, floorY + 1.29, -1.08, 0.39, 0.44, 0.43, "#555b55");
        item(off, floorY + 1.55, -1.08, 0.18, 0.1, 0.2, "#838779");
        item(off, floorY + 1.31, -0.83, 0.26, 0.09, 0.04, "#aaa995");
        item(off, floorY + 1.15, -0.81, 0.12, 0.12, 0.1, "#ede7cd");
      }
      for (let k = 0; k < 3; k++) {
        item(
          -2.9 + k * 0.85,
          floorY + 2.04,
          -1.83,
          0.76,
          0.48,
          0.06,
          "#535e57",
        );
        item(
          -2.9 + k * 0.85,
          floorY + 2.05,
          -1.785,
          0.63,
          0.3,
          0.024,
          k % 2 ? "#bdad87" : "#9d7564",
        );
        item(
          -2.9 + k * 0.85,
          floorY + 2.06,
          -1.768,
          0.45,
          0.023,
          0.016,
          "#ded6b9",
        );
      }
      for (const s of [-0.52, 0.25])
        item(s, floorY + 0.99, 0.06, 0.028, 0.4, 0.04, "#bec2b6");
      for (const off of [1.55, 3.35]) {
        item(off, floorY + 0.73, -1.05, 0.62, 0.08, 0.58, "#b7a47e");
        item(off, floorY + 0.37, -1.05, 0.09, 0.71, 0.09, "#797c71");
        item(off, floorY + 0.4, -0.52, 0.34, 0.08, 0.34, "#a28c6d");
        item(off, floorY + 0.19, -0.52, 0.095, 0.38, 0.095, "#77796b");
      }
      for (let s = -w / 2 + 0.06; s < w / 2 + 0.02; s += 1.4)
        item(s, floorY + 1.48, 0.01, 0.06, 2.88, 0.085, "#56635d");
      item(0, floorY + 2.18, 0.008, w, 0.055, 0.079, "#64706a");
      glass.push([x, floorY + 1.38, z, w, 2.72, 0.023, "#9eaf9f", rot]);
    } else if (type === "market") {
      // Shop position is surveyed. Use representative stock behind the display glass.
      item(0, floorY + 1.4, -2.45, w, 2.8, 0.18, "#bfb8a4");
      item(0, floorY + 0.035, -1.14, w, 0.07, 2.65, "#b8b5a8");
      for (const side of [-1, 1]) {
        item(side * w * 0.5, floorY + 1.45, -1.12, 0.16, 2.9, 2.68, "#aba89d");
        for (let row = 0; row < 4; row++) {
          const y = floorY + 0.29 + row * 0.45,
            x = side * 2.23;
          item(x, y, -1.44, 2.83, 0.06, 0.5, "#a6aaa5");
          for (let k = 0; k < 12; k++) {
            const h = 0.24 + (k % 3) * 0.042,
              position = x + (k - 5.5) * 0.219;
            const color = [
              "#c89756",
              "#98ac8c",
              "#ab6261",
              "#d1bf88",
              "#639d9a",
            ][(Math.floor(k / 3) + row + (side + 1)) % 5];
            item(position, y + h / 2 + 0.045, -1.38, 0.16, h, 0.18, color);
            item(position, y + h * 0.62, -1.28, 0.14, 0.045, 0.012, "#e0dbc1");
          }
        }
      }
      for (const along of [-3.65, -1.2, 0, 1.2, 3.65])
        item(along, floorY + 1.34, 0.03, 0.06, 2.67, 0.06, "#666e69");
      item(0, floorY + 2.25, 0.03, w, 0.055, 0.075, "#878e84");
      glass.push([x, floorY + 1.34, z, w, 2.68, 0.024, "#a4b8ac", rot]);
    } else {
      plane(group, material(blockMap()), x, floorY + 1.49, z, w, 2.72, rot);
    }
    const [sx, sz] = at(0, 0.065);
    plane(
      group,
      type === "cafe"
        ? new T.MeshBasicMaterial({ map: signMap(...sign) })
        : material(signMap(...sign)),
      sx,
      floorY + 3.04,
      sz,
      Math.min(w - 0.2, type === "cafe" ? 5.55 : 3.45),
      0.79,
      rot,
    );
  }
  function buildShop() {
    return [
      { at: [482.97, 172.39], w: 10.5, yaw: -Math.PI / 2, type: "cafe" },
      { at: [490.4, 166.49], w: 12.0, yaw: Math.PI, type: "cafe" },
      { at: [408.25, 178.24], w: 7.7, yaw: Math.PI / 2, type: "market" },
      { at: [405.95, 126.65], w: 6.6, yaw: Math.PI / 2, type: "gym" },
    ];
  }
  function batch(geometry, items, material, shadows) {
    const mesh = new T.InstancedMesh(geometry, material, items.length);
    items.forEach(([x, y, z, w, h, d, color, rot, pitch = 0, roll = 0], i) => {
      obj.position.set(x, y, z);
      obj.rotation.set(pitch, rot, roll, "YXZ");
      obj.scale.set(w, h, d);
      obj.updateMatrix();
      mesh.setMatrixAt(i, obj.matrix);
      mesh.setColorAt(i, new T.Color(color));
    });
    mesh.castShadow = shadows;
    mesh.receiveShadow = true;
    group.add(mesh);
  }
  batch(new T.BoxGeometry(), boxes, new T.MeshLambertMaterial(), true);
  batch(
    new T.CylinderGeometry(1, 1, 1, 14),
    poles,
    new T.MeshLambertMaterial(),
    true,
  );
  batch(
    new T.PlaneGeometry(),
    crowns,
    new T.MeshLambertMaterial({
      map: youngCanopyMap(),
      side: T.DoubleSide,
      alphaTest: 0.45,
    }),
    true,
  );
  batch(
    new T.BoxGeometry(),
    glass,
    new T.MeshLambertMaterial({
      transparent: true,
      opacity: 0.2,
      depthWrite: false,
    }),
    false,
  );
  return group;
}

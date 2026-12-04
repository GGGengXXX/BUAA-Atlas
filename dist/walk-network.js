import { areas, buildings, campusOutline, roads } from "./geography.js";
import { podiumParts } from "./podium.js";

// All positions are [east, south] in local campus metres.
// routeBetween(stops[9].approach, stops[0].approach) walks from 东门 to 主楼.
// slideMove(position, dx, dy) applies a continuous swept movement, with wall sliding.
const EPS = 1e-7;
const CELL = 42;
const distance = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
const interpolate = (a, b, t) => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
];
const valid = (p) =>
  Array.isArray(p) && p.length === 2 && p.every(Number.isFinite);

function edges(ring) {
  return ring.map((a, i) => {
    const b = ring[(i + 1) % ring.length];
    return {
      a,
      b,
      minX: Math.min(a[0], b[0]),
      minY: Math.min(a[1], b[1]),
      maxX: Math.max(a[0], b[0]),
      maxY: Math.max(a[1], b[1]),
    };
  });
}

function makePolygon(shape) {
  const points = shape.points;
  return {
    boundary: edges(points),
    holes: (shape.holes || []).map(edges),
    minX: Math.min(...points.map((p) => p[0])),
    minY: Math.min(...points.map((p) => p[1])),
    maxX: Math.max(...points.map((p) => p[0])),
    maxY: Math.max(...points.map((p) => p[1])),
  };
}
const campus = makePolygon({ points: campusOutline });
// The upper bridge has no ground collision. The validated ground-level podium
// parts remove its northern opening, the seven towers and their inner courtyard.
const barriers = [
  ...buildings.filter((b) => b.id !== "r7940925-p1"),
  ...podiumParts,
  ...areas.filter((a) => a.kind === "water"),
].map(makePolygon);

const cellMap = new Map();
const cellKey = (x, y) => x + "," + y;
for (const b of barriers) {
  for (let y = Math.floor(b.minY / CELL); y <= Math.floor(b.maxY / CELL); y++)
    for (
      let x = Math.floor(b.minX / CELL);
      x <= Math.floor(b.maxX / CELL);
      x++
    ) {
      const key = cellKey(x, y);
      if (!cellMap.has(key)) cellMap.set(key, []);
      cellMap.get(key).push(b);
    }
}

// 1 inside, 0 on the outline, -1 outside. Boundary contact allows a character
// to slide along a wall without entering the interior.
function ringLocation(p, ring) {
  const [x, y] = p;
  let inside = false;
  for (const { a, b, minX, minY, maxX, maxY } of ring) {
    if (y < minY - EPS || y > maxY + EPS) continue;
    const dx = b[0] - a[0],
      dy = b[1] - a[1];
    const cross = dx * (y - a[1]) - dy * (x - a[0]);
    if (
      x >= minX - EPS &&
      x <= maxX + EPS &&
      Math.abs(cross) <= EPS * Math.max(1, Math.abs(dx) + Math.abs(dy))
    )
      return 0;
    if (a[1] > y !== b[1] > y && x < a[0] + (dx * (y - a[1])) / dy)
      inside = !inside;
  }
  return inside ? 1 : -1;
}

function inObstacle(p, b) {
  if (p[0] < b.minX || p[0] > b.maxX || p[1] < b.minY || p[1] > b.maxY)
    return false;
  return (
    ringLocation(p, b.boundary) === 1 &&
    b.holes.every((r) => ringLocation(p, r) < 0)
  );
}

export function isWalkable(p) {
  if (!valid(p) || ringLocation(p, campus.boundary) < 0) return false;
  const nearby =
    cellMap.get(cellKey(Math.floor(p[0] / CELL), Math.floor(p[1] / CELL))) ||
    [];
  return !nearby.some((b) => inObstacle(p, b));
}

function trace(a, b) {
  const dx = b[0] - a[0],
    dy = b[1] - a[1],
    len2 = dx * dx + dy * dy;
  const x0 = Math.min(a[0], b[0]),
    y0 = Math.min(a[1], b[1]);
  const x1 = Math.max(a[0], b[0]),
    y1 = Math.max(a[1], b[1]);
  const events = [{ t: 0 }, { t: 1 }];
  function event(t, edge) {
    if (t >= -EPS && t <= 1 + EPS)
      events.push({ t: Math.max(0, Math.min(1, t)), edge });
  }
  function cross(ring) {
    for (const e of ring) {
      if (
        x0 > e.maxX + EPS ||
        x1 < e.minX - EPS ||
        y0 > e.maxY + EPS ||
        y1 < e.minY - EPS
      )
        continue;
      const ex = e.b[0] - e.a[0],
        ey = e.b[1] - e.a[1];
      const qx = e.a[0] - a[0],
        qy = e.a[1] - a[1],
        det = dx * ey - dy * ex;
      if (Math.abs(det) < EPS) {
        if (len2 > EPS && Math.abs(qx * dy - qy * dx) < EPS) {
          event((qx * dx + qy * dy) / len2, e);
          event(((qx + ex) * dx + (qy + ey) * dy) / len2, e);
        }
        continue;
      }
      const u = (qx * dy - qy * dx) / det;
      if (u >= -EPS && u <= 1 + EPS) event((qx * ey - qy * ex) / det, e);
    }
  }
  cross(campus.boundary);
  // Testing boxes once is cheaper than enumerating all street-crossed grid
  // cells, especially for long edge-to-edge route requests.
  for (const barrier of barriers) {
    if (
      x0 > barrier.maxX + EPS ||
      x1 < barrier.minX - EPS ||
      y0 > barrier.maxY + EPS ||
      y1 < barrier.minY - EPS
    )
      continue;
    cross(barrier.boundary);
    for (const ring of barrier.holes) cross(ring);
  }
  events.sort((a, b) => a.t - b.t);
  const cuts = [];
  for (const e of events) {
    const last = cuts[cuts.length - 1];
    if (last && Math.abs(last.t - e.t) <= EPS) {
      if (e.edge) last.edges.push(e.edge);
    } else cuts.push({ t: e.t, edges: e.edge ? [e.edge] : [] });
  }
  const spans = [];
  for (let i = 0; i + 1 < cuts.length; i++) {
    const start = cuts[i],
      end = cuts[i + 1];
    spans.push({
      start: start.t,
      end: end.t,
      edges: start.edges,
      open: isWalkable(interpolate(a, b, (start.t + end.t) / 2)),
    });
  }
  return spans;
}

export function canWalkSegment(from, to) {
  if (!isWalkable(from) || !isWalkable(to)) return false;
  return distance(from, to) < EPS || trace(from, to).every((span) => span.open);
}

export function slideMove(from, dx, dy) {
  if (!isWalkable(from) || !Number.isFinite(dx) || !Number.isFinite(dy))
    return from;
  const length = Math.hypot(dx, dy);
  if (length < EPS) return from;
  const to = [from[0] + dx, from[1] + dy];
  const obstruction = trace(from, to).find((s) => !s.open);
  if (!obstruction) return isWalkable(to) ? to : from;
  const safe = interpolate(
    from,
    to,
    Math.max(0, obstruction.start - 0.015 / length),
  );
  const rest = [to[0] - safe[0], to[1] - safe[1]];
  let result = safe,
    best = 0;
  for (const e of obstruction.edges) {
    const tx = e.b[0] - e.a[0],
      ty = e.b[1] - e.a[1],
      len = Math.hypot(tx, ty);
    if (len < EPS) continue;
    const ux = tx / len,
      uy = ty / len,
      travel = rest[0] * ux + rest[1] * uy;
    const candidate = [safe[0] + ux * travel, safe[1] + uy * travel];
    const next = trace(safe, candidate).find((s) => !s.open);
    const pos = next
      ? interpolate(
          safe,
          candidate,
          Math.max(0, next.start - 0.015 / Math.max(Math.abs(travel), EPS)),
        )
      : candidate;
    const moved = distance(safe, pos);
    if (moved > best && isWalkable(pos)) {
      best = moved;
      result = pos;
    }
  }
  return result;
}

let network;
function getNetwork() {
  if (network) return network;
  const points = [],
    links = [],
    segments = [],
    originalNodes = new Map();
  function node(p, shared) {
    const key = p[0] + "," + p[1];
    if (shared && originalNodes.has(key)) return originalNodes.get(key);
    const id = points.length;
    points.push(p);
    links.push([]);
    if (shared) originalNodes.set(key, id);
    return id;
  }
  for (const road of roads) {
    for (let j = 1; j < road.points.length; j++) {
      const a = road.points[j - 1],
        b = road.points[j];
      if (distance(a, b) < EPS) continue;
      // Only the source's shared vertices create junctions. A geometric crossing
      // or a close endpoint on another road never creates an artificial link.
      const intervals = [];
      for (const span of trace(a, b))
        if (span.open) {
          const tail = intervals[intervals.length - 1];
          if (tail && Math.abs(tail.end - span.start) < EPS)
            tail.end = span.end;
          else intervals.push({ start: span.start, end: span.end });
        }
      for (const { start, end } of intervals) {
        const p = start === 0 ? a : interpolate(a, b, start),
          q = end === 1 ? b : interpolate(a, b, end);
        const len = distance(p, q);
        if (len < 0.025) continue;
        const u = node(p, start === 0),
          v = node(q, end === 1);
        links[u].push([v, len]);
        links[v].push([u, len]);
        segments.push({ a: p, b: q, u, v, len });
      }
    }
  }
  network = { points, links, segments };
  return network;
}

function projection(p, edge) {
  const { a, b, len } = edge;
  const t = Math.max(
    0,
    Math.min(
      1,
      ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) /
        (len * len),
    ),
  );
  const point = t === 0 ? a : t === 1 ? b : interpolate(a, b, t);
  return { edge, t, point, distance: distance(p, point) };
}

function nearest(p, visible) {
  if (!valid(p)) return null;
  const candidates = getNetwork().segments.map((e) => projection(p, e));
  candidates.sort((a, b) => a.distance - b.distance);
  return candidates.find((c) => !visible || canWalkSegment(p, c.point)) || null;
}

// A geometric projection for map picking; inputs inside a building or outside
// the campus are valid here. Paths themselves require two walkable endpoints.
export function nearestRoad(point) {
  const snap = nearest(point, false);
  return snap ? [...snap.point] : null;
}

function distinct(points) {
  const out = [];
  for (const p of points)
    if (!out.length || distance(p, out[out.length - 1]) > EPS) out.push([...p]);
  return out;
}

export function routeBetween(from, to) {
  if (!isWalkable(from) || !isWalkable(to)) return null;
  if (distance(from, to) < EPS) return [[...from]];
  const start = nearest(from, true),
    finish = nearest(to, true);
  if (!start || !finish) return null;
  if (start.edge === finish.edge)
    return distinct([from, start.point, finish.point, to]);
  const { links, points } = getNetwork();
  const n = points.length;
  const cost = new Float64Array(n).fill(Infinity),
    previous = new Int32Array(n).fill(-1);
  const visited = new Uint8Array(n);
  cost[start.edge.u] = start.t * start.edge.len;
  cost[start.edge.v] = (1 - start.t) * start.edge.len;
  let target = -1,
    bestCost = Infinity;
  // This campus graph has fewer than a thousand nodes. A flat open set avoids
  // heap allocations on each tap; the best terminal estimate bounds the search.
  while (true) {
    let here = -1,
      cheapest = bestCost;
    for (let i = 0; i < n; i++)
      if (!visited[i] && cost[i] < cheapest) {
        here = i;
        cheapest = cost[i];
      }
    if (here < 0) break;
    visited[here] = 1;
    const tail =
      here === finish.edge.u
        ? finish.t * finish.edge.len
        : here === finish.edge.v
          ? (1 - finish.t) * finish.edge.len
          : Infinity;
    if (cheapest + tail < bestCost) {
      target = here;
      bestCost = cheapest + tail;
    }
    for (const [next, length] of links[here]) {
      if (cheapest + length < cost[next]) {
        cost[next] = cheapest + length;
        previous[next] = here;
      }
    }
  }
  if (target < 0) return null;
  const chain = [];
  for (let i = target; i >= 0; i = previous[i]) chain.push(points[i]);
  return distinct([from, start.point, ...chain.reverse(), finish.point, to]);
}

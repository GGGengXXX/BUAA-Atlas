import { mappedDoors } from "../data/entrances.js";
import { isWalkable, nearestRoad, canWalkSegment } from "./walk-network.js";

export function buildingView(b) {
  // Prefer the surveyed exterior threshold and face the door on arrival.
  for (const [x, z, degrees] of mappedDoors[b.id] || []) {
    const heading = (degrees * Math.PI) / 180;
    const outside = (d) => [
      x + Math.sin(heading) * d,
      z + Math.cos(heading) * d,
    ];
    const threshold = outside(0.55);
    for (const d of [6.5, 4, 2]) {
      const point = outside(d);
      if (canWalkSegment(threshold, point))
        return { id: b.id, name: b.name, point, heading, distance: 5.6 };
    }
  }
  const ring = b.points,
    xs = ring.map((p) => p[0]),
    zs = ring.map((p) => p[1]);
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2,
    cz = (Math.min(...zs) + Math.max(...zs)) / 2;
  const candidates = [];
  for (const [i, p] of ring.entries()) {
    const q = ring[(i + 1) % ring.length],
      mx = (p[0] + q[0]) / 2,
      mz = (p[1] + q[1]) / 2;
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    if (l < 5) continue;
    const normal = [(q[1] - p[1]) / l, (p[0] - q[0]) / l];
    for (const s of [-1, 1]) {
      const front = [mx + normal[0] * s * 6, mz + normal[1] * s * 6];
      if (!isWalkable(front)) continue;
      const point = nearestRoad(front);
      if (!point || !isWalkable(point)) continue;
      const dist = Math.hypot(point[0] - mx, point[1] - mz);
      candidates.push({
        point,
        score: Math.abs(dist - 15) - Math.min(l, 55) * 0.045,
      });
    }
  }
  candidates.sort((a, b) => a.score - b.score);
  const point = candidates[0]?.point || nearestRoad([cx, cz]);
  if (!point) return null;
  return {
    id: b.id,
    name: b.name,
    point,
    heading: Math.atan2(point[0] - cx, point[1] - cz),
  };
}

// 南入口按 Shujianyang 的照片与 OSM 南墙拟合。台阶与坡道尺寸为估算。
// https://commons.wikimedia.org/wiki/File:Beijing_Air_and_Space_Museum.jpg
export const museumAccess = {
  origin: [848.35, 544.05],
  yaw: Math.atan2(0.5, 58.9),
  threshold: 1.3,
  door: { center: 0, outward: 1.14, width: 7.25, height: 3.38 },
  landing: { halfWidth: 10.5, back: 0.16, front: 3.88 },
  steps: { width: 14.55, count: 8, tread: 0.35 },
  ramp: { inner: 9.62, outer: 23.8, back: 2.08, front: 4.61 },
  cheek: { center: 8.65, width: 2.74, back: 3.82, depth: 2.93 },
};

// 逸夫科学馆竣工照片中可辨认的博物馆西侧南端立面。
export const museumWestFrontage = 26.2;

// 逸夫科学馆南门的门框、门槛与风除室按校方竣工照片估算。
// https://m.thepaper.cn/newsDetail_forward_19643476
export const scienceMuseumAccess = {
  threshold: 0.19,
  portal: { left: -5.65, right: 12.45, top: 6.67, rear: -2.12 },
  door: { center: 3.98, width: 3.24, height: 2.47 },
  canopy: { left: 6.31, right: 12.08, height: 2.72, face: 1.28 },
};

export function museumEntryWorld(across, outward) {
  const { origin, yaw } = museumAccess;
  return [origin[0] + across * Math.cos(yaw) + outward * Math.sin(yaw),
    origin[1] - across * Math.sin(yaw) + outward * Math.cos(yaw)];
}

function museumBarrier(left, right, back, front) {
  return { points: [museumEntryWorld(left, back), museumEntryWorld(right, back),
    museumEntryWorld(right, front), museumEntryWorld(left, front)] };
}

const { cheek, ramp } = museumAccess;
export const museumApproachBarriers = [-1, 1].flatMap((side) => {
  const bounds = (center, width) => [side * center - width / 2, side * center + width / 2];
  return [
    museumBarrier(...bounds(cheek.center, cheek.width), cheek.back, cheek.back + cheek.depth),
    museumBarrier(...bounds((ramp.inner + ramp.outer) / 2, ramp.outer - ramp.inner), ramp.back, ramp.back + 0.12),
    museumBarrier(...bounds((ramp.inner + ramp.outer) / 2, ramp.outer - ramp.inner), ramp.front - 0.12, ramp.front),
  ];
});

export function museumApproachHeight(x, z) {
  const { origin, yaw, landing, threshold, steps, ramp } = museumAccess;
  const dx = x - origin[0], dz = z - origin[1];
  const across = Math.abs(dx * Math.cos(yaw) - dz * Math.sin(yaw));
  const outward = dx * Math.sin(yaw) + dz * Math.cos(yaw);
  if (across <= landing.halfWidth && outward >= landing.back && outward < landing.front)
    return threshold;
  if (across <= steps.width / 2 && outward >= landing.front) {
    const treadIndex = Math.floor((outward - landing.front) / steps.tread);
    if (treadIndex < steps.count) return (1 - treadIndex / steps.count) * threshold;
  }
  if (across >= ramp.inner && across < ramp.outer && outward >= ramp.back && outward <= ramp.front)
    return ((ramp.outer - across) / (ramp.outer - ramp.inner)) * threshold;
  return 0;
}

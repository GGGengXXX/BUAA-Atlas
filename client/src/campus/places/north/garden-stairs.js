// 四角共用局部坐标。t 从上层边缘指向花园，s 横跨两段梯。
const run = 3.3,
  radius = 1.8,
  lane = 0.94,
  steps = 11;
export function gardenCorners(court, base, world) {
  return [court.c, court.d].flatMap((v, j) =>
    [5.6, 50.4].map((u, i) => {
      const dir = j ? -1 : 1,
        side = i ? -1 : 1;
      const at = (s, t) => [u + side * s, v + dir * t];
      const path = [
        [-lane, -1],
        [-lane, 0],
        [-lane, run],
        [-0.68, run + 0.72],
        [0, run + 0.94],
        [0.68, run + 0.72],
        [lane, run],
        [lane, 0],
        [lane, -1],
      ].map(([s, t]) => world(...at(s, t)));
      function sample(x, z) {
        const s = (x - u) * side,
          t = (z - v) * dir;
        if (t < 0 || Math.hypot(s, Math.max(0, t - run)) > radius) return null;
        const blocked = Math.abs(s) < 0.19 && t < run + 0.12;
        const slope = Math.min(1, t / run);
        return {
          s,
          t,
          blocked,
          height: (base * (s < 0 ? slope : 2 - slope)) / 2,
        };
      }
      return { u, v, dir, side, at, path, sample, base };
    }),
  );
}
// 仅允许从各梯段的平端进出，平台外缘及中墙不可穿越。
export function cornerCrossing(c, a, b, y) {
  const p = c.sample(...a),
    q = c.sample(...b);
  if (!p && !q) return true;
  if (p?.blocked || q?.blocked) return false;
  if (p && q) return p.s * q.s >= 0 || Math.min(p.t, q.t) >= run + 0.12;
  const outside = p ? b : a,
    inside = p || q;
  return (
    (outside[1] - c.v) * c.dir <= 0 &&
    (inside.s < 0 ? y > -0.7 : y < c.base + 0.7)
  );
}
export function buildCorner(c, boxes, glass, post) {
  const { at, base } = c,
    metal = "#adb4b4",
    stone = "#d0ba99",
    white = "#e8e5dc";
  function block(s, t, y, w, d, h, color) {
    const [x, z] = at(s, t);
    boxes.push([x, y, z, w, h, d, color, 0]);
  }
  // 以局部 Z 为长轴，可同时沿平面转弯和随坡抬升。
  function span(a, b, w, h, color, target = boxes) {
    const [x, z] = at(...a),
      [X, Z] = at(...b),
      dy = b[2] - a[2],
      l = Math.hypot(X - x, Z - z);
    target.push([
      (x + X) / 2,
      (a[2] + b[2]) / 2,
      (z + Z) / 2,
      w,
      h,
      Math.hypot(l, dy) + 0.006,
      color,
      Math.atan2(X - x, Z - z),
      -Math.atan2(dy, l),
    ]);
  }
  function guard(a, b) {
    const up = (p, h) => [p[0], p[1], p[2] + h];
    span(up(a, 1.06), up(b, 1.06), 0.065, 0.05, metal);
    span(up(a, 0.12), up(b, 0.12), 0.05, 0.045, metal);
    span(up(a, 0.59), up(b, 0.59), 0.018, 0.92, "#87acba", glass);
    span(up(a, -0.15), up(b, -0.15), 0.12, 0.38, white);
    block(a[0], a[1], a[2] + 0.53, 0.045, 0.045, 1.06, metal);
  }
  block(0, run / 2, base / 2 + 0.72, 0.32, run + 0.15, -base + 1.44, stone);
  block(0, run / 2, 1.45, 0.36, run + 0.19, 0.06, "#a38f76");
  for (let k = 1; k < 6; k++)
    block(0, run / 2, base + k * 0.85, 0.324, run + 0.15, 0.009, "#a18d73");
  for (const side of [-1, 1]) {
    const height = (t) => (base * (side < 0 ? t / run : 2 - t / run)) / 2;
    for (let k = 0; k < steps; k++) {
      const t = ((k + 0.5) * run) / steps,
        y = height(t);
      block(side * lane, t, y - 0.047, 1.62, run / steps, 0.094, "#86634c");
      block(side * lane, t - side * 0.14, y, 1.62, 0.022, 0.012, metal);
    }
    for (let k = 0; k < 4; k++) {
      const a = (run * k) / 4,
        b = (run * (k + 1)) / 4;
      guard([side * radius, a, height(a)], [side * radius, b, height(b)]);
      span(
        [side * 0.21, a, height(a) + 0.9],
        [side * 0.21, b, height(b) + 0.9],
        0.045,
        0.045,
        metal,
      );
    }
    block(side * radius, run, base / 2 + 0.53, 0.046, 0.046, 1.06, metal);
  }
  // 半圆平台用窄弦拼接，底部留空供环廊采光。
  const arc = (a) => [
    radius * Math.cos(a),
    run + radius * Math.sin(a),
    base / 2,
  ];
  for (let k = 0; k < 16; k++) {
    const a = (k * Math.PI) / 16,
      b = ((k + 1) * Math.PI) / 16;
    guard(arc(a), arc(b));
    const x = radius * Math.cos(a),
      X = radius * Math.cos(b),
      d = radius * Math.sin((a + b) / 2);
    block(
      (x + X) / 2,
      run + d / 2,
      base / 2 - 0.16,
      x - X + 0.003,
      d,
      0.32,
      white,
    );
  }
  const [x, z] = at(0, run - 0.18);
  post(x, base + 0.8, z, 0.18, 1.6, 0.18, stone);
}

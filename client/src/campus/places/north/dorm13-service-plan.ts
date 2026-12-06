// 面朝南进入，局部 u 向右（西），v 向窗边。两翼暂共用实拍的相对布局。
export const serviceOrigins = [421.5, 484.5];
export const threshold = 192.2;
type Rect = [number, number, number, number];
const spaces: Rect[] = [
  [-0.64, 0.64, 0, 3.35], // 短廊
  [0.64, 0.86, 0.78, 1.86], // 右侧门洞
  [0.86, 3.05, 0.42, 2.96],
  [-0.75, 2.12, 3.35, 6.54],
];
export const serviceRooms = serviceOrigins.flatMap((x) =>
  spaces.map(
    ([a, b, c, d]): Rect => [x - b, x - a, threshold + c, threshold + d],
  ),
);
export function serviceBlocked(x: number, z: number) {
  const v = z - threshold;
  if (v < 0) return false;
  for (const origin of serviceOrigins) {
    const u = origin - x;
    if (Math.abs(u) > 3.2) continue;
    // 设备、暖气、小车、桶和贴墙打开的门扇均留出站立余量。
    if (v < 3.35 && u > 0.62)
      return (
        (u < 1.02 && (v < 0.87 || v > 1.76)) ||
        (u < 2.04 && v < 0.95) ||
        u > 2.18 ||
        (u > 1.51 && v > 1.71)
      );
    if (v >= 3.35)
      return (
        (u > 1.27 && v < 5.92) || (u < 0.03 && v > 4.12 && v < 5.46) || v > 6.16
      );
  }
  return false;
}
export const serviceStops = serviceOrigins.flatMap((x) =>
  [
    [x, 191],
    [x, threshold + 1.38],
    [x - 1.36, threshold + 1.38],
    [x, threshold + 3.72],
    [x - 0.59, threshold + 4.66],
  ].map(([a, b]): [number, number] => [a, b]),
);

// 三栋楼暂只有外壳。按已有门位置在旁边留出带顶的售货位，正面朝向道路。
export const shops = [
  { dorm: 7, x: 496.9, z: 439.84, face: 1 },
  { dorm: 20, x: 410.7, z: 466.19, face: -1 },
  { dorm: 21, x: 522.65, z: 457.81, face: -1 },
];
export const shopViews = shops.map(({ dorm, x, z, face }) => ({
  id: "drinks-" + dorm,
  name: dorm + "公寓 · 友宝自动售货机",
  aliases: "饮料 买水 贩卖机 UBOX",
  category: "学生公寓 · 生活服务",
  point: [x, z + face * 2.65],
  heading: face === 1 ? 0 : Math.PI,
  pitch: 0.08,
  explicitCamera: "eye",
  detail:
    "面对入口左手边的双柜售货机。靠近后按 F 或点「买饮料」。商品和价格为模拟，机位暂按入口估放。",
}));
export const shopWalls = shops.map(({ x, z, face }) => ({
  points: [
    [-1.19, -0.58],
    [1.19, -0.58],
    [1.19, 0.83],
    [1.06, 0.83],
    [1.06, 0.46],
    [-1.06, 0.46],
    [-1.06, 0.83],
    [-1.19, 0.83],
  ].map(([a, b]) => [x + a, z + b * face]),
}));
export function shopAt(x, z, y) {
  return (
    Math.abs(y) < 0.7 &&
    shops.find(
      (s) =>
        Math.abs(x - s.x) < 1.12 &&
        (z - s.z) * s.face > 0.44 &&
        (z - s.z) * s.face < 3.15,
    )
  );
}
export const drinks = [
  ["矿泉水", 2, "#e3414a", "水", "550 mL"],
  ["冰红茶", 3, "#ec7920", "红茶", "500 mL"],
  ["绿茶", 3, "#63ac44", "绿茶", "500 mL"],
  ["电解质水", 5, "#308fde", "补水", "500 mL"],
  ["可乐", 3, "#254caf", "COLA", "330 mL"],
  ["橙汁", 4, "#ffac18", "橙", "450 mL"],
];
export function changeBag(bag, i, delta) {
  if (!Number.isInteger(i) || !drinks[i] || Math.abs(delta) !== 1) return bag;
  const count = bag[i] || 0;
  if (!Number.isSafeInteger(count) || count + delta < 0) return bag;
  return { ...bag, [i]: count + delta };
}

// The east projection of way 265004775 is the ground-floor portico.
// The six-storey front behind it and the lower wings are visible in BUAA's
// completed-renovation photography: https://zwb.buaa.edu.cn/info/1244/3982.htm
export const mainYaw = Math.PI / 2 + Math.atan2(2, 47.2);
const c = Math.cos(mainYaw),
  s = Math.sin(mainYaw);
const origin = [900.2, 269.3];
export function mainWorld(u, v) {
  return [origin[0] + u * c + v * s, origin[1] - u * s + v * c];
}
export function mainLocal(x, z) {
  return [
    (x - origin[0]) * c - (z - origin[1]) * s,
    (x - origin[0]) * s + (z - origin[1]) * c,
  ];
}
const rectangle = (l, r, back, front) =>
  [
    [l, back],
    [r, back],
    [r, front],
    [l, front],
  ].map((p) => mainWorld(...p));
export const porchPierCenters = [-10.6, -6.55, -2.15, 2.15, 6.55, 10.6];
// Approximate planting and lamp positions from the east-facing facade photo.
// Keep the stair approach clear and share trunk locations with walking.
export const forecourtTrees = [
  [-17, 6, 10], [17, 7, 11], [-26, 6, 22], [27, 5, 21],
  [-35, 9, 18], [36, 8, 19],
];
export const forecourtLamps = [[-23, 14], [23, 14]];
export const mainObstacleDetails = [
  ...[...forecourtTrees, ...forecourtLamps].map(([u, v]) =>
    rectangle(u - 0.26, u + 0.26, v - 0.26, v + 0.26),
  ),
  ...porchPierCenters.map((u) => rectangle(u - 0.44, u + 0.44, 4.85, 5.82)),
  ...[
    [-8.56, -5.8],
    [-3.15, -1.25],
    [1.25, 3.15],
    [5.8, 8.56],
  ].map(([l, r]) => rectangle(l, r, -0.38, 0.15)),
  ...[-1, 1].map((side) =>
    rectangle(side * 12.9 - 0.27, side * 12.9 + 0.27, 5.1, 10.08),
  ),
].map((points) => ({ points }));
export const mainPorchProjection = {
  points: rectangle(-13.1, 13.1, -0.3, 6.25),
};
export function mainGroundShape(b) {
  // The east wall is open only at the three vestibule doors. The publicly
  // modelled foyer stops at its rear gallery.
  return {
    ...b,
    points: b.points.filter((_, i) => i !== 7 && i !== 8),
    holes: [rectangle(-8.55, 8.55, -14.1, 0.65)],
  };
}
export function mainVolumes(b) {
  const r = b.points;
  const westAt = (z) => [
    r[1][0] + ((r[2][0] - r[1][0]) * (z - r[1][1])) / (r[2][1] - r[1][1]),
    z,
  ];
  const northBack = westAt(246.72),
    southBack = westAt(293.94);
  return [
    { ...b, points: [r[0], r[1], northBack, r[11]], height: 22 },
    { ...b, points: [r[4], southBack, r[2], r[3]], height: 22 },
    {
      ...b,
      points: [r[10], northBack, southBack, r[5]],
      height: 26.85,
      openEast: true,
    },
  ];
}
export const foyerHeight = 1.62;
export function mainFloor(x, z) {
  if (x < 883 || x > 914 || z < 253 || z > 286) return 0;
  const [u, v] = mainLocal(x, z);
  if (
    (Math.abs(u) < 8.65 && v >= -14.15 && v < 0.12) ||
    (Math.abs(u) < 12.7 && v >= -0.35 && v <= 6.48)
  )
    return foyerHeight;
  return 0;
}
export const mainFrontSteps = Array.from({ length: 9 }, (_, i) => {
  const [x, z] = mainWorld(0, 6.48 + (i + 0.5) * 0.4);
  return {
    x,
    z,
    width: 25.35,
    depth: 0.4,
    height: (9 - i) * 0.18,
    yaw: mainYaw,
  };
});
export const mainFrontViews = [
  {
    id: "main-east-court",
    name: "主楼东立面",
    category: "教学区 · 主楼群",
    point: mainWorld(0, 40),
    heading: mainYaw,
    pitch: 0.46,
    camera: "eye",
    distance: 8,
    detail:
      "从东广场沿中轴看主楼，可以数出中央十一列窗、前伸门廊和楼顶八个校名大字。",
  },
  {
    id: "main-foyer",
    name: "主楼首层大堂",
    category: "教学区 · 主楼室内",
    floor: foyerHeight,
    point: mainWorld(0, -3.5),
    heading: mainYaw,
    pitch: 0.36,
    camera: "eye",
    distance: 3.8,
    detail:
      "从三组门中的任一入口穿过门廊。大堂里有石材楼廊、三排方形灯盘、校徽地面图案和后方楼梯。",
  },
].map((v) => ({ ...v, source: "https://zwb.buaa.edu.cn/info/1244/3982.htm" }));

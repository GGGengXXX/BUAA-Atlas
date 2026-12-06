// 北栏杆、南围网和四处入口来自 OSM 1273270210 / 1273270211（ODbL）。
// 东边界与 TD 线西侧围网共用。栏高、门宽及钟柱尺寸由实拍估算。
type Point = [number, number];
type FenceStyle = "railing" | "mesh";

const north = { a: [386.1, 615.1], b: [490.3, 611.9], style: "railing" } as const;
const south = { a: [497.9, 795], b: [394.2, 797.1], style: "mesh" } as const;
type FenceLine = { a: readonly [number, number]; b: readonly [number, number]; style: FenceStyle };

function length({ a, b }: FenceLine) {
  return Math.hypot(b[0] - a[0], b[1] - a[1]);
}
function along(line: FenceLine, distance: number, inset = 0): Point {
  const { a, b } = line;
  const size = length(line);
  const dx = (b[0] - a[0]) / size, dz = (b[1] - a[1]) / size;
  return [a[0] + distance * dx - inset * dz, a[1] + distance * dz + inset * dx];
}

const plannedGates = [
  { id: "northwest", line: north, center: [400.3, 614.7], width: 3.2, node: "5366333375", road: [363.6, 603.7] },
  { id: "northeast", line: north, center: [487.1, 612], width: 3.6, node: "12825650977", road: [486.6, 598.8] },
  { id: "southeast", line: south, center: [494.4, 795.1], width: 2.6, node: "12825650978", road: [494.5, 801] },
  { id: "southwest", line: south, center: [408.5, 796.8], width: 3.2, node: "12672802437", road: [415.9, 803.3] },
] satisfies { id: string; line: FenceLine; center: Point; width: number; node: string; road: Point }[];

export const stadiumGates = plannedGates.map(({ line, center, width, ...gate }) => {
  const { a, b } = line;
  const at = ((center[0] - a[0]) * (b[0] - a[0]) + (center[1] - a[1]) * (b[1] - a[1])) / length(line);
  return { ...gate, line, center, at, width, outside: along(line, at, -2), inside: along(line, at, 3) };
});
export const stadiumGateRoads = stadiumGates.map(({ id, road, outside, center, inside }) => ({
  id: "stadium-gate-" + id, name: "田径场入口", kind: "path", width: 2.1,
  points: [road, outside, center, inside],
}));

export const stadiumFenceSpans = [north, south].flatMap((line) => {
  const cuts = stadiumGates.filter((gate) => gate.line === line).sort((a, b) => a.at - b.at);
  const starts = [0, ...cuts.map(({ at, width }) => at + width / 2)];
  const ends = [...cuts.map(({ at, width }) => at - width / 2), length(line)];
  return starts.map((start, i) => ({
    a: along(line, start), b: along(line, ends[i]), style: line.style as FenceStyle,
  }));
});
stadiumFenceSpans.push({ a: [394.2, 797.1], b: [393.8, 789.7], style: "mesh" });

// 720 云图像与 Esri 航片中的投影落点约在 (464, 616)，石座外围留出北侧巡场通道。
export const stadiumClock = { center: [464, 616.4] as Point, base: [4.0, 3.0] as Point, angle: Math.atan2(3.2, 104.2) };
export const northGateStation = { center: [483.6, 614.05] as Point, base: [1.42, 1.4] as Point };
export const stadiumPerimeterBarriers = stadiumFenceSpans.map((line) => ({
  points: [
    along(line, -0.05, -0.13), along(line, length(line) + 0.05, -0.13),
    along(line, length(line) + 0.05, 0.13), along(line, -0.05, 0.13),
  ],
}));
for (const { center: [x, z], base: [width, depth] } of [stadiumClock, northGateStation]) {
  const yaw = stadiumClock.angle;
  const c = Math.cos(yaw), s = Math.sin(yaw);
  stadiumPerimeterBarriers.push({ points: [
    [-width / 2, -depth / 2], [width / 2, -depth / 2],
    [width / 2, depth / 2], [-width / 2, depth / 2],
  ].map(([u, v]) => [x + u * c + v * s, z - u * s + v * c]) });
}

// Cruising speeds in world metres per second. Manual walking can also sprint.
export const transports = new Map([
  ["walk", { label: "步行", speed: 2.65 }],
  ["skateboard", { label: "滑板", speed: 4.6 }],
  ["scooter", { label: "滑板车", speed: 5.5 }],
  ["balance", { label: "九号平衡车", speed: 5.9 }],
  ["bike", { label: "自行车", speed: 6.5 }],
  ["ebike", { label: "电动车", speed: 8.3 }],
  ["plane", { label: "飞机", speed: 18 }],
]);

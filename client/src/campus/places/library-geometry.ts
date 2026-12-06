// 图书馆南立面的局部坐标，单位为米。u 向东沿墙，v 朝求是广场，y 向上。
// 基线来自 OSM 88777864，门点来自 OSM 12672763750。
// 外墙折线、洞口和可见标高用校友网照片与 720 云跨机位估计，精确楼板标高待测。
// https://xyh.buaa.edu.cn/info/1194/3319.htm
// https://www.720yun.com/vr/b9ejzgwnvv6?s=15110302
const origin = [637.7, 333.6] as const;
const end = [731.5, 331.0] as const;
const dx = end[0] - origin[0];
const dz = end[1] - origin[1];
const rotation = -Math.atan2(dz, dx);
const cos = Math.cos(rotation);
const sin = Math.sin(rotation);
const center = 46.6;
const threshold = 0.51;

export const librarySouth = {
  origin,
  rotation,
  span: Math.hypot(dx, dz),
  center,
  wing: {
    wallV: -3.78,
    returnWidth: 3.5,
    roofInset: 7.4,
    roofY: 28.15,
    returnY: 26.85,
    readingWindows: [[0.5, 4.43], [5.1, 9.34], [10.02, 16.48]],
    slotWindows: [18.47, 22.06],
    clerestory: [24.97, 26.43],
  },
  shoulder: {
    // 西半的外墙平面，东半关于大厅轴线镜像。
    offsets: [
      [-25.1, -4.4], [-25.1, -2.55], [-25.4, -1.43], [-22.9, -0.62],
      [-21.2, -0.35], [-21.2, -0.78], [-18.35, -0.77], [-16.15, -1.14],
      [-14.55, -1.63], [-13.12, -2.16], [-12.05, -2.88], [-12.05, -4.12],
    ],
    bandY: 22.4,
    parapetY: 24.15,
    glassY: [0.47, 13.34],
  },
  atrium: {
    width: 24,
    wallV: -2.63,
    glassY: [8.85, 17.5],
    louverY: [17.75, 22.0],
    roofWidth: 45.6,
    roofY: 29.85,
    roofScreenY: 31.05,
  },
  entry: {
    vestibuleWidth: 19.2,
    jambV: 0.47,
    doorV: 0.015,
    threshold,
    doorHeadY: 3.18,
    doorCenters: [center - 2.62, center, center + 2.62],
    doorWidth: 2.56,
  },
  canopy: { width: 31.45, backV: -1.61, frontV: 3.47, edgeY: 8.9 },
  landing: {
    leftU: center - 11.62, rightU: center + 11.62,
    backV: -0.34, frontV: 2.83, topY: threshold, stepDepth: 0.455, stepCount: 4,
  },
  ramp: {
    startU: center + 11.60, endU: center + 24.9, nearV: 0.86, farV: 3.28,
    topY: threshold, endY: 0.015,
  },
  stone: { u: 46.29, v: 17.72, halfWidth: 3.64, topY: 2.26 },
} as const;

export function libraryWorldPoint(u: number, v: number): [number, number] {
  return [origin[0] + cos * u + sin * v, origin[1] - sin * u + cos * v];
}

export function libraryLocalPoint(x: number, z: number): [number, number] {
  return [cos * (x - origin[0]) - sin * (z - origin[1]), sin * (x - origin[0]) + cos * (z - origin[1])];
}

import { areas } from "../campus/data/geography.js";

export interface CourtPoint { x: number; z: number }
export interface CourtFrame extends CourtPoint { angle: number }
export interface Hoop extends CourtPoint {
  y: number;
  id: string;
  inwardX: number;
  inwardZ: number;
}

export const RIM_OFFSET = 12.42;
export const COURT_WIDTH = 15;
export const COURT_LENGTH = 28;
const rimHeight = 3.05;
const outline = areas.find(area => area.id === "190426948")!.points;
const [a, b] = outline;
const angle = Math.atan2(b[0] - a[0], b[1] - a[1]);
const c = Math.cos(angle), s = Math.sin(angle);
const projectedX = outline.map(([x, z]) => x * c - z * s);
const projectedZ = outline.map(([x, z]) => x * s + z * c);
const minX = Math.min(...projectedX), minZ = Math.min(...projectedZ);
const width = Math.max(...projectedX) - minX, length = Math.max(...projectedZ) - minZ;

// 与既有体育场模型相同：沿 OSM 场区长边布置三列五排篮球场。
export const BASKETBALL_COURTS: CourtFrame[] = [];
export const SOLO_HOOPS: Hoop[] = [];
for (let column = 0; column < 3; column++) {
  for (let row = 0; row < 5; row++) {
    const u = minX + (column + 0.5) * width / 3;
    const v = minZ + (row + 0.5) * length / 5;
    const court = { x: c * u + s * v, z: -s * u + c * v, angle };
    BASKETBALL_COURTS.push(court);
    for (const side of [-1, 1]) {
      SOLO_HOOPS.push({
        id: `${column}-${row}-${side}`, y: rimHeight,
        x: court.x + s * side * RIM_OFFSET, z: court.z + c * side * RIM_OFFSET,
        inwardX: -s * side, inwardZ: -c * side,
      });
    }
  }
}

/** 只选择脚下球场的近端篮圈。站在背板后面或两个场之间不吸附到别的篮圈。 */
export function hoopAt(point: CourtPoint): Hoop | null {
  for (let i = 0; i < BASKETBALL_COURTS.length; i++) {
    const court = BASKETBALL_COURTS[i];
    const dx = point.x - court.x, dz = point.z - court.z;
    const u = dx * c - dz * s, v = dx * s + dz * c;
    if (Math.abs(u) <= COURT_WIDTH / 2 && Math.abs(v) <= RIM_OFFSET + 0.12)
      return SOLO_HOOPS[i * 2 + (v > 0 ? 1 : 0)];
  }
  return null;
}

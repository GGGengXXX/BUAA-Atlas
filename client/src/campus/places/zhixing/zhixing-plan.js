import { mappedDoors } from "../../data/entrances.js";
import { inside } from "../../engine/terrain.js";

export const zhixingIds = new Set(["265006591", "265006592"]);
export const zhixingStreetView = {
  point: [602.6, 449],
  heading: 0.68,
  overviewDistance: 44,
  pitch: 0.06,
};
const [doorX, doorZ, doorBearing] = mappedDoors["265006591"][0];
const heading = doorBearing * Math.PI / 180;
export const zhixingDoorView = {
  point: [doorX + Math.sin(heading) * 4.8, doorZ + Math.cos(heading) * 4.8],
  heading,
  pitch: 0.37,
};

const northEdge = [600.4, 425.8];
const southEdge = [601.6, 458.25];
export const zhixingTerraces = [
  { height: 0.48, points: [[555.6, 454.45], [565.1, 453.85], [594.5, 425.6], northEdge, southEdge, [573.7, 459.7], [555.6, 459.1]] },
  ...[0.36, 0.24, 0.12].map((height, i) => {
    const inner = i * 0.92, outer = inner + 0.92;
    const at = ([x, z], depth) => [x + depth, z];
    return { height, points: [
      at(northEdge, inner), at(northEdge, outer),
      at(southEdge, outer), at(southEdge, inner),
    ] };
  }),
];

export const zhixingPosts = [
  { x: 596.35, z: 417.4, w: 0.86, d: 1.22 },
  { x: 603.05, z: 472.5, w: 0.86, d: 1.22 },
];
export const zhixingBeds = [
  { x: 598.65, z: 428, w: 2.2, d: 3.8 },
  { x: 596.2, z: 457.25, w: 6.4, d: 1.7 },
  { x: 604.3, z: 464.25, w: 1.12, d: 6.25 },
];
function rectangle({ x, z, w, d }) {
  return { points: [
    [x - w / 2, z - d / 2], [x + w / 2, z - d / 2],
    [x + w / 2, z + d / 2], [x - w / 2, z + d / 2],
  ] };
}
export const zhixingObstacles = [...zhixingPosts, ...zhixingBeds].map(rectangle);
export function zhixingFloor(x, z) {
  if (x < 555.6 || x > 604.4 || z < 425.6 || z > 459.7) return 0;
  return zhixingTerraces.find(({ points }) => inside([x, z], points))?.height || 0;
}
export function replacesZhixingPlanting(x, z) {
  return zhixingFloor(x, z) > 0 ||
    (x > 593.8 && x < 606 && z > 415.3 && z < 475.5);
}

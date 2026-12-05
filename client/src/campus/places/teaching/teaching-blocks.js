import {
  teachingPairIds,
  pairGroundShapes,
  teachingPairFloor,
  addTeachingPair,
} from "./teaching-pair.js";
import {
  teachingFiveId,
  teachingFiveObstacles,
  teachingFiveFloor,
  addTeachingFive,
} from "./teaching-five.js";
import {
  teachingThreeId,
  threeGroundShapes,
  threeFloor,
  addTeachingThree,
} from "./teaching-three.js";
import {
  firstHallId,
  firstHallPierObstacles,
  addFirstHall,
} from "./first-hall.js";
import { labCourtObstacles, addLabCourt } from "./lab-courtyard.js";

import {
  addTeachingFour,
  fourGroundShapes,
  fourFloor,
} from "./teaching-four.js";

export const dedicatedTeachingIds = new Set([
  ...teachingPairIds,
  teachingThreeId,
  teachingFiveId,
  firstHallId,
  "265003801",
]);
export const courtyardFixtures = [
  ...labCourtObstacles,
  ...teachingFiveObstacles,
  ...firstHallPierObstacles,
];
export function teachingGroundShapes(building) {
  if (building.id === teachingThreeId) return threeGroundShapes(building);
  if (building.id === "265003801") return fourGroundShapes(building);
  return pairGroundShapes(building);
}
export function teachingFloor(x, z) {
  if (z < 220 && z > 85 && x > 610 && x < 1030)
    return Math.max(
      threeFloor(x, z),
      fourFloor(x, z),
      teachingFiveFloor(x, z) || 0,
    );
  if (z > 330 && z < 415 && x > 748 && x < 1019) return teachingPairFloor(x, z);
  return 0;
}
export function addTeachingBlocks(scene) {
  addTeachingFive(scene);
  addFirstHall(scene);
  addLabCourt(scene);
  addTeachingThree(scene);
  addTeachingFour(scene);
  addTeachingPair(scene);
}

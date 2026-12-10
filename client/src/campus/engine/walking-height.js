import { surface } from "../places/north/dorm13-plan.ts";
import { southTwentySurface } from "../places/south-twenty/plan.ts";
import { teachingFloor } from "../places/teaching/teaching-blocks.js";
import { threeWalkSurface } from "../places/teaching/teaching-three/plan.ts";
import { oldMainWalkSurface } from "../places/main/old-main-plan.ts";
import { zhixingFloor } from "../places/zhixing/zhixing-plan.js";
import { axisPlatformFloor } from "../places/axis/axis-refinements.js";
import { newMainFloor } from "../places/newmain/newmain-stairs.js";
import { newMainBusStopFloor } from "../places/newmain/newmain-bus-stop-plan.ts";
import {
  newMainConcourseContains, newMainConcourseFloorAtHeight, newMainConcourseHeight,
} from "../places/newmain/newmain-concourse.js";
import { mainFloor, mainFrontSteps } from "../places/main/main-front-plan.js";
import { libraryApproachHeight } from "../places/library-frontage.js";
import { sportsApproachFloor } from "../places/sports-detail.js";
import { grandstandWalkSurface } from "../places/stadium/grandstand-plan.ts";
import { museumApproachHeight } from "../places/museum-access.js";
import { fiveFloor } from "../places/student-five/student-five-market-plan.js";
import { fiveLobbyFloor } from "../places/student-five/student-five-lobby.js";
import { zoneAt } from "./zones.js";
import {
  fiveResidenceHeight,
  fiveResidenceLevel,
  fiveStairHeight,
  insideFiveResidence,
} from "../places/student-five/student-five-plan.js";
const heightFields = [];

export const bakerySteps = Array.from({ length: 4 }, (_, i) => [
  11.42,
  0.64 + (3 - i) * 0.37,
  3.91,
  0.6,
  (i + 1) * 0.132,
]);
function flight(parts, origin, yaw, layouts) {
  const c = Math.cos(yaw),
    s = Math.sin(yaw);
  for (const [u, v, width, depth, height] of layouts) {
    const x = origin[0] + u * c + v * s,
      z = origin[1] - u * s + v * c;
    parts?.push({ x, z, width, depth, height, yaw });
    heightFields.push({ x, z, width, depth, height, c, s });
  }
}
for (const t of mainFrontSteps)
  heightFields.push({ ...t, c: Math.cos(t.yaw), s: Math.sin(t.yaw) });
flight(null, [558.6, 523], Math.atan2(1, 45), [
  [11.42, 0.02, 3.93, 0.83, 0.49],
  ...bakerySteps,
]);

export function walkingHeight(x, z, previousY = 0) {
  const grandstand = grandstandWalkSurface(x, z, previousY);
  if (grandstand !== undefined) return grandstand ?? previousY;
  const oldMain = oldMainWalkSurface(x, z, previousY);
  if (oldMain != null) return oldMain;
  const teachingThree = threeWalkSurface(x, z, previousY);
  if (teachingThree !== undefined) return teachingThree ?? previousY;
  if (oldMain === null) return previousY;
  const dorm = surface(x,z,previousY);
  if(dorm!==null)return dorm;
  const dorm20 = southTwentySurface(x, z, previousY);
  if (dorm20 !== null) return dorm20;
  const zone = zoneAt(x, z, previousY);
  if (zone) return zone.floorAt(x, z);
  const concourse = newMainConcourseFloorAtHeight(previousY);
  if (concourse && newMainConcourseContains(x, z, concourse)) return newMainConcourseHeight(concourse);
  const stair = fiveStairHeight(x, z, previousY);
  if (stair !== null) return stair;
  const residence = fiveResidenceLevel(previousY);
  if (residence && insideFiveResidence(x, z, residence))
    return fiveResidenceHeight(residence);
  const lobby = fiveLobbyFloor(x, z);
  if (lobby) return lobby;
  const insideShop = fiveFloor(x, z, previousY);
  if (!insideShop && previousY >= 0 && insideFiveResidence(x, z, 1))
    return fiveResidenceHeight(1);
  if (insideShop) return insideShop;
  let y = Math.max(
    axisPlatformFloor(x, z),
    mainFloor(x, z),
    teachingFloor(x, z),
    zhixingFloor(x, z),
    libraryApproachHeight(x, z),
    sportsApproachFloor(x, z, previousY),
    museumApproachHeight(x, z),
    newMainFloor(x, z, previousY),
    newMainBusStopFloor(x, z),
  );
  for (const tread of heightFields) {
    const dx = x - tread.x,
      dz = z - tread.z;
    if (
      Math.abs(dx * tread.c - dz * tread.s) <= tread.width / 2 &&
      Math.abs(dx * tread.s + dz * tread.c) <= tread.depth / 2
    )
      y = Math.max(y, tread.height);
  }
  return y;
}

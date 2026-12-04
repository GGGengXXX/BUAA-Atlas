import { teachingFloor } from "./teaching-blocks.js";
import { axisPlatformFloor } from "./axis-refinements.js";
import { newMainFloor } from "./newmain-stairs.js";
import { mainFloor, mainFrontSteps } from "./main-front-plan.js";
import { gardenFloor } from "./garden-bridge-plan.js";
import { libraryApproachHeight } from "./library-frontage.js";
import { fiveFloor } from "./student-five.js";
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
  const insideShop = fiveFloor(x, z);
  if (insideShop) return insideShop;
  let y = Math.max(
    axisPlatformFloor(x, z),
    mainFloor(x, z),
    gardenFloor(x, z),
    teachingFloor(x, z),
    libraryApproachHeight(x, z),
    newMainFloor(x, z, previousY),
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

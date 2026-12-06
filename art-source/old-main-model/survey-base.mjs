import { buildings } from "../../client/src/campus/data/geography.js";
import {
  mainLocal, mainFrontSteps, mainVolumes, foyerHeight, porchPierCenters,
} from "../../client/src/campus/places/main/main-front-plan.js";

const ids = { main: "265004775", north: "265004778", south: "265004779", m: "265004776" };
const find = id => buildings.find(building => building.id === id);
// 图纸采用建筑轴向坐标，x 向东，z 向南。保留原轮廓顶点。
function point([east, south]) {
  const [northward, eastward] = mainLocal(east, south);
  return [eastward, -northward];
}
const base = {
  blocks: Object.fromEntries(Object.entries(ids).map(([key, id]) => [key, find(id).points.map(point)])),
  mainVolumes: mainVolumes(find(ids.main)).map(({ height, points }) => ({ height, points: points.map(point) })),
  bridges: ["1390953496", "1390953493"].map(id => find(id).points.map(point)),
  adjacent: ["265003803", "265003801", "265004782", "265004783"].map(id => {
    const { name, points } = find(id);
    return { name, points: points.map(point) };
  }),
  steps: mainFrontSteps.map(step => ({ x: point([step.x, step.z])[0], height: step.height, width: step.width, depth: step.depth })),
  foyerHeight,
  porchPierCenters,
};
process.stdout.write(JSON.stringify(base));

import { dorm13, wings, arcade, overhead13 } from "../north/dorm13.ts";
import { teachingGroundShapes } from "../teaching/teaching-blocks.js";
import { drawLabCourtPlan } from "../teaching/lab-courtyard.js";
import { drawNewMainPlan } from "../newmain/newmain-stairs.js";
import { courtFenceObstacles } from "../court-fences.js";
import { tdCourseRoads } from "../td-course.js";
import {
  mainGroundShape,
  mainObstacleDetails,
  mainPorchProjection,
} from "./main-front-plan.js";
import { podiumParts, northBridge } from "../newmain/podium.js";
import { buildings, roads } from "../../data/geography.js";
import { roadWidths } from "../../data/road-widths.ts";

// Local east/south metres, elevation above the walking surface. OSM-derived
// coordinates © OpenStreetMap contributors, ODbL 1.0 (see ../GEOGRAPHY.md).
// The road survey splits each street precisely at the tunnel=building_passage
// portals. The two T-shaped bridge footprints are ways 1390953493 / 1390953496.
// BUAA's published pictures show one enclosed window level above the carriageway
// and transverse rounded arches on paired square piers along the covered walk:
// https://www.thepaper.cn/newsDetail_forward_34327133
// https://zwb.buaa.edu.cn/info/1538/5263.htm
// Height, pier size and spacing represent those photos, not a measured survey.
const soffit = 4.85;
const pierHalfWidth = 0.47;
const pierHalfDepth = 0.49;
const archSpring = 2.3;
const archCrown = 4.62;

const corridors = [
  {
    id: "1390953496",
    name: "主北至三、四号楼连廊",
    axis: [
      [874.12, 159.2],
      [876.65, 206.75],
    ],
    // Avoid the Campus North Road carriageway and its separately mapped sidewalk.
    frames: [2, 7.4, 12.8, 18.2, 23.6, 28.5, 44.7],
    halfSpan: 2.66,
  },
  {
    id: "1390953493",
    name: "主南至一、二号楼连廊",
    axis: [
      [880.25, 333],
      [884, 389.1],
    ],
    // The longer interval spans Campus Middle Road.
    frames: [2.5, 8, 13.2, 27.4, 32.9, 38.4, 43.9, 49.4, 54.6],
    halfSpan: 2.26,
  },
];

export const passageArchTriangles = [];

function modelCorridor(corridor) {
  const building = buildings.find((entry) => entry.id === corridor.id);
  const [a, b] = corridor.axis;
  const dx = b[0] - a[0],
    dz = b[1] - a[1],
    length = Math.hypot(dx, dz);
  const ux = dx / length,
    uz = dz / length;
  function plan(across, along) {
    return [a[0] + uz * across + ux * along, a[1] - ux * across + uz * along];
  }
  function point(across, along, elevation) {
    const [x, z] = plan(across, along);
    return [x, elevation, z];
  }
  function quad(p, q, r, s) {
    passageArchTriangles.push(...p, ...q, ...r, ...p, ...r, ...s);
  }

  const supports = [];
  for (const along of corridor.frames) {
    const span = corridor.halfSpan;
    for (const offset of [-span, span]) {
      const ring = [
        [-pierHalfWidth, -pierHalfDepth],
        [pierHalfWidth, -pierHalfDepth],
        [pierHalfWidth, pierHalfDepth],
        [-pierHalfWidth, pierHalfDepth],
      ].map(([x, z]) => plan(offset + x, along + z));
      supports.push({ points: ring, holes: [], height: soffit });
    }
    // Rib triangles use Three.js x/elevation/z ordering. Piers bear the
    // spandrel; its curved intrados lies above both pedestrians and their camera.
    const radius = span - pierHalfWidth;
    const outline = [];
    for (let k = 0; k <= 14; k++) {
      const theta = (Math.PI * k) / 14;
      outline.push([
        -radius * Math.cos(theta),
        archSpring + (archCrown - archSpring) * Math.sin(theta),
      ]);
    }
    for (let k = 0; k + 1 < outline.length; k++) {
      const [x1, h1] = outline[k],
        [x2, h2] = outline[k + 1];
      const near = along - 0.26,
        far = along + 0.26;
      quad(
        point(x1, near, h1),
        point(x2, near, h2),
        point(x2, near, soffit),
        point(x1, near, soffit),
      );
      quad(
        point(x2, far, h2),
        point(x1, far, h1),
        point(x1, far, soffit),
        point(x2, far, soffit),
      );
      quad(
        point(x1, far, h1),
        point(x2, far, h2),
        point(x2, near, h2),
        point(x1, near, h1),
      );
    }
  }
  return {
    buildingId: building.id,
    upper: {
      ...building,
      name: corridor.name,
      kind: "main",
      baseHeight: soffit,
      height: 8.8,
      levels: 1,
    },
    supports,
  };
}

export const mainPassages = corridors.map(modelCorridor);

const crossings = [
  [
    "1390953495",
    "校园中路",
    "street",
    9.5,
    [
      [884.7, 353.6],
      [881.7, 353.7],
      [878.8, 353.7],
    ],
  ],
  [
    "1390953498",
    "",
    "path",
    2.7,
    [
      [872.2, 191.3],
      [875.7, 191.2],
      [876, 191.2],
      [879.4, 191.1],
    ],
  ],
  [
    "1390953500",
    "校园北路",
    "street",
    9.5,
    [
      [872.5, 197.1],
      [879.7, 196.7],
    ],
  ],
  [
    "1414245220",
    "",
    "service",
    4.3,
    [
      [881.7, 353.7],
      [883.3, 391.7],
    ],
  ],
  [
    "1414245223",
    "",
    "path",
    2.7,
    [
      [875.7, 191.2],
      [874.3, 156.3],
    ],
  ],
].map(([id, name, kind, width, points]) => ({ id, name, kind, width, points }));

// An older path runs ~1.6 m into the north end walls of the third and fourth
// teaching blocks. Keep it on their north side. Move junctions together so the
// original OSM way topology survives the small centreline correction.
// In New Main's court, way 1368519369 follows the podium outline for ~403 m
// but its mapped centre is 1.7–3.8 m inside the solid. Retain the full circuit
// and its branches on the public courtyard side, about half a path width off
// the edge. This reconciles two plan traces, not a surveyed new alignment.
// Architect's account https://www.archcy.com/focus/3a2/c280e9305d36ca9f
const movedJunctions = new Map([
  // The simplified centreline endpoints slightly overshoot the two door sills.
  ["906.2,269", [906.28, 269]],
  ["812.7,275.3", [812.57, 275.31]],
  ["1010,135.2", [1010, 133.5]],
  ["891,139", [891, 134.8]],
  ["873.7,139.5", [873.7, 135.3]],
  ["747,143.7", [747, 139.5]],
  ["901.6,645.7", [901.6, 649]],
  ["870.2,647.1", [874.3, 650]],
  ["871,676.5", [875.2, 676.5]],
  ["872,717.4", [876.5, 717.4]],
  ["872.6,739.7", [877.3, 739.7]],
  ["873,754.8", [877.5, 751.3]],
  ["944,752.6", [944, 749.2]],
  ["1006.7,750.7", [1003.3, 747.3]],
  ["1004.4,671.7", [1000.9, 671.7]],
  ["1003.5,641.8", [999.9, 645.9]],
  ["981.8,642.4", [981.8, 646]],
  ["969.2,643", [969.2, 646.1]],
]);

// The E-wing underground link is layer=-1 (not part of this outdoor set).
// The mapped D/C south exit 1368519372 enters the solid podium; without
// evidence for a ground-level portal its traced dead end is kept out of the
// outdoor view. Right through Main and Main-M, way 1368356849 is indoor=yes.
// Ground-floor schematic https://yzb.buaa.edu.cn/kaochangjiaoshishiyi2019.pdf#page=10
export const campusWalkingRoads = roads
  .filter((road) => road.id !== "1368519372")
  .map((road) => {
    if (!road.points.some((point) => movedJunctions.has(point.join(","))))
      return road;
    const points = road.points.map(
      (point) => movedJunctions.get(point.join(",")) || point,
    );
    // The campus perimeter turns here. Follow the narrow strip between its
    // surveyed corner and the teaching block's northern wall.
    if (road.id === "739533798") {
      const corner = points.findIndex(([x, z]) => x === 1010 && z === 133.5);
      points.splice(corner + 1, 0, [919, 135]);
    }
    return { ...road, points };
  })
  .concat(crossings, arcade)
  .map((road) => {
    const widths = roadWidths[road.id];
    return widths ? { ...road, ...widths } : road;
  });

// Keep overhead floors out of ground-level plans; use a dashed roof projection.
const overheadIds = new Set(mainPassages.map((p) => p.buildingId));
export const planBuildings = buildings.flatMap((b) => {
  if (b.id === dorm13) return wings.map(points => ({ ...b, points }));
  if (b.id === "265004775")
    return [
      mainGroundShape(b),
      ...mainObstacleDetails.map((part) => ({ ...b, ...part })),
    ];
  if (
    overheadIds.has(b.id) ||
    ["1368385730", "1368385740", "1368385731"].includes(b.id)
  )
    return [];
  if (b.id === "r7940925-p1")
    return podiumParts.map((part) => ({ ...b, ...part }));
  return teachingGroundShapes(b);
});
export function markOverhead(ctx) {
  ctx.save();
  drawNewMainPlan(ctx);
  drawLabCourtPlan(ctx);
  for (const {
    points: [a, , c],
  } of courtFenceObstacles) {
    ctx.beginPath();
    ctx.moveTo(...a);
    ctx.lineTo(...c);
    ctx.strokeStyle = "#456d59";
    ctx.lineWidth = 0.9;
    ctx.stroke();
  }
  const course = tdCourseRoads[1].points;
  ctx.beginPath();
  course.forEach(([x, z], i) => (i ? ctx.lineTo(x, z) : ctx.moveTo(x, z)));
  ctx.strokeStyle = "#a8553b";
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.strokeStyle = "#738580";
  ctx.lineWidth = 0.8;
  ctx.setLineDash([1.8, 1.5]);
  for (const roof of [
    ...mainPassages.map((p) => p.upper),
    overhead13,
    northBridge,
    mainPorchProjection,
  ]) {
    ctx.beginPath();
    roof.points.forEach(([x, z], i) =>
      i ? ctx.lineTo(x, z) : ctx.moveTo(x, z),
    );
    ctx.closePath();
    ctx.stroke();
  }
  ctx.restore();
}

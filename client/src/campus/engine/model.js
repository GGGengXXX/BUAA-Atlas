import {buildShops} from "../places/drinks-model.js";
import { buildDorm13 } from "../places/north/dorm13-hall.ts";
import { inside13,levels } from "../places/north/dorm13-plan.ts";
import { dorm13 } from "../places/north/dorm13.ts";
import { dedicatedTeachingIds, addTeachingBlocks } from "../places/teaching/teaching-blocks.js";
import { threeFloors, threeLocation } from "../places/teaching/teaching-three/plan.ts";
import {
  addNewMainStairs,
  newMainRoofHeight,
  newMainFloor,
  insideNewMainCourt,
  replacesNewMainTree,
} from "../places/newmain/newmain-stairs.js";
import { addCourtFences } from "../places/court-fences.js";
import { addTDCourse } from "../places/td-course.js";
import { addMainFront } from "../places/main/main-front.js";
import { mainVolumes } from "../places/main/main-front-plan.js";
import { addOldMainUpper } from "../places/main/old-main-upper.js";
import { addOldMainInterior } from "../places/main/old-main-interior.js";
import { oldMainBridgeTreeRadius, oldMainBridgeWindows, oldMainFacadeCuts, oldMainLocation,
  oldMainSecondFloor, oldMainWalkSurface } from "../places/main/old-main-plan.ts";
import { oldMainLevels } from "../places/main/old-main-upper-plan.ts";
import { addAxisRefinements } from "../places/axis/axis-refinements.js";
import {
  addLibraryFrontage,
  libraryRearFootprint,
} from "../places/library-frontage.js";
import { addNorthDining } from "../places/north/north-dining.js";
import { addStudentFive } from "../places/student-five/student-five.js";
import { fiveFloor, fiveMarketLevels, nearMarketExitTree, northMarketDoor } from "../places/student-five/student-five-market-plan.js";
import {
  addFiveLobby,
  fiveLobbyDoorCut,
  fiveLobbyFloor,
  fiveLobbyLevels,
  replacesFiveLobbyTree,
} from "../places/student-five/student-five-lobby.js";
import { mappedDoors } from "../data/entrances.js";
import { addFiveResidence } from "../places/student-five/student-five-residence.js";
import {
  fiveBalconyCuts,
  fiveResidenceHeight,
  fiveResidenceLevel,
  fiveWalkStorey,
  insideFiveResidence,
  inFiveStairwell,
} from "../places/student-five/student-five-plan.js";
import { addHaitangCafe } from "../places/haitang-cafe.js";
import { groundGeometry } from "./campus-floor.js";
import {
  addNorthPlaza,
  northPlazaFloor,
  replacesNorthPlazaTree,
} from "../places/north/north-plaza.js";
import { addHeyiComplex } from "../places/heyi-complex.js";
import { addZhixing } from "../places/zhixing/zhixing.js";
import { replacesZhixingPlanting, zhixingFloor, zhixingIds, zhixingTerraces } from "../places/zhixing/zhixing-plan.js";
import { walkingHeight } from "./walking-height.js";
import { addBakeryDetail } from "../places/bakery-detail.js";
import { addEastDining } from "../places/east-dining.js";
import { campusWalkingRoads, mainPassages, passageArchTriangles } from "../places/main/main-passages.js";
import { addMonumentDetails } from "../places/monument-detail.js";
import {
  addNeighborhoodDetails,
  districtTexture,
  neighborhoodStyle,
} from "../places/neighborhood-detail.js";
import { addStreetLife } from "../places/street-life.js";
import { addStreetSurfaces } from "../places/street-surfaces.js";
import { addVenueDetail } from "../places/venue-detail.js";
import { museumWestFrontage } from "../places/museum-access.js";
import { addSportsDetail, dedicatedSportsBuildingIds } from "../places/sports-detail.js";
import {
  decks as grandstandDecks, grandstandCrossing, grandstandWalkSurface, replacesGrandstandPlanting,
  stepRise as grandstandStepRise,
} from "../places/stadium/grandstand-plan.ts";
import { addGardenDetail, replacesGardenTree } from "../places/garden-detail.js";
import { canWalkSegment, isWalkable } from "./walk-network.js";
import { addLandmarkDetails, alumniHouseVolumes } from "../places/landmark-detail.js";
import { addAxisScene, makeNearbyTrees } from "../places/axis/axis-scene.js";
import { createStudent } from "../../avatar/student.js";
import { createEgoRig } from "../../avatar/ego-rig.ts";
import { chunkInstancedMesh, chunkStaticInstances } from "./instancing.js";
import { allZones, facadeOpeningsFor, zoneAt } from "./zones.js";
import { replacesTeachingPairTree } from "../places/teaching/teaching-pair.js";
import { quality } from "../../core/quality.ts";
import * as T from "three";
import { buildings, trees as recordedTrees } from "../data/geography.js";
import { extent } from "./terrain.js";
import { newMainTowerVolumes, newMainWindowCanvas } from "../places/newmain/newmain-shell.js";
import { addNewMainRoofDetails } from "../places/newmain/newmain-roofs.js";
import {
  NEW_MAIN_CONCOURSE_FLOORS, buildNewMainConcourse, newMainConcourseContains,
  newMainConcourseFacadeCuts, newMainConcourseFloorAtHeight,
} from "../places/newmain/newmain-concourse.js";
import { podiumParts, northBridge, northPortalSupports, newMainANorthDoorCuts } from "../places/newmain/podium.js";
import { addNewMainBusStop } from "../places/newmain/newmain-bus-stop.ts";
import { createRideableCoach } from "../shuttle/coach-mesh.ts";
import { shuttleStops } from "../shuttle/routes.ts";
import { createWeatherSystem } from "../../weather/scenery.ts";

function texture(canvas, renderer, repeat = false) {
  const t = new T.CanvasTexture(canvas);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  if (repeat) t.wrapS = t.wrapT = T.RepeatWrapping;
  return t;
}
const palette = {
  housing: ["#cec3b0", "#5d7686", "#8d8a80"],
  academic: ["#ddd5be", "#517082", "#95968a"],
  main: ["#e2d9be", "#4c6674", "#848f88"],
  library: ["#d4d8d2", "#4e6d80", "#9ea7a6"],
  modern: ["#cbc0b2", "#49697f", "#9da09d"],
  museum: ["#dbd0be", "#536f82", "#a29d93"],
  gym: ["#dcdad0", "#648292", "#9cadb0"],
  hall: ["#d2d0c4", "#4f6f80", "#95a7aa"],
  utility: ["#c6c4ba", "#697982", "#9c9e98"],
};
const newMainLowerRows = NEW_MAIN_CONCOURSE_FLOORS.map(({ height }) => height);
// 24 米裙房顶部和 37 米北侧桁架是楼层组的建模基准。
// 上部塔楼层间高度按这两处控制线和 48 米檐高估算。
const newMainUpperRows = [28.4, 32.7, northBridge.baseHeight, 42.4];
function wallTexture(kind, renderer) {
  const colors = palette[kind] || palette.academic;
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d");
  // Subtle masonry / plaster base with warm top cornice highlight & floor seam shadow.
  g.fillStyle = colors[0];
  g.fillRect(0, 0, 256, 256);
  g.fillStyle = "rgba(255,252,244,0.28)";
  g.fillRect(0, 0, 256, 10);
  g.fillStyle = "rgba(62,56,48,0.16)";
  g.fillRect(0, 10, 256, 3);
  g.fillStyle = "rgba(58,52,44,0.20)";
  g.fillRect(0, 248, 256, 8);
  // Subtle vertical panel/stone joints for scale richness.
  g.fillStyle = "rgba(74,66,56,0.07)";
  for (let row = 1; row < 4; row++) g.fillRect(0, row * 64, 256, 2);
  g.fillRect(127, 0, 2, 256);

  const glass = kind === "modern" || kind === "library" || kind === "hall";
  const x = glass ? 18 : 44,
    y = glass ? 24 : 44,
    w = 256 - x * 2,
    h = glass ? 190 : 146;

  // Outer architectural reveal / stone surround & cast sill shadow.
  g.fillStyle = "rgba(42,48,56,0.26)";
  g.fillRect(x - 6, y - 6, w + 12, h + 20);
  g.fillStyle = "#ece5d5";
  g.fillRect(x - 4, y - 4, w + 8, h + 10);
  // Deep recessed aperture shadow at top & left jambs (gives physical window depth).
  g.fillStyle = "#2b3945";
  g.fillRect(x, y, w, h);

  const inset = glass ? 4 : 7;
  const gx = x + inset,
    gy = y + inset + 3,
    gw = w - inset * 2,
    gh = h - inset * 2 - 3;

  // Sky-to-depth reflective glass gradient.
  const sky = g.createLinearGradient(gx, gy, gx + gw * 0.35, gy + gh);
  sky.addColorStop(0, glass ? "#8fb3ca" : "#87a7b8");
  sky.addColorStop(0.45, colors[1]);
  sky.addColorStop(1, glass ? "#2e4659" : "#3a505d");
  g.fillStyle = sky;
  g.fillRect(gx, gy, gw, gh);

  // Subtle diagonal sky specular reflection band across the glass.
  g.fillStyle = "rgba(225,242,255,0.16)";
  g.beginPath();
  g.moveTo(gx, gy + gh * 0.42);
  g.lineTo(gx + gw * 0.58, gy);
  g.lineTo(gx + gw * 0.82, gy);
  g.lineTo(gx, gy + gh * 0.64);
  g.closePath();
  g.fill();

  // Subtle interior blinds / lower shade band so windows have depth.
  g.fillStyle = "rgba(24,36,46,0.22)";
  g.fillRect(gx, gy, gw, Math.round(gh * 0.2));

  // Crisp multi-pane window mullions & transom bars.
  g.fillStyle = glass ? "#cad3d6" : "#d8d6ca";
  g.fillRect(Math.round(x + w / 2 - 2), y, 4, h);
  g.fillRect(x, y + (glass ? 54 : 42), w, 4);
  if (glass) {
    g.fillStyle = "rgba(210,222,228,0.65)";
    g.fillRect(x, y + 124, w, 3);
    g.fillRect(x + Math.round(w * 0.25), y, 2, h);
    g.fillRect(x + Math.round(w * 0.75), y, 2, h);
  }

  // Projecting stone window sill highlight + shadow under sill.
  g.fillStyle = "#f2ecdc";
  g.fillRect(x - 7, y + h + 2, w + 14, 7);
  g.fillStyle = "rgba(44,48,54,0.28)";
  g.fillRect(x - 7, y + h + 9, w + 14, 5);

  if (kind === "main") {
    // Classical vertical pilaster & cornice molding for Old Main Building.
    g.fillStyle = "#f0e8d4";
    g.fillRect(4, 0, 18, 256);
    g.fillStyle = "#b0a28a";
    g.fillRect(22, 0, 5, 256);
    g.fillStyle = "rgba(255,252,242,0.5)";
    g.fillRect(8, 0, 4, 256);
  }
  if (kind === "housing") {
    // Air-conditioning outdoor unit & small louver vent.
    g.fillStyle = "#e3dfd2";
    g.fillRect(10, 190, 34, 26);
    g.fillStyle = "#8f948e";
    g.fillRect(14, 196, 16, 14);
    g.fillStyle = "#626b6d";
    g.fillRect(16, 198, 12, 10);
  }
  return texture(c, renderer, true);
}
function bucket() {
  return { verts: [], uvs: [], colors: [] };
}
function vertex(group, x, y, z, u, v, col) {
  group.verts.push(x, y, z);
  group.uvs.push(u, v);
  group.colors.push(col.r, col.g, col.b);
}
function meshBucket(group, material) {
  const geom = new T.BufferGeometry();
  geom.setAttribute("position", new T.Float32BufferAttribute(group.verts, 3));
  geom.setAttribute("uv", new T.Float32BufferAttribute(group.uvs, 2));
  geom.setAttribute("color", new T.Float32BufferAttribute(group.colors, 3));
  geom.computeVertexNormals();
  const mesh = new T.Mesh(geom, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}
const isNewMainWindowWall = (style) => style === "newMainGlass" || style === "newMainBlueGlass";

function volumeData(walls, roofs, b) {
  const ring = b.points,
    holes = b.holes || [],
    h = b.height,
    kind = b.kind,
    id = String(b.id);
  const base = new T.Color(0xffffff),
    roof = new T.Color(b.roofColor || (palette[kind] || palette.academic)[2]);
  if (kind === "housing" && b.points[0][0] < 330) {
    roof.set("#797c73");
  }
  if (kind === "housing") {
    roof.offsetHSL(
      (((Number.parseInt(id) || 0) % 7) - 3) * 0.004,
      0.01,
      (((Number.parseInt(id) || 0) % 5) - 2) * 0.027,
    );
  }
  if (id === dorm13) roof.set("#747d87");
  if (id === "190427809") roof.set("#8292ab");
  const all = [ring, ...holes];
  const shape = [...all, ...(b.roofHoles || [])].map((r) => r.map(([x, y]) => new T.Vector2(x, y)));
  // ShapeUtils removes duplicate closing vertices in place. Flatten afterwards to preserve indices.
  const triangles = T.ShapeUtils.triangulateShape(shape[0], shape.slice(1)),
    flat = shape.flat();
  for (const [a, b, c] of triangles)
    for (const k of [c, b, a]) {
      const p = flat[k];
      vertex(roofs, p.x, h, p.y, p.x / 12, p.y / 12, roof);
    }
  if (b.baseHeight && !b.skipUnderside) {
    const under = new T.Color("#939991");
    for (const tri of triangles)
      for (const k of tri) {
        const p = flat[k];
        vertex(roofs, p.x, b.baseHeight, p.y, 0, 0, under);
      }
  }
  // 十三公寓保留屋顶，带过街门洞的外墙由街区实例批次绘制。
  if (id === dorm13) return;
  const floorH = kind === "modern" ? 4.3 : kind === "main" ? 4.1 : 3.5;
  const baseHeight = b.baseHeight || 0;
  const rowStart = b.wallRowStart || 0;
  const windowWall = isNewMainWindowWall(b.style);
  const storyBreaks = !windowWall ? [] :
    rowStart === 0 ? newMainLowerRows : rowStart === 6 ? newMainUpperRows : [42.4];
  const elevations = [baseHeight, ...storyBreaks, h];
  for (const points of all)
    for (let i = 0; i < points.length; i++) {
      const [x, z] = points[i],
        [a, d] = points[(i + 1) % points.length],
        len = Math.hypot(a - x, d - z);
      if (len < 0.04 || (b.openEast && i === 3 && points === ring)) continue;
      // 两馆的照片立面自行生成窗洞和门廊，三面轮廓及屋面仍由地图生成。
      if (points === ring && i === 1 && (id === "190444424" || id === "190444425")) continue;
      const u = Math.max(
          0.15,
          Math.round(
            len /
              (windowWall
                ? (b.bayWidth || 4.65)
                : kind === "main"
                  ? 4.45
                  : 3.65),
          ),
        ),
        v =
          b.id === "190444424"
            ? 5
            : b.wallRows || b.wallFloors ||
              (neighborhoodStyle(b) && Number(b.levels)) ||
              Math.max(1, Math.round((h - (b.baseHeight || 0)) / floorH));
      const pts = [
        [x, baseHeight, z, 0, rowStart],
        [a, baseHeight, d, u, rowStart],
        [a, h, d, u, rowStart + v],
        [x, h, z, 0, rowStart + v],
      ];
      // Cut walk-through portals and full balcony openings while retaining the
      // wall texture's UVs over the solid sections between them.
      const openings = [];
      if (points === ring) {
        if (windowWall && baseHeight === 0) openings.push(...newMainANorthDoorCuts(id, points, i, h));
        openings.push(...oldMainFacadeCuts(id, [x, z], [a, d]));
        if (id === "1390953496" || id === "1390953493")
          for (const { left, right, bottom, top } of oldMainBridgeWindows([x, z], [a, d]))
            openings.push([left, right, bottom, top]);
      }
      if (points === ring && i === 0 && id === "190444425")
        openings.push([len - museumWestFrontage, len, baseHeight, h]);
      if (points === ring && windowWall && baseHeight === 0)
        openings.push(...newMainConcourseFacadeCuts([x, z], [a, d], baseHeight, h));
      if (points === ring && i === 1) {
        if (id === "190427995") openings.push([0, 14.8, 0, 4.7]);
        if (id === "190427809") {
          openings.push([59.35 - 1.31, 59.35 + 1.31, 0, 2.65]);
          openings.push(...fiveBalconyCuts([x, z], [a, d], "south"));
        }
      }
      if (points === ring && id === "190427809" && i === ring.length - 1) {
        const [doorX, doorZ] = mappedDoors[id][0];
        const center = ((doorX - x) * (a - x) + (doorZ - z) * (d - z)) / len;
        const half = fiveLobbyDoorCut.width / 2;
        openings.push([center - half, center + half, 0, fiveLobbyDoorCut.top]);
        const [exitX, exitZ] = northMarketDoor.point;
        const exit = ((exitX - x) * (a - x) + (exitZ - z) * (d - z)) / len;
        openings.push([exit - northMarketDoor.half, exit + northMarketDoor.half, 0, northMarketDoor.top]);
        openings.push(...fiveBalconyCuts([x, z], [a, d], "north"));
      }
      // 室内 zone 的门窗：在所在建筑的外墙上开真实的洞，室外能看到室内。
      const zoneCuts = points === ring ? facadeOpeningsFor(id, [x, z], [a, d]) : [];
      openings.push(...zoneCuts);
      // 有室内 zone 的那段外墙：一层不再贴假窗纹理（真窗洞看得见室内），改用墙面纯色。
      const plain = zoneCuts.length
        ? [Math.max(0, Math.min(...zoneCuts.map((o) => o[0])) - 1.2),
          Math.min(len, Math.max(...zoneCuts.map((o) => o[1])) + 1.2),
          Math.max(Math.max(...zoneCuts.map((o) => o[3])) + 0.3, h / v)]
        : null;
      if (openings.length || storyBreaks.length) {
        const cuts = [...new Set([0, len, ...openings.flatMap(([left, right]) => [left, right]),
          ...(plain ? plain.slice(0, 2) : [])])]
          .sort((p, q) => p - q);
        const quad = (left, right, bottom, top, flat) => {
          for (let k = 1; k < elevations.length; k++) {
            const from = elevations[k - 1], to = elevations[k];
            const lo = Math.max(bottom, from), hi = Math.min(top, to);
            if (hi <= lo) continue;
            for (const j of [0, 2, 1, 0, 3, 2]) {
              const t = (j === 1 || j === 2 ? right : left) / len;
              const y = j > 1 ? hi : lo;
              const row = rowStart + (v / (elevations.length - 1)) * (k - 1 + (y - from) / (to - from));
              vertex(walls, x + (a - x) * t, y, z + (d - z) * t, flat ? 0.03 : u * t, flat ? 0.97 : row, base);
            }
          }
        };
        const emit = (left, right, bottom, top) => {
          if (top <= bottom) return;
          const mid = (left + right) / 2;
          if (plain && mid > plain[0] && mid < plain[1] && bottom < plain[2]) {
            quad(left, right, bottom, Math.min(top, plain[2]), true);
            if (top > plain[2]) quad(left, right, plain[2], top, false);
          } else quad(left, right, bottom, top, false);
        };
        for (let k = 1; k < cuts.length; k++) {
          const left = cuts[k - 1], right = cuts[k], center = (left + right) / 2;
          const gaps = openings.filter(([lo, hi]) => lo < center && center < hi)
            .sort((p, q) => p[2] - q[2]);
          let bottom = baseHeight;
          for (const [, , from, to] of gaps) {
            emit(left, right, bottom, from);
            bottom = Math.max(bottom, to);
          }
          emit(left, right, bottom, h);
        }
      } else for (const j of [0, 2, 1, 0, 3, 2]) vertex(walls, ...pts[j], base);
      const lip = new T.Color(b.style?.startsWith("newMain") ? "#c2ac94" :
        kind === "main" ? "#e1d9bf" : "#c9c9bb");
      for (const j of [0, 2, 1, 0, 3, 2]) {
        const [xx, , zz] = pts[j];
        vertex(roofs, xx, j > 1 ? h + 0.45 : h - 0.6, zz, 0, 0, lip);
      }
    }
}
function architecture(scene, renderer, skins) {
  const chunks = new Map(),
    roofs = bucket(),
    shellRoofs = bucket(),
    outline = [],
    ghostWalls = [];
  const shell = new T.Group();
  scene.add(shell);
  function addVolume(b) {
    const style = b.style || neighborhoodStyle(b) || b.kind;
    if (!chunks.has(style)) chunks.set(style, bucket());
    volumeData(chunks.get(style), b.style ? shellRoofs : roofs, b);
  }
  for (const b of buildings) {
    if (dedicatedTeachingIds.has(b.id) || zhixingIds.has(b.id) || dedicatedSportsBuildingIds.has(b.id)) continue;
    const passage = mainPassages.find((p) => p.buildingId === b.id);
    if (passage) {
      addVolume(passage.upper);
      continue;
    }
    if (
      [
        "1215950374",
        "1105974658",
        "579096423",
        "190444423",
        "190427810",
        "1368385730",
        "1368385731",
        "1368385740",
        "727034429",
      ].includes(b.id)
    )
      continue;
    if (b.id === "265004775") {
      mainVolumes(b).forEach(addVolume);
      continue;
    }
    if (b.id === "190427034") {
      // 院方介绍主体两层，2026 年校方通知确认北侧有第三层。
      const [nw, sw, , , , , , , , , se, ne] = b.points;
      addVolume({ ...b, roofColor: "#a7a49a" });
      addVolume({
        ...b, points: [nw, sw, se, ne], baseHeight: b.height,
        height: b.height + 3.45, wallFloors: 1, skipUnderside: true,
        roofColor: "#a7a49a",
      });
      continue;
    }
    if (b.id === "265003797") {
      alumniHouseVolumes(b).forEach(addVolume);
      continue;
    }
    if (b.id === "190444295") {
      addVolume({ ...b, roofColor: "#a4a69e", wallFloors: 5 });
      continue;
    }
    if (b.id === "r7940925-p1") {
      const skin = { style: "newMainGlass", roofColor: "#b8ae9f" };
      for (const part of podiumParts) addVolume({ ...b, ...part, ...skin, wallRows: 6 });
      for (const part of northPortalSupports) addVolume({ ...b, ...part, ...skin, holes: [], style: "newMainStone" });
      addVolume({ ...b, ...northBridge, holes: [], ...skin, style: "newMainBlueGlass",
        bayWidth: 4.4, wallRowStart: 9, wallFloors: 2 });
      continue;
    }
    if (b.complexId === "r7940925" && b.height === 48) {
      for (const part of newMainTowerVolumes(b)) addVolume(part);
      for (let i = 0; i < b.points.length; i++) {
        const [x, z] = b.points[i],
          [a, d] = b.points[(i + 1) % b.points.length];
        outline.push(x, b.height, z, a, b.height, d, x, 0, z, x, b.height, z);
        ghostWalls.push(
          x,
          0,
          z,
          a,
          0,
          d,
          a,
          b.height,
          d,
          x,
          0,
          z,
          a,
          b.height,
          d,
          x,
          b.height,
          z,
        );
      }
      continue;
    }
    if (b.kind === "library") {
      addVolume({ ...b, points: libraryRearFootprint(b.points), height: 7.1 });
      const upper = [
        [
          [626.2, 270],
          [640.8, 269.6],
          [642.3, 327.5],
          [627.8, 328],
        ],
        [
          [698.5, 257.8],
          [715.2, 257.3],
          [717.6, 313],
          [700.5, 313.7],
        ],
        [
          [644.9, 259.2],
          [715.2, 257.3],
          [715.8, 272],
          [645.4, 273.7],
        ],
        [
          [637.3, 318],
          [730.8, 315.6],
          [731.5, 331],
          [637.7, 333.6],
        ],
        [
          [648.5, 280.1],
          [695, 278.8],
          [695.8, 302.8],
          [649.3, 304.1],
        ],
      ];
      upper.forEach(
        (points, i) =>
          i !== 3 &&
          addVolume({ ...b, points, height: [18, 19, 17, 22, 20.5][i] }),
      );
      continue;
    }
    addVolume(
      b.name === "新主楼会议中心"
        ? { ...b, height: newMainRoofHeight - 0.45, kind: "library" }
        : b,
    );
  }
  for (const [kind, group] of chunks) {
    const mat = new T.MeshLambertMaterial({
      map:
        kind === "studentFive"
          ? null
          : isNewMainWindowWall(kind)
          ? texture(newMainWindowCanvas(kind === "newMainBlueGlass"), renderer, true)
          : kind === "newMainStone"
            ? null
            : skins[kind]
              ? texture(skins[kind], renderer, true)
              : districtTexture(kind, renderer) || wallTexture(kind, renderer),
      color: kind === "newMainStone" ? "#d2bca5" : kind === "studentFive" ? "#aeb9c5" : 0xffffff,
      vertexColors: true,
      side: T.DoubleSide,
    });
    if (isNewMainWindowWall(kind)) mat.map.repeat.set(0.25, 1 / 16);
    if (kind === "modern" && skins.modern) mat.map.repeat.set(1 / 8, 1 / 6);
    (kind.startsWith("newMain") ? shell : scene).add(meshBucket(group, mat));
  }
  scene.add(
    meshBucket(
      roofs,
      new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }),
    ),
  );
  shell.add(
    meshBucket(
      shellRoofs,
      new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }),
    ),
  );
  const lineGeometry = new T.BufferGeometry();
  lineGeometry.setAttribute(
    "position",
    new T.Float32BufferAttribute(outline, 3),
  );
  const rim = new T.Group();
  rim.add(
    new T.LineSegments(
      lineGeometry,
      new T.LineBasicMaterial({
        color: 0x586378,
        transparent: true,
        opacity: 0.35,
        depthWrite: false,
      }),
    ),
  );
  const ghostGeometry = new T.BufferGeometry();
  ghostGeometry.setAttribute(
    "position",
    new T.Float32BufferAttribute(ghostWalls, 3),
  );
  rim.add(
    new T.Mesh(
      ghostGeometry,
      new T.MeshBasicMaterial({
        color: 0x536781,
        side: T.DoubleSide,
        transparent: true,
        opacity: 0.068,
        depthWrite: false,
      }),
    ),
  );
  rim.visible = false;
  scene.add(rim);
  const boxGeom = new T.BoxGeometry();
  const roofProps = [];
  const roofDummy = new T.Object3D();
  function roofBox(x, y, z, w, h, d, color, rot = 0) {
    roofDummy.position.set(x, y, z);
    roofDummy.scale.set(w, h, d);
    roofDummy.rotation.set(0, rot, 0);
    roofDummy.updateMatrix();
    roofProps.push([roofDummy.matrix.clone(), color]);
  }
  // The western housing rows show dark ridges and warmer pitched eaves in aerial views.
  const roofPanels = bucket();
  function panel(a, b, c, d, color) {
    for (const p of [a, b, c, a, c, d]) vertex(roofPanels, ...p, 0, 0, color);
  }
  for (const b of buildings) {
    if (dedicatedTeachingIds.has(b.id) || zhixingIds.has(b.id) || dedicatedSportsBuildingIds.has(b.id)) continue;
    const xs = b.points.map((p) => p[0]),
      zs = b.points.map((p) => p[1]),
      x0 = Math.min(...xs),
      x1 = Math.max(...xs),
      z0 = Math.min(...zs),
      z1 = Math.max(...zs),
      cx = (x0 + x1) / 2,
      cz = (z0 + z1) / 2;
    const width = x1 - x0,
      depth = z1 - z0,
      h = b.height;
    const pitchedHousing =
      b.kind === "housing" &&
      cx < 288 &&
      /住宅/.test(b.name) &&
      width > depth * 1.7;
    if (pitchedHousing) {
      const w = width * 0.91,
        d = depth * 0.68,
        peakH = Math.min(3.2, d * 0.17);
      const l = [cx - w / 2, h + 0.1, cz - d / 2],
        r = [cx + w / 2, h + 0.1, cz - d / 2],
        backL = [cx - w / 2, h + 0.1, cz + d / 2],
        backR = [cx + w / 2, h + 0.1, cz + d / 2];
      const topL = [cx - w / 2, h + peakH, cz],
        topR = [cx + w / 2, h + peakH, cz];
      panel(l, r, topR, topL, new T.Color("#75776e"));
      panel(topL, topR, backR, backL, new T.Color("#aa776b"));
    }
    if (
      (b.kind === "modern" && b.height === 48 && b.complexId !== "r7940925") ||
      b.kind === "museum"
    ) {
      const count =
          b.kind === "museum"
            ? 2
            : Math.max(1, Math.round(Math.max(width, depth) / 48)),
        alignX = width > depth;
      for (let i = 0; i < count; i++) {
        const f = (i + 0.5) / count - 0.5,
          px = cx + (alignX ? width * f : 0),
          pz = cz + (alignX ? 0 : depth * f),
          w = alignX ? (width / count) * 0.6 : width * 0.58,
          d = alignX ? depth * 0.53 : (depth / count) * 0.61;
        roofBox(px, h + 1.1, pz, w, 2.2, d, "#c8cabf", 0.036);
        roofBox(px, h + 2.24, pz, w * 0.83, 0.2, d * 0.75, "#8b9490", 0.036);
        roofBox(
          px - w * 0.1,
          h + 2.78,
          pz,
          w * 0.39,
          0.9,
          d * 0.35,
          "#bcc0b8",
          0.036,
        );
      }
    } else if (
      !pitchedHousing &&
      b.id !== "265004775" &&
      b.id !== "190427809" &&
      b.id !== "190444424" &&
      b.complexId !== "r7940925" &&
      b.kind !== "gym" &&
      b.kind !== "library" &&
      b.kind !== "utility" &&
      !(b.holes && b.holes.length) &&
      h >= 10 &&
      width >= 16 &&
      depth >= 12 &&
      Math.max(width, depth) / Math.min(width, depth) < 4.5
    ) {
      // Stair-head penthouse, rooftop HVAC chillers & glazed skylight bays on flat roofs.
      const seed = (Number.parseInt(b.id, 10) || 17) % 11;
      const alignX = width >= depth;
      const span = alignX ? width : depth;
      const across = alignX ? depth : width;
      const pw = Math.min(across * 0.34, 7.2);
      const pl = Math.min(span * 0.16, 8.5);
      const offset = (seed % 2 ? 1 : -1) * span * 0.18;
      const px = cx + (alignX ? offset : 0);
      const pz = cz + (alignX ? 0 : offset);
      roofBox(px, h + 1.15, pz, alignX ? pl : pw, 2.3, alignX ? pw : pl, "#d4d0c5", 0.035);
      roofBox(px, h + 2.36, pz, (alignX ? pl : pw) + 0.35, 0.18, (alignX ? pw : pl) + 0.35, "#9ea4a0", 0.035);
      // Paired compact HVAC boxes near opposite side.
      const hx = cx - (alignX ? offset * 0.85 : 0);
      const hz = cz - (alignX ? 0 : offset * 0.85);
      for (const s of [-1, 1]) {
        const ux = hx + (alignX ? s * 1.55 : 0);
        const uz = hz + (alignX ? 0 : s * 1.55);
        roofBox(ux, h + 0.65, uz, 1.9, 1.3, 1.5, "#b7bec2", 0.035);
        roofBox(ux, h + 1.33, uz, 1.5, 0.1, 1.1, "#6c7983", 0.035);
      }
      // Academic & hall roofs get a recessed glazed skylight ridge.
      if ((b.kind === "academic" || b.kind === "hall") && across >= 16) {
        const sw = alignX ? span * 0.24 : across * 0.26;
        const sd = alignX ? across * 0.26 : span * 0.24;
        roofBox(cx, h + 0.28, cz, sw + 0.5, 0.55, sd + 0.5, "#c5c8c2", 0.035);
        roofBox(cx, h + 0.58, cz, sw, 0.18, sd, "#587a92", 0.035);
      }
    }
  }
  if (roofProps.length) {
    const roofMesh = new T.InstancedMesh(
      boxGeom,
      new T.MeshLambertMaterial({ color: 0xffffff }),
      roofProps.length,
    );
    const col = new T.Color();
    roofProps.forEach(([m, c], i) => {
      roofMesh.setMatrixAt(i, m);
      roofMesh.setColorAt(i, col.set(c));
    });
    roofMesh.castShadow = true;
    roofMesh.receiveShadow = true;
    scene.add(roofMesh);
  }
  scene.add(
    meshBucket(
      roofPanels,
      new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }),
    ),
  );
  return { shell, rim };
}
function vegetation(positions) {
  const group = new T.Group(),
    n = positions.length,
    dummy = new T.Object3D();
  const trunk = new T.InstancedMesh(
    new T.CylinderGeometry(0.2, 0.33, 1, 6),
    new T.MeshLambertMaterial({ color: "#726254" }),
    n,
  );
  // Bake a sunlit warm-lime top to cool-teal shaded underside gradient into the shared canopy geometry.
  const leafGeom = new T.IcosahedronGeometry(1, 1);
  const posAttr = leafGeom.getAttribute("position");
  const vColors = new Float32Array(posAttr.count * 3);
  const topTint = new T.Color("#c8d69a"),
    midTint = new T.Color("#83a86d"),
    botTint = new T.Color("#536959"),
    tmpCol = new T.Color();
  for (let i = 0; i < posAttr.count; i++) {
    const vx = posAttr.getX(i),
      vy = posAttr.getY(i),
      vz = posAttr.getZ(i);
    const t = T.MathUtils.clamp((vy + 1) * 0.5, 0, 1);
    if (t < 0.48) tmpCol.copy(botTint).lerp(midTint, t / 0.48);
    else tmpCol.copy(midTint).lerp(topTint, (t - 0.48) / 0.52);
    const dapple = Math.sin(vx * 7.1 + vz * 5.3 + vy * 3.7) * 0.04;
    vColors[i * 3] = T.MathUtils.clamp(tmpCol.r + dapple, 0, 1);
    vColors[i * 3 + 1] = T.MathUtils.clamp(tmpCol.g + dapple * 0.9, 0, 1);
    vColors[i * 3 + 2] = T.MathUtils.clamp(tmpCol.b - dapple * 0.5, 0, 1);
  }
  leafGeom.setAttribute("color", new T.BufferAttribute(vColors, 3));
  const leaves = new T.InstancedMesh(
    leafGeom,
    new T.MeshLambertMaterial({
      color: 0xffffff,
      vertexColors: true,
      flatShading: true,
    }),
    n * 3,
  );
  const greens = [
    "#a2b67f",
    "#b7bb81",
    "#92ab7d",
    "#c1c182",
    "#9ab47c",
    "#86a47b",
  ];
  const color = new T.Color();
  positions.forEach(([x, z, r, v], i) => {
    const h = r * (1.28 + v * 0.45);
    dummy.position.set(x, h / 2, z);
    dummy.scale.set(1, h, 1);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    trunk.setMatrixAt(i, dummy.matrix);
    for (let k = 0; k < 3; k++) {
      const angle = v * 7 + k * 2.4;
      dummy.position.set(
        x + Math.cos(angle) * r * 0.31,
        h + r * 0.27 + k * r * 0.22,
        z + Math.sin(angle) * r * 0.31,
      );
      dummy.rotation.set(0.1, angle, 0.05);
      dummy.scale.set(r * (0.78 - k * 0.045), r * (0.94 + k * 0.03), r * 0.79);
      dummy.updateMatrix();
      leaves.setMatrixAt(i * 3 + k, dummy.matrix);
      color
        .set(greens[Math.min(5, Math.floor(v * 6))])
        .offsetHSL((k - 1) * 0.012, 0.02, k * 0.025);
      leaves.setColorAt(i * 3 + k, color);
    }
  });
  trunk.castShadow = true;
  leaves.castShadow = true;
  leaves.receiveShadow = true;
  group.add(trunk, leaves);
  return group;
}
function meadowMaterial(map) {
  const material = new T.MeshLambertMaterial({ map });
  material.onBeforeCompile = (shader) => {
    shader.vertexShader =
      "varying vec2 groundMetres;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\ngroundMetres=position.xz;",
      );
    shader.fragmentShader =
      "varying vec2 groundMetres;\n" +
      shader.fragmentShader.replace(
        "#include <map_fragment>",
        `
      #include <map_fragment>
      float grass = smoothstep(0.015,0.085,diffuseColor.g-diffuseColor.r);
      vec2 cell=groundMetres*vec2(13.0,17.0);
      vec2 seed=floor(cell);
      float noise=fract(sin(dot(seed,vec2(27.61,51.63)))*13053.22);
      float blades=cos(fract(cell.y)*6.28+noise*3.)*.035+noise*.09-.045;
      float nearField=1.-smoothstep(.22,1.,max(fwidth(cell.x),fwidth(cell.y)));
      float tone=sin(groundMetres.x*.30+cos(groundMetres.y*.22))*.024;
      diffuseColor.rgb *= mix(vec3(1.),vec3(.90,.96,.95)*(1.+tone+blades*nearField),grass);
    `,
      );
  };
  return material;
}
function buildXueyuanScene(scene, r, skins, refresh, treePoints) {
  const { shell, rim } = architecture(scene, r, skins);
  addNewMainRoofDetails(shell);
  const concourse = new T.Group();
  concourse.name = "新主楼公共连廊";
  buildNewMainConcourse(concourse);
  shell.add(concourse);
  addStreetSurfaces(scene, r);
  addBakeryDetail(scene);
  addEastDining(scene);
  addNorthPlaza(scene);
  addTeachingBlocks(scene);
  addHaitangCafe(scene);
  addHeyiComplex(scene);
  addZhixing(scene);
  addStudentFive(scene);
  addFiveLobby(scene);
  const residence = addFiveResidence(scene);
  const forecourtTrees = addMainFront(scene, refresh);
  addOldMainInterior(scene);
  addOldMainUpper(scene);
  addLibraryFrontage(scene);
  addNorthDining(scene);
  addAxisRefinements(scene);
  addTDCourse(scene);
  addCourtFences(scene);
  const newMainStairs = addNewMainStairs(scene);
  addNewMainBusStop(scene);
  const paintedRisers = newMainStairs.getObjectByName("彩绘踢面");
  const structure = [...passageArchTriangles];
  for (const { supports } of mainPassages)
    for (const { points, height } of supports) {
      for (let i = 0; i < 4; i++) {
        const a = points[i],
          b = points[(i + 1) % 4];
        for (const [p, y] of [
          [a, 0],
          [b, 0],
          [a, height],
          [a, height],
          [b, 0],
          [b, height],
        ])
          structure.push(p[0], y, p[1]);
      }
    }
  const corridorGeometry = new T.BufferGeometry();
  corridorGeometry.setAttribute(
    "position",
    new T.Float32BufferAttribute(structure, 3),
  );
  corridorGeometry.computeVertexNormals();
  const corridorStone = new T.Mesh(
    corridorGeometry,
    new T.MeshLambertMaterial({ color: "#c7bdab", side: T.DoubleSide }),
  );
  corridorStone.castShadow = corridorStone.receiveShadow = true;
  scene.add(corridorStone);
  addNeighborhoodDetails(scene);
  // 室内（与校园同一空间）：几何体由各 zone 自己生成。
  const zoneGroups = allZones().filter((zone) => zone.build).map((zone) => {
    const group = zone.build();
    scene.add(group);
    const [cx, cz] = zone.toWorld(
      ((zone.layout.cols - 1) * zone.layout.tile) / 2,
      ((zone.layout.rows - 1) * zone.layout.tile) / 2,
    );
    return { zone, group, cx, cz, reach: 140 + Math.hypot(zone.layout.cols, zone.layout.rows) * zone.layout.tile };
  });
  const shops=buildShops();scene.add(...shops);
  const hall13=buildDorm13();scene.add(hall13);
  function showZones(x, z) {
    for(const shop of shops)shop.visible=x!==null&&Math.hypot(x-shop.position.x,z-shop.position.z)<65;
    hall13.visible=x!==null&&Math.hypot(x-449,z-190)<130;
    for (const g of zoneGroups) g.group.visible = x !== null && Math.hypot(g.cx - x, g.cz - z) < g.reach;
  }
  addVenueDetail(scene, refresh);
  addSportsDetail(scene);
  addMonumentDetails(scene);
  const gardenTrees = addGardenDetail(scene);
  addLandmarkDetails(scene, shell);
  function cutaway(inside) {
    if (rim.visible === inside) return;
    rim.visible = inside;
    shell.visible = !inside;
    r.shadowMap.needsUpdate = true;
  }
  const axisGroup = new T.Group();
  const axisTrees = addAxisScene(axisGroup);
  scene.add(axisGroup);
  const surveyedTrees = new Set(recordedTrees.map((p) => p.join(",")));
  function blocksEntrance(x, z, radius) {
    if (x > 775 && x < 800 && z > 448 && z < 484) return true;
    if (surveyedTrees.has([x, z].join(","))) return false;
    if (replacesFiveLobbyTree(x, z) || nearMarketExitTree(x, z) ||
        replacesGrandstandPlanting(x, z, radius)) return true;
    // Keep the central approach clear of representative planting at these two entrances.
    return (
      (x > 553 && x < 579 && z > 521 && z < 541) ||
      (x > 442 && x < 470 && z > 201 && z < 223) ||
      (x > 797 && x < 832 && z > 675 && z < 686)
    );
  }
  const surrounding = treePoints.filter(
    ([x, z, radius]) =>
      !blocksEntrance(x, z, radius) &&
      !replacesZhixingPlanting(x, z) &&
      !(x > 613 && x < 729 && z > 86 && z < 185) &&
      !replacesNewMainTree(x, z) &&
      !replacesNorthPlazaTree(x, z) &&
      !replacesGardenTree(x, z) &&
      !replacesTeachingPairTree(x, z) &&
      !(
        x > 914 &&
        x < 1048 &&
        Math.abs(z - (266.05 - 0.03634 * (x - 945.05))) < 32
      ),
  ).map(([x, z, radius, variation]) => [x, z, oldMainBridgeTreeRadius(x, z, radius), variation]);
  addStreetLife(scene, surrounding);

  return {
    surrounding,
    trees: [axisTrees, gardenTrees, forecourtTrees],
    showZones, residence, paintedRisers, cutaway, hall13,
  };
}

export function makeModel(canvas, ground, treePoints, skins, refresh, alternate) {
  const r = new T.WebGLRenderer({
    canvas,
    antialias: quality.antialias,
    alpha: false,
    stencil: true,
    powerPreference: "low-power",
  });
  r.setPixelRatio(Math.min(devicePixelRatio || 1, quality.pixelRatio));
  r.toneMapping = T.ACESFilmicToneMapping;
  r.toneMappingExposure = 1.03;
  r.shadowMap.enabled = quality.shadows;
  r.shadowMap.type = T.PCFSoftShadowMap;
  r.shadowMap.autoUpdate = false;
  r.shadowMap.needsUpdate = true;
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-500, 500, 500, -500, 1, 5500);
  scene.background = new T.Color("#d6e4f2");
  const hemi = new T.HemisphereLight("#bad8ff", "#7b8fa8", 1.24);
  scene.add(hemi);
  const sun = new T.DirectionalLight("#fff1d6", 2.55);
  sun.position.set(1090, 690, 55);
  sun.target.position.set(550, 0, 480);
  scene.add(sun, sun.target);
  sun.castShadow = true;
  sun.shadow.mapSize.set(quality.shadowMapSize, quality.shadowMapSize);
  Object.assign(sun.shadow.camera, {
    left: -790,
    right: 790,
    top: 790,
    bottom: -790,
    near: 5,
    far: 2600,
  });
  sun.shadow.normalBias = 0.35;
  sun.shadow.bias = -0.00016;
  const t = texture(ground, r);
  const floor = new T.Mesh(
    alternate ? alternate.groundGeometry() : groundGeometry(extent),
    meadowMaterial(t),
  );
  floor.receiveShadow = true;
  scene.add(floor);
  const campus = alternate
    ? { ...alternate.buildScene(scene), surrounding: treePoints }
    : buildXueyuanScene(scene, r, skins, refresh, treePoints);
  const shuttleStop = shuttleStops[alternate ? "shahe" : "xueyuan"];
  const coach = createRideableCoach({ name: "BH207", plate: "京A·HK207", routeText: "学院路 ⇄ 沙河" });
  coach.group.position.set(shuttleStop.point[0], 0, shuttleStop.point[1]);
  coach.group.rotation.y = shuttleStop.yaw;
  coach.group.traverse((object) => { object.userData.dynamic = true; });
  scene.add(coach.group);
  const { surrounding, trees: placeTrees, showZones, residence, paintedRisers, cutaway, hall13 } = campus;
  const avatar = createStudent();
  const egoRig = createEgoRig();
  egoRig.group.traverse((o) => (o.userData.dynamic = true));
  const floorAt = alternate?.floorAt ?? ((x, z, floor) =>
    northPlazaFloor(x, z, floor) || walkingHeight(x, z, floor));
  const clearSegment = alternate?.canWalkSegment ?? canWalkSegment;
  scene.add(avatar.group, egoRig.group);
  const forest = vegetation(surrounding),
    nearTrees = makeNearbyTrees(surrounding);
  scene.add(nearTrees.group);
  // 全校树木按 160 米分块，使视锥剔除生效；近景树木替换时按原编号隐藏/恢复分块里的实例。
  const forestChunks = forest.children.map((mesh) => chunkInstancedMesh(mesh));
  let closeTreeIds = [];
  function updateTrees(x, z, enabled) {
    const ids = nearTrees.update(x, z, enabled);
    if (!ids) return;
    for (let j = 0; j < forest.children.length; j++) {
      const handle = forestChunks[j], copies = j === 0 ? 1 : 3;
      if (!handle) continue;
      for (const id of closeTreeIds)
        for (let k = 0; k < copies; k++) handle.show(id * copies + k);
      for (const id of ids)
        for (let k = 0; k < copies; k++) handle.hide(id * copies + k);
      handle.commit();
    }
    closeTreeIds = ids;
    r.shadowMap.needsUpdate = true;
  }
  scene.add(forest);
  const vector = new T.Vector3(),
    perspective = new T.PerspectiveCamera(56, 1, 0.13, 1650);
  const oblique = new T.OrthographicCamera(-16, 16, 10, -10, 0.1, 1100);
  let walkingCamera = perspective, residenceLevel = 0;
  const breadcrumbs = new T.InstancedMesh(
    new T.CircleGeometry(0.18, 12),
    new T.MeshBasicMaterial({
      color: "#2b8b80",
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
    }),
    48,
  );
  const crumbMatrix = new T.Object3D();
  crumbMatrix.rotation.x = -Math.PI / 2;
  breadcrumbs.frustumCulled = false;
  breadcrumbs.userData.dynamic = true;
  breadcrumbs.visible = false;
  scene.add(breadcrumbs);
  function showTrail(s) {
    let count = 0,
      from = [s.x, s.z],
      ahead = 1.1,
      floor = s.floor || 0;
    let previous = from;
    for (const to of s.path || []) {
      const dx = to[0] - from[0],
        dz = to[1] - from[1],
        len = Math.hypot(dx, dz);
      while (ahead < len && count < 48) {
        const px = from[0] + (dx * ahead) / len,
          pz = from[1] + (dz * ahead) / len;
        floor = alternate?.continuousHeight?.(previous, [px, pz], floor) ?? floorAt(px, pz, floor);
        previous = [px, pz];
        crumbMatrix.position.set(px, floor + 0.1, pz);
        crumbMatrix.updateMatrix();
        breadcrumbs.setMatrixAt(count++, crumbMatrix.matrix);
        ahead += 1.8;
      }
      if (count >= 48) break;
      ahead -= len;
      floor = alternate?.continuousHeight?.(previous, to, floor) ?? floor;
      previous = from = to;
    }
    breadcrumbs.count = count;
    breadcrumbs.visible = count > 0;
    if (count) breadcrumbs.instanceMatrix.needsUpdate = true;
  }
  const skyCanvas = document.createElement("canvas");
  skyCanvas.width = 1024;
  skyCanvas.height = 512;
  const skyCtx = skyCanvas.getContext("2d"),
    gradient = skyCtx.createLinearGradient(0, 0, 0, 512);
  gradient.addColorStop(0, "#3b7ed4");
  gradient.addColorStop(0.28, "#74b4ec");
  gradient.addColorStop(0.49, "#c4def7");
  gradient.addColorStop(0.61, "#dce8f4");
  gradient.addColorStop(1, "#7b9396");
  skyCtx.fillStyle = gradient;
  skyCtx.fillRect(0, 0, 1024, 512);
  alternate?.paintSky?.(skyCtx);
  const skyMap = texture(skyCanvas, r);
  skyMap.mapping = T.EquirectangularReflectionMapping;
  const mapSky = new T.Color("#d6e4f2");
  const overcastSky = new T.Color("#f0eff3");
  const overcastHaze = new T.FogExp2("#e7e7e9", 0.0024);
  const daylight = { sky: hemi.color.clone(), ground: hemi.groundColor.clone(),
    ambient: hemi.intensity, sun: sun.intensity };
  const defaultSunOffset = alternate?.sunOffset ?? [540, 690, -425];
  let direction = [...defaultSunOffset],
    shading = "overview",
    shadowX = 0,
    shadowZ = 0;
  function lightView(x, z, walk, offset = defaultSunOffset) {
    if (
      Math.hypot(
        offset[0] - direction[0],
        offset[1] - direction[1],
        offset[2] - direction[2],
      ) < 14 &&
      shading === (walk ? "walk" : "overview") &&
      (!walk || Math.hypot(x - shadowX, z - shadowZ) < 12)
    )
      return;
    shading = walk ? "walk" : "overview";
    direction = [offset[0], offset[1], offset[2]];
    shadowX = x;
    shadowZ = z;
    const reach = walk ? 93 : 790;
    sun.position.set(x + offset[0], offset[1], z + offset[2]);
    sun.target.position.set(x, 0, z);
    Object.assign(sun.shadow.camera, {
      left: -reach,
      right: reach,
      top: reach,
      bottom: -reach,
    });
    sun.shadow.camera.updateProjectionMatrix();
    sun.shadow.normalBias = walk ? 0.085 : 0.35;
    r.shadowMap.needsUpdate = true;
  }
  // 其余静态的大型 InstancedMesh 也分块（近景树木组会改实例数量，标记为 dynamic 跳过）。
  nearTrees.group.traverse((o) => (o.userData.dynamic = true));
  chunkStaticInstances(scene);
  const weather = createWeatherSystem({
    scene,
    renderer: r,
    sun,
    hemi,
    defaultSunOffset,
    roads: alternate?.roads ?? campusWalkingRoads,
    buildings: alternate?.buildings ?? buildings,
    excludedRoots: [avatar.group, egoRig.group, breadcrumbs],
    onNeedsRender: refresh,
  });
  const haze = new T.FogExp2("#c6dcf0", 0.0009);
  const aircraftQuat = new T.Quaternion(),
    cockpitLookQuat = new T.Quaternion(),
    cockpitEuler = new T.Euler(0, 0, 0, "YXZ"),
    cockpitEyeOffset = new T.Vector3();
  const ray = new T.Raycaster(),
    plane = new T.Plane(new T.Vector3(0, 1, 0), 0);
  function foliage(visible) {
    if (forest.visible !== visible) {
      forest.visible = visible;
      for (const trees of placeTrees ?? []) trees.visible = visible;
      r.shadowMap.needsUpdate = true;
    }
  }

  let lastPlayer = [0, 0];
  const coachEye = new T.Vector3(), coachAim = new T.Vector3();
  let lastDoor = 0, lastCoachShadow = 0;
  function renderShuttle(state, clock, width, height, trees) {
    walkingCamera = perspective;
    perspective.aspect = width / height;
    perspective.near = 0.055;
    perspective.far = 1700;
    perspective.fov = width / height < 0.8 ? 76 : 70;
    coach.group.updateMatrixWorld(true);
    const { lookYaw, lookPitch, point } = state;
    const cos = Math.cos(lookYaw), sin = Math.sin(lookYaw);
    if (state.view === "chase") {
      coachEye.set(9.8 * cos, 4.2 + Math.sin(lookPitch) * 3.1, -9.8 * sin);
      coachAim.set(-0.75, 1.7, 0);
      coach.group.localToWorld(coachEye);
      coach.group.localToWorld(coachAim);
    } else {
      const [x, y, z] = state.eye, level = Math.cos(lookPitch);
      coachEye.set(x, y, z);
      coachAim.set(x - cos * 8 * level, y + Math.sin(lookPitch) * 8, z + sin * 8 * level);
      coach.body.localToWorld(coachEye);
      coach.body.localToWorld(coachAim);
    }
    perspective.position.copy(coachEye);
    perspective.lookAt(coachAim);
    perspective.updateProjectionMatrix();
    perspective.updateMatrixWorld();
    avatar.group.visible = egoRig.group.visible = false;
    cutaway?.(false);
    updateTrees(point[0], point[1], trees);
    foliage(trees);
    campus.updateView?.(point[0], point[1], true);
    const weatherActive = weather.applyWalkFrame({
      camera: perspective, iso: false, flight: false, agl: 0, indoors: false,
      player: {
        x: point[0], y: 0, groundY: 0, z: point[1], yaw: state.yaw,
        speed: 0, rideMode: "walk", airborne: true, indoors: false,
      },
    });
    lightView(point[0], point[1], true, weather.sunOffset);
    if (state.speed > 0.1 && clock - lastCoachShadow > 0.14) {
      lastCoachShadow = clock;
      r.shadowMap.needsUpdate = true;
    }
    r.render(scene, perspective);
    return weatherActive;
  }
  const referenceCamera = new T.PerspectiveCamera(54, 1, 0.16, 620);
  const referenceTop = new T.OrthographicCamera(-1, 1, 1, -1, 0.16, 620);
  referenceTop.up.set(0, 0, -1);
  return {
    /** 校园场景（远端玩家等需要往场景里加物体的模块使用）。 */
    scene,
    /** 调试与性能统计用（如 window.__atlas.explorer），业务代码不要依赖。 */
    debug: { scene, renderer: r, weather },
    setWeather(state, immediate = false) {
      weather.setState(state, immediate);
    },
    weatherSnapshot() {
      return weather.getSnapshot();
    },
    resize(w, h) {
      r.setSize(w, h, false);
    },
    // 固定机位的画面和漫游使用同一份场景，不受玩家、路线和上一个机位影响。
    renderReference(view, width, height) {
      const restoreWeather = weather.beginReferenceRender();
      try {
        const { eye, aim, fov, span, trees = true, range = 620, sunOffset, roll = 0,
          verticalShift = 0, stairArtwork = true, overcast, lightLevels } = view;
        const aspect = width / height;
        const camera = span ? referenceTop : referenceCamera;
        if (span) {
          Object.assign(camera, { left: -span * aspect / 2, right: span * aspect / 2,
            top: span / 2, bottom: -span / 2 });
        } else {
          Object.assign(camera, { aspect, fov });
          // 模拟原片的移轴校正。正值把地物在画面中下移相应的画幅高度比例。
          if (verticalShift) camera.setViewOffset(width, height, 0, -height * verticalShift, width, height);
          else camera.clearViewOffset();
        }
        camera.far = range;
        camera.position.set(...eye);
        camera.lookAt(...aim);
        if (roll) camera.rotateZ(T.MathUtils.degToRad(roll));
        camera.updateProjectionMatrix();
        camera.updateMatrixWorld();
        avatar.group.visible = false;
        egoRig.group.visible = false;
        breadcrumbs.visible = false;
        if (paintedRisers) paintedRisers.visible = stairArtwork;
        cutaway?.(false);
        residence?.show(1);
        showZones?.(eye[0], eye[2]);
        foliage(trees);
        updateTrees(eye[0], eye[2], trees && eye[1] < 18);
        lightView(aim[0], aim[2], true, sunOffset);
        scene.background = overcast ? overcastSky : skyMap;
        scene.fog = span ? null : overcast ? overcastHaze : haze;
        if (overcast) {
          hemi.color.set("#f3edf2");
          hemi.groundColor.set("#b7aeb1");
          hemi.intensity = 1.57;
          sun.intensity = 0.53;
        } else if (lightLevels) {
          [hemi.intensity, sun.intensity] = lightLevels;
        } else {
          hemi.color.copy(daylight.sky);
          hemi.groundColor.copy(daylight.ground);
          hemi.intensity = daylight.ambient;
          sun.intensity = daylight.sun;
        }
        try {
          r.render(scene, camera);
        } finally {
          hemi.color.copy(daylight.sky);
          hemi.groundColor.copy(daylight.ground);
          hemi.intensity = daylight.ambient;
          sun.intensity = daylight.sun;
        }
        return { ...r.info.render };
      } finally {
        restoreWeather();
      }
    },
    render(v, w, h) {
      showZones?.(null, null);
      residence?.show(1);
      cutaway?.(false);
      if (paintedRisers) paintedRisers.visible = true;
      breadcrumbs.visible = false;
      avatar.group.visible = false;
      egoRig.group.visible = false;
      updateTrees(0, 0, false);
      const overviewLive = weather.applyOverviewFrame();
      lightView(...(alternate?.center ?? [550, 480]), false, weather.sunOffset);
      const a = w / h;
      camera.left = (-v.span * a) / 2;
      camera.right = (v.span * a) / 2;
      camera.top = v.span / 2;
      camera.bottom = -v.span / 2;
      camera.position.set(
        v.x + Math.sin(v.bearing) * Math.cos(v.tilt) * 1900,
        Math.sin(v.tilt) * 1900,
        v.y + Math.cos(v.bearing) * Math.cos(v.tilt) * 1900,
      );
      camera.lookAt(v.x, 0, v.y);
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld();
      foliage(v.trees);
      campus.updateView?.(v.x, v.y, false);
      r.render(scene, camera);
      return overviewLive;
    },
    renderWalk(s, w, h, trees) {
      lastPlayer = [s.x, s.z];
      if (s.shuttle) {
        const shuttle = s.shuttle;
        coach.group.position.set(shuttle.point[0], 0, shuttle.point[1]);
        coach.group.rotation.y = shuttle.yaw;
        coach.body.rotation.z = shuttle.lean;
        coach.setDoorOpen(shuttle.doorOpen);
        coach.setWheels(shuttle.travelled / 0.5, shuttle.steer);
        if (shuttle.doorOpen !== lastDoor) {
          lastDoor = shuttle.doorOpen;
          r.shadowMap.needsUpdate = true;
        }
        if (shuttle.onboard) return renderShuttle(shuttle, s.clock, w, h, trees);
      }
      const surfaceY = s.floor ?? floorAt(s.x, s.z, 0);
      const floor = residence && (fiveResidenceLevel(surfaceY) ||
        (inFiveStairwell(s.x, s.z) && fiveWalkStorey(surfaceY)));
      const newMainLevel = residence && newMainConcourseFloorAtHeight(surfaceY);
      const inConcourse = newMainLevel && newMainConcourseContains(s.x, s.z, newMainLevel);
      const inTeachingThree = !alternate && threeLocation(s.x, s.z, surfaceY);
      const inOldMain = !alternate && oldMainLocation(s.x, s.z, surfaceY);
      residenceLevel = floor && insideFiveResidence(s.x, s.z, floor) ? floor : 0;
      if (residenceLevel) residence.show(residenceLevel, s.x, s.z);
      else residence?.show(1);
      const flight = s.rideMode === "plane" ? s.flight : null;
      const altitude = flight ? flight.altitude : surfaceY;
      const agl = flight ? Math.max(0, altitude - surfaceY) : 0;
      const inDorm13 = !alternate && (s.inLift || inside13(s.x, s.z, surfaceY));
      const indoors = flight ? false : alternate ? alternate.indoors?.(s.x, s.z, surfaceY) :
        inOldMain || inTeachingThree || inDorm13 || inConcourse || residenceLevel ||
        (surfaceY < 0 && fiveFloor(s.x, s.z, surfaceY) < 0) || Boolean(zoneAt(s.x, s.z, surfaceY));
      showZones?.(s.x, s.z);
      if (hall13?.visible) hall13.userData.updateLifts();
      const iso = s.iso && !indoors && !s.rest,
        eye = !s.rest && (inDorm13 || inConcourse || s.eye || (inTeachingThree && !inTeachingThree.level) || (s.iso && indoors));
      const cockpitView = Boolean(eye && flight);
      cutaway?.(!flight && iso && insideNewMainCourt(s.x, s.z));
      if (paintedRisers) paintedRisers.visible = !iso || s.distance < 26;
      avatar.pose(cockpitView ? { ...s, cockpitView: true } : s, surfaceY, floorAt);
      avatar.group.visible = !eye || cockpitView;
      egoRig.group.visible = eye;
      egoRig.update({
        active: eye,
        mode: s.rideMode ?? null,
        x: s.x,
        y: surfaceY + (s.jumpHeight || 0),
        z: s.z,
        bearing: s.bearing,
        cameraPitch: s.pitch,
        avatarYaw: s.avatarYaw,
        rideLean: s.rideLean || 0,
        rideDistance: s.rideDistance || 0,
        speed: s.speed || 0,
        clock: s.clock || 0,
        flight,
      });
      perspective.aspect = w / h;
      perspective.near = eye ? 0.08 : 0.13;
      perspective.far = alternate && indoors ? 240 : flight ? 2400 : 1650;
      perspective.fov = cockpitView
        ? w / h < 0.8 ? 78 : 70
        : eye
          ? w / h < 0.8 ? 76 : 70
          : flight
            ? w / h < 0.8 ? 66 : 56
            : w / h < 0.8 ? 65 : 52;
      const sx = Math.sin(s.bearing),
        sz = Math.cos(s.bearing);
      walkingCamera = iso ? oblique : perspective;
      showTrail(s);
      if (s.rest) {
        const { camera: anchor, cameraY, point, target = point, targetY,
          orbitYaw, orbitPitch, zoom, kind } = s.rest;
        const dx = anchor[0] - target[0], dz = anchor[1] - target[1];
        const sin = Math.sin(orbitYaw), cos = Math.cos(orbitYaw);
        const desired = [target[0] + dx * cos + dz * sin, target[1] - dx * sin + dz * cos];
        const offsetX = desired[0] - anchor[0], offsetZ = desired[1] - anchor[1];
        const pointAt = (t) => [anchor[0] + offsetX * t, anchor[1] + offsetZ * t];
        let travel = 1;
        if (orbitYaw && !clearSegment(anchor, desired, surfaceY)) {
          // Stop on the aisle side of the wall or furniture, with room for the near plane.
          let lo = 0, hi = 1;
          for (let i = 0; i < 7; i++) {
            const mid = (lo + hi) / 2;
            if (clearSegment(anchor, pointAt(mid), surfaceY)) lo = mid;
            else hi = mid;
          }
          travel = Math.max(0, lo - 0.15 / Math.hypot(offsetX, offsetZ));
        }
        const [cameraX, cameraZ] = pointAt(travel);
        const radius = Math.hypot(dx, dz);
        const angle = Math.atan2(cameraY - targetY, radius) + orbitPitch;
        const height = T.MathUtils.clamp(targetY + radius * Math.tan(angle),
          kind === "sleep" ? 2.02 : 0.65, kind === "sleep" ? 2.62 : 1.53);
        perspective.fov = Math.min(94, (w / h < 0.8 ? 82 : 60) * zoom);
        perspective.position.set(cameraX, surfaceY + height, cameraZ);
        perspective.lookAt(target[0], surfaceY + targetY, target[1]);
      } else if (iso) {
        const rise = Math.max(0.52, Math.min(1.2, 0.66 + s.pitch * 0.58)),
          span = Math.max(9, s.distance * 1.55),
          back = Math.max(100, span * 1.3);
        oblique.left = (-span * w) / h / 2;
        oblique.right = -oblique.left;
        oblique.top = span / 2;
        oblique.bottom = -span / 2;
        oblique.position.set(
          s.x + sx * back,
          altitude + 1.0 + Math.tan(rise) * back,
          s.z + sz * back,
        );
        // Frame the approach and the facade ahead of the walker.
        const lead = span * (s.distance > 28 ? 0.28 : 0.19);
        oblique.position.x -= sx * lead;
        oblique.position.z -= sz * lead;
        oblique.lookAt(s.x - sx * lead, altitude + 1.0, s.z - sz * lead);
      } else if (cockpitView) {
        // 第一人称北京一号座舱：机位锁定在驾驶座，与机身共享完整俯仰/滚转/偏航姿态，并支持拖动环视两翼引擎。
        cockpitEuler.set(flight.pitch, s.avatarYaw, flight.roll, "YXZ");
        aircraftQuat.setFromEuler(cockpitEuler);
        cockpitEuler.set((s.flightOrbitPitch || 0) - 0.06, s.flightOrbitYaw || 0, 0, "YXZ");
        cockpitLookQuat.setFromEuler(cockpitEuler);
        cockpitEyeOffset.set(0, 1.29, -0.17).applyQuaternion(aircraftQuat);
        perspective.position.set(
          s.x + cockpitEyeOffset.x,
          altitude + cockpitEyeOffset.y,
          s.z + cockpitEyeOffset.z,
        );
        perspective.quaternion.copy(aircraftQuat).multiply(cockpitLookQuat);
      } else if (eye) {
        const rideHeight =
          s.rideMode === "ebike" ? 1.56 :
          s.rideMode === "bike" ? 1.54 :
          s.rideMode === "scooter" ? 1.62 :
          s.rideMode === "skateboard" ? 1.60 :
          s.rideMode === "balance" ? 1.68 : 1.64;
        const walkBob = !s.rideMode && !s.jumpHeight
          ? Math.sin(s.phase * Math.PI * 4) * 0.018 * Math.min(1, s.motion)
          : 0;
        const eyeY = surfaceY + rideHeight + s.jumpHeight + walkBob;
        perspective.position.set(s.x, eyeY, s.z);
        perspective.lookAt(
          s.x - sx * 14,
          eyeY + (s.pitch - 0.28) * 18,
          s.z - sz * 14,
        );
        if (s.rideLean) perspective.rotateZ(s.rideLean * 0.28);
      } else if (flight) {
        const d = s.distance;
        const camPitch = T.MathUtils.clamp(s.pitch - flight.pitch * 0.30, -0.45, 1.05);
        const horiz = Math.cos(camPitch) * d;
        const camY = Math.max(surfaceY + 0.65, altitude + 1.05 + Math.sin(camPitch) * d);
        perspective.position.set(s.x + sx * horiz, camY, s.z + sz * horiz);
        perspective.lookAt(
          s.x - sx * d * 0.20,
          altitude + 0.88 + Math.sin(flight.pitch) * d * 0.16,
          s.z - sz * d * 0.20,
        );
      } else {
        const origin = [s.x, s.z],
          clear = (d) =>
            clearSegment(origin, [s.x + sx * d, s.z + sz * d], surfaceY);
        let d = s.distance;
        if (!clear(d)) {
          let lo = 0,
            hi = d;
          for (let i = 0; i < 7; i++) {
            const mid = (lo + hi) / 2;
            if (clear(mid)) lo = mid;
            else hi = mid;
          }
          d = Math.max(0.15, lo - 0.35);
          avatar.group.visible = d > 1.35;
        }
        const jumpFollow = s.jumpHeight * 0.32;
        const lift = 1.2 + Math.max(-0.3, Math.sin(s.pitch) * d) + jumpFollow;
        perspective.position.set(
          s.x + sx * d,
          surfaceY + (indoors ? Math.min(2.72, lift) : lift),
          s.z + sz * d,
        );
        perspective.lookAt(
          s.x - sx * d * 0.42,
          surfaceY + 1.1 + d * 0.12 + jumpFollow,
          s.z - sz * d * 0.42,
        );
      }
      walkingCamera.updateProjectionMatrix();
      walkingCamera.updateMatrixWorld();
      updateTrees(s.x, s.z, trees && agl < 32);
      foliage(trees);
      campus.updateView?.(s.x, s.z, !iso);
      const lightLevels = alternate?.walkLightLevels?.(surfaceY);
      const weatherActive = weather.applyWalkFrame({
        camera: walkingCamera,
        iso,
        flight: Boolean(flight),
        agl,
        indoors: Boolean(indoors),
        lightLevels,
        player: {
          x: s.x,
          y: altitude + (s.jumpHeight || 0),
          groundY: surfaceY,
          z: s.z,
          yaw: s.avatarYaw ?? s.bearing,
          speed: s.speed || 0,
          rideMode: s.rideMode ?? "walk",
          airborne: Boolean(flight?.airborne || (s.jumpHeight && s.jumpHeight > 0.04)),
          indoors: Boolean(indoors),
        },
      });
      lightView(s.x, s.z, agl < 28, weather.sunOffset);
      r.render(scene, walkingCamera);
      return weatherActive;
    },
    groundPoint(px, py, w, h, playerFloor = 0) {
      ray.setFromCamera(
        { x: (px / w) * 2 - 1, y: 1 - (py / h) * 2 },
        walkingCamera,
      );
      if (alternate) {
        plane.constant = alternate.isWalkable ? -playerFloor : 0;
        const hit = ray.ray.intersectPlane(plane, vector);
        if (!hit || hit.distanceTo(walkingCamera.position) >= 450) return null;
        const point = [hit.x, hit.z];
        if (alternate.isWalkable && !alternate.isWalkable(point, playerFloor)) return null;
        return { point, floor: -plane.constant };
      }
      // 人在室内时，先在室内地面上选点。
      const cam = walkingCamera.position;
      const teachingThree = threeLocation(...lastPlayer, playerFloor);
      const oldMain = oldMainLocation(...lastPlayer, playerFloor);
      if (oldMain || teachingThree?.level === 2) {
        const oldLevels = oldMain ? [playerFloor, ...oldMainLevels.filter(y => Math.abs(y - playerFloor) <= 1.65)] :
          [oldMainSecondFloor];
        for (const floor of oldLevels) {
          plane.constant = -floor;
          const hit = ray.ray.intersectPlane(plane, vector);
          if (!hit || hit.distanceTo(cam) >= 120) continue;
          const target = oldMainWalkSurface(hit.x, hit.z, floor);
          if (target != null) return { point: [hit.x, hit.z], floor: target };
        }
      }
      if (!teachingThree || teachingThree.level) {
        const storey = teachingThree?.level ?? (oldMain && playerFloor >= threeFloors[1].y - 0.2 ? 2 : 1);
        const floor = threeFloors[storey - 1].y;
        plane.constant = -floor;
        const hit = ray.ray.intersectPlane(plane, vector);
        if (hit && hit.distanceTo(cam) < 120 && threeLocation(hit.x, hit.z, floor)?.level === storey &&
            isWalkable([hit.x, hit.z], floor)) return { point: [hit.x, hit.z], floor };
      }
      if (teachingThree && teachingThree.level !== 1) return null;
      if (oldMain) return null;

      if(playerFloor>=-.45 && Math.hypot(cam.x-449,cam.z-190)<95) for(const y of [...levels].sort((a,b)=>Math.abs(a-playerFloor)-Math.abs(b-playerFloor))){
        plane.constant=-y;
        const hit=ray.ray.intersectPlane(plane,vector);
        if(hit&&inside13(hit.x,hit.z,y)&&(inside13(...lastPlayer,playerFloor)||y===0))return {point:[hit.x,hit.z],floor:y};
      }
      const level = newMainConcourseFloorAtHeight(playerFloor);
      const inConcourse = level && newMainConcourseContains(...lastPlayer, level);
      const onNewMainDeck = level === 2 && newMainFloor(...lastPlayer, playerFloor) === newMainRoofHeight;
      if (inConcourse || onNewMainDeck) {
        plane.constant = -playerFloor;
        const hit = ray.ray.intersectPlane(plane, vector);
        if (hit && (newMainConcourseContains(hit.x, hit.z, level) ||
            (level === 2 && newMainFloor(hit.x, hit.z, playerFloor) === playerFloor && isWalkable([hit.x, hit.z], playerFloor))))
          return { point: [hit.x, hit.z], floor: playerFloor };
        if (inConcourse) return null;
      }
      const room = zoneAt(cam.x, cam.z, playerFloor) || zoneAt(...lastPlayer, playerFloor);
      if (room) {
        plane.constant = -room.y;
        const hit = ray.ray.intersectPlane(plane, vector);
        if (hit && room.claims(hit.x, hit.z) && room.walkable(hit.x, hit.z))
          return { point: [hit.x, hit.z], floor: room.floorAt(hit.x, hit.z) };
      }
      if (residenceLevel) {
        if (!fiveResidenceLevel(playerFloor)) return null;
        const floor = fiveResidenceHeight(residenceLevel);
        plane.constant = -floor;
        const hit = ray.ray.intersectPlane(plane, vector);
        if (hit && insideFiveResidence(hit.x, hit.z, residenceLevel) && isWalkable([hit.x, hit.z], floor))
          return { point: [hit.x, hit.z], floor };
        if (residenceLevel > 1) return null;
      }
      // Choose the topmost visible tread or deck before intersecting the pavement below.
      // A player walking under a side bridge can still pick the ground underneath.
      for (let h = newMainRoofHeight; h > 0.05; h -= 0.15) {
        plane.constant = -h;
        const hit = ray.ray.intersectPlane(plane, vector);
        if (!hit || hit.distanceTo(walkingCamera.position) > 450) continue;
        const level = newMainFloor(
          hit.x,
          hit.z,
          playerFloor < newMainRoofHeight - 0.4 &&
            walkingCamera.position.y < newMainRoofHeight
            ? 0
            : undefined,
        );
        if (level > 0.05 && Math.abs(level - h) < 0.075)
          return { point: [hit.x, hit.z], floor: level };
      }
      if (playerFloor >= 0) {
        for (const level of fiveLobbyLevels) {
          plane.constant = -level;
          const hit = ray.ray.intersectPlane(plane, vector);
          if (
            hit && hit.distanceTo(walkingCamera.position) < 450 &&
            fiveLobbyFloor(hit.x, hit.z) === level && isWalkable([hit.x, hit.z], level)
          )
            return { point: [hit.x, hit.z], floor: level };
        }
      }
      if (playerFloor >= 0) {
        for (const { height } of zhixingTerraces) {
          plane.constant = -height;
          const hit = ray.ray.intersectPlane(plane, vector);
          if (hit && hit.distanceTo(walkingCamera.position) < 450 &&
              zhixingFloor(hit.x, hit.z) === height && isWalkable([hit.x, hit.z], height))
            return { point: [hit.x, hit.z], floor: height };
        }
      }
      plane.constant = 0;
      const top = ray.ray.intersectPlane(plane, vector);
      if (top && top.distanceTo(cam) < 450 &&
          grandstandCrossing([cam.x, cam.z], [top.x, top.z])) {
        const highest = grandstandDecks.at(-1).y;
        for (let step = Math.round(highest / grandstandStepRise); step > 0; step--) {
          const floor = step * grandstandStepRise;
          plane.constant = -floor;
          const hit = ray.ray.intersectPlane(plane, vector);
          if (hit && Math.abs((grandstandWalkSurface(hit.x, hit.z, floor) ?? 0) - floor) < 0.001)
            return { point: [hit.x, hit.z], floor };
        }
        // 所有射线求交共用同一个向量，恢复后续地面拾取使用的交点。
        plane.constant = 0;
        ray.ray.intersectPlane(plane, vector);
      }
      if (
        top &&
        (fiveFloor(top.x, top.z) ||
          northPlazaFloor(top.x, top.z, playerFloor)) >= -0.02 &&
        playerFloor >= -0.65
      )
        return top.distanceTo(walkingCamera.position) < 450
          ? { point: [top.x, top.z], floor: 0 }
          : null;
      for (const level of fiveMarketLevels) {
        plane.constant = -level;
        const hit = ray.ray.intersectPlane(plane, vector);
        if (
          hit && hit.distanceTo(walkingCamera.position) < 450 &&
          fiveFloor(hit.x, hit.z, level) === level && isWalkable([hit.x, hit.z], level)
        )
          return { point: [hit.x, hit.z], floor: level };
      }
      // Below a colonnade the upper pavement occupies the same map coordinates.
      // Intersect the lower walking surface, refining on the stair slope or lawn.
      let y = playerFloor < -0.65 ? playerFloor : -3.85;
      for (let i = 0; i < 6; i++) {
        plane.constant = -y;
        const p = ray.ray.intersectPlane(plane, vector);
        if (!p || p.distanceTo(walkingCamera.position) > 450) return null;
        const next = fiveFloor(p.x, p.z, y) || northPlazaFloor(p.x, p.z, y);
        if (Math.abs(next - y) < 0.04)
          return { point: [p.x, p.z], floor: next };
        y = next;
      }
      return { point: [vector.x, vector.z], floor: y };
    },
    project(x, y, h, w, height) {
      vector.set(x, h, y).project(camera);
      return [((vector.x + 1) * w) / 2, ((1 - vector.y) * height) / 2];
    },
  };
}

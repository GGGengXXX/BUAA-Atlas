import { buildDorm13 } from "../places/north/dorm13-hall.ts";
import { inside13,levels } from "../places/north/dorm13-plan.ts";
import { dorm13 } from "../places/north/dorm13.ts";
import { dedicatedTeachingIds, addTeachingBlocks } from "../places/teaching/teaching-blocks.js";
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
import { mainPassages, passageArchTriangles } from "../places/main/main-passages.js";
import { addMonumentDetails } from "../places/monument-detail.js";
import {
  addNeighborhoodDetails,
  districtTexture,
  neighborhoodStyle,
} from "../places/neighborhood-detail.js";
import { addStreetLife } from "../places/street-life.js";
import { addStreetSurfaces } from "../places/street-surfaces.js";
import { addVenueDetail } from "../places/venue-detail.js";
import { addSportsDetail } from "../places/sports-detail.js";
import { addGardenDetail, replacesGardenTree } from "../places/garden-detail.js";
import { canWalkSegment, isWalkable } from "./walk-network.js";
import { addLandmarkDetails } from "../places/landmark-detail.js";
import { addAxisScene, makeNearbyTrees } from "../places/axis/axis-scene.js";
import { createStudent } from "../../avatar/student.js";
import { chunkInstancedMesh, chunkStaticInstances } from "./instancing.js";
import { allZones, facadeOpeningsFor, zoneAt } from "./zones.js";
import { quality } from "../../core/quality.ts";
import * as T from "three";
import { buildings, trees as recordedTrees } from "../data/geography.js";
import { extent } from "./terrain.js";
import { newMainTowerVolumes, newMainWindowCanvas } from "../places/newmain/newmain-shell.js";
import { podiumParts, northBridge } from "../places/newmain/podium.js";

function texture(canvas, renderer, repeat = false) {
  const t = new T.CanvasTexture(canvas);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  if (repeat) t.wrapS = t.wrapT = T.RepeatWrapping;
  return t;
}
const palette = {
  housing: ["#c5b9a5", "#74868b", "#958b7c"],
  academic: ["#d4cbad", "#69838b", "#9b9a8a"],
  main: ["#d8ceae", "#5c7179", "#85918a"],
  library: ["#cdd1c9", "#647e8a", "#a6aeaa"],
  modern: ["#c3b5a7", "#6c8590", "#a7a6a0"],
  museum: ["#d3c7b4", "#687f8d", "#a7a296"],
  gym: ["#d4d3c8", "#79919a", "#a3b2b2"],
  hall: ["#c8c6b9", "#66848d", "#9aacae"],
  utility: ["#bdbbb1", "#79868a", "#a2a39c"],
};
function wallTexture(kind, renderer) {
  const colors = palette[kind] || palette.academic;
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d");
  g.fillStyle = colors[0];
  g.fillRect(0, 0, 128, 128);
  g.fillStyle = "#ffffff33";
  g.fillRect(0, 0, 128, 5);
  const glass = kind === "modern" || kind === "library" || kind === "hall";
  const x = glass ? 10 : 24,
    y = glass ? 12 : 24,
    w = 128 - x * 2,
    h = glass ? 97 : 71;
  g.fillStyle = "#786f6355";
  g.fillRect(x - 3, y - 3, w + 6, h + 8);
  g.fillStyle = "#e5decd";
  g.fillRect(x - 2, y - 1, w + 4, h + 4);
  const sky = g.createLinearGradient(0, y, 0, y + h);
  sky.addColorStop(0, "#8fa4a4");
  sky.addColorStop(0.52, colors[1]);
  sky.addColorStop(1, "#536b70");
  g.fillStyle = sky;
  g.fillRect(x, y, w, h);
  g.fillStyle = "#c6c9bd";
  g.fillRect(63, y, 3, h);
  g.fillRect(x, y + 21, w, 3);
  if (kind === "main") {
    g.fillStyle = "#ede4cd";
    g.fillRect(2, 0, 9, 128);
    g.fillStyle = "#ab9e87";
    g.fillRect(10, 0, 3, 128);
    g.fillRect(x - 4, y + h + 2, w + 8, 4);
  }
  if (kind === "housing") {
    g.fillStyle = "#ddd8c8";
    g.fillRect(5, 96, 18, 13);
    g.fillStyle = "#b3b1a1";
    g.fillRect(7, 100, 13, 5);
  }
  g.fillStyle = "#7c766522";
  g.fillRect(0, 124, 128, 4);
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
  const shape = all.map((r) => r.map(([x, y]) => new T.Vector2(x, y)));
  // ShapeUtils removes duplicate closing vertices in place. Flatten afterwards to preserve indices.
  const triangles = T.ShapeUtils.triangulateShape(shape[0], shape.slice(1)),
    flat = shape.flat();
  for (const [a, b, c] of triangles)
    for (const k of [c, b, a]) {
      const p = flat[k];
      vertex(roofs, p.x, h, p.y, p.x / 12, p.y / 12, roof);
    }
  if (b.baseHeight) {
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
  for (const points of all)
    for (let i = 0; i < points.length; i++) {
      const [x, z] = points[i],
        [a, d] = points[(i + 1) % points.length],
        len = Math.hypot(a - x, d - z);
      if (len < 0.04 || (b.openEast && i === 3 && points === ring)) continue;
      const u = Math.max(
          0.15,
          Math.round(
            len /
              (b.style === "newMainGlass"
                ? 5.1
                : kind === "main"
                  ? 4.45
                  : 3.65),
          ),
        ),
        v =
          b.id === "190444424"
            ? 5
            : b.wallFloors ||
              (neighborhoodStyle(b) && Number(b.levels)) ||
              Math.max(1, Math.round((h - (b.baseHeight || 0)) / floorH));
      const pts = [
        [x, b.baseHeight || 0, z, 0, 0],
        [a, b.baseHeight || 0, d, u, 0],
        [a, h, d, u, v],
        [x, h, z, 0, v],
      ];
      // Cut walk-through portals and full balcony openings while retaining the
      // wall texture's UVs over the solid sections between them.
      const openings = [];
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
      if (openings.length) {
        const cuts = [...new Set([0, len, ...openings.flatMap(([left, right]) => [left, right]),
          ...(plain ? plain.slice(0, 2) : [])])]
          .sort((p, q) => p - q);
        const quad = (left, right, bottom, top, flat) => {
          for (const j of [0, 2, 1, 0, 3, 2]) {
            const t = (j === 1 || j === 2 ? right : left) / len;
            const y = j > 1 ? top : bottom;
            vertex(walls, x + (a - x) * t, y, z + (d - z) * t, flat ? 0.03 : u * t, flat ? 0.97 : (v * y) / h, base);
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
          let bottom = 0;
          for (const [, , from, to] of gaps) {
            emit(left, right, bottom, from);
            bottom = Math.max(bottom, to);
          }
          emit(left, right, bottom, h);
        }
      } else if (b.style === "newMainGlass" && points !== ring) {
        const recess = new T.Color("#385477");
        for (const j of [0, 2, 1, 0, 3, 2]) vertex(roofs, ...pts[j], recess);
      } else for (const j of [0, 2, 1, 0, 3, 2]) vertex(walls, ...pts[j], base);
      const lip = new T.Color(kind === "main" ? "#e1d9bf" : "#c9c9bb");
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
    if (dedicatedTeachingIds.has(b.id) || zhixingIds.has(b.id)) continue;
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
    if (b.id === "r7940925-p1") {
      const skin = { style: "newMainGlass", roofColor: "#e5ded0" };
      for (const part of podiumParts) addVolume({ ...b, ...part, ...skin });
      addVolume({ ...b, ...northBridge, holes: [], ...skin, wallFloors: 2 });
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
          : kind === "newMainGlass"
          ? texture(newMainWindowCanvas(), renderer, true)
          : kind === "newMainStone"
            ? null
            : skins[kind]
              ? texture(skins[kind], renderer, true)
              : districtTexture(kind, renderer) || wallTexture(kind, renderer),
      color: kind === "newMainStone" ? "#e8dfce" : kind === "studentFive" ? "#aeb9c5" : 0xffffff,
      vertexColors: true,
      side: T.DoubleSide,
    });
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
  const materials = new Map();
  function material(color) {
    if (!materials.has(color))
      materials.set(color, new T.MeshLambertMaterial({ color }));
    return materials.get(color);
  }
  function box(x, y, z, w, h, d, color, rot = 0) {
    const m = new T.Mesh(boxGeom, material(color));
    m.position.set(x, y, z);
    m.scale.set(w, h, d);
    m.rotation.y = rot;
    m.castShadow = true;
    m.receiveShadow = true;
    scene.add(m);
    return m;
  }
  // The western housing rows show dark ridges and warmer pitched eaves in aerial views.
  const roofPanels = bucket();
  function panel(a, b, c, d, color) {
    for (const p of [a, b, c, a, c, d]) vertex(roofPanels, ...p, 0, 0, color);
  }
  for (const b of buildings) {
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
    if (
      b.kind === "housing" &&
      cx < 288 &&
      /住宅/.test(b.name) &&
      width > depth * 1.7
    ) {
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
        box(px, h + 1.1, pz, w, 2.2, d, "#c4c6bb", 0.036);
        box(px, h + 2.24, pz, w * 0.83, 0.2, d * 0.75, "#90978e", 0.036);
        box(
          px - w * 0.1,
          h + 2.78,
          pz,
          w * 0.39,
          0.9,
          d * 0.35,
          "#b9bcb2",
          0.036,
        );
      }
    }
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
    new T.CylinderGeometry(0.34, 0.51, 1, 5),
    new T.MeshLambertMaterial({ color: "#766c68" }),
    n,
  );
  const leafGeom = new T.IcosahedronGeometry(1, 1),
    leaves = new T.InstancedMesh(
      leafGeom,
      new T.MeshLambertMaterial({ color: 0xffffff, flatShading: true }),
      n * 3,
    );
  const greens = [
    "#49866b",
    "#74a77b",
    "#4c9175",
    "#83ad72",
    "#609c72",
    "#3e7b66",
  ];
  const color = new T.Color();
  positions.forEach(([x, z, r, v], i) => {
    const h = r * (1.2 + v * 0.5);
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
      dummy.scale.set(r * (0.77 - k * 0.045), r * (0.95 + k * 0.03), r * 0.78);
      dummy.updateMatrix();
      leaves.setMatrixAt(i * 3 + k, dummy.matrix);
      color
        .set(greens[Math.min(5, Math.floor(v * 6))])
        .offsetHSL(0, 0, k * 0.016);
      leaves.setColorAt(i * 3 + k, color);
    }
  });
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
export function makeModel(canvas, ground, treePoints, skins, refresh) {
  const r = new T.WebGLRenderer({
    canvas,
    antialias: quality.antialias,
    alpha: false,
    stencil: true,
    powerPreference: "low-power",
  });
  r.setPixelRatio(Math.min(devicePixelRatio || 1, quality.pixelRatio));
  r.shadowMap.enabled = quality.shadows;
  r.shadowMap.type = T.PCFSoftShadowMap;
  r.shadowMap.autoUpdate = false;
  r.shadowMap.needsUpdate = true;
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-500, 500, 500, -500, 1, 5500);
  scene.background = new T.Color("#d9e7f0");
  const hemi = new T.HemisphereLight("#c9e0ff", "#adbccb", 1.72);
  scene.add(hemi);
  const sun = new T.DirectionalLight("#fff2dc", 2.15);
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
  const floor = new T.Mesh(groundGeometry(extent), meadowMaterial(t));
  floor.receiveShadow = true;
  scene.add(floor);
  const { shell, rim } = architecture(scene, r, skins);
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
  addLibraryFrontage(scene);
  addNorthDining(scene);
  addAxisRefinements(scene);
  addTDCourse(scene);
  addCourtFences(scene);
  const newMainStairs = addNewMainStairs(scene);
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
  const hall13=buildDorm13();scene.add(hall13);
  function showZones(x, z) {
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
  const avatar = createStudent();
  const floorAt = (x, z, floor) =>
    northPlazaFloor(x, z, floor) || walkingHeight(x, z, floor);
  scene.add(avatar.group);
  const surveyedTrees = new Set(recordedTrees.map((p) => p.join(",")));
  function blocksEntrance(x, z) {
    if (x > 775 && x < 800 && z > 448 && z < 484) return true;
    if (surveyedTrees.has([x, z].join(","))) return false;
    if (replacesFiveLobbyTree(x, z) || nearMarketExitTree(x, z)) return true;
    // Keep the central approach clear of representative planting at these two entrances.
    return (
      (x > 553 && x < 579 && z > 521 && z < 541) ||
      (x > 442 && x < 470 && z > 201 && z < 223) ||
      (x > 797 && x < 832 && z > 675 && z < 686)
    );
  }
  const surrounding = treePoints.filter(
    ([x, z]) =>
      !blocksEntrance(x, z) &&
      !replacesZhixingPlanting(x, z) &&
      !(x > 613 && x < 729 && z > 86 && z < 185) &&
      !replacesNewMainTree(x, z) &&
      !replacesNorthPlazaTree(x, z) &&
      !replacesGardenTree(x, z) &&
      !(
        x > 914 &&
        x < 1048 &&
        Math.abs(z - (266.05 - 0.03634 * (x - 945.05))) < 32
      ),
  );
  addStreetLife(scene, surrounding);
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
    for (const to of s.path || []) {
      const dx = to[0] - from[0],
        dz = to[1] - from[1],
        len = Math.hypot(dx, dz);
      while (ahead < len && count < 48) {
        const px = from[0] + (dx * ahead) / len,
          pz = from[1] + (dz * ahead) / len;
        floor = floorAt(px, pz, floor);
        crumbMatrix.position.set(px, floor + 0.1, pz);
        crumbMatrix.updateMatrix();
        breadcrumbs.setMatrixAt(count++, crumbMatrix.matrix);
        ahead += 1.8;
      }
      if (count >= 48) break;
      ahead -= len;
      from = to;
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
  gradient.addColorStop(0, "#468bd5");
  gradient.addColorStop(0.28, "#7eb9ec");
  gradient.addColorStop(0.49, "#cce4f7");
  gradient.addColorStop(0.61, "#e0edf3");
  gradient.addColorStop(1, "#75968c");
  skyCtx.fillStyle = gradient;
  skyCtx.fillRect(0, 0, 1024, 512);
  const skyMap = texture(skyCanvas, r);
  skyMap.mapping = T.EquirectangularReflectionMapping;
  const mapSky = new T.Color("#d9e7f0");
  let shading = "overview",
    shadowX = 0,
    shadowZ = 0;
  function lightView(x, z, walk) {
    if (
      shading === (walk ? "walk" : "overview") &&
      (!walk || Math.hypot(x - shadowX, z - shadowZ) < 12)
    )
      return;
    shading = walk ? "walk" : "overview";
    shadowX = x;
    shadowZ = z;
    const reach = walk ? 93 : 790;
    sun.position.set(x + 540, 690, z - 425);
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
  const haze = new T.FogExp2("#bfdaee", 0.00105);
  const ray = new T.Raycaster(),
    plane = new T.Plane(new T.Vector3(0, 1, 0), 0);
  function foliage(visible) {
    if (forest.visible !== visible) {
      forest.visible = visible;
      axisTrees.visible = visible;
      gardenTrees.visible = visible;
      forecourtTrees.visible = visible;
      r.shadowMap.needsUpdate = true;
    }
  }

  let lastPlayer = [0, 0];
  return {
    /** 校园场景（远端玩家等需要往场景里加物体的模块使用）。 */
    scene,
    /** 调试与性能统计用（如 window.__atlas.explorer），业务代码不要依赖。 */
    debug: { scene, renderer: r },
    resize(w, h) {
      r.setSize(w, h, false);
    },
    render(v, w, h) {
      showZones(null, null);
      residence.show(1);
      cutaway(false);
      paintedRisers.visible = true;
      breadcrumbs.visible = false;
      scene.background = mapSky;
      scene.fog = null;
      avatar.group.visible = false;
      updateTrees(0, 0, false);
      lightView(550, 480, false);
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
      if (forest.visible !== v.trees) {
        forest.visible = v.trees;
        axisTrees.visible = v.trees;
        gardenTrees.visible = v.trees;
        forecourtTrees.visible = v.trees;
        r.shadowMap.needsUpdate = true;
      }
      r.render(scene, camera);
    },
    renderWalk(s, w, h, trees) {
      lastPlayer = [s.x, s.z];
      const surfaceY = s.floor ?? floorAt(s.x, s.z, 0);
      const floor = fiveResidenceLevel(surfaceY) || (inFiveStairwell(s.x, s.z) && fiveWalkStorey(surfaceY));
      residenceLevel = floor && insideFiveResidence(s.x, s.z, floor) ? floor : 0;
      if (residenceLevel) residence.show(residenceLevel, s.x, s.z);
      else residence.show(1);
      const indoors = s.inLift || residenceLevel || (surfaceY < 0 && fiveFloor(s.x, s.z, surfaceY) < 0) ||
        inside13(s.x,s.z,surfaceY)||Boolean(zoneAt(s.x, s.z, surfaceY));
      showZones(s.x, s.z);
      if(hall13.visible)hall13.userData.updateLifts();
      const iso = s.iso && !indoors && !s.rest,
        eye = !s.rest && (s.inLift||inside13(s.x,s.z,surfaceY)||s.eye || (s.iso && indoors));
      cutaway(iso && insideNewMainCourt(s.x, s.z));
      paintedRisers.visible = !iso || s.distance < 26;
      avatar.pose(s, surfaceY, floorAt);
      avatar.group.visible = !eye;
      perspective.aspect = w / h;
      perspective.fov = eye ? 72 : w / h < 0.8 ? 65 : 52;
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
        if (orbitYaw && !canWalkSegment(anchor, desired, surfaceY)) {
          // Stop on the aisle side of the wall or furniture, with room for the near plane.
          let lo = 0, hi = 1;
          for (let i = 0; i < 7; i++) {
            const mid = (lo + hi) / 2;
            if (canWalkSegment(anchor, pointAt(mid), surfaceY)) lo = mid;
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
          surfaceY + 1.0 + Math.tan(rise) * back,
          s.z + sz * back,
        );
        // Frame the approach and the facade ahead of the walker.
        const lead = span * (s.distance > 28 ? 0.28 : 0.19);
        oblique.position.x -= sx * lead;
        oblique.position.z -= sz * lead;
        oblique.lookAt(s.x - sx * lead, surfaceY + 1.0, s.z - sz * lead);
      } else if (eye) {
        const eyeY = surfaceY + 1.68 + s.jumpHeight;
        perspective.position.set(s.x, eyeY, s.z);
        perspective.lookAt(
          s.x - sx * 14,
          eyeY + (s.pitch - 0.28) * 18,
          s.z - sz * 14,
        );
      } else {
        const origin = [s.x, s.z],
          clear = (d) =>
            canWalkSegment(origin, [s.x + sx * d, s.z + sz * d], surfaceY);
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
      scene.background = skyMap;
      scene.fog = iso && s.distance > 36 ? null : haze;
      updateTrees(s.x, s.z, trees);
      lightView(s.x, s.z, true);
      foliage(trees);
      r.render(scene, walkingCamera);
    },
    groundPoint(px, py, w, h, playerFloor = 0) {
      ray.setFromCamera(
        { x: (px / w) * 2 - 1, y: 1 - (py / h) * 2 },
        walkingCamera,
      );
      // 人在室内时，先在室内地面上选点。
      const cam = walkingCamera.position;
      if(playerFloor>=-.45 && Math.hypot(cam.x-449,cam.z-190)<95) for(const y of [...levels].sort((a,b)=>Math.abs(a-playerFloor)-Math.abs(b-playerFloor))){
        plane.constant=-y;
        const hit=ray.ray.intersectPlane(plane,vector);
        if(hit&&inside13(hit.x,hit.z,y)&&(inside13(...lastPlayer,playerFloor)||y===0))return {point:[hit.x,hit.z],floor:y};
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

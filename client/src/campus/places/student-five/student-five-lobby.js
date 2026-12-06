import * as T from "three";
import {
  fiveLocal as local,
  fiveWorld as world,
  fiveOutward,
  fiveX,
  fiveYaw,
  fiveZ,
} from "./student-five-plan.js";
import { fiveGradeHalfStorey } from "./student-five-market-plan.js";

const height = fiveGradeHalfStorey;
const stairWidth = 11.2;
const stairRun = 0.34;
const stairStart = -4.25;
const risers = 9;
const landingStart = stairStart + risers * stairRun;
const doorway = 1.38;
const roomWidth = 9.6;
const ceiling = height + 3.12;
const vendor = { u: -3.62, v: -0.63, w: 1.23, d: 0.66, h: 2.02 };
const planters = [-7.25, 7.25].map((u) => ({ u, v: -3.55, w: 1.9, d: 1.4 }));

const treadHeights = Array.from({ length: risers }, (_, i) => (height * (i + 1)) / risers);
export const fiveLobbyLevels = [...treadHeights].reverse();
export const fiveLobbyHeading = fiveOutward * Math.PI / 180;
export const fiveLobbyOutside = world(0, -8.15);
export const fiveLobbyLanding = world(0, -0.24);
export const fiveLobbyInside = world(-0.30, 3.50);
export const fiveLobbyDoorCut = { width: roomWidth, top: ceiling };
function rectangle(u, v, w, d) {
  return { points: [
    world(u - w / 2, v - d / 2), world(u + w / 2, v - d / 2),
    world(u + w / 2, v + d / 2), world(u - w / 2, v + d / 2),
  ] };
}
const cheekDepth = 4.32, cheekV = stairStart + cheekDepth / 2;
const cheekU = stairWidth / 2 - 0.14;
const doorWing = (roomWidth / 2 - doorway) / 2;
export const fiveLobbyObstacles = [
  ...[vendor, ...planters].map(({ u, v, w, d }) => rectangle(u, v, w, d)),
  ...[-1, 1].flatMap((side) => [
    rectangle(side * cheekU, cheekV, 0.28, cheekDepth),
    rectangle(side * (doorway + doorWing), 0.01, doorWing * 2, 0.29),
  ]),
];

export function fiveLobbyFloor(x, z) {
  const [u, v] = local(x, z);
  if (v >= 0.02)
    return v < 0.5 && Math.abs(u) <= doorway ? height : 0;
  if (v < stairStart || Math.abs(u) > stairWidth / 2) return 0;
  const index = Math.floor((v - stairStart) / stairRun);
  return treadHeights[Math.min(risers - 1, index)];
}

export function replacesFiveLobbyTree(x, z) {
  const [u, v] = local(x, z);
  return Math.abs(u) < 8.2 && v >= -7.2 && v <= 0.3;
}

export function addFiveLobby(scene) {
  const group = new T.Group();
  group.name = "5公寓北门与门厅";
  group.position.set(fiveX, 0, fiveZ);
  group.rotation.y = fiveYaw;
  scene.add(group);

  const cream = "#e7dec7", band = "#55758a", frame = "#294657";
  const stone = "#8797a4", darkStone = "#586f83", rail = "#385568";
  const parts = [];
  function box(u, y, v, w, h, d, color, pitch = 0) {
    parts.push([u, y, v, w, h, d, color, pitch]);
  }
  function painted(width, height, paint) {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    paint(canvas.getContext("2d"), width, height);
    const texture = new T.CanvasTexture(canvas);
    texture.colorSpace = T.SRGBColorSpace;
    texture.anisotropy = 4;
    return texture;
  }
  function plane(u, y, v, w, h, map, rotation = Math.PI) {
    const sign = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map }));
    sign.position.set(u, y, v);
    sign.rotation.y = rotation;
    group.add(sign);
    return sign;
  }
  function tile(w, length, u, v, y, base, grout, size) {
    const map = painted(256, 256, (g) => {
      g.fillStyle = grout;
      g.fillRect(0, 0, 256, 256);
      g.fillStyle = base;
      g.fillRect(2, 2, 252, 252);
      g.fillStyle = "#ffffff20";
      g.fillRect(4, 4, 247, 2);
      for (let i = 0; i < 240; i++) {
        g.fillStyle = i % 2 ? "#ffffff32" : "#48596d25";
        g.fillRect((i * 89) % 251 + 3, (i * 131) % 251 + 3, 2 + i % 3, 1);
      }
    });
    map.wrapS = map.wrapT = T.RepeatWrapping;
    map.repeat.set(w / size, length / size);
    const surface = new T.Mesh(new T.PlaneGeometry(w, length), new T.MeshLambertMaterial({ map }));
    surface.rotation.x = -Math.PI / 2;
    surface.position.set(u, y, v);
    surface.receiveShadow = true;
    group.add(surface);
  }

  const apronStart = -7.0, apronDepth = stairStart - apronStart;
  tile(stairWidth + 1.1, apronDepth, 0, (apronStart + stairStart) / 2, -0.017, "#a2b1be", "#6e849a", 0.72);
  const shrubGeometry = new T.IcosahedronGeometry(1, 1);
  const shrubs = ["#3f805d", "#6ca578", "#91b977"].map(
    (color) => new T.MeshLambertMaterial({ color, flatShading: true }),
  );
  for (const { u, v, w, d } of planters) {
    box(u, 0.14, v, w, 0.28, d, darkStone);
    box(u, 0.287, v, w - 0.15, 0.02, d - 0.15, "#584e45");
    for (const [i, shift] of [-0.49, 0.08, 0.57].entries()) {
      const shrub = new T.Mesh(shrubGeometry, shrubs[i]);
      shrub.position.set(u + shift, 0.52 + (i % 2) * 0.08, v + 0.1 * (i - 1));
      shrub.scale.set(0.46, 0.37 + (i % 2) * 0.1, 0.44);
      shrub.castShadow = shrub.receiveShadow = true;
      group.add(shrub);
    }
  }

  // 踏步几何、步行高度和拾取使用同一组标高。
  for (const [i, y] of treadHeights.entries()) {
    const v = stairStart + (i + 0.5) * stairRun;
    box(0, y / 2, v, stairWidth, y, stairRun, stone);
    box(0, y + 0.006, v - stairRun / 2 + 0.03, stairWidth - 0.55, 0.014, 0.05, "#c8d3d9");
    box(0, y + 0.003, v - stairRun / 2 + 0.075, stairWidth - 0.55, 0.007, 0.012, darkStone);
    for (const u of [-3.92, -1.95, 0, 1.95, 3.92])
      box(u, y + 0.001, v + 0.038, 0.010, 0.006, 0.16, "#728695");
    for (const side of [-1, 1])
      box(side * cheekU, (y + 0.18) / 2, v, 0.28, y + 0.18, stairRun, darkStone);
  }
  const frontDepth = -landingStart + 0.09;
  const frontV = (landingStart + 0.09) / 2;
  box(0, height / 2, frontV, stairWidth, height, frontDepth, stone);
  tile(stairWidth - 0.11, frontDepth, 0, frontV, height + 0.009, "#aebac3", "#7b8d9e", 0.64);
  const firstRailV = stairStart + stairRun * 0.62;
  const lastRailV = landingStart - stairRun * 0.36;
  const rise = height - treadHeights[0], span = lastRailV - firstRailV;
  for (const side of [-1, 1]) {
    box(side * cheekU, height + 0.08, frontV, 0.28, 0.16, frontDepth, darkStone);
    box(side * 5.02, (height + ceiling) / 2, -0.62, 0.59, ceiling - height, 1.06, cream);
    box(side * 5.02, height + 0.28, -0.62, 0.65, 0.56, 1.12, stone);
    const u = side * cheekU;
    for (const i of [0, 4, 8]) {
      const v = firstRailV + (i / (risers - 1)) * span;
      box(u, treadHeights[i] + 0.48, v, 0.057, 0.68, 0.057, rail);
      box(u, treadHeights[i] + 0.192, v, 0.19, 0.028, 0.13, "#a4b2b7");
    }
    box(u, (height + treadHeights[0]) / 2 + 0.80, (firstRailV + lastRailV) / 2,
      0.071, 0.061, Math.hypot(span, rise), rail, -Math.atan2(rise, span));
    box(u, height + 0.80, lastRailV + 0.275, 0.071, 0.061, 0.55, rail);
    box(u, height + 0.48, lastRailV + 0.50, 0.057, 0.68, 0.057, rail);
  }
  box(0, ceiling + 0.038, -0.64, 10.65, 0.86, 1.55, cream);
  box(0, ceiling + 0.494, -0.64, 10.72, 0.057, 1.62, "#c2c7bf");
  box(0, ceiling - 0.367, -0.64, 10.68, 0.075, 1.57, band);
  box(0, ceiling - 0.405, -0.67, 9.91, 0.048, 1.42, "#dce0d1");
  plane(0, ceiling + 0.06, -1.419, 10.48, 0.70, painted(1536, 112, (g, w, h) => {
    g.fillStyle = cream;
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#294d66";
    g.fillRect(537, 10, 100, 92);
    g.fillStyle = "#f3e5c5";
    g.font = "800 87px sans-serif";
    g.fillText("5", 561, 86);
    g.fillStyle = "#294d66";
    g.font = '700 55px "PingFang SC", "Microsoft YaHei", sans-serif';
    g.fillText("学生公寓", 666, 61);
    g.font = "600 25px sans-serif";
    g.fillText("STUDENT RESIDENCE", 668, 94);
  }));

  const portalY = height + 1.45;
  const glass = new T.MeshPhysicalMaterial({
    color: "#638ba3", opacity: 0.48, transparent: true, roughness: 0.26,
    side: T.DoubleSide, depthWrite: false,
  });
  for (const side of [-1, 1]) {
    for (const offset of [0, 1, 2, 3]) {
      const u = side * (doorway + (offset / 3) * (roomWidth / 2 - doorway));
      box(u, portalY, 0.01, 0.072, 2.88, 0.108, frame);
    }
    const glassU = side * (doorway + doorWing);
    const panel = new T.Mesh(new T.PlaneGeometry(doorWing * 2 - 0.08, 2.85), glass);
    panel.position.set(glassU, portalY, 0.01);
    group.add(panel);
    box(glassU, height + 0.26, 0.01, doorWing * 2, 0.52, 0.12, band);
    box(glassU, height + 2.14, 0.01, doorWing * 2, 0.067, 0.12, frame);
  }
  box(0, height + 2.9, 0.01, roomWidth, 0.11, 0.14, frame);
  box(0, height + 0.011, 0.1, doorway * 2, 0.025, 0.18, darkStone);
  for (const u of [-2.8, 2.8]) box(u, ceiling - 0.37, -0.8, 1.1, 0.055, 0.13, "#fcf7db");

  // 商品陈列使用贴图，付款面板、取货口和通风槽使用实体构件。
  const { u, v, w, d, h } = vendor;
  box(u, height + h / 2, v, w, h, d, "#c85e47");
  box(u, height + 0.06, v, w + 0.035, 0.12, d + 0.025, frame);
  const frontMap = painted(364, 600, (g) => {
    g.fillStyle = "#a93832";
    g.fillRect(0, 0, 364, 600);
    g.fillStyle = "#fff0d7";
    g.fillRect(16, 16, 332, 77);
    g.fillStyle = "#a93832";
    g.font = '700 43px "PingFang SC", "Microsoft YaHei", sans-serif';
    g.fillText("自助饮品", 26, 65);
    g.fillStyle = "#153348";
    g.fillRect(20, 106, 245, 345);
    const drinks = ["#f7ad5b", "#92cbbf", "#f2d7aa", "#81b3df", "#d47b6b"];
    for (let row = 0; row < 4; row++) {
      const y = 126 + row * 78;
      g.fillStyle = "#618494";
      g.fillRect(28, y + 62, 229, 7);
      for (let col = 0; col < 6; col++) {
        const x = 32 + 37 * col;
        g.fillStyle = drinks[(col + row * 2) % drinks.length];
        g.fillRect(x, y + (col % 2) * 7, 23, 57 - (col % 2) * 7);
        g.fillStyle = "#faf3d5";
        g.fillRect(x + 2, y + 24, 19, 11);
      }
    }
    g.fillStyle = "#23394a";
    g.fillRect(281, 149, 60, 96);
    g.fillRect(45, 492, 228, 63);
    g.fillStyle = "#91ded8";
    g.fillRect(290, 163, 42, 29);
    g.fillStyle = "#e0d5ba";
    for (let i = 0; i < 6; i++) g.fillRect(294 + 13 * (i % 3), 209 + 13 * Math.floor(i / 3), 8, 8);
    g.font = '700 25px "PingFang SC", sans-serif';
    g.fillText("取货口", 113, 534);
  });
  plane(u, height + h / 2, v - d / 2 - 0.006, w - 0.07, h - 0.08, frontMap);
  const front = v - d / 2;
  for (const side of [-1, 1])
    box(u + side * (w / 2 - 0.031), height + h / 2, front - 0.012,
      0.042, h - 0.14, 0.037, "#702f32");
  box(u - 0.455, height + 1.30, front - 0.013, 0.073, 0.095, 0.030, "#344f57");
  box(u - 0.455, height + 1.30, front - 0.030, 0.041, 0.047, 0.010, "#7ac3bb");
  box(u + 0.086, height + 0.35, front - 0.016, 0.73, 0.034, 0.042, "#78898c");
  for (let i = 0; i < 6; i++)
    box(u - w / 2 - 0.003, height + 0.20 + i * 0.041, v + d * 0.12,
      0.014, 0.013, 0.26, "#673b39");

  const boxes = new T.InstancedMesh(new T.BoxGeometry(), new T.MeshLambertMaterial(), parts.length);
  const transform = new T.Object3D();
  const color = new T.Color();
  parts.forEach(([u, y, v, w, h, d, tint, pitch], index) => {
    transform.position.set(u, y, v);
    transform.scale.set(w, h, d);
    transform.rotation.x = pitch;
    transform.updateMatrix();
    boxes.setMatrixAt(index, transform.matrix);
    boxes.setColorAt(index, color.set(tint));
  });
  boxes.castShadow = boxes.receiveShadow = true;
  group.add(boxes);
}

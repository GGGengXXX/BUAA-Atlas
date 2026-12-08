import * as T from "three";
import { createCozyTreeGroup } from "../../../vendor/campus-open-suite/world-kits/campus-cozy-trees.js";
import { axisPlanting, axisTreePits } from "./axis-planting.ts";
import { paving, pavingTexture } from "../../kit/paving.js";

// The two parallel footways in OSM ways 1368356844 and 265008344 define the
// frame. Local +x travels east toward the gate; local +z is the south footway.
// The restoration photos document twin granite walks, the interrupted lawn,
// mature plane trees and 36 individually mounted star projectors:
// https://zwb.buaa.edu.cn/info/1368/3986.htm
// Tree and lamp spacing are representative, rather than individually surveyed.
const west = [945.05, 266.05];
const east = [1042.75, 262.5];
const axisLength = Math.hypot(east[0] - west[0], east[1] - west[1]);

function sequence(seed) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function makeTexture(size, draw, repeat = false) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  draw(canvas.getContext("2d"), size);
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 4;
  if (repeat) texture.wrapS = texture.wrapT = T.RepeatWrapping;
  return texture;
}

function lawnTexture() {
  const random = sequence(916);
  return makeTexture(
    192,
    (ctx, size) => {
      ctx.fillStyle = "#79964e";
      ctx.fillRect(0, 0, size, size);
      for (let i = 0; i < 6800; i++) {
        const x = random() * size,
          y = random() * size;
        ctx.strokeStyle = ["#8ca65a", "#a0ac69", "#526f43", "#73934c"][i % 4];
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + random() * 1.4 - 0.7, y - 1 - random() * 2.2);
        ctx.stroke();
      }
    },
    true,
  );
}

function addPaving(group) {
  const stone = new T.MeshLambertMaterial({ map: pavingTexture("granite") });
  const grass = new T.MeshLambertMaterial({ map: lawnTexture() });
  const borders = new T.MeshLambertMaterial({ color: "#a6a396" });
  const batches = new Map();
  function patch(x0, x1, z0, z1, h, mat, repeat) {
    if (!batches.has(mat)) batches.set(mat, { points: [], uv: [] });
    const data = batches.get(mat);
    for (const [x, z] of [
      [x0, z0],
      [x0, z1],
      [x1, z1],
      [x1, z1],
      [x1, z0],
      [x0, z0],
    ]) {
      data.points.push(x, h, z);
      data.uv.push(x / repeat, -z / repeat);
    }
  }
  // A continuous apron reaches the existing stairs. Its eastern limit meets
  // the north/south road; the outer campus service road remains visible.
  // The bottom riser spans x=-34.94 to -34.78 in axis coordinates.
  // Tuck the paving under both ends despite the slight change in bearing.
  patch(-35.1, 0.25, -23, 23, 0.018, stone, paving.granite.repeat);
  patch(0.25, axisLength - 2.2, -14.0, 14.0, 0.02, stone, paving.granite.repeat);
  const beds = [
    [1.3, 45.4],
    [52.0, axisLength - 3.1],
  ];
  for (const [x0, x1] of beds) {
    patch(x0, x1, -5.3, 5.3, 0.086, borders, 3);
    patch(x0 + 0.16, x1 - 0.16, -5.14, 5.14, 0.1, grass, 3.55);
  }
  for (const side of [-1, 1]) {
    patch(
      0.25,
      axisLength - 2.2,
      side * 13.6 - 0.13,
      side * 13.6 + 0.13,
      0.034,
      borders,
      3,
    );
    for (let x = 3.1; x < axisLength - 2.8; x += 7.48) {
      const z = side * 14.15;
      patch(x - 0.91, x + 0.91, z - 0.94, z + 0.94, 0.11, borders, 3);
    }
  }
  for (const [material, data] of batches) {
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(data.points, 3));
    geo.setAttribute("uv", new T.Float32BufferAttribute(data.uv, 2));
    geo.computeVertexNormals();
    const mesh = new T.Mesh(geo, material);
    mesh.receiveShadow = true;
    group.add(mesh);
  }
}

function instanceBatch(group, geometry, material, poses, shadow = true) {
  if (!poses.length) return;
  const mesh = new T.InstancedMesh(geometry, material, poses.length);
  const transform = new T.Object3D();
  const tint = new T.Color();
  poses.forEach((p, i) => {
    transform.position.fromArray(p.pos);
    transform.scale.fromArray(p.scale);
    transform.quaternion.identity();
    if (p.quaternion) transform.quaternion.copy(p.quaternion);
    else if (p.rotation) transform.rotation.set(...p.rotation);
    transform.updateMatrix();
    mesh.setMatrixAt(i, transform.matrix);
    if (p.color) mesh.setColorAt(i, tint.set(p.color));
  });
  mesh.castShadow = shadow;
  mesh.receiveShadow = true;
  group.add(mesh);
}

function addPlaneTrees(group) {
  group.add(createCozyTreeGroup(axisPlanting, { name: "星空之路水彩法桐与灌木" }).group);
  const pits = axisTreePits.map(([x, z]) => ({
    pos: [x, 0.114, z], scale: [1.53, 0.022, 1.58], color: "#665f4d",
  }));
  instanceBatch(group, new T.BoxGeometry(), new T.MeshLambertMaterial({ color: 0xffffff }), pits, false);
}

function addLights(group) {
  const posts = [],
    heads = [],
    lenses = [];
  for (const side of [-1, 1]) {
    for (let i = 0; i < 18; i++) {
      const x = 2.6 + i * 5.37,
        z = side * 12.8;
      posts.push({ pos: [x, 1.95, z], scale: [0.083, 3.9, 0.083] });
      heads.push({
        pos: [x, 3.91, z - side * 0.14],
        scale: [0.22, 0.24, 0.5],
        rotation: [side * 0.24, 0, 0],
      });
      lenses.push({
        pos: [x, 3.9, z - side * 0.372],
        scale: [0.128, 0.128, 0.026],
      });
    }
  }
  const metal = new T.MeshLambertMaterial({ color: "#505958" });
  instanceBatch(group, new T.CylinderGeometry(0.83, 1, 1, 8), metal, posts);
  instanceBatch(group, new T.BoxGeometry(), metal, heads);
  instanceBatch(
    group,
    new T.BoxGeometry(),
    new T.MeshLambertMaterial({ color: "#cdcbb1" }),
    lenses,
    false,
  );
}

function addLawnEdges(group) {
  const random = sequence(4431),
    tufts = [];
  // Short cut grass at the flagstone/soil seam, avoiding both paved routes.
  for (const [x0, x1] of [
    [1.6, 46.15],
    [51.26, axisLength - 3.43],
  ]) {
    for (const side of [-1, 1]) {
      for (let x = x0; x < x1; x += 0.21 + random() * 0.43) {
        const size = 0.045 + random() * 0.067;
        tufts.push({
          pos: [x, 0.096 + size / 2, side * (4.91 + 0.17 * random())],
          scale: [size * 0.63, size, size * 0.59],
          rotation: [random() * 0.3, random() * 5, random() * 0.3],
          color: random() > 0.49 ? "#78924d" : "#8fa35f",
        });
      }
    }
  }
  instanceBatch(
    group,
    new T.ConeGeometry(1, 1, 3),
    new T.MeshLambertMaterial({ color: 0xffffff }),
    tufts,
    false,
  );
}

export function addAxisScene(scene) {
  const axis = new T.Group();
  axis.name = "东门至主楼 · 星空之路";
  axis.position.set(west[0], 0, west[1]);
  axis.rotation.y = -Math.atan2(east[1] - west[1], east[0] - west[0]);
  scene.add(axis);
  addPaving(axis);
  addLights(axis);
  const vegetation = new T.Group();
  vegetation.name = "东门法桐与草缘";
  axis.add(vegetation);
  addPlaneTrees(vegetation);
  addLawnEdges(vegetation);
  return vegetation;
}

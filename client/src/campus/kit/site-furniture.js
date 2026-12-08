import * as T from "three";

import { createCampusFoliageMaterial, isPlantColor } from "../engine/campus-vegetation.ts";

// Static meshes share primitives, materials and draw calls within each landmark.
export function furnishingBatch(group) {
  const boxShape = new T.BoxGeometry(),
    round = new T.CylinderGeometry(1, 1, 1, 10),
    crown = new T.IcosahedronGeometry(1, 1);
  const surfaces = new T.MeshLambertMaterial(),
    lit = new T.MeshBasicMaterial({ toneMapped: false }),
    leaves = createCampusFoliageMaterial();
  const layers = new Map(),
    pose = new T.Object3D(),
    tint = new T.Color();
  function instance(
    shape,
    material,
    color,
    x,
    y,
    z,
    w,
    h,
    d,
    yaw = 0,
    tilt = 0,
  ) {
    let byShape = layers.get(material);
    if (!byShape) layers.set(material, (byShape = new Map()));
    let entries = byShape.get(shape);
    if (!entries) byShape.set(shape, (entries = []));
    pose.position.set(x, y, z);
    pose.scale.set(w, h, d);
    pose.rotation.set(tilt, yaw, 0, "YXZ");
    pose.updateMatrix();
    entries.push([pose.matrix.clone(), color]);
  }
  return {
    box(x, y, z, w, h, d, color, yaw = 0, tilt = 0) {
      instance(boxShape, surfaces, color, x, y, z, w, h, d, yaw, tilt);
    },
    glow(x, y, z, w, h, d, color, yaw = 0) {
      instance(boxShape, lit, color, x, y, z, w, h, d, yaw);
    },
    pole(x, y, z, r, h, color) {
      instance(round, surfaces, color, x, y, z, r, h, r);
    },
    foliage(x, y, z, w, h, d, color, angle = 0) {
      instance(crown, isPlantColor(tint.set(color)) ? leaves : surfaces, color, x, y, z, w, h, d, angle);
    },
    finish() {
      for (const [material, shapes] of layers)
        for (const [shape, entries] of shapes) {
          const mesh = new T.InstancedMesh(shape, material, entries.length);
          entries.forEach(([matrix, color], i) => {
            mesh.setMatrixAt(i, matrix);
            mesh.setColorAt(i, tint.set(color));
          });
          mesh.computeBoundingSphere();
          mesh.castShadow = material !== lit;
          mesh.receiveShadow = true;
          group.add(mesh);
        }
    },
  };
}

// 保留各地点原有的枝端位置与树冠尺度，去掉高频透明叶片，统一为水彩块面。
export function addLeafClusters(group, clusters) {
  const pose = new T.Object3D();
  const crowns = new T.InstancedMesh(new T.IcosahedronGeometry(1, 1),
    createCampusFoliageMaterial(), clusters.length);
  for (const [i, { x, y, z, w, h, d, angle }] of clusters.entries()) {
    pose.position.set(x, y, z);
    pose.rotation.set(0.12, angle, 0.17);
    pose.scale.set(w, h, d);
    pose.updateMatrix();
    crowns.setMatrixAt(i, pose.matrix);
  }
  crowns.castShadow = crowns.receiveShadow = true;
  crowns.name = "水彩枝端树冠";
  group.add(crowns);
}

import * as T from "./vendor/three.module.min.js";

import { foliageMaps } from "./axis-scene.js";

// Static meshes share primitives, materials and draw calls within each landmark.
export function furnishingBatch(group) {
  const boxShape = new T.BoxGeometry(),
    round = new T.CylinderGeometry(1, 1, 1, 10),
    crown = new T.IcosahedronGeometry(1, 1);
  const surfaces = new T.MeshLambertMaterial(),
    lit = new T.MeshBasicMaterial();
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
      instance(crown, surfaces, color, x, y, z, w, h, d, angle);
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
          mesh.castShadow = material === surfaces;
          mesh.receiveShadow = true;
          group.add(mesh);
        }
    },
  };
}

// Cluster transparent twig cutouts around each branch tip. Sharing the campus
// foliage textures keeps close views consistent with the trees along the axis.
export function addLeafClusters(group, clusters) {
  const maps = foliageMaps(),
    pose = new T.Object3D(),
    tint = new T.Color();
  const inner = new T.InstancedMesh(
    new T.IcosahedronGeometry(1, 1),
    new T.MeshLambertMaterial({ map: maps.mass, alphaTest: 0.42 }),
    clusters.length,
  );
  const sheets = new T.InstancedMesh(
    new T.PlaneGeometry(),
    new T.MeshLambertMaterial({
      map: maps.leaves,
      side: T.DoubleSide,
      alphaTest: 0.42,
    }),
    clusters.length * 7,
  );
  for (const [i, cluster] of clusters.entries()) {
    const { x, y, z, w, h, d, angle } = cluster;
    pose.position.set(x, y, z);
    pose.rotation.set(0.12, angle, 0.17);
    pose.scale.set(w * 0.75, h * 0.76, d * 0.74);
    pose.updateMatrix();
    inner.setMatrixAt(i, pose.matrix);
    inner.setColorAt(i, tint.set(["#bcca9e", "#d2dfb4", "#bfceab"][i % 3]));
    for (let j = 0; j < 7; j++) {
      const a = angle + (j * Math.PI) / 3,
        k = i * 7 + j,
        top = j === 6;
      pose.position.set(
        x + (top ? 0 : Math.cos(a) * w * 0.58),
        y + (top ? 0.66 : Math.sin(a * 2.25) * 0.18) * h,
        z + (top ? 0 : Math.sin(a) * d * 0.58),
      );
      pose.rotation.set(
        top ? -1.26 : 0.19 * Math.sin(a),
        Math.PI / 2 - a,
        0.26 * Math.cos(a),
      );
      pose.scale.set(w * 1.55, h * 1.63, 1);
      pose.updateMatrix();
      sheets.setMatrixAt(k, pose.matrix);
      sheets.setColorAt(
        k,
        tint.set(["#dce7b7", "#d6e8b1", "#e5e7ba", "#d0dbaa"][k % 4]),
      );
    }
  }
  inner.castShadow = inner.receiveShadow = sheets.receiveShadow = true;
  group.add(inner, sheets);
}

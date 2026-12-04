import * as T from "./vendor/three.module.min.js";

// https://zwb.buaa.edu.cn/info/1538/5263.htm — sections of the H-shaped block,
// including the post-renovation south elevation. The published storey counts
// and surveyed footprint constrain the model; vertical dimensions are estimates.
export function teachingVolumes(building) {
  if (building.id !== "265003801") return [building];
  const ring = building.points;
  return [
    { order: [0, 1, 2, 3, 4, 5, 10, 11], levels: 4 },
    { order: [0, 11, 12, 13, 14, 15], levels: 3 },
    { order: [5, 6, 7, 8, 9, 10], levels: 3 },
  ].map(({ order, levels }) => ({
    ...building,
    points: order.map((i) => ring[i]),
    height: (building.height * levels) / 4,
    levels,
  }));
}

export function addTeachingFour(scene, building) {
  const center = new T.Group();
  center.position.set(807.99, 0, 177.84);
  center.rotation.y = Math.atan2(0.9, 24.1);
  scene.add(center);
  const pieces = [],
    tint = new T.Color(),
    matrix = new T.Object3D();
  const block = (x, y, z, w, h, d, color) =>
    pieces.push({ x, y, z, w, h, d, color });
  const limestone = "#dbceb7",
    sill = "#c4b69b",
    bronze = "#746556",
    glass = "#495b61";
  // The entrance projects beyond the lower south windows. The limestone surround
  // encloses three sets of bronze doors and three glazed transoms.
  block(0, 3, 0.2, 21.25, 6, 0.45, limestone);
  for (const z of [0.6, 1.05, 1.5])
    block(
      0,
      0.08 + (1.5 - z) * 0.28,
      z,
      22,
      0.14 + (1.5 - z) * 0.56,
      3.9 - z,
      sill,
    );
  for (const x of [-4.45, 0, 4.45]) {
    block(x, 2.82, 0.52, 3.66, 4.85, 0.22, bronze);
    for (const side of [-1, 1]) {
      block(x + side * 0.8, 1.95, 0.66, 1.54, 2.5, 0.1, "#80715e");
      block(x + side * 0.8, 2.13, 0.73, 0.9, 1.32, 0.035, glass);
      block(x + side * 0.16, 1.51, 0.795, 0.06, 0.45, 0.075, "#c9b99b");
    }
    block(x, 3.44, 0.69, 3.42, 0.33, 0.1, "#bfad94");
    block(x, 4.34, 0.67, 3.22, 1.09, 0.09, "#65757a");
    block(x, 4.34, 0.739, 0.06, 1.12, 0.045, bronze);
  }
  for (const x of [-10.35, -7, -2.23, 2.23, 7, 10.35]) {
    block(x, 3.46, 1.17, 0.64, 6.22, 1.02, limestone);
    block(x, 6.22, 1.16, 0.82, 0.23, 1.15, sill);
  }
  block(0, 6.74, 1.12, 22.4, 0.42, 2.6, limestone);
  block(0, 7.03, 1.21, 22.8, 0.19, 2.85, sill);
  for (const x of [-8.55, 8.55])
    block(x, 2.92, 0.48, 1.04, 1.09, 0.1, "#4a443a");
  // The high parapet alternates narrow windows with two red square lattice panels.
  // Front widths come from the three different south wall planes of the OSM footprint.
  for (const [a, b, z] of [
    [-37.9, -12.05, -5.93],
    [-12.05, 12.05, 0],
    [12.05, 37.95, -5.93],
  ]) {
    const length = b - a,
      n = Math.round(length / 2.05),
      width = length / n;
    block((a + b) / 2, 11.92, z + 0.1, length, 2.6, 0.18, limestone);
    block((a + b) / 2, 10.85, z + 0.23, length, 0.13, 0.36, sill);
    for (let j = 0; j < n; j++) {
      const x = a + (j + 0.5) * width,
        red = j === 0 || j === n - 1;
      block(
        x,
        11.95,
        z + 0.23,
        width * 0.72,
        1.55,
        0.12,
        red ? "#92534d" : glass,
      );
      if (red) {
        for (let k = -2; k <= 2; k++)
          block(
            x + k * width * 0.12,
            11.95,
            z + 0.31,
            0.033,
            1.55,
            0.03,
            "#be9181",
          );
        for (let k = -3; k <= 3; k++)
          block(
            x,
            11.95 + k * 0.21,
            z + 0.31,
            width * 0.72,
            0.035,
            0.03,
            "#bc8f7d",
          );
      } else block(x, 12.38, z + 0.3, width * 0.72, 0.04, 0.03, "#a9a799");
    }
    block((a + b) / 2, 13.28, z + 0.18, length + 0.16, 0.28, 0.62, sill);
  }
  const mesh = new T.InstancedMesh(
    new T.BoxGeometry(),
    new T.MeshLambertMaterial(),
    pieces.length,
  );
  pieces.forEach(({ x, y, z, w, h, d, color }, i) => {
    matrix.position.set(x, y, z);
    matrix.scale.set(w, h, d);
    matrix.updateMatrix();
    mesh.setMatrixAt(i, matrix.matrix);
    mesh.setColorAt(i, tint.set(color));
  });
  mesh.castShadow = mesh.receiveShadow = true;
  center.add(mesh);
  const c = document.createElement("canvas");
  c.width = 88;
  c.height = 256;
  const g = c.getContext("2d");
  g.fillStyle = "#574d40";
  g.fillRect(0, 0, 88, 256);
  g.fillStyle = "#e4d5b6";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.font = '52px "Microsoft YaHei",sans-serif';
  [..."四号楼"].forEach((ch, i) => g.fillText(ch, 44, 48 + 80 * i));
  const texture = new T.CanvasTexture(c);
  texture.colorSpace = T.SRGBColorSpace;
  const plaque = new T.Mesh(
    new T.PlaneGeometry(0.49, 1.54),
    new T.MeshLambertMaterial({ map: texture }),
  );
  plaque.position.set(2.23, 4.04, 1.7);
  center.add(plaque);
}

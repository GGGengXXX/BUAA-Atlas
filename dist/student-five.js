import * as T from "./vendor/three.module.min.js";

// Ground-floor entrance and indoor stairs 1390875755, basement aisle 1390875754.
// Source for the occupant and level: https://www.buaa.edu.cn/info/1065/1759.htm
const origin = [604.75, 566.04],
  angle = Math.atan2(0.11, 7.13),
  c = Math.cos(angle),
  s = Math.sin(angle);
const lower = -3.15;
function world(u, v) {
  return [origin[0] + u * c - v * s, origin[1] - u * s - v * c];
}
function local(x, z) {
  const dx = x - origin[0],
    dz = z - origin[1];
  return [dx * c - dz * s, -dx * s - dz * c];
}
export const fiveWalkInset = [
  [-1.08, -0.28],
  [1.08, -0.28],
  [1.08, 8.27],
  [-56.5, 8.27],
  [-56.5, 6.01],
  [-1.08, 6.01],
].map((p) => world(...p));
export const fiveStairHole = [
  [-1.32, -0.02],
  [1.32, -0.02],
  [1.32, 8.4],
  [-1.32, 8.4],
].map((p) => world(...p));
export const fiveAisle = world(-6.5, 7.13),
  fiveOutside = world(0, -1.35);
const landing = world(0, 7.13);
export function fiveFloor(x, z) {
  if (x < 547 || x > 607 || z < 555 || z > 567) return 0;
  const [u, v] = local(x, z);
  if (v >= 6 && v <= 8.33 && u >= -56.6 && u <= 1.15) return lower;
  if (Math.abs(u) > 1.14 || v < 0 || v > 6.01) return 0;
  return lower * Math.min(1, Math.floor(v / 0.335) / 17);
}
export function fivePathToEntrance(p) {
  const [u, v] = local(...p);
  if (Math.abs(u) > 1.07 && v >= 6)
    return [p, world(u, 7.13), landing, fiveOutside];
  return [p, fiveOutside];
}
export function addStudentFive(scene) {
  const group = new T.Group();
  group.position.set(origin[0], 0, origin[1]);
  group.rotation.y = angle;
  scene.add(group);
  const boxes = [],
    tr = new T.Object3D(),
    color = new T.Color();
  function box(u, y, v, w, h, d, tint) {
    boxes.push([u, y, -v, w, h, d, tint]);
  }
  const stone = "#aea999",
    metal = "#675f56";
  // The public east stair enters through the south wall of the seven-storey dorm.
  for (let k = 0; k < 18; k++) {
    const top = (lower * k) / 17,
      v = (k + 0.5) * 0.335;
    box(0, (top - 3.36) / 2, v, 2.62, top + 3.36, 0.34, "#b2ada1");
    box(0, top + 0.008, v - 0.147, 2.58, 0.023, 0.036, "#777b73");
  }
  for (const side of [-1, 1]) {
    box(side * 1.28, 0.09, 3.1, 0.14, 6.6, 6.5, stone);
    box(side * 1.38, 1.28, 0.05, 0.2, 2.6, 0.46, metal);
  }
  box(0, 2.87, 0.15, 3.18, 0.54, 0.56, "#645a4a");
  box(-28, lower - 0.1, 7.13, 58.75, 0.2, 7.2, "#b5b5a7");
  box(-28, -0.26, 7.13, 59.25, 0.25, 7.4, "#b6b1a3");
  box(-28, lower / 2, 10.73, 59.25, 3.15, 0.18, "#b6b5a5");
  box(-29.9, lower / 2, 3.65, 56, 3.15, 0.17, "#b7b3a5");
  box(-57.4, lower / 2, 7.13, 0.18, 3.15, 7.1, "#b6b5a5");
  box(1.4, lower / 2, 7.13, 0.15, 3.15, 7.15, stone);
  // One texture per merchandise family keeps the close view legible at the
  // shelf while sharing geometry across all of the display bays.
  function painted(w, h, paint) {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    paint(c.getContext("2d"), w, h);
    const t = new T.CanvasTexture(c);
    t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  }
  const families = [
    ["饼干", "#c09b53", "#623e2b"],
    ["鲜牛奶", "#e8e3ca", "#426e95"],
    ["饮用水", "#a7c5cc", "#3c7889"],
    ["茶饮", "#b77742", "#733e2d"],
    ["麦片", "#b34f47", "#e9bd6c"],
    ["苏打", "#81a18b", "#49655b"],
  ].map(([label, bg, ink], index) => ({
    bg,
    labels: [],
    bottles: [],
    map: painted(128, 160, (g, w, h) => {
      g.fillStyle = bg;
      g.fillRect(0, 0, w, h);
      g.fillStyle = ink;
      g.beginPath();
      g.moveTo(0, 6);
      g.lineTo(w, 26);
      g.lineTo(w, 56);
      g.lineTo(0, 40);
      g.fill();
      g.fillStyle = "#faf8e8";
      g.font = "bold 17px Microsoft YaHei";
      g.fillText(label, 11, 31);
      g.fillStyle = ink;
      g.beginPath();
      g.ellipse(69, 97, 41, 27, index * 0.15, 0, 2 * Math.PI);
      g.fill();
      g.font = "bold 23px Microsoft YaHei";
      g.textAlign = "center";
      g.fillStyle = "#fff4d9";
      g.fillText(label, 68, 104);
      for (let j = 0; j < 4; j++)
        g.fillRect(12, 136 + j * 4, 24 + (j % 2) * 32, 1);
      g.fillStyle = "#564e46";
      for (let j = 0; j < 19; j++)
        g.fillRect(83 + j * 1.8, 137, 1 + (j % 3 === 0), 12);
    }),
  }));
  function panelTexture(ceiling) {
    const map = painted(256, 256, (g, w, h) => {
      g.fillStyle = ceiling ? "#cecfc8" : "#c9c3b3";
      g.fillRect(0, 0, w, h);
      for (let j = 0; j < 4; j++)
        for (let k = 0; k < 4; k++) {
          let l = (ceiling ? 212 : 202) + ((j * 7 + k * 3) % 9);
          g.fillStyle =
            "rgb(" + l + "," + (l + 1) + "," + (l - (ceiling ? 2 : 7)) + ")";
          g.fillRect(k * 64 + 1, j * 64 + 1, 62, 62);
          if (!ceiling) {
            g.fillStyle = "rgba(255,255,243,.20)";
            g.fillRect(k * 64 + 3, j * 64 + 2, 58, 2);
          }
        }
      if (ceiling) {
        g.fillStyle = "#878e89";
        g.fillRect(95, 67, 65, 119);
        g.fillStyle = "#fffae8";
        g.fillRect(98, 69, 59, 115);
      }
    });
    map.wrapS = map.wrapT = T.RepeatWrapping;
    map.repeat.set(18, 2.35);
    const plane = new T.Mesh(
      new T.PlaneGeometry(58.5, 7.13),
      new T.MeshBasicMaterial({ map, side: T.DoubleSide }),
    );
    plane.rotation.x = -Math.PI / 2;
    plane.position.set(-28, ceiling ? -0.39 : lower + 0.014, -7.13);
    group.add(plane);
  }
  panelTexture(false);
  panelTexture(true);
  const baseParts = [];
  for (let bay = 0; bay < 14; bay++) {
    const x = -3 - bay * 3.9;
    for (const side of [-1, 1]) {
      const v = 7.13 + side * 2.35;
      if ((bay + side + 1) % 7 === 3) continue;
      for (const end of [-1, 1])
        box(
          x + end * 1.75,
          lower + 0.9,
          v + side * 0.21,
          0.055,
          1.8,
          0.07,
          "#b9b6a7",
        );
      for (let row = 0; row < 4; row++) {
        const y = lower + 0.28 + row * 0.43;
        box(x, y, v, 3.55, 0.06, 0.57, "#a6a89f");
        box(x, y - 0.018, v - side * 0.287, 3.55, 0.06, 0.025, "#c4b177");
        for (let k = 0; k < 5; k++)
          box(
            x - 1.54 + k * 0.68,
            y - 0.006,
            v - side * 0.303,
            0.16,
            0.045,
            0.012,
            "#f1ebd0",
          );
        for (let j = 0; j < 12; j++) {
          const type =
              (bay + row + Math.floor(j / 6) + (side + 1) * 2) %
              families.length,
            f = families[type],
            bottle = type === 2 || type === 3,
            pos = x - 1.52 + j * 0.275,
            h = bottle ? 0.3 : 0.24 + (type % 3) * 0.035,
            yy = y + h / 2 + 0.033;
          if (bottle) {
            f.bottles.push([pos, yy, -v, 0.081, h, 0.081]);
            baseParts.push([pos, yy + h / 2 + 0.019, -v, 0.044, 0.047, 0.044]);
          } else box(pos, yy, v, 0.206, h, 0.178, f.bg);
          f.labels.push([
            pos,
            yy,
            -v + side * (bottle ? 0.081 : 0.091),
            side === 1 ? 0 : Math.PI,
            bottle ? 0.129 : 0.199,
            bottle ? h * 0.66 : h * 0.98,
          ]);
        }
      }
    }
  }
  const bottleGeom = new T.CylinderGeometry(1, 1, 1, 9),
    productMat = new T.MeshStandardMaterial({ roughness: 0.56 });
  function cylinders(parts, mat) {
    if (!parts.length) return;
    const m = new T.InstancedMesh(bottleGeom, mat, parts.length);
    parts.forEach(([x, y, z, w, h, d], i) => {
      tr.position.set(x, y, z);
      tr.rotation.set(0, 0, 0);
      tr.scale.set(w, h, d);
      tr.updateMatrix();
      m.setMatrixAt(i, tr.matrix);
    });
    group.add(m);
  }
  for (const f of families) {
    const m = new T.InstancedMesh(
      new T.PlaneGeometry(),
      new T.MeshBasicMaterial({ map: f.map }),
      f.labels.length,
    );
    f.labels.forEach(([x, y, z, r, w, h], i) => {
      tr.position.set(x, y, z);
      tr.rotation.set(0, r, 0);
      tr.scale.set(w, h, 1);
      tr.updateMatrix();
      m.setMatrixAt(i, tr.matrix);
    });
    group.add(m);
    const mat = productMat.clone();
    mat.color.set(f.bg);
    cylinders(f.bottles, mat);
  }
  cylinders(baseParts, new T.MeshBasicMaterial({ color: "#dfdac3" }));
  tr.rotation.set(0, 0, 0);
  const mesh = new T.InstancedMesh(
    new T.BoxGeometry(),
    new T.MeshLambertMaterial(),
    boxes.length,
  );
  boxes.forEach(([x, y, z, w, h, d, tint], i) => {
    tr.position.set(x, y, z);
    tr.scale.set(w, h, d);
    tr.updateMatrix();
    mesh.setMatrixAt(i, tr.matrix);
    mesh.setColorAt(i, color.set(tint));
  });
  mesh.receiveShadow = mesh.castShadow = true;
  group.add(mesh);
  const tex = document.createElement("canvas");
  tex.width = 768;
  tex.height = 112;
  const g = tex.getContext("2d");
  g.fillStyle = "#405449";
  g.fillRect(0, 0, 768, 112);
  g.font = 'bold 67px "Microsoft YaHei",sans-serif';
  g.fillStyle = "#fff9df";
  g.textAlign = "center";
  g.fillText("物美超市　B1", 384, 81);
  const map = new T.CanvasTexture(tex);
  map.colorSpace = T.SRGBColorSpace;
  const sign = new T.Mesh(
    new T.PlaneGeometry(3.13, 0.49),
    new T.MeshBasicMaterial({ map }),
  );
  sign.position.set(0, 2.87, 0.16);
  group.add(sign);
}

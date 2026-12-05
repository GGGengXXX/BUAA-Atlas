import * as T from "three";
import { addMarketArcade } from "./student-five-arcade.js";
import {
  fiveMarketFloor as lower,
  fiveMarketLevels,
  fiveNorthMarketEntrance as north,
  fiveSouthMarketEntrance as south,
  marketCeiling as ceiling,
  marketNorthGuards,
  marketOrigin,
  marketRisers,
  marketShell,
  marketYaw,
  northMarketPavingEnd,
} from "./student-five-market-plan.js";

export function addStudentFive(scene) {
  const group = new T.Group();
  group.position.set(marketOrigin[0], 0, marketOrigin[1]);
  group.rotation.y = marketYaw;
  group.name = "学五下沉商业街";
  scene.add(group);
  const boxes = [],
    tr = new T.Object3D(),
    color = new T.Color();
  function box(u, y, v, w, h, d, tint, pitch = 0) {
    boxes.push([u, y, -v, w, h, d, tint, pitch]);
  }
  const stone = "#9eaeb6",
    metal = "#435e6d",
    concrete = "#c8c7b7",
    foundation = lower - 0.21;
  function buildStair(entrance) {
    const { u, top, bottom, step, half } = entrance;
    const width = half * 2;
    for (const [k, level] of fiveMarketLevels.entries()) {
      const v = top + (k + 0.5) * step;
      box(u, (level + foundation) / 2, v, width, level - foundation, Math.abs(step), stone);
      const nose = v - step * 0.43;
      box(u, level + 0.008, nose, width - 0.05, 0.023, 0.036, metal);
      box(u, level + 0.004, nose + Math.sign(step) * 0.045,
        width - 0.13, 0.009, 0.018, "#d3d7cf");
    }
    const railSpan = Math.abs(step) * (marketRisers - 1);
    const drop = fiveMarketLevels[0] - lower;
    for (const sign of [-1, 1]) {
      const side = u + sign * (half - 0.14);
      box(side, (fiveMarketLevels[0] + lower) / 2 + 0.87, (top + bottom) / 2,
        0.07, 0.065, Math.hypot(railSpan, drop), metal,
        -Math.sign(step) * Math.atan2(drop, railSpan));
      for (const k of [0, 4, 8])
        box(side, fiveMarketLevels[k] + 0.68, top + (k + 0.5) * step, 0.07, 0.35, 0.07, metal);
    }
  }
  buildStair(south);
  buildStair(north);
  const shaftCeiling = 2.47;
  box(0, shaftCeiling + 0.12, marketShell.near / 2, 2.64, 0.24, marketShell.near, stone);
  box(0, (shaftCeiling + ceiling) / 2, marketShell.near, 2.64, shaftCeiling - ceiling, 0.15, stone);
  for (const side of [-1, 1]) {
    box(side * 1.28, (2.65 + lower) / 2, marketShell.near / 2, 0.14, 2.65 - lower, marketShell.near, stone);
    const mullion = side * 1.41;
    box(mullion, 1.28, 0.05, 0.27, 2.60, 0.52, concrete);
    box(mullion, 0.19, 0.05, 0.29, 0.42, 0.54, metal);
    box(mullion, 1.47, -0.218, 0.046, 2.12, 0.018, "#7f9daa");
  }
  box(0, 2.90, 0.15, 3.38, 0.60, 0.67, "#203e56");
  box(0, 3.217, 0.15, 3.43, 0.043, 0.71, concrete);
  box(0, 2.608, 0.15, 3.03, 0.082, 0.58, concrete);
  box(0, 2.584, 0.10, 2.34, 0.042, 0.15, "#fff1d3");
  // 南侧墙脚为通风百叶留出实心窗间墙，百叶不覆盖阳台开口。
  for (const u of [-5.12, -3.57]) {
    box(u, 0.86, -0.075, 1.08, 0.56, 0.08, concrete);
    box(u, 0.86, -0.124, 0.91, 0.39, 0.036, "#52656d");
    for (let i = 0; i < 6; i++)
      box(u, 0.699 + i * 0.063, -0.149, 0.91, 0.026, 0.043, "#acb5b1");
    box(u, 0.585, -0.116, 1.15, 0.061, 0.17, stone);
  }

  // 铺装在街面，止于首级台阶。按现有路缘与楼梯位置估算长度。
  const pavingStart = north.top + 0.035;
  const pavingLength = northMarketPavingEnd - pavingStart;
  const rows = 15, width = north.half / 2, depth = pavingLength / rows;
  const pavers = ["#bec0b4", "#c9c8ba", "#b7bdb3"];
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < 4; col++) {
      box(north.u + (col - 1.5) * width, 0.007, pavingStart + (row + 0.5) * depth,
        width - 0.014, 0.020, depth - 0.014, pavers[(row * 7 + col * 5) % pavers.length]);
    }
  }
  for (let i = 0; i < 16; i++)
    box(north.u + (i - 7.5) * 0.146, 0.025, pavingStart + 0.29,
      0.065, 0.011, 0.31, "#bb9b59");
  for (const guard of marketNorthGuards) {
    box((guard.left + guard.right) / 2, (0.74 + lower) / 2,
      (guard.near + guard.far) / 2, guard.right - guard.left, 0.74 - lower,
      guard.far - guard.near, stone);
    box((guard.left + guard.right) / 2, 0.759, (guard.near + guard.far) / 2,
      guard.right - guard.left + 0.07, 0.06, guard.far - guard.near, metal);
    for (const v of [15.25, 16.38, 17.51])
      box((guard.left + guard.right) / 2, 0.705, v, 0.194, 0.055, 0.025, "#768c93");
  }
  const shellW = marketShell.right - marketShell.left;
  const shellD = marketShell.far - marketShell.near;
  const shellX = (marketShell.left + marketShell.right) / 2;
  const shellV = (marketShell.near + marketShell.far) / 2;
  box(shellX, lower - 0.10, shellV, shellW, 0.20, shellD, "#adafa2");
  box(shellX, ceiling + 0.08, shellV, shellW, 0.16, shellD, "#b6b1a3");
  box(north.u, ceiling + 0.08, 14.43, north.half * 2, 0.16, 0.68, stone);
  for (const side of [-1, 1])
    box(north.u + side * 1.29, (ceiling + lower) / 2, 14.41,
      0.16, ceiling - lower, 0.59, stone);

  const wallH = ceiling - lower, wallY = (ceiling + lower) / 2;
  for (const u of [marketShell.left, marketShell.right])
    box(u, wallY, shellV, 0.17, wallH, shellD, "#b9c1b9");
  for (const [v, gap, half] of [[marketShell.near, south.u, south.half], [marketShell.far, north.u, north.half]]) {
    for (const [left, right] of [[marketShell.left, gap - half], [gap + half, marketShell.right]]) {
      if (right > left) box((left + right) / 2, wallY, v, right - left, wallH, 0.18, "#b9c1b9");
    }
  }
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
  addMarketArcade(group, box, painted);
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
  function panelTexture(overhead) {
    const map = painted(256, 256, (g, w, h) => {
      g.fillStyle = overhead ? "#abaea7" : "#979b90";
      g.fillRect(0, 0, w, h);
      for (let j = 0; j < 4; j++)
        for (let k = 0; k < 4; k++) {
          const l = (overhead ? 215 : 181) + ((j * 7 + k * 3) % 9);
          g.fillStyle =
            `rgb(${l + 5}, ${l + 4}, ${l})`;
          g.fillRect(k * 64 + 1, j * 64 + 1, 62, 62);
          if (!overhead) {
            g.fillStyle = "rgba(255,255,243,.20)";
            g.fillRect(k * 64 + 3, j * 64 + 2, 58, 2);
          }
        }
      if (!overhead) for (let i = 0; i < 430; i++) {
        g.fillStyle = i % 2 ? "#faf1da38" : "#50564d24";
        g.fillRect((i * 47 + Math.floor(i / 23) * 31) % w, (i * 97) % h, 1 + (i % 3), 1);
      }
    });
    map.wrapS = map.wrapT = T.RepeatWrapping;
    map.repeat.set(shellW / 3.05, shellD / 2.45);
    const plane = new T.Mesh(
      new T.PlaneGeometry(shellW, shellD),
      new T.MeshBasicMaterial({ map, side: T.DoubleSide }),
    );
    plane.rotation.x = -Math.PI / 2;
    plane.position.set(shellX, overhead ? ceiling - 0.009 : lower + 0.014, -shellV);
    group.add(plane);
  }
  panelTexture(false);
  panelTexture(true);
  const baseParts = [];
  for (let bay = 0; bay < 2; bay++) {
    const x = -5 - bay * 3.94;
    for (const side of [-1, 1]) {
      const v = side === -1 ? 9.61 : 12.70;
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
  const mesh = new T.InstancedMesh(
    new T.BoxGeometry(),
    new T.MeshLambertMaterial(),
    boxes.length,
  );
  boxes.forEach(([x, y, z, w, h, d, tint, pitch], i) => {
    tr.position.set(x, y, z);
    tr.rotation.set(pitch, 0, 0);
    tr.scale.set(w, h, d);
    tr.updateMatrix();
    mesh.setMatrixAt(i, tr.matrix);
    mesh.setColorAt(i, color.set(tint));
  });
  mesh.receiveShadow = mesh.castShadow = true;
  group.add(mesh);
  const map = painted(768, 140, (g, w, h) => {
    g.fillStyle = "#254b67";
    g.fillRect(0, 0, w, h);
    g.strokeStyle = "#a7bfd0";
    g.lineWidth = 3;
    g.strokeRect(14, 11, w - 28, h - 22);
    g.fillStyle = "#fff4d8";
    g.font = '700 55px "PingFang SC", "Microsoft YaHei", sans-serif';
    g.fillText("学五物美", 106, 74);
    g.font = '600 27px "PingFang SC", "Microsoft YaHei", sans-serif';
    g.fillText("超市 · 地下商业街", 108, 111);
    g.font = "600 61px sans-serif";
    g.fillText("↓", 578, 92);
  });
  const sign = new T.Mesh(
    new T.PlaneGeometry(3.24, 0.54),
    new T.MeshBasicMaterial({ map }),
  );
  sign.position.set(0, 2.90, 0.188);
  group.add(sign);

  const westMap = painted(640, 140, (g, w, h) => {
    g.fillStyle = "#355e53";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#f7efd5";
    g.textAlign = "center";
    g.font = '700 52px "PingFang SC", "Microsoft YaHei", sans-serif';
    g.fillText("学五地下商业街", w / 2, 65);
    g.font = '500 31px "PingFang SC", "Microsoft YaHei", sans-serif';
    g.fillText("航味星语侧入口", w / 2, 112);
  });
  const exitSign = new T.Mesh(
    new T.PlaneGeometry(2.8, 0.48), new T.MeshBasicMaterial({ map: westMap }),
  );
  exitSign.rotation.y = Math.PI;
  exitSign.position.set(north.u, 1.03, -14.80);
  group.add(exitSign);
}

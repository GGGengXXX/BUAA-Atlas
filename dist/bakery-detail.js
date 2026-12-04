import { bakerySteps } from "./walking-height.js";
import * as T from "./vendor/three.module.min.js";

// South face of the east dining hall (OSM way 190427995). The shop opened in
// the former boiler room. The fronts, glazing, counters and sign are original
// models based on the exterior and interior photographs in the campus guide.
// https://www.buaa.edu.cn/info/1065/1756.htm
// https://bhhq.buaa.edu.cn/info/1015/3350.htm
const font = '"Microsoft YaHei","Noto Sans CJK SC",sans-serif';

function paintedBoard(width, height, paint) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  paint(canvas.getContext("2d"), width, height);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return new T.MeshBasicMaterial({ map });
}

function shopSign() {
  return paintedBoard(2048, 152, (g, w, h) => {
    const grad = g.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, "#14221f");
    grad.addColorStop(0.57, "#25332d");
    grad.addColorStop(1, "#122019");
    g.fillStyle = grad;
    g.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 12) {
      g.fillStyle = "#0b1714";
      g.fillRect(x, 2, 4, h - 4);
      g.fillStyle = "#39433b";
      g.fillRect(x + 7, 3, 2, h - 6);
    }
    g.textBaseline = "middle";
    g.textAlign = "center";
    function inscription(words, start, step, size, y) {
      g.font = "600 " + size + "px " + font;
      [...words].forEach((char, i) => {
        const x = start + i * step;
        g.shadowBlur = 0;
        g.fillStyle = "#453d29";
        g.fillText(char, x + 3, y + 4);
        g.shadowColor = "#e9c58b";
        g.shadowBlur = 3;
        g.fillStyle = "#ffe6b8";
        g.fillText(char, x, y);
      });
    }
    inscription("航味星语", 389, 168, 96, 82);
    inscription("烘焙坊", 1042, 97, 71, 86);
    ["蛋糕", "饮品", "茶歇"].forEach((label, i) =>
      inscription(label, 1375 + i * 128, 39, 41, 94),
    );
  });
}

function menuBoard(type) {
  const drink = type === 1,
    blue = type === 2;
  return paintedBoard(144, 252, (g, w, h) => {
    g.fillStyle = blue ? "#06648f" : drink ? "#df86aa" : "#ffedba";
    g.fillRect(0, 0, w, h);
    g.fillStyle = blue ? "#e8f1eb" : drink ? "#f8cfdb" : "#fff8df";
    g.fillRect(8, 13, w - 16, h - 27);
    g.textAlign = "center";
    g.fillStyle = blue ? "#13486a" : drink ? "#81445d" : "#7d4b21";
    g.font = "bold 22px " + font;
    g.fillText(blue ? "营业时间" : drink ? "鲜果饮品" : "手作烘焙", w / 2, 50);
    if (blue) {
      g.font = "bold 19px sans-serif";
      g.fillText("06:30", 72, 108);
      g.fillText("22:30", 72, 150);
      return;
    }
    if (drink) {
      g.fillStyle = "#bd4860";
      g.fillRect(47, 120, 48, 62);
      g.fillStyle = "#fff3d5";
      g.fillRect(43, 114, 56, 9);
      g.fillStyle = "#7ba9a1";
      g.fillRect(69, 90, 4, 24);
    } else {
      g.fillStyle = "#d9923d";
      g.beginPath();
      g.ellipse(72, 147, 47, 23, -0.42, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = "#ffe1a8";
      g.lineWidth = 4;
      for (let i = 0; i < 3; i++) {
        g.beginPath();
        g.moveTo(50 + i * 16, 145 - i * 5);
        g.lineTo(62 + i * 16, 155 - i * 5);
        g.stroke();
      }
    }
    g.fillStyle = "#887357";
    g.font = "13px " + font;
    g.fillText("航味星语烘焙坊", w / 2, 213);
  });
}

export function addBakeryDetail(scene) {
  const root = new T.Group();
  root.name = "航味星语烘焙坊 · 东区食堂西南角";
  root.position.set(558.6, 0, 523);
  root.rotation.y = Math.atan2(1, 45);
  scene.add(root);
  const cube = new T.BoxGeometry();
  const ball = new T.SphereGeometry(1, 14, 9);
  const foliage = new T.IcosahedronGeometry(1, 1);
  const cylinder = new T.CylinderGeometry(1, 1, 1, 26);
  const pot = new T.CylinderGeometry(1, 0.7, 1, 14);
  const matte = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8 });
  const metal = new T.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.31,
    metalness: 0.34,
  });
  const glaze = new T.MeshStandardMaterial({
    color: "#c7ebec",
    roughness: 0.14,
    transparent: true,
    opacity: 0.105,
    depthWrite: false,
    side: T.DoubleSide,
  });
  const warm = new T.MeshBasicMaterial({ color: 0xffffff });
  const batches = new Map(),
    transform = new T.Object3D();
  const ivory = "#edece3",
    grout = "#c6c9c1",
    nickel = "#b4bab6",
    bright = "#e2e6e1";
  function part(
    geo,
    finish,
    tint,
    x,
    y,
    z,
    sx,
    sy,
    sz,
    rx = 0,
    ry = 0,
    rz = 0,
  ) {
    const key = geo.id + "/" + finish.id;
    if (!batches.has(key)) batches.set(key, { geo, finish, items: [] });
    transform.position.set(x, y, z);
    transform.scale.set(sx, sy, sz);
    transform.rotation.set(rx, ry, rz);
    transform.updateMatrix();
    batches.get(key).items.push([transform.matrix.clone(), new T.Color(tint)]);
  }
  function box(x, y, z, w, h, d, tint, finish = matte) {
    part(cube, finish, tint, x, y, z, w, h, d);
  }
  function panel(x, y, z, w, h, mat) {
    const m = new T.Mesh(new T.PlaneGeometry(w, h), mat);
    m.position.set(x, y, z);
    root.add(m);
  }
  function line(a, b, r, tint, finish = metal) {
    const origin = new T.Vector3(...a),
      end = new T.Vector3(...b);
    const len = end.sub(origin).length();
    const rot = new T.Euler().setFromQuaternion(
      new T.Quaternion().setFromUnitVectors(
        new T.Vector3(0, 1, 0),
        end.normalize(),
      ),
    );
    part(
      cylinder,
      finish,
      tint,
      (a[0] + b[0]) / 2,
      (a[1] + b[1]) / 2,
      (a[2] + b[2]) / 2,
      r,
      len,
      r,
      rot.x,
      rot.y,
      rot.z,
    );
  }
  function tiledPillar(x, w) {
    box(x, 2.03, -0.24, w, 4.06, 1.28, ivory);
    for (let y = 0.18; y < 4.06; y += 0.32)
      box(x, y, 0.409, w, 0.009, 0.012, grout);
    for (let X = x - w / 2 + 0.115; X < x + w / 2; X += 0.115)
      box(X, 2.02, 0.411, 0.007, 4.02, 0.012, grout);
  }
  tiledPillar(0.35, 0.7);
  tiledPillar(8.84, 1.36);
  tiledPillar(13.98, 1.64);
  box(0.12, 2.08, -1.85, 0.23, 4.16, 3.62, ivory);
  box(14.66, 2.08, -1.85, 0.23, 4.16, 3.62, ivory);
  box(7.4, 3.99, 0.62, 14.78, 1.02, 0.43, "#182a24", metal);
  panel(7.4, 3.99, 0.844, 14.55, 0.86, shopSign());
  box(7.4, 3.505, 0.65, 14.85, 0.078, 0.53, "#36483c", metal);
  box(7.4, 4.49, 0.65, 14.85, 0.083, 0.51, "#39463d", metal);
  box(7.4, 4.6, 0.39, 15, 0.18, 1.68, "#d7d9ce");
  box(7.4, 4.68, 0.39, 15, 0.043, 1.7, "#f3f0e4");

  // White outer window and the smaller hinged leaves seen from the lane.
  const windowZ = 0.43;
  box(4.41, 0.415, 0, 7.5, 0.83, 0.83, ivory);
  box(4.41, 0.83, 0.425, 7.55, 0.075, 0.12, bright, metal);
  box(4.41, 2.17, windowZ - 0.034, 7.48, 2.61, 0.022, "#ffffff", glaze);
  for (let i = 0; i <= 6; i++)
    box(0.69 + i * 1.249, 2.15, windowZ, 0.072, 2.66, 0.095, bright, metal);
  for (const y of [0.86, 2.42, 3.47])
    box(4.435, y, windowZ, 7.55, 0.08, 0.11, bright, metal);
  for (const X of [1.3, 7.57]) {
    box(X, 1.65, windowZ + 0.046, 0.048, 1.52, 0.068, bright, metal);
    box(X + 0.07, 1.59, windowZ + 0.09, 0.025, 0.13, 0.04, "#69716e", metal);
  }
  const doorLeft = 9.54,
    doorRight = 13.17,
    doorZ = 0.12;
  box(11.355, 2.03, doorZ - 0.06, 3.61, 2.9, 0.026, "#ffffff", glaze);
  for (const X of [doorLeft, 10.11, 11.36, 12.6, doorRight])
    box(X, 2.02, doorZ, 0.063, 2.94, 0.085, nickel, metal);
  for (const y of [0.56, 2.55, 3.46])
    box(11.355, y, doorZ, 3.65, 0.055, 0.086, bright, metal);
  for (const x of [11.21, 11.51]) {
    line([x, 1.02, 0.25], [x, 2.21, 0.25], 0.023, "#ecece3");
    for (const y of [1.09, 2.14])
      line([x, y, 0.14], [x, y, 0.25], 0.021, nickel);
  }
  for (const [x, z, w, depth, h] of bakerySteps) {
    box(x, h / 2, z, w, h, depth, "#aca9a0");
    box(x, h + 0.004, z + depth / 2 - 0.03, w - 0.04, 0.012, 0.027, "#d1cbc1");
  }
  box(11.42, 0.247, 0.02, 3.93, 0.49, 0.83, "#b6b2aa");
  for (const x of [9.39, 13.44]) {
    box(x, 0.29, 1.42, 0.16, 0.58, 1.65, "#e1dfd3");
    box(x, 0.48, 0.56, 0.16, 0.96, 0.34, ivory);
  }
  box(11.42, 0.54, 0.46, 1.8, 0.025, 0.6, "#ac3a33");

  // The glazing opens up a real interior, backed by the illuminated serving
  // arch and a bank of stainless ovens visible in the university photograph.
  box(7.4, 0.28, -2.1, 14.55, 0.43, 4.9, "#e8e7dd");
  for (let x = 0.55; x < 14.6; x += 0.9)
    box(x, 0.499, -2.1, 0.01, 0.008, 4.9, grout);
  for (let z = -4.45; z < 0.28; z += 0.9)
    box(7.4, 0.499, z, 14.55, 0.008, 0.012, grout);
  box(7.4, 2.05, -4.66, 14.64, 3.7, 0.13, ivory);
  box(7.4, 3.45, -2.11, 14.67, 0.12, 5.13, "#f1efe8");
  for (let x = 1.05; x < 14.4; x += 1.38)
    for (const z of [-0.8, -3.67])
      part(cylinder, warm, "#fff0d0", x, 3.382, z, 0.057, 0.016, 0.057);
  // A shallow blue ellipse set into the ceiling with tiny pinpoints of light.
  const ringGeo = new T.RingGeometry(0.77, 1, 64);
  const ringMat = new T.MeshBasicMaterial({
    color: "#5269c4",
    side: T.DoubleSide,
  });
  const ring = new T.Mesh(ringGeo, ringMat);
  ring.position.set(4.65, 3.376, -1.67);
  ring.rotation.x = Math.PI / 2;
  ring.scale.set(1.7, 1.08, 1);
  root.add(ring);
  for (let i = 0; i < 38; i++) {
    const a = i * 2.39996,
      f = 0.8 + (i % 6) * 0.034;
    part(
      ball,
      warm,
      i % 3 ? "#bdd9ff" : "#eef4ff",
      4.65 + 1.7 * f * Math.cos(a),
      3.365,
      -1.67 + 1.08 * f * Math.sin(a),
      0.012,
      0.006,
      0.012,
    );
  }
  const archCenter = 7.52,
    archWidth = 4.41;
  box(archCenter, 1.62, -4.54, archWidth * 2, 2.19, 0.09, "#3e4a47");
  const facade = new T.Shape();
  facade.moveTo(-archWidth, 3.42);
  facade.lineTo(archWidth, 3.42);
  facade.lineTo(archWidth, 1.68);
  const archPoint = (i) => {
    const t = (i / 38) * Math.PI;
    return [archWidth * Math.cos(t), 1.68 + 1.15 * Math.sin(t)];
  };
  for (let i = 1; i <= 38; i++) facade.lineTo(...archPoint(i));
  facade.closePath();
  const archFace = new T.Mesh(
    new T.ShapeGeometry(facade),
    new T.MeshStandardMaterial({ color: "#e2ded5", side: T.DoubleSide }),
  );
  archFace.position.set(archCenter, 0, -4.39);
  root.add(archFace);
  for (let i = 0; i < 38; i++) {
    const a = archPoint(i),
      b = archPoint(i + 1);
    line(
      [a[0] + archCenter, a[1], -4.37],
      [b[0] + archCenter, b[1], -4.37],
      0.043,
      "#fff2d6",
      warm,
    );
  }
  for (let j = 0; j < 4; j++) {
    const x = 5.3 + j * 1.04;
    box(x, 1.75, -4.41, 0.98, 1.6, 0.14, nickel, metal);
    for (const y of [1.47, 2.04]) {
      box(x, y, -4.32, 0.81, 0.37, 0.05, "#273333", metal);
      box(x, y - 0.02, -4.283, 0.61, 0.19, 0.022, "#444f4e", metal);
      box(x, y + 0.105, -4.257, 0.51, 0.026, 0.026, bright, metal);
      box(x + 0.322, y + 0.09, -4.255, 0.047, 0.032, 0.02, "#95bfe0", warm);
    }
  }
  box(7.67, 0.91, -3.78, 8.52, 0.82, 0.77, nickel, metal);
  box(7.67, 1.37, -3.73, 8.66, 0.1, 0.85, "#e3dccb", metal);
  for (let i = 0; i < 7; i++)
    box(3.75 + i * 1.24, 0.9, -3.377, 0.016, 0.76, 0.018, "#7e8581", metal);
  for (let j = 0; j < 3; j++) {
    const x = 9.39 + j * 0.46;
    part(cylinder, matte, "#e6e5d7", x, 1.62, -3.73, 0.159, 0.42, 0.159);
    part(cylinder, metal, "#424b46", x, 1.85, -3.73, 0.17, 0.055, 0.17);
  }
  // Smaller refrigerated pastry display beside the main counter.
  box(12.31, 0.92, -3.25, 2.76, 0.83, 0.84, nickel, metal);
  box(12.31, 1.39, -3.25, 2.82, 0.1, 0.89, bright, metal);
  box(12.31, 1.64, -3.25, 2.67, 0.4, 0.74, "#ffffff", glaze);
  for (const x of [11.01, 12.31, 13.6]) {
    line([x, 1.42, -2.88], [x, 1.84, -2.88], 0.014, bright);
    line([x, 1.84, -2.88], [x, 1.84, -3.61], 0.014, bright);
  }
  for (let i = 0; i < 6; i++) {
    const x = 11.23 + i * 0.42;
    box(x, 1.47, -3.12, 0.33, 0.034, 0.37, "#d8cbb2");
    box(x, 1.55, -3.11, 0.26, 0.12, 0.27, "#d5a566");
    box(x, 1.584, -3.11, 0.26, 0.029, 0.28, "#fff0cf");
    box(x, 1.638, -3.11, 0.26, 0.046, 0.27, "#f9ead5");
    part(ball, matte, "#b74e42", x + 0.034, 1.684, -3.11, 0.044, 0.038, 0.042);
  }
  // Refrigerated drinks on two open shelves.
  box(1.92, 1.25, -3.73, 2.46, 1.5, 0.75, "#e6e7de", metal);
  for (let j = 0; j < 3; j++) {
    box(1.92, 0.94 + j * 0.38, -3.31, 2.38, 0.07, 0.38, bright, metal);
    for (let i = 0; i < 11; i++)
      part(
        cylinder,
        matte,
        ["#d45939", "#ddae47", "#9eaa58", "#d48a40", "#f4ede0"][i % 5],
        0.88 + i * 0.204,
        1.09 + j * 0.38,
        -3.31,
        0.073,
        0.22,
        0.073,
      );
  }
  // Capsule-shaped island. The close end has a metal sphere underneath and
  // the baguette basket extends above the glazed pastry case.
  const islandZ = -1.48;
  box(4.23, 0.91, islandZ, 4.82, 0.83, 1.17, "#b5b9af", metal);
  part(ball, metal, "#b5b5a8", 7.05, 0.88, islandZ, 0.43, 0.39, 0.41);
  box(4.47, 1.39, islandZ, 5.53, 0.15, 1.34, "#cfd0c4", metal);
  for (const x of [1.72, 7.23])
    part(cylinder, metal, "#d0cfc0", x, 1.39, islandZ, 0.67, 0.15, 0.67);
  box(4.49, 1.331, islandZ + 0.671, 5.57, 0.026, 0.025, "#fff0c4", warm);
  for (let i = 0; i < 5; i++)
    box(
      1.9 + i * 1.07,
      0.95,
      islandZ + 0.594,
      0.016,
      0.72,
      0.018,
      "#969b90",
      metal,
    );
  const caseStart = 1.63,
    caseEnd = 6.63;
  function glassCurve(x, a) {
    return [x, 1.53 + 0.58 * Math.sin(a), islandZ + 0.56 * Math.cos(a)];
  }
  const glazingPositions = [];
  for (let i = 0; i < 18; i++) {
    const a = (i * Math.PI) / 18,
      b = ((i + 1) * Math.PI) / 18;
    for (const p of [
      glassCurve(caseStart, a),
      glassCurve(caseEnd, a),
      glassCurve(caseEnd, b),
      glassCurve(caseStart, a),
      glassCurve(caseEnd, b),
      glassCurve(caseStart, b),
    ])
      glazingPositions.push(...p);
  }
  const canopy = new T.BufferGeometry();
  canopy.setAttribute(
    "position",
    new T.Float32BufferAttribute(glazingPositions, 3),
  );
  canopy.computeVertexNormals();
  root.add(new T.Mesh(canopy, glaze));
  for (let j = 0; j < 6; j++) {
    const x = caseStart + ((caseEnd - caseStart) * j) / 5;
    for (let i = 0; i < 12; i++)
      line(
        glassCurve(x, (i * Math.PI) / 12),
        glassCurve(x, ((i + 1) * Math.PI) / 12),
        0.012,
        bright,
      );
  }
  for (let i = 0; i < 8; i++) {
    const x = 1.93 + i * 0.61;
    box(x, 1.49, islandZ + 0.06, 0.54, 0.045, 0.75, "#92754e");
    for (let j = 0; j < 3; j++) {
      const z = islandZ - 0.18 + j * 0.213;
      if (i % 3 === 1) {
        // Crescent rolls: separate tapered folds follow the bent centre line.
        for (let k = -3; k <= 3; k++) {
          const f = Math.abs(k) / 3;
          part(
            ball,
            matte,
            k % 2 ? "#d99a4e" : "#bc7936",
            x + k * 0.045,
            1.55 + 0.029 * (1 - f),
            z + 0.087 * f * f,
            0.059,
            0.083 - 0.042 * f,
            0.092 - 0.047 * f,
            0,
            k * 0.1,
            0,
          );
        }
        continue;
      }
      if (i % 3 === 2) {
        box(x, 1.556, z, 0.249, 0.102, 0.154, "#85532f");
        box(x, 1.619, z, 0.253, 0.03, 0.156, "#6e3d29");
        for (let k = 0; k < 4; k++)
          part(
            ball,
            matte,
            "#d7a768",
            x - 0.078 + k * 0.05,
            1.642,
            z + 0.012 * Math.cos(k),
            0.023,
            0.014,
            0.018,
          );
        continue;
      }
      // The stepped scores remain visible through the glazing.
      part(
        ball,
        matte,
        ["#c5782e", "#d58e41", "#9d602b", "#e8ab53"][i % 4],
        x,
        1.6,
        z,
        0.216,
        0.104,
        0.089,
      );
      for (let k = -1; k < 2; k++)
        part(
          ball,
          matte,
          "#f1c47b",
          x + k * 0.084,
          1.677,
          z,
          0.011,
          0.016,
          0.045,
          0,
          0.25,
          0,
        );
    }
    part(
      cube,
      matte,
      "#fff4d7",
      x,
      1.54,
      islandZ + 0.45,
      0.126,
      0.078,
      0.018,
      -0.24,
    );
  }
  box(7.04, 1.61, islandZ, 0.62, 0.3, 0.5, "#b58443");
  for (let i = 0; i < 10; i++)
    box(
      6.763 + i * 0.062,
      1.61,
      islandZ + 0.252,
      0.018,
      0.28,
      0.014,
      "#d3aa64",
    );
  for (let i = 0; i < 5; i++)
    box(7.04, 1.49 + i * 0.05, islandZ + 0.262, 0.63, 0.013, 0.014, "#e2b972");
  for (let i = 0; i < 8; i++) {
    const x = 6.82 + (i % 4) * 0.127,
      z = islandZ - 0.11 + (i % 2) * 0.18;
    const lean = -0.1 + (i % 4) * 0.08;
    part(
      ball,
      matte,
      ["#cc863d", "#dca653", "#b27735"][i % 3],
      x,
      1.98,
      z,
      0.066,
      0.38 + (i % 3) * 0.035,
      0.06,
      -0.08,
      0,
      lean,
    );
    for (let k = 0; k < 3; k++)
      part(
        ball,
        matte,
        "#ebc080",
        x,
        1.94 + k * 0.077,
        z + 0.055,
        0.032,
        0.009,
        0.009,
        0,
        0,
        -0.34,
      );
  }
  // Grass strip, planters and the standing menus in the entrance photograph.
  box(4.5, 0.095, 0.85, 8.65, 0.14, 0.87, "#759753");
  for (const x of [0.54, 1.79, 3.48, 5.52, 7.28, 8.58]) {
    part(pot, matte, "#eeeede", x, 0.365, 1.01, 0.229, 0.43, 0.229);
    part(foliage, matte, "#47663f", x, 0.68, 1.01, 0.36, 0.26, 0.33);
    for (let i = 0; i < 8; i++) {
      const a = i * 2.39996;
      part(
        foliage,
        matte,
        ["#486d3d", "#5c7948", "#47763f"][i % 3],
        x + 0.2 * Math.cos(a),
        0.72 + 0.035 * (i % 3),
        1.01 + 0.17 * Math.sin(a),
        0.2,
        0.168,
        0.17,
      );
    }
  }
  const prints = [menuBoard(0), menuBoard(1), menuBoard(2)];
  function menu(x, z, width, height, type, base) {
    const y = base + height / 2;
    box(
      x,
      y,
      z,
      width + 0.045,
      height + 0.045,
      0.06,
      type === 2 ? "#367d9c" : "#534e46",
      metal,
    );
    panel(x, y, z + 0.033, width, height, prints[type]);
    for (const side of [-1, 1]) {
      line(
        [x + side * width * 0.42, base - 0.1, z + 0.12],
        [x + side * width * 0.42, y + height * 0.25, z],
        0.015,
        nickel,
      );
      line(
        [x + side * width * 0.42, base - 0.1, z - 0.24],
        [x + side * width * 0.42, y + height * 0.25, z],
        0.015,
        nickel,
      );
    }
  }
  menu(6.15, 0.68, 0.48, 0.74, 0, 0.2);
  menu(7.84, 0.67, 0.48, 0.74, 0, 0.2);
  menu(9.92, 0.49, 0.46, 0.79, 2, 0.59);
  menu(13.65, 0.49, 0.49, 1.48, 1, 0.3);
  for (const { geo, finish, items } of batches.values()) {
    const m = new T.InstancedMesh(geo, finish, items.length);
    items.forEach(([matrix, color], i) => {
      m.setMatrixAt(i, matrix);
      m.setColorAt(i, color);
    });
    m.receiveShadow = true;
    m.castShadow = finish === matte || finish === metal;
    root.add(m);
  }
  return root;
}

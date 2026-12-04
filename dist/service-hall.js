import * as T from "./vendor/three.module.min.js";

// Xueyuan Road, Zhixing North Building. The plan on page 4 establishes the
// counter banks and order of machines; the photographs establish furniture,
// colours and finishes. All dimensions are photographic approximations.
// https://xszx.buaa.edu.cn/info/1173/2234.htm
// https://buaaholdings.buaa.edu.cn/info/1041/2088.htm
const stations = [
  {
    name: "大厅入口",
    eye: [-2.48, 1.61, 8.86],
    look: [0.02, 1.39, -3.9],
    caption: "玻璃门内右侧是前台，左前方通往等候区。",
  },
  {
    name: "等候区",
    eye: [-1.44, 1.65, 1.81],
    look: [-3.29, 1.25, -6.38],
    caption: "围合式沙发、圆桌与橙色座椅面向服务窗口。",
  },
  {
    name: "01–06 窗口",
    eye: [-0.1, 1.61, -0.38],
    look: [5.42, 1.54, -3.64],
    caption:
      "01 办理学籍业务，02–03 办理就业业务，04 办理公寓业务，05–06 办理校园卡业务。",
  },
  {
    name: "07–12 窗口",
    eye: [-0.5, 1.61, -1.64],
    look: [-2.0, 1.57, -7.58],
    caption: "07–08 为综合服务窗口，09–12 与其同排。",
  },
  {
    name: "自助区",
    eye: [3.35, 1.5, 7.97],
    look: [6.73, 1.04, 6.14],
    caption:
      "可找到证明打印、就业材料盖章、现金充值、校园卡补卡和自助注册设备。",
  },
];
const machineNames = [
  "证明材料打印",
  "就业材料盖章",
  "现金充值",
  "校园卡补卡",
  "自助注册",
];
const source = "https://xszx.buaa.edu.cn/info/1173/2234.htm";

// Build batches in room space while laying furniture out in its own frame.
// The room remains static between input events.
function furnish(scene) {
  const cube = new T.BoxGeometry(),
    disk = new T.CylinderGeometry(1, 1, 1, 32);
  const sphere = new T.SphereGeometry(1, 12, 8),
    leaf = new T.IcosahedronGeometry(1, 1);
  const materials = new Map(),
    batches = new Map(),
    signs = new Map();
  const stamp = new T.Object3D(),
    frame = new T.Object3D();
  const world = new T.Matrix4();
  function material(color, sheen = "paint") {
    const key = color + sheen;
    if (!materials.has(key)) {
      const mat = new T.MeshStandardMaterial({
        color,
        roughness: sheen === "steel" ? 0.4 : sheen === "glass" ? 0.28 : 0.8,
        metalness: sheen === "steel" ? 0.46 : 0,
        ...(sheen === "light"
          ? { emissive: color, emissiveIntensity: 0.75 }
          : {}),
        ...(sheen === "doorGlass"
          ? { transparent: true, opacity: 0.115, depthWrite: false }
          : {}),
      });
      materials.set(key, mat);
    }
    return materials.get(key);
  }
  function orient(x = 0, z = 0, angle = 0) {
    frame.position.set(x, 0, z);
    frame.rotation.set(0, angle, 0);
    frame.updateMatrix();
  }
  orient();
  function part(
    geometry,
    color,
    x,
    y,
    z,
    w,
    h,
    d,
    rx = 0,
    ry = 0,
    rz = 0,
    sheen = "paint",
  ) {
    const mat = material(color, sheen),
      key = geometry.uuid + mat.uuid;
    if (!batches.has(key)) batches.set(key, { geometry, mat, matrices: [] });
    stamp.position.set(x, y, z);
    stamp.scale.set(w, h, d);
    stamp.rotation.set(rx, ry, rz);
    stamp.updateMatrix();
    world.multiplyMatrices(frame.matrix, stamp.matrix);
    batches.get(key).matrices.push(world.clone());
  }
  const box = (x, y, z, w, h, d, color, sheen) =>
    part(cube, color, x, y, z, w, h, d, 0, 0, 0, sheen);
  const round = (x, y, z, r, h, color) => part(disk, color, x, y, z, r, h, r);
  function textPanel(text, x, y, z, w, h, options = {}) {
    const {
      ink = "#edf6fb",
      bg = null,
      sub = "",
      size = 74,
      weight = "600",
    } = options;
    const key = JSON.stringify([text, ink, bg, sub, size, weight]);
    if (!signs.has(key)) {
      const c = document.createElement("canvas");
      c.width = 512;
      c.height = 144;
      const g = c.getContext("2d");
      if (bg) {
        g.fillStyle = bg;
        g.fillRect(0, 0, 512, 144);
      }
      g.fillStyle = ink;
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.font =
        weight + " " + size + 'px "Microsoft YaHei","PingFang SC",sans-serif';
      g.fillText(text, 256, sub ? 53 : 74, 484);
      if (sub) {
        g.font = '500 29px "Microsoft YaHei",sans-serif';
        g.fillText(sub, 256, 109, 480);
      }
      const tex = new T.CanvasTexture(c);
      tex.colorSpace = T.SRGBColorSpace;
      const mat = new T.MeshBasicMaterial({
        map: tex,
        transparent: !bg,
        depthWrite: !!bg,
      });
      signs.set(key, mat);
    }
    const mesh = new T.Mesh(new T.PlaneGeometry(w, h), signs.get(key));
    stamp.scale.set(1, 1, 1);
    stamp.rotation.set(0, 0, 0);
    stamp.position.set(x, y, z);
    stamp.updateMatrix();
    mesh.matrix.multiplyMatrices(frame.matrix, stamp.matrix);
    mesh.matrixAutoUpdate = false;
    scene.add(mesh);
  }
  const white = "#e4dfd2",
    wall = "#e8e4d9",
    dark = "#353f42",
    metal = "#9ca4a2";
  const wood = "#bc9a71",
    trim = "#bcbab0",
    blue = "#186694";
  // Light stone tile with grout, black-and-white slats and suspended ceiling discs.
  const marble = document.createElement("canvas");
  marble.width = 850;
  marble.height = 1050;
  const floorPaint = marble.getContext("2d");
  let seed = 1948;
  const rand = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const px = (x) => (x + 8.8) * 50,
    pz = (z) => (z + 9.6) * 50;
  floorPaint.fillStyle = "#bcb6a8";
  floorPaint.fillRect(0, 0, 850, 1050);
  for (let i = 0; i < 18; i++)
    for (let j = 0; j < 23; j++) {
      const shade = 213 + Math.floor(rand() * 8);
      floorPaint.fillStyle =
        "rgb(" + shade + "," + (shade - 3) + "," + (shade - 13) + ")";
      floorPaint.fillRect(i * 47.5 + 0.38, j * 46.2 + 0.38, 46.75, 45.45);
    }
  for (let i = 0; i < 19000; i++) {
    floorPaint.fillStyle =
      i % 2 ? "rgba(97,93,79,.08)" : "rgba(255,255,250,.20)";
    floorPaint.fillRect(rand() * 850, rand() * 1050, rand() * 2.0 + 0.3, 0.7);
  }
  function shadeFloor(x, z, rx, rz, alpha = 0.3) {
    floorPaint.save();
    floorPaint.translate(px(x), pz(z));
    floorPaint.scale(rx * 50, rz * 50);
    const shade = floorPaint.createRadialGradient(0, 0, 0.28, 0, 0, 1);
    shade.addColorStop(0, "rgba(88,78,62," + alpha + ")");
    shade.addColorStop(1, "rgba(88,78,62,0)");
    floorPaint.fillStyle = shade;
    floorPaint.fillRect(-1, -1, 2, 2);
    floorPaint.restore();
  }
  for (const s of [
    [-2.5, -7.25, 5.9, 0.96],
    [5.8, -3.53, 1.04, 5.9],
    [3.26, 2.65, 2.65, 0.89],
    [0.63, 2.2, 0.67, 0.56],
    [-7.57, 3.26, 0.74, 0.64],
    [-0.75, -2.69, 0.81, 0.87],
    [0.38, -3.94, 0.73, 0.87],
    [-4.14, 0.32, 2.29, 0.97],
    [-3.72, -4.88, 2.27, 0.88],
    [-4, -1.95, 0.62, 0.62],
  ])
    shadeFloor(...s);
  for (let i = 0; i < 5; i++) shadeFloor(6.77, 4.12 + i * 1.04, 0.66, 0.62);
  for (let i = 0; i < 6; i++)
    shadeFloor(-2.51 + (i - 2.5) * 1.43, -6.3, 0.49, 0.52, 0.22);
  const floorTex = new T.CanvasTexture(marble);
  floorTex.colorSpace = T.SRGBColorSpace;
  floorTex.anisotropy = 4;
  const floor = new T.Mesh(
    new T.PlaneGeometry(17, 21),
    new T.MeshStandardMaterial({ map: floorTex, roughness: 0.46 }),
  );
  floor.position.set(-0.3, -0.003, 0.9);
  floor.rotation.x = -Math.PI / 2;
  scene.add(floor);
  box(-0.3, 3.51, 0.9, 17.0, 0.18, 21.0, "#494c4b");
  for (let i = 0; i < 61; i++)
    box(-8.52 + i * 0.272, 3.385, 0.9, 0.145, 0.13, 20.95, "#d4cfc2");
  for (const z of [-8.1, -4.5, -0.9, 3.0, 6.6, 10.1])
    box(-0.3, 3.35, z, 17, 0.13, 0.28, white);
  for (const x of [-6.1, -2.0, 2.1, 6.1])
    for (const z of [-7.4, -3.6, 0.2, 4.0, 7.8]) {
      round(x, 3.28, z, 0.096, 0.03, "#f5eacb");
    }
  for (const [x, z, r] of [
    [-3.3, -3.5, 1.34],
    [-0.45, -1.35, 1.18],
    [-5.8, -0.2, 1.0],
  ]) {
    round(x, 3.23, z, r, 0.14, "#ccb28e");
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI * 0.5 + 0.42;
      part(
        disk,
        "#ffedca",
        x + Math.cos(a) * r * 0.65,
        3.145,
        z + Math.sin(a) * r * 0.65,
        0.075,
        0.021,
        0.075,
        0,
        0,
        0,
        "light",
      );
    }
  }
  // Side daylight and plaster walls. Door strip and front desk echo the guide's entrance photograph.
  box(-0.3, 1.69, -9.58, 17.0, 3.4, 0.19, wall);
  box(8.12, 1.69, 0.9, 0.21, 3.4, 21.0, wall);
  box(-8.71, 1.69, 0.9, 0.21, 3.4, 21.0, wall);
  box(-8.58, 0.09, 0.9, 0.07, 0.18, 20.92, trim);
  box(8.0, 0.09, 0.9, 0.07, 0.18, 20.92, trim);
  for (const z of [-6.5, -3.5, -0.5, 2.5, 5.5]) {
    box(-8.54, 1.93, z, 0.095, 1.91, 2.81, "#a6bbbf", "glass");
    box(-8.45, 1.94, z, 0.13, 0.055, 2.82, white);
    box(-8.44, 1.92, z, 0.1, 1.93, 0.045, white);
    box(-8.42, 0.94, z, 0.3, 0.1, 2.9, white);
  }
  box(3.22, 1.68, 1.27, 4.0, 3.37, 0.16, "#ebe6d9");
  textPanel("北京航空航天大学", 3.25, 2.28, 1.371, 3.5, 0.51, {
    ink: "#2472a3",
    size: 85,
  });
  box(3.26, 0.5, 2.66, 3.66, 0.97, 0.77, "#e9e5d9");
  box(3.26, 0.995, 2.66, 3.73, 0.09, 0.83, "#fcf7e9");
  box(3.26, 0.1, 2.68, 3.7, 0.115, 0.8, "#b0ada6");
  textPanel("学生服务大厅", 3.25, 0.56, 3.058, 2.09, 0.42, {
    ink: blue,
    sub: "STUDENT SERVICE HALL",
  });
  // Anonymous student volunteers establish eye level and the blue/white
  // service uniform visible at the reception desk. No portraits are sampled.
  function volunteer(x, z, a, seated = false) {
    orient(x, z, a);
    const low = seated ? 0.34 : 0;
    part(sphere, "#294a78", 0, 1.23 - low, 0, 0.205, 0.316, 0.12);
    part(sphere, "#e6c9b1", 0, 1.64 - low, 0.005, 0.117, 0.149, 0.113);
    part(sphere, "#413d36", 0, 1.717 - low, -0.015, 0.119, 0.092, 0.111, -0.14);
    for (const s of [-1, 1]) {
      part(
        sphere,
        "#e8e4d8",
        s * 0.189,
        1.34 - low,
        0.024,
        0.071,
        0.145,
        0.066,
        0,
        0,
        s * 0.18,
      );
      part(
        sphere,
        "#d4b29a",
        s * 0.197,
        1.166 - low,
        0.069,
        0.048,
        0.133,
        0.048,
        -0.39,
      );
      part(
        sphere,
        "#263c4c",
        s * 0.084,
        0.61 - low * 0.28,
        0,
        0.091,
        0.43 - low * 0.45,
        0.1,
      );
    }
    box(-0.085, 1.31 - low, 0.109, 0.059, 0.04, 0.012, "#f1e7c7");
    orient();
  }
  volunteer(2.71, 1.91, 0.12);
  volunteer(3.77, 1.92, -0.19);

  function counterBank(x, z, a, first, step) {
    orient(x, z, a);
    const lane = 1.43,
      run = 6 * lane;
    box(0, 0.53, 0, run, 0.99, 0.78, wood);
    box(0, 1.06, 0, run + 0.1, 0.115, 0.94, "#eee9dd");
    box(0, 0.14, 0.406, run, 0.1, 0.065, "#858b85", "steel");
    box(0, 0.85, 0.41, run, 0.035, 0.033, "#ead5ad", "light");
    box(0, 3.03, -0.37, run + 0.23, 0.49, 0.76, "#c6ac87");
    for (let i = 0; i < 6; i++) {
      const p = (i - 2.5) * lane,
        num = first + i * step,
        id = String(num).padStart(2, "0");
      const service =
        num === 1
          ? "学籍服务"
          : num <= 3
            ? "就业服务"
            : num === 4
              ? "公寓服务"
              : num <= 6
                ? "校园卡服务"
                : num <= 8
                  ? "综合服务"
                  : "服务窗口";
      box(p, 3.02, 0.044, 0.92, 0.385, 0.075, "#28343c");
      box(p - 0.255, 3.02, 0.088, 0.34, 0.323, 0.03, "#167da1", "light");
      textPanel(id, p - 0.255, 3.025, 0.107, 0.3, 0.25, { size: 91 });
      textPanel(service, p + 0.17, 3.025, 0.097, 0.47, 0.23, {
        bg: "#e0eff0",
        ink: "#3a6379",
        size: 72,
      });
      // Angled desk monitors, pen trays, papers and one grey task chair per window.
      box(p - 0.18, 1.29, -0.2, 0.045, 0.34, 0.055, dark);
      box(p - 0.18, 1.12, -0.2, 0.39, 0.035, 0.22, dark);
      part(cube, "#40474a", p - 0.18, 1.5, -0.21, 0.55, 0.34, 0.055, -0.11);
      box(p + 0.3, 1.142, 0.25, 0.29, 0.028, 0.19, "#f6f1df");
      box(p + 0.48, 1.19, 0.22, 0.1, 0.13, 0.09, "#58819a");
      box(p + 0.11, 0.55, -0.94, 0.57, 0.105, 0.53, "#737b7a");
      box(p + 0.11, 0.83, -1.16, 0.55, 0.58, 0.087, "#838b87");
      round(p + 0.11, 0.28, -0.94, 0.04, 0.48, metal);
      for (const k of [-0.19, 0.19])
        box(p + 0.11 + k, 0.075, -0.94, 0.045, 0.055, 0.38, dark);
      // Grey swivel chairs on the visitor side are visible in the window-bank photograph.
      if (i % 2 === 0) {
        const z = 1.07;
        part(sphere, "#b6b9b2", p, 0.48, z, 0.33, 0.093, 0.29);
        part(sphere, "#afb5ae", p, 0.78, z + 0.21, 0.31, 0.32, 0.067, -0.12);
        box(p, 0.7, z + 0.274, 0.048, 0.36, 0.045, metal, "steel");
        round(p, 0.26, z, 0.036, 0.39, metal);
        for (let j = 0; j < 5; j++) {
          const angle = j * Math.PI * 0.4;
          part(
            cube,
            "#747e7b",
            p + 0.115 * Math.sin(angle),
            0.087,
            z + 0.115 * Math.cos(angle),
            0.038,
            0.041,
            0.27,
            0,
            angle,
          );
          part(
            sphere,
            "#56615e",
            p + 0.239 * Math.sin(angle),
            0.057,
            z + 0.239 * Math.cos(angle),
            0.064,
            0.052,
            0.044,
          );
        }
      }
    }
  }
  counterBank(-2.51, -7.25, 0, 12, -1);
  counterBank(5.79, -3.53, -Math.PI / 2, 6, -1);
  volunteer(-4.4, -8.13, 0, true);
  volunteer(-0.2, -8.14, -0.15, true);

  // The low open cubbies and glazed white cabinets are visible in the campus photographs.
  orient();
  box(-3.85, 1.36, -9.36, 5.95, 2.54, 0.32, "#a6aaa0");
  for (let i = 0; i < 6; i++)
    box(-6.71 + i * 1.15, 1.4, -9.13, 0.053, 2.42, 0.45, white);
  for (let i = 0; i < 4; i++)
    box(-3.86, 0.33 + i * 0.68, -9.12, 5.8, 0.052, 0.49, white);
  for (let i = 0; i < 32; i++) {
    const row = i % 3,
      col = Math.floor(i / 3);
    box(
      -6.41 + col * 0.42,
      0.52 + row * 0.68,
      -9.12,
      0.083,
      0.34,
      0.23,
      ["#7ba7b6", "#c6b98b", "#a3a6a1", "#718c8e"][i % 4],
    );
  }
  for (let i = 0; i < 3; i++) {
    const x = 0.12 + i * 0.86;
    box(x, 1.21, -9.27, 0.82, 2.29, 0.45, "#e9e6dc");
    box(x, 1.61, -9.025, 0.66, 1.13, 0.039, "#a8b7b4", "glass");
    box(x, 1.61, -8.997, 0.045, 1.12, 0.034, white);
    box(x, 0.65, -9.023, 0.025, 0.78, 0.033, trim);
  }

  // A pair of low, curved lounge sofas with individual cushioned seats.
  function arcSofa(cx, cz, a0, a1, r) {
    const steps = 18,
      span = a1 - a0;
    for (let i = 0; i < steps; i++) {
      const a = a0 + ((i + 0.5) * span) / steps;
      const x = cx + r * Math.sin(a),
        z = cz + r * Math.cos(a),
        w = (((r + 0.37) * span) / steps) * 1.07;
      orient(x, z, a);
      box(0, 0.2, 0, w, 0.34, 0.73, "#bd9976");
      box(0, 0.43, -0.04, w, 0.19, 0.66, "#e1d7bc");
      box(0, 0.66, 0.27, w, 0.53, 0.17, "#e6dcc4");
      box(0, 0.41, 0.365, w, 0.64, 0.1, "#ba9870");
    }
    orient();
  }
  arcSofa(-4.14, -0.75, -1.3, 1.3, 1.97);
  arcSofa(-3.72, -3.42, 2.0, 4.42, 1.91);
  function smallTable(x, z) {
    round(x, 0.53, z, 0.49, 0.075, "#e3e0cd");
    round(x, 0.28, z, 0.053, 0.47, metal);
    round(x, 0.062, z, 0.27, 0.065, metal);
  }
  function lounge(x, z, a) {
    orient(x, z, a);
    box(0, 0.45, 0, 0.81, 0.2, 0.75, "#c98a42");
    box(0, 0.72, -0.325, 0.83, 0.58, 0.15, "#d19148");
    for (const s of [-1, 1]) {
      box(s * 0.36, 0.63, 0.03, 0.12, 0.34, 0.65, "#d09550");
      for (const zz of [-0.22, 0.23])
        box(s * 0.32, 0.19, zz, 0.045, 0.33, 0.045, "#5c5a54");
    }
    orient();
  }
  smallTable(-4.0, -1.95);
  smallTable(-0.6, -3.6);
  lounge(-0.75, -2.69, -0.18);
  lounge(0.38, -3.94, -1.77);

  function plant(x, z, s = 1) {
    part(disk, "#deddd1", x, 0.28 * s, z, 0.29 * s, 0.54 * s, 0.29 * s);
    for (let i = 0; i < 23; i++) {
      const a = i * 2.4,
        r = (0.1 + (i % 4) * 0.065) * s;
      part(
        leaf,
        ["#3d6649", "#53815b", "#729357"][i % 3],
        x + Math.cos(a) * r,
        (0.78 + (i % 4) * 0.095) * s,
        z + Math.sin(a) * r,
        0.077 * s,
        (0.33 + (i % 3) * 0.05) * s,
        0.034 * s,
        0.76 * Math.sin(a),
        a,
        0.67 * Math.cos(a),
      );
    }
  }
  plant(-7.57, 3.26, 1.47);
  plant(-1.31, -0.68, 0.76);
  plant(2.59, -8.65, 1.33);
  plant(6.78, 2.72, 1.12);

  // Glass entrance, with a central opening and the university-blue safety band.
  // A clear opening preserves the view photographed from the public corridor.
  const entryZ = 5.62;
  for (const x of [-7.53, -5.9, 0.73, 2.47]) {
    box(x, 1.44, entryZ, 0.068, 2.9, 0.092, "#606b6b", "steel");
  }
  for (const [x, w] of [
    [-6.7, 1.58],
    [1.61, 1.66],
  ]) {
    box(x, 1.43, entryZ, w, 2.7, 0.026, "#719a9d", "doorGlass");
    box(x, 1.02, entryZ, w, 0.14, 0.034, blue);
    box(x, 2.83, entryZ, w, 0.07, 0.075, metal);
    box(x, 0.11, entryZ, w, 0.065, 0.06, metal);
    textPanel("北京航空航天大学", x, 1.02, entryZ + 0.028, w * 0.81, 0.096, {
      size: 78,
    });
  }
  box(-2.54, 2.94, entryZ, 10.13, 0.11, 0.16, "#64716e", "steel");
  box(-7.96, 1.49, entryZ, 0.77, 2.92, 0.21, white);
  for (let i = 0; i < 6; i++)
    textPanel(
      "学生服务大厅"[i],
      -7.95,
      2.23 - i * 0.235,
      entryZ + 0.116,
      0.32,
      0.24,
      { ink: blue, size: 92 },
    );
  for (const s of [-1, 1]) {
    const x = s < 0 ? -5.9 : 0.73;
    orient(x, entryZ, -s * 0.93);
    box(s * 0.52, 1.4, 0, 1.03, 2.68, 0.021, "#84aaac", "doorGlass");
    box(s * 0.52, 1.02, 0, 1.03, 0.13, 0.04, blue);
    box(s * 0.99, 1.41, 0, 0.052, 2.79, 0.065, metal, "steel");
    box(s * 0.52, 2.78, 0, 1.04, 0.045, 0.065, metal, "steel");
    box(s * 0.87, 1.45, 0.06, 0.036, 1.04, 0.045, "#596562", "steel");
  }
  orient();

  function kiosk(x, z, a, label, number, accent) {
    orient(x, z, a);
    box(0, 0.072, 0, 0.74, 0.13, 0.65, "#787c74");
    box(0, 0.49, 0, 0.69, 0.74, 0.55, "#d4d9d2");
    box(0, 0.32, 0.284, 0.67, 0.115, 0.032, accent);
    box(0, 1.21, -0.09, 0.67, 0.8, 0.36, "#dedfd6");
    part(cube, "#3c4b50", 0, 1.3, 0.111, 0.53, 0.35, 0.046, -0.13);
    textPanel(number || "自助服务", 0, 1.311, 0.165, 0.46, 0.26, {
      ink: "#eaf7fc",
      bg: accent,
      sub: number ? "自助服务" : "点击选择",
    });
    box(0, 0.85, 0.17, 0.56, 0.074, 0.29, white);
    box(0.08, 0.69, 0.291, 0.33, 0.045, 0.012, "#38464a");
    box(0, 1.66, -0.08, 0.69, 0.17, 0.34, "#e6e8dc");
    textPanel(label, 0, 1.66, 0.105, 0.64, 0.13, { ink: blue, size: 84 });
  }
  const accents = ["#526ba8", "#477d99", "#797349", "#976e47", "#53847f"];
  machineNames.forEach((name, i) =>
    kiosk(
      6.77,
      4.12 + i * 1.04,
      -Math.PI / 2,
      name,
      String(i + 1).padStart(2, "0"),
      accents[i],
    ),
  );
  kiosk(0.63, 2.2, 0, "取号机", "", "#236e9f");
  orient(0.43, 0.49, 0.22);
  box(0, 0.9, 0, 0.48, 1.68, 0.105, "#89989b");
  box(0, 0.9, 0.06, 0.421, 1.37, 0.023, "#304451");
  textPanel("信息屏", 0, 1.2, 0.083, 0.37, 0.24, { bg: "#306c87", size: 80 });
  for (let i = 0; i < 5; i++)
    box(0, 1.01 - i * 0.13, 0.082, 0.26, 0.025, 0.013, "#89a7b4");
  orient();
  for (const { geometry, mat, matrices } of batches.values()) {
    const mesh = new T.InstancedMesh(geometry, mat, matrices.length);
    matrices.forEach((m, i) => mesh.setMatrixAt(i, m));
    mesh.computeBoundingSphere();
    scene.add(mesh);
  }
}

const css = `
.student-hall{display:grid;gap:12px;min-width:0;color:#203e39;font-family:inherit}
.student-hall .sh-views{display:flex;gap:6px;overflow:auto;padding:3px 2px 5px;scroll-snap-type:x proximity}
.student-hall .sh-views button{flex:0 0 auto;scroll-snap-align:center;min-height:38px;min-width:68px;border:1px solid #a7b6ae;border-radius:6px;background:#fafbf7;color:#2e4b42;font-family:inherit;font-size:14px;font-weight:600;line-height:1.3;padding:7px 12px;cursor:pointer;touch-action:manipulation}
.student-hall .sh-views button[aria-pressed=true]{background:#34584a;color:white;border-color:#34584a}
.student-hall .sh-views button:focus-visible,.student-hall canvas:focus-visible{outline:3px solid #c87732;outline-offset:2px}
.student-hall .sh-screen{position:relative;min-width:0;width:100%;height:clamp(270px,45vh,460px);overflow:hidden;background:#e9e2d4;border:1px solid #a5ada0;border-radius:8px}
.student-hall canvas{width:100%;height:100%;display:block;touch-action:none;cursor:grab}
.student-hall canvas:active{cursor:grabbing}
.student-hall .sh-caption{margin:0;line-height:1.55;font-size:15px}
.student-hall .sh-guide{margin:0;display:flex;flex-wrap:wrap;justify-content:space-between;gap:6px;font-size:13px;color:#59665d}
.student-hall .sh-guide a{color:#315f50;text-underline-offset:3px}
.student-hall .sh-flat{display:grid;align-content:center;justify-items:center;height:100%;gap:12px;padding:14px;box-sizing:border-box}
.student-hall .sh-flat svg{max-width:100%;height:78%}
@media(max-width:600px){.student-hall{gap:8px}.student-hall .sh-screen{height:clamp(240px,41dvh,370px)}.student-hall .sh-views button{min-height:41px;padding:6px 10px;min-width:64px}}
`;

// Lightweight orientation map for devices with WebGL disabled. The same
// viewpoint buttons still surface the verified window and machine information.
function flatPlan(screen) {
  screen.innerHTML =
    '<div class="sh-flat"><svg viewBox="0 0 600 260" role="img" aria-label="大厅位置示意。两排窗口围合等候区，入口一侧是前台和自助服务区。" xmlns="http://www.w3.org/2000/svg"><path d="M20 18h350v66h205v155H338v-33H20Z" fill="#eee9d9" stroke="#8d968b" stroke-width="4"/><g fill="#71988c"><rect x="46" y="33" width="250" height="31" rx="3"/><rect x="309" y="73" width="29" height="110" rx="3"/></g><rect x="80" y="88" width="158" height="74" rx="21" fill="#e4b978"/><rect x="383" y="173" width="80" height="31" rx="3" fill="#d9c1a2"/><rect x="393" y="101" width="152" height="36" rx="4" fill="#96a6bb"/><g font-family="sans-serif" font-size="15" fill="#243b34" text-anchor="middle"><text x="171" y="54">07–12 窗口</text><text x="323" y="122" transform="rotate(-90 323 122)">01–06 窗口</text><text x="160" y="131">等候区</text><text x="468" y="124">自助服务区</text><text x="422" y="195">前台</text><text x="507" y="222">入口</text></g></svg></div>';
}

export function mountServiceHall(container) {
  const root = document.createElement("section");
  root.className = "student-hall";
  root.setAttribute("aria-label", "知行北楼一层学生服务大厅");
  root.innerHTML =
    '<style></style><div class="sh-views" role="group" aria-label="选择观察位置"></div><div class="sh-screen"></div><p class="sh-caption" aria-live="polite"></p><p class="sh-guide"><span></span><a target="_blank" rel="noopener">校方大厅指南</a></p>';
  root.querySelector("style").textContent = css;
  root.querySelector("a").href = source;
  container.appendChild(root);
  const stage = root.querySelector(".sh-screen"),
    bar = root.querySelector(".sh-views");
  const info = root.querySelector(".sh-caption"),
    help = root.querySelector(".sh-guide span");
  const controller = new AbortController(),
    options = { signal: controller.signal };
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(67, 1, 0.065, 62);
  let renderer,
    resizeObserver,
    raf = 0,
    disposed = false,
    yaw = 0,
    pitch = 0;
  const pointers = new Map();
  let pinchDistance = 0;
  const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
  function render() {
    if (!renderer || disposed || raf) return;
    raf = requestAnimationFrame(() => {
      raf = 0;
      if (disposed) return;
      camera.rotation.set(pitch, yaw, 0, "YXZ");
      renderer.render(scene, camera);
    });
  }
  function size() {
    if (!renderer || disposed) return;
    const w = stage.clientWidth,
      h = stage.clientHeight;
    if (w < 2 || h < 2) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    render();
  }
  const views = stations.map((view, i) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.textContent = view.name;
    btn.addEventListener("click", () => select(i), options);
    bar.appendChild(btn);
    return btn;
  });
  function select(i) {
    const view = stations[i],
      dir = new T.Vector3()
        .fromArray(view.look)
        .sub(new T.Vector3().fromArray(view.eye))
        .normalize();
    camera.position.fromArray(view.eye);
    camera.fov = 67;
    camera.updateProjectionMatrix();
    yaw = Math.atan2(-dir.x, -dir.z);
    pitch = Math.asin(dir.y);
    pointers.clear();
    pinchDistance = 0;
    views.forEach((btn, j) =>
      btn.setAttribute("aria-pressed", String(i === j)),
    );
    info.textContent = view.caption;
    render();
  }
  function zoom(factor) {
    camera.fov = clamp(camera.fov * factor, 38, 87);
    camera.updateProjectionMatrix();
    render();
  }
  function bindCanvas(canvas) {
    canvas.tabIndex = 0;
    canvas.setAttribute(
      "aria-label",
      "学生服务大厅室内视图。拖动或用方向键环顾，双指缩放。",
    );
    canvas.addEventListener(
      "pointerdown",
      (e) => {
        if (e.button !== 0) return;
        canvas.setPointerCapture(e.pointerId);
        pointers.set(e.pointerId, [e.clientX, e.clientY]);
        if (pointers.size === 2) {
          const [a, b] = pointers.values();
          pinchDistance = Math.hypot(a[0] - b[0], a[1] - b[1]);
        }
      },
      options,
    );
    canvas.addEventListener(
      "pointermove",
      (e) => {
        const last = pointers.get(e.pointerId);
        if (!last) return;
        pointers.set(e.pointerId, [e.clientX, e.clientY]);
        if (pointers.size === 2) {
          const [a, b] = pointers.values(),
            distance = Math.hypot(a[0] - b[0], a[1] - b[1]);
          if (distance > 2 && pinchDistance > 2) zoom(pinchDistance / distance);
          pinchDistance = distance;
        } else if (pointers.size === 1) {
          yaw += (e.clientX - last[0]) * 0.0041;
          pitch = clamp(pitch + (e.clientY - last[1]) * 0.0038, -1.18, 1.18);
          render();
        }
      },
      options,
    );
    const release = (e) => {
      pointers.delete(e.pointerId);
      pinchDistance = 0;
    };
    for (const event of ["pointerup", "pointercancel", "lostpointercapture"])
      canvas.addEventListener(event, release, options);
    canvas.addEventListener(
      "wheel",
      (e) => {
        if (document.activeElement !== canvas) return;
        e.preventDefault();
        zoom(Math.exp(clamp(e.deltaY, -150, 150) * 0.0014));
      },
      { ...options, passive: false },
    );
    canvas.addEventListener(
      "keydown",
      (e) => {
        const d = 0.11;
        switch (e.key) {
          case "ArrowLeft":
            yaw += d;
            break;
          case "ArrowRight":
            yaw -= d;
            break;
          case "ArrowUp":
            pitch = clamp(pitch + d, -1.18, 1.18);
            break;
          case "ArrowDown":
            pitch = clamp(pitch - d, -1.18, 1.18);
            break;
          case "+":
          case "=":
            zoom(0.89);
            break;
          case "-":
            zoom(1.12);
            break;
          default:
            return;
        }
        e.preventDefault();
        e.stopPropagation();
        render();
      },
      options,
    );
  }
  try {
    renderer = new T.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: "low-power",
    });
  } catch {
    flatPlan(stage);
    help.textContent = "设备当前显示大厅平面示意";
  }
  if (renderer) {
    scene.background = new T.Color("#d3cec0");
    renderer.setPixelRatio(Math.min(1.7, window.devicePixelRatio || 1));
    renderer.outputColorSpace = T.SRGBColorSpace;
    scene.add(new T.HemisphereLight("#fffdf5", "#c3c2b7", 2.05));
    const sun = new T.DirectionalLight("#fff5e8", 1.43);
    sun.position.set(-7, 6, 7);
    scene.add(sun);
    const bounce = new T.DirectionalLight("#d2e8f2", 0.72);
    bounce.position.set(6, 3, -4);
    scene.add(bounce);
    furnish(scene);
    const canvas = renderer.domElement;
    stage.appendChild(canvas);
    bindCanvas(canvas);
    resizeObserver = new ResizeObserver(size);
    resizeObserver.observe(stage);
    help.textContent = "拖动环顾 · 双指缩放 · 方向键转动";
    size();
  }
  select(0);

  return function dispose() {
    if (disposed) return;
    disposed = true;
    controller.abort();
    resizeObserver?.disconnect();
    if (raf) cancelAnimationFrame(raf);
    pointers.clear();
    const geometry = new Set(),
      materials = new Set(),
      textures = new Set();
    scene.traverse((node) => {
      if (node.geometry) geometry.add(node.geometry);
      if (node.material)
        for (const mat of Array.isArray(node.material)
          ? node.material
          : [node.material])
          materials.add(mat);
      if (node.isInstancedMesh) node.dispose();
    });
    for (const mat of materials) {
      if (mat.map) textures.add(mat.map);
      mat.dispose();
    }
    for (const tex of textures) tex.dispose();
    for (const geo of geometry) geo.dispose();
    scene.clear();
    renderer?.dispose();
    renderer?.forceContextLoss();
    root.remove();
  };
}

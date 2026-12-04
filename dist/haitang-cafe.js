import * as T from "./vendor/three.module.min.js";

// Arts Garden, west facade. OSM way 727034429, door node 12674474207.
// Local X follows its west wall south, and local +Z points into the garden.
// Current occupant: https://www.buaa.edu.cn/info/1065/1758.htm
// Architecture, furniture and garden: https://news.buaa.edu.cn/info/1002/18854.htm
// Spring photographs: https://news.buaa.edu.cn/info/1007/48131.htm
const PI = Math.PI;
const charcoal = "#424446",
  plaster = "#dcdfd9",
  cement = "#adb3ae";
const walnut = "#874940",
  wood = "#a27851",
  metal = "#62645c";
const face = '"Microsoft YaHei","Noto Sans CJK SC",sans-serif';

function illustration(w, h, paint) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  paint(canvas.getContext("2d"), w, h);
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

// The steel window grilles consist of interlocking rectangular key patterns.
// A cutout preserves the view through the glazing from outside.
function latticeTexture() {
  return illustration(192, 294, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.strokeStyle = "#c0c6bc";
    g.lineWidth = 5;
    g.strokeRect(3, 3, w - 6, h - 6);
    const cells = [
      [0, 0, 2, 2],
      [2, 0, 3, 1],
      [3, 1, 2, 2],
      [0, 2, 1, 3],
      [1, 2, 2, 1],
      [1, 3, 2, 2],
      [3, 3, 1, 2],
      [4, 3, 1, 3],
      [0, 5, 2, 1],
      [2, 5, 2, 2],
      [0, 6, 1, 2],
      [1, 6, 1, 1],
      [1, 7, 2, 1],
      [3, 7, 2, 1],
      [4, 6, 1, 1],
    ];
    cells.forEach(([x, y, a, b]) =>
      g.strokeRect(4 + x * 36.8, 4 + y * 35.7, a * 36.8, b * 35.7),
    );
  });
}

function basicLabel(width, height, paint) {
  return new T.MeshBasicMaterial({
    map: illustration(width, height, paint),
    transparent: true,
    depthWrite: false,
  });
}

export function addHaitangCafe(scene) {
  const root = new T.Group();
  root.name = "艺文雅苑 · 海棠咖啡馆";
  root.position.set(797.7, 0, 448.5);
  root.rotation.y = -Math.atan2(30.9, 1.4);
  scene.add(root);
  const cube = new T.BoxGeometry(),
    cylinder = new T.CylinderGeometry(1, 1, 1, 14);
  const disk = new T.CylinderGeometry(1, 1, 1, 28);
  const ball = new T.SphereGeometry(1, 12, 8),
    tuft = new T.IcosahedronGeometry(1, 1);
  const parasolCloth = new T.ConeGeometry(1, 1, 8, 1, false, PI / 8);
  const cup = new T.CylinderGeometry(1, 0.75, 1, 12);
  const matte = new T.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.84,
  });
  const satin = new T.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.48,
    metalness: 0.13,
  });
  const glass = new T.MeshStandardMaterial({
    color: "#b6d5ce",
    transparent: true,
    opacity: 0.14,
    depthWrite: false,
    side: T.DoubleSide,
  });
  const light = new T.MeshBasicMaterial({ color: 0xffffff });
  const transforms = new Map(),
    dummy = new T.Object3D(),
    up = new T.Vector3(0, 1, 0);
  function place(
    shape,
    tint,
    x,
    y,
    z,
    w,
    h,
    d,
    rot = [0, 0, 0],
    surface = matte,
  ) {
    const key = shape.id + "/" + surface.id;
    if (!transforms.has(key))
      transforms.set(key, { shape, surface, objects: [] });
    dummy.position.set(x, y, z);
    dummy.scale.set(w, h, d);
    dummy.rotation.set(...rot);
    dummy.updateMatrix();
    transforms.get(key).objects.push([dummy.matrix.clone(), new T.Color(tint)]);
  }
  function box(x, y, z, w, h, d, tint, surface = matte) {
    place(cube, tint, x, y, z, w, h, d, [0, 0, 0], surface);
  }
  function pole(a, b, r, tint, surface = matte) {
    const va = new T.Vector3(...a),
      vb = new T.Vector3(...b);
    const d = vb.sub(va),
      len = d.length();
    const rot = new T.Euler().setFromQuaternion(
      new T.Quaternion().setFromUnitVectors(up, d.normalize()),
    );
    place(
      cylinder,
      tint,
      (a[0] + b[0]) / 2,
      (a[1] + b[1]) / 2,
      (a[2] + b[2]) / 2,
      r,
      len,
      r,
      [rot.x, rot.y, rot.z],
      surface,
    );
  }
  function placard(x, y, z, w, h, m) {
    const obj = new T.Mesh(new T.PlaneGeometry(w, h), m);
    obj.position.set(x, y, z);
    root.add(obj);
  }
  const length = 30.9,
    depth = 9.25;
  box(length / 2, 0.18, -depth / 2, length, 0.36, depth, "#aeada3");
  box(length / 2, 3.49, -depth / 2, length, 0.22, depth, "#b8b7ac");
  box(length / 2, 6.98, -depth / 2, length, 0.24, depth, cement);
  box(
    length / 2,
    7.14,
    -depth / 2,
    length + 0.32,
    0.15,
    depth + 0.32,
    "#5f645e",
  );
  box(
    length / 2,
    7.23,
    -depth / 2,
    length - 0.22,
    0.045,
    depth - 0.2,
    "#9a9e95",
  );
  box(0.075, 3.53, -depth / 2, 0.15, 6.76, depth, plaster);
  box(length - 0.075, 3.53, -depth / 2, 0.15, 6.76, depth, plaster);
  // Solid walls between the window/door openings, including the rear facade.
  // The local offset of 4.80 m is interpolated from the surveyed OSM door.
  const bays = [1.66, 4.8, 8.2, 11.48, 14.77, 18.05, 21.34, 24.62, 27.91];
  const grille = new T.MeshStandardMaterial({
    map: latticeTexture(),
    alphaTest: 0.4,
    side: T.DoubleSide,
    roughness: 0.72,
  });
  const paneGeo = new T.PlaneGeometry(1, 1);
  for (const front of [true, false]) {
    const z = front ? 0 : -depth,
      sgn = front ? 1 : -1;
    for (let floor = 0; floor < 2; floor++) {
      const base = floor === 0 ? 0.34 : 3.58;
      const top = floor === 0 ? 3.38 : 6.86;
      let start = 0;
      for (const [i, x] of bays.entries()) {
        const door = front && floor === 0 && (i === 1 || i === 7);
        const apron = door ? base : base + 0.73;
        const head = door ? base + 2.53 : base + 2.52;
        const w = door ? 1.61 : 1.42;
        const edge = x - w / 2,
          next = x + w / 2;
        box(
          (start + edge) / 2,
          (top + base) / 2,
          z - sgn * 0.12,
          edge - start,
          top - base,
          0.24,
          plaster,
        );
        if (apron > base)
          box(
            x,
            (base + apron) / 2,
            z - sgn * 0.12,
            w,
            apron - base,
            0.24,
            plaster,
          );
        box(x, (top + head) / 2, z - sgn * 0.12, w, top - head, 0.24, plaster);
        const height = head - apron;
        for (const X of [edge, next])
          box(
            X,
            (apron + head) / 2,
            z - sgn * 0.064,
            0.052,
            height,
            0.095,
            charcoal,
            satin,
          );
        for (const y of [apron, head])
          box(x, y, z - sgn * 0.064, w, 0.055, 0.095, charcoal, satin);
        box(
          x,
          (apron + head) / 2,
          z - sgn * 0.107,
          w - 0.085,
          height - 0.08,
          0.023,
          "#ffffff",
          glass,
        );
        if (floor === 1) {
          box(
            x,
            (apron + head) / 2,
            z - sgn * 0.2,
            w - 0.09,
            height - 0.085,
            0.024,
            i % 3 === 1 ? "#798681" : "#637474",
          );
          if (i % 3 === 0)
            box(
              x + w * 0.34,
              head - 0.53,
              z - sgn * 0.18,
              0.33,
              1.01,
              0.012,
              "#cbd1c7",
            );
        }
        if (door) {
          box(x, head - 0.39, z - sgn * 0.05, w, 0.053, 0.07, charcoal, satin);
          box(
            x,
            (apron + head - 0.39) / 2,
            z - sgn * 0.046,
            0.034,
            height - 0.41,
            0.064,
            charcoal,
            satin,
          );
          for (const X of [x - 0.091, x + 0.091])
            pole(
              [X, apron + 0.8, z + 0.06],
              [X, apron + 1.33, z + 0.06],
              0.018,
              "#aaa89a",
              satin,
            );
        } else {
          const divider = edge + w * 0.72;
          box(
            divider,
            (apron + head) / 2,
            z - sgn * 0.045,
            0.045,
            height,
            0.062,
            charcoal,
            satin,
          );
          const grilleWidth = w * 0.7;
          place(
            paneGeo,
            "#ffffff",
            edge + grilleWidth / 2 + 0.02,
            (apron + head) / 2,
            z + sgn * 0.004,
            grilleWidth,
            height - 0.056,
            1,
            [0, front ? 0 : PI, 0],
            grille,
          );
          box(
            (divider + next) / 2,
            head - 0.4,
            z - sgn * 0.042,
            next - divider,
            0.025,
            0.055,
            charcoal,
            satin,
          );
          box(x, apron - 0.037, z - sgn * 0.015, w + 0.12, 0.07, 0.33, cement);
        }
        start = next;
      }
      box(
        (start + length) / 2,
        (base + top) / 2,
        z - sgn * 0.12,
        length - start,
        top - base,
        0.24,
        plaster,
      );
    }
    for (const x of [0.09, 3.15, 9.82, 16.38, 22.96, 29.52])
      box(x, 3.52, z + sgn * 0.033, 0.17, 6.92, 0.14, charcoal, satin);
    box(length / 2, 3.48, z - 0.08 * sgn, length, 0.28, 0.25, plaster);
  }
  // Reddish vertical timber screen on the south end, with open slots through
  // which the existing upper-floor window remains visible.
  const screenStart = 25.35;
  for (let i = 0; i < 38; i++)
    box(
      screenStart + i * 0.145,
      3.7,
      0.24,
      0.069,
      7.4,
      0.17,
      i % 3 === 0 ? "#98574a" : walnut,
    );
  for (let i = 0; i < 55; i++)
    box(
      length + 0.075,
      3.7,
      -i * 0.166,
      0.16,
      7.4,
      0.074,
      i % 3 === 0 ? "#965549" : walnut,
    );
  for (const y of [0.5, 2.67, 4.46, 6.68]) {
    box(28.09, y, 0.13, 5.65, 0.072, 0.06, "#61413a");
    box(length + 0.01, y, -4.55, 0.06, 0.072, 9.25, "#61413a");
  }
  const arts = basicLabel(120, 640, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.fillStyle = "#f1ede0";
    g.textAlign = "center";
    g.font = '56px "KaiTi","STKaiti",' + face;
    [..."艺文雅苑"].forEach((c, i) => g.fillText(c, w / 2, 107 + i * 132));
  });
  placard(29.78, 5.21, 0.344, 0.86, 3.77, arts);
  const canopyText = basicLabel(720, 84, (g, w, h) => {
    g.fillStyle = "#f7ece3";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.font = "500 42px " + face;
    g.fillText("库迪咖啡  COTTI COFFEE", w / 2, h / 2);
  });
  for (const x of [4.8, 24.62]) {
    const y = 2.96,
      z = 0.7;
    place(cube, "#a74f56", x, y, z, 2.91, 0.065, 1.55, [0.23, 0, 0]);
    box(x, 2.7, 1.45, 2.91, 0.22, 0.053, "#913f47");
    placard(x, 2.7, 1.481, 2.43, 0.215, canopyText);
    for (let i = 0; i < 3; i++) {
      const h = (3 - i) * 0.116;
      box(x, h / 2, 0.52 + i * 0.32, 3.05, h, 0.72, "#8b8880");
      box(x, h + 0.006, 0.85 + i * 0.32, 3.06, 0.014, 0.037, "#c5c4b9");
    }
    for (const X of [x - 1.06, x + 1.06]) {
      box(X, 1.87, 0.094, 0.068, 0.27, 0.12, charcoal);
      box(X, 1.9, 0.15, 0.051, 0.15, 0.055, "#e6dfcc", light);
    }
  }
  const plaque = basicLabel(296, 190, (g, w, h) => {
    g.fillStyle = "#896844";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#f5e2c2";
    g.textAlign = "center";
    g.font = "37px " + face;
    g.fillText("海棠店", w / 2, 90);
    g.font = "19px sans-serif";
    g.fillText("COTTI COFFEE", w / 2, 135);
  });
  placard(3.29, 1.37, 0.118, 0.87, 0.56, plaque);
  const chalk = basicLabel(154, 218, (g, w, h) => {
    g.fillStyle = "#34463d";
    g.fillRect(0, 0, w, h);
    g.textAlign = "center";
    g.fillStyle = "#f3eacf";
    g.font = "bold 26px Georgia";
    g.fillText("Coffee", 77, 45);
    g.font = "17px " + face;
    ["美式咖啡", "拿铁", "卡布奇诺"].forEach((s, i) =>
      g.fillText(s, 77, 98 + i * 31),
    );
  });
  box(6.15, 0.78, 0.72, 0.46, 0.79, 0.065, "#b09774");
  placard(6.15, 0.78, 0.755, 0.4, 0.71, chalk);
  // Interior inferred from the documented ground-floor reading rooms. The
  // coffee equipment is contemporary, while the white bookcases, dark slat
  // ceiling, art rail and mix of round and square tables follow the photographs.
  box(15.45, 3.33, -4.63, 30.6, 0.08, 8.94, "#41423b");
  for (let x = 0.28; x < 30.7; x += 0.29)
    box(x, 3.27, -4.63, 0.053, 0.075, 8.9, "#685b4a");
  for (let x = 1.4; x < 30; x += 2.15)
    for (const z of [-2.4, -5.86])
      place(disk, "#ffe6c3", x, 3.21, z, 0.061, 0.018, 0.061, [0, 0, 0], light);
  box(8.23, 1.66, -6.6, 0.18, 2.61, 4.36, plaster);
  box(19.6, 1.72, -6.8, 0.18, 2.75, 4.05, plaster);
  function chair(x, z, angle, reading = false) {
    const cos = Math.cos(angle),
      sin = Math.sin(angle);
    function seatBox(offsetX, y, offsetZ, w, h, d, tint) {
      place(
        cube,
        tint,
        x + offsetX * cos + offsetZ * sin,
        y,
        z + offsetZ * cos - offsetX * sin,
        w,
        h,
        d,
        [0, angle, 0],
      );
    }
    seatBox(0, 0.84, 0, 0.46, 0.075, 0.43, reading ? "#8b7868" : "#98784e");
    seatBox(0, 1.09, -0.196, 0.43, 0.37, 0.06, reading ? "#978575" : "#a18054");
    for (const ox of [-0.177, 0.177])
      for (const oz of [-0.153, 0.153])
        seatBox(ox, 0.56, oz, 0.041, 0.49, 0.041, "#544f40");
  }
  function indoorTable(x, z, round) {
    if (round) place(disk, "#c49c65", x, 1.09, z, 0.52, 0.076, 0.52);
    else box(x, 1.09, z, 1.24, 0.075, 0.79, "#dacdb4");
    place(cylinder, metal, x, 0.739, z, 0.064, 0.66, 0.064);
    place(disk, "#56564b", x, 0.406, z, 0.25, 0.041, 0.25);
    chair(x, z - 0.66, 0, !round);
    chair(x, z + 0.66, PI, !round);
    place(cup, "#f2e5cf", x + 0.15, 1.174, z, 0.047, 0.082, 0.047);
  }
  for (const x of [3.07, 6.4, 10.32, 13.95, 17.35, 20.78, 24.04, 27.78])
    indoorTable(x, -1.43, x < 8 || x > 22);
  for (const x of [11.48, 15.26, 17.83, 23.42, 26.55])
    indoorTable(x, -5.09, false);
  box(4.4, 0.9, -5.03, 5.75, 1.12, 0.98, "#aba18b");
  box(4.4, 1.49, -5.03, 5.82, 0.085, 1.02, "#e7d9bf");
  box(4.4, 0.59, -4.522, 5.55, 0.028, 0.025, "#ffdb9e", light);
  box(5.15, 1.7, -5.04, 0.81, 0.36, 0.39, "#b6b9ae", satin);
  box(5.15, 1.72, -4.835, 0.71, 0.23, 0.032, "#514f46", satin);
  for (let i = 0; i < 3; i++) {
    const x = 4.97 + i * 0.18;
    box(x, 1.685, -4.8, 0.077, 0.026, 0.13, "#d0cdc0", satin);
    place(cup, "#fbf1e4", x, 1.563, -4.72, 0.047, 0.074, 0.047);
  }
  for (let i = 0; i < 2; i++) {
    const x = 5.82 + i * 0.31;
    box(x, 1.66, -5.02, 0.22, 0.28, 0.26, "#575953", satin);
    place(cup, "#4b3e32", x, 1.92, -5.02, 0.093, 0.23, 0.093);
  }
  const books = [
    "#a6705c",
    "#cfb46d",
    "#738d87",
    "#b1af97",
    "#e1d9bc",
    "#a48ba0",
  ];
  box(14.0, 1.92, -8.72, 10.13, 2.65, 0.33, "#e2dfce");
  for (let s = 0; s < 4; s++) {
    const y = 0.96 + s * 0.57;
    box(14, y, -8.42, 10.14, 0.055, 0.47, "#f0eddf");
    for (let i = 0; i < 55; i++) {
      const x = 9.25 + i * 0.174,
        ySize = 0.24 + (i % 5) * 0.039;
      place(
        cube,
        books[(i + s) % books.length],
        x,
        y + 0.03 + ySize / 2,
        -8.42,
        0.081 + (i % 3) * 0.012,
        ySize,
        0.25,
        [0, 0, i % 8 === 0 ? 0.17 : 0],
      );
    }
  }
  for (let i = 0; i < 9; i++)
    box(8.96 + i * 1.27, 1.86, -8.46, 0.041, 2.47, 0.46, "#efead9");
  // Paved approach and the garden's three separate timber seating decks.
  const paving = illustration(256, 256, (g, w, h) => {
    g.fillStyle = "#787971";
    g.fillRect(0, 0, w, h);
    for (let y = 0; y < 8; y++)
      for (let x = -1; x < 5; x++) {
        const v = (Math.abs(x * 13 + y * 27) % 19) + 115;
        g.fillStyle = "rgb(" + v + "," + (v + 2) + "," + (v - 1) + ")";
        g.fillRect(x * 64 + (y % 2) * 32 + 1, y * 32 + 1, 62, 30);
      }
  });
  paving.wrapS = paving.wrapT = T.RepeatWrapping;
  paving.repeat.set(1.5, 8);
  const path = new T.Mesh(
    new T.PlaneGeometry(2.47, 22.8),
    new T.MeshStandardMaterial({ map: paving, roughness: 0.93 }),
  );
  path.position.set(4.8, 0.073, 13.05);
  path.rotation.x = -PI / 2;
  root.add(path);
  function deck(x, z, w, d) {
    box(x, 0.065, z, w, 0.12, d, "#947651");
    for (let i = 0; i < Math.ceil(w / 0.18); i++)
      box(x - w / 2 + i * 0.18 + 0.024, 0.132, z, 0.014, 0.007, d, "#765d40");
  }
  function wickerChair(x, z, angle) {
    const co = Math.cos(angle),
      si = Math.sin(angle);
    const point = (dx, y, dz) => [
      x + dx * co + dz * si,
      y,
      z + dz * co - dx * si,
    ];
    function wicker(dx, y, dz, w, h, d, tint) {
      const [X, Y, Z] = point(dx, y, dz);
      place(cube, tint, X, Y, Z, w, h, d, [0, angle, 0]);
    }
    wicker(0, 0.53, 0, 0.52, 0.083, 0.5, "#d5cfb5");
    wicker(0, 0.78, -0.218, 0.49, 0.43, 0.045, "#c3bba0");
    for (let i = 0; i < 10; i++)
      wicker(0, 0.57 + i * 0.041, -0.243, 0.49, 0.012, 0.013, "#dfd8c0");
    for (const side of [-1, 1]) {
      pole(
        point(side * 0.24, 0.72, -0.19),
        point(side * 0.24, 0.72, 0.22),
        0.019,
        metal,
        satin,
      );
      for (const dz of [-0.177, 0.177])
        pole(
          point(side * 0.205, 0.15, dz * 1.23),
          point(side * 0.192, 0.53, dz),
          0.018,
          metal,
          satin,
        );
    }
  }
  function outdoorTable(x, z, index) {
    place(disk, "#cfc9b1", x, 0.88, z, 0.51, 0.053, 0.51);
    place(cylinder, metal, x, 0.53, z, 0.052, 0.7, 0.052);
    for (let i = 0; i < 3; i++) {
      const a = (i * PI * 2) / 3 + index * 0.24;
      wickerChair(x + 0.86 * Math.sin(a), z + 0.86 * Math.cos(a), a + PI);
    }
    pole([x, 0.13, z], [x, 2.52, z], 0.033, "#735c49");
    place(
      parasolCloth,
      index % 2 ? "#963e49" : "#ac4b56",
      x,
      2.41,
      z,
      1.45,
      0.45,
      1.45,
    );
    place(parasolCloth, "#b65d60", x, 2.665, z, 0.4, 0.14, 0.4);
    for (let i = 0; i < 8; i++) {
      const a = (i / 4 + 0.125) * PI;
      pole(
        [x, 2.6, z],
        [x + 1.43 * Math.sin(a), 2.19, z + 1.43 * Math.cos(a)],
        0.014,
        "#94796b",
      );
    }
  }
  deck(1.7, 9.65, 3.14, 12.5);
  outdoorTable(1.74, 6.53, 0);
  outdoorTable(1.72, 13.04, 1);
  deck(13.85, 2.81, 7.93, 3.2);
  outdoorTable(11.74, 2.85, 1);
  outdoorTable(16.04, 2.85, 0);
  deck(27.36, 4.83, 4.17, 5.7);
  outdoorTable(27.3, 4.8, 1);
  // A multi-stem crabapple and the low wisteria pergola opposite the shop.
  let seed = 727034429;
  function random() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const leafMap = illustration(176, 176, (g, w, h) => {
    // Many small irregular leaf silhouettes, with transparent gaps at the
    // edge so the branch structure shows against the plaster.
    for (let i = 0; i < 580; i++) {
      const a = random() * 2 * PI,
        radius = Math.sqrt(random()),
        rx = 0.21 + 0.79 * radius;
      const X = w * 0.5 + Math.cos(a) * w * 0.43 * rx,
        Y = h * 0.5 + Math.sin(a) * h * 0.4 * rx;
      const value = 126 + Math.floor(random() * 105);
      g.fillStyle =
        "rgb(" +
        value +
        "," +
        Math.min(255, value + 11) +
        "," +
        Math.max(0, value - 18) +
        ")";
      g.beginPath();
      g.ellipse(
        X,
        Y,
        2 + random() * 4,
        1.3 + random() * 2.6,
        random() * PI,
        0,
        PI * 2,
      );
      g.fill();
    }
  });
  const leaves = new T.MeshStandardMaterial({
    map: leafMap,
    alphaTest: 0.43,
    side: T.DoubleSide,
    roughness: 0.94,
  });
  function crabapple(x, z, h, flowers) {
    const stems = [];
    for (let i = 0; i < 3; i++) {
      const a = i * 2.36 + 0.4,
        dist = 0.18 + random() * 0.27;
      const p = [
        x + dist * Math.cos(a),
        h * (0.31 + i * 0.06),
        z + dist * Math.sin(a),
      ];
      pole(
        [x + 0.12 * Math.cos(a), 0.06, z + 0.12 * Math.sin(a)],
        p,
        0.13 + i * 0.015,
        "#685e4d",
      );
      stems.push(p);
    }
    for (let b = 0; b < 13; b++) {
      const p = stems[b % 3];
      const a = b * 2.39996,
        rad = h * (0.17 + random() * 0.23);
      const branch = [
        p[0] + Math.cos(a) * rad,
        h * (0.67 + random() * 0.21),
        p[2] + Math.sin(a) * rad,
      ];
      pole(p, branch, 0.06 + (b % 3) * 0.02, "#685e4d");
      for (let j = 0; j < 3; j++) {
        const t = a + (j - 1) * 0.8;
        const tip = [
          branch[0] + 0.62 * Math.cos(t),
          branch[1] + 0.43 + random() * 0.41,
          branch[2] + 0.62 * Math.sin(t),
        ];
        pole(branch, tip, 0.027, "#726651");
        const s = 0.56 + random() * 0.34;
        const tint = ["#658449", "#81a657", "#82a25b", "#688d52"][b % 4];
        for (let layer = 0; layer < 3; layer++) {
          place(
            paneGeo,
            tint,
            ...tip,
            s * 2.55,
            s * 1.82,
            1,
            [
              0.1 + random() * 0.35,
              a + (layer * PI) / 3,
              -0.19 + random() * 0.38,
            ],
            leaves,
          );
        }
        if (flowers && j !== 1)
          for (let k = 0; k < 3; k++) {
            const phi = random() * 2 * PI;
            const cx = tip[0] + Math.cos(phi) * s * 0.75,
              cz = tip[2] + Math.sin(phi) * s * 0.7,
              cy = tip[1] + random() * 0.23;
            for (let n = 0; n < 4; n++)
              place(
                tuft,
                k === 1 ? "#b87379" : "#dba4a7",
                cx + (n % 2) * 0.054,
                cy + (n % 3) * 0.05,
                cz + (n % 3) * 0.021,
                0.033,
                0.033,
                0.033,
              );
          }
      }
    }
  }
  crabapple(8.1, 6.48, 5.67, true);
  crabapple(17.87, 11.62, 4.38, true);
  for (const x of [23.4, 27.3])
    for (const z of [12.5, 17.1]) box(x, 1.2, z, 0.15, 2.4, 0.15, "#866a4d");
  for (let i = 0; i < 12; i++) {
    const x = 22.93 + i * 0.43;
    box(x, 2.48, 14.8, 0.095, 0.14, 5.4, "#8b7957");
    for (let j = 0; j < 5; j++) {
      const z = 12.5 + j * 1.13;
      place(
        tuft,
        ["#759344", "#839d4e", "#80974e"][(i + j) % 3],
        x,
        2.58 + random() * 0.13,
        z,
        0.56,
        0.26 + random() * 0.18,
        0.73,
      );
    }
  }
  for (const batch of transforms.values()) {
    const mesh = new T.InstancedMesh(
      batch.shape,
      batch.surface,
      batch.objects.length,
    );
    batch.objects.forEach(([matrix, tint], i) => {
      mesh.setMatrixAt(i, matrix);
      mesh.setColorAt(i, tint);
    });
    mesh.receiveShadow = true;
    mesh.castShadow = batch.surface === matte || batch.surface === satin;
    root.add(mesh);
  }
  return root;
}

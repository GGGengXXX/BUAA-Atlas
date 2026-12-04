import * as T from "./vendor/three.module.min.js";
import { fixtures } from "./geography.js";

// Casts based on the individual objects, in campus metres. Clothing, pedestal
// form and inscriptions are taken from BUAA's photographs; the heads are
// sculptural approximations, not photogrammetric reconstructions.
// Feng: https://xcb.buaa.edu.cn/info/1032/1301.htm
// Yang: https://news.buaa.edu.cn/info/1004/59837.htm
// Qian: university library photograph in photos/library.jpg and the account at
// https://news.buaa.edu.cn/info/1009/50619.htm
// Beijing No. 2: https://news.buaa.edu.cn/info/1004/50013.htm and the designer's
// paired site photographs at https://www.yuanyebei.com/bbs/forum.php?mod=viewthread&tid=20898
const tau = Math.PI * 2;
const unitBox = new T.BoxGeometry(1, 1, 1);
const unitBall = new T.SphereGeometry(1, 18, 12);
const up = new T.Vector3(0, 1, 0);
const qi = "#665e49",
  feng = "#59636a",
  yang = "#756d60";

function meshGeometry(points, indices) {
  const geom = new T.BufferGeometry();
  geom.setAttribute("position", new T.Float32BufferAttribute(points.flat(), 3));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  return geom;
}
function meshGrid(around, levels, point) {
  const pts = [],
    triangles = [];
  for (let j = 0; j <= levels; j++)
    for (let i = 0; i < around; i++)
      pts.push(point((i / around) * tau, j / levels));
  for (let j = 0; j < levels; j++)
    for (let i = 0; i < around; i++) {
      const a = j * around + i,
        b = j * around + ((i + 1) % around);
      triangles.push(a, b, a + around, b, b + around, a + around);
    }
  return meshGeometry(pts, triangles);
}

// Bake per-object meshes into small local buffers. All surface pieces for a
// bust use one draw call, so eyebrows, collar folds and fingers stay affordable.
function sculpt(group, material) {
  const positions = [],
    normals = [],
    colors = [],
    idx = [];
  const obj = new T.Object3D(),
    v = new T.Vector3(),
    n = new T.Vector3(),
    nm = new T.Matrix3(),
    col = new T.Color();
  function add(
    geo,
    tint,
    at = [0, 0, 0],
    scale = [1, 1, 1],
    rotation = [0, 0, 0],
  ) {
    obj.position.fromArray(at);
    obj.scale.fromArray(scale);
    if (rotation.isQuaternion) obj.quaternion.copy(rotation);
    else obj.rotation.set(...rotation);
    obj.updateMatrix();
    nm.getNormalMatrix(obj.matrix);
    col.set(tint);
    const pos = geo.getAttribute("position"),
      norm = geo.getAttribute("normal"),
      offset = positions.length / 3;
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(obj.matrix);
      n.fromBufferAttribute(norm, i).applyMatrix3(nm).normalize();
      positions.push(v.x, v.y, v.z);
      normals.push(n.x, n.y, n.z);
      colors.push(col.r, col.g, col.b);
    }
    if (geo.index) for (const i of geo.index.array) idx.push(offset + i);
    else for (let i = 0; i < pos.count; i++) idx.push(offset + i);
  }
  function box(at, size, tint, rotation) {
    add(unitBox, tint, at, size, rotation);
  }
  function ball(at, radii, tint, rotation) {
    add(unitBall, tint, at, radii, rotation);
  }
  function taper(a, b, lower, upper, tint, sides = 14) {
    const d = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]),
      length = d.length();
    const q = new T.Quaternion().setFromUnitVectors(up, d.divideScalar(length));
    add(
      new T.CylinderGeometry(upper, lower, length, sides),
      tint,
      a.map((v, i) => (v + b[i]) / 2),
      [1, 1, 1],
      q,
    );
  }
  function face(points, tint) {
    const tris = [];
    for (let i = 1; i < points.length - 1; i++) tris.push(0, i, i + 1);
    add(meshGeometry(points, tris), tint);
  }
  function finish() {
    if (!idx.length) return;
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
    g.setAttribute("normal", new T.Float32BufferAttribute(normals, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    g.setIndex(idx);
    g.computeBoundingSphere();
    const m = new T.Mesh(g, material);
    m.castShadow = true;
    m.receiveShadow = true;
    group.add(m);
  }
  return { add, box, ball, taper, face, finish };
}

// Rings are [elevation, half-width, half-depth, centre-z, centre-x]. Broader
// shoulders and waist are cast together instead of assembling a body from balls.
function garment(m, rings, tint, exponent = 0.79) {
  const seg = 24,
    pts = [],
    tri = [];
  for (const [y, rx, rz, z = 0, x = 0] of rings) {
    for (let i = 0; i < seg; i++) {
      const a = (i * tau) / seg,
        ss = Math.sin(a),
        cc = Math.cos(a);
      pts.push([
        x + rx * Math.sign(ss) * Math.abs(ss) ** exponent,
        y,
        z + rz * Math.sign(cc) * Math.abs(cc) ** exponent,
      ]);
    }
  }
  for (let j = 0; j < rings.length - 1; j++)
    for (let i = 0; i < seg; i++) {
      const a = j * seg + i,
        b = j * seg + ((i + 1) % seg);
      tri.push(a, b, a + seg, b, b + seg, a + seg);
    }
  for (let i = 1; i < seg - 1; i++)
    tri.push(
      0,
      i + 1,
      i,
      (rings.length - 1) * seg,
      (rings.length - 1) * seg + i,
      (rings.length - 1) * seg + i + 1,
    );
  m.add(meshGeometry(pts, tri), tint);
}
function lerpProfile(table, t) {
  let i = 1;
  while (i < table.length - 1 && t > table[i][0]) i++;
  const a = table[i - 1],
    b = table[i],
    r = (t - a[0]) / (b[0] - a[0]);
  return [a[1] + r * (b[1] - a[1]), a[2] + r * (b[2] - a[2])];
}
const headSection = [
  [0, 0.17, 0.25],
  [0.07, 0.51, 0.56],
  [0.18, 0.7, 0.72],
  [0.36, 0.88, 0.88],
  [0.52, 0.97, 0.99],
  [0.69, 1, 1],
  [0.81, 0.96, 0.98],
  [0.89, 0.84, 0.85],
  [0.96, 0.58, 0.64],
  [1, 0.04, 0.08],
];
const bump = (x, y, sx, sy) => Math.exp(-((x / sx) ** 2 + (y / sy) ** 2));

function portrait(
  m,
  { bottom, width, height, depth, tint, hair, age = 0, slim = 0, cut = 0.73 },
) {
  const hw = width / 2,
    hd = depth / 2;
  function headPoint(a, t) {
    const [rx, rz] = lerpProfile(headSection, t),
      x = Math.sin(a) * rx,
      forward = Math.cos(a),
      u = Math.abs(x);
    const fade = Math.max(0, forward) ** 2.6;
    let relief =
      0.19 * bump(x, t - 0.51, 0.16, 0.17) +
      0.29 * bump(x, t - 0.37, 0.17, 0.072);
    relief +=
      0.14 * bump(u - 0.18, t - 0.365, 0.078, 0.046) -
      0.075 * bump(u - 0.14, t - 0.347, 0.05, 0.02);
    relief +=
      0.13 * bump(u - 0.41, t - 0.615, 0.24, 0.045) -
      0.14 * bump(u - 0.39, t - 0.554, 0.23, 0.055);
    relief +=
      0.085 * bump(u - 0.52, t - 0.435, 0.25, 0.09) -
      (0.04 + age * 0.065) * bump(u - 0.53, t - 0.31, 0.21, 0.11);
    relief +=
      0.079 * bump(x, t - 0.254, 0.31, 0.032) +
      0.077 * bump(x, t - 0.215, 0.28, 0.031) -
      0.04 * bump(x, t - 0.238, 0.27, 0.014);
    relief += 0.076 * bump(x, t - 0.105, 0.32, 0.066);
    return [
      x * hw * (1 - slim * (1 - t) * 0.14),
      bottom + height * t,
      hd * (forward * rz + fade * relief + (1 - t) * 0.2),
    ];
  }
  m.add(meshGrid(84, 55, headPoint), tint);
  m.add(
    meshGrid(48, 13, (a, v) => {
      const front = Math.max(0, Math.cos(a));
      const start =
        0.39 +
        front * (cut - 0.39) +
        0.1 * Math.max(0, Math.sin(a + 0.45)) * front;
      const t = start + (1 - start) * v;
      const p = headPoint(a, t);
      p[0] *= 1.014;
      p[1] += 0.005 + height * 0.021 * v;
      p[2] *= 1.019;
      return p;
    }),
    hair,
  );
  for (const s of [-1, 1]) {
    m.ball(
      [s * hw * 0.965, bottom + height * 0.477, -hd * 0.045],
      [width * 0.056, height * 0.097, width * 0.071],
      tint,
      [0, 0, -s * 0.16],
    );
    m.ball(
      [s * hw * 1.017, bottom + height * 0.495, 0],
      [width * 0.017, height * 0.053, width * 0.03],
      hair,
    );
    // Narrow raised eyelid and a subdued incised eye, using the actual face surface.
    const a = Math.asin(s * 0.39),
      eye = headPoint(a, 0.551);
    m.ball(
      [eye[0], eye[1], eye[2] + 0.002],
      [width * 0.073, height * 0.015, width * 0.018],
      hair,
    );
    const corners = [
      headPoint(Math.asin(s * 0.255), 0.55),
      headPoint(a, 0.567),
      headPoint(Math.asin(s * 0.543), 0.55),
    ];
    for (let i = 1; i < corners.length; i++)
      m.taper(
        corners[i - 1],
        corners[i],
        width * 0.009,
        width * 0.008,
        tint,
        7,
      );
  }
}
function titlePlate(
  group,
  lines,
  x,
  y,
  z,
  w,
  h,
  textColor,
  { font = "serif", align = "center" } = {},
) {
  const c = document.createElement("canvas");
  c.width = 768;
  c.height = Math.max(180, Math.round((c.width * h) / w));
  const ctx = c.getContext("2d");
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  let cursor = 0;
  const total = lines.reduce((sum, l) => sum + l[1], 0);
  for (const [text, units] of lines) {
    const row = (c.height * units) / total,
      em = Math.min(row * 0.72, c.width / (text.length * 0.91));
    ctx.font = "500 " + em + 'px "KaiTi","STKaiti","Microsoft YaHei",' + font;
    ctx.fillStyle = textColor;
    ctx.fillText(text, c.width * 0.5, cursor + row * 0.52, c.width * 0.93);
    cursor += row;
  }
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  const mat = new T.MeshBasicMaterial({
    map,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  });
  const mesh = new T.Mesh(new T.PlaneGeometry(w, h), mat);
  mesh.position.set(x, y, z);
  group.add(mesh);
}

function qianFigure(g, stone, cast) {
  // Full-length, feet in grass, Zhongshan jacket, open book cradled in both hands.
  for (const s of [-1, 1]) {
    const x = s * 0.13,
      z = s * 0.028;
    cast.ball([x, 0.091, z + 0.051], [0.118, 0.091, 0.195], qi);
    garment(
      cast,
      [
        [0.1, 0.096, 0.105, z, x],
        [0.25, 0.1, 0.11, z - 0.016, x],
        [0.54, 0.104, 0.117, z + 0.018, x],
        [0.78, 0.127, 0.134, z + 0.011, x * 0.82],
        [0.98, 0.133, 0.13, -0.012, x * 0.78],
      ],
      qi,
    );
  }
  garment(
    cast,
    [
      [0.83, 0.241, 0.141, -0.018],
      [0.91, 0.249, 0.155, -0.022],
      [1.08, 0.221, 0.145, -0.008],
      [1.37, 0.243, 0.166, -0.008],
      [1.5, 0.285, 0.15, -0.022],
      [1.565, 0.226, 0.125, -0.024],
      [1.615, 0.097, 0.089, 0],
    ],
    qi,
  );
  cast.taper([0, 1.56, 0], [0, 1.73, 0], 0.092, 0.087, qi);
  garment(
    cast,
    [
      [1.55, 0.123, 0.102, 0.01],
      [1.61, 0.114, 0.099, 0.011],
      [1.644, 0.108, 0.09, 0.012],
    ],
    "#594f3c",
  );
  for (const s of [-1, 1]) {
    const shoulder = [s * 0.246, 1.48, -0.022],
      elbow = [s * 0.289, 1.16, 0.083],
      wrist = [s * 0.13, 1.213 + (s < 0 ? 0.077 : 0), 0.248];
    cast.taper(shoulder, elbow, 0.112, 0.091, qi);
    cast.ball(elbow, [0.091, 0.092, 0.089], qi);
    cast.taper(elbow, wrist, 0.088, 0.071, qi);
    cast.ball(wrist, [0.065, 0.06, 0.064], "#74694e");
    cast.face(
      [
        [s * 0.07, 1.43, 0.161],
        [s * 0.188, 1.43, 0.144],
        [s * 0.186, 1.397, 0.151],
        [s * 0.123, 1.388, 0.166],
        [s * 0.068, 1.401, 0.17],
      ],
      "#574f3d",
    );
  }
  const left = [-0.168, 1.293, 0.265],
    right = [0.124, 1.307, 0.257],
    spine = [-0.006, 1.228, 0.296];
  for (const [a, b] of [
    [left, spine],
    [spine, right],
  ]) {
    const c = [b[0], b[1] + 0.095, b[2] - 0.092],
      d = [a[0], a[1] + 0.096, a[2] - 0.092];
    cast.face([a, b, c, d], "#8a8167");
    cast.taper(a, b, 0.009, 0.009, "#4e4839", 6);
  }
  for (let i = 0; i < 4; i++)
    cast.ball(
      [-0.11 + i * 0.017, 1.308 + i * 0.006, 0.269],
      [0.015, 0.036, 0.015],
      "#76694f",
      [0.38, 0.12, -0.26],
    );
  portrait(cast, {
    bottom: 1.627,
    width: 0.245,
    height: 0.34,
    depth: 0.237,
    tint: qi,
    hair: "#534c3c",
    age: 0.4,
    cut: 0.81,
  });
  // The separate inscribed natural stone is visible to the left of the figure
  // in the reference. Only the name is transcribed.
  const s = new T.Shape();
  s.moveTo(-0.41, 0);
  s.lineTo(0.4, 0);
  s.lineTo(0.4, 0.56);
  s.quadraticCurveTo(0.4, 0.69, 0.28, 0.73);
  s.quadraticCurveTo(0.17, 0.81, 0.1, 0.74);
  s.lineTo(-0.13, 0.59);
  s.lineTo(-0.27, 0.46);
  s.lineTo(-0.38, 0.24);
  s.closePath();
  stone.add(
    new T.ExtrudeGeometry(s, {
      depth: 0.145,
      bevelEnabled: true,
      bevelThickness: 0.049,
      bevelSize: 0.034,
      bevelSegments: 2,
      curveSegments: 12,
    }),
    "#9d9d88",
    [-0.66, 0.025, -0.2],
  );
  titlePlate(g, [["钱学森", 1]], -0.61, 0.42, -0.003, 0.47, 0.2, "#4b4b3d");
}

function bustSuit(cast, tint, y, w, h, rough = false) {
  const r = w / 2;
  garment(
    cast,
    [
      [y, r * (rough ? 0.8 : 0.44), w * 0.19, -w * 0.02],
      [y + h * 0.19, r * (rough ? 0.9 : 0.6), w * 0.204, -w * 0.01],
      [y + h * 0.6, r * 0.985, w * 0.225, 0],
      [y + h * 0.71, r, w * 0.218, 0],
      [y + h * 0.85, r * 0.63, w * 0.169, 0],
      [y + h, 0.125 * w, 0.12 * w, 0],
    ],
    tint,
    0.85,
  );
  for (const s of [-1, 1]) {
    cast.face(
      [
        [s * 0.12 * w, y + h * 0.96, 0.111 * w],
        [s * 0.275 * w, y + h * 0.81, 0.14 * w],
        [s * 0.227 * w, y + h * 0.72, 0.202 * w],
        [s * 0.315 * w, y + h * 0.68, 0.185 * w],
        [s * 0.045 * w, y + h * 0.059, 0.2 * w],
        [s * 0.12 * w, y + h * 0.61, 0.222 * w],
      ],
      rough ? "#83796c" : "#657078",
    );
    cast.face(
      [
        [0, y + h * 0.74, 0.2 * w],
        [s * 0.112 * w, y + h * 0.96, 0.119 * w],
        [s * 0.169 * w, y + h * 0.87, 0.166 * w],
        [s * 0.108 * w, y + h * 0.69, 0.208 * w],
      ],
      tint,
    );
  }
  cast.face(
    [
      [-0.043 * w, y + h * 0.73, 0.209 * w],
      [0.044 * w, y + h * 0.73, 0.209 * w],
      [0.028 * w, y + h * 0.63, 0.225 * w],
      [-0.024 * w, y + h * 0.63, 0.225 * w],
    ],
    "#494e50",
  );
  cast.face(
    [
      [0, y + h * 0.1, 0.21 * w],
      [-0.049 * w, y + h * 0.2, 0.224 * w],
      [-0.024 * w, y + h * 0.63, 0.226 * w],
      [0.024 * w, y + h * 0.63, 0.226 * w],
      [0.052 * w, y + h * 0.2, 0.224 * w],
    ],
    rough ? "#686255" : "#59636a",
  );
}

function fengBust(g, stone, cast) {
  stone.box([0, 0.68, 0], [1.1, 1.36, 0.86], "#b39482");
  stone.box([0, 1.44, 0], [0.95, 0.16, 0.73], "#c2a08d");
  cast.taper([0, 1.52, 0], [0, 1.56, 0], 0.27, 0.29, "#4c5559", 28);
  bustSuit(cast, feng, 1.555, 1.06, 0.6, false);
  cast.taper([0, 2.065, 0], [0, 2.295, 0.008], 0.14, 0.13, feng);
  portrait(cast, {
    bottom: 2.163,
    width: 0.42,
    height: 0.57,
    depth: 0.41,
    tint: feng,
    hair: "#485359",
    slim: 0.5,
    cut: 0.75,
  });
  titlePlate(
    g,
    [
      ["中国航空之父", 0.52],
      ["冯　如", 1],
    ],
    0,
    0.86,
    0.432,
    0.83,
    0.46,
    "#dbbf80",
  );
}
function yangBust(g, stone, cast) {
  stone.box([0, 0.6, 0], [1.13, 1.2, 0.83], "#61574e");
  bustSuit(cast, yang, 1.205, 0.78, 0.46, true);
  cast.taper([0, 1.57, -0.015], [0, 1.78, 0], 0.115, 0.102, yang);
  portrait(cast, {
    bottom: 1.652,
    width: 0.329,
    height: 0.49,
    depth: 0.327,
    tint: yang,
    hair: "#635e53",
    age: 1,
    slim: 0.9,
    cut: 0.84,
  });
  // Slight irregular facets correspond to the rough, unfinished lower coat cut.
  for (let i = 0; i < 31; i++) {
    const x = (((i * 17) % 31) / 30 - 0.5) * 0.61,
      h = 1.23 + ((i * 7) % 8) * 0.018;
    cast.face(
      [
        [x - 0.033, h, 0.15],
        [x, h + 0.049, 0.17],
        [x + 0.035, h + 0.016, 0.156],
      ],
      i % 2 ? "#7b7364" : "#6b6357",
    );
  }
  stone.box([0, 0.26, 0.418], [0.55, 0.24, 0.011], "#b49355");
  titlePlate(
    g,
    [
      ["杨为民", 1],
      ["1935-2002", 0.72],
    ],
    0,
    0.73,
    0.417,
    0.81,
    0.45,
    "#dfbb74",
  );
}

function beijingTwo(g, stone, metal) {
  // The on-campus artwork is an abstract folded arrow, shown on a circular
  // stone terrace with open steel cross-braces. No launch hardware is modelled.
  function disk(h, b, t, depth, color) {
    stone.add(new T.CylinderGeometry(t, b, depth, 64), color, [0, h, 0]);
  }
  disk(0.105, 3.08, 3.2, 0.21, "#9d9f98");
  disk(0.25, 3.2, 3.36, 0.12, "#adada3");
  disk(0.346, 3.36, 3.33, 0.085, "#bdbdb2");
  const foot = 0.399,
    rail = 1.35,
    half = 1.51;
  const corners = [
    [-half, -half],
    [half, -half],
    [half, half],
    [-half, half],
  ];
  for (let i = 0; i < 4; i++) {
    const a = corners[i],
      b = corners[(i + 1) % 4],
      mx = (a[0] + b[0]) / 2,
      mz = (a[1] + b[1]) / 2;
    metal.taper(
      [a[0], foot, a[1]],
      [a[0], rail + 0.11, a[1]],
      0.054,
      0.054,
      "#989f99",
      10,
    );
    metal.taper(
      [a[0], rail + 0.11, a[1]],
      [a[0], rail + 0.22, a[1]],
      0.056,
      0.014,
      "#c0c5b9",
      8,
    );
    metal.taper(
      [a[0], rail, a[1]],
      [b[0], rail, b[1]],
      0.041,
      0.041,
      "#a9aea7",
      10,
    );
    metal.taper(
      [a[0], foot + 0.05, a[1]],
      [mx, rail - 0.06, mz],
      0.041,
      0.041,
      "#979e98",
      8,
    );
    metal.taper(
      [b[0], foot + 0.05, b[1]],
      [mx, rail - 0.06, mz],
      0.041,
      0.041,
      "#979e98",
      8,
    );
    metal.taper([mx, foot, mz], [mx, rail, mz], 0.035, 0.035, "#969d98", 8);
  }
  const top = [0, 4.34, 0],
    tip = [0, 0.97, 0];
  const blade = [];
  for (let i = 0; i < 3; i++) {
    const a = (tau * i) / 3 + Math.PI / 6;
    blade.push([1.54 * Math.cos(a), 0.79, 1.54 * Math.sin(a)]);
  }
  for (let i = 0; i < 3; i++) {
    const a = blade[i],
      b = blade[(i + 1) % 3];
    const fold = [(a[0] + b[0]) * 0.36, 2.21, (a[2] + b[2]) * 0.36];
    metal.face([top, a, fold], ["#c1c6c2", "#a4afac", "#d0d2c8"][i]);
    metal.face([top, fold, b], ["#a8b0ad", "#c4c8c4", "#b7bfbd"][i]);
    metal.face(
      [fold, [a[0] * 0.42, 1.52, a[2] * 0.42], tip],
      i % 2 ? "#8e9a98" : "#a4afac",
    );
  }
  g.userData.caption = "北京二号纪念雕塑";
}

export function addMonumentDetails(scene) {
  const masonry = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.92,
    side: T.DoubleSide,
  });
  const patina = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.61,
    metalness: 0.24,
    side: T.DoubleSide,
  });
  const steel = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.38,
    metalness: 0.36,
    side: T.DoubleSide,
  });
  const artworks = [
    ["2706659338", -0.8, qianFigure],
    ["2706659349", 1.3, fengBust],
    ["5334813741", Math.PI - 0.05, yangBust],
    ["8789738101", 0.4, beijingTwo],
  ];
  for (const [id, yaw, make] of artworks) {
    const f = fixtures.find((point) => point.id === id);
    const g = new T.Group();
    g.name = f.name;
    g.position.set(f.x, 0, f.y);
    g.rotation.y = yaw;
    const stone = sculpt(g, masonry),
      metal = sculpt(g, make === beijingTwo ? steel : patina);
    make(g, stone, metal);
    stone.finish();
    metal.finish();
    scene.add(g);
  }
}

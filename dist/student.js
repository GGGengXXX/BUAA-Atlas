import * as T from "./vendor/three.module.min.js";

// Pieces attached to the same joint share a mesh. The face, seams and goggles
// can keep their own colours without adding a draw call for each detail.
function sculpt() {
  const surfaces = new Map(),
    stamp = new T.Object3D(),
    tint = new T.Color();
  const sphere = new T.SphereGeometry(1, 20, 14);
  const dome = new T.SphereGeometry(
    1,
    32,
    15,
    0,
    Math.PI * 2,
    0,
    Math.PI * 0.54,
  );
  const normalMatrix = new T.Matrix3(),
    vertex = new T.Vector3();
  function piece(
    parent,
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
  ) {
    let batch = surfaces.get(parent);
    if (!batch) {
      batch = { p: [], n: [], c: [], i: [] };
      surfaces.set(parent, batch);
    }
    const offset = batch.p.length / 3;
    stamp.position.set(x, y, z);
    stamp.rotation.set(rx, ry, rz);
    stamp.scale.set(w, h, d);
    stamp.updateMatrix();
    normalMatrix.getNormalMatrix(stamp.matrix);
    tint.set(color);
    const pos = geometry.attributes.position,
      norm = geometry.attributes.normal;
    for (let i = 0; i < pos.count; i++) {
      vertex.fromBufferAttribute(pos, i).applyMatrix4(stamp.matrix);
      batch.p.push(vertex.x, vertex.y, vertex.z);
      vertex.fromBufferAttribute(norm, i).applyNormalMatrix(normalMatrix);
      batch.n.push(vertex.x, vertex.y, vertex.z);
      batch.c.push(tint.r, tint.g, tint.b);
    }
    const index = geometry.index;
    for (let i = 0; i < (index?.count ?? pos.count); i++)
      batch.i.push(offset + (index ? index.getX(i) : i));
  }
  function oval(parent, color, ...args) {
    piece(parent, sphere, color, ...args);
  }
  function cap(parent, color, ...args) {
    piece(parent, dome, color, ...args);
  }
  function tailored(parent, color, x, y, z, profile, depth) {
    const outline = profile.map(
      ([radius, height]) => new T.Vector2(radius, height),
    );
    piece(
      parent,
      new T.LatheGeometry(outline, 24),
      color,
      x,
      y,
      z,
      1,
      1,
      depth,
    );
  }
  function piping(parent, color, r, points) {
    const curve = new T.CatmullRomCurve3(
      points.map((p) => new T.Vector3(...p)),
    );
    piece(
      parent,
      new T.TubeGeometry(curve, Math.max(8, points.length * 4), r, 6, false),
      color,
      0,
      0,
      0,
      1,
      1,
      1,
    );
  }
  function finish() {
    const cloth = new T.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.84,
    });
    for (const [parent, b] of surfaces) {
      const geo = new T.BufferGeometry();
      for (const [name, data] of [
        ["position", b.p],
        ["normal", b.n],
        ["color", b.c],
      ])
        geo.setAttribute(name, new T.Float32BufferAttribute(data, 3));
      geo.setIndex(b.i);
      geo.computeBoundingSphere();
      const mesh = new T.Mesh(geo, cloth);
      parent.add(mesh);
    }
  }
  return { oval, cap, tailored, piping, finish };
}
function joint(parent, x = 0, y = 0, z = 0) {
  const g = new T.Group();
  g.position.set(x, y, z);
  parent.add(g);
  return g;
}
const ink = "#332832",
  hair = "#483336",
  skin = "#ffc7a5",
  blush = "#ef9e91",
  oat = "#fff0ce",
  honey = "#d49547",
  leather = "#835032",
  teal = "#378885",
  rib = "#276d70",
  navy = "#384755",
  coral = "#dd6e48";

export function createStudent() {
  const group = new T.Group(),
    body = joint(group),
    coat = joint(body, 0, 0.53, 0),
    head = joint(coat, 0, 0.65, -0.012),
    eyes = joint(head),
    scarf = joint(coat, -0.16, 0.51, 0.16),
    bag = joint(coat, 0, 0.27, 0.158);
  const { oval, cap, tailored, piping, finish } = sculpt();
  // Flight jacket and a knitted scarf tied off-centre.
  oval(coat, teal, 0, 0.255, 0, 0.268, 0.315, 0.184);
  oval(coat, rib, 0, 0.052, 0.001, 0.237, 0.071, 0.159);
  piping(coat, "#cab794", 0.009, [
    [0, 0.045, -0.157],
    [0, 0.22, -0.183],
    [0, 0.42, -0.159],
  ]);
  for (const s of [-1, 1]) {
    piping(coat, rib, 0.012, [
      [s * 0.125, 0.151, -0.157],
      [s * 0.16, 0.175, -0.141],
      [s * 0.192, 0.204, -0.124],
    ]);
  }
  oval(coat, coral, 0, 0.522, 0.005, 0.222, 0.081, 0.172);
  oval(coat, "#f39a64", -0.008, 0.55, -0.015, 0.21, 0.042, 0.152);
  oval(
    scarf,
    coral,
    -0.045,
    -0.105,
    0.039,
    0.065,
    0.146,
    0.039,
    -0.29,
    0,
    -0.34,
  );
  oval(
    scarf,
    "#e98050",
    0.032,
    -0.067,
    0.058,
    0.047,
    0.108,
    0.032,
    -0.32,
    0,
    0.34,
  );
  // Soft canvas pack, contrasting flap, enamel paper-plane badge.
  oval(bag, leather, 0, 0, 0.07, 0.194, 0.226, 0.104);
  oval(bag, "#bd7950", 0, -0.002, 0.1, 0.183, 0.213, 0.103);
  oval(bag, "#e1a365", 0, 0.08, 0.147, 0.179, 0.128, 0.078);
  oval(bag, "#8d593f", 0, -0.035, 0.19, 0.03, 0.066, 0.017);
  oval(bag, "#edc27d", 0, -0.028, 0.205, 0.018, 0.017, 0.008);
  piping(bag, oat, 0.009, [
    [-0.099, 0.1, 0.213],
    [0.071, 0.143, 0.214],
    [0.025, 0.066, 0.222],
    [-0.012, 0.093, 0.228],
    [-0.099, 0.1, 0.213],
  ]);
  piping(bag, oat, 0.006, [
    [-0.012, 0.093, 0.228],
    [0.071, 0.143, 0.214],
  ]);
  piping(bag, leather, 0.018, [
    [-0.062, 0.175, 0.05],
    [-0.052, 0.242, 0.052],
    [0.046, 0.242, 0.052],
    [0.063, 0.175, 0.05],
  ]);
  for (const s of [-1, 1])
    piping(coat, "#936343", 0.021, [
      [s * 0.154, 0.454, 0.15],
      [s * 0.177, 0.49, 0],
      [s * 0.183, 0.43, -0.107],
      [s * 0.167, 0.27, -0.15],
      [s * 0.214, 0.12, -0.063],
    ]);
  // Wide cheeks, a small chin and a low hairline keep the face readable from the path.
  oval(head, skin, 0, 0.017, -0.025, 0.339, 0.311, 0.292);
  oval(head, skin, 0, -0.08, -0.035, 0.328, 0.202, 0.269);
  oval(head, hair, 0, 0.047, 0.032, 0.34, 0.28, 0.266);
  for (const s of [-1, 1]) {
    oval(head, skin, s * 0.328, -0.01, -0.008, 0.065, 0.086, 0.06);
    oval(head, blush, s * 0.352, -0.012, -0.049, 0.027, 0.041, 0.019);
    oval(
      head,
      blush,
      s * 0.202,
      -0.054,
      -0.255,
      0.065,
      0.032,
      0.016,
      0,
      -s * 0.48,
      s * 0.1,
    );
    oval(eyes, ink, s * 0.123, 0.033, -0.294, 0.04, 0.054, 0.02, 0, -s * 0.27);
    oval(eyes, "#fff5d7", s * 0.123 - 0.008, 0.05, -0.312, 0.012, 0.015, 0.007);
    piping(head, hair, 0.009, [
      [s * 0.087, 0.123, -0.289],
      [s * 0.13, 0.132, -0.273],
      [s * 0.159, 0.12, -0.26],
    ]);
  }
  oval(head, "#f1ae91", 0, -0.021, -0.314, 0.034, 0.027, 0.027);
  piping(head, "#904e4c", 0.009, [
    [-0.045, -0.077, -0.305],
    [-0.014, -0.09, -0.306],
    [0.017, -0.088, -0.306],
    [0.043, -0.074, -0.303],
  ]);
  // An ochre flying cap, dark leather ear flaps and twin enamel goggles.
  cap(head, honey, 0, 0.137, 0.016, 0.36, 0.274, 0.306);
  // Two curved seams follow the crown all the way from the goggles to the nape.
  for (const side of [-1, 1]) {
    const seam = [];
    for (let i = 0; i <= 12; i++) {
      const angle = -1.43 + (i * 2.98) / 12;
      seam.push([
        side * 0.133,
        0.137 + 0.257 * Math.cos(angle),
        0.016 + 0.287 * Math.sin(angle),
      ]);
    }
    piping(head, "#bb803e", 0.004, seam);
  }
  for (const [x, y, z, w, h, d, tilt] of [
    [-0.202, 0.137, -0.224, 0.088, 0.087, 0.046, -0.52],
    [-0.09, 0.162, -0.261, 0.096, 0.075, 0.046, -0.53],
    [0.032, 0.173, -0.268, 0.071, 0.058, 0.047, -0.42],
    [0.213, 0.111, -0.207, 0.058, 0.09, 0.052, 0.38],
  ])
    oval(head, hair, x, y, z, w, h, d, 0, 0, tilt);
  for (const s of [-1, 1]) {
    oval(
      head,
      leather,
      s * 0.322,
      0.061,
      0.013,
      0.064,
      0.16,
      0.154,
      0,
      0,
      s * 0.13,
    );
    oval(
      head,
      honey,
      s * 0.352,
      0.059,
      0.013,
      0.048,
      0.143,
      0.139,
      0,
      0,
      s * 0.13,
    );
    oval(head, "#d3a66c", s * 0.392, 0.073, 0.018, 0.011, 0.058, 0.062);
  }
  piping(head, "#8e5b39", 0.022, [
    [-0.342, 0.19, -0.042],
    [-0.276, 0.195, 0.176],
    [0, 0.199, 0.309],
    [0.276, 0.195, 0.176],
    [0.342, 0.19, -0.042],
  ]);
  for (const s of [-1, 1]) {
    oval(
      head,
      leather,
      s * 0.145,
      0.244,
      -0.225,
      0.141,
      0.105,
      0.054,
      -0.34,
      -s * 0.32,
      s * 0.1,
    );
    oval(
      head,
      "#efc58a",
      s * 0.145,
      0.247,
      -0.246,
      0.126,
      0.091,
      0.048,
      -0.34,
      -s * 0.32,
      s * 0.1,
    );
    oval(
      head,
      "#385a64",
      s * 0.145,
      0.25,
      -0.265,
      0.106,
      0.073,
      0.039,
      -0.34,
      -s * 0.32,
      s * 0.1,
    );
    oval(
      head,
      "#80abb1",
      s * 0.145 - 0.016,
      0.268,
      -0.298,
      0.055,
      0.015,
      0.007,
      -0.3,
      -s * 0.32,
      -0.35,
    );
  }
  piping(head, leather, 0.016, [
    [-0.045, 0.238, -0.271],
    [0, 0.252, -0.285],
    [0.045, 0.238, -0.271],
  ]);
  // Cuffed sleeves and shoes have separate pivots for follow-through at each step.
  const arms = [],
    legs = [];
  for (const s of [-1, 1]) {
    const arm = joint(coat, s * 0.24, 0.404, 0.005),
      hand = joint(arm, 0, -0.166, -0.012);
    oval(arm, oat, s * 0.018, -0.084, 0, 0.088, 0.13, 0.092, 0, 0, s * 0.12);
    oval(hand, oat, s * 0.019, -0.014, -0.004, 0.081, 0.093, 0.085);
    oval(hand, rib, s * 0.018, -0.084, -0.012, 0.07, 0.04, 0.07);
    oval(hand, skin, s * 0.018, -0.132, -0.019, 0.06, 0.064, 0.058);
    arms.push({ arm, hand });
    const leg = joint(body, s * 0.118, 0.559, 0.001),
      shin = joint(leg, 0, -0.2, 0);
    tailored(
      leg,
      navy,
      0,
      0,
      0,
      [
        [0.001, -0.231],
        [0.077, -0.228],
        [0.095, -0.207],
        [0.106, -0.134],
        [0.11, -0.042],
        [0.103, 0.007],
        [0.071, 0.04],
        [0.001, 0.045],
      ],
      1.06,
    );
    tailored(
      shin,
      navy,
      0,
      0,
      0,
      [
        [0.001, -0.202],
        [0.073, -0.199],
        [0.083, -0.182],
        [0.091, -0.104],
        [0.092, -0.023],
        [0.083, 0.007],
        [0.056, 0.032],
        [0.001, 0.042],
      ],
      1.05,
    );
    oval(shin, "#c0c5b6", 0, -0.181, 0.003, 0.083, 0.039, 0.083);
    oval(shin, "#c19171", 0, -0.305, -0.047, 0.112, 0.043, 0.159);
    oval(shin, oat, 0, -0.268, -0.05, 0.111, 0.068, 0.157);
    oval(shin, "#e79b69", 0, -0.245, 0.047, 0.094, 0.047, 0.056);
    legs.push({ leg, shin });
  }
  finish();
  // The campus shadow atlas is static; keep a soft contact shadow attached to the feet.
  const shade = document.createElement("canvas");
  shade.width = shade.height = 48;
  const ctx = shade.getContext("2d"),
    gradient = ctx.createRadialGradient(24, 24, 0, 24, 24, 24);
  gradient.addColorStop(0, "rgba(46,43,40,.40)");
  gradient.addColorStop(0.62, "rgba(46,43,40,.18)");
  gradient.addColorStop(1, "rgba(46,43,40,0)");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 48, 48);
  const shadow = new T.Mesh(
    new T.PlaneGeometry(0.9, 0.66),
    new T.MeshBasicMaterial({
      map: new T.CanvasTexture(shade),
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.035;
  group.add(shadow);
  return {
    group,
    pose(x, z, yaw, phase, motion, clock) {
      group.position.set(x, 0, z);
      group.rotation.y = yaw;
      const swing = Math.sin(phase),
        bounce = Math.abs(Math.cos(phase)),
        run = Math.max(0, motion - 0.62);
      body.position.y = motion * (bounce * 0.035 - 0.012);
      body.rotation.z = swing * 0.047 * motion;
      coat.rotation.x = -0.13 * motion;
      coat.rotation.y = -swing * 0.09 * motion;
      head.rotation.z = -body.rotation.z * 0.7 - 0.034;
      head.rotation.x = 0.075 * motion;
      head.rotation.y = swing * 0.06 * motion;
      bag.rotation.x = 0.13 * Math.sin(phase - 0.55) * motion;
      scarf.rotation.x =
        -0.17 - 0.39 * motion + Math.sin(phase - 0.8) * 0.18 * motion;
      const blink = clock % 4.5;
      eyes.scale.y =
        blink > 3.8 && blink < 3.99
          ? Math.max(0.12, Math.abs(blink - 3.895) / 0.095)
          : 1;
      for (let i = 0; i < 2; i++) {
        const step = swing * (i ? 1 : -1);
        legs[i].leg.rotation.x = step * motion * 0.96;
        legs[i].shin.rotation.x = -Math.max(0, -step) * motion * 0.72;
        arms[i].arm.rotation.x = -step * motion * 0.78;
        arms[i].arm.rotation.z = (i ? 1 : -1) * (0.08 + motion * 0.08);
        arms[i].hand.rotation.x = 0.11 + run * 0.66;
      }
    },
  };
}

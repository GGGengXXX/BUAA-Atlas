import * as T from "./vendor/three.module.min.js";

// Each cell is one pixel in the front, side and back views of the student.
const pixel = 0.0415;
const palette = {
  H: "#42313b",
  h: "#60434a",
  S: "#ffd0ae",
  s: "#efae91",
  P: "#ef998e",
  I: "#332e3b",
  i: "#69434a",
  W: "#fff6d7",
  C: "#ecdcb9",
  A: "#d9994e",
  a: "#a9673c",
  Y: "#edb664",
  L: "#774936",
  G: "#215260",
  g: "#417d8b",
  B: "#96c6c3",
  T: "#3c8586",
  t: "#2b656d",
  J: "#559799",
  R: "#dd6749",
  r: "#b7503b",
  D: "#344653",
  d: "#485b65",
};
const tints = Object.fromEntries(
  Object.entries(palette).map(([key, hex]) => [key, new T.Color(hex)]),
);

function joint(parent, x = 0, y = 0, z = 0) {
  const node = new T.Group();
  node.position.set(x * pixel, y * pixel, z * pixel);
  parent.add(node);
  return node;
}

// Join adjacent blocks before rendering, including blocks overpainted with facial
// features. Internal faces disappear and each moving part needs just one mesh.
function voxelPart(parent, material, cube) {
  const cells = new Map();
  const key = (x, y, z) => [x, y, z].join(",");
  function box(color, x, y, z, w, h, d) {
    for (let i = x; i < x + w; i++)
      for (let j = y; j < y + h; j++)
        for (let k = z; k < z + d; k++)
          cells.set(key(i, j, k), { x: i, y: j, z: k, color });
  }
  function stamp(rows, x, top, z) {
    rows.forEach((row, j) =>
      [...row].forEach((color, i) => {
        if (color !== ".") box(color, x + i, top - j, z, 1, 1, 1);
      }),
    );
  }
  function finish() {
    const positions = [],
      normals = [],
      colors = [],
      indices = [];
    const vertex = cube.attributes.position,
      normal = cube.attributes.normal;
    for (const { x, y, z, color } of cells.values()) {
      const tint = tints[color];
      for (let f = 0; f < 6; f++) {
        const v = f * 4,
          nx = normal.getX(v),
          ny = normal.getY(v),
          nz = normal.getZ(v);
        if (cells.has(key(x + nx, y + ny, z + nz))) continue;
        const offset = positions.length / 3;
        for (let n = v; n < v + 4; n++) {
          positions.push(
            (x + 0.5 + vertex.getX(n)) * pixel,
            (y + 0.5 + vertex.getY(n)) * pixel,
            (z + 0.5 + vertex.getZ(n)) * pixel,
          );
          normals.push(nx, ny, nz);
          colors.push(tint.r, tint.g, tint.b);
        }
        for (let n = f * 6; n < f * 6 + 6; n++)
          indices.push(offset + cube.index.getX(n) - v);
      }
    }
    const geometry = new T.BufferGeometry();
    for (const [name, data] of [
      ["position", positions],
      ["normal", normals],
      ["color", colors],
    ])
      geometry.setAttribute(name, new T.Float32BufferAttribute(data, 3));
    geometry.setIndex(indices);
    parent.add(new T.Mesh(geometry, material));
  }
  return { box, stamp, finish };
}

export function createStudent() {
  const group = new T.Group(),
    body = joint(group),
    coat = joint(body, 0, 12),
    head = joint(coat, 0, 14),
    eyes = joint(head, 0, 2, -6),
    bag = joint(coat, 0, 5, 3),
    scarf = joint(coat, -4, 10, 3);
  const material = new T.MeshLambertMaterial({ vertexColors: true });
  const cube = new T.BoxGeometry();
  function shape(parent, draw) {
    const part = voxelPart(parent, material, cube);
    draw(part.box, part.stamp);
    part.finish();
  }

  // Stepped jaw, cropped hair at the nape and a few uneven locks under the cap.
  shape(head, (box, stamp) => {
    box("S", -6, -3, -5, 12, 1, 10);
    box("S", -7, -2, -6, 14, 10, 12);
    box("H", -7, 0, 4, 14, 7, 3);
    box("H", -7, -1, 4, 14, 1, 2);
    box("H", -6, -2, 4, 12, 1, 2);
    for (const x of [-7, 5]) box("H", x, 2, -5, 2, 6, 11);
    stamp(
      [
        "HHHHHHHHHHHHHH",
        "HHHHHhhHHHHHHH",
        "HHHH..hHHH..HH",
        "HH.....HH....H",
        "H............H",
      ],
      -7,
      8,
      -6,
    );
    stamp(["PP........PP", ".....i......", "......ii...."], -6, 0, -6);
    // Flight cap with a stitched crown, ear flaps and two inset square lenses.
    box("a", -8, 7, -6, 16, 2, 13);
    box("A", -8, 9, -6, 16, 2, 13);
    box("A", -7, 11, -5, 14, 2, 11);
    box("Y", -5, 13, -4, 10, 1, 9);
    for (const x of [-4, 3]) box("Y", x, 12, -5, 1, 1, 10);
    box("L", -8, 8, -6, 16, 1, 13);
    for (const x of [-8, 7]) {
      box("a", x, 3, -3, 1, 6, 7);
      box("A", x, 1, -2, 1, 6, 4);
      box("Y", x, 4, -1, 1, 2, 2);
    }
    stamp(
      [
        ".LLL....LLL.",
        "LYYYL..LYYYL",
        "LYBgYLLYBgYL",
        "LYggY..YggYL",
        ".LLL....LLL.",
      ],
      -6,
      12,
      -7,
    );
    stamp(
      ["..a......a..", "..a......a..", "LLLLLLLLLLLL", "aaLLaaaaLLaa"],
      -6,
      11,
      6,
    );
    stamp(["...h...hh..", "..hh..hh...", "..........h"], -5, 5, 6);
  });
  // Thin pixel layer blinks around the eye line without changing the face outline.
  eyes.scale.z = 0.12;
  shape(eyes, (_box, stamp) => {
    stamp(["IW....IW", "II....II", "iI....iI"], -4, 1, -1);
  });
  shape(coat, (box, stamp) => {
    box("t", -5, 0, -3, 10, 2, 6);
    box("T", -5, 2, -3, 10, 8, 6);
    stamp(
      [
        "Lt..CC..tL",
        "Lt...C..tL",
        "L....C...L",
        "L....C.JJL",
        "L....C..JL",
        ".....C....",
        ".tt..C.tt.",
        ".....C....",
      ],
      -5,
      9,
      -3,
    );
    box("r", -4, 10, -3, 8, 2, 6);
    box("R", -4, 11, -3, 8, 1, 6);
    box("R", 2, 7, -4, 2, 4, 1);
    box("r", 3, 6, -4, 1, 1, 1);
  });
  shape(scarf, (box) => {
    box("r", -1, -4, 0, 2, 5, 1);
    box("R", -2, -3, 1, 2, 4, 1);
  });
  // Ochre book bag with a little paper-plane patch in the back view.
  shape(bag, (box, stamp) => {
    box("L", -4, -4, 0, 8, 8, 3);
    box("a", -4, -3, 3, 8, 6, 1);
    box("A", -4, 0, 3, 8, 4, 1);
    stamp([".....WW.", "...WWWC.", ".WWWWC..", "...WC..."], -4, 3, 3);
    box("L", -1, -3, 3, 2, 3, 1);
    box("Y", -1, -2, 3, 2, 1, 1);
  });
  const arms = [],
    legs = [];
  for (const side of [-1, 1]) {
    const arm = joint(coat, side * 6.5 - 0.5, 9, 0),
      hand = joint(arm, 0, -4, 0);
    shape(arm, (box) => {
      box("C", -1, -4, -2, 3, 5, 4);
      box("W", -1, -3, -2, 3, 4, 3);
      box("J", -1, 0, -2, 3, 1, 4);
    });
    shape(hand, (box) => {
      box("W", -1, -2, -2, 3, 3, 4);
      box("t", -1, -3, -2, 3, 1, 4);
      box("S", -1, -5, -2, 3, 2, 3);
    });
    arms.push({ arm, hand });
    const leg = joint(body, side * 2.5, 13),
      shin = joint(leg, 0, -5);
    shape(leg, (box) => {
      box("D", -2, -5, -2, 4, 6, 5);
      box("d", side === 1 ? 1 : -2, -3, -1, 1, 3, 3);
    });
    shape(shin, (box) => {
      box("D", -2, -5, -2, 4, 6, 5);
      box("d", -2, -5, -2, 4, 1, 5);
      box("W", -2, -7, -4, 4, 2, 7);
      box("C", -2, -8, -4, 4, 1, 7);
      box("R", -2, -7, 2, 4, 1, 1);
    });
    legs.push({ leg, shin });
  }
  cube.dispose();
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

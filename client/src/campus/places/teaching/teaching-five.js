import * as T from "three";
import { buildings } from "../../data/geography.js";
import { addLeafClusters } from "../../kit/site-furniture.js";
import { mappedDoors } from "../../data/entrances.js";

// BUAA's April 2021 completion report labels the southern entrance and the
// courtyard side separately from the adjacent five-storey First Laboratory.
// https://zwb.buaa.edu.cn/info/1289/3243.htm
// The OSM footprint and its three southern thresholds set the plan. Heights
// and facade modules are scaled from the photographs, not survey measurements.
export const teachingFiveId = "741501052";
const building = buildings.find((b) => b.id === teachingFiveId);
const ring = building.points;
const doors = mappedDoors[teachingFiveId];
const facing = ring.map(([x, z], i) => {
  const end = ring[(i + 1) % ring.length];
  const dx = end[0] - x,
    dz = end[1] - z;
  const length = Math.hypot(dx, dz);
  return {
    x: (x + end[0]) / 2,
    z: (z + end[1]) / 2,
    tx: dx / length,
    tz: dz / length,
    length,
    yaw: -Math.atan2(dz, dx),
  };
});
const front = facing[2],
  courtyard = facing[8];
function along(f, [x, z]) {
  return (x - f.x) * f.tx + (z - f.z) * f.tz;
}
function place(f, u, d) {
  return [f.x + f.tx * u - f.tz * d, f.z + f.tz * u + f.tx * d];
}
const entry = along(front, doors[0]);
const columnPositions = [-6.85, -2.28, 2.28, 6.85];
const screenPositions = [-10.05, 10.05];
const benchPositions = [-21.5, -5, 13.1];
const courtyardTrees = [-29.2, -11.4, 7.1, 24.4];
function rectangle(f, x, z, width, depth) {
  return [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ].map(([a, b]) => place(f, x + (a * width) / 2, z + (b * depth) / 2));
}
export const teachingFiveObstacles = [
  ...columnPositions.map((x) => rectangle(front, entry + x, 3.92, 0.82, 0.88)),
  ...screenPositions.map((x) => rectangle(front, entry + x, 1.85, 1.02, 3.5)),
  ...benchPositions.map((x) => rectangle(courtyard, x, 3.7, 4.7, 1.44)),
  ...benchPositions.map((x) =>
    rectangle(courtyard, x + 4.15, 3.73, 3.48, 1.41),
  ),
  ...courtyardTrees.map((x) => rectangle(courtyard, x, 5.23, 0.22, 0.22)),
].map((points) => ({ points }));

// Three shallow treads approach a continuous landing directly below the canopy.
const stairFront = 6.42,
  stairRun = 0.38,
  landingWidth = 22.6;
export function teachingFiveFloor(x, z) {
  const dx = x - front.x,
    dz = z - front.z;
  if (Math.abs(dx * front.tx + dz * front.tz - entry) > landingWidth / 2)
    return null;
  const d = -dx * front.tz + dz * front.tx;
  if (d < 0 || d > stairFront) return null;
  return 0.14 * Math.min(3, 1 + Math.floor((stairFront - d) / stairRun));
}

function drawnMaterial(w, h, paint) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  paint(canvas.getContext("2d"), w, h);
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  return new T.MeshLambertMaterial({ map: tex });
}

// Small repeated modules retain the individual powder-coated mullions, transoms
// and dark spandrels at ground level without thousands of separate draw calls.
function windowFinish(upper, variant) {
  return drawnMaterial(192, 192, (g, w, h) => {
    g.fillStyle = "#34393a";
    g.fillRect(0, 0, w, h);
    const bottom = upper ? 175 : 148;
    const glass = g.createLinearGradient(0, 0, w * 0.53, bottom);
    if (upper) {
      glass.addColorStop(0, "#839aa9");
      glass.addColorStop(0.58, "#7593a6");
      glass.addColorStop(1, "#a5b3b5");
    } else {
      glass.addColorStop(0, ["#6f8b99", "#81939b", "#728895"][variant]);
      glass.addColorStop(0.52, ["#6a8492", "#687e88", "#7b949f"][variant]);
      glass.addColorStop(1, "#404e51");
    }
    g.fillStyle = glass;
    g.fillRect(5, 4, w - 10, bottom - 4);
    // Original abstract reflections remain within the pane and its transom.
    g.save();
    g.beginPath();
    g.rect(5, 4, w - 10, bottom - 4);
    g.clip();
    for (let k = 0; k < 7; k++) {
      const x = k * 38 - variant * 17,
        y = bottom - 14 - ((k * 19 + variant * 33) % 37);
      g.fillStyle = "rgba(55,65,63,.16)";
      g.fillRect(x, y, 32, 60);
      g.fillStyle = "rgba(190,199,191,.19)";
      g.fillRect(x, y, 32, 2);
    }
    for (const x of [17 + variant * 7, 112 + variant * 5]) {
      g.fillStyle = "rgba(215,226,226,.12)";
      g.fillRect(x, 4, 2, bottom - 4);
    }
    g.restore();
    g.fillStyle = "#343d41";
    g.fillRect(0, bottom, w, h - bottom);
    for (let y = bottom + 3; y < h - 3; y += 3) {
      g.fillStyle = y % 2 ? "#3e4749" : "#394245";
      g.fillRect(4, y, w - 8, 1);
    }
    const bars = upper ? [0.57] : [0.2, 0.51, 0.81];
    for (const f of bars) {
      g.fillStyle = "#354044";
      g.fillRect(w * f - 1.5, 4, 2.7, bottom - 4);
      g.fillStyle = "#879396";
      g.fillRect(w * f + 1.2, 5, 1, bottom - 6);
    }
    g.fillStyle = "#414b4c";
    g.fillRect(4, upper ? 38 : 34, w - 8, 2.5);
    g.fillStyle = "#9ca4a0";
    g.fillRect(4, upper ? 41 : 37, w - 8, 1);
    g.fillStyle = "#252f31";
    g.fillRect(0, h - 3, w, 3);
  });
}
function plaque() {
  return drawnMaterial(100, 414, (g, w, h) => {
    g.fillStyle = "#4d413c";
    g.fillRect(0, 0, w, h);
    g.strokeStyle = "#a18b70";
    g.lineWidth = 3;
    g.strokeRect(4, 4, w - 8, h - 8);
    g.fillStyle = "#efddbb";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.font = '58px "Noto Serif CJK SC","SimSun",serif';
    [..."五号楼"].forEach((ch, i) => g.fillText(ch, 50, 128 + 76 * i));
    g.font = "15px Arial";
    g.fillText("L15", 50, 40);
  });
}

export function addTeachingFive(scene) {
  const group = new T.Group();
  group.name = "五号楼（学院路）";
  scene.add(group);
  const body = new T.Shape(ring.map(([x, z]) => new T.Vector2(x, -z)));
  const height = 17.75;
  const shell = new T.ExtrudeGeometry(body, {
    depth: height,
    bevelEnabled: false,
  });
  shell.rotateX(-Math.PI / 2);
  const wall = new T.Mesh(shell, [
    new T.MeshLambertMaterial({ color: "#b6b8ae" }),
    new T.MeshLambertMaterial({ color: "#e6e2d3" }),
  ]);
  wall.castShadow = wall.receiveShadow = true;
  group.add(wall);

  const blocks = [],
    panes = new Map(),
    plain = new T.MeshLambertMaterial();
  const glass = [false, true].map((upper) =>
    [0, 1, 2].map((v) => windowFinish(upper, v)),
  );
  const sign = plaque();
  const cream = "#e6e2d3",
    cornice = "#e9e6d8",
    inner = "#c8c7b9",
    joint = "#a0a097";
  const metal = "#565d5b",
    granite = "#c7c5bc",
    reveal = "#72776e",
    charcoal = "#374044";
  function box(f, u, y, d, w, h, thick, color, pitch = 0) {
    const [x, z] = place(f, u, d);
    blocks.push({ x, y, z, w, h, d: thick, yaw: f.yaw, pitch, color });
  }
  function face(f, u, y, d, w, h, material) {
    const [x, z] = place(f, u, d);
    if (!panes.has(material)) panes.set(material, []);
    panes.get(material).push({ x, y, z, w, h, yaw: f.yaw });
  }
  function band(f, y, h, d, color, width = f.length, center = 0) {
    box(f, center, y, d / 2, width, h, d, color);
  }
  function window(f, u, y, w, h, top, v) {
    box(f, u, y, 0.07, w + 0.16, h + 0.17, 0.15, reveal);
    face(f, u, y, 0.153, w, h, glass[Number(top)][v % 3]);
    box(f, u, y - h / 2 - 0.04, 0.145, w + 0.28, 0.09, 0.3, inner);
  }
  function bracket(f, u, y, d, small = false) {
    const s = small ? 0.78 : 1;
    box(f, u, y + 0.07, d + 0.07, 0.22 * s, 0.22 * s, 0.21 * s, inner);
    box(f, u, y + 0.23 * s, d + 0.17 * s, 0.36 * s, 0.14 * s, 0.37 * s, cream);
    box(
      f,
      u,
      y + 0.32 * s,
      d + 0.27 * s,
      0.47 * s,
      0.08 * s,
      0.54 * s,
      cornice,
    );
  }
  function panelJoint(f, u, y, h) {
    box(f, u, y, 0.014, 0.018, h, 0.035, joint);
  }

  for (let edge = 0; edge < facing.length; edge++) {
    const f = facing[edge],
      isFront = edge === 2,
      isCourt = edge === 8;
    const n = Math.max(2, Math.round(f.length / 4.53)),
      each = f.length / n;
    const endReturn = [1, 3, 7, 9].includes(edge);
    band(f, 0.2, 0.36, 0.18, inner);
    for (const y of [4.57, 9.1, 13.45]) {
      band(f, y, 0.062, 0.12, joint);
      band(f, y + 0.12, 0.15, 0.18, cream);
    }
    // This continuous frieze separates the lower square grid from the denser
    // fourth-storey window rhythm, also evident on the north courtyard photo.
    band(f, 13.78, 0.32, 0.26, cream);
    band(f, 13.97, 0.11, 0.31, inner);
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) * each - f.length / 2,
        main = isFront && Math.abs(u - entry) < 8;
      const minor =
        isFront &&
        doors
          .slice(1)
          .some((door) => Math.abs(u - along(f, door)) < each * 0.52);
      // The photographed recessed sides of the east/west wings include broad
      // areas of uninterrupted cladding on the short returns.
      const blind = endReturn && i === 0;
      if (!blind) {
        for (let level = 0; level < 3; level++) {
          if ((main && level < 2) || (minor && level === 0)) continue;
          const centeredWidth = each * (isFront || isCourt ? 0.7 : 0.66);
          window(
            f,
            u,
            0.56 + level * 4.48 + 1.78,
            centeredWidth,
            3.54,
            false,
            (edge + i + level) % 3,
          );
        }
        for (const offset of [-0.25, 0.25]) {
          window(
            f,
            u + each * offset,
            15.48,
            each * 0.31,
            2.21,
            true,
            (i + edge) % 3,
          );
        }
      }
      panelJoint(f, u - each / 2, 8.52, 16.64);
      panelJoint(f, u, 13.92, 0.35);
      if (blind) panelJoint(f, u, 8.45, 16.35);
      // Alternating wide, inset cladding strips to the sides of the lower lights.
      if (!endReturn)
        box(f, u - each / 2, 6.93, 0.084, 0.17, 13.51, 0.17, cream);
      for (const offset of [-0.25, 0.25])
        bracket(f, u + each * offset, 16.88, 0.17);
    }
    band(f, 16.84, 0.16, 0.32, inner);
    band(f, 17.43, 0.21, 0.79, inner, f.length + 0.32);
    band(f, 17.62, 0.19, 1.01, cornice, f.length + 0.55);
    band(f, 17.77, 0.1, 1.09, cornice, f.length + 0.65);
    band(f, 17.84, 0.065, 1.07, "#9b9f95", f.length + 0.6);
    // Inner flashing, set back from the outer cornice, closes the flat roof.
    box(f, 0, 17.86, -0.12, f.length, 0.23, 0.24, "#c6c8bd");
  }
  function glazedDoors(f, x, count, y0, doorW) {
    const w = count * doorW;
    box(f, x, y0 + 1.61, 0.15, w + 0.14, 3.24, 0.26, charcoal);
    for (let i = 0; i < count; i++) {
      const u = x + (i - (count - 1) / 2) * doorW;
      box(f, u, y0 + 1.26, 0.302, doorW - 0.095, 2.47, 0.045, "#566970");
      for (const a of [-0.46, 0.46])
        box(f, u + a * doorW, y0 + 1.27, 0.362, 0.048, 2.53, 0.085, metal);
      for (const y of [0.17, 1.02, 2.54])
        box(f, u, y0 + y, 0.37, doorW, 0.08, 0.075, metal);
      box(
        f,
        u + (i % 2 ? -0.3 : 0.3) * doorW,
        y0 + 1.16,
        0.422,
        0.037,
        0.47,
        0.1,
        "#c6c6b9",
      );
    }
    for (const y of [2.61, 3.15])
      box(f, x, y0 + y, 0.285, w, 0.09, 0.17, metal);
    for (const u of [-0.25, 0.25])
      box(f, x + u * w, y0 + 2.91, 0.28, 0.04, 0.55, 0.12, metal);
  }
  for (let i = 1; i < doors.length; i++) {
    const u = along(front, doors[i]);
    glazedDoors(front, u, 2, 0.1, 1.01);
    box(front, u, 3.45, 0.58, 2.76, 0.16, 1.16, cream);
    box(front, u, 0.07, 0.61, 2.66, 0.14, 1.22, granite);
  }

  // South front: a two-storey shadowed entrance behind four freestanding
  // square columns, two solid returns and a projecting dentilled canopy.
  box(front, entry, 4, 0.085, 18.5, 7.5, 0.18, charcoal);
  for (const u of [-4.57, 0, 4.57]) {
    const c = entry + u;
    glazedDoors(front, c, 4, 0.42, 0.84);
    face(front, c, 5.72, 0.2, 3.69, 3.14, glass[0][0]);
    box(front, c, 4.05, 0.24, 3.92, 0.35, 0.31, charcoal);
  }
  for (const u of columnPositions) {
    box(front, entry + u, 4.12, 0.24, 0.43, 7.75, 0.45, metal);
    box(front, entry + u, 4.24, 3.92, 0.82, 7.64, 0.88, cream);
    box(front, entry + u, 0.56, 3.92, 0.96, 0.25, 1, inner);
    box(front, entry + u, 7.91, 3.92, 1.01, 0.29, 1.1, inner);
    box(front, entry + u, 8.1, 3.92, 1.16, 0.13, 1.21, cornice);
    box(front, entry + u, 7.74, 4.369, 0.23, 0.23, 0.036, reveal);
  }
  for (const u of screenPositions) {
    box(front, entry + u, 4.34, 1.85, 1.02, 7.84, 3.5, cream);
    for (const y of [1.72, 3.03, 5.33, 6.6]) {
      box(front, entry + u, y, 3.609, 1.02, 0.028, 0.038, joint);
    }
    box(front, entry + u, 4.35, 3.624, 0.7, 1.45, 0.04, metal);
  }
  box(front, entry, 8.31, 2.38, 22.55, 0.42, 4.76, cream);
  box(front, entry, 8.62, 2.52, 22.89, 0.22, 5.04, inner);
  box(front, entry, 8.81, 2.65, 23.18, 0.17, 5.3, cornice);
  box(front, entry, 8.938, 2.67, 23.28, 0.085, 5.34, cornice);
  for (let i = -12; i <= 12; i++)
    bracket(front, entry + i * 0.88, 8.08, 4.71, true);
  for (let i = 0; i < 3; i++) {
    const d = stairFront - i * stairRun,
      h = 0.14 * (i + 1);
    box(front, entry, h / 2, d / 2, landingWidth, h, d, granite);
    box(
      front,
      entry,
      h - 0.015,
      d - 0.048,
      landingWidth,
      0.037,
      0.11,
      "#d8d5c9",
    );
  }
  face(front, entry + 2.28, 4.21, 4.375, 0.4, 1.76, sign);

  // The low red-brown seats in the northern courtyard are broad sloped
  // timber profiles. Their positions here follow the space between the rear
  // wall and mapped east–west path, and are approximate.
  const seatProfile = new T.Shape();
  seatProfile.moveTo(2.99, 0.05);
  for (const [depth, y] of [
    [4.415, 0.05],
    [4.415, 0.445],
    [3.95, 0.445],
    [3.406, 0.758],
    [2.99, 0.758],
  ])
    seatProfile.lineTo(depth, y);
  seatProfile.closePath();
  const endShape = new T.ShapeGeometry(seatProfile),
    endWood = new T.MeshLambertMaterial({
      color: "#a77360",
      side: T.DoubleSide,
    });
  for (const x of benchPositions) {
    for (const side of [-1, 1]) {
      const cap = new T.Mesh(endShape, endWood);
      const [px, pz] = place(courtyard, x + side * 2.347, 0);
      cap.rotation.y = courtyard.yaw - Math.PI / 2;
      cap.position.set(px, 0, pz);
      cap.receiveShadow = true;
      group.add(cap);
    }
    const finish = ["#b77b69", "#b47a6a", "#bd8671", "#ad7668", "#bd826d"];
    const module = 4.7 / 32;
    // Continuous timber slats wrap the front, seat, sloping back and top.
    box(courtyard, x, 0.215, 3.7, 4.68, 0.42, 1.41, "#6f4e45");
    for (let i = 0; i < 32; i++) {
      const u = x + (i - 15.5) * module,
        wood = finish[(i * 7 + Math.floor(i / 5)) % finish.length],
        w = module - 0.0065;
      box(courtyard, u, 0.235, 4.411, w, 0.445, 0.04, wood);
      box(courtyard, u, 0.456, 4.18, w, 0.045, 0.5, wood);
      box(courtyard, u, 0.62, 3.681, w, 0.053, 0.633, wood, 0.51);
      box(courtyard, u, 0.775, 3.202, w, 0.05, 0.448, wood);
      box(courtyard, u, 0.383, 2.99, w, 0.764, 0.038, wood);
    }
  }

  // In both photographs, stone paving runs against the facade. Hedges flank
  // the south steps; the north court has staggered timber seats, planting
  // pockets and young, open-canopy deciduous trees.
  box(front, entry, 0.026, 4.65, 24, 0.052, 9.3, "#c6c7bb");
  const southBeds = [
    [-34.7, 4.25],
    [-22.0, 14.0],
    [21.8, 14.0],
    [35.5, 4.1],
  ];
  const leaves = [],
    branches = [];
  const seed = (i) => (Math.sin(i * 127.1 + 311.7) * 43758.5453) % 1;
  function leaf(f, u, y, d, w, h, t, color, angle = 0) {
    const [x, z] = place(f, u, d);
    leaves.push({ x, y, z, w, h, d: t, angle, color });
  }
  for (const u of benchPositions) {
    const center = u + 4.15;
    box(courtyard, center, 0.075, 3.73, 3.48, 0.15, 1.41, "#b7b7ac");
    box(courtyard, center, 0.15, 3.73, 3.36, 0.04, 1.3, "#665e4e");
    for (let j = 0; j < 55; j++) {
      const x = center + Math.abs(seed(j + u)) * 3.12 - 1.56;
      const z = 3.73 + Math.abs(seed(j + u + 11)) * 1.12 - 0.56;
      const h = 0.16 + Math.abs(seed(j + 0.3)) * 0.15;
      leaf(
        courtyard,
        x,
        0.18 + h * 0.55,
        z,
        0.17,
        h,
        0.16,
        ["#63804d", "#91a364", "#607548", "#788c50"][j % 4],
        j,
      );
      if (j % 3 === 0)
        leaf(
          courtyard,
          x,
          0.19 + h * 1.33,
          z,
          0.085,
          0.049,
          0.092,
          ["#bb8ca5", "#b8a789", "#c698ac"][Math.floor(j / 3) % 3],
          j,
        );
    }
  }
  for (const [u, width] of southBeds) {
    box(front, u, 0.085, 1.28, width + 0.24, 0.17, 1.94, "#bdbfb0");
    box(front, u, 0.169, 1.28, width, 0.023, 1.71, "#7f806d");
    const count = Math.ceil(width / 0.62);
    for (let j = 0; j < count; j++) {
      const variation = Math.abs(seed(j + u)),
        pos = u - width / 2 + ((j + 0.5) * width) / count;
      leaf(
        front,
        pos,
        0.46,
        1.31,
        0.82,
        0.48 + variation * 0.09,
        0.84,
        ["#4e6746", "#586c48", "#64774d"][j % 3],
        variation,
      );
    }
  }
  box(courtyard, 0, 0.027, 3.25, courtyard.length, 0.054, 6.5, "#c0c2b9");
  for (let u = -37.6; u < 38; u += 2.1)
    box(courtyard, u, 0.056, 3.25, 0.018, 0.003, 6.5, "#9ca399");
  for (const d of [1.43, 3.47, 5.5])
    box(courtyard, 0, 0.056, d, courtyard.length, 0.003, 0.018, "#9ca399");
  function branch(f, u, y, d, du, dy, dd, r) {
    const [ax, az] = place(f, u, d),
      [bx, bz] = place(f, u + du, d + dd);
    branches.push({
      a: new T.Vector3(ax, y, az),
      b: new T.Vector3(bx, y + dy, bz),
      r,
    });
  }
  for (const [i, u] of courtyardTrees.entries()) {
    const d = 5.23;
    box(courtyard, u, 0.08, d, 3.42, 0.16, 2.33, "#b2b5a8");
    box(courtyard, u, 0.165, d, 3.23, 0.025, 2.14, "#85816a");
    branch(courtyard, u, 0.17, d, 0.1, 5.86, 0.06, 0.088);
    for (let j = 0; j < 6; j++) {
      const angle = j * 2.4 + i * 0.7,
        h = 2.3 + j * 0.49;
      const du = Math.cos(angle) * (1.08 - j * 0.09),
        dd = Math.sin(angle) * (1.01 - j * 0.07);
      branch(
        courtyard,
        u + 0.04,
        h,
        d + 0.035,
        du * 0.78,
        1.31,
        dd * 0.78,
        0.047,
      );
      leaf(
        courtyard,
        u + du * 0.86,
        h + 1.81,
        d + dd * 0.86,
        0.96,
        0.97,
        0.91,
        ["#80905d", "#8d9b68", "#6f8354", "#81975e"][(i + j) % 4],
        angle,
      );
    }
    leaf(courtyard, u + 0.09, 7.02, d + 0.05, 0.82, 0.96, 0.85, "#91a26b", i);
    for (let j = 0; j < 7; j++)
      leaf(
        courtyard,
        u - 1.24 + j * 0.4,
        0.34,
        d + 0.68,
        0.4,
        0.27,
        0.36,
        j % 2 ? "#849264" : "#75865e",
        j,
      );
  }

  const vegetationTransform = new T.Object3D(),
    vegetationColor = new T.Color();
  addLeafClusters(
    group,
    leaves.filter((b) => b.y > 2),
  );
  const groundLeaves = leaves.filter((b) => b.y <= 2);
  const hedge = new T.InstancedMesh(
    new T.IcosahedronGeometry(1, 0),
    new T.MeshLambertMaterial({ flatShading: true }),
    groundLeaves.length,
  );
  for (const [i, b] of groundLeaves.entries()) {
    vegetationTransform.position.set(b.x, b.y, b.z);
    vegetationTransform.rotation.set(0.12, b.angle, 0.08);
    vegetationTransform.scale.set(b.w, b.h, b.d);
    vegetationTransform.updateMatrix();
    hedge.setMatrixAt(i, vegetationTransform.matrix);
    hedge.setColorAt(i, vegetationColor.set(b.color));
  }
  hedge.castShadow = hedge.receiveShadow = true;
  group.add(hedge);
  const wood = new T.InstancedMesh(
    new T.CylinderGeometry(0.72, 1, 1, 6),
    new T.MeshLambertMaterial({ color: "#86755c" }),
    branches.length,
  );
  const vertical = new T.Vector3(0, 1, 0),
    delta = new T.Vector3();
  for (const [i, b] of branches.entries()) {
    delta.subVectors(b.b, b.a);
    vegetationTransform.position.addVectors(b.a, b.b).multiplyScalar(0.5);
    vegetationTransform.scale.set(b.r, delta.length(), b.r);
    vegetationTransform.quaternion.setFromUnitVectors(
      vertical,
      delta.normalize(),
    );
    vegetationTransform.updateMatrix();
    wood.setMatrixAt(i, vegetationTransform.matrix);
  }
  wood.castShadow = true;
  group.add(wood);

  const unit = new T.BoxGeometry(),
    quad = new T.PlaneGeometry(),
    transform = new T.Object3D();
  const mesh = new T.InstancedMesh(unit, plain, blocks.length);
  const color = new T.Color();
  for (const [i, b] of blocks.entries()) {
    transform.position.set(b.x, b.y, b.z);
    transform.rotation.set(b.pitch, b.yaw, 0, "YXZ");
    transform.scale.set(b.w, b.h, b.d);
    transform.updateMatrix();
    mesh.setMatrixAt(i, transform.matrix);
    mesh.setColorAt(i, color.set(b.color));
  }
  mesh.castShadow = mesh.receiveShadow = true;
  group.add(mesh);
  for (const [material, rects] of panes) {
    const windows = new T.InstancedMesh(quad, material, rects.length);
    for (const [i, r] of rects.entries()) {
      transform.position.set(r.x, r.y, r.z);
      transform.rotation.set(0, r.yaw, 0);
      transform.scale.set(r.w, r.h, 1);
      transform.updateMatrix();
      windows.setMatrixAt(i, transform.matrix);
    }
    windows.receiveShadow = true;
    group.add(windows);
  }
  return group;
}

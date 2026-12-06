import * as T from "three";
import { BusStopDetails, mergeBusGeometry } from "../places/newmain/newmain-bus-geometry.ts";
import { newMainBusStopPlan } from "../places/newmain/newmain-bus-stop-plan.ts";
import { coachBlue, coachSideAtlas, coachWhite, plateTexture, routeTexture } from "../places/newmain/newmain-coach-livery.ts";
import { shuttleSeats } from "./routes.ts";

type Vertex = [number, number, number];
type CoachSection = [y: number, front: number, rear: number, halfWidth: number, nose: number, tail: number];
const { coach } = newMainBusStopPlan;
const axles = [-3.44, 3.52];
const archRadius = 0.545;
const wheelY = coach.wheelRadius;
const half = coach.width / 2;
const doorWest = -5.11, doorEast = -4.03;
const sections: CoachSection[] = [
  [coach.sill, -5.62, 5.67, half, 0.49, 0.46],
  [0.67, -5.86, 5.86, half, 0.51, 0.40],
  [1.09, -5.90, 5.90, half, 0.48, 0.32],
  [1.31, -5.88, 5.90, half, 0.41, 0.28],
  [1.47, -5.85, 5.89, half, 0.36, 0.28],
  [2.83, -5.67, 5.84, half, 0.34, 0.27],
  [2.98, -5.58, 5.81, half, 0.32, 0.28],
  [3.15, -5.48, 5.75, 1.25, 0.34, 0.29],
  [3.26, -5.35, 5.63, 1.17, 0.36, 0.28],
  [coach.roof, -5.19, 5.51, 1.08, 0.34, 0.26],
];
const sideTop = 2.98;
const sillLine = 1.99;
const doorCenter = (doorWest + doorEast) / 2;

function ring([y, f, r, w, nose, tail]: CoachSection): Vertex[] {
  return [
    [f + nose, y, -w], [r - tail, y, -w], [r - 0.075, y, -w + 0.19],
    [r, y, -0.41], [r, y, 0.41], [r - 0.075, y, w - 0.19], [r - tail, y, w],
    [f + nose, y, w], [f + 0.09, y, w - 0.24], [f, y, 0.42],
    [f, y, -0.42], [f + 0.09, y, -w + 0.24],
  ];
}

function polygon(points: Vertex[]) {
  const positions: number[] = [];
  for (let i = 1; i < points.length - 1; i++) positions.push(...points[0]!, ...points[i]!, ...points[i + 1]!);
  const g = new T.BufferGeometry().setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  g.computeVertexNormals();
  return g;
}

function sectionAt(y: number) {
  const i = sections.findIndex(([height]) => height >= y);
  if (i < 1) return i === 0 ? sections[0]! : sections.at(-1)!;
  const a = sections[i - 1]!, b = sections[i]!;
  const t = (y - a[0]) / (b[0] - a[0]);
  return a.map((v, j) => T.MathUtils.lerp(v, b[j]!, t)) as CoachSection;
}

function nosePoint(y: number, z: number, outset: number): Vertex {
  const [, f, , w, nose] = sectionAt(y);
  const side = Math.abs(z), corner = w - 0.24;
  const dx = side <= corner ? 0.09 * Math.max(0, (side - 0.42) / (corner - 0.42)) :
    0.09 + (nose - 0.09) * (side - corner) / 0.24;
  return [f + dx - outset, y, z];
}

function arch(x: number): T.Vector2[] {
  const start = Math.asin((coach.sill - wheelY) / archRadius);
  return Array.from({ length: 15 }, (_, i) => {
    const t = start + (Math.PI - 2 * start) * i / 14;
    return new T.Vector2(x - archRadius * Math.cos(t), wheelY + archRadius * Math.sin(t));
  });
}

function sideBody(north: boolean, openWindows: boolean) {
  const skim = sections.filter(([y]) => y <= sideTop);
  const front = skim.map(([y, f, , , nose]) => new T.Vector2(f + nose, y));
  const rear = skim.map(([y, , r, , , tail]) => new T.Vector2(r - tail, y));
  const topDoor = new T.Vector2(doorWest, sideTop), bottomDoor = new T.Vector2(doorWest, coach.sill);
  const main = [
    ...(north ? [new T.Vector2(doorEast, coach.sill)] : front.slice(0, 1)),
    ...axles.flatMap(arch), ...rear.slice(0, 1), ...rear.slice(1),
    ...(north ? [new T.Vector2(doorEast, sideTop)] : front.slice(1).reverse()),
  ];
  const shapes = north ? [main, [front[0]!, bottomDoor, topDoor, ...front.slice(1).reverse()]] : [main];
  return mergeBusGeometry(shapes.map((points) => {
    // 裙板继续使用原车身贴图，窗带从面片轮廓中剪掉。
    const profile = openWindows ? points.map(({ x, y }) => new T.Vector2(x, Math.min(y, sillLine))) : points;
    const g = new T.ShapeGeometry(new T.Shape(profile));
    const position = g.getAttribute("position"), uv = g.getAttribute("uv");
    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i), y = position.getY(i), u = 0.5 + x / coach.length;
      const rowV = (y - coach.sill) / (coach.roof - coach.sill);
      uv.setXY(i, north ? 1 - u : u, (1 + rowV * 510) / 1024 + (north ? 0 : 0.5));
    }
    if (north) {
      const indices = g.getIndex()!;
      for (let i = 0; i < indices.count; i += 3) {
        const current = indices.getX(i + 1);
        indices.setX(i + 1, indices.getX(i + 2)); indices.setX(i + 2, current);
      }
    }
    g.translate(0, 0, north ? -half : half);
    g.computeVertexNormals();
    return g;
  }));
}

function bodyShell(solid: BusStopDetails) {
  const glass: T.BufferGeometry[] = [];
  const outlines = sections.map(ring);
  for (let row = 1; row < outlines.length; row++) {
    const low = outlines[row - 1]!, high = outlines[row]!;
    for (let i = 0; i < low.length; i++) {
      if ((i === 0 || i === 6) && high[0]![1] <= sideTop) continue;
      const j = (i + 1) % low.length;
      const face = polygon([low[i]!, high[i]!, high[j]!, low[j]!]);
      if (i > 6 && row === 5) {
        glass.push(face);
      } else {
        const rearGlass = i >= 2 && i <= 4 && row === 5;
        const cornerGlass = (i === 1 || i === 5) && row === 5;
        const frame = i > 6 && row === 6;
        const blue = i > 6 ? row === 1 : row <= 2;
        const color = rearGlass ? "#252c31" : cornerGlass || frame ? "#1b282f" :
          blue ? (row === 1 ? coachBlue : "#2165b3") : coachWhite;
        solid.geometry(face, color);
      }
    }
  }
  solid.geometry(polygon(outlines.at(-1)!.slice().reverse()), coachWhite);
  solid.geometry(polygon(outlines[0]!), "#353a3e");
  for (const x of axles) {
    const opening = arch(x);
    for (let i = 1; i < opening.length; i++) {
      const a = opening[i - 1]!, b = opening[i]!;
      for (const s of [-1, 1]) {
        const panel: Vertex[] = [
          [a.x, a.y, s * half], [b.x, b.y, s * half], [b.x, b.y, s * (half - 0.24)], [a.x, a.y, s * (half - 0.24)],
        ];
        solid.geometry(polygon(s > 0 ? panel : panel.reverse()), "#262d32");
      }
    }
  }
  return glass;
}

function cabin(solid: BusStopDetails, lights: BusStopDetails) {
  solid.box(0.66, 0.99, 0, 9.42, 0.06, 2.26, "#262b30");
  solid.box(-4.65, 0.99, 0.43, 1.26, 0.06, 1.4, "#262b30");
  solid.box(0.61, 1.022, 0, 9.46, 0.004, 0.55, "#383c41");
  solid.box(0.05, 3.025, 0, 10.40, 0.05, 2.21, "#555b61");
  solid.box(5.40, 2.04, 0, 0.09, 1.98, 2.40, "#333c43");
  solid.box(0, 2.94, 0, 8.88, 0.10, 0.33, "#687277");
  for (const side of [-1, 1]) {
    solid.box(0.65, 1.55, side * 1.16, 9.44, 0.87, 0.08, "#39434d");
    solid.box(0.32, 1.04, side * 0.28, 8.96, 0.034, 0.022, "#89959c");
    solid.box(0.45, 2.83, side * 0.98, 8.94, 0.08, 0.44, "#5c646c");
    solid.box(0.45, 2.85, side * 0.76, 8.94, 0.10, 0.036, "#a0aab0");
    lights.box(0.32, 2.877, side * 0.54, 8.97, 0.018, 0.025, "#f7e7c5");
    for (let row = 0; row < 8; row++) {
      const x = -3.44 + row * 1.04;
      solid.box(x, 1.15, side * 0.81, 0.44, 0.26, 0.55, "#252d36");
      lights.box(x, 2.788, side * 0.85, 0.11, 0.012, 0.052, "#fff5e0");
    }
  }
  for (const { x, z } of shuttleSeats) {
    solid.box(x, 1.36, z, 0.52, 0.15, 0.361, "#28384a");
    solid.box(x + 0.26, 1.72, z, 0.13, 0.68, 0.355, "#344e68");
    solid.box(x + 0.28, 2.084, z, 0.14, 0.24, 0.30, "#b8b2a6");
    solid.box(x + 0.03, 1.565, z - Math.sign(z) * 0.178, 0.45, 0.045, 0.035, "#242c34");
  }
}

function windowBand(side: number, solid: BusStopDetails) {
  const start = side < 0 ? doorEast : -5.24;
  const end = 5.53;
  const count = side < 0 ? 7 : 8;
  const step = (end - start) / count;
  const thickness = 0.037;
  const z = side * half;
  for (const y of [sillLine + 0.026, 2.954])
    solid.box((start + end) / 2, y, z - side * 0.024, end - start, 0.06, 0.053, "#252f39");
  for (let column = 0; column <= count; column++) {
    const x = start + column * step;
    solid.box(x, 2.48, z - side * 0.024, thickness, 0.96, 0.056, "#253039");
    if (column === count) continue;
    for (const offset of [0.046, 0.069, 0.093, 0.118, 0.141]) {
      solid.box(x + offset, 2.52, z - side * 0.065, 0.019, 0.79,
        offset === 0.069 || offset === 0.118 ? 0.04 : 0.026, "#546579");
    }
  }
  const glass = new T.PlaneGeometry(end - start, 0.91)
    .rotateY(side < 0 ? Math.PI : 0).translate((start + end) / 2, 2.48, z - side * 0.009);
  // 两端的肩线斜面与裙板共用外壳，窗带边界留出完整的前后窗框。
  if (side > 0) solid.box(-5.285, 2.48, z - 0.023, 0.097, 0.96, 0.055, "#27313d");
  return glass;
}

function makeWheel() {
  const solid = new BusStopDetails();
  const profile = [[0.289, -0.139], [0.40, -0.15], [0.474, -0.127], [0.5, -0.095],
    [0.5, 0.095], [0.474, 0.127], [0.40, 0.15], [0.289, 0.139], [0.289, -0.139]];
  solid.geometry(new T.LatheGeometry(profile.map(([r, d]) => new T.Vector2(r, d)), 20)
    .rotateX(Math.PI / 2), "#24282c");
  const cylinder = (x: number, y: number, z: number, radius: number, depth: number, color: string, n = 16) =>
    solid.geometry(new T.CylinderGeometry(radius, radius, depth, n).rotateX(Math.PI / 2).translate(x, y, z), color);
  for (const s of [-1, 1]) {
    cylinder(0, 0, s * 0.106, 0.292, 0.087, "#aab0b1");
    cylinder(0, 0, s * 0.154, 0.227, 0.014, "#555f65");
    cylinder(0, 0, s * 0.169, 0.102, 0.058, "#b2b9bb");
    for (let i = 0; i < 6; i++) {
      const t = i * Math.PI / 3;
      cylinder(Math.cos(t) * 0.159, Math.sin(t) * 0.159, s * 0.165, 0.024, 0.024, "#c0c4c3", 6);
    }
  }
  return solid.merge();
}

function hardware(solid: BusStopDetails, lights: BusStopDetails, door: BusStopDetails, interior: BusStopDetails) {
  const box = (x: number, y: number, z: number, w: number, h: number, d: number, color: string) =>
    solid.box(x, y, z, w, h, d, color);
  const beam = (a: Vertex, b: Vertex, radius: number, color: string, batch = solid) => {
    const direction = new T.Vector3(...b).sub(new T.Vector3(...a));
    const rotation = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), direction.clone().normalize());
    batch.geometry(new T.CylinderGeometry(radius, radius, direction.length(), 7)
      .applyQuaternion(rotation).translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), color);
  };
  // 低风阻空调罩沿长度方向上扬，顶盖最高 3.54 m。
  const fairing = new T.Shape();
  fairing.moveTo(-1.20, 3.30); fairing.lineTo(2.30, 3.30);
  fairing.quadraticCurveTo(2.09, 3.54, 1.83, 3.54);
  fairing.lineTo(-0.68, 3.54);
  fairing.quadraticCurveTo(-0.98, 3.54, -1.20, 3.30);
  solid.geometry(new T.ExtrudeGeometry(fairing, { depth: 1.75, bevelEnabled: false, curveSegments: 4 })
    .translate(0, -0.001, -0.875), coachWhite);
  for (let j = 0; j < 12; j++) box(0.48 + j * 0.116, 3.429, 0.876, 0.074, 0.046, 0.009, "#83959e");
  for (const x of [-3.05, 3.78]) {
    box(x, 3.318, 0, 0.66, 0.039, 0.68, "#bec5c7");
    box(x, 3.347, 0, 0.57, 0.032, 0.60, coachWhite);
  }
  for (const s of [-1, 1]) {
    const marker = nosePoint(3.19, s * 0.86, 0)[0];
    box(marker + 0.017, 3.19, s * 0.86, 0.079, 0.051, 0.14, "#52473b");
    box(5.60, 3.227, s * 0.94, 0.080, 0.060, 0.14, "#572a32");
    lights.box(marker - 0.024, 3.19, s * 0.86, 0.013, 0.031, 0.112, "#ffb84d");
    lights.box(5.641, 3.227, s * 0.94, 0.012, 0.036, 0.112, "#e84545");
  }

  for (const x of axles) for (const side of [-1, 1])
    box(x + 0.56, 0.31, side * 1.087, 0.062, 0.57, 0.29, "#272d31");

  // 右门留下实际开口，玻璃后方是两级踏步和黄色扶手。
  interior.box(doorCenter, 0.57, -0.73, 1.08, 0.19, 0.97, "#38434b");
  interior.box(doorCenter, 0.71, -0.70, 1.03, 0.12, 0.62, "#646761");
  interior.box(doorCenter, 0.86, -0.61, 1.02, 0.17, 0.38, "#626765");
  for (const [y, z] of [[0.766, -1.009], [0.946, -0.799]] as const)
    interior.box(doorCenter, y, z, 0.99, 0.016, 0.024, "#e2bf63");
  door.box(doorCenter, 0.585, -half + 0.022, 1.03, 0.33, 0.039, coachBlue);
  for (const x of [doorWest + 0.026, doorEast - 0.026])
    door.box(x, 1.78, -half + 0.013, 0.050, 2.38, 0.043, "#202b32");
  for (const y of [0.77, 2.941])
    door.box(doorCenter, y, -half + 0.013, 1.06, 0.074, 0.042, "#202b32");
  door.box(doorWest + 0.07, 1.34, -half - 0.013, 0.035, 0.21, 0.027, "#8e999b");
  beam([-4.27, 0.92, -0.96], [-4.27, 1.47, -0.96], 0.024, "#dbae55", interior);
  beam([-4.27, 1.47, -0.96], [-4.21, 1.75, -0.66], 0.024, "#dbae55", interior);
  interior.box(-4.95, 1.26, 0.37, 0.98, 0.36, 1.54, "#454d51");
  interior.box(-5.27, 1.471, 0.06, 0.96, 0.075, 1.89, "#273238");
  interior.box(-4.59, 1.33, 0.64, 0.53, 0.15, 0.49, "#344653");
  interior.box(-4.64, 1.15, 0.62, 0.43, 0.2, 0.51, "#313940");
  interior.box(-5.48, 2.83, 0.62, 0.18, 0.035, 0.64, "#4d5559");
  lights.box(-5.12, 1.514, 0.65, 0.19, 0.013, 0.21, "#81b8c1");
  interior.box(-4.42, 1.55, 0.62, 0.13, 0.86, 0.43, "#374653");
  const steering = new T.TorusGeometry(0.185, 0.021, 6, 16)
    .rotateY(-Math.PI / 3).translate(-4.91, 1.68, 0.69);
  interior.geometry(steering, "#141e24");

  for (const s of [-1, 1]) {
    // 宇通白色兔耳从前风挡肩部向外折出，镜壳朝下。
    beam([-5.29, 2.83, s * 1.12], [-5.47, 2.93, s * 1.49], 0.057, coachWhite);
    beam([-5.47, 2.93, s * 1.49], [-5.65, 2.87, s * 1.56], 0.056, coachWhite);
    solid.geometry(new T.CapsuleGeometry(0.095, 0.235, 3, 10)
      .scale(0.78, 1, 1.04).rotateZ(-0.13).translate(-5.65, 2.66, s * 1.56), coachWhite);
    box(-5.575, 2.655, s * 1.56, 0.02, 0.263, 0.139, "#627b88");

    // 雨刮停在玻璃下沿，留出线路牌的正面视线。
    beam(nosePoint(1.504, s * 0.44, 0.026), nosePoint(1.62, s * 0.61, 0.021), 0.013, "#242925");
    beam(nosePoint(1.60, s * 0.29, 0.022), nosePoint(1.65, s * 1.01, 0.022), 0.011, "#313a39");

    for (const [low, high, d, color] of [[1.03, 1.27, 0.13, "#832b39"],
      [0.85, 1.02, 0.115, "#c25555"], [0.74, 0.84, 0.095, "#dbaa58"]] as const) {
      box(5.844, (low + high) / 2, s * 0.925, 0.082, high - low, d, color);
    }
    box(5.787, 0.589, s * 1.02, 0.031, 0.055, 0.158, "#a43b40");
    lights.box(5.884, 1.169, s * 0.925, 0.012, 0.052, 0.105, "#e84545");
    lights.box(5.884, 0.922, s * 0.925, 0.012, 0.042, 0.091, "#e84545");
    lights.box(5.884, 0.789, s * 0.925, 0.012, 0.030, 0.079, "#ffaa3b");
  }

  for (let i = 0; i < 9; i++) box(5.905, 0.787 + i * 0.043, -0.47, 0.024, 0.016, 0.46, "#244f73");
  for (const y of [0.716, 1.187]) box(5.913, y, -0.43, 0.009, 0.012, 0.60, "#293f59");
  for (const z of [-0.732, -0.13]) box(5.909, 0.956, z, 0.01, 0.46, 0.011, "#293f59");
  box(5.915, 0.944, -0.186, 0.022, 0.032, 0.072, "#414d55");
  box(5.899, 1.389, 0, 0.024, 0.054, 1.64, "#aeb9bd");

  for (const s of [-1, 1]) {
    const lamp = [[0.77, 0.53], [0.76, 0.97], [1.05, 1.02], [1.025, 0.78], [0.91, 0.57]] as const;
    const outline = s > 0 ? lamp : lamp.slice().reverse();
    // 银色镶边围住熏黑灯碗，里面独立布置两枚凸透镜和外侧转向灯。
    solid.geometry(polygon(outline.map(([y, z]) => nosePoint(y, s * z, 0.026))), "#cfd8dc");
    solid.geometry(polygon(outline.map(([y, z]) =>
      nosePoint(0.90 + (y - 0.90) * 0.82, s * (0.84 + (z - 0.84) * 0.92), 0.037))), "#1b232b");
    for (const [y, offset] of [[0.883, 0.72], [0.90, 0.86]] as const) {
      const socket = nosePoint(y, s * offset, 0.053);
      solid.geometry(new T.TorusGeometry(0.054, 0.009, 5, 14)
        .rotateY(-Math.PI / 2).translate(...socket), "#9aaab3");
      lights.geometry(new T.SphereGeometry(0.042, 12, 6)
        .scale(0.44, 1, 1).translate(socket[0] - 0.005, socket[1], socket[2]), "#fff5d8");
    }
    const indicator = [[0.816, 0.937], [0.811, 0.953], [1.009, 0.994], [1.004, 0.975]] as const;
    const strip = s > 0 ? indicator : indicator.slice().reverse();
    lights.geometry(polygon(strip.map(([y, z]) => nosePoint(y, s * z, 0.055))), "#ffaa3b");
    const fog = nosePoint(0.61, s * 0.79, 0.036);
    solid.geometry(new T.CylinderGeometry(0.067, 0.074, 0.036, 12).rotateZ(Math.PI / 2)
      .translate(...fog), "#27323b");
    lights.geometry(new T.CircleGeometry(0.052, 12).rotateY(-Math.PI / 2)
      .translate(fog[0] - 0.019, fog[1], fog[2]), "#ffe9b3");
  }
  for (const [z0, z1] of [[-1.035, -0.42], [-0.42, 0.42], [0.42, 1.035]] as const)
    beam(nosePoint(1.479, z0, 0.007), nosePoint(1.479, z1, 0.007), 0.018, "#202b33");
  for (const [z0, z1] of [[-0.69, -0.42], [-0.42, 0.42], [0.42, 0.69]] as const)
    beam(nosePoint(1.10, z0, 0.025), nosePoint(1.10, z1, 0.025), 0.026, "#d5dee2");
  const badgeX = nosePoint(1.21, 0, 0.025)[0];
  solid.geometry(new T.CylinderGeometry(0.091, 0.091, 0.022, 18).rotateZ(Math.PI / 2)
    .translate(badgeX, 1.21, 0), "#263644");
  solid.geometry(new T.TorusGeometry(0.078, 0.012, 6, 18).rotateY(-Math.PI / 2)
    .translate(badgeX - 0.016, 1.21, 0), "#d5dee2");
  beam([badgeX - 0.022, 1.177, -0.046], [badgeX - 0.022, 1.239, 0], 0.011, "#d5dee2");
  beam([badgeX - 0.022, 1.239, 0], [badgeX - 0.022, 1.177, 0.046], 0.011, "#d5dee2");
}

type CoachOptions = { name: string; plate: string; routeText?: string };

function plates(group: T.Group, { name, plate }: CoachOptions) {
  const material = new T.MeshLambertMaterial({ map: plateTexture(plate, name) });
  const front = new T.PlaneGeometry(0.407, 0.122);
  const rear = front.clone();
  const fleet = new T.PlaneGeometry(0.38, 0.102);
  for (const [g, low] of [[front, 0.5], [rear, 0.5], [fleet, 0]] as const) {
    const uv = g.getAttribute("uv");
    for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) * 0.46 + low + 0.02);
  }
  front.rotateY(-Math.PI / 2).translate(-5.819, 0.606, 0);
  rear.rotateY(Math.PI / 2).translate(5.867, 0.626, 0.025);
  fleet.rotateY(Math.PI / 2).translate(5.872, 0.624, -0.629);
  const mesh = new T.Mesh(mergeBusGeometry([front, rear, fleet]), material);
  mesh.name = `校车 ${name} · 京 A 号牌与车队编号`;
  group.add(mesh);
}

function createCoach(options: CoachOptions, rideable: boolean) {
  const group = new T.Group(), body = new T.Group();
  group.name = `北航两校区校车 · ${options.name}`;
  group.add(body);
  const solid = new BusStopDetails(), lights = new BusStopDetails(), door = new BusStopDetails();
  const interior = rideable ? new BusStopDetails() : solid;
  const panes = bodyShell(solid);
  cabin(interior, lights);
  hardware(solid, lights, door, interior);
  if (rideable) {
    const windows = [windowBand(-1, interior), windowBand(1, interior)];
    const cabinMesh = interior.finish(body, "客舱座椅、仪表台与窗帘",
      new T.MeshPhongMaterial({ vertexColors: true, shininess: 12, emissive: "#21180e", emissiveIntensity: 0.34 }), false);
    cabinMesh.userData.weatherIgnore = true;
    // 双面透明材质用一次绘制，靠窗内外都可直接看见风景。
    const mesh = new T.Mesh(mergeBusGeometry(windows), glassMaterial("#223b4a", 0.24));
    mesh.name = "通透侧窗";
    mesh.userData.weatherIgnore = true;
    body.add(mesh);
  }
  const paint = new T.MeshPhongMaterial({ vertexColors: true, shininess: 20, specular: "#323a42" });
  const wheel = makeWheel();
  const wheelCenters = axles.flatMap((x) => [-1, 1].map((side) => new T.Vector3(x, wheelY, side * 1.102)));
  const wheelMesh = rideable ? new T.InstancedMesh(wheel, paint, 4) : null;
  const doorSolid = door.merge();
  const steel = new T.Mesh(rideable ? solid.merge() :
    mergeBusGeometry([solid.merge(), doorSolid, ...wheelCenters.map((p) => wheel.clone().translate(p.x, p.y, p.z))]), paint);
  if (!rideable) wheel.dispose();
  steel.name = "客车骨架与钣金";
  steel.castShadow = true;
  steel.receiveShadow = true;
  body.add(steel);

  const sideSkin = new T.Mesh(mergeBusGeometry([sideBody(false, rideable), sideBody(true, rideable)]),
    new T.MeshPhongMaterial({ map: coachSideAtlas(), shininess: 16, specular: "#354451" }));
  sideSkin.name = "双侧校名、银灰飘带与车身涂装";
  sideSkin.userData.weatherIgnore = true;
  sideSkin.receiveShadow = true;
  body.add(sideSkin);
  const lampMesh = lights.finish(body, "车辆前后灯组与车厢灯带",
    new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false }), false);
  lampMesh.userData.weatherIgnore = true;

  const doorPane = new T.PlaneGeometry(1.00, 2.13).rotateY(Math.PI).translate(doorCenter, 1.856, -half);
  if (!rideable) {
    panes.push(doorPane.toNonIndexed().deleteAttribute("uv"));
    doorPane.dispose();
  }
  const windscreen = new T.Mesh(mergeBusGeometry(panes), glassMaterial("#172630", rideable ? 0.28 : 0.54));
  windscreen.name = "弧面前风挡";
  windscreen.userData.weatherIgnore = true;
  body.add(windscreen);
  const doorGroup = new T.Group();
  if (rideable) {
    doorGroup.name = "右前侧外摆玻璃门";
    const trim = new T.Mesh(doorSolid.translate(-doorCenter, 0, half), paint);
    const glazing = new T.Mesh(doorPane.translate(-doorCenter, 0, half), windscreen.material);
    glazing.userData.weatherIgnore = true;
    doorGroup.add(trim, glazing);
    body.add(doorGroup);
  }
  const route = new T.PlaneGeometry(0.94, 0.183).rotateY(-Math.PI / 2).rotateZ(-0.14).translate(-5.735, 1.79, -0.22);
  const routeSign = new T.Mesh(route, new T.MeshBasicMaterial({ map: routeTexture(options.routeText), toneMapped: false }));
  routeSign.name = "车内学院路至沙河线路牌";
  routeSign.userData.weatherIgnore = true;
  body.add(routeSign);
  plates(body, options);

  const matrix = new T.Matrix4(), rotation = new T.Euler(0, 0, 0, "YXZ"), quaternion = new T.Quaternion();
  const scale = new T.Vector3(1, 1, 1);
  let previousSpin = Number.NaN, previousSteer = Number.NaN;
  if (wheelMesh) {
    wheelMesh.name = "四轮转向与滚动";
    wheelMesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    wheelMesh.frustumCulled = false; // 小型轮组随车身变化，避免动态求包围球。
    body.add(wheelMesh);
  }
  function setWheels(spinRad: number, steerRad: number) {
    if (!wheelMesh || (previousSpin === spinRad && previousSteer === steerRad)) return;
    previousSpin = spinRad;
    previousSteer = steerRad;
    wheelCenters.forEach((position, index) => {
      rotation.set(0, index < 2 ? steerRad : 0, spinRad, "YXZ");
      quaternion.setFromEuler(rotation);
      wheelMesh.setMatrixAt(index, matrix.compose(position, quaternion, scale));
    });
    wheelMesh.instanceMatrix.needsUpdate = true;
  }
  function setDoorOpen(t: number) {
    const open = T.MathUtils.clamp(t, 0, 1);
    doorGroup.position.set(doorCenter - open * 1.03, 0, -half - open * 0.39);
    doorGroup.rotation.y = open * 0.18;
  }
  setWheels(0, 0);
  setDoorOpen(0);
  return { group, body, setDoorOpen, setWheels };
}

function glassMaterial(color: string, opacity: number) {
  return new T.MeshPhongMaterial({
    color, transparent: true, opacity, shininess: 95,
    specular: "#789aa9", depthWrite: false, side: T.DoubleSide, forceSinglePass: true,
  });
}

export const createRideableCoach = (options: CoachOptions) => createCoach(options, true);
export const createParkedCoach = (options: CoachOptions) => createCoach(options, false).group;

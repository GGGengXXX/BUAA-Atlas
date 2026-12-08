import * as T from "three";
import { Reflector } from "three/addons/objects/Reflector.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { quality } from "../core/quality.ts";
import { areas, local, mirror, mirrorBanks, mirrorPyramids, points, rect, site, southGate, sportsCourtBounds, track, type Point } from "./data/campus.ts";
import { circle, Details, sign, yaw } from "./geometry.ts";
import { trackPoint } from "./terrain.ts";
import { addBusStop } from "./bus-stop.ts";
import { applyCampusWaterReflection, createCampusWaterMaterial } from "../campus/engine/campus-materials.ts";

const concrete = "#b4afa1", steel = "#536269";

function waterGeometry(rings: Point[][]) {
  const shapes = rings.map((ring) => {
    const shape = new T.Shape();
    ring.forEach(([x, z], i) => i ? shape.lineTo(x, -z) : shape.moveTo(x, -z));
    shape.closePath();
    return new T.ShapeGeometry(shape);
  });
  return mergeGeometries(shapes)!;
}
function addWater(scene: T.Scene) {
  const trim = new Details();
  const { left: u, right: r, north: v, south: t, center: [cu, cv], radius } = mirror;
  const banks = [[v, 55.6], [59.8, t]] as const;
  for (const [a, b] of banks) {
    for (const x of [u, r]) trim.block(x - 0.19, a, x + 0.19, b, 0, 0.072, "#afab9e");
    for (let z = a + 1.5; z < b - 0.3; z += 3.18) {
      for (const side of [-1, 1]) {
        const x = side === -1 ? u - 0.55 : r + 0.55;
        trim.block(x - 0.09, z - 0.11, x + 0.09, z + 0.11, 0.035, 0.063, "#d7cfac");
      }
    }
  }
  for (const dv of [v, t]) trim.block(u - 0.2, dv - 0.16, r + 0.2, dv + 0.16, 0, 0.08, "#b6b1a2");
  trim.flat(circle(cu, cv, radius), 0.075, "#bab3a2");
  for (const ring of [2.1, 2.21, 4.4, 7.34]) {
    trim.flat(circle(cu, cv, ring), 0.084, "#8c8b7e", [circle(cu, cv, ring - 0.044)]);
  }
  for (let i = 0; i < 30; i++) {
    const theta = i * Math.PI * 2 / 30;
    const a = site(cu + 2.22 * Math.cos(theta), cv + 2.22 * Math.sin(theta));
    const b = site(cu + 7.28 * Math.cos(theta), cv + 7.28 * Math.sin(theta));
    trim.line(a, b, 0.084, 0.035, 0.009, "#858577");
  }
  for (const x of mirrorPyramids) {
    const [px, pz] = site(x, -14);
    trim.block(x - 4, -17.3, x + 4, -10.7, 0, 0.68, "#b0a593");
    trim.geometry(new T.ConeGeometry(4.35, 2.75, 4).rotateY(yaw + Math.PI / 4).translate(px, 1.99, pz), "#ab9f8c");
  }
  const lake = areas.find(({ id }) => id === "439439988")!;
  for (let i = 0; i < lake.points.length; i++) {
    const a = lake.points[i]!, b = lake.points[(i + 1) % lake.points.length]!;
    trim.line(a, b, 0.037, 0.66, 0.19, "#7f7965");
  }
  trim.finish(scene, "天空之镜石岸、涡喷广场及南湖岸线");

  const lakeMesh = new T.Mesh(waterGeometry([lake.points]), createCampusWaterMaterial());
  lakeMesh.rotation.x = -Math.PI / 2;
  lakeMesh.position.y = 0.019;
  lakeMesh.name = "南湖水面";
  scene.add(lakeMesh);

  const geometry = waterGeometry(mirrorBanks);
  const calm = new T.Mesh(geometry, createCampusWaterMaterial());
  calm.rotation.x = -Math.PI / 2;
  calm.position.y = 0.04;
  calm.name = "天空之镜水面";
  scene.add(calm);
  if (quality.level === "low") return () => {};
  const reflect = new Reflector(geometry, { color: 0x68797e, textureWidth: 512, textureHeight: 512,
    multisample: 0, clipBias: 0.001 });
  reflect.rotation.x = -Math.PI / 2;
  reflect.position.y = 0.041;
  reflect.name = "天空之镜近景倒影";
  applyCampusWaterReflection(reflect.material);
  scene.add(reflect);
  const lakeReflect = new Reflector(lakeMesh.geometry, { color: 0x729a94, textureWidth: 512,
    textureHeight: 384, multisample: 0, clipBias: 0.001 });
  lakeReflect.rotation.x = lakeMesh.rotation.x;
  lakeReflect.position.y = 0.021;
  lakeReflect.name = "南湖近景倒影";
  applyCampusWaterReflection(lakeReflect.material);
  scene.add(lakeReflect);
  return (x: number, z: number, walking: boolean) => {
    const [u, v] = local([x, z]);
    reflect.visible = walking && u > -60 && u < 110 && v > -50 && v < 147;
    calm.visible = !reflect.visible;
    lakeReflect.visible = walking && u > 2 && u < 104 && v >= 147 && v < 251;
    lakeMesh.visible = !lakeReflect.visible;
  };
}

function addSouthGate(scene: T.Scene) {
  const gates = new Details();
  const stone = "#b6a798", dark = "#9a9084";
  for (const [u, h, w] of southGate.towers) {
    const v = southGate.v;
    const left = u! - w! / 2, right = u! + w! / 2;
    gates.block(left, v - 2.2, left + 1.72, v + 2.2, 0, h!, stone);
    gates.block(right - 1.72, v - 2.2, right, v + 2.2, 0, h!, stone);
    gates.block(left + 1.72, v - 2.2, right - 1.72, v + 2.2, 3.45, h! - 2.05, stone);
    gates.block(left, v - 2.24, right, v + 2.24, h! - 0.62, h!, stone);
    for (let x = left + 2.2; x < right - 1.6; x += 1.82)
      gates.block(x, v - 2.18, x + 0.35, v + 2.18, h! - 2.05, h! - 0.62, dark);
    for (let y = 0.45; y < h! - 2.1; y += 0.54) {
      for (const face of [-1, 1]) {
        const z = v + 2.21 * face;
        if (y > 3.45) gates.block(left, z - 0.013, right, z + 0.013, y, y + 0.02, dark);
      }
    }
    if (h! > 10) {
      const [x, z] = site(u!, v + 2.24);
      gates.geometry(new T.CylinderGeometry(0.58, 0.58, 0.06, 22).rotateX(Math.PI / 2).rotateY(yaw).translate(x, h! - 1.05, z), "#3c6f8d");
      gates.geometry(new T.CylinderGeometry(0.42, 0.42, 0.08, 22).rotateX(Math.PI / 2).rotateY(yaw).translate(x, h! - 1.05, z), "#c5d5dd");
    }
  }
  gates.block(16.2, 509.6, 37.6, 512, 0, 1.45, "#a9a193");
  gates.block(15.6, 509.15, 38.2, 512.42, 0, 0.29, "#988971");
  gates.finish(scene, "南门四座石门楼");
  sign(scene, "北京航空航天大学", site(27, 512.03), 0.92, 17.6, 0.8, yaw, "#dfbd67");
  sign(scene, "北京航空航天大学", site(27, 509.57), 0.92, 17.6, 0.8, yaw + Math.PI, "#dfbd67");

  const sideGates = new Details();
  for (const [id, label, alignment] of [
    ["5756624141", "东门", Math.PI / 2], ["5756624132", "西门", -Math.PI / 2],
    ["5756624134", "北门", Math.PI], ["5756624135", "南 2 门", 0], ["5756624133", "北 2 门", Math.PI],
  ] as const) {
    const [u, v] = local(points[id]!);
    const ends = Math.abs(alignment) === Math.PI / 2
      ? [site(u - 1.5, v - 8.5), site(u - 1.5, v + 8.5)]
      : [site(u - 8, v - 1.5), site(u + 8, v - 1.5)];
    for (const [x, z] of ends) {
      sideGates.box(x, 1.85, z, 2.3, 3.7, 3.5, stone, yaw + alignment);
      sideGates.box(x, 3.74, z, 2.5, 0.22, 3.8, dark, yaw + alignment);
    }
    sign(scene, label, ends[0]!, 4.1, 2.35, 0.66, yaw + alignment + Math.PI, "#ece4cb", "#4c5551");
  }
  sideGates.finish(scene, "校门门房");
}

function addOutdoorArt(scene: T.Scene) {
  const art = new Details();
  const [x, z] = points["4434147997"]!;
  art.box(x, 0.31, z, 2.9, 0.62, 2.95, "#777675");
  art.box(x, 1.05, z, 2.07, 0.84, 1.89, "#6b716f");
  const shape = [[0.37, 0], [0.39, 0.13], [0.55, 0.21], [0.81, 0.39], [0.87, 1.34],
    [0.99, 1.61], [1.07, 1.74], [1.06, 1.86], [0.93, 1.93], [0.89, 1.78], [0.72, 1.43]]
    .map(([r, y]) => new T.Vector2(r!, 2.0 - y!));
  art.geometry(new T.LatheGeometry(shape, 32).translate(x, 1.72, z), "#5b5b4c");
  art.geometry(new T.TorusGeometry(0.95, 0.092, 9, 32).rotateX(Math.PI / 2).translate(x, 1.94, z), "#6c6551");
  sign(scene, "大钟广场", [x + 0.31, z + 1.41], 0.49, 1.95, 0.35, yaw, "#ded7bd");

  const [a, b] = local(points["11815287707"]!);
  art.block(a - 1.5, b - 1.3, a + 1.5, b + 1.3, 0, 0.38, "#827e73");
  const [tx, tz] = site(a, b);
  art.geometry(new T.CylinderGeometry(0.12, 0.31, 3.9, 10).translate(tx, 2.24, tz), "#636156");
  for (let i = 0; i < 8; i++) {
    const angle = i * Math.PI / 4;
    const q = site(a + 2.1 * Math.cos(angle), b + 2.1 * Math.sin(angle));
    const vector = new T.Vector3(q[0] - tx, 2.25 + i % 3 * 0.28, q[1] - tz);
    const rotation = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), vector.clone().normalize());
    art.geometry(new T.CylinderGeometry(0.035, 0.11, vector.length(), 8).applyQuaternion(rotation)
      .translate((tx + q[0]) / 2, 2.32 + vector.y / 2, (tz + q[1]) / 2), "#79715b");
  }
  const [gx, gz] = points["4434148197"]!;
  const bronze = "#77705b";
  art.box(gx, 0.32, gz, 2.2, 0.65, 1.7, "#9f9a8d");
  art.geometry(new T.SphereGeometry(0.28, 18, 12).scale(0.92, 1.22, 0.86).translate(gx, 1.88, gz), bronze);
  art.geometry(new T.SphereGeometry(0.39, 16, 12).scale(0.85, 1.17, 0.62).translate(gx, 1.4, gz), bronze);
  art.box(gx, 0.94, gz + 0.15, 0.52, 0.33, 0.66, bronze);
  art.box(gx - 0.22, 0.49, gz + 0.51, 0.17, 0.73, 0.3, bronze);
  art.box(gx + 0.22, 0.49, gz + 0.51, 0.17, 0.73, 0.3, bronze);
  art.box(gx + 0.53, 0.77, gz + 0.29, 0.55, 0.22, 0.47, "#aca790", yaw - 0.16);
  art.finish(scene, "大钟、校训树和南湖雕塑");
}

function outdoorFurniture(scene: T.Scene) {
  const street = new Details();
  const warm = "#886345";
  for (const u of [-42.5, 82.8, 87.8, 184.4, -1.5, 61.2, 224.5]) {
    const range = u === -1.5 || u === 61.2 || u === 224.5 ? [180, 502] : [-17, 114];
    for (let v = range[0]!; v < range[1]!; v += 23) {
      const [x, z] = site(u, v);
      street.geometry(new T.CylinderGeometry(0.065, 0.12, 5.3, 7).translate(x, 2.65, z), steel);
      street.block(u - 0.12, v - 0.12, u + 0.12, v + 0.12, 4.9, 5.46, "#b0834f");
      street.block(u - 0.16, v - 0.16, u + 0.94, v + 0.14, 5.24, 5.38, steel);
      street.block(u + 0.44, v - 0.13, u + 0.91, v + 0.13, 5.19, 5.24, "#e3e0c6");
    }
  }
  for (const [u, v] of [[-11, 39], [43.5, 40], [-11, 83], [44, 89], [32.6, 224], [55.8, 217],
    [-7, 202], [-223, 266], [-241, 279], [85, 114], [143, 120], [174, 87], [94, 77]]) {
    for (let i = 0; i < 4; i++) street.block(u!, v! + i * 0.14, u! + 2.44, v! + i * 0.14 + 0.11, 0.42, 0.49, warm);
    for (let i = 0; i < 3; i++) street.block(u!, v! + 0.5, u! + 2.44, v! + 0.57, 0.62 + i * 0.11, 0.70 + i * 0.11, warm);
    for (const du of [0.24, 2.18]) street.block(u! + du, v! + 0.07, u! + du + 0.15, v! + 0.54, 0, 0.48, steel);
  }
  for (const u of [-18, 51]) {
    for (let v = 12; v < 109; v += 10.8) {
      if (Math.abs(v - mirror.center[1]) < 8) continue;
      street.flat(circle(u, v, 1.28, 14), 0.024, "#756f52");
      street.flat(circle(u, v, 1.47, 14), 0.038, "#a29c81", [circle(u, v, 1.27, 14)]);
    }
  }
  street.finish(scene, "中轴照明、树池和长椅");

  const paths = new Details();
  // 教学组团照片里有以浅石框住的连续开廊，保留地面通行。
  for (const [a, b, v] of [[83, 172, 216.8], [93, 166, 279], [79, 169, 344]]) {
    paths.block(a!, v!, b!, v! + 2.1, 4.55, 5.3, "#a29c8c");
    for (let u = a!; u < b!; u += 8.7) {
      const [x, z] = site(u + 0.35, v! + 0.5);
      paths.box(x, 2.3, z, 0.52, 4.6, 0.55, concrete);
    }
  }
  paths.finish(scene, "教学组团架空廊");
}

function addSports(scene: T.Scene) {
  const detail = new Details();
  const west = -(track.radius + track.lanes * 1.22 + 1.9);
  function trackLine(u0: number, v0: number, u1: number, v1: number, y: number, width: number, height: number, color: string) {
    detail.line(trackPoint(u0, v0), trackPoint(u1, v1), y, width, height, color);
  }
  for (let row = 0; row < 7; row++) {
    const u = west - 0.8 - row * 0.92, y = 0.34 + row * 0.36;
    for (const [a, b] of [[-50, -12], [-9, 10], [13, 48]]) {
      trackLine(u, a!, u, b!, y / 2, 0.88, y, concrete);
      for (let v = a! + 0.38; v < b! - 0.33; v += 0.57) {
        const [x, z] = trackPoint(u - 0.05, v);
        detail.box(x, y + 0.12, z, 0.51, 0.19, 0.47, row === 2 || row === 5 ? "#d8a346" : "#3e61a5", yaw - track.angle);
      }
    }
  }
  for (const u of [west + 0.35, west - 6.7]) {
    trackLine(u, -50, u, 48, u < west ? 3.65 : 1.08, 0.055, 0.07, "#e1e2d9");
    for (let v = -48; v < 49; v += 3.3) {
      const [x, z] = trackPoint(u, v);
      detail.geometry(new T.CylinderGeometry(0.029, 0.045, 0.88, 6).translate(x, u < west ? 3.2 : 0.63, z), "#d9ded5");
    }
  }
  for (const u of [-51, 51]) {
    for (const v of [-66, 62]) {
      const [x, z] = trackPoint(u, v);
      detail.geometry(new T.CylinderGeometry(0.16, 0.31, 23, 9).translate(x, 11.5, z), "#758386");
      detail.box(x, 23.4, z, 2.25, 0.69, 0.29, "#657177", yaw);
      for (let i = -2; i <= 2; i++) detail.box(x + i * 0.4, 23.4, z + 0.25, 0.32, 0.46, 0.18, "#dddccd", yaw);
    }
  }
  for (const v of [-49, 49]) {
    const a = trackPoint(-3.66, v), b = trackPoint(3.66, v);
    detail.line(a, b, 2.44, 0.12, 0.12, "#f4ead5");
    for (const [x, z] of [a, b]) detail.box(x, 1.22, z, 0.10, 2.44, 0.10, "#f4ead5", yaw);
  }
  for (const [u, v, endU, endV] of sportsCourtBounds) {
    const ring = rect(u, v, endU, endV);
    const fence = (a: Point, b: Point) => {
      const len = Math.hypot(a[0] - b[0], a[1] - b[1]), pieces = Math.max(1, Math.round(len / 3.4));
      for (let i = 0; i <= pieces; i++) {
        const x = a[0] + (b[0] - a[0]) * i / pieces, z = a[1] + (b[1] - a[1]) * i / pieces;
        detail.box(x, 1.57, z, 0.1, 3.14, 0.1, "#41615b", yaw);
      }
      for (const y of [0.35, 1.43, 2.98]) detail.line(a, b, y, 0.065, 0.065, "#5a756b");
    };
    fence(ring[0]!, ring[1]!);
    fence(ring[1]!, ring[2]!);
    fence(ring[2]!, ring[3]!);
    const middle = (v + endV) / 2;
    fence(ring[3]!, site(u, middle + 2.35));
    fence(site(u, middle - 2.35), ring[0]!);
  }
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 5; col++) {
      const u = 264 + col * 14.8;
      for (const v of [222 + row * 30.5, 250.4 + row * 30.5]) {
        const [x, z] = site(u, v);
        detail.geometry(new T.CylinderGeometry(0.048, 0.068, 3.25, 8).translate(x, 1.62, z), "#9bb5b2");
        detail.block(u - 0.88, v - 0.07, u + 0.88, v + 0.07, 2.88, 3.9, "#c9d9d5");
        detail.geometry(new T.TorusGeometry(0.23, 0.023, 6, 18).rotateX(Math.PI / 2).translate(x, 3.05, z + 0.28), "#b75b42");
      }
    }
  }
  detail.finish(scene, "东区球场及运动场看台");
}

function addAirPark(scene: T.Scene) {
  const aircraft = new Details();
  // 草坪上仅用简化体型表现公开展出的机群，重要机型的识别线索来自校方报道。
  for (const [u, v, length, wingspan, bearing, engines, tint] of [
    [424, 160, 34, 37, 0.46, 4, "#cbc8b8"], [363, 174, 33, 32, -0.48, 2, "#b0b6b2"],
    [326, 170, 15, 16, 0.48, 2, "#d0cab7"], [387, 192, 13.2, 9, -0.67, 0, "#abad9f"],
    [292, 183, 13, 12.4, 0.61, 0, "#a9aba4"], [455, 191, 13, 14, 0.09, 2, "#bbbcb3"],
    [320, 195, 11, 10.5, -0.4, 0, "#b4b8ae"], [345, 149, 13.5, 10.8, -0.5, 0, "#afb1ad"],
  ] as const) {
    const [x, z] = site(u, v);
    const angle = yaw + bearing, body = length * 0.042, y = body * 1.25 + 0.56;
    const c = Math.cos(angle), s = Math.sin(angle);
    const move = (a: number, b: number) => [x + c * a + s * b, z - s * a + c * b] as Point;
    aircraft.geometry(new T.SphereGeometry(1, 20, 12).scale(body, body, length / 2)
      .rotateY(angle).translate(x, y, z), tint);
    const wing = (w: number, front: number, back: number, h: number) =>
      aircraft.flat([move(-w / 2, back), move(-body, front), move(body, front),
        move(w / 2, back), move(w / 2, back + 1.5), move(body, front + 3.1),
        move(-body, front + 3.1), move(-w / 2, back + 1.5)], h, tint);
    wing(wingspan, -length * 0.11, length * 0.18, y);
    wing(wingspan * 0.35, length * 0.33, length * 0.47, y + body * 0.57);
    const [tailX, tailZ] = move(0, length * 0.37);
    aircraft.box(tailX, y + body * 1.0, tailZ, 0.25, body * 2.1, length * 0.16, tint, angle - 0.07);
    const [noseX, noseZ] = move(0, -length * 0.33);
    aircraft.geometry(new T.SphereGeometry(1, 14, 8).scale(body * 0.75, body * 0.58, body)
      .rotateY(angle).translate(noseX, y + body * 0.62, noseZ), "#596e76");
    for (let wheel = -1; wheel <= 1; wheel++) {
      const [wx, wz] = move(wheel * body * 0.75, wheel === 0 ? -length * 0.3 : length * 0.07);
      aircraft.box(wx, y * 0.45, wz, 0.12, y * 0.9, 0.13, steel, angle);
      aircraft.geometry(new T.CylinderGeometry(body * 0.33, body * 0.33, 0.21, 9).rotateZ(Math.PI / 2)
        .rotateY(angle).translate(wx, body * 0.33, wz), "#3f4445");
    }
    for (let i = 0; i < engines; i++) {
      const du = (i - (engines - 1) / 2) * wingspan / (engines + 1);
      const [ex, ez] = move(du, -length * 0.05);
      aircraft.geometry(new T.CylinderGeometry(body * 0.4, body * 0.48, length * 0.16, 12)
        .rotateX(Math.PI / 2).rotateY(angle).translate(ex, y - 0.15, ez), tint);
      if (engines === 4) {
        const [px, pz] = move(du, -length * 0.135);
        aircraft.box(px, y - 0.02, pz, 0.11, body * 2.12, 0.13, "#414d4e", angle);
        aircraft.box(px, y - 0.02, pz, body * 2.12, 0.1, 0.13, "#414d4e", angle);
      }
    }
  }
  aircraft.finish(scene, "航空航天博物馆室外展区机群");
  sign(scene, "航空航天博物馆 · 室外展区", site(363, 137), 1.38, 12.9, 1.35, yaw + Math.PI, "#e7e5d9", "#435965");
}

export function addLandscape(scene: T.Scene) {
  const updateView = addWater(scene);
  addSouthGate(scene);
  addOutdoorArt(scene);
  outdoorFurniture(scene);
  addSports(scene);
  addBusStop(scene);
  addAirPark(scene);
  return { updateView };
}

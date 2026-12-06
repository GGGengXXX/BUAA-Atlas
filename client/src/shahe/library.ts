import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { library, rect, site } from "./data/campus.ts";
import { circle, Details, sign, yaw } from "./geometry.ts";
import { libraryDesks, libraryShelves, libraryWalls, readingStairs, serviceDesk } from "./library-plan.ts";

const stone = "#c3b5a0", metal = "#66777f", oak = "#b98855";
const clearBlue = new T.MeshPhongMaterial({
  color: "#567f91", transparent: true, opacity: 0.32, shininess: 90,
  side: T.DoubleSide, depthWrite: false, specular: 0x9ab9cc,
});

export function addLibrary(scene: T.Scene) {
  const exterior = new Details(), interior = new Details(), translucent: T.BufferGeometry[] = [];
  const { left, right, north, south, arcade, center: [cu, cv], domeRadius } = library;
  const glazing = (u: number, v: number, endU: number, endV: number, bottom: number, top: number) => {
    const [x, z] = site((u + endU) / 2, (v + endV) / 2);
    translucent.push(new T.BoxGeometry(endU - u, top - bottom, endV - v)
      .rotateY(yaw).translate(x, (bottom + top) / 2, z));
  };

  exterior.block(left, north, right, south, -0.2, 0.034, "#9b9689");
  exterior.block(left, north, arcade, south, 5.5, 6.38, stone);
  for (const [u, v, endU, endV] of libraryWalls) {
    exterior.block(u, v, endU, endV, 0, 0.49, stone);
    for (let i = 0; i <= 4; i++) {
      const y = 5.65 + i * 5.18;
      exterior.block(u, v, endU, endV, y, y + 0.26, metal);
    }
    glazing(u + 0.13, v + 0.13, endU - 0.13, endV - 0.13, 0.49, 5.65);
  }
  // 门洞上方仍有窗墙，保持走入、走出时的同一条视线。
  for (const [v, door] of [[north, library.northDoor], [south, library.southDoor]] as const) {
    exterior.block(arcade, v - 0.14, right, v + 0.14, 5.05, 5.74, stone);
    for (const u of door) exterior.block(u - 0.14, v - 0.21, u + 0.14, v + 0.21, 0, 5.1, metal);
    exterior.block(door[0] - 4.6, v - 3.7, door[1] + 4.6, v + 3.7, 5.7, 6.22, stone);
  }
  exterior.block(arcade - 0.26, 52.7, arcade + 0.26, 64.3, 4.85, 5.7, stone);
  for (const v of library.westDoor) exterior.block(arcade - 0.23, v - 0.13, arcade + 0.23, v + 0.13, 0, 5, metal);

  // 东西向为折面“书简”，南北采用横向窗带和较深的入口凹口。
  for (const [u, face] of [[left, -1], [right, 1]]) {
    exterior.block(u + (face === -1 ? 0.4 : -0.69), north + 1.1,
      u + (face === -1 ? 0.69 : -0.4), south - 1.1, 6.27, 27.45, "#254d63", "glass");
    for (let v = north + 1.5; v < south - 1; v += 2.25) {
      const [x, z] = site(u, v);
      exterior.box(x, 16.72, z, 1.41, 21.5, 0.37, stone, yaw + face * 0.42);
      exterior.box(x, 16.72, z, 0.68, 21.5, 0.12, "#b4a893", yaw - face * 0.34);
    }
    exterior.block(u - 0.21, north, u + 0.21, south, 27.23, 28.18, stone);
  }
  for (let row = 0; row < 5; row++) {
    const y = 6.2 + row * 4.25;
    for (const v of [north, south]) {
      exterior.block(arcade + 0.5, v - 0.08, right - 1.12, v + 0.08, y, y + 0.59, stone);
      exterior.block(arcade + 3.0, v - 0.07, right - 0.66, v + 0.07, y + 0.59, y + 4.21,
        row % 2 ? "#2d5b73" : "#335b71", "glass");
      for (let u = arcade + 3.2; u < right - 1.2; u += 2.8) {
        exterior.block(u, v - 0.14, u + 0.12, v + 0.14, y + 0.59, y + 4.21, metal);
      }
    }
  }
  for (const u of [left + 0.4, arcade + 1.55, right - 0.4]) {
    for (const v of [north + 0.6, south - 0.6]) {
      const [x, z] = site(u, v);
      exterior.box(x, 14.1, z, u === arcade + 1.55 ? 2.3 : 1.04, 28.2, 1.3, stone);
    }
  }
  for (let v = north + 5; v < south - 3; v += 9.6) {
    const [x, z] = site(left + 1.14, v);
    exterior.box(x, 2.8, z, 0.57, 5.6, 0.59, stone);
  }
  const shell = rect(left, north, right, south);
  const opening = circle(cu, cv, domeRadius);
  const roofCourt = rect(117, 15.4, 152, 34.2);
  exterior.extrusion(shell, 26.65, 27.17, "#aca59a", [opening, roofCourt]);
  exterior.flat(roofCourt, 26.74, "#859a69");
  exterior.block(left, north, right, north + 0.57, 27.17, 28.17, stone);
  exterior.block(left, south - 0.57, right, south, 27.17, 28.17, stone);
  for (const u of [left, right - 0.57]) exterior.block(u, north, u + 0.57, south, 27.17, 28.17, stone);
  for (const u of [116.6, 152]) exterior.block(u, 15.1, u + 0.5, 34.5, 26.8, 28.0, stone);

  // 公开图纸中的五层通高圆形中庭。上层环廊与阅览空间作为一层可见的背景。
  interior.extrusion(rect(arcade + 0.6, north + 0.55, right - 0.56, south - 0.55), 0.01, 0.047, "#b4aca2");
  for (let v = north + 3.7; v < south - 1; v += 2.85)
    interior.block(arcade + 0.68, v, right - 0.62, v + 0.032, 0.047, 0.052, "#887f76");
  for (let u = arcade + 1; u < right - 0.9; u += 2.85)
    interior.block(u, north + 0.55, u + 0.032, south - 0.55, 0.047, 0.052, "#887f76");
  interior.flat(circle(cu, cv, 17.6), 0.056, "#8f9291");
  interior.flat(circle(cu, cv, 16.4), 0.059, "#bcb5aa");
  interior.flat(circle(cu, cv, 15.3), 0.062, "#a6a095");

  const innerRing = circle(cu, cv, 16.3, 96);
  const railing = circle(cu, cv, 16.51, 96);
  const slats = circle(cu, cv, 16.36, 384);
  for (const y of [5.46, 10.6, 15.74, 20.88]) {
    interior.extrusion(rect(arcade + 0.58, north + 0.52, right - 0.55, south - 0.52),
      y - 0.72, y, "#a89d90", [innerRing]);
    for (let i = 0; i < railing.length; i++) {
      const a = railing[i]!, b = railing[(i + 1) % railing.length]!;
      interior.line(a, b, y + 1.15, 0.1, 0.12, oak);
      interior.line(a, b, y + 0.16, 0.12, 0.11, metal);
      if (i % 2 === 0) interior.box(a[0], y + 0.65, a[1], 0.074, 1.06, 0.074, metal);
      const dx = b[0] - a[0], dz = b[1] - a[1];
      translucent.push(new T.PlaneGeometry(Math.hypot(dx, dz), 0.91).rotateY(Math.atan2(-dz, dx))
        .translate((a[0] + b[0]) / 2, y + 0.63, (a[1] + b[1]) / 2));
    }
    for (const [x, z] of slats) interior.box(x, y - 0.34, z, 0.105, 0.67, 0.105, oak);
  }
  for (const u of [115.7, 154.6]) {
    for (const v of [40.5, 75.4]) {
      const [x, z] = site(u, v);
      interior.geometry(new T.CylinderGeometry(0.55, 0.62, 5.16, 18).translate(x, 2.58, z), "#d6cec0");
    }
  }
  const [su, sv, eu, ev] = readingStairs;
  for (let step = 0; step < 16; step++) {
    const x0 = su + step * 0.64, dx = Math.min(eu - x0, 0.64);
    interior.block(x0, sv + step * 0.15, x0 + dx, ev - step * 0.15, 0.046, 0.23 * (step + 1),
      step % 5 === 4 ? oak : "#928b80");
  }
  interior.block(...serviceDesk, 0.05, 1.08, "#82664e");
  interior.block(122.8, 93.3, 129.2, 95.2, 1.08, 1.15, "#d6c7b3");

  for (const shelf of libraryShelves) {
    const [u, v, endU, endV] = shelf;
    for (let row = 0; row < 5; row++) {
      const h = 0.1 + row * 0.39;
      interior.block(u, v, endU, endV, h, h + 0.075, oak);
      for (let s = u + 0.13, i = 0; s < endU - 0.17; i++) {
        const w = 0.18 + (i * 17 % 7) * 0.018;
        interior.block(s, v + 0.04, s + w - 0.017, endV - 0.09, h + 0.075, h + 0.3 + (i % 3) * 0.025,
          ["#b5a68d", "#8f6560", "#667985", "#a98a5d", "#b9b09a", "#657c75"][i % 6]!);
        s += w;
      }
    }
    interior.block(u, v, u + 0.075, endV, 0.05, 1.88, oak);
    interior.block(endU - 0.075, v, endU, endV, 0.05, 1.88, oak);
  }
  for (const [u, v, endU, endV] of libraryDesks) {
    interior.block(u, v + 0.27, endU, endV - 0.21, 0.72, 0.8, "#cbaa80");
    for (let i = 0; i < 4; i++) {
      const x = u + 0.45 + i * 1.55;
      interior.block(x - 0.015, v + 0.33, x + 0.05, v + 0.45, 0.05, 0.74, metal);
      interior.block(x, v + 0.03, x + 0.43, v + 0.48, 0.44, 0.52, "#898679");
      interior.block(x, v + 0.02, x + 0.43, v + 0.08, 0.48, 0.92, "#a88d6f");
      interior.block(x, endV - 0.43, x + 0.43, endV - 0.02, 0.44, 0.52, "#898679");
      interior.block(x, endV - 0.08, x + 0.43, endV, 0.48, 0.92, "#a88d6f");
    }
  }
  // 25.2 米钢结构采光穹顶，玻璃与经纬网格共用同一曲面。
  const ribs = new Details();
  function dome(r: number, t: number) {
    const [x, z] = site(cu + r * Math.cos(t), cv + r * Math.sin(t));
    return new T.Vector3(x, 27.06 + 4.94 * (1 - (r / domeRadius) ** 2), z);
  }
  const ribsCount = 28, rings = 7, vertices: number[] = [];
  function rib(a: T.Vector3, b: T.Vector3, size: number) {
    const direction = b.clone().sub(a);
    const center = a.clone().lerp(b, 0.5);
    const orientation = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), direction.clone().normalize());
    ribs.geometry(new T.BoxGeometry(size, direction.length(), size)
      .applyQuaternion(orientation).translate(center.x, center.y, center.z), "#c7ced1");
  }
  for (let ring = 0; ring < rings; ring++) {
    const r0 = ring * domeRadius / rings, r1 = (ring + 1) * domeRadius / rings;
    for (let side = 0; side < ribsCount; side++) {
      const a = side * Math.PI * 2 / ribsCount, b = (side + 1) * Math.PI * 2 / ribsCount;
      const p = dome(r0, a), q = dome(r1, a), s = dome(r1, b), t = dome(r0, b);
      if (ring) vertices.push(p.x, p.y, p.z, t.x, t.y, t.z, q.x, q.y, q.z);
      vertices.push(q.x, q.y, q.z, t.x, t.y, t.z, s.x, s.y, s.z);
      rib(p, q, 0.095);
      rib(q, s, 0.11);
    }
  }
  const panes = new T.BufferGeometry();
  panes.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  panes.computeVertexNormals();
  const skylight = new T.Mesh(panes, new T.MeshPhongMaterial({
    color: "#b8ddeb", transparent: true, opacity: 0.57, side: T.DoubleSide, depthWrite: false, shininess: 70,
  }));
  scene.add(skylight);
  ribs.finish(scene, "图书馆采光穹顶", { shadows: false });

  for (const [u, v] of [[cu - 20, cv + 10], [cu + 20, cv - 10], [cu - 19, cv - 13], [cu + 18, cv + 13]]) {
    const [x, z] = site(u!, v!);
    interior.geometry(new T.TorusGeometry(1.06, 0.035, 6, 30)
      .rotateX(Math.PI / 2).translate(x, 4.62, z), "#f5ebc9");
  }
  exterior.finish(scene, "沙河图书馆立面");
  interior.finish(scene, "图书馆一层与中庭环廊", { shadows: false, indoor: true });
  const windows = new T.Mesh(mergeGeometries(translucent.map((g) => g.index ? g.toNonIndexed() : g))!, clearBlue);
  windows.name = "图书馆透明幕墙及栏板";
  scene.add(windows);
  // 深进深区域和环廊使用暖色补光，采光井外仍保留日光与室内的明暗过渡。
  for (const [u, v, y, intensity] of [[cu, cv, 11.6, 235], [cu, cv, 22.4, 200],
    [122, 79.5, 4.2, 58], [151, 40, 4.2, 58]]) {
    const light = new T.PointLight("#fff0d9", intensity!, 29, 2);
    const [x, z] = site(u!, v!);
    light.position.set(x, y!, z);
    scene.add(light);
  }
  sign(scene, "沙河校区图书馆", site(137, south + 3.72), 5.98, 13, 0.71, yaw, "#4a5050");
  sign(scene, "总服务台", site(126, 95.21), 1.0, 3.9, 0.44, yaw, "#f4e9d5");
}

import * as T from "three";
import { buildings, library, midpoint, rect, site, westWorks, type Building, type BuildingKind, type Point } from "./data/campus.ts";
import { Details, sign, siteBounds, yaw } from "./geometry.ts";
import { inside } from "./navigation.ts";

const styles: Record<Exclude<BuildingKind, "construction">, { wall: string; trim: string; glass: string; roof: string; bay: number }> = {
  main: { wall: "#b4aaa0", trim: "#c5b7a2", glass: "#426777", roof: "#a4a69e", bay: 2.45 },
  academic: { wall: "#d4c8aa", trim: "#aca392", glass: "#42606c", roof: "#88938d", bay: 3.2 },
  lab: { wall: "#cabcaa", trim: "#978b7a", glass: "#557075", roof: "#9fa49c", bay: 3.4 },
  modern: { wall: "#bcb6a9", trim: "#d7d0bf", glass: "#4a6979", roof: "#877e73", bay: 2.65 },
  housing: { wall: "#d0c2a9", trim: "#ab8570", glass: "#4d5d5c", roof: "#777d76", bay: 3.0 },
  dining: { wall: "#aec1bd", trim: "#d3bfa1", glass: "#42606b", roof: "#939e89", bay: 3.8 },
  gym: { wall: "#ab9f90", trim: "#a95e55", glass: "#365c70", roof: "#d6d1ba", bay: 4.5 },
  library: { wall: "#c7b99f", trim: "#bdb39e", glass: "#42677c", roof: "#aba799", bay: 2.8 },
  utility: { wall: "#b8afa3", trim: "#a9927e", glass: "#566d6a", roof: "#82887d", bay: 3.0 },
};

function facade(batch: Details, b: Building, base = 0) {
  if (b.kind === "construction") {
    const [u, v, r, t] = siteBounds(b.points);
    batch.block(u + 3.2, v + 2.8, r - 3.2, t - 2.8, 0, b.height - 2, "#858379");
    for (let y = 0.72; y <= b.height; y += 4.44) {
      batch.block(u, v, r, t, y - 0.44, y, y > 43 ? "#7e8d7b" : "#aea99d");
    }
    for (let x = u; x < r; x += 4.15) {
      const end = (Math.round((x - u) / 4.15) % 5 === 3) ? 24 : 38;
      batch.block(x, v, x + 0.67, v + 0.72, 0, end, "#c3b8a6");
      batch.block(x, t - 0.72, x + 0.67, t, 0, b.height - 1.9, "#b0a899");
    }
    for (const x of [u, r - 0.76]) {
      for (let z = v; z < t; z += 4.3)
        batch.block(x, z, x + 0.75, z + 0.68, 0, b.height - 1.8, "#b6b0a1");
    }
    batch.flat(b.points, b.height, "#a09e91");
    return;
  }
  const style = styles[b.kind];
  batch.extrusion(b.points, base, b.height - 0.16, style.wall);
  batch.flat(b.points, b.height, style.roof);
  const depth = b.height - base;
  const level = (depth - 0.7) / b.floors;
  const winding = b.points.reduce((sum, [x, z], i) => {
    const [a, c] = b.points[(i + 1) % b.points.length]!;
    return sum + x * c - z * a;
  }, 0) > 0 ? 1 : -1;
  b.points.forEach((p, i) => {
    const q = b.points[(i + 1) % b.points.length]!;
    const size = Math.hypot(q[0] - p[0], q[1] - p[1]);
    if (size < 1.4) return;
    const dx = (q[0] - p[0]) / size, dz = (q[1] - p[1]) / size;
    const normal: Point = [dz * winding, -dx * winding];
    const angle = Math.atan2(-dz, dx);
    const part = (along: number, y: number, w: number, h: number, d: number, offset: number,
      color: T.ColorRepresentation, gloss = false) => batch.box(
      p[0] + dx * along + normal[0] * offset, y, p[1] + dz * along + normal[1] * offset,
      w, h, d, color, angle, gloss ? "glass" : "matte",
    );
    part(size / 2, b.height - 0.16, size + 0.13, 0.4, 0.45, 0.03, style.trim);
    if (!base) part(size / 2, 0.27, size, 0.54, 0.11, 0.045, "#8c8981");
    if (b.kind === "utility" && size < 4) return;
    const count = Math.max(1, Math.floor(size / style.bay));
    const bay = size / count;
    if (b.kind === "main" && depth > 20) {
      part(size / 2, base + depth * 0.5, size - 1.0, depth - 1.45, 0.10, 0.058, style.glass, true);
      for (let col = 0; col <= count; col++) {
        const centralGlass = i % 2 === 0 && col > count * 0.42 && col < count * 0.56 &&
          (b.id === "751510905" || b.id === "741597041");
        if (!centralGlass) part(col * bay, base + depth / 2, 0.63, depth - 0.28, 0.54, 0.23, style.trim);
      }
      for (let row = 1; row < b.floors * 2; row++)
        part(size / 2, base + (row * depth) / (b.floors * 2), size - 0.7, 0.12, 0.16, 0.08, "#547181");
      return;
    }
    for (let row = 0; row < b.floors; row++) {
      const ordinate = base + 0.35 + level * (row + 0.56);
      const strip = b.kind === "academic" || b.kind === "lab" || b.kind === "dining" || b.kind === "gym";
      const ribbon = strip && row > 0;
      if (ribbon) part(size / 2, ordinate, size - 0.95, level * 0.55, 0.11, 0.059, style.glass, true);
      for (let col = 0; col < count; col++) {
        const at = bay * (col + 0.5), width = bay * (b.kind === "housing" ? 0.63 : 0.8);
        const tinted = new T.Color(style.glass).offsetHSL(0.004 * (col % 4), 0, ((col * 13 + row * 7) % 9 - 4) * 0.012);
        if (!ribbon) part(at, ordinate, width, level * 0.57, 0.10, 0.056, tinted, true);
        part(ribbon ? col * bay + 0.5 : at + width * 0.11, ordinate, 0.12,
          level * 0.58, 0.115, 0.105, style.trim);
        if (b.kind === "housing" && row > 0 && col % 3 !== 1) {
          part(at, ordinate - level * 0.33, width + 0.18, 0.32, 0.66, 0.29, style.trim);
          part(at, ordinate - level * 0.28, width + 0.05, 0.08, 0.66, 0.29, style.wall);
        }
      }
      if (ribbon || b.kind === "modern")
        part(size / 2, ordinate - level * 0.37, size, 0.3, 0.28, 0.06, style.trim);
    }
  });
}

export function addArchitecture(scene: T.Scene) {
  const groups = new Map<string, Details>();
  for (const b of buildings) {
    if (b.id === library.id || b.id === "751510906" || b.id === "741597038") continue;
    const [x, z] = midpoint(b.points);
    const key = Math.floor(x / 160) + "," + Math.floor(z / 160);
    let parts = groups.get(key);
    if (!parts) groups.set(key, parts = new Details());
    const tower = b.kind === "main" && b.height > 20;
    const base = tower ? 8.8 : b.id.startsWith("research-") && b.id !== "research-podium" ? 9.6 : 0;
    facade(parts, b, base);
    if (b.id === "439440011" || b.id === "439440012") {
      const [u0, v0, u1, v1] = siteBounds(b.points);
      for (let u = u0 + 1; u < u1 - 2; u += 3.3) parts.block(u, v0 + 0.9, u + 0.18, v1 - 0.9, b.height, b.height + 0.17, "#a9a69c");
    } else if (b.height >= 15 && b.kind !== "main" && b.kind !== "construction") {
      const [u0, v0, u1, v1] = siteBounds(b.points);
      const w = Math.min(12, (u1 - u0) / 4), d = Math.min(7, (v1 - v0) / 4);
      const roof = [u1 - w - 2, v0 + 2, u1 - 2, v0 + d + 2] as const;
      if (rect(...roof).every((point) => inside(point, b.points)))
        parts.block(...roof, b.height, b.height + 0.65, styles[b.kind].roof);
    }
  }
  for (const batch of groups.values()) batch.finish(scene, "沙河校园建筑");

  const hoarding = new Details();
  const [left, north, right, south] = westWorks;
  for (const [u, v, r, t] of [[left, south - 0.2, right, south], [left, north, left + 0.2, south],
    [right - 0.2, north, right, south], [left, north, right, north + 0.2]]) {
    hoarding.block(u, v, r, t, 0, 2.75, "#546c75");
    hoarding.block(u - 0.05, v - 0.05, r + 0.05, t + 0.05, 2.45, 2.57, "#c0bfaf");
  }
  hoarding.finish(scene, "五至七号楼施工围挡");
  sign(scene, "五至七号楼建设工程", site(-352, south + 0.08), 1.8, 14, 0.84, yaw, "#f4eee2");

  // A/B 座面向镜池呈双塔与蓝玻璃连桥，靠东一段低裙房保留在 OSM 总轮廓内。
  const main = new Details();
  main.block(-94.5, -87.8, -1.0, -59.4, 0, 9.0, "#c2b39d");
  main.block(32.0, -87.4, 168.3, -59.4, 0, 9.0, "#c2b39d");
  main.block(-1.1, -87.3, 32.1, -80.9, 0, 9.0, "#a6a39b");
  main.block(-5.0, -78.5, 36, -77.95, 0, 6.6, "#425c65", "glass");
  for (let u = -3.9; u < 34.9; u += 2.65)
    main.block(u, -78.06, u + 0.12, -77.88, 0.09, 6.61, "#8a8e80");
  main.block(98.8, -60.4, 169.4, -33.7, 0, 9, "#bcae99");
  main.block(-8.8, -59.6, 41.25, -44.4, 5.5, 28, "#255d76", "glass");
  main.block(0.8, -87.2, 31.9, -44.4, 9, 31, "#326a81", "glass");
  main.block(125, -86.5, 168.8, -59.5, 8.8, 51, "#b3a999");
  main.block(130, -60.0, 164, -59.44, 10, 50, "#2e637c", "glass");
  main.block(98.8, -59.6, 131, -34, 0, 10, "#c1b4a0");
  for (const v of [-60.25, -44.1]) {
    const left = v < -60 ? -94.0 : 100, right = v < -60 ? 168.6 : 169;
    for (let u = left + 1; u < right - 1; u += 3.5) {
      if (u > -3 && u < 34) continue;
      main.block(u, v, u + 2.05, v + 1.35, 0.8, 7.55, "#486171", "glass");
    }
  }
  for (let y = 10.5; y < 28; y += 1.55)
    main.block(-8.6, -44.43, 41.1, -44.33, y, y + 0.07, "#6492a2");
  for (let u = -7.8; u < 41; u += 2.2)
    main.block(u, -44.41, u + 0.08, -44.31, 5.7, 27.8, "#628392");
  for (let u = 132; u < 166; u += 3)
    main.block(u, -59.65, u + 0.58, -59.18, 9, 51.0, "#b0a691");
  for (const u of [-6, 39]) main.block(u, -49, u + 0.85, -45.4, 0, 6.2, "#a89d8c");
  main.block(-10, -46, 42, -41.3, 4.8, 5.7, "#c9bea9");
  for (let step = 0; step < 4; step++) main.block(-10, -43.7, 42, -41.3 + (4 - step) * 0.37,
    0, (step + 1) * 0.13, "#aa9f8c");
  main.finish(scene, "沙河主楼 A/B 座门厅及连桥");
  sign(scene, "沙河主楼", site(16, -41.25), 5.33, 9, 0.67, yaw, "#484d4d");

  for (const [id, text, u, v, h, angle, w] of [
    ["west", "西区食堂", -234, -167.5, 5.45, yaw, 10],
    ["east", "东区食堂", 442.5, -59, 5.4, yaw - Math.PI / 2, 8],
    ["gym", "沙河综合馆", 289.3, 349.1, 7.3, yaw + Math.PI, 12],
  ] as const) {
    const frontage = new T.Group();
    frontage.name = id;
    sign(frontage, text, site(u, v), h, w, 1.15, angle, "#ece0b3", "#424846");
    scene.add(frontage);
  }
}

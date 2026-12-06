import {serviceDetails} from "./dorm13-service.ts";
import {serviceOrigins} from "./dorm13-service-plan.ts";
import { cars, depth } from "./dorm13-lift.ts";
import { landing, brushed, label } from "./dorm13-landing.ts";
import * as T from "three";
import {
  rooms,
  stairs,
  levels,
  H,
  spines,
  halls,
  liftWall,
  liftDoors,
} from "./dorm13-plan.ts";

// 原创民航线稿和公告，避免复用照片里的图纸、二维码及个人信息。
function artwork(kind: string, text: string) {
  const c = document.createElement("canvas");
  c.width = kind === "mural" ? 1024 : 512;
  c.height = kind === "sign" ? 104 : kind === "poster" ? 680 : 512;
  const g = c.getContext("2d")!,
    w = c.width,
    h = c.height;
  g.fillStyle =
    kind === "mural" ? "#bf7836" : kind === "sign" ? "#263e76" : "#f4f3e9";
  g.fillRect(0, 0, w, h);
  g.textAlign = "center";
  g.textBaseline = "middle";
  if (kind === "mural") {
    g.strokeStyle = "#f9ddb388";
    g.lineWidth = 1;
    for (let x = 0; x < w; x += 32) {
      g.beginPath();
      g.moveTo(x, 0);
      g.lineTo(x, h);
      g.stroke();
    }
    for (let y = 0; y < h; y += 32) {
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(w, y);
      g.stroke();
    }
    g.strokeStyle = "#fff1cc";
    g.lineWidth = 2;
    for (const path of [
      "M74 224 Q92 196 134 196 L788 196 L875 96 L905 96 L882 210 L956 227 L881 234 Q830 259 695 259 L142 259 Q48 257 74 224Z",
      "M390 234 L630 320 L680 318 L493 233 Z M790 220 L904 248 L916 245 L850 217",
      "M85 220 L155 219 L155 209 L109 209 M66 278 H952 M145 178 V296 M846 178 V296",
      "M80 410 H450 M265 345 Q242 354 254 470 L276 470 Q288 354 265 345 M254 383 L105 432 L253 407 M276 383 L425 432 L277 407 M255 448 L207 470 L323 470 L276 448",
      "M530 419 L755 393 L964 419 M752 393 V342 M520 462 H974",
    ])
      g.stroke(new Path2D(path));
    for (let x = 195; x < 762; x += 14) g.strokeRect(x, 216, 6, 8);
    for (const [x, y, r] of [
      [753, 407, 36],
      [639, 425, 17],
      [867, 425, 17],
      [418, 275, 21],
      [711, 274, 12],
      [167, 272, 9],
    ]) {
      g.beginPath();
      g.arc(x, y, r, 0, 7);
      g.stroke();
      g.beginPath();
      g.arc(x, y, r * 0.72, 0, 7);
      g.stroke();
    }
    g.fillStyle = "#ffe8ba";
    g.font = "23px monospace";
    g.fillText("BEIHANG    /    AVIATION     ·     13", 292, 69);
  } else if (kind === "sign" && text.includes("101")) {
    g.fillStyle = "#cad1d6";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#243969";
    g.fillRect(203, 0, 106, h);
    g.font = "bold 36px sans-serif";
    g.fillText("101–116", 118, 52);
    g.fillText("117–128", 394, 52);
    g.fillStyle = "#dd7929";
    g.fillText("←", 26, 52);
    g.fillText("→", 486, 52);
    g.fillStyle = "white";
    g.font = "bold 66px sans-serif";
    g.fillText("1F", 256, 52);
  } else if (kind === "poster") {
    if (text === "校园生活") {
      g.fillStyle = "#192846";
      g.fillRect(0, 0, w, h);
    }
    g.fillStyle = text === "温馨提示" ? "#dc8535" : "#25447a";
    g.fillRect(18, 18, w - 36, 124);
    g.fillStyle = "white";
    g.font = "bold 48px sans-serif";
    g.fillText(text, w / 2, 80);
    for (let i = 0; i < 14; i++) {
      g.fillStyle = i % 5 ? "#8395a6" : "#dd8938";
      g.fillRect(45, 190 + i * 31, i % 3 ? 405 : 290, 9);
    }
  } else {
    g.fillStyle = kind === "sign" ? "white" : "#293341";
    g.font = kind === "sign" ? "bold 48px sans-serif" : "bold 150px sans-serif";
    g.fillText(text, w / 2, h / 2, w * 0.95);
  }
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  return new T.MeshBasicMaterial({ map });
}
export function buildDorm13() {
  const group = new T.Group();
  group.name = "十三公寓公共空间";
  const list: number[][] = [],
    mats = new Map<string, T.Material>();
  function box(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color: number,
    angle = 0,
  ) {
    if (w > 0 && h > 0 && d > 0) list.push([x, y, z, w, h, d, color, angle]);
  }
  const interior: number[][] = [];
  const screens: T.Mesh[][] = [[], []];
  function panel(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    kind: string,
    text: string,
    back = false,
  ) {
    const k = kind + text;
    if (!mats.has(k)) mats.set(k, artwork(kind, text));
    const p = new T.Mesh(new T.PlaneGeometry(w, h), mats.get(k));
    p.position.set(x, y, z);
    if (back) p.rotation.y = Math.PI;
    group.add(p);
    return p;
  }
  const cream = 0xf5f0e6,
    oak = 0xd4aa74,
    metal = 0x444950,
    orange = 0xe08032;
  function door(x: number, y: number, z: number, back = false) {
    const s = back ? -1 : 1;
    box(x, y + 1.11, z, 1.04, 2.22, 0.12, 0xa98560);
    box(x, y + 1.06, z + s * 0.071, 0.91, 2.12, 0.04, oak);
    box(x - 0.34, y + 1, z + s * 0.11, 0.07, 0.32, 0.04, metal);
    box(x - 0.27, y + 1, z + s * 0.14, 0.18, 0.036, 0.04, 0xcbd0cf);
  }
  for (const [f, y] of levels.entries()) {
    // 按所有矩形边界切片。相邻走廊只铺一次地面，交汇处不封墙。
    const rs = rooms[f],
      sorted = (a: number[]) => [...new Set(a)].sort((a, b) => a - b);
    const xs = sorted(
      rs
        .flatMap(([a, b]) => [a, b])
        .concat(
          ...liftDoors.flatMap((x) => [x - 0.78, x + 0.78]),
          441.45,
          456.15,
          413,
          419,
          ...stairs.flatMap((s) => [s.x - 0.86, s.x + 0.86]),
        ),
    );
    const zs = sorted(
      rs.flatMap((r) => r.slice(2)).concat(189.98, 192, 187.8, 185.1),
    );
    const has = (x: number, z: number) =>
      rs.some(([a, b, c, d]) => x > a && x < b && z > c && z < d);
    for (let i = 1; i < xs.length; i++)
      for (let j = 1; j < zs.length; j++) {
        const a = xs[i - 1],
          b = xs[i],
          c = zs[j - 1],
          d = zs[j],
          x = (a + b) / 2,
          z = (c + d) / 2,
          w = b - a,
          l = d - c;
        if (!has(x, z)) continue;
        box(x, y - 0.035, z, w, 0.102, l, 0xe8e3d7);
        const voidAbove =
          !f && halls.some((t) => Math.abs(x - t) < 3) && z < 187.8;
        if (!voidAbove) box(x, y + 3.19, z, w, 0.13, l, cream);
        for (const side of [-1, 1]) {
          const u = side < 0 ? a : b,
            v = side < 0 ? c : d;
          if (
            !(side < 0
              ? i > 1 && has((xs[i - 2] + a) / 2, z)
              : i + 1 < xs.length && has((b + xs[i + 1]) / 2, z)) &&
            !(!f && Math.abs(u - 449) < 8 && z > 189.98 && z < 192)
          )
            box(u, y + 1.59, z, 0.09, 3.18, l, cream);
          if (has(x, v + side * 0.01)) continue;
          if (v === 188 && x > 487.6 && x < 490.8) continue;
          if (
            stairs.some(
              (s) =>
                Math.abs(x - s.x) < 0.86 &&
                ((s.f === f && v === 189.8) || (s.f + 1 === f && v === 185.1)),
            )
          )
            continue;
          if (
            !f &&
            side < 0 &&
            halls.some((t) => Math.abs(x - t) < 3) &&
            v < 184
          )
            continue;
          if (f === 1 && v === 187.8 && halls.some((t) => Math.abs(x - t) < 3))
            continue;
          if (v === liftWall && liftDoors.some((t) => Math.abs(t - x) < 0.78))
            continue;
          box(x, y + 1.59, v, w, 3.18, 0.09, cream);
          box(x, y + 0.09, v - side * 0.05, w, 0.15, 0.035, 0xb7aa95);
        }
      }
    for (const [a, b, c, d] of rs) {
      for (let x = Math.ceil(a); x < b; x++)
        box(x, y + 0.017, (c + d) / 2, 0.009, 0.002, d - c, 0xbcb7ad);
      for (let z = Math.ceil(c); z < d; z++)
        box((a + b) / 2, y + 0.017, z, b - a, 0.002, 0.009, 0xbcb7ad);
    }
    // 东厅左侧两台电梯沿东西方向并排，门面朝南（+z），与寝室门相对。
    mats.set("sign" + (f + 1) + "F", artwork("sign", f + 1 + "F"));
    landing(
      group,
      (x, y, z, w, h, d, c, r = 0) => interior.push([x, y, z, w, h, d, c, r]),
      f,
      mats,
      screens,
    );
    if (!f) {
      for (const x of [480.9, 481.7])
        box(x, 2.99, 187.87, 0.02, 0.31, 0.02, metal);
      box(481.3, 2.68, 187.87, 1.35, 0.34, 0.07, metal);
      panel(481.3, 2.68, 187.83, 1.31, 0.3, "sign", "← 电梯 LIFT", true);
    }
    for (let x = 395; x < 505; x += 3.45) {
      if (f < 2 && x > 440.8 && x < 457) continue;
      box(x, y + 3.11, 191, 1.12, 0.035, 0.29, 0xfffbe0);
      if (Math.abs(x - 479) > 4.8 && !serviceOrigins.some(t=>Math.abs(x-t)<1.55 || (f===1 && x>t && x<t+3.25))) door(x, y, 192.16, true);
      if (
        !(x > 481.45 && x < 491.35) &&
        !halls.some((t) => Math.abs(x - t) < 3.55) &&
        ![...spines, ...stairs.map((s) => s.x)].some(
          (t) => Math.abs(x - t) < 1.95,
        )
      )
        door(x, y, 189.84);
    }
    for (const x of spines) {
      for (let j = -2; j <= 2; j++) door(x + j * 2.8, y, 175.85);
      for (let z = 177; z < 190; z += 3)
        box(x, y + 3.09, z, 0.34, 0.05, 1.1, 0xfffbe2);
      panel(
        x + 1.8,
        y + 2.58,
        189.88,
        1.4,
        0.32,
        "sign",
        String(f + 1) + "F",
        false,
      );
    }
    if (f > 0) for (const x of [477, 481]) door(x, y, 192.16, true);
  }
  for (const { x, f } of stairs) {
    const y = f * H;
    for (let k = 0; k < 20; k++) {
      const z = 189.8 - ((k + 0.5) * 4.7) / 20,
        h = y + ((k + 1) * H) / 20;
      box(x, h - 0.1, z, 1.72, 0.2, 0.236, 0xc6c2ba);
      box(x, h, z + 0.109, 1.72, 0.012, 0.02, metal);
      for (const s of [-1, 1])
        box(x + s * 0.875, h + 1.25, z, 0.08, 3.1, 0.24, cream);
    }
    box(x, y + 4.9, 189.8, 1.72, 2.9, 0.09, cream);
    box(x, y + 1.55, 185.1, 1.72, 3.08, 0.09, cream);
    box(x, y + 4.1, 185.18, 1.58, 0.32, 0.06, orange);
  }
  for (const [i, x] of halls.entries()) {
    const front = i ? 181.65 : 182.85,
      mid = (front + 187.8) / 2;
    box(x, 6.43, mid, 6, 0.12, 187.8 - front, 0xbebfc0);
    for (const s of [-1, 1]) {
      if (i && s === 1) {
        box(x + 3.75, 4.79, mid, 0.09, 3.3, 187.8 - front, 0xe7a054);
        box(x + 3.35, 3.25, mid, 0.8, 0.14, 187.8 - front, cream);
        box(x + 3.35, 6.38, mid, 0.8, 0.14, 187.8 - front, cream);
        for (const z of [front, 187.8])
          box(x + 3.35, 4.8, z, 0.8, 3.2, 0.1, cream);
      } else box(x + s * 3, 4.79, mid, 0.09, 3.3, 187.8 - front, cream);
      box(x + s * 2.18, 1.49, front, 1.63, 2.98, 0.09, 0x637787);
      box(x + s * 1.35, 1.49, front, 0.085, 2.98, 0.13, metal);
    }
    box(x, 4.76, front, 6, 3.38, 0.1, 0x647885);
    box(x, 3.02, front, 6, 0.26, 0.15, metal);
    const railZ = i ? front + 0.08 : 187.84;
    for (let k = -3; k <= 3; k++)
      box(x + k * 0.82, 3.84, railZ, 0.044, 1.08, 0.045, metal);
    box(x, 4.39, railZ, 6, 0.06, 0.08, metal);
    box(x, 3.34, railZ, 6, 0.14, 0.11, metal);
    const glass = new T.Mesh(
      new T.BoxGeometry(5.95, 1, 0.025),
      new T.MeshBasicMaterial({
        color: 0x9ec7dc,
        transparent: true,
        opacity: 0.23,
        depthWrite: false,
      }),
    );
    glass.position.set(x, 3.85, railZ);
    group.add(glass);
    for (let k = 0; k < 22; k++)
      box(x, 6.28, front + 0.11 + k * 0.16, 5.98, 0.12, 0.055, 0x605950);
    box(x, 6.23, front + 3.65, 6, 0.14, 0.11, orange);
    if (!i) continue;
    // 东厅左侧玻璃护栏和橙色收边。
    box(x + 2.88, 4.34, mid, 0.065, 0.065, 5.95, metal);
    box(x + 2.88, 3.29, mid, 0.15, 0.19, 5.95, orange);
    for (let k = 0; k < 6; k++)
      box(x + 2.88, 3.82, front + 0.5 + k, 0.05, 1.04, 0.05, metal);
    const sideGlass = glass.clone();
    sideGlass.rotation.y = Math.PI / 2;
    sideGlass.position.set(x + 2.88, 3.82, mid);
    group.add(sideGlass);
    // 挑空东侧照片的视线朝南，画面左侧为东。墙画采用原创民航示意线稿。
    box(x, 4.86, 187.82, 5.98, 3.08, 0.09, metal);
    panel(x, 4.86, 187.76, 5.94, 3, "mural", "", true);
    const lamp = new T.Mesh(
      new T.CylinderGeometry(0.09, 0.09, 0.04, 16),
      new T.MeshBasicMaterial({ color: 0xfffbe1 }),
    );
    for (let k = -3; k <= 3; k++) {
      const light = lamp.clone();
      light.position.set(x + k * 0.81, 6.36, 187.25);
      group.add(light);
    }
    for (let k = -2; k <= 2; k++)
      box(x + k, 6.367, 187, 0.009, 0.01, 1.59, metal);
    for (const [dx, n] of [
      [2, "116"],
      [-2, "117"],
    ] as const) {
      door(x + dx, 0, 192.15, true);
      panel(x + dx, 1.72, 192.035, 0.24, 0.1, "number", n, true);
    }
    panel(
      x,
      2.48,
      192.1,
      2.35,
      0.32,
      "sign",
      "← 101–116      1F      117–128 →",
      true,
    );
    box(x, 1.46, 192.12, 2.65, 1.27, 0.04, 0xdce2e3);
    for (const [j, t] of ["校园生活", "温馨提示", "公寓公告"].entries())
      panel(x + 0.75 - j * 0.62, 1.57, 192.08, 0.56, 0.86, "poster", t, true);
    box(x + 3.15, 0.99, 191.94, 0.82, 1.98, 0.07, 0x9eabb6);
    panel(x + 3.15, 1, 191.89, 0.76, 1.9, "poster", "报修与诉求", true);
    box(x + 3.15, 0.035, 191.92, 0.93, 0.07, 0.4, metal);
    for (const [dx, z] of [
      [3.95, 191.76],
      [-1.85, 187.95],
    ]) {
      const yellow = new T.MeshBasicMaterial({ color: 0xffc400 });
      for (const side of [-1, 1]) {
        const leg = new T.Mesh(new T.BoxGeometry(0.36, 0.64, 0.024), yellow);
        leg.rotation.x = -side * 0.22;
        leg.position.set(x + dx, 0.33, z + side * 0.073);
        group.add(leg);
      }
      panel(x + dx, 0.32, z - 0.115, 0.31, 0.14, "number", "小心地滑", true);
    }
  }
  function batch(
    parts: number[][],
    geometry: T.BoxGeometry,
    material: T.Material,
  ) {
    const mesh = new T.InstancedMesh(geometry, material, parts.length);
    parts.forEach(([x, y, z, w, h, d, c, angle], i) => {
      mesh.setMatrixAt(
        i,
        new T.Matrix4()
          .makeRotationX(angle)
          .scale(new T.Vector3(w, h, d))
          .setPosition(x, y, z),
      );
      mesh.setColorAt(i, new T.Color(c));
    });
    group.add(mesh);
  }
  serviceDetails(group,interior);
  batch(list, new T.BoxGeometry(), new T.MeshLambertMaterial());
  // 室内用顶点明暗模拟顶灯漫射，避免室外日照把背光墙染成深蓝。
  const tile = new T.BoxGeometry(),
    colors: number[] = [];
  const { normal, position } = tile.attributes;
  for (let i = 0; i < normal.count; i++) {
    const light =
      normal.getY(i) > 0
        ? 1
        : normal.getY(i) < 0
          ? 0.66
          : normal.getX(i)
            ? 0.78
            : position.getY(i) > 0
              ? 0.65
              : 0.95;
    colors.push(light, light, light);
  }
  tile.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  batch(interior, tile, new T.MeshBasicMaterial({ vertexColors: true }));
  // 层门固定在各楼层，轿门和内饰随轿厢连续升降。门片缩入两侧门套。
  const unit = new T.BoxGeometry();
  const steel = brushed();
  const leaves = new T.InstancedMesh(
    unit,
    steel,
    2 * cars.length * (levels.length + 1),
  );
  leaves.userData.dynamic = true;
  leaves.frustumCulled = false;
  group.add(leaves);
  const matrix = new T.Matrix4();
  const cabins = cars.map((car, i) => {
    const cab = new T.Group();
    group.add(cab);
    function part(
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      d: number,
      color: number,
    ) {
      const m = new T.Mesh(
        unit,
        new T.MeshLambertMaterial({
          color,
          emissive: color,
          emissiveIntensity: 0.18,
        }),
      );
      m.scale.set(w, h, d);
      m.position.set(x, y, z);
      cab.add(m);
    }
    part(0, -0.028, -depth / 2, 2.12, 0.08, depth, 0x65646a);
    part(0, 2.43, -depth / 2, 2.12, 0.08, depth, cream);
    part(0, 1.2, -depth, 2.12, 2.42, 0.06, 0xa7b1b7);
    part(0, 1.01, -depth + 0.1, 1.97, 0.045, 0.05, metal);
    part(0, 2.31, -0.06, 2.12, 0.26, 0.06, metal);
    for (const side of [-1, 1]) {
      part(side * 1.04, 1.2, -depth / 2, 0.06, 2.42, depth, 0xc3c9cc);
      part(side * 0.94, 1, -depth / 2, 0.05, 0.04, 1.94, metal);
      part(side * 0.91, 1.12, -0.055, 0.29, 2.24, 0.055, metal);
      part(side * 0.48, 2.37, -1, 0.19, 0.035, 1.66, 0xfff7d6);
      part(side * 0.49, 1.2, -depth + 0.035, 0.012, 2.4, 0.01, metal);
    }
    for (let k = 0; k < levels.length; k++)
      part(-0.88, 1.15 + k * 0.092, -0.09, 0.058, 0.048, 0.012, 0xffce81);
    const display = panel(0, 1.65, -depth + 0.05, 0.72, 0.36, "sign", "1F");
    cab.add(display);
    const front = panel(0, 2.29, -0.11, 0.42, 0.16, "sign", "1F", true);
    cab.add(front);
    cab.position.set(liftDoors[i], car.y, liftWall);
    return { cab, display, front };
  });
  let previous = "";
  group.userData.updateLifts = () => {
    const key = cars.map((c) => [c.y, c.gap, c.target].join("/")).join(",");
    if (key === previous) return;
    previous = key;
    let slot = 0;
    cars.forEach((car, i) => {
      const { cab, display, front } = cabins[i];
      cab.position.y = car.y;
      display.material = front.material = mats.get("sign" + car.level + "F")!;
      const arrow = car.target > car.y ? "▲" : car.target < car.y ? "▼" : "";
      for (const screen of screens[i])
        screen.material = label(mats, "led", arrow + " " + car.level);
      function doors(y: number, z: number, gap: number) {
        const w = Math.max(0.001, 0.774 * (1 - gap));
        for (const side of [-1, 1])
          leaves.setMatrixAt(
            slot++,
            matrix
              .makeScale(w, 2.25, 0.036)
              .setPosition(liftDoors[i] + side * (0.777 - w / 2), y + 1.13, z),
          );
      }
      for (const y of levels)
        doors(y, liftWall + 0.045, car.y === y ? car.gap : 0);
      doors(car.y, liftWall - 0.052, car.gap);
    });
    leaves.instanceMatrix.needsUpdate = true;
  };
  group.userData.updateLifts();
  return group;
}

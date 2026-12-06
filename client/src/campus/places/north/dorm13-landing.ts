import * as T from "three";
import { levels, H, liftWall, liftDoors } from "./dorm13-lift.ts";

type Box = (
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  color: number,
  angle?: number,
) => void;
type Cache = Map<string, T.Material>;
function paint(
  draw: (g: CanvasRenderingContext2D) => void,
  transparent = false,
) {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  draw(c.getContext("2d")!);
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  return new T.MeshBasicMaterial({ map, transparent, toneMapped: false });
}
// 固定的室内反光和细拉丝，避免为每扇门实时渲染场景。
export function brushed() {
  return paint((g) => {
    const grad = g.createLinearGradient(0, 0, 0, 256);
    for (const [at, color] of [
      [0, "#464846"],
      [0.12, "#76685b"],
      [0.22, "#48474a"],
      [0.275, "#95a5b2"],
      [0.28, "#dae3eb"],
      [0.29, "#7d8995"],
      [0.42, "#b2aca0"],
      [0.61, "#92918c"],
      [0.82, "#bcc6cc"],
      [0.94, "#65676b"],
      [1, "#272727"],
    ] as const)
      grad.addColorStop(at, color);
    g.fillStyle = grad;
    g.fillRect(0, 0, 256, 256);
    const shade = g.createLinearGradient(0, 0, 256, 0);
    shade.addColorStop(0, "#0c1d2844");
    shade.addColorStop(0.55, "#ffffff17");
    shade.addColorStop(1, "#0c1d2844");
    g.fillStyle = shade;
    g.fillRect(0, 0, 256, 256);
    for (let j = 0; j < 256; j++) {
      g.fillStyle = j % 3 ? "#ffffff02" : "#00000004";
      g.fillRect(0, j, 256, 1);
    }
  });
}
export function label(cache: Cache, kind: string, text: string) {
  const key = kind + text;
  if (!cache.has(key))
    cache.set(
      key,
      paint((g) => {
        g.textAlign = "center";
        g.textBaseline = "middle";
        if (kind === "floor") {
          g.shadowColor = "#452811";
          g.shadowOffsetX = 6;
          g.shadowOffsetY = 7;
          g.shadowBlur = 10;
          g.fillStyle = "#c5c4bd";
          g.font = "190px Arial";
          g.fillText(text, 95, 139);
          g.font = "78px Arial";
          g.fillText("F", 177, 175);
          return;
        }
        g.fillStyle =
          kind === "led" ? "#131217" : kind === "exit" ? "#126646" : "#fff";
        g.fillRect(0, 0, 256, 256);
        if (kind === "led") {
          const [arrow, n] = text.split(" ");
          g.fillStyle = "#ff275c";
          g.font = "bold 70px Arial";
          g.fillText(arrow, 128, 64);
          g.font = "bold 125px Arial";
          g.fillText(n, 128, 166);
          return;
        }
        if (kind === "notice") {
          g.strokeStyle = "#b32024";
          g.lineWidth = 12;
          g.beginPath();
          g.arc(128, 89, 68, 0, Math.PI * 2);
          g.stroke();
          g.fillStyle = "#333";
          g.fillRect(82, 95, 87, 12);
          g.fillText("≈", 165, 81);
          g.beginPath();
          g.moveTo(80, 42);
          g.lineTo(176, 136);
          g.stroke();
          g.translate(0, 75);
        }
        g.fillStyle = kind === "exit" ? "#acffdc" : "#aa2020";
        g.font = "bold 48px sans-serif";
        g.fillText(text, 128, 130, 228);
      }, kind === "floor"),
    );
  return cache.get(key)!;
}
export function landing(
  group: T.Group,
  box: Box,
  f: number,
  cache: Cache,
  screens: T.Mesh[][],
) {
  const y = levels[f],
    z = liftWall,
    orange = 0xe78a37,
    silver = 0x95999a,
    white = 0xfff9ed,
    stone = 0x322c29;
  function sign(
    x: number,
    h: number,
    d: number,
    w: number,
    b: number,
    k: string,
    t: string,
    rot = 0,
  ) {
    const m = new T.Mesh(new T.PlaneGeometry(w, b), label(cache, k, t));
    m.position.set(x, y + h, d);
    m.rotation.y = rot;
    group.add(m);
    return m;
  }
  const center = (liftDoors[0] + liftDoors[1]) / 2;
  let edge = 482;
  for (const [i, x] of liftDoors.entries()) {
    const end = x - 0.78;
    box((edge + end) / 2, y + 1.55, z + 0.08, end - edge, 3.1, 0.05, orange);
    box((edge + end) / 2, y + 0.08, z + 0.112, end - edge, 0.14, 0.02, white);
    edge = x + 0.78;
    for (const side of [-1, 1])
      box(x + side * 0.813, y + 1.17, z + 0.07, 0.075, 2.34, 0.145, silver);
    box(x, y + 2.31, z + 0.066, 1.56, 0.12, 0.15, silver);
    box(x, y + 2.76, z, 1.56, 0.78, 0.21, orange);
    box(x, y + 0.025, z + 0.14, 1.56, 0.015, 0.27, stone);
    const a = x + (i ? -1 : 1) * 0.998;
    box(a, y + 1.22, z + 0.132, 0.128, 0.49, 0.045, silver);
    box(a, y + 1.55, z + 0.12, 0.118, 0.11, 0.024, silver);
    screens[i].push(sign(a, 1.36, z + 0.158, 0.126, 0.205, "led", " 1"));
    for (const dir of [-1, 1])
      if (levels[f + dir] !== undefined) {
        box(a, y + 1.115 + dir * 0.041, z + 0.158, 0.052, 0.051, 0.01, stone);
        sign(
          a,
          1.115 + dir * 0.041,
          z + 0.165,
          0.045,
          0.045,
          "button",
          dir > 0 ? "▲" : "▼",
        );
      }
  }
  box((edge + 487.6) / 2, y + 1.55, z + 0.08, 487.6 - edge, 3.1, 0.05, orange);
  box((edge + 487.6) / 2, y + 0.08, z + 0.112, 487.6 - edge, 0.14, 0.02, white);
  sign(center, 1.97, z + 0.12, 0.52, 0.52, "floor", String(f + 1));
  const sideDepth = 188 - z;
  box(487.54, y + 1.55, z + sideDepth / 2, 0.06, 3.1, sideDepth, orange);
  box(487.5, y + 0.08, z + sideDepth / 2, 0.025, 0.14, sideDepth, white);
  const ceilingDepth = 189.8 - z;
  box(
    center,
    y + 3.09,
    z + ceilingDepth / 2,
    5.6,
    0.035,
    ceilingDepth,
    0x555452,
  );
  for (let j = 0; j < Math.floor(ceilingDepth * 10); j++)
    box(center, y + 3.035, z + 0.05 + j * 0.1, 5.57, 0.08, 0.064, white);
  for (const x of liftDoors)
    for (const d of [z + 1.15, 188.55]) {
      const light = new T.Mesh(
        new T.CylinderGeometry(0.075, 0.075, 0.025, 20),
        new T.MeshBasicMaterial({ color: 0xfffbed }),
      );
      light.position.set(x, y + 2.99, d);
      group.add(light);
    }
  // 前室门扇沿墙敞开，给步行和自动寻路留出通道。
  box(487.6, y + 2.64, 188.9, 0.14, 0.78, 1.8, orange);
  sign(487.519, 2.43, 188.9, 0.54, 0.18, "exit", "安全出口", -Math.PI / 2);
  box(487.6, y + 0.024, 188.9, 0.23, 0.012, 1.8, stone);
  for (const side of [-1, 1]) {
    const d = 188.9 + side * 0.875;
    box(487.6, y + 1.14, d, 0.15, 2.28, 0.05, 0xb99970);
    const a = 487.13;
    box(a, y + 1.12, d, 0.86, 2.22, 0.046, 0xb3956f);
    box(a, y + 1.56, d, 0.18, 0.72, 0.055, 0x49626a);
    box(a - 0.31, y + 1, d - side * 0.056, 0.035, 0.24, 0.04, silver);
    for (const h of [0.9, 1.1])
      box(a - 0.31, y + h, d - side * 0.034, 0.035, 0.035, 0.07, silver);
    box(a - 0.18, y + 1.09, d, 0.13, 0.115, 0.056, 0xffce42);
    box(a - 0.18, y + 1.045, d, 0.13, 0.03, 0.058, 0xb82124);
    box(a + 0.26, y + 2.14, d, 0.22, 0.072, 0.105, silver);
  }
  // 前室尽端单门
  box(490.73, y + 1.13, 188.91, 0.06, 2.26, 1.18, 0x957956);
  box(490.69, y + 1.11, 188.91, 0.035, 2.2, 1.09, 0xb59974);
  box(490.665, y + 1.52, 189.18, 0.02, 0.7, 0.18, 0x8299a4);
  box(490.66, y + 1.09, 189.21, 0.03, 0.13, 0.14, 0xfaca38);
  box(490.64, y + 1.045, 189.21, 0.012, 0.04, 0.14, 0xb42123);
  box(490.63, y + 1, 189.34, 0.06, 0.23, 0.036, silver);
  box(490.65, y + 2.15, 189.22, 0.07, 0.07, 0.27, silver);
  box(490.65, y + 0.026, 188.91, 0.22, 0.015, 1.18, stone);
  // 折返梯两侧封墙，平台留足转身空间。
  for (const a of [487.64, 490.76])
    box(a, y + H / 2, 185.9, 0.08, H, 4.2, white);
  box(489.2, y + H / 2, 183.76, 3.2, H, 0.08, white);
  if (!f) box(490, y + 1.55, 188, 1.6, 3.1, 0.05, white);
  if (f === levels.length - 1) {
    box(488.4, y + 1.55, 188, 1.6, 3.1, 0.05, white);
    box(489.2, y + 3.11, 185.9, 3.2, 0.12, 4.2, white);
    return;
  }
  box(489.2, y + H / 2 - 0.065, 184.5, 3.04, 0.13, 1.4, 0xe7dfcf);
  sign(489.2, H / 2 + 1.45, 183.81, 0.19, 0.14, "notice", "禁止吸烟");
  box(489.2, y + H / 2 + 3.09, 184.5, 3.04, 0.12, 1.4, white);
  const spot = new T.Mesh(
    new T.CylinderGeometry(0.09, 0.09, 0.035, 20),
    new T.MeshBasicMaterial({ color: 0xfffae4 }),
  );
  spot.position.set(489.2, y + H / 2 + 3.02, 184.5);
  group.add(spot);
  for (const side of [-1, 1]) {
    const x = 489.2 + side * 0.77,
      rail = 489.2 + side * 0.052;
    for (let k = 0; k < 10; k++) {
      const d = 187.86 - k * 0.28,
        h = y + ((side < 0 ? k + 1 : 20 - k) * H) / 20;
      box(x, h - 0.1, d, 1.54, 0.2, 0.281, 0xe7dfcf);
      box(rail, h, d, 0.075, 0.012, 0.28, stone);
      for (const gap of [0.095, 0.108, 0.121])
        box(x, h + 0.002, d - side * gap, 1.44, 0.004, 0.006, 0x706a62);
      for (const dx of [-0.255, 0.255])
        box(x + dx, h - 0.096, d, 0.004, 0.198, 0.283, 0xa39c90);
      if (k % 3 === 0) box(rail, h + 0.43, d, 0.039, 0.92, 0.039, silver);
    }
    for (const h of [0.26, 0.46, 0.66, 0.95]) {
      const r = h > 0.9 ? 0.048 : 0.012;
      box(
        rail,
        y + (side < 0 ? 0.825 : 2.475) + h,
        186.6,
        r,
        r,
        Math.hypot(2.8, H / 2),
        silver,
        -side * Math.atan2(H / 2, 2.8),
      );
    }
  }
}

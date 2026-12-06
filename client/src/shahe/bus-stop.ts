import * as T from "three";
import { shaheBusStop as plan, site } from "./data/campus.ts";
import { Details, sign, yaw } from "./geometry.ts";

const silver = "#d9dcd4";
const edge = "#8e9997";
const slate = "#4d575b";
const frontFacing = yaw - Math.PI / 2;

type Panel = { title: string; color: string; sky: string };
const narrowPanels: Panel[] = [
  { title: "仰望星空", color: "#a684cb", sky: "#182043" },
  { title: "空天报国", color: "#de765b", sky: "#1a1d33" },
  { title: "北航沙河", color: "#9ba7e9", sky: "#23234c" },
];
function poster({ title, color, sky }: Panel, wide = false) {
  const canvas = document.createElement("canvas");
  canvas.width = wide ? 768 : 224;
  canvas.height = wide ? 384 : 448;
  const g = canvas.getContext("2d")!;
  const { width: w, height: h } = canvas;
  const background = g.createLinearGradient(0, 0, w, h);
  background.addColorStop(0, "#151624");
  background.addColorStop(1, sky);
  g.fillStyle = background;
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 95; i++) {
    const x = (i * 271 + 37) % w, y = (i * 67 + 25) % h;
    g.fillStyle = i % 7 === 0 ? "#c5c2dc" : "#7b80b1";
    g.globalAlpha = 0.28 + (i % 7) * 0.083;
    g.fillRect(x, y, i % 7 === 0 ? 2.3 : 1.2, i % 7 === 0 ? 2.3 : 1.2);
  }
  g.globalAlpha = 1;
  g.fillStyle = color;
  g.beginPath();
  g.ellipse(w * (wide ? 0.88 : 0.61), h * 0.82, w * 0.36, h * 0.32, -0.45, 0, 2 * Math.PI);
  g.fill();
  g.fillStyle = wide ? "#53457f" : "#484f8b";
  g.beginPath();
  g.ellipse(w * 0.93, h * 1.02, w * 0.66, h * 0.27, -0.16, 0, 2 * Math.PI);
  g.fill();
  g.fillStyle = "#eae9ec";
  g.font = wide ? '700 91px "PingFang SC", sans-serif' : '700 33px "PingFang SC", sans-serif';
  title.split("\n").forEach((text, i) => g.fillText(text, w * 0.10, h * 0.38 + i * h * 0.26, w * 0.64));
  g.font = wide ? '500 21px sans-serif' : '500 14px sans-serif';
  g.fillText("BEIHANG UNIVERSITY", w * 0.10, h * 0.90, w * 0.80);
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  return texture;
}

export function addBusStop(scene: T.Scene) {
  const group = new T.Group();
  group.name = "沙河校车站";
  scene.add(group);
  const structure = new Details();
  const { front, back, center } = plan;
  const [left, north, right, south] = plan.platform;
  const block = (a: number, b: number, c: number, d: number, y: number, top: number, material: string) =>
    structure.block(a, center + b, c, center + d, y, top, material);

  structure.block(left, north, right, south, 0, 0.135, "#a8a59a");
  for (let v = north + 0.09, row = 0; v < south - 0.32; v += 0.44, row++) {
    const tones = ["#bcb7a9", "#b4b0a4", "#c2bcb0", "#ada99d"];
    structure.block(left, v, left + 0.29, v + 0.424, 0, 0.147, row % 11 ? "#bca34e" : "#a88f49");
    for (let u = left + 0.32, col = 0; u < right - 0.08; u += 0.68, col++) {
      const end = Math.min(u + 0.666, right);
      structure.solidRect(u, v, end, v + 0.426, plan.platformHeight, tones[(col * 7 + row * 13) % tones.length]!);
    }
  }
  // 顺着道路的白色停靠线与黄色实物路缘。
  structure.solidRect(left - 0.73, north - 2.8, left - 0.62, south + 1.8, 0.017, "#dfdfd2");
  for (const v of [north - 2.8, south + 1.8])
    structure.solidRect(left - 2.45, v, left - 0.63, v + 0.11, 0.017, "#dfdfd2");
  for (let v = north - 1; v < south + 3; v += 7.2) {
    structure.solidRect(237.28, v, 237.44, v + 3.25, 0.018, "#c5a766");
  }

  function beam(u: number, v0: number, y0: number, v1: number, y1: number, width: number, depth: number, color: string) {
    const [x, z] = site(u, center + (v0 + v1) / 2);
    structure.geometry(new T.BoxGeometry(depth, Math.hypot(v1 - v0, y1 - y0), width)
      .rotateX(Math.atan2(v1 - v0, y1 - y0)).rotateY(yaw)
      .translate(x, (y0 + y1) / 2, z), color);
  }
  for (const u of [front, back]) {
    beam(u, -7.58, 3.19, 7.58, 3.19, 0.225, 0.27, silver);
    for (const side of [-1, 1]) {
      beam(u, side * 7.58, 3.19, side * 8.38, 1.025, 0.26, 0.28, silver);
      beam(u, side * 8.38, 1.025, side * 7.66, 0.19, 0.23, 0.28, silver);
    }
  }
  // 广角实拍中的折角由双榀端框与横梁组成，端头留出两个通行开口。
  for (const [v, y] of [[-8.38, 1.025], [8.38, 1.025], [-7.64, 3.18], [7.64, 3.18]]) {
    block(front - 0.10, v! - 0.095, back + 0.1, v! + 0.095, y! - 0.095, y! + 0.095, silver);
  }
  block(front - 0.17, -7.75, back + 0.17, 7.75, 3.25, 3.36, silver);
  block(front + 0.08, -7.60, back - 0.08, 7.61, 3.36, 3.42, "#657071");
  for (const v of [-6.12, -3.13, -0.18, 2.82, 5.82]) {
    block(front + 0.05, v - 0.075, back - 0.08, v + 0.075, 3.035, 3.22, edge);
    block(front + 0.35, v - 0.03, back - 0.34, v + 0.03, 3.023, 3.047, "#e8e7d8");
  }
  for (const v of plan.columns) {
    block(front - 0.082, v - 0.078, front + 0.082, v + 0.078, 0.135, 3.18, silver);
    block(back - 0.075, v - 0.065, back + 0.075, v + 0.065, 0.135, 3.19, edge);
    block(front - 0.125, v - 0.125, front + 0.125, v + 0.125, 0.14, 0.18, slate);
  }
  for (const v of [-7.28, -5.75, -4.35, -2.32, 0, 2.75, 4.38, 5.64, 7.28])
    block(back - 0.06, v - 0.035, back + 0.06, v + 0.035, 0.17, 3.16, edge);
  block(back - 0.08, -7.28, back + 0.08, 7.28, 0.135, 0.23, slate);
  block(back - 0.08, -7.28, back + 0.08, 7.28, 1.12, 1.165, edge);

  const glass = new T.Mesh(new T.PlaneGeometry(14.56, 2.89), new T.MeshPhongMaterial({
    color: "#9ab4ad", opacity: 0.17, transparent: true, depthWrite: false,
    side: T.DoubleSide, shininess: 95,
  }));
  const [glassX, glassZ] = site(back, center);
  glass.position.set(glassX, 1.69, glassZ);
  glass.rotation.y = frontFacing;
  glass.renderOrder = 1;
  group.add(glass);
  for (const h of [1.27, 1.37, 1.47, 1.57])
    block(back - 0.027, -7.23, back - 0.019, 7.23, h, h + 0.023, "#c2ccc3");

  for (const [a, b] of plan.benches) {
    for (const u of [back - 0.59, back - 0.46, back - 0.33, back - 0.2])
      block(u, a, u + 0.116, b, 0.55, 0.595, "#6a6457");
    for (const y of [0.745, 0.855, 0.965])
      block(back - 0.24, a, back - 0.15, b, y, y + 0.09, "#77746a");
    for (const v of [a + 0.16, b - 0.16])
      block(back - 0.55, v - 0.065, back - 0.19, v + 0.065, 0.135, 0.565, slate);
  }

  function lightbox(v: number, w: number, base: number, top: number, art: Panel, broad = false) {
    const u = back - 0.28;
    block(u, v - w / 2, back - 0.035, v + w / 2, base, top, "#272d33");
    block(u + 0.016, v - w * 0.35, back - 0.095, v + w * 0.35, 0.135, base, slate);
    const screen = new T.Mesh(new T.PlaneGeometry(w - 0.14, top - base - 0.19), new T.MeshBasicMaterial({
      map: poster(art, broad), color: "#d0ccd1",
    }));
    const [x, z] = site(u - 0.015, center + v);
    screen.position.set(x, (base + top) / 2 + 0.02, z);
    screen.rotation.y = frontFacing;
    group.add(screen);
  }
  lightbox(-6.58, 1.03, 0.66, 2.65, { title: "求是拓新", color: "#936779", sky: "#272b39" });
  plan.kiosks.forEach((v, i) => lightbox(v, 0.92, 0.49, 2.48, narrowPanels[i]!));
  lightbox(plan.widePanel, 3.52, 0.60, 2.48, {
    title: "欢迎\n新北航人", color: "#bba068", sky: "#252953",
  }, true);

  // 站名沿窄檐口悬挂，背面仍可透过玻璃看见草坪与树木。
  const name = new T.Shape();
  name.moveTo(-2.02, 0); name.lineTo(2.02, 0); name.lineTo(1.42, 0.44);
  name.lineTo(-1.52, 0.44); name.closePath();
  const nameplate = new T.ExtrudeGeometry(name, { depth: 0.23, bevelEnabled: false });
  const [x, z] = site(front + 0.26, center - 1.48);
  structure.geometry(nameplate.rotateY(frontFacing).translate(x, 3.41, z), slate);
  structure.finish(group, "校车站棚架与站台");
  sign(group, "沙 河 校 区", site(front + 0.01, center - 1.48), 3.64, 2.88, 0.30,
    frontFacing, "#deded6");
}

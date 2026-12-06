import * as T from "three";
import { campusWalkingRoads } from "../main/main-passages.js";
import { BusStopDetails, mergeBusGeometry } from "./newmain-bus-geometry.ts";
import {
  newMainBusStopBenchCenters, newMainBusStopBin, newMainBusStopFrameFeet, newMainBusStopFrames,
  newMainBusStopKiosk, newMainBusStopLocal, newMainBusStopOrigin, newMainBusStopPanels, newMainBusStopPlan,
  newMainBusStopQueue, newMainBusStopYaw,
} from "./newmain-bus-stop-plan.ts";
import { addNewMainCoaches } from "./newmain-coaches.ts";
import { newMainANorthPorch } from "./podium.js";

const silver = "#d9dcd4", edge = "#8e9997", slate = "#4d575b";
const blue = "#0d56b8";
const font = '"PingFang SC","Microsoft YaHei",sans-serif';

type Vertex = [number, number, number];

function quad(a: Vertex, b: Vertex, c: Vertex, d: Vertex) {
  const geometry = new T.BufferGeometry().setAttribute("position",
    new T.Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...d], 3));
  geometry.computeVertexNormals();
  return geometry;
}

function label(group: T.Group, name: string, u: number, y: number, v: number, width: number, height: number,
  pixels: [number, number], paint: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
  facing = 0, tint = "#efede8", faceGap = 0) {
  const canvas = document.createElement("canvas");
  [canvas.width, canvas.height] = pixels;
  paint(canvas.getContext("2d")!, ...pixels);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  const front = new T.PlaneGeometry(width, height).translate(0, 0, faceGap / 2);
  const geometry = faceGap ? mergeBusGeometry([front, front.clone().rotateY(Math.PI)]) : front;
  const panel = new T.Mesh(geometry, new T.MeshBasicMaterial({ map, color: tint }));
  panel.name = name;
  panel.position.set(u, y, v);
  panel.rotation.y = facing;
  group.add(panel);
}

function starPanel(g: CanvasRenderingContext2D, w: number, h: number, title: string, subtitle: string, tint: string) {
  const sky = g.createLinearGradient(0, 0, w, h);
  sky.addColorStop(0, "#111a31");
  sky.addColorStop(0.6, "#162946");
  sky.addColorStop(1, "#203859");
  g.fillStyle = sky;
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 235; i++) {
    const x = ((i * 883 + i * i * 37) % 1277) * w / 1277;
    const y = ((i * 127 + i * i * 53) % 827) * h / 827;
    g.globalAlpha = 0.18 + (i % 9) * 0.075;
    g.fillStyle = i % 3 ? "#aabdde" : "#f7e2ba";
    g.fillRect(x, y, i % 13 ? 1.6 : 3.8, i % 13 ? 1.6 : 3.8);
  }
  g.globalAlpha = 1;
  const glow = g.createRadialGradient(w * 0.69, h * 0.86, h * 0.08, w * 0.69, h * 0.86, h * 0.57);
  glow.addColorStop(0, tint);
  glow.addColorStop(0.66, "#263e63");
  glow.addColorStop(1, "#091326");
  g.beginPath();
  g.ellipse(w * 0.76, h * 1.12, w * 0.78, h * 0.57, -0.19, 0, Math.PI * 2);
  g.fillStyle = glow;
  g.fill();
  g.strokeStyle = tint;
  g.lineWidth = 2.4;
  g.stroke();
  g.beginPath();
  g.ellipse(w * 0.60, h * 0.76, w * 0.57, h * 0.24, -0.24, Math.PI * 0.93, Math.PI * 1.91);
  g.strokeStyle = "#7289b5";
  g.lineWidth = 1.6;
  g.stroke();
  g.fillStyle = "#c6d4ee";
  g.fillRect(w * 0.08, h * 0.30, w * 0.09, 3);
  g.fillStyle = "#faf4e7";
  g.textBaseline = "middle";
  g.font = `700 ${w > h ? 91 : 72}px ${font}`;
  g.fillText(title, w * 0.08, h * 0.43, w * 0.84);
  g.font = `500 ${w > h ? 36 : 25}px ${font}`;
  g.fillText(subtitle, w * 0.08, h * 0.54, w * 0.84);
}

function timetable(g: CanvasRenderingContext2D, w: number, h: number) {
  g.fillStyle = "#101d2a";
  g.fillRect(0, 0, w, h);
  g.fillStyle = "#0d56b8";
  g.fillRect(0, 0, w, 236);
  g.fillStyle = "#e7f2fe";
  g.font = `700 79px ${font}`;
  g.fillText("北航智慧校车", 50, 112);
  g.font = `500 45px ${font}`;
  g.fillText("学院路站（新主楼 A 座北侧）", 50, 188, w - 100);
  g.font = `700 71px ${font}`;
  g.fillText("学院路 → 沙河", 50, 375, w - 100);
  g.fillStyle = "#a9c1dc";
  g.font = `500 35px ${font}`;
  g.fillText("发车", 52, 495);
  g.fillText("座位", 356, 495);
  g.fillText("状态", 547, 495);
  const times = [["08:00", "98座", "正在检票"], ["08:50", "49座", "准点"], ["09:40", "49座", ""], ["10:30", "49座", ""]];
  times.forEach(([time, seats, status], i) => {
    const y = 527 + i * 138;
    g.fillStyle = i ? (i % 2 ? "#1c2d40" : "#162638") : "#254337";
    g.fillRect(36, y, w - 72, 114);
    g.fillStyle = i ? "#eef4fc" : "#d7f199";
    g.font = '700 63px "SF Mono", monospace';
    g.fillText(time!, 50, y + 77, 267);
    g.font = `600 48px ${font}`;
    g.fillText(seats!, 349, y + 74);
    g.fillStyle = i ? "#a6d9c1" : "#ffdc8e";
    g.font = `600 43px ${font}`;
    g.fillText(status!, 532, y + 72, w - 583);
  });
  g.fillStyle = "#c5d5e4";
  g.font = `500 48px ${font}`;
  g.fillText("请提前 5 分钟候车", 50, 1235);
  g.font = `500 39px ${font}`;
  g.fillText("线上购票 → 教职工 → 学生", 50, 1324, w - 100);
}

function platformGeometry(parts: BusStopDetails) {
  const { site, platform: p, approach: a, crossing, bays } = newMainBusStopPlan;
  const block = (u1: number, v1: number, u2: number, v2: number, y1: number, y2: number, color: string) =>
    parts.box((u1 + u2) / 2, (y1 + y2) / 2, (v1 + v2) / 2, u2 - u1, y2 - y1, v2 - v1, color);
  // 站台嵌进原绿带开口。侧石、砖缝和砖面各用不同标高。
  block(site.west, site.north, site.east, site.south, -0.04, 0.045, "#afa99b");
  block(p.west + 0.008, p.north, p.east - 0.008, p.south - 0.008, 0.045, 0.136, "#a39d8d");
  for (const u of [p.west + 0.075, p.east - 0.075])
    block(u - 0.075, p.north, u + 0.075, p.south, 0.047, p.height, "#c9c4b7");
  block(p.west + 0.15, p.south - 0.065, p.east - 0.15, p.south, 0.047, p.height, "#d4cbb5");

  const tones = ["#bcb7a9", "#b4b0a4", "#c2bcb0", "#b8b2a5"];
  const tile = (u1: number, v1: number, u2: number, v2: number, y: (v: number) => number, color: string) =>
    parts.geometry(quad([u1, y(v1), v1], [u1, y(v2), v2], [u2, y(v2), v2], [u2, y(v1), v1]), color);
  function paving(north: number, south: number, floor: (v: number) => number) {
    for (let v = north, row = 0; v < south - 0.01; v += 0.56, row++)
      for (let u = p.west + 0.15 - (row % 2) * 0.43, col = 0; u < p.east - 0.15; u += 0.86, col++)
        tile(Math.max(p.west + 0.15, u) + 0.007, v + 0.006,
          Math.min(u + 0.853, p.east - 0.15), Math.min(v + 0.554, south),
          floor, tones[(row * 7 + col * 3) % tones.length]!);
  }
  paving(p.north, -3.55, () => p.height);
  const rampHeight = (v: number) => p.height * (v - a.north) / (p.north - a.north);
  tile(p.west, a.north, p.east, p.north, (v) => rampHeight(v) - 0.004, "#a39d8d");
  paving(a.north, p.north, rampHeight);
  for (const u of [p.west, p.east - 0.15])
    tile(u, a.north, u + 0.15, p.north, rampHeight, "#c9c4b7");
  const rise = rampHeight(a.westLanding);
  const corner = p.west - rise / p.height * (p.west - a.west);
  tile(a.west, a.north, p.west, a.westLanding, () => -0.007, "#b8b3a5");
  const westSlope = new T.BufferGeometry().setAttribute("position", new T.Float32BufferAttribute([
    p.west, 0, a.north, corner, 0, a.westLanding, p.west, rise, a.westLanding,
    corner, 0, a.westLanding, corner, -0.013, a.westLanding, p.west, rise, a.westLanding,
    corner, -0.013, a.westLanding, p.west, -0.013, a.westLanding, p.west, rise, a.westLanding,
  ], 3));
  westSlope.computeVertexNormals();
  parts.geometry(westSlope, "#bcb7a9");

  // 黄石安全砖和两排触感凸点。
  const stud = new T.CylinderGeometry(0.019, 0.023, 0.009, 6);
  for (let u = p.west + 0.15; u < p.east - 0.15; u += 0.32) {
    const end = Math.min(u + 0.312, p.east - 0.15);
    tile(u, -3.546, end, p.south - 0.065, () => p.height, "#bca34e");
    for (const v of [-3.47, -3.35])
      for (let x = u + 0.066; x < end - 0.025; x += 0.092)
        parts.geometry(stud.clone().translate(x, p.height + 0.003, v), "#d7ba61");
  }
  stud.dispose();

  const [from, to] = crossing;
  tile(from, -15.68, to, -2.65, () => -0.008, "#b0ac9d");
  // 原路中心线略向南偏，路肩收在实际沥青北边缘，泊位内部沿用原路面。
  const lane = campusWalkingRoads.find(({ id }) => id === "1368356818");
  if (!lane) return;
  const centerline = lane.points.map(([x, z]) => newMainBusStopLocal(x, z));
  for (let i = 1; i < centerline.length; i++) {
    const [u0, v0] = centerline[i - 1]!, [u1, v1] = centerline[i]!;
    const edgeV = (u: number) => T.MathUtils.lerp(v0, v1, (u - u0) / (u1 - u0)) - lane.width / 2 + 0.015;
    for (const [west, east] of [[0, site.east], bays[1]] as const) {
      const left = Math.max(u0, west), right = Math.min(u1, east);
      if (left >= right) continue;
      parts.geometry(quad(
        [left, -0.018, p.south], [left, -0.018, edgeV(left)],
        [right, -0.018, edgeV(right)], [right, -0.018, p.south],
      ), "#2d3236");
    }
  }
}

function roadPaint(group: T.Group) {
  const marks = new BusStopDetails();
  const line = (x: number, z: number, a: number, b: number, color: string) =>
    marks.geometry(quad([x, 0.016, z], [x, 0.016, b], [a, 0.016, b], [a, 0.016, z]), color);
  for (const [west, east] of newMainBusStopPlan.bays) {
    line(west, -3.05, east, -2.93, "#eee8d8");
    line(west, -2.93, west + 0.10, -1.79, "#eee8d8");
    line(east - 0.10, -2.93, east, -1.79, "#eee8d8");
    line(west, -1.79, west + 0.10, 1.05, "#e7d6a8");
    line(east - 0.10, -1.79, east, 1.05, "#e7d6a8");
    for (let u = west + 0.12; u < east - 0.12; u += 2.6)
      line(u, 0.94, Math.min(u + 1.46, east - 0.12), 1.05, "#f0dfb5");
  }
  for (let v = -2.48; v < 2.03; v += 0.68)
    line(63.18, v, 66.15, v + 0.32, "#e6e1d0");
  marks.finish(group, "两处校车泊位与 A 座人行横道", new T.MeshLambertMaterial({
    vertexColors: true, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
  }), false);
}

function shelterGeometry(group: T.Group, parts: BusStopDetails) {
  const { shelter: p, platform } = newMainBusStopPlan;
  const box = (u: number, y: number, v: number, w: number, h: number, d: number, color: string) =>
    parts.box(u, y, v, w, h, d, color);
  const post = (u: number, y0: number, v0: number, y1: number, v1: number, color: string, width: number, depth: number) => {
    const geometry = new T.BoxGeometry(width, Math.hypot(y1 - y0, v1 - v0), depth);
    geometry.rotateX(Math.atan2(v1 - v0, y1 - y0)).translate(u, (y0 + y1) / 2, (v0 + v1) / 2);
    parts.geometry(geometry, color);
  };
  const center = (p.west + p.east) / 2, middle = (p.north + p.south) / 2;
  for (const u of newMainBusStopFrames) {
    for (const v of newMainBusStopFrameFeet) {
      const side = Math.sign(v - middle);
      box(u, 0.20, v, 0.30, 0.12, 0.36, slate);
      post(u, 0.25, v, 1.18, v + side * 0.20, silver, 0.18, 0.19);
      post(u, 1.17, v + side * 0.20, 3.27, v - side * 0.11, silver, 0.18, 0.19);
      post(u, 1.18, v + side * 0.20, 3.26, v - side * 0.11, edge, 0.187, 0.057);
    }
    box(u, 3.18, middle, 0.19, 0.18, 2.73, silver);
  }
  box(center, 3.3, middle, p.east - p.west, 0.12, p.south - p.north, silver);
  box(center, 3.365, middle, 16.15, 0.03, 3.05, "#5b666b");
  for (const v of [p.north + 0.019, p.south - 0.019])
    box(center, 3.235, v, 16.33, 0.036, 0.038, edge);

  const lighting = new BusStopDetails();
  for (let u = 41.5; u <= 53.5; u += 3) {
    box(u, 3.15, middle, 0.15, 0.17, 2.95, edge);
    lighting.box(u, 3.058, middle, 0.052, 0.022, 2.36, "#f4f0e4");
  }
  lighting.finish(group, "五道暖白嵌入式顶灯", new T.MeshBasicMaterial({ vertexColors: true }), false);

  const back = -10.15;
  box(center, 0.20, back, 15.82, 0.12, 0.13, slate);
  box(center, 3.15, back, 15.82, 0.13, 0.13, edge);
  for (let i = 0; i <= 8; i++) box(39.63 + i * 1.966, 1.68, back, 0.058, 2.94, 0.103, edge);
  for (const y of [1.25, 1.35, 1.45, 1.55])
    box(center, y, back, 15.73, 0.023, 0.015, "#c5cfca");
  const glass = new T.Mesh(new T.PlaneGeometry(15.77, 2.89), new T.MeshPhongMaterial({
    color: "#9ab4ae", opacity: 0.22, transparent: true, depthWrite: false,
    side: T.DoubleSide, forceSinglePass: true, shininess: 70,
  }));
  glass.name = "候车亭淡青灰防风玻璃";
  glass.position.set(center, 1.68, back);
  group.add(glass);

  for (const { u, width, title, subtitle, planet } of newMainBusStopPanels) {
    box(u, 1.67, -9.90, width, 1.96, 0.18, "#272d33");
    box(u, 0.43, -9.95, width * 0.62, 0.58, 0.24, slate);
    label(group, `航空星空灯箱 · ${title}`, u, 1.67, -9.804, width - 0.10, 1.86,
      [width > 2 ? 1024 : 448, 640], (g, w, h) => starPanel(g, w, h, title, subtitle, planet));
  }

  const shield = new T.Shape();
  shield.moveTo(-2.67, 0.44);
  shield.lineTo(-2.32, 0);
  shield.lineTo(2.32, 0);
  shield.lineTo(2.67, 0.44);
  shield.closePath();
  parts.geometry(new T.ExtrudeGeometry(shield, { depth: 0.09, bevelEnabled: false })
    .translate(center, 2.92, p.south - 0.09), slate);
  label(group, "学院路校区 · 校车站双面站名牌", center, 3.14, p.south - 0.045,
      4.65, 0.28, [1280, 104], (g, w, h) => {
        g.fillStyle = "#4d575b"; g.fillRect(0, 0, w, h);
        g.fillStyle = "#fcf8ed"; g.textAlign = "center"; g.textBaseline = "middle";
        g.font = `700 86px ${font}`;
        g.fillText("学 院 路 校 区 · 校 车 站", w / 2, h / 2, w - 40);
      }, 0, "#ffffff", 0.092);

  for (const u of newMainBusStopBenchCenters) {
    for (let i = 0; i < 4; i++) box(u, 0.59, -9.32 + i * 0.128, 2.56, 0.062, 0.113, "#8a6f56");
    for (const y of [0.79, 0.91, 1.03]) box(u, y, -9.36, 2.56, 0.09, 0.058, "#9c7b5e");
    for (const x of [u - 1.04, u + 1.04]) {
      box(x, 0.37, -8.98, 0.085, 0.46, 0.085, "#40494c");
      box(x, 0.61, -9.34, 0.085, 0.94, 0.083, "#40494c");
      box(x, 0.55, -9.12, 0.085, 0.065, 0.48, "#40494c");
    }
  }
  const bin = newMainBusStopBin;
  box(bin.u, (bin.top + platform.height) * 0.5, bin.v, bin.width, bin.top - platform.height, bin.depth, slate);
  for (const [i, color] of ["#287f8e", "#555e65"].entries()) {
    const u = bin.u + (i ? 0.22 : -0.22);
    box(u, 0.825, bin.v + 0.209, 0.37, 0.23, 0.014, color);
    box(u, 0.85, bin.v + 0.219, 0.27, 0.087, 0.013, "#202a30");
  }
  const kiosk = newMainBusStopKiosk;
  box(kiosk.u, 0.176, kiosk.v, kiosk.width, 0.072, kiosk.depth, "#3f494e");
  box(kiosk.u, 1.25, kiosk.v, kiosk.caseWidth, 2.22, kiosk.faceWidth, "#272d33");
  box(kiosk.u, 2.29, kiosk.v, 0.258, 0.12, kiosk.faceWidth, blue);
  box(kiosk.u, kiosk.top - 0.02, kiosk.v, 0.34, 0.04, 1.00, "#353e46");
  for (const side of [-1, 1])
    box(kiosk.u + side * 0.122, 0.42, kiosk.v, 0.008, 0.026, 0.59, "#657781");
  label(group, kiosk.name, kiosk.u, 1.349, kiosk.v, 0.82, 1.62,
    [768, 1536], timetable, Math.PI / 2, "#efede8", kiosk.caseWidth + 0.004);
}

function queueGeometry(group: T.Group, parts: BusStopDetails) {
  const { rows, posts, baseRadius } = newMainBusStopQueue;
  const floor = newMainBusStopPlan.platform.height;
  const pole = new T.CylinderGeometry(0.025, 0.025, 0.92, 10);
  const base = new T.CylinderGeometry(baseRadius - 0.014, baseRadius, 0.035, 12);
  const west = posts[0]!, east = posts.at(-1)!;
  for (const v of rows) {
    for (const u of posts) {
      parts.geometry(pole.clone().translate(u, floor + 0.46, v), "#aeb7b4");
      parts.geometry(base.clone().translate(u, floor + 0.0175, v), "#6b7473");
    }
    parts.box((west + east) / 2, floor + 0.85, v, east - west, 0.055, 0.02, blue);
  }
  pole.dispose(); base.dispose();
  rows.slice(0, 2).forEach((v, i) => {
    const u = west;
    parts.box(u, 1.16, v, 0.028, 0.24, 0.46, "#324b68");
    label(group, "排队入口指引", u - 0.016, 1.16, v, 0.44, 0.22, [448, 224], (g, w, h) => {
      g.fillStyle = "#163d66"; g.fillRect(0, 0, w, h);
      g.fillStyle = "#f5f2e7"; g.textAlign = "center"; g.textBaseline = "middle";
      g.font = `700 68px ${font}`;
      g.fillText(i === 0 ? "线上购票优先" : "教职工 · 学生", w / 2, h / 2, w - 36);
    }, -Math.PI / 2);
  });
}

function northPorch(parts: BusStopDetails) {
  const [nw, ne, se, sw] = newMainANorthPorch.corners;
  const top = newMainANorthPorch.height;
  const at = (point: readonly number[], y: number): Vertex => [point[0]!, y, point[1]!];
  parts.geometry(quad(at(nw, top), at(ne, top), at(se, top), at(sw, top)), "#aba89b");
  parts.geometry(quad(at(nw, 0), at(nw, top), at(sw, top), at(sw, 0)), "#b9b4a8");
  parts.geometry(quad(at(ne, 0), at(se, 0), at(se, top), at(ne, top)), "#b9b4a8");
  parts.geometry(quad(at(sw, 0), at(sw, top), at(se, top), at(se, 0)), "#415a65");
  for (let i = 0; i <= 4; i++) {
    const t = i / 4;
    parts.box(T.MathUtils.lerp(sw[0], se[0], t), top / 2, T.MathUtils.lerp(sw[1], se[1], t) - 0.017,
      0.048, top, 0.036, "#888f90");
  }
}

export function addNewMainBusStop(scene: T.Scene): T.Group {
  const group = new T.Group();
  group.name = "新主楼校车站";
  group.position.set(newMainBusStopOrigin[0], 0, newMainBusStopOrigin[1]);
  group.rotation.y = newMainBusStopYaw;
  const structure = new BusStopDetails();
  platformGeometry(structure);
  shelterGeometry(group, structure);
  queueGeometry(group, structure);
  northPorch(structure);
  structure.finish(group, "花岗岩站台与银灰棚架");
  roadPaint(group);
  addNewMainCoaches(group);
  scene.add(group);
  return group;
}

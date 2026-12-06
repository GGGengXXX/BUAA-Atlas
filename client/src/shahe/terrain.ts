import * as T from "three";
import { areas, bounds, buildings, campusOutline, east, local, mirror, points, roads, shaheBusStop, site, south, southGate, track,
  type Area, type Point, type Road } from "./data/campus.ts";
import { edgeDistance, inside, isWalkable } from "./navigation.ts";
import { libraryFloors } from "./library-plan.ts";

const pad = 120;
export const extent = { x: -pad, y: -pad, w: bounds.width + 2 * pad, h: bounds.height + 2 * pad };
const colors: Record<string, string> = {
  park: "#839b6e", grass: "#9ba581", garden: "#85a376", forest: "#78926b", water: "#688986",
  square: "#b7b0a2", construction: "#b5a88a", stadium: "#9fa082", soccer: "#608656",
  basketball: "#688c79", volleyball: "#a59679", tennis: "#6c8c8c", gymnastics: "#9ca590", running: "#a38a76",
};
function randomSeed(seed: number) {
  return () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
}
function path(context: CanvasRenderingContext2D, points: Point[], closed = false) {
  context.beginPath();
  points.forEach(([x, z], i) => i ? context.lineTo(x, z) : context.moveTo(x, z));
  if (closed) context.closePath();
}
function polygon(context: CanvasRenderingContext2D, points: Point[], color: string) {
  path(context, points, true);
  context.fillStyle = color;
  context.fill();
}
export function trackPoint(u: number, v: number): Point {
  const c = Math.cos(track.angle), s = Math.sin(track.angle);
  return site(track.center[0] + u * c - v * s, track.center[1] + u * s + v * c);
}
function drawTrack(g: CanvasRenderingContext2D) {
  const [x, z] = trackPoint(0, 0), [rightX, rightZ] = trackPoint(1, 0);
  g.save();
  g.translate(x, z);
  g.rotate(Math.atan2(rightZ - z, rightX - x));
  const straight = track.straight / 2;
  const oval = (radius: number) => {
    g.beginPath();
    g.arc(0, -straight, radius, Math.PI, 0);
    g.arc(0, straight, radius, 0, Math.PI);
    g.closePath();
  };
  oval(track.radius + track.lanes * 1.22 + 0.8);
  g.fillStyle = "#a85a47";
  g.fill();
  oval(track.radius);
  g.fillStyle = "#759055";
  g.fill();
  g.save();
  g.clip();
  for (let v = -59; v < 54; v += 9.8) {
    g.fillStyle = (Math.round(v / 9.8) % 2) ? "#64844b" : "#688b4e";
    g.fillRect(-32, v, 64, 9.8);
  }
  g.restore();
  g.lineWidth = 0.13;
  g.strokeStyle = "#f2e4cc";
  for (let i = 0; i <= track.lanes; i++) {
    oval(track.radius + i * 1.22);
    g.stroke();
  }
  g.strokeStyle = "#ebedcc";
  g.strokeRect(-30, -49, 60, 98);
  g.strokeRect(-19, -49, 38, 16);
  g.strokeRect(-19, 33, 38, 16);
  g.strokeRect(-9.2, -49, 18.4, 5);
  g.strokeRect(-9.2, 44, 18.4, 5);
  g.beginPath(); g.moveTo(-30, 0); g.lineTo(30, 0); g.stroke();
  g.beginPath(); g.arc(0, 0, 9.15, 0, Math.PI * 2); g.stroke();
  g.beginPath(); g.arc(0, 0, 0.26, 0, Math.PI * 2); g.fillStyle = "#ebedcc"; g.fill();
  for (const v of [-45, 50]) {
    g.beginPath(); g.moveTo(-track.radius - 9.76, v); g.lineTo(-track.radius, v); g.stroke();
  }
  g.restore();
}

const cellLayout: Record<string, [number, number]> = { basketball: [5, 3], volleyball: [3, 2], tennis: [3, 1] };
function drawCourts(g: CanvasRenderingContext2D, { id, points, kind }: Area) {
  const locations = points.map(local);
  const xs = locations.map(([u]) => u), zs = locations.map(([, v]) => v);
  const minX = Math.min(...xs) + 3, minZ = Math.min(...zs) + 3;
  const [n, m] = id === "west-courts" ? [6, 1] : cellLayout[kind]!;
  const width = (Math.max(...xs) - minX - 3) / n, length = (Math.max(...zs) - minZ - 3) / m;
  const [x, z] = site(minX, minZ);
  g.save();
  g.transform(east[0], east[1], south[0], south[1], x, z);
  for (let col = 0; col < n; col++) {
    for (let row = 0; row < m; row++) {
      g.save();
      const u = col * width + 1.6, v = row * length + 1.4, w = width - 3.2, d = length - 2.8;
      g.translate(u, v);
      g.fillStyle = kind === "volleyball" ? "#b58975" : "#4f78a3";
      g.fillRect(0, 0, w, d);
      g.strokeStyle = "#ece9d9"; g.lineWidth = 0.11;
      g.strokeRect(0, 0, w, d);
      g.beginPath(); g.moveTo(0, d / 2); g.lineTo(w, d / 2); g.stroke();
      if (kind === "basketball") {
        const key = w * 0.4, radius = w * 0.35;
        g.fillStyle = "#a76558";
        g.fillRect((w - key) / 2, 0, key, d * 0.19);
        g.fillRect((w - key) / 2, d * 0.81, key, d * 0.19);
        g.strokeRect((w - key) / 2, 0, key, d * 0.19);
        g.strokeRect((w - key) / 2, d * 0.81, key, d * 0.19);
        for (const [y, start] of [[1.6, 0], [d - 1.6, Math.PI]]) {
          g.beginPath(); g.arc(w / 2, y!, radius, start!, start! + Math.PI); g.stroke();
        }
        g.beginPath(); g.arc(w / 2, d / 2, radius * 0.64, 0, Math.PI * 2); g.stroke();
      } else {
        g.strokeRect(w * 0.13, d * 0.21, w * 0.74, d * 0.58);
      }
      g.restore();
    }
  }
  g.restore();
}
function paving(g: CanvasRenderingContext2D, area: Area) {
  g.save();
  path(g, area.points, true); g.clip();
  const [x, z] = site(0, 0);
  g.transform(east[0], east[1], south[0], south[1], x, z);
  const localPoints = area.points.map(local);
  const u0 = Math.floor(Math.min(...localPoints.map(([u]) => u)) / 2.2),
    u1 = Math.ceil(Math.max(...localPoints.map(([u]) => u)) / 2.2);
  const v0 = Math.floor(Math.min(...localPoints.map(([, v]) => v)) / 1.45),
    v1 = Math.ceil(Math.max(...localPoints.map(([, v]) => v)) / 1.45);
  const rand = randomSeed(48);
  g.fillStyle = "#a29d8e";
  g.fillRect(u0 * 2.2 - 2.2, v0 * 1.45, (u1 - u0 + 2) * 2.2, (v1 - v0 + 1) * 1.45);
  for (let v = v0; v < v1; v++) {
    for (let u = u0 - 1; u < u1; u++) {
      const tone = 65 + rand() * 7;
      g.fillStyle = `hsl(39 12% ${tone}%)`;
      g.fillRect(u * 2.2 + (v % 2) * 1.1, v * 1.45, 2.16, 1.41);
    }
  }
  g.restore();
}
export function makeGround() {
  const canvas = document.createElement("canvas");
  const scale = 2.6;
  canvas.width = Math.round(extent.w * scale);
  canvas.height = Math.round(extent.h * scale);
  const g = canvas.getContext("2d")!;
  g.scale(scale, scale);
  g.translate(pad, pad);
  g.fillStyle = "#aab4a0";
  g.fillRect(-pad, -pad, extent.w, extent.h);
  polygon(g, campusOutline, "#95a67f");
  const order = ["park", "grass", "forest", "garden", "construction", "stadium", "soccer", "swimming_pool", "water"];
  for (const kind of order) {
    for (const area of areas) if (area.kind === kind) polygon(g, area.points, colors[kind] ?? "#829b7b");
  }
  const rand = randomSeed(12094);
  g.save();
  path(g, campusOutline, true);
  g.clip();
  for (let i = 0; i < 44000; i++) {
    g.fillStyle = rand() > 0.44 ? "rgba(231,220,177,.11)" : "rgba(73,90,50,.08)";
    g.fillRect(rand() * bounds.width, rand() * bounds.height, 0.6 + rand() * 3.4, 0.4 + rand() * 2.1);
  }
  g.restore();
  for (const area of areas) {
    if (area.kind === "square") paving(g, area);
    if (cellLayout[area.kind]) {
      polygon(g, area.points, colors[area.kind]!);
      drawCourts(g, area);
    }
  }
  const courtGreen = (u: number, v: number, w: number, d: number) =>
    polygon(g, [site(u, v), site(u + w, v), site(u + w, v + d), site(u, v + d)], "#81966c");
  for (const [start, width] of [[-42, 37], [39, 43]]) {
    for (const [v, length] of [[1.2, 51], [63.5, 51]]) courtGreen(start!, v!, width!, length!);
  }
  for (const [u, v, w, d] of [[16, 269, 15, 37], [16, 357, 15, 18], [21, 398, 16, 22], [21, 450, 16, 26]])
    courtGreen(u!, v!, w!, d!);
  const visibleRoads = roads.filter(({ id }) => id !== "mirror-crossing" && id !== "south-walk");
  const paths = visibleRoads.filter(({ kind }) => kind === "path");
  const streets = visibleRoads.filter(({ kind }) => kind !== "path");
  g.lineJoin = "round";
  g.lineCap = "round";
  function strokeRoad(road: Road, width: number, color: string) {
    path(g, road.points);
    g.lineWidth = width;
    g.strokeStyle = color;
    g.stroke();
  }
  // 西侧门外的校车接驳道与底图共用一张地表贴图。
  const westDrive = [site(6.5, 446), ...southGate.westDrive.map(([u, v]) => site(u, v))];
  path(g, westDrive);
  g.lineWidth = 4.7;
  g.strokeStyle = "#777c75";
  g.stroke();
  // 先铺边带，再铺连续路面，避免相邻路段的人行带盖住路口。
  for (const road of paths) strokeRoad(road, road.width + 0.4, "#c4bd9f");
  for (const road of streets) strokeRoad(road, road.width + (road.edgeWidth ?? 2), "#b9b6a8");
  for (const road of paths) strokeRoad(road, road.width, "#c1b8a6");
  for (const road of streets) strokeRoad(road, road.width, road.context ? "#757d76" : "#777c75");
  g.setLineDash([3, 3.8]);
  for (const road of streets)
    if (road.width >= 7.5 && road.points.length > 2)
      strokeRoad(road, 0.115, road.context ? "#dec58b" : "#c7c5b5");
  g.setLineDash([]);
  for (const [id, at] of Object.entries(points)) {
    if (!id.startsWith("694") && id !== "4370555546") continue;
    const [u, v] = local(at);
    for (let i = 0; i < 6; i++) {
      const du = i * 0.63 - 1.65;
      polygon(g, [site(u + du, v - 1.9), site(u + du + 0.28, v - 1.9),
        site(u + du + 0.28, v + 1.9), site(u + du, v + 1.9)], "#d8d6c6");
    }
  }
  // 公园轴线铺装位于铺地图之上，镜池的实体水面由场景模块绘制。
  drawTrack(g);
  const [mx, mz] = site(...mirror.center);
  g.beginPath(); g.arc(mx, mz, mirror.radius, 0, Math.PI * 2); g.fillStyle = "#bcb4a2"; g.fill();
  g.lineWidth = 0.22; g.strokeStyle = "#888676"; g.stroke();
  return canvas;
}

export function groundGeometry() {
  const {x,y,w,h}=extent;
  const shape=new T.Shape();
  shape.moveTo(x,-y);
  shape.lineTo(x,-y-h);
  shape.lineTo(x+w,-y-h);
  shape.lineTo(x+w,-y);
  shape.closePath();
  for (const {ring} of libraryFloors[2].holes) {
    const hole=new T.Path();
    ring.forEach(([u,v],i)=>{
      const [px,pz]=site(u,v);
      if (i) hole.lineTo(px,-pz);
      else hole.moveTo(px,-pz);
    });
    hole.closePath();
    shape.holes.push(hole);
  }
  const geometry=new T.ShapeGeometry(shape).rotateX(-Math.PI/2).translate(0,-0.035,0);
  const {position,uv}=geometry.attributes;
  for (let i=0;i<position.count;i++) uv.setXY(i,(position.getX(i)-x)/w,1-(position.getZ(i)-y)/h);
  return geometry;
}

export function makeTrees(): [number, number, number, number][] {
  const random = randomSeed(950361);
  const trees: [number, number, number, number][] = [];
  const dry = areas.filter((a) => a.kind === "water" || a.kind === "square" || a.kind === "construction"
    || ["stadium", "soccer", "basketball", "volleyball", "tennis"].includes(a.kind));
  const roadEdges = roads.flatMap((r) => r.points.slice(1).map((p, i) => ({
    width: r.width / 2 + Math.max(1.75, (r.edgeWidth ?? 0) / 2 + 0.75), a: r.points[i]!, b: p,
  })));
  function plant(p: Point, size: number, authored = false) {
    if (!isWalkable(p) || buildings.some((b) => inside(p, b.points))) return;
    const [u, v] = local(p);
    const [left, north, right, south] = shaheBusStop.platform;
    if (u >= left - 0.5 && u <= right + 0.7 && v >= north - 1 && v <= south + 1) return;
    if (!authored && dry.some((a) => inside(p, a.points))) return;
    if (roadEdges.some(({ width, a, b }) =>
      p[0] > Math.min(a[0], b[0]) - width && p[0] < Math.max(a[0], b[0]) + width &&
      p[1] > Math.min(a[1], b[1]) - width && p[1] < Math.max(a[1], b[1]) + width &&
      edgeDistance(p, [a, b]) < width)) return;
    if (trees.some((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 4.9)) return;
    trees.push([p[0], p[1], size, random()]);
  }
  for (const u of [-40, -18.5, 51, 80, 91.3, 186.5]) {
    for (let v = -24; v <= 119; v += 10.8) {
      if (Math.abs(v - mirror.center[1]) > 8.5)
        plant(site(u, v), 2.4 + random() * 0.95, true);
    }
  }
  // 站棚实拍的树冠从棚后与隔街行道树交叠，站台和候车区留空。
  for (const [u, v, r] of [[250.1, 171, 4.6], [253, 177, 4.85], [250.8, 184.2, 5.15],
    [252.5, 191, 4.7], [249.8, 197.5, 4.25], [219.5, 177.3, 5.05], [220.4, 190.5, 4.65]]) {
    plant(site(u!, v!), r!, true);
  }
  for (const u of [-4, 59, 208, 226, 244]) {
    for (let v = 149; v <= 469; v += 11.6) {
      if (u < 100 && v < 219) continue;
      plant(site(u, v), 2.65 + random() * 1.5, true);
    }
  }
  for (const a of areas.filter((p) => ["park", "forest", "garden"].includes(p.kind))) {
    const x = a.points.map((p) => p[0]), z = a.points.map((p) => p[1]);
    const width = Math.max(...x) - Math.min(...x), depth = Math.max(...z) - Math.min(...z);
    for (let i = 0; i < Math.min(500, width * depth / (a.id === "439439999" ? 290 : 104)); i++) {
      const point: Point = [Math.min(...x) + random() * width, Math.min(...z) + random() * depth];
      if (inside(point, a.points) && (a.id !== "aviation-lawn" || local(point)[1] < 140 || local(point)[1] > 203))
        plant(point, 1.8 + random() * 2.9);
    }
  }
  for (const road of roads.filter((p) => p.kind === "street" && !p.context)) {
    for (let i = 1; i < road.points.length; i++) {
      const [x0, z0] = road.points[i - 1]!, [x1, z1] = road.points[i]!;
      const length = Math.hypot(x1 - x0, z1 - z0);
      if (length < 22) continue;
      const dx = (x1 - x0) / length, dz = (z1 - z0) / length;
      for (let d = 6.5; d < length - 5; d += 13.5) {
        for (const side of [-1, 1]) {
          const offset = (road.width / 2 + Math.max(3.2, (road.edgeWidth ?? 0) / 2 + 2.2)) * side;
          plant([x0 + dx * d - dz * offset, z0 + dz * d + dx * offset], 2.0 + random() * 1.25);
        }
      }
    }
  }
  return trees;
}

export function paintSky(context: CanvasRenderingContext2D) {
  // 低频分形噪声生成薄云。共享天空球只在沙河叠加此图层。
  const w = 512, h = 256;
  const cloud = document.createElement("canvas");
  cloud.width = w; cloud.height = h;
  const g = cloud.getContext("2d")!;
  const layer = g.createImageData(w, h);
  const random = randomSeed(77401);
  const octave = (width: number, height: number) => {
    const samples = Float32Array.from({ length: width * (height + 1) }, random);
    return (u: number, v: number) => {
      const x = Math.floor(u * width), y = Math.min(height - 1, Math.floor(v * height));
      const tx = u * width - x, ty = v * height - y;
      const sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
      const next = (x + 1) % width;
      const a = samples[y * width + x]! * (1 - sx) + samples[y * width + next]! * sx;
      const b = samples[(y + 1) * width + x]! * (1 - sx) + samples[(y + 1) * width + next]! * sx;
      return a * (1 - sy) + b * sy;
    };
  };
  const noise = [octave(12, 10), octave(24, 24), octave(54, 37), octave(117, 83)];
  for (let y = 6; y < h * 0.51; y++) {
    const v = y / h;
    for (let x = 0; x < w; x++) {
      const u = (x / w + 0.23 * v) % 1;
      const fleck = noise[0]!(u, v) * 0.54 + noise[1]!(u, v) * 0.27 +
        noise[2]!(u, v) * 0.13 + noise[3]!(u, v) * 0.06;
      const envelope = Math.sin(v / .53 * Math.PI) ** 0.62;
      const alpha = Math.min(1, Math.max(0, (fleck - 0.50) * 3.6)) ** 1.64 * envelope;
      const i = (y * w + x) * 4;
      layer.data[i] = 245;
      layer.data[i + 1] = 248;
      layer.data[i + 2] = 250;
      layer.data[i + 3] = alpha * 210;
    }
  }
  g.putImageData(layer, 0, 0);
  context.drawImage(cloud, 0, 0, context.canvas.width, context.canvas.height);
}

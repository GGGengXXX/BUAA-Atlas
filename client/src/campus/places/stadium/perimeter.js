import * as T from "three";
import { wireTexture } from "../court-fences.js";
import { northGateStation, stadiumClock, stadiumFenceSpans } from "./perimeter.ts";

const green = "#3d6554";
const curb = "#aeb6aa";

function fenceGeometry(g, frame, net) {
  const posts = new Set();
  for (const { a, b, style } of stadiumFenceSpans) {
    const dx = b[0] - a[0], dz = b[1] - a[1];
    const size = Math.hypot(dx, dz);
    const f = frame(a[0], a[1], Math.atan2(-dz, dx));
    const railing = style === "railing";
    const height = railing ? 2.38 : 3;
    const bays = Math.max(1, Math.round(size / 2.95));
    const bayWidth = size / bays;
    g.block(f, size / 2, 0.083, 0, size, 0.166, 0.20, curb);

    for (let i = 0; i <= bays; i++) {
      const u = i * bayWidth;
      const [x, , z] = f.p(u, 0, 0);
      const key = x.toFixed(2) + "," + z.toFixed(2);
      if (posts.has(key)) continue;
      posts.add(key);
      const width = i === 0 || i === bays ? 0.092 : 0.065;
      g.block(f, u, height / 2, 0, width, height, width, green);
      g.block(f, u, height + 0.012, 0, width + 0.008, 0.032, width + 0.008, "#52705c");
    }
    for (const y of [0.23, height - 0.06])
      g.block(f, size / 2, y, 0, size, 0.047, 0.045, green);

    if (railing) {
      g.block(f, size / 2, 1.36, 0, size, 0.036, 0.038, green);
      const bars = Math.max(2, Math.round(bayWidth / 0.145));
      for (let i = 0; i < bays; i++)
        for (let j = 1; j < bars; j++)
          g.block(f, (i + j / bars) * bayWidth, (height + 0.17) / 2, 0,
            0.023, height - 0.29, 0.027, "#426b59");
    } else {
      const low = 0.22, high = height - 0.065;
      const points = [f.p(0, low, 0), f.p(size, low, 0), f.p(size, high, 0), f.p(0, high, 0)];
      const u = size / 0.125, v = (high - low) / 0.155;
      const uv = [[0, 0], [u, 0], [u, v], [0, v]];
      for (const index of [0, 1, 2, 0, 2, 3]) {
        net.position.push(...points[index]);
        net.uv.push(...uv[index]);
      }
    }
  }
}

function clockGeometry(g, frame) {
  const { center: [x, z], angle, base: [width, depth] } = stadiumClock;
  const f = frame(x, z, angle);
  const limestone = "#e1d9c8", sandstone = "#9c7555", iron = "#343532";
  g.block(f, 0, 0.08, 0, width, 0.16, depth, "#927456");
  g.block(f, 0, 0.23, -0.08, 3.50, 0.14, 2.58, "#a47d5f");
  g.block(f, 0, 0.39, -0.13, 2.92, 0.18, 2.12, sandstone);
  g.block(f, 0, 1.19, 0, 1.47, 1.42, 1.40, "#a68561");
  g.block(f, 0, 3.88, 0, 1.47, 3.96, 1.40, limestone);
  g.block(f, 0, 6.91, 0, 1.57, 2.10, 1.51, iron);
  g.block(f, 0, 7.98, 0, 1.60, 0.07, 1.54, "#56504a");
  for (let side = 0; side < 4; side++) {
    const face = frame(x, z, angle + side * Math.PI / 2);
    const shaftZ = side % 2 ? 0.736 : 0.701;
    const stoneWidth = side % 2 ? 1.38 : 1.45;
    for (let joint = 1; joint <= 5; joint++) {
      const y = 1.90 + joint * 0.66;
      g.block(face, 0, y, shaftZ, stoneWidth, 0.013, 0.009, "#cfc6b6");
      g.block(face, joint % 2 ? -0.25 : 0.19, y - 0.33, shaftZ, 0.013, 0.66, 0.009, "#d6cabb");
    }
    const faceZ = side % 2 ? 0.793 : 0.763;
    const dialY = 6.91;
    g.block(face, 0, dialY, faceZ, 1.39, 1.91, 0.017, "#f2eee0");
    const p = (r, a) => face.p(Math.sin(a) * r, dialY + Math.cos(a) * r, faceZ + 0.018);
    for (let i = 0; i < 12; i++) {
      const theta = i * Math.PI / 6;
      g.strut(p(i % 3 ? 0.51 : 0.48, theta), p(0.63, theta), i % 3 ? 0.036 : 0.054, iron);
    }
    g.strut(p(-0.09, 2.69), p(0.39, 2.69), 0.073, iron);
    g.strut(p(-0.12, 4.19), p(0.54, 4.19), 0.052, iron);
    g.block(face, 0, dialY, faceZ + 0.039, 0.092, 0.092, 0.047, iron);
  }
}

function gateStation(g, frame) {
  const { center, base } = northGateStation;
  const f = frame(...center, stadiumClock.angle);
  g.block(f, 0, 0.078, 0, base[0], 0.156, base[1], "#a4a79c");
  g.block(f, 0, 0.35, 0, 0.43, 0.40, 0.42, "#636d69");
  g.strut(f.p(0, 0.54, 0), f.p(0, 2.72, 0), 0.058, "#526464");
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4, b = ((i + 1) * Math.PI) / 4;
    g.verts(g.shell, [
      f.p(0, 2.78, 0),
      f.p(1.31 * Math.cos(a), 2.32, 1.31 * Math.sin(a)),
      f.p(1.31 * Math.cos(b), 2.32, 1.31 * Math.sin(b)),
    ], i % 2 ? "#387aac" : "#458ab8");
  }
}

export function addStadiumPerimeter(g, frame, group) {
  const net = { position: [], uv: [] };
  fenceGeometry(g, frame, net);
  clockGeometry(g, frame);
  gateStation(g, frame);

  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(net.position, 3));
  geometry.setAttribute("uv", new T.Float32BufferAttribute(net.uv, 2));
  geometry.computeVertexNormals();
  const material = new T.MeshLambertMaterial({
    map: wireTexture(),
    side: T.DoubleSide,
    transparent: true,
    depthWrite: false,
  });
  material.forceSinglePass = true;
  const mesh = new T.Mesh(geometry, material);
  mesh.name = "田径场南侧菱形围网";
  group.add(mesh);
}

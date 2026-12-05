import * as T from "./vendor/three.module.min.js";
import { buildings } from "./geography.js";
import { mappedDoors } from "./entrances.js";
import { furnishingBatch } from "./site-furniture.js";
import {
  zhixingIds, zhixingFloor, zhixingBeds, zhixingPosts, zhixingTerraces,
} from "./zhixing-plan.js";

// Original facade geometry based on the university's exterior footage and the
// public HiBUAA view. The mapped wall polygons also remain the collision shapes.
const wings = [
  {
    roof: [[597.9, 425.55], [597.6, 413.45], [554.35, 413.68],
      [554.55, 445], [565.0, 455.2]],
    oculus: [595.7, 416.35],
    bays: [2, 7, 6, 0, 8],
    ranges: [[0.14, 0.86], [0.12, 0.88], [0.12, 0.9], null, [0.08, 0.86]],
    courtyard: 4,
  },
  {
    roof: [[573.15, 458.72], [555.5, 477.72], [604.65, 476.24], [602.82, 457.63]],
    oculus: [602.38, 473.25],
    bays: [3, 8, 2, 5],
    ranges: [[0.16, 0.89], [0.12, 0.87], [0.16, 0.91], [0.08, 0.94]],
    courtyard: 3,
  },
];
const roofY = 13.96;
const roofEdge = "#d9dbcf", trim = "#e1dfd1", mullion = "#3a4549";
const px = [0.31, 3.76, 6.89, 10.01, 12.72];
const canopy = [[565.08, 454.07], [593.8, 425.15], [600.96, 458.7], [573.8, 459.0]];

function wallTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const g = canvas.getContext("2d");
  g.fillStyle = "#65665e";
  g.fillRect(0, 0, 128, 128);
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 4; col++) {
      const tone = 119 + ((row * 23 + col * 11) % 7);
      g.fillStyle = `rgb(${tone},${tone},${tone - 8})`;
      g.fillRect(col * 32 + 0.6, row * 32 + 0.6, 31.3, 31.3);
    }
  }
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.anisotropy = 6;
  return map;
}

function courtTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const g = canvas.getContext("2d");
  g.fillStyle = "#aeaba0";
  g.fillRect(0, 0, 128, 128);
  for (let row = 0; row < 8; row++)
    for (let col = 0; col < 8; col++) {
      const tone = 190 + ((row * 13 + col * 17) % 9);
      g.fillStyle = `rgb(${tone},${tone - 3},${tone - 16})`;
      g.fillRect(col * 16 + 0.45, row * 16 + 0.45, 15.55, 15.55);
    }
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.anisotropy = 6;
  return map;
}

function roofTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const g = canvas.getContext("2d");
  g.fillStyle = "#d8d6ca";
  g.fillRect(0, 0, 128, 128);
  g.fillStyle = "#c8c7bd";
  g.fillRect(0, 0, 128, 0.75);
  g.fillRect(0, 0, 0.75, 128);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.anisotropy = 6;
  return map;
}

function horizontal(group, ring, y, material, repeat, holes = []) {
  const rings = [ring, ...holes].map((poly) => poly.map(([x, z]) => new T.Vector2(x, z)));
  const triangles = T.ShapeUtils.triangulateShape(rings[0], rings.slice(1));
  const corners = rings.flat();
  const positions = [], uv = [];
  for (const [a, b, c] of triangles)
    for (const j of [c, b, a]) {
      const { x, y: z } = corners[j];
      positions.push(x, y, z);
      uv.push(x / repeat, z / repeat);
    }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  geometry.computeVertexNormals();
  const surface = new T.Mesh(geometry, material);
  surface.receiveShadow = true;
  surface.castShadow = y === roofY;
  group.add(surface);
}

function edge(a, b) {
  const dx = b[0] - a[0], dz = b[1] - a[1], length = Math.hypot(dx, dz);
  const ux = dx / length, uz = dz / length;
  return {
    length,
    angle: Math.atan2(-uz, ux),
    point(u, o = 0) { return [a[0] + ux * u - uz * o, a[1] + uz * u + ux * o]; },
  };
}
function signage(group, face, center, y, dist, width, height, lines, ink) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = Math.round(512 * height / width);
  const g = canvas.getContext("2d");
  g.font = `600 ${Math.min(360, 430 / Math.max(...lines.map((line) => line.length)))}px "PingFang SC","Microsoft YaHei",sans-serif`;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillStyle = ink;
  lines.forEach((line, i) => g.fillText(line, 256, (i + 0.5) * canvas.height / lines.length));
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  const sign = new T.Mesh(new T.PlaneGeometry(width, height), new T.MeshLambertMaterial({
    map: texture, transparent: true, alphaTest: 0.25,
  }));
  const [x, z] = face.point(center, dist);
  sign.position.set(x, y, z);
  sign.rotation.y = face.angle;
  group.add(sign);
}

export function addZhixing(scene) {
  const group = new T.Group();
  group.name = "知行北楼 · 知行楼前庭";
  scene.add(group);
  const batch = furnishingBatch(group);
  const stone = new T.MeshLambertMaterial({ map: wallTexture() });
  const roof = new T.MeshLambertMaterial({
    map: roofTexture(), side: T.DoubleSide,
  });
  const paving = new T.MeshLambertMaterial({
    map: courtTexture(),
  });
  function frameBox(face, u, y, o, w, h, d, color) {
    const [x, z] = face.point(u, o);
    batch.box(x, y, z, w, h, d, color, face.angle);
  }
  function run(a, b, y, w, h, color) {
    const e = edge(a, b);
    frameBox(e, e.length / 2, y, 0, e.length + 0.04, h, w, color);
  }
  function ringRuns(points, y, w, h, color) {
    points.forEach((p, i) => run(p, points[(i + 1) % points.length], y, w, h, color));
  }
  function facade(face) {
    const wall = new T.Mesh(new T.PlaneGeometry(face.length, roofY - 0.45), stone);
    const [x, z] = face.point(face.length / 2);
    wall.position.set(x, (roofY - 0.45) / 2, z);
    wall.rotation.y = face.angle;
    const uv = wall.geometry.attributes.uv;
    for (let j = 0; j < uv.count; j++) uv.setXY(j, uv.getX(j) * face.length / 2.8, uv.getY(j) * roofY / 2.65);
    wall.castShadow = wall.receiveShadow = true;
    group.add(wall);
    frameBox(face, face.length / 2, 0.13, 0.025, face.length, 0.27, 0.14, "#51544d");
  }
  function pane(face, u, y, w, h, color, sill = true) {
    frameBox(face, u, y, 0.035, w + 0.12, h + 0.11, 0.07, "#323b3e");
    frameBox(face, u, y, 0.085, w, h, 0.037, color);
    frameBox(face, u, y + h * 0.43, 0.109, w, h * 0.12, 0.012, "#5c747e");
    frameBox(face, u, y, 0.128, 0.087, h, 0.044, mullion);
    if (sill) frameBox(face, u, y - h / 2, 0.22, w + 0.1, 0.08, 0.39, trim);
  }
  function door(face, center, base, name) {
    const h = 2.64;
    pane(face, center, base + h / 2, 2.38, h, "#456572", false);
    for (const u of [-1.27, 0, 1.27])
      frameBox(face, center + u, base + h / 2, 0.161, 0.105, h + 0.14, 0.12, "#c7c9c1");
    frameBox(face, center, base + h, 0.23, 2.76, 0.16, 0.40, trim);
    frameBox(face, center, base + 0.035, 0.23, 2.8, 0.07, 0.48, "#b9b9ad");
    for (const s of [-1, 1])
      frameBox(face, center + s * 0.18, base + 1.12, 0.20, 0.032, 0.36, 0.08, trim);
    if (name) {
      frameBox(face, center, base + 2.86, 0.46, 4.12, 0.25, 0.92, trim);
      frameBox(face, center - 1.59, base + 1.37, 0.215, 0.54, 2.65, 0.36, "#dbdbcf");
      frameBox(face, center + 1.59, base + 1.37, 0.215, 0.48, 2.65, 0.36, "#dbdbcf");
      signage(group, face, center - 1.59, base + 1.57, 0.403, 0.39, 1.97,
        [...name], "#2f5676");
      frameBox(face, center, base + 1.03, 0.15, 2.34, 0.085, 0.015, "#9aabb1");
    }
  }
  function windowGrid(face, count, range, courtyard) {
    const [left, right] = range.map((fraction) => fraction * face.length);
    const span = right - left, pitch = span / count;
    for (let i = 0; i <= count; i++)
      frameBox(face, left + i * pitch, (px.at(-1) + px[0]) / 2, 0.26,
        i === 0 || i === count ? 0.52 : 0.37, px.at(-1) - px[0] + 0.22, 0.45, trim);
    for (const y of px) frameBox(face, (left + right) / 2, y, 0.26, span + 0.38, 0.43, 0.46, trim);
    for (let storey = 0; storey < px.length - 1; storey++) {
      const lower = px[storey], upper = px[storey + 1];
      for (let i = 0; i < count; i++) {
        const u = left + (i + 0.5) * pitch;
        if (courtyard && storey === 0 && i === count - 1) {
          door(face, u, 0.48);
          continue;
        }
        const glass = ["#3c515b", "#3b4f58", "#445a64"][(i * 7 + storey) % 3];
        pane(face, u, (lower + upper) / 2 + (storey ? 0.13 : 0.03),
          pitch - (storey ? 0.91 : 0.83), upper - lower - (storey ? 1.20 : 0.95), glass);
        if (!storey) continue;
        for (const h of [0.42, 0.59])
          frameBox(face, u, lower + h, 0.56, pitch - 0.42, 0.04, 0.04, "#a4a9a8");
        for (const side of [-1, 1])
          frameBox(face, u + side * (pitch - 0.53) / 2, lower + 0.43, 0.56,
            0.043, 0.55, 0.043, "#a7acab");
      }
    }
  }

  const wingBuildings = buildings.filter(({ id }) => zhixingIds.has(id));
  wingBuildings.forEach((building, index) => {
    const wing = wings[index];
    const circle = Array.from({ length: 32 }, (_, i) => {
      const a = i * Math.PI / 16;
      return [wing.oculus[0] + Math.cos(a) * 0.84, wing.oculus[1] + Math.sin(a) * 0.84];
    });
    horizontal(group, wing.roof, roofY, roof, 3.6, [circle]);
    horizontal(group, wing.roof, roofY - 0.37, roof, 3.6, [circle]);
    ringRuns(wing.roof, roofY - 0.21, 0.18, 0.45, roofEdge);
    ringRuns(wing.roof, roofY + 0.035, 0.09, 0.09, "#e3e4d9");
    ringRuns(circle, roofY - 0.18, 0.045, 0.39, "#969f9d");

    building.points.forEach((a, i, points) => {
      const face = edge(a, points[(i + 1) % points.length]);
      facade(face);
      const court = wing.courtyard === i;
      if (wing.bays[i]) windowGrid(face, wing.bays[i], wing.ranges[i], court);
      if (index === 0 && court) {
        const span = face.length * 0.115;
        for (let k = 0; k < 5; k++) {
          const u = face.length * 0.864 + (k + 0.5) * span / 5;
          frameBox(face, u, 6.93, 0.26, span / 5 - 0.07, 12.42, 0.45,
            ["#648da7", "#4f758e", "#577f9a"][k % 3]);
          frameBox(face, u - span / 10, 6.93, 0.51, 0.045, 12.42, 0.09, "#7894a1");
          for (const y of [3.56, 6.79, 10.12])
            frameBox(face, u, y, 0.505, span / 5 - 0.075, 0.068, 0.055, "#3e647d");
        }
      }
      if (index === 0 && i === 3) {
        const [x, z] = mappedDoors[building.id][0];
        const fraction = Math.hypot(x - a[0], z - a[1]) / face.length;
        door(face, fraction * face.length, 0, "学生服务大厅");
        for (const y of [5.6, 8.66, 11.6])
          pane(face, face.length * 0.52, y, 1.4, 1.32, "#536975");
      }
      if (i === (index ? 2 : 0)) {
        const side = face.length * (index ? 0.08 : 0.92);
        signage(group, face, side, 9.4, 0.064, 0.53, 1.91, ["知", "行", "楼"], "#ebebdf");
      }
    });
  });

  // Clip both families of rafters to the open canopy. The oblique grid keeps
  // its light and shadow readable from the pavement and from the overview.
  ringRuns(canopy, 13.16, 0.43, 0.38, roofEdge);
  for (const angle of [0.55, 0.55 + Math.PI / 2]) {
    const nx = Math.cos(angle), nz = Math.sin(angle);
    const stations = canopy.map(([x, z]) => nx * x + nz * z);
    for (let t = Math.ceil((Math.min(...stations) + 0.3) / 3.25) * 3.25;
      t < Math.max(...stations) - 0.3; t += 3.25) {
      const hits = [];
      canopy.forEach((p, i) => {
        const j = (i + 1) % canopy.length, a = stations[i], b = stations[j];
        if ((a <= t) === (b <= t)) return;
        const f = (t - a) / (b - a), q = canopy[j];
        hits.push([p[0] + f * (q[0] - p[0]), p[1] + f * (q[1] - p[1])]);
      });
      if (hits.length === 2) run(hits[0], hits[1], 13.17, 0.22, 0.28, "#d9ddda");
    }
  }

  for (const { x, z, w, d } of zhixingPosts)
    batch.box(x, (roofY - 0.38) / 2, z, w, roofY - 0.38, d, "#66675f");

  horizontal(group, [[596.0, 413.55], [604.48, 413.37],
    [606.95, 476.10], [598.1, 476.65]], 0.008, paving, 4.0);
  for (const { height, points } of zhixingTerraces) {
    horizontal(group, points, height, paving, 4.8);
    ringRuns(points, height / 2, 0.036, height, "#acaa9f");
    const [a, b] = height === 0.48 ? [points[3], points[4]] : [points[1], points[2]];
    run(a, b, height - 0.006, 0.079, 0.018, "#d8d5c6");
  }
  for (const { x, z, w, d } of zhixingBeds) {
    const base = zhixingFloor(x, z);
    batch.box(x, base + 0.22, z, w, 0.44, d, "#555950");
    batch.box(x, base + 0.44, z, w - 0.08, 0.19, d - 0.08, "#567d4f");
    const count = Math.ceil(Math.max(w, d) / 0.45);
    for (let i = 0; i < count; i++) {
      const f = (i + 0.5) / count - 0.5;
      const a = w > d ? x + f * (w - 0.18) : x;
      const b = d > w ? z + f * (d - 0.18) : z;
      batch.foliage(a, base + 0.56 + 0.05 * Math.sin(i * 2), b,
        Math.min(w * 0.48, w > d ? 0.42 : 0.89), 0.24,
        Math.min(d * 0.48, d > w ? 0.42 : 0.89),
        ["#78975e", "#698b55", "#71935c"][i % 3], i * 0.77);
    }
  }
  // Parallel parking marks leave the stair approach and the surveyed door clear.
  for (const z of [414.0, 419.1, 463.5, 469.0, 474.1]) {
    const x = 603.47 + (z - 413) * 0.039;
    batch.box(x, 0.015, z, 1.74, 0.016, 0.075, "#e5e2d7");
  }
  batch.finish();
  return group;
}

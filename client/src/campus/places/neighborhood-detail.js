import { dorm13, dress13 } from "./north/dorm13.ts";
import { dedicatedTeachingIds } from "./teaching/teaching-blocks.js";
import { dedicatedSportsBuildingIds } from "./sports-detail.js";
import { mappedDoors } from "../data/entrances.js";
import * as T from "three";
import { buildings } from "../data/geography.js";
import { neighborhoodViews } from "../data/neighborhoods.js";
import { zhixingIds } from "./zhixing/zhixing-plan.js";
import { zoneDoorAt } from "../engine/zones.js";

const finishes = {
  northDorm: {
    wall: "#bdc1c0",
    glass: "#536f82",
    trim: "#9ca2a0",
    width: 0.46,
    height: 0.61,
    panels: true,
  },
  dining: {
    wall: "#a39380",
    glass: "#415864",
    trim: "#808780",
    width: 0.87,
    height: 0.72,
    panels: true,
  },
  oldSchool: {
    wall: "#cfc1a7",
    glass: "#434c4b",
    trim: "#b5a58e",
    width: 0.49,
    height: 0.62,
  },
  yifu: {
    wall: "#9c473b",
    glass: "#317a9b",
    trim: "#63493c",
    width: 0.54,
    height: 0.43,
    panels: true,
  },
  residence: {
    wall: "#b4a38e",
    glass: "#56605e",
    trim: "#9d9180",
    width: 0.65,
    height: 0.61,
  },
  dormitory: {
    wall: "#c9b9a6",
    glass: "#56666b",
    trim: "#a0907c",
    width: 0.64,
    height: 0.62,
  },
  teaching: {
    wall: "#c7c6ba",
    glass: "#47606a",
    trim: "#a6a89e",
    width: 0.71,
    height: 0.63,
  },
  six: {
    wall: "#8f9394", glass: "#657f8c", trim: "#c4c3b9",
    width: 0.63, height: 0.66, panels: true,
  },
  alumni: {
    wall: "#d6c7ae", glass: "#5d747d", trim: "#ac9279",
    width: 0.65, height: 0.56, panels: true,
  },
  clinic: {
    wall: "#c4c4b9", glass: "#657c81", trim: "#b2b3aa",
    width: 0.67, height: 0.61,
  },
  housingTower: {
    wall: "#beb5a5", glass: "#647984", trim: "#a5a297",
    width: 0.62, height: 0.66,
  },
};
const buildingFinishes = {
  190444295: "six",
  265003797: "alumni",
  190427034: "clinic",
  1105978634: "housingTower",
  1105978636: "housingTower",
};
export function neighborhoodStyle(b) {
  if (buildingFinishes[b.id]) return buildingFinishes[b.id];
  if (b.id === "190427809") return "studentFive";
  if (["949452369", "1105974776"].includes(b.id)) return "northDorm";
  if (b.id === "1105974658") return "dining";
  if (b.id === "190444424") return "yifu";
  if (/^[一二三四五]号楼/.test(b.name)) return "oldSchool";
  if (/住宅/.test(b.name)) return "residence";
  if (/公寓/.test(b.name) && b.height > 9) return "dormitory";
  if (b.kind === "academic" && b.height >= 10) return "teaching";
  return null;
}
function seeded(seed) {
  return () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
}
// Four bays and four storeys per atlas avoid identical curtains and reflections in adjacent rooms.
export function districtTexture(style, renderer) {
  const finish = finishes[style];
  if (!finish) return null;
  const c = document.createElement("canvas"),
    unit = 128,
    rng = seeded(style.length * 179);
  c.width = c.height = unit * 4;
  const g = c.getContext("2d");
  const fill = (x, y, w, h, color) => {
    g.fillStyle = color;
    g.fillRect(x, y, w, h);
  };
  fill(0, 0, c.width, c.height, finish.wall);
  const panel = finish.panels;
  for (let row = 0; row < 4; row++)
    for (let col = 0; col < 4; col++) {
      const ox = unit * col,
        oy = unit * row;
      if (panel) {
        const rows = style === "yifu" ? 12 : 4,
          cols = style === "yifu" ? 3 : 2;
        for (let j = 0; j < rows; j++)
          for (let i = -1; i < cols; i++) {
            const x =
              ox +
              (unit * i) / cols +
              (style === "yifu" && j % 2 ? unit / (cols * 2) : 0);
            g.save();
            g.beginPath();
            g.rect(ox, oy, unit, unit);
            g.clip();
            fill(
              x,
              oy + (j * unit) / rows,
              unit / cols,
              unit / rows,
              "rgba(40,38,34,.12)",
            );
            fill(
              x + 1,
              oy + (j * unit) / rows + 1,
              unit / cols - 1,
              unit / rows - 1,
              finish.wall,
            );
            fill(
              x + 1,
              oy + (j * unit) / rows + 1,
              unit / cols - 1,
              unit / rows - 1,
              "rgba(80,68,51," + rng() * 0.045 + ")",
            );
            g.restore();
          }
      } else {
        fill(ox, oy + unit - 5, unit, 1, "rgba(70,63,50,.10)");
      }
      const w = Math.round(unit * finish.width),
        h = Math.round(unit * finish.height);
      const x = Math.round(ox + (unit - w) / 2),
        y = oy + Math.round((unit - h) * 0.47);
      if (style === "northDorm") {
        fill(x - 5, oy, w + 10, unit, "#888f91");
        fill(x - 2, oy, w + 4, unit, "#a2a9aa");
        fill(x + w + 4, oy, 3, unit, "#6a7478");
      }
      if (style === "alumni") {
        fill(ox + 4, oy, 15, unit, "#94584e");
        for (let course = 3; course < unit; course += 7)
          fill(ox + 4, oy + course, 15, 1, "#936d61");
      }
      fill(x - 4, y - 3, w + 8, h + 9, finish.trim);
      fill(x - 1, y - 1, w + 3, h + 3, "#323939");
      const sky = g.createLinearGradient(0, y, 0, y + h);
      sky.addColorStop(0, finish.glass);
      sky.addColorStop(
        0.42,
        ["#658091", "#637883", "#78848a", "#4b6778"][Math.floor(rng() * 4)],
      );
      sky.addColorStop(
        1,
        ["#353f3d", "#465453", "#50564d"][Math.floor(rng() * 3)],
      );
      fill(x + 2, y + 2, w - 4, h - 4, sky);
      // Reflections share a horizon but each room has its own blinds or curtains.
      if (rng() < 0.49) {
        const cw = w * (0.08 + rng() * 0.3);
        fill(x + w - cw - 2, y + 2, cw, h - 4, "rgba(206,199,174,.65)");
        for (let k = 2; k < cw; k += 4)
          fill(x + w - cw + k - 2, y + 3, 1, h - 5, "#a4a49a");
      }
      if (rng() < 0.27)
        fill(x + 2, y + 2, w - 4, h * (0.12 + rng() * 0.35), "#a3a498");
      const frame = style === "six" ? "#dfded3" : style === "alumni" ? "#744d45" :
        style === "oldSchool" ? "#5d5850" : "#687373";
      const panes = style === "dining" || style === "teaching" ? 3 : 2;
      for (let p = 1; p < panes; p++) {
        fill(x + (w * p) / panes - 1, y, 3, h, frame);
        fill(x + (w * p) / panes + 1, y, 1, h, "#b4b6ac");
      }
      fill(x, y + h * 0.33, w, 2.5, frame);
      fill(x, y, w, 4, "rgba(24,29,29,.47)");
      fill(x - 4, y + h + 1, w + 8, 2, "#cec6b5");
      fill(x - 3, y + h + 3, w + 6, 3, "rgba(36,37,31,.22)");
    }
  const data = g.getImageData(0, 0, c.width, c.height);
  for (let i = 0; i < data.data.length; i += 4) {
    const n = (rng() - 0.5) * 9;
    for (let k = 0; k < 3; k++) data.data[i + k] += n;
  }
  g.putImageData(data, 0, 0);
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.repeat.set(0.25, 0.25);
  tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  return tex;
}

function perimeter(b) {
  const ring = b.points,
    area = ring.reduce((s, p, i) => {
      const q = ring[(i + 1) % ring.length];
      return s + p[0] * q[1] - p[1] * q[0];
    }, 0);
  return ring
    .map(([x, z], i) => {
      const [ex, ez] = ring[(i + 1) % ring.length],
        l = Math.hypot(ex - x, ez - z) || 1,
        ux = (ex - x) / l,
        uz = (ez - z) / l;
      return {
        x,
        z,
        l,
        ux,
        uz,
        nx: Math.sign(area) * uz,
        nz: -Math.sign(area) * ux,
        rot: -Math.atan2(uz, ux),
      };
    })
    .filter((e) => e.l > 1);
}
export function addNeighborhoodDetails(scene) {
  const boxes = [],
    tr = new T.Object3D(),
    color = new T.Color(),
    geometry = new T.BoxGeometry();
  function box(x, y, z, w, h, d, rot, tint) {
    boxes.push([x, y, z, w, h, d, rot, tint]);
  }
  function wall(e, t, offset, y, w, h, d, tint) {
    box(
      e.x + e.ux * t + e.nx * offset,
      y,
      e.z + e.uz * t + e.nz * offset,
      w,
      h,
      d,
      e.rot,
      tint,
    );
  }
  function plaque(e, t, y, name) {
    const c = document.createElement("canvas");
    c.width = 640;
    c.height = 128;
    const g = c.getContext("2d");
    g.fillStyle = "#485550";
    g.fillRect(0, 0, 640, 128);
    g.strokeStyle = "#c4bda5";
    g.lineWidth = 3;
    g.strokeRect(7, 7, 626, 114);
    g.fillStyle = "#ece5cf";
    g.font = "500 77px Microsoft YaHei,sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(name, 320, 66, 590);
    const texture = new T.CanvasTexture(c);
    texture.colorSpace = T.SRGBColorSpace;
    const m = new T.Mesh(
      new T.PlaneGeometry(4.35, 0.87),
      new T.MeshLambertMaterial({ map: texture }),
    );
    m.rotation.y = Math.atan2(e.nx, e.nz);
    m.position.set(e.x + t * e.ux + 0.3 * e.nx, y, e.z + t * e.uz + 0.3 * e.nz);
    scene.add(m);
  }
  // Surveyed entrances on the ordinary teaching and residential blocks. Widths
  // and finishes represent their building class; specialist facades own their doors.
  const dedicated = new Set([
    ...zhixingIds,
    ...dedicatedSportsBuildingIds,
    "265003801",
    "88777864",
    "190444423",
    "190444424",
    "190444425",
    "265004775",
    "265004778",
    "265004779",
    "190427995",
    "190427810",
    "190427801",
    "190427809",
    "190444295",
    "265003797",
    "1368385731",
    "1368385730",
    "1368385740",
    "727034429",
    "579096423",
    "949452369",
    "1105974658",
    "1105974776",
    "407857810",
  ]);
  for (const b of buildings) {
    if (
      dedicatedTeachingIds.has(b.id) ||
      dedicated.has(b.id) ||
      !mappedDoors[b.id]
    )
      continue;
    const dorm = /公寓/.test(b.name),
      historic = /^[一二三四五]号楼/.test(b.name);
    for (const [i, [x, z, degrees]] of mappedDoors[b.id].entries()) {
      const yaw = (degrees * Math.PI) / 180,
        nx = Math.sin(yaw),
        nz = Math.cos(yaw);
      const e = { x, z, ux: nz, uz: -nx, nx, nz, rot: yaw };
      const width = dorm ? 2.45 : historic ? 3.05 : 2.85,
        h = dorm ? 2.55 : 2.9;
      const open = zoneDoorAt(b.id, x, z);
      if (open) {
        // 室内 zone 的入口：只留门套，中间是真实门洞，可以直接走进去。
        const frame = historic ? "#c2b39d" : "#9b9d95";
        for (const side of [-1, 1])
          wall(e, side * (open.width / 2 + 0.11), 0.12, open.top / 2, 0.22, open.top, 0.3, frame);
        wall(e, 0, 0.12, open.top + 0.14, open.width + 0.44, 0.28, 0.3, frame);
        if (i === 0 && (historic || dorm)) plaque(e, 0, open.top + 0.7, b.name);
        continue;
      }
      wall(
        e,
        0,
        0.19,
        h / 2,
        width + 0.36,
        h + 0.12,
        0.32,
        historic ? "#c2b39d" : "#9b9d95",
      );
      wall(e, 0, 0.37, h / 2, width, h, 0.08, dorm ? "#445455" : "#455c62");
      for (const side of [-1, 1]) {
        wall(
          e,
          side * width * 0.25,
          0.424,
          h * 0.56,
          width * 0.43,
          h * 0.65,
          0.03,
          historic ? "#536366" : "#65777a",
        );
        wall(e, side * 0.14, 0.486, 1.05, 0.038, 0.4, 0.065, "#cfd1c4");
      }
      wall(e, 0, 0.42, h * 0.88, width, 0.1, 0.06, "#a5aca6");
      wall(e, 0, 0.439, h / 2, 0.065, h, 0.055, "#aaafa9");
      if (i === 0 && (historic || dorm)) plaque(e, 0, h + 0.61, b.name);
    }
  }
  for (const b of buildings) {
    if (dedicatedTeachingIds.has(b.id) || zhixingIds.has(b.id)) continue;
    if (
      [
        "1105974658",
        "190427995",
        "190444424",
        "1390953496",
        "1390953493",
        "190427810",
        "1368385731",
        "1368385730",
        "1368385740",
        "727034429",
        "407857810",
      ].includes(b.id)
    )
      continue;
    const style = neighborhoodStyle(b);
    if (!style || ["579096423", "190444423", "190444295", "265003797"].includes(b.id)) continue;
    const h = b.height,
      floors = Number(b.levels) || Math.max(2, Math.round(h / 3.5)),
      edges = perimeter(b);
    if (b.id === dorm13) {
      dress13(edges, h, wall, box, mappedDoors[b.id]);
      continue;
    }
    const old = style === "oldSchool",
      north = style === "northDorm",
      res = style === "residence",
      studentFive = style === "studentFive",
      dorm = style === "dormitory";
    for (const e of edges) {
      if (!(studentFive && Math.abs(e.nz) > 0.9 && e.l > 50))
        wall(
          e,
          e.l / 2,
          0.03,
          0.42,
          e.l,
          0.84,
          0.22,
          old ? "#a89b85" : "#9c9889",
        );
      wall(
        e,
        e.l / 2,
        0.06,
        h + 0.15,
        e.l + 0.12,
        0.3,
        0.34,
        "#b4b4a8",
      );
      if (e.l < 12) continue;
      if (old) {
        for (const [y, w, d] of [
          [h - 0.18, 0.32, 0.64],
          [h - 0.56, 0.13, 0.46],
          [h / floors + 0.08, 0.22, 0.43],
        ])
          wall(e, e.l / 2, 0.14, y, e.l + 0.34, w, d, "#c1b59e");
      }
      const bays = Math.max(2, Math.round(e.l / 3.65)),
        bay = e.l / bays;
      if (north || style === "dining") {
        for (let j = 0; j <= bays; j += north ? 2 : 3)
          wall(
            e,
            j * bay,
            0.07,
            h / 2,
            0.38,
            h,
            0.46,
            north ? "#aeb5b7" : "#9d9889",
          );
      }
      if (res && Math.abs(e.nz) > 0.68 && e.l > 22) {
        for (let j = 1; j < bays; j += 3)
          for (let f = 1; f < floors; f++) {
            const y = (f * h) / floors,
              t = (j + 0.5) * bay,
              w = bay * 0.96;
            wall(e, t, 0.43, y, w, 0.18, 1.02, "#b3afa0");
            wall(e, t, 0.88, y + 0.58, w, 0.96, 0.12, "#b8b0a1");
            for (const s of [-1, 1])
              wall(
                e,
                t + s * w * 0.48,
                0.46,
                y + 0.54,
                0.12,
                0.91,
                0.92,
                "#a39b8b",
              );
          }
      }
      if (dorm && e.l > 26 && Math.abs(e.nz) > 0.65) {
        for (let j = 1; j < bays; j += 3)
          for (let f = 1; f < floors; f++) {
            const y = (f * h) / floors + 0.55,
              t = (j + 0.16) * bay;
            wall(e, t, 0.2, y, 0.77, 0.49, 0.42, "#bbbdb2");
            wall(e, t, 0.43, y, 0.53, 0.29, 0.03, "#78837f");
          }
      }
    }
    const station = neighborhoodViews.find((s) => s.id === b.id);
    if (
      !station ||
      studentFive ||
      ["190427801", "265003801"].includes(b.id) ||
      (mappedDoors[b.id] && !dedicated.has(b.id))
    )
      continue;
    const edge = edges
      .filter((e) => {
        const x = e.x + (e.ux * e.l) / 2,
          z = e.z + (e.uz * e.l) / 2;
        return (
          e.l > 12 &&
          (station.point[0] - x) * e.nx + (station.point[1] - z) * e.nz > 1
        );
      })
      .sort((a, b) => {
        function score(e) {
          return (
            Math.hypot(
              station.point[0] - (e.x + (e.ux * e.l) / 2),
              station.point[1] - (e.z + (e.uz * e.l) / 2),
            ) -
            0.13 * e.l
          );
        }
        return score(a) - score(b);
      })[0];
    if (!edge) continue;
    const t = edge.l / 2,
      width = north ? 8.4 : 7.4,
      top = 4.1;
    wall(edge, t, 0.13, top / 2, width, top, 0.24, "#384c51");
    for (let j = 0; j <= 6; j++)
      wall(
        edge,
        t + width * (j / 6 - 0.5),
        0.27,
        top / 2,
        0.072,
        top,
        0.08,
        "#a3a8a2",
      );
    wall(edge, t, 0.27, top * 0.68, width, 0.09, 0.1, "#9ea79f");
    for (const j of [-1, 1])
      wall(edge, t + j * 0.25, 0.31, 1.1, 0.04, 0.5, 0.09, "#d3d4bf");
    wall(
      edge,
      t,
      1.0,
      top + 0.14,
      width + 0.8,
      0.3,
      2.4,
      old ? "#c8bba2" : "#929b98",
    );
    for (const j of [-1, 1])
      wall(
        edge,
        t + j * (width / 2 - 0.18),
        1.86,
        top / 2,
        0.25,
        top,
        0.26,
        "#adae9f",
      );
    for (let j = 0; j < 3; j++)
      wall(
        edge,
        t,
        (3 - j) * 0.29,
        0.065 + j * 0.09,
        width + 0.42,
        0.13 + j * 0.18,
        (3 - j) * 0.6,
        "#b4b1a4",
      );
    plaque(edge, t, top + 0.9, station.name.split(" · ")[0]);
  }
  const mesh = new T.InstancedMesh(
    geometry,
    new T.MeshLambertMaterial(),
    boxes.length,
  );
  boxes.forEach(([x, y, z, w, h, d, r, c], i) => {
    tr.position.set(x, y, z);
    tr.rotation.y = r;
    tr.scale.set(w, h, d);
    tr.updateMatrix();
    mesh.setMatrixAt(i, tr.matrix);
    mesh.setColorAt(i, color.set(c));
  });
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  scene.add(mesh);
}

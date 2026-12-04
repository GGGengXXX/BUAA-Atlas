import { canWalkSegment } from "./walk-network.js";
import { addLandmarkDetails } from "./landmark-detail.js";
import { addAxisScene, makeNearbyTrees } from "./axis-scene.js";
import { createStudent } from "./walk.js";
import * as T from "./vendor/three.module.min.js";
import { buildings, fixtures } from "./geography.js";
import { extent } from "./terrain.js";
import { podiumParts, northBridge } from "./podium.js";

function texture(canvas, renderer, repeat = false) {
  const t = new T.CanvasTexture(canvas);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  if (repeat) t.wrapS = t.wrapT = T.RepeatWrapping;
  return t;
}
const palette = {
  housing: ["#c5b9a5", "#74868b", "#958b7c"],
  academic: ["#d4cbad", "#69838b", "#9b9a8a"],
  main: ["#d8ceae", "#5c7179", "#85918a"],
  library: ["#cdd1c9", "#647e8a", "#a6aeaa"],
  modern: ["#c3b5a7", "#6c8590", "#a7a6a0"],
  museum: ["#d3c7b4", "#687f8d", "#a7a296"],
  gym: ["#d4d3c8", "#79919a", "#a3b2b2"],
  hall: ["#c8c6b9", "#66848d", "#9aacae"],
  utility: ["#bdbbb1", "#79868a", "#a2a39c"],
};
function wallTexture(kind, renderer) {
  const colors = palette[kind] || palette.academic;
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d");
  g.fillStyle = colors[0];
  g.fillRect(0, 0, 128, 128);
  g.fillStyle = "#ffffff33";
  g.fillRect(0, 0, 128, 5);
  const glass = kind === "modern" || kind === "library" || kind === "hall";
  const x = glass ? 10 : 24,
    y = glass ? 12 : 24,
    w = 128 - x * 2,
    h = glass ? 97 : 71;
  g.fillStyle = "#786f6355";
  g.fillRect(x - 3, y - 3, w + 6, h + 8);
  g.fillStyle = "#e5decd";
  g.fillRect(x - 2, y - 1, w + 4, h + 4);
  const sky = g.createLinearGradient(0, y, 0, y + h);
  sky.addColorStop(0, "#8fa4a4");
  sky.addColorStop(0.52, colors[1]);
  sky.addColorStop(1, "#536b70");
  g.fillStyle = sky;
  g.fillRect(x, y, w, h);
  g.fillStyle = "#c6c9bd";
  g.fillRect(63, y, 3, h);
  g.fillRect(x, y + 21, w, 3);
  if (kind === "main") {
    g.fillStyle = "#ede4cd";
    g.fillRect(2, 0, 9, 128);
    g.fillStyle = "#ab9e87";
    g.fillRect(10, 0, 3, 128);
    g.fillRect(x - 4, y + h + 2, w + 8, 4);
  }
  if (kind === "housing") {
    g.fillStyle = "#ddd8c8";
    g.fillRect(5, 96, 18, 13);
    g.fillStyle = "#b3b1a1";
    g.fillRect(7, 100, 13, 5);
  }
  g.fillStyle = "#7c766522";
  g.fillRect(0, 124, 128, 4);
  return texture(c, renderer, true);
}
function bucket() {
  return { verts: [], uvs: [], colors: [] };
}
function vertex(group, x, y, z, u, v, col) {
  group.verts.push(x, y, z);
  group.uvs.push(u, v);
  group.colors.push(col.r, col.g, col.b);
}
function meshBucket(group, material) {
  const geom = new T.BufferGeometry();
  geom.setAttribute("position", new T.Float32BufferAttribute(group.verts, 3));
  geom.setAttribute("uv", new T.Float32BufferAttribute(group.uvs, 2));
  geom.setAttribute("color", new T.Float32BufferAttribute(group.colors, 3));
  geom.computeVertexNormals();
  const mesh = new T.Mesh(geom, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}
function volumeData(walls, roofs, b) {
  const ring = b.points,
    holes = b.holes || [],
    h = b.height,
    kind = b.kind,
    id = String(b.id);
  const base = new T.Color(0xffffff),
    roof = new T.Color((palette[kind] || palette.academic)[2]);
  if (kind === "housing" && b.points[0][0] < 330) {
    roof.set("#797c73");
  }
  if (kind === "housing") {
    roof.offsetHSL(
      (((Number.parseInt(id) || 0) % 7) - 3) * 0.004,
      0.01,
      (((Number.parseInt(id) || 0) % 5) - 2) * 0.027,
    );
  }
  const all = [ring, ...holes];
  const shape = all.map((r) => r.map(([x, y]) => new T.Vector2(x, y)));
  // ShapeUtils removes duplicate closing vertices in place. Flatten afterwards to preserve indices.
  const triangles = T.ShapeUtils.triangulateShape(shape[0], shape.slice(1)),
    flat = shape.flat();
  for (const [a, b, c] of triangles)
    for (const k of [c, b, a]) {
      const p = flat[k];
      vertex(roofs, p.x, h, p.y, p.x / 12, p.y / 12, roof);
    }
  if (b.baseHeight) {
    const under = new T.Color("#939991");
    for (const tri of triangles)
      for (const k of tri) {
        const p = flat[k];
        vertex(roofs, p.x, b.baseHeight, p.y, 0, 0, under);
      }
  }
  const floorH = kind === "modern" ? 4.3 : kind === "main" ? 4.1 : 3.5;
  for (const points of all)
    for (let i = 0; i < points.length; i++) {
      const [x, z] = points[i],
        [a, d] = points[(i + 1) % points.length],
        len = Math.hypot(a - x, d - z);
      if (len < 0.04) continue;
      const u = Math.max(
          0.15,
          Math.round(len / (kind === "main" ? 4.45 : 3.65)),
        ),
        v = Math.max(1, Math.round((h - (b.baseHeight || 0)) / floorH));
      const pts = [
        [x, b.baseHeight || 0, z, 0, 0],
        [a, b.baseHeight || 0, d, u, 0],
        [a, h, d, u, v],
        [x, h, z, 0, v],
      ];
      for (const j of [0, 2, 1, 0, 3, 2]) vertex(walls, ...pts[j], base);
      const lip = new T.Color(kind === "main" ? "#e1d9bf" : "#c9c9bb");
      for (const j of [0, 2, 1, 0, 3, 2]) {
        const [xx, , zz] = pts[j];
        vertex(roofs, xx, j > 1 ? h + 0.45 : h - 0.6, zz, 0, 0, lip);
      }
    }
}
function architecture(scene, renderer, skins) {
  const chunks = new Map(),
    roofs = bucket();
  function addVolume(b) {
    if (!chunks.has(b.kind)) chunks.set(b.kind, bucket());
    volumeData(chunks.get(b.kind), roofs, b);
  }
  for (const b of buildings) {
    if (b.id === "r7940925-p1") {
      for (const part of podiumParts) addVolume({ ...b, ...part });
      addVolume({ ...b, ...northBridge, holes: [] });
      continue;
    }
    if (b.kind === "library") {
      addVolume({ ...b, height: 7.1 });
      const upper = [
        [
          [626.2, 270],
          [640.8, 269.6],
          [642.3, 327.5],
          [627.8, 328],
        ],
        [
          [698.5, 257.8],
          [715.2, 257.3],
          [717.6, 313],
          [700.5, 313.7],
        ],
        [
          [644.9, 259.2],
          [715.2, 257.3],
          [715.8, 272],
          [645.4, 273.7],
        ],
        [
          [637.3, 318],
          [730.8, 315.6],
          [731.5, 331],
          [637.7, 333.6],
        ],
        [
          [648.5, 280.1],
          [695, 278.8],
          [695.8, 302.8],
          [649.3, 304.1],
        ],
      ];
      upper.forEach((points, i) =>
        addVolume({ ...b, points, height: [18, 19, 17, 22, 20.5][i] }),
      );
      continue;
    }
    addVolume(b.name === "新主楼会议中心" ? { ...b, kind: "library" } : b);
  }
  for (const [kind, group] of chunks) {
    const mat = new T.MeshLambertMaterial({
      map: skins[kind]
        ? texture(skins[kind], renderer, true)
        : wallTexture(kind, renderer),
      vertexColors: true,
      side: T.DoubleSide,
    });
    if (kind === "modern" && skins.modern) mat.map.repeat.set(1 / 8, 1 / 6);
    scene.add(meshBucket(group, mat));
  }
  scene.add(
    meshBucket(
      roofs,
      new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }),
    ),
  );
  const boxGeom = new T.BoxGeometry();
  const materials = new Map();
  function material(color) {
    if (!materials.has(color))
      materials.set(color, new T.MeshLambertMaterial({ color }));
    return materials.get(color);
  }
  function box(x, y, z, w, h, d, color, rot = 0) {
    const m = new T.Mesh(boxGeom, material(color));
    m.position.set(x, y, z);
    m.scale.set(w, h, d);
    m.rotation.y = rot;
    m.castShadow = true;
    m.receiveShadow = true;
    scene.add(m);
    return m;
  }
  function sign(content, color, x, y, z, w, h, angle) {
    const c = document.createElement("canvas");
    c.width = 768;
    c.height = 112;
    const g = c.getContext("2d");
    g.fillStyle = color;
    g.font = 'bold 91px "Microsoft YaHei",sans-serif';
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(content, 384, 58, 750);
    const mat = new T.MeshBasicMaterial({
      map: texture(c, renderer),
      transparent: true,
      side: T.DoubleSide,
      depthWrite: false,
    });
    const m = new T.Mesh(new T.PlaneGeometry(w, h), mat);
    m.position.set(x, y, z);
    m.rotation.y = angle;
    scene.add(m);
  }
  // On the east-facing front the central range rises above the wings.
  box(891, 23.65, 269.8, 24, 3.3, 45, "#cdc4a9", 0.038);
  box(891, 25.46, 269.8, 25.4, 0.5, 46, "#afad9a", 0.038);
  sign(
    "北京航空航天大学",
    "#9c3d31",
    904.4,
    26.8,
    269.7,
    32,
    2.9,
    Math.PI / 2 + 0.038,
  );
  box(907, 5.95, 269.5, 8.1, 1.25, 26.5, "#d7cfb9", 0.038);
  for (let i = -2; i <= 2; i++)
    box(909.6, 2.9, 269.4 + i * 5.6, 1.2, 5.8, 1.35, "#dfd7bf", 0.038);
  for (let i = 0; i < 4; i++)
    box(
      910 + i,
      1 - i * 0.22,
      269.4,
      3,
      1.65 - i * 0.4,
      28.8,
      "#c9c2b1",
      0.038,
    );
  // South-facing library entrance: recessed glass, paired solid bays and a thin canopy.
  for (const x of [658, 704]) {
    const m = new T.Mesh(
      new T.CylinderGeometry(6.4, 6.4, 15, 22),
      material("#b6bcb6"),
    );
    m.scale.z = 0.58;
    m.position.set(x, 8.9, 331.6 - (x - 658) * 0.028);
    m.castShadow = true;
    scene.add(m);
  }
  box(681.6, 6.1, 334.3, 28, 0.72, 6.1, "#c7cac1", 0.028);
  for (const x of [670.6, 681.5, 692.2])
    box(x, 2.9, 336.4, 1, 5.8, 1, "#c5c9c3");
  box(681, 22.55, 324.5, 62, 1.05, 9.5, "#bfc6c3", 0.028);
  // Faceted metallic roof of the main gym, above the measured cross-shaped plan.
  function peak(cx, cz, w, d, h, peakH, rot, color) {
    const group = new T.Group();
    group.position.set(cx, h, cz);
    group.rotation.y = rot;
    const pts = [
      [-w / 2, 0, -d / 2],
      [w / 2, 0, -d / 2],
      [w / 2, 0, d / 2],
      [-w / 2, 0, d / 2],
    ];
    const verts = [];
    for (let i = 0; i < 4; i++)
      verts.push(...pts[i], 0, peakH, 0, ...pts[(i + 1) % 4]);
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(verts, 3));
    geo.computeVertexNormals();
    const m = new T.Mesh(
      geo,
      new T.MeshLambertMaterial({ color, side: T.DoubleSide }),
    );
    m.castShadow = true;
    m.receiveShadow = true;
    group.add(m);
    scene.add(group);
  }
  peak(748.3, 676.5, 54, 68, 19.15, 8, 0.04, "#d7ddd9");
  box(747.4, 19.4, 675, 89, 0.8, 38.5, "#b9c6c8", 0.04);
  peak(748.5, 676.5, 33, 34, 24, 4.2, 0.04, "#9aaeb4");
  // The western housing rows show dark ridges and warmer pitched eaves in aerial views.
  const roofPanels = bucket();
  function panel(a, b, c, d, color) {
    for (const p of [a, b, c, a, c, d]) vertex(roofPanels, ...p, 0, 0, color);
  }
  for (const b of buildings) {
    const xs = b.points.map((p) => p[0]),
      zs = b.points.map((p) => p[1]),
      x0 = Math.min(...xs),
      x1 = Math.max(...xs),
      z0 = Math.min(...zs),
      z1 = Math.max(...zs),
      cx = (x0 + x1) / 2,
      cz = (z0 + z1) / 2;
    const width = x1 - x0,
      depth = z1 - z0,
      h = b.height;
    if (
      b.kind === "housing" &&
      cx < 288 &&
      /住宅/.test(b.name) &&
      width > depth * 1.7
    ) {
      const w = width * 0.91,
        d = depth * 0.68,
        peakH = Math.min(3.2, d * 0.17);
      const l = [cx - w / 2, h + 0.1, cz - d / 2],
        r = [cx + w / 2, h + 0.1, cz - d / 2],
        backL = [cx - w / 2, h + 0.1, cz + d / 2],
        backR = [cx + w / 2, h + 0.1, cz + d / 2];
      const topL = [cx - w / 2, h + peakH, cz],
        topR = [cx + w / 2, h + peakH, cz];
      panel(l, r, topR, topL, new T.Color("#75776e"));
      panel(topL, topR, backR, backL, new T.Color("#aa776b"));
    }
    if ((b.kind === "modern" && b.height === 48) || b.kind === "museum") {
      const count =
          b.kind === "museum"
            ? 2
            : Math.max(1, Math.round(Math.max(width, depth) / 48)),
        alignX = width > depth;
      for (let i = 0; i < count; i++) {
        const f = (i + 0.5) / count - 0.5,
          px = cx + (alignX ? width * f : 0),
          pz = cz + (alignX ? 0 : depth * f),
          w = alignX ? (width / count) * 0.6 : width * 0.58,
          d = alignX ? depth * 0.53 : (depth / count) * 0.61;
        box(px, h + 1.1, pz, w, 2.2, d, "#c4c6bb", 0.036);
        box(px, h + 2.24, pz, w * 0.83, 0.2, d * 0.75, "#90978e", 0.036);
        box(
          px - w * 0.1,
          h + 2.78,
          pz,
          w * 0.39,
          0.9,
          d * 0.35,
          "#b9bcb2",
          0.036,
        );
      }
    }
    if (b.name === "新主楼会议中心") {
      // The photo shows raised lawns, square skylights and perimeter railings on the terrace.
      const tile = document.createElement("canvas");
      tile.width = tile.height = 256;
      const g = tile.getContext("2d");
      g.fillStyle = "#bdb9a9";
      g.fillRect(0, 0, 256, 256);
      for (let row = 0; row < 8; row++)
        for (let col = -1; col < 8; col++) {
          const shade = (row * 13 + col * 5 + 32) % 11;
          g.fillStyle =
            "rgb(" +
            (199 + shade) +
            "," +
            (195 + shade) +
            "," +
            (181 + shade) +
            ")";
          g.fillRect(col * 40 + (row % 2) * 20 + 0.7, row * 32 + 0.7, 39, 31);
        }
      const paving = texture(tile, renderer, true);
      paving.repeat.set(24, 23);
      const terrace = new T.Mesh(
        new T.PlaneGeometry(69, 61.5),
        new T.MeshLambertMaterial({ map: paving }),
      );
      terrace.rotation.order = "YXZ";
      terrace.rotation.set(-Math.PI / 2, 0.025, 0, "YXZ");
      terrace.position.set(cx, h + 0.03, cz);
      terrace.receiveShadow = true;
      scene.add(terrace);
      const lower = new T.Mesh(
        new T.PlaneGeometry(125, 99),
        new T.MeshLambertMaterial({ map: paving }),
      );
      lower.rotation.set(-Math.PI / 2, 0.025, 0, "YXZ");
      lower.position.set(cx, 0.018, cz + 6);
      lower.receiveShadow = true;
      scene.add(lower);
      for (let i = 0; i < 3; i++)
        for (let j = 0; j < 3; j++) {
          const bx = cx + (i - 1) * 17,
            bz = cz + (j - 1) * 14;
          if (i === 2 && j === 0) {
            box(bx, h + 0.55, bz, 11.5, 1.1, 7.5, "#93acb0", 0.025);
            continue;
          }
          box(bx, h + 0.13, bz, 14, 0.26, 9.6, "#b6ae98", 0.025);
          box(bx, h + 0.31, bz, 13.6, 0.32, 9.2, "#688852", 0.025);
          if ((i + j) % 2 === 0) {
            const shrub = new T.Mesh(
              new T.ConeGeometry(0.95, 3.6, 10),
              material("#527250"),
            );
            shrub.position.set(bx + 5.2, h + 2.18, bz + 2);
            shrub.castShadow = true;
            scene.add(shrub);
          }
        }
      for (const direction of [-1, 1]) {
        const oz = cz + direction * 30;
        box(cx, h + 1.14, oz, 69, 0.12, 0.12, "#878a83", 0.025);
        for (let i = -8; i <= 8; i++)
          box(
            cx + i * 4,
            h + 0.59,
            oz - i * 4 * 0.025,
            0.12,
            1.15,
            0.12,
            "#8b8e87",
          );
      }
    }
  }
  scene.add(
    meshBucket(
      roofPanels,
      new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }),
    ),
  );
  // Museum's arched glazed entrance, on the south frontage.
  const arch = document.createElement("canvas");
  arch.width = 192;
  arch.height = 220;
  const ag = arch.getContext("2d");
  ag.fillStyle = "#d6cbb6";
  ag.fillRect(0, 0, 192, 220);
  ag.beginPath();
  ag.arc(96, 90, 67, Math.PI, 2 * Math.PI);
  ag.lineTo(163, 220);
  ag.lineTo(29, 220);
  ag.closePath();
  ag.fillStyle = "#445c66";
  ag.fill();
  ag.lineWidth = 8;
  ag.strokeStyle = "#ece2ca";
  ag.stroke();
  ag.save();
  ag.clip();
  ag.strokeStyle = "#92a4a3";
  ag.lineWidth = 2;
  for (let i = 33; i < 164; i += 17) {
    ag.beginPath();
    ag.moveTo(i, 21);
    ag.lineTo(i, 220);
    ag.stroke();
  }
  for (let j = 65; j < 218; j += 23) {
    ag.beginPath();
    ag.moveTo(22, j);
    ag.lineTo(170, j);
    ag.stroke();
  }
  ag.restore();
  const portal = new T.Mesh(
    new T.PlaneGeometry(skins.museumFront ? 50 : 22, 21.7),
    new T.MeshLambertMaterial({
      map: texture(skins.museumFront || arch, renderer),
    }),
  );
  portal.position.set(848.4, 10.95, 544.54);
  portal.rotation.y = 0.01;
  scene.add(portal);
  // Gate name stone and the pair of aerospace exhibits marked in the map data.
  box(1054, 1.7, 262.6, 1.7, 3.4, 14, "#cbc6b2", 0.038);
  sign(
    "北京航空航天大学",
    "#375f78",
    1054.94,
    1.9,
    262.6,
    12.7,
    2,
    Math.PI / 2 + 0.038,
  );
  for (const f of fixtures) {
    if (f.kind === "rocket") {
      const mesh = new T.Mesh(
        new T.CylinderGeometry(0.65, 0.8, 8, 10),
        material("#dcdccf"),
      );
      mesh.position.set(f.x, 4.4, f.y);
      scene.add(mesh);
      const tip = new T.Mesh(
        new T.ConeGeometry(0.66, 2.3, 10),
        material("#b45e47"),
      );
      tip.position.set(f.x, 9.55, f.y);
      scene.add(tip);
    } else if (f.kind === "plane") {
      box(f.x, 2.3, f.y, 11, 1, 1.55, "#c1c9c4");
      box(f.x, 2.5, f.y, 2.1, 0.42, 15, "#c7ceca", -0.09);
      box(f.x - 4.3, 2.8, f.y, 1, 0.35, 5.2, "#bdc6c4");
      box(f.x - 4.1, 3.5, f.y, 1.4, 2.1, 0.35, "#abb5b1");
    } else {
      box(f.x, 0.7, f.y, 2.2, 1.4, 2.1, "#b3b2a4");
      const m = new T.Mesh(
        new T.CapsuleGeometry(0.46, 1.3, 3, 6),
        material("#677166"),
      );
      m.position.set(f.x, 2.4, f.y);
      scene.add(m);
    }
  }
}
function vegetation(positions) {
  const group = new T.Group(),
    n = positions.length,
    dummy = new T.Object3D();
  const trunk = new T.InstancedMesh(
    new T.CylinderGeometry(0.34, 0.51, 1, 5),
    new T.MeshLambertMaterial({ color: "#817b65" }),
    n,
  );
  const leafGeom = new T.IcosahedronGeometry(1, 1),
    leaves = new T.InstancedMesh(
      leafGeom,
      new T.MeshLambertMaterial({ color: 0xffffff, flatShading: true }),
      n * 3,
    );
  const greens = [
    "#688b61",
    "#7d9d68",
    "#68895e",
    "#8ba46c",
    "#76945f",
    "#607f5c",
  ];
  const color = new T.Color();
  positions.forEach(([x, z, r, v], i) => {
    const h = r * (1.2 + v * 0.5);
    dummy.position.set(x, h / 2, z);
    dummy.scale.set(1, h, 1);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    trunk.setMatrixAt(i, dummy.matrix);
    for (let k = 0; k < 3; k++) {
      const angle = v * 7 + k * 2.4;
      dummy.position.set(
        x + Math.cos(angle) * r * 0.31,
        h + r * 0.27 + k * r * 0.22,
        z + Math.sin(angle) * r * 0.31,
      );
      dummy.rotation.set(0.1, angle, 0.05);
      dummy.scale.set(r * (0.77 - k * 0.045), r * (0.95 + k * 0.03), r * 0.78);
      dummy.updateMatrix();
      leaves.setMatrixAt(i * 3 + k, dummy.matrix);
      color
        .set(greens[Math.min(5, Math.floor(v * 6))])
        .offsetHSL(0, 0, k * 0.016);
      leaves.setColorAt(i * 3 + k, color);
    }
  });
  leaves.castShadow = true;
  leaves.receiveShadow = true;
  group.add(trunk, leaves);
  return group;
}
export function makeModel(canvas, ground, treePoints, skins) {
  const r = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: "low-power",
  });
  r.setPixelRatio(Math.min(devicePixelRatio || 1, 1.8));
  r.shadowMap.enabled = true;
  r.shadowMap.type = T.PCFSoftShadowMap;
  r.shadowMap.autoUpdate = false;
  r.shadowMap.needsUpdate = true;
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-500, 500, 500, -500, 1, 5500);
  scene.background = new T.Color("#dce1d7");
  const hemi = new T.HemisphereLight(0xf5f9ff, 0xc7c8b9, 1.62);
  scene.add(hemi);
  const sun = new T.DirectionalLight("#fff9f1", 1.95);
  sun.position.set(1050, 900, 800);
  sun.target.position.set(550, 0, 480);
  scene.add(sun, sun.target);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, {
    left: -790,
    right: 790,
    top: 790,
    bottom: -790,
    near: 5,
    far: 2600,
  });
  sun.shadow.normalBias = 0.35;
  sun.shadow.bias = -0.00016;
  const t = texture(ground, r);
  const floor = new T.Mesh(
    new T.PlaneGeometry(extent.w, extent.h),
    new T.MeshLambertMaterial({ map: t }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(extent.x + extent.w / 2, -0.06, extent.y + extent.h / 2);
  floor.receiveShadow = true;
  scene.add(floor);
  architecture(scene, r, skins);
  addLandmarkDetails(scene);
  const axisGroup = new T.Group();
  const axisTrees = addAxisScene(axisGroup);
  scene.add(axisGroup);
  const avatar = createStudent();
  scene.add(avatar.group);
  const surrounding = treePoints.filter(
    ([x, z]) =>
      !(
        x > 914 &&
        x < 1048 &&
        Math.abs(z - (266.05 - 0.03634 * (x - 945.05))) < 32
      ),
  );
  const forest = vegetation(surrounding),
    nearTrees = makeNearbyTrees(surrounding);
  scene.add(nearTrees.group);
  const savedMatrices = forest.children.map((mesh) =>
    mesh.instanceMatrix.array.slice(),
  );
  let closeTreeIds = [];
  function updateTrees(x, z, enabled) {
    const ids = nearTrees.update(x, z, enabled);
    if (!ids) return;
    for (let j = 0; j < forest.children.length; j++) {
      const mesh = forest.children[j],
        copies = j === 0 ? 1 : 3,
        matrices = mesh.instanceMatrix.array;
      for (const id of closeTreeIds) {
        let offset = 16 * id * copies;
        matrices.set(
          savedMatrices[j].subarray(offset, offset + 16 * copies),
          offset,
        );
      }
      for (const id of ids) {
        let offset = 16 * id * copies;
        matrices.fill(0, offset, offset + 16 * copies);
      }
      mesh.instanceMatrix.needsUpdate = true;
    }
    closeTreeIds = ids;
    r.shadowMap.needsUpdate = true;
  }
  scene.add(forest);
  const vector = new T.Vector3(),
    perspective = new T.PerspectiveCamera(56, 1, 0.13, 1650);
  const skyCanvas = document.createElement("canvas");
  skyCanvas.width = 1024;
  skyCanvas.height = 512;
  const skyCtx = skyCanvas.getContext("2d"),
    gradient = skyCtx.createLinearGradient(0, 0, 0, 512);
  gradient.addColorStop(0, "#548fbc");
  gradient.addColorStop(0.28, "#85b6d7");
  gradient.addColorStop(0.49, "#d0e2e5");
  gradient.addColorStop(0.59, "#e6ebe2");
  gradient.addColorStop(1, "#8fa18a");
  skyCtx.fillStyle = gradient;
  skyCtx.fillRect(0, 0, 1024, 512);
  const skyMap = texture(skyCanvas, r);
  skyMap.mapping = T.EquirectangularReflectionMapping;
  const mapSky = new T.Color("#dce1d7");
  let shading = "overview",
    shadowX = 0,
    shadowZ = 0;
  function lightView(x, z, walk) {
    if (
      shading === (walk ? "walk" : "overview") &&
      (!walk || Math.hypot(x - shadowX, z - shadowZ) < 12)
    )
      return;
    shading = walk ? "walk" : "overview";
    shadowX = x;
    shadowZ = z;
    const reach = walk ? 93 : 790;
    sun.position.set(x + 500, 900, z + 320);
    sun.target.position.set(x, 0, z);
    Object.assign(sun.shadow.camera, {
      left: -reach,
      right: reach,
      top: reach,
      bottom: -reach,
    });
    sun.shadow.camera.updateProjectionMatrix();
    sun.shadow.normalBias = walk ? 0.085 : 0.35;
    r.shadowMap.needsUpdate = true;
  }
  const haze = new T.FogExp2("#c6d9dc", 0.0013);
  const ray = new T.Raycaster(),
    plane = new T.Plane(new T.Vector3(0, 1, 0), 0);
  function foliage(visible) {
    if (forest.visible !== visible) {
      forest.visible = visible;
      axisTrees.visible = visible;
      r.shadowMap.needsUpdate = true;
    }
  }

  return {
    resize(w, h) {
      r.setSize(w, h, false);
    },
    render(v, w, h) {
      scene.background = mapSky;
      scene.fog = null;
      avatar.group.visible = false;
      updateTrees(0, 0, false);
      lightView(550, 480, false);
      const a = w / h;
      camera.left = (-v.span * a) / 2;
      camera.right = (v.span * a) / 2;
      camera.top = v.span / 2;
      camera.bottom = -v.span / 2;
      camera.position.set(
        v.x + Math.sin(v.bearing) * Math.cos(v.tilt) * 1900,
        Math.sin(v.tilt) * 1900,
        v.y + Math.cos(v.bearing) * Math.cos(v.tilt) * 1900,
      );
      camera.lookAt(v.x, 0, v.y);
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld();
      if (forest.visible !== v.trees) {
        forest.visible = v.trees;
        axisTrees.visible = v.trees;
        r.shadowMap.needsUpdate = true;
      }
      r.render(scene, camera);
    },
    renderWalk(s, w, h, trees) {
      avatar.pose(s.x, s.z, s.avatarYaw, s.phase, s.walking);
      avatar.group.visible = !s.eye;
      perspective.aspect = w / h;
      perspective.fov = s.eye ? 72 : w / h < 0.8 ? 77 : 56;
      const sx = Math.sin(s.bearing),
        sz = Math.cos(s.bearing);
      if (s.eye) {
        perspective.position.set(s.x, 1.68, s.z);
        perspective.lookAt(
          s.x - sx * 14,
          1.68 + (s.pitch - 0.28) * 18,
          s.z - sz * 14,
        );
      } else {
        const origin = [s.x, s.z],
          clear = (d) => canWalkSegment(origin, [s.x + sx * d, s.z + sz * d]);
        let d = s.distance;
        if (!clear(d)) {
          let lo = 0,
            hi = d;
          for (let i = 0; i < 7; i++) {
            const mid = (lo + hi) / 2;
            if (clear(mid)) lo = mid;
            else hi = mid;
          }
          d = Math.max(0.15, lo - 0.35);
          avatar.group.visible = d > 1.35;
        }
        perspective.position.set(
          s.x + sx * d,
          1.2 + Math.max(-0.3, Math.sin(s.pitch) * d),
          s.z + sz * d,
        );
        perspective.lookAt(
          s.x - sx * d * 0.75,
          1.4 + d * 0.18,
          s.z - sz * d * 0.75,
        );
      }
      perspective.updateProjectionMatrix();
      perspective.updateMatrixWorld();
      scene.background = skyMap;
      scene.fog = haze;
      updateTrees(s.x, s.z, trees);
      lightView(s.x, s.z, true);
      foliage(trees);
      r.render(scene, perspective);
    },
    groundPoint(px, py, w, h) {
      ray.setFromCamera(
        { x: (px / w) * 2 - 1, y: 1 - (py / h) * 2 },
        perspective,
      );
      const hit = ray.ray.intersectPlane(plane, vector);
      return hit && hit.distanceTo(perspective.position) < 450
        ? [hit.x, hit.z]
        : null;
    },
    project(x, y, h, w, height) {
      vector.set(x, h, y).project(camera);
      return [((vector.x + 1) * w) / 2, ((1 - vector.y) * height) / 2];
    },
  };
}

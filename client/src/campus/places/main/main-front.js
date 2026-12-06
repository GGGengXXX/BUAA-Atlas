import * as T from "three";
import { oldMainEastWindows } from "./old-main-upper-plan.ts";
import { addLeafClusters, furnishingBatch } from "../../kit/site-furniture.js";
import {
  forecourtTrees,
  forecourtLamps,
  mainWorld,
  mainYaw,
  porchPierCenters,
  mainFrontSteps,
  foyerHeight,
} from "./main-front-plan.js";

// Draw a branching evergreen spray once. Crossed, inclined copies keep the
// fine outline visible both from the pavement and from the overhead camera.
function addEvergreenSprays(group, clusters) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 256;
  const g = canvas.getContext("2d");
  function branch(x, y, a, len, level) {
    const dx = len * Math.cos(a), dy = len * Math.sin(a);
    g.strokeStyle = ["#829b72", "#607c55", "#455e43", "#4a5039"][level];
    g.lineWidth = [2.2, 3, 4, 5][level];
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + dx, y + dy);
    g.stroke();
    if (!level) return;
    for (let i = 1; i <= 10; i++) {
      const t = i / 11;
      for (const side of [-1, 1]) {
        const turn = 0.81 + 0.15 * Math.sin(i * 3.7 + a + side);
        branch(x + dx * t, y + dy * t, a + side * turn,
          len * (0.54 - 0.43 * t), level - 1);
      }
    }
  }
  branch(128, 251, -Math.PI / 2, 238, 3);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  const material = new T.MeshLambertMaterial({
    map, side: T.DoubleSide, alphaTest: 0.28,
  });
  const sprays = new T.InstancedMesh(new T.PlaneGeometry(), material, clusters.length * 5);
  const pose = new T.Object3D(), tint = new T.Color();
  clusters.forEach(({ x, y, z, w, h, angle }, i) => {
    for (let j = 0; j < 5; j++) {
      const a = Math.PI / 2 - angle + (j - 2) * 0.68;
      const length = 1.55 * w + 0.42;
      const tilt = 1.39 + 0.39 * Math.sin(i + j * 2.3);
      pose.position.set(x + 0.23 * length * Math.sin(a),
        y + h * (0.28 * Math.cos(j * 2.1)), z + 0.23 * length * Math.cos(a));
      pose.rotation.set(tilt, a, 0.46 * Math.sin(i * 2 + j), "YXZ");
      pose.scale.set(length * 1.24, length, 1);
      pose.updateMatrix();
      sprays.setMatrixAt(i * 5 + j, pose.matrix);
      sprays.setColorAt(i * 5 + j, tint.setScalar(0.52 + 0.24 * (j % 3)));
    }
  });
  sprays.castShadow = sprays.receiveShadow = true;
  group.add(sprays);
}

// Reference: https://www.xiaohongshu.com/explore/6ab63edf000000001303e55b
// Low rounded crowns frame the steps, with taller evergreens against the wings.
function addForecourt(group) {
  const plants = new T.Group();
  plants.name = "主楼前庭绿化";
  group.add(plants);
  const trunks = furnishingBatch(plants), lamps = furnishingBatch(group);
  const broad = [], evergreen = [];
  for (const [x, z, height] of forecourtTrees) {
    const tall = height > 15;
    const bark = "#59483a";
    trunks.pole(x, height * 0.35, z, tall ? 0.21 : 0.16, height * 0.7, bark);
    trunks.pole(x, height * 0.82, z, 0.075, height * 0.25, bark);
    // Spiral branches break up horizontal rings. Coordinate-based variation
    // keeps the silhouette stable across reloads and camera changes.
    const count = tall ? 49 : 23;
    for (let i = 0; i < count; i++) {
      const t = i / (count - 1);
      const angle = x + 2.39996 * i + 0.24 * Math.sin(z + i);
      const spread = tall ? 0.42 + 4.35 * (1 - t) : 1.2 + 2.1 * Math.sin(Math.PI * t);
      const reach = spread * (0.58 + 0.17 * Math.sin(i * 5.3 + x));
      const dx = reach * Math.cos(angle), dz = reach * Math.sin(angle);
      const y = 3.7 + t * (height - 4.4) + 0.25 * Math.sin(i + x);
      const rise = tall ? 0.14 + 0.32 * Math.sin(angle) : 0.95;
      const thickness = 0.035 + 0.075 * (1 - t);
      trunks.box(x + dx / 2, y - rise / 2, z + dz / 2,
        thickness, thickness, Math.hypot(reach, rise), bark,
        Math.PI / 2 - angle, -Math.atan2(rise, reach));
      const width = spread * (0.44 + 0.08 * Math.cos(i + z));
      const depth = tall ? 0.38 + spread * 0.105 : 1.16;
      const clusters = tall ? evergreen : broad;
      clusters.push({ x: x + dx, z: z + dz, y, w: width, d: width, h: depth, angle });
      if (tall) {
        // Short inner sprays connect the flattened boughs to the leader.
        clusters.push({ x: x + dx * 0.34, z: z + dz * 0.34, y: y + 0.19,
          w: width * 0.81, d: width * 0.81, h: depth * 1.32, angle: angle + 1 });
      }
    }
    for (let j = 0; j < 9; j++) {
      const angle = j * 2.4;
      broad.push({ x: x + 1.2 * Math.cos(angle), z: z + Math.sin(angle),
        y: 0.46, w: 0.93, h: 0.62, d: 0.85, angle });
    }
  }
  trunks.finish();
  addLeafClusters(plants, broad);
  addEvergreenSprays(plants, evergreen);

  const bronze = "#45453e";
  for (const [x, z] of forecourtLamps) {
    lamps.pole(x, 0.42, z, 0.24, 0.84, bronze);
    lamps.pole(x, 3.15, z, 0.085, 6.3, bronze);
    for (let i = 0; i < 5; i++) {
      const a = i * Math.PI / 2, r = i === 4 ? 0 : 0.62;
      const u = x + r * Math.sin(a), v = z + r * Math.cos(a);
      const y = i === 4 ? 6.5 : 5.98;
      if (r) lamps.box((x + u) / 2, 5.55, (z + v) / 2, 0.07, 0.08, 0.73, bronze, a, -0.5);
      lamps.pole(u, y - 0.22, v, 0.11, 0.15, bronze);
      lamps.foliage(u, y, v, 0.21, 0.25, 0.21, "#fff9e6");
    }
  }
  lamps.finish();
  return plants;
}

// Elevations, material joints and the visible foyer are reconstructed from the
// completed 2022 BUAA restoration. Measured widths come from the OSM outline.
export function addMainFront(scene, refresh) {
  const group = new T.Group();
  const [x, z] = mainWorld(0, 0);
  group.position.set(x, 0, z);
  group.rotation.y = mainYaw;
  scene.add(group);
  const pieces = new Map(),
    cube = new T.BoxGeometry(),
    tr = new T.Object3D(),
    color = new T.Color();
  function paint(w, h, fn) {
    const cv = document.createElement("canvas");
    cv.width = w;
    cv.height = h;
    fn(cv.getContext("2d"), w, h);
    const t = new T.CanvasTexture(cv);
    t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = 6;
    return t;
  }
  const stoneTex = paint(256, 256, (g, w, h) => {
    const img = g.createImageData(w, h);
    let n = 861;
    for (let i = 0; i < img.data.length; i += 4) {
      n = (Math.imul(n, 1664525) + 1013904223) >>> 0;
      let k = 244 + (n % 11);
      img.data.set([k, k - 1, k - 3, 255], i);
    }
    g.putImageData(img, 0, 0);
  });
  const stone = new T.MeshLambertMaterial({ map: stoneTex }),
    metal = new T.MeshLambertMaterial(),
    glazing = new T.MeshLambertMaterial({
      map: paint(128, 192, (g, w, h) => {
        let sky = g.createLinearGradient(0, 0, 0, h);
        sky.addColorStop(0, "#a1bfdc");
        sky.addColorStop(0.32, "#c4d7e9");
        sky.addColorStop(0.34, "#95abc0");
        sky.addColorStop(1, "#354958");
        g.fillStyle = sky;
        g.fillRect(0, 0, w, h);
        g.fillStyle = "#3b535d";
        g.beginPath();
        g.moveTo(0, 156);
        for (let i = 0; i <= 128; i += 2)
          g.lineTo(
            i,
            131 +
              12 * Math.sin(i * 0.09) +
              14 * Math.sin(i * 0.19) +
              6 * Math.cos(i * 0.83),
          );
        g.lineTo(w, h);
        g.lineTo(0, h);
        g.fill();
        // Dark side lights flank a wider reflective pane below the transom.
        g.fillStyle = "#172432b8";
        for (const left of [0, 97]) g.fillRect(left, 62, 31, h - 62);
        g.strokeStyle = "#303337";
        g.lineWidth = 5;
        g.strokeRect(0, 0, w, h);
      }),
    });
  const travertine = paint(512, 256, (g, w, h) => {
    const data = g.createImageData(w, h);
    let seed = 17;
    for (let j = 0; j < h; j++)
      for (let i = 0; i < w; i++) {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        const t =
          206 +
          3 * Math.sin(j * 0.39 + i * 0.011) +
          4 * Math.sin(j * 0.7 + 3 * Math.sin(i * 0.018)) +
          (seed % 12);
        data.data.set([t + 3, t, t - 9, 255], 4 * (i + j * w));
      }
    g.putImageData(data, 0, 0);
  });
  const interior = new T.MeshBasicMaterial({ map: travertine }),
    light = new T.MeshBasicMaterial();
  function block(u, y, v, w, h, d, tint, mat = stone, rot = 0) {
    if (!pieces.has(mat)) pieces.set(mat, []);
    pieces.get(mat).push([u, y, v, w, h, d, tint, rot]);
  }
  function plane(u, y, v, w, h, mat, tilt = 0, turn = 0) {
    const mesh = new T.Mesh(new T.PlaneGeometry(w, h), mat);
    mesh.rotation.order = "YXZ";
    mesh.rotation.y = turn;
    mesh.rotation.x = tilt;
    mesh.position.set(u, y, v);
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  }
  const cream = "#d6d0c7",
    base = "#b6aca3",
    ash = "#a59888",
    trim = "#dcd4c4";
  const clearPane = new T.MeshLambertMaterial({
    color: "#9cafb4", transparent: true, opacity: 0.26, depthWrite: false,
    side: T.DoubleSide,
  });
  function eave(u, v, y, w, depth) {
    block(u, y - 0.25, v, w, 0.37, depth, "#b4aa9c");
    block(u, y + 0.005, v + 0.05, w + 0.33, 0.15, depth + 0.35, "#403930");
    block(u, y - 0.21, v + depth / 2 + 0.045, w, 0.27, 0.08, "#494139");
    block(u, y + 0.15, v + 0.14, w + 0.68, 0.12, depth + 0.5, trim);
    const n = Math.round(w / 0.45);
    for (let i = 0; i < n; i++)
      block(
        u - w / 2 + ((i + 0.5) * w) / n,
        y - 0.09,
        v + depth / 2 + 0.16,
        0.19,
        0.24,
        0.28,
        "#d5c3a1",
      );
  }
  function facade(w, bays, yMax, levels, uCenter = 0, v = 0, porch = false) {
    const bay = w / bays,
      rise = (yMax - 0.45) / levels;
    for (let j = 0; j < bays; j++)
      for (let k = 0; k < levels; k++) {
        const u = uCenter - w / 2 + (j + 0.5) * bay,
          y = 0.45 + (k + 0.5) * rise;
        if (porch && k < 2 && Math.abs(u) < 10.6) continue;
        const pale = k === 0 ? base : cream,
          win = bay * (k === levels - 1 ? 0.62 : 0.59),
          wh = rise * 0.61;
        const opening = oldMainEastWindows.some((window) =>
          window.level === k + 1 && Math.abs(window.x - v) < 0.01 && Math.abs(window.u - u) < 0.01);
        if (opening) {
          const jamb = (bay - win) / 2;
          const sill = (rise - wh) / 2 + 0.025;
          for (const side of [-1, 1])
            block(u + side * (win + jamb) / 2, y, v - 0.02, jamb, rise - 0.025, 0.18, pale);
          block(u, y - rise / 2 + sill / 2, v - 0.02, win, sill, 0.18, pale);
          const head = rise - wh - sill;
          block(u, y + rise / 2 - head / 2, v - 0.02, win, head, 0.18, pale);
          for (const side of [-1, 1])
            block(u + side * win / 2, y + 0.025, v + 0.14, 0.095, wh + 0.02, 0.15, "#a49e91");
        } else block(u, y, v - 0.02, bay - 0.028, rise - 0.025, 0.18, pale);
        // The central facade has projecting stone piers. Leave the five
        // entrance bays open below the canopy, including the central doors.
        if (porch) {
          const shoulder = (bay - win - 0.18) / 2;
          for (const side of [-1, 1]) {
            const edge = u + side * (bay - shoulder) / 2;
            block(edge, y, v + 0.22, shoulder - 0.008, rise - 0.018, 0.32, pale);
            block(edge, y, v + 0.381, shoulder - 0.008, 0.016, 0.004, ash);
          }
          block(u, y + wh / 2 + 0.12, v + 0.19, win + 0.18, 0.14, 0.25, trim);
        }
        if (!opening) block(u, y + 0.025, v + 0.13, win + 0.15, wh + 0.17, 0.12, "#a49e91");
        block(
          u,
          y + 0.025,
          v + 0.209,
          win,
          wh,
          0.05,
          k % 2 && j % 4 === 0 ? "#bac8c9" : "#ffffff",
          opening ? clearPane : glazing,
        );
        block(
          u,
          y + 0.025 + wh * 0.18,
          v + 0.25,
          win,
          0.065,
          0.06,
          "#545d61",
          metal,
        );
        for (const side of [-1, 1]) block(
          u + side * win * 0.255,
          y + 0.025 - wh * 0.16,
          v + 0.253,
          0.054,
          wh * 0.64,
          0.056,
          "#34363a",
          metal,
        );
        block(u, y - wh * 0.47, v + 0.27, win + 0.12, 0.085, 0.25, trim);
        if (porch && k >= 2 && k < levels - 1) {
          const center = y - rise / 2;
          block(u, center, v + 0.14, win + 0.15, rise - wh - 0.18, 0.17, "#e1dbd0");
          // Stepped relief between windows, with a small diamond at its centre.
          block(u, center, v + 0.25, 0.89, 0.065, 0.08, trim);
          block(u, center, v + 0.27, 0.53, 0.14, 0.08, trim);
          for (let n = -2; n <= 2; n++)
            block(u, center + n * 0.066, v + 0.31,
              0.34 - Math.abs(n) * 0.13, 0.067, 0.08, "#e7dfcd");
        } else if (!porch && k > 0 && k < levels - 1) {
          block(
            u,
            y - rise * 0.405,
            v + 0.095,
            win * 0.48,
            0.055,
            0.045,
            "#c5beb3",
          );
          block(
            u,
            y - rise * 0.425,
            v + 0.102,
            win * 0.17,
            0.041,
            0.04,
            "#bfb7ad",
          );
        }
      }
    block(uCenter, 0.22, v, w, 0.45, 0.21, base);
    block(uCenter, yMax - rise * 0.99 + 0.12, v + 0.12, w, 0.13, 0.43, trim);
    eave(uCenter, v + 0.1, yMax + 0.18, w, 1.01);
  }
  facade(47.24, 11, 26.5, 6, 0, 0, true);
  facade(23.65, 6, 21.75, 5, -35.47, -2.15);
  facade(23.65, 6, 21.75, 5, 35.47, -2.15);
  // Lettering is adapted from rainoo's CC BY 2.0 photo of the campus-name stone.
  const loader = new T.TextureLoader();
  function artwork(url, fn) {
    loader.load(new URL(url, document.baseURI).href, (t) => {
      t.colorSpace = T.SRGBColorSpace;
      t.anisotropy = 6;
      fn(t);
      refresh();
    });
  }
  artwork("./art/main-roof-name.png", (map) => {
    const mat = new T.MeshLambertMaterial({
      map,
      alphaTest: 0.4,
      side: T.DoubleSide,
    });
    plane(0, 29.17, 0.12, 42.25, 3.42, mat);
    plane(0, 29.17, -0.06, 42.25, 3.42, mat);
  });
  for (let k = 0; k < 8; k++) {
    const u = (k - 3.5) * 5.33;
    for (const a of [-0.9, 0.9]) {
      block(u + a, 28.23, -0.1, 0.062, 2.9, 0.08, "#665c59", metal);
      block(u + a, 27.75, -0.68, 0.065, 2.45, 0.07, "#756864", metal, 0.5);
    }
    block(u, 27.52, -0.12, 2.4, 0.068, 0.07, "#756864", metal);
  }
  // Six squared piers with five openings across the front; three bronze doors behind.
  block(0, 9.57, 2.96, 25.85, 1.24, 6.39, "#d3c8bc");
  eave(0, 2.97, 10.42, 26.13, 6.55);
  // Staggered stone courses across the lintel, behind the projecting sign.
  for (let row = 0; row < 2; row++) {
    const y = 8.95 + row * 0.62;
    block(0, y, 6.16, 25.85, 0.024, 0.014, ash);
    for (let u = -12 + row * 0.8; u < 12.9; u += 1.6)
      block(u, y + 0.31, 6.16, 0.019, 0.62, 0.014, ash);
  }
  for (const u of porchPierCenters) {
    block(u, 5.48, 5.34, 0.88, 7.72, 1.02, "#c7bbb0");
    block(u, 8.84, 5.34, 1.04, 0.22, 1.19, trim);
    block(u, 2.06, 5.34, 0.93, 0.88, 1.07, "#bbb5ad");
    for (let k = 0; k < 6; k++)
      block(u, 2.5 + k * 1.08, 5.34, 0.89, 0.021, 1.03, ash);
  }
  const nameplate = paint(128, 416, (g, w, h) => {
    g.fillStyle = "#30282a";
    g.fillRect(0, 0, w, h);
    g.strokeStyle = g.fillStyle = "#e4d2ac";
    g.lineWidth = 3;
    g.strokeRect(6, 6, w - 12, h - 12);
    g.font = "80px KaiTi, serif";
    g.textAlign = "center";
    g.fillText("主", w / 2, 168);
    g.fillText("楼", w / 2, 310);
  });
  plane(-2.15, 5.13, 5.88, 0.49, 1.59, new T.MeshLambertMaterial({ map: nameplate }));
  for (const [l, r] of [
    [-10.76, -5.8],
    [-3.15, -1.25],
    [1.25, 3.15],
    [5.8, 10.76],
  ])
    block((l + r) / 2, 4.85, -0.17, r - l, 8.13, 0.35, cream);
  block(0, 8.6, -0.15, 21.52, 1.52, 0.38, cream);
  // Recessed side windows and panelled soffit visible from the east steps.
  // Reference: https://www.xiaohongshu.com/explore/6b017159000000002501cece
  for (const side of [-1, 1]) {
    const u = side * 8.18;
    block(u, 4.55, 0.04, 2.53, 3.22, 0.06, "#383937", metal);
    block(u, 4.55, 0.08, 2.37, 3.06, 0.03, "#65747b", glazing);
    block(u, 4.55, 0.11, 0.055, 3.06, 0.035, "#383937", metal);
    block(u, 5.31, 0.11, 2.38, 0.055, 0.035, "#383937", metal);
    block(u, 2.91, 0.1, 2.7, 0.09, 0.23, base);
  }
  for (let i = -5; i <= 5; i++)
    block(i * 2.15, 8.949, 3, 0.022, 0.006, 6, ash);
  for (const v of [1.5, 3, 4.5])
    block(0, 8.949, v, 25.8, 0.006, 0.022, ash);
  for (const u of [-8.18, -4.48, 0, 4.48, 8.18])
    for (const v of [2.25, 3.75]) {
      block(u, 8.927, v, 0.38, 0.04, 0.38, "#827e74", metal);
      block(u, 8.903, v, 0.31, 0.012, 0.31, "#fff6dd", light);
    }
  for (const u of [-4.48, 0, 4.48]) {
    for (const side of [-1, 1])
      block(u + 1.23 * side, 4.51, -0.1, 0.12, 5.79, 0.21, "#6b5a48", metal);
    block(u, 5.36, -0.1, 2.47, 0.16, 0.25, "#706150", metal);
    block(u, 6.56, -0.15, 2.32, 2.15, 0.11, "#989c91", glazing);
    for (let j = -2; j <= 2; j++)
      block(u + j * 0.43, 6.52, -0.07, 0.032, 2.05, 0.045, "#6a6557", metal);
    for (const side of [-1, 1]) {
      // open door leaves run along the jamb, preserving a clear path
      block(
        u + side * 1.17,
        3.38,
        -0.72,
        0.087,
        3.48,
        1.16,
        "#727671",
        glazing,
      );
      for (const y of [1.78, 3.02, 5.06])
        block(u + side * 1.17, y, -0.72, 0.12, 0.093, 1.18, "#665a49", metal);
    }
  }
  const red = paint(896, 196, (g, w, h) => {
    g.fillStyle = "#bf2027";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#f4cb77";
    g.font = "bold 145px KaiTi,STKaiti,serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.shadowColor = "#461715";
    g.shadowOffsetX = 3;
    g.shadowOffsetY = 5;
    g.shadowBlur = 3;
    g.fillText("为人民服务", w * 0.47, h * 0.51, w * 0.88);
    g.font = "34px KaiTi,serif";
    g.fillText("毛泽东", w * 0.94, h * 0.77);
  });
  // The lintel reaches v=6.155. Keep the entire plaque in front of it.
  block(0, 8.82, 6.24, 9.04, 2.02, 0.14, "#652021", metal);
  plane(0, 8.82, 6.315, 9, 1.98, new T.MeshLambertMaterial({ map: red }));
  block(0, foyerHeight / 2, 3.14, 25.35, foyerHeight, 6.72, base);
  for (const [i, step] of mainFrontSteps.entries()) {
    block(
      0,
      step.height / 2,
      6.48 + (i + 0.5) * 0.4,
      25.35,
      step.height,
      0.4,
      "#9f9b92",
    );
    block(0, step.height - 0.024, 6.69 + i * 0.4, 25.35, 0.048, 0.42, "#d0cec5");
  }
  for (const side of [-1, 1]) {
    const u = side * 12.9;
    for (let j = 0; j < 9; j++)
      block(
        u,
        (2.7 - j * 0.15) / 2,
        6.25 + j * 0.45,
        0.47,
        2.7 - j * 0.15,
        0.47,
        base,
      );
    for (let k = 0; k < 4; k++) {
      block(u, 2.65 - k * 0.32, 6.03 + k * 1.22, 0.33, 0.83, 0.34, "#cfc8bc");
      block(u, 3.15 - k * 0.32, 6.03 + k * 1.22, 0.52, 0.18, 0.55, trim);
    }
    block(u, 2.65, 7.95, 0.26, 0.19, 4.05, cream, 0.245);
  }
  // Ground-floor lobby: limestone gallery, bronze lift surrounds, terrazzo and three coffered light bays.
  const floorMap = paint(512, 512, (g, w, h) => {
    g.drawImage(travertine.image, 0, 0, w, h);
    for (let k = 0; k < 4; k++) {
      g.fillStyle = "#b0a99d";
      g.fillRect(0, k * 128, w, 1.4);
      g.fillRect(k * 128, 0, 1.4, h);
    }
  });
  floorMap.wrapS = floorMap.wrapT = T.RepeatWrapping;
  floorMap.repeat.set(3.2, 2.7);
  plane(
    0,
    1.629,
    -7.1,
    17.25,
    14.87,
    new T.MeshBasicMaterial({ map: floorMap }),
    -Math.PI / 2,
  );
  for (const side of [-1, 1]) {
    block(side * 8.7, 5.29, -7.08, 0.34, 7.33, 14.33, "#f1eadf", interior);
    for (let j = 0; j < 8; j++)
      block(side * 8.515, 4.8, -j * 1.83, 0.016, 6.32, 0.015, "#bab4aa", light);
  }
  block(0, 8.98, -6.9, 17.3, 0.3, 14.7, "#d5d3cb", light);
  for (let j = 0; j < 3; j++)
    for (let i = -1; i <= 1; i++) {
      block(i * 5.3, 8.77, -2 - j * 4.13, 4.4, 0.11, 3.32, "#4f5152", light);
      block(i * 5.3, 8.695, -2 - j * 4.13, 3.93, 0.048, 2.87, "#f6f8f6", light);
    }
  block(0, 6.36, -11.1, 17.12, 1.49, 3.14, "#f6f0e4", interior);
  for (let i of [-1, 1]) {
    block(i * 2.8, 4.47, -11.1, 0.92, 5.7, 1.25, "#f7f1e5", interior);
    block(i * 2.8, 7.91, -11.1, 0.92, 1.64, 1.25, "#f7f1e5", interior);
  }
  block(0, 7.36, -13.83, 17.3, 2.97, 0.28, "#626462", light);
  for (const side of [-1, 1])
    block(side * 5.02, 3.8, -14.21, 7.26, 4.4, 0.27, "#c7c3b9", interior);
  block(0, 5.37, -14.21, 2.78, 1.26, 0.27, "#c7c3b9", interior);
  for (const side of [-1, 1]) {
    const u = side * 5.7;
    block(u, 3.04, -14, 1.8, 2.88, 0.15, "#827e77", metal);
    block(u, 3.04, -13.9, 0.05, 2.86, 0.025, "#4b4d4b", metal);
    block(u + side * 1.14, 2.87, -13.98, 0.19, 0.47, 0.07, "#7c7971", metal);
  }
  const inscription = paint(1024, 88, (g, w, h) => {
    g.fillStyle = "#47423c";
    g.font = "57px Georgia,serif";
    g.textBaseline = "middle";
    g.fillText("1952  BEIHANG UNIVERSITY", 12, h * 0.53);
  });
  plane(
    -4.7,
    6.1,
    -9.513,
    6.88,
    0.57,
    new T.MeshBasicMaterial({
      map: inscription,
      transparent: true,
      depthWrite: false,
    }),
  );
  artwork("./art/foyer-seal.png", (map) =>
    plane(
      0,
      1.644,
      -5.4,
      3.27,
      3.27,
      new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false }),
      -Math.PI / 2,
    ),
  );
  for (const [mat, items] of pieces) {
    const mesh = new T.InstancedMesh(cube, mat, items.length);
    items.forEach(([u, y, v, w, h, d, tint, rot], i) => {
      tr.position.set(u, y, v);
      tr.rotation.set(rot, 0, 0);
      tr.scale.set(w, h, d);
      tr.updateMatrix();
      mesh.setMatrixAt(i, tr.matrix);
      mesh.setColorAt(i, color.set(tint));
    });
    mesh.receiveShadow = true;
    mesh.castShadow = mat !== light && mat !== interior && mat !== clearPane;
    group.add(mesh);
  }
  return addForecourt(group);
}

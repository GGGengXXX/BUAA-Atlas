import * as T from "./vendor/three.module.min.js";
import { buildings } from "./geography.js";
import { northBridge } from "./podium.js";

// East and south are the ground-plane axes. A façade frame runs from a to b;
// normalSign chooses its visible side. Elevations and offsets are in metres.
function facade(a, b, normalSign) {
  const dx = b[0] - a[0];
  const dz = b[1] - a[1];
  const length = Math.hypot(dx, dz);
  const ux = dx / length;
  const uz = dz / length;
  const nx = -uz * normalSign;
  const nz = ux * normalSign;
  return {
    length,
    yaw: -Math.atan2(uz, ux),
    at(along, outward) {
      return [
        a[0] + ux * along + nx * outward,
        a[1] + uz * along + nz * outward,
      ];
    },
  };
}

const colors = {
  limestone: "#c9bda8",
  paleStone: "#dfd6c3",
  sill: "#c7bba6",
  mortar: "#978b79",
  eave: "#665540",
  bracket: "#b99b57",
  trim: "#e2d8bf",
  plinth: "#a79f93",
  glass: "#364d59",
  skyGlass: "#577a8e",
  blueGlass: "#64859a",
  frame: "#505a5b",
  libraryStone: "#c9cccb",
  libraryFrame: "#aab5b6",
  libDark: "#404e50",
  pinkStone: "#c8b4a9",
  steel: "#899292",
  darkMetal: "#546063",
};

// Batch per landmark for frustum culling, with a second material for glass.
function batch() {
  const solid = [],
    panes = [];
  function put(
    f,
    u,
    h,
    depth,
    width,
    height,
    thickness,
    color,
    isGlass = false,
  ) {
    const [x, z] = f.at(u, depth);
    (isGlass ? panes : solid).push([
      x,
      h,
      z,
      width,
      height,
      thickness,
      f.yaw,
      color,
    ]);
  }
  function band(f, h, depth, height, thickness, color, extra = 0) {
    put(f, f.length / 2, h, depth, f.length + extra, height, thickness, color);
  }
  return { solid, panes, put, band };
}

function layeredEave(batch, f, h, bracketPitch = 0.86) {
  // The restored roof has a deep shaded soffit, pale coping and repeated ochre
  // brackets. The profile is shallow enough to follow each measured façade turn.
  batch.band(f, h - 0.48, 0.28, 0.3, 0.7, colors.sill);
  batch.band(f, h - 0.21, 0.51, 0.2, 1.06, colors.trim);
  batch.band(f, h + 0.04, 0.62, 0.3, 1.21, colors.eave);
  batch.band(f, h + 0.27, 0.78, 0.16, 1.54, colors.trim, 0.24);
  const count = Math.floor(f.length / bracketPitch);
  for (let i = 0; i < count; i++) {
    batch.put(
      f,
      ((i + 0.5) * f.length) / count,
      h - 0.02,
      1.12,
      0.28,
      0.28,
      0.3,
      colors.bracket,
    );
  }
}

function stoneWindows(batch, f, bottom, top, floors, bays, options = {}) {
  const width = f.length / bays;
  const rise = (top - bottom) / floors;
  const opening = width * 0.62;
  const windowH = rise * 0.64;
  // Each pane sits inside a shallow reveal. Individual spandrels and pilasters
  // leave the glass behind the actual face; there is no second box around the building.
  for (let level = 0; level < floors; level++) {
    const y = bottom + rise * (level + 0.5);
    const tone = options.base && level === 0 ? colors.plinth : colors.limestone;
    for (let i = 0; i < bays; i++) {
      const u = (i + 0.5) * width;
      const upper = options.topBand || level === floors - 1;
      const glass = (i + level) % 4 === 0 ? colors.skyGlass : colors.glass;
      batch.put(f, u, y, 0.11, width + 0.012, rise + 0.012, 0.16, tone);
      batch.put(
        f,
        u,
        y + 0.07,
        0.24,
        opening + 0.2,
        windowH + 0.16,
        0.13,
        colors.mortar,
      );
      batch.put(f, u, y + 0.07, 0.33, opening, windowH, 0.12, glass, true);
      batch.put(
        f,
        u,
        y + windowH * 0.32,
        0.41,
        opening,
        0.11,
        0.08,
        colors.frame,
      );
      batch.put(
        f,
        u,
        y - windowH * 0.08,
        0.41,
        0.09,
        windowH * 0.8,
        0.08,
        colors.frame,
      );
      batch.put(
        f,
        u,
        y - windowH / 2,
        0.42,
        opening + 0.26,
        0.12,
        0.39,
        colors.sill,
      );
      if (!options.topBand && level !== 0 && !upper) {
        batch.put(
          f,
          u,
          y - rise * 0.41,
          0.21,
          opening * 0.8,
          0.12,
          0.16,
          colors.paleStone,
        );
      }
    }
  }
  for (let i = 0; i <= bays; i++) {
    batch.put(
      f,
      i * width,
      (bottom + top) / 2,
      0.34,
      Math.min(0.76, width * 0.19),
      top - bottom,
      0.52,
      colors.paleStone,
    );
  }
}

function mainBuilding(batch) {
  const core = buildings.find((b) => b.id === "265004775");
  const frontage = [
    [[896.5, 222.1], [897.4, 245.7], 5],
    [[899.2, 245.7], [899.6, 256.4], 3],
    [[905.7, 256.1], [906.7, 281.7], 6],
    [[900.7, 282.0], [901.2, 292.9], 3],
    [[899.0, 293.0], [899.9, 316.7], 5],
  ];
  for (const [a, b, bays] of frontage) {
    const front = facade(a, b, -1);
    const abovePorch = a[0] === 905.7;
    stoneWindows(
      batch,
      front,
      abovePorch ? 6.52 : 0.65,
      21.55,
      abovePorch ? 4 : 5,
      bays,
      { base: !abovePorch },
    );
    batch.band(front, 4.25, 0.35, 0.25, 0.6, colors.sill);
    layeredEave(batch, front, core.height);
  }
  // Return the eaves around the two historic wings, retaining the irregular OSM outline.
  for (const b of buildings.filter((b) =>
    ["265004778", "265004779"].includes(b.id),
  )) {
    const ring = b.points;
    let area = 0;
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i],
        c = ring[(i + 1) % ring.length];
      area += a[0] * c[1] - c[0] * a[1];
    }
    const outward = area > 0 ? -1 : 1;
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i],
        c = ring[(i + 1) % ring.length];
      const f = facade(a, c, outward);
      if (f.length < 3.5) continue;
      layeredEave(batch, f, b.height, 1.05);
      if (f.length > 16) {
        // Shallow masonry courses articulate the base and the transition to the top floor.
        batch.band(f, 4.3, 0.16, 0.3, 0.42, colors.sill);
        batch.band(f, 17.8, 0.2, 0.26, 0.52, colors.paleStone);
        const count = Math.round(f.length / 4.45);
        for (let j = 0; j <= count; j++)
          batch.put(
            f,
            (j * f.length) / count,
            11.1,
            0.11,
            0.47,
            12.9,
            0.29,
            colors.limestone,
          );
      }
    }
  }

  // The existing raised central range is rotated +0.038 about Y; match its actual front edge.
  const c = Math.cos(0.038),
    s = Math.sin(0.038);
  function crownVertex(z) {
    return [891 + 12 * c + z * s, 269.8 - 12 * s + z * c];
  }
  const crown = facade(crownVertex(-22.5), crownVertex(22.5), -1);
  stoneWindows(batch, crown, 22.08, 25.18, 1, 11, { topBand: true });
  layeredEave(batch, crown, 25.31, 0.67);
  batch.band(crown, 22.06, 0.34, 0.28, 0.79, colors.paleStone);

  // Original portal slab, columns and broad stair body are already in model.js.
  const porch = facade([910.57, 256.1], [911.58, 282.59], -1);
  layeredEave(batch, porch, 6.61, 0.53);
  for (const z of [258.2, 263.8, 269.4, 275.0, 280.6]) {
    const f = facade([909.6, z - 0.5], [909.64, z + 0.5], -1);
    batch.put(f, 0.5, 5.5, 0.18, 1.54, 0.42, 1.47, colors.sill);
    batch.put(f, 0.5, 1.57, 0.18, 1.48, 0.34, 1.42, colors.sill);
  }
  // Glazed entrance doors with dark bronze frames under the stone portico.
  const door = facade([905.96, 259.35], [906.73, 279.25], -1);
  for (const u of [4.72, 9.95, 15.18]) {
    batch.put(door, u, 3.3, 0.3, 3.19, 4.48, 0.25, "#685a4d");
    batch.put(door, u, 3.27, 0.46, 2.82, 4.03, 0.12, colors.glass, true);
    batch.put(door, u, 4.24, 0.56, 2.85, 0.14, 0.12, "#74675b");
    batch.put(door, u, 2.74, 0.56, 0.11, 2.95, 0.12, "#74675b");
  }
  // The portico steps have solid stone cheek walls and short balustrades.
  for (const side of [-1, 1]) {
    const z = 269.4 + side * 14.55;
    const stair = facade([908.4, z], [914.8, z - 0.25], 1);
    batch.put(stair, 3.18, 1.18, 0, 6.4, 1.78, 0.52, colors.plinth);
    batch.put(stair, 3.18, 2.14, 0, 6.42, 0.17, 0.7, colors.paleStone);
    for (let i = 0; i < 4; i++) {
      batch.put(stair, 0.35 + i * 1.79, 2.49, 0, 0.49, 0.67, 0.5, colors.sill);
      batch.put(
        stair,
        0.35 + i * 1.79,
        2.86,
        0,
        0.61,
        0.13,
        0.61,
        colors.paleStone,
      );
    }
    batch.put(stair, 3.03, 2.62, 0, 5.4, 0.18, 0.25, colors.paleStone);
  }
  return porch;
}

function library(batch) {
  const front = facade([637.7, 333.6], [731.5, 331.0], 1);
  const center = 43.9;
  // The stone drums and entrance canopy already exist. The glass between them
  // is divided into a tall gridded upper screen and a darker glazed ground floor.
  batch.put(front, center, 9.0, 0.21, 26.7, 16.2, 0.22, colors.libDark);
  const w = 25.5,
    cols = 8,
    rows = 5;
  const paneW = w / cols,
    low = 6.38,
    high = 16.52,
    paneH = (high - low) / rows;
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const u = center - w / 2 + (col + 0.5) * paneW;
      const tint = row > 2 ? ["#79898d", "#8d9a9d"] : ["#54747c", "#607b80"];
      batch.put(
        front,
        u,
        low + (row + 0.5) * paneH,
        0.38,
        paneW - 0.11,
        paneH - 0.12,
        0.12,
        tint[(row + col) % 2],
        true,
      );
    }
  }
  for (const y of [6.35, 12.88, 16.58])
    batch.put(front, center, y, 0.5, w + 0.38, 0.23, 0.35, colors.libraryStone);
  for (const u of [-w / 2, w / 2])
    batch.put(
      front,
      center + u,
      11.45,
      0.5,
      0.53,
      10.65,
      0.44,
      colors.libraryStone,
    );
  for (let j = -2; j <= 2; j++) {
    batch.put(
      front,
      center + j * 3.82,
      3.04,
      0.57,
      3.65,
      5.6,
      0.25,
      colors.glass,
      true,
    );
    batch.put(
      front,
      center + j * 3.82,
      3.94,
      0.81,
      3.69,
      0.14,
      0.17,
      colors.libraryFrame,
    );
    batch.put(
      front,
      center + j * 3.82,
      2.12,
      0.81,
      0.14,
      3.45,
      0.17,
      colors.libraryFrame,
    );
  }
  batch.put(front, center, 6.55, 3.22, 29.1, 0.16, 5.72, colors.libraryStone);
  batch.put(front, center, 5.73, 5.1, 28.3, 0.17, 0.21, colors.libDark);

  // Glazed upper ribbons and lighter balcony fascias across the two modern wings.
  for (const [start, end] of [
    [1.0, 16.1],
    [73.6, 92.6],
  ]) {
    const width = end - start,
      mid = (end + start) / 2;
    for (const y of [8.25, 12.65, 16.9]) {
      batch.put(front, mid, y, 0.24, width, 2.54, 0.18, "#52686d", true);
      batch.put(
        front,
        mid,
        y - 1.65,
        0.43,
        width + 0.2,
        0.58,
        0.57,
        colors.libraryStone,
      );
      const count = Math.round(width / 2.7);
      for (let j = 0; j <= count; j++)
        batch.put(
          front,
          start + (j * width) / count,
          y,
          0.42,
          0.12,
          2.58,
          0.19,
          colors.libraryFrame,
        );
    }
  }
  // A narrow band of clerestory glazing under the highest central parapet.
  batch.put(front, center, 20.34, 0.23, 54, 1.65, 0.2, "#8c9c9f", true);
  batch.put(front, center, 19.38, 0.37, 54.8, 0.26, 0.54, colors.libraryStone);
  batch.put(front, center, 21.28, 0.37, 54.8, 0.26, 0.54, colors.libraryStone);
  for (let j = 0; j <= 18; j++)
    batch.put(
      front,
      center - 27 + j * 3,
      20.34,
      0.39,
      0.13,
      1.83,
      0.23,
      colors.libraryStone,
    );
}

function skybridge(batch) {
  const p = northBridge.points;
  // From the road as well as from the interior court the top floor reads as a
  // series of paired windows, the floor below as one nearly continuous glass band.
  for (const [a, b, side] of [
    [p[0], p[1], -1],
    [p[3], p[2], 1],
  ]) {
    const f = facade(a, b, side),
      n = 24,
      w = f.length / n;
    batch.band(f, 44.14, 0.16, 7.62, 0.22, colors.pinkStone);
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) * w;
      batch.put(
        f,
        u,
        45.84,
        0.32,
        w * 0.75,
        2.28,
        0.2,
        i % 3 === 0 ? "#708189" : "#677b83",
        true,
      );
      batch.put(f, u, 45.84, 0.47, 0.1, 2.3, 0.12, colors.darkMetal);
      batch.put(
        f,
        u,
        42.34,
        0.34,
        w - 0.1,
        2.74,
        0.2,
        i % 4 === 0 ? "#647982" : "#586d78",
        true,
      );
      batch.put(f, u, 42.34, 0.49, 0.085, 2.76, 0.12, colors.steel);
    }
    batch.band(f, 40.54, 0.45, 0.45, 0.58, "#96908b");
    batch.band(f, 43.88, 0.41, 0.22, 0.53, "#acaaa4");
    batch.band(f, 47.82, 0.38, 0.29, 0.55, colors.pinkStone);
  }
  // Three narrow soffit profiles follow the actual span above the open passage.
  const gSide = facade(p[0], p[3], -1),
    aSide = facade(p[1], p[2], -1);
  for (const t of [0.16, 0.51, 0.86]) {
    const f = facade(
      gSide.at(t * gSide.length, 0),
      aSide.at(t * aSide.length, 0),
      1,
    );
    batch.band(f, 40.005, 0, 0.18, 0.4, colors.darkMetal);
  }
}

function plaque(scene, frame) {
  const canvas = document.createElement("canvas");
  canvas.width = 768;
  canvas.height = 160;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#a32e25";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#f2d28c";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = 'bold 109px "KaiTi","STKaiti","FangSong","Microsoft YaHei",serif';
  ctx.fillText("为人民服务", 384, 83, 699);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  const mesh = new T.Mesh(
    new T.PlaneGeometry(8.8, 1.67),
    new T.MeshBasicMaterial({ map }),
  );
  const [x, z] = frame.at(frame.length / 2, 0.83);
  mesh.position.set(x, 5.72, z);
  // PlaneGeometry faces +Z. Its right axis must read south-to-north from the east.
  mesh.rotation.y = Math.PI / 2 + 0.038;
  scene.add(mesh);
}

export function addLandmarkDetails(scene) {
  const box = new T.BoxGeometry(1, 1, 1);
  const solid = new T.MeshLambertMaterial({ color: 0xffffff });
  const glass = new T.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.36,
    metalness: 0.15,
  });
  const matrix = new T.Object3D(),
    color = new T.Color();
  for (const [name, detail] of [
    ["历史主楼群", mainBuilding],
    ["图书馆南立面", library],
    ["新主楼高位连桥", skybridge],
  ]) {
    const data = batch();
    const signFrame = detail(data);
    for (const [instances, material] of [
      [data.solid, solid],
      [data.panes, glass],
    ]) {
      if (!instances.length) continue;
      const mesh = new T.InstancedMesh(box, material, instances.length);
      mesh.name = name;
      instances.forEach(([x, y, z, w, h, d, yaw, paint], i) => {
        matrix.position.set(x, y, z);
        matrix.rotation.set(0, yaw, 0);
        matrix.scale.set(w, h, d);
        matrix.updateMatrix();
        mesh.setMatrixAt(i, matrix.matrix);
        mesh.setColorAt(i, color.set(paint));
      });
      mesh.computeBoundingSphere();
      mesh.castShadow = material === solid;
      mesh.receiveShadow = true;
      scene.add(mesh);
    }
    if (signFrame) plaque(scene, signFrame);
  }
}

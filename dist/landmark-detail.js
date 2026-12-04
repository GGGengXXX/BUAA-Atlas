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

function mainWings(batch) {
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
    batch.band(f, 42.6, 0.16, 10.65, 0.22, colors.pinkStone);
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
    batch.band(f, northBridge.baseHeight + 0.54, 0.45, 0.45, 0.58, "#96908b");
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
    batch.band(
      f,
      northBridge.baseHeight + 0.005,
      0,
      0.18,
      0.4,
      colors.darkMetal,
    );
  }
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
    ["主南与主北", mainWings],
    ["新主楼高位连桥", skybridge],
  ]) {
    const data = batch();
    detail(data);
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
  }
}

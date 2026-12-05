import { campusWalkingRoads as roads } from "./main-passages.js";
import * as T from "./vendor/three.module.min.js";
import { isWalkable } from "./walk-network.js";

// Street furniture along mapped footways and around building entrances.
export function addStreetLife(scene, treePoints) {
  const steel = "#717e7e",
    dark = "#3e4946",
    timber = "#997456";
  const buffers = new Map(),
    dummy = new T.Object3D(),
    up = new T.Vector3(0, 1, 0);
  const block = new T.BoxGeometry(),
    pole = new T.CylinderGeometry(1, 1, 1, 8),
    ball = new T.SphereGeometry(1, 10, 7);
  function emit(geo, pos, size, quat, color) {
    if (!buffers.has(geo)) buffers.set(geo, []);
    dummy.position.copy(pos);
    dummy.scale.set(...size);
    dummy.quaternion.copy(quat);
    dummy.updateMatrix();
    buffers.get(geo).push([dummy.matrix.clone(), color]);
  }
  function frame(x, z, angle = 0) {
    const c = Math.cos(angle),
      s = Math.sin(angle),
      q = new T.Quaternion().setFromAxisAngle(up, angle);
    const point = ([u, y, v]) =>
      new T.Vector3(x + u * c + v * s, y, z - u * s + v * c);
    return {
      box(u, y, v, w, h, d, color) {
        emit(block, point([u, y, v]), [w, h, d], q, color);
      },
      oval(u, y, v, w, h, d, color) {
        emit(ball, point([u, y, v]), [w, h, d], q, color);
      },
      rod(a, b, r, col) {
        const pa = point(a),
          pb = point(b),
          dir = pb.clone().sub(pa);
        emit(
          pole,
          pa.clone().lerp(pb, 0.5),
          [r, dir.length(), r],
          new T.Quaternion().setFromUnitVectors(up, dir.normalize()),
          col,
        );
      },
    };
  }
  function bench(g, u = 0, v = 0) {
    for (const s of [-1, 1]) {
      g.box(u + s * 0.7, 0.17, v, 0.2, 0.34, 0.46, "#a1a296");
      g.rod(
        [u + s * 0.7, 0.25, v + 0.14],
        [u + s * 0.7, 0.88, v + 0.25],
        0.035,
        dark,
      );
    }
    for (let j = 0; j < 4; j++)
      g.box(u, 0.42, v - 0.18 + j * 0.12, 1.95, 0.075, 0.095, timber);
    for (const y of [0.64, 0.82])
      g.box(u, y, v + 0.24, 1.95, 0.135, 0.065, timber);
  }
  function bin(g, u, v) {
    g.box(u, 0.52, v, 0.78, 1.02, 0.4, "#70827a");
    g.box(u, 0.97, v, 0.88, 0.1, 0.47, dark);
    for (const s of [-1, 1]) {
      g.box(u + s * 0.18, 0.79, v + 0.21, 0.28, 0.16, 0.025, "#34433f");
      g.box(
        u + s * 0.18,
        0.55,
        v + 0.212,
        0.15,
        0.1,
        0.025,
        s === 1 ? "#8da6ae" : "#9ba980",
      );
    }
  }
  function parking(x, z, n, angle) {
    const g = frame(x, z, angle),
      len = n * 0.8 + 1.2;
    g.box(0, 0.009, 0, len, 0.018, 2.65, "#a9ac9f");
    for (const v of [-1.2, 1.2])
      g.box(0, 0.022, v, len, 0.014, 0.065, "#dbd8bf");
    for (const u of [-len / 2 + 0.035, len / 2 - 0.035])
      g.box(u, 0.023, 0, 0.065, 0.015, 2.42, "#dbd8bf");
    for (let j = 0; j < n; j++) {
      const u = (j - (n - 1) / 2) * 0.8;
      g.rod([u - 0.15, 0.03, -0.44], [u - 0.15, 0.53, -0.44], 0.023, steel);
      g.rod([u + 0.15, 0.03, -0.44], [u + 0.15, 0.53, -0.44], 0.023, steel);
      g.rod([u - 0.15, 0.53, -0.44], [u + 0.15, 0.53, -0.44], 0.023, steel);
    }
  }
  for (const args of [
    [433, 203.8, 12, 0.028],
    [482, 202.5, 10, 0.028],
    [420, 137, 8, 0.02],
    [323, 165, 9, 0.025],
    [537, 429, 8, 0.03],
    [366.6, 468, 12, 1.6],
    [919, 180, 9, 0.035],
    [976, 177, 8, 0.035],
    [704, 343, 8, 0.025],
    [819, 551.5, 8, 0.04],
    [915, 549, 9, 0.03],
    [779, 553, 7, 0.04],
    [808, 696, 6, 1.6],
    [585, 449, 6, 0.04],
  ])
    parking(...args);
  // Ground-level cues around entrances, including resting and waiting space.
  for (const [x, z, angle] of [
    [442, 211, 0],
    [457, 211, 0],
    [334, 164, 0],
    [365, 460, 1.6],
    [913, 181, 0.035],
    [971, 178, 0.035],
    [793, 546, 0.04],
    [828, 551, 0.04],
    [871, 551, 0.04],
    [942, 551, 0.04],
    [805, 695, 1.61],
    [495, 706, 1.61],
    [705, 352, 0.02],
    [932, 258, 1.56],
    [948, 279, -1.56],
    [982, 252, 1.56],
    [577, 448, 0.04],
  ]) {
    const g = frame(x, z, angle);
    bench(g);
    bin(g, 1.75, -0.1);
  }
  // Planting beds flank the doors, leaving the centreline and access paths free.
  function hedge(g, u, v, l, w) {
    g.box(u, 0.095, v, l + 0.32, 0.19, w + 0.32, "#a6a79b");
    g.box(u, 0.193, v, l, 0.21, w, "#645e4c");
    for (let n = 0; n < Math.ceil(l / 0.85); n++) {
      const t = ((n + 0.5) * l) / Math.ceil(l / 0.85) - l / 2;
      g.oval(
        u + t,
        0.54 + 0.06 * Math.sin(n * 8),
        v,
        0.75,
        0.42 + 0.05 * Math.cos(n * 3.8),
        w * 0.53,
        ["#788750", "#697d51", "#85905c", "#637949"][n % 4],
      );
    }
  }
  for (const [x, z, l, w, r] of [
    [427, 215, 13, 1.8, 0.03],
    [473, 214, 15, 1.8, 0.03],
    [930, 181.8, 9, 1.65, 0.037],
    [955, 180.6, 8, 1.65, 0.037],
    [773, 544, 8, 1.4, 0.044],
    [809, 544, 7, 1.4, 0.044],
    [831, 548, 9, 1.25, 0.01],
    [867, 548, 9, 1.25, 0.01],
    [911, 548, 9, 1.25, 0.01],
    [952, 549, 8, 1.25, 0.01],
    [322, 163.5, 9, 1.2, 0.026],
    [357, 163.5, 8, 1.2, 0.026],
  ])
    hedge(frame(x, z, r), 0, 0, l, w);
  // Alternate lamps by chainage on the named campus streets. Do not put a column in a junction.
  for (const road of roads.filter((r) => r.kind === "street" && r.name)) {
    let progress = 0,
      next = 18;
    for (let i = 1; i < road.points.length; i++) {
      const a = road.points[i - 1],
        b = road.points[i],
        dx = b[0] - a[0],
        dz = b[1] - a[1],
        l = Math.hypot(dx, dz);
      if (!l) continue;
      while (next < progress + l) {
        const t = (next - progress) / l,
          side = Math.floor(next / 29) % 2 ? 1 : -1,
          off = road.width / 2 + 0.72;
        const x = a[0] + dx * t - (dz / l) * off * side,
          z = a[1] + dz * t + (dx / l) * off * side;
        next += 29;
        if (!isWalkable([x, z]) || (x > 913 && z > 244 && z < 287)) continue;
        const g = frame(x, z, Math.atan2(dz * side, dx * side));
        g.box(0, 0.13, 0, 0.43, 0.26, 0.43, steel);
        g.rod([0, 0.22, 0], [0, 5.8, 0], 0.068, "#88938f");
        g.rod([0, 5.56, 0], [0, 5.9, 0.9], 0.037, steel);
        g.oval(0, 5.87, 0.95, 0.16, 0.081, 0.42, "#778686");
        g.oval(0, 5.815, 0.96, 0.138, 0.046, 0.35, "#e1dfc9");
      }
      progress += l;
    }
  }
  // Small grates at street trees. Specimens in parks and on lawns retain an unpaved base.
  for (const [x, z] of treePoints) {
    let onPaving = false;
    for (const r of roads.filter((r) => r.kind === "street")) {
      for (let i = 1; i < r.points.length && !onPaving; i++) {
        const a = r.points[i - 1],
          b = r.points[i],
          dx = b[0] - a[0],
          dz = b[1] - a[1],
          l = dx * dx + dz * dz;
        if (!l) continue;
        const f = Math.max(
            0,
            Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / l),
          ),
          d = Math.hypot(x - a[0] - f * dx, z - a[1] - f * dz);
        onPaving = d > r.width / 2 && d < r.width / 2 + 2.2;
      }
      if (onPaving) break;
    }
    if (onPaving) {
      const g = frame(x, z);
      g.box(0, 0.015, 0, 1.55, 0.055, 1.55, "#9fa298");
      g.box(0, 0.046, 0, 1.35, 0.031, 1.35, "#615f4d");
      for (const s of [-1, 1])
        for (let j = 0; j < 5; j++)
          g.box(s * 0.48, 0.069, (j - 2) * 0.2, 0.3, 0.025, 0.08, "#8b8f81");
    }
  }
  for (const [geo, items] of buffers) {
    const mesh = new T.InstancedMesh(
        geo,
        new T.MeshLambertMaterial(),
        items.length,
      ),
      color = new T.Color();
    items.forEach(([m, c], i) => {
      mesh.setMatrixAt(i, m);
      mesh.setColorAt(i, color.set(c));
    });
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    scene.add(mesh);
  }
}

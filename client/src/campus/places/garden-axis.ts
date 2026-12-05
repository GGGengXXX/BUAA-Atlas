import * as T from "three";
import { center, huts, posts, polar, seats } from "./garden-axis-plan.ts";

// 对照 HiBUAA 公开漫游画面独立绘制。铺地分格、树高、亭式和尺度均为示意。
export function addGardenAxis(base: T.Group, trees: T.Group) {
  const [cx, cz] = center,
    pi = Math.PI;
  let seed = 53;
  const rand = () =>
    (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  const cube = new T.BoxGeometry(),
    round = new T.CylinderGeometry(1, 1, 1, 16),
    cone = new T.ConeGeometry(1, 1, 8),
    stone = new T.DodecahedronGeometry(1);
  const batches = new Map<T.BufferGeometry, [T.Matrix4, number][]>();
  const mat = new T.MeshLambertMaterial();
  function part(
    g: T.BufferGeometry,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c: number,
    yaw = 0,
    roll = 0,
  ) {
    if (!batches.has(g)) batches.set(g, []);
    const m = new T.Matrix4()
      .makeRotationFromEuler(new T.Euler(0, yaw, roll, "YXZ"))
      .scale(new T.Vector3(w, h, d))
      .setPosition(x, y, z);
    batches.get(g)!.push([m, c]);
  }
  function flush(parent: T.Group) {
    for (const [geo, items] of batches) {
      const mesh = new T.InstancedMesh(geo, mat, items.length);
      items.forEach(([m, c], i) => {
        mesh.setMatrixAt(i, m);
        mesh.setColorAt(i, new T.Color(c));
      });
      parent.add(mesh);
    }
    batches.clear();
  }
  const pale = 0xd6cebc,
    wood = 0x885036,
    slate = 0x495962;
  const verts: number[] = [],
    colors: number[] = [];
  function face(c: number, ...pts: number[][]) {
    const col = new T.Color(c);
    for (const p of pts) {
      verts.push(...p);
      colors.push(col.r, col.g, col.b);
    }
  }
  function band(
    a: number,
    b: number,
    r: number,
    R: number,
    y: number,
    c: number,
  ) {
    const p = (t: number, d: number) => {
      const [x, z] = polar(d, t);
      return [x, y, z];
    };
    face(c, p(a, r), p(b, R), p(a, R), p(a, r), p(b, r), p(b, R));
  }
  // 主路随原测绘折线走向，石边框内交替铺红砖和灰石。
  const axis = [
    [449.1, 216],
    [449.9, 250],
    [451.5, 282],
    [452.7, 306.5],
    [454.4, 341],
    [455.3, 366],
  ];
  for (let i = 1; i < axis.length; i++) {
    if (i === 3) continue;
    const [a, b] = axis[i - 1],
      [x, z] = axis[i],
      len = Math.hypot(x - a, z - b),
      t = Math.atan2(x - a, z - b),
      n = Math.round(len / 5);
    part(
      cube,
      (a + x) / 2,
      0.055,
      (b + z) / 2,
      4.5,
      0.016,
      len + 0.04,
      pale,
      t,
    );
    for (let j = 0; j < n; j++)
      for (let k = 0; k < 10; k++) {
        const u = (j + (k + 0.5) / 10) / n;
        part(
          cube,
          a + (x - a) * u,
          0.066,
          b + (z - b) * u,
          3.78,
          0.01,
          len / n / 10 - 0.017,
          k < 3 ? 0x939591 : [0xb37a63, 0xb88068, 0xb9816a][k % 3],
          t,
        );
      }
  }
  for (let i = 0; i < 120; i++) {
    const a = (i * pi) / 60,
      b = ((i + 1) * pi) / 60;
    band(a, b, 0, 5.4, 0.087, 0x857658);
    band(a, b, 5.4, 12.36, 0.081, pale);
    band(a + 0.001, b - 0.001, 9.42, 12.16, 0.083, i % 2 ? 0xc6c4b9 : 0xcfcabe);
    band(
      a + (i % 5 === 0 ? 0.009 : 0),
      b,
      6.14,
      9.09,
      0.085,
      [0xb17c64, 0xa97460, 0xb78268][Math.floor(i / 5) % 3],
    );
    const [x, z] = polar(5.22, a);
    part(
      stone,
      x,
      0.21,
      z,
      0.19 + rand() * 0.14,
      0.18 + rand() * 0.22,
      0.29,
      i % 3 ? 0xb8ae98 : 0x999487,
      a,
    );
  }
  for (const [i, t] of seats.entries()) {
    const [x, z] = polar(11, t);
    part(cube, x, 0.51, z, 2.1, 0.13, 0.52, 0xc1b9a6, t);
    for (const s of [-1, 1])
      part(
        cube,
        x + s * 0.72 * Math.cos(t),
        0.27,
        z - s * 0.72 * Math.sin(t),
        0.16,
        0.39,
        0.4,
        0xa29e92,
        t,
      );
    if (i % 2) continue;
    const [u, v] = polar(11, t + 0.15);
    part(round, u, 1.87, v, 0.052, 3.59, 0.052, slate);
    part(round, u, 3.64, v, 0.26, 0.095, 0.26, 0xffedbf);
    part(cone, u, 3.77, v, 0.39, 0.19, 0.39, slate);
  }
  for (const [x, z] of huts) {
    part(cube, x, 0.074, z, 6.4, 0.014, 6.4, 0xcac4b4);
    part(cube, x, 0.084, z, 4.68, 0.01, 4.68, 0xaca696);
    for (const [u, v] of posts) {
      part(round, x + u, 0.27, z + v, 0.21, 0.39, 0.21, 0x898780);
      part(round, x + u, 1.72, z + v, 0.145, 2.62, 0.145, wood);
    }
    for (let i = 0; i < 4; i++) {
      const t = (i * pi) / 2,
        s = Math.sin(t),
        c = Math.cos(t);
      part(cube, x + 1.94 * s, 2.94, z + 1.94 * c, 4.8, 0.25, 0.22, wood, t);
      part(
        cube,
        x + 2.53 * s,
        3.12,
        z + 2.53 * c,
        5.2,
        0.14,
        0.17,
        0x633b2a,
        t,
      );
      for (let k = -5; k <= 5; k++)
        part(
          cube,
          x + s * 2.26 + k * 0.44 * c,
          3.05,
          z + c * 2.26 - k * 0.44 * s,
          0.095,
          0.1,
          1.04,
          wood,
          t,
        );
      // 四坡攒尖顶，檐角轻抬，沿坡分段布瓦。
      const p = (u: number, v: number) => [
        x + 2.81 * v * (s + u * c),
        4.98 - 2.8 * v + v * v + 0.18 * u * u * v * v,
        z + 2.81 * v * (c - u * s),
      ];
      for (let j = 0; j < 24; j++)
        for (let k = 0; k < 10; k++) {
          const u = j / 12 - 1,
            U = (j + 1) / 12 - 1,
            v = k / 10,
            V = (k + 1) / 10;
          face(
            j % 3 ? slate : 0x556670,
            p(u, v),
            p(u, V),
            p(U, V),
            p(u, v),
            p(U, V),
            p(U, v),
          );
          if (k === 9) {
            const a = p(u, 1),
              b = p(U, 1);
            face(
              0x33424b,
              a,
              b,
              [a[0], a[1] - 0.12, a[2]],
              b,
              [b[0], b[1] - 0.12, b[2]],
              [a[0], a[1] - 0.12, a[2]],
            );
          }
        }
    }
    part(stone, x, 5.06, z, 0.17, 0.24, 0.17, slate);
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(verts, 3));
  geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  base.add(
    new T.Mesh(
      geo,
      new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }),
    ),
  );
  // 用同一批渐隐阴影给树池、亭檐和石凳增加接地感。
  const shadowPos: number[] = [],
    shade: number[] = [];
  function shadow(
    x: number,
    z: number,
    w: number,
    d: number,
    opacity: number,
    t = 0,
  ) {
    for (let j = 0; j < 32; j++) {
      shadowPos.push(x, 0.094, z);
      shade.push(0.06, 0.07, 0.05, opacity);
      for (const k of [j, j + 1]) {
        const u = w * Math.cos((k * pi) / 16),
          v = d * Math.sin((k * pi) / 16);
        shadowPos.push(
          x + u * Math.cos(t) + v * Math.sin(t),
          0.094,
          z - u * Math.sin(t) + v * Math.cos(t),
        );
        shade.push(0.06, 0.07, 0.05, 0);
      }
    }
  }
  shadow(cx, cz, 6.1, 6.1, 0.45);
  for (const t of seats) shadow(...polar(11, t), 1.58, 0.72, 0.42, t);
  for (const [x, z] of huts) {
    shadow(x, z, 4.1, 4.1, 0.36);
    for (const [u, v] of posts) shadow(x + u, z + v, 0.51, 0.51, 0.5);
  }
  const shadows = new T.BufferGeometry();
  shadows.setAttribute("position", new T.Float32BufferAttribute(shadowPos, 3));
  shadows.setAttribute("color", new T.Float32BufferAttribute(shade, 4));
  base.add(
    new T.Mesh(
      shadows,
      new T.MeshBasicMaterial({
        vertexColors: true,
        transparent: true,
        depthWrite: false,
        side: T.BackSide,
      }),
    ),
  );
  flush(base);
  // 分层枝盘向外下垂，错开枝梢，保留树干和石围边之间的空隙。
  part(round, cx, 6.6, cz, 0.41, 13, 0.41, 0x654932);
  for (let i = 0; i < 18; i++) {
    const y = 2.65 + i * 0.68,
      r = 4.62 * (1 - i / 20) ** 0.76;
    part(cone, cx, y + 0.46, cz, r * 0.72, 2.65, r * 0.72, 0x284d40, i);
    for (let j = 0; j < 13; j++) {
      const t = (j * 2 * pi) / 13 + i * 2.4 + rand() * 0.17,
        L = r * (0.74 + 0.3 * rand());
      for (let k = 1; k <= 3; k++) {
        const [x, z] = polar(L * k * 0.27, t);
        part(
          stone,
          x,
          y + 0.26 - 0.17 * k + rand() * 0.25,
          z,
          L * 0.34,
          0.27 + rand() * 0.26,
          L * 0.24,
          [0x295440, 0x396448, 0x43744f, 0x335f47][(i + j + k) % 4],
          t - pi / 2,
          -0.17,
        );
      }
    }
  }
  flush(trees);
}

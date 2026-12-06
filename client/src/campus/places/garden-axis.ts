import * as T from "three";
import {
  center,
  huts,
  posts,
  half,
  bay,
  bays,
  polar,
  seats,
} from "./garden-axis-plan.ts";

// 对照 HiBUAA 公开漫游画面独立绘制。铺地分格、树高、花廊尺度均为示意。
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
  // 现场三个方向共用一个十字路口。交汇处只铺一层木枋，四面留通道。
  const end = half + bay * bays,
    white = 0xf6f6ed;
  const twig = new T.CylinderGeometry(1, 1, 1, 5);
  function branch(a: T.Vector3, b: T.Vector3, r: number) {
    const delta = b.clone().sub(a);
    const q = new T.Quaternion().setFromUnitVectors(
      new T.Vector3(0, 1, 0),
      delta.clone().normalize(),
    );
    const m = new T.Matrix4().compose(
      a.clone().lerp(b, 0.5),
      q,
      new T.Vector3(r, delta.length() + 0.008, r),
    );
    if (!batches.has(twig)) batches.set(twig, []);
    batches.get(twig)!.push([m, 0x534330]);
  }
  for (const [x, z] of huts) {
    for (const [i, [u, v]] of posts.entries()) {
      part(cube, x + u, 1.42, z + v, 0.19, 2.78, 0.19, white);
      part(cube, x + u, 0.13, z + v, 0.21, 0.14, 0.21, 0xbabbb2);
      if (i % 3 !== 1) continue;
      // 藤干沿方柱攀爬，再分枝搭在横木上。
      const along = Math.abs(u) > Math.abs(v);
      let prev = new T.Vector3(x + u + 0.16, 0.07, z + v);
      for (let j = 1; j <= 24; j++) {
        const t = j * 0.43;
        const next = new T.Vector3(
          x + u + 0.155 * Math.cos(t),
          0.07 + j * 0.12,
          z + v + 0.155 * Math.sin(t),
        );
        branch(prev, next, 0.021);
        prev = next;
      }
      for (const dir of [-1, 1]) {
        let last = prev;
        for (let j = 1; j <= 8; j++) {
          const across = -Math.sign(along ? v : u) * j * 0.27;
          const next = new T.Vector3(
            x + u + (along ? dir * j * 0.18 : across),
            2.98 + 0.06 * Math.sin(j * 2),
            z + v + (along ? across : dir * j * 0.18),
          );
          branch(last, next, 0.016);
          if (j % 2)
            branch(
              next,
              next.clone().add(new T.Vector3(dir * 0.19, -0.24, 0.22)),
              0.008,
            );
          last = next;
        }
      }
    }
    // 侧廊出口收窄为林间石板路，灌木避开四个通行方向。
    for (const sign of [-1, 1]) {
      for (let j = 0; j < 18; j++) {
        const t = j / 17,
          dx = sign * (11.53 + j * 0.43),
          dz = -sign * 2.5 * t * t;
        part(
          cube,
          x + dx,
          0.055,
          z + dz,
          0.45,
          0.042,
          1.48,
          j % 3 ? 0xb9b7aa : 0xa9aa9d,
          Math.atan(0.68 * t),
        );
      }
      const lx = x + sign * 14.6,
        lz = z + 1.2;
      part(round, lx, 1.48, lz, 0.045, 2.96, 0.045, 0x484b47);
      part(round, lx, 2.98, lz, 0.15, 0.27, 0.15, 0xfff5cf);
      part(cone, lx, 3.19, lz, 0.31, 0.16, 0.31, slate);
      for (const side of [-1, 1])
        for (let j = 0; j < 23; j++) {
          const a = 2.35 + j * 0.41,
            b = 2.38 + 0.34 * Math.sin(j * 1.37 + side);
          for (const cross of [false, true]) {
            const u = sign * (cross ? a : b),
              v = side * (cross ? b : a);
            part(
              stone,
              x + u,
              0.13,
              z + v,
              0.5,
              0.26 + 0.12 * Math.sin(j * 3 + sign),
              0.48,
              [0x507642, 0x375d36, 0x618346][j % 3],
              j,
            );
          }
        }
    }
    for (const transverse of [false, true]) {
      function beam(
        u: number,
        v: number,
        y: number,
        w: number,
        h: number,
        l: number,
        color: number,
      ) {
        part(
          cube,
          x + (transverse ? v : u),
          y,
          z + (transverse ? u : v),
          transverse ? l : w,
          h,
          transverse ? w : l,
          color,
        );
      }
      for (const side of [-half, half]) {
        for (const sign of [-1, 1])
          beam(
            side,
            (sign * (end + half)) / 2,
            2.69,
            0.2,
            0.22,
            end - half + 0.32,
            white,
          );
        if (!transverse) beam(side, 0, 2.69, 0.2, 0.22, 2 * half, white);
      }
      for (let j = -20; j <= 20; j++) {
        const v = j * 0.55;
        if (transverse && Math.abs(v) < 1.85) continue;
        beam(
          0,
          v,
          2.87,
          3.86,
          0.14,
          0.105,
          [0x98643e, 0xb27d50, 0xa47146][Math.abs(j) % 3],
        );
      }
      // 灰砖错缝铺地，两侧深色收边。
      for (let j = -24; j <= 24; j++) {
        const v = j * 0.46;
        if (transverse && Math.abs(j) <= 3) continue;
        beam(0, v, 0.073, 3.22, 0.018, 0.46, 0x817e74);
        for (let k = 0; k < (j % 2 ? 5 : 4); k++) {
          const small = j % 2 !== 0 && (k === 0 || k === 4);
          const u =
            j % 2
              ? (k - 2) * 0.72 - (small ? Math.sign(k - 2) * 0.18 : 0)
              : (k - 1.5) * 0.72;
          beam(
            u,
            v,
            0.085,
            small ? 0.35 : 0.71,
            0.009,
            0.451,
            [0xbcb8ac, 0xcac6ba, 0xb4b2aa, 0xc3c1b8][
              Math.abs(j * 7 + k * 3) % 4
            ],
          );
        }
      }
    }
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
  // 用同一批渐隐阴影给树池、花廊和石凳增加接地感。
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
    shadow(x, z, 2, end, 0.19);
    shadow(x, z, end, 2, 0.19);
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

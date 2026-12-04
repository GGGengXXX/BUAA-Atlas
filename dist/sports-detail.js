import * as T from "./vendor/three.module.min.js";
import { areas } from "./geography.js";

// Local metres. Blue track, west bleachers and centre roof/press box can be
// compared with the university's Xueyuan Road Soccer Field / Athletic Track:
// https://ev.buaa.edu.cn/Impression_of_Beihang.htm
// Court inventory: https://bhhq.buaa.edu.cn/info/1019/2778.htm
// Roof plan / arrangement checked against Esri World Imagery at 39.9790N,
// 116.3434E. The model does not contain imagery tiles. Individual chairs,
// riser heights, nets and joints are representative at the surveyed sites.
const tau = Math.PI * 2;
const paint = "#f1efdc";
const wire = "#e8ebdc";
const byId = new Map(areas.map((area) => [area.id, area]));
const trackFrame = frame(443.3569, 701.6311, 0.041314);
const trackRadius = 36.09,
  trackHalfStraight = 43.4275;
const trackWidth = 1.22;

function frame(x, z, angle) {
  const c = Math.cos(angle),
    s = Math.sin(angle);
  return {
    angle,
    p(u, h, v) {
      return [x + c * u + s * v, h, z - s * u + c * v];
    },
  };
}
function shifted(f, x, z, angle = 0) {
  const p = f.p(x, 0, z);
  return frame(p[0], p[2], f.angle + angle);
}
function boxForArea(id) {
  const poly = byId.get(id).points;
  const a = poly[0],
    b = poly[1];
  // Align the local z axis down the long north/south boundary.
  const angle = Math.atan2(b[0] - a[0], b[1] - a[1]);
  const c = Math.cos(angle),
    s = Math.sin(angle);
  const xs = poly.map((p) => p[0] * c - p[1] * s),
    zs = poly.map((p) => p[0] * s + p[1] * c);
  const loX = Math.min(...xs),
    hiX = Math.max(...xs),
    loZ = Math.min(...zs),
    hiZ = Math.max(...zs);
  const cx = (loX + hiX) / 2,
    cz = (loZ + hiZ) / 2;
  return {
    f: frame(cx * c + cz * s, cz * c - cx * s, angle),
    width: hiX - loX,
    length: hiZ - loZ,
  };
}

function primitives() {
  const blocks = [],
    surface = { p: [], c: [] },
    shell = { p: [], c: [] },
    net = { p: [], c: [] };
  const color = new T.Color(),
    mat = new T.Matrix4(),
    q = new T.Quaternion();
  const up = new T.Vector3(0, 1, 0),
    scale = new T.Vector3(),
    pos = new T.Vector3(),
    direction = new T.Vector3();
  function instance(at, rotation, size, tint) {
    mat.compose(pos.fromArray(at), rotation, scale.fromArray(size));
    blocks.push([mat.clone(), tint]);
  }
  function block(f, x, h, z, w, height, d, tint) {
    q.setFromAxisAngle(up, f.angle);
    instance(f.p(x, h, z), q, [w, height, d], tint);
  }
  function strut(a, b, thickness, tint) {
    direction.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const len = direction.length();
    if (len < 0.001) return;
    q.setFromUnitVectors(up, direction.divideScalar(len));
    instance(
      a.map((v, i) => (v + b[i]) / 2),
      q,
      [thickness, len, thickness],
      tint,
    );
  }
  function verts(out, pts, tint) {
    color.set(tint);
    for (const p of pts) {
      out.p.push(...p);
      out.c.push(color.r, color.g, color.b);
    }
  }
  function quad(out, a, b, c, d, tint) {
    verts(out, [a, b, c, a, c, d], tint);
  }
  function line(a, b, tint = wire) {
    verts(net, [a, b], tint);
  }
  function build(group) {
    const solids = new T.InstancedMesh(
      new T.BoxGeometry(),
      new T.MeshLambertMaterial(),
      blocks.length,
    );
    blocks.forEach(([m, tint], i) => {
      solids.setMatrixAt(i, m);
      solids.setColorAt(i, color.set(tint));
    });
    solids.castShadow = true;
    solids.receiveShadow = true;
    solids.computeBoundingSphere();
    group.add(solids);
    for (const [data, isLine] of [
      [surface, false],
      [shell, false],
      [net, true],
    ]) {
      if (!data.p.length) continue;
      const geom = new T.BufferGeometry();
      geom.setAttribute("position", new T.Float32BufferAttribute(data.p, 3));
      geom.setAttribute("color", new T.Float32BufferAttribute(data.c, 3));
      geom.computeBoundingSphere();
      if (isLine) {
        group.add(
          new T.LineSegments(
            geom,
            new T.LineBasicMaterial({
              vertexColors: true,
              transparent: true,
              opacity: 0.5,
              depthWrite: false,
            }),
          ),
        );
      } else {
        geom.computeVertexNormals();
        const m = new T.Mesh(
          geom,
          new T.MeshLambertMaterial({
            vertexColors: true,
            side: T.DoubleSide,
            polygonOffset: data === surface,
            polygonOffsetFactor: -1,
            polygonOffsetUnits: -1,
          }),
        );
        m.castShadow = data === shell;
        m.receiveShadow = true;
        group.add(m);
      }
    }
  }
  return { block, strut, quad, verts, line, surface, shell, build };
}

function stripe(g, f, x0, z0, x1, z1, width, tint = paint, h = 0.115) {
  const dx = x1 - x0,
    dz = z1 - z0,
    len = Math.hypot(dx, dz);
  if (len < 0.001) return;
  const nx = ((-dz / len) * width) / 2,
    nz = ((dx / len) * width) / 2;
  g.quad(
    g.surface,
    f.p(x0 + nx, h, z0 + nz),
    f.p(x1 + nx, h, z1 + nz),
    f.p(x1 - nx, h, z1 - nz),
    f.p(x0 - nx, h, z0 - nz),
    tint,
  );
}
function rectangle(g, f, x, z, w, d, lw, tint = paint) {
  const pts = [
    [x - w / 2, z - d / 2],
    [x + w / 2, z - d / 2],
    [x + w / 2, z + d / 2],
    [x - w / 2, z + d / 2],
  ];
  pts.forEach((p, i) => stripe(g, f, ...p, ...pts[(i + 1) % 4], lw, tint));
}
function arc(g, f, x, z, r, lo, hi, lw, tint = paint) {
  const n = Math.max(10, Math.ceil(((hi - lo) * r) / 1.5));
  for (let j = 0; j < n; j++) {
    const a = lo + ((hi - lo) * j) / n,
      b = lo + ((hi - lo) * (j + 1)) / n;
    stripe(
      g,
      f,
      x + r * Math.cos(a),
      z + r * Math.sin(a),
      x + r * Math.cos(b),
      z + r * Math.sin(b),
      lw,
      tint,
    );
  }
}
function surfacePolygon(g, id, tint) {
  const p = byId.get(id).points.map(([x, z]) => new T.Vector2(x, z));
  for (const t of T.ShapeUtils.triangulateShape(p, []))
    g.verts(
      g.surface,
      [t[2], t[1], t[0]].map((i) => [p[i].x, 0.045, p[i].y]),
      tint,
    );
}
function patch(g, f, x, z, w, d, h, tint) {
  g.quad(
    g.surface,
    f.p(x - w / 2, h, z - d / 2),
    f.p(x - w / 2, h, z + d / 2),
    f.p(x + w / 2, h, z + d / 2),
    f.p(x + w / 2, h, z - d / 2),
    tint,
  );
}

function goal(g, f, z, side, width, height) {
  const backDepth = width > 6 ? 2.0 : 1.4,
    front = side * z,
    back = side * (z + backDepth);
  const w = (width + 0.105) / 2,
    barElevation = 0.075 + height + 0.105 / 2,
    color = "#efefde";
  for (const x of [-w, w]) {
    g.strut(f.p(x, 0.1, front), f.p(x, barElevation, front), 0.105, color);
    g.strut(
      f.p(x, barElevation, front),
      f.p(x, height * 0.76, back),
      0.07,
      color,
    );
    g.strut(f.p(x, 0.1, back), f.p(x, height * 0.76, back), 0.065, color);
    g.strut(f.p(x, 0.1, front), f.p(x, 0.1, back), 0.07, color);
    for (let row = 1; row < 6; row++)
      g.line(
        f.p(x, (height * row) / 6, front),
        f.p(x, (height * 0.76 * row) / 6, back),
      );
    for (let j = 1; j <= 4; j++) {
      const t = j / 5,
        depth = front + t * (back - front);
      g.line(
        f.p(x, 0.1, depth),
        f.p(x, barElevation * (1 - t) + height * 0.76 * t, depth),
      );
    }
  }
  g.strut(
    f.p(-w, barElevation, front),
    f.p(w, barElevation, front),
    0.105,
    color,
  );
  g.strut(
    f.p(-w, height * 0.76, back),
    f.p(w, height * 0.76, back),
    0.065,
    color,
  );
  for (let i = 0; i <= Math.round(width / 0.32); i++) {
    const x = -w + (2 * w * i) / Math.round(width / 0.32);
    g.line(f.p(x, 0.1, back), f.p(x, height * 0.76, back));
    g.line(f.p(x, height * 0.76, back), f.p(x, barElevation, front));
  }
  for (let j = 0; j <= 6; j++)
    g.line(
      f.p(-w, (height * 0.76 * j) / 6, back),
      f.p(w, (height * 0.76 * j) / 6, back),
    );
}

function football(g, f, w, d, small = false) {
  const lw = small ? 0.1 : 0.15;
  const radius = small ? 4.5 : 9.15;
  rectangle(g, f, 0, 0, w, d, lw);
  stripe(g, f, -w / 2, 0, w / 2, 0, lw);
  arc(g, f, 0, 0, radius, 0, tau, lw);
  for (const side of [-1, 1]) {
    const end = d / 2;
    const depth = small ? 5.8 : 16.5;
    for (const [penW, penD] of small
      ? [[15, depth]]
      : [
          [40.32, depth],
          [18.32, 5.5],
        ]) {
      for (const x of [-penW / 2, penW / 2])
        stripe(g, f, x, side * end, x, side * (end - penD), lw);
      stripe(
        g,
        f,
        -penW / 2,
        side * (end - penD),
        penW / 2,
        side * (end - penD),
        lw,
      );
    }
    if (!small) {
      const half = Math.acos(5.5 / 9.15),
        angle = side > 0 ? -Math.PI / 2 : Math.PI / 2;
      arc(g, f, 0, side * (end - 11), 9.15, angle - half, angle + half, lw);
    }
    goal(g, f, end, side, small ? 5 : 7.32, small ? 2 : 2.44);
  }
}

function stadiumLoop(r) {
  const p = [];
  for (let j = 0; j <= 56; j++) {
    const a = (j * Math.PI) / 56;
    p.push([r * Math.cos(a), trackHalfStraight + r * Math.sin(a)]);
  }
  for (let j = 0; j <= 56; j++) {
    const a = Math.PI + (j * Math.PI) / 56;
    p.push([r * Math.cos(a), -trackHalfStraight + r * Math.sin(a)]);
  }
  return p;
}
function trackBand(g, inner, outer, h, tint) {
  const a = stadiumLoop(inner),
    b = stadiumLoop(outer),
    f = trackFrame;
  for (let i = 0; i < a.length; i++) {
    const j = (i + 1) % a.length;
    const p = (u) => f.p(u[0], h, u[1]);
    g.quad(g.surface, p(a[i]), p(a[j]), p(b[j]), p(b[i]), tint);
  }
}
function athletics(g) {
  // Least-squares capsule through the 24 surveyed points of way 749675151;
  // 0.45 m RMS residual. Using the rectangular grandstand/track parcel would
  // put the oval on top of the bleachers.
  const f = trackFrame,
    loop = stadiumLoop(trackRadius + 0.06);
  for (let i = 0; i < loop.length; i++) {
    const p = loop[i],
      q = loop[(i + 1) % loop.length];
    g.verts(
      g.surface,
      [f.p(0, 0.053, 0), f.p(p[0], 0.053, p[1]), f.p(q[0], 0.053, q[1])],
      "#56833a",
    );
  }
  trackBand(
    g,
    trackRadius,
    trackRadius + 8 * trackWidth + 0.55,
    0.065,
    "#577da7",
  );
  for (let i = 0; i <= 8; i++) {
    const r = trackRadius + i * trackWidth;
    trackBand(g, r - 0.055, r + 0.055, 0.091, "#dce8e3");
    if (i < 8) {
      const x = -r - trackWidth / 2;
      stripe(g, f, x - trackWidth / 2, 37, x + trackWidth / 2, 37, 0.14);
      stripe(
        g,
        f,
        x - trackWidth / 2,
        -35 + i * 1.1,
        x + trackWidth / 2,
        -35 + i * 1.1,
        0.12,
      );
    }
  }
  for (let j = 0; j < 14; j++) {
    patch(
      g,
      f,
      0,
      -52.5 + (j + 0.5) * 7.5,
      68,
      7.51,
      0.075,
      j % 2 ? "#53813a" : "#5c8b41",
    );
  }
  football(g, f, 68, 105);
}

function bleachers(g) {
  const f = frame(389.95, 702.4, Math.atan2(7.7, 174.6));
  const length = 174.4,
    depth = 18.7;
  g.block(f, -depth / 2, 1.38, 0, depth, 2.76, length, "#b9bfc0");
  for (let i = -15; i <= 15; i++) {
    g.block(f, 0.05, 1.4, i * 5.45, 0.11, 1.4, 3.45, "#50646b");
    g.block(f, 0.13, 1.4, i * 5.45, 0.12, 1.41, 0.11, "#b8c4c5");
  }
  const rows = 15,
    rise = 0.37,
    tread = 1.06,
    sections = 10,
    section = length / sections;
  for (let row = 0; row < rows; row++) {
    const front = -0.64 - row * tread,
      top = 2.76 + (row + 1) * rise;
    g.block(
      f,
      (-depth + front) / 2,
      top - rise / 2,
      0,
      depth + front,
      rise,
      length,
      "#a9c0c7",
    );
    for (let j = 0; j < sections; j++) {
      const middle = -length / 2 + (j + 0.5) * section;
      // Blue risers mark the stairs through the unroofed seating sections.
      g.block(
        f,
        front - 0.49,
        top + 0.022,
        middle - section / 2 + 0.82,
        0.99,
        0.055,
        1.26,
        "#467fac",
      );
      if (row > 8 && Math.abs(middle) < 20) continue;
      const n = 12;
      for (let k = 0; k < n; k++) {
        const z =
          middle - section / 2 + 1.75 + ((k + 0.5) * (section - 2.18)) / n;
        const seat =
          row < 3 ? "#85afc4" : (j + row) % 4 ? "#79b4d2" : "#67a9cd";
        g.block(
          f,
          front - 0.57,
          top + 0.097,
          z,
          0.52,
          0.17,
          (section - 2.18) / n - 0.085,
          seat,
        );
        g.block(
          f,
          front - 0.79,
          top + 0.264,
          z,
          0.1,
          0.26,
          (section - 2.18) / n - 0.1,
          seat,
        );
      }
    }
  }
  const rear = -16.8;
  g.block(f, rear, 8.73, 0, 3.1, 4.1, 36.8, "#bf8c3a");
  for (let i = -3; i <= 3; i++)
    g.block(f, rear + 1.59, 9.57, i * 4.65, 0.14, 1.18, 2.75, "#445f6e");
  // Shallow, cantilevered roof over the central officials' section only.
  const roofH = (t) => 11.8 + 2.85 * Math.sin(t * Math.PI * 0.72);
  const roofX = (t) => -18.5 + 18.5 * t;
  const columns = 8,
    span = 38.4;
  for (let j = 0; j < columns; j++) {
    const z = -span / 2 + ((j + 0.5) * span) / columns;
    g.strut(f.p(-17.4, 8.1, z), f.p(-17.4, 11.9, z), 0.27, "#738286");
    for (let i = 0; i < 7; i++) {
      const t = i / 7,
        s = (i + 1) / 7;
      g.strut(
        f.p(roofX(t), roofH(t) - 0.18, z),
        f.p(roofX(s), roofH(s) - 0.18, z),
        0.11,
        "#799095",
      );
      g.strut(
        f.p(roofX(t), roofH(t) - 0.94, z),
        f.p(roofX(s), roofH(s) - 0.94, z),
        0.13,
        "#78888a",
      );
      g.strut(
        f.p(roofX(t), roofH(t) - (i % 2 ? 0.18 : 0.94), z),
        f.p(roofX(s), roofH(s) - (i % 2 ? 0.94 : 0.18), z),
        0.1,
        "#87989c",
      );
    }
  }
  for (let i = 0; i < 9; i++) {
    const a = i / 9,
      b = (i + 1) / 9;
    const l = f.p(roofX(a), roofH(a), -span / 2),
      r = f.p(roofX(a), roofH(a), span / 2);
    const t = f.p(roofX(b), roofH(b), -span / 2),
      q = f.p(roofX(b), roofH(b), span / 2);
    g.quad(g.shell, l, r, q, t, i % 2 ? "#ccd1ca" : "#d9dcd4");
  }
  // The two red caps are visible behind the uncovered wings in the campus photo.
  for (const z of [-55, 55]) {
    g.block(f, -16.1, 9.18, z, 4.6, 2.0, 7.7, "#c9ccbf");
    g.block(f, -13.72, 9.34, z, 0.13, 0.62, 4.9, "#526e78");
    const pts = [
      [-18.8, z - 4.25],
      [-13.3, z - 4.25],
      [-13.3, z + 4.25],
      [-18.8, z + 4.25],
    ];
    for (let j = 0; j < 4; j++) {
      const a = pts[j],
        b = pts[(j + 1) % 4];
      g.verts(
        g.shell,
        [f.p(a[0], 10.2, a[1]), f.p(-16.05, 11.6, z), f.p(b[0], 10.2, b[1])],
        "#a9483b",
      );
    }
  }
}
function basketballHoop(g, f, side) {
  const rim = side * 12.42,
    board = side * 12.94,
    post = side * 14.91;
  g.block(f, 0, 0.15, post, 1.13, 0.28, 1.45, "#566c65");
  g.strut(f.p(0, 0.22, post), f.p(0, 2.88, post), 0.18, "#42695b");
  g.strut(
    f.p(0, 2.55, post),
    f.p(0, 3.36, board + side * 0.1),
    0.14,
    "#557c6f",
  );
  g.block(f, 0, 3.58, board, 1.8, 1.05, 0.12, "#acbfc1");
  for (const x of [-0.31, 0.31])
    g.strut(
      f.p(x, 3.17, board - side * 0.08),
      f.p(x, 3.63, board - side * 0.08),
      0.045,
      "#e5e1cf",
    );
  g.strut(
    f.p(-0.32, 3.64, board - side * 0.08),
    f.p(0.32, 3.64, board - side * 0.08),
    0.04,
    "#e5e1cf",
  );
  for (let i = 0; i < 16; i++) {
    const a = (tau * i) / 16,
      b = (tau * (i + 1)) / 16;
    const p = f.p(0.225 * Math.cos(a), 3.05, rim + 0.225 * Math.sin(a));
    const q = f.p(0.225 * Math.cos(b), 3.05, rim + 0.225 * Math.sin(b));
    g.strut(p, q, 0.04, "#b95a37");
    if (i % 2 === 0)
      g.line(p, f.p(0.15 * Math.cos(b), 2.67, rim + 0.15 * Math.sin(b)));
  }
}
function courtNet(g, f, tennis) {
  const half = tennis ? 6.23 : 5.05,
    top = tennis ? 1.07 : 2.35,
    low = tennis ? 0.13 : 1.34;
  const mid = tennis ? 0.914 : 2.31,
    tint = tennis ? "#485852" : "#596b66";
  for (const s of [-1, 1])
    g.strut(
      f.p(s * half, 0.1, 0),
      f.p(s * half, top + 0.1, 0),
      0.095,
      "#667c74",
    );
  for (let j = 0; j <= 30; j++) {
    const x = -half + (2 * half * j) / 30,
      y = mid + (top - mid) * (x / half) ** 2;
    g.line(f.p(x, low, 0), f.p(x, y, 0), tint);
    if (j < 30) {
      const nx = x + (2 * half) / 30,
        ny = mid + (top - mid) * (nx / half) ** 2;
      g.strut(f.p(x, y, 0), f.p(nx, ny, 0), 0.043, paint);
    }
  }
  for (let j = 1; j < 5; j++) {
    const y = low + ((mid - low) * j) / 5;
    g.line(f.p(-half, y, 0), f.p(half, y, 0), tint);
  }
}
function trainingCourts(g) {
  // The university counts 15 basketball, 4 volleyball, 4 tennis and 3 mini
  // football courts in this sports compound. Several OSM areas cover a whole bank.
  const bb = boxForArea("190426948");
  surfacePolygon(g, "190426948", "#a77762");
  for (let ix = 0; ix < 3; ix++)
    for (let iz = 0; iz < 5; iz++) {
      const f = shifted(
        bb.f,
        ((ix + 0.5) / 3 - 0.5) * bb.width,
        ((iz + 0.5) / 5 - 0.5) * bb.length,
      );
      patch(g, f, 0, 0, 15, 28, 0.078, "#79927d");
      rectangle(g, f, 0, 0, 15, 28, 0.095);
      stripe(g, f, -7.5, 0, 7.5, 0, 0.095);
      arc(g, f, 0, 0, 1.8, 0, tau, 0.095);
      for (const s of [-1, 1]) {
        patch(g, f, 0, s * 11.12, 4.9, 5.74, 0.082, "#bd8a71");
        rectangle(g, f, 0, s * 11.12, 4.9, 5.74, 0.09);
        arc(
          g,
          f,
          0,
          s * 8.25,
          1.8,
          s > 0 ? Math.PI : 0,
          s > 0 ? tau : Math.PI,
          0.085,
        );
        arc(
          g,
          f,
          0,
          s * 12.42,
          6.75,
          s > 0 ? Math.PI : 0,
          s > 0 ? tau : Math.PI,
          0.09,
        );
        basketballHoop(g, f, s);
      }
    }
  for (const [id, tennis] of [
    ["635292182", false],
    ["552563729", true],
  ]) {
    const zone = boxForArea(id);
    surfacePolygon(g, id, tennis ? "#839780" : "#879587");
    for (let j = 0; j < 4; j++) {
      const f = shifted(zone.f, ((j + 0.5) / 4 - 0.5) * zone.width, 0);
      const w = tennis ? 10.97 : 9,
        d = tennis ? 23.77 : 18;
      patch(g, f, 0, 0, w, d, 0.075, tennis ? "#658193" : "#739089");
      rectangle(g, f, 0, 0, w, d, 0.095);
      if (tennis) {
        for (const s of [-1, 1]) {
          stripe(g, f, s * 4.115, -d / 2, s * 4.115, d / 2, 0.09);
          stripe(g, f, -4.115, s * 6.4, 4.115, s * 6.4, 0.09);
        }
        stripe(g, f, 0, -6.4, 0, 6.4, 0.09);
      } else {
        for (const z of [-3, 0, 3]) stripe(g, f, -w / 2, z, w / 2, z, 0.1);
      }
      courtNet(g, f, tennis);
    }
  }
  const small = boxForArea("265008350");
  surfacePolygon(g, "265008350", "#568448");
  for (let j = 0; j < 3; j++) {
    const f = shifted(
      small.f,
      0,
      ((j + 0.5) / 3 - 0.5) * small.length,
      Math.PI / 2,
    );
    football(g, f, 30, 49, true);
  }
}

function gym(g) {
  // Four silver arms around a compact folded central roof are visible from
  // above. The street-level east entrance has a sloped soffit, a strip of
  // clerestory windows, steps and recessed glass doors (dist/photos/gym.jpg).
  // The contemporary university report gives a 19.5 m eave:
  // https://www.tsinghua.edu.cn/info/2028/78497.htm
  const f = frame(748.7, 676.1, 0.0377);
  const central = [
    [-16, -15],
    [16, -15],
    [16, 15],
    [-16, 15],
  ];
  const cap = (u, v) => f.p(u, 22.9, v);
  const center = f.p(-2.4, 25.8, -1.6);
  for (let j = 0; j < 4; j++) {
    const a = central[j],
      b = central[(j + 1) % 4];
    g.verts(
      g.shell,
      [cap(...a), center, cap(...b)],
      ["#81969d", "#a6b8b9", "#d9ded6", "#a2b6bb"][j],
    );
  }
  for (let i = 0; i < 4; i++) {
    const arm = shifted(f, 0, 0, (i * Math.PI) / 2);
    const along = i % 2 ? 45.0 : 40.0,
      halfWidth = i % 2 ? 20.2 : 25.2;
    const inner = i % 2 ? 16 : 15,
      innerW = i % 2 ? 15 : 16;
    const roofPoint = (v, x) => {
      const t = (v - inner) / (along - inner);
      const h = 22.88 + (19.6 - 22.88) * t + 0.45 * Math.sin(t * Math.PI);
      return arm.p(x, h, v);
    };
    for (let row = 0; row < 5; row++) {
      const a = row / 5,
        b = (row + 1) / 5;
      const z1 = inner + (along - inner) * a,
        z2 = inner + (along - inner) * b;
      const w1 = innerW + (halfWidth - innerW) * a,
        w2 = innerW + (halfWidth - innerW) * b;
      g.quad(
        g.shell,
        roofPoint(z1, -w1),
        roofPoint(z1, w1),
        roofPoint(z2, w2),
        roofPoint(z2, -w2),
        row % 2 ? "#c7cbc6" : "#ced0c9",
      );
    }
    for (let j = 0; j <= 12; j++) {
      const t = j / 6 - 1;
      g.strut(
        roofPoint(inner, innerW * t),
        roofPoint(along, halfWidth * t),
        0.085,
        "#a6aca8",
      );
    }
    g.block(arm, 0, 19.5, along, halfWidth * 2, 0.78, 0.66, "#b7bdba");
  }
  const east = shifted(f, 44.4, 0, -Math.PI / 2);
  // This façade frame has horizontal x running south, +z pointing west.
  // Exterior objects use negative z to extend toward the campus street.
  const outward = -1,
    edge = 19.1;
  for (let i = 0; i < 8; i++) {
    const x = -edge + ((i + 0.5) * 2 * edge) / 8;
    g.block(east, x, 5.1, outward * 0.22, 4.56, 4.95, 0.3, "#486778");
    g.block(east, x, 5.9, outward * 0.48, 4.51, 0.12, 0.18, "#c1c7c2");
    g.block(east, x, 4.35, outward * 0.48, 0.13, 3.02, 0.18, "#c1c7c2");
    g.block(east, x, 15.1, outward * 1.2, 4.31, 2.2, 0.17, "#556b75");
    g.strut(
      east.p(x - 2.29, 14.0, outward * 1.34),
      east.p(x - 2.29, 17.1, outward * 3.1),
      0.28,
      "#87979b",
    );
  }
  const profile = [
    [7.55, 0.46],
    [13.6, 2.8],
    [14.0, 2.78],
  ];
  for (let k = 0; k < profile.length - 1; k++) {
    const [h1, d1] = profile[k],
      [h2, d2] = profile[k + 1];
    for (let j = 0; j < 11; j++) {
      const x = -edge + j * ((2 * edge) / 11),
        xx = -edge + (j + 1) * ((2 * edge) / 11);
      g.quad(
        g.shell,
        east.p(x, h1, -d1),
        east.p(xx, h1, -d1),
        east.p(xx, h2, -d2),
        east.p(x, h2, -d2),
        j % 2 ? "#acb4b6" : "#b3babc",
      );
    }
  }
  const lip = [
    [16.3, 1.3],
    [16.9, 2.9],
    [18.2, 3.45],
    [19.55, 2.93],
    [19.9, 1.4],
  ];
  for (let i = 0; i < lip.length - 1; i++) {
    const [a, b] = [lip[i], lip[i + 1]];
    g.quad(
      g.shell,
      east.p(-edge, a[0], -a[1]),
      east.p(edge, a[0], -a[1]),
      east.p(edge, b[0], -b[1]),
      east.p(-edge, b[0], -b[1]),
      "#c4c9c7",
    );
  }
  // Wide granite stairs are split by handrails below the band of entrance doors.
  for (let i = 0; i < 12; i++) {
    const h = (12 - i) * 0.19;
    g.block(
      east,
      0,
      h / 2,
      -(i + 0.5) * 0.5,
      35.8,
      h,
      0.51,
      i % 2 ? "#bebfb5" : "#c6c7bb",
    );
  }
  for (const u of [-17.4, -5.85, 5.85, 17.4]) {
    g.strut(east.p(u, 3.14, -0.25), east.p(u, 1.03, -5.75), 0.07, "#a4aaa5");
    for (let j = 0; j < 4; j++) {
      const t = j / 3;
      g.strut(
        east.p(u, 2.15 - 2.05 * t, -0.25 - 5.5 * t),
        east.p(u, 3.14 - 2.11 * t, -0.25 - 5.5 * t),
        0.06,
        "#a4aaa5",
      );
    }
  }
}

// Keeps nets, equipment, surfaces and the two buildings separately culled.
// All markings are real metre-scale strips, visible at walking height.
export function addSportsDetail(scene) {
  for (const [name, make] of [
    ["蓝色田径场与足球内场", athletics],
    ["运动场西看台", bleachers],
    ["篮球网球排球与小足球场", trainingCourts],
    ["体育馆银色屋顶与东门", gym],
  ]) {
    const g = primitives(),
      group = new T.Group();
    group.name = name;
    make(g);
    g.build(group);
    scene.add(group);
  }
}

import * as T from "three";
import { BASKETBALL_COURTS, COURT_WIDTH, COURT_LENGTH, RIM_OFFSET } from "../../basketball/court-layout.ts";
import { areas } from "../data/geography.js";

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
    x,
    z,
    c,
    s,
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
  const rim = side * RIM_OFFSET,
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
  surfacePolygon(g, "190426948", "#a77762");
  for (const court of BASKETBALL_COURTS) {
    const f = frame(court.x, court.z, court.angle);
    patch(g, f, 0, 0, COURT_WIDTH, COURT_LENGTH, 0.078, "#79927d");
    rectangle(g, f, 0, 0, COURT_WIDTH, COURT_LENGTH, 0.095);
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
        s * RIM_OFFSET,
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

const gymFrame = frame(748.7, 676.1, 0.0377);
const gymNorth = shifted(gymFrame, 0, -39.25);
const poolNorth = frame(664, 639.15, 0.0517);
const gymPlatform = 3.6;
const poolPlatform = 4.05;
const gymStairs = [gymNorth, 0, 48.5, 1.1, 12.8, gymPlatform, 24];
const gymLanding = [gymNorth, 0, 48.5, 0, 1.1, gymPlatform, 1];
const poolDeck = [poolNorth, 0, 45, 0, 7.3, poolPlatform, 1];
const poolThreshold = [poolNorth, -10.17, 5.6, 7.05, 9.35, 0.09, 1];
const poolStairs = [-18.3, 7.15, 20.5].map((x, i) =>
  [poolNorth, x, [6.4, 9.6, 3.35][i], 7.3, 13.45, poolPlatform, 24]);
const poolRailSections = [[-22.5, -21.5], [-15.1, 2.35], [11.95, 18.825], [22.175, 22.5]];
export const dedicatedSportsBuildingIds = new Set(["190426330", "131835343"]);
function frontageBarrier(f, left, right, front, back, top) {
  const points = [[left, front], [right, front], [right, back], [left, back]].map(([u, v]) => {
    const [x, , z] = f.p(u, 0, v);
    return [x, z];
  });
  return { top, points };
}
// 外壳比 OSM 投影线靠前。门前保留第一人称近裁面的余量，楼梯口除外。
export const sportsApproachBarriers = [
  frontageBarrier(gymNorth, -24.8, 24.8, -0.37, 1.2, 6.72),
  frontageBarrier(poolNorth, -22.5, 22.5, -7.28, 0.25, poolPlatform - 0.045),
  ...poolRailSections.map(([a, b]) => frontageBarrier(poolNorth, a, b, -7.68, -7.27, poolPlatform - 0.045)),
];

function stairFlight(g, [f, x, width, top, bottom, rise, count]) {
  const tread = (bottom - top) / count;
  for (let i = 0; i < count; i++) {
    const y = (rise * (count - i)) / count;
    g.block(f, x, y / 2, -top - (i + 0.5) * tread, width, y, tread + 0.008, "#bfbab0");
    g.block(f, x, y - 0.025, -top - (i + 1) * tread, width, 0.032, 0.026, "#99958b");
  }
}

function rail(g, f, u1, v1, h1, u2, v2, h2) {
  const tint = "#b3bab9";
  const count = Math.ceil(Math.hypot(u2 - u1, v2 - v1) / 2.35);
  for (const height of [0.45, 0.69, 0.94])
    g.strut(f.p(u1, h1 + height, v1), f.p(u2, h2 + height, v2), 0.035, tint);
  for (let i = 0; i <= count; i++) {
    const t = i / count;
    const u = T.MathUtils.lerp(u1, u2, t), v = T.MathUtils.lerp(v1, v2, t);
    const y = T.MathUtils.lerp(h1, h2, t);
    g.strut(f.p(u, y, v), f.p(u, y + 0.96, v), 0.054, tint);
  }
}

function approachAt(x, z, approach) {
  const [f, center, width, top, bottom, rise, count] = approach;
  const { c, s } = f;
  const dx = x - f.x, dz = z - f.z;
  const u = c * dx - s * dz, v = -s * dx - c * dz;
  if (Math.abs(u - center) > width / 2 || v < top || v > bottom) return 0;
  const step = Math.min(count - 1, Math.floor((count * (v - top)) / (bottom - top)));
  return (rise * (count - step)) / count;
}

export function sportsApproachFloor(x, z, previousY) {
  let height = Math.max(
    approachAt(x, z, gymStairs),
    approachAt(x, z, gymLanding),
    approachAt(x, z, poolThreshold),
  );
  for (const flight of poolStairs) height = Math.max(height, approachAt(x, z, flight));
  return previousY >= poolPlatform - 0.25 ? Math.max(height, approachAt(x, z, poolDeck)) : height;
}

function facadePanel(g, f, u, y0, y1, v, width, tint) {
  g.block(f, u, (y0 + y1) / 2, v, width, y1 - y0, 0.12, tint);
}

function gym(g) {
  // 北侧主入口的朝向以两馆在 2007 年航拍和校方 720 云同框中的位置复核。
  // https://2008.sina.com.cn/jz/other/p/2007-12-18/144238246.shtml
  // https://www.720yun.com/vr/b9ejzgwnvv6?s=15110338
  // 校方近照确认卷边、高侧窗和斜铝板底面，主馆檐高为 19.5 米。
  // https://rcssteap.buaa.edu.cn/zxsh/zxss.htm
  // https://www.tsinghua.edu.cn/info/2028/78497.htm
  const silver = "#cbced0", seam = "#979da0", fascia = "#c0c5c8";
  const f = gymFrame;
  const central = [[-16, -15], [16, -15], [16, 15], [-16, 15]];
  const cap = (u, v) => f.p(u, 22.9, v);
  const center = f.p(0.35, 25.8, -2.1);
  for (let j = 0; j < 4; j++) {
    const a = cap(...central[j]), b = cap(...central[(j + 1) % 4]);
    const glazed = j % 2 === 0;
    g.verts(g.shell, [a, center, b], glazed ? "#81949d" : silver);
    g.strut(a, center, 0.18, fascia);
    if (glazed) {
      const p = (t) => a.map((value, i) => T.MathUtils.lerp(value, center[i], t));
      const q = (t) => b.map((value, i) => T.MathUtils.lerp(value, center[i], t));
      for (const t of [0.21, 0.37, 0.52, 0.66, 0.79]) g.strut(p(t), q(t), 0.14, fascia);
    }
  }
  for (let side = 0; side < 4; side++) {
    const arm = shifted(f, 0, 0, (side * Math.PI) / 2);
    const isNorth = side === 2;
    const along = side % 2 ? 44.85 : 39.5;
    const width = side % 2 ? 20.15 : isNorth ? 24.8 : 25.7;
    const inner = side % 2 ? 16 : 15;
    const innerWidth = side % 2 ? 15 : 16;
    const shoulder = side % 2 ? 25.2 : 20.2;
    const widthAt = (v) => T.MathUtils.lerp(innerWidth, width, Math.min(1, (v - inner) / (shoulder - inner)));
    const roofHeight = (v) => T.MathUtils.lerp(22.9, 19.5, (v - inner) / (along - inner));
    const rows = [inner, shoulder, ...[1, 2, 3, 4].map((n) => shoulder + ((along - shoulder) * n) / 4)];
    for (let row = 1; row < rows.length; row++) {
      const a = rows[row - 1], b = rows[row], wa = widthAt(a), wb = widthAt(b);
      const ha = roofHeight(a), hb = roofHeight(b);
      g.quad(g.shell, arm.p(-wa, ha, a), arm.p(wa, ha, a), arm.p(wb, hb, b), arm.p(-wb, hb, b), silver);
      for (const sign of [-1, 1]) {
        g.quad(g.shell, arm.p(sign * wa, ha, a), arm.p(sign * wb, hb, b),
          arm.p(sign * wb, 5.6, b), arm.p(sign * wa, 5.6, a), fascia);
        g.quad(g.shell, arm.p(sign * wa, 5.6, a), arm.p(sign * wb, 5.6, b),
          arm.p(sign * wb, 0, b), arm.p(sign * wa, 0, a), "#999d99");
        for (let h = 7.35; h < Math.min(ha, hb); h += 1.75)
          g.strut(arm.p(sign * (wa + 0.015), h, a), arm.p(sign * (wb + 0.015), h, b), 0.028, seam);
        g.strut(arm.p(sign * (wb + 0.015), 5.6, b), arm.p(sign * (wb + 0.015), hb, b), 0.031, seam);
      }
      for (let j = 1; j < 12; j++) {
        const t = (2 * j) / 12 - 1;
        g.strut(arm.p(wa * t, ha + 0.03, a), arm.p(wb * t, hb + 0.03, b), 0.035, seam);
      }
    }
    if (isNorth) continue;
    // 东西翼端部上宽下窄，空出的两角露出下层基座。
    const wing = arm.p(0, 0, along);
    const end = frame(wing[0], wing[2], arm.angle);
    const tip = side % 2 ? 19.5 : width;
    g.quad(g.shell, end.p(-tip, 19.5, 0), end.p(tip, 19.5, 0),
      end.p(tip * 0.66, 5.6, -0.52), end.p(-tip * 0.66, 5.6, -0.52), fascia);
    g.block(end, 0, 2.8, -0.6, 2 * tip * 0.66, 5.6, 0.35, "#9da19e");
    for (let j = 1; j < 10; j++) {
      const t = j / 5 - 1;
      g.strut(end.p(t * tip, 19.49, 0.012), end.p(t * tip * 0.66, 5.6, -0.503), 0.04, seam);
    }
    if (side % 2) {
      const edge = (u, y) => end.p(u, y, -0.5 * (19.5 - y) / 13.9 + 0.04);
      g.quad(g.shell, edge(-10, 11), edge(10, 11), edge(8, 9.45), edge(-6, 8.7), "#557587");
      for (const u of [-5, 0, 5]) g.strut(edge(u, 11), edge(u, 9.45), 0.064, "#9fabaf");
    }
  }
  const north = gymNorth;
  const halfWidth = 24.8, glassWidth = 45.2, glassTop = 6.72;
  const frameTint = "#c4c9c8";
  // 门槛与台阶共用同一标高。平面退入下方铝板，玻璃后留独立封板。
  facadePanel(g, north, 0, 0, gymPlatform, 0.42, 2 * halfWidth, "#a29e97");
  facadePanel(g, north, 0, gymPlatform, glassTop, 0.34, glassWidth, "#59686a");
  for (let i = 0; i < 34; i++) {
    const step = glassWidth / 34;
    const x = -glassWidth / 2 + (i + 0.5) * step;
    const isDoor = i >= 3 && i < 31 && i % 5 < 2;
    facadePanel(g, north, x, gymPlatform + (isDoor ? 0.03 : 0.2), 5.77, 0.22, step - 0.12,
      ["#607f89", "#536a73", "#455b66"][i % 3]);
    facadePanel(g, north, x, 5.87, glassTop - 0.08, 0.22, step - 0.12,
      ["#7f9ba5", "#8ba0a6", "#6f8e9c"][i % 3]);
    facadePanel(g, north, x - step / 2, gymPlatform, glassTop, 0.095, 0.085, frameTint);
    if (isDoor) g.block(north, x + (i % 2 ? -0.42 : 0.42), 4.58, 0.03, 0.052, 0.32, 0.075, "#c7c6b8");
  }
  facadePanel(g, north, glassWidth / 2, gymPlatform, glassTop, 0.095, 0.085, frameTint);
  for (const y of [gymPlatform, 5.82, glassTop])
    g.block(north, 0, y, 0.095, glassWidth, 0.105, 0.13, frameTint);
  for (const sign of [-1, 1]) {
    facadePanel(g, north, sign * (halfWidth + glassWidth / 2) / 2, gymPlatform, glassTop,
      0.22, halfWidth - glassWidth / 2, fascia);
  }
  facadePanel(g, north, 0, 12.95, 17.02, -0.14, 2 * halfWidth, "#506b75");
  const upperSill = 13.18, upperHead = 14.93;
  for (let i = 0; i < 18; i++) {
    const step = (2 * halfWidth) / 18;
    const x = -halfWidth + (i + 0.5) * step;
    facadePanel(g, north, x, upperSill, upperHead, -0.22, step - 0.095,
      ["#6b8f9e", "#87a8bc", "#5a7b8d"][i % 3]);
    facadePanel(g, north, x - step / 2, upperSill, upperHead, -0.31, 0.075, "#aeb9ba");
  }
  for (const y of [upperSill, upperHead])
    facadePanel(g, north, 0, y - 0.047, y + 0.047, -0.31, 2 * halfWidth, "#9da5a3");
  g.block(north, 0, 13.08, -3.33, 2 * halfWidth, 0.33, 0.19, "#b1b4b2");
  const soffit = [[glassTop, 0.15], [8.25, 0.95], [9.82, 1.76], [11.38, 2.57], [13.0, 3.39]];
  const roll = [[19.5, 0.23], [19.49, 1.35], [19.32, 2.39], [18.97, 3.24],
    [18.42, 3.81], [17.79, 4.03], [17.16, 3.86], [16.63, 3.38], [16.16, 2.66], [15.74, 1.74]];
  const metal = (x, [y, depth]) => north.p(x, y, -depth);
  for (const [profile, color] of [[soffit, "#959998"], [roll, fascia]]) {
    for (let i = 1; i < profile.length; i++) {
      const a = profile[i - 1], b = profile[i];
      g.quad(g.shell, metal(-halfWidth, a), metal(halfWidth, a),
        metal(halfWidth, b), metal(-halfWidth, b), color);
      g.strut(metal(-halfWidth, a), metal(halfWidth, a), 0.039, seam);
      for (let j = 0; j <= 32; j++) {
        const x = -halfWidth + (2 * halfWidth * j) / 32;
        g.strut(metal(x, a), metal(x, b), 0.036, seam);
      }
    }
  }
  const rib = [[13.0, 0.12], [13.0, 3.39], [14.3, 3.42], [15.6, 3.75],
    [16.78, 3.54], [17.79, 4.03], [17.79, 0.12]];
  for (let i = 0; i <= 9; i++) {
    const x = -halfWidth + (2 * halfWidth * i) / 9;
    const width = i === 0 || i === 9 ? 0.48 : 0.26;
    for (const dx of [-width / 2, width / 2]) {
      const a = metal(x + dx, rib[0]);
      for (let j = 1; j < rib.length - 1; j++)
        g.verts(g.shell, [a, metal(x + dx, rib[j]), metal(x + dx, rib[j + 1])], "#999e9d");
    }
    for (let j = 0; j < rib.length - 1; j++)
      g.quad(g.shell, metal(x - width / 2, rib[j]), metal(x + width / 2, rib[j]),
        metal(x + width / 2, rib[j + 1]), metal(x - width / 2, rib[j + 1]), fascia);
  }
  for (const x of [-halfWidth, halfWidth]) {
    for (const [a, b] of [[soffit[0], soffit.at(-1)], [soffit.at(-1), roll[5]], [roll[5], roll[0]]])
      g.quad(g.shell, metal(x, a), metal(x, b), north.p(x, b[0], 0.65), north.p(x, a[0], 0.65), fascia);
  }
  g.block(north, 0, gymPlatform / 2, -0.55, 48.5, gymPlatform, 1.1, "#bfbab0");
  stairFlight(g, gymStairs);
  for (const x of [-23.6, -14, 13.7, 23.6])
    rail(g, north, x, -12.4, 0.16, x, -1.2, gymPlatform);
  // 照片中两条绿化槽沿台阶撤开。中央石碑位于梯台，不盖住门槛。
  for (const x of [-9.5, 15.9]) {
    for (let i = 0; i < 3; i++) {
      const v = -11.0 + i * 3.6, y = 0.64 + i * 1.105;
      g.block(north, x, y + 0.09, v, 3.3, 0.74, 3.25, "#bcb19e");
      g.block(north, x, y + 0.474, v, 2.9, 0.06, 2.85, "#528045");
    }
  }
  const stone = "#8c6462";
  g.quad(g.shell, north.p(0.75, 1.55, -8.4), north.p(12.15, 1.55, -8.4),
    north.p(12.15, 3.14, -5.66), north.p(0.75, 3.14, -5.66), stone);
  for (const x of [0.75, 12.15])
    g.verts(g.shell, [north.p(x, 1.55, -8.4), north.p(x, 3.14, -5.66), north.p(x, 2.15, -5.66)], stone);
  for (const x of [-23.5, 23.5]) {
    g.strut(north.p(x, 3.6, 0), north.p(x * 1.46, 6.1, 10.4), 0.96, "#a7aaa8");
    rail(g, north, x, 0, 3.6, x * 1.46, 10.4, 6.1);
  }
}

function pool(g) {
  // 720 云同框可见整片蓝色拱端玻璃，以及下方独立的近地坪入口和两侧楼梯。
  // https://www.720yun.com/vr/b9ejzgwnvv6?s=15110338
  // 入口挡墙、带平台的两段梯道可与校方近照交叉核对。
  // https://m.thepaper.cn/newsDetail_forward_2053480
  const f = poolNorth;
  const half = 22.5, depth = 75.9, spring = 4.15, crown = 11.35;
  const steel = "#b9bfc0", glass = "#48768a", plinth = "#ab9e93";
  const arch = (a, v) => f.p(-half * Math.cos(a), spring + (crown - spring) * Math.sin(a), v);
  for (let i = 1; i <= 32; i++) {
    const a = (Math.PI * (i - 1)) / 32, b = (Math.PI * i) / 32;
    g.quad(g.shell, arch(a, -0.46), arch(a, depth), arch(b, depth), arch(b, -0.46), steel);
    if (i % 2 === 0 && i < 32) {
      const seam = (v) => {
        const p = arch(b, v);
        p[1] += 0.042;
        return p;
      };
      g.strut(seam(-0.46), seam(depth), 0.049, "#a4aaad");
    }
    for (const v of [-0.47, depth + 0.01])
      g.strut(arch(a, v), arch(b, v), 0.22, "#c8cdcb");
    for (const v of [0.37, depth - 0.05]) {
      const l = arch(a, v), r = arch(b, v);
      g.quad(g.shell, l, r, [r[0], spring, r[2]], [l[0], spring, l[2]],
        [glass, "#537f92", "#426d83", "#4c7283"][i % 4]);
    }
  }
  for (let i = 1; i < 24; i++) {
    const x = -half + (2 * half * i) / 24;
    const y = spring + (crown - spring) * Math.sqrt(1 - (x / half) ** 2);
    facadePanel(g, f, x, spring, y - 0.025, 0.26, 0.09, "#a0aeb4");
  }
  for (const y of [spring + 1.5, spring + 3, spring + 4.5, spring + 6]) {
    const span = 2 * half * Math.sqrt(1 - ((y - spring) / (crown - spring)) ** 2);
    g.block(f, 0, y, 0.26, span, 0.095, 0.055, "#a1aeb0");
  }
  for (const side of [-1, 1]) {
    const u = side === 1 ? half - 2.15 : -half + 0.17;
    g.block(f, u, spring / 2, depth / 2, 0.34, spring, depth, plinth);
    if (side === 1) {
      for (let i = 0; i < 16; i++) {
        const v = 1.6 + i * 4.55;
        g.block(f, u + 0.19, 2.55, v, 0.071, 2.92, 2.32, "#637578");
        g.block(f, u + 0.23, 2.55, v, 0.06, 2.92, 0.075, "#b8b8af");
        g.block(f, half - 0.2, 1.94, v - 1.1, 0.27, 3.88, 0.37, "#b4b2a5");
        g.strut(f.p(half - 0.2, 3.82, v - 1.1), f.p(half - 4, 6.35, v - 1.1), 0.22, "#a5a7a0");
      }
      g.block(f, half - 1.15, spring - 0.11, depth / 2 - 0.23, 2.3, 0.22, depth + 0.46, steel);
    }
  }
  facadePanel(g, f, 0, 0, spring, depth - 0.05, 45, plinth);
  // 门位在 OSM 的北侧记录，正门上方平台挡墙与屋面之间为玻璃一整跨。
  g.block(f, 0, poolPlatform - 0.22, -3.52, 45, 0.44, 7.55, "#c1b8a9");
  facadePanel(g, f, 0, 0, poolPlatform, -7.12, 45, plinth);
  for (let i = 0; i < 25; i++) {
    const x = -21.6 + i * 1.8;
    g.block(f, x, 2, -7.2, 0.044, 4.0, 0.065, "#928b81");
  }
  const [, entry, entryWidth, entryTop, entryBottom, entryHeight] = poolThreshold;
  g.block(f, entry, entryHeight / 2, -(entryTop + entryBottom) / 2, entryWidth,
    entryHeight, entryBottom - entryTop, "#c1bdb2");
  facadePanel(g, f, entry, entryHeight, 2.63, -7.24, 4.21, "#445d65");
  for (const x of [-2.1, -0.7, 0.7, 2.1])
    facadePanel(g, f, entry + x, entryHeight, 2.63, -7.33, 0.12, "#bbc1b9");
  g.block(f, entry, 2.18, -7.34, 4.2, 0.11, 0.11, "#bbc1b9");
  for (const flight of poolStairs) {
    stairFlight(g, flight);
    const [, x, width, top, bottom] = flight;
    for (const sign of [-1, 1]) {
      const u = x + sign * width / 2;
      rail(g, f, u, -bottom + 0.25, 0.17, u, -top - 0.19, poolPlatform);
      if (width > 4)
        g.verts(g.shell, [f.p(u, 0.14, -bottom), f.p(u, poolPlatform, -top), f.p(u, 0, -top)], "#b6aca0");
    }
  }
  for (const [a, b] of poolRailSections)
    rail(g, f, a, -7.25, poolPlatform, b, -7.25, poolPlatform);
}

function sportsApron(g) {
  const f = frame(710.1, 593, 0.0377);
  patch(g, f, 0, 22.5, 156, 45, 0.029, "#bab7af");
  patch(g, f, 0, 14, 155.7, 27.8, 0.03, "#96968e");
  patch(g, f, 7, 1.1, 150, 2.1, 0.034, "#b8af9d");
  for (const u of [-53, -44, -18, 11, 37, 60]) {
    for (let i = 0; i < 5; i++)
      stripe(g, f, u + i * 2.55, 15.2, u + i * 2.55, 20.2, 0.09, "#c2c0ac", 0.036);
  }
  for (const x of [-51.25, -34.3, -19, 1.25, 18.8, 39.5, 61.4])
    stripe(g, f, x, 0, x, 31, 0.043, "#9b9992", 0.033);
  for (const z of [3.4, 8.2, 13.1, 18.5, 24.2, 30.6])
    stripe(g, f, -78, z, 78, z, 0.045, "#aaa59b", 0.033);
  // 两馆间架空平台覆盖底层独立通道，北侧有少量支柱和连续金属护栏。
  const bridge = frame(704.5, 631.05, 0.0377);
  g.block(bridge, 0, 3.84, 0, 28.2, 0.42, 3.1, "#bdb8ac");
  for (const u of [-13.7, -6.85, 0, 6.85, 13.7])
    g.block(bridge, u, 1.82, -1.1, 0.44, 3.64, 0.47, "#b9b7a9");
  rail(g, bridge, -14.08, -1.48, 4.05, 14.08, -1.48, 4.05);
}

function sportsSign(scene, name, corners) {
  // 纯几何检查可在没有浏览器画布的 Node 环境中运行。
  if (typeof document === "undefined") return;

  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  ctx.font = "bold 92px Songti SC, SimSun, serif";
  ctx.fillStyle = "#dbc690";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(name, 256, 66, 474);
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  const geom = new T.BufferGeometry();
  geom.setAttribute("position", new T.Float32BufferAttribute(corners.flat(), 3));
  geom.setAttribute("uv", new T.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2));
  geom.setIndex([0, 1, 2, 0, 2, 3]);
  geom.computeVertexNormals();
  const mesh = new T.Mesh(geom, new T.MeshLambertMaterial({ map: texture, transparent: true }));
  mesh.name = name;
  scene.add(mesh);
}

export function addSportsDetail(scene) {
  for (const [name, make] of [
    ["蓝色田径场与足球内场", athletics],
    ["运动场西看台", bleachers],
    ["篮球网球排球与小足球场", trainingCourts],
    ["体育馆折面屋面与北入口", gym],
    ["游泳馆拱顶与北入口", pool],
    ["两馆前场与架空平台", sportsApron],
  ]) {
    const g = primitives(),
      group = new T.Group();
    group.name = name;
    make(g);
    g.build(group);
    scene.add(group);
  }
  sportsSign(scene, "北航体育馆", [
    gymNorth.p(11.93, 1.75, -8.08), gymNorth.p(1.02, 1.75, -8.08),
    gymNorth.p(1.02, 3.08, -5.83), gymNorth.p(11.93, 3.08, -5.83),
  ]);
  sportsSign(scene, "游 泳 馆", [
    poolNorth.p(-7.2, 2.65, -7.28), poolNorth.p(-13.1, 2.65, -7.28),
    poolNorth.p(-13.1, 3.78, -7.28), poolNorth.p(-7.2, 3.78, -7.28),
  ]);
}

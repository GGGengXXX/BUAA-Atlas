import * as T from "three";
import { mappedDoors } from "../../data/entrances.js";

// 北航资料记载地上三层。立面尺寸、攀岩墙与屋顶构架按东南角实景照片估计。
// https://www.720yun.com/vr/b9ejzgwnvv6?s=15110305
// https://m.thepaper.cn/newsDetail_forward_2567683
// https://zwb.buaa.edu.cn/info/1308/3500.htm
// https://www.buaa.edu.cn/info/1065/1757.htm
// https://www.buaa.edu.cn/info/1065/1756.htm
const ID = "1105974658";
const W = Math.hypot(59.4, 1.4),
  D = Math.hypot(51.9, 1.2);
const yaw = Math.atan2(1.4, 59.4),
  PI = Math.PI;
const wallColor = "#dce2e7",
  mullion = "#353f48";
const painted = "#a6afb7",
  darkGlass = "#3f535e";

function canvasMap(w, h, draw) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d"), w, h);
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function wallFinish() {
  // 白色铝板之间有细水平缝，与窄竖窗的深色收边形成对比。
  const tex = canvasMap(128, 256, (g, w, h) => {
    const grad = g.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, "#eef1f4");
    grad.addColorStop(1, "#dce2e8");
    g.fillStyle = grad;
    g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 32) {
      g.fillStyle = "#8a949e";
      g.fillRect(0, y, w, 1.45);
      g.fillStyle = "#f7f8fa";
      g.fillRect(0, y + 1.45, w, 1.0);
    }
    g.fillStyle = "#939fa9";
    g.fillRect(0, 0, 1.2, h);
  });
  return new T.MeshStandardMaterial({
    map: tex,
    color: "#fff",
    roughness: 0.57,
    metalness: 0.11,
  });
}

function curtainFinish() {
  const tex = canvasMap(96, 256, (g, w, h) => {
    const sky = g.createLinearGradient(0, 0, w, h);
    sky.addColorStop(0, "#829eae");
    sky.addColorStop(0.45, "#617e91");
    sky.addColorStop(0.76, "#506978");
    sky.addColorStop(1, "#3b4e5b");
    g.fillStyle = sky;
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 5; i++) {
      g.fillStyle = "rgba(213,222,216,.09)";
      g.fillRect(i * 22, 0, 3, h);
    }
    for (const y of [53, 109, 170, 221]) {
      g.fillStyle = "#455961";
      g.fillRect(0, y, w, 1.8);
    }
  });
  return new T.MeshStandardMaterial({
    map: tex,
    roughness: 0.32,
    metalness: 0.17,
  });
}

function directory() {
  return new T.MeshBasicMaterial({
    map: canvasMap(256, 472, (g, w, h) => {
      g.fillStyle = "#37474a";
      g.fillRect(0, 0, w, h);
      g.fillStyle = "#f8edcf";
      g.font = 'bold 39px "Microsoft YaHei",sans-serif';
      g.fillText("北区食堂", 22, 70);
      g.font = "15px Arial";
      g.fillText("NORTH DINING HALL", 24, 100);
      const listing = [
        ["3F", "璟采 · 花间围炉 · 南时羽"],
        ["2F", "学六食堂"],
        ["1F", "学五食堂"],
        ["B1", "学三食堂"],
      ];
      listing.forEach(([n, s], i) => {
        const y = 167 + i * 77;
        g.fillStyle = "#d5b66f";
        g.font = "bold 36px Arial";
        g.fillText(n, 23, y);
        g.fillStyle = "#eef1df";
        g.font = (i === 0 ? "13px" : "23px") + ' "Microsoft YaHei",sans-serif';
        g.fillText(s, 85, y - 3);
        g.fillStyle = "#677c7c";
        g.fillRect(20, y + 16, w - 40, 1);
      });
    }),
  });
}

export function addNorthDining(scene) {
  const root = new T.Group();
  root.name = "北区食堂 · 新北区";
  root.position.set(312.2, 0, 160.8);
  root.rotation.y = yaw;
  scene.add(root);
  const boxGeo = new T.BoxGeometry(),
    sphere = new T.SphereGeometry(1, 10, 7);
  const rod = new T.CylinderGeometry(1, 1, 1, 12);
  const shade = new T.ConeGeometry(1, 1, 14, 1, true);
  const grip = new T.IcosahedronGeometry(1, 0);
  const plane = new T.PlaneGeometry(1, 1);
  const matte = new T.MeshStandardMaterial({ color: "white", roughness: 0.84 });
  const metal = new T.MeshStandardMaterial({
    color: "white",
    roughness: 0.48,
    metalness: 0.21,
  });
  const glass = new T.MeshStandardMaterial({
    color: "#708a9a",
    transparent: true,
    opacity: 0.31,
    depthWrite: false,
    side: T.DoubleSide,
    roughness: 0.18,
  });
  const lamp = new T.MeshBasicMaterial({ color: "white" });
  const cladding = wallFinish(),
    curtain = curtainFinish(),
    sign = directory();
  const batches = new Map(),
    obj = new T.Object3D();
  function add(
    geometry,
    material,
    tint,
    x,
    y,
    z,
    w,
    h,
    d,
    ry = 0,
    rx = 0,
    rz = 0,
  ) {
    const key = geometry.id + "/" + material.id;
    if (!batches.has(key)) batches.set(key, { geometry, material, items: [] });
    obj.position.set(x, y, z);
    obj.scale.set(w, h, d);
    obj.rotation.set(rx, ry, rz, "YXZ");
    obj.updateMatrix();
    batches.get(key).items.push([obj.matrix.clone(), new T.Color(tint)]);
  }
  function box(x, y, z, w, h, d, tint, finish = matte) {
    add(boxGeo, finish, tint, x, y, z, w, h, d);
  }
  // In each facade's coordinates, u increases towards the viewer's right and
  // v increases outwards. The entrances come from the same OSM nodes as walks.
  function frame(x, z, angle, len) {
    const c = Math.cos(angle),
      s = Math.sin(angle);
    return {
      len,
      angle,
      pt: (u, v) => [x + c * u + s * v, z - s * u + c * v],
      along: (X, Z) => (X - x) * c - (Z - z) * s,
      block(u, y, v, w, h, d, tint, mat = matte, tilt = 0) {
        const [X, Z] = this.pt(u, v);
        add(boxGeo, mat, tint, X, y, Z, w, h, d, angle, tilt);
      },
      panel(u, y, v, w, h, mat) {
        const [X, Z] = this.pt(u, v);
        add(plane, mat, "#fff", X, y, Z, w, h, 1, angle);
      },
    };
  }
  const south = frame(0, 0, 0, W),
    east = frame(W, 0, PI / 2, D),
    north = frame(W, -D, PI, W),
    west = frame(0, -D, -PI / 2, D);
  const faces = [south, east, north, west];
  const doors = new Map(faces.map((f) => [f, []]));
  for (const [X, Z, bearing] of mappedDoors[ID]) {
    const f = Math.abs(bearing) < 45 ? south : bearing > 0 ? east : west;
    const dx = X - 312.2,
      dz = Z - 160.8;
    doors
      .get(f)
      .push(
        f.along(
          dx * Math.cos(yaw) - dz * Math.sin(yaw),
          dx * Math.sin(yaw) + dz * Math.cos(yaw),
        ),
      );
  }
  const slabTop = 3.7,
    roof = 14.0;
  box(W / 2, 0.09, -D / 2, W, 0.18, D, "#a3a7a0");
  box(W / 2, slabTop, -D / 2, W, 0.31, D, wallColor);
  box(W / 2, roof - 0.13, -D / 2, W, 0.26, D, wallColor);
  box(W / 2, roof + 0.015, -D / 2, W - 0.34, 0.035, D - 0.34, "#acb2b8");
  // Interior depth continues behind the shopfront. Staggered tables, white
  // ceiling services and wire pendant lamps are visible from the doors.
  box(W / 2, 1.88, -D / 2, W - 16.0, 3.55, D - 15.6, "#666d6e");
  for (const f of faces) {
    const northFace = f === north;
    const centers = doors.get(f).sort((a, b) => a - b);
    // 南侧底层为内凹的长玻璃面。东侧攀岩墙两旁以深灰铝板为主，入口处仍设玻璃门。
    const start = northFace ? 4.7 : f === east ? 4.3 : 5.2;
    const end = f.len - start;
    const step = f === east ? 2.7 : 1.35,
      lower = 3.49;
    const plinth = f === east || f === south ? "#aeb8c3" : "#c3c8c9";
    f.block(start / 2, 1.87, -0.16, start, 3.44, 0.39, plinth, cladding);
    f.block(
      (end + f.len) / 2,
      1.87,
      -0.16,
      start,
      3.44,
      0.39,
      plinth,
      cladding,
    );
    function eastPlinth(a, b) {
      if (b - a < 0.018) return;
      const mid = (a + b) / 2;
      f.block(mid, 1.85, -0.18, b - a - 0.012, lower, 0.17, plinth, metal);
      f.block(mid, 2.84, -0.091, b - a, 0.022, 0.018, "#788594", metal);
    }
    for (let u = start; u < end; u += step) {
      const w = Math.min(step, end - u),
        mid = u + w / 2;
      if (f === east) {
        let edge = u;
        for (const door of centers) {
          eastPlinth(edge, Math.min(u + w, door - 1.58));
          edge = Math.max(edge, door + 1.58);
        }
        eastPlinth(edge, u + w);
        continue;
      }
      if (centers.some((c) => Math.abs(mid - c) < 1.47)) continue;
      f.block(mid, 1.85, -0.74, w, lower, 0.023, "#ffffff", glass);
      f.block(u, 1.85, -0.72, 0.06, lower, 0.075, mullion, metal);
      f.block(mid, 2.83, -0.72, w, 0.036, 0.074, mullion, metal);
      f.block(mid, 0.29, -0.72, w, 0.045, 0.074, mullion, metal);
      if (Math.floor(u / step) % 6 === 3) {
        f.block(
          mid,
          1.43,
          -0.6,
          w * 0.89,
          0.86,
          0.045,
          darkGlass,
          metal,
          -0.19,
        );
        f.block(mid, 1.03, -0.5, w * 0.89, 0.034, 0.046, mullion, metal);
      }
    }
    for (const u of centers) {
      const width = 3.15;
      f.block(u, 1.84, -0.74, width, 3.43, 0.024, "#ffffff", glass);
      for (const offset of [-width / 2, -1.04, 0, 1.04, width / 2])
        f.block(u + offset, 1.84, -0.69, 0.061, 3.45, 0.089, mullion, metal);
      for (const y of [0.24, 2.59, 3.48])
        f.block(u, y, -0.7, width, 0.075, 0.094, mullion, metal);
      for (const du of [-0.126, 0.126])
        f.block(u + du, 1.22, -0.59, 0.038, 0.62, 0.064, "#d2d3c6", metal);
      f.block(u, 3.55, -0.24, width + 0.34, 0.12, 1.14, painted, metal);
      f.block(u, 0.118, -0.27, width + 0.32, 0.093, 1.12, "#b4b7ad");
      f.block(u, 0.14, -0.06, 1.79, 0.018, 0.58, "#767b70");
      f.block(u + 2.21, 0.88, -0.36, 0.5, 1.52, 0.11, "#536569", metal);
      f.panel(u + 2.21, 0.89, -0.295, 0.45, 0.84, sign);
      for (const du of [-0.17, 0.17])
        f.block(
          u + 2.21 + du,
          0.22,
          -0.38,
          0.052,
          0.26,
          0.34,
          "#52605d",
          metal,
        );
    }
    f.block(f.len / 2, 3.62, -0.34, f.len, 0.23, 0.86, wallColor);
    for (let u = 2.4; u < f.len; u += 2.95) {
      f.block(u, 3.486, -0.33, 0.085, 0.018, 0.085, "#fbecd0", lamp);
    }
    // Slit-window spandrels and their top-hung opening lights on the three
    // panelled sides. The opposite garden elevation has deep metal fins.
    const bays = northFace ? 36 : Math.round(f.len / 2.85);
    const bay = f.len / bays;
    for (let i = 0; i < bays; i++) {
      const u = (i + 0.5) * bay;
      const slot = northFace ? bay - 0.1 : 0.55;
      f.block(u, 8.83, -0.2, slot, 9.31, 0.055, "#ffffff", curtain);
      if (northFace) {
        f.block(i * bay, 8.85, 0.19, 0.11, 9.45, 0.84, "#adb7b7", metal);
      } else {
        const repeat = bay - slot;
        if (i === 0)
          f.block(
            repeat / 4,
            8.84,
            -0.055,
            repeat / 2,
            9.5,
            0.23,
            "#ffffff",
            cladding,
          );
        const w = i === bays - 1 ? repeat / 2 : repeat;
        f.block(
          u + slot / 2 + w / 2,
          8.84,
          -0.055,
          w,
          9.5,
          0.23,
          "#ffffff",
          cladding,
        );
      }
      for (const y of [5.85, 10.64]) {
        if ((i + (y > 8 ? 1 : 0)) % 5 !== 2) continue;
        f.block(
          u,
          y,
          -0.077,
          slot * 0.89,
          1.03,
          0.036,
          "#829ca4",
          metal,
          -0.235,
        );
        f.block(
          u,
          y - 0.49,
          0.045,
          slot * 0.91,
          0.038,
          0.041,
          "#5b6b6e",
          metal,
        );
      }
    }
    f.block(f.len / 2, 3.995, -0.005, f.len, 0.65, 0.35, wallColor, metal);
    f.block(f.len / 2, 13.64, -0.005, f.len, 0.64, 0.35, wallColor, metal);
    if (northFace) {
      for (const u of [0.12, f.len - 0.12])
        f.block(u, 8.83, 0.11, 0.22, 9.61, 1.0, wallColor, metal);
      for (const y of [4.12, 13.53])
        f.block(f.len / 2, y, 0.15, f.len, 0.16, 0.99, painted, metal);
    }
    for (let u = 0.11; u < f.len; u += 2.88)
      f.block(u, roof + 0.43, -0.13, 0.035, 0.88, 0.035, mullion, metal);
    for (const y of [roof + 0.36, roof + 0.86])
      f.block(f.len / 2, y, -0.13, f.len, 0.035, 0.035, painted, metal);
  }
  // End walls stop at the OSM corners rather than extending half a bay beyond.
  // Ground-floor curtain walls have a real room, with soft ceiling light.
  function table(f, u, v, index) {
    const [x, z] = f.pt(u, v);
    add(boxGeo, matte, "#c6b38d", x, 0.88, z, 1.26, 0.068, 0.76, f.angle);
    for (const s of [-1, 1]) {
      const [X, Z] = f.pt(u + s * 0.49, v);
      add(rod, metal, "#71756a", X, 0.54, Z, 0.034, 0.65, 0.034);
    }
    for (const offset of [-0.7, 0.7]) {
      const [X, Z] = f.pt(u, v + offset);
      add(
        sphere,
        matte,
        index % 3 === 0 ? "#738a9a" : "#dad7c6",
        X,
        0.57,
        Z,
        0.28,
        0.068,
        0.24,
        f.angle,
      );
      const dir = Math.sign(offset);
      const [bx, bz] = f.pt(u, v + offset + 0.18 * dir);
      add(
        boxGeo,
        matte,
        index % 3 === 0 ? "#708794" : "#d8d4c3",
        bx,
        0.746,
        bz,
        0.4,
        0.3,
        0.057,
        f.angle,
        dir * 0.1,
      );
      for (const side of [-1, 1]) {
        const [lx, lz] = f.pt(u + side * 0.16, v + offset);
        add(rod, metal, "#796b52", lx, 0.376, lz, 0.024, 0.35, 0.024);
      }
    }
  }
  for (const f of faces) {
    for (let u = 4.4; u < f.len - 4.0; u += 3.15) {
      if (doors.get(f).some((d) => Math.abs(d - u) < 2.15)) continue;
      table(f, u, -2.6, Math.floor(u));
      table(f, u, -5.45, Math.floor(u * 3));
      if (Math.floor(u) % 3 !== 0) continue;
      const [x, z] = f.pt(u, -3.15);
      add(rod, metal, "#565848", x, 3.15, z, 0.012, 0.7, 0.012);
      add(shade, matte, "#dbb252", x, 2.79, z, 0.198, 0.36, 0.198);
      add(rod, lamp, "#ffeac5", x, 2.624, z, 0.151, 0.016, 0.151);
    }
  }
  // 东侧屋顶高架自东南角退进。照片可见铝板端墙、数个开敞跨及横向梁。
  // https://image.thepaper.cn/depository/image/11/654/553.jpg
  const roofFrameStart = 11.4,
    roofFrameEnd = D - 0.85,
    outerFrame = -1.12,
    innerFrame = -10.35,
    frameTop = roof + 3.05,
    frameFinish = "#e4e8eb";
  function cladFrame(a, b, v) {
    east.block(
      (a + b) / 2, roof + 1.48, v - 0.075, b - a, 2.96, 0.35,
      "#aab5bd", metal,
    );
    const count = Math.ceil((b - a) / 1.22);
    const pitch = (b - a) / count;
    for (let i = 0; i < count; i++)
      for (let row = 0; row < 3; row++)
        east.block(
          a + (i + 0.5) * pitch, roof + 0.98 * (row + 0.5), v + 0.1,
          pitch - 0.018, 0.966, 0.04, frameFinish, metal,
        );
  }
  for (const [a, b] of [
    [roofFrameStart, 21.9],
    [28.0, 28.96],
    [35.95, 36.91],
    [40.1, 41.06],
    [43.0, roofFrameEnd],
  ]) cladFrame(a, b, outerFrame);
  const frameCenter = (roofFrameStart + roofFrameEnd) / 2;
  const frameDepth = outerFrame - innerFrame;
  const frameDepthCenter = (outerFrame + innerFrame) / 2;
  for (const v of [outerFrame, innerFrame])
    east.block(
      frameCenter, frameTop, v, roofFrameEnd - roofFrameStart,
      0.31, 0.41, frameFinish, metal,
    );
  for (const u of [roofFrameStart + 0.14, roofFrameEnd - 0.14])
    east.block(u, roof + 1.47, frameDepthCenter, 0.28, 2.94, frameDepth, wallColor, cladding);
  for (const u of [21.7, 28.5, 36.45, 40.56])
    east.block(u, roof + 1.48, innerFrame, 0.28, 2.96, 0.33, frameFinish, metal);
  for (let u = roofFrameStart + 0.26; u < roofFrameEnd; u += 1.04)
    east.block(u, frameTop - 0.12, frameDepthCenter, 0.13, 0.25, frameDepth, frameFinish, metal);

  // 屋顶设备按施工照片概括成体块。
  for (const [x, z, w, d] of [
    [W * 0.27, -D * 0.32, 6, 4.5],
    [W * 0.68, -D * 0.41, 8.3, 5.2],
    [W * 0.51, -D * 0.7, 7.6, 4.8],
  ]) {
    box(x, 14.79, z, w, 1.52, d, "#bcc2ba", metal);
    for (let n = 0; n < 6; n++)
      box(
        x,
        14.29 + n * 0.18,
        z + d / 2 + 0.018,
        w - 0.4,
        0.044,
        0.027,
        "#787f78",
      );
  }
  for (let i = 0; i < 7; i++) {
    box(13.65 + i * 4.3, 14.45, -24, 1.19, 0.79, 12.4, "#bdc4c1", metal);
    for (let k = 0; k < 4; k++)
      box(
        13.65 + i * 4.3,
        14.85,
        -28.5 + k * 2.9,
        1.2,
        0.035,
        0.047,
        "#8c9b99",
        metal,
      );
  }
  // 东入口以北是折面攀岩墙，北端接两条较低的浅灰直道。
  // https://image.thepaper.cn/depository/image/11/654/567.jpg
  // https://image.thepaper.cn/depository/image/11/654/569.jpg
  const start = 13.6,
    width = 21.1;
  const cols = 8,
    rows = 5,
    rock = [],
    uv = [],
    boltPositions = [];
  const tops = [10.84, 10.84, 10.91, 11.31, 11.52, 11.03, 10.16, 10, 10];
  const lean = [0.37, 1.08, 1.74, 2.66, 3.18, 2.12, 0.47, 0.47, 0.47];
  function depthAt(a, b) {
    const column = Math.round(a * cols);
    const fold = column < 6 ? Math.sin(PI * b) * Math.sin(PI * a * 4) * 0.38 : 0;
    return 0.37 + (lean[column] - 0.37) * b + fold;
  }
  function elevationAt(a, b) {
    return 0.14 + b * tops[Math.round(a * cols)];
  }
  function point(a, b) {
    const [x, z] = east.pt(start + width * a, depthAt(a, b));
    return [x, elevationAt(a, b), z];
  }
  function triangle(a, b, c) {
    for (const p of [a, b, c]) {
      rock.push(...point(...p));
      uv.push(...p);
    }
  }
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < cols; i++) {
      const a = i / cols,
        b = j / rows,
        c = (i + 1) / cols,
        d = (j + 1) / rows;
      triangle([a, b], [c, b], [a, d]);
      triangle([c, b], [c, d], [a, d]);
    }
  const rockMap = canvasMap(896, 448, (g, w, h) => {
    g.fillStyle = "#d2d4d4";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#245898";
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(w * 0.23, 0);
    g.bezierCurveTo(w * 0.28, h * 0.39, w * 0.48, h * 0.35, w * 0.52, h * 0.8);
    g.bezierCurveTo(w * 0.53, h * 0.9, w * 0.57, h * 0.89, w * 0.61, h * 0.84);
    g.bezierCurveTo(w * 0.52, h * 1.02, w * 0.47, h * 0.88, w * 0.43, h * 0.74);
    g.bezierCurveTo(w * 0.36, h * 0.56, w * 0.21, h * 0.63, w * 0.16, h * 0.57);
    g.bezierCurveTo(w * 0.09, h * 0.52, w * 0.04, h * 0.53, 0, h * 0.58);
    g.fill();
    g.fillStyle = "#5098b8";
    g.beginPath();
    g.moveTo(w * 0.61, 0);
    g.lineTo(w * 0.75, 0);
    g.lineTo(w * 0.75, h * 0.82);
    g.bezierCurveTo(w * 0.69, h * 0.86, w * 0.61, h * 0.77, w * 0.59, h * 0.66);
    g.bezierCurveTo(w * 0.53, h * 0.56, w * 0.63, h * 0.21, w * 0.61, 0);
    g.fill();
    g.fillStyle = "#245898";
    g.beginPath();
    g.moveTo(w * 0.616, h);
    g.quadraticCurveTo(w * 0.67, h * 0.87, w * 0.75, h * 0.9);
    g.lineTo(w * 0.75, h);
    g.fill();
    g.fillStyle = "#dddfe1";
    g.fillRect(w * 0.75, 0, w * 0.25, h);
    for (let y = 4; y < h; y += 13)
      for (let x = 4; x < w; x += 13) {
        g.fillStyle = "#425359";
        g.fillRect(x + (y % 2) * 4, y, 1.4, 1.4);
      }
    g.strokeStyle = "rgba(77,81,79,.34)";
    g.lineWidth = 1.15;
    for (let r = 0; r < rows; r++)
      for (let k = 0; k < 6; k++) {
        const x = (k * w) / cols,
          y = (r * h) / rows;
        g.strokeRect(x, y, w / cols, h / rows);
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x + w / cols, y + h / rows);
        g.stroke();
      }
    g.fillStyle = "#8c6662";
    g.fillRect(w * 0.875 - 0.85, 0, 1.7, h);
  });
  const geom = new T.BufferGeometry();
  geom.setAttribute("position", new T.Float32BufferAttribute(rock, 3));
  geom.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  geom.computeVertexNormals();
  const rockMesh = new T.Mesh(
    geom,
    new T.MeshStandardMaterial({
      map: rockMap,
      side: T.DoubleSide,
      roughness: 0.91,
    }),
  );
  rockMesh.castShadow = rockMesh.receiveShadow = true;
  root.add(rockMesh);
  // 攀岩点的深度和高度都在三角面内插值，贴合折面与起伏的上缘。
  function facet(a, b, sample) {
    const x = Math.min(a * cols, cols - 0.0001),
      y = Math.min(b * rows, rows - 0.0001);
    const i = Math.floor(x),
      j = Math.floor(y),
      u = x - i,
      v = y - j;
    const d00 = sample(i / cols, j / rows),
      d01 = sample(i / cols, (j + 1) / rows),
      d10 = sample((i + 1) / cols, j / rows),
      d11 = sample((i + 1) / cols, (j + 1) / rows);
    return u + v <= 1
      ? d00 + (d10 - d00) * u + (d01 - d00) * v
      : d11 + (d01 - d11) * (1 - u) + (d10 - d11) * (1 - v);
  }
  let seed = 2049;
  function rand() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const colors = [
    "#cf5b51",
    "#c29725",
    "#606e85",
    "#e3b834",
    "#b26488",
    "#87949d",
    "#b75b3c",
  ];
  for (let i = 0; i < 260; i++) {
    const a = 0.012 + 0.976 * rand(),
      b = 0.025 + 0.952 * rand(),
      d = facet(a, b, depthAt),
      y = facet(a, b, elevationAt);
    const [x, z] = east.pt(start + width * a, d + 0.047);
    const lane = a >= 0.75;
    const smallHold = lane ? 0.085 + rand() * 0.052 : 0.045 + rand() * 0.076;
    const r = !lane && i % 41 === 0 ? 0.25 : smallHold;
    add(
      grip,
      matte,
      lane ? "#9d554e" : colors[i % colors.length],
      x,
      y,
      z,
      r * 0.8,
      r * (0.65 + rand()),
      r * 1.26,
      rand(),
      rand(),
    );
    if (i % 7 === 0) boltPositions.push([x + 0.04, y, z]);
  }
  for (const [x, y, z] of boltPositions)
    add(sphere, metal, "#424d4d", x, y, z, 0.014, 0.014, 0.014);
  for (const batch of batches.values()) {
    const mesh = new T.InstancedMesh(
      batch.geometry,
      batch.material,
      batch.items.length,
    );
    batch.items.forEach(([matrix, tint], i) => {
      mesh.setMatrixAt(i, matrix);
      mesh.setColorAt(i, tint);
    });
    mesh.receiveShadow = true;
    mesh.castShadow = batch.material !== glass && batch.material !== lamp;
    root.add(mesh);
  }
  return root;
}

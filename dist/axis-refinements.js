import * as T from "./vendor/three.module.min.js";

// Original reconstructions from 2022 completion photos and the landscape plan:
// https://www.yuanyebei.com/bbs/forum.php?mod=viewthread&tid=20898
// In the team's photographs 7–9 (entrance and cross plaque), 17 (bronze seal)
// and 24–26 (flag platform), the grass, paving, axis light and three-sided
// platform can be located relative to one another. The seal diameter is given
// explicitly as 6 m. Other positions and sizes are registered to the project's
// existing twin OSM walks and lawn, not surveyed point coordinates.
// https://zwb.buaa.edu.cn/info/1368/3986.htm
// https://news.buaa.edu.cn/info/1002/23090.htm (Shen Yuan's sixteen-character inscription)
const origin = [945.05, 266.05];
const yaw = Math.atan2(3.55, 97.7);
function world(x, z) {
  return [
    origin[0] + Math.cos(yaw) * x + Math.sin(yaw) * z,
    origin[1] - Math.sin(yaw) * x + Math.cos(yaw) * z,
  ];
}

export const axisCulturePoints = {
  flag: world(3.9, 0),
  seal: world(48.7, 0),
  schoolSpirit: world(88.65, 0),
  coordinatePlaque: world(100.6, 0),
};

export const axisBarriers = [
  [88.65, 0, 1.12, 6.31],
  [3.9 + 2.5, 0, 0.34, 8.65],
  [3.9, 4.16, 5.38, 0.35],
  [3.9, -4.16, 5.38, 0.35],
  [3.9, 0, 0.22, 0.22],
].map(([x, z, w, d]) => ({
  points: [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ].map(([i, j]) => world(x + (i * w) / 2, z + (j * d) / 2)),
}));
export function axisPlatformFloor(x, z) {
  const dx = x - origin[0],
    dz = z - origin[1],
    u = Math.cos(yaw) * dx - Math.sin(yaw) * dz - 3.9,
    v = Math.sin(yaw) * dx + Math.cos(yaw) * dz;
  if (Math.abs(v) > 4.2 || u > 2.6 || u < -3.24) return 0;
  return u < -3.0 ? 0.155 : u < -2.6 ? 0.265 : 0.445;
}
function canvasMap(width, height, draw) {
  const c = document.createElement("canvas");
  c.width = width;
  c.height = height;
  draw(c.getContext("2d"), width, height);
  const texture = new T.CanvasTexture(c);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}
function textureNoise(ctx, w, h, count, seed, opacity = 0.09) {
  for (let i = 0; i < count; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const x = ((seed & 65535) / 65536) * w,
      y = ((seed >>> 16) / 65536) * h;
    ctx.fillStyle =
      i % 3 === 0
        ? "rgba(245,234,207," + opacity + ")"
        : "rgba(29,35,37," + opacity + ")";
    ctx.fillRect(x, y, 1 + (i % 4) * 0.62, 1);
  }
}
function coordinatesMap() {
  return canvasMap(1024, 1024, (c, w, h) => {
    const bronze = c.createLinearGradient(0, h, w, 0);
    bronze.addColorStop(0, "#746858");
    bronze.addColorStop(0.34, "#867966");
    bronze.addColorStop(0.79, "#ae9a7b");
    bronze.addColorStop(1, "#90806b");
    c.fillStyle = bronze;
    c.fillRect(0, 0, w, h);
    textureNoise(c, w, h, 18000, 551);
    function rule(x0, y0, x1, y1) {
      c.lineWidth = 2;
      c.strokeStyle = "#514b42";
      c.beginPath();
      c.moveTo(x0 + 1, y0 + 2);
      c.lineTo(x1 + 1, y1 + 2);
      c.stroke();
      c.strokeStyle = "#c0aa82";
      c.beginPath();
      c.moveTo(x0, y0);
      c.lineTo(x1, y1);
      c.stroke();
    }
    for (const x of [10, 442, 488, 536, 582, 1014]) {
      rule(x, 10, x, 442);
      rule(x, 582, x, 1014);
    }
    for (const y of [10, 442, 488, 536, 582, 1014]) {
      rule(10, y, 442, y);
      rule(582, y, 1014, y);
    }
    for (const x of [488, 536]) rule(x, 10, x, 1014);
    for (const y of [488, 536]) {
      rule(10, y, 488, y);
      rule(536, y, 1014, y);
    }
    for (const x of [12, 585])
      for (const y of [12, 585]) {
        const patina = c.createLinearGradient(x, y, x + 424, y + 424);
        patina.addColorStop(0, "rgba(43,49,48,.34)");
        patina.addColorStop(0.6, "rgba(72,64,50,.11)");
        patina.addColorStop(1, "rgba(49,54,54,.21)");
        c.fillStyle = patina;
        c.fillRect(x + 3, y + 3, 424, 424);
      }
    function text(value, x, y, font, max) {
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.font = font;
      c.fillStyle = "#51483c";
      c.fillText(value, x + 1.7, y + 2.5, max);
      c.fillStyle = "#ccb48a";
      c.fillText(value, x, y, max);
    }
    const han = 'bold 27px "Microsoft YaHei",sans-serif',
      latin = "bold 26px Arial,sans-serif";
    for (const x of [226, 798]) {
      text("东经116°20′48″", x, 467, han, 402);
      text("E 116°20′48″", x, 558, latin, 400);
    }
    for (const y of [211, 793]) {
      c.save();
      c.translate(465, y);
      c.rotate(Math.PI / 2);
      text("N 39°58′58″", 0, 0, latin, 385);
      c.restore();
      c.save();
      c.translate(559, y);
      c.rotate(Math.PI / 2);
      text("北纬39°58′58″", 0, 0, han, 385);
      c.restore();
    }
    [..."教学区中轴线"].forEach((ch, i) =>
      text(ch, 512, 410 + i * 40, 'bold 36px "Microsoft YaHei",sans-serif', 47),
    );
    text("西", 512, 38, han, 44);
    text("WEST", 512, 65, "bold 12px Arial", 43);
    text("EAST", 512, 960, "bold 12px Arial", 43);
    text("东", 512, 990, han, 44);
    text(
      "北京航空航天大学建校七十周年校庆敬制",
      798,
      956,
      'bold 21px "Microsoft YaHei",sans-serif',
      419,
    );
    // Original casting spells this word ANNIVERSERY.
    text(
      "MANUFACTURED FOR THE 70TH ANNIVERSERY OF BEIHANG UNIVERSITY",
      798,
      991,
      "bold 11px Arial",
      416,
    );
  });
}
export function sealMap(lightMask = false) {
  return canvasMap(1024, 1024, (c, w) => {
    c.translate(w / 2, w / 2);
    const bronze = c.createRadialGradient(-103, -131, 36, 0, 0, 513);
    bronze.addColorStop(0, "#82755e");
    bronze.addColorStop(0.67, "#675e50");
    bronze.addColorStop(1, "#746956");
    c.fillStyle = lightMask ? "#000" : bronze;
    c.beginPath();
    c.arc(0, 0, 508, 0, Math.PI * 2);
    c.fill();
    c.save();
    c.clip();
    c.translate(-512, -512);
    if (!lightMask) textureNoise(c, 1024, 1024, 34000, 746);
    c.restore();
    const pale = lightMask ? "#fff" : "#e3cf9b";
    c.strokeStyle = pale;
    c.lineWidth = 5;
    for (const r of [499, 342]) {
      c.beginPath();
      c.arc(0, 0, r, 0, Math.PI * 2);
      c.stroke();
    }
    function arc(s, r, spread, top, font) {
      c.font = font;
      c.fillStyle = pale;
      c.textAlign = "center";
      c.textBaseline = "middle";
      [...s].forEach((ch, i) => {
        c.save();
        const angle = (i / (s.length - 1) - 0.5) * spread;
        c.rotate(top ? angle : -angle);
        c.fillText(ch, 0, top ? -r : r);
        c.restore();
      });
    }
    arc(
      "北京航空航天大学",
      420,
      2.34,
      true,
      'bold 83px "KaiTi","STKaiti","FangSong",serif',
    );
    arc("BEIHANG UNIVERSITY", 422, 2.48, false, "45px Georgia,serif");
    c.fillStyle = pale;
    // The curved rising wing, trailing horizontal bands, pointed flight path
    // and four-point star are visible through the cut-outs of the actual seal.
    c.beginPath();
    c.moveTo(-248, 13);
    c.quadraticCurveTo(-179, -141, -31, -158);
    c.quadraticCurveTo(-123, -107, -91, 13);
    c.closePath();
    c.fill();
    c.beginPath();
    c.moveTo(58, 15);
    c.quadraticCurveTo(101, -86, 151, -77);
    c.quadraticCurveTo(235, -53, 245, 15);
    c.closePath();
    c.fill();
    function shape(p) {
      c.beginPath();
      p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
      c.closePath();
      c.fill();
    }
    shape([
      [-248, 24],
      [-43, 24],
      [-54, 42],
      [-257, 42],
    ]);
    shape([
      [-260, 55],
      [-66, 55],
      [-79, 75],
      [-275, 75],
    ]);
    shape([
      [76, 24],
      [243, 24],
      [255, 43],
      [61, 43],
    ]);
    shape([
      [56, 55],
      [261, 55],
      [276, 75],
      [39, 75],
    ]);
    shape([
      [-105, -66],
      [212, -203],
      [-68, 205],
      [-11, 6],
      [6, -31],
    ]);
    shape([
      [-71, 194],
      [234, -212],
      [-48, 181],
    ]);
    shape([
      [-51, -185],
      [-42, -150],
      [-9, -142],
      [-42, -134],
      [-52, -99],
      [-59, -134],
      [-91, -141],
      [-59, -150],
    ]);
    c.font = "46px Georgia,serif";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText("1952", 0, 268);
  });
}
function spiritMap() {
  return canvasMap(1344, 380, (c, w, h) => {
    const base = c.createLinearGradient(0, 0, w, h);
    base.addColorStop(0, "#d1d3d0");
    base.addColorStop(0.42, "#e0e0db");
    base.addColorStop(1, "#b9bdbb");
    c.fillStyle = base;
    c.fillRect(0, 0, w, h);
    textureNoise(c, w, h, 62000, 419, 0.17);
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.font = 'bold 96px "KaiTi","STKaiti","FangSong",serif';
    function lettering(line, y) {
      [...line].forEach((ch, i) => {
        const x = 127 + (i + (i >= 4 ? 0.36 : 0)) * 143;
        c.fillStyle = "#f1e1b2";
        c.fillText(ch, x - 1, y - 2);
        c.fillStyle = "#927845";
        c.fillText(ch, x + 1, y + 2);
        c.fillStyle = "#b69a61";
        c.fillText(ch, x, y);
      });
    }
    lettering("艰苦朴素勤奋好学", 99);
    lettering("全面发展勇于创新", 238);
    c.font = '42px "KaiTi","STKaiti","FangSong",serif';
    c.fillStyle = "#a0834d";
    c.fillText("沈 元", 1055, 333);
  });
}
function flagMap() {
  return canvasMap(360, 240, (c, w, h) => {
    c.fillStyle = "#d5222b";
    c.fillRect(0, 0, w, h);
    c.fillStyle = "#ffdc43";
    function star(x, y, r, angle) {
      c.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = angle + (i * Math.PI) / 5,
          k = (i % 2 ? 0.382 : 1) * r;
        i
          ? c.lineTo(x + k * Math.cos(a), y + k * Math.sin(a))
          : c.moveTo(x + k * Math.cos(a), y + k * Math.sin(a));
      }
      c.closePath();
      c.fill();
    }
    star(60, 60, 36, -Math.PI / 2);
    for (const [x, y] of [
      [120, 24],
      [144, 48],
      [144, 84],
      [120, 108],
    ])
      star(x, y, 12, Math.atan2(60 - y, 60 - x));
  });
}

export function addAxisRefinements(scene) {
  const group = new T.Group();
  group.name = "星空之路 · 中轴铺装与校风石";
  group.position.set(origin[0], 0, origin[1]);
  group.rotation.y = yaw;
  scene.add(group);
  const blocks = [],
    cylinders = [];
  function block(x, y, z, w, h, d, color) {
    blocks.push([x, y, z, w, h, d, color]);
  }
  function cyl(x, y, z, b, h, color) {
    cylinders.push([x, y, z, b, h, b, color]);
  }
  function addBatch(geometry, entries, material) {
    const mesh = new T.InstancedMesh(geometry, material, entries.length),
      obj = new T.Object3D(),
      tint = new T.Color();
    entries.forEach(([x, y, z, w, h, d, col], i) => {
      obj.position.set(x, y, z);
      obj.scale.set(w, h, d);
      obj.updateMatrix();
      mesh.setMatrixAt(i, obj.matrix);
      mesh.setColorAt(i, tint.set(col));
    });
    mesh.receiveShadow = true;
    mesh.castShadow = true;
    mesh.computeBoundingSphere();
    group.add(mesh);
  }
  function mappedPlane(
    w,
    h,
    texture,
    x,
    y,
    z,
    horizontal = false,
    round = false,
  ) {
    const geo = round
      ? new T.CircleGeometry(w / 2, 112)
      : new T.PlaneGeometry(w, h);
    const m = new T.Mesh(
      geo,
      new T.MeshStandardMaterial({
        map: texture,
        roughness: round ? 0.55 : 0.78,
        metalness: round ? 0.19 : 0.04,
      }),
    );
    m.rotation.order = "YXZ";
    m.rotation.y = Math.PI / 2;
    if (horizontal) m.rotation.x = -Math.PI / 2;
    m.position.set(x, y, z);
    m.receiveShadow = true;
    group.add(m);
    return m;
  }
  // OSM's older independent flagpoint is offset from the axis. On the design
  // team's as-built plan the rebuilt platform abuts the west tip of the lawn.
  const flagX = 3.9;
  block(flagX, 0.28, 0, 5.2, 0.33, 8.4, "#bdc1c1");
  block(flagX - 2.78, 0.16, 0, 0.53, 0.21, 8.35, "#c8c9c6");
  block(flagX - 3.1, 0.09, 0, 0.27, 0.13, 8.35, "#d4d2ca");
  block(flagX + 2.5, 0.65, 0, 0.34, 0.5, 8.65, "#b4b9b7");
  block(flagX + 2.34, 0.49, 0, 0.055, 0.13, 8.3, "#646969");
  for (const side of [-1, 1]) {
    block(flagX, 0.63, side * 4.16, 5.38, 0.54, 0.35, "#b8bbb7");
    block(flagX, 0.5, side * 3.97, 5.19, 0.16, 0.06, "#666a67");
    for (let k = 0; k < 4; k++)
      block(
        flagX - 2.68 - 0.022 * k,
        0.46 + 0.043 * k,
        side * (4.16 + 0.031 * k),
        0.24 + 0.2 * k,
        0.3 + 0.087 * k,
        0.08,
        "#9b9e98",
      );
  }
  for (const y of [0.207, 0.303, 0.451])
    block(flagX - 2.87 + (y - 0.207) * 3, y, 0, 0.52, 0.025, 0.67, "#574f46");
  cyl(flagX, 0.476, 0, 0.4, 0.06, "#5c5b57");
  cyl(flagX, 0.525, 0, 0.3, 0.075, "#6c6a62");
  cyl(flagX, 1.21, 0, 0.137, 1.38, "#726b61");
  cyl(flagX, 8.24, 0, 0.092, 12.72, "#b4b8b6");
  cyl(flagX, 14.63, 0, 0.11, 0.095, "#bdbeba");
  const flag = new T.PlaneGeometry(3.18, 2.12, 16, 6),
    p = flag.getAttribute("position");
  for (let i = 0; i < p.count; i++) {
    const u = (p.getX(i) + 1.59) / 3.18,
      v = (p.getY(i) + 1.06) / 2.12;
    const wave = Math.sin(u * 8.5 + v * 0.85);
    p.setXYZ(
      i,
      0.05 + u * 2.95,
      0.19 * (u * (v - 0.45)) - 0.49 * u + p.getY(i),
      -0.28 * u + 0.27 * wave * u,
    );
  }
  flag.computeVertexNormals();
  const cloth = new T.Mesh(
    flag,
    new T.MeshLambertMaterial({ map: flagMap(), side: T.DoubleSide }),
  );
  cloth.position.set(flagX, 13.24, 0.02);
  cloth.rotation.y = 0.77;
  group.add(cloth);

  // Linear inset light in a bronze collar starts below the main stairs.
  block(-16.78, 0.037, 0, 35.96, 0.022, 0.48, "#726857");
  block(-16.78, 0.052, 0, 35.92, 0.013, 0.13, "#babfae");
  for (let x = -34; x < 1; x += 2.5)
    block(x, 0.061, 0, 0.021, 0.009, 0.46, "#625e53");
  // The design documents two parallel lines of recessed lights. Thin strips
  // and small metal-rimmed lenses remain visible by day.
  for (const side of [-1, 1]) {
    block(30.04, 0.036, side * 5.48, 129.42, 0.022, 0.24, "#999b91");
    for (let x = -28.0; x <= 94; x += 4.12) {
      cyl(x, 0.063, side * 5.48, 0.102, 0.042, "#686b65");
      cyl(x, 0.086, side * 5.48, 0.066, 0.011, "#d5d6bb");
    }
    // Orthogonal darker stone bands frame the generous western apron.
    block(-17, 0.037, side * 12.9, 35.5, 0.017, 0.3, "#9d9e98");
    for (let x = -28.5; x < 1; x += 6.65)
      block(x, 0.037, side * 12.4, 0.29, 0.016, 13.0, "#9c9e97");
  }
  // The copper plaque belongs just east of the campus spirit stone, on the
  // apron between that lawn and the separate blue-lettered university sign.
  mappedPlane(1.72, 1.72, coordinatesMap(), 100.6, 0.112, 0, true);
  const seal = mappedPlane(6, 6, sealMap(), 48.7, 0.118, 0, true, true);
  seal.name = "axis-seal";
  const signX = 88.65;
  block(signX, 0.174, 0, 1.12, 0.18, 6.31, "#a8aeab");
  block(signX, 0.31, 0, 0.94, 0.14, 6.03, "#787e79");
  // Vertical cheeks taper inward slightly toward the top, as in the photograph.
  const bodyGeometry = new T.BoxGeometry(0.74, 1.48, 5.91);
  const bp = bodyGeometry.getAttribute("position");
  for (let i = 0; i < bp.count; i++)
    if (bp.getY(i) > 0) bp.setZ(i, bp.getZ(i) * 0.973);
  bodyGeometry.computeVertexNormals();
  const stone = new T.Mesh(
    bodyGeometry,
    new T.MeshLambertMaterial({ color: "#c4c8c6" }),
  );
  stone.position.set(signX, 1.1, 0);
  stone.castShadow = true;
  group.add(stone);
  mappedPlane(5.74, 1.43, spiritMap(), signX + 0.372, 1.1, 0);
  const mat = new T.MeshStandardMaterial({ roughness: 0.72 });
  addBatch(new T.BoxGeometry(), blocks, mat);
  addBatch(new T.CylinderGeometry(1, 1, 1, 18), cylinders, mat);
  return group;
}

import * as T from "three";
import { shops, drinks } from "./drinks.js";

// 柜门与选购界面共用瓶身图案。渐变模拟圆柱反光，避免给每瓶单独提交绘制。
export function bottle(i) {
  const c = document.createElement("canvas");
  c.width = 104;
  c.height = 240;
  const g = c.getContext("2d"),
    [, , color, label] = drinks[i],
    can = i === 4;
  const block = (x, y, w, h, r, fill) => {
    g.fillStyle = fill;
    g.beginPath();
    g.roundRect(x, y, w, h, r);
    g.fill();
  };
  if (!can) {
    block(32, 24, 40, 50, 7, "#d6e7ec");
    block(28, 10, 48, 23, 5, color);
  }
  block(
    9,
    can ? 55 : 49,
    86,
    183,
    can ? 9 : 30,
    ["#cfe6f3", "#be5512", "#b9cf72", "#dbf6ff", "#204aae", "#ffb22d"][i],
  );
  block(9, 98, 86, 85, 2, color);
  g.fillStyle = "white";
  g.textAlign = "center";
  g.font = "bold 29px sans-serif";
  g.fillText(label, 52, 142, 79);
  g.font = "16px sans-serif";
  g.fillText(drinks[i][4], 52, 169);
  for (const y of can ? [57, 228] : [82, 194, 204, 214])
    block(12, y, 80, 4, 2, "#ffffff88");
  const shine = g.createLinearGradient(9, 0, 95, 0);
  [
    "#00153666",
    "#ffffff99",
    "#ffffff11",
    "#ffffff00",
    "#00153655",
    "#ffffff55",
  ].forEach((s, j) => shine.addColorStop([0, 0.19, 0.32, 0.56, 0.91, 1][j], s));
  g.globalCompositeOperation = "source-atop";
  block(9, 0, 86, 240, 0, shine);
  return c;
}
function front() {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 1472;
  const g = c.getContext("2d"),
    b = drinks.map((_, i) => bottle(i));
  function rect(x, y, w, h, color) {
    g.fillStyle = color;
    g.fillRect(x, y, w, h);
  }
  function label(t, x, y, size, color = "white") {
    g.textAlign = "center";
    g.font = "bold " + size + 'px "Microsoft YaHei",sans-serif';
    g.fillStyle = color;
    g.fillText(t, x, y);
  }
  const blue = g.createLinearGradient(0, 0, 1024, 1472);
  blue.addColorStop(0, "#102363");
  blue.addColorStop(1, "#1553ad");
  rect(0, 0, 1024, 1472, blue);
  for (const [x, y, r] of [
    [80, 214, 112],
    [567, 131, 97],
    [826, 35, 46],
    [814, 1469, 128],
    [65, 1344, 103],
  ]) {
    const grad = g.createRadialGradient(x - r * 0.25, y - r * 0.35, 0, x, y, r);
    grad.addColorStop(0, "#96ebff55");
    grad.addColorStop(0.88, "#58bfff08");
    grad.addColorStop(1, "#9feaff55");
    g.fillStyle = grad;
    g.beginPath();
    g.arc(x, y, r, 0, 7);
    g.fill();
  }
  label("友宝 UBOX", 550, 151, 82);
  g.fillStyle = "white";
  g.beginPath();
  g.arc(285, 121, 45, 0, 7);
  g.fill();
  g.strokeStyle = "#183881";
  g.lineWidth = 6;
  g.lineCap = "round";
  g.beginPath();
  g.moveTo(264, 118);
  g.lineTo(264, 133);
  g.bezierCurveTo(264, 157, 305, 157, 305, 130);
  g.lineTo(305, 103);
  g.stroke();
  for (let i = 0; i < 4; i++)
    rect(268 + i * 9, 94 + Math.abs(i - 1.5) * 6, 6, 30, "#183881");
  label("刷脸开门　关门结算", 512, 1405, 57);
  rect(0, 237, 1024, 1035, "#091435");
  for (const side of [0, 1]) {
    const x = side * 520;
    rect(x, 244, 504, 1016, "#172f70");
    rect(x + 34, 277, 436, 945, "#e8faff");
    for (let r = 0; r < 5; r++) {
      const y = 298 + r * 181;
      const bg = g.createLinearGradient(0, y, 0, y + 180);
      bg.addColorStop(0, "#f5fcff");
      bg.addColorStop(0.32, "#8495ad");
      bg.addColorStop(1, "#cde2ef");
      rect(x + 51, y, 402, 181, bg);
      if (!side || r === 4) {
        for (let j = 0; j < 6; j++)
          g.drawImage(
            b[side ? 4 : r === 4 ? 0 : (r * 2 + j) % 6],
            x + 53 + j * 66,
            y + 4,
            65,
            159,
          );
      } else
        for (let j = 0; j < 5; j++) {
          g.save();
          g.translate(x + 93 + j * 79, y + 97);
          g.rotate(0.09 * Math.sin(j + r));
          rect(
            -36,
            -58,
            72,
            121,
            ["#ee5336", "#ffd05a", "#78ba99", "#faf4de", "#f28443"][
              (j + r) % 5
            ],
          );
          rect(-36, -53, 72, 3, "#ffffff88");
          label(
            ["薯片", "饼干", "牛奶", "坚果", "麦片"][j],
            0,
            -13,
            23,
            "#853029",
          );
          label("✿", 0, 35, 44);
          g.restore();
        }
      rect(x + 46, y + 162, 412, 16, "#f7fbff");
      for (let j = 0; j < 57; j++)
        rect(x + 54 + j * 7, y + 165, 2, 10, "#99aec1");
    }
    g.shadowBlur = 23;
    g.shadowColor = "white";
    for (const a of [40, 454]) rect(x + a, 285, 11, 918, "white");
    g.shadowBlur = 0;
    rect(x + (side ? 25 : 335), 242, 144, 26, "#eef3ff");
    label("自 助 选 购", x + (side ? 97 : 407), 261, 16, "#26457b");
    rect(x + (side ? 122 : 364), 237, 10, 6, "#ff4261");
    g.save();
    g.translate(x + 250, 530);
    g.rotate(-0.11);
    rect(-119, -32, 238, 63, side ? "#cf3924" : "#1677bd");
    label(side ? "美味随享" : "补充电解质", 0, 15, 37);
    g.restore();
    const u = x + (side ? 383 : 0);
    rect(u, 319, 121, 224, "#101423");
    rect(u + 10, 341, 101, 177, "#fffef5");
    label("友宝", u + 60, 380, 23, "#173879");
    for (let j = 0; j < 3; j++)
      g.drawImage(b[j + 1], u + 17 + j * 30, 394, 24, 56);
    rect(u + 18, 474, 85, 29, "#f4aa2b");
    label("选购", u + 60, 495, 18);
  }
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}
export function buildShops() {
  const unit = new T.BoxGeometry(),
    parts = [];
  function box(x, y, z, w, h, d, color) {
    parts.push({ x, y, z, w, h, d, color });
  }
  box(0, 1.06, 0, 1.46, 2.08, 0.78, 0x173475);
  box(0, 0.045, 0, 1.34, 0.09, 0.68, 0x202330);
  for (const s of [-1, 1]) {
    box(s * 0.038, 1.02, 0.428, 0.018, 0.21, 0.068, 0xd3d9df);
    box(s * 0.64, 1.48, 0.408, 0.174, 0.32, 0.036, 0x121925);
    box(s * 1.125, 1.42, 0.11, 0.13, 2.84, 1.42, 0xebe9e2);
    box(s * 1.05, 0.07, 0.11, 0.02, 0.14, 1.42, 0xb7b2aa);
  }
  box(0, 1.42, -0.55, 2.2, 2.84, 0.09, 0xe8e8e2);
  box(0, 2.81, 0.11, 2.38, 0.12, 1.42, 0xf7f6f0);
  box(0, 2.74, 0.36, 0.82, 0.025, 0.09, 0xffffff);
  const shell = new T.InstancedMesh(
    unit,
    new T.MeshLambertMaterial(),
    parts.length,
  );
  parts.forEach(({ x, y, z, w, h, d, color }, i) => {
    shell.setMatrixAt(
      i,
      new T.Matrix4().makeScale(w, h, d).setPosition(x, y, z),
    );
    shell.setColorAt(i, new T.Color(color));
  });
  const glass = new T.Mesh(
    new T.PlaneGeometry(1.46, 2.08),
    new T.MeshBasicMaterial({ map: front(), toneMapped: false }),
  );
  glass.position.set(0, 1.06, 0.427);
  return shops.map(({ x, z, face }) => {
    const group = new T.Group();
    group.add(shell.clone(), glass.clone());
    group.position.set(x, 0, z);
    group.rotation.y = face === 1 ? 0 : Math.PI;
    return group;
  });
}

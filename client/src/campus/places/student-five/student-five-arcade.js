import * as T from "three";
import {
  fiveMarketFloor as floor,
  fiveNorthMarketEntrance as north,
  marketCeiling as ceiling,
  marketCenter,
  marketHall,
  marketShell,
  marketShops,
  wumart,
} from "./student-five-market-plan.js";

const plaster = "#e4d9c2", wainscot = "#a6b3a5", skirt = "#687b77", jamb = "#465d64";
const wood = "#b68e66", dark = "#344752", white = "#e1e1d0";
const font = '"PingFang SC", "Microsoft YaHei", sans-serif';
const wallHeight = ceiling - floor;
const storefrontHalfWidth = 2.84;

export function addMarketArcade(group, box, painted) {
  function sign(text, sub, u, v, width, tint, yaw = 0) {
    const map = painted(768, 140, (g, w, h) => {
      g.fillStyle = tint;
      g.fillRect(0, 0, w, h);
      g.fillStyle = "#f8efda";
      g.fillRect(16, 28, 4, 84);
      g.textAlign = "center";
      g.font = `700 ${sub ? 56 : 61}px ${font}`;
      g.fillText(text, w / 2, sub ? 67 : 90, w - 82);
      if (sub) {
        g.font = `500 27px ${font}`;
        g.fillText(sub, w / 2, 109);
      }
    });
    const panel = new T.Mesh(new T.PlaneGeometry(width, 0.47), new T.MeshBasicMaterial({ map }));
    panel.position.set(u, floor + 2.47, -v);
    panel.rotation.y = yaw;
    group.add(panel);
  }
  function wallU(left, right, v, bottom = floor, top = ceiling, tint = plaster) {
    if (right <= left) return;
    box((left + right) / 2, (bottom + top) / 2, v, right - left, top - bottom, 0.15, tint);
    if (bottom === floor) {
      const width = right - left;
      const center = (left + right) / 2;
      box(center, floor + 0.38, v, width, 0.76, 0.166, wainscot);
      box(center, floor + 0.76, v, width, 0.027, 0.181, "#d6caac");
      box(center, floor + 0.08, v, width, 0.16, 0.18, skirt);
      for (let offset = 0.58; offset < width - 0.14; offset += 0.58)
        box(left + offset, floor + 0.452, v, 0.009, 0.58, 0.169, "#84998e");
    }
  }
  function wallV(u, start, end) {
    box(u, floor + wallHeight / 2, (start + end) / 2, 0.17, wallHeight, end - start, plaster);
  }
  function frontWall(v, openings) {
    let left = marketShell.left;
    for (const { left: a, right: b } of openings.sort((a, b) => a.left - b.left)) {
      wallU(left, a, v);
      wallU(a, b, v, floor + 2.17, ceiling);
      for (const u of [a + 0.065, b - 0.065])
        box(u, floor + 1.09, v, 0.13, 2.18, 0.23, jamb);
      box((a + b) / 2, floor + 2.19, v, b - a, 0.11, 0.24, jamb);
      left = b;
    }
    wallU(left, marketShell.right, v);
  }
  function repeat(geometry, material, parts) {
    const mesh = new T.InstancedMesh(geometry, material, parts.length);
    const transform = new T.Object3D(), color = new T.Color();
    for (const [i, [u, y, v, w, h, d, yaw, tint]] of parts.entries()) {
      transform.position.set(u, y, -v);
      transform.scale.set(w, h, d);
      transform.rotation.y = yaw;
      transform.updateMatrix();
      mesh.setMatrixAt(i, transform.matrix);
      if (tint) mesh.setColorAt(i, color.set(tint));
    }
    group.add(mesh);
  }
  const stairDoor = { left: north.u - 1.31, right: north.u + 1.31 };
  const storefronts = (side) => marketShops.filter((shop) => shop.side === side).map(({ u }) => ({
    left: u - storefrontHalfWidth, right: u + storefrontHalfWidth,
  }));
  frontWall(marketHall.far, [
    stairDoor, wumart.door, ...storefronts(1),
  ]);
  frontWall(marketHall.near, [
    { left: -1.30, right: marketShell.right }, ...storefronts(-1),
  ]);
  for (const u of [north.u - 1.31, north.u + 1.31]) wallV(u, marketHall.far, 14.13);

  const lamps = [], washerFaces = [], blossoms = [];
  for (let u = marketShell.left + 2.5; u < 1; u += 4.2) {
    for (const side of [-1, 1])
      lamps.push([u, ceiling - 0.039, marketCenter + side * 0.136, 1.66, 0.040, 0.17, 0]);
    box(u, ceiling - 0.017, marketCenter, 1.85, 0.040, 0.47, "#637275");
    for (const side of [-1, 1])
      box(u + side * 0.85, ceiling - 0.044, marketCenter, 0.034, 0.047, 0.43, "#aeb5ab");
  }
  for (const v of [marketHall.near + 0.22, marketHall.far - 0.22])
    box((marketHall.left + marketHall.right) / 2, floor + 0.016, v,
      marketHall.right - marketHall.left, 0.025, 0.043, "#b18b57");

  const displayGlass = new T.MeshLambertMaterial({
    color: "#b8d6d4", opacity: 0.19, transparent: true, depthWrite: false, side: T.DoubleSide,
  });
  const petalColors = ["#e6a29c", "#dcb267", "#e9dcb1"];

  for (const shop of marketShops) {
    const { id, label, subtitle, tint, u, side, left, right, front, back, door } = shop;
    const farV = back - side * 0.59;
    const depth = Math.abs(back - front);
    const width = storefrontHalfWidth * 2;
    box(u, floor + 2.47, front - side * 0.083, width, 0.47, 0.06, tint);
    box(u, floor + 2.704, front - side * 0.117, width, 0.024, 0.026, "#d4cbb2");
    box(u, floor + 2.236, front - side * 0.123, width, 0.024, 0.030, "#aabdb7");
    sign(label, subtitle, u, front - side * 0.121, 4.05, tint, side === 1 ? 0 : Math.PI);
    for (const [a, b, inner] of [
      [u - storefrontHalfWidth, door.left, door.left],
      [door.right, u + storefrontHalfWidth, door.right],
    ]) {
      const center = (a + b) / 2;
      box(center, floor + 0.23, front, b - a, 0.46, 0.17, tint);
      box(center, floor + 0.49, front, b - a, 0.065, 0.19, jamb);
      box(center, floor + 0.522, front - side * 0.038, b - a, 0.025, 0.225, "#a5b8b3");
      box(center, floor + 1.90, front, b - a, 0.030, 0.091, jamb);
      box(inner, floor + 1.09, front, 0.075, 2.18, 0.18, jamb);
      const pane = new T.Mesh(new T.PlaneGeometry(b - a, 1.66), displayGlass);
      pane.position.set(center, floor + 1.35, -front);
      group.add(pane);
    }
    box(u, floor + 0.023, front, door.right - door.left - 0.07, 0.016, 0.19, "#839795");
    box(u, floor + 0.026, front + side * 0.37, 1.61, 0.020, 0.54, tint);
    for (let i = 0; i < 7; i++)
      box(u, floor + 0.038, front + side * (0.15 + i * 0.071), 1.51, 0.007, 0.012, "#8d9989");
    wallU(left, right, back, floor, ceiling, "#c3bcaa");
    wallV(left, Math.min(front, back), Math.max(front, back));
    wallV(right, Math.min(front, back), Math.max(front, back));
    box((left + right) / 2, floor + 0.33, back - side * 0.09,
      right - left - 0.16, 0.66, 0.035, tint);
    for (const x of [u - 2.0, u + 2.0])
      lamps.push([x, ceiling - 0.039, front + side * depth * 0.56, 1.60, 0.041, 0.22, 0]);
    // 柜台和货架均沿后墙，前方保留进出过道。
    const counter = (offset, width, tint = wood) => {
      box(u + offset, floor + 0.47, farV, width, 0.94, 0.76, tint);
      box(u + offset, floor + 0.96, farV, width + 0.05, 0.09, 0.80, "#dcc8a6");
      box(u + offset, floor + 0.07, farV - side * 0.37, width - 0.06, 0.14, 0.043, dark);
      for (const x of [u + offset - width * 0.25, u + offset + width * 0.25])
        box(x, floor + 0.71, farV - side * 0.385, width * 0.16, 0.025, 0.036, "#c5c4b5");
    };
    switch (id) {
      case "print":
        counter(-1.4, 3.1, "#728780");
        for (const off of [-2.22, -0.72]) {
          box(u + off, floor + 1.24, farV, 0.92, 0.45, 0.62, white);
          box(u + off, floor + 1.31, farV - side * 0.318, 0.66, 0.10, 0.025, dark);
          box(u + off - 0.14, floor + 1.30, farV - side * 0.341, 0.34, 0.012, 0.12, "#f1ecdd");
          box(u + off, floor + 1.486, farV + side * 0.09, 0.88, 0.043, 0.44, "#a2aaa6");
          box(u + off + 0.32, floor + 1.495, farV, 0.22, 0.04, 0.46, "#6b8d90");
        }
        counter(2.15, 2.15, dark);
        for (let j = 0; j < 5; j++)
          box(u + 1.64 + j * 0.21, floor + 1.045 + j * 0.019, farV, 0.38, 0.045, 0.43, "#e7dcc4");
        break;
      case "laundry":
        for (let i = 0; i < 6; i++) {
          const x = u - 2.67 + i * 1.06;
          box(x, floor + 0.56, farV, 0.92, 1.11, 0.80, i % 2 ? "#beced2" : white);
          const yaw = side === 1 ? 0 : Math.PI;
          washerFaces.push(
            [x, floor + 0.54, farV - side * 0.405, 0.285, 0.285, 1, yaw, "#a3afb0"],
            [x, floor + 0.54, farV - side * 0.410, 0.249, 0.249, 1, yaw, "#4b6a78"],
            [x - 0.04, floor + 0.60, farV - side * 0.414, 0.17, 0.136, 1, yaw, "#749ba6"],
            [x + 0.256, floor + 0.96, farV - side * 0.418, 0.041, 0.041, 1, yaw, "#152d36"],
          );
          box(x, floor + 0.96, farV - side * 0.405, 0.74, 0.14, 0.023, "#a0aeb0");
          box(x - 0.17, floor + 0.96, farV - side * 0.42, 0.17, 0.064, 0.018, "#375a62");
          box(x + 0.237, floor + 0.54, farV - side * 0.416, 0.04, 0.089, 0.036, dark);
        }
        break;
      case "repair":
        counter(0, 5.35, "#566f7b");
        for (let i = 0; i < 7; i++) {
          box(u - 1.8 + i * 0.57, floor + 1.026, farV, 0.22, 0.042, 0.42, dark);
          box(u - 1.8 + i * 0.57, floor + 1.05, farV, 0.185, 0.013, 0.35,
            ["#739ea5", "#938f79", "#8eb6b9"][i % 3]);
        }
        box(u + 1.8, floor + 1.37, farV + side * 0.22, 2.0, 0.72, 0.06, wood);
        for (let i = 0; i < 8; i++)
          box(u + 1.03 + i * 0.21, floor + 1.41, farV + side * 0.174,
            0.05, 0.39 - (i % 3) * 0.072, 0.05, i % 2 ? "#7a675a" : "#859894");
        break;
      case "flowers":
        for (let i = 0; i < 11; i++) {
          const x = u - 3 + i * 0.61, v = farV + (i % 2) * side * 0.20;
          const h = 0.72 + (i % 3) * 0.20;
          box(x, floor + 0.21, v, 0.35, 0.42, 0.36, i % 2 ? "#b8836e" : "#9ca98f");
          box(x, floor + h / 2 + 0.22, v, 0.055, h, 0.06, "#567e57");
          for (let j = -1; j <= 1; j++) {
            const color = petalColors[(i + j + 3) % 3];
            blossoms.push([x + j * 0.13, floor + h + 0.20 + (1 - Math.abs(j)) * 0.12,
              v, 0.15, 0.12, 0.15, i * 1.1, color]);
            blossoms.push([x + j * 0.13, floor + h * 0.68 + 0.22,
              v - side * 0.07, 0.13, 0.038, 0.081, i * 0.8, "#709b68"]);
          }
        }
        break;
      default:
        for (const x of [u - 1.7, u + 1.7]) {
          for (const y of [0.28, 0.78, 1.28, 1.78]) {
            box(x, floor + y, farV, 3.16, 0.065, 0.61, dark);
            box(x, floor + y, farV - side * 0.316, 3.11, 0.048, 0.018, "#cdb78c");
            for (let i = 0; i < 8; i++) {
              const h = 0.17 + (i % 3) * 0.095;
              const productU = x - 1.35 + i * 0.38;
              box(productU, floor + y + h / 2 + 0.035, farV,
                id === "snacks" ? 0.29 : 0.19 + (i % 2) * 0.12, h, 0.27,
                ["#bf7857", "#d6b66c", "#81a29b", "#92a9be", "#efe0b6"][i % 5]);
              box(productU, floor + y + h * 0.60 + 0.035, farV - side * 0.137,
                0.13, 0.066, 0.006, "#eee6cd");
              box(productU, floor + y, farV - side * 0.329, 0.086, 0.030, 0.006, "#ebe6d2");
            }
          }
          for (const post of [-1.53, 1.53])
            box(x + post, floor + 0.95, farV, 0.07, 1.91, 0.61, dark);
        }
        break;
    }
  }
  repeat(new T.BoxGeometry(), new T.MeshBasicMaterial({ color: "#fff1d2" }), lamps);
  repeat(new T.CircleGeometry(1, 24), new T.MeshBasicMaterial(), washerFaces);
  repeat(new T.IcosahedronGeometry(1, 0), new T.MeshLambertMaterial({ flatShading: true }), blossoms);
  sign("学五物美", "食品 · 生鲜 · 日常采购", wumart.u, wumart.front - 0.11, 3.97, "#2c6175");
  sign("航味星语侧入口", "上楼至公寓北侧", north.u, marketHall.far - 0.11, 2.72, "#426e5d");
  sign("← 打印店 · 洗衣房", "", north.u, marketHall.near + 0.11, 3.1, "#344f5c", Math.PI);
  sign("← 物美　　南侧出口 →", "", marketHall.right - 0.11, marketCenter, 2.68, "#344f5c", -Math.PI / 2);
}

import * as T from "three";
import { buildings } from "../../data/geography.js";
import { bNorthVent, newMainPodiumHeight, towerPlan } from "./newmain-shell.js";

// 屋顶机位 15110309–311 与设计总平面可辨认设备罩、石栏墙、藏于裙房的屋顶花园。
// 设备罩、栏墙和种植池尺度按照片估计。
export function addNewMainRoofDetails(group) {
  const elements = [];
  function line([ax, az], [bx, bz], y, height, depth, tint) {
    elements.push([
      (ax + bx) / 2, y, (az + bz) / 2,
      Math.hypot(bx - ax, bz - az), height, depth, -Math.atan2(bz - az, bx - ax), tint,
    ]);
  }
  function panel(rectangle, y, height, tint) {
    const [nw, sw, se, ne] = rectangle;
    line([(nw[0] + sw[0]) / 2, (nw[1] + sw[1]) / 2],
      [(ne[0] + se[0]) / 2, (ne[1] + se[1]) / 2], y, height,
      Math.hypot(nw[0] - sw[0], nw[1] - sw[1]), tint);
  }
  function rim(ring, top, base, cap, depth) {
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i], b = ring[(i + 1) % ring.length];
      line(a, b, top + 0.46, 0.92, depth, base);
      line(a, b, top + 0.95, 0.13, depth + 0.12, cap);
    }
  }
  for (const building of buildings) {
    if (building.complexId !== "r7940925" || building.height !== 48) continue;
    const { rect, point, letter, galleryEnd, galleryWell, westRoofWell } = towerPlan(building);
    const h = building.height;
    const podium = newMainPodiumHeight;
    if (letter === "B") {
      const [x0, , x1, z1] = bNorthVent.north;
      const [u, v0, , v1] = bNorthVent.eastReturn;
      for (const below of [0.78, 1.12, 1.46, 1.80, 2.14]) {
        const y = bNorthVent.height - below;
        line(point(x0 + 0.012, z1 + 0.0015), point(x1 - 0.012, z1 + 0.0015), y, 0.17, 0.10, "#756f68");
        line(point(u - 0.0015, v0 + 0.004), point(u - 0.0015, v1 - 0.004), y, 0.17, 0.10, "#756f68");
      }
    }
    const left = letter === "D" ? 0.332 : 0.007;
    const right = letter === "D" ? 0.668 : 0.993;
    rim(rect(left, galleryEnd + 0.008, right, 0.992), h - 0.41, "#af9f8c", "#d0bda5", 0.37);
    // 横向百叶以薄条叠置，颜色与邻近干挂石材区分。
    const units = letter === "D" ? [0.42, 0.59] : galleryEnd ? [0.50] : [0.25, 0.75];
    const v = galleryEnd ? 0.85 : 0.30;
    for (const u of units) {
      const halfW = letter === "D" ? 0.058 : galleryEnd ? 0.22 : 0.104;
      const halfD = galleryEnd ? 0.083 : 0.128;
      const ring = rect(u - halfW, v - halfD, u + halfW, v + halfD);
      panel(ring, h + 1.07, 2.14, "#747773");
      panel(ring, h + 2.22, 0.16, "#a8aaa3");
      for (let i = 0; i < 4; i++) {
        const a = ring[i], b = ring[(i + 1) % 4];
        for (let row = 0; row < 10; row++) line(a, b, h + 0.18 + row * 0.20, 0.052, 0.16, "#a3a59d");
      }
    }
    if (letter === "D") {
      // 楼顶 A 的下沉采光井及方池位于 E 座和 D 座中塔之间。
      // 用照片与两侧檐角对位估算尺度，百叶围护收在现有低层屋面内。
      // https://www.720yun.com/vr/b9ejzgwnvv6?s=15110309
      if (westRoofWell) {
        const [west, north, east, south] = westRoofWell;
        const edges = rect(west, north, east, south);
        // 保留东西通廊上方的浅段。只有跨过通廊南沿的部分下沉，深度按实拍估计。
        const crossingSouth = 0.323;
        const shallowBottom = podium - 0.83, deepBottom = podium - 8.2;
        panel(rect(west - 0.001, north - 0.004, east + 0.001, crossingSouth),
          shallowBottom + 0.05, 0.10, "#77736d");
        panel(rect(west - 0.001, crossingSouth, east + 0.001, south + 0.004),
          deepBottom + 0.05, 0.10, "#595955");
        for (const [i, a] of edges.entries()) {
          const b = edges[(i + 1) % edges.length];
          line(a, b, (shallowBottom + podium) / 2, podium - shallowBottom, 0.19, "#bdb0a0");
          line(a, b, podium + 0.10, 0.20, 0.30, "#d7c8b6");
        }
        const deepEdges = rect(west, crossingSouth, east, south);
        for (const [i, a] of deepEdges.entries()) {
          const b = deepEdges[(i + 1) % deepEdges.length];
          line(a, b, (deepBottom + shallowBottom) / 2, shallowBottom - deepBottom, 0.19, "#bdb0a0");
          const bays = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2.8);
          const at = (t) => a.map((coord, axis) => coord + (b[axis] - coord) * t);
          for (let bay = 0; bay < bays; bay++) {
            const start = at((bay + 0.20) / bays), end = at((bay + 0.80) / bays);
            for (const y of [podium - 2.58, podium - 5.80]) {
              line(start, end, y, 1.38, 0.22, "#515755");
            }
          }
        }
      }
      const screenWest = 0.012, screenEast = 0.283;
      const screenNorth = 0.014, screenSouth = 0.096;
      // 正对楼顶 A 的上缘校准，百叶下方沿边保留约两米净高。
      const screenY = podium + 2.47;
      panel(rect(screenWest, screenNorth, screenEast, screenSouth), screenY - 0.12, 0.72, "#797d77");
      for (const v of [screenNorth, screenSouth]) {
        line(point(screenWest, v), point(screenEast, v), screenY, 0.96, 0.43, "#c6b59e");
      }
      for (let bay = 0; bay <= 6; bay++) {
        const u = screenWest + (screenEast - screenWest) * bay / 6;
        line(point(u, screenNorth), point(u, screenSouth), screenY, 0.96, 0.47, "#d1c0a9");
        for (const v of [screenNorth, screenSouth]) {
          panel(rect(u - 0.002, v - 0.007, u + 0.002, v + 0.007),
            podium + 1.15, 2.30, "#baab96");
        }
      }
      for (const v of [0.028, 0.040, 0.052, 0.064, 0.076, 0.088]) {
        line(point(screenWest, v), point(screenEast, v), screenY + 0.30, 0.16, 0.14, "#606965");
      }
      for (let pot = 0; pot < 14; pot++) {
        const u = 0.019 + pot * 0.020;
        panel(rect(u, 0.110, u + 0.009, 0.137), podium + 0.24, 0.48, "#a59174");
        panel(rect(u + 0.001, 0.114, u + 0.008, 0.133), podium + 0.49, 0.15, "#627439");
      }
      for (const [left, right] of [[0.009, 0.028], [0.035, 0.054], [0.254, 0.283], [0.291, 0.320]]) {
        for (const v of [0.167, 0.290, 0.413, 0.536]) {
          panel(rect(left, v, right, v + 0.099), podium + 0.17, 0.34, "#a9997e");
          panel(rect(left + 0.002, v + 0.010, right - 0.002, v + 0.089), podium + 0.40, 0.30, "#606d30");
        }
      }
      // 2011 年 D 座照片可见中塔两侧屋面的石框百叶，向北开口。
      // https://commons.wikimedia.org/wiki/File:SuiteDNewMainBuildingBUAA.JPG
      const front = 0.018, back = 0.077;
      for (const [left, right, bays] of [[0.025, 0.187, 3], [0.875, 0.988, 2]]) {
        line(point(left, back), point(right, back), podium + 1.95, 3.65, 0.20, "#626a67");
        for (let row = 0; row < 12; row++) {
          line(point(left, front), point(right, front),
            podium + 0.47 + row * 0.265, 0.083, 0.29, "#a1a49e");
        }
        for (let bay = 0; bay <= bays; bay++) {
          const u = left + (right - left) * bay / bays;
          panel(rect(u - 0.003, front - 0.004, u + 0.003, back), podium + 1.95, 3.65, "#bdb4a6");
        }
        const frame = rect(left - 0.004, front - 0.007, right + 0.004, back);
        panel(frame, podium + 0.23, 0.46, "#b8ae9f");
        panel(frame, podium + 3.78, 0.42, "#c3b8a7");
      }
    }
    if (!galleryEnd) continue;
    rim(rect(0.10, 0.012, 0.90, galleryEnd - 0.01), podium - 0.4, "#ada99b", "#c9b6a0", 0.31);
    const [wellLeft, wellFront, wellRight, wellBack] = galleryWell;
    rim(rect(wellLeft, wellFront, wellRight, wellBack), podium - 0.40, "#aca28f", "#d4c2ac", 0.22);
    const courtyard = letter === "B" || letter === "C" ? 0.13 : 0.87;
    if (letter === "C") {
      // 楼顶 A 实拍中，临院一侧的矮石框含连续水平百叶，旁边沿边布置方盆。
      // 长度沿现有屋面轮廓，百叶格距按影像估算。
      const front = 0.025, back = galleryEnd - 0.037;
      const left = courtyard - 0.044, right = courtyard + 0.044;
      panel(rect(left, front, right, back), podium + 0.25, 0.5, "#a89785");
      for (const u of [left, right]) {
        line(point(u, front), point(u, back), podium + 0.48, 0.68, 0.28, "#cab9a3");
      }
      for (const t of [0, 0.25, 0.50, 0.75, 1]) {
        const v = front + (back - front) * t;
        line(point(left, v), point(right, v), podium + 0.50, 0.71, 0.41, "#d1bfa7");
      }
      for (const u of [0.099, 0.112, 0.125, 0.138, 0.151, 0.164]) {
        line(point(u, front), point(u, back), podium + 0.64, 0.19, 0.12, "#696c66");
      }
      for (let i = 0; i < 14; i++) {
        const v = 0.039 + i * 0.029;
        panel(rect(0.198, v, 0.227, v + 0.015), podium + 0.28, 0.56, "#92846b");
        panel(rect(0.201, v + 0.001, 0.224, v + 0.014), podium + 0.55, 0.20, "#717c3c");
      }
    } else {
      line(point(courtyard, 0.018), point(courtyard, galleryEnd - 0.02),
        podium + 2.5, 0.43, 1.98, "#c1ad95");
      for (const t of [0.14, 0.43, 0.72, 0.95]) {
        const base = rect(courtyard - 0.008, t * galleryEnd - 0.007, courtyard + 0.008, t * galleryEnd + 0.007);
        panel(base, podium + 1.12, 2.24, "#a69380");
      }
    }
    for (const u of [0.25, 0.43, 0.61, 0.79]) for (const v of [0.67, 0.88]) {
      const bed = rect(u - 0.072, v * galleryEnd - 0.024, u + 0.072, v * galleryEnd + 0.024);
      panel(bed, podium + 0.24, 0.43, "#aa9d85");
      panel(rect(u - 0.061, v * galleryEnd - 0.019, u + 0.061, v * galleryEnd + 0.019),
        podium + 0.49, 0.17, v < 0.8 ? "#6e812f" : "#506337");
    }
  }
  const mesh = new T.InstancedMesh(
    new T.BoxGeometry(), new T.MeshLambertMaterial(), elements.length,
  );
  const transform = new T.Object3D(), color = new T.Color();
  for (const [i, [x, y, z, w, h, d, yaw, tint]] of elements.entries()) {
    transform.position.set(x, y, z);
    transform.rotation.set(0, yaw, 0);
    transform.scale.set(w, h, d);
    transform.updateMatrix();
    mesh.setMatrixAt(i, transform.matrix);
    mesh.setColorAt(i, color.set(tint));
  }
  mesh.name = "新主楼屋顶设备罩和种植池";
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);
}

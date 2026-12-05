// u 向东，v 向南。顶层开洞按东立面与物业外观图估计。
// 屋面设备罩与围护材质对照北航全景楼顶 A/B/C。
// https://www.archcy.com/focus/3a2/c280e9305d36ca9f
// https://www.720yun.com/vr/b9ejzgwnvv6?s=15110309
const roofStone = "#b8ae9f";
export const newMainPodiumHeight = 24;
export const bNorthVent = {
  height: 30.8,
  north: [0.23, 0.01, 0.98, 0.069],
  eastReturn: [0.71, 0.069, 0.98, 0.16],
};

export function towerPlan(building) {
  const [nw, sw, se, ne] = building.points;
  const point = (u, v) => nw.map((_, axis) =>
    (1 - v) * ((1 - u) * nw[axis] + u * ne[axis]) +
    v * ((1 - u) * sw[axis] + u * se[axis]));
  const rect = (u0, v0, u1, v1) => [point(u0, v0), point(u0, v1), point(u1, v1), point(u1, v0)];
  const letter = building.name.match(/([A-G])座$/)?.[1];
  // B/C 与 E/F 的侧向门形楼盖延伸至较低的屋顶花园上方。
  // 2007 年西南侧内庭原照中，B 座高层退到北段屋顶花园之后，顶层东侧连桥跨过开口。
  // https://commons.wikimedia.org/wiki/File:New_Main_Build.jpg
  const galleryEnd = { B: 0.54, C: 0.47, E: 0.47, F: 0.36 }[letter] ?? 0;
  const galleryWell = galleryEnd ? [0.28, galleryEnd * 0.13, 0.70, galleryEnd * 0.50] : null;
  // 朝北的楼顶 A 实景可见 D 座西侧裙房天井，平面尺寸由对照机位反算。
  const westRoofWell = letter === "D" ? [0.073, 0.15, 0.22, 0.51] : null;
  return { point, rect, letter, galleryEnd, galleryWell, westRoofWell };
}

export function newMainTowerVolumes(building) {
  const { point, rect, letter, galleryEnd, galleryWell, westRoofWell } = towerPlan(building);
  const top = building.height, podium = newMainPodiumHeight;
  // D 座的中塔八跨与下部二十四跨共用竖挺节奏。
  const bayWidth = letter === "D" ? 5.45 : undefined;
  const volumes = [];
  // 二层平台实拍中，东侧 B 座玻璃的天光反射明显偏蓝。
  const facade = letter === "B" ? "newMainBlueGlass" : "newMainGlass";
  function part(points, baseHeight, height, style, extra = {}) {
    volumes.push({
      ...building,
      points,
      holes: [],
      baseHeight,
      height,
      style,
      roofColor: roofStone,
      ...extra,
    });
  }
  part(building.points, 0, podium, facade, {
    holes: galleryWell ? [rect(...galleryWell).reverse()] : [],
    roofHoles: westRoofWell ? [rect(...westRoofWell).reverse()] : undefined,
    wallFloors: 6,
    bayWidth,
  });
  const upperWall = { wallFloors: 5, wallRowStart: 6, skipUnderside: true, bayWidth };
  if (letter === "D") {
    // D 座朝院的中心塔体高于左右裙楼。两侧上部为空口和窄连廊。
    // 对照项目已署名的 2011 年 D 座照片及 720 云二层平台 1。
    // 平台 1 正视照片可见中央竖向退台，檐桥跨过凹口，东侧上层在后方封闭。
    const recessedCore = [[0.33, 0], [0.33, 1], [0.67, 1], [0.67, 0],
      [0.60, 0], [0.60, 0.14], [0.40, 0.14], [0.40, 0]].map(([u, v]) => point(u, v));
    part(recessedCore, podium, top, "newMainGlass", {
      ...upperWall,
      holes: [rect(0.445, 0.42, 0.555, 0.67).reverse()],
    });
    part(rect(0.40, 0, 0.60, 0.14), 43.35, top, "newMainStone");
    part(rect(0.67, 0.71, 1, 0.89), podium, top, "newMainGlass", upperWall);
    for (const [from, to] of [[0, 0.33], [0.67, 1]]) {
      // 从西屋顶朝北看，近侧开口连续。西段连廊保留在较靠南处。
      const spans = from === 0 ? [[0.89, 1]] : [[0, 0.11], [0.89, 1]];
      for (const [v0, v1] of spans) {
        part(rect(from, v0, to, v1), 38.1, 40.4, "newMainStone");
        const center = from * 0.42 + to * 0.58;
        part(rect(center - 0.012, v0, center + 0.012, v1), podium, 38.1, "newMainStone");
      }
    }
    return volumes;
  }
  const centers = galleryEnd ? [0.48] : [0.52];
  const halfWidth = galleryEnd ? 0.20 : 0.128;
  const centerV = galleryEnd + (1 - galleryEnd) * 0.59;
  const holes = centers.map((u) => rect(u - halfWidth, centerV - 0.12, u + halfWidth, centerV + 0.12).reverse());
  part(rect(0, galleryEnd, 1, 1), podium, top, facade, { ...upperWall, holes });
  if (galleryEnd) {
    const u = letter === "B" || letter === "C" ? 0.93 : 0;
    const bridgeStart = letter === "B" ? -0.072 : 0;
    part(rect(u, bridgeStart, u + 0.07, galleryEnd), top - 1.95, top, "newMainStone");
    // B 座内庭旧照可见桥柱落在北端通风构筑物上方，构筑物沿天井外缘折转。
    if (letter === "B") {
      part(rect(...bNorthVent.north), podium, bNorthVent.height, "newMainStone");
      part(rect(...bNorthVent.eastReturn), podium, bNorthVent.height, "newMainStone");
      part(rect(0.92, 0.16, 0.98, 0.27), podium, 27.8, "newMainStone");
      part(rect(0.943, 0.092, 0.977, 0.122), bNorthVent.height, top - 1.95, "newMainStone");
    } else {
      const middle = galleryEnd / 2;
      part(rect(u + 0.009, middle - 0.021, u + 0.061, middle + 0.021),
        podium, top - 1.95, "newMainStone");
    }
  }
  return volumes;
}

export function newMainWindowCanvas(blue = false) {
  const canvas = document.createElement("canvas");
  const cell = 128, columns = 4, rows = 16;
  canvas.width = cell * columns;
  canvas.height = cell * rows;
  const g = canvas.getContext("2d");
  g.fillStyle = "#c6c0b5";
  g.fillRect(0, 0, canvas.width, canvas.height);
  const stone = ["#c5beb2", "#c4bdb1", "#c7c0b4", "#c6bfb4"];
  const midGlass = blue ? ["#407cca", "#4d84c9", "#396dbb", "#477dc6"] :
    ["#698392", "#758b93", "#5e798b", "#718594"];
  const topGlass = blue ? "#6aaddf" : "#8e9fa0";
  const lowGlass = blue ? "#2b548b" : "#4b6061";

  // D 座及转角照片可见五段双层窗墙和一段矮顶层窗。每层占一个纹理单元；
  // 中间的楼板横框与窗格细框区分，石材竖挺连续贯通两层。
  for (let floor = 1; floor <= 11; floor++) {
    const topFloor = floor === 11;
    const upperHalf = floor % 2 === 0;
    const top = topFloor ? 28 : upperHalf ? 11 : 0;
    const bottom = topFloor ? 109 : upperHalf ? cell : 117;
    for (let col = 0; col < columns; col++) {
      const tint = (Math.floor((floor - 1) / 2) + col) % midGlass.length;
      g.save();
      // CanvasTexture 的 v 从图像底部起算。
      g.translate(col * cell, (rows - floor) * cell);
      g.fillStyle = stone[col];
      g.fillRect(0, 0, cell, cell);
      g.fillStyle = "rgba(116,106,94,0.24)";
      for (const y of [0, 32, 64, 96]) g.fillRect(0, y, cell, 1);
      g.fillRect(63, 0, 1, top);
      g.fillRect(63, bottom, 1, cell - bottom);
      g.fillStyle = "#827e76";
      g.fillRect(17, top, 94, bottom - top);
      g.fillStyle = "#a9aaa2";
      g.fillRect(20, top, 88, bottom - top);

      const glass = g.createLinearGradient(0, 0, 0, cell);
      glass.addColorStop(0, upperHalf || topFloor ? topGlass : midGlass[tint]);
      glass.addColorStop(1, upperHalf ? midGlass[tint] : lowGlass);
      g.fillStyle = glass;
      g.fillRect(22, top, 84, bottom - top);
      g.fillStyle = "rgba(51,69,69,0.17)";
      g.fillRect(23, top, 13, bottom - top);
      g.fillStyle = "rgba(205,213,203,0.15)";
      g.fillRect(60, top, 31, bottom - top);
      g.fillStyle = "#a1aca8";
      for (const x of [36, 59, 91]) g.fillRect(x, top, 2, bottom - top);
      g.fillStyle = "rgba(185,198,190,0.54)";
      const transom = topFloor ? 86 : 62;
      g.fillRect(22, transom, 84, 1);

      if (upperHalf) {
        g.fillStyle = "#5c6a69";
        g.fillRect(22, cell - 8, 84, 8);
        g.fillStyle = "#a4aca6";
        g.fillRect(21, cell - 9, 86, 2);
      } else if (!topFloor) {
        g.fillStyle = "#86928c";
        g.fillRect(21, 0, 86, 2);
      }
      g.restore();
    }
  }
  return canvas;
}

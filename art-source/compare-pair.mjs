import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

// 用法：node art-source/compare-pair.mjs <pair.json>
// frameSize：共同构图的 [宽, 高]，单位像素。photo、model 坐标以整张图的左上角为原点，
// 除以各自图像的宽和高，范围为 [0, 1]。工具直接比较标注，不做配准或裁图。
// landmarks: [{ "name": "檐口左端", "photo": [0.18, 0.3], "model": [0.19, 0.3] }]
// polygons（可选，凸多边形，沿边界顺序）: [{ "name": "正立面", "landmarks": ["左上", "右上", "右下", "左下"] }]
// swatches（可选）: [{ "name": "阴影外墙", "photo": [120, 110, 100], "model": [116, 112, 101] }]
// thresholds（可选）: { "meanDistancePct": 3, "maxDistancePct": 6, "minPolygonIoUPct": 80, "maxMeanDeltaE": 12 }
// 达到所有指定阈值时退出码为 0，比较未达标为 1，输入错误为 2。无阈值时仅报告数值。

const thresholdNames = new Set(["meanDistancePct", "maxDistancePct", "minPolygonIoUPct", "maxMeanDeltaE"]);
const coordinateEpsilon = 1e-10;

function numberedTuple(value, length, valid, label) {
  if (!Array.isArray(value) || value.length !== length || !value.every(valid)) {
    throw new Error(label + " 的数值格式不正确");
  }
  return value;
}

function namedList(value, label) {
  if (!Array.isArray(value)) throw new Error(label + " 必须是数组");
  const names = new Set();
  for (const item of value) {
    if (typeof item?.name !== "string" || !item.name.trim() || names.has(item.name)) {
      throw new Error(label + " 中的每项必须有唯一名称");
    }
    names.add(item.name);
  }
  return value;
}

function point(value, label) {
  return numberedTuple(value, 2, (n) => Number.isFinite(n) && n >= 0 && n <= 1, label);
}

function mean(values) {
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function sideOfEdge([ax, ay], [bx, by], [x, y]) {
  return (bx - ax) * (y - ay) - (by - ay) * (x - ax);
}

function signedArea(points) {
  return points.reduce((sum, [x, y], index) => {
    const [nextX, nextY] = points[(index + 1) % points.length];
    return sum + x * nextY - y * nextX;
  }, 0) / 2;
}

function normalizeConvexPolygon(points, label) {
  const area = signedArea(points);
  const ordered = area < 0 ? [...points].reverse() : points;
  const isConvex = Math.abs(area) > coordinateEpsilon && ordered.every((a, index) => {
    const b = ordered[(index + 1) % ordered.length];
    return Math.hypot(b[0] - a[0], b[1] - a[1]) > coordinateEpsilon &&
      ordered.every((p) => sideOfEdge(a, b, p) >= -coordinateEpsilon);
  });
  if (!isConvex) throw new Error(label + " 的标注须沿边界顺序组成凸多边形");
  return ordered;
}

function intersectConvexPolygons(subject, clip) {
  let intersection = subject;
  for (const [index, a] of clip.entries()) {
    if (!intersection.length) break;
    const b = clip[(index + 1) % clip.length];
    let previous = intersection.at(-1);
    let previousSide = sideOfEdge(a, b, previous);
    const next = [];
    for (const current of intersection) {
      const currentSide = sideOfEdge(a, b, current);
      if ((previousSide < 0) !== (currentSide < 0)) {
        const t = previousSide / (previousSide - currentSide);
        next.push([
          previous[0] + t * (current[0] - previous[0]),
          previous[1] + t * (current[1] - previous[1]),
        ]);
      }
      if (currentSide >= 0) next.push(current);
      previous = current;
      previousSide = currentSide;
    }
    intersection = next;
  }
  return Math.abs(signedArea(intersection));
}

function polygonIoU(photo, model, name) {
  const photoPolygon = normalizeConvexPolygon(photo, name + "（照片）");
  const modelPolygon = normalizeConvexPolygon(model, name + "（模型）");
  const photoArea = signedArea(photoPolygon);
  const modelArea = signedArea(modelPolygon);
  const intersection = Math.min(photoArea, modelArea, intersectConvexPolygons(photoPolygon, modelPolygon));
  return 100 * intersection / (photoArea + modelArea - intersection);
}

function srgbToLab(rgb, label) {
  const [r, g, b] = numberedTuple(rgb, 3, (n) => Number.isFinite(n) && n >= 0 && n <= 255, label)
    .map((n) => {
      const channel = n / 255;
      return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
    });
  // sRGB 线性值转 D65 XYZ，再转 CIE Lab。
  const xyz = [
    (0.4124564 * r + 0.3575761 * g + 0.1804375 * b) / 0.95047,
    0.2126729 * r + 0.7151522 * g + 0.0721750 * b,
    (0.0193339 * r + 0.1191920 * g + 0.9503041 * b) / 1.08883,
  ];
  const delta = 6 / 29;
  const [x, y, z] = xyz.map((n) => n > delta ** 3 ? Math.cbrt(n) : n / (3 * delta ** 2) + 4 / 29);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}

export function comparePair({ frameSize, landmarks, polygons = [], swatches = [], thresholds = {} }) {
  // 未给定画布时，在归一化的正方形坐标系内报告距离。
  const [width, height] = frameSize === undefined
    ? [1, 1]
    : numberedTuple(frameSize, 2, (n) => Number.isSafeInteger(n) && n > 0, "frameSize");
  const diagonal = Math.hypot(width, height);
  const correspondences = new Map();
  const distances = namedList(landmarks, "landmarks").map(({ name, photo, model }) => {
    const photoPoint = point(photo, name + "（照片）");
    const modelPoint = point(model, name + "（模型）");
    correspondences.set(name, { photo: photoPoint, model: modelPoint });
    const distance = Math.hypot((modelPoint[0] - photoPoint[0]) * width, (modelPoint[1] - photoPoint[1]) * height);
    return {
      name,
      distancePct: 100 * distance / diagonal,
      ...(frameSize ? { distancePx: distance } : {}),
    };
  });
  if (!distances.length) throw new Error("landmarks 至少需要一个对应点");

  const overlaps = namedList(polygons, "polygons").map(({ name, landmarks: vertices }) => {
    if (!Array.isArray(vertices) || vertices.length < 3 || new Set(vertices).size !== vertices.length) {
      throw new Error(name + " 至少需要三个不同的地标");
    }
    const pairs = vertices.map((vertex) => {
      if (!correspondences.has(vertex)) throw new Error(name + " 引用了未知地标 " + vertex);
      return correspondences.get(vertex);
    });
    const photo = pairs.map((pair) => pair.photo);
    const model = pairs.map((pair) => pair.model);
    return { name, iouPct: polygonIoU(photo, model, name) };
  });

  const colorDifferences = namedList(swatches, "swatches").map(({ name, photo, model }) => {
    const photoLab = srgbToLab(photo, name + "（照片）");
    const modelLab = srgbToLab(model, name + "（模型）");
    // ΔE76 衡量对应色样的差异，色样须来自人工指定的相同表面区域。
    return { name, deltaE76: Math.hypot(...modelLab.map((channel, index) => channel - photoLab[index])) };
  });

  const distancePercentages = distances.map((landmark) => landmark.distancePct);
  const meanDeltaE76 = colorDifferences.length ? mean(colorDifferences.map((swatch) => swatch.deltaE76)) : undefined;
  const measures = {
    meanDistancePct: mean(distancePercentages),
    maxDistancePct: Math.max(...distancePercentages),
    minPolygonIoUPct: overlaps.length ? Math.min(...overlaps.map((polygon) => polygon.iouPct)) : undefined,
    maxMeanDeltaE: meanDeltaE76,
  };

  if (thresholds === null || Array.isArray(thresholds) || typeof thresholds !== "object") {
    throw new Error("thresholds 必须是对象");
  }
  const checks = Object.entries(thresholds).map(([name, limit]) => {
    if (!thresholdNames.has(name) || !Number.isFinite(limit) || limit < 0 ||
        (name.endsWith("Pct") && limit > 100)) {
      throw new Error("无法使用阈值 " + name);
    }
    const value = measures[name];
    if (value === undefined) throw new Error("缺少阈值 " + name + " 对应的标注");
    const minimum = name === "minPolygonIoUPct";
    return { name, value, limit, comparison: minimum ? ">=" : "<=", pass: minimum ? value >= limit : value <= limit };
  });

  return {
    ...(frameSize ? { frameSize, frameDiagonalPx: diagonal } : {}),
    distanceBasis: frameSize ? "frame-diagonal" : "normalized-square-diagonal",
    landmarkCount: distances.length,
    meanDistancePct: measures.meanDistancePct,
    maxDistancePct: measures.maxDistancePct,
    ...(frameSize ? {
      meanDistancePx: measures.meanDistancePct * diagonal / 100,
      maxDistancePx: measures.maxDistancePct * diagonal / 100,
    } : {}),
    landmarks: distances,
    polygons: overlaps,
    swatches: colorDifferences,
    ...(meanDeltaE76 === undefined ? {} : { meanDeltaE76 }),
    checks,
    pass: checks.length ? checks.every((check) => check.pass) : null,
  };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    if (process.argv.length !== 3) throw new Error("用法：node art-source/compare-pair.mjs <pair.json>");
    const pair = JSON.parse(await readFile(process.argv[2], "utf8"));
    const report = comparePair(pair);
    console.log(JSON.stringify(report, null, 2));
    if (report.pass === false) process.exitCode = 1;
  } catch (error) {
    console.error(error.message);
    process.exitCode = 2;
  }
}

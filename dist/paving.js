import * as T from "./vendor/three.module.min.js";

// Original, repeatable textures. The repeat lengths and joints are in metres.
export const paving = {
  asphalt: { repeat: 4, color: [61, 65, 66], grain: 13 },
  sidewalk: {
    repeat: 4, tiles: [8, 8], color: [186, 184, 173], joint: 0.019,
    variation: 7, grain: 6,
  },
  path: {
    repeat: 4, tiles: [8, 8], color: [193, 190, 177], joint: 0.016,
    variation: 8, grain: 8,
  },
  granite: {
    repeat: 4.8, tiles: [8, 16], color: [191, 185, 171], joint: 0.015,
    variation: 11, grain: 9, staggered: true,
  },
  brick: {
    repeat: 2.4, tiles: [10, 20], color: [159, 102, 81], joint: 0.012,
    variation: 25, grain: 9, staggered: true,
  },
  square: {
    repeat: 5.4, tiles: [9, 9], color: [199, 195, 181], joint: 0.02,
    variation: 5, grain: 6, bands: 0.2,
  },
  terrace: {
    repeat: 4.8, tiles: [8, 8], color: [191, 187, 174], joint: 0.014,
    variation: 4, grain: 6, bands: 0.24,
  },
  lowerWalk: {
    repeat: 3.6, tiles: [6, 12], color: [153, 154, 148], joint: 0.018,
    variation: 12, grain: 9, staggered: true,
  },
  gate: {
    repeat: 4.8, tiles: [2, 2], color: [188, 182, 164], joint: 0.1,
    jointColor: "#c7a94e", variation: 2, grain: 3,
  },
};

export function pavingTexture(type, anisotropy = 6) {
  const {
    repeat, tiles, color, joint, jointColor, variation, grain, staggered, bands,
  } = paving[type];
  const canvas = document.createElement("canvas");
  const size = 256;
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  let seed = 57683;
  const random = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const rgb = (shift) => `rgb(${color.map((value) => value + shift).join(",")})`;

  ctx.fillStyle = jointColor ?? rgb(tiles ? -22 : 0);
  ctx.fillRect(0, 0, size, size);
  if (tiles) {
    const [columns, rows] = tiles;
    const w = size / columns, h = size / rows;
    const gap = (joint / repeat) * size;
    for (let row = 0; row < rows; row++) {
      const shift = staggered && row % 2 ? w / 2 : 0;
      for (let col = 0; col < columns; col++) {
        const x = col * w + shift;
        const y = row * h;
        ctx.fillStyle = rgb((random() - 0.5) * variation);
        ctx.fillRect(x + gap, y + gap, w - gap, h - gap);
        if (x + w > size) ctx.fillRect(x + gap - size, y + gap, w - gap, h - gap);
      }
    }
    if (bands) {
      const width = (bands / repeat) * size;
      ctx.fillStyle = rgb(-31);
      ctx.fillRect(0, 0, width, size);
      ctx.fillRect(0, 0, size, width);
    }
  }

  const img = ctx.getImageData(0, 0, size, size);
  for (let i = 0; i < img.data.length; i += 4) {
    const n = (random() - 0.5) * grain;
    for (let j = 0; j < 3; j++) img.data[i + j] += n;
  }
  ctx.putImageData(img, 0, 0);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.anisotropy = anisotropy;
  return map;
}

export function roadEdgeWidth(road) {
  if (road.kind === "path") return 0.36;
  return road.kind === "street" ? 2.6 : 1.2;
}

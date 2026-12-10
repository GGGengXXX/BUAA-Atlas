import {
  Color, DataTexture, LinearFilter, LinearMipmapLinearFilter, MeshStandardMaterial, RepeatWrapping,
  RGBAFormat, SRGBColorSpace, type MeshStandardMaterialParameters,
} from "three";
import room from "./data/room.json" with { type: "json" };

type Finish = "paint" | "concrete" | "tile" | "wood";

function clampByte(value: number) {
  return Math.max(0, Math.min(255, Math.round(value * 255)));
}

/**
 * 水彩微像素程序化肌理：
 * 遵循 campus-open-suite 的干湿晕染 + 暖光冷影规律（亮部微暖、暗部微冷），
 * 柔和化机械瓷砖缝并开启 8× 各向异性 Mipmap，防止近远景闪烁。
 */
export function makeSurface(
  finish: Finish,
  appearance: MeshStandardMaterialParameters,
  { indoors = true }: { indoors?: boolean } = {},
) {
  const { resolution } = room.finishes;
  const { repeat, grain, tone, joint } = room.finishes[finish];
  const pixels = new Uint8Array(resolution * resolution * 4);
  const softJoint = finish === "tile" ? joint * 0.72 : joint;
  const jointFloor = finish === "tile" ? 0.88 : 0.82;

  for (let y = 0; y < resolution; y += 1) {
    for (let x = 0; x < resolution; x += 1) {
      const u = x / resolution;
      const v = y / resolution;
      const jointEdge = Math.min(u, v, 1 - u, 1 - v);
      // 低频水彩干湿晕染波纹（避免塑料纯平感与硬网格重复）
      const wash = Math.sin(u * Math.PI * 2 + Math.cos(v * Math.PI * 2) * 1.4) * 0.55
        + Math.cos((u + v) * Math.PI * 4) * 0.25;
      const ripple = Math.sin(u * Math.PI * 6 + Math.cos(v * Math.PI * 8)) * Math.cos(v * Math.PI * 10);
      const hash = ((Math.imul(x + 1, 73856093) ^ Math.imul(y + 1, 19349663)) >>> 9) % 251 / 250 - 0.5;
      // 微像素纸面与骨料稀疏点缀
      const cellX = x >> 2;
      const cellY = y >> 2;
      const cellHash = ((Math.imul(cellX + 7, 19349663) ^ Math.imul(cellY + 13, 83492791)) >>> 10) % 100 / 100;
      const fleck = cellHash > 0.94 ? 0.045 : cellHash < 0.05 ? -0.045 : 0;
      const streak = finish === "wood"
        ? Math.sin(v * Math.PI * 20 + Math.sin(u * Math.PI * 2) * 1.1) * 0.44
        : 0;

      const delta = grain * (streak + wash * 0.34 + ripple * 0.20 + hash * 0.28) + fleck;
      const shade = jointEdge < softJoint ? jointFloor : tone + delta;
      // 暖光冷影微偏色：亮部带一点日光米黄，暗部微偏清冷天青
      const warmShift = Math.max(0, shade - tone) * 0.16;
      const coolShift = Math.max(0, tone - shade) * 0.18;
      const r = shade + warmShift * 0.85 - coolShift * 0.45;
      const g = shade + warmShift * 0.42 - coolShift * 0.12;
      const b = shade - warmShift * 0.55 + coolShift * 0.58;

      const at = (y * resolution + x) * 4;
      pixels[at] = clampByte(r);
      pixels[at + 1] = clampByte(g);
      pixels[at + 2] = clampByte(b);
      pixels[at + 3] = 255;
    }
  }

  const texture = new DataTexture(pixels, resolution, resolution, RGBAFormat);
  texture.colorSpace = SRGBColorSpace;
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.magFilter = LinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = 8;
  texture.needsUpdate = true;

  const material = new MeshStandardMaterial({ ...appearance, map: texture });
  material.userData.surfaceRepeat = repeat;
  if (indoors) {
    material.userData.noSnow = true;
    // 室内日光灯柔和暖白补光：避免屋顶遮蔽太阳或夜间/雾霾时室内发暗发蓝，保留水彩温润通透感。
    const warmTint = new Color(appearance.color ?? "#efeae0").lerp(new Color("#fff5e2"), 0.22);
    material.emissive.copy(warmTint);
    material.emissiveIntensity = 0.26;
  }
  return material;
}

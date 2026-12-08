import * as T from "three";
import {
  createWatercolorPixelMaterial, MATERIAL_PRESET_CATALOG,
} from "../../vendor/campus-open-suite/world-kits/campus-material-presets.js";

type SurfaceMaterial = T.MeshLambertMaterial | T.MeshPhongMaterial | T.MeshStandardMaterial | T.MeshBasicMaterial;

// 复用上游的干湿晕染、微像素色块与 Mipmap；全场景共享纹理，避免按楼重复生成。
const plaster = createWatercolorPixelMaterial({ preset: "plaster_watercolor", disposable: false });
const plasterSpec = MATERIAL_PRESET_CATALOG.plaster_watercolor;
const washUniforms = {
  uAtlasWash: { value: plaster.map },
  uAtlasWashBase: { value: new T.Color(plasterSpec.baseColor) },
  uAtlasWashMetres: { value: plasterSpec.tileMeters },
};

const vertexParameters = /* glsl */ `
varying vec3 vAtlasWashWorld;
varying vec3 vAtlasWashNormal;
`;
const worldPosition = /* glsl */ `
vec4 atlasWashPosition = vec4(transformed, 1.0);
#ifdef USE_INSTANCING
  atlasWashPosition = instanceMatrix * atlasWashPosition;
#endif
vAtlasWashWorld = (modelMatrix * atlasWashPosition).xyz;
vAtlasWashNormal = inverseTransformDirection(transformedNormal, viewMatrix);
`;
// Basic 材质的预烘焙室内表面没有 transformedNormal，单独求逆转置法线。
const basicNormal = /* glsl */ `
vec3 atlasNormal = normal;
#ifdef USE_INSTANCING
  mat3 atlasInstance = mat3(instanceMatrix);
  atlasNormal /= vec3(dot(atlasInstance[0], atlasInstance[0]),
    dot(atlasInstance[1], atlasInstance[1]), dot(atlasInstance[2], atlasInstance[2]));
  atlasNormal = atlasInstance * atlasNormal;
#endif
vAtlasWashNormal = inverseTransformDirection(normalMatrix * atlasNormal, viewMatrix);
`;
const fragmentParameters = /* glsl */ `
uniform sampler2D uAtlasWash;
uniform vec3 uAtlasWashBase;
uniform float uAtlasWashMetres;
varying vec3 vAtlasWashWorld;
varying vec3 vAtlasWashNormal;
`;
const fragmentWash = /* glsl */ `
// 世界米制三平面映射：合并几何没有 UV，实例缩放和竖墙也保持同样的色块尺寸。
vec3 atlasWashAxis = pow(abs(normalize(vAtlasWashNormal)), vec3(8.0));
atlasWashAxis /= max(dot(atlasWashAxis, vec3(1.0)), 0.0001);
vec3 atlasWashPoint = vAtlasWashWorld / uAtlasWashMetres;
vec3 atlasWash = texture2D(uAtlasWash, atlasWashPoint.zy).rgb * atlasWashAxis.x
               + texture2D(uAtlasWash, atlasWashPoint.xz).rgb * atlasWashAxis.y
               + texture2D(uAtlasWash, atlasWashPoint.xy).rgb * atlasWashAxis.z;
// 保留实拍立面、道路标线和原有顶点固有色，只叠加原仓库的纸感与色块变化。
diffuseColor.rgb *= mix(vec3(1.0), clamp(atlasWash / uAtlasWashBase, 0.58, 1.34), 0.64);
`;

function isSurface(material: T.Material): material is SurfaceMaterial {
  return material instanceof T.MeshLambertMaterial || material instanceof T.MeshPhongMaterial ||
    material instanceof T.MeshStandardMaterial || material instanceof T.MeshBasicMaterial;
}

/** 全校常规受光表面共用材质策略；玻璃、人物、文字和专用植被着色保持各自的管线。 */
export function applyCampusWatercolorMaterials(root: T.Object3D) {
  const seen = new Set<T.Material>();
  let patched = 0;
  root.traverse((object) => {
    if (!(object instanceof T.Mesh) || object.userData.noPixelShade) return;
    const materials = Array.isArray(object.material) ? object.material : [object.material];
    for (const material of materials) {
      if (!material || seen.has(material)) continue;
      seen.add(material);
      if (!isSurface(material) || !material.toneMapped || material.transparent || material.alphaTest > 0 ||
        material.userData.noPixelShade || material.userData._atlasWatercolor ||
        material.userData._materialPreset || material.userData._isWindowGlass ||
        material.userData._isSkylightGlass || material.userData._campus3to2Patched ||
        (!(material instanceof T.MeshBasicMaterial) && material.userData._pxShade && material.userData._pxShade !== "toon")) continue;
      const previousCompile = material.onBeforeCompile;
      const previousKey = material.customProgramCacheKey.bind(material);
      material.onBeforeCompile = (shader, renderer) => {
        previousCompile.call(material, shader, renderer);
        Object.assign(shader.uniforms, washUniforms);
        shader.vertexShader = shader.vertexShader
          .replace("#include <common>", `#include <common>\n${vertexParameters}`)
          .replace("#include <worldpos_vertex>", `#include <worldpos_vertex>\n${material instanceof T.MeshBasicMaterial ?
            worldPosition.replace("vAtlasWashNormal = inverseTransformDirection(transformedNormal, viewMatrix);", basicNormal) : worldPosition}`);
        shader.fragmentShader = shader.fragmentShader
          .replace("#include <common>", `#include <common>\n${fragmentParameters}`)
          .replace("#include <color_fragment>", `#include <color_fragment>\n${fragmentWash}`);
      };
      material.customProgramCacheKey = () => `${previousKey()}|atlas-world-watercolor-v1`;
      material.userData._atlasWatercolor = true;
      material.needsUpdate = true;
      patched++;
    }
  });
  return patched;
}

/** 原仓库水彩水面材质；ShapeGeometry 的 UV 单位为米。 */
export function createCampusWaterMaterial() {
  const material = createWatercolorPixelMaterial({ preset: "water_watercolor", noSnow: true, disposable: false });
  material.map!.repeat.setScalar(1 / MATERIAL_PRESET_CATALOG.water_watercolor.tileMeters);
  return material;
}

/** 给已有平面倒影叠加同源水彩水色，保留真实水岸和反射相机。 */
export function applyCampusWaterReflection(material: T.Material | T.Material[]) {
  if (!(material instanceof T.ShaderMaterial)) return;
  const water = createCampusWaterMaterial();
  material.uniforms.uAtlasWaterWash = { value: water.map };
  material.vertexShader = `varying vec2 vAtlasWaterMetres;\n${material.vertexShader}`
    .replace(/void main\s*\(\s*\)\s*\{/, "void main() {\nvAtlasWaterMetres = (modelMatrix * vec4(position, 1.0)).xz;");
  material.fragmentShader = `uniform sampler2D uAtlasWaterWash;\nvarying vec2 vAtlasWaterMetres;\n${material.fragmentShader}`
    .replace("#include <tonemapping_fragment>", `gl_FragColor.rgb = mix(gl_FragColor.rgb, texture2D(uAtlasWaterWash, vAtlasWaterMetres / ${MATERIAL_PRESET_CATALOG.water_watercolor.tileMeters.toFixed(1)}).rgb, 0.16);\n#include <tonemapping_fragment>`);
  material.needsUpdate = true;
}

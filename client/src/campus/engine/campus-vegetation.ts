import * as T from "three";
import {
  patchFoliageMaterial, UNIFIED_SHRUB_FRAGMENT_BLOCK,
} from "../../vendor/campus-open-suite/world-kits/campus-foliage-shading.js";

type LitMaterial = T.MeshLambertMaterial | T.MeshPhongMaterial | T.MeshStandardMaterial;

/** 只用于识别已有植物几何的绿色实例，不能用来判断普通建筑或街具。 */
export function isPlantColor(color: T.Color) {
  return color.g > color.r * 1.12 && color.g > color.b * 1.18 && color.g > 0.025;
}

export function createCampusFoliageMaterial() {
  const material = new T.MeshLambertMaterial({ color: "#739652" });
  patchFoliageMaterial(material, "atlas-bush-v1", UNIFIED_SHRUB_FRAGMENT_BLOCK);
  return material;
}

function allPlantColors(mesh: T.Mesh, material: LitMaterial) {
  // 排除盒状建筑、雕塑、绿色座椅等；只有全部呈叶色的原始植物体才自动接管。
  if (!/^(Icosahedron|Dodecahedron|Cone|Sphere)Geometry$/.test(mesh.geometry.type) || material.map) return false;
  const tint = new T.Color();
  const colors = mesh instanceof T.InstancedMesh && mesh.instanceColor ||
    material.vertexColors && mesh.geometry.getAttribute("color");
  if (!colors) return isPlantColor(material.color);
  for (let i = 0; i < colors.count; i++) {
    tint.fromBufferAttribute(colors, i).multiply(material.color);
    if (!isPlantColor(tint)) return false;
  }
  return colors.count > 0;
}

/** 在天气补丁和实例分块之前运行。保留专属植物的树位、形体与碰撞。 */
export function applyCampusVegetation(root: T.Object3D) {
  let meshes = 0;
  const clones = new Map<T.Material, LitMaterial>();
  root.traverse((object) => {
    if (!(object instanceof T.Mesh) || Array.isArray(object.material)) return;
    for (let p: T.Object3D | null = object; p; p = p.parent) {
      if (p.userData.noPixelShade || p.userData.weatherIgnore) return;
    }
    const original = object.material;
    if (!(original instanceof T.MeshLambertMaterial || original instanceof T.MeshPhongMaterial ||
      original instanceof T.MeshStandardMaterial)) return;
    if (original.userData._campus3to2Patched) {
      object.userData.weatherIgnore = true;
      meshes++;
      return;
    }
    if (!allPlantColors(object, original)) return;
    // 同一材质可能同时用于树叶和石头，克隆只交给植物实例。
    let material = clones.get(original);
    if (!material) {
      material = original.clone();
      material.onBeforeCompile = original.onBeforeCompile;
      material.customProgramCacheKey = original.customProgramCacheKey.bind(original);
      patchFoliageMaterial(material, "atlas-bush-v1", UNIFIED_SHRUB_FRAGMENT_BLOCK);
      clones.set(original, material);
    }
    object.material = material;
    object.userData.weatherIgnore = true;
    meshes++;
  });
  return meshes;
}

import * as T from "three";

function inherited(object: T.Object3D, key: string) {
  for (let p: T.Object3D | null = object; p; p = p.parent) if (p.userData[key]) return true;
  return false;
}

/** 检查场景中的每个材质槽，包括暂时不可见的楼层、远景与画质替代物。 */
export function auditCampusArt(root: T.Object3D) {
  const categories: Record<string, number> = {};
  const uncovered: { name: string; type: string }[] = [];
  let slots = 0;
  root.traverse((object) => {
    if (!(object instanceof T.Mesh)) return;
    for (const material of Array.isArray(object.material) ? object.material : [object.material]) {
      if (!material?.isMaterial) continue;
      slots++;
      let category: string;
      if (inherited(object, "atlasSky")) category = "天空与气象";
      else if (inherited(object, "noPixelShade") || material.userData.noPixelShade) category = "角色与交互标记";
      else if (material.userData._pxShade === "tree" || material.userData._campus3to2Patched) category = "同源植物着色";
      else if (material instanceof T.ShaderMaterial && material.uniforms.uAtlasWaterWash) category = "同源水面";
      else if (material.userData._isWindowGlass || material.userData._isSkylightGlass) category = "玻璃";
      else if (material.userData._atlasWatercolor || material.userData._materialPreset) category = "水彩表面";
      else if (!material.toneMapped) category = "发光与标识";
      else if (material.transparent || material.alphaTest > 0) category = "透明与遮罩";
      else if (inherited(object, "weatherIgnore") && material instanceof T.ShaderMaterial) category = "天空与气象";
      else {
        category = "未覆盖";
        const names: string[] = [];
        for (let p: T.Object3D | null = object; p && p !== root; p = p.parent) if (p.name) names.unshift(p.name);
        uncovered.push({ name: names.join(" / ") || object.geometry.type, type: material.type });
      }
      categories[category] = (categories[category] ?? 0) + 1;
    }
  });
  return { slots, categories, uncovered };
}

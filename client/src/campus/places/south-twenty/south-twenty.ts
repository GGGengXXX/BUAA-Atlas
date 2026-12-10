import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { buildSouthTwentyRaw } from "./build/building.ts";
import { southTwentyBaseY, southTwentyOrigin, southTwentyYaw } from "./plan.ts";

function flipTriangleWinding(geometry: T.BufferGeometry) {
  const pos = geometry.getAttribute("position");
  const norm = geometry.getAttribute("normal");
  const uv = geometry.getAttribute("uv");
  const count = pos.count;
  for (let i = 0; i + 2 < count; i += 3) {
    const x1 = pos.getX(i + 1), y1 = pos.getY(i + 1), z1 = pos.getZ(i + 1);
    pos.setXYZ(i + 1, pos.getX(i + 2), pos.getY(i + 2), pos.getZ(i + 2));
    pos.setXYZ(i + 2, x1, y1, z1);
    if (norm) {
      const nx1 = norm.getX(i + 1), ny1 = norm.getY(i + 1), nz1 = norm.getZ(i + 1);
      norm.setXYZ(i + 1, norm.getX(i + 2), norm.getY(i + 2), norm.getZ(i + 2));
      norm.setXYZ(i + 2, nx1, ny1, nz1);
    }
    if (uv) {
      const u1 = uv.getX(i + 1), v1 = uv.getY(i + 1);
      uv.setXY(i + 1, uv.getX(i + 2), uv.getY(i + 2));
      uv.setXY(i + 2, u1, v1);
    }
  }
}

function normalizeGeometry(source: T.BufferGeometry, matrix: T.Matrix4): T.BufferGeometry {
  const nonIndexed = source.index ? source.toNonIndexed() : source.clone();
  // 只保留 position / normal / uv，确保不同图元（Box / Cylinder / Tube / RoundedBox）可无缝合并。
  for (const key of Object.keys(nonIndexed.attributes)) {
    if (key !== "position" && key !== "normal" && key !== "uv") {
      nonIndexed.deleteAttribute(key);
    }
  }
  if (!nonIndexed.getAttribute("normal")) {
    nonIndexed.computeVertexNormals();
  }
  const pos = nonIndexed.getAttribute("position");
  if (!nonIndexed.getAttribute("uv")) {
    nonIndexed.setAttribute("uv", new T.BufferAttribute(new Float32Array(pos.count * 2), 2));
  }
  nonIndexed.applyMatrix4(matrix);
  if (matrix.determinant() < 0) {
    flipTriangleWinding(nonIndexed);
  }
  return nonIndexed;
}

function mergeStaticGroup(source: T.Group, { castShadow, name }: { castShadow: boolean; name: string }) {
  source.updateMatrixWorld(true);
  const buckets = new Map<T.Material, T.BufferGeometry[]>();
  const instanceMatrix = new T.Matrix4();
  const combinedMatrix = new T.Matrix4();

  const pushGeometry = (material: T.Material, geometry: T.BufferGeometry, matrix: T.Matrix4) => {
    const normalized = normalizeGeometry(geometry, matrix);
    let list = buckets.get(material);
    if (!list) {
      list = [];
      buckets.set(material, list);
    }
    list.push(normalized);
  };

  source.traverse((object) => {
    if (!object.visible) return;
    if (object instanceof T.InstancedMesh) {
      const material = Array.isArray(object.material) ? object.material[0] : object.material;
      if (!material) return;
      for (let i = 0; i < object.count; i++) {
        object.getMatrixAt(i, instanceMatrix);
        combinedMatrix.multiplyMatrices(object.matrixWorld, instanceMatrix);
        pushGeometry(material, object.geometry, combinedMatrix);
      }
      return;
    }
    if (object instanceof T.Mesh) {
      const material = Array.isArray(object.material) ? object.material[0] : object.material;
      if (!material) return;
      pushGeometry(material, object.geometry, object.matrixWorld);
    }
  });

  const mergedGroup = new T.Group();
  mergedGroup.name = name;
  let drawCalls = 0;
  let triangles = 0;

  for (const [material, geometries] of buckets.entries()) {
    const merged = mergeGeometries(geometries, false);
    for (const g of geometries) g.dispose();
    if (!merged) continue;
    merged.computeBoundingSphere();
    const mesh = new T.Mesh(merged, material);
    mesh.castShadow = castShadow && !material.transparent && material.toneMapped;
    mesh.receiveShadow = true;
    mergedGroup.add(mesh);
    drawCalls += 1;
    triangles += merged.getAttribute("position").count / 3;
  }

  return { group: mergedGroup, drawCalls, triangles };
}

/**
 * 构建融入校园地图的南区 20 公寓（水彩材质 + 静态按材质合批 + 远景室内陈设 LOD）。
 */
export function buildSouthTwenty() {
  const { shell: rawShell, detail: rawDetail } = buildSouthTwentyRaw();
  const shell = mergeStaticGroup(rawShell, { castShadow: true, name: "南区20公寓 · 建筑主体" });
  const detail = mergeStaticGroup(rawDetail, { castShadow: false, name: "南区20公寓 · 精细室内" });

  const root = new T.Group();
  root.name = "南区20公寓";
  root.position.set(southTwentyOrigin[0], southTwentyBaseY, southTwentyOrigin[1]);
  root.rotation.y = southTwentyYaw;
  root.add(shell.group, detail.group);

  root.userData.detailGroup = detail.group;
  root.userData.stats = {
    shellDrawCalls: shell.drawCalls,
    detailDrawCalls: detail.drawCalls,
    totalDrawCalls: shell.drawCalls + detail.drawCalls,
    shellTriangles: Math.round(shell.triangles),
    detailTriangles: Math.round(detail.triangles),
    totalTriangles: Math.round(shell.triangles + detail.triangles),
  };
  root.userData.updateLod = (playerX: number | null, playerZ: number | null, inside = false) => {
    if (inside) {
      detail.group.visible = true;
      return;
    }
    if (playerX === null || playerZ === null) {
      detail.group.visible = false;
      return;
    }
    const dist = Math.hypot(playerX - southTwentyOrigin[0], playerZ - southTwentyOrigin[1]);
    detail.group.visible = dist < 115;
  };
  return root;
}

export function addSouthTwenty(scene: T.Scene) {
  const group = buildSouthTwenty();
  scene.add(group);
  return group;
}

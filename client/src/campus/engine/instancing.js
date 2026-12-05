import * as T from "three";

/**
 * 全校范围的 InstancedMesh 只有一个包围球，镜头看向哪里都要整体绘制（并参与阴影）。
 * 这里按 cell 米（默认 160）的网格把实例拆成若干子 InstancedMesh，挂在原网格下面：
 * 原网格本身不再绘制（layers 清空），子网格各有包围球，可被视锥剔除。
 * 原网格的 visible 仍控制整组显示，外部代码无需改动。
 *
 * 返回的句柄可以按原实例编号隐藏/恢复实例（近景替换树木时使用）。
 */
const matrix = new T.Matrix4(),
  position = new T.Vector3(),
  color = new T.Color(),
  zero = new T.Matrix4().makeScale(0, 0, 0);

export function chunkInstancedMesh(mesh, cell = 160) {
  mesh.userData.chunked = true;
  const count = mesh.count;
  const buckets = new Map();
  const keyOf = new Int32Array(count);
  for (let i = 0; i < count; i++) {
    mesh.getMatrixAt(i, matrix);
    position.setFromMatrixPosition(matrix);
    const key = Math.floor(position.x / cell) * 4096 + Math.floor(position.z / cell);
    if (!buckets.has(key)) buckets.set(key, []);
    buckets.get(key).push(i);
    keyOf[i] = key;
  }
  if (buckets.size < 2) return null;
  const chunkOf = new Array(count), slotOf = new Int32Array(count);
  const chunks = [];
  for (const ids of buckets.values()) {
    const chunk = new T.InstancedMesh(mesh.geometry, mesh.material, ids.length);
    chunk.name = mesh.name;
    chunk.userData.chunked = true;
    chunk.castShadow = mesh.castShadow;
    chunk.receiveShadow = mesh.receiveShadow;
    chunk.renderOrder = mesh.renderOrder;
    ids.forEach((id, j) => {
      mesh.getMatrixAt(id, matrix);
      chunk.setMatrixAt(j, matrix);
      if (mesh.instanceColor) {
        mesh.getColorAt(id, color);
        chunk.setColorAt(j, color);
      }
      chunkOf[id] = chunk;
      slotOf[id] = j;
    });
    chunk.computeBoundingSphere();
    mesh.add(chunk);
    chunks.push(chunk);
  }
  mesh.layers.disableAll();
  const dirty = new Set();
  return {
    chunks,
    hide(id) {
      chunkOf[id].setMatrixAt(slotOf[id], zero);
      dirty.add(chunkOf[id]);
    },
    show(id) {
      mesh.getMatrixAt(id, matrix);
      chunkOf[id].setMatrixAt(slotOf[id], matrix);
      dirty.add(chunkOf[id]);
    },
    commit() {
      for (const chunk of dirty) chunk.instanceMatrix.needsUpdate = true;
      dirty.clear();
    },
  };
}

const trianglesOf = (mesh) =>
  ((mesh.geometry.index ? mesh.geometry.index.count : mesh.geometry.attributes.position.count) / 3) * mesh.count;

/**
 * 把场景里静态的大型 InstancedMesh 分块。userData.dynamic 的网格（会改实例的）跳过。
 * 总三角形少于 minTriangles 的不分块：省下的顶点不值得多出来的 draw call。
 */
export function chunkStaticInstances(root, { cell = 160, minTriangles = 30000 } = {}) {
  const targets = [];
  root.traverse((o) => {
    if (o.isInstancedMesh && !o.userData.dynamic && !o.userData.chunked && trianglesOf(o) >= minTriangles) targets.push(o);
  });
  let split = 0;
  for (const mesh of targets) {
    mesh.userData.chunked = true;
    if (chunkInstancedMesh(mesh, cell)) split++;
  }
  return split;
}

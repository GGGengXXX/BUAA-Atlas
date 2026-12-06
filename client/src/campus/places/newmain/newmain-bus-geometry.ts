import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

const unitBox = new T.BoxGeometry();
const matte = new T.MeshLambertMaterial({ vertexColors: true });

export function mergeBusGeometry(parts: T.BufferGeometry[]) {
  const geometry = mergeGeometries(parts);
  for (const part of parts) part.dispose();
  if (!geometry) throw new Error("新主楼校车站几何合并失败");
  return geometry;
}

// 沿用沙河校车站按顶点着色批量合并的做法，避免引入沙河底图数据。
export class BusStopDetails {
  private parts: T.BufferGeometry[] = [];

  geometry(source: T.BufferGeometry, color: string) {
    const geometry = source.index ? source.toNonIndexed() : source;
    geometry.deleteAttribute("uv");
    const tint = new T.Color(color);
    const rgb = new Float32Array(geometry.getAttribute("position").count * 3);
    for (let i = 0; i < rgb.length; i += 3) tint.toArray(rgb, i);
    geometry.setAttribute("color", new T.BufferAttribute(rgb, 3));
    this.parts.push(geometry);
  }

  box(x: number, y: number, z: number, w: number, h: number, d: number, color: string) {
    this.geometry(unitBox.clone().scale(w, h, d).translate(x, y, z), color);
  }

  merge() {
    const geometry = mergeBusGeometry(this.parts);
    this.parts.length = 0;
    return geometry;
  }

  finish(group: T.Group, name: string, material: T.Material = matte, shadows = true) {
    const mesh = new T.Mesh(this.merge(), material);
    mesh.name = name;
    mesh.castShadow = shadows;
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  }
}

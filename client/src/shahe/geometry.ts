import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { east, local, rect, site, type Point } from "./data/campus.ts";

export const yaw = Math.atan2(-east[1], east[0]);
const unitBox = new T.BoxGeometry();
const matte = new T.MeshLambertMaterial({ vertexColors: true });
const indoorMatte = new T.MeshLambertMaterial({
  vertexColors: true, emissive: "#b59b77", emissiveIntensity: 0.29,
});
const glass = new T.MeshPhongMaterial({ vertexColors: true, shininess: 65, specular: 0x879ba4, side: T.DoubleSide });
glass.userData._isWindowGlass = true;
type Finish = "matte" | "glass";

function shapeOf(ring: Point[]) {
  const shape = new T.Shape();
  ring.forEach(([x, z], i) => (i ? shape.lineTo(x, -z) : shape.moveTo(x, -z)));
  shape.closePath();
  return shape;
}

export class Details {
  private parts: Record<Finish, T.BufferGeometry[]> = { matte: [], glass: [] };

  geometry(geometry: T.BufferGeometry, color: T.ColorRepresentation, finish: Finish = "matte") {
    geometry.deleteAttribute("uv");
    const c = new T.Color(color);
    const colors = new Float32Array(geometry.attributes.position.count * 3);
    for (let i = 0; i < colors.length; i += 3) c.toArray(colors, i);
    geometry.setAttribute("color", new T.BufferAttribute(colors, 3));
    this.parts[finish].push(geometry.index ? geometry.toNonIndexed() : geometry);
  }

  box(x: number, y: number, z: number, w: number, h: number, d: number, color: T.ColorRepresentation,
    rotation = yaw, finish: Finish = "matte") {
    if (w <= 0 || d <= 0 || h <= 0) return;
    this.geometry(unitBox.clone().scale(w, h, d).rotateY(rotation).translate(x, y, z), color, finish);
  }

  block(u0: number, v0: number, u1: number, v1: number, bottom: number, top: number,
    color: T.ColorRepresentation, finish: Finish = "matte") {
    const [x, z] = site((u0 + u1) / 2, (v0 + v1) / 2);
    this.box(x, (bottom + top) / 2, z, u1 - u0, top - bottom, v1 - v0, color, yaw, finish);
  }

  extrusion(ring: Point[], bottom: number, top: number, color: T.ColorRepresentation, holes: Point[][] = []) {
    const shape = shapeOf(ring);
    shape.holes.push(...holes.map(shapeOf));
    const g = new T.ExtrudeGeometry(shape, { depth: top - bottom, bevelEnabled: false });
    this.geometry(g.rotateX(-Math.PI / 2).translate(0, bottom, 0), color);
  }

  flat(ring: Point[], y: number, color: T.ColorRepresentation, holes: Point[][] = []) {
    const shape = shapeOf(ring);
    shape.holes.push(...holes.map(shapeOf));
    this.geometry(new T.ShapeGeometry(shape).rotateX(-Math.PI / 2).translate(0, y, 0), color);
  }

  line(a: Point, b: Point, y: number, width: number, height: number, color: T.ColorRepresentation) {
    const dx = b[0] - a[0], dz = b[1] - a[1];
    this.box((a[0] + b[0]) / 2, y, (a[1] + b[1]) / 2, Math.hypot(dx, dz), height, width,
      color, Math.atan2(-dz, dx));
  }

  solidRect(u: number, v: number, r: number, t: number, y: number, color: T.ColorRepresentation) {
    this.flat(rect(u, v, r, t), y, color);
  }

  finish(parent: T.Object3D, name: string, { shadows = true, indoor = false } = {}) {
    for (const finish of ["matte", "glass"] as const) {
      const parts = this.parts[finish];
      if (!parts.length) continue;
      const combined = mergeGeometries(parts);
      if (!combined) throw new Error("沙河校区几何合并失败");
      const mesh = new T.Mesh(combined, finish === "glass" ? glass : indoor ? indoorMatte : matte);
      mesh.name = name;
      mesh.castShadow = shadows && finish === "matte";
      mesh.receiveShadow = true;
      parent.add(mesh);
      for (const part of parts) part.dispose();
      parts.length = 0;
    }
  }
}

export function circle(u: number, v: number, radius: number, count = 48): Point[] {
  return Array.from({ length: count }, (_, i) => {
    const angle = i * Math.PI * 2 / count;
    return site(u + radius * Math.cos(angle), v + radius * Math.sin(angle));
  });
}

export function sign(parent: T.Object3D, message: string, at: Point, y: number,
  width: number, height: number, facing: number, color = "#efe6c5", background?: string) {
  const canvas = document.createElement("canvas");
  canvas.width = 768;
  canvas.height = Math.round(768 * height / width);
  const ctx = canvas.getContext("2d")!;
  if (background) {
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  ctx.font = `600 ${Math.round(canvas.height * 0.72)}px "PingFang SC","Microsoft YaHei",sans-serif`;
  ctx.fillStyle = color;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(message, canvas.width / 2, canvas.height * 0.51, canvas.width * 0.94);
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  const mesh = new T.Mesh(new T.PlaneGeometry(width, height), new T.MeshBasicMaterial({
    map: texture, transparent: !background, alphaTest: background ? 0 : 0.36, depthWrite: true,
  }));
  mesh.position.set(at[0], y, at[1]);
  mesh.rotation.y = facing;
  parent.add(mesh);
}

export function siteBounds(points: Point[]) {
  const positions = points.map(local);
  return [Math.min(...positions.map(([x]) => x)), Math.min(...positions.map(([, z]) => z)),
    Math.max(...positions.map(([x]) => x)), Math.max(...positions.map(([, z]) => z))] as const;
}

import * as T from "three";

/**
 * 把一批轴对齐方块合并成一个 BufferGeometry（顶点色 + 预烘焙的面明暗），一次 draw call。
 * 像素风的“光照”完全靠面明暗与颜色，不需要实时灯光。
 */
const SHADE = { top: 1, bottom: 0.55, n: 0.74, s: 0.9, e: 0.84, w: 0.68 };
const tmp = new T.Color();

export class VoxelBuilder {
  private pos: number[] = [];
  private col: number[] = [];
  // 当前放置变换：旋转（90° 的倍数）+ 平移。
  private cos = 1;
  private sin = 0;
  private ox = 0;
  private oy = 0;
  private oz = 0;

  /** 设置后续方块的放置：局部原点移到 (x, y, z)，绕 y 轴转 rot 度（使用者面朝方向，0 = 北）。 */
  place(x: number, y: number, z: number, rot = 0): this {
    const a = (rot * Math.PI) / 180;
    this.cos = Math.round(Math.cos(a));
    this.sin = Math.round(Math.sin(a));
    this.ox = x;
    this.oy = y;
    this.oz = z;
    return this;
  }

  private stack: Array<[number, number, number, number, number]> = [];

  /** 保存当前变换（配合 pop 使用），用于道具内部的子部件。 */
  push(): this {
    this.stack.push([this.cos, this.sin, this.ox, this.oy, this.oz]);
    return this;
  }

  pop(): this {
    const s = this.stack.pop();
    if (s) [this.cos, this.sin, this.ox, this.oy, this.oz] = s;
    return this;
  }

  /** 在当前局部坐标系中平移原点。 */
  translate(dx: number, dz: number): this {
    this.ox += dx * this.cos - dz * this.sin;
    this.oz += dx * this.sin + dz * this.cos;
    return this;
  }

  /** 在当前局部坐标系中再旋转 deg 度（90° 的倍数）。 */
  turn(deg: number): this {
    if (!deg) return this;
    const a = (deg * Math.PI) / 180, c = Math.round(Math.cos(a)), s = Math.round(Math.sin(a));
    [this.cos, this.sin] = [this.cos * c - this.sin * s, this.sin * c + this.cos * s];
    return this;
  }

  /** 方块：底面中心 (x, y, z)，尺寸 w × h × d（局部坐标，米），颜色。 */
  box(x: number, y: number, z: number, w: number, h: number, d: number, color: T.ColorRepresentation, faces = 0b111111): this {
    const cx = this.ox + x * this.cos - z * this.sin;
    const cz = this.oz + x * this.sin + z * this.cos;
    const swap = this.sin !== 0;
    const W = swap ? d : w, D = swap ? w : d;
    const x0 = cx - W / 2, x1 = cx + W / 2, z0 = cz - D / 2, z1 = cz + D / 2;
    const y0 = this.oy + y, y1 = y0 + h;
    tmp.set(color);
    const { r, g, b } = tmp;
    const quad = (shade: number, ...p: number[]) => {
      for (const k of [0, 1, 2, 0, 2, 3]) {
        this.pos.push(p[k * 3], p[k * 3 + 1], p[k * 3 + 2]);
        this.col.push(r * shade, g * shade, b * shade);
      }
    };
    if (faces & 1) quad(SHADE.top, x0, y1, z0, x0, y1, z1, x1, y1, z1, x1, y1, z0);
    if (faces & 2) quad(SHADE.s, x0, y0, z1, x1, y0, z1, x1, y1, z1, x0, y1, z1);
    if (faces & 4) quad(SHADE.n, x1, y0, z0, x0, y0, z0, x0, y1, z0, x1, y1, z0);
    if (faces & 8) quad(SHADE.e, x1, y0, z1, x1, y0, z0, x1, y1, z0, x1, y1, z1);
    if (faces & 16) quad(SHADE.w, x0, y0, z0, x0, y0, z1, x0, y1, z1, x0, y1, z0);
    if (faces & 32) quad(SHADE.bottom, x0, y0, z0, x1, y0, z0, x1, y0, z1, x0, y0, z1);
    return this;
  }

  /** 水平面上的一块颜色（地面像素），世界坐标。 */
  flat(x0: number, z0: number, x1: number, z1: number, y: number, color: T.ColorRepresentation): this {
    tmp.set(color);
    for (const [x, z] of [[x0, z0], [x0, z1], [x1, z1], [x0, z0], [x1, z1], [x1, z0]]) {
      this.pos.push(x, y, z);
      this.col.push(tmp.r, tmp.g, tmp.b);
    }
    return this;
  }

  get empty(): boolean {
    return this.pos.length === 0;
  }

  get triangles(): number {
    return this.pos.length / 9;
  }

  mesh(material: T.Material): T.Mesh {
    const geometry = new T.BufferGeometry();
    geometry.setAttribute("position", new T.Float32BufferAttribute(this.pos, 3));
    geometry.setAttribute("color", new T.Float32BufferAttribute(this.col, 3));
    geometry.computeBoundingSphere();
    return new T.Mesh(geometry, material);
  }
}

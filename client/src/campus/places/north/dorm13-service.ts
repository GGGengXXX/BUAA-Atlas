import * as T from "three";
import { serviceOrigins, threshold } from "./dorm13-service-plan.ts";
import { levels } from "./dorm13-lift.ts";

// 标识按照片重绘。相同面板跨楼层合批，避免每层重复创建纹理。
export function serviceDetails(group: T.Group, parts: number[][]) {
  const signs = new Map<string, T.Matrix4[]>();
  const white = 0xfaf9f4,
    steel = 0xa2adb6,
    dark = 0x242936,
    oak = 0xc99b60;
  for (const x of serviceOrigins)
    for (const [f, y] of levels.entries()) {
      const b = (
        u: number,
        h: number,
        v: number,
        w: number,
        H: number,
        d: number,
        c: number,
        r = 0,
      ) => parts.push([x - u, y + h, threshold + v, w, H, d, c, r]);
      const sign = (
        key: string,
        u: number,
        h: number,
        v: number,
        w: number,
        H: number,
        side = 0,
      ) => {
        const m = new T.Matrix4()
          .makeRotationY(side ? (side * Math.PI) / 2 : Math.PI)
          .scale(new T.Vector3(w, H, 1))
          .setPosition(x - u, y + h, threshold + v);
        if (!signs.has(key)) signs.set(key, []);
        signs.get(key)!.push(m);
      };
      // 入口过梁、深色门槛、三枚橙色图标。
      b(0, 2.78, 0, 1.28, 0.69, 0.12, white);
      b(0, 0.022, 0, 1.28, 0.01, 0.17, 0x413833);
      for (const [i, k] of ["杯", "扫", "投"].entries())
        sign(k, 0.86, 2.13 - i * 0.32, -0.055, 0.25, 0.25);
      sign("禁烟", -0.89, 1.82, -0.055, 0.22, 0.32);
      if (f === 1) sign("楼层", -1.9, 1.82, -0.06, 1.54, 0.27);
      // 浅色吊顶、嵌灯。沿短廊一直能看见窗台。
      for (const [u, v, w, d] of [
        [0, 1.68, 1.26, 3.33],
        [1.95, 1.69, 2.14, 2.48],
        [0.68, 4.94, 2.78, 3.14],
      ]) {
        b(u, 2.57, v, w, 0.09, d, white);
        b(u, 2.516, v, 0.44, 0.02, 0.44, 0xffffff);
        for (let t = 0.6; t < d; t += 0.6)
          b(u, 2.524, v - d / 2 + t, w, 0.004, 0.006, 0xcacdd1);
      }
      // 独立白色墙面，避免室外冷色光照投到短廊内。
      b(-0.59, 1.29, 1.68, 0.016, 2.5, 3.33, white);
      b(0.59, 1.29, 0.37, 0.016, 2.5, 0.73, white);
      b(0.59, 1.29, 2.61, 0.016, 2.5, 1.45, white);
      b(-0.694, 1.29, 4.94, 0.016, 2.5, 3.11, white);
      b(2.065, 1.29, 4.94, 0.016, 2.5, 3.11, white);
      for (const u of [-0.58, 0.58])
        for (const [v, d] of u < 0
          ? [[1.68, 3.32]]
          : [
              [0.37, 0.72],
              [2.61, 1.44],
            ])
          b(u, 0.08, v, 0.025, 0.12, d, 0xc9bda6);
      for (const v of [0.78, 1.86]) b(0.75, 1.1, v, 0.26, 2.2, 0.065, oak);
      b(0.75, 2.36, 1.32, 0.25, 0.36, 1.09, white);
      b(0.75, 2.18, 1.32, 0.26, 0.06, 1.13, oak);
      b(0.75, 0.022, 1.32, 0.34, 0.01, 1.04, 0x403632);
      b(1.39, 1.08, 0.79, 1.03, 2.12, 0.045, oak);
      b(1.81, 1, 0.85, 0.14, 0.035, 0.12, steel);
      // 垃圾间的检修门、分类海报、桶沿黑袋与斜放的快递箱。
      b(1.94, 1.42, 2.89, 0.79, 1.64, 0.04, steel);
      b(1.94, 1.42, 2.86, 0.75, 1.6, 0.03, white);
      sign("管道井", 1.94, 1.93, 2.836, 0.26, 0.1);
      b(1.65, 1.29, 2.82, 0.055, 0.055, 0.05, steel);
      sign("分类", 2.98, 1.66, 1.52, 0.79, 0.87, 1);
      for (let i = 0; i < 5; i++)
        b(1.12 + i * 0.4, 1.28, 2.91, 0.006, 2.45, 0.01, 0xcdd3d7);
      for (let i = 1; i <= 6; i++)
        b(2.999, i * 0.39, 1.69, 0.012, 0.006, 2.41, 0xcdd3d7);
      for (const [i, [u, v]] of [
        [1.92, 2.12],
        [2.62, 2.32],
        [2.62, 1.32],
      ].entries()) {
        b(u, 0.47, v, 0.57, 0.8, 0.59, i ? 0x30343e : 0x15468a);
        for (const a of [-1, 1]) {
          b(u, 0.12, v + a * 0.24, 0.5, 0.18, 0.075, dark);
          b(u + a * 0.28, 0.9, v, 0.06, 0.12, 0.66, 0x161822);
          b(u, 0.9, v + a * 0.3, 0.59, 0.12, 0.06, dark);
        }
        b(u, 0.85, v, 0.55, 0.06, 0.57, 0x131620);
        b(u, 0.99, v, 0.44, 0.23, 0.46, 0xbb905d, i === 1 ? 0.38 : -0.23);
        b(u, 1.109, v, 0.064, 0.007, 0.46, 0xdac298, i === 1 ? 0.38 : -0.23);
        sign(i ? "其他垃圾" : "可回收物", u - 0.288, 0.54, v, 0.34, 0.34, 1);
      }
      // 窗、分格窗框、盆栽和立式暖气。
      b(0.38, 1.61, 6.47, 1.64, 1.46, 0.05, 0x243346);
      for (const u of [-0.44, 0.68, 1.2])
        b(u, 1.61, 6.428, 0.046, 1.5, 0.06, steel);
      for (const h of [0.88, 1.96, 2.34])
        b(0.38, h, 6.428, 1.67, 0.044, 0.06, steel);
      b(0.38, 0.86, 6.38, 1.76, 0.055, 0.23, 0xd3cfc3);
      for (const [i, u] of [-0.23, 0.03, 0.38, 0.62, 0.98].entries()) {
        b(u, 0.95, 6.33, 0.15, 0.13, 0.14, i % 2 ? 0xa85a3e : white);
        for (let j = -2; j <= 2; j++)
          b(
            u + j * 0.039,
            1.04 + 0.018 * (2 - Math.abs(j)),
            6.33 + 0.025 * Math.sin(j),
            0.065,
            0.11 + 0.023 * Math.cos(i + j),
            0.065,
            [0x447038, 0x689b47, 0x315f37][(j + 2) % 3],
            j * 0.33,
          );
      }
      sign("节约用水", 0.44, 0.69, 6.486, 0.49, 0.23);
      for (let j = 0; j < 9; j++)
        b(-0.65, 1.04, 5.59 + j * 0.078, 0.12, 1.72, 0.05, 0xeee4ce);
      for (const h of [0.29, 1.8])
        b(-0.65, h, 5.9, 0.09, 0.045, 0.72, 0xc5bda7);
      // 靠左的保洁车，右壁两台饮水设备，靠窗的是白色直饮机。
      b(-0.39, 0.17, 4.81, 0.53, 0.06, 0.84, steel);
      for (const a of [-1, 1])
        for (const t of [-1, 1]) {
          b(-0.39 + a * 0.22, 0.1, 4.81 + t * 0.34, 0.06, 0.14, 0.12, dark);
          b(-0.39 + a * 0.24, 0.57, 4.81 + t * 0.39, 0.027, 0.82, 0.027, steel);
          b(
            -0.39 + a * 0.12,
            0.61,
            4.81 + t * 0.18,
            0.23,
            0.86,
            0.36,
            t === 1 ? 0x252732 : 0x171a22,
            0.12 * a,
          );
        }
      b(-0.39, 0.98, 4.42, 0.51, 0.03, 0.03, steel);
      b(1.16, 0.024, 4.72, 0.84, 0.012, 2.26, 0x333137);
      b(1.76, 0.42, 5.38, 0.56, 0.8, 0.65, white);
      b(1.98, 1.13, 5.38, 0.12, 0.64, 0.65, steel);
      b(1.76, 1.61, 5.38, 0.56, 0.52, 0.65, white);
      b(1.72, 0.83, 5.38, 0.62, 0.04, 0.66, steel);
      b(1.68, 0.856, 5.38, 0.48, 0.012, 0.55, 0x93436d);
      sign("直饮水", 1.477, 1.68, 5.38, 0.34, 0.2, 1);
      sign("饮水须知", 1.477, 0.39, 5.38, 0.45, 0.56, 1);
      for (const v of [5.19, 5.38, 5.57]) {
        b(1.474, 1.45, v, 0.025, 0.043, 0.043, dark);
        b(1.65, 1.32, v, 0.027, 0.08, 0.027, steel);
      }
      b(1.79, 1.04, 4.17, 0.5, 1.24, 0.68, 0xbec5c9);
      for (const v of [3.9, 4.44]) b(1.76, 0.24, v, 0.41, 0.4, 0.045, steel);
      b(1.53, 0.45, 4.17, 0.4, 0.055, 0.71, steel);
      sign("100", 1.535, 1.47, 4.17, 0.34, 0.095, 1);
      for (const v of [3.97, 4.37]) {
        b(1.47, 0.91, v, 0.18, 0.043, 0.045, steel);
        b(1.4, 0.86, v, 0.035, 0.1, 0.037, steel);
        b(1.42, 0.97, v, 0.025, 0.08, 0.06, 0xaf252c);
      }
      b(1.71, 0.18, 4.79, 0.25, 0.32, 0.25, 0x616771);
      for (const [v, w] of [
        [4.41, 0.6],
        [4.94, 0.36],
      ]) {
        b(1.97, 2.02, v, 0.18, 0.69, w, 0xa4aba7);
        sign("当心触电", 1.875, 2.04, v, 0.2, 0.24, 1);
      }
    }
  const plane = new T.PlaneGeometry();
  for (const [key, matrices] of signs) {
    const c = document.createElement("canvas");
    c.width = key === "楼层" ? 1024 : 384;
    c.height = key === "楼层" ? 180 : 384;
    const g = c.getContext("2d")!;
    g.textAlign = "center";
    const rect = (
      x: number,
      y: number,
      w: number,
      h: number,
      color: string,
    ) => {
      g.fillStyle = color;
      g.fillRect(x, y, w, h);
    };
    const text = (
      s: string,
      x: number,
      y: number,
      size: number,
      color = "#183252",
    ) => {
      g.fillStyle = color;
      g.font = "bold " + size + "px sans-serif";
      g.fillText(s, x, y);
    };
    rect(0, 0, c.width, c.height, "#fff");
    if (["杯", "扫", "投"].includes(key)) {
      rect(0, 0, 384, 384, "#ed780f");
      g.strokeStyle = "white";
      g.lineWidth = 12;
      g.lineCap = "round";
      g.lineJoin = "round";
      g.stroke(
        new Path2D(
          key === "杯"
            ? "M98 142H243V237Q170 292 98 237Z M243 146Q326 145 288 199H243 M98 306H243 M134 68V110 M173 68V110 M212 68V110"
            : key === "扫"
              ? "M286 62L212 181Q149 161 113 240L92 258L224 311Q288 223 240 190L306 74Z M134 273L161 246 M170 288L194 258 M91 112a16 16 0 1 0 1 0 M131 152a12 12 0 1 0 1 0"
              : "M249 58a23 23 0 1 0 1 0 M220 166Q245 106 274 166V236L259 316H231L220 236Z M91 203L111 312H148L167 203 M118 176h3 M146 144h3",
        ),
      );
    } else if (key === "楼层") {
      rect(0, 10, 1024, 160, "#bcc6cb");
      rect(402, 0, 220, 180, "#182663");
      text("← 201–215", 201, 117, 65);
      text("2F", 512, 135, 116, "white");
      text("216–228 →", 824, 117, 65);
    } else if (key === "分类" || key === "饮水须知") {
      text(key === "分类" ? "北京市生活垃圾分类指引" : key, 192, 43, 28);
      const rows =
        key === "分类"
          ? [
              "可回收物   纸张   塑料   金属",
              "有害垃圾   电池   药品   灯管",
              "厨余垃圾   菜叶   果皮   剩饭",
              "其他垃圾   纸巾   尘土   陶瓷",
            ]
          : ["自备水杯", "按需取水", "注意水温", "保持清洁"];
      rows.forEach((s, i) => {
        rect(
          15,
          65 + 75 * i,
          354,
          64,
          ["#176eb3", "#b43849", "#248954", "#485068"][i],
        );
        text(s, 192, 106 + i * 75, 21, "white");
      });
    } else if (key.endsWith("物") || key === "其他垃圾") {
      rect(0, 0, 384, 384, key.endsWith("物") ? "#15468a" : "#30343e");
      text("♻", 192, 196, 184, "white");
      text(key, 192, 289, 57, "white");
    } else if (key === "禁烟") {
      text("🚭", 192, 225, 198);
      text("禁止吸烟", 192, 318, 65, "#ad2030");
    } else if (key === "当心触电") {
      text("⚡", 192, 237, 213, "#ecac09");
      text(key, 192, 331, 61);
    } else {
      if (key === "100" || key === "直饮水")
        rect(0, 0, 384, 384, key === "100" ? "#171c24" : "#19bada");
      text(
        key,
        192,
        244,
        key === "100" ? 177 : 81,
        key === "100" ? "#ff4057" : key === "直饮水" ? "white" : "#213856",
      );
    }
    const map = new T.CanvasTexture(c);
    map.colorSpace = T.SRGBColorSpace;
    const mesh = new T.InstancedMesh(
      plane,
      new T.MeshBasicMaterial({ map }),
      matrices.length,
    );
    matrices.forEach((m, i) => mesh.setMatrixAt(i, m));
    group.add(mesh);
  }
}

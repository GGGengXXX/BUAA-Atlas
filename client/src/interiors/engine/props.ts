import type { VoxelBuilder } from "./voxels.ts";
import type { PropPlacement } from "./schema.ts";
import { PROP_FOOTPRINTS } from "./footprints.ts";
import { hash } from "./materials.ts";

/**
 * 道具外观。局部坐标：原点在道具底面中心，使用者面朝 -z（北），站/坐在 +z 一侧。
 * 墙面道具（footprints 标了 wall）贴在 z = -tile/2 的墙面上，`at` 填墙前那一格。
 * 只用方块拼，颜色要“像”：抓住材质的主色和一两处标志性细节即可。
 */
export type PropBuilder = (b: VoxelBuilder, p: PropPlacement, seed: number) => void;

const num = (p: PropPlacement, key: string, fallback: number) =>
  typeof p[key] === "number" ? (p[key] as number) : fallback;
const str = (p: PropPlacement, key: string, fallback: string) =>
  typeof p[key] === "string" ? (p[key] as string) : fallback;
const pick = <T,>(list: readonly T[], n: number) => list[Math.floor(n * list.length) % list.length];

const METAL = "#6f7b85";
const STEEL = "#b9bec2";
const WOOD = "#c49a68";
const WOOD_DARK = "#8a6442";
const SHIRTS = ["#d95d4c", "#3f6fa8", "#e3b04b", "#4f8a6a", "#eeeeea", "#7a5aa0", "#2f3a4a", "#d98aa0"] as const;
const HAIR = ["#2a2422", "#3b2c25", "#1f1d1f", "#5a3d2b"] as const;
const BOOKS = ["#a8423a", "#3c6a9a", "#d6b35a", "#4b7f5a", "#e8e2d2", "#6b4a8a", "#c9763e", "#2e4a5c", "#9a9a92"] as const;

function chair(b: VoxelBuilder, z = 0, seat = "#b88a58", frame = METAL) {
  b.box(0, 0, z, 0.04, 0.45, 0.04, frame).box(0, 0.42, z, 0.4, 0.05, 0.38, seat);
  b.box(0, 0.47, z + 0.17, 0.4, 0.42, 0.04, seat);
  for (const [x, dz] of [[-0.17, -0.15], [0.17, -0.15], [-0.17, 0.15], [0.17, 0.15]]) b.box(x, 0, z + dz, 0.035, 0.42, 0.035, frame);
}

function person(b: VoxelBuilder, seed: number, sit: boolean, shirt?: string) {
  const top = shirt ?? pick(SHIRTS, seed), hair = pick(HAIR, hash(seed * 97, 3)), pants = seed > 0.5 ? "#2e3a4f" : "#3a3a3c";
  const skin = "#f0c2a0";
  if (sit) {
    b.box(-0.09, 0.42, 0.02, 0.14, 0.12, 0.4, pants).box(0.09, 0.42, 0.02, 0.14, 0.12, 0.4, pants);
    b.box(-0.09, 0, -0.16, 0.12, 0.44, 0.12, pants).box(0.09, 0, -0.16, 0.12, 0.44, 0.12, pants);
    b.box(0, 0.52, 0.14, 0.38, 0.48, 0.22, top);
    b.box(0, 1.0, 0.12, 0.24, 0.24, 0.24, skin).box(0, 1.16, 0.15, 0.27, 0.12, 0.26, hair);
    b.box(-0.2, 0.72, -0.02, 0.09, 0.09, 0.3, top).box(0.2, 0.72, -0.02, 0.09, 0.09, 0.3, top);
  } else {
    b.box(-0.09, 0, 0, 0.14, 0.8, 0.16, pants).box(0.09, 0, 0, 0.14, 0.8, 0.16, pants);
    b.box(0, 0.8, 0, 0.4, 0.58, 0.24, top);
    b.box(-0.24, 0.84, 0, 0.09, 0.52, 0.12, top).box(0.24, 0.84, 0, 0.09, 0.52, 0.12, top);
    b.box(0, 1.38, 0, 0.24, 0.26, 0.24, skin).box(0, 1.56, 0.02, 0.27, 0.12, 0.27, hair);
  }
}

export const PROPS: Record<string, PropBuilder> = {
  /** 教室双人课桌：木桌面 + 铁架，桌肚。参数 w、chairs（默认 true）、seated（0..1 坐人概率）。 */
  desk(b, p, seed) {
    const w = num(p, "w", 1.2);
    b.box(0, 0.7, 0, w, 0.04, 0.45, WOOD).box(0, 0.5, -0.02, w - 0.06, 0.12, 0.38, "#8c959c");
    for (const x of [-w / 2 + 0.04, w / 2 - 0.04]) b.box(x, 0, 0, 0.04, 0.7, 0.4, METAL);
    if (p.chairs !== false) {
      const seats = Math.max(1, Math.round(w / 0.6));
      for (let i = 0; i < seats; i++) {
        const x = -w / 2 + (i + 0.5) * (w / seats);
        b.push().translate(x, 0.42);
        if (hash(seed * 1000, i) < num(p, "seated", 0)) person(b, hash(seed * 77, i), true);
        else chair(b);
        b.pop();
      }
    }
  },
  chair(b, p) {
    chair(b, 0, str(p, "color", "#b88a58"));
  },
  stool(b, p) {
    b.box(0, 0, 0, 0.05, 0.45, 0.05, METAL).box(0, 0.43, 0, 0.32, 0.05, 0.32, str(p, "color", "#d8803c"));
  },
  /** 讲台上的多媒体讲桌。 */
  lectern(b) {
    b.box(0, 0, 0, 0.9, 0.95, 0.55, "#9aa1a7").box(0, 0.95, 0, 0.94, 0.04, 0.6, "#5f666c");
    b.box(0, 0.32, -0.278, 0.7, 0.4, 0.01, "#7d858b");
    b.box(-0.15, 0.99, 0.05, 0.42, 0.28, 0.03, "#20262b").box(0.25, 0.99, 0.08, 0.06, 0.18, 0.06, "#3a3f44");
  },
  /** 讲台（抬高 0.2 米的木台），参数 w、d。 */
  platform(b, p) {
    const w = num(p, "w", 6), d = num(p, "d", 1.5);
    b.box(0, 0, 0, w, 0.2, d, "#a77a4c").box(0, 0, d / 2 - 0.02, w, 0.2, 0.04, WOOD_DARK);
  },
  /** 推拉黑板：深绿板面、铝框、粉笔槽，偶尔有粉笔字。 */
  blackboard(b, p, seed) {
    const w = num(p, "w", 4);
    b.push().translate(0, -0.21);
    b.box(0, 0.9, 0, w + 0.1, 1.3, 0.06, "#c9cdd1").box(0, 0.95, 0.03, w, 1.2, 0.03, "#2f4b3c");
    b.box(0, 0.88, 0.07, w, 0.04, 0.12, "#c9cdd1");
    for (let i = 0; i < 6; i++) {
      const x = -w / 2 + 0.3 + hash(seed * 31, i) * (w - 0.8);
      b.box(x, 1.3 + hash(i, seed * 13) * 0.6, 0.05, 0.2 + hash(i, 9) * 0.5, 0.04, 0.01, "#d9ddd5");
    }
    b.pop();
  },
  /** 投影幕布。 */
  screen(b, p) {
    const w = num(p, "w", 2.4);
    b.push().translate(0, -0.22);
    b.box(0, 2.85, 0, w + 0.1, 0.1, 0.12, "#e9e9e6").box(0, 1.25, 0.03, w, 1.6, 0.02, "#f4f4f0");
    b.box(0, 1.2, 0.04, w, 0.06, 0.03, "#2b2b2b");
    b.pop();
  },
  /** 公告栏：软木板 + 几张纸。 */
  notice(b, p, seed) {
    const w = num(p, "w", 1.2);
    b.push().translate(0, -0.22);
    b.box(0, 1.1, 0, w, 0.8, 0.04, "#b98c58");
    for (let i = 0; i < 5; i++)
      b.box(-w / 2 + 0.15 + hash(seed, i) * (w - 0.3), 1.2 + hash(i, seed) * 0.5, 0.03, 0.18, 0.24, 0.01, pick(["#f3efe2", "#f2dd8a", "#e9b9a9", "#bcd7e8"], hash(i * 7, seed)));
    b.pop();
  },
  /** 指示牌：底色 + 白色“字条”。参数 w、color、y。 */
  sign(b, p, seed) {
    const w = num(p, "w", 1.6), y = num(p, "y", 2.3);
    b.push().translate(0, -0.22);
    b.box(0, y, 0, w, 0.36, 0.05, str(p, "color", "#1f5a8a"));
    const chars = Math.max(2, Math.round(w / 0.3));
    for (let i = 0; i < chars; i++)
      if (hash(seed, i) > 0.15) b.box(-w / 2 + (i + 0.5) * (w / chars), y + 0.1, 0.03, w / chars * 0.62, 0.16, 0.01, "#f4f1e8");
    b.pop();
  },
  clock(b) {
    b.push().translate(0, -0.22);
    b.box(0, 2.5, 0, 0.36, 0.36, 0.05, "#2d2d2d").box(0, 2.53, 0.03, 0.3, 0.3, 0.01, "#f4f2ea");
    b.box(0, 2.67, 0.04, 0.03, 0.12, 0.01, "#222").box(0.04, 2.67, 0.04, 0.1, 0.03, 0.01, "#222");
    b.pop();
  },
  /** 窗下的白色暖气片。 */
  radiator(b, p) {
    const w = num(p, "w", 1.2);
    b.push().translate(0, -0.15);
    for (let x = -w / 2 + 0.05; x < w / 2; x += 0.1) b.box(x, 0.15, 0, 0.06, 0.6, 0.1, "#e8e6df");
    b.box(0, 0.2, 0, w, 0.04, 0.06, "#cfccc4");
    b.pop();
  },
  /** 图书馆钢制书架（双面），参数 w、levels。 */
  bookshelf(b, p, seed) {
    const w = num(p, "w", 3), levels = num(p, "levels", 5), d = num(p, "d", 0.45), h = 0.36;
    b.box(0, 0, 0, w, 0.08, d, "#7f878c");
    for (const x of [-w / 2, w / 2]) b.box(x, 0, 0, 0.05, levels * h + 0.12, d, "#8f989d");
    b.box(0, levels * h + 0.1, 0, w, 0.04, d, "#a1a9ad");
    for (let l = 0; l < levels; l++) {
      const y = 0.1 + l * h;
      b.box(0, y, 0, w - 0.06, 0.02, d, "#a7afb3");
      for (const side of [-1, 1]) {
        let x = -w / 2 + 0.05, i = 0;
        while (x < w / 2 - 0.1) {
          const n = hash(seed * 1000 + l * 31 + side, i++);
          const bw = 0.08 + n * 0.14;
          if (n > 0.07) b.box(x + bw / 2, y + 0.02, side * d / 4, bw - 0.01, 0.2 + 0.1 * hash(i, l), d / 2 - 0.03, pick(BOOKS, hash(i, seed + l)));
          x += bw;
        }
      }
    }
  },
  /** 阅览长桌 + 两侧座椅 + 台灯。参数 w、d、seated。 */
  readingTable(b, p, seed) {
    const w = num(p, "w", 2.4), d = num(p, "d", 1.2);
    b.box(0, 0.72, 0, w, 0.05, d, "#c29462");
    for (const x of [-w / 2 + 0.1, w / 2 - 0.1]) for (const z of [-d / 2 + 0.1, d / 2 - 0.1]) b.box(x, 0, z, 0.06, 0.72, 0.06, WOOD_DARK);
    b.box(0, 0.77, 0, w - 0.2, 0.14, 0.03, "#8f6a45");
    const seats = Math.max(1, Math.round(w / 0.8));
    for (let i = 0; i < seats; i++) {
      const x = -w / 2 + (i + 0.5) * (w / seats);
      b.box(x, 0.77, 0, 0.05, 0.3, 0.05, "#3c3f3a").box(x, 1.05, 0, 0.18, 0.06, 0.12, "#3f6f4f");
      for (const side of [-1, 1]) {
        const z = side * (d / 2 + 0.25);
        const seated = hash(seed * 100 + i, side + 5) < num(p, "seated", 0.3);
        b.push().translate(x, z).turn(side < 0 ? 180 : 0);
        if (seated) {
          person(b, hash(i, seed + side), true);
          b.box(0, 0.77, -0.45, 0.3, 0.02, 0.22, "#f3f0e5");
        } else chair(b, 0, "#9b7048", WOOD_DARK);
        b.pop();
      }
    }
  },
  /** 服务台 / 借还台：浅色台身、木台面、电脑。 */
  counter(b, p) {
    const w = num(p, "w", 3), d = num(p, "d", 0.7);
    b.box(0, 0, 0, w, 1.05, d, str(p, "color", "#d8d2c4")).box(0, 1.05, 0, w + 0.06, 0.05, d + 0.06, "#9a7452");
    b.box(0, 0.15, d / 2, w, 0.1, 0.02, "#a89f8f");
    for (let x = -w / 2 + 0.6; x < w / 2; x += 1.2) b.box(x, 1.1, -0.1, 0.42, 0.3, 0.03, "#22282d");
  },
  /** 闸机：不锈钢机身 + 玻璃挡板。 */
  gate(b) {
    b.box(0, 0, 0, 0.26, 1.0, 1.2, STEEL).box(0, 1.0, 0, 0.27, 0.03, 1.2, "#545b61");
    b.box(0, 0.95, -0.4, 0.2, 0.05, 0.16, "#3aa06a");
    b.box(0.25, 0.4, 0.1, 0.24, 0.6, 0.02, "#a7d1df");
  },
  /** 食堂连体餐桌：浅色桌面 + 固定圆凳。参数 w（1.6 = 四人，2.4 = 六人）、seated。 */
  diningTable(b, p, seed) {
    const w = num(p, "w", 1.6);
    b.box(0, 0.74, 0, w, 0.04, 0.8, str(p, "top", "#e6e0d2")).box(0, 0.72, 0, w - 0.1, 0.03, 0.7, "#8a9399");
    b.box(0, 0.08, 0, w + 0.2, 0.04, 0.06, METAL).box(0, 0.08, 0, 0.06, 0.66, 0.06, METAL);
    const seats = Math.round(w / 0.8), stoolColor = str(p, "stools", "#d77a39");
    for (let i = 0; i < seats; i++) {
      const x = -w / 2 + (i + 0.5) * (w / seats);
      for (const side of [-1, 1]) {
        const z = side * 0.62;
        if (hash(seed * 300 + i, side + 2) < num(p, "seated", 0.25)) {
          b.push().translate(x, z).turn(side < 0 ? 180 : 0);
          person(b, hash(seed + i, side), true);
          b.box(0, 0.78, -0.48, 0.34, 0.03, 0.26, "#c9c3b2").box(0, 0.81, -0.48, 0.12, 0.04, 0.12, "#e9a24a");
          b.pop();
        } else b.box(x, 0, z, 0.04, 0.44, 0.04, METAL).box(x, 0.44, z, 0.32, 0.04, 0.32, stoolColor);
      }
    }
  },
  /** 打饭窗口：不锈钢台、防喷溅玻璃、一排菜盆，背后厨师。参数 w。 */
  servingLine(b, p, seed) {
    const w = num(p, "w", 4);
    b.box(0, 0, 0, w, 0.9, 0.8, "#c3c8cc").box(0, 0.9, 0, w, 0.04, 0.8, "#9aa1a6");
    b.box(0, 0.94, 0.25, w, 0.03, 0.3, "#dfe3e5");
    b.box(0, 1.25, -0.05, w, 0.02, 0.4, "#bfe0ea").box(0, 0.94, -0.24, w, 0.33, 0.02, "#bfe0ea");
    const dishes = ["#d9862f", "#5f9a3c", "#b8432f", "#e8d36a", "#8a5a36", "#f0ece0", "#3f7a3a"];
    for (let x = -w / 2 + 0.25, i = 0; x < w / 2 - 0.1; x += 0.36, i++) {
      b.box(x, 0.9, -0.1, 0.3, 0.07, 0.26, "#e4e7e8").box(x, 0.94, -0.1, 0.24, 0.05, 0.2, pick(dishes, hash(seed, i)));
    }
    for (let x = -w / 2 + 0.8; x < w / 2; x += 1.6) {
      b.push().translate(x, -0.75).turn(180);
      person(b, 0.2, false, "#f4f4f0");
      b.box(0, 1.62, 0, 0.26, 0.16, 0.26, "#fbfbf8");
      b.pop();
    }
  },
  /** 托盘/餐具回收架。 */
  trayRack(b) {
    for (const x of [-0.58, 0.58]) b.box(x, 0, 0, 0.04, 1.5, 0.5, STEEL);
    for (let y = 0.2; y < 1.5; y += 0.25) {
      b.box(0, y, 0, 1.16, 0.02, 0.48, "#a9b0b4");
      b.box(-0.2, y + 0.02, 0, 0.5, 0.03, 0.38, "#d5762f").box(0.33, y + 0.02, 0, 0.4, 0.03, 0.38, "#3d78a6");
    }
  },
  plant(b, _p, seed) {
    b.box(0, 0, 0, 0.36, 0.38, 0.36, "#9b6b4a").box(0, 0.36, 0, 0.3, 0.04, 0.3, "#4e3a2b");
    for (let i = 0; i < 7; i++) {
      const a = i * 0.9 + seed, r = 0.1 + hash(i, seed * 9) * 0.12;
      b.box(Math.cos(a) * r, 0.4 + hash(seed, i) * 0.6, Math.sin(a) * r, 0.18, 0.22, 0.18, i % 2 ? "#4f8a4c" : "#3e7342");
    }
    b.box(0, 0.4, 0, 0.04, 0.6, 0.04, "#5b4a2e");
  },
  bench(b, p) {
    const w = num(p, "w", 1.6);
    b.box(0, 0.42, 0, w, 0.05, 0.4, str(p, "color", "#b4875a"));
    for (const x of [-w / 2 + 0.1, w / 2 - 0.1]) b.box(x, 0, 0, 0.05, 0.42, 0.36, METAL);
  },
  /** 自动售货机。参数 color。 */
  vending(b, p, seed) {
    b.box(0, 0, 0, 0.9, 1.85, 0.8, str(p, "color", "#c6413b")).box(-0.1, 0.55, 0.4, 0.6, 1.15, 0.02, "#d5e6ea");
    for (let r = 0; r < 5; r++) for (let c = 0; c < 4; c++)
      b.box(-0.34 + c * 0.16, 0.62 + r * 0.22, 0.41, 0.1, 0.14, 0.01, pick(BOOKS, hash(r * 4 + c, seed)));
    b.box(0.33, 0.9, 0.41, 0.12, 0.4, 0.01, "#2c2f33");
  },
  waterDispenser(b) {
    b.box(0, 0, 0, 0.36, 1.0, 0.36, "#e9e8e2").box(0, 1.0, 0, 0.3, 0.42, 0.3, "#8fc3de");
    b.box(-0.07, 0.72, 0.18, 0.05, 0.06, 0.04, "#c2423a").box(0.07, 0.72, 0.18, 0.05, 0.06, 0.04, "#3a6fc2");
  },
  /** 上行楼梯（向北升高），只作外观，不能走上去。参数 w、d。 */
  stairs(b, p) {
    const w = num(p, "w", 2), d = num(p, "d", 4), steps = Math.round(d / 0.28);
    for (let i = 0; i < steps; i++) {
      const z = d / 2 - (i + 0.5) * (d / steps);
      b.box(0, 0, z, w, 0.16 * (i + 1), d / steps, i % 2 ? "#c7c0b0" : "#bdb6a6");
    }
    b.box(w / 2 - 0.03, 0.9, 0, 0.05, 0.05, d, "#6c4a33");
    for (let i = 0; i < steps; i += 3) b.box(w / 2 - 0.03, 0, d / 2 - (i + 0.5) * (d / steps), 0.03, 0.16 * (i + 1) + 0.9, 0.03, "#4a4f55");
  },
  /** 电脑桌 + 显示器 + 椅子。 */
  computerDesk(b, p, seed) {
    const w = num(p, "w", 1.4);
    b.box(0, 0.72, 0, w, 0.04, 0.7, "#e4e0d6");
    for (const x of [-w / 2 + 0.04, w / 2 - 0.04]) b.box(x, 0, 0, 0.04, 0.72, 0.65, "#9ba2a8");
    const seats = Math.max(1, Math.round(w / 0.7));
    for (let i = 0; i < seats; i++) {
      const x = -w / 2 + (i + 0.5) * (w / seats);
      b.box(x, 0.76, -0.2, 0.5, 0.32, 0.04, "#1d2227").box(x, 0.8, -0.18, 0.44, 0.24, 0.01, hash(seed, i) > 0.5 ? "#4d86b8" : "#2a3d52");
      b.box(x, 0.76, 0.05, 0.42, 0.02, 0.14, "#3a3e42");
      b.push().translate(x, 0.5);
      if (hash(seed * 9, i) < num(p, "seated", 0.3)) person(b, hash(i, seed), true);
      else chair(b, 0, "#2f3a46", "#2b2b2b");
      b.pop();
    }
  },
  /** 人物（静态 NPC）：pose = sit | stand，shirt 可选。 */
  person(b, p, seed) {
    person(b, seed, p.pose === "sit", typeof p.shirt === "string" ? p.shirt : undefined);
  },
  rug(b, p) {
    const w = num(p, "w", 2), d = num(p, "d", 1.2);
    b.box(0, 0, 0, w, 0.015, d, str(p, "color", "#4a4744"));
  },
  /** 柜子（储物柜、档案柜）。 */
  cabinet(b, p) {
    const w = num(p, "w", 1), d = num(p, "d", 0.45), h = num(p, "h", 1.9);
    b.box(0, 0, 0, w, h, d, str(p, "color", "#a9b2b6"));
    for (let x = -w / 2 + 0.25; x < w / 2; x += 0.5) b.box(x, h / 2, d / 2, 0.02, h - 0.1, 0.01, "#7d868a").box(x + 0.15, h / 2, d / 2 + 0.01, 0.03, 0.12, 0.01, "#43484c");
  },
  extinguisher(b) {
    b.box(0, 0, 0, 0.3, 0.7, 0.2, "#c8322c").box(0, 0.5, 0.1, 0.2, 0.12, 0.01, "#f4f1e8");
  },
  /**
   * 宿舍“上床下桌”：长 2 米，床铺在 1.75 米高，下面是书桌、书架和椅子，一侧爬梯。
   * rot 0：床长沿南北，书桌靠西墙（坐下面朝西）；靠东墙摆放用 rot 180。参数 seated、bedding（被子颜色）。
   */
  loftBed(b, p, seed) {
    const frame = "#d8d4ca", wood = "#c9a77a";
    for (const x of [-0.45, 0.45]) for (const z of [-1, 1]) b.box(x, 0, z, 0.05, 2.15, 0.05, frame);
    b.box(0, 1.7, 0, 0.95, 0.06, 2.05, frame).box(0, 1.76, 0, 0.9, 0.1, 1.95, "#efece4");
    b.box(0, 1.86, 0.15, 0.86, 0.12, 1.5, str(p, "bedding", pick(["#7aa0c9", "#d98a8a", "#e9d38a", "#9cc49a", "#b9a3d3"], seed))).box(0, 1.86, -0.8, 0.6, 0.1, 0.3, "#f6f3ea");
    b.box(0, 2.05, 0, 0.95, 0.05, 0.05, frame).box(0.45, 1.9, 0, 0.04, 0.25, 2.0, frame);
    // 书桌与书架（靠 -x 一侧的墙）
    b.box(-0.1, 0.74, 0.2, 0.7, 0.04, 1.2, wood).box(-0.42, 0, 0.2, 0.06, 0.74, 1.2, "#b08c60");
    b.box(-0.35, 1.05, 0.2, 0.2, 0.5, 1.1, "#bf9b6c");
    for (let i = 0; i < 6; i++) b.box(-0.35, 1.08, -0.25 + i * 0.16, 0.16, 0.22, 0.1, pick(BOOKS, hash(i, seed * 7)));
    b.box(-0.25, 0.78, 0.45, 0.35, 0.24, 0.03, "#1d2227").box(-0.12, 0.78, 0.0, 0.1, 0.03, 0.32, "#3a3e42");
    b.box(0.3, 0, -0.85, 0.5, 0.95, 0.35, "#d7d2c6");
    // 爬梯
    for (const z of [-0.7, -0.45]) b.box(0.48, 0, z, 0.03, 1.75, 0.03, "#9aa1a7");
    for (let y = 0.35; y < 1.7; y += 0.35) b.box(0.48, y, -0.575, 0.03, 0.03, 0.25, "#9aa1a7");
    b.push().translate(0.15, 0.3).turn(270);
    if (hash(seed * 31, 2) < num(p, "seated", 0.3)) person(b, hash(seed, 5), true);
    else chair(b, 0, "#4b5a6a", "#2b2b2b");
    b.pop();
  },
  wardrobe(b, p) {
    b.box(0, 0, 0, 0.9, 2.0, 0.6, str(p, "color", "#d9d2c2"));
    b.box(0, 0.05, 0.3, 0.01, 1.9, 0.01, "#a59d8d").box(-0.08, 1.0, 0.31, 0.03, 0.18, 0.02, "#6b6458").box(0.08, 1.0, 0.31, 0.03, 0.18, 0.02, "#6b6458");
  },
  podiumSeat(b) {
    chair(b, 0, "#3e4b5a", "#2b2b2b");
  },
};

export function buildProp(b: VoxelBuilder, p: PropPlacement, x: number, y: number, z: number): void {
  const builder = PROPS[p.kind];
  if (!builder || !PROP_FOOTPRINTS[p.kind]) throw new Error(`未知道具 ${p.kind}`);
  b.place(x, y, z, p.rot ?? 0);
  builder(b, p, hash(Math.round(x * 10), Math.round(z * 10)));
}

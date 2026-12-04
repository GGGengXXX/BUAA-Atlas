import * as T from "./vendor/three.module.min.js";
import { furnishingBatch } from "./site-furniture.js";
import {
  bridgeWorld, bridgeYaw, bridgeLength, halfSpan, landing, steps,
  rise, tread, apron, deckHeight,
} from "./garden-bridge-plan.js";

// Side elevation and stair details respectively. No photo pixels are used.
// https://www.xiaohongshu.com/explore/6b010013000000001f015d1b
// https://www.xiaohongshu.com/explore/6908dde9000000000401411d
export function addGardenBridge(parent, stoneMap) {
  const group = new T.Group();
  const [x, z] = bridgeWorld(0);
  group.name = "绿园石拱桥";
  group.position.set(x, 0, z);
  group.rotation.y = bridgeYaw;
  parent.add(group);
  const b = furnishingBatch(group);
  const white = "#e4e3db", edge = "#c7c7c0", paving = "#bcb7ac";
  const top = deckHeight(0), end = bridgeLength / 2;
  function beam(x1, y1, x2, y2, v, height, width, color) {
    b.box((x1 + x2) / 2, (y1 + y2) / 2, v, width, height,
      Math.hypot(x2 - x1, y2 - y1), color, Math.PI / 2,
      -Math.atan2(y2 - y1, x2 - x1));
  }
  // One continuous barrel vault, open through the full depth to the water.
  const arch = (t) => [2.95 * Math.cos(t), 0.12 + 1.78 * Math.sin(t)];
  const outline = new T.Shape();
  outline.moveTo(-halfSpan, -0.25);
  outline.lineTo(-halfSpan, apron);
  outline.lineTo(-landing, top - 0.1);
  outline.lineTo(landing, top - 0.1);
  outline.lineTo(halfSpan, apron);
  outline.lineTo(halfSpan, -0.25);
  outline.lineTo(2.95, -0.25);
  for (let i = 0; i <= 32; i++) outline.lineTo(...arch(i * Math.PI / 32));
  outline.lineTo(-2.95, -0.25);
  outline.closePath();
  const vault = new T.Mesh(
    new T.ExtrudeGeometry(outline, { depth: 3.56, bevelEnabled: false }),
    new T.MeshLambertMaterial({ color: edge }),
  );
  vault.position.z = -1.78;
  vault.castShadow = vault.receiveShadow = true;
  group.add(vault);
  for (let i = 0; i < 8; i++)
    b.box(-landing + (i + 0.5) * 0.4, top - 0.07, 0, 0.395, 0.14, 3.6, paving);
  for (const side of [-1, 1]) {
    // Low stone approaches meet the two existing lakeside paths at grade.
    const length = end - 2 - halfSpan;
    b.box(side * (halfSpan + length / 2), -0.06, 0, length, 0.36, 3.62, "#85847b");
    const n = Math.ceil(length / 0.8);
    for (let i = 0; i < n; i++)
      b.box(side * (halfSpan + (i + 0.5) * length / n), apron - 0.03, 0,
        length / n - 0.006, 0.06, 3.6, i % 3 ? paving : "#c4c0b7");
    beam(side * (end - 2), apron - 0.04, side * end, -0.04, 0, 0.08, 3.6, paving);
    for (let i = 0; i < steps; i++) {
      const u = side * (halfSpan - (i + 0.5) * tread);
      const h = deckHeight(u);
      b.box(u, h - 0.16, 0, tread, 0.29, 3.56, "#aaa69c");
      b.box(u, h - 0.025, 0, tread + 0.015, 0.05, 3.6, "#d2cfc5");
    }
    const v = side * 1.62;
    for (let i = 0; i < 24; i++) {
      const [a, h] = arch(i * Math.PI / 24);
      const [d, k] = arch((i + 1) * Math.PI / 24);
      beam(a * 1.045, h * 1.063, d * 1.045, k * 1.063, side * 1.793,
        0.21, 0.052, i % 2 ? white : "#d5d5cf");
    }
    // Solid lower panels, open balusters, continuous coping and fluted posts.
    const posts = [-halfSpan, -5.8, -4.4, -3, -landing, 0, landing, 3, 4.4, 5.8, halfSpan];
    const rail = (u) => top - Math.max(0, Math.abs(u) - landing) * steps * rise / (halfSpan - landing);
    posts.forEach((u, i) => {
      const y = rail(u);
      b.box(u, y + 0.48, v, 0.23, 1.32, 0.25, white);
      b.box(u, y + 1.14, v, 0.27, 0.07, 0.29, edge);
      b.box(u, y + 1.28, v, 0.19, 0.23, 0.21, white);
      for (const dx of [-0.05, 0, 0.05])
        b.box(u + dx, y + 1.28, v + side * 0.107, 0.012, 0.18, 0.008, edge);
      for (const dz of [-0.055, 0, 0.055])
        b.box(u, y + 1.28, v + dz, 0.194, 0.18, 0.012, "#aaa89f");
      if (!i) return;
      const a = posts[i - 1], h = rail(a);
      beam(a, h + 0.23, u, y + 0.23, v, 0.65, 0.16, white);
      beam(a, h + 0.54, u, y + 0.54, v, 0.06, 0.2, edge);
      beam(a, h + 0.88, u, y + 0.88, v, 0.12, 0.21, white);
      for (const t of [0.32, 0.68])
        b.box(a + (u - a) * t, h + (y - h) * t + 0.7, v, 0.09, 0.32, 0.13, white);
    });
  }
  b.finish();
  // The shared granite map has a grey base. Compensate for it on pale stone.
  for (const mesh of group.children) {
    mesh.material.map = stoneMap;
    mesh.material.color.multiplyScalar(1.55);
  }
}

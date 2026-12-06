import {
  grandstandFrame as f, halfLength, backEdge, tierRise, stepRise, rowDepth,
  entryTread, entryRun, rowsPerTier, entryWidth, aisleWidth, entryStairs,
  entrySideRails, tierStairs, tierStarts, decks, centerBox, officialsParapet, crossRails,
  betweenStairs, rearPavilions,
} from "./grandstand-plan.ts";

const facade = "#c8d6df";
const concrete = "#c5cdd0";
const bench = "#92abb9";
const stairBlue = "#446cad";
const trim = "#d9dedd";

function slab(g, west, east, bottom, top, north, south, color) {
  g.block(f, (west + east) / 2, (bottom + top) / 2, (north + south) / 2,
    east - west, top - bottom, south - north, color);
}

function plinth(g) {
  // 檐板向跑道外挑，门窗后退到柱列内。
  slab(g, backEdge, -0.81, 0, tierRise - 0.19, -halfLength, halfLength, facade);
  slab(g, backEdge, 0, tierRise - 0.19, tierRise, -halfLength, halfLength, trim);
  slab(g, -0.81, -0.34, 0, 0.26, -halfLength, halfLength, "#9aaab2");
  for (const [north, south] of betweenStairs(entryStairs, entryWidth)) {
    const bays = Math.round((south - north) / 4.55);
    const span = (south - north) / bays;
    for (let i = 0; i < bays; i++) {
      const v = north + span * (i + 0.5);
      g.block(f, -0.7, 1.24, v, 0.12, 1.08, span * 0.7, "#e0e7e8");
      g.block(f, -0.63, 1.24, v, 0.04, 0.81, span * 0.62, "#455963");
      for (let k = -3; k <= 3; k++)
        g.block(f, -0.602, 1.24, v + k * span * 0.079, 0.025, 0.83, 0.035, "#a6b3b9");
      g.block(f, -0.46, 1.37, north + i * span + 0.13, 0.49, 2.25, 0.2, trim);
    }
  }

  // 体育部路线照片可见靠北的两处蓝色雨棚和门洞。
  for (const [v, width] of [[-70.5, 4.5], [-52, 4.5], [57, 3.1]]) {
    g.block(f, -0.62, 1.07, v, 0.17, 2.14, 1.75, "#e1e5df");
    g.block(f, -0.516, 1.12, v, 0.04, 1.8, 1.48, "#354d59");
    g.block(f, -0.486, 1.12, v, 0.03, 1.84, 0.057, "#c8d4d7");
    g.quad(g.shell,
      f.p(-0.8, 2.62, v - width / 2), f.p(-0.8, 2.62, v + width / 2),
      f.p(1.34, 2.41, v + width / 2), f.p(1.34, 2.41, v - width / 2), "#344b6f");
    g.block(f, 1.34, 2.4, v, 0.055, 0.09, width, "#5a7388");
    for (const end of [v - width / 2 + 0.19, v + width / 2 - 0.19]) {
      g.strut(f.p(-0.65, 2.03, end), f.p(1.26, 2.39, end), 0.068, "#485969");
    }
  }
}

function stairsAndTiers(g, rail) {
  const seatSpans = betweenStairs(tierStairs, aisleWidth);
  slab(g, backEdge, decks[1].east, tierRise, 2 * tierRise, -halfLength, halfLength, concrete);
  for (let i = 0; i < entryStairs.length; i++) {
    const v = entryStairs[i];
    for (let step = 0; step < rowsPerTier * 2; step++) {
      const east = entryRun - step * entryTread;
      const y = (step + 1) * stepRise;
      slab(g, east - entryTread, east, 0, y, v - entryWidth / 2, v + entryWidth / 2, concrete);
      g.block(f, east + 0.004, y - 0.032, v, 0.018, 0.042, entryWidth, "#7d9bbb");
    }
    for (const z of entrySideRails.slice(2 * i, 2 * i + 2))
      rail(g, f, entryRun - 0.04, z, stepRise, 0, z, tierRise);
  }
  for (const [tier, front] of tierStarts.entries()) {
    const bottom = decks[tier].y;
    for (let row = 0; row < rowsPerTier; row++) {
      const east = front - row * rowDepth;
      const top = bottom + (row + 1) * 2 * stepRise;
      for (const [a, b] of seatSpans) {
        slab(g, east - rowDepth, east, bottom, top, a, b, row % 2 ? bench : "#9bb3bf");
        g.block(f, east - 0.012, top - 0.015, (a + b) / 2,
          0.04, 0.038, b - a, "#a8bfc7");
      }
      for (const v of tierStairs) {
        const a = v - aisleWidth / 2;
        const b = v + aisleWidth / 2;
        slab(g, east - rowDepth / 2, east, bottom, top - stepRise, a, b, stairBlue);
        slab(g, east - rowDepth, east - rowDepth / 2, bottom, top, a, b, stairBlue);
      }
    }
  }
  for (const { west, east, y } of decks) {
    if (east < 0) slab(g, west, east, tierRise, y, -halfLength, halfLength, concrete);
    else slab(g, west, east, tierRise - 0.05, y + 0.005, -halfLength, halfLength, concrete);
  }
  for (const { u, y, spans } of crossRails)
    for (const [a, b] of spans) rail(g, f, u, a, y, u, b, y);
  for (const v of [-halfLength + 0.12, halfLength - 0.12]) {
    for (const { east, west, y } of decks) rail(g, f, east, v, y, west, v, y);
    for (const [tier, east] of tierStarts.entries()) {
      rail(g, f, east, v, decks[tier].y + 2 * stepRise,
        east - rowsPerTier * rowDepth, v, decks[tier + 1].y);
    }
  }
}

function officialsStand(g) {
  const { halfWidth, top, front } = centerBox;
  const orange = "#c78b45";
  slab(g, backEdge, front, tierRise * 2, top, -halfWidth, halfWidth, orange);
  slab(g, backEdge, front + 0.12, top - 0.19, top, -halfWidth - 0.17, halfWidth + 0.17, "#d69d54");
  for (const v of [-14.2, -9.3, -4.65, 0, 4.65, 9.3, 14.2]) {
    g.block(f, front + 0.038, 10.23, v, 0.065, 0.94, 2.2, "#405967");
    g.block(f, front + 0.076, 10.23, v, 0.035, 0.93, 0.06, "#869795");
    g.block(f, front + 0.075, 9.72, v, 0.21, 0.09, 2.28, "#d8b482");
  }
  const parapet = officialsParapet;
  g.block(f, parapet.u, 5.93, 0, parapet.depth, 0.97, 2 * parapet.halfWidth, orange);
  g.block(f, parapet.u + 0.02, 6.45, 0, parapet.depth + 0.11, 0.11, 2 * parapet.halfWidth + 0.2, "#d7aa72");

  // 主席台外挑顶棚沿进深抬升，屋面下方是两层空间网架。
  const depth = 12, across = 12;
  const height = (t) => 11.27 + 3.28 * Math.sin(Math.PI * 0.51 * t);
  const node = (i, j, low = false) => {
    const t = i / depth;
    const edge = 16.6 + 2.6 * t;
    return f.p(-18.5 + 19.3 * t, height(t) - (low ? 1.05 : 0.13),
      edge * (2 * j / across - 1));
  };
  const steel = "#5b6c72";
  for (let i = 0; i <= depth; i++) {
    for (let j = 0; j <= across; j++) {
      if (i < depth) {
        for (const low of [false, true])
          g.strut(node(i, j, low), node(i + 1, j, low), 0.083, steel);
        g.strut(node(i, j, i % 2 === 0), node(i + 1, j, i % 2 !== 0), 0.064, steel);
      }
      if (j < across) {
        g.strut(node(i, j, true), node(i, j + 1, true), 0.078, steel);
        g.strut(node(i, j, true), node(i, j + 1), 0.057, "#6e7e81");
      }
      if (i < depth && j < across) {
        g.strut(node(i, j, true), node(i + 1, j + 1, true), 0.051, "#697b80");
        g.strut(node(i, j + 1, true), node(i + 1, j, true), 0.051, "#697b80");
      }
    }
    if (i < depth) {
      const raised = (p) => [p[0], p[1] + 0.13, p[2]];
      g.quad(g.shell, raised(node(i, 0)), raised(node(i, across)),
        raised(node(i + 1, across)), raised(node(i + 1, 0)), i % 2 ? "#6b7a80" : "#718186");
    }
  }
  for (let j = 0; j < across; j++) {
    g.strut(node(depth, j), node(depth, j + 1), 0.15, "#52666e");
    g.strut(node(depth, j, true), node(depth, j + 1, true), 0.13, "#52666e");
  }
  for (const v of [-16.25, -10.8, 10.8, 16.25]) {
    g.strut(f.p(-17.5, 9.05, v), f.p(-17.5, 11.45, v), 0.25, steel);
  }

  // 照片里外露的红色小屋顶位于后墙以西，保留公共后通道净宽。
  for (const { west, east, north, south } of rearPavilions) {
    const v = (north + south) / 2;
    slab(g, west, east, 0, 9.7, north, south, "#d2d0c4");
    for (const offset of [-2, 0, 2])
      g.block(f, backEdge + 0.023, 8.91, v + offset, 0.04, 0.72, 0.9, "#607581");
    const corners = [[-22.93, v - 4], [-18.44, v - 4], [-18.44, v + 4], [-22.93, v + 4]];
    for (let j = 0; j < corners.length; j++) {
      const [a, b] = corners[j];
      const [r, s] = corners[(j + 1) % corners.length];
      g.verts(g.shell, [f.p(a, 9.7, b), f.p(-20.7, 11.1, v), f.p(r, 9.7, s)], "#a7493a");
    }
  }
}

export function addGrandstand(g, rail) {
  plinth(g);
  stairsAndTiers(g, rail);
  officialsStand(g);
}

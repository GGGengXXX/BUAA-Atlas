// Normalised coordinates follow the surveyed tower footprints: u west to east,
// v north to south. Roof wells and open gallery proportions are visually scaled
// to the HiBUAA Academy Road exterior.
const stone = "#ece4d4";
export function newMainTowerVolumes(building) {
  const [nw, sw, se, ne] = building.points,
    top = building.height,
    podium = 24;
  function point(u, v) {
    return [0, 1].map(
      (k) =>
        (1 - v) * ((1 - u) * nw[k] + u * ne[k]) +
        v * ((1 - u) * sw[k] + u * se[k]),
    );
  }
  const rect = (x0, z0, x1, z1) => [
    point(x0, z0),
    point(x0, z1),
    point(x1, z1),
    point(x1, z0),
  ];
  const volumes = [];
  function part(points, baseHeight, height, style, holes = []) {
    volumes.push({
      ...building,
      points,
      holes,
      baseHeight,
      height,
      style,
      roofColor: stone,
      wallFloors: baseHeight === 0 ? 6 : 5,
    });
  }
  part(building.points, 0, podium, "newMainGlass");
  function crown(z0, z1, centres) {
    const width = Math.hypot(ne[0] - nw[0], ne[1] - nw[1]);
    const depth = Math.hypot(sw[0] - nw[0], sw[1] - nw[1]);
    const half = Math.min(8.4, depth * (z1 - z0) * 0.25, width * 0.24);
    const z = (z0 + z1) / 2;
    const holes = centres.map((u) =>
      rect(
        u - half / width,
        z - half / depth,
        u + half / width,
        z + half / depth,
      ).reverse(),
    );
    part(rect(0, z0, 1, z1), podium, top, "newMainGlass", holes);
  }
  function gallery(z0, z1) {
    for (const u of [0.055, 0.875]) {
      part(rect(u, z0, u + 0.07, z1), top - 2.15, top, "newMainStone");
      const middle = (z0 + z1) / 2;
      part(
        rect(u + 0.008, middle - 0.019, u + 0.062, middle + 0.019),
        podium,
        top - 2.15,
        "newMainStone",
      );
    }
  }
  const name = building.name;
  if (/新主楼[BF]座/.test(name)) {
    gallery(0, 0.36);
    crown(0.36, 1, [0.5]);
  } else if (/新主楼[CE]座/.test(name)) {
    gallery(0, 0.47);
    crown(0.47, 1, [0.5]);
  } else {
    crown(0, 1, name === "新主楼D座" ? [0.18, 0.5, 0.82] : [0.25, 0.75]);
  }
  return volumes;
}

export function newMainWindowCanvas() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const g = canvas.getContext("2d");
  g.fillStyle = "#e8e1d3";
  g.fillRect(0, 0, 128, 128);
  g.fillStyle = "#a6aba9";
  g.fillRect(6, 5, 117, 114);
  const sky = g.createLinearGradient(0, 5, 0, 120);
  sky.addColorStop(0, "#6b96bb");
  sky.addColorStop(1, "#446c9b");
  g.fillStyle = sky;
  g.fillRect(9, 8, 111, 108);
  g.fillStyle = "#798e9b";
  g.fillRect(9, 111, 111, 4);
  return canvas;
}

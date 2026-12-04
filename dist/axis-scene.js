import * as T from "./vendor/three.module.min.js";

// The two parallel footways in OSM ways 1368356844 and 265008344 define the
// frame. Local +x travels east toward the gate; local +z is the south footway.
// The restoration photos document twin granite walks, the interrupted lawn,
// mature plane trees and 36 individually mounted star projectors:
// https://zwb.buaa.edu.cn/info/1368/3986.htm
// Tree and lamp spacing are representative, rather than individually surveyed.
const west = [945.05, 266.05];
const east = [1042.75, 262.5];
const axisLength = Math.hypot(east[0] - west[0], east[1] - west[1]);

function sequence(seed) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function makeTexture(size, draw, repeat = false) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  draw(canvas.getContext("2d"), size);
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 4;
  if (repeat) texture.wrapS = texture.wrapT = T.RepeatWrapping;
  return texture;
}

function graniteTexture() {
  const random = sequence(7541);
  return makeTexture(
    384,
    (ctx, size) => {
      ctx.fillStyle = "#9c9a91";
      ctx.fillRect(0, 0, size, size);
      for (let row = 0; row < 12; row++) {
        for (let col = -1; col < 6; col++) {
          const x = (col + (row % 2) * 0.5) * 64;
          const y = row * 32;
          const value = 167 + Math.floor(random() * 15);
          ctx.fillStyle = `rgb(${value + 6},${value + 3},${value - 5})`;
          ctx.fillRect(x + 0.6, y + 0.7, 63.1, 31.0);
          ctx.fillStyle = "rgba(242,238,221,.3)";
          ctx.fillRect(x + 1, y + 1, 62, 0.8);
        }
      }
      for (let k = 0; k < 19500; k++) {
        ctx.fillStyle = k % 3 ? "rgba(68,69,64,.13)" : "rgba(255,255,248,.42)";
        ctx.fillRect(random() * size, random() * size, 0.45 + random(), 0.85);
      }
    },
    true,
  );
}

function lawnTexture() {
  const random = sequence(916);
  return makeTexture(
    192,
    (ctx, size) => {
      ctx.fillStyle = "#79964e";
      ctx.fillRect(0, 0, size, size);
      for (let i = 0; i < 6800; i++) {
        const x = random() * size,
          y = random() * size;
        ctx.strokeStyle = ["#8ca65a", "#a0ac69", "#526f43", "#73934c"][i % 4];
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + random() * 1.4 - 0.7, y - 1 - random() * 2.2);
        ctx.stroke();
      }
    },
    true,
  );
}

function barkTexture() {
  const random = sequence(10562);
  return makeTexture(
    128,
    (ctx, size) => {
      ctx.fillStyle = "#9b9984";
      ctx.fillRect(0, 0, size, size);
      for (let i = 0; i < 240; i++) {
        const x = random() * size,
          y = random() * size;
        const w = 2 + random() * 10,
          h = 4 + random() * 21;
        ctx.fillStyle = ["#b9b29a", "#838b73", "#cec2a3", "#797962", "#a4a087"][
          i % 5
        ];
        for (const dy of [-size, 0, size])
          for (const dx of [-size, 0, size]) {
            ctx.beginPath();
            ctx.moveTo(x + dx, y + dy);
            ctx.bezierCurveTo(
              x + w + dx,
              y - h * 0.4 + dy,
              x + w * 0.4 + dx,
              y + h * 0.45 + dy,
              x + w * 0.65 + dx,
              y + h + dy,
            );
            ctx.bezierCurveTo(
              x - w * 0.65 + dx,
              y + h * 1.22 + dy,
              x - w * 0.5 + dx,
              y + h * 0.2 + dy,
              x + dx,
              y + dy,
            );
            ctx.fill();
          }
      }
    },
    true,
  );
}

// One cut-out of a plane-tree twig. It provides the silhouette and the small
// gaps between leaves which stay visible when looking up from the pavement.
function leafTexture() {
  const random = sequence(14568);
  return makeTexture(128, (ctx) => {
    ctx.lineCap = "round";
    const colors = [
      "#536e3c",
      "#698347",
      "#849851",
      "#849e59",
      "#6d8b4d",
      "#a3b76a",
    ];
    function leaf(x, y, r, angle, color) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      ctx.scale(r, r);
      ctx.fillStyle = color;
      ctx.beginPath();
      const outline = [
        [0, 1],
        [-0.24, 0.65],
        [-0.72, 0.52],
        [-0.6, 0.23],
        [-0.94, -0.19],
        [-0.43, -0.17],
        [-0.56, -0.61],
        [-0.17, -0.47],
        [0.04, -1],
        [0.26, -0.45],
        [0.64, -0.58],
        [0.52, -0.12],
        [0.94, -0.26],
        [0.65, 0.18],
        [0.8, 0.43],
        [0.32, 0.56],
      ];
      outline.forEach(([a, b], i) => (i ? ctx.lineTo(a, b) : ctx.moveTo(a, b)));
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "rgba(205,215,139,.30)";
      ctx.lineWidth = 0.07;
      ctx.beginPath();
      ctx.moveTo(0, 0.8);
      ctx.lineTo(0.04, -0.61);
      ctx.stroke();
      ctx.restore();
    }
    for (let branch = 0; branch < 8; branch++) {
      const rootX = 62 + random() * 9 - 4,
        rootY = 101 + random() * 9;
      const tipX = 8 + random() * 108,
        tipY = 9 + random() * 59;
      ctx.strokeStyle = "#6c7650";
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(rootX, rootY);
      ctx.lineTo(tipX, tipY);
      ctx.stroke();
      for (let i = 0; i < 9; i++) {
        const t = (1 + i + random() * 0.35) / 10;
        const x = rootX + (tipX - rootX) * t + (random() - 0.5) * 12;
        const y = rootY + (tipY - rootY) * t + (random() - 0.5) * 10;
        leaf(
          x,
          y,
          4 + random() * 6,
          (random() - 0.5) * 2,
          colors[Math.floor(random() * colors.length)],
        );
      }
    }
  });
}

function innerCanopyTexture() {
  const random = sequence(795);
  return makeTexture(
    256,
    (ctx, size) => {
      ctx.fillStyle = "#97a985";
      ctx.fillRect(0, 0, size, size);
      // The underside of a canopy is visible from eye level. Small irregular
      // leaf masses and negative space keep it from reading as a smooth ball.
      for (let i = 0; i < 1750; i++) {
        const x = random() * size,
          y = random() * size,
          w = 2 + random() * 5;
        ctx.fillStyle = ["#78916e", "#bdc99a", "#93a875", "#aabb85", "#c9d8a3"][
          i % 5
        ];
        ctx.beginPath();
        ctx.ellipse(x, y, w, w * 0.62, random() * Math.PI, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalCompositeOperation = "destination-out";
      for (let i = 0; i < 510; i++) {
        const x = random() * size,
          y = random() * size,
          w = 1.3 + random() * 4.1;
        ctx.beginPath();
        ctx.ellipse(x, y, w, w * 0.65, random() * Math.PI, 0, Math.PI * 2);
        ctx.fill();
      }
    },
    true,
  );
}

let treeTextures;
function foliageMaps() {
  return (treeTextures ??= {
    bark: barkTexture(),
    mass: innerCanopyTexture(),
    leaves: leafTexture(),
  });
}

function addPaving(group) {
  const stone = new T.MeshLambertMaterial({ map: graniteTexture() });
  const grass = new T.MeshLambertMaterial({ map: lawnTexture() });
  const borders = new T.MeshLambertMaterial({ color: "#a6a396" });
  const batches = new Map();
  function patch(x0, x1, z0, z1, h, mat, repeat) {
    if (!batches.has(mat)) batches.set(mat, { points: [], uv: [] });
    const data = batches.get(mat);
    for (const [x, z] of [
      [x0, z0],
      [x0, z1],
      [x1, z1],
      [x1, z1],
      [x1, z0],
      [x0, z0],
    ]) {
      data.points.push(x, h, z);
      data.uv.push(x / repeat, -z / repeat);
    }
  }
  // A continuous apron reaches the existing stairs. Its eastern limit meets
  // the north/south road; the outer campus service road remains visible.
  patch(-31.4, 0.25, -23, 23, 0.018, stone, 5.4);
  patch(0.25, axisLength - 2.2, -14.0, 14.0, 0.02, stone, 5.4);
  const beds = [
    [1.3, 46.5],
    [50.9, axisLength - 3.1],
  ];
  for (const [x0, x1] of beds) {
    patch(x0, x1, -5.3, 5.3, 0.086, borders, 3);
    patch(x0 + 0.16, x1 - 0.16, -5.14, 5.14, 0.1, grass, 3.55);
  }
  for (const side of [-1, 1]) {
    patch(
      0.25,
      axisLength - 2.2,
      side * 13.6 - 0.13,
      side * 13.6 + 0.13,
      0.034,
      borders,
      3,
    );
    for (let x = 3.1; x < axisLength - 2.8; x += 7.48) {
      const z = side * 14.15;
      patch(x - 0.91, x + 0.91, z - 0.94, z + 0.94, 0.11, borders, 3);
    }
  }
  for (const [material, data] of batches) {
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(data.points, 3));
    geo.setAttribute("uv", new T.Float32BufferAttribute(data.uv, 2));
    geo.computeVertexNormals();
    const mesh = new T.Mesh(geo, material);
    mesh.receiveShadow = true;
    group.add(mesh);
  }
}

function addBronzeInlay(group) {
  // A bronze paving inlay marks the crossing between the two lawns. It is
  // flush with the granite and remains walkable in the street view.
  const map = makeTexture(512, (ctx, size) => {
    const c = size / 2;
    ctx.translate(c, c);
    ctx.fillStyle = "#8d7951";
    ctx.beginPath();
    ctx.arc(0, 0, 252, 0, 2 * Math.PI);
    ctx.fill();
    ctx.strokeStyle = "#cab483";
    ctx.lineWidth = 4;
    for (const radius of [243, 178]) {
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, 2 * Math.PI);
      ctx.stroke();
    }
    function arcType(text, top, span, font) {
      ctx.fillStyle = "#ddc89b";
      ctx.font = font;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      [...text].forEach((char, i) => {
        const a = (i / (text.length - 1) - 0.5) * span;
        ctx.save();
        ctx.rotate(top ? a : -a);
        ctx.fillText(char, 0, top ? -207 : 207);
        ctx.restore();
      });
    }
    arcType(
      "北京航空航天大学",
      true,
      2.36,
      '30px "Microsoft YaHei",sans-serif',
    );
    arcType("BEIHANG UNIVERSITY", false, 2.67, "bold 21px Georgia,serif");
    ctx.fillStyle = "#d9c494";
    const shapes = [
      [
        [-112, 14],
        [100, -92],
        [32, -23],
        [-64, 21],
      ],
      [
        [-106, 26],
        [29, -13],
        [-12, 22],
        [-88, 37],
      ],
      [
        [-53, 61],
        [28, 1],
        [52, 0],
        [-25, 55],
      ],
      [
        [34, -20],
        [112, -11],
        [80, 0],
        [5, -7],
      ],
    ];
    for (const points of shapes) {
      ctx.beginPath();
      points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.closePath();
      ctx.fill();
    }
    ctx.textAlign = "center";
    ctx.font = "bold 37px Georgia,serif";
    ctx.fillText("1952", 0, 94);
  });
  const disk = new T.Mesh(
    new T.PlaneGeometry(3.55, 3.55),
    new T.MeshLambertMaterial({ map, alphaTest: 0.5 }),
  );
  disk.rotation.order = "YXZ";
  disk.rotation.x = -Math.PI / 2;
  disk.rotation.y = Math.PI / 2;
  disk.position.set(48.7, 0.034, 0);
  disk.receiveShadow = true;
  group.add(disk);
}

function instanceBatch(group, geometry, material, poses, shadow = true) {
  if (!poses.length) return;
  const mesh = new T.InstancedMesh(geometry, material, poses.length);
  const transform = new T.Object3D();
  const tint = new T.Color();
  poses.forEach((p, i) => {
    transform.position.fromArray(p.pos);
    transform.scale.fromArray(p.scale);
    transform.quaternion.identity();
    if (p.quaternion) transform.quaternion.copy(p.quaternion);
    else if (p.rotation) transform.rotation.set(...p.rotation);
    transform.updateMatrix();
    mesh.setMatrixAt(i, transform.matrix);
    if (p.color) mesh.setColorAt(i, tint.set(p.color));
  });
  mesh.castShadow = shadow;
  mesh.receiveShadow = true;
  group.add(mesh);
}

function addPlaneTrees(group) {
  const random = sequence(522969);
  const limbs = [],
    inner = [],
    foliage = [],
    pits = [];
  const up = new T.Vector3(0, 1, 0),
    direction = new T.Vector3();
  function branch(start, end, radius, barkColor) {
    direction.fromArray(end).sub(new T.Vector3(...start));
    const length = direction.length();
    limbs.push({
      pos: start.map((v, i) => (v + end[i]) / 2),
      scale: [radius, length, radius],
      quaternion: new T.Quaternion().setFromUnitVectors(
        up,
        direction.normalize(),
      ),
      color: barkColor,
    });
  }
  const forestColors = ["#8b9b70", "#a0af75", "#8ba279", "#a0ad75", "#9aaf75"];
  function cluster(x, y, z, r) {
    inner.push({
      pos: [x, y, z],
      scale: [r * 0.77, r * 0.57, r * 0.73],
      rotation: [random() * 0.5, random() * 6, random() * 0.4],
      color: forestColors[Math.floor(random() * forestColors.length)],
    });
    for (let j = 0; j < 10; j++) {
      const ang = (2 * Math.PI * (j + random() * 0.6)) / 10;
      const rise = (random() - 0.42) * 0.85;
      const rad = r * (0.72 + random() * 0.18);
      foliage.push({
        pos: [x + Math.cos(ang) * rad, y + rise * r, z + Math.sin(ang) * rad],
        scale: [r * (1.1 + random() * 0.4), r * (0.86 + random() * 0.4), 1],
        rotation: [
          (random() - 0.5) * 0.96,
          Math.PI / 2 - ang,
          (random() - 0.5) * 0.72,
        ],
        color: ["#ffffff", "#d0d59a", "#f3f8cf", "#e7ebbd"][j % 4],
      });
    }
    foliage.push({
      pos: [x, y + r * 0.57, z],
      scale: [r * 1.8, r * 1.7, 1],
      rotation: [-1.34, 0, random() * 6.28],
      color: "#ebedc8",
    });
    for (let j = 0; j < 4; j++) {
      const a = j * 1.57 + random() * 0.6;
      foliage.push({
        pos: [
          x + r * 0.33 * Math.cos(a),
          y - r * 0.49,
          z + r * 0.33 * Math.sin(a),
        ],
        scale: [r * 1.3, r * 1.32, 1],
        rotation: [1.13 + random() * 0.36, 0, a],
        color: "#e3e8c4",
      });
    }
  }
  function tree(x, z, paved) {
    const h = (paved ? 12.3 : 10.2) + random() * 2.9,
      trunkR = 0.26 + random() * 0.13;
    const fork = [
      x + (random() - 0.5) * 0.5,
      h * 0.31,
      z + (random() - 0.5) * 0.4,
    ];
    branch([x, 0.085, z], fork, trunkR, "#eee8d1");
    if (paved)
      pits.push({
        pos: [x, 0.114, z],
        scale: [1.53, 0.022, 1.58],
        color: "#665f4d",
      });
    const spin = random() * 6.28;
    for (let j = 0; j < 5; j++) {
      const a = spin + 1.257 * j,
        dx = Math.cos(a),
        dz = Math.sin(a);
      const spread = 2.55 + random() * 1.2;
      const first = [
        fork[0] + 1.5 * dx,
        h * (0.48 + random() * 0.055),
        fork[2] + 1.5 * dz,
      ];
      const outer = [
        x + spread * dx,
        h * (0.69 + random() * 0.17),
        z + spread * dz,
      ];
      branch(fork, first, trunkR * 0.65, "#e0ddc7");
      branch(first, outer, trunkR * 0.4, "#d8d6bf");
      cluster(outer[0], outer[1], outer[2], 2.3 + random() * 0.9);
      cluster(
        x + dx * spread * 0.56,
        outer[1] + 1.5 + random(),
        z + dz * spread * 0.58,
        2.4 + random() * 0.6,
      );
    }
    cluster(x, h - 0.22, z, 2.44 + random() * 0.68);
  }
  for (const side of [-1, 1]) {
    for (let x = 3.1; x < axisLength - 2.8; x += 7.48)
      tree(x, side * 14.15, true);
    for (let x = 8; x < axisLength - 6; x += 10 + random() * 4) {
      tree(x, side * (24 + random() * 4), false);
      // On the garden side of the trees there are planted beds, not clipped
      // hedge walls along the central lawn.
      for (let j = 0; j < 3; j++) {
        const radius = 1.05 + random() * 0.82;
        cluster(
          x + j * 2.0,
          radius * 0.58,
          side * (17.4 + random() * 2.1),
          radius,
        );
      }
    }
  }
  const maps = foliageMaps();
  const trunk = new T.MeshLambertMaterial({ map: maps.bark });
  instanceBatch(group, new T.CylinderGeometry(0.74, 1, 1, 9), trunk, limbs);
  instanceBatch(
    group,
    new T.BoxGeometry(),
    new T.MeshLambertMaterial({ color: 0xffffff }),
    pits,
    false,
  );
  instanceBatch(
    group,
    new T.IcosahedronGeometry(1, 1),
    new T.MeshLambertMaterial({
      color: 0xffffff,
      map: maps.mass,
      alphaTest: 0.45,
    }),
    inner,
  );
  instanceBatch(
    group,
    new T.PlaneGeometry(),
    new T.MeshLambertMaterial({
      map: maps.leaves,
      side: T.DoubleSide,
      alphaTest: 0.45,
      color: 0xffffff,
    }),
    foliage,
  );
}

function addLights(group) {
  const posts = [],
    heads = [],
    lenses = [];
  for (const side of [-1, 1]) {
    for (let i = 0; i < 18; i++) {
      const x = 2.6 + i * 5.37,
        z = side * 12.8;
      posts.push({ pos: [x, 1.95, z], scale: [0.083, 3.9, 0.083] });
      heads.push({
        pos: [x, 3.91, z - side * 0.14],
        scale: [0.22, 0.24, 0.5],
        rotation: [side * 0.24, 0, 0],
      });
      lenses.push({
        pos: [x, 3.9, z - side * 0.372],
        scale: [0.128, 0.128, 0.026],
      });
    }
  }
  const metal = new T.MeshLambertMaterial({ color: "#505958" });
  instanceBatch(group, new T.CylinderGeometry(0.83, 1, 1, 8), metal, posts);
  instanceBatch(group, new T.BoxGeometry(), metal, heads);
  instanceBatch(
    group,
    new T.BoxGeometry(),
    new T.MeshLambertMaterial({ color: "#cdcbb1" }),
    lenses,
    false,
  );
}

function addLawnEdges(group) {
  const random = sequence(4431),
    tufts = [];
  // Short cut grass at the flagstone/soil seam, avoiding both paved routes.
  for (const [x0, x1] of [
    [1.6, 46.15],
    [51.26, axisLength - 3.43],
  ]) {
    for (const side of [-1, 1]) {
      for (let x = x0; x < x1; x += 0.21 + random() * 0.43) {
        const size = 0.045 + random() * 0.067;
        tufts.push({
          pos: [x, 0.096 + size / 2, side * (4.91 + 0.17 * random())],
          scale: [size * 0.63, size, size * 0.59],
          rotation: [random() * 0.3, random() * 5, random() * 0.3],
          color: random() > 0.49 ? "#78924d" : "#8fa35f",
        });
      }
    }
  }
  instanceBatch(
    group,
    new T.ConeGeometry(1, 1, 3),
    new T.MeshLambertMaterial({ color: 0xffffff }),
    tufts,
    false,
  );
}

export function addAxisScene(scene) {
  const axis = new T.Group();
  axis.name = "东门至主楼 · 星空之路";
  axis.position.set(west[0], 0, west[1]);
  axis.rotation.y = -Math.atan2(east[1] - west[1], east[0] - west[0]);
  scene.add(axis);
  addPaving(axis);
  addBronzeInlay(axis);
  addLights(axis);
  const vegetation = new T.Group();
  vegetation.name = "东门法桐与草缘";
  axis.add(vegetation);
  addPlaneTrees(vegetation);
  addLawnEdges(vegetation);
  return vegetation;
}

// A small reusable pool follows the walker on the rest of campus. Input index
// i always refers to treePoints[i], including its original radius and seed.
// update returns those indices only on a rebuild, or null on an unchanged
// frame. A caller that swaps out the underlying low-poly foliage can use this
// list directly; the new canopy retains the footprint of the coarse tree.
export function makeNearbyTrees(treePoints) {
  const capacity = 56;
  const radius = 46;
  const refreshDistance = 14;
  const grid = new Map();
  const gridKey = (a, b) => a + "," + b;
  treePoints.forEach(([x, z], index) => {
    const key = gridKey(Math.floor(x / radius), Math.floor(z / radius));
    if (!grid.has(key)) grid.set(key, []);
    grid.get(key).push(index);
  });
  const group = new T.Group();
  group.name = "步行近景树木";
  group.visible = false;
  const maps = foliageMaps();
  function pool(geometry, material, perTree) {
    const mesh = new T.InstancedMesh(geometry, material, capacity * perTree);
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    mesh.count = 0;
    mesh.frustumCulled = false;
    // Only bark and the inner crown enter the local shadow map.
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  }
  const wood = pool(
    new T.CylinderGeometry(0.7, 1, 1, 8),
    new T.MeshLambertMaterial({ map: maps.bark }),
    6,
  );
  const mass = pool(
    new T.IcosahedronGeometry(1, 1),
    new T.MeshLambertMaterial({
      color: 0xffffff,
      map: maps.mass,
      alphaTest: 0.45,
    }),
    6,
  );
  wood.castShadow = true;
  mass.castShadow = true;
  const leaf = pool(
    new T.PlaneGeometry(),
    new T.MeshLambertMaterial({
      color: 0xffffff,
      map: maps.leaves,
      side: T.DoubleSide,
      alphaTest: 0.45,
    }),
    48,
  );
  mass.material.map.repeat.set(3, 2);
  wood.material.map.repeat.set(2, 3);
  const obj = new T.Object3D();
  const up = new T.Vector3(0, 1, 0),
    dir = new T.Vector3(),
    tint = new T.Color();
  const greens = [
    "#8ba179",
    "#a9af78",
    "#a0ae79",
    "#94a779",
    "#92a975",
    "#9bad79",
  ];
  const litLeaves = ["#e6ead0", "#e1e9ba", "#f2f0cf", "#d4deb4"];
  function emit(mesh, color) {
    obj.updateMatrix();
    mesh.setMatrixAt(mesh.count, obj.matrix);
    mesh.setColorAt(mesh.count, tint.set(color));
    mesh.count++;
  }
  function limb(x, y, z, tx, ty, tz, r) {
    dir.set(tx - x, ty - y, tz - z);
    obj.position.set((x + tx) / 2, (y + ty) / 2, (z + tz) / 2);
    obj.scale.set(r, dir.length(), r);
    obj.quaternion.setFromUnitVectors(up, dir.normalize());
    emit(wood, "#ede9da");
  }
  function grow(index) {
    const [x, z, r, v] = treePoints[index];
    const h = r * (1.2 + v * 0.5);
    const seed =
      (Math.floor(v * 4294967295) ^
        Math.round(x * 997) ^
        Math.round(z * 269)) >>>
      0;
    const rand = sequence(seed);
    const angle0 = rand() * Math.PI * 2;
    const forkY = h * 0.51;
    limb(x, 0.01, z, x, forkY, z, 0.16 + r * 0.047);
    for (let j = 0; j < 6; j++) {
      const angle = angle0 + (j * Math.PI * 2) / 5;
      const top = j === 5;
      const dx = top ? 0 : Math.cos(angle) * r * 0.47,
        dz = top ? 0 : Math.sin(angle) * r * 0.47;
      const py = h + r * (top ? 1.0 : 0.24 + rand() * 0.18);
      const px = x + dx,
        pz = z + dz;
      const w = r * (top ? 0.63 : 0.64 + rand() * 0.09);
      if (!top) limb(x, forkY - 0.2, z, px, py, pz, 0.09 + r * 0.022);
      obj.position.set(px, py, pz);
      obj.rotation.set(0.1, angle, 0);
      obj.scale.set(w, w * (top ? 0.87 : 1.05), w * 0.94);
      emit(mass, greens[(index + j) % greens.length]);
      for (let k = 0; k < 8; k++) {
        const a = angle + k * 1.047 + rand() * 0.25;
        if (k < 6) {
          obj.position.set(
            px + Math.cos(a) * w * 0.89,
            py + (rand() - 0.42) * w * 0.69,
            pz + Math.sin(a) * w * 0.89,
          );
          obj.rotation.set(
            (rand() - 0.5) * 0.76,
            Math.PI / 2 - a,
            (rand() - 0.5) * 0.73,
          );
        } else {
          obj.position.set(px, py + (k === 6 ? 0.85 : -0.83) * w, pz);
          obj.rotation.set(k === 6 ? -1.35 : 1.36, 0, a);
        }
        obj.scale.set(w * 1.6, w * 1.48, 1);
        emit(leaf, litLeaves[(index + k) % litLeaves.length]);
      }
    }
  }
  let lastX = NaN,
    lastZ = NaN;
  function update(x, z, on) {
    if (!on) {
      if (!group.visible) return null;
      group.visible = false;
      lastX = lastZ = NaN;
      return [];
    }
    if ((x - lastX) ** 2 + (z - lastZ) ** 2 < refreshDistance ** 2) return null;
    lastX = x;
    lastZ = z;
    const nearby = [];
    const gx = Math.floor(x / radius),
      gz = Math.floor(z / radius);
    for (let a = gx - 1; a <= gx + 1; a++)
      for (let b = gz - 1; b <= gz + 1; b++) {
        for (const index of grid.get(gridKey(a, b)) ?? []) {
          const p = treePoints[index],
            d = (p[0] - x) ** 2 + (p[1] - z) ** 2;
          if (d <= radius * radius) nearby.push({ index, d });
        }
      }
    nearby.sort((a, b) => a.d - b.d);
    const indices = nearby.slice(0, capacity).map((v) => v.index);
    wood.count = mass.count = leaf.count = 0;
    for (const index of indices) grow(index);
    for (const mesh of [wood, mass, leaf]) {
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    }
    group.visible = true;
    return indices;
  }
  return { group, update };
}

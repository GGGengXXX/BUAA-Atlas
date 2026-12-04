import * as T from "./vendor/three.module.min.js";

// See the source links next to each landmark. Dimensions below the OSM roof
// line are reconstructed from photographs. Local +Z points out of a facade.
const unitBox = new T.BoxGeometry();
const unitBall = new T.SphereGeometry(1, 14, 9);
const unitRod = new T.CylinderGeometry(1, 1, 1, 10);
const up = new T.Vector3(0, 1, 0);
const stone = "#d4c7b4",
  light = "#e3d7c2",
  ledge = "#b8aa99";
const bronze = "#554640",
  pane = "#344c58",
  paleGlass = "#718995";
const masonryColors = new Set([stone, light, ledge, "#ddcbb0", "#bfb09b"]);
let slabMap;
function claddingMap() {
  if (slabMap) return slabMap;
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 128;
  const g = c.getContext("2d");
  g.fillStyle = "#eae7e1";
  g.fillRect(0, 0, 256, 128);
  let seed = 7513;
  for (let i = 0; i < 4200; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const x = (seed >>> 9) % 256,
      y = (seed >>> 21) % 128;
    g.fillStyle = i % 2 ? "rgba(255,255,255,.14)" : "rgba(109,97,80,.08)";
    g.fillRect(x, y, 1 + (i % 3), 1);
  }
  g.fillStyle = "#c1b9ac";
  g.fillRect(0, 0, 256, 1.35);
  g.fillRect(0, 64, 256, 1.35);
  g.fillRect(0, 0, 1.3, 64);
  g.fillRect(128, 0, 1.3, 64);
  g.fillRect(58, 64, 1.3, 64);
  g.fillRect(186, 64, 1.3, 64);
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  map.wrapS = map.wrapT = T.RepeatWrapping;
  slabMap = map;
  return map;
}

function createDetail(scene, name, x, z, yaw = 0) {
  const root = new T.Group();
  root.name = name;
  root.position.set(x, 0, z);
  root.rotation.y = yaw;
  scene.add(root);
  const batches = new Map();
  const transform = new T.Object3D();
  const rgb = new T.Color();

  // Bake small parts into a mesh per surface finish, per landmark. Vertices
  // remain local to the landmark so distant details can be frustum-culled.
  function add(
    geometry,
    color,
    position,
    scale,
    rotation = [0, 0, 0],
    finish = "matte",
  ) {
    if (finish === "matte" && masonryColors.has(color)) finish = "ashlar";
    if (!batches.has(finish))
      batches.set(finish, { pos: [], norm: [], color: [], uv: [] });
    const batch = batches.get(finish);
    transform.position.fromArray(position);
    transform.scale.fromArray(scale);
    if (rotation.isQuaternion) transform.quaternion.copy(rotation);
    else transform.rotation.set(...rotation);
    transform.updateMatrix();
    const xyz = geometry.attributes.position,
      normals = geometry.attributes.normal;
    const index = geometry.index;
    const normalMatrix = new T.Matrix3().getNormalMatrix(transform.matrix);
    const point = new T.Vector3(),
      normal = new T.Vector3();
    rgb.set(color);
    for (let i = 0, count = index?.count ?? xyz.count; i < count; i++) {
      const k = index ? index.getX(i) : i;
      point.fromBufferAttribute(xyz, k).applyMatrix4(transform.matrix);
      normal.fromBufferAttribute(normals, k).applyNormalMatrix(normalMatrix);
      batch.pos.push(point.x, point.y, point.z);
      batch.norm.push(normal.x, normal.y, normal.z);
      if (finish === "ashlar") {
        const horizontal = Math.abs(normal.y) > 0.68;
        const u = Math.abs(normal.x) > Math.abs(normal.z) ? point.z : point.x;
        batch.uv.push(
          (horizontal ? point.x : u) / 2.6,
          (horizontal ? point.z : point.y) / 1.36,
        );
      }
      const reflection =
        finish === "glass"
          ? 0.85 + Math.min(0.73, Math.max(0, point.y) * 0.035)
          : 1;
      batch.color.push(
        rgb.r * reflection,
        rgb.g * reflection,
        rgb.b * reflection,
      );
    }
  }
  const box = (x, y, z, w, h, d, color, finish) =>
    add(unitBox, color, [x, y, z], [w, h, d], undefined, finish);
  function rod(a, b, radius, color, finish) {
    const direction = new T.Vector3()
      .fromArray(b)
      .sub(new T.Vector3().fromArray(a));
    const length = direction.length();
    const mid = a.map((v, i) => (v + b[i]) / 2);
    add(
      unitRod,
      color,
      mid,
      [radius, length, radius],
      new T.Quaternion().setFromUnitVectors(up, direction.normalize()),
      finish,
    );
  }
  function finish() {
    for (const [surface, batch] of batches) {
      const geom = new T.BufferGeometry();
      geom.setAttribute("position", new T.Float32BufferAttribute(batch.pos, 3));
      geom.setAttribute("normal", new T.Float32BufferAttribute(batch.norm, 3));
      geom.setAttribute("color", new T.Float32BufferAttribute(batch.color, 3));
      if (batch.uv.length)
        geom.setAttribute("uv", new T.Float32BufferAttribute(batch.uv, 2));
      const mat = new T.MeshStandardMaterial({
        vertexColors: true,
        map: surface === "ashlar" ? claddingMap() : null,
        roughness:
          surface === "metal" ? 0.45 : surface === "glass" ? 0.3 : 0.92,
        metalness: surface === "metal" ? 0.38 : 0.05,
      });
      const m = new T.Mesh(geom, mat);
      m.castShadow = surface !== "glass";
      m.receiveShadow = true;
      root.add(m);
    }
  }
  return { root, add, box, rod, finish };
}

function extrude(detail, shape, x, y, z, depth, color) {
  const geo = new T.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: false,
    curveSegments: 18,
  });
  detail.add(geo, color, [x, y, z], [1, 1, 1]);
  geo.dispose();
}

// Solid wall above a round-headed opening. Its underside is a true vaulted
// reveal and the face has no painted "hole".
function vault(detail, x, spring, back, radius, halfWidth, top, depth, color) {
  const shape = new T.Shape();
  shape.moveTo(-halfWidth, 0);
  shape.lineTo(-radius, 0);
  shape.absarc(0, 0, radius, Math.PI, 0, true);
  shape.lineTo(halfWidth, 0);
  shape.lineTo(halfWidth, top - spring);
  shape.lineTo(-halfWidth, top - spring);
  shape.closePath();
  extrude(detail, shape, x, spring, back, depth, color);
}

function archTrim(detail, x, y, z, r, thickness, depth, color) {
  const shape = new T.Shape();
  shape.absarc(0, 0, r + thickness, 0, Math.PI, false);
  shape.absarc(0, 0, r, Math.PI, 0, true);
  shape.closePath();
  extrude(detail, shape, x, y, z, depth, color);
}

function sign(
  root,
  lines,
  x,
  y,
  z,
  w,
  h,
  ink,
  vertical = false,
  font = "serif",
) {
  const canvas = document.createElement("canvas");
  canvas.width = vertical ? 160 : 1024;
  canvas.height = vertical ? 768 : 192;
  const g = canvas.getContext("2d");
  g.fillStyle = ink;
  g.textAlign = "center";
  g.textBaseline = "middle";
  if (vertical) {
    g.font = 'bold 110px "KaiTi","STKaiti","Microsoft YaHei",serif';
    Array.from(lines).forEach((glyph, i) =>
      g.fillText(glyph, 80, ((i + 0.5) * 768) / lines.length),
    );
  } else {
    g.font = "bold 135px " + font;
    g.fillText(lines, 512, 100, 1000);
  }
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  const mesh = new T.Mesh(
    new T.PlaneGeometry(w, h),
    new T.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }),
  );
  mesh.position.set(x, y, z);
  root.add(mesh);
  return mesh;
}

function flightOfSteps(d, center, w, back, count, rise, tread, shade) {
  for (let i = 0; i < count; i++) {
    const h = (count - i) * rise;
    d.box(center, h / 2, back + (i + 0.5) * tread, w, h, tread + 0.005, shade);
    d.box(
      center,
      h - 0.045,
      back + (i + 1) * tread,
      w + 0.03,
      0.09,
      0.055,
      light,
    );
  }
}

// https://commons.wikimedia.org/wiki/File:Beijing_Air_and_Space_Museum.jpg
// The museum opens onto the south walk, across from the new main building.
function museum(scene, refresh) {
  const d = createDetail(scene, "航空航天博物馆南立面", 848.35, 544.13, 0.0085);
  const w = 58.8,
    r = 5.15,
    spring = 11.55;
  // Full-height strip windows and stone piers frame a lower band of basement windows.
  d.box(0, 11.1, 0.22, w, 21.9, 0.44, stone);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      const x = side * (14.02 + 3.35 * i);
      d.box(x, 11.05, 0.49, 1.68, 14.42, 0.12, pane, "glass");
      d.box(x, 11.05, 0.58, 0.09, 14.48, 0.12, bronze);
      for (let j = 0; j < 7; j++)
        d.box(x, 4.2 + j * 2.13, 0.62, 1.7, 0.105, 0.12, bronze);
      d.box(x, 2.13, 0.48, 1.55, 1.82, 0.13, pane, "glass");
    }
    d.box(side * 21.1, 3.42, 0.83, 16.7, 0.26, 1.16, light);
    for (let i = 0; i < 6; i++)
      d.box(
        side * 11.25,
        2.3 + 3.03 * i,
        0.46,
        2.67,
        1.46,
        0.14,
        paleGlass,
        "glass",
      );
  }
  for (const [y, h, proj, paint] of [
    [18.56, 0.34, 0.75, light],
    [20.72, 0.2, 0.61, ledge],
    [21.74, 0.28, 1.14, light],
  ])
    d.box(0, y, proj / 2, w + 0.18, h, proj, paint);
  // Raised pier mass and sunken bronze-and-blue fanlight.
  for (const s of [-1, 1]) {
    d.box(s * 7.26, 6.01, 1.92, 4.22, 11.08, 3.42, stone);
    d.box(s * 7.26, 11.42, 2.0, 4.57, 0.48, 3.6, light);
    d.box(s * 7.26, 11.79, 2.09, 4.63, 0.16, 3.75, ledge);
    for (let k = 0; k < 8; k++) {
      d.box(s * 7.26, 2.05 + k * 1.17, 3.64, 4.2, 0.029, 0.02, ledge);
      const joint = s * (k % 2 === 0 ? 6.48 : 7.99);
      d.box(joint, 2.64 + k * 1.17, 3.642, 0.025, 1.12, 0.02, ledge);
    }
  }
  vault(d, 0, spring, 0.38, r, 9.37, 18.96, 3.24, stone);
  archTrim(d, 0, spring, 3.59, r, 0.48, 0.19, light);
  archTrim(d, 0, spring, 0.74, r - 0.57, 0.46, 0.17, ledge);
  const fan = new T.Shape();
  fan.moveTo(-r, -10.35);
  fan.lineTo(r, -10.35);
  fan.lineTo(r, 0);
  fan.absarc(0, 0, r, 0, Math.PI, false);
  fan.closePath();
  extrude(d, fan, 0, spring, 0.53, 0.09, pane);
  for (let i = 0; i <= 8; i++) {
    const t = (i * Math.PI) / 8;
    d.rod(
      [Math.cos(t) * 1.1, spring + Math.sin(t) * 1.1, 0.74],
      [Math.cos(t) * (r - 0.18), spring + Math.sin(t) * (r - 0.18), 0.74],
      0.055,
      bronze,
    );
  }
  for (const rr of [1.21, 2.65, 4.26])
    archTrim(d, 0, spring, 0.73, rr, 0.095, 0.07, bronze);
  const seal = new T.CircleGeometry(1.05, 36);
  d.add(seal, "#5b4e42", [0, spring, 0.9], [1, 1, 1], undefined, "metal");
  seal.dispose();
  const emblem = new T.Shape();
  emblem.moveTo(-0.58, 0.23);
  emblem.lineTo(0.09, 0.47);
  emblem.lineTo(0.62, 0.25);
  emblem.lineTo(0.19, 0.09);
  emblem.lineTo(-0.23, -0.44);
  emblem.lineTo(-0.4, -0.4);
  emblem.lineTo(-0.13, 0.09);
  emblem.closePath();
  extrude(d, emblem, 0, spring, 0.93, 0.04, "#c5a76b");
  for (let i = -3; i <= 3; i++)
    d.box(i * 1.34, 6.42, 0.74, 0.085, 10.18, 0.1, bronze);
  for (const y of [1.25, 4.84, 7.17, 9.33, spring])
    d.box(0, y, 0.76, r * 2, 0.105, 0.12, bronze);
  d.box(0, 5.33, 1.05, 8.08, 1.25, 0.82, bronze);
  sign(
    d.root,
    "航空航天博物馆",
    0,
    5.35,
    1.49,
    7.52,
    1.03,
    "#e2cfad",
    false,
    '"KaiTi","STKaiti",serif',
  );
  for (let i = -2; i <= 2; i++) {
    d.box(i * 1.45, 2.88, 0.86, 1.3, 2.95, 0.14, "#263945", "glass");
    d.box(i * 1.45 + 0.43, 2.65, 0.99, 0.047, 0.54, 0.08, "#bba986", "metal");
  }
  d.box(0, 19.13, 1.96, 19.18, 0.25, 3.78, light);
  d.box(0, 0.65, 2.04, 17, 1.3, 3.68, stone);
  flightOfSteps(d, 0, 16.6, 3.88, 8, 0.163, 0.35, "#9f9c91");
  for (const side of [-1, 1]) {
    d.box(side * 8.68, 0.83, 4.75, 0.61, 1.58, 3.45, light);
    for (const y of [0.49, 1.23]) {
      d.rod(
        [side * 9.0, 1.3 + y, 2.15],
        [side * 16.65, 0.16 + y, 2.15],
        0.048,
        "#9caaa7",
        "metal",
      );
    }
    for (let j = 0; j <= 4; j++) {
      const x = 9 + 1.91 * j,
        base = 1.3 - 0.285 * j;
      d.rod(
        [side * x, base, 2.15],
        [side * x, base + 1.23, 2.15],
        0.047,
        "#9caaa7",
        "metal",
      );
    }
  }
  // Map photographed surfaces into their own reveals. The arch, piers, cornices,
  // mullions and entry steps retain their individual depth from a side view.
  new T.TextureLoader().load(
    new URL("./photos/museum-front.jpg", import.meta.url).href,
    (tex) => {
      tex.colorSpace = T.SRGBColorSpace;
      tex.anisotropy = 4;
      const pos = [],
        uv = [];
      function vertex(x, y, z, u, v) {
        pos.push(x, y, z);
        uv.push(u / 1024, 1 - v / 512);
      }
      function quad(x, y, z, width, height, photo) {
        for (const [i, j] of [
          [0, 0],
          [1, 0],
          [1, 1],
          [0, 0],
          [1, 1],
          [0, 1],
        ]) {
          const [u, v] = photo[j * 2 + i];
          vertex(x + (i - 0.5) * width, y + j * height, z, u, v);
        }
      }
      for (const side of [-1, 1]) {
        for (let j = 0; j < 5; j++) {
          const x = side * (14.02 + 3.35 * j);
          quad(x, 3.85, 0.557, 1.66, 14.38, [
            [795, 429],
            [828, 429],
            [787, 92],
            [809, 92],
          ]);
        }
      }
      const fanGeometry = new T.ShapeGeometry(fan),
        a = fanGeometry.attributes.position;
      for (const k of fanGeometry.index.array) {
        const x = a.getX(k),
          dy = a.getY(k);
        vertex(
          x,
          dy + spring,
          0.655,
          483 + x * 16.1,
          273 - dy * (dy > 0 ? 15.7 : 22.6),
        );
      }
      fanGeometry.dispose();
      quad(0, 4.76, 1.491, 8.04, 1.18, [
        [400, 422],
        [565, 422],
        [402, 394],
        [564, 394],
      ]);
      const geo = new T.BufferGeometry();
      geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
      geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
      geo.computeVertexNormals();
      const mesh = new T.Mesh(
        geo,
        new T.MeshLambertMaterial({ map: tex, side: T.DoubleSide }),
      );
      mesh.receiveShadow = true;
      d.root.add(mesh);
      refresh?.();
    },
  );
  d.finish();
}

// https://zs.buaa.edu.cn/xxzl/xyfc.htm
// https://transportation.buaa.edu.cn/info/1015/2469.htm
// The university photograph taken through the new main building shows the
// auditorium's southern pediment, three upper windows and three lower arches.
function concertHall(scene) {
  const d = createDetail(scene, "晨兴音乐厅", 919.8, 542.95, 0.009);
  const cream = "#ddcbb0",
    base = "#bfb09b",
    frame = "#65584b",
    cx = 11.1;
  // Reproduce the OSM footprint with a lower perimeter and a central high hall.
  d.box(-0.64, 5.85, -22.25, 57.2, 11.7, 44.9, cream);
  d.box(-0.65, 11.79, -22.26, 57.7, 0.38, 45.12, base);
  d.box(-0.68, 12.08, -25.0, 53, 0.31, 36.9, "#a79d8a");
  d.box(cx, 8.85, -18.9, 23.08, 17.7, 38.1, cream);
  const pediment = new T.Shape();
  pediment.moveTo(-12.05, 0);
  pediment.lineTo(12.05, 0);
  pediment.lineTo(0, 3.05);
  pediment.closePath();
  extrude(d, pediment, cx, 17.64, -39.85, 40.54, cream);
  for (const side of [-1, 1]) {
    const angle = side * -Math.atan2(3.05, 12.05);
    d.add(
      unitBox,
      "#908572",
      [cx + side * 6.03, 19.26, -19.64],
      [12.75, 0.29, 41.26],
      [0, 0, angle],
    );
    d.rod([cx, 20.48, 0.95], [cx + side * 12.13, 17.44, 0.95], 0.14, light);
  }
  // Side galleries flank the stepped portal block.
  for (const x of [-26, -22.6, -19.2, -15.8, -12.4, -9, -5.6, 25.6]) {
    for (const y of [2.72, 7.47]) {
      d.box(x, y, 0.31, 1.8, 2.46, 0.16, pane, "glass");
      d.box(x, y, 0.44, 0.09, 2.46, 0.2, frame);
      d.box(x, y - 1.37, 0.51, 2.12, 0.17, 0.54, light);
    }
  }
  // Lower colonnade and the taller arched windows directly above it.
  for (const [spring, r, half, top, back, depth] of [
    [4.95, 1.73, 2.28, 7.17, 0.35, 2.72],
    [11.45, 1.59, 2.28, 13.56, 0.29, 1.08],
  ]) {
    const bottom = spring < 6 ? 0.74 : 8.26;
    for (let i = -1; i <= 1; i++) {
      const x = cx + i * 4.56;
      d.box(
        x,
        (spring + r + bottom) / 2,
        0.31,
        r * 2 + 0.02,
        spring + r - bottom,
        0.13,
        pane,
        "glass",
      );
      for (const dx of [-0.83, 0, 0.83])
        d.box(
          x + dx,
          (bottom + spring) / 2,
          0.45,
          0.073,
          spring - bottom,
          0.1,
          frame,
        );
      d.box(x, spring - 0.31, 0.46, 2 * r, 0.085, 0.11, frame);
      vault(d, x, spring, back, r, half, top, depth, cream);
      archTrim(d, x, spring, back + depth - 0.02, r, 0.15, 0.12, light);
      for (const s of [-1, 1]) {
        d.box(
          x + s * (r + (half - r) / 2),
          (spring + bottom) / 2,
          back + depth / 2,
          half - r,
          spring - bottom,
          depth,
          cream,
        );
        d.box(
          x + s * (r + 0.24),
          spring - 0.12,
          back + depth / 2 + 0.07,
          0.55,
          0.26,
          depth + 0.14,
          light,
        );
      }
    }
  }
  for (const s of [-1, 1]) {
    d.box(cx + s * 9.03, 6.75, 1.18, 4.28, 13.45, 2.06, cream);
    d.box(cx + s * 9.03, 11, 2.26, 1.11, 1.62, 0.11, pane, "glass");
  }
  for (const [y, wid, proj] of [
    [0.71, 22.9, 2.68],
    [7.46, 23.4, 3.37],
    [7.81, 23.6, 3.45],
    [13.76, 23.4, 2.16],
    [17.63, 23.7, 1.44],
  ]) {
    d.box(cx, y, proj / 2, wid, 0.26, proj, light);
  }
  for (let i = 0; i < 6; i++) {
    const x = cx + (i - 2.5) * 1.92;
    d.box(x, 15.52, 0.41, 1.31, 2.83, 0.15, pane, "glass");
    d.box(x + 0.9, 15.49, 0.72, 0.31, 2.82, 1.11, light);
    d.box(x + 0.9, 16.96, 0.82, 0.51, 0.22, 1.26, base);
  }
  for (const i of [-1, 0, 1]) {
    for (let j = -3; j <= 3; j++) {
      d.box(cx + i * 4.56 + j * 0.39, 8.38, 1.61, 0.13, 0.48, 0.22, base);
    }
    d.box(cx + i * 4.56, 8.66, 1.61, 3.1, 0.13, 0.28, light);
  }
  sign(d.root, "晨兴音乐厅", cx + 8.99, 3.9, 2.24, 1.08, 4.33, "#58564e", true);
  flightOfSteps(d, cx, 15.5, 3.0, 5, 0.147, 0.39, "#b4ada0");
  for (let i = -3; i <= 3; i++)
    d.box(cx + i * 2.72, 8.0, 1.65, 0.12, 0.62, 0.26, light);
  d.finish();
}

// The east entrance has a low, three-piece granite name stone. The blue
// calligraphy and granite grain on its face are sampled from the project's
// licensed rainoo photograph (CC BY 2.0, 2005). Source and author are in
// references.js. Only this quadrilateral is used; the flowers are geometry.
function gate(scene, refresh) {
  const d = createDetail(
    scene,
    "东门校名石和花坛",
    1054,
    262.6,
    Math.PI / 2 + 0.036,
  );
  const profile = new T.Shape();
  profile.moveTo(-5.83, 0.23);
  profile.lineTo(-5.9, 0.48);
  profile.lineTo(-5.75, 2.07);
  profile.lineTo(-5.58, 2.54);
  profile.lineTo(5.62, 2.48);
  profile.lineTo(5.83, 1.91);
  profile.lineTo(5.86, 0.36);
  profile.lineTo(5.62, 0.24);
  profile.closePath();
  extrude(d, profile, 0, 0, -0.78, 1.43, "#c9c8bb");
  d.box(0, 0.19, 0, 11.64, 0.22, 1.6, "#adae9f");
  const name = sign(
    d.root,
    "北京航空航天大学",
    0,
    1.39,
    0.667,
    10.62,
    1.42,
    "#18558f",
    false,
    '"KaiTi","STKaiti","FangSong","Microsoft YaHei",serif',
  );
  new T.TextureLoader().load(
    new URL("./photos/gate.jpg", import.meta.url).href,
    (tex) => {
      tex.colorSpace = T.SRGBColorSpace;
      const g = new T.BufferGeometry();
      g.setAttribute(
        "position",
        new T.Float32BufferAttribute(
          [
            -5.79, 0.33, 0.675, 5.78, 0.33, 0.675, 5.61, 2.46, 0.675, -5.56,
            2.49, 0.675,
          ],
          3,
        ),
      );
      // Vertically flipped image coordinates for the front of the name stone.
      const source = [
        [146, 428],
        [817, 431],
        [812, 305],
        [159, 301],
      ];
      g.setAttribute(
        "uv",
        new T.Float32BufferAttribute(
          source.flatMap(([u, v]) => [u / 960, 1 - v / 554]),
          2,
        ),
      );
      g.setIndex([0, 1, 2, 0, 2, 3]);
      g.computeVertexNormals();
      const face = new T.Mesh(g, new T.MeshLambertMaterial({ map: tex }));
      face.name = "东门校名石 · rainoo · CC BY 2.0（局部透视校正）";
      d.root.add(face);
      name.visible = false;
      refresh?.();
    },
    undefined,
    () => {},
  );

  // Short stainless-steel folding sections behind the stone. Gaps on both
  // sides, facing the surveyed parallel walks, remain open.
  for (const side of [-1, 1]) {
    for (const [from, to] of [
      [5.93, 7.25],
      [11.86, 17.78],
    ]) {
      const count = Math.round((to - from) / 0.39);
      for (let j = 0; j < count; j++) {
        const x = side * (from + ((j + 0.5) * (to - from)) / count);
        for (const dx of [-0.18, 0.18])
          d.rod(
            [x + dx, 0.13, -0.89],
            [x + dx, 1.64, -0.89],
            0.041,
            "#abab9e",
            "metal",
          );
        for (let s = 0; s < 6; s++) {
          const a = (s * Math.PI) / 6,
            b = ((s + 1) * Math.PI) / 6;
          d.rod(
            [x + 0.18 * Math.cos(a), 1.64 + 0.42 * Math.sin(a), -0.89],
            [x + 0.18 * Math.cos(b), 1.64 + 0.42 * Math.sin(b), -0.89],
            0.041,
            "#c8cec7",
            "metal",
          );
        }
        d.rod(
          [x - 0.21, 0.39, -0.85],
          [x + 0.22, 1.29, -0.85],
          0.035,
          "#afb6af",
          "metal",
        );
        d.rod(
          [x - 0.21, 1.29, -0.82],
          [x + 0.22, 0.39, -0.82],
          0.035,
          "#b4bab3",
          "metal",
        );
      }
    }
  }
  // Separate low planters reproduce the ovals and colour bands in the photograph.
  // A low-poly cluster per plant keeps this near-ground detail cheap to draw.
  const flower = new T.IcosahedronGeometry(1, 0);
  d.add(unitRod, "#b5ad9b", [0, 0.075, 2.1], [7.48, 0.15, 2.17]);
  d.add(unitRod, "#59703b", [0, 0.17, 2.1], [7.31, 0.08, 2.02]);
  let seed = 29521;
  const jitter = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const colors = ["#a74046", "#b74765", "#dc6c82", "#e0b643", "#b15d8b"];
  for (let row = 0; row < 7; row++) {
    const scale = 0.19 + 0.125 * row,
      n = 12 + row * 8;
    for (let j = 0; j < n; j++) {
      const a = ((j + jitter() * 0.35) * Math.PI * 2) / n;
      const x = 7.1 * scale * Math.cos(a),
        z = 2.1 + 1.92 * scale * Math.sin(a);
      const h = 0.36 + jitter() * 0.14;
      d.add(flower, "#457044", [x, h - 0.1, z], [0.24, 0.23, 0.17]);
      const tint =
        colors[
          (row + Math.floor((Math.sin(a * 3) + 1) * 0.82)) % colors.length
        ];
      d.add(flower, tint, [x, h + 0.06, z], [0.19, 0.13, 0.15]);
      d.add(flower, tint, [x + 0.11, h + 0.095, z - 0.06], [0.11, 0.08, 0.12]);
    }
  }
  flower.dispose();
  d.finish();
}

// The outdoor object is a memorial scale model, not the full-size museum
// aircraft. Source photo: https://zwb.buaa.edu.cn/info/1368/3986.htm .
// Streamlined twin piston nacelles, low wing and red trim are visible here.
function aircraft(scene) {
  const d = createDetail(scene, "北京一号纪念碑", 924.9, 316.9, -0.15);
  d.box(0, 0.16, 0, 3.05, 0.32, 2.29, "#9a9992");
  d.box(0, 0.37, 0, 2.69, 0.17, 1.96, "#b5afa0");
  const plinth = new T.Shape();
  plinth.moveTo(-1.14, 0);
  plinth.lineTo(0.7, 0);
  plinth.lineTo(0.39, 2.54);
  plinth.lineTo(-0.41, 2.99);
  plinth.closePath();
  extrude(d, plinth, 0, 0.44, -0.48, 0.96, "#926e50");
  d.finish();
  const plane = createDetail(d.root, "北京一号双发低翼仿真模型", 0, 0);
  plane.root.position.y = 3.7;
  plane.root.rotation.z = 0.24;
  const aluminum = "#d4d4c5",
    red = "#ad302d",
    dark = "#303c3c";
  const sections = [
    [-3.14, 0.03],
    [-2.5, 0.14],
    [-1.48, 0.32],
    [-0.44, 0.44],
    [0.67, 0.47],
    [1.31, 0.44],
    [1.74, 0.32],
    [2.13, 0.23],
    [2.43, 0.1],
    [2.54, 0.008],
  ];
  const hull = new T.LatheGeometry(
    sections.map(([along, r]) => new T.Vector2(r, along)),
    28,
  );
  plane.add(
    hull,
    aluminum,
    [0, 0, 0],
    [1, 1, 1],
    [0, 0, -Math.PI / 2],
    "metal",
  );
  hull.dispose();
  // Solid tapered airfoils (local X is noseward and local Z is spanwise).
  function foil(points, thickness, tone) {
    const p = points.map(([x, y, z]) => new T.Vector3(x, y, z));
    const bottom = p.map((v) => new T.Vector3(v.x, v.y - thickness, v.z));
    const verts = [];
    const tri = (a, b, c) =>
      verts.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
    for (let i = 1; i < p.length - 1; i++) {
      tri(p[0], p[i], p[i + 1]);
      tri(bottom[0], bottom[i + 1], bottom[i]);
    }
    for (let i = 0; i < p.length; i++) {
      const j = (i + 1) % p.length;
      tri(p[i], bottom[i], bottom[j]);
      tri(p[i], bottom[j], p[j]);
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(verts, 3));
    geo.computeVertexNormals();
    plane.add(geo, tone, [0, 0, 0], [1, 1, 1], undefined, "metal");
    geo.dispose();
  }
  for (const s of [-1, 1]) {
    const wing = [
      [0.69, -0.03, s * 0.17],
      [0.03, 0.23, s * 3.65],
      [-0.29, 0.25, s * 3.84],
      [-0.67, 0.23, s * 3.54],
      [-0.84, -0.03, s * 0.17],
    ];
    const tail = [
      [-2.27, 0.21, s * 0.09],
      [-2.55, 0.38, s * 1.32],
      [-2.99, 0.36, s * 1.19],
      [-3.01, 0.19, s * 0.1],
    ];
    foil(s > 0 ? wing.reverse() : wing, 0.12, aluminum);
    foil(s > 0 ? tail.reverse() : tail, 0.078, aluminum);
    plane.add(
      unitBall,
      aluminum,
      [0.08, -0.1, s * 1.3],
      [0.85, 0.31, 0.31],
      undefined,
      "metal",
    );
    plane.add(
      unitRod,
      red,
      [0.62, -0.1, s * 1.3],
      [0.321, 0.3, 0.321],
      [0, 0, -Math.PI / 2],
      "metal",
    );
    plane.rod(
      [0.8, -0.1, s * 1.3],
      [1.03, -0.1, s * 1.3],
      0.058,
      dark,
      "metal",
    );
    for (const k of [-1, 1]) {
      plane.rod(
        [0.98, -0.1, s * 1.3],
        [0.98, -0.1 + k * 0.48, s * 1.3 + k * 0.28],
        0.041,
        dark,
        "metal",
      );
    }
    plane.add(
      unitBall,
      dark,
      [1.05, 0.255, s * 0.215],
      [0.51, 0.225, 0.206],
      [0, 0, -0.14],
      "glass",
    );
    for (let k = 0; k < 3; k++)
      plane.add(
        unitBall,
        dark,
        [0.46 - k * 0.48, 0.11, s * (0.449 - 0.035 * k)],
        [0.14, 0.14, 0.026],
        undefined,
        "glass",
      );
  }
  // Lay the scarlet nose stripes and lettering onto the curved hull. Using
  // the same axial sections as the metal skin avoids floating rectangular labels.
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 120;
  const paint = canvas.getContext("2d");
  paint.fillStyle = red;
  paint.fillRect(0, 60, 365, 15);
  paint.fillRect(704, 60, 320, 15);
  paint.fillRect(0, 86, 1024, 6);
  paint.fillRect(710, 43, 314, 7);
  paint.textAlign = "center";
  paint.textBaseline = "middle";
  paint.font = 'bold 80px "KaiTi","STKaiti","Microsoft YaHei",serif';
  paint.fillText("北京-1", 536, 45, 314);
  const decal = new T.CanvasTexture(canvas);
  decal.colorSpace = T.SRGBColorSpace;
  const paintMaterial = new T.MeshBasicMaterial({
    map: decal,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  });
  for (const side of [-1, 1]) {
    const vertices = [],
      uv = [],
      indices = [];
    for (let i = 0; i <= 32; i++) {
      const u = i / 32,
        x = -2.57 + 4.97 * u;
      const j = sections.findIndex(([station]) => station >= x);
      const [a, ra] = sections[j - 1],
        [b, rb] = sections[j];
      const radius = ra + ((rb - ra) * (x - a)) / (b - a);
      for (const t of [0, 1]) {
        const y = radius * (-0.35 + 0.8 * t);
        const z = side * Math.sqrt(radius * radius - y * y);
        vertices.push(x, y, z + side * 0.009);
        uv.push(side === 1 ? u : 1 - u, t);
      }
      if (i < 32) {
        const n = i * 2;
        indices.push(n, n + 2, n + 1, n + 2, n + 3, n + 1);
      }
    }
    const geometry = new T.BufferGeometry();
    geometry.setAttribute(
      "position",
      new T.Float32BufferAttribute(vertices, 3),
    );
    geometry.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    geometry.setIndex(indices);
    plane.root.add(new T.Mesh(geometry, paintMaterial));
  }
  const fin = new T.Shape();
  fin.moveTo(-3.02, 0.1);
  fin.lineTo(-2.92, 1.2);
  fin.lineTo(-2.7, 1.27);
  fin.lineTo(-2.46, 1.23);
  fin.lineTo(-1.87, 0.28);
  fin.lineTo(-1.63, 0.18);
  fin.closePath();
  extrude(plane, fin, 0, 0, -0.046, 0.092, aluminum);
  plane.finish();
}

export function addVenueDetail(scene, refresh) {
  museum(scene, refresh);
  concertHall(scene);
  gate(scene, refresh);
  aircraft(scene);
}

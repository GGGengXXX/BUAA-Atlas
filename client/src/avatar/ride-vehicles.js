import * as T from "three";

export const bicycleCrank = { y: 0.44, z: -0.065, radius: 0.088 };

function vehicleParts(name) {
  const group = new T.Group();
  group.name = name;
  group.visible = false;
  const boxGeometry = new T.BoxGeometry();
  const tubeGeometry = new T.CylinderGeometry(1, 1, 1, 8);
  const materials = new Map();
  function part(parent, geometry, color) {
    if (!materials.has(color))
      materials.set(color, new T.MeshLambertMaterial({ color, flatShading: true }));
    const mesh = new T.Mesh(geometry, materials.get(color));
    parent.add(mesh);
    return mesh;
  }
  function box(parent, color, x, y, z, w, h, d) {
    const mesh = part(parent, boxGeometry, color);
    mesh.position.set(x, y, z);
    mesh.scale.set(w, h, d);
    return mesh;
  }
  const up = new T.Vector3(0, 1, 0);
  function tube(parent, color, a, b, radius) {
    const start = new T.Vector3(...a), end = new T.Vector3(...b);
    const delta = end.clone().sub(start);
    const mesh = part(parent, tubeGeometry, color);
    mesh.position.lerpVectors(start, end, 0.5);
    mesh.scale.set(radius, delta.length(), radius);
    mesh.quaternion.setFromUnitVectors(up, delta.normalize());
  }

  return { group, part, box, tube };
}

const rubber = "#263038", metal = "#a7b1a9", dark = "#35484c";

function createBicycle(electric) {
  const { group, part, box, tube } = vehicleParts(electric ? "electric-bike" : "bicycle");
  const paint = electric ? "#346a65" : "#496f80";
  const accent = electric ? "#e1e5d8" : "#9cb7c0";
  const radius = electric ? 0.242 : 0.292;
  const rear = electric ? 0.57 : 0.58;
  const front = electric ? -0.68 : -0.69;
  const tire = electric ? 0.047 : 0.026;
  const rubberRing = new T.TorusGeometry(radius - tire, tire, 6, 24);
  const rim = new T.TorusGeometry(radius - tire * 1.65, electric ? 0.016 : 0.012, 5, 24);
  const wheels = [rear, front].map((z, i) => {
    const wheel = new T.Group();
    wheel.name = i ? "front-wheel" : "rear-wheel";
    wheel.position.set(0, radius, z);
    group.add(wheel);
    for (const [shape, color] of [[rubberRing, rubber], [rim, metal]])
      part(wheel, shape, color).rotation.y = Math.PI / 2;
    const spans = electric ? 3 : 8;
    for (let i = 0; i < spans; i++) {
      const angle = Math.PI * i / spans;
      const y = (radius - tire * 1.75) * Math.cos(angle);
      const z = (radius - tire * 1.75) * Math.sin(angle);
      tube(wheel, electric ? dark : metal, [0, y, z], [0, -y, -z], electric ? 0.021 : 0.006);
    }
    tube(wheel, dark, [-0.081, 0, 0], [0.081, 0, 0], electric ? 0.052 : 0.037);
    return wheel;
  });

  const saddle = [0, electric ? 0.749 : 0.716, 0.075];
  const head = [0, electric ? 0.69 : 0.71, -0.49];
  const bar = [0, electric ? 0.97 : 0.921, electric ? -0.384 : -0.401];
  for (const side of [-1, 1]) {
    const fork = [side * 0.066, radius, front];
    tube(group, metal, fork, head, electric ? 0.027 : 0.017);
    tube(group, paint, [side * 0.059, radius, rear], saddle, electric ? 0.035 : 0.018);
  }
  tube(group, paint, head, bar, electric ? 0.039 : 0.022);
  tube(group, metal, [-0.286, bar[1], bar[2]], [0.286, bar[1], bar[2]], 0.019);
  for (const side of [-1, 1])
    box(group, rubber, side * 0.261, bar[1], bar[2], 0.104, 0.046, 0.052);
  box(group, rubber, ...saddle, electric ? 0.274 : 0.186, 0.075, electric ? 0.47 : 0.27);
  box(group, "#843e35", 0, electric ? 0.52 : 0.476, rear + 0.14, 0.114, 0.065, 0.048);
  box(group, "#df7760", 0, electric ? 0.53 : 0.487, rear + 0.167, 0.081, 0.035, 0.012);

  let crankGroup, pedals;
  if (electric) {
    box(group, paint, 0, 0.424, -0.192, 0.42, 0.089, 0.56);
    box(group, dark, 0, 0.473, -0.192, 0.389, 0.016, 0.52);
    for (const x of [-0.167, 0.167]) {
      box(group, accent, x, 0.566, 0.24, 0.065, 0.24, 0.51);
      box(group, "#27606a", x * 1.20, 0.594, 0.25, 0.011, 0.051, 0.27);
    }
    box(group, paint, 0, 0.57, 0.244, 0.313, 0.325, 0.51);
    tube(group, paint, [0, 0.412, -0.37], head, 0.065);
    box(group, paint, 0, 0.762, -0.491, 0.205, 0.168, 0.153);
    box(group, "#fff1b6", 0, 0.763, -0.573, 0.143, 0.085, 0.019);
    for (const z of [rear, front])
      box(group, dark, 0, radius * 2 + 0.022, z, 0.153, 0.056, 0.262);
  } else {
    const crank = [0, bicycleCrank.y, bicycleCrank.z];
    for (const [a, b, color, thickness] of [
      [saddle, crank, paint, 0.026],
      [saddle, head, accent, 0.024],
      [head, crank, paint, 0.033],
      [[0, radius, rear], crank, dark, 0.022],
    ]) tube(group, color, a, b, thickness);
    crankGroup = new T.Group();
    crankGroup.position.set(...crank);
    group.add(crankGroup);
    pedals = [-1, 1].map((side) => {
      const x = side * 0.111, y = side * bicycleCrank.radius;
      tube(crankGroup, metal, [x, 0, 0], [x, y, 0], 0.019);
      return box(crankGroup, dark, x, y, 0, 0.142, 0.024, 0.105);
    });
    const chainring = new T.CylinderGeometry(0.07, 0.07, 0.032, 12);
    const gear = part(crankGroup, chainring, metal);
    gear.rotation.z = Math.PI / 2;
    gear.position.x = 0.054;
  }

  return {
    group,
    roll(distance) {
      const wheelAngle = -distance / radius;
      wheels.forEach((wheel) => { wheel.rotation.x = wheelAngle; });
      const crankAngle = wheelAngle * 0.46;
      if (crankGroup) {
        crankGroup.rotation.x = crankAngle;
        pedals.forEach((pedal) => { pedal.rotation.x = -crankAngle; });
      }
      return crankAngle;
    },
  };
}

export const standingDecks = { skateboard: 0.105, scooter: 0.158, balance: 0.206 };

function compactWheel(parts, x, z, radius, width, color, mark) {
  const { group, part, box } = parts;
  const wheel = new T.Group();
  wheel.name = "rolling-wheel";
  wheel.position.set(x, radius, z);
  group.add(wheel);
  const tire = part(wheel, new T.CylinderGeometry(radius, radius, width, 16), color);
  tire.rotation.z = Math.PI / 2;
  const hub = part(wheel, new T.CylinderGeometry(radius * 0.53, radius * 0.53, width + 0.008, 10), dark);
  hub.rotation.z = Math.PI / 2;
  for (const side of [-1, 1]) {
    box(wheel, mark, side * (width / 2 + 0.006), 0, 0, 0.008, radius * 0.72, radius * 0.19);
    box(wheel, metal, side * (width / 2 + 0.007), 0, 0, 0.01, radius * 0.19, radius * 0.19);
  }
  return wheel;
}

function skateboard(parts) {
  const { group, box, tube } = parts;
  const top = standingDecks.skateboard;
  const wheels = [];
  for (const z of [-0.318, 0.318]) {
    tube(group, metal, [-0.122, 0.051, z], [0.122, 0.051, z], 0.016);
    box(group, dark, 0, 0.071, z, 0.155, 0.04, 0.059);
    for (const x of [-0.112, 0.112])
      wheels.push(compactWheel(parts, x, z, 0.046, 0.036, "#c2e1d9", "#4a9b91"));
  }
  box(group, "#a98661", 0, top - 0.016, 0, 0.242, 0.024, 0.845);
  box(group, "#344143", 0, top - 0.002, 0, 0.24, 0.01, 0.84);
  for (const side of [-1, 1]) {
    const tail = box(group, "#344143", 0, top + 0.014, side * 0.476, 0.224, 0.025, 0.125);
    tail.rotation.x = -side * 0.255;
    box(group, "#668c83", 0, top + 0.005, side * 0.34, 0.228, 0.005, 0.021);
  }
  return wheels;
}

function kickScooter(parts) {
  const { group, box, tube } = parts;
  const top = standingDecks.scooter;
  const wheels = [-0.57, 0.41].map((z) =>
    compactWheel(parts, 0, z, 0.107, 0.068, rubber, "#b8d8cc"));
  box(group, "#69988b", 0, top - 0.025, -0.004, 0.267, 0.042, 0.68);
  box(group, "#334743", 0, top - 0.003, -0.005, 0.245, 0.008, 0.64);
  const bar = [0, 0.873, -0.365];
  tube(group, "#d4ded7", [0, 0.17, -0.533], bar, 0.024);
  tube(group, "#698f83", [0, 0.248, -0.515], [0, 0.17, -0.31], 0.029);
  for (const side of [-1, 1])
    tube(group, dark, [side * 0.054, 0.107, -0.57], [0, 0.265, -0.536], 0.018);
  tube(group, metal, [-0.29, bar[1], bar[2]], [0.29, bar[1], bar[2]], 0.016);
  for (const side of [-1, 1])
    box(group, rubber, side * 0.265, bar[1], bar[2], 0.11, 0.041, 0.047);
  box(group, "#30413e", 0, 0.218, 0.378, 0.113, 0.043, 0.175);
  box(group, "#ce745d", 0, 0.173, 0.445, 0.073, 0.025, 0.019);
  return wheels;
}

function balanceBoard(parts) {
  const { group, box, tube } = parts;
  const top = standingDecks.balance;
  const wheels = [-0.224, 0.224].map((x) =>
    compactWheel(parts, x, 0, 0.169, 0.084, rubber, "#a0cdd4"));
  box(group, "#d5e5e3", 0, top - 0.046, 0, 0.387, 0.081, 0.337);
  for (const side of [-1, 1]) {
    box(group, dark, side * 0.104, top - 0.004, 0.009, 0.176, 0.008, 0.298);
    box(group, "#dae6e2", side * 0.228, 0.325, -0.012, 0.111, 0.05, 0.239);
    box(group, "#6db2b7", side * 0.105, 0.172, -0.173, 0.092, 0.018, 0.007);
  }
  tube(group, "#d8e6e4", [0, top, -0.065], [0, 0.524, -0.177], 0.028);
  box(group, "#35494b", 0, 0.512, -0.166, 0.172, 0.062, 0.087);
  box(group, "#527979", 0, 0.547, -0.178, 0.057, 0.009, 0.042);
  return wheels;
}

const standingVehicles = { skateboard, scooter: kickScooter, balance: balanceBoard };

function airfoilMesh(points, thickness, material) {
  const top = points.map(([x, y, z]) => new T.Vector3(x, y, z));
  const bot = top.map((v) => new T.Vector3(v.x, v.y - thickness, v.z));
  const verts = [];
  const tri = (a, b, c) => verts.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
  for (let i = 1; i < top.length - 1; i++) {
    tri(top[0], top[i], top[i + 1]);
    tri(bot[0], bot[i + 1], bot[i]);
  }
  for (let i = 0; i < top.length; i++) {
    const j = (i + 1) % top.length;
    tri(top[i], bot[i], bot[j]);
    tri(top[i], bot[j], top[j]);
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(verts, 3));
  geometry.computeVertexNormals();
  return new T.Mesh(geometry, material);
}

// 北航“北京一号”（1958）双发下单翼轻型客机致敬造型：
// 银灰全金属流线机身、红色双发机舱整流罩与腰线、“北京-1”字标、前三点可收放起落架与高垂尾。
function createAirplane() {
  const parts = vehicleParts("airplane");
  const { group, box, tube } = parts;
  const aluminumColor = "#e2e4dc";
  const silverTrim = "#cfd4cd";
  const red = "#be342f";
  const darkMetal = "#2e3a3d";
  const cockpitInterior = "#2c373c";
  const leather = "#6e4738";
  const gold = "#eab95a";

  const aluminumMat = new T.MeshStandardMaterial({
    color: aluminumColor,
    metalness: 0.16,
    roughness: 0.42,
    side: T.DoubleSide,
  });
  const redMat = new T.MeshStandardMaterial({
    color: red,
    metalness: 0.12,
    roughness: 0.40,
    side: T.DoubleSide,
  });
  const darkMat = new T.MeshStandardMaterial({
    color: darkMetal,
    metalness: 0.35,
    roughness: 0.55,
  });
  const portholeMat = new T.MeshStandardMaterial({
    color: "#22343d",
    metalness: 0.5,
    roughness: 0.18,
  });
  const canopyGlassMat = new T.MeshStandardMaterial({
    color: "#98c8db",
    transparent: true,
    opacity: 0.24,
    roughness: 0.12,
    metalness: 0.2,
    depthWrite: false,
    side: T.DoubleSide,
  });

  // Fuselage centerline at y = 0.86; local -Z is noseward, +Z is tailward.
  const axisY = 0.86;
  // Station table: [z, radius] from nose tip (-2.18) to tail cone (+2.46).
  const noseProfile = [
    [-2.18, 0.015],
    [-2.06, 0.11],
    [-1.82, 0.22],
    [-1.48, 0.33],
    [-1.12, 0.40],
    [-0.86, 0.425],
  ];
  const cockpitLowerProfile = [
    [-0.88, 0.425],
    [-0.40, 0.435],
    [0.10, 0.43],
  ];
  const aftProfile = [
    [0.08, 0.43],
    [0.64, 0.415],
    [1.24, 0.355],
    [1.82, 0.255],
    [2.26, 0.14],
    [2.46, 0.032],
  ];

  // Helper: map LatheGeometry(r, z) rotated +PI/2 around X so Lathe +Y -> +Z (tail) and -Y -> -Z (nose).
  function addLatheSection(profile, phiStart = 0, phiLength = Math.PI * 2, mat = aluminumMat) {
    const geo = new T.LatheGeometry(
      profile.map(([z, r]) => new T.Vector2(r, z)),
      26,
      phiStart,
      phiLength,
    );
    const mesh = new T.Mesh(geo, mat);
    mesh.position.y = axisY;
    mesh.rotation.x = Math.PI / 2;
    mesh.scale.set(0.95, 1, 1.02);
    group.add(mesh);
    return mesh;
  }

  addLatheSection(noseProfile);
  // Open-top curved hull trough under the cockpit (phi covers lower/side 228° arc).
  addLatheSection(cockpitLowerProfile, -0.64 * Math.PI, 1.28 * Math.PI);
  addLatheSection(aftProfile);

  // Sculpted scarlet nose cone tip cap.
  addLatheSection(
    [[-2.19, 0.014], [-2.07, 0.108], [-1.96, 0.165]],
    0,
    Math.PI * 2,
    redMat,
  );

  // Cockpit interior tub strictly tucked inside the curved aluminum hull (zero belly poke-through).
  box(group, cockpitInterior, 0, 0.56, -0.38, 0.46, 0.05, 0.88);
  const bulkheadGeo = new T.CircleGeometry(0.39, 20);
  const frontBulkhead = new T.Mesh(bulkheadGeo, darkMat);
  frontBulkhead.position.set(0, axisY, -0.84);
  const rearBulkhead = new T.Mesh(bulkheadGeo, darkMat);
  rearBulkhead.rotation.y = Math.PI;
  rearBulkhead.position.set(0, axisY, 0.08);
  group.add(frontBulkhead, rearBulkhead);
  box(group, leather, 0, 0.59, -0.24, 0.42, 0.07, 0.34);
  box(group, leather, 0, 0.80, -0.05, 0.42, 0.38, 0.06);
  for (const side of [-1, 1])
    box(group, leather, side * 0.36, 1.04, -0.38, 0.048, 0.04, 0.92);

  // Classic Beijing-1 stepped multi-pane cockpit windshield & greenhouse canopy frame
  // (tall enough to cleanly enclose the seated student's flight cap with sleek thin mullions).
  const canopy = new T.Group();
  canopy.name = "cockpit-canopy";
  group.add(canopy);
  const framePosts = [
    // Front V-windshield corner pillars (sleek thin mullions for panoramic ego view).
    [[-0.36, 1.06, -0.84], [-0.27, 1.60, -0.58]],
    [[0.36, 1.06, -0.84], [0.27, 1.60, -0.58]],
    // Razor-slim center windshield mullion & side window frames.
    [[0, 1.08, -0.92], [0, 1.63, -0.61]],
    [[-0.38, 1.06, -0.32], [-0.29, 1.61, -0.28]],
    [[0.38, 1.06, -0.32], [0.29, 1.61, -0.28]],
    [[-0.36, 1.06, 0.09], [-0.26, 1.56, 0.09]],
    [[0.36, 1.06, 0.09], [0.26, 1.56, 0.09]],
    // Roof header & longitudinal rails.
    [[-0.27, 1.60, -0.58], [0, 1.63, -0.61]],
    [[0, 1.63, -0.61], [0.27, 1.60, -0.58]],
    [[-0.27, 1.60, -0.58], [-0.26, 1.56, 0.09]],
    [[0.27, 1.60, -0.58], [0.26, 1.56, 0.09]],
    [[-0.26, 1.56, 0.09], [0.26, 1.56, 0.09]],
  ];
  framePosts.forEach(([a, b], idx) =>
    tube(canopy, silverTrim, a, b, idx === 2 ? 0.0075 : 0.0115),
  );
  // Roof fairing cap smoothly transitioning the raised canopy into the aft fuselage spine.
  const roofCap = new T.Mesh(new T.BoxGeometry(0.52, 0.048, 0.70), aluminumMat);
  roofCap.position.set(0, 1.61, -0.24);
  roofCap.rotation.x = -0.05;
  canopy.add(roofCap);
  const dorsalBlend = new T.Mesh(new T.BoxGeometry(0.46, 0.22, 0.58), aluminumMat);
  dorsalBlend.position.set(0, 1.37, 0.28);
  dorsalBlend.rotation.x = 0.56;
  canopy.add(dorsalBlend);
  // Translucent multi-pane windshield glass (left/right angled front panes + side windows).
  for (const side of [-1, 1]) {
    const frontPane = new T.Mesh(new T.PlaneGeometry(0.32, 0.59), canopyGlassMat);
    frontPane.position.set(side * 0.16, 1.34, -0.75);
    frontPane.rotation.set(0.46, -side * 0.24, 0);
    canopy.add(frontPane);
    const sidePane = new T.Mesh(new T.PlaneGeometry(0.86, 0.53), canopyGlassMat);
    sidePane.position.set(side * 0.335, 1.33, -0.35);
    sidePane.rotation.set(0, side * Math.PI / 2, -side * 0.16);
    canopy.add(sidePane);
  }

  // Three round cabin porthole windows along each side of the aft passenger cabin.
  const portholeGeo = new T.CylinderGeometry(0.115, 0.115, 0.03, 14);
  const bezelGeo = new T.TorusGeometry(0.118, 0.014, 6, 16);
  for (const side of [-1, 1]) {
    for (let k = 0; k < 3; k++) {
      const pz = 0.42 + k * 0.38;
      const r = 0.42 - k * 0.028;
      const pane = new T.Mesh(portholeGeo, portholeMat);
      pane.rotation.z = Math.PI / 2;
      pane.position.set(side * (r * 0.94), axisY + 0.08, pz);
      group.add(pane);
      const ring = new T.Mesh(bezelGeo, aluminumMat);
      ring.rotation.y = Math.PI / 2;
      ring.position.set(side * (r * 0.96), axisY + 0.08, pz);
      group.add(ring);
    }
  }

  // Scarlet cheatline stripes & "北京-1" calligraphy wrapped along both curved fuselage flanks.
  const allStations = [
    ...noseProfile,
    [-0.40, 0.435],
    ...aftProfile,
  ];
  const sampleRadius = (z) => {
    const idx = allStations.findIndex(([sz]) => sz >= z);
    if (idx <= 0) return allStations[0][1];
    const [a, ra] = allStations[idx - 1];
    const [b, rb] = allStations[idx];
    return ra + ((rb - ra) * (z - a)) / (b - a);
  };
  const liveryCanvas = typeof document !== "undefined" ? document.createElement("canvas") : null;
  const liveryCtx = liveryCanvas?.getContext?.("2d");
  if (liveryCanvas && typeof liveryCtx?.fillText === "function") {
    liveryCanvas.width = 1024;
    liveryCanvas.height = 160;
    liveryCtx.fillStyle = red;
    liveryCtx.fillRect(0, 92, 410, 22);
    liveryCtx.fillRect(720, 92, 304, 22);
    liveryCtx.fillRect(0, 124, 1024, 10);
    liveryCtx.fillRect(728, 70, 296, 10);
    liveryCtx.textAlign = "center";
    liveryCtx.textBaseline = "middle";
    liveryCtx.font = 'bold 96px "KaiTi","STKaiti","Microsoft YaHei",serif';
    liveryCtx.fillText("北京-1", 566, 78, 300);
    const decal = new T.CanvasTexture(liveryCanvas);
    decal.colorSpace = T.SRGBColorSpace;
    const decalMat = new T.MeshBasicMaterial({
      map: decal,
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    });
    for (const side of [-1, 1]) {
      const verts = [], uvs = [], indices = [];
      for (let i = 0; i <= 30; i++) {
        const u = i / 30;
        const z = 1.98 - 3.96 * u;
        const r = sampleRadius(z);
        for (const t of [0, 1]) {
          const ly = r * (-0.42 + 0.82 * t);
          const lx = side * Math.sqrt(Math.max(0.0001, r * r - ly * ly)) * 0.958;
          verts.push(lx + side * 0.011, axisY + ly * 1.02, z);
          uvs.push(side === 1 ? u : 1 - u, t);
        }
        if (i < 30) {
          const n = i * 2;
          indices.push(n, n + 2, n + 1, n + 2, n + 3, n + 1);
        }
      }
      const decalGeo = new T.BufferGeometry();
      decalGeo.setAttribute("position", new T.Float32BufferAttribute(verts, 3));
      decalGeo.setAttribute("uv", new T.Float32BufferAttribute(uvs, 2));
      decalGeo.setIndex(indices);
      group.add(new T.Mesh(decalGeo, decalMat));
    }
  }

  // Tapered low-wing monoplane airfoils with upward dihedral, nav lights & movable ailerons.
  const ailerons = [];
  const propellers = [];
  const propBlurs = [];
  const nacelleGeo = new T.SphereGeometry(1, 16, 12);
  const cowlGeo = new T.CylinderGeometry(0.245, 0.255, 0.26, 18);
  const cowlLipGeo = new T.TorusGeometry(0.235, 0.022, 8, 18);
  const engineFaceGeo = new T.CylinderGeometry(0.21, 0.21, 0.04, 16);
  const spinnerGeo = new T.ConeGeometry(0.075, 0.19, 12);
  const blurGeo = new T.CircleGeometry(0.47, 22);

  for (const side of [-1, 1]) {
    // Swept, tapered low wing (local -Z = leading edge, +Z = trailing edge).
    const wingPts = [
      [side * 0.28, 0.64, -0.62],
      [side * 2.74, 0.87, -0.14],
      [side * 2.90, 0.89, 0.06],
      [side * 2.66, 0.87, 0.34],
      [side * 0.28, 0.64, 0.44],
    ];
    group.add(airfoilMesh(side < 0 ? wingPts.slice().reverse() : wingPts, 0.11, aluminumMat));

    // Scarlet wingtip cap & port/starboard navigation lights.
    const tip = new T.Mesh(new T.BoxGeometry(0.14, 0.085, 0.40), redMat);
    tip.position.set(side * 2.86, 0.84, 0.09);
    tip.rotation.z = side * 0.09;
    group.add(tip);
    box(group, side < 0 ? "#e85442" : "#4fc27c", side * 2.93, 0.85, -0.02, 0.055, 0.055, 0.09);

    // Hinged outer aileron along the wing trailing edge.
    const aileron = new T.Group();
    aileron.name = side < 0 ? "left-aileron" : "right-aileron";
    aileron.position.set(side * 1.98, 0.77, 0.36);
    aileron.rotation.set(0, side * 0.04, side * 0.09);
    group.add(aileron);
    const aileronBlade = new T.Mesh(new T.BoxGeometry(1.12, 0.042, 0.14), redMat);
    aileronBlade.position.z = 0.07;
    aileron.add(aileronBlade);
    ailerons.push(aileron);

    // Iconic Beijing-1 twin wing-mounted piston engine nacelles with scarlet cowlings.
    const nx = side * 1.06;
    const ny = 0.69;
    const nacelle = new T.Mesh(nacelleGeo, aluminumMat);
    nacelle.position.set(nx, ny, -0.44);
    nacelle.scale.set(0.245, 0.245, 0.68);
    group.add(nacelle);
    const cowl = new T.Mesh(cowlGeo, redMat);
    cowl.rotation.x = Math.PI / 2;
    cowl.position.set(nx, ny, -0.96);
    group.add(cowl);
    const lip = new T.Mesh(cowlLipGeo, redMat);
    lip.position.set(nx, ny, -1.09);
    group.add(lip);
    const engineFace = new T.Mesh(engineFaceGeo, darkMat);
    engineFace.rotation.x = Math.PI / 2;
    engineFace.position.set(nx, ny, -1.07);
    group.add(engineFace);

    // Twin spinning propellers mounted on the left & right wing engines.
    const prop = new T.Group();
    prop.name = side < 0 ? "left-propeller" : "right-propeller";
    prop.position.set(nx, ny, -1.21);
    group.add(prop);
    const spinner = new T.Mesh(spinnerGeo, darkMat);
    spinner.rotation.x = -Math.PI / 2;
    spinner.position.z = -0.08;
    prop.add(spinner);
    box(prop, darkMetal, 0, 0, -0.01, 0.078, 0.92, 0.02);
    for (const end of [-1, 1])
      box(prop, gold, 0, end * 0.42, -0.01, 0.08, 0.09, 0.022);
    const blurMat = new T.MeshBasicMaterial({
      color: "#d8e3e8",
      transparent: true,
      opacity: 0.08,
      side: T.DoubleSide,
      depthWrite: false,
    });
    const blur = new T.Mesh(blurGeo, blurMat);
    blur.position.z = -0.015;
    prop.add(blur);
    propellers.push(prop);
    propBlurs.push(blurMat);

    // Tapered horizontal tailplane with gentle dihedral.
    const tailPts = [
      [side * 0.10, 1.00, 1.72],
      [side * 1.08, 1.12, 1.94],
      [side * 0.98, 1.11, 2.26],
      [side * 0.10, 0.99, 2.27],
    ];
    group.add(airfoilMesh(side < 0 ? tailPts.slice().reverse() : tailPts, 0.068, aluminumMat));
  }

  // Hinged horizontal elevator.
  const elevator = new T.Group();
  elevator.name = "elevator";
  elevator.position.set(0, 1.03, 2.27);
  group.add(elevator);
  const elevLeft = new T.Mesh(new T.BoxGeometry(0.84, 0.036, 0.14), redMat);
  elevLeft.position.set(-0.52, 0.02, 0.07);
  elevLeft.rotation.z = -0.10;
  const elevRight = new T.Mesh(new T.BoxGeometry(0.84, 0.036, 0.14), redMat);
  elevRight.position.set(0.52, 0.02, 0.07);
  elevRight.rotation.z = 0.10;
  elevator.add(elevLeft, elevRight);

  // Iconic tall Beijing-1 dorsal-filleted swept vertical tail fin + movable rudder.
  const finShape = new T.Shape();
  finShape.moveTo(1.24, 0.98);
  finShape.lineTo(1.48, 1.08);
  finShape.lineTo(1.98, 1.90);
  finShape.lineTo(2.16, 1.94);
  finShape.lineTo(2.26, 1.88);
  finShape.lineTo(2.26, 0.96);
  finShape.closePath();
  const finGeo = new T.ExtrudeGeometry(finShape, { depth: 0.072, bevelEnabled: false });
  // Map Shape (x = z, y = y) into plane (z = x, y = y, x = extrude depth).
  finGeo.rotateY(-Math.PI / 2);
  finGeo.translate(0.036, 0, 0);
  const finMesh = new T.Mesh(finGeo, aluminumMat);
  group.add(finMesh);
  // Scarlet stripe across the top of the vertical fin.
  const finCap = new T.Mesh(new T.BoxGeometry(0.078, 0.13, 0.30), redMat);
  finCap.position.set(0, 1.82, 2.10);
  group.add(finCap);
  const rudder = new T.Group();
  rudder.name = "rudder";
  rudder.position.set(0, 1.42, 2.26);
  group.add(rudder);
  const rudderBlade = new T.Mesh(new T.BoxGeometry(0.056, 0.90, 0.21), redMat);
  rudderBlade.position.z = 0.105;
  rudder.add(rudderBlade);

  // Retractable tricycle landing gear (1 nose wheel + 2 main wheels under engine nacelles).
  const gearGroups = [];
  const wheels = [];
  function makeGearLeg(name, x, topY, z, radius, width, retractSign) {
    const leg = new T.Group();
    leg.name = name;
    leg.position.set(x, topY, z);
    group.add(leg);
    const drop = topY - radius;
    tube(leg, darkMetal, [0, 0, 0], [0, -drop, 0], 0.022);
    tube(leg, silverTrim, [0, -drop * 0.45, 0], [0, 0, retractSign * 0.18], 0.014);
    const wheel = compactWheel(parts, 0, 0, radius, width, rubber, metal);
    wheel.position.set(0, -drop, 0);
    leg.add(wheel);
    wheels.push(wheel);
    gearGroups.push({ leg, retractSign });
  }
  makeGearLeg("gear-nose", 0, 0.56, -1.48, 0.115, 0.064, 1);
  makeGearLeg("gear-left", -1.06, 0.52, -0.44, 0.145, 0.078, -1);
  makeGearLeg("gear-right", 1.06, 0.52, -0.44, 0.145, 0.078, -1);

  return {
    group,
    roll(distance) {
      for (const wheel of wheels) wheel.rotation.x = -distance / 0.145;
      return 0;
    },
    animate(flight) {
      if (!flight) return;
      const angle = flight.propAngle || 0;
      propellers[0].rotation.z = angle;
      propellers[1].rotation.z = -angle + 0.7;
      const blurOpacity = flight.airborne ? 0.22 : 0.06;
      for (const mat of propBlurs) mat.opacity = blurOpacity;
      const pitchDeflect = flight.pitchInput || 0;
      const rollDeflect = flight.rollInput || 0;
      const yawDeflect = flight.yawInput || 0;
      elevator.rotation.x = -pitchDeflect * 0.42;
      ailerons[0].rotation.x = -rollDeflect * 0.44;
      ailerons[1].rotation.x = rollDeflect * 0.44;
      rudder.rotation.y = -yawDeflect * 0.44;
      // Retractable tricycle gear smoothly folds into nose & engine nacelles when climbing.
      const gearDeploy = flight.gearDeploy ?? (flight.airborne ? 0 : 1);
      for (const { leg, retractSign } of gearGroups) {
        leg.rotation.x = retractSign * (1 - gearDeploy) * 1.48;
        leg.scale.setScalar(0.35 + 0.65 * gearDeploy);
        leg.visible = gearDeploy > 0.04;
      }
    },
  };
}

export function createRideVehicle(mode) {
  if (mode === "plane") return createAirplane();
  if (mode === "bike" || mode === "ebike") return createBicycle(mode === "ebike");
  const parts = vehicleParts(mode);
  const wheels = standingVehicles[mode](parts);
  return {
    group: parts.group,
    roll(distance) {
      for (const wheel of wheels) wheel.rotation.x = -distance / wheel.position.y;
      return 0;
    },
  };
}

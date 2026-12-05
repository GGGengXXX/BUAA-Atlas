import * as T from "./vendor/three.module.min.js";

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

export function createRideVehicle(mode) {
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

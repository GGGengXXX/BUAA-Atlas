import * as T from "three";
import { bicycleCrank, createRideVehicle, standingDecks } from "./ride-vehicles.js";
import { transports } from "./transports.js";

// Each cell is one pixel in the front, side and back views of the student.
const pixel = 0.0415;
const hipHeight = 13 * pixel;
const thighLength = 5 * pixel;
const shinLength = 6 * pixel;
const ankleHeight = 2 * pixel;
const legLength = thighLength + shinLength;
const toe = -4 * pixel;
const heel = 3 * pixel;
const { clamp, lerp, smoothstep } = T.MathUtils;
const ridePostures = {
  bike: { hips: 0.752, lean: -0.26, arm: 1.16, hand: 0.26, spread: 0.04, shadow: 2.7 },
  ebike: { hips: 0.792, lean: -0.13, arm: 1.15, hand: 0.28, spread: 0.04, shadow: 2.7 },
  balance: { hips: 0.66, lean: -0.055, arm: 0.16, hand: 0.08, spread: 0.24,
    feet: [0.04, 0.027], shadow: 1.3 },
  scooter: { hips: 0.625, lean: -0.11, arm: 1.22, hand: 0.14, spread: 0.04,
    feet: [-0.19, 0.156], kickEvery: 3.6, shadow: 2.2 },
  skateboard: { hips: 0.54, lean: -0.12, arm: 0.24, hand: 0.13, spread: 0.53,
    feet: [-0.175, 0.195], kickEvery: 3.0, yaw: -0.82, shadow: 1.85 },
  plane: { hips: 0.56, lean: -0.05, arm: 0.96, hand: 0.28, spread: -0.06,
    seatZ: -0.26, shadow: 5.4, shadowX: 5.8 },
};

function kickPose(distance, every, weight) {
  const phase = (distance / every) % 1;
  const out = smoothstep(phase, 0.43, 0.63) * (1 - smoothstep(phase, 0.84, 1));
  const push = smoothstep(phase, 0.61, 0.84);
  return { amount: out * smoothstep(weight, 0.05, 0.85), push };
}
const palette = {
  H: "#42313b",
  h: "#60434a",
  S: "#ffd0ae",
  s: "#efae91",
  P: "#ef998e",
  I: "#332e3b",
  i: "#69434a",
  W: "#fff6d7",
  C: "#ecdcb9",
  A: "#d9994e",
  a: "#a9673c",
  Y: "#edb664",
  L: "#774936",
  G: "#215260",
  g: "#417d8b",
  B: "#96c6c3",
  T: "#3c8586",
  t: "#2b656d",
  J: "#559799",
  R: "#dd6749",
  r: "#b7503b",
  D: "#344653",
  d: "#485b65",
};
const tints = Object.fromEntries(
  Object.entries(palette).map(([key, hex]) => [key, new T.Color(hex)]),
);

function joint(parent, x = 0, y = 0, z = 0) {
  const node = new T.Group();
  node.position.set(x * pixel, y * pixel, z * pixel);
  parent.add(node);
  return node;
}

function stepFoot(target, phase, stride, weight, run) {
  const stance = lerp(0.54, 0.28, run);
  const heelStrike = 0.18 * weight;
  const toeOff = -lerp(0.46, 0.63, run) * weight;
  let z = stride * (phase - stance / 2);
  let lift = 0;
  let pitch;
  if (phase < stance) {
    const contact = phase / stance;
    pitch = heelStrike * (1 - smoothstep(contact, 0, 0.22)) +
      toeOff * smoothstep(contact, 0.57, 1);
  } else {
    const swing = (phase - stance) / (1 - stance);
    // The swing starts and ends at the stance velocity in world space.
    z -= stride * smoothstep(swing, 0, 1);
    lift = Math.sin(Math.PI * swing) ** 2 * lerp(0.072, 0.155, run) * weight;
    pitch = lerp(toeOff, heelStrike, smoothstep(swing, 0, 0.88));
  }
  // Rotate around the contacting edge of the sole so the shoe never sinks
  // through flat pavement at heel strike or while pushing through the toes.
  const edge = pitch > 0 ? heel : toe;
  const c = Math.cos(pitch), s = Math.sin(pitch);
  target.z = z;
  target.ankleZ = z + edge * (1 - c) + ankleHeight * s;
  target.ankleY = lift + ankleHeight * c + edge * s;
  target.pitch = pitch;
}

function bendLeg({ leg, shin, foot, target }, hips) {
  const drop = hips - target.ankleY;
  const reach = Math.hypot(drop, target.ankleZ);
  const fromHip = Math.acos(clamp(
    (thighLength ** 2 + reach ** 2 - shinLength ** 2) / (2 * thighLength * reach),
    -1, 1,
  ));
  const atKnee = Math.acos(clamp(
    (thighLength ** 2 + shinLength ** 2 - reach ** 2) / (2 * thighLength * shinLength),
    -1, 1,
  ));
  leg.rotation.x = Math.atan2(-target.ankleZ, drop) + fromHip;
  shin.rotation.x = atKnee - Math.PI;
  foot.rotation.x = target.pitch - leg.rotation.x - shin.rotation.x;
}

// Merge adjacent blocks, including overpainted facial features, into a single
// geometry per moving part with no internal faces.
function voxelPart(cube, colorsByCode = tints, cellSize = pixel) {
  const cells = new Map();
  const key = (x, y, z) => [x, y, z].join(",");
  function box(color, x, y, z, w, h, d) {
    for (let i = x; i < x + w; i++)
      for (let j = y; j < y + h; j++)
        for (let k = z; k < z + d; k++)
          cells.set(key(i, j, k), { x: i, y: j, z: k, color });
  }
  function stamp(rows, x, top, z) {
    rows.forEach((row, j) =>
      [...row].forEach((color, i) => {
        if (color !== ".") box(color, x + i, top - j, z, 1, 1, 1);
      }),
    );
  }
  function finish() {
    const positions = [],
      normals = [],
      colors = [],
      indices = [];
    const vertex = cube.attributes.position,
      normal = cube.attributes.normal;
    for (const { x, y, z, color } of cells.values()) {
      const tint = colorsByCode[color];
      for (let f = 0; f < 6; f++) {
        const v = f * 4,
          nx = normal.getX(v),
          ny = normal.getY(v),
          nz = normal.getZ(v);
        if (cells.has(key(x + nx, y + ny, z + nz))) continue;
        const offset = positions.length / 3;
        for (let n = v; n < v + 4; n++) {
          positions.push(
            (x + 0.5 + vertex.getX(n)) * cellSize,
            (y + 0.5 + vertex.getY(n)) * cellSize,
            (z + 0.5 + vertex.getZ(n)) * cellSize,
          );
          normals.push(nx, ny, nz);
          colors.push(tint.r, tint.g, tint.b);
        }
        for (let n = f * 6; n < f * 6 + 6; n++)
          indices.push(offset + cube.index.getX(n) - v);
      }
    }
    const geometry = new T.BufferGeometry();
    for (const [name, data] of [
      ["position", positions],
      ["normal", normals],
      ["color", colors],
    ])
      geometry.setAttribute(name, new T.Float32BufferAttribute(data, 3));
    geometry.setIndex(indices);
    return geometry;
  }
  return { box, stamp, finish };
}

export { voxelPart, stepFoot, bendLeg, pixel as studentPixel };

// 运球和出手动作复用步行人物的关节。
function poseBasketball(pose, group, body, coat, arms, legs) {
  const [guide, hand] = arms;
  if (pose.action === "dribble") {
    hand.arm.rotation.x = 0.52 + 0.34 * pose.bounce;
    hand.arm.rotation.z = 0.34;
    hand.hand.rotation.x = 0.30 + 0.38 * pose.bounce;
    return;
  }
  const layup = pose.kind === "layup";
  const releasing = pose.action === "release";
  const weight = releasing ? 1 - smoothstep(pose.t, 0.58, 1) : pose.mix;
  const swing = releasing ? smoothstep(pose.t, 0, 0.21) : 0;
  const jump = releasing ? Math.sin(Math.PI * Math.min(1, pose.t / 0.88)) : 0;
  // 沿较短的方向转向篮筐，出手动作结束后恢复步行朝向。
  const turn = pose.yaw - group.rotation.y;
  group.rotation.y += Math.atan2(Math.sin(turn), Math.cos(turn)) * weight;
  body.position.y += weight * (jump * (layup ? 0.35 : 0.29) - 0.037 * (1 - swing));
  coat.rotation.x += weight * (layup ? -0.13 : -0.055);
  if (layup) legs[1].leg.rotation.x += 0.75 * jump * weight;
  hand.arm.rotation.x = lerp(hand.arm.rotation.x, layup ? 0.98 + swing * 1.86 : 1.54 + swing * 1.12, weight);
  hand.arm.rotation.z = lerp(hand.arm.rotation.z, layup ? 0.07 : -0.40, weight);
  hand.hand.rotation.x = lerp(hand.hand.rotation.x, (layup ? 1.03 : 1.27) - 0.92 * swing, weight);
  guide.arm.rotation.x = lerp(guide.arm.rotation.x, layup ? -0.24 : 1.52 + 0.38 * swing, weight);
  guide.arm.rotation.z = lerp(guide.arm.rotation.z, layup ? -0.27 : 0.55, weight);
  guide.hand.rotation.x = lerp(guide.hand.rotation.x, layup ? 0.48 : 0.92 - 0.38 * swing, weight);
}

export function createStudent() {
  const group = new T.Group(),
    rider = joint(group),
    body = joint(rider),
    coat = joint(body, 0, 12),
    head = joint(coat, 0, 14),
    eyes = joint(head, 0, 2, -6),
    bag = joint(coat, 0, 5, 3),
    scarf = joint(coat, -4, 10, 3);
  const studentStencilBit = 1;
  const studentStencil = {
    stencilWrite: true,
    stencilWriteMask: studentStencilBit,
    stencilFuncMask: studentStencilBit,
  };
  const material = new T.MeshLambertMaterial({
    vertexColors: true,
    ...studentStencil,
    stencilRef: studentStencilBit,
    stencilZPass: T.ReplaceStencilOp,
  });
  const silhouetteMaterial = new T.MeshBasicMaterial({
    color: "#ffdaa0",
    transparent: true,
    opacity: 0.82,
    depthWrite: false,
    depthFunc: T.GreaterDepth,
    ...studentStencil,
    stencilFunc: T.EqualStencilFunc,
    stencilRef: 0,
    stencilZPass: T.InvertStencilOp,
  });
  silhouetteMaterial.onBeforeCompile = (shader) => {
    // Ignore shallow intersections such as a shoe touching a tread. Bias the
    // depth test toward the camera while keeping the silhouette in the same place.
    shader.vertexShader = shader.vertexShader.replace(
      "#include <project_vertex>",
      `#include <project_vertex>
      vec4 nearer = projectionMatrix * (mvPosition + vec4(0.0, 0.0, 0.12, 0.0));
      gl_Position.z = (nearer.z / nearer.w) * gl_Position.w;`,
    );
  };
  const cube = new T.BoxGeometry();
  function shape(parent, draw) {
    const part = voxelPart(cube);
    draw(part.box, part.stamp);
    const geometry = part.finish();
    const mesh = new T.Mesh(geometry, material);
    const silhouette = new T.Mesh(geometry, silhouetteMaterial);
    // Mark visible pixels after the opaque campus has filled the depth buffer.
    // The transparent pass paints only unmarked pixels behind that depth and marks
    // each one as it goes, so overlapping limbs blend exactly once.
    mesh.renderOrder = silhouette.renderOrder = 1;
    parent.add(mesh, silhouette);
  }

  // Stepped jaw, cropped hair at the nape and a few uneven locks under the cap.
  shape(head, (box, stamp) => {
    box("S", -6, -3, -5, 12, 1, 10);
    box("S", -7, -2, -6, 14, 10, 12);
    box("H", -7, 0, 4, 14, 7, 3);
    box("H", -7, -1, 4, 14, 1, 2);
    box("H", -6, -2, 4, 12, 1, 2);
    for (const x of [-7, 5]) box("H", x, 2, -5, 2, 6, 11);
    stamp(
      [
        "HHHHHHHHHHHHHH",
        "HHHHHhhHHHHHHH",
        "HHHH..hHHH..HH",
        "HH.....HH....H",
        "H............H",
      ],
      -7,
      8,
      -6,
    );
    stamp(["PP........PP", ".....i......", "......ii...."], -6, 0, -6);
    // Flight cap with a stitched crown, ear flaps and two inset square lenses.
    box("a", -8, 7, -6, 16, 2, 13);
    box("A", -8, 9, -6, 16, 2, 13);
    box("A", -7, 11, -5, 14, 2, 11);
    box("Y", -5, 13, -4, 10, 1, 9);
    for (const x of [-4, 3]) box("Y", x, 12, -5, 1, 1, 10);
    box("L", -8, 8, -6, 16, 1, 13);
    for (const x of [-8, 7]) {
      box("a", x, 3, -3, 1, 6, 7);
      box("A", x, 1, -2, 1, 6, 4);
      box("Y", x, 4, -1, 1, 2, 2);
    }
    stamp(
      [
        ".LLL....LLL.",
        "LYYYL..LYYYL",
        "LYBgYLLYBgYL",
        "LYggY..YggYL",
        ".LLL....LLL.",
      ],
      -6,
      12,
      -7,
    );
    stamp(
      ["..a......a..", "..a......a..", "LLLLLLLLLLLL", "aaLLaaaaLLaa"],
      -6,
      11,
      6,
    );
    stamp(["...h...hh..", "..hh..hh...", "..........h"], -5, 5, 6);
  });
  // Thin pixel layer blinks around the eye line without changing the face outline.
  eyes.scale.z = 0.12;
  shape(eyes, (_box, stamp) => {
    stamp(["IW....IW", "II....II", "iI....iI"], -4, 1, -1);
  });
  shape(coat, (box, stamp) => {
    box("t", -5, 0, -3, 10, 2, 6);
    box("T", -5, 2, -3, 10, 8, 6);
    stamp(
      [
        "Lt..CC..tL",
        "Lt...C..tL",
        "L....C...L",
        "L....C.JJL",
        "L....C..JL",
        ".....C....",
        ".tt..C.tt.",
        ".....C....",
      ],
      -5,
      9,
      -3,
    );
    box("r", -4, 10, -3, 8, 2, 6);
    box("R", -4, 11, -3, 8, 1, 6);
    box("R", 2, 7, -4, 2, 4, 1);
    box("r", 3, 6, -4, 1, 1, 1);
  });
  shape(scarf, (box) => {
    box("r", -1, -4, 0, 2, 5, 1);
    box("R", -2, -3, 1, 2, 4, 1);
  });
  // Ochre book bag with a little paper-plane patch in the back view.
  shape(bag, (box, stamp) => {
    box("L", -4, -4, 0, 8, 8, 3);
    box("a", -4, -3, 3, 8, 6, 1);
    box("A", -4, 0, 3, 8, 4, 1);
    stamp([".....WW.", "...WWWC.", ".WWWWC..", "...WC..."], -4, 3, 3);
    box("L", -1, -3, 3, 2, 3, 1);
    box("Y", -1, -2, 3, 2, 1, 1);
  });
  const arms = [],
    legs = [];
  for (const side of [-1, 1]) {
    const arm = joint(coat, side * 6.5 - 0.5, 9, 0),
      hand = joint(arm, 0, -4, 0);
    shape(arm, (box) => {
      box("C", -1, -4, -2, 3, 5, 4);
      box("W", -1, -3, -2, 3, 4, 3);
      box("J", -1, 0, -2, 3, 1, 4);
    });
    shape(hand, (box) => {
      box("W", -1, -2, -2, 3, 3, 4);
      box("t", -1, -3, -2, 3, 1, 4);
      box("S", -1, -5, -2, 3, 2, 3);
    });
    arms.push({ arm, hand });
    const leg = joint(body, side * 2.5, hipHeight / pixel),
      shin = joint(leg, 0, -thighLength / pixel),
      foot = joint(shin, 0, -shinLength / pixel);
    foot.name = side < 0 ? "left-shoe" : "right-shoe";
    shape(leg, (box) => {
      box("D", -2, -5, -2, 4, 6, 5);
      box("d", side === 1 ? 1 : -2, -3, -1, 1, 3, 3);
    });
    shape(shin, (box) => {
      box("D", -2, -5, -2, 4, 6, 5);
      box("d", -2, -5, -2, 4, 1, 5);
      box("D", -1, -6, -1, 3, 1, 3);
    });
    shape(foot, (box) => {
      box("W", -2, -1, -4, 4, 2, 7);
      box("C", -2, -2, -4, 4, 1, 7);
      box("R", -2, -1, 2, 4, 1, 1);
    });
    legs.push({ leg, shin, foot, target: {} });
  }
  cube.dispose();
  // The campus shadow atlas is static; keep a soft contact shadow attached to the feet.
  const shade = document.createElement("canvas");
  shade.width = shade.height = 48;
  const ctx = shade.getContext("2d"),
    gradient = ctx.createRadialGradient(24, 24, 0, 24, 24, 24);
  gradient.addColorStop(0, "rgba(46,43,40,.40)");
  gradient.addColorStop(0.62, "rgba(46,43,40,.18)");
  gradient.addColorStop(1, "rgba(46,43,40,0)");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 48, 48);
  const shadow = new T.Mesh(
    new T.PlaneGeometry(0.9, 0.66),
    new T.MeshBasicMaterial({
      map: new T.CanvasTexture(shade),
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.035;
  group.add(shadow);
  const vehicles = new Map();
  for (const mode of transports.keys()) {
    if (mode === "walk") continue;
    const vehicle = createRideVehicle(mode);
    rider.add(vehicle.group);
    vehicles.set(mode, vehicle);
  }
  function restPose(rest, floor) {
    const sleep = rest.kind === "sleep";
    group.position.set(rest.point[0], floor + (sleep ? rest.height + 0.18 : 0), rest.point[1]);
    group.rotation.y = rest.yaw;
    rider.position.set(0, 0, 0);
    rider.rotation.set(sleep ? Math.PI / 2 : 0, 0, 0);
    body.visible = true;
    shadow.material.opacity = 1;
    shadow.scale.set(1, 1, 1);
    for (const { group } of vehicles.values()) group.visible = false;

    const hips = rest.height + 0.024;
    body.position.set(0, sleep ? 0 : hips - hipHeight, 0);
    for (const [i, joints] of legs.entries()) {
      const { leg, shin, foot, target } = joints;
      leg.position.x = (i ? 1 : -1) * 2.5 * pixel;
      foot.rotation.y = 0;
      if (sleep) {
        leg.rotation.x = 0.07;
        shin.rotation.x = -0.10;
        foot.rotation.x = 0.18;
      } else {
        target.ankleY = ankleHeight;
        target.ankleZ = -0.18;
        target.pitch = 0;
        bendLeg(joints, hips);
      }
    }
    coat.rotation.set(sleep ? 0 : -0.07, 0, 0);
    head.rotation.set(sleep ? -0.06 : 0.05, 0, 0);
    head.position.z = sleep ? -0.11 : 0;
    eyes.scale.y = sleep ? 0.13 : 1;
    scarf.rotation.x = sleep ? -0.26 : -0.14;
    for (const [i, { arm, hand }] of arms.entries()) {
      arm.rotation.set(sleep ? -0.11 : 0.80, 0, i ? 0.15 : -0.15);
      hand.rotation.x = sleep ? 0.06 : 0.38;
    }
  }
  return {
    group,
    pose(state, floor, floorAt) {
      const rest = state.rest;
      if (rest) {
        bag.visible = shadow.visible = silhouetteMaterial.visible = false;
        restPose(rest, floor);
        return;
      }
      head.position.z = 0;
      const { x, z, avatarYaw, phase, motion, stride, clock,
        jumpHeight = 0, jumpProgress = null, landing = 0,
        rideMode, rideBlend = 0, rideDistance = 0, rideLean = 0,
        flight = null, cockpitView = false, tdPose = null } = state;
      const posture = ridePostures[rideMode];
      const mounted = posture ? smoothstep(rideBlend, 0, 1) : 0;
      const inPlane = rideMode === "plane" && mounted > 0.5;
      const activeFlight = rideMode === "plane" ? flight : null;
      const flightHeight = activeFlight ? Math.max(0, activeFlight.altitude - floor) : 0;
      bag.visible = !inPlane;
      shadow.visible = true;
      silhouetteMaterial.visible = !inPlane;
      body.visible = !(cockpitView && inPlane);
      group.position.set(x, floor, z);
      group.rotation.y = avatarYaw;
      rider.position.set(0, flightHeight, 0);
      rider.rotation.order = "XYZ";
      const vehicle = vehicles.get(rideMode);
      for (const candidate of vehicles.values())
        candidate.group.visible = mounted > 0 && candidate === vehicle;
      const bank = rideLean * mounted;
      let crankAngle = 0;
      if (mounted) {
        vehicle.group.scale.setScalar(lerp(0.88, 1, mounted));
        vehicle.group.position.x = 0.16 * (1 - mounted);
        // The side-by-side wheels stay level while the rider shifts weight.
        if (rideMode === "balance") vehicle.group.rotation.z = -bank;
        crankAngle = vehicle.roll(rideDistance);
        vehicle.animate?.(activeFlight);
      }
      // Combine group.rotation.y (yaw) with rider XYZ (pitch, 0, roll) -> YXZ intrinsic flight attitude.
      rider.rotation.x = activeFlight ? activeFlight.pitch * mounted : 0;
      rider.rotation.z = activeFlight ? activeFlight.roll * mounted : bank;
      const altScale = 1 + Math.min(flightHeight, 40) * 0.015;
      shadow.scale.set(
        lerp(1, posture?.shadowX ?? 1, mounted) * altScale,
        lerp(1, posture?.shadow ?? 1, mounted) * altScale,
        1,
      );
      shadow.material.opacity = flightHeight > 0 ? clamp(1 - flightHeight / 55, 0.16, 1) : 1;
      const cycle = phase * Math.PI * 2,
        weight = Math.min(1, motion),
        run = Math.max(0, motion - 1),
        twist = Math.cos(cycle) * weight,
        sway = Math.sin(cycle) * weight;
      const air = jumpProgress !== null;
      const jumpBlend = air ? smoothstep(jumpProgress, 0, 0.17) : smoothstep(landing, 0, 1);
      const tuck = air ? Math.sin(Math.PI * jumpProgress) : 0;
      const impact = Math.sin(Math.PI * landing);
      const vault = tdPose?.motion === "vault" ? Math.sin(Math.PI * tdPose.progress) : 0;
      const hop = tdPose?.motion === "step" ? Math.sin(Math.PI * tdPose.progress) : 0;
      const climb = tdPose?.motion === "climb";
      const support = tdPose?.motion === "support";
      const reach = tdPose ? Math.sin(tdPose.rhythm * Math.PI * 2) : 0;
      const lead = phase < 0.5 ? -1 : 1;
      const yawCos = Math.cos(avatarYaw), yawSin = Math.sin(avatarYaw);
      let hips = hipHeight + weight * (-0.038 - 0.027 * Math.cos(cycle * 2) + 0.042 * run);
      hips = lerp(hips, hipHeight - 0.022 * tuck, jumpBlend) - 0.075 * impact;
      if (mounted) hips = lerp(hips, posture.hips, mounted);
      hips -= vault * 0.11 + hop * 0.064 + (climb ? 0.055 : 0);
      const kick = posture?.kickEvery ? kickPose(rideDistance, posture.kickEvery, weight) : null;
      const swivel = (posture?.yaw ?? 0) * mounted;
      for (let i = 0; i < legs.length; i++) {
        const { leg, target } = legs[i];
        stepFoot(target, (phase + i * 0.5) % 1, stride, weight, run);
        if (jumpBlend) {
          const side = i ? lead : -lead;
          target.ankleZ = lerp(target.ankleZ, side * tuck * (0.043 + 0.11 * weight), jumpBlend);
          target.ankleY = lerp(target.ankleY, ankleHeight + tuck * (0.095 + 0.032 * side), jumpBlend);
          target.pitch = lerp(target.pitch, -tuck * 0.14, jumpBlend);
        }
        const side = i ? 1 : -1;
        leg.position.x = side * 2.5 * pixel;
        if (vault || hop || climb || support) {
          target.ankleY = ankleHeight + 0.12 * vault + 0.095 * hop +
            (climb ? Math.max(0, side * reach) * 0.16 : 0);
          target.ankleZ = side * (0.13 * vault + 0.095 * hop) -
            (climb ? 0.065 + Math.max(0, side * reach) * 0.12 : 0) + (support ? 0.085 : 0);
          target.pitch = -0.2 * vault;
        }
        if (!tdPose && mounted < 1 && !air && (weight || landing) && floorAt) {
          const footX = x + leg.position.x * yawCos + target.z * yawSin;
          const footZ = z - leg.position.x * yawSin + target.z * yawCos;
          const rise = floorAt(footX, footZ, floor) - floor;
          // Follow nearby treads without reaching for another storey or a drop.
          if (Math.abs(rise) <= 0.22) target.ankleY += rise * Math.max(weight, landing);
        }
        if (mounted) {
          let y, z;
          if (posture.feet) {
            y = standingDecks[rideMode];
            z = posture.feet[i];
            if (i && kick) {
              const plant = smoothstep(kick.push, 0, 0.2) * (1 - smoothstep(kick.push, 0.8, 1));
              y = lerp(y, 0.035 * (1 - plant), kick.amount);
              z = lerp(z, lerp(-0.045, 0.31, kick.push), kick.amount);
              leg.position.x += 0.13 * kick.amount * mounted;
            }
          } else if (rideMode === "plane") {
            y = 0.50;
            z = -0.34;
          } else {
            const pedal = (i ? 1 : -1) * bicycleCrank.radius;
            y = rideMode === "ebike" ? 0.481 : bicycleCrank.y + pedal * Math.cos(crankAngle) + 0.012;
            z = rideMode === "ebike" ? -0.212 : bicycleCrank.z + pedal * Math.sin(crankAngle);
          }
          target.ankleY = lerp(target.ankleY, y + ankleHeight, mounted);
          target.ankleZ = lerp(target.ankleZ, z, mounted);
          target.pitch *= 1 - mounted;
        }
        const footYaw = rideMode === "skateboard" ? 0.83 - (i ? kick.amount * 0.83 : 0) : 0;
        legs[i].foot.rotation.y = footYaw * mounted;
        const availableRise = Math.sqrt(Math.max(0, legLength ** 2 - target.ankleZ ** 2));
        hips = Math.min(hips, target.ankleY + availableRise);
      }
      body.position.set(0, hips - hipHeight + jumpHeight, (posture?.seatZ ?? 0) * mounted);
      for (const leg of legs) bendLeg(leg, hips);

      const forwardLean = -0.045 * weight - 0.13 * run - 0.12 * tuck - 0.21 * impact;
      const pushing = (kick?.amount ?? 0) * mounted;
      coat.rotation.x = lerp(forwardLean, posture?.lean ?? 0, mounted) - pushing * 0.10;
      coat.rotation.x -= 0.37 * vault + (climb ? 0.16 : support ? 0.12 : 0);
      coat.rotation.y = twist * (0.075 + 0.035 * run) * (1 - jumpBlend) * (1 - mounted) + swivel;
      coat.rotation.z = sway * (0.037 - 0.015 * run) * (1 - jumpBlend) * (1 - mounted) + pushing * 0.08;
      coat.rotation.z += 0.15 * vault + 0.11 * hop * (tdPose?.side ?? 0) + (support ? 0.045 * reach : 0);
      head.rotation.z = -coat.rotation.z * 0.8 - 0.026;
      head.rotation.x = -coat.rotation.x * 0.75;
      head.rotation.y = -coat.rotation.y * 0.78;
      bag.rotation.x = 0.045 * Math.sin(cycle * 2 - 0.55) * weight * (1 - mounted);
      const scarfSway = Math.sin(cycle - 0.8) * 0.07 * weight * (1 - mounted);
      const propWind = activeFlight?.airborne
        ? 0.62 + Math.sin(clock * 22) * 0.16
        : activeFlight
          ? 0.14 + Math.sin(clock * 11) * 0.04
          : 0;
      scarf.rotation.x = -0.17 - 0.10 * weight - 0.15 * run + scarfSway - propWind * mounted;
      const blink = clock % 4.5;
      eyes.scale.y =
        blink > 3.8 && blink < 3.99
          ? Math.max(0.12, Math.abs(blink - 3.895) / 0.095)
          : 1;
      for (let i = 0; i < arms.length; i++) {
        const { arm, hand } = arms[i];
        const swing = twist * (i ? 1 : -1);
        const walkingSwing = swing * (0.24 + 0.30 * run) - 0.08 * weight;
        const armSwing = walkingSwing * (1 - jumpBlend) + tuck * (0.66 + 0.34 * swing) + 0.26 * impact;
        const balanceSwing = rideMode === "skateboard" ? pushing * (i ? 0.21 : -0.18) : 0;
        arm.rotation.x = lerp(armSwing, posture?.arm ?? 0, mounted) + balanceSwing;
        arm.rotation.z = (i ? 1 : -1) * lerp(0.08 + weight * 0.027 + 0.19 * tuck, posture?.spread ?? 0, mounted);
        const handSwing = 0.11 + 0.06 * weight + 0.59 * run + 0.10 * swing + 0.35 * tuck;
        hand.rotation.x = lerp(handSwing, posture?.hand ?? 0, mounted);
        if (climb || support) {
          arm.rotation.x = (climb ? 2.1 : 1.1) + (i ? 1 : -1) * reach * (climb ? 0.42 : 0.16);
          arm.rotation.z = (i ? 1 : -1) * (climb ? 0.19 : 0.28);
          hand.rotation.x = climb ? 0.18 : 0.32;
        } else {
          arm.rotation.x += (i ? 0.76 : 1.44) * vault + 0.27 * hop;
          arm.rotation.z += (i ? 1 : -1) * (0.33 * vault + 0.56 * hop);
        }
      }
      if (!mounted && state.basketballPose)
        poseBasketball(state.basketballPose, group, body, coat, arms, legs);
    },
  };
}

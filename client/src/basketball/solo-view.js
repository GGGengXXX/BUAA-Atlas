import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { BALL_RACK, RACK_SIZE } from "./ball-rack.ts";

const radius = 0.12;
const clamp = T.MathUtils.clamp;
const lerp = T.MathUtils.lerp;

function basketballTexture() {
  const width = 192, height = 96, data = new Uint8Array(width * height * 4);
  for (let row = 0; row < height; row++) {
    const theta = Math.PI * (row + 0.5) / height;
    for (let col = 0; col < width; col++) {
      const phi = 2 * Math.PI * (col + 0.5) / width;
      const x = Math.sin(theta) * Math.cos(phi), y = Math.cos(theta), z = Math.sin(theta) * Math.sin(phi);
      const seams = Math.min(Math.abs(x), Math.abs(y), Math.abs(Math.abs(z) - 0.67 * (1 - x * x)));
      const skin = clamp((seams - 0.016) * 42, 0, 1);
      const grain = ((row * 71 + col * 37 + row * col * 17) % 13) - 6;
      const i = 4 * (row * width + col);
      data.set([51 + (185 + grain) * skin, 32 + (88 + grain) * skin,
        20 + (26 + grain) * skin, 255], i);
    }
  }
  const texture = new T.DataTexture(data, width, height);
  texture.colorSpace = T.SRGBColorSpace;
  texture.magFilter = T.LinearFilter;
  texture.minFilter = T.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

// The sloping wire floor supports two rows at different heights. All the bars,
// wheels, casters, trays and the steel handle are baked into one static mesh.
function cartFrame() {
  const parts = [], box = new T.BoxGeometry(), pipe = new T.CylinderGeometry(1, 1, 1, 8);
  const matrix = new T.Matrix4(), axis = new T.Vector3(0, 1, 0), quat = new T.Quaternion();
  const frame = "#31665e", rail = "#4a8577", zinc = "#a9b9b1", tyre = "#394343";
  function part(source, position, rotation, scale, color) {
    const geo = source.clone().applyMatrix4(matrix.compose(position, rotation, scale));
    const tint = new T.Color(color), rgb = new Float32Array(3 * geo.attributes.position.count);
    for (let i = 0; i < rgb.length; i += 3) tint.toArray(rgb, i);
    geo.setAttribute("color", new T.BufferAttribute(rgb, 3));
    parts.push(geo);
  }
  function block(x, y, z, w, h, d, color) {
    part(box, new T.Vector3(x, y, z), quat.identity(), new T.Vector3(w, h, d), color);
  }
  function bar(a, b, r, color) {
    const start = new T.Vector3(...a), end = new T.Vector3(...b), dir = end.clone().sub(start);
    const len = dir.length();
    part(pipe, start.lerp(end, 0.5), quat.setFromUnitVectors(axis, dir.normalize()), new T.Vector3(r, len, r), color);
  }
  const w = RACK_SIZE.width / 2 - 0.02, d = RACK_SIZE.depth / 2 - 0.02;
  const base = 0.265, lip = 0.56, back = 0.78;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const x = sx * (w - 0.08), z = sz * (d - 0.045);
    block(x, 0.19, z, 0.065, 0.15, 0.054, zinc);
    bar([x - 0.025, 0.095, z], [x + 0.025, 0.095, z], 0.079, tyre);
    bar([x - 0.031, 0.095, z], [x + 0.031, 0.095, z], 0.032, zinc);
  }
  for (const z of [-d, d]) {
    const top = z < 0 ? lip : back;
    for (const y of [base, top]) bar([-w, y, z], [w, y, z], 0.02, frame);
    for (let x = -w + 0.09; x < w - 0.04; x += 0.087)
      bar([x, base, z], [x, top, z], 0.006, rail);
    bar([-w, (base + top) / 2, z], [w, (base + top) / 2, z], 0.007, rail);
  }
  for (const x of [-w, w]) {
    bar([x, base, -d], [x, lip, -d], 0.022, frame);
    bar([x, base, d], [x, back, d], 0.022, frame);
    bar([x, base, -d], [x, base, d], 0.02, frame);
    bar([x, lip, -d], [x, back, d], 0.02, frame);
    for (let z = -d + 0.08; z < d; z += 0.08)
      bar([x, base, z], [x, lerp(lip, back, (z + d) / (2 * d)), z], 0.006, rail);
  }
  // A wire shelf and raised cradle keep the back balls visible above the front.
  for (const [z, y] of [[-0.24, 0.30], [-0.08, 0.30], [0.045, 0.48], [0.215, 0.48]])
    bar([-w, y, z], [w, y, z], 0.013, zinc);
  for (let x = -w; x <= w + 0.01; x += 0.18)
    bar([x, base, -d], [x, base, d], 0.008, rail);
  for (const z of [-0.20, 0.20])
    bar([w, 0.57, z], [0.875, 0.848, z], 0.019, zinc);
  bar([0.875, 0.848, -0.2], [0.875, 0.848, 0.2], 0.022, frame);
  block(0, 0.455, -d - 0.013, 0.54, 0.153, 0.015, frame);
  const geo = mergeGeometries(parts);
  for (const part of parts) part.dispose();
  box.dispose(); pipe.dispose();
  const mesh = new T.Mesh(geo, new T.MeshLambertMaterial({ vertexColors: true }));
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.name = "北门借球车 · 网架与脚轮";
  return mesh;
}

function cartLabel() {
  const canvas = document.createElement("canvas");
  canvas.width = 256; canvas.height = 64;
  const g = canvas.getContext("2d");
  g.fillStyle = "#36665b"; g.fillRect(0, 0, 256, 64);
  g.strokeStyle = "#b0c6ab"; g.lineWidth = 2; g.strokeRect(4, 4, 248, 56);
  g.font = "bold 36px sans-serif"; g.fillStyle = "#fff4d7";
  g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("篮球借还", 128, 34);
  const map = new T.CanvasTexture(canvas); map.colorSpace = T.SRGBColorSpace;
  const mesh = new T.Mesh(new T.PlaneGeometry(0.53, 0.143), new T.MeshLambertMaterial({ map }));
  mesh.position.set(0, 0.455, -RACK_SIZE.depth / 2 - 0.003);
  mesh.rotation.y = Math.PI;
  return mesh;
}

function ballShadow() {
  const size = 24, data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const r = Math.hypot((x + 0.5) * 2 / size - 1, (y + 0.5) * 2 / size - 1);
    const a = Math.max(0, 1 - r * r);
    data.set([37, 40, 36, 140 * a * a], 4 * (y * size + x));
  }
  const map = new T.DataTexture(data, size, size);
  map.magFilter = T.LinearFilter; map.needsUpdate = true;
  const mesh = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({
    map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2,
  }));
  mesh.rotation.x = -Math.PI / 2;
  return mesh;
}

function makePieces(scene) {
  const rack = new T.Group();
  rack.name = "北门篮球借还箱";
  rack.position.set(BALL_RACK.x, 0, BALL_RACK.z);
  rack.add(cartFrame());
  if (typeof document !== "undefined") rack.add(cartLabel());
  const geometry = new T.SphereGeometry(radius, 16, 10);
  const material = new T.MeshLambertMaterial({ map: basketballTexture() });
  // Leave a gap in the raised row directly above the sign when a ball is taken.
  const slots = [
    [-.51, -.16], [-.17, -.16], [.17, -.16], [.51, -.16],
    [-.53, .13], [-.18, .13], [.53, .13], [.18, .13],
  ];
  const stock = new T.InstancedMesh(geometry, material, slots.length);
  stock.name = "箱中的篮球";
  const pose = new T.Object3D();
  slots.forEach(([x,z], i) => {
    pose.position.set(x, z < 0 ? 0.397 : 0.577, z);
    pose.rotation.set(0.42 * (i % 3), 0.73 * i, 0.21 * (i % 4));
    pose.updateMatrix(); stock.setMatrixAt(i, pose.matrix);
  });
  stock.castShadow = true; stock.receiveShadow = true;
  rack.add(stock);
  const ball = new T.Mesh(geometry, material);
  ball.name = "借出的篮球";
  const shadow = ballShadow();
  ball.visible = shadow.visible = false;
  scene.add(rack, ball, shadow);
  return { rack, stock, ball, shadow, capacity: slots.length };
}

function dribblePosition(player, now) {
  const yaw = player.avatarYaw, motion = Math.min(1, player.motion);
  const bounce = Math.abs(Math.sin(now * 0.0047)) ** 0.82;
  const side = 0.39, front = 0.11 + motion * 0.085;
  return {
    x: player.x + side * Math.cos(yaw) - front * Math.sin(yaw),
    y: player.floor + (player.jumpHeight || 0) + 0.19 + 0.47 * bounce,
    z: player.z - side * Math.sin(yaw) - front * Math.cos(yaw), bounce,
  };
}

export function createSoloView(scene) {
  let pieces, lastShot, wasHolding = false;
  const gather = new T.Vector3(), handoff = new T.Vector3();
  function hide() {
    if (pieces) pieces.ball.visible = pieces.shadow.visible = false;
    wasHolding = false;
  }
  function update(game, player, now) {
    const nearRack = Math.hypot(player.x - BALL_RACK.x, player.z - BALL_RACK.z) < 55;
    if (!pieces && (nearRack || game.phase !== "rack")) pieces = makePieces(scene);
    if (!pieces) return;
    const { rack, stock, ball, shadow, capacity } = pieces;
    rack.visible = nearRack;
    stock.count = game.phase === "rack" ? capacity : capacity - 1;
    player.basketballPose = null;
    if (game.phase === "rack") { hide(); return; }

    const carried = game.phase === "held" || game.phase === "charging";
    const airborne = game.phase === "flight";
    ball.visible = shadow.visible = true;
    if (carried) {
      const dribble = dribblePosition(player, now);
      ball.position.set(dribble.x, dribble.y, dribble.z);
      player.basketballPose = { action: "dribble", bounce: dribble.bounce };
      if (game.phase === "charging") {
        const aim = game.preview(player);
        if (aim?.hoop) {
          const yaw = Math.atan2(player.x - aim.hoop.x, player.z - aim.hoop.z);
          const layup = aim.kind === "layup", side = layup ? .29 : .13;
          const front = layup ? .25 : .3;
          gather.set(player.x + side * Math.cos(yaw) - front * Math.sin(yaw),
            player.floor + (player.jumpHeight || 0) + (layup ? .97 : 1.12),
            player.z - side * Math.sin(yaw) - front * Math.cos(yaw));
          const mix = T.MathUtils.smoothstep(now - game.chargeAt, 0, 160);
          ball.position.lerp(gather, mix);
          player.basketballPose = { action: "gather", kind: aim.kind, yaw, mix };
        }
      }
      wasHolding = true;
    } else {
      const point = game.ballPosition(now);
      if (!point) { hide(); return; }
      const shot = game.shot;
      if (airborne && shot && shot !== lastShot) {
        handoff.copy(wasHolding ? ball.position : shot.from);
        lastShot = shot;
      }
      ball.position.set(point.x, point.y, point.z);
      if (airborne && shot) {
        const elapsed = now - shot.at;
        const releaseMix = T.MathUtils.smoothstep(elapsed, 0, 135);
        ball.position.lerp(handoff, 1 - releaseMix);
        const duration = shot.kind === "layup" ? 570 : 490;
        if (elapsed < duration) player.basketballPose = {
          action: "release", kind: shot.kind, t: clamp(elapsed / duration, 0, 1),
          yaw: Math.atan2(shot.from.x - shot.hoop.x, shot.from.z - shot.hoop.z),
        };
      }
      wasHolding = false;
    }
    if (game.phase !== "loose") ball.rotation.set(now * 0.003, now * 0.0017, 0.28);
    const height = Math.max(0, ball.position.y - player.floor);
    const spread = 0.27 + Math.min(height, 4) * 0.09;
    shadow.position.set(ball.position.x, (carried ? player.floor : 0) + 0.105, ball.position.z);
    shadow.scale.setScalar(spread);
    shadow.material.opacity = 0.75 / (1 + height * 0.72);
  }
  function dispose() {
    if (!pieces) return;
    const resources = new Set();
    for (const root of [pieces.rack, pieces.ball, pieces.shadow]) {
      root.removeFromParent();
      root.traverse(mesh => {
        if (!mesh.isMesh) return;
        resources.add(mesh.geometry); resources.add(mesh.material);
        if (mesh.material.map) resources.add(mesh.material.map);
        if (mesh.isInstancedMesh) mesh.dispose();
      });
    }
    for (const resource of resources) resource.dispose();
    pieces = null;
  }
  return { update, hide, dispose };
}

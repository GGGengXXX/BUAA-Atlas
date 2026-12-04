import * as T from "./vendor/three.module.min.js";

// Layout and lighting reference: https://zwb.buaa.edu.cn/info/1368/3986.htm
// Original illustrative star charts, not reproductions of the projector slides.
function chart(index) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 512;
  const g = canvas.getContext("2d");
  g.translate(256, 256);
  const field = g.createRadialGradient(0, 0, 0, 0, 0, 256);
  field.addColorStop(0, "#2867bccc");
  field.addColorStop(0.78, "#1865d5ca");
  field.addColorStop(0.85, "#459cfead");
  field.addColorStop(0.89, "#2169cb33");
  field.addColorStop(1, "#154daa00");
  g.fillStyle = field;
  g.fillRect(-256, -256, 512, 512);
  let seed = index + 17;
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  g.fillStyle = "#c5efff";
  for (let i = 0; i < 220; i++) {
    const a = random() * 2 * Math.PI, r = Math.sqrt(random()) * 207;
    const size = 1 + random() * 2.6;
    g.fillRect(r * Math.cos(a), r * Math.sin(a), size, size);
  }
  g.strokeStyle = "#b1eaff99";
  g.lineWidth = 2;
  for (const r of [196, 211]) {
    g.beginPath();
    g.arc(0, 0, r, 0, 2 * Math.PI);
    g.stroke();
  }
  // Seven bright stars, with a distinct connected silhouette for each slide.
  const points = Array.from({ length: 7 }, (_, i) => [
    (i - 3) * 47, (random() - 0.5) * (i === 0 || i === 6 ? 110 : 186),
  ]);
  g.beginPath();
  for (const [x, y] of points) g.lineTo(x, y);
  g.strokeStyle = "#b9f2ff";
  g.lineWidth = 3;
  g.stroke();
  g.shadowColor = "#89faff";
  g.shadowBlur = 13;
  g.fillStyle = "#ffffff";
  for (const [x, y] of points) {
    g.beginPath();
    g.arc(x, y, 6, 0, 2 * Math.PI);
    g.fill();
    g.fillRect(x - 1, y - 14, 2, 28);
    g.fillRect(x - 14, y - 1, 28, 2);
  }
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 6;
  return map;
}

export function makeStarRoadLights() {
  const group = new T.Group();
  group.name = "星空之路 · 夜景示意";
  const plane = new T.PlaneGeometry();
  const options = { transparent: true, depthWrite: false, blending: T.AdditiveBlending };
  const pose = new T.Object3D();
  // Reuse six charts across the two rows of eighteen projectors.
  for (let k = 0; k < 6; k++) {
    const material = new T.MeshBasicMaterial({ ...options, map: chart(k) });
    const discs = new T.InstancedMesh(plane, material, 6);
    let n = 0;
    for (const side of [-1, 1]) {
      for (let i = k; i < 18; i += 6) {
        pose.position.set(2.6 + i * 5.37, 0.042, side * 9.1);
        pose.rotation.set(-Math.PI / 2, 0, side * Math.PI / 2 + i * 0.33);
        pose.scale.set(5.45, 5.45, 1);
        pose.updateMatrix();
        discs.setMatrixAt(n++, pose.matrix);
      }
    }
    group.add(discs);
  }
  const strip = document.createElement("canvas");
  strip.width = 4;
  strip.height = 256;
  const g = strip.getContext("2d");
  const glow = g.createLinearGradient(0, 0, 0, 256);
  for (const [at, color] of [[0, "#ffa63700"], [0.42, "#ffbf4644"],
    [0.48, "#ffe580aa"], [0.49, "#fffcd8"], [0.51, "#fffcd8"],
    [0.52, "#ffe580aa"], [0.58, "#ffbf4644"], [1, "#ffa63700"]])
    glow.addColorStop(at, color);
  g.fillStyle = glow;
  g.fillRect(0, 0, 4, 256);
  const map = new T.CanvasTexture(strip);
  map.colorSpace = T.SRGBColorSpace;
  const border = new T.MeshBasicMaterial({ ...options, map });
  for (const side of [-1, 1]) {
    for (const [start, end] of [[1.3, 45.4], [52, 94.6]]) {
      const rail = new T.Mesh(plane, border);
      rail.rotation.x = -Math.PI / 2;
      rail.scale.set(end - start, 1.25, 1);
      rail.position.set((start + end) / 2, 0.114, side * 5.3);
      group.add(rail);
    }
  }
  return group;
}

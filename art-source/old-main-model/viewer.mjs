import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import data from "atlas-old-main-data";
import { makeOldMain } from "./geometry.mjs";

const viewport = document.querySelector("#viewport");
const live = document.querySelector("#view-note");
const floors = document.querySelector("#story");
const cutAxis = document.querySelector("#cut-axis");
const cutPosition = document.querySelector("#cut-position");
const cutValue = document.querySelector("#cut-value");
const flip = document.querySelector("#flip");
const modes = [...document.querySelectorAll("[data-mode]")];
const cutOptions = document.querySelector("#cut-options");
const floorOptions = document.querySelector("#floor-options");
const CAMERA_TARGET = new T.Vector3(-38, 7, 0);
const extents = { x: [-90, 10], z: [-111, 121] };
const hideInFrame = new Set(["roof", "glass", "trim", "plinth", "rail", "tier", "sign"]);
const scene = new T.Scene();
scene.background = new T.Color(0xf2f0e7);
const camera = new T.OrthographicCamera(-120, 120, 100, -100, 0.1, 900);
const { model, levels, materialByType } = makeOldMain(data);
scene.add(model);
scene.add(new T.HemisphereLight(0xffffff, 0x88887a, 2.05));
const sun = new T.DirectionalLight(0xfff3df, 2.4);
sun.position.set(75, 125, -52);
scene.add(sun);
const ambientGround = new T.Mesh(
  new T.PlaneGeometry(1000, 1000),
  new T.MeshStandardMaterial({ color: 0xe4e3d9, roughness: 1 }),
);
ambientGround.rotation.x = -Math.PI/2;
ambientGround.position.y = -.07;
scene.add(ambientGround);
const grid = new T.GridHelper(300, 30, 0xa9ad9d, 0xc1c2b6);
grid.position.set(-40, -.03, 0);
scene.add(grid);
const routes = new T.Group();
const routePaint = new T.MeshBasicMaterial({ color: 0x247888, depthTest: false });
const routeY = data.levels[2] + .025;
for (const { path } of data.connections) {
  for (let i = 1; i < path.length; i++) {
    const [ax, az] = path[i-1];
    const [bx, bz] = path[i];
    const strip = new T.Mesh(new T.PlaneGeometry(Math.hypot(bx-ax, bz-az), .32), routePaint);
    strip.rotation.set(-Math.PI/2, 0, -Math.atan2(bz-az, bx-ax), "XYZ");
    strip.position.set((ax+bx)/2, routeY, (az+bz)/2);
    strip.renderOrder = 2;
    routes.add(strip);
  }
  const [x,z] = path.at(-1);
  const dot = new T.Mesh(new T.CircleGeometry(.76,20), routePaint);
  dot.rotation.x = -Math.PI/2;
  dot.position.set(x, routeY, z);
  dot.renderOrder = 2;
  routes.add(dot);
}
routes.visible = false;
scene.add(routes);
const sectionPlane = new T.Plane();
let mode = "exterior";
let reversed = false;
let renderer;

try {
  renderer = new T.WebGLRenderer({ antialias: true, alpha: false });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio));
  renderer.localClippingEnabled = true;
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.19;
  renderer.domElement.setAttribute("aria-label", "可旋转的老主楼群三维模型");
  viewport.prepend(renderer.domElement);
} catch {
  document.querySelector("#view-note").textContent = "当前浏览器无法启动 WebGL。可打开 PDF 图纸或导入 GLB。";
  document.querySelector("#controls").hidden = true;
  document.querySelector("#error").hidden = false;
}

if (renderer) {
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.minZoom = .48;
  controls.maxZoom = 6;
  controls.maxPolarAngle = Math.PI*.76;
  controls.target.copy(CAMERA_TARGET);
  controls.addEventListener("change", render);

  function render() {
    renderer.render(scene, camera);
  }

  function resize() {
    const { width, height } = viewport.getBoundingClientRect();
    if (!width || !height) return;
    const aspect = width / height;
    const span = Math.max(108, 148/aspect);
    camera.left = -span*aspect;
    camera.right = span*aspect;
    camera.top = span;
    camera.bottom = -span;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    render();
  }

  function cameraView(view) {
    controls.target.copy(CAMERA_TARGET);
    camera.zoom = view === "cut" ? 1.73 : view === "east" ? 1.55 : view === "top" ? 1.20 : 1.43;
    if (view === "top" && mode === "floor" && floors.value === "2") {
      const aspect = viewport.clientWidth / viewport.clientHeight;
      camera.zoom = Math.max(108,148/aspect) / Math.max(143,58/aspect);
    }
    camera.up.set(0, 1, 0);
    if (view === "east") camera.position.set(190,7,0);
    else if (view === "top") camera.position.set(-38,240,.001);
    else if (view === "cut") {
      if (cutAxis.value === "z") camera.position.set(-11,120,reversed ? -216 : 216);
      else camera.position.set(reversed ? -232 : 200,118,112);
    } else camera.position.set(158,137,135);
    camera.updateProjectionMatrix();
    controls.update();
    render();
  }

  function update() {
    const selected = Number(floors.value);
    const cutting = mode === "section";
    const sign = reversed ? 1 : -1;
    const axis = cutAxis.value;
    sectionPlane.normal.set(axis === "x" ? sign : 0, 0, axis === "z" ? sign : 0);
    sectionPlane.constant = -sign * Number(cutPosition.value);
    cutValue.textContent = `${Number(cutPosition.value).toFixed(1)} m`;
    cutOptions.hidden = !cutting;
    floorOptions.hidden = mode !== "floor";
    ambientGround.visible = mode === "exterior";
    routes.visible = mode === "floor" && selected === 2;
    grid.visible = mode !== "floor";
    for (const [floor, group] of levels) {
      group.visible = mode === "floor" ? floor === selected : mode === "exterior" ? floor > 0 : true;
      group.position.y = mode === "frame" ? (floor < 0 ? -3 : (floor-1)*2) : 0;
      group.children.forEach(mesh => {
        const { kind } = mesh.userData;
        mesh.visible = mode === "frame" ? !hideInFrame.has(kind) : mode === "floor" ? kind !== "roof" && kind !== "adjacentRoof" && kind !== "sign" : true;
      });
    }
    for (const material of materialByType.values()) {
      material.clippingPlanes = cutting ? [sectionPlane] : [];
      material.needsUpdate = true;
    }
    modes.forEach(button => button.setAttribute("aria-pressed", String(button.dataset.mode === mode)));
    const labels = {
      exterior: "主楼、主南、主北与主 M · 二层北通三号、四号楼，南通一号、二号楼",
      frame: "按楼层展开 · 楼板、推定墙线与楼梯",
      floor: `${floors.options[floors.selectedIndex].label} · 标高 ${data.levels[selected].toFixed(2)} m${selected === 2 ? " · 北接三号、四号楼 · 南接一号、二号楼" : ""}`,
      section: `${axis === "z" ? "沿东西方向剖切" : "沿南北方向剖切"} · ${reversed ? "显示坐标较大一侧" : "显示坐标较小一侧"}`,
    };
    live.textContent = labels[mode];
    render();
  }

  modes.forEach(button => button.addEventListener("click", () => {
    mode = button.dataset.mode;
    if (mode === "section") cameraView("cut");
    else if (mode === "floor") cameraView("top");
    else cameraView("iso");
    update();
  }));
  floors.addEventListener("change", () => { cameraView("top"); update(); });
  cutPosition.addEventListener("input", update);
  cutAxis.addEventListener("change", () => {
    [cutPosition.min, cutPosition.max] = extents[cutAxis.value];
    cutPosition.value = cutAxis.value === "z" ? 0 : -12;
    cameraView("cut");
    update();
  });
  flip.addEventListener("click", () => {
    reversed = !reversed;
    cameraView("cut");
    update();
  });
  document.querySelectorAll("[data-view]").forEach(button => button.addEventListener("click", () => cameraView(button.dataset.view)));
  new ResizeObserver(resize).observe(viewport);
  cameraView("iso");
  resize();
  update();
}

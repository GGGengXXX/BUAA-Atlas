import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { chunkInstancedMesh } from "../client/src/campus/engine/instancing.js";
import { createCampusTrees } from "../client/src/campus/engine/campus-art.ts";
import { applyCampusPixelShading } from "../client/src/vendor/campus-open-suite/art-engine/pixel-shading.js";
import { CampusPixelPass } from "../client/src/vendor/campus-open-suite/art-engine/pixel-pass.js";
import { CAMPUS_3TO2_UNIFORMS } from "../client/src/vendor/campus-open-suite/art-engine/campus-uniforms.js";
import { attachWeatherSurfaceShaders, createWeatherSurfaceUniforms } from "../client/src/weather/surface-shader.ts";
import { applyCampusWatercolorMaterials, applyCampusWaterReflection, createCampusWaterMaterial } from "../client/src/campus/engine/campus-materials.ts";
import { Reflector } from "three/addons/objects/Reflector.js";
import { axisPlanting, axisTreePits } from "../client/src/campus/places/axis/axis-planting.ts";
import { applyCampusVegetation } from "../client/src/campus/engine/campus-vegetation.ts";
import { auditCampusArt } from "../client/src/campus/engine/campus-art-audit.ts";
import { addLeafClusters } from "../client/src/campus/kit/site-furniture.js";

test("水彩树分块后色板和实例坐标对应，隐藏恢复不改变其他实例", () => {
  const geometry = new T.BoxGeometry();
  geometry.setAttribute("aPalette", new T.InstancedBufferAttribute(new Float32Array([1, 2, 3, 4, 5, 6]), 2));
  const mesh = new T.InstancedMesh(geometry, new T.MeshStandardMaterial(), 3);
  for (const [id, x] of [0, 320, 10].entries()) mesh.setMatrixAt(id, new T.Matrix4().makeTranslation(x, 0, 0));
  const handle = chunkInstancedMesh(mesh);
  assert.equal(handle.chunks.length, 2);
  assert.deepEqual([...handle.chunks[0].geometry.attributes.aPalette.array], [1, 2, 5, 6]);
  assert.deepEqual([...handle.chunks[1].geometry.attributes.aPalette.array], [3, 4]);
  assert.deepEqual([...geometry.attributes.aPalette.array], [1, 2, 3, 4, 5, 6]);
  const matrix = new T.Matrix4();
  handle.hide(2);
  handle.commit();
  handle.chunks[0].getMatrixAt(1, matrix);
  assert.equal(matrix.determinant(), 0);
  handle.show(2);
  handle.commit();
  handle.chunks[0].getMatrixAt(1, matrix);
  assert.equal(matrix.elements[12], 10);
});

test("程序化行道树保持原地理坐标，三角形开销低于旧三团树冠", () => {
  const points = Array.from({ length: 400 }, (_, i) => [i % 20 * 16, Math.floor(i / 20) * 16, 3, 0.5]);
  const { group, stats } = createCampusTrees(points);
  const originalPositions = new Set(points.map(([x, z]) => `${x},${z}`));
  let count = 0, triangles = 0;
  const matrix = new T.Matrix4();
  group.traverse((mesh) => {
    if (!mesh.isInstancedMesh) return;
    triangles += mesh.geometry.index.count / 3 * mesh.count;
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, matrix);
      assert.ok(originalPositions.has(`${matrix.elements[12]},${matrix.elements[14]}`));
      count++;
    }
  });
  assert.equal(count, points.length);
  assert.ok(stats.meshes <= 5);
  // 旧模型每树有三枚 80 面二十面体及一枚 24 面树干。
  assert.ok(triangles < points.length * 264);
});

test("水彩补丁保留已有天气编译钩子、透明窗洞与共享材质缓存", () => {
  const scene = new T.Scene();
  const material = new T.MeshLambertMaterial({ transparent: true, opacity: 0.3 });
  let previousCalled = false;
  material.onBeforeCompile = () => { previousCalled = true; };
  material.customProgramCacheKey = () => "existing-weather";
  scene.add(new T.Mesh(new T.BoxGeometry(), material));
  const result = applyCampusPixelShading(scene);
  assert.equal(result.toon, 1);
  const shader = {
    uniforms: {}, vertexShader: T.ShaderLib.lambert.vertexShader,
    fragmentShader: T.ShaderLib.lambert.fragmentShader,
  };
  material.onBeforeCompile(shader, {});
  assert.ok(previousCalled);
  assert.match(material.customProgramCacheKey(), /^existing-weather\|pxToon/);
  assert.ok(!shader.fragmentShader.includes("gl_FragColor.a = 1.0"));
  assert.equal(applyCampusPixelShading(scene).toon, 0);
});

test("后处理的深度模板目标保留角色描边遮罩，避免头发遮住面部", () => {
  const pass = new CampusPixelPass(1, new T.Scene(), new T.PerspectiveCamera());
  assert.equal(pass._rt.stencilBuffer, true);
  assert.equal(pass._rt.depthTexture.format, T.DepthStencilFormat);
  assert.equal(pass._rt.depthTexture.type, T.UnsignedInt248Type);
  pass.dispose();
});

test("树冠积雪随天气更新，建筑表面仅应用一套积雪补丁", () => {
  const scene = new T.Scene();
  const { group } = createCampusTrees([[1200, 40, 3, 0.5]]);
  const wall = new T.Mesh(new T.BoxGeometry(), new T.MeshLambertMaterial());
  scene.add(group, wall);
  assert.equal(attachWeatherSurfaceShaders(scene, createWeatherSurfaceUniforms()), 1);
  applyCampusPixelShading(scene);
  const wallShader = { uniforms: {}, vertexShader: T.ShaderLib.lambert.vertexShader, fragmentShader: T.ShaderLib.lambert.fragmentShader };
  wall.material.onBeforeCompile(wallShader, {});
  assert.equal(wallShader.uniforms.uSnowAllow.value, 0);
  const treeShader = { uniforms: {}, vertexShader: T.ShaderLib.standard.vertexShader, fragmentShader: T.ShaderLib.standard.fragmentShader };
  group.children[0].material.onBeforeCompile(treeShader, {});
  assert.equal(treeShader.uniforms.uSnowAmount, CAMPUS_3TO2_UNIFORMS.uSnowAmount);
  assert.doesNotMatch(treeShader.fragmentShader, /vCzWPos\.x\s*<\s*1050/);
  assert.equal(group.children[0].material.userData.weatherPatched, undefined);
});

test("共用材质的树叶、石头与绿色街具隔离，变换不受统一着色影响", () => {
  const scene = new T.Scene();
  const shared = new T.MeshLambertMaterial();
  let previousCalls = 0;
  shared.onBeforeCompile = () => previousCalls++;
  shared.customProgramCacheKey = () => "place-hook";
  const plants = new T.InstancedMesh(new T.IcosahedronGeometry(), shared, 2);
  const rock = new T.InstancedMesh(plants.geometry, shared, 1);
  const greenBin = new T.InstancedMesh(new T.BoxGeometry(), shared, 1);
  const green = new T.Color("#658e53");
  plants.setColorAt(0, green); plants.setColorAt(1, green);
  plants.setMatrixAt(0, new T.Matrix4().makeTranslation(1250, 3, 900));
  rock.setColorAt(0, new T.Color("#938a70"));
  greenBin.setColorAt(0, green);
  const original = plants.instanceMatrix.array.slice();
  scene.add(plants, rock, greenBin);
  assert.equal(applyCampusVegetation(scene), 1);
  assert.notEqual(plants.material, shared);
  assert.equal(rock.material, shared);
  assert.equal(greenBin.material, shared);
  assert.deepEqual(plants.instanceMatrix.array, original);
  attachWeatherSurfaceShaders(scene, createWeatherSurfaceUniforms());
  assert.equal(plants.material.userData.weatherPatched, undefined);
  assert.equal(shared.userData.weatherPatched, true);
  applyCampusPixelShading(scene);
  const shader = { uniforms: {}, vertexShader: T.ShaderLib.lambert.vertexShader, fragmentShader: T.ShaderLib.lambert.fragmentShader };
  plants.material.onBeforeCompile(shader, {});
  assert.equal(previousCalls, 1);
  assert.equal((shader.fragmentShader.match(/vec3 outgoingLight = /g) ?? []).length, 1);
  assert.match(shader.fragmentShader, /outShrub/);
  assert.doesNotMatch(shader.fragmentShader, /vWPos3to2.x\s*<\s*1050/);
  assert.equal(shader.uniforms.uSnowAmount, CAMPUS_3TO2_UNIFORMS.uSnowAmount);
  assert.match(plants.material.customProgramCacheKey(), /^place-hook\|atlas-bush/);
});

test("枝端树冠取消透明叶片后仍覆盖原枝端，并减少绘制层", () => {
  const group = new T.Group();
  const clusters = [{ x: 21, y: 7, z: 83, w: 2, h: 3, d: 2.5, angle: 0.6 }];
  addLeafClusters(group, clusters);
  assert.equal(group.children.length, 1);
  const mesh = group.children[0];
  const matrix = new T.Matrix4();
  mesh.getMatrixAt(0, matrix);
  assert.deepEqual(new T.Vector3().setFromMatrixPosition(matrix).toArray(), [21, 7, 83]);
  assert.equal(mesh.material.alphaTest, 0);
  assert.equal(mesh.material.map, null);
  assert.ok(mesh.material.userData._campus3to2Patched);
  assert.ok((mesh.geometry.index?.count ?? mesh.geometry.attributes.position.count) / 3 < 80 + 7 * 2);
});

test("预烘焙表面接入水彩但保留灯光、玻璃、贴图及原有亮度模型", () => {
  const scene = new T.Scene();
  const texture = new T.Texture();
  const baked = new T.MeshBasicMaterial({ map: texture, vertexColors: true });
  const light = new T.MeshBasicMaterial({ toneMapped: false });
  const glass = new T.MeshBasicMaterial({ transparent: true, opacity: 0.18 });
  const geometry = new T.BoxGeometry();
  scene.add(new T.InstancedMesh(geometry, baked, 2), new T.Mesh(geometry, light), new T.Mesh(geometry, glass));
  applyCampusPixelShading(scene);
  assert.equal(applyCampusWatercolorMaterials(scene), 1);
  const shader = { uniforms: {}, vertexShader: T.ShaderLib.basic.vertexShader, fragmentShader: T.ShaderLib.basic.fragmentShader };
  baked.onBeforeCompile(shader, {});
  assert.equal(baked.map, texture);
  assert.ok(baked.isMeshBasicMaterial);
  assert.match(shader.vertexShader, /normalMatrix \* atlasNormal/);
  assert.match(shader.vertexShader, /atlasInstance/);
  assert.doesNotMatch(shader.vertexShader, /inverseTransformDirection\(transformedNormal/);
  assert.equal(light.userData._atlasWatercolor, undefined);
  assert.equal(glass.userData._atlasWatercolor, undefined);
});

test("覆盖检查包含隐藏楼层，能指出漏接表面并忽略非材质占位", () => {
  const root = new T.Scene();
  const hiddenFloor = new T.Group(); hiddenFloor.visible = false;
  const wall = new T.Mesh(new T.BoxGeometry(), new T.MeshLambertMaterial());
  wall.name = "地下室"; hiddenFloor.add(wall); root.add(hiddenFloor);
  const placeholder = new T.Mesh(); placeholder.material = {}; root.add(placeholder);
  assert.deepEqual(auditCampusArt(root).uncovered, [{ name: "地下室", type: "MeshLambertMaterial" }]);
  applyCampusPixelShading(root); applyCampusWatercolorMaterials(root);
  assert.equal(auditCampusArt(root).uncovered.length, 0);
  assert.equal(auditCampusArt(root).slots, 1);
  const custom = new T.Mesh(new T.BoxGeometry(), new T.ShaderMaterial()); custom.name = "漏接着色器";
  root.add(custom);
  assert.equal(auditCampusArt(root).uncovered[0].name, "漏接着色器");
});

test("全校水彩纹理支持无 UV 合并几何和实例，不覆盖实拍贴图、窗洞和人物", () => {
  const scene = new T.Scene();
  const sourceTexture = new T.Texture();
  const wallMaterial = new T.MeshLambertMaterial({ map: sourceTexture, vertexColors: true });
  const geometry = new T.BoxGeometry();
  geometry.deleteAttribute("uv");
  const wall = new T.Mesh(geometry, wallMaterial);
  const instanceMaterial = new T.MeshStandardMaterial({ color: "#d0c5a8" });
  scene.add(wall, new T.InstancedMesh(new T.BoxGeometry(), instanceMaterial, 10));
  const glass = new T.MeshStandardMaterial({ transparent: true, opacity: 0.3 });
  const character = new T.Mesh(new T.BoxGeometry(), new T.MeshLambertMaterial());
  character.userData.noPixelShade = true;
  scene.add(new T.Mesh(new T.BoxGeometry(), glass), character);
  attachWeatherSurfaceShaders(scene, createWeatherSurfaceUniforms());
  applyCampusPixelShading(scene);
  const beforeCount = scene.children.length;
  assert.equal(applyCampusWatercolorMaterials(scene), 2);
  assert.equal(applyCampusWatercolorMaterials(scene), 0);
  const shader = { uniforms: {}, vertexShader: T.ShaderLib.lambert.vertexShader, fragmentShader: T.ShaderLib.lambert.fragmentShader };
  wallMaterial.onBeforeCompile(shader, {});
  assert.ok(shader.uniforms.uAtlasWash.value.isDataTexture);
  assert.ok(shader.uniforms.uWeatherSnow);
  assert.ok(shader.uniforms.uPxMix);
  assert.match(shader.vertexShader, /instanceMatrix \* atlasWashPosition/);
  assert.match(shader.fragmentShader, /atlasWashPoint\.zy/);
  assert.equal(wallMaterial.map, sourceTexture);
  assert.equal(wall.geometry, geometry);
  assert.equal(scene.children.length, beforeCount);
  assert.equal(glass.opacity, 0.3);
  assert.equal(glass.userData._atlasWatercolor, undefined);
  assert.equal(character.material.userData._atlasWatercolor, undefined);
  assert.match(wallMaterial.customProgramCacheKey(), /atlas-weather-v1.*pxToon.*atlas-world-watercolor-v1/);
});

test("水彩水面与倒影共享原仓库纹理，着色使用世界位置", () => {
  const water = createCampusWaterMaterial();
  const reflector = new Reflector(new T.PlaneGeometry());
  applyCampusWaterReflection(reflector.material);
  assert.equal(water.userData._materialPreset, "water_watercolor");
  assert.equal(reflector.material.uniforms.uAtlasWaterWash.value, water.map);
  assert.match(reflector.material.vertexShader, /vAtlasWaterMetres = \(modelMatrix/);
  assert.match(reflector.material.fragmentShader, /texture2DProj\( tDiffuse/);
  assert.match(reflector.material.fragmentShader, /vAtlasWaterMetres \/ 12\.0/);
  reflector.dispose();
});

test("星空之路树池与原树位对齐，水彩法桐和灌木按上游实例构建", () => {
  const trees = axisPlanting.filter(({ species }) => species === "sycamore");
  assert.equal(trees.length, 40);
  assert.equal(axisTreePits.length, 26);
  assert.ok(axisTreePits.every(([x, z]) => trees.some((tree) => tree.x === x && tree.z === z)));
  assert.ok(axisPlanting.every(({ height, crownR }) => height > 0 && crownR > 0));
});

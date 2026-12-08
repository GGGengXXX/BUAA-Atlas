import * as T from "three";
import { quality } from "../../core/quality.ts";
import { CampusPixelPass } from "../../vendor/campus-open-suite/art-engine/pixel-pass.js";
import { CampusGhibliSky } from "../../vendor/campus-open-suite/art-engine/campus-ghibli-sky.js";
import { CAMPUS_3TO2_UNIFORMS } from "../../vendor/campus-open-suite/art-engine/campus-uniforms.js";
import {
  applyCampusPixelShading, createCampusGlassEnvBaker, setPixelShadingMix,
} from "../../vendor/campus-open-suite/art-engine/pixel-shading.js";
import { createCozyTreeGroup } from "../../vendor/campus-open-suite/world-kits/campus-cozy-trees.js";
import type { TimeOfDay, WeatherId } from "../../weather/types.ts";
import { applyCampusWatercolorMaterials } from "./campus-materials.ts";
import { auditCampusArt } from "./campus-art-audit.ts";

/** 原树点的坐标与冠幅继续作为地理依据，外形使用 Campus Open Suite 程序化树冠。 */
export function createCampusTrees(points: number[][]) {
  return createCozyTreeGroup(points.map(([x, z, radius, variation = 0]) => ({
    x, z, crownR: radius,
    height: radius * (2.5 + variation * 0.45),
    species: "huai",
  })), { season: "spring", name: "校园水彩行道树" });
}

interface ArtFrame {
  weather: WeatherId;
  timeOfDay: TimeOfDay;
  snowAmount: number;
}

/** 两个校区、步行和地图共用原仓库的着色与后处理。 */
export function createCampusArt(scene: T.Scene, renderer: T.WebGLRenderer, sun: T.DirectionalLight) {
  const shading = applyCampusPixelShading(scene);
  const watercolorMaterials = applyCampusWatercolorMaterials(scene);
  setPixelShadingMix(true, true);
  const sky = new CampusGhibliSky(scene);
  sky.mesh.userData.atlasSky = true;
  const coverage = auditCampusArt(scene);
  // 仅显式开启的开发诊断写 DOM，便于人工和浏览器回归读取；正常界面不展示实现细节。
  const auditOutput = import.meta.env?.DEV && new URLSearchParams(location.search).has("artAudit")
    ? document.createElement("output") : null;
  if (auditOutput) {
    auditOutput.id = "campus-art-audit";
    auditOutput.hidden = true;
    document.body.append(auditOutput);
  }
  const weatherSky = scene.getObjectByName("气象特效 · 动态天空穹顶");
  const pass = new CampusPixelPass(1, scene, null, { isTouch: quality.level !== "high" });
  pass.setQualityTier(quality.level === "low" ? "normal" : "high");
  pass.configureRenderer(renderer);
  // 学院路和沙河均使用自身的米制世界坐标，避免上游校界截断描边。
  pass.campusOutlineRect.set(-100000, 100000, -100000, 100000);
  const glass = createCampusGlassEnvBaker(renderer, scene, { size: 128, near: 1.5, far: 900 });
  const sunDirection = new T.Vector3();
  let previousBakeKey = "";
  let bakeCenter = [0, 14, 0];
  const stats = { calls: 0, triangles: 0, shading, watercolorMaterials, coverage };

  return {
    stats,
    resize(width: number, height: number) {
      pass.setSize(width, height, renderer.getPixelRatio());
    },
    render(camera: T.Camera, frame: ArtFrame, indoors = false, reference = false) {
      const time = reference ? "day" : frame.timeOfDay === "dusk" ? "sunset" : frame.timeOfDay;
      sunDirection.subVectors(sun.position, sun.target.position).normalize();
      CAMPUS_3TO2_UNIFORMS.uSunDir.value.copy(sunDirection);
      CAMPUS_3TO2_UNIFORMS.uSunTint.value.copy(sun.color);
      CAMPUS_3TO2_UNIFORMS.uDayFactor.value = time === "night" ? 0 : time === "sunset" ? 0.82 : 1;
      CAMPUS_3TO2_UNIFORMS.uSunsetFactor.value = time === "sunset" ? 1 : 0;
      // 水彩树使用上游积雪；已由气象系统接管的地面和屋顶不重复叠雪。
      CAMPUS_3TO2_UNIFORMS.uSnowAmount.value = reference ? 0 : T.MathUtils.clamp(frame.snowAmount, 0, 1);
      CAMPUS_3TO2_UNIFORMS.uTime.value = performance.now() / 1000;
      pass.sunDir.copy(sunDirection);
      pass.setTimeMood(time);
      pass.interiorMode = indoors;
      pass.aerialStableMode = camera instanceof T.OrthographicCamera;
      const useSky = !reference && !indoors && !pass.aerialStableMode && frame.weather === "clear";
      sky.setVisible(useSky);
      sky.setTimePreset(time);
      if (useSky && weatherSky) weatherSky.visible = false;
      sky.material.uniforms.uSunDir.value.copy(sunDirection);
      if (scene.fog) {
        sky.material.uniforms.uFogColor.value.copy(scene.fog.color);
        pass.fogColor.copy(scene.fog.color);
      }
      sky.update(camera, performance.now() / 1000);

      const cellX = Math.floor(camera.position.x / 160), cellZ = Math.floor(camera.position.z / 160);
      const bakeKey = `${cellX},${cellZ},${time},${frame.weather},${Math.round(frame.snowAmount * 4)}`;
      if (bakeKey !== previousBakeKey) {
        previousBakeKey = bakeKey;
        bakeCenter = [cellX * 160 + 80, 14, cellZ * 160 + 80];
        glass.requestBake();
      }
      const baking = !reference && quality.level === "high" && glass.consumePending(() => ({
        cacheKey: bakeKey, timePreset: time, center: bakeCenter, boxHalf: [240, 100, 240],
      }));
      pass.camera = camera;
      pass.render(renderer);
      stats.calls = pass.lastSceneCalls;
      stats.triangles = pass.lastSceneTris;
      if (auditOutput) auditOutput.textContent = JSON.stringify(stats);
      return Boolean(baking);
    },
    dispose() {
      auditOutput?.remove();
      glass.dispose();
      sky.dispose();
      pass.dispose();
    },
  };
}

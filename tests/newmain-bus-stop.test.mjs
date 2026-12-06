import assert from "node:assert/strict";
import test from "node:test";
import * as T from "three";
import { stops } from "../client/src/campus/data/geography.js";
import { closeViews, neighborhoodViews } from "../client/src/campus/data/neighborhoods.js";
import { canWalkSegment, isWalkable, routeBetween } from "../client/src/campus/engine/walk-network.js";
import { walkingHeight } from "../client/src/campus/engine/walking-height.js";
import {
  newMainBusStopCoaches, newMainBusStopKiosk, newMainBusStopLocal, newMainBusStopObstacles,
  newMainBusStopPlan, newMainBusStopWorld as world,
} from "../client/src/campus/places/newmain/newmain-bus-stop-plan.ts";
import { addNewMainBusStop } from "../client/src/campus/places/newmain/newmain-bus-stop.ts";
import { createRideableCoach } from "../client/src/campus/shuttle/coach-mesh.ts";
import { attachWeatherSurfaceShaders, createWeatherSurfaceUniforms } from "../client/src/weather/surface-shader.ts";

const views = new Map(neighborhoodViews.map((view) => [view.id, view]));

test("主楼、新主楼北立面和新主楼二层广场都能步行到校车站导览点", () => {
  const stop = views.get("newmain-bus-stop");
  assert.equal(stop.name, "新主楼校车站");
  assert.equal(stop.explicitCamera, "eye");
  assert.deepEqual(stop.point, world(34.0, -3.2));
  assert.equal(stop.pitch, 0.30);
  assert.equal(closeViews[stop.id].length, 2);
  const eastView = closeViews[stop.id][1];
  assert.deepEqual(eastView.point, world(58.2, -6.5));
  assert.equal(walkingHeight(...eastView.point), newMainBusStopPlan.platform.height);
  for (const { point, label } of closeViews[stop.id]) {
    const floor = walkingHeight(...point);
    assert.ok(isWalkable(point, floor), label);
    assert.ok(routeBetween(stop.point, point, 0, floor), label);
  }
  const origins = [
    [stops.find(({ id }) => id === "main").approach, 0],
    [views.get("newmain-north").point, 0],
    [views.get("newmain-plaza").point, views.get("newmain-plaza").floor],
  ];
  for (const [from, floor] of origins) {
    const route = routeBetween(from, stop.point, floor);
    assert.ok(route, `出发点 ${from} 无法到站`);
    assert.deepEqual(route.at(-1), stop.point);
    let y = floor;
    for (let i = 1; i < route.length; i++) {
      assert.ok(canWalkSegment(route[i - 1], route[i], y), `路段 ${route[i - 1]} → ${route[i]} 不通`);
      y = walkingHeight(...route[i], y);
    }
  }
});

test("站台高 0.14 米，北坡和西坡连续接入，两侧排队入口可通行", () => {
  const { platform, approach } = newMainBusStopPlan;
  const center = world(47.5, -8);
  assert.ok(isWalkable(center, platform.height));
  assert.equal(walkingHeight(...center), 0.14);
  assert.ok(canWalkSegment(world(47.5, -16.7), world(47.5, -11.3)));
  const northRamp = [approach.north, (approach.north + platform.north) / 2, platform.north];
  const heights = northRamp.map((v) => walkingHeight(...world(47.5, v)));
  for (const [i, y] of heights.entries()) assert.ok(Math.abs(y - i * 0.07) < 1e-8);
  const west = world(approach.west, -13.72), middle = world(35.8, -13.72), seam = world(platform.west, -13.72);
  assert.ok(canWalkSegment(west, seam));
  assert.equal(walkingHeight(...west), 0);
  assert.ok(walkingHeight(...middle) > 0 && walkingHeight(...middle) < walkingHeight(...seam));
  for (const v of [-5.64, -4.82])
    assert.ok(canWalkSegment(world(40.8, v), world(55.4, v), platform.height));
});

test("两辆停靠校车、电子站牌、候车亭柱脚和背墙都能阻挡穿行", () => {
  for (const { u, v, name } of newMainBusStopCoaches) {
    const center = world(u, v);
    assert.equal(isWalkable(center), false, name);
    assert.equal(canWalkSegment(world(u, -3), world(u, 0.7)), false, name);
  }
  for (const obstacle of newMainBusStopObstacles.filter(({ name }) => /柱脚|背墙|防风玻璃|灯箱|电子站牌/.test(name))) {
    const [a, , b] = obstacle.points;
    const center = a.map((p, i) => (p + b[i]) / 2);
    assert.equal(isWalkable(center, 0.14), false, obstacle.name);
  }
  const { u, v, width, depth } = newMainBusStopKiosk;
  assert.deepEqual([u, v, width, depth], [37.6, -8.2, 0.38, 1.04]);
  assert.ok(canWalkSegment(world(36.4, -5.2), world(39.1, -5.2), 0.14));
});

test("车壳保留天气效果，侧窗与线路牌独立处理，校车站符合绘制预算", (t) => {
  const noop = () => {};
  const gradient = { addColorStop: noop };
  const ctx = new Proxy({ createLinearGradient: () => gradient, createRadialGradient: () => gradient }, {
    get: (target, key) => target[key] ?? noop,
  });
  globalThis.document = { createElement: () => ({ getContext: () => ctx }) };
  t.after(() => { delete globalThis.document; });

  const scene = new T.Scene();
  const stop = addNewMainBusStop(scene);
  const coach = createRideableCoach({ name: "BH207", plate: "京A·HK207" });
  scene.add(coach.group);
  assert.ok(stop.getObjectByName("北航两校区校车 · BH208"));
  assert.ok(!stop.getObjectByName("北航两校区校车 · BH207"));
  attachWeatherSurfaceShaders(scene, createWeatherSurfaceUniforms());
  const shell = coach.group.getObjectByName("客车骨架与钣金");
  assert.equal(shell.material.userData.weatherPatched, true);
  for (const name of ["双侧校名、银灰飘带与车身涂装", "通透侧窗", "客舱座椅、仪表台与窗帘"]) {
    const mesh = coach.group.getObjectByName(name);
    assert.ok(mesh.userData.weatherIgnore);
    assert.ok(!mesh.material.userData.weatherPatched);
  }
  const lights = coach.group.getObjectByName("车辆前后灯组与车厢灯带");
  assert.ok(lights.material.isMeshBasicMaterial && lights.material.vertexColors);
  assert.ok(lights.userData.weatherIgnore);
  const windshield = coach.group.getObjectByName("弧面前风挡");
  assert.equal(windshield.material.opacity, 0.28);
  const routeSign = coach.group.getObjectByName("车内学院路至沙河线路牌");
  assert.equal(routeSign.material.toneMapped, false);
  assert.equal(routeSign.userData.weatherIgnore, true);
  const display = stop.getObjectByName(newMainBusStopKiosk.name);
  assert.equal(display.geometry.index.count / 3, 4);
  assert.ok(display.material.map.isCanvasTexture);
  const sideways = new T.Raycaster(new T.Vector3(-0.32, 2.26, 0.88), new T.Vector3(0, 0, 1), 0, 1.25);
  coach.group.updateMatrixWorld(true);
  const view = sideways.intersectObject(coach.group, true);
  assert.ok(view.some(({ object }) => object.name === "通透侧窗" && object.material.opacity === 0.24));
  assert.ok(view.every(({ object }) => object.material.transparent));
  const door = coach.group.getObjectByName("右前侧外摆玻璃门");
  const closed = door.position.clone();
  coach.setDoorOpen(1);
  assert.ok(door.position.x < closed.x - 0.9 && door.position.z < closed.z - 0.3);
  const wheels = coach.group.getObjectByName("四轮转向与滚动");
  const parked = new T.Matrix4(), turning = new T.Matrix4();
  wheels.getMatrixAt(0, parked);
  coach.setWheels(0.87, 0.23);
  wheels.getMatrixAt(0, turning);
  assert.equal(wheels.count, 4);
  assert.ok(!parked.equals(turning));
  let draws = 0;
  let shadows = 0;
  scene.traverse((mesh) => {
    if (!mesh.isMesh) return;
    draws++;
    shadows += Number(mesh.castShadow);
    if (mesh.material.transparent && mesh.material.side === T.DoubleSide && !mesh.material.forceSinglePass) draws++;
  });
  assert.ok(draws <= 28 && draws + shadows <= 32, `主场景 ${draws} 次，阴影 ${shadows} 次`);
});

test("A 座北门门槛、站旁过街廊道可达，门后和门两侧仍有碰撞", () => {
  const door = [1008.09, 606.79];
  const route = routeBetween([1004, 585], door);
  assert.ok(route && route.slice(1).every((point, i) => canWalkSegment(route[i], point)));
  assert.ok(isWalkable(door));
  assert.ok(!isWalkable([1008.09, 607.05]));
  assert.ok(!isWalkable([1005.6, 604.5]));
  assert.ok(canWalkSegment([1004, 585], [1004, 596]));
  for (let u = 60; u <= 72; u++)
    assert.ok(canWalkSegment(world(u, -15.5), world(u, 4.7)), `过街通道 u = ${u}`);
  for (const { u, v } of newMainBusStopCoaches) {
    const [backU, backV] = newMainBusStopLocal(...world(u, v));
    assert.ok(Math.hypot(backU - u, backV - v) < 1e-8);
  }
});

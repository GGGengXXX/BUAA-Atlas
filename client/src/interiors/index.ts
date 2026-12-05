/// <reference types="vite/client" />
import * as T from "three";
import { registerZone } from "../campus/engine/zones.js";
import { walkingHeight } from "../campus/engine/walking-height.js";
import { buildInterior } from "./engine/build.ts";
import { parseLayout } from "./engine/layout.ts";
import { placeInterior, type PlacedZone } from "./engine/placement.ts";
import type { InteriorDef, InteriorMeta } from "./engine/schema.ts";

/**
 * 自动发现 rooms/<id>/meta.ts 与 rooms/<id>/room.ts，把每个室内放进校园世界并注册为 zone。
 * 新增室内只需新建一个目录，不需要改这里——并行开发时不会互相冲突。
 * 必须在 startMap() 之前 import（楼体外墙开洞在建模时完成）。
 */
const metas = import.meta.glob<InteriorMeta>("./rooms/*/meta.ts", { eager: true, import: "meta" });
const rooms = import.meta.glob<InteriorDef>("./rooms/*/room.ts", { eager: true, import: "room" });

export interface PlacedInterior {
  meta: InteriorMeta;
  def: InteriorDef;
  zone: PlacedZone & { build(): T.Object3D };
}

export const interiors: PlacedInterior[] = [];

for (const [path, meta] of Object.entries(metas)) {
  const folder = path.split("/")[2];
  const def = rooms[`./rooms/${folder}/room.ts`];
  if (meta.id !== folder || !def) {
    console.warn(`[interiors] ${path}：id 必须与目录名一致，且要有 room.ts`);
    continue;
  }
  try {
    const layout = parseLayout(def);
    // 地面高度取门外落脚点的步行高度（台阶、坡道上的门也能对齐）。
    const probe = placeInterior(meta, layout, 0);
    const y = walkingHeight(probe.doorOutside[0], probe.doorOutside[1], 0);
    const placed = placeInterior(meta, layout, y);
    const zone = Object.assign(placed, {
      build() {
        const { group } = buildInterior(def, layout);
        group.name = "室内 · " + meta.name;
        group.position.set(placed.origin[0], y, placed.origin[1]);
        group.rotation.y = -placed.theta;
        return group;
      },
    });
    registerZone(zone);
    interiors.push({ meta, def, zone });
  } catch (error) {
    console.error(`[interiors] ${meta.id} 无法加载`, error);
  }
}

/** 室内出生点（世界坐标），用于 #interior=<id> 链接直达。heading 使用步行引擎的 bearing（0 = 北）。 */
export function interiorSpawn(id: string, spawn = "entrance") {
  const found = interiors.find((i) => i.meta.id === id);
  if (!found) return null;
  const s = found.def.spawns[spawn] ?? found.def.spawns.entrance;
  const t = found.zone.layout.tile;
  const point = found.zone.toWorld(s.at[0] * t, s.at[1] * t);
  const f = (s.facing * Math.PI) / 180;
  const [fx, fz] = [Math.sin(f), -Math.cos(f)];
  const c = Math.cos(found.zone.theta), sn = Math.sin(found.zone.theta);
  const dx = fx * c - fz * sn, dz = fx * sn + fz * c;
  return { name: found.meta.name, point, floor: found.zone.floorAt(...point), heading: Math.atan2(-dx, -dz) };
}

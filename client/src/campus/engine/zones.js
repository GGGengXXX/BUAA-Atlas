/**
 * 室内区域（zone）注册表：室内场景与校园共用同一个三维空间和步行引擎。
 *
 * 一个 zone 是放进某栋楼里的一块可步行室内区域。步行引擎（walk-network / walking-height /
 * model）遇到落在 zone 里的坐标时，把碰撞、地面高度、寻路和点击选点交给 zone 处理；
 * 其他地方仍走原来的校园逻辑。新增室内不需要改这些核心文件。
 *
 * zone 接口（见 interiors/engine/placement.ts 的实现）：
 *   id, name, y                      地面高度（米）
 *   claims(x, z, floor) → boolean    这个点归不归这个 zone 管（含门口的过渡带）
 *   walkable(x, z) → boolean         zone 内是否可站（已含人物半径）
 *   floorAt(x, z) → number
 *   route(from, to) → [[x,z]...]|null  zone 内寻路（含起点）
 *   doorOutside: [x, z]              门外落脚点，用于室内外连通寻路
 *   facadeOpenings: [{ building, a:[x,z], b:[x,z], bottom, top }]  外墙需要开的洞（门、窗）
 *   build?() → THREE.Object3D        几何体（由 model.js 加入场景）
 */
const zones = [];

export function registerZone(zone) {
  if (zones.some((z) => z.id === zone.id)) throw new Error(`zone ${zone.id} 重复注册`);
  zones.push(zone);
  return zone;
}

export function allZones() {
  return zones;
}

/** 坐标所在的 zone；地面高度差超过 1.6 米（其他楼层）时不算。 */
export function zoneAt(x, z, floor = 0) {
  for (const zone of zones)
    if (Math.abs(floor - zone.y) < 1.6 && zone.claims(x, z)) return zone;
  return null;
}

/** 某栋楼某段外墙 (p→q) 上需要开的洞，换算成 volumeData 用的 [left, right, bottom, top]。 */
export function facadeOpeningsFor(buildingId, p, q) {
  const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
  if (len < 0.05) return [];
  const ux = (q[0] - p[0]) / len, uz = (q[1] - p[1]) / len;
  const out = [];
  for (const zone of zones)
    for (const o of zone.facadeOpenings || []) {
      if (o.building !== buildingId) continue;
      const along = (pt) => (pt[0] - p[0]) * ux + (pt[1] - p[1]) * uz;
      const off = (pt) => Math.abs((pt[0] - p[0]) * uz - (pt[1] - p[1]) * ux);
      if (off(o.a) > 0.9 || off(o.b) > 0.9) continue;
      const lo = Math.max(0, Math.min(along(o.a), along(o.b))), hi = Math.min(len, Math.max(along(o.a), along(o.b)));
      if (hi - lo > 0.05) out.push([lo, hi, o.bottom, o.top]);
    }
  return out;
}

/** 门口 (x, z) 是否是某个室内 zone 的入口；是的话返回 { zone, width }，用来把装饰门换成门洞。 */
export function zoneDoorAt(buildingId, x, z) {
  for (const zone of zones) {
    if (zone.building !== buildingId) continue;
    for (const o of zone.facadeOpenings || []) {
      if (o.bottom - zone.y > 0.05) continue; // 窗洞
      const mx = (o.a[0] + o.b[0]) / 2, mz = (o.a[1] + o.b[1]) / 2;
      if (Math.hypot(mx - x, mz - z) < 2.5)
        return { zone, width: Math.hypot(o.b[0] - o.a[0], o.b[1] - o.a[1]), top: o.top - zone.y };
    }
  }
  return null;
}

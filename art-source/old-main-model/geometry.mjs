import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

const appearance = {
  facade: 0xdacdba, trim: 0xece3d1, plinth: 0x998d7d, roof: 0x8f9b93, slab: 0xb8b8aa,
  masonry: 0xcd915d, partition: 0xe0ae7e, core: 0x68898d, stair: 0x799e9f,
  rail: 0x766652, glass: 0x56777d, tier: 0x9f7655, basement: 0x786652, bridge: 0xb9ae9a, adjacent: 0xa4bbb0, adjacentWall: 0xbecfc5, adjacentRoof: 0x728e81, sign: 0xa43726,
};
const names = {
  facade: "外墙", trim: "立面构件", plinth: "基座", roof: "屋面", slab: "楼板",
  masonry: "候选内墙", partition: "推定隔墙", core: "井道及门厅", stair: "楼梯",
  rail: "扶栏", glass: "外窗与玻璃", tier: "阶梯教室", basement: "地下假设", bridge: "连廊体量", adjacent: "教学楼二层接入板", adjacentWall: "教学楼二层接入外墙", adjacentRoof: "教学楼接入段上盖", sign: "校名字带",
};

function polygonShape(outer, holes) {
  const points = ring => ring.map(([x, z]) => new T.Vector2(x, -z));
  const shape = new T.Shape(points(outer));
  shape.holes = holes.map(hole => new T.Path(points(hole)));
  return shape;
}

export function makeOldMain(data) {
  const model = new T.Group();
  model.name = "学院路老主楼群 · Atlas 推定";
  model.userData = {
    measurement: "meters",
    secondFloorConnections: data.connections.map(({name}) => name),
    elevationDatum: "东门外广场",
    interpretation: "Map envelope and public photographic evidence. Internal walls, vertical cores, and elevations are approximate.",
  };
  const levels = new Map();
  const materialByType = new Map();
  for (const [kind, color] of Object.entries(appearance)) {
    materialByType.set(kind, new T.MeshStandardMaterial({
      name: names[kind], color, roughness: kind === "glass" ? 0.48 : 0.88,
    }));
  }
  for (const [story, height] of Object.entries(data.levels)) {
    const floorGroup = new T.Group();
    floorGroup.name = story === "-1" ? "B1 · 地下范围推定" : `F${story}`;
    floorGroup.userData = { floor: Number(story), elevation: height };
    const byKind = new Map();
    for (const item of data.objects.filter(item => item.floor === Number(story))) {
      const polygon = polygonShape(item.outer, item.holes);
      const meshGeometry = new T.ExtrudeGeometry(polygon, {
        depth: item.y1 - item.y0, bevelEnabled: false, curveSegments: 1,
      });
      meshGeometry.rotateX(-Math.PI / 2);
      meshGeometry.translate(0, item.y0, 0);
      const list = byKind.get(item.kind) ?? [];
      list.push(meshGeometry);
      byKind.set(item.kind, list);
    }
    for (const [kind, parts] of byKind) {
      const combined = mergeGeometries(parts);
      parts.forEach(geometry => geometry.dispose());
      const mesh = new T.Mesh(combined, materialByType.get(kind));
      mesh.name = names[kind];
      mesh.userData = { kind, floor: Number(story) };
      floorGroup.add(mesh);
    }
    levels.set(Number(story), floorGroup);
    model.add(floorGroup);
  }
  return { model, levels, materialByType };
}

import osm from "./osm.json" with { type: "json" };
import { roadWidths } from "./road-widths.ts";

export type Point = [number, number];
export type BuildingKind = "academic" | "lab" | "main" | "library" | "housing" | "dining" | "gym" | "modern" | "utility" | "construction";
export interface Building {
  id: string;
  name?: string;
  points: Point[];
  kind: BuildingKind;
  height: number;
  floors: number;
  evidence: "official" | "levels" | "estimated";
}
export interface Area { id: string; points: Point[]; kind: string; name?: string }
export interface Road {
  id: string; points: Point[]; width: number; kind: string;
  edgeWidth?: number; context?: boolean; foot?: boolean; name?: string;
}
export interface Stop {
  id: string; name: string; point: Point; mapPoint: Point; x: number; y: number;
  heading: number; buildingId?: string; pitch?: number; distance?: number;
  explicitCamera?: "eye"; mapMarker?: boolean; floor?: number;
}

export const campusOutline = osm.campusOutline as Point[];
export const projection = osm.projection;
export const bounds = { width: 1202, height: 1142 };
export const center: Point = [610, 570];
export const points = Object.fromEntries(Object.entries(osm.points)
  .map(([id, [x, z]]) => [id, [x!, z!] as Point]));
const angle = Math.atan(0.318);
export const east: Point = [Math.cos(angle), -Math.sin(angle)];
export const south: Point = [-east[1], east[0]];
const origin: Point = [552.7, 501.8];

// 基于天空之镜西北角和水池长边的局部坐标。建筑、铺装和步行共用这套定位。
export const site = (u: number, v: number): Point =>
  [origin[0] + east[0] * u + south[0] * v, origin[1] + east[1] * u + south[1] * v];
export const local = ([x, z]: Point): Point => [
  (x - origin[0]) * east[0] + (z - origin[1]) * east[1],
  (x - origin[0]) * south[0] + (z - origin[1]) * south[1],
];
export const rect = (u: number, v: number, endU: number, endV: number): Point[] =>
  [site(u, v), site(endU, v), site(endU, endV), site(u, endV)];

export function midpoint(ring: Point[]): Point {
  return ring.reduce<Point>((sum, p) => [sum[0] + p[0] / ring.length, sum[1] + p[1] / ring.length], [0, 0]);
}

// 主楼总包络包含塔楼几何。保留包络负责基座碰撞，各座保留独立平面与标高。
const data: Record<string, [BuildingKind, number, number?, string?]> = {
  "741597038": ["main", 9, 2, "沙河主楼一期"],
  "741597039": ["main", 60, 10, "沙河主楼 B 座"],
  "741597040": ["main", 60, 10, "沙河主楼 A 座"],
  "657921301": ["main", 9, 2, "沙河主楼二期"],
  "751510905": ["main", 54, 10, "沙河主楼 C 座"],
  "741597042": ["main", 54, 10, "沙河主楼 D 座"],
  "751510906": ["main", 9, 2, "沙河主楼 E 座"],
  "741597041": ["main", 54, 10, "沙河主楼 F 座"],
  "741602101": ["library", 32, 6, "沙河校区图书馆"],
  "439439981": ["academic", 20, 5, "教学 3 号楼"],
  "439439982": ["academic", 20, 5, "教学 4 号楼"],
  "439439983": ["academic", 20, 5, "教学 5 号楼"],
  "439439984": ["academic", 20, 5, "教学 1 号楼"],
  "439439985": ["academic", 20, 5, "教学 2 号楼"],
  "439440004": ["lab", 15, 3, "工训中心"],
  "439440005": ["lab", 17, 4],
  "439440011": ["gym", 22, 3, "沙河综合馆 · 咏曼剧场"],
  "446354611": ["dining", 16, 3, "东区食堂"],
  "446354612": ["dining", 11, 2, "东区综合服务中心"],
  "1016272095": ["dining", 17, 3, "西区食堂"],
  "857421266": ["utility", 7, 2, "沙河近邻宝"],
};

const officialIds = new Set(["741597039", "741597040", "751510905", "741597042", "741597041", "741602101"]);
export const buildings: Building[] = osm.buildings.map((item) => {
  const defaultKind = item.building === "apartments" ? "housing" :
    item.name?.startsWith("实") ? "lab" : item.building === "university" ? "academic" : "utility";
  const [kind, height, floors, name] = data[item.id] ?? (
    defaultKind === "housing" ? ["housing", item.id.startsWith("101") ? 33 : 27, item.id.startsWith("101") ? 10 : 8] :
    defaultKind === "lab" ? ["lab", 17, 4] : defaultKind === "academic" ? ["academic", 9, 2] : ["utility", 6, 1]
  );
  return {
    id: item.id, name: name ?? item.name, kind, points: item.points as Point[], height, floors: floors ?? 1,
    evidence: officialIds.has(item.id) ? "official" : item.id !== "1016272095" && item["building:levels"] ? "levels" : "estimated",
  };
});

const areasById = new Map(osm.areas.map((area) => [area.id, area.points as Point[]]));
// OSM 将游泳馆和室内跑廊标为地面场地，校方场馆说明确认它们是综合馆的室内体量。
buildings.push(
  { id: "439440012", name: "综合馆游泳馆", kind: "gym", points: areasById.get("439440012")!, height: 12, floors: 2, evidence: "estimated" },
  { id: "439440013", name: "综合馆室内跑廊", kind: "gym", points: areasById.get("439440013")!, height: 8, floors: 1, evidence: "estimated" },
);
function addBuilding(id: string, name: string, kind: BuildingKind, height: number, floors: number,
  evidence: Building["evidence"], ring: Point[]) {
  buildings.push({ id, name, kind, height, floors, evidence, points: ring });
}

// 公开总图和工程介绍给出西区的相对布局。科研组团按校方 180×120 米设计尺度还原，
// 单翼尺寸、裙房边线、学生社区连接段按公布平面估算。
addBuilding("research-podium", "一至四号楼公共裙房", "modern", 9.8, 2, "estimated", [
  site(-406, 181), site(-314, 181), site(-314, 217), site(-293, 217),
  site(-293, 344), site(-330, 344), site(-330, 354), site(-409, 354),
]);
addBuilding("research-1", "一号楼", "modern", 45, 10, "official", rect(-406, 183, -365, 244));
addBuilding("research-2", "二号楼", "modern", 45, 10, "official", rect(-359, 181, -304, 213));
addBuilding("research-3", "三号楼", "modern", 45, 10, "official", rect(-328, 297, -289, 345));
addBuilding("research-4", "四号楼", "modern", 45, 10, "official", rect(-409, 296, -367, 358));

addBuilding("dorm-10", "学生 10 公寓", "housing", 32, 10, "levels", [
  site(-420, -89), site(-284, -89), site(-284, -30), site(-307, -30),
  site(-307, -66), site(-398, -66), site(-398, -31), site(-420, -31),
]);
addBuilding("building-8", "八号楼", "modern", 45, 13, "official", rect(-270, -119, -242, -93));
addBuilding("dorm-11", "学生 11 公寓", "housing", 35, 11, "estimated", [
  site(-301, -337), site(-173, -337), site(-173, -301), site(-197, -301),
  site(-197, -315), site(-273, -315), site(-273, -264), site(-301, -264),
]);
addBuilding("vision", "沙河唯实", "modern", 26, 7, "estimated", [
  site(-303, -252), site(-199, -252), site(-199, -294), site(-159, -294),
  site(-159, -240), site(-204, -240), site(-204, -230), site(-303, -230),
]);

// 2026 年 4 月封顶照片与 12 月围挡平面图。保留施工状态，外轮廓按导览图估算。
addBuilding("research-5", "五号楼（在建）", "construction", 45, 10, "official", rect(-359, 91, -311, 132));
addBuilding("research-6", "六号楼（在建）", "construction", 45, 10, "official", rect(-413, 43, -370, 113));
addBuilding("research-7", "七号楼（在建）", "construction", 45, 10, "official", rect(-411, 0, -347, 39));
addBuilding("wind-tunnel", "风洞实验室", "lab", 16, 3, "estimated", [
  site(-212, -93), site(-153, -93), site(-153, -84), site(-107, -84), site(-107, -48),
  site(-158, -48), site(-158, -45), site(-214, -45), site(-214, -56), site(-173, -56),
  site(-173, -75), site(-211, -75),
]);

export const library = {
  id: "741602101", left: 99.8, right: 170.4, north: 5.3, south: 109.4,
  arcade: 109.7, center: [140.0, 57.3] as Point, domeRadius: 12.6,
  // 西门是 v 范围，南北门是 u 范围。
  westDoor: [53.3, 63.7] as Point, southDoor: [129.5, 141.4] as Point,
  northDoor: [132, 141.5] as Point,
};

export const mirror = { center: [17.1, 57.7] as Point, radius: 7.4, left: 0.5, right: 34.1, north: 0.2, south: 116.2 };
export const mirrorBanks = ([[mirror.north, 55.6], [59.8, mirror.south]] as const)
  .map(([a, b]) => {
    const { left, right, center: [u, v], radius } = mirror;
    const north = b < v;
    const start = Math.asin(((north ? b : a) - v) / radius);
    const low = north ? Math.PI - start : start;
    const high = north ? 2 * Math.PI + start : Math.PI - start;
    const arc = Array.from({ length: 25 }, (_, i) => {
      const angle = high - (high - low) * i / 24;
      return site(u + radius * Math.cos(angle), v + radius * Math.sin(angle));
    });
    return north
      ? [site(left, a), site(right, a), site(right, b), ...arc, site(left, b)]
      : [site(left, a), ...arc, site(right, a), site(right, b), site(left, b)];
  });

export const track = { center: [445.1, 362.5] as Point, angle: 0.221, straight: 101, radius: 33.5, lanes: 8 };
export const sportsCourtBounds: [number, number, number, number][] = [
  [253, 219, 334, 311], [337, 219, 406, 264], [409, 219, 494, 258],
  [-73, -228, 15, -181],
];
// OSM 6924452127 指向教三东侧道路的东侧站台。模型以相邻路缘和站棚实拍定位。
const busStopPlatform = [241.45, 170.4, 247.0, 193.9] as const;
export const shaheBusStop = {
  platform: busStopPlatform,
  platformHeight: 0.141,
  parking: [239.65, 181.85] as const,
  alighting: [242.1, 177.2] as const,
  front: 242.83,
  back: 245.25,
  center: 181.85,
  // 图标落在候车站台的临街边缘，点选位置与铺装对齐。
  mapPoint: site(busStopPlatform[0], (busStopPlatform[1] + busStopPlatform[3]) / 2),
  view: [232.1, 181.65] as Point,
  columns: [-5.35, -3.22, -0.45, 3.87, 5.24],
  kiosks: [-3.35, -2.14, -0.91],
  widePanel: 1.68,
  benches: [[-7.09, -5.55], [4.15, 7.12]] as Point[],
};
export const mirrorPyramids = [-11.5, 45.7];
export const westWorks = [-419, -6, -294, 140] as const;
export const southGate = {
  v: 509, towers: [[-4.5, 9.4, 7.1], [9.6, 16.1, 10.2], [44, 16.1, 10.2], [58, 9.4, 7.1]],
  // 校车经西侧露天车道离校，接到高教园南三街的现有铺装。
  westDrive: [[2, 487.9], [1.8, 509], [1.8, 551.5]] as const,
};

export const areas: Area[] = osm.areas.filter(({ id }) =>
  !["439440012", "439440013", "741597024", "992742379"].includes(id),
).map((area) => ({ ...area, points: area.points as Point[] }));

areas.push(
  ...mirrorBanks.map((ring, index) => ({ id: "mirror-" + index, kind: "water", points: ring })),
  { id: "mirror-plaza", kind: "square", points: rect(-46, -35, 86, 122) },
  { id: "library-plaza", kind: "square", points: rect(92, -1, 188, 117) },
  { id: "bell-square", kind: "square", points: rect(-5, 227, 65, 384) },
  { id: "south-axis", kind: "square", points: rect(5, 381, 54, 509) },
  { id: "aviation-lawn", name: "航空航天博物馆沙河馆室外展区", kind: "park", points: rect(254, 133, 466, 207) },
  { id: "north-fields", kind: "park", points: rect(-93, -332, 181, -167) },
  { id: "west-courts", kind: "basketball", points: rect(...sportsCourtBounds[3]!) },
  { id: "west-works", kind: "construction", points: rect(...westWorks) },
);

export const roads: Road[] = osm.roads.map((road) => ({
  ...road,
  ...roadWidths[road.id],
  points: road.points as Point[],
}));
function addRoad(id: string, width: number, kind: string, coordinates: Point[]) {
  roads.push({ id, width, kind, points: coordinates.map(([u, v]) => site(u, v)) });
}
addRoad("library-west", 4.5, "path", [[92, -6], [92, 59], [92, 117]]);
addRoad("library-south", 5, "path", [[88, 113], [135, 113], [184, 113], [208, 132]]);
addRoad("library-north", 5, "path", [[89, -3], [136, -3], [189, -3]]);
addRoad("mirror-crossing", 4.2, "path", [[-32, 57.7], [17.1, 57.7], [67, 57.7], [96, 58.2]]);
addRoad("mirror-west", 4.5, "path", [[-8, -28], [-8, 122]]);
addRoad("mirror-east", 4.5, "path", [[42, -29], [42, 120]]);
addRoad("south-walk", 7, "path", [[23, 226], [22, 301], [23, 377], [27, 507]]);
addRoad("east-exhibition", 3, "path", [[250, 173], [273, 150], [343, 176], [400, 162], [460, 196]]);
addRoad("west-research-court", 5, "path", [[-323, 156], [-323, 176]]);
addRoad("blue-garden-loop", 2.2, "path", [[270, -154], [271, -307], [340, -307], [340, -235], [422, -235], [422, -151]]);
const approach = (id: string, name: string, u: number, v: number, gazeU: number, gazeV: number,
  extra: Partial<Stop> = {}): Stop => {
  const point = site(u, v), [aimX, aimZ] = site(gazeU, gazeV);
  const { buildingId } = extra;
  const building = buildings.find((row) => row.id === buildingId);
  const mapPoint = extra.mapPoint ?? (building ? midpoint(building.points) : site(gazeU, gazeV));
  return { id, name, point, mapPoint, x: mapPoint[0], y: mapPoint[1],
    heading: Math.atan2(point[0] - aimX, point[1] - aimZ), ...extra };
};

export const stops: Stop[] = [
  approach("mirror", "天空之镜", 17.1, 57.7, 16, -78, { pitch: 0.26, distance: 5, explicitCamera: "eye" }),
  approach("main", "沙河主楼", 16, -27, 16, -65, { buildingId: "741597038", pitch: 0.38 }),
  approach("library", "沙河校区图书馆", 152, 143, 130, 58, { buildingId: library.id, pitch: 0.56, explicitCamera: "eye" }),
  approach("library-west", "图书馆 · 西侧檐廊", 91, 58.3, 123, 58.3, {
    pitch: 0.40, explicitCamera: "eye", mapPoint: site(100, 58), mapMarker: false,
  }),
  approach("library-atrium", "图书馆 · 一层中庭", 139.55, 69.6, 140, 50, {
    pitch: 0.72, explicitCamera: "eye", mapPoint: site(136, 60), mapMarker: false,
  }),
  approach("library-dome", "图书馆 · 采光穹顶", 134.8, 66.7, 137, 53, {
    pitch: 1.04, explicitCamera: "eye", mapPoint: site(136, 60), mapMarker: false,
  }),
  approach("south-lake", "南湖", 44, 224, 49, 184, { pitch: 0.25 }),
  approach("bell", "大钟广场", 35, 341, 23.9, 328.8, { pitch: 0.33 }),
  approach("teaching", "教学区", 62, 248, 91, 275, { buildingId: "439439981" }),
  approach("labs", "实验楼群", -49, 174, -93, 185, { buildingId: "439439990" }),
  approach("research", "一至四号楼", -311, 163, -359, 247, { buildingId: "research-podium", pitch: 0.54, explicitCamera: "eye" }),
  approach("west-construction", "五至七号楼（在建）", -351, 153, -370, 58, {
    buildingId: "research-5", pitch: 0.49, explicitCamera: "eye",
  }),
  approach("west-garden", "西边花园", -216, 268, -245, 272),
  approach("west-dining", "西区食堂", -234, -157, -235, -201, { buildingId: "1016272095" }),
  approach("west-dorm", "西区学生公寓", -365, -235, -385, -202, { buildingId: "1016272092" }),
  approach("east-dining", "东区食堂", 440, -25, 463, -37, { buildingId: "446354611" }),
  approach("east-dorm", "东区学生公寓", 352, 12, 382, -28, { buildingId: "857421270" }),
  approach("west-courts", "西区球场", -78, -195, -32, -207),
  approach("blue-garden", "蓝园", 345, -230, 398, -246),
  approach("museum", "航空航天博物馆室外展区", 350, 149, 388, 180, { mapPoint: site(360, 173), pitch: 0.27 }),
  approach("stadium", "东区运动场", 473, 279, 421, 358, { mapPoint: site(445, 361), explicitCamera: "eye", pitch: 0.24 }),
  approach("gym", "沙河综合馆", 279, 338, 288, 386, { buildingId: "439440011" }),
  approach("courts", "东区球场", 252, 264, 282, 277, { mapPoint: site(309, 257) }),
  approach("bus-stop", "沙河校车站", ...shaheBusStop.view, shaheBusStop.front, shaheBusStop.center, {
    mapPoint: shaheBusStop.mapPoint, explicitCamera: "eye", pitch: 0.28,
  }),
  approach("gate-south", "南门", 26, 477, 27, 510, { mapPoint: site(26, 510), explicitCamera: "eye", pitch: 0.4 }),
  approach("gate-south-2", "南 2 门", 234, 484, 234, 507),
  approach("gate-east", "东门", 478, 123, 497, 117, { mapPoint: points["5756624141"] }),
  approach("gate-west", "西门", -395, 155, -422, 156, { mapPoint: points["5756624132"] }),
  approach("gate-north-2", "北 2 门", 235, -324, 237, -351, { mapPoint: points["5756624133"] }),
  approach("gate-north", "北门", -137, -333, -136, -357, { mapPoint: points["5756624134"] }),
];

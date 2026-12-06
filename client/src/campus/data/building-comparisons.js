import { additionalViews } from "./additional-views.js";
import { mappedDoors } from "./entrances.js";
import { projection } from "./geography.js";
import { heightEvidence } from "./height-evidence.js";
import { references } from "./references.js";
import { teachingPhotos } from "./teaching-photos.js";

const tour = "https://www.720yun.com/vr/b9ejzgwnvv6?s=";
const pano = (scene, title) => ({ kind: "pano", title, url: tour + scene });
const photo = (image, title, url = image) => ({ kind: "photo", image, title, url });
const archive = (entry) => photo(entry.photo, entry.title + " · " + entry.credit, entry.url);
const shot = (eye, aim, fov = 54) => ({ eye, aim, fov });
const adoption = {
  265004782: "https://www.thepaper.cn/newsDetail_forward_34327133",
  265004783: "https://www.thepaper.cn/newsDetail_forward_34327133",
  265003803: "https://www.thepaper.cn/newsDetail_forward_34327133",
  265003801: "https://www.thepaper.cn/newsDetail_forward_34327133",
  741501052: "https://zwb.buaa.edu.cn/info/1289/3243.htm",
  814254433: "https://zwb.buaa.edu.cn/info/1289/3243.htm",
};
const schoolPhotos = Object.fromEntries(Object.entries(adoption).map(([id, source]) => [
  id, [photo(teachingPhotos[id][0], teachingPhotos[id][1] + " · " + teachingPhotos[id][2], source)],
]));
const newMainStreet = pano(15110312, "校园南路 · 北门洞");
const alumniEntrance = pano(15110330, "校友之家 · 南入口");
const alumniPressPhoto = photo(
  "https://imagepphcloud.thepaper.cn/pph/image/213/35/205.jpg",
  "北京航空航天大学 · 校友之家改造后南入口",
  "https://m.thepaper.cn/newsDetail_forward_19643476",
);
const newMainRoof = {
  ...pano("15110309&ath=-14.354469438061539&atv=8.251859&fov=120", "楼顶 A · 朝向北侧门洞"),
  fixedAngle: true,
};
const northGateNight = photo(
  "https://zs.buaa.edu.cn/__local/2/5D/36/D79A613C2AE2CC156797D22ABBC_4A20B597_20625.jpg",
  "北航招生网 · 新主楼北门夜景",
  "https://zs.buaa.edu.cn/xxzl/xyfc.htm",
);
const newMainCourtArchive = archive(references.newmain);
const newMainStreetCorner = photo(
  "https://zhongwan.buaa.edu.cn/__local/9/D4/44/991F241802488DC1C56D6459D32_084E936C_11740.jpg",
  "中湾智地物业 · 学院路与校园南路转角",
  "https://zhongwan.buaa.edu.cn/info/1018/1278.htm",
);
const northDormSource = pano(15110303, "北区学生公寓 · 组团外景");
const northDormSource2 = pano(15110304, "北区学生公寓 2 · 庭院");
const northDormSource3 = pano(15110306, "北区学生公寓 3 · 庭院");
const librarySource = pano(15110302, "图书馆 · 南入口");
const libraryFacade = { ...photo(
  "https://xyh.buaa.edu.cn/__local/9/C7/B9/1E971A41035AFB6D688E14D654A_33276744_F7153.png",
  "北航校友会 · 图书馆南立面及求是广场",
  "https://xyh.buaa.edu.cn/info/1194/3319.htm",
), fit: "cover" };
const scienceFacade = { ...photo(
  "https://imagepphcloud.thepaper.cn/pph/image/213/35/268.jpg",
  "北京航空航天大学 · 逸夫科学馆改造后南立面",
  "https://m.thepaper.cn/newsDetail_forward_19643476",
), fit: "cover" };
const museumFacade = { ...archive(references.museum), fit: "cover" };
const poolFacade = pano(15110338, "游泳馆 · 北端圆拱玻璃与门厅");
const gymFacade = { ...photo(
  "https://rcssteap.buaa.edu.cn/__local/C/35/77/25E633233DC1746BE757CA0421A_BFCAEC97_496A8.jpg?e=.jpg",
  "北航 · 体育馆北侧观众入口",
  "https://rcssteap.buaa.edu.cn/zxsh/zxss.htm",
), fit: "cover" };
const secondSouth = photo(
  "https://imgpai.thepaper.cn/pphimage/20261025/6b8c15b8-8700-45d4-84e0-971eefceb7af.jpg",
  "北京航空航天大学 · 二号楼改造后南门及通高窗",
  "https://www.thepaper.cn/newsDetail_forward_34327133",
);
const oldMainSource = pano(15110324, "主楼 · 东向中轴");
const zhixingSource = pano(15110284, "知行楼 · 前庭");
const curated = {
  ...schoolPhotos,
  265004783: [...schoolPhotos[265004783], secondSouth],
  741501052: [pano(15110345, "五号楼南门 · 教学楼 1"), ...schoolPhotos[741501052]],
  88777864: [libraryFacade, librarySource, archive(references.library)],
  131835343: [poolFacade],
  190426330: [gymFacade, pano(15110339, "体育馆 · 秋景"), archive(references.gym)],
  190444425: [museumFacade, pano(15110340, "博物馆门口"), archive(additionalViews.museum[0])],
  190444424: [scienceFacade],
  190444295: [pano(15110289, "办公楼 · 正面广场"), photo(
    "https://imagepphcloud.thepaper.cn/pph/image/69/212/89.jpg",
    "北京航空航天大学 · 六号楼（办公楼）",
    "https://m.thepaper.cn/newsDetail_forward_7564307",
  )],
  190427995: [photo(
    "https://www.buaa.edu.cn/__local/7/1E/A6/9E389C639083AF3124624F472A0_095AC613_255EE.jpeg",
    "北航航味餐厅 · 东区食堂西南入口",
    "https://www.buaa.edu.cn/info/1065/1756.htm",
  ), photo(
    "https://5b0988e595225.cdn.sohucs.com/images/20190901/063cc84265044e53bf22e756082d7e86.jpeg",
    "东区食堂 · 2019 年幕墙与台阶",
    "https://www.sohu.com/a/337933978_773872",
  )],
  190427810: [photo(
    "https://news.buaa.edu.cn/__local/D/9C/DD/3A31DB4AA121F8EF2499C6D273B_86E96661_2B6E2.jpg",
    "北航新闻网 · 合一楼西侧",
    "https://news.buaa.edu.cn/info/1002/66110.htm",
  ), photo(
    "https://p7.itc.cn/q_70/images03/20210926/26ca55d91e064cae90a8d7ac3a97ed4c.jpeg",
    "北航 · 合一楼铭牌与浅灰窗格",
    "https://www.sohu.com/a/492156174_434501",
  )],
  265004775: [oldMainSource, archive(references.main)],
  265003797: [alumniEntrance, alumniPressPhoto],
  265006591: [zhixingSource, pano(15110285, "知行楼 · 秋景")],
  265006592: [zhixingSource, pano(15110285, "知行楼 · 秋景")],
  949452369: [northDormSource, northDormSource2, northDormSource3],
  1105974776: [northDormSource3, northDormSource, northDormSource2],
  1105974658: [pano(15110305, "北区食堂"), photo(
    "https://image.thepaper.cn/depository/image/11/654/553.jpg",
    "北航官方发布 · 北区食堂东南角及屋顶构架",
    "https://m.thepaper.cn/newsDetail_forward_2567683",
  )],
  553445438: [newMainStreet, newMainStreetCorner, newMainRoof, northGateNight],
  190563611: [newMainStreetCorner, newMainRoof],
  190563610: [newMainStreetCorner, newMainRoof],
  190562606: [archive(additionalViews.newmain[0]), newMainRoof, pano(15110317, "二层平台 1 · 向南看 D 座")],
  190562498: [newMainRoof, pano(15110320, "二层平台 4 · 景观步道")],
  190484072: [newMainRoof, pano(15110319, "二层平台 3 · 景观步道")],
  553445443: [newMainStreet, newMainRoof, northGateNight],
  553445440: [pano(15110317, "二层平台 1"), newMainRoof, newMainCourtArchive],
  "r7940925-p1": [newMainRoof, newMainStreet, newMainStreetCorner, northGateNight],
};
// 站位为按画面消失点和地图轮廓估计的相机坐标。所有角度采用固定 4:3 画幅。
// 屋顶 A 用近处 E/D 檐口、远处 F 转角和北门洞共同反算站位。
const roofOverview = {
  ...shot([903.92, 48.7, 785.3], [911.91, 30.44, 656.84], 106.74),
  range: 420,
  roll: 1.1,
  sunOffset: [-1080, 390, 240],
  lightLevels: [1.9, 3.0],
};
// 北门洞白天实景的 4:3 机位。拍摄时尚无同款台阶彩绘。
const northGate = {
  ...shot([933.319, 1.42, 579.682], [935.776, 16.601, 627.259], 110.247),
  roll: 0.047, stairArtwork: false, sunOffset: [338, 690, -452], lightLevels: [2.65, 2.3],
};
const court = {
  ...shot([941.4, 6.93, 647.6], [939.693, 3.988, 747.585], 105.838),
  // 原图日照在画面左上方，窗墙与铺地保留独立色样供比较。
  sunOffset: [274, 443, 610], lightLevels: [3.2, 2.1],
};
// 2007 年内庭原图通过门洞东侧四角及广场西南角回推机位。
const courtOblique = {
  ...shot([874.7, 26.5, 754.8], [913.65, 19.2, 709.75], 38.55),
  overcast: true,
};
const eyeViews = {
  88777864: { ...shot([684.36, 2.45, 371.24], [683.77, 12.75, 343.07], 65.93),
    roll: 0.31, trees: false, sunOffset: [0, 850, 165] },
  131835343: { ...shot([711.662, 2.1, 576.236], [687.873, 2.085, 629.133], 54),
    roll: -0.581, trees: false, sunOffset: [-480, 590, -420] },
  190426330: { ...shot([732.18, 2.5, 613.663], [755.556, 22.859, 662.684], 54.006),
    roll: 0.022, trees: false, sunOffset: [-500, 600, -450], overcast: true },
  190444425: { ...shot([847.6, 1.68, 568.8], [849.66, 10.15, 543.2], 54.7),
    roll: -0.85, trees: false, sunOffset: [-470, 550, 560] },
  190444424: { ...shot([794.424, 1.72, 573.9969], [793.0837, 2.5462, 544.0383], 59.4112),
    roll: 0.0176, verticalShift: 0.24155, trees: false, sunOffset: [-400, 540, 550] },
  265004775: shot([1004, 1.68, 265], [906, 11, 268], 47),
  265003797: {
    ...shot([871.325, 2.2, 57.257], [869.511, 17.758, 9.773], 112.488),
    roll: 0.489, sunOffset: [-288, 690, 520],
  },
  190444295: shot([685, 1.68, 514], [684, 8.8, 467], 63),
  190427995: shot([566.3, 1.68, 534.6], [565.8, 3.7, 522.7], 52),
  190427810: shot([317, 1.68, 445], [323, 4, 490], 62),
  265004782: { ...shot([948, 1.57, 350.55], [948.96, 9.35, 379.5], 57.5),
    verticalShift: 0.014, trees: false, sunOffset: [-95, 460, -450], lightLevels: [2.15, 1.03], range: 150 },
  265004783: { ...shot([821.15, 0.9, 356.68], [808.61, 11.6, 381.75], 63.5),
    roll: -1.11, trees: false, sunOffset: [-360, 530, -600], lightLevels: [2.1, 1.1], range: 150 },
  265003803: { ...shot([946.23, 2.3, 207.39], [944.005, 10.16, 178.53], 45.61),
    verticalShift: -0.186, trees: false, sunOffset: [-180, 580, 450] },
  265003801: { ...shot([809.2, 1.65, 207.55], [807.75, 8.75, 177.82], 41.5),
    verticalShift: -0.075, trees: false, sunOffset: [-145, 530, 570], lightLevels: [2.0, 1.25] },
  741501052: shot([674, 1.68, 214], [674, 8.7, 170], 58),
  814254433: shot([664, 1.68, 151], [630, 8.8, 118], 58),
  265006591: shot([608.15, 1.68, 447.7], [585, 6.6, 443.5], 64),
  1105974658: shot([380, 1.68, 184], [356.5, 7.5, 148], 64),
  553445438: shot([1008, 4, 548], [1010, 23, 623], 57),
  190563611: shot([1119, 30, 589], [1021, 22, 672], 52),
  190563610: shot([1138, 27, 659], [1028, 23, 741], 50),
  190562606: shot([942, 6.93, 695], [941, 24, 764], 63),
  190562498: shot([946, 39, 738], [849, 25, 752], 50),
  190484072: shot([918, 35, 721], [849, 24, 688], 50),
  553445443: shot([866, 3, 556], [861, 23, 623], 57),
  553445440: court,
  "r7940925-p1": roofOverview,
};
const ensemble = new Set([
  "190563611", "190563610", "190562498", "190484072", "265006592",
  "949452369", "1105974776", "r7940925-p1",
]);
const overviewIds = new Set(["553445438", "553445443", "r7940925-p1", "553445440"]);
const obliqueCourtIds = new Set([...overviewIds, "190563611"]);
const primaryReferences = {
  88777864: libraryFacade,
  131835343: poolFacade,
  190426330: gymFacade,
  190444425: museumFacade,
  190444424: scienceFacade,
  265004782: schoolPhotos[265004782][0],
  265004783: schoolPhotos[265004783][0],
  265003803: schoolPhotos[265003803][0],
  265003801: schoolPhotos[265003801][0],
  265003797: alumniEntrance, "r7940925-p1": newMainRoof, 553445440: curated[553445440][0],
};
export const referenceCoverage = {
  direct: "立面实拍",
  context: "组团或局部可见",
  map: "轮廓资料",
};

function satelliteView(x, z, width, depth) {
  const span = Math.max(40, width * 1.17, depth * 1.37);
  const halfWidth = (span * 4) / 6;
  const halfHeight = span / 2;
  const lon = (offset) => (projection.originLon + offset / projection.metersPerDegreeLon).toFixed(7);
  const lat = (offset) => (projection.originLat - offset / projection.metersPerDegreeLat).toFixed(7);
  const params = new URLSearchParams({
    bbox: [lon(x - halfWidth), lat(z + halfHeight), lon(x + halfWidth), lat(z - halfHeight)].join(","),
    bboxSR: "4326",
    imageSR: "3857",
    size: "960,720",
    format: "jpg",
    f: "image",
  });
  const url = "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?" + params;
  return {
    label: "正北朝上 · 卫星屋面校核",
    eye: [x, 230, z],
    aim: [x, 0, z],
    span,
    trees: false,
    reference: {
      ...photo(url, "Esri World Imagery · 顶视影像"),
      credit: "Esri, Vantor, Earthstar Geographics, and the GIS User Community",
    },
  };
}

export function comparisonFor(building) {
  const photos = curated[building.id] ?? [];
  const coverage = photos.length ? (ensemble.has(building.id) ? "context" : "direct") : "map";
  const feature = building.id.startsWith("r") ? "relation/7940925" : "way/" + building.id;
  return {
    coverage,
    photos,
    footprint: "https://www.openstreetmap.org/" + feature,
    height: heightEvidence[building.id],
  };
}

function inside(ring, x, z) {
  let yes = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [a, b] = ring[i], [c, d] = ring[j];
    if ((b > z) !== (d > z) && x < a + ((c - a) * (z - b)) / (d - b)) yes = !yes;
  }
  return yes;
}

export function fixedBuildingViews(building, campus) {
  const xs = building.points.map(([x]) => x), zs = building.points.map(([, z]) => z);
  const x = (Math.min(...xs) + Math.max(...xs)) / 2;
  const z = (Math.min(...zs) + Math.max(...zs)) / 2;
  const width = Math.max(...xs) - Math.min(...xs);
  const depth = Math.max(...zs) - Math.min(...zs);
  const span = Math.hypot(width, depth);
  const height = building.height;
  const aim = [x, height * 0.47, z];
  const distance = Math.max(16, span * 0.83, height * 1.55);
  const neighbors = campus.filter((b) => b.id !== building.id && b.points.some(([u, v]) =>
    Math.abs(u - x) < distance + 90 && Math.abs(v - z) < distance + 90));
  const door = mappedDoors[building.id]?.[0];
  const heading = door ? (door[2] * Math.PI) / 180 : width >= depth ? 0 : Math.PI / 2;
  const candidates = [0, 1, -1, 2, -2, 3, -3, 4].map((step) => {
    const bearing = heading + step * Math.PI / 4;
    const eye = [
      x + Math.sin(bearing) * distance,
      Math.max(2.4, height * 0.59, distance * 0.2),
      z + Math.cos(bearing) * distance,
    ];
    let score = Math.abs(step) * 2;
    // 选择主体受遮挡较少的方向。忽略目标楼边界内部的最后一段。
    for (const fraction of [0, 0.15, 0.3, 0.45, 0.6]) {
      const u = eye[0] + (x - eye[0]) * fraction;
      const v = eye[2] + (z - eye[2]) * fraction;
      const y = eye[1] + (aim[1] - eye[1]) * fraction;
      if (neighbors.some((b) => b.height >= y && inside(b.points, u, v))) score += 12;
    }
    return { eye, score };
  });
  candidates.sort((a, b) => a.score - b.score);
  const front = eyeViews[building.id] ?? { ...shot(candidates[0].eye, aim, 49), trees: false };
  const raised = {
    ...shot([x + distance * 0.75, Math.max(20, height + distance * 0.66), z + distance * 0.72], aim, 54),
    trees: false,
  };
  const views = [
    { label: eyeViews[building.id] ? "实景对照机位" : "外部固定机位", ...front,
      reference: primaryReferences[building.id] },
    { label: "东南高位 · 看轮廓与屋面", ...raised },
  ];
  if (building.id === "265004783") views.push({
    label: "南门 · 三条通高窗",
    ...shot([814.83, 1, 415.27], [814.04, 7.95, 386.2], 55),
    verticalShift: 0.018, trees: false, sunOffset: [-310, 510, 350], reference: secondSouth,
  });
  if (overviewIds.has(building.id)) views.push(
    { label: "楼顶 A · 看北侧门洞", ...roofOverview, reference: newMainRoof },
    { label: "北门洞 · 十至十一层 H 区", ...northGate, reference: newMainStreet },
    { label: "二层平台 · 向南看中轴", ...court, reference: curated[553445440][0] },
  );
  if (obliqueCourtIds.has(building.id)) views.push({
    label: "西南高位 · 内庭与门洞（2007 年实拍）",
    ...courtOblique,
    reference: newMainCourtArchive,
  });
  views.push(satelliteView(x, z, width, depth));
  return views;
}

// New Main Building, Beihang Xueyuan Road campus. Local east/south metres.
// Footprints © OpenStreetMap contributors (ODbL 1.0), see ../GEOGRAPHY.md.
// The north portal runs from the campus road to the open courtyard, between G and A.
// The podium omits the entire portal, courtyard and seven tower footprints.
// Split into simple rings along tower cutouts for stable triangulation.
export const podiumParts = [
  {"points":[[825.2423,675.45],[828.1329,675.45],[827.5,649.8],[867.5,648.8],[868.1575,675.45],[873.4817,675.45],[872.6,648.3],[900.7765,646.746],[900.7,644.5],[827.6,646.8],[826.6,614.6],[899.6,612.2],[899.3638,605.2633],[822.8,608.0]],"holes":[]},
  {"points":[[1046.6,600.0],[971.4174,602.6876],[971.6,608.0],[1043.9,605.6],[1044.9,637.6],[972.7,640.0],[972.8493,644.3435],[1001.6,644.2],[1002.6022,675.45],[1006.2373,675.45],[1005.4,642.6],[1043.5,641.6],[1044.3615,675.45],[1049.3319,675.45]],"holes":[]},
  {"points":[[1049.3319,675.45],[1044.3615,675.45],[1045.2,708.4],[1007.1,709.3],[1006.2373,675.45],[1002.6022,675.45],[1003.8,712.8],[1004.5,735.8],[1005.0,748.9],[978.2561,749.75],[1008.3462,749.75],[1007.8,714.0],[1044.9,713.5],[1045.4546,749.75],[1052.0223,749.75]],"holes":[]},
  {"points":[[873.4817,675.45],[868.1575,675.45],[869.2,717.7],[829.2,718.7],[828.1329,675.45],[825.2423,675.45],[827.9326,749.75],[829.7802,749.75],[829.3,721.3],[869.2,720.6],[869.692,749.75],[875.8945,749.75]],"holes":[]},
  {"points":[[1052.0223,749.75],[1045.4546,749.75],[1045.7981,772.2],[1052.8351,772.2]],"holes":[]},
  {"points":[[1008.3462,749.75],[978.2561,749.75],[876.0,753.0],[875.8945,749.75],[869.692,749.75],[870.0709,772.2],[876.1636,772.2],[875.8,756.7],[1005.1,753.6],[1005.5364,772.2],[1008.6892,772.2]],"holes":[]},
  {"points":[[829.7802,749.75],[827.9326,749.75],[828.7455,772.2],[830.1591,772.2]],"holes":[]},
  {"points":[[1053.4,787.8],[1052.8351,772.2],[1045.7981,772.2],[1046.0,785.4],[1008.9,786.0],[1008.6892,772.2],[1005.5364,772.2],[1005.9,787.7],[876.6,790.8],[876.1636,772.2],[870.0709,772.2],[870.4,791.7],[830.5,792.4],[830.1591,772.2],[828.7455,772.2],[829.6,795.8],[941.5,791.8]],"holes":[]},
];

// Engineering records report a 56.7 × 32.4 m steel truss and installation at 41 m.
// The two OSM tower façades lie ~72 m apart. This strip includes their approximate
// connecting end sections; the Beijing construction chronicle places the double-storey truss at 37 m.
// https://zjw.beijing.gov.cn/bjjs/gcjs/sznj/zjcg/sz/10934391/2021020215490162055.pdf#page=73
// The two-storey link is overhead. Its ground projection is walkable.
export const northBridge = {
  points: [[899.6,612.2],[971.6,608.0],[972.7,640.0],[900.7,644.5]],
  baseHeight: 37,
  height: 48,
};

// 马波《形式源于功能——北航新主楼的建设理念》记录门洞净宽约 57 米。
// 两侧门墩位于原 OSM 塔座和门洞净宽之间。南北边分别以整桥中心内切。
// https://www.51wendang.com/doc/8dd04cda99eef0e57c20aec4
const [nw, ne, se, sw] = northBridge.points;
function openingEdge(west, east) {
  const length = Math.hypot(east[0] - west[0], east[1] - west[1]);
  const inset = (1 - 57 / length) / 2;
  const at = (t) => west.map((value, i) => value + (east[i] - value) * t);
  return [at(inset), at(1 - inset)];
}
const [openingNW, openingNE] = openingEdge(nw, ne);
const [openingSW, openingSE] = openingEdge(sw, se);
export const northPortal = [openingNW, openingNE, openingSE, openingSW];
export const northPortalSupports = [
  { points: [nw, openingNW, openingSW, sw], height: northBridge.baseHeight },
  { points: [openingNE, ne, se, openingSE], height: northBridge.baseHeight },
];

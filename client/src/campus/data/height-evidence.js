// Above-ground storeys. A missing metric height is intentionally left null.
const fifthBuildingProject = "https://zwb.buaa.edu.cn/info/1248/3242.htm";
const northDormitories = "https://zwb.buaa.edu.cn/info/1308/3500.htm";

export const heightEvidence = {
  88777864: {
    meters: null,
    modelHeight: 31.1,
    levels: 6,
    url: "https://news.buaa.edu.cn/info/1010/52337.htm",
    title: "北航新闻网 · 学院路校区图书馆一至六层（模型檐高由双视角照片估算）",
  },
  190426330: {
    meters: null,
    modelHeight: 22.9,
    url: "https://www.tsinghua.edu.cn/info/2028/78497.htm",
    title: "中国教育报 · 北航体育馆外檐 19.5 米（模型最高点 22.9 米为估算）",
  },
  131835343: {
    meters: null,
    modelHeight: 11.35,
    url: "https://www.720yun.com/vr/b9ejzgwnvv6?s=15110338",
    title: "北航《漫校园》· 游泳馆圆拱屋面（照片比例估算）",
  },
  265004782: {
    meters: null,
    modelHeight: 16.4,
    levels: 4,
    url: "https://xyh.buaa.edu.cn/__local/2/5A/F1/9BF8A3D589B9889E11031BDE062_32AFCFCC_23F7430.pdf#page=36",
    title: "北航校友会《北航学人》· 一号楼（原飞机系楼）",
  },
  265004783: {
    meters: null,
    levels: 4,
    modelHeight: 16.4,
    url: "https://www.thepaper.cn/newsDetail_forward_34327133",
    title: "北京航空航天大学官方澎湃号 · 一号楼与二号楼",
  },
  265003803: {
    meters: 17.1,
    levels: 4,
    url: "https://zwb.buaa.edu.cn/info/1298/3244.htm",
    title: "北航总务部 · 学院路校区三号楼改造项目",
  },
  265003801: {
    meters: null,
    modelHeight: 16,
    levels: 4,
    url: "https://zwb.buaa.edu.cn/info/1538/5263.htm",
    title: "北航总务部 · 四号楼改造（中央主体四层，东西翼三层）",
  },
  741501052: {
    meters: null,
    modelHeight: 17.8,
    levels: 4,
    url: fifthBuildingProject,
    title: "北航总务部 · 五号楼与第一馆建设项目（五号楼）",
  },
  814254433: {
    meters: null,
    modelHeight: 22.1,
    levels: 5,
    url: fifthBuildingProject,
    title: "北航总务部 · 五号楼与第一馆建设项目（第一馆）",
  },
  265003797: {
    meters: 19.5,
    levels: 6,
    url: "https://zwb.buaa.edu.cn/info/1361/3983.htm",
    title: "北航总务部 · 校友之家（原北配楼屋面标高，改造时打通五、六层）",
  },
  949452369: {
    meters: null,
    levels: 7,
    url: northDormitories,
    title: "北航总务部 · 新北区学生公寓建设实录（南栋，学生13公寓）",
  },
  1105974776: {
    meters: null,
    levels: 7,
    url: northDormitories,
    title: "北航总务部 · 新北区学生公寓建设实录（北栋，学生15公寓）",
  },
  1105974658: {
    meters: null,
    levels: 3,
    url: "https://m.thepaper.cn/newsDetail_forward_2567683",
    title: "北京航空航天大学官方澎湃号 · 新北区建设项目（北区食堂）",
  },
  190444295: {
    meters: null,
    levels: 5,
    modelHeight: 17.8,
    url: "https://www.720yun.com/vr/b9ejzgwnvv6?s=15110289",
    title: "北航漫校园 · 办公楼正面可见五层，米数据照片估算",
  },
  190444424: {
    meters: null,
    modelHeight: 21.2,
    levels: 5,
    url: "https://m.thepaper.cn/newsDetail_forward_19643476",
    title: "北航官方澎湃号 · 逸夫科学馆竣工照片（以地图面宽估算檐高）",
  },
  190427034: {
    meters: null,
    levels: 2,
    modelHeight: 7.7,
    url: "https://xyy.buaa.edu.cn/info/1104/2796.htm",
    title: "北航校医院 · 主体为两层工字形，北侧另有三层",
  },
  1105978634: {
    meters: null,
    lowerBoundLevels: 20,
    modelHeight: 57,
    url: "https://sqb.buaa.edu.cn/info/1035/1581.htm",
    title: "北航社区办 · 108 楼有第二十层，模型檐高待核",
  },
  1105978636: {
    meters: null,
    modelHeight: 57,
    url: "https://sqb.buaa.edu.cn/info/1035/1581.htm",
    title: "北航社区办 · 109 楼与 108 楼同列高层住宅，模型暂按相近体量估计",
  },
};

export function applyHeightEvidence(buildings) {
  for (const building of buildings) {
    const source = heightEvidence[building.id];
    if (!source) continue;
    if (source.meters != null) {
      building.height = source.meters;
      building.heightSource = "height";
    } else if (building.heightSource !== "height") {
      building.height = source.modelHeight ?? Number((source.levels * 3.3).toFixed(1));
      building.heightSource = source.levels ? "levels" : "estimated";
    }
    if (source.levels) building.levels = source.levels;
  }
}

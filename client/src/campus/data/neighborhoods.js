import {shopViews} from "../places/drinks.js";
import { rackStop } from "../../basketball/ball-rack.ts";
import { liftPoint } from "../places/north/dorm13-plan.ts";
import { southTwentyViews } from "../places/south-twenty/plan.ts";
import { fourViews } from "../places/teaching/teaching-four.js";
import { firstHallViews } from "../places/teaching/first-hall.js";
import { teachingPairViews } from "../places/teaching/teaching-pair.js";
import { courtFenceViews } from "../places/court-fences.js";
import { newMainRoofHeight } from "../places/newmain/newmain-stairs.js";
import { newMainBusStopView, newMainBusStopCloseViews } from "../places/newmain/newmain-bus-stop-plan.ts";
import { tdCourse, tdStations } from "../places/td-course.js";
import { mainFrontViews } from "../places/main/main-front-plan.js";
import { oldMainViews } from "../places/main/old-main-plan.ts";
import { libraryFrontViews } from "../places/library-frontage.js";
import {
  fiveAisle, fiveGradeHalfStorey, fiveMarketFloor,
  fiveMarketHallView, fiveNorthMarketEntrance, marketYaw,
} from "../places/student-five/student-five-market-plan.js";
import { fiveLobbyHeading, fiveLobbyInside, fiveLobbyOutside } from "../places/student-five/student-five-lobby.js";
import {
  fiveElevatorHeading,
  fiveElevatorPoint,
  fiveFacilities,
  fiveResidenceHeight,
  fiveRoom518,
  fiveRoom518View,
  fiveRoomHeading,
  fiveRoomPoint,
  fiveWorld,
  fiveYaw,
} from "../places/student-five/student-five-plan.js";
import { northPlazaViews, dormB1Views, northDormPoint } from "../places/north/north-plaza.js";
import { heyiViews } from "../places/heyi-complex.js";
import { zhixingDoorView, zhixingFloor, zhixingStreetView } from "../places/zhixing/zhixing-plan.js";
import {
  decks as grandstandDecks, entryRun as grandstandEntryRun, grandstandFrame, grandstandPoint,
} from "../places/stadium/grandstand-plan.ts";

const bakeryPoint = [565.4, 532.8];
const [marketEntryX, marketEntryZ] = fiveNorthMarketEntrance.outside;

function arborViews(x,z){
  return [
    {label:"正面看主路",point:[x,z+3.7],heading:0,pitch:.32},
    {label:"向左看花廊",point:[x,z],heading:Math.PI/2,pitch:.34},
    {label:"向右看花廊",point:[x,z],heading:-Math.PI/2,pitch:.34},
  ];
}
const southArbor=arborViews(454.4,341),northArbor=arborViews(449.9,250);
export const neighborhoodViews = [
  {id:"garden-circle",name:"绿园 · 中央圆坪",category:"绿园",point:[453,315],heading:.05,pitch:.44,explicitCamera:"eye",detail:"沿南北主路走到雪松下，顺环形铺装绕过树池。景观尺度为估算。"},
  {id:"garden-south-hut",name:"绿园 · 南花廊",aliases:"南亭 小亭子 藤架",category:"绿园",...southArbor[0],explicitCamera:"eye",detail:"白色方柱托着木格栅，路口可向左右穿行。位置和长度为估算。"},
  {id:"garden-north-hut",name:"绿园 · 北花廊",aliases:"北亭 小亭子 藤架",category:"绿园",...northArbor[0],explicitCamera:"eye",detail:"沿主路向南可到中央圆坪。两处花廊暂按同一组实景照片绘制。"},
  ...shopViews,
  {
    id: "741501052",
    name: "五号楼",
    category: "教学区 · 实验楼",
    aliases: "五号教学楼 北区5号楼 先进制造和空天材料实验楼",
    point: [671.99, 204.1],
    heading: 0.028,
    pitch: 0.48,
    shotCamera: "eye",
    detail:
      "站在南侧可以看到五号楼工字形的两翼、两层通高门廊和四层立面。楼北与第一馆共同围成庭院。",
    source: "https://zwb.buaa.edu.cn/info/1289/3243.htm",
  },
  {
    id: "814254433",
    name: "第一馆",
    category: "教学区 · 实验楼",
    aliases: "一馆 北区实验楼",
    ...firstHallViews.corner,
    pitch: 0.53,
    shotCamera: "eye",
    detail: "第一馆位于五号楼西翼北侧，东面朝向组团庭院。它采用五层矩形体量。",
    source: "https://zwb.buaa.edu.cn/info/1289/3243.htm",
  },
  {
    id: "lab-court",
    name: "五号楼北庭院",
    category: "教学区 · 景观庭院",
    point: [697.7, 148.1],
    heading: 2.01,
    pitch: 0.22,
    shotCamera: "eye",
    detail:
      "从第一馆往南，沿院内小路可走到五号楼。铺地间设置木色坐凳、花池和庭院灯。",
    source: "https://zwb.buaa.edu.cn/info/1289/3243.htm",
  },
  {
    id: "265004782",
    name: "一号楼",
    category: "教学区 · 历史建筑",
    point: [947.7, 346.3],
    heading: -3.1,
    pitch: 0.49,
    shotCamera: "eye",
    detail:
      "北门挑檐下可以看见红色椽头和层层出挑的斗拱。门旁玻璃罩里保留着一九五三年的奠基石。",
    source: "https://www.thepaper.cn/newsDetail_forward_34327133",
  },
  {
    id: "265004783",
    name: "二号楼",
    category: "教学区 · 历史建筑",
    point: [812.1, 354.5],
    heading: -3.1,
    pitch: 0.46,
    shotCamera: "eye",
    detail:
      "从校园中路看北门，六根方柱托起水平叠檐。绕到南侧，可见三组竖向长窗。",
    source: "https://www.thepaper.cn/newsDetail_forward_34327133",
  },
  {
    id: "td-line",
    name: "TD线北入口",
    aliases: "体锻 体能锻炼走廊 TD线路",
    point: tdCourse.entranceView,
    category: "运动 · 体能锻炼走廊",
    camera: "eye",
    heading: tdCourse.entranceHeading,
    pitch: 0.3,
    detail: "从北口按 F 开始六关挑战，也可沿东侧步道参观十项器械。",
    source: "https://www.thepaper.cn/newsDetail_forward_9650942",
  },
  {
    id: "td-pools",
    name: "TD线跳跃水池",
    point: tdStations[6].view,
    category: "运动 · 体能锻炼走廊",
    camera: "eye",
    heading: 1.85,
    pitch: 0.08,
    detail: "走廊第七项是跳跃水池。可以沿东侧经过两处水池，继续走向翻越板墙。",
    source: "https://www.thepaper.cn/newsDetail_forward_9650942",
  },
  {
    id: "td-exit",
    name: "TD线南出口",
    point: tdCourse.exitView,
    category: "运动 · 体能锻炼走廊",
    camera: "eye",
    heading: tdCourse.exitHeading,
    pitch: 0.28,
    detail: "南口内是最后一项登上攀下台，向北可回望整条走廊。",
    source: "https://www.thepaper.cn/newsDetail_forward_9650942",
  },
  {
    id: "newmain-north",
    name: "新主楼北立面",
    category: "教学 · 新主楼",
    aliases: "新主楼外观 校园南路 连桥 A座 G座",
    point: [938.9, 572.4],
    heading: -3.03,
    pitch: 0.26,
    overviewDistance: 100,
    detail: "从校园南路望向 A 座、G 座和高位连桥，向南可进入北侧前庭。",
    source: "https://hibuaa.com/",
  },
  {
    id: "newmain-bus-stop",
    name: "新主楼校车站",
    category: "教学 · 新主楼",
    aliases: "学院路校车站 两校区班车 沙河 A座北门 智慧校车",
    ...newMainBusStopView,
    detail: "新主楼 A 座北侧是学院路与沙河两校区校车的乘车点。站台设有候车亭、电子站牌和两条排队通道。",
  },
  {
    id: "newmain-stairs",
    name: "新主楼北侧大台阶",
    aliases: "新主楼楼梯 新主楼大台阶 A座 G座",
    point: [940.8, 616.1],
    floor: 0.45,
    heading: -3.105,
    pitch: 0.33,
    camera: "eye",
    category: "教学 · 新主楼",
    detail:
      "从A、G座之间向南，穿过连体楼下的前庭，大台阶一直上到二层中央广场。",
    source: "https://rse.buaa.edu.cn/info/1122/4084.htm",
  },
  {
    id: "newmain-plaza",
    name: "新主楼二层中央广场",
    overviewDistance: 48,
    point: [943.3, 684],
    floor: newMainRoofHeight,
    heading: -2.87,
    pitch: 0.17,
    camera: "eye",
    category: "教学 · 新主楼",
    detail:
      "会议中心上方是露天广场。沿花池之间的步道可以走到连桥，再沿北侧大台阶下楼。",
    source: "https://yzb.buaa.edu.cn/kaochangjiaoshishiyi2019.pdf#page=11",
  },
  rackStop,
  {
    id: "court-north",
    name: "篮球场北门",
    ...courtFenceViews.north,
    category: "运动 · 篮球场",
    detail: "深绿色菱形围网在北侧留有通行口。沿网内向南，西侧另有三处开口。",
    source: "https://news.buaa.edu.cn/info/1004/57418.htm",
  },
  {
    id: "court-east",
    name: "篮球场东侧铁门",
    ...courtFenceViews.east,
    category: "运动 · 篮球场",
    detail: "东侧双扇门在地理记录中为锁闭状态。沿外侧向北走，可由北门进入。",
    source: "https://www.openstreetmap.org/way/190426948",
  },
  ...dormB1Views,
  ...southTwentyViews,
  ...mainFrontViews,
  ...oldMainViews,
  ...Object.values(libraryFrontViews).map((v) => ({
    ...v,
    category: "教学区 · 图书馆",
    source: "https://xyh.buaa.edu.cn/info/1194/3319.htm",
    detail:
      "图书馆南门面向求是广场。蓝色玻璃弧窗分列中央雨棚两侧，门外设浅阶和坡道。",
  })),
  {
    id: "axis-seal",
    name: "星空之路 · 透光校徽",
    point: [994.2, 271.4],
    heading: 0.04,
    pitch: 0.05,
    camera: "eye",
    category: "中轴 · 铺装",
    detail:
      "两块草坪间的六米圆形校徽嵌在路面中。继续往东是校风石及教学区中轴线铭牌。",
    source: "https://www.yuanyebei.com/bbs/forum.php?mod=viewthread&tid=20898",
  },
  {
    id: "axis-spirit",
    name: "东门校风石",
    point: [1040.5, 264.4],
    heading: 1.33,
    pitch: 0.27,
    camera: "eye",
    category: "中轴 · 校史",
    detail: "校风石与东门校名石分别立在草地与门前，铜质坐标铭牌嵌在两石之间。",
    source: "https://news.buaa.edu.cn/info/1002/23090.htm",
  },
  {
    id: "north-dining-east",
    name: "北区食堂东门",
    category: "新北食堂 · 餐饮",
    point: [385, 160],
    heading: 0.61,
    pitch: 0.43,
    camera: "eye",
    distance: 6,
    detail: "东侧蓝白攀岩墙的南端设有玻璃入口。沿楼外向南走，可以到两处南门。",
    source: "https://zwb.buaa.edu.cn/info/1308/3500.htm",
  },
  {
    id:"north-garden-stairs",name:"十三公寓 · 花园转角楼梯",category:"新北区 · 台阶",
    point:northDormPoint(52.1,51.55),heading:.29,pitch:-.14,explicitCamera:"eye",
    detail:"下沉花园四角各有一座玻璃护栏折返梯。走到圆弧平台后绕过石墙，沿另一侧下到负一层环廊。"
  },
  ...Object.entries(northPlazaViews).map(([key, view]) => ({
    ...view,
    category: {
      cafe: "新北区 · 咖啡",
      market: "新北区 · 超市",
      courtyard: "新北区 · 庭院",
      east: "新北区 · 台阶",
      west: "新北区 · 台阶",
    }[key],
    camera: ["market", "cafe"].includes(key) ? "eye" : undefined,
    aliases: key === "cafe" ? "新北咖啡厅 北区咖啡 库迪咖啡北区店" : "",
    buildingId: key === "cafe" ? "1368385740" : undefined,
    detail: {
      cafe: "学生13公寓下沉广场东南角，东侧大台阶下。循地下一层环廊可到咖啡店的玻璃门前。",
      market:
        "超市位于下沉广场西南侧。从店门前沿环廊绕过草坡，可以走到对面的咖啡厅。",
      courtyard:
        "两栋高层公寓之间的庭院比校园道路低一层。台阶通向庭院里的草坡、汀步与环廊。",
      east: "东侧大台阶通往下沉广场。走到阶下沿东南侧的环廊可以找到咖啡店。",
      west: "西侧大台阶通往下沉广场西侧的环廊。沿环廊向南是天猫超市。",
    }[key],
    source:
      key === "cafe"
        ? "https://www.buaa.edu.cn/info/1065/1758.htm"
        : key === "market"
          ? "https://www.buaa.edu.cn/info/1065/1759.htm"
          : "https://zwb.buaa.edu.cn/info/1308/3500.htm",
  })),
  {
    id: "727034429",
    name: "海棠咖啡馆",
    aliases: "海棠咖啡厅 库迪咖啡海棠店 艺文雅苑",
    category: "海棠园 · 咖啡",
    point: [790.5, 452.7],
    labelPoint: [802.4, 463.7],
    heading: -1.65,
    distance: 4.5,
    pitch: 0.2,
    detail:
      "六号楼东侧，咖啡馆的西门朝海棠园开。门上是红色遮篷，沿灰墙花格窗向南走，可看到艺文雅苑的通高格栅。园里三处木台设有伞座。",
    source: "https://news.buaa.edu.cn/info/1002/18854.htm",
  },
  {
    id: "bakery",
    name: "航味星语烘焙坊",
    category: "学二食堂 · 餐饮 · 面包蛋糕",
    point: bakeryPoint,
    labelPoint: [565.9, 522.8],
    heading: -0.015,
    distance: 4.6,
    pitch: 0.12,
    detail:
      "位于学院路校区东区食堂一层西南角。面向墨绿色招牌，左侧橱窗能看到法棍篮和弧面展柜，右侧台阶通向玻璃门。烘焙坊斜对面，5 公寓北门往西的下行楼梯通往学五地下商业街。",
    source: "https://www.buaa.edu.cn/info/1065/1756.htm",
  },
  {
    id: "north-passage",
    name: "主北连廊",
    category: "主楼 · 校园北路 · 过街通道",
    point: [862.4, 197.4],
    labelPoint: [876.1, 196.9],
    heading: -1.62,
    distance: 6,
    pitch: 0.21,
    detail:
      "沿校园北路向东，穿过主北至三、四号楼之间的连廊。桥下街道与沿廊步道都可以走。",
    source: "https://zwb.buaa.edu.cn/info/1538/5263.htm",
  },
  {
    id: "middle-passage",
    name: "主南连廊",
    category: "主楼 · 校园中路 · 过街通道",
    point: [895, 353.2],
    labelPoint: [881.8, 353.7],
    heading: 1.56,
    distance: 6,
    pitch: 0.21,
    detail: "沿校园中路向西，从主南至一、二号楼的连廊下穿行。",
  },
  {
    id: "east-dining-south",
    name: "学二食堂南门",
    category: "东区食堂 · 餐饮",
    point: [588.99, 536.67],
    labelPoint: [597.16, 522.14],
    heading: -0.512,
    detail: "沿南巷向西走即可到航味星语烘焙坊。",
    source: "https://www.buaa.edu.cn/info/1065/1756.htm",
  },
  {
    id: "949452369",
    name: "学生13公寓",
    category: "新北区 · 学生宿舍",
    aliases: "新北宿舍 新北南楼 十三公寓",
    detail:
      "南侧两层高的门洞通往下沉庭院上沿。门洞尺寸和窗列按建设照片估算。新北南楼设有地下一层公共空间。可由庭院四角折返梯或两侧大台阶下到负一层，经南侧环廊参观十三楼纪念门斗和洗衣房。",
    source: "https://m.thepaper.cn/newsDetail_forward_2567683",
    point: [462.6, 214.2],
    heading: 0.46,
  },
  {
    id:"dorm13-court",name:"学生13公寓 · 东厅门前",category:"新北区 · 公共空间",point:[479,179.5],heading:Math.PI,pitch:.34,explicitCamera:"eye",detail:"向南进入东厅。"
  },
  {
    id:"dorm13-entry-left",name:"学生13公寓 · 进门左侧",category:"新北区 · 公共空间",point:[479.9,187.15],heading:-1.07,pitch:.06,explicitCamera:"eye",detail:"一楼东厅直接通向双电梯，穿过候梯厅可到楼梯间。"
  },{
    id:"dorm13-tea",name:"学生13公寓 · 茶水间入口",aliases:"垃圾存放处 开水房 分类回收",category:"新北区 · 公共空间",point:[484.5,190.15],heading:Math.PI,pitch:.12,explicitCamera:"eye",detail:"看橙色图标进入短廊。右手边是垃圾存放间，直走到窗边是茶水间。一至七层均可进入。"
  },{
    id:"dorm13-waste",name:"学生13公寓 · 垃圾存放间",category:"新北区 · 公共空间",point:[484.06,193.47],heading:1.87,pitch:.025,explicitCamera:"eye",detail:"短廊右侧的分类垃圾间。"
  },{
    id:"dorm13-water",name:"学生13公寓 · 窗边饮水区",category:"新北区 · 公共空间",point:[484.77,195.69],heading:2.32,pitch:.07,explicitCamera:"eye",detail:"窗边有绿植和暖气，右墙并排放着直饮机和开水器。"
  },{
    id:"dorm13-stair",name:"学生13公寓 · 东厅楼梯",category:"新北区 · 公共空间",point:[488.4,189.55],heading:0,pitch:.05,explicitCamera:"eye",detail:"从电梯厅右侧进入楼梯间，上到平台后向右折返。"
  },{
    id:"dorm13-lift",name:"学生13公寓 · 东厅电梯",category:"新北区 · 公共空间",point:liftPoint,heading:0,pitch:.07,explicitCamera:"eye",detail:"从庭院进入东厅后往左走，回身朝北，靠近任一梯门按 F 呼梯。开门后走入轿厢，再按 F 选层，到站开门后走出。也可点击屏幕按钮。四至七层暂按三层布局。"
  },
  {
    id: "dorm13-hall", name:"学生13公寓 · 东厅", category:"新北区 · 公共空间",point:[479,182.35],heading:Math.PI,pitch:.51,explicitCamera:"eye",detail:"东厅挑空与航空主题墙。依据现场参考示意建模，尺寸待核对。"
  },
  {
    id:"dorm13-gallery",name:"学生13公寓 · 二层东廊",category:"新北区 · 公共空间",point:[480,191],floor:3.3,heading:Math.PI/2,pitch:.27,explicitCamera:"eye",detail:"二层分东西两翼，宿舍房门暂不开放。"
  },
  {
    id:"dorm13-link",name:"学生13公寓 · 三层连廊",category:"新北区 · 公共空间",point:[449,191],floor:6.6,heading:-Math.PI/2,pitch:.27,explicitCamera:"eye",detail:"三层走廊跨过门洞连接两翼。布局为示意。"
  },
  {
    id: "dorm13-south",
    name: "学生13公寓 · 南立面",
    category: "新北区 · 学生宿舍",
    point: [449.2, 206.3],
    heading: -0.21,
    pitch: -0.12,
    overviewDistance: 62,
    explicitCamera: "iso",
    detail: "沿南侧道路看七层灰色铝板立面。中央门洞连接南侧道路和庭院步道。",
    source: "https://zwb.buaa.edu.cn/info/1308/3500.htm",
  },
  {
    id: "1105974776",
    name: "学生15公寓",
    category: "新北区 · 学生宿舍",
    point: [471.1, 139.7],
    heading: 0.62,
  },
  {
    id: "1105974658",
    name: "北区食堂",
    category: "新北区 · 餐饮",
    point: [356.19, 166.5],
    heading: 0.057,
    distance: 4.4,
    pitch: 0.21,
    aliases: "新北食堂 北区食堂南门",
    detail:
      "南面两处入口之间是落地玻璃与竖向遮阳板；沿玻璃可以看到餐桌和黄色吊灯。",
    source: "https://zwb.buaa.edu.cn/info/1308/3500.htm",
  },
  {
    id: "265003803",
    name: "三号楼",
    category: "教学区 · 历史建筑",
    point: [942.65, 195.98],
    heading: -0.035,
    pitch: 0.41,
    shotCamera: "eye",
    detail:
      "北航最早一批教学楼之一，地上四层，高17.1米。南面浅米色仿石灰泥、顶层窄窗和暗红格扇、六根方柱的门廊均参照修缮后照片。可从南门廊步入教学楼，搭电梯或走楼梯到各层教室。",
    source: "https://zwb.buaa.edu.cn/info/1098/2683.htm",
  },
  {
    id: "190444424",
    name: "逸夫科学馆",
    category: "第九馆 · 北航校史馆",
    point: [793.9, 559.5],
    heading: 0.04,
  },

  {
    id: "265006591",
    name: "知行北楼 · 学生服务大厅",
    category: "办事 · 学生服务大厅",
    ...zhixingStreetView,
    labelPoint: [574, 429],
    floor: zhixingFloor(...zhixingStreetView.point),
    detail: "从校园东路可看见知行楼两翼的石材窗框、蓝色竖窗和前庭的架空格栅。学生服务大厅位于知行北楼一层。",
    source: "https://xszx.buaa.edu.cn/info/1173/2234.htm",
  },
  ...heyiViews.map((view, i) => ({
    ...view,
    category: ["合一楼 · 餐饮", "生活区 · 超市", "南区 · 宿舍"][i],
    distance: [7.3, 5.1, 5.6][i],
    detail: [
      "从东厅可以沿楼向南走到一层的物美超市。",
      "物美合一楼店开在合一楼东侧一层，从东侧小路到店门口。",
      "南入口有浅色弧形门楣，蓝色楼名朝向门前道路。",
    ][i],
    source:
      i === 1
        ? "https://www.buaa.edu.cn/info/1065/1759.htm"
        : "https://www.sohu.com/a/492156174_434501",
  })),
  {
    id: "265003801",
    name: "四号楼",
    category: "教学区 · 历史建筑",
    ...fourViews.elevation,
    shotCamera: "eye",
    detail:
      "四号楼呈 H 形，中间主体四层，东西两翼三层。由南门前往校园北路，向东可走到主北连廊。",
    source: "https://zwb.buaa.edu.cn/info/1538/5263.htm",
  },
  {
    id: "190427809",
    name: "5公寓",
    aliases: "学五 学生5公寓 五公寓 北门",
    category: "生活区 · 宿舍",
    point: fiveLobbyOutside,
    // 图钉居中，避开正对北门的烘焙坊标签。
    labelPoint: [584.65, 553.87],
    heading: fiveLobbyHeading,
    distance: 5.8,
    pitch: 0.15,
    detail: "北门的宽台阶上到一楼宿舍走廊。面对入口右侧是售货机。",
  },
  {
    id: "five-lobby",
    mapMarker: false,
    name: "5公寓 · 一楼走廊",
    category: "生活区 · 可参观室内",
    point: fiveLobbyInside,
    floor: fiveGradeHalfStorey,
    explicitCamera: "eye",
    heading: fiveLobbyHeading,
    pitch: 0.27,
    detail: "走廊两侧分列单号、双号宿舍。两端有楼梯间，进门后向右再向右折回可到电梯。",
  },
  {
    id: "five-elevator",
    mapMarker: false,
    name: "5公寓 · 电梯",
    category: "生活区 · 宿舍",
    point: fiveElevatorPoint,
    floor: fiveGradeHalfStorey,
    explicitCamera: "eye",
    heading: fiveElevatorHeading,
    pitch: 0.28,
    detail: "走进电梯后，按 F 或点「选择楼层」可乘电梯到 1–7 层。",
  },
  {
    id: "five-room",
    mapMarker: false,
    name: "5公寓 · 四人宿舍",
    category: "生活区 · 宿舍",
    point: fiveRoomPoint,
    floor: fiveGradeHalfStorey,
    explicitCamera: "eye",
    heading: fiveRoomHeading,
    pitch: 0.28,
    detail: "房间左右各有两组上床下桌，中间过道直通阳台。",
  },
  {
    id: "1368385731",
    name: "学五地下商业街 · 东南出口",
    category: "生活区 · 商业街",
    point: [604.84, 571.5],
    heading: 0.016,
    distance: 4,
    pitch: 0.17,
    detail:
      "商业走廊东端右转上楼，即到南侧偏东的地面出口。这处楼梯也可下半层去物美。",
    source: "https://www.buaa.edu.cn/info/1065/1759.htm",
  },
  {
    id: "five-market-hall",
    mapMarker: false,
    name: "学五地下商业走廊",
    category: "生活区 · 商业街",
    point: fiveMarketHallView,
    floor: fiveMarketFloor,
    explicitCamera: "eye",
    heading: marketYaw - Math.PI / 2,
    pitch: 0.27,
    detail: "向东依次经过右侧打印店、左侧洗衣房，右侧手机维修、左侧花店，右侧文具日用、左侧零食店。尽头左侧通往物美，右转上楼出地面。",
  },
  {
    id: "five-market-north",
    name: "学五地下商业街 · 航味星语侧入口",
    category: "生活区 · 商业街",
    aliases: "航味星语 打印店 洗衣房 西北入口",
    point: fiveNorthMarketEntrance.outside,
    heading: marketYaw + Math.PI,
    explicitCamera: "eye",
    pitch: 0.18,
    detail: "从航味星语斜对面的下行楼梯下半层，左转进走廊。最先遇到的是右手边的打印店和左手边的洗衣房。",
  },
  {
    id: "five-market-aisle",
    mapMarker: false,
    name: "学五物美 · 半地下层",
    category: "生活区 · 超市",
    point: fiveAisle,
    floor: fiveMarketFloor,
    camera: "eye",
    heading: 1.585,
    pitch: 0.28,
    distance: 2,
    detail:
      "店内地面低于街面约半层。超市门洞与双出口商业走廊相通。",
    source: "https://www.buaa.edu.cn/info/1065/1759.htm",
  },
  {
    id: "579096423",
    name: "体育场西看台",
    category: "体育 · 田径场",
    point: grandstandPoint(grandstandEntryRun + 2.2, -22),
    heading: Math.PI / 2 + grandstandFrame.angle,
    pitch: 0.10,
    explicitCamera: "eye",
    detail: "从跑道西侧上地面楼梯，沿蓝色分区梯可到中通道和看台后通道。",
    source: "https://zwb.buaa.edu.cn/info/1167/2246.htm",
  },
  {
    id: "courts",
    name: "东侧篮球场",
    category: "体育 · 篮球",
    point: [581.7, 642.5],
    heading: 3.08,
    pitch: 0.3,
    detail:
      "十五片球场共用一圈绿色围网。场内可以连续穿行；从西侧开口可走向相邻的排球、网球和小足球场。",
    source: "https://bhhq.buaa.edu.cn/info/1019/2778.htm",
  },
  {
    id: "plane",
    name: "北京一号纪念碑",
    category: "校史 · 飞机",
    point: [932, 326],
    heading: 0.67,
    detail: "主楼南侧的北京一号纪念碑。可从机翼侧面观察双发机身与基座。",
    source: "https://zwb.buaa.edu.cn/info/1368/3986.htm",
  },
  {
    id: "rocket",
    name: "北京二号纪念碑",
    category: "校史 · 火箭",
    point: [922.3, 211.4],
    heading: 0.4,
    distance: 6.2,
    detail: "主楼北侧的纪念碑与南侧的北京一号相呼应。",
    source: "https://zwb.buaa.edu.cn/info/1368/3986.htm",
  },
  {
    id: "qian",
    name: "钱学森雕像",
    category: "校史 · 雕塑",
    point: [710.5, 373.4],
    heading: -0.81,
    distance: 5.6,
    detail: "求是广场旁，钱学森双手捧书站立在基座上。",
  },
  {
    id: "feng",
    name: "冯如雕像",
    category: "校史 · 雕塑",
    point: [761.4, 300.5],
    heading: 1.29,
    distance: 5.6,
    detail: "冯如半身铜像立于阶式石座上。",
  },
  {
    id: "yang",
    name: "杨为民雕像",
    category: "校史 · 雕塑",
    point: [851, 358.4],
    heading: 3.08,
    distance: 5.6,
    detail: "杨为民半身像，底座正面有姓名及生卒年。",
  },
];

// 室内观察点仍可通过原有链接到达，大地图优先标注实际入口。
export const neighborhoodMapViews = neighborhoodViews.filter((view) => view.mapMarker !== false);

const toiletAcross518 = fiveFacilities.find(({ id }) => id === "toilet-518");
const washroom = fiveFacilities.find(({ id }) => id === "inner-wash");

// Standing points use the same walkable surfaces as the in-scene controls.
export const closeViews = {
  "garden-south-hut":southArbor,
  "garden-north-hut":northArbor,
  579096423: [
    {
      label: "中通道 · 俯看蓝色跑道与足球场",
      point: grandstandPoint(-9.7, -22),
      floor: grandstandDecks[1].y,
      heading: grandstandFrame.angle - Math.PI / 2,
      pitch: 0.20,
    },
    {
      label: "后通道 · 看西看台北翼",
      point: grandstandPoint(-18, -46),
      floor: grandstandDecks[2].y,
      heading: grandstandFrame.angle - 2.1,
      pitch: 0.23,
    },
  ],
  265006591: [
    { label: "校园东路 · 看知行楼前庭", point: [608.15, 447.7], heading: 1.46, pitch: 0.55 },
    { label: "前庭 · 看北楼蓝色竖窗和架空格栅", point: [592.1, 449.05],
      floor: zhixingFloor(592.1, 449.05), heading: 0.24, pitch: 0.69 },
    { label: "北楼西侧 · 学生服务大厅门口", ...zhixingDoorView },
  ],
  "five-room": [
    { label: "五楼 · 从 518 门口看对面厕所", point: fiveRoom518View,
      floor: fiveResidenceHeight(5), heading: fiveYaw, pitch: 0.30 },
    { label: "五楼 · 518 宿舍与阳台", point: fiveWorld(fiveRoom518.center, fiveRoom518.near + 0.24),
      floor: fiveResidenceHeight(5), heading: fiveRoomHeading, pitch: 0.28 },
    { label: "南侧 · 看各层阳台与室内", point: fiveWorld(15, 32), heading: fiveYaw, pitch: 0.58 },
    { label: "五楼 · 518 对面厕所", point: fiveWorld(toiletAcross518.u + 0.08, toiletAcross518.area.far - 0.01),
      floor: fiveResidenceHeight(5), heading: fiveYaw, pitch: 0.13 },
    { label: "五楼 · 洗漱间", point: fiveWorld(washroom.area.right - 0.16, washroom.v),
      floor: fiveResidenceHeight(5), heading: fiveYaw + Math.PI / 2, pitch: 0.20 },
  ],
  741501052: [
    {
      label: "南面看四层主楼",
      point: [671.8, 206.5],
      heading: 0.025,
      pitch: 0.48,
    },
    { label: "门匾与檐底", point: [676.7, 187.6], heading: 0.39, pitch: 0.49 },
    {
      label: "从台阶走入柱廊",
      point: [671.32, 180.2],
      heading: 0.029,
      pitch: 0.23,
      floor: 0.42,
    },
    { label: "北庭院木座", point: [697.7, 148.1], heading: 2.01, pitch: 0.22 },
  ],
  814254433: [
    { label: "东南角看五层立面", ...firstHallViews.corner, pitch: 0.57 },
    { label: "庭院看玻璃门厅", ...firstHallViews.courtyard, pitch: 0.38 },
    { label: "南侧入口", ...firstHallViews.south, pitch: 0.39 },
  ],
  "lab-court": [
    {
      label: "北侧铁艺围栏与花池",
      point: [659.2, 114.4],
      heading: -1.25,
      pitch: 0.22,
    },
    {
      label: "采光井玻璃栏板",
      point: [625.7, 146.3],
      heading: 0.88,
      pitch: 0.13,
    },
    {
      label: "沿木座看五号楼",
      point: [697.7, 148.1],
      heading: 2.01,
      pitch: 0.22,
    },
  ],
  ...Object.fromEntries(
    teachingPairViews.map((v) => [
      v.id,
      [
        {
          label: "校园中路看北门",
          point: v.road,
          heading: v.heading,
          pitch: 0.46,
        },
        {
          label: "走到六柱门廊下",
          point: v.porch,
          heading: v.heading,
          pitch: 0.31,
          floor: 0.45,
        },
        {
          label: "南门与侧翼",
          point: v.rearRoad,
          heading: v.heading + Math.PI,
          pitch: 0.43,
        },
      ],
    ]),
  ),
  265003803: [
    {
      label: "南立面与顶层格扇",
      point: [943.6, 197.5],
      heading: 0.035,
      pitch: 0.47,
    },
    { label: "三号楼门匾", point: [949.7, 178.9], heading: 0.1, pitch: 0.44 },
    {
      label: "站在廊下看旧门",
      point: [942.7, 171.3],
      heading: 0.035,
      pitch: 0.33,
      floor: 0.48,
    },
  ],

  "north-dorm-b1": [
    {
      label: "近看门匾和门灯",
      point: northDormPoint(17.4, 63.4),
      floor: -3.85,
      heading: 1.46,
      pitch: 0.42,
    },
    {
      label: "从庭院看南楼入口",
      point: northDormPoint(28, 48.5),
      floor: -3.85,
      heading: -3.12,
      pitch: 0.25,
    },
  ],
  "newmain-bus-stop": newMainBusStopCloseViews,
  "newmain-stairs": [
    {
      label: "从北侧看连体楼与台阶",
      point: [938.3, 581.9],
      heading: -3.07,
      pitch: 0.53,
      floor: 0,
    },
    {
      label: "近看彩绘踢面和扶手",
      point: [946.1, 634.4],
      heading: 2.73,
      pitch: 0.4,
    },
    {
      label: "站在上平台回望",
      point: [942.15, 651.4],
      heading: 0.035,
      pitch: 0.15,
      floor: newMainRoofHeight,
    },
  ],
  "court-north": [
    { label: "北门入口", ...courtFenceViews.north },
    { label: "西侧连通口", ...courtFenceViews.west },
    { label: "东侧铁门与门闩", ...courtFenceViews.east },
  ],
  "td-line": [
    {
      label: "看北入口门楣",
      point: tdCourse.entranceView,
      heading: tdCourse.entranceHeading,
      pitch: 0.31,
    },
    ...[0, 3, 4, 5, 6, 8, 9].map((i) => ({
      label: tdStations[i].name,
      point: tdStations[i].view,
      heading: 2.08,
      pitch: i === 4 ? 0.33 : 0.17,
    })),
  ],
  727034429: [
    { label: "西门与红篷", point: [790.5, 452.7], heading: -1.65, pitch: 0.32 },
    {
      label: "艺文雅苑格栅",
      point: [790.7, 480.9],
      heading: -1.28,
      pitch: 0.42,
    },
    {
      label: "门前看吧台",
      point: [797.23, 453.28],
      heading: -1.57,
      pitch: 0.27,
    },
  ],
  bakery: [
    {
      label: "街巷看门头",
      point: bakeryPoint,
      heading: -0.015,
      pitch: 0.39,
    },
    { label: "橱窗看展柜", point: [563.4, 524.5], heading: 0, pitch: 0.23 },
    {
      label: "玻璃门与台阶",
      point: [570.1, 527.3],
      heading: -0.03,
      pitch: 0.25,
    },
  ],
  "five-market-north": [
    {
      label: "从航味星语看地下街入口",
      point: bakeryPoint,
      heading: Math.atan2(bakeryPoint[0] - marketEntryX, bakeryPoint[1] - marketEntryZ),
      pitch: 0.17,
    },
  ],
  1368385730: [
    { label: "门前看全店", point: [371.2, 518.1], heading: 1.6, pitch: 0.35 },
    {
      label: "近看店内陈列",
      point: [365.5, 518.4],
      heading: 1.56,
      pitch: 0.28,
    },
  ],
  265003801: [
    { label: "南立面", ...fourViews.south },
    { label: "南门门廊", ...fourViews.porch },
    { label: "柱间平台看门扇", ...fourViews.threshold, floor: 0.65 },
  ],
};

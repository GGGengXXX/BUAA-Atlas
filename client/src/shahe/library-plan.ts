import { library, local, type Point } from "./data/campus.ts";

export type LocalBox = [number, number, number, number];
type LevelId = "b2" | "b1" | "1f" | "2f" | "3f" | "4f" | "5f" | "6f";
type Finish = "solid" | "glass" | "display" | "dark";
type PropKind = "shelf" | "desk" | "lounge" | "pod" | "counter" | "locker" | "archive" | "exhibit" | "column" | "seat" | "stage" | "cafe" | "lift" | "gate" | "screen";
interface Wall { box: LocalBox; finish: Finish }
interface Prop { box: LocalBox; kind: PropKind }
interface Zone { box: LocalBox; label: string }
export interface FloorPlan {
  id: LevelId; y: number; bounds: LocalBox; walls: Wall[]; props: Prop[]; zones: Zone[];
  holes: { ring: Point[]; rail: boolean }[];
}
interface Flight {
  box: LocalBox; low: number; high: number; northbound: boolean; style: "stone" | "oak" | "seat";
}
export interface LibraryStair {
  lower: FloorPlan; upper: FloorPlan; flights: Flight[]; landing?: { box: LocalBox; y: number };
  path: Point[]; lowerBox?: LocalBox; upperHole: Point[];
}

const { left, right, north, south, arcade, center: [cu, cv], domeRadius, westDoor, northDoor, southDoor } = library;
const upperBounds: LocalBox = [left, north, right, south];
const belowBounds: LocalBox = [98, -4.8, 174.2, 111];
const atriumRadius = 15.05;
export const roofPlanter = { inner: domeRadius+0.88, outer:domeRadius+1.85 };
const mainSteps: LocalBox = [cu - 8.2, 32.5, cu + 8.2, 51.9];
export const libraryCourts: LocalBox[] = [[cu - 8.1, 19, cu + 8.1, 28.9], [cu - 8.1, 86.2, cu + 8.1, 96.1]];
export const skyTerrace: LocalBox = [110.7, 14.9, 159.8, 100.1];
export const digitalHall: LocalBox = [139.1,60.9,152.15,81.9];
export const artScreen = { point: [147.8, 71.7] as Point, radius: 4, start:-Math.PI*0.27, sweep:Math.PI*1.52 };
const westVoid: LocalBox = [left + 0.62, 16.4, 118.2, 98.3];
export const coreBoxes: LocalBox[] = [
  [119.2, 22.8, 126, 32.9], [152.7, 22.8, 159.5, 32.9],
  [119.2, 77.3, 126, 87.4], [152.7, 77.3, 159.5, 87.4],
];

const plan = (id: LevelId, y: number, bounds: LocalBox): FloorPlan =>
  ({ id, y, bounds, walls: [], props: [], zones: [], holes: [] });

// 已公开剖面的标高估读。地下平面及三至五层的局部分隔依据实景、房号和重复柱网推定。
export const libraryFloors = [
  plan("b2", -9.6, belowBounds), plan("b1", -5.4, belowBounds), plan("1f", 0, upperBounds),
  plan("2f", 5.9, upperBounds), plan("3f", 10.3, upperBounds), plan("4f", 14.7, upperBounds),
  plan("5f", 19.2, upperBounds), plan("6f", 23.6, upperBounds),
] as const;
const [b2, b1, ground, second, third, fourth, fifth, sixth] = libraryFloors;
export const libraryStairs: LibraryStair[] = [];

export function boxRing([a,b,c,d]: LocalBox): Point[] {
  return [[a,b], [c,b], [c,d], [a,d]];
}
export const boxAt = (p: Point, [a,b,c,d]: LocalBox, padding = 0) =>
  p[0] >= a - padding && p[0] <= c + padding && p[1] >= b - padding && p[1] <= d + padding;
function roundRing(u: number, v: number, r: number, points = 96): Point[] {
  return Array.from({ length: points }, (_, i) => {
    const t = i * Math.PI * 2 / points;
    return [u + r * Math.cos(t), v + r * Math.sin(t)];
  });
}
const mid = (a: number, b: number) => (a + b) / 2;
const addWall = (f: FloorPlan, box: LocalBox, finish: Finish = "solid") => f.walls.push({ box, finish });
const addProp = (f: FloorPlan, kind: PropKind, box: LocalBox) => f.props.push({ kind, box });
const zone = (f: FloorPlan, label: string, box: LocalBox) => f.zones.push({ box, label });
const wallThickness = 0.22;

function wall(f: FloorPlan, axis: 0 | 1, at: number, from: number, to: number,
  openings: Point[] = [], finish: Finish = "solid", width = wallThickness) {
  let start = from;
  const part = (end: number) => {
    if (end - start < 0.03) return;
    const a = at - width / 2, b = at + width / 2;
    addWall(f, axis === 0 ? [a,start,b,end] : [start,a,end,b], finish);
  };
  for (const [a,b] of openings) {
    part(a);
    start = b;
  }
  part(to);
}
function boundary(f: FloorPlan, box: LocalBox, openings: { w?: Point[]; e?: Point[]; n?: Point[]; s?: Point[] } = {},
  finish: Finish = "solid") {
  const [a,b,c,d] = box;
  wall(f, 0, a, b, d, openings.w, finish);
  wall(f, 0, c, b, d, openings.e, finish);
  wall(f, 1, b, a, c, openings.n, finish);
  wall(f, 1, d, a, c, openings.s, finish);
}
function canFit(f: FloorPlan, b: LocalBox) {
  const overlap = ([u,v,w,z]: LocalBox, margin: number) =>
    b[0] < w + margin && b[2] > u - margin && b[1] < z + margin && b[3] > v - margin;
  return !f.walls.some(({box}) => overlap(box, 0.25)) &&
    !f.props.some(({box}) => overlap(box, 0.12)) &&
    !coreBoxes.some(box => overlap([box[0],box[1]-2.3,box[2],box[3]],0.5)) &&
    !libraryStairs.some(({lower,upper,lowerBox}) => lowerBox && (f===lower || f===upper) && overlap(lowerBox,1.25));
}

const openedGround: LocalBox = [arcade, north + 7.9, right - 0.22, south - 8.2];
export const porchColumns: LocalBox[] = [];
for (let v=north+1.4;v<south;v+=8.55) porchColumns.push([left+0.56,v-0.305,left+1.14,v+0.305]);
for (const [v,doors] of [[north,northDoor],[south,southDoor]] as const) {
  for (const u of [arcade+0.7,doors[0]-1.7,doors[1]+1.7,right-0.65])
    porchColumns.push([u-0.28,v-0.30,u+0.28,v+0.30]);
}
boundary(ground, openedGround, { w: [westDoor], n: [northDoor], s: [southDoor] }, "glass");
for (const f of [b2,b1]) boundary(f, f.bounds);
for (const f of [second,third,fourth,fifth,sixth]) {
  boundary(f, [left + 0.33, north + 0.22, right - 0.25, south - 0.22], {}, "glass");
}
for (const [a,b,c,d] of coreBoxes) {
  for (const f of libraryFloors) {
    // 前室经北向开口通往两跑楼梯。竖直隔墙也分开中间两跑。
    wall(f, 0, a, b-0.1,d,[],"solid",0.3);
    wall(f, 0, c, b-0.1,d,[],"solid",0.3);
    wall(f, 1, d, a,c,[],"solid",0.3);
    wall(f, 0, mid(a,c), b,d-2.1,[],"solid",0.24);
  }
  for (let i = 1; i < libraryFloors.length; i++) {
    const lower = libraryFloors[i-1]!, upper = libraryFloors[i]!;
    const split = mid(a,c), turn = d-2.15, y = mid(lower.y,upper.y);
    const loX = mid(a,split), hiX = mid(split,c), endV = turn+1.0;
    const upperHole = boxRing([a+0.10,b,c-0.1,d-0.10]);
    const stair: LibraryStair = {
      lower, upper, upperHole,
      flights: [{box:[a+0.10,b,split-0.10,turn],low:lower.y,high:y,northbound:false,style:"stone"},
        {box:[split+0.10,b,c-0.10,turn],low:y,high:upper.y,northbound:true,style:"stone"}],
      landing: {box:[a+0.10,turn,c-0.10,d-0.10],y},
      path:[[loX,b-0.75],[loX,turn],[loX,endV],[hiX,endV],[hiX,turn],[hiX,b-0.75]],
    };
    libraryStairs.push(stair);
    upper.holes.push({ring:upperHole,rail:false});
  }
}

function straight(lower: FloorPlan, upper: FloorPlan, box: LocalBox, northbound: boolean,
  style: Flight["style"], upperHole: Point[] = boxRing(box), addHole = true) {
  const [a,b,c,d] = box, x = mid(a,c);
  const stair: LibraryStair = {
    lower,upper,upperHole,lowerBox:box,
    flights:[{box,low: lower.y,high:upper.y,northbound,style}],
    path:[[x,northbound?d+0.68:b-0.68],[x,northbound?b-0.68:d+0.68]],
  };
  if (addHole) upper.holes.push({ ring:upperHole, rail:false });
  libraryStairs.push(stair);
  return stair;
}

export const artStair = straight(b1,ground,[cu-4.7,16.1,cu+4.7,30.7],true,"stone");
const [sa,sn,sr,ss] = mainSteps;
const westMain = straight(ground,second,[sa,sn,sa+1.85,ss],true,"stone",undefined,false);
straight(ground,second,[sr-1.85,sn,sr,ss],true,"stone",undefined,false);
westMain.flights.push({box:[sa+1.85,sn,sr-1.85,ss],low:ground.y,high:second.y,northbound:true,style:"seat"});
export const mainStairBox = mainSteps;
// 二层洞口用圆弧与楼梯喉口的一条边界，避免相交洞口导致三角剖分错误。
const arcAngle = Math.asin((sr-cu)/atriumRadius);
const a0 = -Math.PI/2 + arcAngle, a1 = 3*Math.PI/2 - arcAngle;
const atriumRound = roundRing(cu,cv,atriumRadius);
const secondHole: Point[] = [[sa,sn],[sr,sn],...Array.from({length:83},(_,i):Point => {
  const a = a0+(a1-a0)*i/82;
  return [cu+atriumRadius*Math.cos(a),cv+atriumRadius*Math.sin(a)];
})];
second.holes.push({ring:secondHole,rail:true});
for (const f of [third,fourth,fifth]) f.holes.push({ring:atriumRound,rail:true});
for (const f of [third,fourth,fifth,sixth]) {
  for (const court of libraryCourts) f.holes.push({ring:boxRing(court),rail:f===sixth});
}
sixth.holes.push({ring:roundRing(cu,cv,domeRadius),rail:false});
for (const f of [third,fifth]) {
  const lower = f === third ? second : fourth;
  const [a,b,c,d] = westVoid;
  f.holes.push({ring:boxRing(westVoid),rail:true});
  straight(lower,f,[104,b,107.1,b+10.3],true,"oak",undefined,false);
  straight(lower,f,[104,d-10.3,107.1,d],false,"oak",undefined,false);
  // 梯口扶手边线在场景里由实际两跑的开口裁开。
  zone(f,"西侧边庭北端", [100,b-4,110,b]);
  zone(f,"西侧边庭南端", [100,d,110,d+4]);
}
for (const f of [second, third, fourth, fifth]) {
  for (const c of libraryCourts) boundary(f,c,{},"glass");
}
boundary(sixth,skyTerrace,{w:[[45,49],[67,71]],e:[[49.5,53.5],[64,68]],n:[[cu-2.3,cu+2.3]],s:[[cu-2.3,cu+2.3]]},"glass");

// 一层檐下入口、两个阅学翼和东侧服务房。出入口及旧地图落点保留直达中庭。
wall(ground,0,118.4,13.3,106,[[22,25],[34,37],[54,63],[73,76],[89,92]],"glass");
wall(ground,1,48.6,arcade,118.4,[[111.5,114.2]],"glass");
wall(ground,1,69.9,arcade,118.4,[[111.5,115.7]],"glass");
for (const [v, id] of [[18,"阅学空间"],[75,"西侧咖啡服务区"],[96,"南侧阅学空间"]] as const)
  zone(ground,id,[arcade,v-7,118.4,v+7]);
zone(ground,"一层中庭",[119.2,36,158.5,81.9]);
zone(ground,"总服务台与自助服务",[118.8,82.2,152.2,103]);
addProp(ground,"counter",[144.8,91.9,152.2,93.65]);
addProp(ground,"screen",[160,44,161.38,55.1]);
for (const u of [130.8,133.1,136.2,138.55,140.7]) addProp(ground,"gate",[u-0.17,99.08,u+0.17,100.15]);
addProp(ground,"counter",[110.1,71.0,115.6,72.4]);
addProp(ground,"locker",[109.8,50,111.4,52]);
addProp(ground,"column",[154.5,53.35,155.45,54.25]);
for (const u of [sa-1.4,sr+1.4]) {
  addProp(ground,"column",[u-0.40,35.2,u+0.40,35.98]);
}
for (const [u,v] of [[129.1,59.4],[147.5,59.9],[126.9,64.3],[149.3,67.1],[131,75.8],[140.1,75.4]]) {
  addProp(ground,"cafe",[u!,v!,u!+2.1,v!+2.05]);
}
for (const v of [63.9,73.9]) {
  for (const u of [cu-12,cu+10.2]) addProp(ground,"lounge",[u,v,u+2.7,v+1.9]);
}
for (const v of [22.5,26.8,31,36,41.2,79,83.6,89.2,94.2]) {
  const b: LocalBox = [111.2,v,116.8,v+1.77];
  if (canFit(ground,b)) addProp(ground,"desk",b);
}
for (const u of [122,128.15,134.3,140.45]) {
  for (const v of [87.5,92.1,97.7]) {
    const b: LocalBox = [u,v,u+2.5,v+1.35];
    if (canFit(ground,b) && !(u>127 && v>94)) addProp(ground,"desk",b);
  }
}

wall(third,0,157.9,97.2,108.9,[[101.4,103.65]],"solid");
zone(third,"302 阅览室",[158.0,97.25,170.0,108.9]);

const northRooms = ["208 特色馆藏阅览室","314 北阅览区","412 北阅览区","512 北阅览区","613 北阅览区"];
const southRooms = ["201 新书阅览室","301 南阅览区","401 南阅览区","501 南阅览区","601 南阅览区"];
for (const [i,f] of [second,third,fourth,fifth,sixth].entries()) {
  const northWall = f===sixth ? skyTerrace[1] : 18.1, southWall = f===sixth ? skyTerrace[3] : 97.2;
  if (f!==sixth) {
    wall(f,1,northWall,110.6,170.1,[[115,117.9],[126.4,129.7],[cu-2.6,cu+2.6],[160.5,163.3]],"glass");
    wall(f,1,southWall,110.6,170.1,[[115,118.5],[126.5,129.3],[cu-2.6,cu+2.6],[160.5,164.1]],"glass");
  }
  zone(f,northRooms[i]!,[110.7,north+0.5,170,northWall]);
  zone(f,southRooms[i]!,[110.7,southWall,170,south-0.5]);
  const upperWestGallery=f===third || f===fifth;
  zone(f, f===sixth?"西侧专题阅览区":f===second?"北航学者文库":"西侧阅览区",
    upperWestGallery?[118.25,35.5,124.85,74.5]:[100.1,19,118.15,96.1]);
  zone(f,f===sixth?"屋顶花园":"中庭环廊",f===sixth ? skyTerrace : [118.2,18.2,161,96.9]);
  for (const [v, boundaryV] of [[north+2.2,northWall],[south-2.2,southWall]]) {
    const side = boundaryV>v ? 1 : -1;
    for (const u of [116.8,122.9,128.4,145.8,152.05,158.2,163.7]) {
      const desk: LocalBox = [u-1.7,v-0.59,u+1.7,v+0.59];
      if (canFit(f,desk)) addProp(f,"desk",desk);
      if (Math.abs(v-boundaryV)>9.1) {
        const b0=v+side*2.65,b1=v+side*6.9;
        const shelf: LocalBox = [u-0.40,Math.min(b0,b1),u+0.40,Math.max(b0,b1)];
        if (canFit(f,shelf)) addProp(f,"shelf",shelf);
      }
    }
  }
  if (f===second || f===fourth || f===sixth) {
    for (let v=22;v<95;v+=4.3) {
      const desk: LocalBox = [102.3,v,108.0,v+1.4];
      if (canFit(f,desk)) addProp(f,"desk",desk);
      if (f!==sixth) {
        const shelf: LocalBox = [112.1,v,117.2,v+0.66];
        if (canFit(f,shelf)) addProp(f,"shelf",shelf);
      }
    }
  }
  if (upperWestGallery) {
    for (const v of [39.15,48.75,59.7,70.2]) {
      const box:LocalBox=[119.15,v,121.39,v+1.45];
      if (canFit(f,box)) addProp(f,"desk",box);
    }
  }
  if (f!==sixth) {
    for (const side of [-1,1]) {
      const u = cu+side*18.1;
      for (const v of [cv-12.3,cv-6.3,cv+4.9,cv+10.9]) {
        const b: LocalBox = [u-0.54,v,u+0.54,v+3.4];
        if (canFit(f,b)) addProp(f,"shelf",b);
      }
    }
    for (const box of [[129,72.7,131.7,74.8],[148.4,72.7,151.1,74.8],[134.1,79.9,136.8,82.0]] as LocalBox[]) {
      if (canFit(f,box)) addProp(f,"lounge",box);
    }
  }
  if (f===second || f===third) addProp(f,"locker",[119.65,73.0,123.9,74.08]);
  for (const [a,b,c,d] of coreBoxes) {
    addProp(f,"lift",[a+0.28,d+0.12,c-0.28,d+2.52]);
  }
  if (f===second || f===fourth) {
    for (let v=23.8;v<93;v+=8.7) {
      const b:LocalBox=[101.35,v,102.37,v+1.02];
      if (canFit(f,b)) addProp(f,"column",b);
    }
  }
  for (const [a,b,c,d] of [[124.9,34.5,128.15,37.2],[127.3,76.75,130.15,79.0],[143.3,37.5,146.6,40.0]] as LocalBox[]) {
    if (f!==sixth && canFit(f,[a,b,c,d]) && (c<mainSteps[0] || f!==second)) addProp(f,"cafe",[a,b,c,d]);
  }
}

for (const [a,b,c,d] of coreBoxes) addProp(ground,"lift",[a+0.28,d+0.12,c-0.28,d+2.52]);
export const terraceBeds: LocalBox[] = [[113,34,119,44],[113,73,119,83],[151.5,33,156.75,42.6],[151.5,75,156.75,83.6]];
for (const b of terraceBeds) {
  const [u,v]=b;
  addProp(sixth,"lounge",[u+0.65,v+0.65,u+3.25,v+2.2]);
}

for (const f of [ground,second,third,fourth,fifth,sixth]) {
  // 东面沿窗的研讨间及层间错开的休息节点。玻璃门洞开的同时保留侧向通道。
  for (const [a,b] of [[19.2,27.9],[28.1,37.3],[40,48.6],[50.0,58.9],[59.1,68],[71.1,79.4],[79.6,87.8],[90.2,97.1]]) {
    const door = mid(a!,b!);
    wall(f,0,163.5,a!,b!,[[door-0.88,door+0.88]],"glass");
    wall(f,1,a!,163.5,170.05,[],"solid");
    wall(f,1,b!,163.5,170.05,[],"solid");
    zone(f, f===ground?"服务与培训空间":"东侧研讨室",[163.5,a!,170,b!]);
    addProp(f,"desk",[165.0,door-0.70,168.3,door+0.70]);
  }
  if (f!==ground && f!==sixth) {
    for (const v of [43.2,56.5,69.6,82.8]) {
      const b: LocalBox = [160.1,v,161.83,v+1.80];
      if (canFit(f,b)) addProp(f,"pod",b);
    }
  }
}

// 地下一层展厅、公共廊和报告厅。隔墙依据公开走拍推定，展陈采用自绘代表作。
boundary(b1,[111.1,36.2,137.0,72.8],{n:[[125.2,130.8]],s:[[125.2,130.8]],e:[[49,52.8]]},"display");
boundary(b1,digitalHall,{n:[[143,148]],s:[[142.5,147.7]]},"dark");
wall(b1, 1, 53.7, 111.1,137.0, [[115.9,121.5],[126,131]],"display");
zone(b1,"北航艺术馆 · 书画展厅",[111.1,36.2,137.0,72.8]);
zone(b1,"北航艺术馆 · 数字展厅",digitalHall);
zone(b1,"艺术馆序厅",[125.2,30.7,154.1,59.7]);
boundary(b1,[104.6,91.6,148.0,108.9],{n:[[129.6,133.9]],e:[[94.5,97.5],[103.2,106.4]]});
zone(b1,"报告厅",[104.6,91.6,148.0,108.9]);
addProp(b1,"stage",[108.2,105.2,144.4,108.3]);
for (const v of [94.1,95.95,97.80,99.65,101.5,103.35]) {
  for (const [a,c] of [[108.8,121.8],[124.7,131.0],[134.5,144.9]])
    addProp(b1,"seat",[a!,v,c!,v+0.88]);
}
for (const v of [41.6,45.9,58.6,65,69.3]) addProp(b1,"exhibit",[122.3,v,126.4,v+0.43]);
for (const v of [36,51.8,92]) addProp(b1,"lounge",[159.9,v,162.6,v+2.1]);
for (const [a,b,c,d] of [[101.1,1,113.3,22.2],[164.2,4,171.7,24],[163.9,79.3,171.7,105.7]]) {
  boundary(b1,[a!,b!,c!,d!],{e:[[b!+3,b!+6]]});
}
const archiveNumbers = [["B201","B202","B203","B208","B209"],["B210","B215","密集书库","期刊库","档案库"]];
const archiveRows = [-0.9,18.7,40.0,64.9,87.9,107.5];
for (const [bank,x0,x1] of [[0,101.1,133.1],[1,146.4,171.7]] as const) {
  for (let i=0;i<archiveRows.length-1;i++) {
    const a=archiveRows[i]!, b=archiveRows[i+1]!, entry=mid(a,b);
    const doorway: Point = [entry-1.8,entry+1.8];
    boundary(b2,[x0,a,x1,b],bank===0?{e:[doorway]}:{w:[doorway]});
    zone(b2,archiveNumbers[bank][i]!,[x0,a,x1,b]);
    for (let u=x0+2.5;u<x1-3.5;u+=3.1) {
      const box: LocalBox = [u,a+2.2,u+0.92,b-2.8];
      if (canFit(b2,box)) addProp(b2,"archive",box);
    }
  }
}
zone(b2,"地下密集书库通廊",[133.1,-0.9,146.4,107.5]);

export const libraryEntrances: Record<string, Point> = {
  west:[104,mid(...westDoor)], north:[mid(...northDoor),3.2], south:[mid(...southDoor),112],
};

const collisionRadius = 0.29;
const climbTolerance = 0.40;
const inRing = ([u,v]: Point, poly: Point[]) => {
  let hit = false;
  for (let i=0,j=poly.length-1;i<poly.length;j=i++) {
    const [a,b] = poly[i]!, [c,d] = poly[j]!;
    if ((b>v)!==(d>v) && u<(c-a)*(v-b)/(d-b)+a) hit = !hit;
  }
  return hit;
};
const holeBounds = (ring:Point[]):LocalBox => {
  const us=ring.map(p=>p[0]), vs=ring.map(p=>p[1]);
  return [Math.min(...us),Math.min(...vs),Math.max(...us),Math.max(...vs)];
};
const holeBoxes = new Map(libraryFloors.flatMap(f=>f.holes.map(({ring})=>[ring,holeBounds(ring)] as const)));
const wallsByHeight = (p: Point, y: number) => libraryFloors.some((f,i) => {
  const next = libraryFloors[i+1]?.y ?? 32;
  return y+0.22>=f.y && y+0.32<next && f.walls.some(({box})=>boxAt(p,box,collisionRadius));
});
export const floorByHeight = (y: number) => libraryFloors.reduce((a,b) => Math.abs(y-a.y)<=Math.abs(y-b.y)?a:b);
export const floorId = (f: FloorPlan) => f.id.toUpperCase();

export function librarySupport(x: number, z: number, previous = 0): number | null | undefined {
  const p = local([x,z]);
  const area = previous < -climbTolerance ? belowBounds : upperBounds;
  if (!boxAt(p, area, 1)) return Math.abs(previous)<climbTolerance ? undefined : null;
  let candidate: number | null = null;
  const find = (y: number) => {
    if (Math.abs(previous-y)<=climbTolerance && (candidate===null || Math.abs(y-previous)<Math.abs(candidate-previous)))
      candidate=y;
  };
  for (const stair of libraryStairs) {
    if (previous<stair.lower.y-climbTolerance || previous>stair.upper.y+climbTolerance) continue;
    for (const { box,low,high,northbound,style } of stair.flights) {
      if (style==="seat" || !boxAt(p,box,0.015)) continue;
      const t=(p[1]-box[1])/(box[3]-box[1]);
      find(low+(high-low)*Math.max(0,Math.min(1,northbound?1-t:t)));
    }
    if (stair.landing && boxAt(p,stair.landing.box,0.015)) find(stair.landing.y);
  }
  for (const f of libraryFloors) {
    if (Math.abs(previous-f.y)>climbTolerance || !boxAt(p,f.bounds,0.004)) continue;
    if (f.holes.some(({ring})=>boxAt(p,holeBoxes.get(ring)!) && inRing(p,ring))) continue;
    if (libraryStairs.some(({lower,lowerBox})=>lower===f && lowerBox && boxAt(p,lowerBox,-0.01))) continue;
    // 楼梯井的下方保留可见结构，地板面不可从楼梯侧边跨进楼梯实体。
    if (libraryStairs.some(stair=>stair.lower===f && stair.landing &&
      boxAt(p,holeBoxes.get(stair.upperHole)!, -0.012))) continue;
    find(f.y);
  }
  const y = candidate as number | null;
  if (y===null) return !boxAt(p,upperBounds) && Math.abs(previous)<0.08 ? undefined : null;
  if (wallsByHeight(p,y) || (Math.abs(y)<0.4 && porchColumns.some(b=>boxAt(p,b,collisionRadius)))) return null;
  if (Math.abs(y-second.y)<0.3 && libraryCourts.some(c=>boxAt(p,c,collisionRadius))) return null;
  if (Math.abs(y-sixth.y)<0.2 && (Math.hypot(p[0]-cu,p[1]-cv)<roofPlanter.outer+0.24 ||
    terraceBeds.some(c=>boxAt(p,c,collisionRadius)))) return null;
  if (Math.abs(y-b1.y)<0.2) {
    const du=p[0]-artScreen.point[0], dv=p[1]-artScreen.point[1];
    const turn=(Math.atan2(du,dv)-artScreen.start+Math.PI*2)%(Math.PI*2);
    if (Math.abs(Math.hypot(du,dv)-artScreen.radius)<collisionRadius &&
        turn<=artScreen.sweep) return null;
  }
  const f=floorByHeight(y);
  if (Math.abs(y-f.y)<0.65 && f.props.some(({box})=>boxAt(p,box,collisionRadius))) return null;
  return y;
}

export const libraryFloorAt = (x:number,z:number,previous=0) => {
  const y=librarySupport(x,z,previous);
  return y===undefined?0:y??previous;
};
export function libraryIndoors(x:number,z:number,y=0) {
  const p=local([x,z]);
  if (y<-0.4) return boxAt(p,belowBounds);
  if (y>=sixth.y-0.25 && boxAt(p,skyTerrace,-0.15)) return false;
  if (y>0.4) return boxAt(p,upperBounds,-0.25);
  return boxAt(p,openedGround,-0.02) && p[0]>arcade+0.13;
}
export function libraryLocation(x:number,z:number,y=0) {
  const p=local([x,z]), f=floorByHeight(y);
  const stairs=Math.abs(f.y-y)>0.55;
  if (!libraryIndoors(x,z,y) && !(f===sixth && boxAt(p,skyTerrace))) return undefined;
  if (stairs) return "沙河图书馆 · 楼梯";
  const label=f.zones.find(({box})=>boxAt(p,box))?.label;
  return "沙河图书馆 · "+floorId(f)+(label?" · "+label:"");
}

export const libraryDestinations: { id: string; name: string; u: number; v: number; lookU: number; lookV: number; floor: number }[] = [
  {id:"library-b2",name:"图书馆 · B2 密集书库",u:136.1,v:49.1,lookU:125,lookV:50,floor:b2.y},
  {id:"library-b1",name:"图书馆 · B1 艺术馆",u:135.6,v:37.7,lookU:125,lookV:54,floor:b1.y},
  {id:"library-digital",name:"图书馆 · B1 数字展厅",u:146.55,v:71.6,lookU:150.6,lookV:70.2,floor:b1.y},
  {id:"library-auditorium",name:"图书馆 · B1 报告厅",u:132.2,v:93.05,lookU:132,lookV:107,floor:b1.y},
  {id:"library-2f",name:"图书馆 · 2F 学者文库",u:111.0,v:44.9,lookU:104.5,lookV:52,floor:second.y},
  {id:"library-3f",name:"图书馆 · 3F 中庭阅览",u:129.9,v:70.9,lookU:140,lookV:57,floor:third.y},
  {id:"library-4f",name:"图书馆 · 4F 南阅览区",u:139.4,v:100.4,lookU:156,lookV:102,floor:fourth.y},
  {id:"library-5f",name:"图书馆 · 5F 北阅览区",u:139.6,v:14.7,lookU:120,lookV:11,floor:fifth.y},
  {id:"library-6f",name:"图书馆 · 6F 屋顶花园",u:121.5,v:53.3,lookU:129.3,lookV:37.1,floor:sixth.y},
];

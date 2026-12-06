import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { quality } from "../core/quality.ts";
import { library, rect, site, type Point } from "./data/campus.ts";
import { circle, Details, sign, yaw } from "./geometry.ts";
import { libraryFinishes } from "./library-finishes.ts";
import { addLibraryInteriors } from "./library-interior.ts";
import {
  artStair, boxRing, coreBoxes, libraryCourts, libraryFloors, libraryStairs, mainStairBox, porchColumns, skyTerrace,
  type LocalBox,
} from "./library-plan.ts";

const plaster = "#e0dacf", stone = "#c4b9a9", metal = "#555f62", oak = "#b18360";
const slat = "#ad8059";
const darkStone = "#535350";
const roofHeight = 31.85;
const {left,right,north,south,arcade,center:[cu,cv],domeRadius} = library;
const worldRing = (ring: Point[]) => ring.map(([u,v])=>site(u,v));

export function addLibrary(scene: T.Scene) {
  const group=new T.Group();
  group.name="沙河图书馆";
  scene.add(group);
  const shell=new Details(), stairModel=new Details(), rails=new Details(), domeSteel=new Details();
  const clearBlue=new T.MeshPhongMaterial({
    color:"#b9d9e2", transparent:true, opacity:0.22, shininess:100, side:T.DoubleSide,
    depthWrite:false, specular:0xc1deeb,
  });
  const paneChunks:T.BufferGeometry[][]=libraryFloors.map(()=>[]);
  const panel=(list:T.BufferGeometry[], a:Point,b:Point, bottom:number,top:number)=>{
    const [x,z]=site(...a), [r,s]=site(...b);
    list.push(new T.PlaneGeometry(Math.hypot(r-x,s-z),top-bottom).rotateY(Math.atan2(z-s,r-x))
      .translate((x+r)/2,(bottom+top)/2,(z+s)/2));
  };
  const line=(d:Details,a:Point,b:Point,y:number,width:number,height:number,color:string)=>{
    d.line(site(...a),site(...b),y,width,height,color);
  };
  function mullions(g:Details,a:Point,b:Point,y:number,h:number,bay=2.55) {
    const n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/bay);
    for (let i=0;i<=n;i++) {
      const t=i/n;
      const [x,z]=site(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t);
      g.box(x,y+h/2,z,0.095,h,0.095,metal);
    }
  }
  function glazedEdge(g:Details,list:T.BufferGeometry[],a:Point,b:Point,y:number,top:number) {
    panel(list,a,b,y+0.15,top-0.09);
    line(g,a,b,y+0.075,0.22,0.15,darkStone);
    line(g,a,b,top-0.09,0.18,0.16,metal);
    mullions(g,a,b,y+0.16,top-y-0.26);
  }

  for (const [i,f] of libraryFloors.entries()) {
    const batch=new Details(), panes=paneChunks[i]!;
    const upper=libraryFloors[i+1]?.y??roofHeight;
    const ring=worldRing(boxRing(f.bounds));
    const holes=f.holes.map(({ring:h})=>worldRing(h));
    const topColor=i<2 ? "#a7a198" : i===2 ? "#aaa59a" : i===7 ? "#9fa09a" : "#aaa198";
    batch.extrusion(ring,f.y-0.43,f.y,topColor,holes);
    // 温灰楼板边缘及浅木包板。圆弧与楼板使用同一条边界。
    for (const {ring:hole,rail} of f.holes) {
      if (!rail) continue;
      const radial=hole.length>10;
      const railBay=radial?2:1;
      for (let j=0;j<hole.length;j++) {
        const a=hole[j]!,b=hole[(j+1)%hole.length]!;
        if (i===3 && j===0) continue; // 大阶梯从这里登上二楼
        const dz=Math.abs(a[1]-b[1]);
        let cut = [[a,b]] as [Point,Point][];
        if (!radial && dz<0.001 && (i===4||i===6) && Math.abs(a[0]-b[0])>16) {
          const low=Math.min(a[0],b[0]), high=Math.max(a[0],b[0]);
          if (low<104 && high>107.1) cut=[[[low,a[1]],[104,a[1]]],[[107.1,a[1]],[high,a[1]]]];
        }
        for (const [p,q] of cut) {
          line(batch,p,q,f.y+1.05,0.105,0.10,oak);
          line(batch,p,q,f.y+0.11,0.10,0.14,metal);
          panel(panes,p,q,f.y+0.18,f.y+1.00);
          if (!radial) mullions(batch,p,q,f.y+0.12,0.85,2.4);
          else if (j%railBay===0 || (i===3&&j<3)) {
            const [x,z]=site(...p);
            batch.box(x,f.y+0.57,z,0.06,0.91,0.06,metal);
          }
          if (radial) {
            line(batch,p,q,f.y-0.43,0.33,0.92,"#956746");
            const n=Math.ceil(Math.hypot(q[0]-p[0],q[1]-p[1])/0.180);
            for (let k=0;k<n;k++) {
              const t=k/n;
              const [x,z]=site(p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t);
              batch.box(x,f.y-0.43,z,0.112,0.96,0.16,slat);
            }
          }
        }
      }
    }
    for (const {box,finish} of f.walls) {
      const [a,b,c,d]=box;
      const divider=box[2]-box[0]<0.5 && Math.abs((a+c)/2-122.6)<0.18
        || box[2]-box[0]<0.5 && Math.abs((a+c)/2-156.1)<0.18;
      const cap=upper-0.39;
      if (finish==="glass") {
        const shortU=c-a<d-b;
        const p:Point=shortU?[(a+c)/2,b]:[a,(b+d)/2], q:Point=shortU?[(a+c)/2,d]:[c,(b+d)/2];
        glazedEdge(batch,panes,p,q,f.y,cap);
      } else {
        batch.block(...box,f.y,cap,
          finish==="dark"?"#303947":finish==="display"?"#ece6dc":divider?"#d2c9bc":plaster);
        batch.block(...box,f.y,f.y+0.125,finish==="dark"?"#27303a":"#959087");
      }
    }
    batch.finish(group,"图书馆 "+f.id.toUpperCase()+" 楼板与墙体",{shadows:false,indoor:true});
  }

  // 入口凹廊、屋面和南北的开敞水平方向。西侧的折面石材遮阳被保留。
  shell.extrusion(rect(left,north,right,south),roofHeight-0.56,roofHeight,stone,[rect(...skyTerrace)]);
  for (const u of [left+0.1,right-0.1]) {
    shell.block(u-0.12,north,u+0.12,south,roofHeight,32,metal);
    for (let v=north+1.45;v<south-1.3;v+=2.75) {
      const [x,z]=site(u,v);
      shell.box(x,18.78,z,1.24,25.95,0.30,stone,yaw+(u<cu?-0.5:0.5));
      shell.box(x,18.78,z,0.8,25.95,0.13,"#ac9e8f",yaw+(u<cu?0.42:-0.42));
    }
  }
  shell.block(left,north,arcade,south,5.08,5.51,stone);
  for (const box of porchColumns) shell.block(...box,0.02,5.15,stone);
  for (const [v,inset] of [[north,north+7.9],[south,south-8.2]] as const) {
    const n=Math.min(v,inset), s=Math.max(v,inset);
    shell.block(arcade,n,right,s,5.06,5.48,stone);
    shell.block(left,v-0.10,right,v+0.10,roofHeight-0.34,32,stone);
    for (const f of libraryFloors.slice(3)) {
      shell.block(left,v-0.14,right,v+0.14,f.y-0.16,f.y+0.35,stone);
    }
  }

  // 方庭院的底面在二层。上部各层在落地窗后可见树冠，六层可走到庭院边。
  for (const c of libraryCourts) {
    const [u,v,r,t]=c;
    const baseY=libraryFloors[3].y;
    shell.block(u+0.35,v+0.35,r-0.35,t-0.35,baseY,baseY+0.095,"#777f64");
    for (const [x,z] of [[u+3,v+3.05],[r-3.85,t-2.66]]) {
      const [wx,wz]=site(x!,z!);
      shell.geometry(new T.CylinderGeometry(0.13,0.21,2.9,8).translate(wx,baseY+1.45,wz),"#806649");
      // 同一组低多边形树冠可从二至六层看到。
      for (const [dx,dz,y,w] of [[-0.85,0.1,2.85,1.57],[0.7,0.25,3.42,1.78],[0,-0.68,4.33,1.62]]) {
        shell.geometry(new T.IcosahedronGeometry(w!,1).scale(1,1.09,0.9)
          .translate(wx+dx!,baseY+y!,wz+dz!), y!>4?"#8f9d63":"#718657");
      }
    }
  }

  for (const stair of libraryStairs) {
    const y0=stair.lower.y, top=stair.upper.y;
    for (const f of stair.flights) {
      const [a,b,c,d]=f.box;
      const steps=f.style==="seat"?12:Math.ceil((f.high-f.low)/0.172);
      const run=(d-b)/steps, rise=(f.high-f.low)/steps;
      const start=f.northbound?d:b, direction=f.northbound?-1:1;
      const surface=f.style==="seat"?"#a87953":f.style==="oak"?"#aaa090":"#655c54";
      for (let i=0;i<steps;i++) {
        const x=start+direction*run*i, z=x+direction*run, y=f.low+rise*(i+1);
        stairModel.block(a,Math.min(x,z),c,Math.max(x,z),y-rise-0.22,y,surface);
        stairModel.block(a,x-0.018,c,x+0.018,y-0.033,y+0.006,f.style==="seat"?"#d2ab87":"#cab89d");
      }
      if (stair.landing || f.style==="seat") continue; // 折返梯靠墙设置，主楼梯台阶座席保持连续
      for (const u of [a,c]) {
        const v0=f.northbound?d:b, v1=f.northbound?b:d;
        const [x,z]=site(u,v0), [r,s]=site(u,v1);
        beam(rails,new T.Vector3(x,f.low+1.0,z),new T.Vector3(r,f.high+1.0,s),0.092,
          f.style==="oak"?oak:"#f4eee4");
        for (let i=0;i<=9;i++) {
          const t=i/9;
          const [rx,rz]=site(u,v0+t*(v1-v0));
          rails.box(rx,f.low+t*(f.high-f.low)+0.48,rz,0.055,0.95,0.055,metal);
        }
      }
    }
    if (stair.landing) stairModel.block(...stair.landing.box,stair.landing.y-0.42,stair.landing.y,"#888076");
    if (!stair.landing && stair!==artStair && stair.flights.some(f=>f.style==="seat")) {
      const [a,b,c,d]=mainStairBox;
      // 台阶下方可从一层东、西面看到连续的木饰面。
      stairModel.block(a,b,c,b+0.24,y0,top-0.10,oak);
      for (const u of [a-0.22,c+0.22]) stairModel.block(u-0.34,b+1.08,u+0.34,b+1.76,y0,top,plaster);
      stairModel.block(a,d-0.09,c,d,y0,y0+0.12,darkStone);
    }
  }
  // B1 大楼梯地面边上的三面护栏，北端是从大厅下行的入口。
  const [a,b,c,d]=artStair.flights[0]!.box;
  for (const [p,q] of [[[a,b],[a,d]],[[c,b],[c,d]],[[a,d],[c,d]]] as [Point,Point][]) {
    line(rails,p,q,1.07,0.095,0.09,oak);
    panel(paneChunks[2]!,p,q,0.15,1.01);
    mullions(rails,p,q,0.02,1.0,2.1);
  }

  // 25.2 米钢穹顶落在六层露天内院，外圈最高点约 32 米。
  const roofY=libraryFloors[7].y;
  const spring=26.25, domeRise=1.98;
  shell.extrusion(circle(cu,cv,domeRadius+0.90,96),roofY-0.42,roofY+0.27,"#a89d88",[circle(cu,cv,domeRadius,96)]);
  const ribs=quality.level==="low"?24:32, rings=quality.level==="low"?5:8;
  const surface = (r:number,t:number) => {
    const [x,z]=site(cu+r*Math.cos(t),cv+r*Math.sin(t));
    return new T.Vector3(x,spring+domeRise*(1-(r/domeRadius)**2),z);
  };
  const glassVertices:number[]=[];
  const push=(...points:T.Vector3[])=>{ for (const p of points) glassVertices.push(p.x,p.y,p.z); };
  for (let i=0;i<ribs;i++) {
    const t=2*Math.PI*i/ribs, next=2*Math.PI*(i+1)/ribs;
    const u=cu+domeRadius*Math.cos(t), v=cv+domeRadius*Math.sin(t);
    const nextAt:Point=[cu+domeRadius*Math.cos(next),cv+domeRadius*Math.sin(next)];
    const at:Point=[u,v];
    line(shell,at,nextAt,spring-0.12,0.24,0.20,metal);
    glazedEdge(shell,paneChunks[7]!,at,nextAt,roofY+0.12,spring-0.14);
    for (let j=0;j<rings;j++) {
      const r0=domeRadius*j/rings, r1=domeRadius*(j+1)/rings;
      const p=surface(r0,t),q=surface(r1,t),r=surface(r1,next),s=surface(r0,next);
      if (j) push(p,s,q);
      push(q,s,r);
      beam(domeSteel,p,q,0.086,"#cbd3d5");
      beam(domeSteel,q,r,j===rings-1?0.14:0.077,"#d7dfdf");
    }
  }
  const panes=new T.BufferGeometry();
  panes.setAttribute("position",new T.Float32BufferAttribute(glassVertices,3));
  panes.computeVertexNormals();
  const skyLight=new T.Mesh(panes,new T.MeshPhongMaterial({
    color:"#abcfdf", opacity:0.42, transparent:true, side:T.DoubleSide, depthWrite:false, shininess:98,
  }));
  skyLight.name="玻璃穹顶";
  group.add(skyLight);
  for (const [a,b,c,d] of coreBoxes) {
    shell.block(a-0.12,b-0.15,c+0.12,d+0.15,roofHeight-0.58,roofHeight-0.10,stone);
  }
  const lastPanes=paneChunks.flat();
  const glazing=mergeGeometries(lastPanes.map(g=>g.toNonIndexed()));
  if (glazing) {
    const mesh=new T.Mesh(glazing,clearBlue);
    mesh.name="图书馆幕墙与玻璃栏板";
    group.add(mesh);
  }
  for (const piece of lastPanes) piece.dispose();
  shell.finish(group,"图书馆立面与屋顶");
  stairModel.finish(group,"书馆公共楼梯",{shadows:false,indoor:true});
  rails.finish(group,"楼梯与地下入口护栏",{shadows:false,indoor:true});
  domeSteel.finish(group,"穹顶径向钢构",{shadows:false});
  const furnishing = new T.Group();
  furnishing.name = "图书馆 · 近景饰面与陈设";
  libraryFinishes(furnishing);
  addLibraryInteriors(furnishing, group);
  group.add(furnishing);
  sign(group,"沙河校区图书馆",site(137.1,south+0.19),5.20,11.6,0.63,yaw,"#4d5658");
  sign(group,"沙河校区图书馆",site(137.1,north-0.19),5.20,11.6,0.63,yaw+Math.PI,"#4d5658");
  const [x,z]=site(cu,cv);
  return (playerX:number,playerZ:number)=>{
    furnishing.visible = Math.hypot(playerX-x,playerZ-z)<116;
  };
}

function beam(d:Details,a:T.Vector3,b:T.Vector3,w:number,color:string) {
  const delta=b.clone().sub(a), mid=a.clone().lerp(b,0.5);
  const rot=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),delta.clone().normalize());
  d.geometry(new T.BoxGeometry(w,delta.length(),w).applyQuaternion(rot).translate(mid.x,mid.y,mid.z),color);
}

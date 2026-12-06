import * as T from "three";
import { quality } from "../core/quality.ts";
import { library, rect, site, type Point } from "./data/campus.ts";
import { circle, Details, sign, yaw } from "./geometry.ts";
import {
  artScreen, boxAt, digitalHall, libraryCourts, libraryFloors, libraryStairs,
  roofPlanter, skyTerrace, terraceBeds, type FloorPlan, type LocalBox,
} from "./library-plan.ts";

const maple="#ac835c", oak="#9a6847", walnut="#704b38", warmWhite="#f3eae0", dark="#535457";
const books=["#b07f66","#ad976d","#7a818a","#778f92","#95826f","#ad9f8b","#bfbbb1","#7d8d73","#a58178"];
const {left, right, north, south, center:[cu,cv]}=library;
const colors={
  reading:"#b3a698", office:"#b8ab9b", light:"#f3e1bb", fabric:"#9ea4a6", aqua:"#718f91",
};

interface Book { box: LocalBox; floor: number; high: number; color: string }

function shelf(d:Details, pieces:Book[], prop:LocalBox, y:number, variant:number) {
  const [a,b,c,e]=prop, alongU=c-a>e-b, length=alongU?c-a:e-b, width=alongU?e-b:c-a;
  const along=(start:number,end:number,near:number,far:number):LocalBox=>alongU
    ?[a+start,b+near,a+end,b+far]:[a+near,b+start,a+far,b+end];
  const tiers=5, top=2.05, rows=quality.level==="low"?6:Math.ceil(length/0.32);
  d.block(...along(0,length,0,width),y+0.055,y+0.18,oak);
  d.block(...along(0,length,0,width),y+top-0.09,y+top,maple);
  d.block(...along(0,0.12,0,width),y+0.12,y+top,oak);
  d.block(...along(length-0.12,length,0,width),y+0.12,y+top,oak);
  for (let x=1.38;x<length-0.35;x+=1.38) {
    d.block(...along(x,x+0.045,0.05,width-0.05),y+0.15,y+top-0.09,walnut);
  }
  d.block(...along(0.12,length-0.12,width*0.48,width*0.52),y+0.14,y+top-0.09,walnut);
  for (let row=0;row<tiers;row++) {
    const h=y+0.15+row*0.358;
    d.block(...along(0.1,length-0.1,0,width),h,h+0.04,row===0?oak:maple);
    for (let j=0;j<rows;j++) {
      const lengthPer=(length-0.29)/rows;
      const off=0.145+j*lengthPer;
      const n=variant+j*7+row*17;
      if (n%13===0) continue;
      for (const [near,far,shift] of [[0.08,width*0.47,0],[width*0.54,width-0.07,2]]){
        pieces.push({box:along(off,off+lengthPer*(0.84+n%4*0.035),near!,far!),
          floor:h+0.04,high:h+0.235+n%5*0.018,color:books[(n+shift!)%books.length]!});
      }
    }
  }
  // 架端书目标签。
  d.block(...along(0.005,0.015,width*0.26,width*0.73),y+1.22,y+1.48,warmWhite);
}

function showBooks(group:T.Group,pieces:Book[],label:string) {
  if (!pieces.length) return;
  const batch = new T.InstancedMesh(new T.BoxGeometry(), new T.MeshLambertMaterial({
    emissive: "#b59b77", emissiveIntensity:0.12,
  }),pieces.length);
  const dummy=new T.Object3D();
  const color=new T.Color();
  dummy.rotation.y=yaw;
  for (const [i,{box:[a,b,c,d],floor,high,color:tone}] of pieces.entries()) {
    const [x,z]=site((a+c)/2,(b+d)/2);
    dummy.position.set(x,(floor+high)/2,z);
    dummy.scale.set(c-a,high-floor,d-b);
    dummy.updateMatrix();
    batch.setMatrixAt(i,dummy.matrix);
    batch.setColorAt(i,color.set(tone));
  }
  batch.name=label+" · 书架藏书";
  batch.computeBoundingSphere();
  group.add(batch);
}

function desk(d:Details,lights:Details,box:LocalBox,y:number,index:number) {
  const [a,b,c,e]=box, length=c-a, width=e-b;
  const north=b+Math.min(0.36,width*0.24), south=e-Math.min(0.36,width*0.24);
  d.block(a,north,c,south,y+0.70,y+0.76,index%4===0?"#825233":"#a87a51");
  for (const u of [a+0.10,c-0.14]) {
    for (const v of [north+0.11,south-0.15]) d.block(u,v,u+0.052,v+0.052,y+0.02,y+0.72,dark);
  }
  const chairs=Math.floor(length/0.87);
  for (let j=0;j<chairs;j++) {
    const u=a+(j+0.5)*length/chairs;
    for (const v of [b+0.20,e-0.20]) {
      const back = v<b+width/2 ? v-0.21 : v+0.16;
      d.block(u-0.205,v-0.15,u+0.205,v+0.15,y+0.39,y+0.46,index%3===0?"#75858b":"#a49a8d");
      d.block(u-0.205,back,u+0.205,back+0.052,y+0.67,y+0.85,oak);
      for (const x of [u-0.17,u+0.14]) d.block(x,back,x+0.041,back+0.044,y+0.43,y+0.73,oak);
      for (const x of [u-0.17,u+0.14]) d.block(x,v-0.13,x+0.039,v+0.13,y+0.025,y+0.4,dark);
    }
  }
  const v=(b+e)/2;
  if (index%3===0 && width>=1.35) {
    d.block(a+0.18,v-0.027,c-0.18,v+0.027,y+0.76,y+1.00,"#c1b9aa");
    for (let u=a+0.76;u<c-0.35;u+=1.3) {
      d.block(u-0.055,v-0.04,u+0.055,v+0.04,y+0.76,y+0.85,dark);
      lights.block(u-0.061,v-0.041,u+0.061,v+0.041,y+0.85,y+0.861,"#e7eadc");
    }
  } else {
    for (let u=a+0.77;u<c-0.37;u+=1.48) {
      const [x,z]=site(u,v);
      d.block(u-0.15,v-0.1,u+0.15,v+0.1,y+0.76,y+0.787,"#ae8c54");
      d.block(u-0.024,v-0.025,u+0.024,v+0.025,y+0.78,y+1.08,"#ab8753");
      lights.geometry(new T.SphereGeometry(0.151,10,6).scale(1,0.49,0.69).translate(x,y+1.075,z),"#fff2d0");
    }
  }
}

function lounge(d:Details,box:LocalBox,y:number,index:number) {
  const [a,b,c,e]=box, color=index%3===0?"#577e8a":index%3===1?"#c0ae94":"#8b8f88";
  d.flat(circle((a+c)/2,(b+e)/2,Math.min((c-a)/2,1.75),24),y+0.007,index%3===0?"#829e9a":"#bcac98");
  d.block(a,b,c,b+0.69,y+0.15,y+0.49,color);
  d.block(a,b,c,b+0.17,y+0.34,y+0.94,color);
  for (const u of [a,c-0.18]) d.block(u,b+0.10,u+0.18,b+0.72,y+0.36,y+0.66,color);
  d.block(a+0.55,e-0.65,c-0.55,e-0.09,y+0.41,y+0.47,oak);
  for (const u of [a+0.6,c-0.66]) d.block(u,e-0.61,u+0.062,e-0.14,y+0.02,y+0.44,dark);
}

function fitOut(d:Details,lights:Details,bookParts:Book[],f:FloorPlan) {
  const y=f.y;
  for (const [i,{box,kind}] of f.props.entries()) {
    const [a,b,c,e]=box;
    switch (kind) {
      case "shelf": shelf(d,bookParts,box,y,i); break;
      case "desk": desk(d,lights,box,y,i); break;
      case "lounge": lounge(d,box,y,i); break;
      case "column": {
        const [x,z]=site((a+c)/2,(b+e)/2);
        const h=y===0?5.42:8.37;
        d.geometry(new T.CylinderGeometry((c-a)/2,(c-a)/2,h,18).translate(x,y+h/2,z),warmWhite);
        d.geometry(new T.CylinderGeometry((c-a)/2+0.035,(c-a)/2+0.035,0.12,18).translate(x,y+0.06,z),dark);
        break;
      }
      case "cafe": {
        const [x,z]=site((a+c)/2,(b+e)/2);
        d.geometry(new T.CylinderGeometry(0.49,0.49,0.055,18).translate(x,y+0.73,z),maple);
        d.geometry(new T.CylinderGeometry(0.055,0.19,0.72,9).translate(x,y+0.36,z),dark);
        for (const [u,v] of [[a+0.35,(b+e)/2],[c-0.35,(b+e)/2],[(a+c)/2,e-0.34]]) {
          const [x,z]=site(u!,v!);
          d.geometry(new T.CylinderGeometry(0.25,0.19,0.085,12).translate(x,y+0.44,z),i%2?"#817c75":"#95664e");
          d.geometry(new T.CylinderGeometry(0.036,0.12,0.41,8).translate(x,y+0.20,z),walnut);
        }
        break;
      }
      case "lift": {
        const cap=y+(f.id==="1f"?5.47:f.id==="6f"?4.25:3.95);
        d.block(...box,y,cap,"#d9d0c2");
        for (const u of [a+1.55,c-1.55]) {
          d.block(u-0.81,e-0.012,u+0.81,e+0.043,y+0.05,y+2.49,dark);
          d.block(u-0.743,e+0.035,u-0.019,e+0.060,y+0.08,y+2.41,"#74787a");
          d.block(u+0.019,e+0.035,u+0.743,e+0.060,y+0.08,y+2.41,"#868782");
          d.block(u-0.42,e+0.042,u+0.42,e+0.076,y+2.65,y+2.84,"#383d3b");
          lights.block(u-0.08,e+0.071,u+0.08,e+0.078,y+2.70,y+2.74,"#ceb68a");
        }
        break;
      }
      case "gate":
        d.block(...box,y+0.015,y+0.92,"#343e45");
        d.block(a+0.012,b+0.02,c-0.012,e-0.02,y+0.92,y+0.959,"#859293");
        lights.block(a+0.045,e-0.22,c-0.045,e-0.11,y+0.957,y+0.966,"#79bb9a");
        break;
      case "screen":
        d.block(...box,y+0.05,y+4.65,"#384750");
        d.block(a-0.035,b+0.24,a+0.03,e-0.24,y+0.91,y+4.35,"#243d54");
        break;
      case "pod":
        d.block(...box,y+0.02,y+2.32,"#526063");
        d.block(a+0.10,b-0.011,c-0.10,b+0.016,y+0.21,y+2.09,"#739193","glass");
        d.block(c-0.20,b-0.025,c-0.14,b+0.008,y+0.88,y+1.17,"#d3d2c9");
        d.block(a+0.2,b+0.081,c-0.2,b+0.11,y+2.05,y+2.11,"#ddc395");
        break;
      case "locker":
        d.block(...box,y,y+1.91,"#aa9c83");
        for (let k=0;k<12;k++) {
          const x=a+(c-a)*k/12;
          for (let r=0;r<6;r++) {
            const z=y+0.09+r*0.29;
            d.block(x+0.015,e-0.03,x+(c-a)/12-0.013,e+0.006,z,z+0.273,"#b8ac95");
          }
        }
        break;
      case "archive": {
        d.block(...box,y+0.05,y+2.31,"#8c9291");
        d.block(a,b-0.025,c,b+0.04,y+0.09,y+2.26,"#afb4b1");
        d.block(a+0.035,b-0.044,c-0.035,b-0.023,y+0.75,y+1.40,"#444b49");
        d.block(a+0.21,b-0.045,c-0.21,b-0.024,y+1.51,y+1.77,"#e0e1dc");
        const [x,z]=site((a+c)/2,b-0.068);
        d.geometry(new T.TorusGeometry(0.20,0.022,5,16).rotateY(yaw).translate(x,y+1.03,z),"#b4bab6");
        for (const u of [a+0.12,c-0.14]) d.block(u,b-0.38,u+0.021,e+0.39,y+0.003,y+0.010,"#535b5c");
        for (let v=b+0.4;v<e-0.25;v+=1.23) {
          for (let r=0;r<4;r++) d.block(a-0.016,v,c+0.015,v+0.91,y+0.29+r*0.48,y+0.57+r*0.48,books[(i+r)%books.length]!);
        }
        break;
      }
      case "counter":
        d.block(...box,y+0.035,y+1.02,oak);
        d.block(a-0.065,b-0.065,c+0.065,e+0.055,y+1.02,y+1.11,"#ddd1ba");
        for (let u=a+0.52;u<c-0.35;u+=1.65) d.block(u,b+0.37,u+0.44,b+0.45,y+1.24,y+1.61,dark);
        break;
      case "exhibit":
        d.block(...box,y+0.015,y+2.54,"#e8e1d7");
        d.block(a-0.06,b-0.06,c+0.06,e+0.06,y,y+0.11,"#c7bdb0");
        break;
      case "seat":
        for (let u=a;u<c-0.48;u+=0.76) {
          d.block(u,b,u+0.56,e,y+0.12,y+0.41,"#514247");
          d.block(u,b+0.60,u+0.56,e,y+0.38,y+0.87,"#80485b");
          d.block(u+0.038,b+0.55,u+0.52,e-0.08,y+0.43,y+0.86,"#87586c");
          d.block(u-0.035,b+0.21,u+0.035,e,y+0.39,y+0.59,"#b49170");
        }
        break;
      case "stage":
        d.block(...box,y+0.01,y+0.44,oak);
        d.block(a+3.8,e-0.31,c-3.8,e-0.06,y+0.44,y+3.48,"#44464d");
        d.block(a+4.1,e-0.34,c-4.1,e-0.30,y+0.66,y+3.24,"#eeece6");
        break;
    }
  }
}

function lighting(d:Details, f:FloorPlan, height:number) {
  const y=f.y;
  const bands = f.y<0 ? [107.5,129.2,138.0,144.7,165.6] : [112,119,128.85,151.15,162.2,167.1];
  for (const u of bands) for (let v=f.y<0?1:23;v<105;v+=4.5) {
    const p:Point=[u,v];
    if (f.holes.some(({ring})=>{
      const us=ring.map(a=>a[0]),vs=ring.map(a=>a[1]);
      return u>=Math.min(...us)-0.22 && u<=Math.max(...us)+0.22 &&
        v>=Math.min(...vs)-1.5 && v<=Math.max(...vs)+1.5;
    }) || (f.y>=23.6 && boxAt(p,skyTerrace)) ||
      libraryStairs.some(stair=>stair.lower===f && stair.lowerBox && boxAt(p,stair.lowerBox,0.1))) continue;
    d.block(u-0.029,v-1.45,u+0.029,v+1.45,height,height+0.06,"#fff0d3");
  }
  if (![0,5.9,14.7].includes(y)) return;
  const rings = y===0 ? [[cu-19,cv-6],[cu+20,cv+5],[cu-18,cv+15],[cu+18,cv-13]]
    : [[121,46],[121,68],[159,46],[159,68]];
  for (const [u,v] of rings) {
    const [x,z]=site(u!,v!);
    d.geometry(new T.TorusGeometry(0.92,0.036,6,36).rotateX(Math.PI/2).translate(x,height-0.31,z),"#f6e4c1");
  }
  if (y===0) return;
  for (let v=24;v<94;v+=8.4) {
    for (const u of [104.6,115.4]) {
      const [x,z]=site(u,v);
      d.geometry(new T.SphereGeometry(0.38,14,9).translate(x,height+(v%3-1.6),z),"#f5e8d2");
    }
  }
}

export function addLibraryInteriors(group:T.Group, lightParent:T.Group) {
  const lightMat=new T.MeshBasicMaterial({vertexColors:true});
  for (const [i,f] of libraryFloors.entries()) {
    const y=f.y, furniture=new Details(), lights=new Details();
    const pieces:Book[]=[];
    fitOut(furniture,lights,pieces,f);
    lighting(lights,f,(libraryFloors[i+1]?.y??31.85)-0.60);
    if (y===0) {
      for (const [r,width,color] of [[7.9,0.12,"#b4a99a"],[12.0,0.27,"#c8bfb0"],[13.1,0.11,"#998e81"]] as const) {
        furniture.flat(circle(cu,cv,r,96),0.009,color,[circle(cu,cv,r-width,96)]);
      }
      furniture.flat(circle(cu,cv,3.05),0.025,"#dbd4c4");
      furniture.flat(circle(cu,cv,3.12),0.029,"#8f8375",[circle(cu,cv,3.09)]);
      sign(group,"总服务台",site(148.5,93.78),1.28,2.4,0.34,yaw,"#f2eadc","#72513d");
      sign(group,"阅学空间",site(113.7,48.4),3.02,3.9,0.51,yaw+Math.PI,"#4e4b43");
      sign(group,"阅览楼层　2F–6F",site(159.93,49.5),3.6,7.2,0.57,yaw-Math.PI/2,"#d8e8ed","#24455e");
      sign(group,"艺术馆　B1　　密集书库　B2",site(159.93,49.5),2.53,7.2,0.46,yaw-Math.PI/2,"#cfdde4","#24455e");
    } else if (y>0) {
      furniture.solidRect(129,95.95,150.9,96.65,y+0.006,colors.reading);
      furniture.solidRect(129,18.42,150.9,19.02,y+0.006,colors.reading);
      for (const [dir,v] of [[1,y===23.6?skyTerrace[3]:97.2],[-1,y===23.6?skyTerrace[1]:18.1]] as const) {
        const room=f.zones.find(z=>z.label.startsWith(String(i-1)) && (dir===1?z.box[1]>90:z.box[3]<20));
        if (room) sign(group,room.label,site(cu, v-dir*0.14),y+2.56,5.6,0.38,yaw+(dir===1?Math.PI:0),warmWhite,dark);
      }
    }
    if (f.id==="5f") {
      for (let n=0;n<32;n++) {
        const angle=n*Math.PI*2/32;
        const [x,z]=site(cu+14.21*Math.cos(angle),cv+14.21*Math.sin(angle));
        lights.geometry(new T.SphereGeometry(0.075,8,5).scale(1,0.35,1).translate(x,23.14,z),"#fff4d6");
      }
    }
    if (f.id==="b1") {
      decorateMuseum(furniture,group,y);
      furniture.solidRect(...digitalHall,y+0.011,"#363c47");
      const [a,b,c,d]=digitalHall, [x,z]=site((a+c)/2,(b+d)/2);
      const ceiling=new T.Mesh(new T.PlaneGeometry(c-a,d-b),
        new T.MeshBasicMaterial({color:"#393a40",side:T.DoubleSide}));
      ceiling.rotation.set(-Math.PI/2,0,0);
      ceiling.rotateOnWorldAxis(new T.Vector3(0,1,0),yaw);
      ceiling.position.set(x,y+4.94,z);
      group.add(ceiling);
      for (const u of [104.82,147.79]) for (let v=92.2;v<108.7;v+=0.55)
        furniture.block(u-0.05,v,u+0.10,v+0.38,y+0.18,y+3.64,"#85766d");
      sign(group,"沙河校区图书馆",site(126.3,107.91),y+3.79,4.1,0.32,yaw+Math.PI,warmWhite);
    }
    if (f.id==="2f" || f.id==="4f") {
      const soffit=(libraryFloors[i+2]?.y??31.85)-0.48;
      for (let v=17;v<=98;v+=0.49) furniture.block(100.35,v,117.93,v+0.125,soffit-0.16,soffit,"#aa8d71");
      const band=f.y+4.7;
      for (let v=24;v<94;v+=8.4) for (const u of [104.6,115.4]) {
        const bottom=(libraryFloors[i+1]!.y-0.60)+(v%3-1.6);
        furniture.block(u-0.012,v-0.012,u+0.012,v+0.012,Math.min(band,bottom),soffit,"#aca698");
      }
    }
    if (f.id==="b2") {
      for (const {box,label} of f.zones) {
        if (box[2]-box[0] < 20) continue;
        const west=box[2]<cu;
        sign(group,label,site(west?box[2]+0.12:box[0]-0.12,(box[1]+box[3])/2),y+2.78,
          2.65,0.37,yaw+(west?Math.PI/2:-Math.PI/2),"#f5eee2","#5b6769");
      }
    }
    if (f.id==="3f") {
      sign(group,"302",site(157.72,102.25),y+2.35,0.9,0.30,yaw-Math.PI/2,warmWhite,dark);
    }
    furniture.finish(group,"图书馆 "+f.id.toUpperCase()+" 家具",{shadows:false,indoor:true});
    const fixtures=new T.Group();
    lights.finish(fixtures,"图书馆 "+f.id.toUpperCase()+" 照明",{shadows:false});
    fixtures.traverse(child=>{ if (child instanceof T.Mesh) child.material=lightMat; });
    group.add(fixtures);
    showBooks(group,pieces,f.id.toUpperCase());
  }

  const terrace=new Details(), y=23.6;
  for (const [a,b,c,d] of libraryCourts) {
    terrace.extrusion(rect(a-0.22,b-0.22,c+0.22,d+0.22),y,y+0.14,"#a79e8d",[rect(a,b,c,d)]);
  }
  terrace.flat(circle(cu,cv,19.12,96),y+0.013,"#dad8d0",[circle(cu,cv,roofPlanter.outer,96)]);
  terrace.flat(circle(cu,cv,18.45,96),y+0.016,"#818d91",[circle(cu,cv,18.13,96)]);
  terrace.extrusion(circle(cu,cv,roofPlanter.outer,96),y,y+0.30,"#bdb4a5",[circle(cu,cv,roofPlanter.inner,96)]);
  terrace.flat(circle(cu,cv,roofPlanter.outer-0.12,96),y+0.31,"#526b42",[circle(cu,cv,roofPlanter.inner+0.07,96)]);
  for (let i=0;i<142;i++) {
    const t=i*Math.PI*2/142,r=roofPlanter.inner+0.35+(i%3)*0.12;
    const [x,z]=site(cu+r*Math.cos(t),cv+r*Math.sin(t));
    terrace.geometry(new T.IcosahedronGeometry(0.30+(i%4)*0.024,0)
      .scale(1,1.27,1).translate(x,y+0.47,z),i%3===0?"#627b49":"#79925c");
    if (i%3===0) terrace.geometry(new T.IcosahedronGeometry(0.101,0)
      .translate(x,y+0.81,z),["#bc5b70","#c97a80","#faf1d4"][i%9/3]!);
  }
  for (const [a,b,c,d] of terraceBeds) {
    terrace.block(a,b,c,d,y+0.004,y+0.38,"#b4aa96");
    terrace.solidRect(a+0.15,b+0.15,c-0.15,d-0.15,y+0.39,"#6e8651");
    for (let v=b+1.6;v<d-0.65;v+=1.5) for (let u=a+0.65;u<c-0.4;u+=0.89) {
      const [x,z]=site(u,v);
      terrace.geometry(new T.IcosahedronGeometry(0.55,0).scale(1,0.71,1).translate(x,y+0.55,z),"#7d925f");
    }
  }
  terrace.finish(group,"六层屋顶花园",{shadows:false});

  // 少量补光搭配发光灯具，地下长廊和中庭共用校园昼夜模式。
  for (const [u,v,y,power,dist] of [[cu,cv,16,315,24],[128,52,-1.4,50,15],[147,70,-2.1,39,13]]) {
    const light=new T.PointLight("#fff1df",power!,dist!,2);
    const [x,z]=site(u!,v!);
    light.position.set(x,y!,z);
    lightParent.add(light);
  }
}

function decorateMuseum(mesh:Details,group:T.Group,y:number) {
  sign(group,"北航艺术馆",site(137.0,39.8),y+2.63,3.85,0.64,yaw,"#344850","#eee8dc");
  sign(group,"光影苍穹",site(146.4,60.84),y+2.5,4.5,0.53,yaw+Math.PI,"#fff0d3","#394555");
  sign(group,"报告厅",site(133.1,91.45),y+2.73,3.0,0.41,yaw+Math.PI,warmWhite,"#785947");

  // 自绘的装饰画用于呈现展陈尺度与灯光。
  const canvas=document.createElement("canvas");
  canvas.width=512; canvas.height=256;
  const c=canvas.getContext("2d")!;
  c.fillStyle="#e5dfc7"; c.fillRect(0,0,512,256);
  for (let k=0;k<7;k++) {
    c.fillStyle=["#c0c4b0","#acb8a6","#91a39d","#7e9791","#6b8279","#536e67","#44615a"][k]!;
    c.beginPath(); c.moveTo(-8,256);
    for (let i=0;i<46;i++) {
      const x=i*12,y0=125+k*16+Math.sin((i+k*3.3)*0.25)*48*Math.sin((i+k+3)*0.059)**2;
      c.lineTo(x,y0);
    }
    c.lineTo(541,256); c.fill();
  }
  c.fillStyle="#a85946"; c.fillRect(453,202,16,16);
  const art=new T.CanvasTexture(canvas);
  art.colorSpace=T.SRGBColorSpace;
  const artMat=new T.MeshBasicMaterial({map:art});
  const nightMat=new T.MeshBasicMaterial({map:art,color:"#bdd0c2"});
  const amberMat=new T.MeshBasicMaterial({map:art,color:"#e8c298"});
  const artStyles=[artMat,nightMat,amberMat];
  for (const [g,v] of [40.8,45.3,50,57.5,62,67.3,70.6].entries()) {
    const x=g%2===0?111.25:136.84;
    const [px,pz]=site(x,v);
    const board=new T.Mesh(new T.PlaneGeometry(1.78+g%3*0.38,1.14+g%2*0.24),artStyles[g%3]);
    board.position.set(px,y+1.78,pz);
    board.rotation.y=yaw+(g%2===0?Math.PI/2:-Math.PI/2);
    group.add(board);
  }
  for (const [i,v] of [41.6,45.9,58.6,65,69.3].entries()) {
    for (const dir of [-1,1]) {
      const [px,pz]=site(124.20,v+0.227*dir);
      const frame=new T.Mesh(new T.PlaneGeometry(2.76-i%3*0.41,1.39),artStyles[(i+dir+3)%3]);
      frame.position.set(px,y+1.56,pz);
      frame.rotation.y=yaw+(dir<0?Math.PI:0);
      group.add(frame);
    }
  }
  const [u,v]=artScreen.point, r=artScreen.radius;
  const screenCanvas=document.createElement("canvas");
  screenCanvas.width=1024; screenCanvas.height=256;
  const s=screenCanvas.getContext("2d")!;
  const gradient=s.createLinearGradient(0,0,1000,240);
  gradient.addColorStop(0,"#223746"); gradient.addColorStop(0.4,"#435e6d"); gradient.addColorStop(1,"#303952");
  s.fillStyle=gradient; s.fillRect(0,0,1024,256);
  for (let i=0;i<85;i++) {
    const x=(i*7919)%1024, h=(i*919)%241+6;
    s.fillStyle=i%4===0?"#e6d58f":"#91b1bf"; s.globalAlpha=i%5*0.12+0.15;
    s.beginPath(); s.arc(x,h,i%5*0.67+0.28,0,Math.PI*2); s.fill();
  }
  s.globalAlpha=0.86;
  for (let i=0;i<6;i++) {
    s.strokeStyle=["#c2c58e","#b2d4c4","#b9ad8d"][i%3]!;
    s.lineWidth=1.35+i*0.3;
    s.beginPath();
    s.moveTo(0,157);
    s.bezierCurveTo(222,58+i*23,535,221-i*27,1024,125+i*8);
    s.stroke();
  }
  const tex=new T.CanvasTexture(screenCanvas);
  tex.colorSpace=T.SRGBColorSpace;
  const wall=new T.Mesh(new T.CylinderGeometry(r,r,2.92,40,1,true,artScreen.start,artScreen.sweep),
    new T.MeshBasicMaterial({map:tex,side:T.DoubleSide}));
  const [x,z]=site(u,v);
  wall.rotation.y=yaw;
  wall.position.set(x,y+1.78,z);
  group.add(wall);
  mesh.flat(circle(u,v,r-0.025,64),y+0.014,"#363b40");
}

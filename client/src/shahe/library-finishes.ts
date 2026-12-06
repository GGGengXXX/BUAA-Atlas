import * as T from "three";
import { library, site, type Point } from "./data/campus.ts";
import { yaw } from "./geometry.ts";
import { boxRing, libraryFloors, type LocalBox } from "./library-plan.ts";

type Style = "granite" | "terrazzo" | "timber" | "ceiling";
const materials = new Map<Style,T.MeshLambertMaterial>();
const rgb:Record<Style,number[]> = {
  granite:[118,113,106], terrazzo:[174,167,157], timber:[179,147,108], ceiling:[195,190,179],
};
function finish(style:Style) {
  const saved=materials.get(style);
  if (saved) return saved;
  const canvas=document.createElement("canvas");
  canvas.width=canvas.height=256;
  const ctx=canvas.getContext("2d")!;
  const tile=ctx.createImageData(256,256), base=rgb[style];
  let seed=184;
  const noise=()=>{
    seed=(Math.imul(seed,1664525)+1013904223)|0;
    return (seed>>>0)/4294967296;
  };
  for (let y=0;y<256;y++) for (let x=0;x<256;x++) {
    const u=x/256, v=y/256, grain=noise()-0.5;
    let shade=grain*5;
    if (style==="timber") {
      const board=y>>5, seam=(x+73*board)%256;
      const wave=Math.sin((v*83+Math.sin(u*6.283)*0.42+Math.sin(u*12.566)*0.27)*6.283);
      shade+=((board*23)%9-4)*2+wave*2.7-((y%32<2||seam<1)?18:0);
    } else if (style==="ceiling") {
      shade-=x%8<=1&&y%8<=1?24:0;
    } else {
      const wave=Math.sin(v*12.566+Math.sin(u*6.283)*0.75);
      const seam=Math.abs(Math.sin(u*6.283+v*6.283+wave*1.27));
      shade+=style==="granite"
        ? Math.sin(u*18.85+v*12.566+wave*0.85)*3.6+Math.max(0,0.13-seam)*39
        : (grain>0.46?-13:grain<-0.46?10:0)+wave*1.7;
      if (x===0 || y===0 || (style==="granite" && x===128)) shade-=17;
    }
    const p=(y*256+x)*4;
    for (let k=0;k<3;k++) tile.data[p+k]=base[k]!+shade;
    tile.data[p+3]=255;
  }
  ctx.putImageData(tile,0,0);
  const tex=new T.CanvasTexture(canvas);
  tex.colorSpace=T.SRGBColorSpace;
  tex.wrapS=tex.wrapT=T.RepeatWrapping;
  tex.anisotropy=4;
  const mat=new T.MeshLambertMaterial({
    map:tex, side:style==="ceiling"?T.BackSide:T.FrontSide,
    emissive:"#c3af90",emissiveIntensity:style==="ceiling"?0.37:0.17,
  });
  materials.set(style,mat);
  return mat;
}
function shape(ring:Point[]) {
  const path=new T.Shape();
  ring.forEach(([u,v],i)=>i?path.lineTo(u,-v):path.moveTo(u,-v));
  path.closePath();
  return path;
}
function apply(group:T.Group,ring:Point[],holes:Point[][],y:number,style:Style) {
  const polygon=shape(ring);
  polygon.holes.push(...holes.map(shape));
  const geometry=new T.ShapeGeometry(polygon);
  const pos=geometry.attributes.position, uv=geometry.attributes.uv;
  const unit=style==="timber"?3.6:style==="ceiling"?1.1:1.65;
  for(let i=0;i<pos.count;i++) uv.setXY(i,pos.getX(i)/unit,pos.getY(i)/unit);
  const [x,z]=site(0,0);
  geometry.rotateX(-Math.PI/2).rotateY(yaw).translate(x,y,z);
  const finishMesh=new T.Mesh(geometry,finish(style));
  finishMesh.receiveShadow=true;
  finishMesh.name="图书馆 · "+style;
  group.add(finishMesh);
}
const {left,right,north,south,arcade}=library;
const woodPanels:LocalBox[] = [[109.9,16.4,118.2,48.1],[110,70.1,117.9,99.7]];
export function libraryFinishes(group:T.Group) {
  for (const f of libraryFloors) {
    const ring=boxRing(f.bounds), holes=f.holes.map(h=>h.ring);
    apply(group,ring,holes,f.y+0.003,f.id==="1f"?"granite":"terrazzo");
    if (f.id!=="b2") apply(group,ring,holes,f.y-0.434,"ceiling");
    if (f.id==="1f") {
      for (const panel of woodPanels) apply(group,boxRing(panel),[],f.y+0.008,"timber");
    }
    if (f.id==="2f"||f.id==="4f") {
      apply(group,boxRing([left+1.2,20.1,118.09,95.75]),[],f.y+0.009,"timber");
    }
    if (f.y>=5.9 && f.y<23.6) {
      for (const panel of [[110.8,north+0.6,right-0.61,17.95],[110.8,97.35,right-0.61,south-0.35]] as LocalBox[])
        apply(group,boxRing(panel),[],f.y+0.009,"timber");
    }
  }
  apply(group,boxRing([left+0.3,north+0.42,arcade-0.12,south-0.55]),[],0.008,"terrazzo");
}

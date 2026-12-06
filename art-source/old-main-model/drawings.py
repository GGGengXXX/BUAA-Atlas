"""生成同源的 A3 PDF 图册与米制 DXF。所有内部尺度是 Atlas 模型参数。"""

import json
import math
from pathlib import Path

import ezdxf
from reportlab.lib.colors import HexColor, white
from reportlab.lib.pagesizes import A3, landscape
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.cidfonts import UnicodeCIDFont
from reportlab.pdfgen.canvas import Canvas
from shapely.geometry import LineString, Polygon

OUTPUT = Path(__file__).resolve().parents[2] / "output" / "old-main-model"
data = json.loads((OUTPUT / "geometry.json").read_text())
levels, plans = data["levels"], data["plans"]
width, height = landscape(A3)
pdfmetrics.registerFont(UnicodeCIDFont("STSong-Light"))
pdf = Canvas(str(OUTPUT / "old-main-drawings.pdf"), pagesize=(width, height), pageCompression=1)
pdf.setTitle("学院路老主楼群 | Atlas 建筑重建推定图册")
pdf.setAuthor("BUAA Atlas")
doc = ezdxf.new("R2013")
doc.units = 6
doc.styles.new("ATLAS-CJK", dxfattribs={"font": "simsun.ttc"})
space = doc.modelspace()
ink = "#273e37"
muted = "#5a665f"
rule = "#afbaad"
fade = "#d6ddd4"
paper = "#faf8f0"
colors = {
    "outline": "#41564a", "shell": "#344942", "masonry": "#a15d31", "partition": "#c17e4a",
    "core": "#3e7171", "slab": "#a9b5ab", "roof": "#8b9c8d",
    "basement": "#7d6450", "facade": "#596b5f", "plinth": "#8d7b6b", "trim": "#516055",
    "stair": "#467477", "bridge": "#667c72", "glass": "#74a1a0", "tier": "#9e7451",
    "rail": "#4b6356", "sign": "#a24530", "adjacent": "#9cb7aa",
    "adjacentWall": "#7a9d90", "adjacentRoof": "#819d90", "voids": "#478d8c", "route": "#518b99", "grid": "#adb9a8",
}
layers = {
    "atlas-outline": 7, "estimated-masonry": 32, "estimated-partition": 30, "estimated-stairs": 4,
    "estimated-void": 6, "circulation": 5, "grid": 8, "annotations": 7, "section": 3,
}
for name, color in layers.items():
    doc.layers.new(name, dxfattribs={"color": color})

NOTES = {
    "-1": ("地下层", "校友回忆确认曾使用地下空间。", "面积、层数、标高和楼梯位置均为推定。",
            "本版仅在主楼中央设置一个地下体量。", "图中范围不延伸到主南、主北与主 M。"),
    "1": ("一层", "东门厅、门廊、台阶沿用 Atlas 模型。", "现场导向牌可核主楼与主南的教室方向。",
          "两条翼廊及主 M 西门纳入平面推定。", "S1–S6 的位置和尺寸均需复测。"),
    "2": ("二层", "门厅挑空按已有模型与室内照片表达。", "北端主235、南端主203取自旧考场图。",
          "二层经两侧连廊直通相邻教学楼。", "北通三／四号楼，南通一／二号楼。", "各楼梯井与墙洞为几何工作假设。"),
    "3": ("三层", "主349、主北303／305／307及主南301／305", "为修缮前考场图锚点，房门位置待核。",
          "主323与原主347的双门牌证实部分房号改动。", "图中线条按典型双侧开门走廊推定。"),
    "4": ("四层", "校方确认本层有教学实训及运行空间。", "资料未给出各室在平面中的准确位置。",
          "主南房号取自修缮前示意，主 M 为推定布局。", "主 M 屋面在模型中按四层体量表达。"),
    "5": ("五层", "主楼有共享休闲区及展厅，精确位置待核。", "主北和主南五层房号有校方活动资料支持。",
          "两翼上部覆盖范围、连通方式和标高待测。", "主 M 五层室内范围暂无定位资料。"),
    "6": ("六层", "竣工资料确认设报告厅和会议室。", "本版按较高的中央楼体放入功能区。",
          "报告厅边界和厅室顺序取建模假设。", "屋顶、楼板和楼梯到达处标高待核。"),
}
DXF_TYPES = {"outline":"atlas-outline", "shell":"atlas-outline", "masonry":"estimated-masonry",
             "partition":"estimated-partition", "core":"estimated-stairs", "voids":"estimated-void",
             "stair":"estimated-stairs"}

def color(value):
    return HexColor(value)


def text(x, y, value, size=12, tint=ink):
    pdf.setFillColor(color(tint))
    pdf.setFont("STSong-Light", size)
    pdf.drawString(x,y,value.replace("·", "/").replace("© contributors","贡献者"))


def right(x, y, value, size=12, tint=ink):
    pdf.setFillColor(color(tint))
    pdf.setFont("STSong-Light", size)
    pdf.drawRightString(x,y,value.replace("·", "/"))


def line(a, b, tint=rule, weight=.65, dash=()):
    pdf.setStrokeColor(color(tint))
    pdf.setLineWidth(weight)
    pdf.setDash(*dash) if dash else pdf.setDash()
    pdf.line(*a,*b)
    pdf.setDash()


def chain(points, tint, weight=.8, closed=False, dash=()):
    vertices = list(points)
    if closed:
        vertices.append(vertices[0])
    for a,b in zip(vertices,vertices[1:]):
        line(a,b,tint,weight,dash)


def shape(items, transform, tint, fill=None, weight=.55, dash=()):
    pdf.setStrokeColor(color(tint))
    pdf.setLineWidth(weight)
    if fill:
        pdf.setFillColor(color(fill))
    pdf.setDash(*dash) if dash else pdf.setDash()
    path = pdf.beginPath()
    for item in items:
        for ring in [item["outer"], *item["holes"]]:
            first, *rest = [transform(*point) for point in ring]
            path.moveTo(*first)
            for point in rest:
                path.lineTo(*point)
            path.close()
    pdf.drawPath(path, stroke=1, fill=int(fill is not None), fillMode=0)
    pdf.setDash()


def dxf_rings(items, ox, oy, layer, closed=True):
    for item in items:
        for source in [item["outer"], *item["holes"]]:
            space.add_lwpolyline([(x+ox,oy-z) for x,z in source],close=closed,
                                 dxfattribs={"layer":layer})


def dxf_text(value, pos, size=1.5):
    space.add_text(value,dxfattribs={"height":size,"insert":pos,"layer":"annotations","style":"ATLAS-CJK"})


def label(center, caption, size=10, tint=ink, backdrop=True):
    x,y = center
    length = pdfmetrics.stringWidth(caption,"STSong-Light",size)
    if backdrop:
        pdf.setFillColor(color(paper))
        pdf.rect(x-length/2-2,y-2,length+4,size+3,stroke=0,fill=1)
    text(x-length/2,y,caption,size,tint)


def face(number, title, subtitle):
    pdf.bookmarkPage(number)
    pdf.addOutlineEntry(f"{number}  {title}",number)
    pdf.setFillColor(color(paper))
    pdf.rect(0,0,width,height,stroke=0,fill=1)
    line((36,height-34),(width-36,height-34),ink,2)
    text(36,height-62,"BUAA ATLAS  /  学院路老主楼群",14,muted)
    text(36,height-101,title,32)
    text(37,height-124,subtitle,12,muted)
    right(width-37,height-65,number,24)
    line((36,58),(width-36,58),rule)
    text(36,35,"2026.12.05    ·    单位 m    ·    模型基准 ±0.00 = 东门外广场",10,muted)
    right(width-37,35,"推定图纸 · 供三维建模 · 禁作工程施工",11,"#934f29")


def card(x, top, title, lines, spacing=22):
    line((x,top),(width-40,top),rule,.75)
    text(x,top-25,title,16)
    for i,message in enumerate(lines):
        text(x,top-49-i*spacing,message,11,muted)


def plan_transform(scale, z_max=75):
    return lambda x,z: (73+(x+96)*scale, 117+(z_max-z)*scale)


def dim(a0,b0,af,bf, caption, tint=muted):
    for p,q in [(a0,af),(b0,bf),(af,bf)]:
        line(p,q,tint,.52)
    for x,y in (af,bf):
        line((x-3,y-3),(x+3,y+3),tint,.7)
    label(((af[0]+bf[0])/2,(af[1]+bf[1])/2+4),caption,9,tint)


def scale_bar(x,y,s,meters=20):
    text(x,y+10,"0",9,muted)
    for n in range(1,3):
        text(x+s*meters*n/2-5,y+10,str(meters*n//2),9,muted)
        pdf.setFillColor(color(ink if n==1 else paper))
        pdf.setStrokeColor(color(ink))
        pdf.rect(x+s*meters*(n-1)/2,y,s*meters/2,4,fill=1,stroke=1)
    text(x+s*meters+14,y+1,"m",9,muted)


def stair_mark(transform, stair):
    x0,z0,x1,z1 = stair["bounds"]
    a,b = transform(x0,z0),transform(x1,z1)
    pdf.setStrokeColor(color(colors["stair"]))
    pdf.setLineWidth(.6)
    pdf.rect(a[0],b[1],b[0]-a[0],a[1]-b[1],stroke=1,fill=0)
    along_x = stair["axis"].endswith("x")
    for n in range(1,10):
        t = n/10
        if along_x:
            x = x0+t*(x1-x0)
            line(transform(x,z0),transform(x,z1),colors["stair"],.35)
        else:
            z = z0+t*(z1-z0)
            line(transform(x0,z),transform(x1,z),colors["stair"],.35)
    label(transform((x0+x1)/2,(z0+z1)/2),stair["id"],9,colors["stair"])


def section_marker(plan_point, code, transform):
    p = transform(*plan_point)
    pdf.setFillColor(color(ink))
    pdf.circle(*p,8,stroke=0,fill=1)
    pdf.setFillColor(white)
    pdf.setFont("Helvetica-Bold",8)
    pdf.drawCentredString(p[0],p[1]-2.6,code)


def plan_axes(transform, scale, xvals, zvals):
    for i,x in enumerate(xvals):
        line(transform(x,-72.5),transform(x,72.5),colors["grid"],.48,(2,3))
        label(transform(x,75),str(i+1),9,muted)
    for i,z in enumerate(zvals):
        line(transform(-92,z),transform(7,z),colors["grid"],.48,(2,3))
        label(transform(-94,z),chr(65+i),9,muted)
    ax, ay = transform(55,-70)
    line((ax,ay-35),(ax,ay-6),ink,1.3)
    chain([(ax-4,ay-13),(ax,ay-6),(ax+4,ay-13)],ink,1.3)
    text(ax-5,ay+1,"N",11)
    scale_bar(80,82,scale)


def overall():
    face("A00","总平面与图纸索引","建筑轴向平面 · 比例 1:1200（A3 按原尺寸打印）")
    scale = 1000*72/(25.4*1200)
    t = lambda x,z: (190+(x+94)*scale, 105+(130-z)*scale)
    for key,caption,anchor,fill in [
        ("main","主楼",(-10,0),"#c5d0c1"),("north","主北",(-52,-54),"#dae3d4"),
        ("south","主南",(-52,52),"#dae3d4"),("m","主 M",(-59,-2),"#e1d5c2")]:
        shape(data["ref"][key],t,ink,fill,.9)
        label(t(*anchor),caption,12)
        dxf_rings(data["ref"][key],0,0,"atlas-outline")
        dxf_text(caption,(anchor[0],-anchor[1]))
    for index,bridge in enumerate(data["bridges"]):
        shape([bridge],t,colors["bridge"],"#e5e6dc",.8)
        bounds = Polygon(bridge["outer"]).bounds
        x0,z0,x1,z1 = bounds
        label(t((x0+x1)/2,(z0+z1)/2),["北连廊","南连廊"][index],10)
        dxf_rings([bridge],0,0,"atlas-outline")
    for name, rooms in data["adjacent"].items():
        shape(rooms,t,colors["adjacentWall"],"#c9dacf")
        dxf_rings(rooms,0,0,"atlas-outline")
    for end in data["connections"]:
        x,z = end["path"][-1]
        delta = 18 if end["name"] in ("一号楼","三号楼") else -19
        label(t(x+delta,z),end["name"],10,colors["route"])
    shape(data["portico"],t,ink,"#e6dbc9")
    label(t(16,4),"东门廊",10)
    line(t(-91,0),t(10,0),colors["route"],.65,(5,4))
    line(t(-12,-105),t(-12,110),colors["route"],.65,(5,4))
    for p,key in [((-91,0),"A"),((10,0),"A"),((-12,-105),"B"),((-12,110),"B")]:
        section_marker(p,key,t)
    scale_bar(178,90,scale)
    card(664,684,"图纸索引",[
        "A01  地下假设      A02–A07  F1 至 F6 分层平面",
        "A08  东立面         S01  东西／南北剖面",
        "S02  门厅、楼梯与墙体拼装大样（Atlas）",
        "S03  典型层结构推定与楼梯剖面",
    ])
    card(664,548,"建筑与坐标",[
        "主楼群按主楼、主北、主南三段外廓建立。",
        "主 M 作为西侧后建体量接入，另绘两端过街连廊。",
        "北连廊接三、四号楼，南连廊接一、二号楼。",
        "外廓继承 OpenStreetMap 与 Atlas，本页图上北近似。",
        "各层标高、墙厚、屋面高度及洞口均为模型尺寸。",
    ])
    card(664,389,"资料与判断",[
        "底图：Atlas / OpenStreetMap © contributors（ODbL）。",
        "室内：北航总务部竣工图集、研招办旧考场示意。",
        "楼梯与门厅：2022–2023 年北航现场照片。",
        "内部隔墙、结构轴线、地下范围及现状编号待核。",
    ])
    card(664,229,"图纸使用",[
        "标注用于 GLB、DXF 与三维模型对位。",
        "候选墙体表达砖混建筑的几何假设。",
        "实际承重体系、基础、材料强度与加固做法均待查证。",
    ])
    pdf.linkURL("https://zwb.buaa.edu.cn/info/1244/3982.htm",(665,307,1078,347),relative=0)
    pdf.showPage()


def floor_plan(key, number, index):
    p = plans[key]
    title, *notes = NOTES[key]
    denominator = 1250 if key=="2" else 750
    scale = 1000*72/(25.4*denominator)
    t = (lambda x,z:(150+(x+96)*scale,111+(132-z)*scale)) if key=="2" else plan_transform(scale)
    level = levels[key]
    face(number,title+"平面",f"模型完成面 {level:+.2f} m · 比例 1:{denominator}（A3 按原尺寸打印）")
    if key in ("-1","6"):
        shape(plans["1"]["outline"],t,fade,None,.75,(3,3))
    shape(p["outline"],t,ink,"#f3f3e8",.85)
    scale_axes = [-86,-73,-57,-42,-25,-12,0]
    plan_axes(t,scale,scale_axes,[-69,-52,-35,-17,0,17,35,52,69])
    for kind, fill in (("voids","#dfe9e3"),("masonry","#c78656"),
                       ("partition","#e9c8a6"),("core","#acc7bf"),("shell","#44574c")):
        shape(p[kind],t,colors[kind],fill,.4,(2,2) if kind=="voids" else ())
    if key == "1":
        shape(data["portico"],t,colors["shell"],"#ddd6c7")
        for step in data["steps"]:
            line(t(step["x"],-step["width"]/2),t(step["x"],step["width"]/2),muted,.38)
    if key == "2":
        for bridge in data["bridges"]:
            shape([bridge],t,colors["bridge"],"#d6e1d6",.7)
        for rooms in data["adjacent"].values():
            shape(rooms,t,colors["adjacentWall"],"#bcd2c5")
        for end in data["connections"]:
            path = end["path"]
            chain([t(*p) for p in path],colors["route"],1.15)
            x,z = path[-1]
            step = 15 if end["name"] in ("一号楼","三号楼") else -17
            label(t(x+step,z),end["name"]+" 2F",11,colors["route"])
    for a,b in p["circulation"]:
        line(t(*a),t(*b),colors["route"],.8,(4,3))
    for stair in p["stairs"]:
        stair_mark(t,stair)
    for x,z,name in p["labels"]:
        label(t(x,z),name,9)
    mx = 717
    card(mx,681,"依据与假设",notes)
    card(mx,510,"图例",["深色实线  地图轮廓与外壳", "深橙  候选墙体   浅橙  推定隔墙",
                       "青绿  楼梯／电梯井       蓝虚线  推定公共动线",
                       "定位网格用于模型参考，轴线与跨度均待测。"])
    card(mx,342,"楼层标高",[
        f"B1   {levels['-1']:+.2f}      F1   {levels['1']:+.2f}      F2   {levels['2']:+.2f}",
        f"F3   {levels['3']:+.2f}     F4   {levels['4']:+.2f}     F5   {levels['5']:+.2f}",
        f"F6   {levels['6']:+.2f}     中央屋面 +25.86    冠部 +26.85",
    ])
    card(mx,208,"上下层复核",[
        "双跑楼梯、洞口及梯井尺寸见 S02。",
        "编号带「旧图」的教室以 2021 年考场图为准。",
        "关键信息见 art-source/old-main-building-references.md。",
    ])
    if key=="1":
        dim(t(-91,-72.57),t(-91,72.91),t(-100,-72.57),t(-100,72.91),"约 145.5")
        dim(t(-90.2,64),t(6.25,64),t(-90.2,77),t(6.25,77),"约 96.5")
    ox = 117*(index%4)
    oy = -285-173*(index//4)
    for kind,layer in DXF_TYPES.items():
        if kind in p and kind!="stair":
            dxf_rings(p[kind],ox,oy,layer)
    if key=="2":
        for bridge in data["bridges"]:
            dxf_rings([bridge],ox,oy,"atlas-outline")
        for rooms in data["adjacent"].values():
            dxf_rings(rooms,ox,oy,"atlas-outline")
        for end in data["connections"]:
            space.add_lwpolyline([(ox+x,oy-z) for x,z in end["path"]],
                                 dxfattribs={"layer":"circulation"})
            x,z=end["path"][-1]
            dxf_text(end["name"]+" 2F",(ox+x,oy-z),1.15)
    for x in scale_axes:
        space.add_line((ox+x,oy+73),(ox+x,oy-73),dxfattribs={"layer":"grid"})
    for z in [-69,-52,-35,-17,0,17,35,52,69]:
        space.add_line((ox-93,oy-z),(ox+8,oy-z),dxfattribs={"layer":"grid"})
    for a,b in p["circulation"]:
        space.add_line((ox+a[0],oy-a[1]),(ox+b[0],oy-b[1]),dxfattribs={"layer":"circulation"})
    for stair in p["stairs"]:
        x0,z0,x1,z1 = stair["bounds"]
        dxf_rings([{"outer":[(x0,z0),(x1,z0),(x1,z1),(x0,z1)],"holes":[]}],ox,oy,"estimated-stairs")
        n=10
        for i in range(1,n):
            x,z = x0+(x1-x0)*i/n,z0+(z1-z0)*i/n
            a,b = ((x,z0),(x,z1)) if stair["axis"].endswith("x") else ((x0,z),(x1,z))
            space.add_line((ox+a[0],oy-a[1]),(ox+b[0],oy-b[1]),dxfattribs={"layer":"estimated-stairs"})
        dxf_text(stair["id"],(ox+x0+1,oy-(z0+z1)/2),.75)
    for x,z,name in p["labels"]:
        dxf_text(name,(ox+x-2.5,oy-z),.90)
    dxf_text(f"{number} {title} {level:+.2f}m  推定", (ox-92,oy+77),2.15)
    pdf.showPage()


def line_segments(result):
    if result.geom_type == "LineString" and result.length>.018:
        yield result
    elif hasattr(result,"geoms"):
        for child in result.geoms:
            yield from line_segments(child)


def cut(axis, at):
    ray = LineString([(-130,at),(24,at)]) if axis=="z" else LineString([(at,-130),(at,140)])
    index = int(axis=="x")
    for item in data["objects"]:
        polygon = Polygon(item["outer"],item["holes"])
        for intersection in line_segments(polygon.intersection(ray)):
            xs = [v[index] for v in intersection.coords]
            yield (min(xs),max(xs),item["y0"],item["y1"],item["kind"])


def elevation():
    face("A08","东立面与高度关系","东门方向正投影近似 · 横竖同尺 · 模型标高")
    s=5.95
    x0,y0=width/2,365
    def tx(z,y): return x0-z*s,y0+y*s
    # 用投影窗口求东西射线及逐高带最近表面。图形来自同一组三维实体。
    items=[]
    for o in data["objects"]:
        if o["kind"] not in ("facade","plinth","trim","slab","roof","glass","stair","bridge","sign"):
            continue
        p=Polygon(o["outer"],o["holes"])
        if p.bounds[3] < -75 or p.bounds[1] > 75 or o["y1"]<=0:
            continue
        items.append((o,p))
    projected = {}
    tint={"facade":"#e2d3b9","plinth":"#a99780","trim":"#f1e8d9","slab":"#cfc1a8",
          "roof":"#889b8b","glass":"#668385","stair":"#b5a695","bridge":"#b4ad99","sign":"#a24530"}
    from itertools import groupby
    from shapely.strtree import STRtree
    tree=STRtree([item[1] for item in items])
    column=.22
    for i in range(math.ceil(150/column)):
        z=-75+(i+.5)*column
        ray=LineString([(-96,z),(12,z)])
        column_parts=[]
        for index in tree.query(ray,predicate="intersects"):
            o,p=items[index]
            hit=p.intersection(ray)
            if not hit.is_empty:
                column_parts.append((hit.bounds[2],o))
        if not column_parts:
            continue
        edges=sorted({0.0,*(max(0,o["y0"]) for _,o in column_parts),*(o["y1"] for _,o in column_parts)})
        spans=[]
        for y,b in zip(edges,edges[1:]):
            candidates=[(x,o["kind"]) for x,o in column_parts if o["y0"]<=(y+b)/2<o["y1"]]
            if candidates:
                _,name=max(candidates)
                spans.append((y,b,name))
        for name,runs in groupby(spans,key=lambda r:r[2]):
            for y,b,_ in runs:
                key=(y,b,name)
                intervals=projected.setdefault(key,[])
                if intervals and intervals[-1][1]==i:
                    intervals[-1]=(intervals[-1][0],i+1)
                else:
                    intervals.append((i,i+1))
                px,py=tx(z+column/2,y)
                pdf.setFillColor(color(tint[name]))
                pdf.rect(px,py,column*s+.045,(b-y)*s,stroke=0,fill=1)
    for (low,high,kind), intervals in projected.items():
        for start,end in intervals:
            west,east = 75-end*column,75-start*column
            dxf_rings([{"outer":[(west,-low),(east,-low),(east,-high),(west,-high)],"holes":[]}],
                      36,-84,"estimated-void" if kind=="glass" else "atlas-outline")
    dxf_text("A08 东立面 推定",(12,-92),2.1)
    line(tx(76,0),tx(-76,0),ink,1)
    for elevation_label,value in [("东广场",0),("五层",levels["5"]),("六层",levels["6"]),("冠部",26.85)]:
        if value==levels["6"]:
            continue
        line(tx(-75,value),tx(-80,value),rule,.6)
        text(tx(-80,value)[0]+7,tx(-80,value)[1]-3,f"{elevation_label} {value:+.2f}",10,muted)
    label(tx(57,-5),"主南",12)
    label(tx(0,-5),"中央主楼与东门廊",12)
    label(tx(-57,-5),"主北",12)
    scale_bar(192,283,s)
    card(148,236,"立面依据",[
        "中央六层、两侧较低体量沿用 Atlas 与总务部竣工外观。",
        "门廊、台阶与中央窗列按现有模型比例表达。",
        "两翼细部、窗洞高度、轨迹与屋顶标高属于推定。",
    ])
    pdf.showPage()


def sections():
    face("S01","主楼群剖面","A—A 穿东门厅及主 M · B—B 穿主楼纵向廊 · 剖切位置见 A00")
    items = [("A","东西剖面",71,484,7.25,-92,10,510),("B","南北剖面",71,176,4.02,-115,125,670)]
    for identifier,title,left,base,s,lo,hi,dx in items:
        entry=data["sections"][identifier]
        pieces=list(cut(entry["axis"],entry["at"]))
        paint_order={"partition":0,"facade":1,"core":2,"masonry":2,"slab":3,"roof":3,"stair":4,"rail":5}
        for a,b,y,h,kind in sorted(pieces,key=lambda p:paint_order.get(p[4],1)):
            a,b=max(a,lo),min(b,hi)
            if a>=b:
                continue
            x=left+(a-lo)*s
            pdf.setFillColor(color(colors[kind]))
            pdf.rect(x,base+y*s,(b-a)*s,(h-y)*s,fill=1,stroke=0)
            dxf_rings([{"outer":[(a,-y),(b,-y),(b,-h),(a,-h)],"holes":[]}],dx,-85,"section")
        line((left,base),(left+(hi-lo)*s,base),ink,.7)
        for k,val in levels.items():
            p=base+val*s
            line((left+(hi-lo)*s+9,p),(left+(hi-lo)*s+20,p),muted,.54)
            text(left+(hi-lo)*s+24,p-2.7,f"{'B1' if k=='-1' else 'F'+k}  {val:+.2f}",9,muted)
        text(left,base-56,f"{identifier}—{identifier}   {title}",16)
        scale_bar(left+200,base-49,s)
        dxf_text(f"{identifier}-{identifier}  {title}",(dx+lo,-92),2.3)
    text(45,83,"剖面实线来自模型切面。两端连廊按二层直通表达，接头高差、地下轮廓和楼板厚度待核。",11,muted)
    pdf.showPage()


def detail():
    face("S02","模型拼装详图","楼板、墙体、楼梯和门厅节点 · 几何示意 · 供数字模型对位")
    # 主楼门厅和折返楼梯的放大平面。
    t=lambda x,z:(73+(x+25)*13.4,365-z*13.4)
    from shapely.geometry import box
    clip=box(-24.2,-10.35,10.2,10.35)
    def clip_rings(items):
        results=[]
        for p in items:
            intersection=Polygon(p["outer"],p["holes"]).intersection(clip)
            parts=[intersection] if isinstance(intersection,Polygon) else list(getattr(intersection,"geoms",[]))
            for g in parts:
                if isinstance(g,Polygon) and not g.is_empty:
                    results.append({"outer":list(g.exterior.coords)[:-1],
                                    "holes":[list(r.coords)[:-1] for r in g.interiors]})
        return results
    p=plans["1"]
    shape(clip_rings(p["outline"]),t,ink,"#efeee1",.7)
    for name,fill in [("shell","#435747"),("masonry","#c78656"),("core","#7ca4a1"),("partition","#e9c8a6")]:
        shape(clip_rings(p[name]),t,colors[name],fill,.65)
    for stair in p["stairs"]:
        if stair["id"]=="S3":
            stair_mark(t,stair)
    shape(clip_rings(data["portico"]),t,ink,"#e6dac7")
    for step in data["steps"]:
        line(t(step["x"],-10.05),t(step["x"],10.05),muted,.45)
    label(t(-7,0),"门厅",15)
    label(t(2.7,0),"东门廊",12)
    line(t(-13.6,0),t(-5.8,0),colors["route"],1,(5,4))
    dim(t(-14.05,-8.55),t(-.12,-8.55),t(-14.05,-11.7),t(-.12,-11.7),"挑空模型进深 13.93")
    dim(t(-24,-8.55),t(-24,8.55),t(-26,-8.55),t(-26,8.55),"17.10")
    text(70,634,"01   门厅与西侧楼梯井",18)
    text(70,193,"东门外至首层完成面 +1.62 m。大厅挑空依已有 Atlas 模型。",11,muted)
    text(70,169,"S3 为推定竖向位置，与照片所见后部短台阶分别建模。",11,muted)
    text(70,145,"以窗洞和门槛对位，井口与围护几何仍可单独修改。",11,muted)
    # 墙与板的建模关系，尺寸直接读取同源模型。
    text(661,634,"02   外墙、板边与洞口",18)
    x0,y0=722,401
    k=128
    def block(a,b,c,d,tint):
        pdf.setFillColor(color(tint))
        pdf.setStrokeColor(color(ink))
        pdf.setLineWidth(.65)
        pdf.rect(x0+k*a,y0+k*b,k*(c-a),k*(d-b),fill=1,stroke=1)
    block(0,0,data["wall"],1.05,"#c6b8a3")
    block(0,-.60,data["wall"],-.30,"#c6b8a3")
    block(0,-.30,2.5,0,"#aab6a8")
    line((x0+.11*k,y0+.13*k),(x0+.11*k,y0+.94*k),colors["glass"],2)
    dim((x0,y0+1.07*k),(x0+k*data["wall"],y0+1.07*k),
        (x0,y0+1.27*k),(x0+k*data["wall"],y0+1.27*k),"外壳 0.52")
    dim((x0+2.5*k,y0-data["slab"]*k),(x0+2.5*k,y0),
        (x0+2.66*k,y0-data["slab"]*k),(x0+2.66*k,y0),"0.30")
    label((x0+1.45*k,y0+12),"楼板顶面",11)
    text(675,302,"墙体内缩建模，窗口由真实洞口几何扣除。",11,muted)
    text(675,279,"厚度用于三维遮挡与窗洞表达，实际墙身待勘。",11,muted)
    text(660,228,"03   楼梯与留洞",18)
    text(675,196,"S3 梯井模型宽 6.10 m，进深 9.10 m。",11,muted)
    text(675,174,"第一跑上至中间平台，第二跑沿另一侧折返。",11,muted)
    text(675,152,"楼板扣除井口。梯段与扶手尺寸按模型参数生成。",11,muted)
    text(675,130,"详图未核对实际构造节点及承载参数。",11,muted)
    offset=(555,-490)
    for name in ("outline","shell","masonry","partition","core"):
        dxf_rings(clip_rings(p[name]),*offset,DXF_TYPES[name])
    dxf_rings(clip_rings(data["portico"]),*offset,"atlas-outline")
    dxf_text("S02 门厅与西侧楼梯模型拼装大样  推定",(531,-475),2.1)
    bx,by=564,-491
    for a,b,c,d in [(0,0,.52,1.05),(0,-.6,.52,-.3),(0,-.3,2.5,0)]:
        space.add_lwpolyline([(bx+a,by+b),(bx+c,by+b),(bx+c,by+d),(bx+a,by+d)],close=True,dxfattribs={"layer":"section"})
    dxf_text("板 0.30 / 墙 0.52 米", (bx,by+1.7),.50)
    pdf.showPage()


def structural_hypothesis():
    face("S03","结构推定与楼梯剖面","典型层墙线与板边叠合 · S3 双跑楼梯两向切面 · 供三维建模")
    p = plans["3"]
    t = lambda x,z: (91+(x+91)*3.28, 171+(73-z)*3.28)
    text(78,676,"01   三层结构示意",18)
    shape(p["outline"],t,ink,"#e6eadf",.7)
    shape(p["voids"],t,colors["voids"],paper,.6,(2,2))
    shape(p["masonry"],t,colors["masonry"],"#b67546",1.02)
    shape(p["core"],t,colors["core"],"#7ca4a1",.8)
    shape(p["shell"],t,ink,"#41564a",.67)
    for stair in p["stairs"]:
        stair_mark(t,stair)
    for p1,caption in [((-55,-42),"主北"),((-55,42),"主南"),((-64,-2),"主 M"),((-7,18),"主楼")]:
        label(t(*p1),caption,10)
    scale_bar(91,133,3.28)
    text(79,96,"深色外墙 · 橙色候选墙线 · 青色楼梯／井道 · 断线为留洞",10,muted)
    text(551,676,"02   S3 折返楼梯剖面",18)
    stairs = []
    for z, tint in [(-1.55,colors["stair"]),(1.55,colors["masonry"])]:
        for a,b,y,h,kind in cut("z",z):
            if kind=="stair" and -23.4<=a<b<=-14.15 and levels["1"]-.25<y<h<=levels["2"]+.02:
                stairs.append((a,b,y,h,tint))
    left=-23.3
    base=330
    s=46
    for y in (levels["1"],levels["2"]):
        line((545,base+(y-levels["1"])*s),(1047,base+(y-levels["1"])*s),rule,.54,(4,3))
        text(1054,base+(y-levels["1"])*s-2.5,f"{y:+.2f} m",10,muted)
    for a,b,y,h,tint in stairs:
        offset=556
        pdf.setFillColor(color(tint))
        pdf.rect(offset+(a-left)*s,base+(y-levels["1"])*s,(b-a)*s,(h-y)*s,stroke=0,fill=1)
        dxf_rings([{"outer":[(a,-y),(b,-y),(b,-h),(a,-h)],"holes":[]}],
                  605,-495,"estimated-stairs")
    label((673,base+65),"两跑分别取切面叠合",10)
    text(559,282,"青色第一跑和橙色第二跑在西端中间平台折返。",11,muted)
    text(559,258,"双跑拼装按首、二层模型标高截取，每级踏步由相同模型生成。",11,muted)
    card(553,217,"待复核",[
        "候选墙线只表达一种分跨与砌体布置假设。",
        "井道尺寸、板边开洞和楼梯相对位置须用现状复核。",
        "实际承重墙、梁柱、基础、材料及抗震构造须以工程资料为准。",
    ])
    for kind in ("outline","shell","masonry","core","voids"):
        dxf_rings(p[kind],-4,-650,DXF_TYPES[kind])
    dxf_text("S03  典型楼层结构与 S3 双跑楼梯  推定",(-93,-572),2.1)
    pdf.showPage()


overall()
for index,key in enumerate(["-1","1","2","3","4","5","6"]):
    floor_plan(key,f"A{index+1:02}",index)
elevation()
sections()
detail()
structural_hypothesis()
pdf.save()
doc.saveas(OUTPUT / "old-main-drawings.dxf")
print("A3 PDF（12 张图纸）与米制 DXF 已生成")

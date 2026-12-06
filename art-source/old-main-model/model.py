"""由 Atlas 底图和公开资料建立可修订的体量及图纸几何，尺寸单位为米。"""

import json
import math
import subprocess
from pathlib import Path

from shapely import affinity, set_precision
from shapely.geometry import GeometryCollection, LineString, MultiPolygon, Polygon, box
from shapely.ops import unary_union

SOURCE = Path(__file__).resolve().parent
OUTPUT = SOURCE.parents[1] / "output" / "old-main-model"
BASE = json.loads(subprocess.check_output(["node", SOURCE / "survey-base.mjs"], text=True))
BLOCKS = {name: Polygon(points) for name, points in BASE["blocks"].items()}
PORTICO = box(-0.12, -13.1, 6.25, 13.1)
BLOCKS["main"] = BLOCKS["main"].difference(box(.01, -13.3, 6.4, 13.0))
TOWER = Polygon(BASE["mainVolumes"][2]["points"])
BASEMENT = box(-22.50, -32.0, -2.8, 32.0)
ELEVATIONS = {-1: -2.35, 1: BASE["foyerHeight"], 2: 5.75, 3: 9.70, 4: 13.65, 5: 17.60, 6: 21.55}
ROOF = {"main": 22.0, "north": 22.0, "south": 22.0, "m": 18.15, "tower": 25.86}
OBJECTS = []
PLANS = {}
# [西、北、东、南]。位置是按通廊和立面模数配出的工作假设。
CORES = [
    ("S1", (-23.2, -37.9, -14.20, -32.5), "-x", 1, 5),
    ("S2", (-23.2, 32.5, -14.20, 37.9), "-x", 1, 5),
    ("S3", (-23.3, -3.05, -14.20, 3.05), "-x", 1, 6),
    ("S4", (-57.0, -61.9, -51.30, -52.85), "-z", 1, 5),
    ("S5", (-57.0, 51.85, -51.30, 60.90), "z", 1, 5),
    ("S6", (-85.8, 4.0, -80.05, 13.0), "z", 1, 4),
    ("S7", (-21.6, 23.2, -15.65, 31.85), "z", -1, 1),
]
LIFTS = [box(-19.90, -12.20, -15.05, -9.75)]
VOID = box(-14.05, -8.55, -.12, 8.55)
WALL = 0.52
SLAB = 0.30
# 用户确认两侧能在二层直通。楼号按校方历史资料和地图连廊端点核对。
BRIDGE_ROUTES = [
    {"name":"三号楼","bridge":0,"path":[[-21.05,-52.0],[-20.85,-63.6],[-21.4,-111.0],[-5.0,-111.0]]},
    {"name":"四号楼","bridge":0,"path":[[-21.05,-52.0],[-20.85,-63.6],[-21.4,-111.0],[-38.0,-111.0]]},
    {"name":"一号楼","bridge":1,"path":[[-22.8,51.4],[-22.65,62.7],[-21.4,118.7],[-6.0,118.7]]},
    {"name":"二号楼","bridge":1,"path":[[-22.8,51.4],[-22.65,62.7],[-21.4,118.7],[-40.0,118.7]]},
]
ROUTE_AREA = unary_union([LineString(end["path"]).buffer(1.12, cap_style="flat", join_style="mitre")
                         for end in BRIDGE_ROUTES])
ADJACENT = {}
for entry in BASE["adjacent"]:
    end = next(end for end in BRIDGE_ROUTES if end["name"] == entry["name"])
    x,z = end["path"][-1]
    ADJACENT[entry["name"]] = Polygon(entry["points"]).intersection(box(x-7,z-5.0,x+7,z+5.0))


def polygons(shape):
    if isinstance(shape, Polygon) and shape.area > 0.00005:
        yield shape
    if isinstance(shape, (MultiPolygon, GeometryCollection)):
        for part in shape.geoms:
            yield from polygons(part)


def ring(coords):
    return [[round(x, 4), round(z, 4)] for x, z in list(coords)[:-1]]


def pack(shape):
    return [{"outer": ring(part.exterior.coords),
             "holes": [ring(hole.coords) for hole in part.interiors]} for part in polygons(set_precision(shape, .0001))]


def add(shape, y0, y1, floor, kind):
    if y1 <= y0:
        raise ValueError(f"无效标高 {y0}, {y1}")
    for part in pack(shape):
        OBJECTS.append({**part, "floor": floor, "kind": kind, "y0": round(y0, 4), "y1": round(y1, 4)})


def rect(x0, z0, x1, z1, y0, y1, floor, kind):
    add(box(x0, z0, x1, z1), y0, y1, floor, kind)


def join(shapes):
    # 原地图在主 M 接口存在数厘米空隙，按建筑轴连为同一模型。
    result = unary_union(list(shapes)).buffer(0.08, join_style="mitre").buffer(-0.08, join_style="mitre")
    return result.simplify(0.05, preserve_topology=True)


def footprint(floor):
    if floor == -1:
        return BASEMENT
    if floor == 6:
        return TOWER
    parts = [BLOCKS[k] for k in ("main", "north", "south")]
    if floor <= 4:
        parts += [BLOCKS["m"]]
    return join(parts)


def segment(start, end, thickness):
    return LineString([start, end]).buffer(thickness / 2, cap_style="flat")


def line_opening(a, b, fraction, width, thickness):
    x, z = a[0] + (b[0] - a[0]) * fraction, a[1] + (b[1] - a[1]) * fraction
    angle = math.degrees(math.atan2(b[1] - a[1], b[0] - a[0]))
    return affinity.translate(affinity.rotate(box(-width/2, -thickness/2, width/2, thickness/2), angle, origin=(0, 0)), x, z)


def facade(shape, floor, y):
    if floor == -1:
        shell = shape.difference(shape.buffer(-0.62, join_style="mitre"))
        add(shell, y, ELEVATIONS[1] - SLAB, floor, "basement")
        return shell
    inner = shape.buffer(-WALL, join_style="mitre")
    shell = shape.difference(inner)
    openings, doors, glazing = [], [], []
    for part in polygons(shape):
        coords = list(part.exterior.coords)
        for a, b in zip(coords, coords[1:]):
            length = math.dist(a, b)
            if length < 6:
                continue
            mx, mz = ((a[0]+b[0])/2, (a[1]+b[1])/2)
            east_center = abs(mx) < .8 and abs(mz) < 23.7
            m_west = floor <= 4 and mx < -85 and -24 < mz < 24
            count = max(1, round(length / 4.4))
            if east_center or m_west:
                count = max(2, round(length / 4.2))
            for index in range(count):
                t = (index + .5) / count
                x, z = (a[0] + t * (b[0]-a[0]), a[1] + t * (b[1]-a[1]))
                if floor == 1 and east_center and abs(z) <= 8.7:
                    continue
                if floor == 1 and m_west and abs(z + 0.8) < 4:
                    continue
                aperture = line_opening(a, b, t, min(1.9, length/count*.53), 1.65)
                openings.append(aperture)
                glazing.append((line_opening(a, b, t, min(1.84, length/count*.52), .085), floor))
            if floor == 1 and m_west:
                t = min(.93, max(.07, (-.8-a[1])/(b[1]-a[1])))
                doors.append(line_opening(a, b, t, 5.1, 1.8))
    if floor == 1:
        for center in (-4.6, 0, 4.6):
            doors.append(box(-1.2, center-1.15, 1.03, center+1.15))
    if floor == 2:
        for bridge in BASE["bridges"]:
            # 二层连廊门洞，洞宽取重建假设。
            crossing = shape.intersection(Polygon(bridge).buffer(.8))
            if not crossing.is_empty:
                doors.append(crossing)
    top = ELEVATIONS.get(floor+1, ROOF["tower"])
    sill, head = 0.93, 3.05
    clear_doors = unary_union(doors)
    window_gaps = unary_union(openings)
    add(shell.difference(clear_doors), y, y+sill, floor, "facade")
    add(shell.difference(unary_union([clear_doors, window_gaps])), y+sill, y+2.68, floor, "facade")
    add(shell.difference(window_gaps), y+2.68, y+head, floor, "facade")
    add(shell, y+head, top-SLAB, floor, "facade")
    # 局部屋顶低于上一层体量，封闭各分区最上一层与其屋面的竖向接缝。
    if floor == 4:
        add(shell.intersection(BLOCKS["m"].buffer(.09)),top-SLAB,ROOF["m"]-.30,floor,"facade")
    if floor == 5:
        add(shell.difference(TOWER.buffer(.03)),top-SLAB,ROOF["main"]-.30,floor,"facade")
    for pane, _ in glazing:
        add(pane, y+sill, y+head, floor, "glass")
    for door in doors:
        # 门洞保持通行，门楣留在上方。
        add(door.intersection(shell), y+2.51, y+2.68, floor, "trim")
    add(shell.buffer(.21, join_style="mitre").difference(shell), top-.44, top-.29, floor, "trim")
    return shell.difference(unary_union([clear_doors, window_gaps]))


def usable_cores(floor):
    return [(name, bounds, axis, lo, hi) for name, bounds, axis, lo, hi in CORES
            if lo <= floor <= hi and (floor not in (2, 3, 4, 5, 6) or name != "S7")]


def stair_run(bounds, axis, bottom, top, floor, roof=None):
    x0, z0, x1, z1 = bounds
    length, width = ((x1-x0, z1-z0) if axis.endswith("x") else (z1-z0, x1-x0))
    strip = (width - .52) / 2
    landing = 1.4
    rise = top-bottom
    steps = math.ceil(rise / 0.36)
    depth = (length-landing-.36) / steps
    def piece(l0, w0, l1, w1, h0, h1, kind="stair"):
        if axis == "-x":
            rect(x1-l1, z0+w0, x1-l0, z0+w1, h0, h1, floor, kind)
        elif axis == "-z":
            rect(x0+w0, z1-l1, x0+w1, z1-l0, h0, h1, floor, kind)
        elif axis == "x":
            rect(x0+l0, z0+w0, x0+l1, z0+w1, h0, h1, floor, kind)
        else:
            rect(x0+w0, z0+l0, x0+w1, z0+l1, h0, h1, floor, kind)
    half = bottom + rise / 2
    # 两跑在远端平台折返。楼层到达面留在近端的井口外。
    for i in range(steps):
        lo = .36 + i*depth
        h = bottom + rise * (i+1)/(2*steps)
        piece(lo, .16, lo+depth, .16+strip, h-.18, h)
        h = top - rise * i/(2*steps)
        piece(lo, width-.16-strip, lo+depth, width-.16, h-.18, h)
    piece(length-landing, .12, length, width-.12, half-.27, half)
    piece(0, width-.16-strip, .36, width-.16, top-.27, top)
    # 楼梯扶手以每级一段表现，并留出回转端。
    for i in range(steps):
        lo = .36+i*depth
        mid = width/2
        h = bottom + rise*(i+1)/(2*steps)
        piece(lo, mid-.15, lo+depth+.015, mid-.10, h+.88, h+.94, "rail")
        h = top-rise*i/(2*steps)
        piece(lo, mid+.10, lo+depth+.015, mid+.15, h+.88, h+.94, "rail")


def grid_line(a, b, thick, door_centers=()):
    run = math.dist(a, b)
    cutouts = [line_opening(a, b, value/run, 1.35, thick+1) for value in door_centers if .62 < value < run-.62]
    return segment(a, b, thick), cutouts


def interiors(shape, floor, y):
    top = ELEVATIONS.get(floor+1, ROOF["tower"]) - SLAB
    if floor == -1:
        top = ELEVATIONS[1] - SLAB
    # 纵廊及两翼横廊按照片所见双侧开门的类型推定。橙色墙线均待测。
    heavy, light, slots, path_lines = [], [], [], []
    widthwise_breaks = [-37, -29, -20, -11, 0, 10, 19, 28, 36]
    lengthwise_breaks = [-78, -71, -63, -54, -46, -38, -31]
    def wall(a, b, width, doors=(), partition=False):
        wall_shape, gaps = grid_line(a, b, width, doors)
        (light if partition else heavy).append(wall_shape)
        slots.extend(gaps)
    def hall(a, b):
        path_lines.append([a, b])
    if floor == -1:
        for x in (-15, -10.3):
            wall((x,-32),(x,32),.30,[5,14,25,36,47,57])
        for z in (-23,-13,-3,8,18,28):
            wall((-22.4,z),(-15,z),.20,partition=True)
            wall((-10.3,z),(-2,z),.20,partition=True)
        hall((-12.65,-29),(-12.65,29))
    elif floor <= 5:
        for x in (-14.2, -10.0):
            wall((x,-47),(x,47),.42,[4,10,17,24,34,53,60,68,76,85,90])
        for z in widthwise_breaks:
            wall((-24.2,z),(-14.2,z),.24,partition=True)
            wall((-10.0,z),(-.45,z),.24,partition=True)
        hall((-12.15,-61),(-12.15,60))
        for sign in (-1,1):
            center = sign * (52.0 if sign < 0 else 51.4)
            for z in (center-2,center+2):
                wall((-89,z),(-12.15,z),.37,[9,16,24,33,42,50,58,65,71])
            for x in lengthwise_breaks:
                wall((x,center-12),(x,center-2),.23,partition=True)
                wall((x,center+2),(x,center+12),.23,partition=True)
            hall((-86,center),(-12.15,center))
            # 翼端房间与主楼接缝，沿主廊延伸。
            for z in (sign*59,sign*66):
                wall((-10.0,z),(6.0,z),.24,partition=True)
        if floor <= 4:
            for z in (-2.65, 2.3):
                wall((-86,z),(-24.7,z),.37,[10,26,42,54,60])
            for x in (-79,-64,-49,-36):
                wall((x,-22),(x,-2.65),.24,partition=True)
                wall((x,2.3),(x,20),.24,partition=True)
            hall((-86,-.20),(-12.15,-.20))
    else:
        for x in (-14.2, -10.0):
            wall((x,-23),(x,24),.39,[5,12,23,36,43])
        for z in (-14.5,-7.1,6.7,15.2):
            wall((-24.2,z),(-14.2,z),.23,partition=True)
        for z in (-9,12):
            wall((-10.0,z),(-.45,z),.25,partition=True)
        hall((-12.15,-22),(-12.15,22))

    cores = usable_cores(floor)
    stair_hulls = [box(*bounds) for _, bounds, _, _, _ in cores]
    circulation = [box(-14.40,-62,-9.80,62)] if floor > 0 else []
    if 1 <= floor <= 5:
        circulation += [box(-90,-54.20,-10,-49.80), box(-90,49.20,-10,53.60)]
    if 1 <= floor <= 4:
        circulation += [box(-89,-2.45,-12.0,2.10)]
    removed = stair_hulls + (LIFTS if floor > 0 else [])
    if floor in (1, 2):
        removed += [box(-14.3,-8.6,.30,8.6)]
        if floor == 1:
            removed += [box(-18.4,-4.25,-8.1,4.25)]
    if floor == 5:
        removed += [box(-9.8,-22,.05,-9), box(-9.8,8.0,.05,22.8)]
    if floor == 2:
        removed.append(ROUTE_AREA)
    allowed = shape.buffer(-WALL+.05).difference(unary_union(removed))
    thick = unary_union(heavy).intersection(allowed)
    thin = unary_union(light).intersection(allowed).difference(unary_union(circulation + [thick]))
    door_shapes = unary_union(slots)
    for mask, kind in ((thick,"masonry"),(thin,"partition")):
        add(mask.difference(door_shapes),y,top,floor,kind)
        add(mask.intersection(door_shapes),y+2.2,top,floor,kind)
    liftwalls = GeometryCollection()
    if floor > 0:
        for shaft in LIFTS:
            x0,z0,x1,z1 = shaft.bounds
            liftwalls = shaft.difference(shaft.buffer(-.24)).difference(box(x1-.55,z0+.26,x1+.20,z1-.26))
            add(liftwalls,y,top,floor,"core")
            add(segment((x1-.12,z0+.28),(x1-.12,z1-.28),.055),y,y+2.34,floor,"glass")
            add(segment((x0+.30,(z0+z1)/2),(x1-.24,(z0+z1)/2),.16),y,top,floor,"core")
    if floor in (1, 2):
        for z in (-8.55,8.55):
            side = segment((-13.9,z),(-.6,z),.24)
            if floor == 1:
                side = side.difference(box(-6.9,z-.6,-4.85,z+.6))
            add(side,y,top,floor,"core" if floor == 1 else "glass")
        if floor == 2:
            add(segment((-14.1,-8.58),(-14.1,8.58),.17),y,y+1.05,floor,"rail")
        if floor == 1:
            for z in (-5.65,5.65):
                for x in (-2.5,-7.4,-11.2):
                    rect(x-.33,z-.33,x+.33,z+.33,y,top,floor,"trim")
    return {
        "masonry": pack(thick.difference(door_shapes)), "partition": pack(thin.difference(door_shapes)),
        "core": pack(liftwalls), "circulation": path_lines,
        "stairs": [{"id":n,"bounds":list(p),"axis":a,"from":lo,"to":hi} for n,p,a,lo,hi in cores],
    }


LABELS = {
    -1: [[-11,-13,"地下轮廓推定"],[-19,8,"历史用途线索"]],
    1: [[-6,0,"东门厅"],[-38,-54,"主北教学区"],[-40,53,"主南教学区"],
        [-64,-12,"主 M 阶梯教室"],[-6,-42,"主127 旧图"],[-18,12,"教学用房"]],
    2: [[-6,-42,"主235 旧图"],[-6,41,"主203 旧图"],[-6,0,"门厅上空"],
        [-44,57,"主南203／201 旧图"],[-58,-7,"主 M 教室"]],
    3: [[-6,-42,"主349 旧图"],[-52,-47,"主北307／305／303 旧图"],
        [-50,57,"主南305／301 旧图"],[-57,-9,"主 M 教室"]],
    4: [[-6,-18,"教学实训区（位置拟）"],[-7,21,"运行大厅（位置拟）"],
        [-49,57,"主南405／403／401 旧图"],[-60,-8,"主 M 教学区"]],
    5: [[-5,-16,"展厅（位置拟）"],[-5,15,"共享休闲（位置拟）"],
        [-49,-57,"主北五层用房"],[-50,56,"主南五层用房"]],
    6: [[-5,.7,"报告厅（位置拟）"],[-19,13,"会议区（位置拟）"]],
}


def build_floor(floor, y):
    shape = footprint(floor)
    shell = facade(shape, floor, y)
    info = interiors(shape, floor, y)
    holes = [box(*b).buffer(-.06) for _,b,_,lo,_ in usable_cores(floor) if floor!=lo]
    if floor == 2:
        holes.append(VOID)
    if floor > 0:
        holes.extend(shaft.buffer(-.10) for shaft in LIFTS if shape.contains(shaft))
    deck = shape.difference(unary_union(holes))
    add(deck, y-SLAB, y, floor, "basement" if floor == -1 else "slab")
    for _, bounds, axis, lo, hi in usable_cores(floor):
        if floor < hi:
            next_floor = 1 if floor == -1 else floor+1
            stair_run(bounds, axis, y, ELEVATIONS[next_floor], floor)
    # 主 M 教室的阶梯席区按校友记载建典型样式。
    if 1 <= floor <= 4:
        for side in (-1,1):
            za, zb = sorted((side*4,side*11.8))
            for i in range(8):
                x = -76 + i*1.20
                rect(x,za,x+1.20,zb,y,y+.16*(i+1),floor,"tier")
    if floor == 1:
        for i in range(9):
            x = -13.1-i*.23
            rect(x-.23,-1.17,x,1.17,y,y+.15*(i+1),floor,"stair")
    PLANS[str(floor)] = {**info,"outline":pack(shape),"shell":pack(shell),
                         "slab":pack(deck),"voids":pack(unary_union(holes)),"labels":LABELS[floor]}


def roof(shape, y, floor):
    add(shape,y-.41,y,floor,"roof")
    add(shape.difference(shape.buffer(-.35,join_style="mitre")),y,y+.54,floor,"trim")


def roof_lettering():
    # 将系统字形作为模型字带，转成低分辨率小块后随模型离线显示。
    from PIL import Image, ImageDraw, ImageFont
    font_paths = [
        Path("/System/Library/Fonts/Supplemental/Arial Unicode.ttf"),
        Path("/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc"),
    ]
    font_file = next((path for path in font_paths if path.is_file()), None)
    if font_file is None:
        return
    font = ImageFont.truetype(str(font_file), 17)
    step_y = .062
    step_z = .115
    for index, character in enumerate("北京航空航天大学"):
        image = Image.new("L", (18,18))
        left, top, right, bottom = font.getbbox(character)
        ImageDraw.Draw(image).text(((18-right+left)/2-left,(18-bottom+top)/2-top),
                                   character,font=font,fill=255)
        z_center = 15.2-index*4.35
        for row in range(18):
            col = 0
            while col < 18:
                if image.getpixel((col,row)) < 112:
                    col += 1
                    continue
                first = col
                while col < 18 and image.getpixel((col,row)) >= 112:
                    col += 1
                y = 26.85-row*step_y
                rect(.321,z_center+(9-col)*step_z,.388,z_center+(9-first)*step_z,
                     y-step_y,y,6,"sign")


def roofs_and_portico():
    lower_main = BLOCKS["main"].difference(TOWER.buffer(.03))
    roof(join([lower_main, BLOCKS["north"], BLOCKS["south"]]),ROOF["main"],5)
    roof(BLOCKS["m"].difference(BLOCKS["main"]),ROOF["m"],4)
    roof(TOWER,ROOF["tower"],6)
    crown = box(-3.45,-22.8,.32,22.8)
    add(crown,25.80,26.85,6,"trim")
    # 屋顶校名用立面字带表现，原有项目标高沿用。
    roof_lettering()
    y = ELEVATIONS[1]
    add(PORTICO,y-.44,y,1,"slab")
    add(PORTICO,6.37,6.83,1,"trim")
    for z in BASE["porchPierCenters"]:
        for w,a,b in [(.99,y,y+.28),(.69,y+.28,6.11),(.96,6.11,6.43)]:
            rect(5.33-w/2,z-w/2,5.33+w/2,z+w/2,a,b,1,"trim")
    for step in BASE["steps"]:
        x,d,w = step["x"],step["depth"],step["width"]
        rect(x-d/2,-w/2,x+d/2,w/2,0,step["height"],1,"plinth")
    add(BLOCKS["main"].union(BLOCKS["north"]).union(BLOCKS["south"]).union(BLOCKS["m"])
        .difference(BASEMENT).difference(join(BLOCKS.values()).buffer(-.57,join_style="mitre")),
        0,y-SLAB,1,"plinth")


def bridges():
    aperture = ROUTE_AREA
    deck = ELEVATIONS[2]
    for index, ring_points in enumerate(BASE["bridges"]):
        shape = Polygon(ring_points)
        # 在建筑轴线取整产生的接缝处补板，保持通行面连续。
        targets = [ADJACENT[end["name"]] for end in BRIDGE_ROUTES if end["bridge"]==index]
        joins = aperture.intersection(shape.buffer(.22)).intersection(
            join([shape, footprint(2), *targets]).buffer(.24))
        add(shape.union(joins),4.85,deck,2,"bridge")
        outline = shape.difference(shape.buffer(-.47,join_style="mitre")).difference(aperture)
        add(outline,deck,deck+.91,2,"bridge")
        add(outline,8.10,8.68,2,"bridge")
        glazing = shape.difference(shape.buffer(-.125,join_style="mitre")).difference(aperture)
        add(glazing,deck+.9,8.11,2,"glass")
        add(shape,8.66,8.8,2,"roof")
        x0,z0,x1,z1 = shape.bounds
        for i in range(1,9):
            z = z0+(z1-z0)*i/9
            if .35 <= i/9 <= .61:
                continue
            sliced = shape.intersection(box(x0-1,z-.37,x1+1,z+.37))
            if sliced.is_empty:
                continue
            left,_,right,_ = sliced.bounds
            for x in (left+.42,right-.42):
                # 门洞上下通高，二层仅在墙线处有竖框。
                pier = box(x-.37,z-.37,x+.37,z+.37)
                add(pier,0,deck,2,"bridge")
                add(pier.difference(aperture),deck,8.13,2,"bridge")

    for shape in ADJACENT.values():
        add(shape,deck-.30,deck,2,"adjacent")
        wall = shape.difference(shape.buffer(-.42,join_style="mitre")).difference(aperture)
        add(wall,deck,deck+3.1,2,"adjacentWall")
        add(shape,deck+3.1,deck+3.34,2,"adjacentRoof")

    second_plate = join([Polygon(p["outer"],p["holes"]) for p in PLANS["2"]["slab"]] +
                        [Polygon(coords) for coords in BASE["bridges"]] + list(ADJACENT.values()))
    for end in BRIDGE_ROUTES:
        route = LineString(end["path"])
        assert second_plate.buffer(.18).covers(route), end["name"]


for level,elevation in ELEVATIONS.items():
    build_floor(level,elevation)
roofs_and_portico()
bridges()
assert all(len(OBJECTS) > 0 and PLANS[str(n)]["outline"] and PLANS[str(n)]["stairs"] for n in ELEVATIONS)
assert all(item["y0"] < item["y1"] for item in OBJECTS)
assert BASEMENT.within(BLOCKS["main"])
OUTPUT.mkdir(parents=True,exist_ok=True)
data = {
    "name":"学院路老主楼群", "units":"m", "levels":ELEVATIONS,
    "objects":OBJECTS,"plans":PLANS,"ref":{name:pack(shape) for name,shape in BLOCKS.items()},
    "bridges":[pack(Polygon(coords))[0] for coords in BASE["bridges"]],
    "connections":BRIDGE_ROUTES, "adjacent":{name:pack(shape) for name,shape in ADJACENT.items()},
    "portico":pack(PORTICO),"steps":BASE["steps"],"slab":SLAB,"wall":WALL,
    "sections":{"A":{"axis":"z","at":0,"extent":[-91,11]},
                "B":{"axis":"x","at":-12,"extent":[-115,125]}},
}
(OUTPUT / "geometry.json").write_text(json.dumps(data,ensure_ascii=False,separators=(",",":")),encoding="utf-8")
print(f"{len(OBJECTS)} 个构件，{len(PLANS)} 个楼层")

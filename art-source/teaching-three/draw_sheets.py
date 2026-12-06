"""从同一份米制几何生成 A3 平面、南门厅剖面和分层轴测图。"""

import argparse
import math
import os
import sys
from pathlib import Path

from reportlab.lib.colors import HexColor
from reportlab.lib.pagesizes import A3, landscape
from reportlab.lib.units import mm
from reportlab.lib.utils import ImageReader
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen.canvas import Canvas

sys.dont_write_bytecode = True
from layout import (DATA, HERE, corridors, envelopes, facade_walls, interior_walls,
                    north_rooms, slab_pieces, south_rooms, wing_rooms)


ROOT = HERE.parents[1]
W, H = landscape(A3)
INK, MUTED, RULE = "#132b32", "#4b6268", "#aebcc0"
TEAL, PALE_TEAL = "#146965", "#d4eae5"
OCHRE, PALE_ORANGE = "#9c4b26", "#f2decc"
PAPER, PANEL = "#fffefa", "#f0f4f1"
BROWN = "#8c785c"
TITLE, TEXT = "AtlasChineseTitle", "AtlasChinese"
MARGIN, NOTES = 42, 922


def fonts():
    base = Path("/System/Library/Fonts")
    regular = os.environ.get("ATLAS_PDF_FONT", str(base / "STHeiti Light.ttc"))
    bold = os.environ.get("ATLAS_PDF_BOLD_FONT", str(base / "STHeiti Medium.ttc"))
    pdfmetrics.registerFont(TTFont(TEXT, regular))
    pdfmetrics.registerFont(TTFont(TITLE, bold if Path(bold).is_file() else regular))


def label(canvas, x, y, value, size=10, color=INK, align="left", font=TEXT):
    canvas.setFont(font, size)
    canvas.setFillColor(HexColor(color))
    {"left": canvas.drawString, "center": canvas.drawCentredString, "right": canvas.drawRightString}[align](x, y, value)


def rule(canvas, start, end, color=RULE, width=0.65, dash=None):
    canvas.saveState()
    canvas.setStrokeColor(HexColor(color))
    canvas.setLineWidth(width)
    if dash:
        canvas.setDash(*dash)
    canvas.line(*start, *end)
    canvas.restoreState()


def box(canvas, rect, fill, stroke=None, width=0.68):
    a, b, c, d = rect
    canvas.setFillColor(HexColor(fill))
    if stroke:
        canvas.setStrokeColor(HexColor(stroke))
        canvas.setLineWidth(width)
    canvas.rect(a, b, c - a, d - b, stroke=bool(stroke), fill=1)


def para(canvas, x, y, value, max_width, size=10.5, leading=17, color=MUTED):
    line = ""
    for ch in value:
        if line and pdfmetrics.stringWidth(line + ch, TEXT, size) > max_width:
            label(canvas, x, y, line, size, color)
            y -= leading
            line = ""
        line += ch
    if line:
        label(canvas, x, y, line, size, color)
    return y - leading


def reference(canvas, x, y, display, url):
    label(canvas, x, y, display, 10.5, TEAL)
    width = pdfmetrics.stringWidth(display, TEXT, 10.5)
    canvas.linkURL(url, (x, y - 3, x + width, y + 11), relative=0, thickness=0)


def sheet(canvas, page, title, subtitle, code, scale):
    box(canvas, (0, 0, W, H), PAPER)
    label(canvas, MARGIN, H - 39, "北航学院路校区  /  教学三号楼", 13, TEAL, font=TITLE)
    label(canvas, W - MARGIN, H - 39, code, 16, INK, "right", "Helvetica-Bold")
    label(canvas, MARGIN, H - 80, title, 29, font=TITLE)
    label(canvas, MARGIN, H - 104, subtitle, 10.5, MUTED)
    rule(canvas, (MARGIN, H - 117), (W - MARGIN, H - 117), color=INK, width=0.9)
    rule(canvas, (MARGIN, 58), (W - MARGIN, 58), color=INK, width=0.9)
    label(canvas, MARGIN, 36, "BUAA ATLAS   /   建筑空间复原   /   未实地核验", 10, TEAL, font=TITLE)
    label(canvas, 559, 36, f"A3 横向  ·  {scale}  ·  2026-12-05  ·  版本 01", 9.8, MUTED)
    label(canvas, W - MARGIN, 36, f"{page} / 3", 10, INK, "right", "Helvetica-Bold")


def clip_hatch(canvas, rect, fill, line, step=5.5, outline=None):
    box(canvas, rect, fill, outline)
    a, b, c, d = rect
    canvas.saveState()
    path = canvas.beginPath()
    path.rect(a, b, c - a, d - b)
    canvas.clipPath(path, stroke=0, fill=0)
    for offset in range(0, math.ceil(c - a + d - b) + 1, math.ceil(step)):
        rule(canvas, (a + offset, b), (a + offset - (d - b), d), line, 0.34)
    canvas.restoreState()


def north_arrow(canvas, x, y):
    canvas.setStrokeColor(HexColor(INK))
    canvas.setFillColor(HexColor(INK))
    p = canvas.beginPath()
    p.moveTo(x, y + 12)
    p.lineTo(x - 4.2, y - 2)
    p.lineTo(x, y + 1)
    p.lineTo(x + 4.2, y - 2)
    p.close()
    canvas.drawPath(p, fill=1, stroke=0)
    label(canvas, x, y + 18, "北", 9, align="center", font=TITLE)


def metric_bar(canvas, x, y, scale):
    for i in range(4):
        box(canvas, (x + i * 5 * scale, y, x + (i + 1) * 5 * scale, y + 4), INK if i % 2 == 0 else PAPER, INK)
    for m in (0, 5, 10, 20):
        label(canvas, x + m * scale, y - 12, str(m), 8, MUTED, "center", "Helvetica")
    label(canvas, x + 20 * scale + 15, y - 11, "m", 8, MUTED, font="Helvetica")


def plan(canvas, floor, x, y, scale):
    number = floor["number"]
    def p(u, v):
        return x + u * scale, y - v * scale
    def rect(metric):
        a, b, c, d = metric
        return (*p(a, d), *p(c, b))
    def wall_line(wall, a, b, color, width, dash=None):
        ends = (p(a, wall.fixed), p(b, wall.fixed)) if wall.axis == "x" else (p(wall.fixed, a), p(wall.fixed, b))
        rule(canvas, *ends, color, width, dash)
    if number == 4:
        for key in ("westWing", "eastWing"):
            a, b, c, d = rect(DATA["envelope"][key])
            for start, end in [((a, b), (c, b)), ((c, b), (c, d)), ((c, d), (a, d)), ((a, d), (a, b))]:
                rule(canvas, start, end, RULE, 0.68, (4, 3))
            label(canvas, (a + c) / 2, (b + d) / 2, "三层翼楼屋面投影", 8.5, MUTED, "center")
    for metric in envelopes(floor):
        box(canvas, rect(metric), "#f8f1e5")
    spaces = north_rooms() + south_rooms(floor) + wing_rooms(floor)
    for room in spaces:
        if room.kind in ("hall", "vestibule", "lift", "stair", "service", "unknown"):
            tint = {"hall": PALE_TEAL, "vestibule": PALE_TEAL, "lift": PALE_TEAL, "stair": PALE_ORANGE,
                    "service": "#e8eeec", "unknown": "#eeeeea"}[room.kind]
            box(canvas, rect(room.rect), tint)
    for metric in corridors(floor):
        box(canvas, rect(metric), PALE_TEAL)
    if floor.get("hallVoid"):
        bounds = rect(floor["hallVoid"])
        clip_hatch(canvas, bounds, PAPER, "#bd825b", step=7.2, outline=OCHRE)
        a, b, c, d = bounds
        rule(canvas, (a, b), (c, d), "#bd825b", 0.55, (4, 3))
        rule(canvas, (a, d), (c, b), "#bd825b", 0.55, (4, 3))
    for wall in interior_walls(floor) + facade_walls(floor):
        width = 1.70 if wall.inside else 0.72
        cursor = wall.start
        for gap in wall.openings:
            a, b = gap.center - gap.width / 2, gap.center + gap.width / 2
            wall_line(wall, cursor, a, INK, width)
            if gap.kind == "window":
                wall_line(wall, a, b, TEAL, 0.56)
            else:
                wall_line(wall, a, b, RULE, 0.52, (1, 1.1))
            cursor = b
        wall_line(wall, cursor, wall.end, INK, width)
    a, b, c, d = rect(DATA["liftPlaceholder"])
    clip_hatch(canvas, (a, b, c, d), "#dbe9e7", TEAL, outline=TEAL)
    for stair in DATA["stairs"]:
        a, b, c, d = rect(stair["void"])
        box(canvas, (a, b, c, d), PALE_ORANGE, BROWN, 0.52)
        for j in range(1, 11):
            yy = b + (d - b) * j / 14
            rule(canvas, (a + 1.2, yy), (c - 1.2, yy), "#a67151", 0.36)
        rule(canvas, ((a + c) / 2, b + 1.5), ((a + c) / 2, d - 2), OCHRE, 0.46)
    for room in spaces:
        a, b, c, d = rect(room.rect)
        xx, yy = (a + c) / 2, (b + d) / 2
        if room.kind == "stair":
            yy = d - 12.8
        if room.kind == "lift":
            yy = b + 13.5
        if room.kind == "unknown":
            if c - a < 53:
                continue
            label(canvas, xx, yy - 2.3, "图示未命名", 7.2, MUTED, "center")
        elif room.kind == "void":
            box(canvas, (xx - 34, yy - 7.5, xx + 34, yy + 7.5), PAPER)
            label(canvas, xx, yy - 4, "门厅上空", 9.4, OCHRE, "center", TITLE)
        else:
            label(canvas, xx, yy - 3.5, room.name, 9.1, INK, "center", TITLE if room.kind == "hall" else TEXT)
    label(canvas, *p(-23.05, sum(DATA["mainCorridorV"]) / 2 + 0.42), "东西向主廊", 9.2, TEAL, "center", TITLE)
    if number == 1:
        box(canvas, rect(DATA["portico"]["platform"]), "#e9e1d1", BROWN)
        for j in range(1, 4):
            rule(canvas, p(-11.7, 1.1 + 0.32 * j), p(11.7, 1.1 + 0.32 * j), BROWN, 0.48)
        for u in DATA["portico"]["columnU"]:
            z = DATA["portico"]["columnV"]
            box(canvas, rect((u - 0.41, z - 0.41, u + 0.41, z + 0.41)), "#b7a07c", BROWN)
        label(canvas, *p(-8.0, -3.0), "六柱南门廊", 8.4, BROWN, "left", TITLE)
    if number in (1, 2):
        ux = DATA["sectionU"]
        a, b = p(ux, -30.12), p(ux, 2.88)
        rule(canvas, a, b, OCHRE, 0.62, (2, 3.8))
        for xx, yy in (a, b):
            box(canvas, (xx - 5, yy - 6, xx + 5, yy + 6), PAPER, OCHRE)
            label(canvas, xx, yy - 3.1, "A", 8, OCHRE, "center", "Helvetica-Bold")
    north_arrow(canvas, 875, y + 236)


def plan_note(canvas, y, title, summary):
    label(canvas, NOTES + 17, y, title, 13.1, INK, font=TITLE)
    return para(canvas, NOTES + 17, y - 21, summary, 191, 10.1, 17) - 18


def plan_sheet(canvas, page, first, second, title, subtitle, note_data):
    scale = 1000 * mm / 400
    sheet(canvas, page, title, subtitle, f"A-10{page}", "1:400（按实际大小打印）")
    for floor, anchor, header in ((first, 425, 711), (second, 104, 391)):
        number = floor["number"]
        label(canvas, MARGIN, header, f'{floor["id"]}  /  {"一二三四"[number - 1]}层', 14, TEAL, font=TITLE)
        label(canvas, 860, header, f'模型完成面 +{floor["finishedY"]:.2f} m', 9.2, MUTED, "right")
        plan(canvas, floor, 457, anchor, scale)
    metric_bar(canvas, MARGIN + 8, 79, scale)
    y = 692
    box(canvas, (NOTES, 79, W - MARGIN, 710), PANEL)
    for title, detail in note_data:
        y = plan_note(canvas, y, title, detail)
    rule(canvas, (NOTES + 17, 291), (W - MARGIN - 17, 291))
    label(canvas, NOTES + 17, 268, "图例", 13.1, INK, font=TITLE)
    for i, (caption, tint, stroke) in enumerate((("外围护与室内隔墙", PAPER, INK), ("公共通道、门厅和门斗", PALE_TEAL, TEAL),
                                                  ("楼梯分区与梯口", PALE_ORANGE, OCHRE), ("原图未命名分区", "#eeeeea", RULE))):
        y = 247 - 25 * i
        box(canvas, (NOTES + 17, y - 2, NOTES + 30, y + 8), tint, stroke)
        label(canvas, NOTES + 40, y, caption, 10, MUTED)
    clip_hatch(canvas, (NOTES + 17, 145, NOTES + 30, 155), PAPER, OCHRE, outline=OCHRE)
    label(canvas, NOTES + 40, 147, "二层门厅挑空", 10, MUTED)
    key = "plan12" if page == 1 else "plan34"
    reference(canvas, NOTES + 17, 115, f'研招办原图 · PDF 第 {first["sourcePage"]} 页 ↗', DATA["sources"][key])
    reference(canvas, NOTES + 17, 96, "北航 2020 修缮实拍 ↗", DATA["sources"]["completionPhotos"])
    canvas.showPage()


def section(canvas):
    scale = 1000 * mm / 200
    floor_data = DATA["floors"]
    x0, y0 = 166, 414
    def p(v, y):
        return x0 - v * scale, y0 + y * scale
    def pane(v0, v1, low, high, fill, stroke=None):
        x1, y1 = p(v1, low)
        x2, y2 = p(v0, high)
        box(canvas, (x1, y1, x2, y2), fill, stroke)
    y_levels = [f["finishedY"] for f in floor_data]
    body = DATA["envelope"]["body"]
    north, south = body[1], body[3]
    thick = DATA["slabThickness"]
    roof = DATA["envelope"]["centralRoofDeck"]
    max_height = DATA["confirmed"]["buildingHeight"]
    u = DATA["sectionU"]
    for f in floor_data:
        yy = f["finishedY"]
        rule(canvas, p(3.2, yy), p(-37.2, yy), RULE, 0.46, (2.4, 3.5))
        for a, b, c, d in slab_pieces(f):
            if a < u < c:
                pane(b, d, yy - thick, yy, INK)
        label(canvas, *p(-37.3, yy - 0.12), f'{f["id"]}   +{yy:.2f}*', 10.5, MUTED, "left", "Helvetica")
    rule(canvas, p(4.4, 0), p(-36.5, 0), MUTED, 0.78)
    label(canvas, *p(3.7, -0.84), "室外  +0.00", 9, MUTED)
    for index, f in enumerate(floor_data):
        y = f["finishedY"]
        top = (y_levels[index + 1] if index + 1 < len(y_levels) else roof) - thick
        for wall in facade_walls(f):
            if wall.axis != "x" or not wall.start < u < wall.end:
                continue
            v0, v1 = sorted((wall.fixed, wall.fixed + 0.50 * wall.inside))
            opening = next((gap for gap in wall.openings if abs(gap.center - u) < gap.width / 2), None)
            if not opening:
                pane(v0, v1, y, top, "#b1aaa0", INK)
                continue
            if opening.sill > 0:
                pane(v0, v1, y, y + opening.sill, "#b1aaa0", INK)
            if opening.kind == "window":
                pane(v0, v1, y + opening.sill, y + opening.head, "#d9e8e8", TEAL)
            pane(v0, v1, y + opening.head, top, "#b1aaa0", INK)
    pane(north - 0.35, south + 0.35, roof - 0.26, roof, INK)
    pane(north - 0.47, north + 0.08, roof, max_height, BROWN)
    pane(south - 0.08, south + 0.47, roof, max_height, BROWN)
    pane(south, 1.10, 0, y_levels[0], BROWN)
    for j in range(3):
        pane(1.10 + j * 0.32, 1.10 + (j + 1) * 0.32, 0, 0.36 - j * 0.12, BROWN)
    portico = DATA["portico"]
    pane(portico["roof"][1], portico["roof"][3], portico["roofUnderside"], portico["roofCenterTop"], BROWN)
    rule(canvas, p(-0.91, 0.48), p(-0.91, portico["roofUnderside"]), BROWN, 0.8, (3.2, 2.5))
    stair = DATA["stairs"][1]["void"]
    v_n, v_s = stair[1], stair[3]
    end = v_s - DATA["stairFlight"]["run"]
    steps = DATA["stairFlight"]["stepsPerFlight"]
    for j, (low, high) in enumerate(zip(y_levels, y_levels[1:])):
        mid = (low + high) / 2
        start = v_s - 0.20
        for i in range(steps):
            v = start + (end - start) * i / steps
            v_next = start + (end - start) * (i + 1) / steps
            y = low + (mid - low) * i / steps
            up = low + (mid - low) * (i + 1) / steps
            dash = None if j == 0 else (2.1, 1.25)
            rule(canvas, p(v, y), p(v, up), OCHRE, 0.62, dash)
            rule(canvas, p(v, up), p(v_next, up), OCHRE, 0.62, dash)
        pane(v_n, end + 0.2, mid - 0.24, mid, PALE_ORANGE, OCHRE)
        rule(canvas, p(end, mid), p(v_s, high), OCHRE, 0.86, (3, 2.5))
    v1, v2 = floor_data[1]["hallVoid"][1], floor_data[1]["hallVoid"][3]
    label(canvas, *p((v1 + v2) / 2, 5.02), "二层门厅上空", 11, OCHRE, "center", TITLE)
    label(canvas, *p((v1 + v2) / 2, 1.90), "首层南门厅", 10, TEAL, "center", TITLE)
    label(canvas, *p(-1.6, 3.35), "南门廊", 10.1, MUTED, "center")
    label(canvas, *p(sum(DATA["mainCorridorV"]) / 2, 1.91), "主廊", 9.8, TEAL, "center")
    label(canvas, *p(-22.4, 0.91), "中楼梯", 9.8, OCHRE, "center", TITLE)
    y_top = y0 + max_height * scale
    rule(canvas, p(-30.0, max_height), p(-34.85, max_height), INK, 0.76)
    label(canvas, p(-35.05, 0)[0], y_top - 3, "+17.10 m", 10.9, INK, font="Helvetica-Bold")
    label(canvas, *p(3.4, -2.02), "南", 11, TEAL, "center", TITLE)
    label(canvas, *p(-29.5, -2.02), "北", 11, TEAL, "center", TITLE)


def section_sheet(canvas, exploded_path):
    sheet(canvas, 3, "南门厅剖面与分层轴测", "沿图 A-101 的 A-A 线向西看 · 剖面坐标与三维模型共用", "A-301", "剖面 1:200（按实际大小打印）")
    label(canvas, MARGIN, 701, "A-A  /  南门廊、门厅与中楼梯", 14, TEAL, font=TITLE)
    section(canvas)
    box(canvas, (778, 459, W - MARGIN, 667), PANEL)
    label(canvas, 797, 641, "剖面读图", 14, INK, font=TITLE)
    y = para(canvas, 797, 614, "剖切线经过中部南门与中央主梯。南门廊、首层门厅、东西向主廊与中楼梯从左至右依次展开。", 324, 11.1, 19) - 13
    y = para(canvas, 797, y, "二层南侧楼板在门厅范围中断，通高空间止于三层楼板。剖切线以外的楼梯返程用棕色虚线表示。", 324, 11.1, 19) - 13
    para(canvas, 797, y, "四层完成面、翼楼高度和墙厚均为模型值。", 324, 11.1, 19)
    metric_bar(canvas, 747, 384, 1000 * mm / 200)
    rule(canvas, (MARGIN, 362), (W - MARGIN, 362))
    label(canvas, MARGIN, 340, "楼层拆解  /  由下至上 F1–F4", 14, TEAL, font=TITLE)
    image = ImageReader(exploded_path)
    width, height = image.getSize()
    image_height = 255
    canvas.drawImage(image, 64, 71, min(image_height * width / height, 608), image_height,
                     preserveAspectRatio=True, anchor="c", mask="auto")
    x = 699
    label(canvas, x, 329, "建模依据与标高", 14, INK, font=TITLE)
    y = para(canvas, x, 306, "* 各层完成面相对室外暂取 +0.48、+4.42、+8.31、+12.24 米。翼楼屋沿暂取 +13.82 米，中部总高 17.10 米由校方公布。门廊六柱及屋面印象依实拍复原。", 440, 10.5, 17) - 10
    y = para(canvas, x, y, "首层照片可核中央主梯与两侧木扶手。楼梯剖面中虚线为剖切面之外的梯段投影，梯段折返和平台尺寸暂估。二层楼板按考场示意留出门厅上空。", 440, 10.5, 17) - 11
    y = para(canvas, x, y, "按总务部资料记录原楼为混合结构。轴测和剖面表示建筑空间与围护，承重柱网、梁板截面、材料强度及基础须用原始结构图或后续实测确认。", 440, 10.5, 17) - 9
    reference(canvas, x, y, "北航总务部  ·  三号楼 2020 修缮说明 ↗", DATA["sources"]["completion"])
    reference(canvas, x, y - 19, "北航校友建筑档案  ·  三层侧翼记载 ↗", DATA["sources"]["archive"])
    reference(canvas, x, y - 38, "OpenStreetMap  ·  Atlas 外壳的原始建筑轮廓 ↗", DATA["sources"]["footprint"])
    canvas.showPage()


def main():
    cli = argparse.ArgumentParser()
    cli.add_argument("--render", type=Path, default=ROOT / "tmp/pdfs/exploded.png")
    cli.add_argument("--output", type=Path, default=ROOT / "output/pdf/teaching-three-architectural-study.pdf")
    options = cli.parse_args()
    options.output.parent.mkdir(parents=True, exist_ok=True)
    fonts()
    canvas = Canvas(str(options.output), pagesize=landscape(A3), pageCompression=1)
    canvas.setTitle("北航学院路教学三号楼 · 建筑空间复原图")
    canvas.setAuthor("BUAA Atlas")
    first, second, third, fourth = DATA["floors"]
    plan_sheet(canvas, 1, first, second, "首层与二层平面", "按修缮后考场图重建空间关系 · 同一底图对齐 · 建筑局部北朝图上", [
        ("首层入口", "南门从六柱门廊入厅。东西门斗位于中部与翼楼衔接的南侧。图上入口尺寸随现有 Atlas 外壳定位，两个门斗仍需实测。"),
        ("中部挑空", "二层按原图标注留出门厅上空。楼板、栏杆和洞口长宽为模型估算，目前用南立面和门厅照片校核方向。"),
        ("三组楼梯与电梯厅", "东西向主廊北侧的梯间和中央电梯厅按原图排布。井道预留、楼梯净宽、房门开向和墙厚待实测。"),
    ])
    plan_sheet(canvas, 2, third, fourth, "三层与四层平面", "第三层保留 H 形两翼 · 四层仅中部 · 编号取自 2021 年考场原图", [
        ("三层两翼", "西翼 304 / 303、东翼 310 / 311 分居主廊南北。原图表示相邻关系，开间与进深暂由地图外壳约束。"),
        ("中部四层", "两翼三层封顶；中部继续至第四层。四层图中的灰色虚轴线表示侧翼屋面投影。"),
        ("校园对位基准", "外墙总宽约 113.3 米。局部 u 向东、v 向南，v=0 位于 Atlas 南门廊基准。图面朝建筑局部北，与地理北约差 2.2°。"),
    ])
    section_sheet(canvas, options.render)
    canvas.save()


if __name__ == "__main__":
    main()

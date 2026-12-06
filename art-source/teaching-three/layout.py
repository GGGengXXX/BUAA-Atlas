"""三号楼建筑图与三维模型共用的米制平面。"""

import json
from dataclasses import dataclass
from pathlib import Path

HERE = Path(__file__).resolve().parent
DATA = json.loads((HERE / "structure.json").read_text(encoding="utf-8"))


@dataclass(frozen=True)
class Room:
    rect: tuple
    name: str
    kind: str


@dataclass(frozen=True)
class Opening:
    center: float
    width: float
    sill: float = 0.0
    head: float = 2.32
    kind: str = "door"


@dataclass(frozen=True)
class Wall:
    axis: str
    fixed: float
    start: float
    end: float
    openings: tuple = ()
    inside: int = 0


def envelopes(floor):
    keys = ["body", "westWing", "eastWing"] if floor["number"] < 4 else ["body"]
    return [tuple(DATA["envelope"][key]) for key in keys]


def area(rect):
    x0, z0, x1, z1 = rect
    return (x1 - x0) * (z1 - z0)


def inside(rect, x, z):
    x0, z0, x1, z1 = rect
    return x0 < x < x1 and z0 < z < z1


def subtract(rect, opening):
    """剪去矩形洞口，输出互不重叠的剩余板块。"""
    x0, z0, x1, z1 = rect
    a0, b0, a1, b1 = opening
    a0, b0, a1, b1 = max(x0, a0), max(z0, b0), min(x1, a1), min(z1, b1)
    if a0 >= a1 or b0 >= b1:
        return [rect]
    pieces = [(x0, z0, a0, z1), (a1, z0, x1, z1), (a0, z0, a1, b0), (a0, b1, a1, z1)]
    return [piece for piece in pieces if area(piece) > 1e-8]


def slab_openings(floor):
    holes = []
    if floor["number"] > 1:
        holes = [tuple(stair["void"]) for stair in DATA["stairs"]]
        holes.append(tuple(DATA["liftPlaceholder"]))
    if floor.get("hallVoid"):
        holes.append(tuple(floor["hallVoid"]))
    return holes


def slab_pieces(floor):
    pieces = envelopes(floor)
    for hole in slab_openings(floor):
        pieces = [part for piece in pieces for part in subtract(piece, hole)]
    return pieces


def north_rooms():
    north = DATA["envelope"]["body"][1]
    end = DATA["mainCorridorV"][0]
    kinds = ["stair", "service", "unknown", "lift", "stair", "unknown", "service", "stair"]
    return [Room((a, north, b, end), name, kind)
            for a, b, name, kind in zip(DATA["northBandU"], DATA["northBandU"][1:], DATA["northBand"], kinds)]


def south_rooms(floor):
    z0 = DATA["mainCorridorV"][1]
    z1 = DATA["envelope"]["body"][3]
    return [Room((a, z0, b, z1), name, kind[0] if kind else "room")
            for a, b, name, *kind in floor["southBand"]]


def wing_rooms(floor):
    cn, cs = DATA["mainCorridorV"]
    result = []
    for index, key in enumerate(("westWing", "eastWing")):
        if floor["number"] == 4:
            break
        a, north, b, south = DATA["envelope"][key]
        if floor.get("wingRooms"):
            top, bottom = floor["wingRooms"][index]
            result.extend((Room((a, north, b, cn), top, "room"), Room((a, cs, b, south), bottom, "room")))
            continue
        grid = floor["wingGrids"][index]
        for strip in ("outer", "inner"):
            x0, x1 = grid[strip]
            for z0, z1, side in ((north, cn, "north"), (cs, south, "south")):
                labels = grid[side + strip.capitalize()]
                depth = (z1 - z0) / len(labels)
                result.extend(Room((x0, z0 + j * depth, x1, z0 + (j + 1) * depth), name or "图未说明",
                                   "room" if name else "unknown") for j, name in enumerate(labels))
    return result


def corridors(floor):
    north, south = DATA["mainCorridorV"]
    limits = envelopes(floor)
    result = [(min(rect[0] for rect in limits), north, max(rect[2] for rect in limits), south)]
    if floor.get("wingGrids"):
        for rect, grid in zip(limits[1:], floor["wingGrids"]):
            a, b = grid["branch"]
            result.extend([(a, rect[1], b, north), (a, south, b, rect[3])])
    return result


def openings_for_facade(floor, wall):
    axis, fixed, a, b = wall.axis, wall.fixed, wall.start, wall.end
    level = floor["number"]
    y = floor["finishedY"]
    center_wall = axis == "x" and fixed in (DATA["envelope"]["body"][1], DATA["envelope"]["body"][3])
    south = center_wall and wall.inside == -1
    doors = []
    if south and level == 1:
        doors = [Opening(u, 2.86, head=3.24) for u in DATA["portico"]["doorU"]]
        doors.extend(Opening((room.rect[0] + room.rect[2]) / 2, 1.90) for room in south_rooms(floor)
                     if room.kind == "vestibule")
    if axis == "z" and fixed == DATA["envelope"]["westWing"][0] and level == 1:
        doors.append(Opening(-20.06, 1.44))
    count = (40 if level == 4 else 15) if center_wall else max(1, round((b - a) / 4.75))
    pitch = (b - a) / count
    row_y = [2.6, 6.54, 10.43, 14.9][level - 1]
    size = min(2.95, pitch * 0.64)
    height = 1.72 if level == 4 else 2.06
    windows = []
    for j in range(count):
        pos = a + (j + 0.5) * pitch
        if south and level < 3 and abs(pos) < 10.4:
            continue
        if any(abs(door.center - pos) < (door.width + size) / 2 + 0.15 for door in doors):
            continue
        windows.append(Opening(pos, size, row_y - y - height / 2, row_y - y + height / 2, "window"))
    if south and level == 2:
        windows.extend(Opening(u, 2.68, 0.16, 1.26, "window") for u in DATA["portico"]["doorU"])
    return tuple(sorted(doors + windows, key=lambda opening: opening.center))


def facade_walls(floor):
    """沿体量并集取外边界，三段主体的接缝留在建筑内部。"""
    rects = envelopes(floor)
    edges = []
    for axis, index in (("x", 0), ("z", 1)):
        cross = 1 - index
        positions = sorted({r[index] for r in rects} | {r[index + 2] for r in rects})
        for fixed in sorted({r[cross] for r in rects} | {r[cross + 2] for r in rects}):
            runs = []
            for a, b in zip(positions, positions[1:]):
                mid = (a + b) / 2
                signs = [sign for sign in [-1, 1] if any(inside(r, mid, fixed + sign * 0.001) if axis == "x"
                         else inside(r, fixed + sign * 0.001, mid) for r in rects)]
                if len(signs) != 1:
                    continue
                sign = signs[0]
                if runs and runs[-1][1] == a and runs[-1][2] == sign:
                    runs[-1] = (runs[-1][0], b, sign)
                else:
                    runs.append((a, b, sign))
            for a, b, sign in runs:
                wall = Wall(axis, fixed, a, b, inside=sign)
                edges.append(Wall(axis, fixed, a, b, openings_for_facade(floor, wall), sign))
    return edges


def interior_walls(floor):
    cn, cs = DATA["mainCorridorV"]
    main_zone = north_rooms()
    south_zone = south_rooms(floor)
    stair_voids = [stair["void"] for stair in DATA["stairs"]]
    result = []
    for rooms, fixed, bound in ((main_zone, cn, 1), (south_zone, cs, 3)):
        for room in rooms[:-1]:
            result.append(Wall("z", room.rect[2], min(fixed, room.rect[bound]), max(fixed, room.rect[bound])))
        for room in rooms:
            a, _, b, _ = room.rect
            if room.kind in {"hall", "vestibule", "void"}:
                continue
            door = Opening((a + b) / 2, 1.16)
            if room.kind == "stair":
                x0, _, x1, _ = next(rect for rect in stair_voids if a < rect[0] < b)
                result.extend([Wall("x", fixed, a, x0), Wall("x", fixed, x1, b)])
            else:
                result.append(Wall("x", fixed, a, b, () if room.kind == "unknown" else (door,)))
    for index, rect in enumerate(envelopes(floor)[1:]):
        _, north, _, south = rect
        a, b = rect[0], rect[2]
        seam = b if index == 0 else a
        result.extend((Wall("z", seam, DATA["envelope"]["body"][1], cn),
                       Wall("z", seam, cs, DATA["envelope"]["body"][3])))
        if floor.get("wingRooms"):
            door_center = (a + b) / 2
            result.extend(Wall("x", fixed, a, b, (Opening(door_center, 1.38),)) for fixed in (cn, cs))
            continue
        grid = floor["wingGrids"][index]
        for area_name in ("outer", "inner"):
            x0, x1 = grid[area_name]
            branch_wall = next(x for x in (x0, x1) if x in grid["branch"])
            for z0, z1, side in ((north, cn, "north"), (cs, south, "south")):
                labels = grid[side + area_name.capitalize()]
                step = (z1 - z0) / len(labels)
                result.extend(Wall("x", z0 + j * step, x0, x1) for j in range(1, len(labels)))
                doors = tuple(Opening(z0 + (j + 0.5) * step, 1.05) for j, label in enumerate(labels) if label)
                result.append(Wall("z", branch_wall, z0, z1, doors))
                result.append(Wall("x", cn if side == "north" else cs, x0, x1))
    return [wall for wall in result if wall.end - wall.start > 1e-6]

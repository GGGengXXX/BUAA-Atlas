"""构建教学三号楼的 Blender 资料模型与 Atlas 坐标系 GLB。"""

import argparse
import math
import sys
from collections import defaultdict
from pathlib import Path

import bpy
from mathutils import Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
sys.dont_write_bytecode = True
from layout import DATA, HERE, corridors, envelopes, facade_walls, interior_walls, slab_pieces, subtract


COLORS = {
    "围护": "#dac6a7",
    "室内隔墙": "#ede7da",
    "楼板": "#b7ad9b",
    "公共通道": "#8eb7b4",
    "梯段": "#b98350",
    "扶栏": "#6d4f39",
    "电梯预留": "#487c83",
    "玻璃": "#829ba1",
    "窗框": "#53635f",
    "屋面": "#89897d",
    "檐口": "#b1976b",
    "图底": "#e9e9e0",
}

FLOORS = DATA["floors"]
PORTICO = DATA["portico"]
ENVELOPE = DATA["envelope"]


def material(name):
    hex_color = COLORS[name].lstrip("#")
    color = [int(hex_color[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    linear = [c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in color]
    alpha = 0.46 if name == "玻璃" else 1.0
    result = bpy.data.materials.new(name)
    result.diffuse_color = (*color, alpha)
    result.use_nodes = True
    bsdf = result.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*linear, 1)
    bsdf.inputs["Roughness"].default_value = 0.3 if name == "玻璃" else 0.7
    bsdf.inputs["Alpha"].default_value = alpha
    return result


def blender_point(u, v, y):
    return (u, -v, y)


class FloorMesh:
    def __init__(self, label, collection, parent=None):
        self.label = label
        self.collection = collection
        self.parent = parent
        self.boxes = defaultdict(list)
        self.beams = defaultdict(list)

    def box(self, rect, low, high, kind, group=None):
        a, b, c, d = rect
        if c - a > 1e-6 and d - b > 1e-6 and high - low > 1e-6:
            self.boxes[(group or kind, kind)].append((a, b, c, d, low, high))

    def beam(self, start, end, width, kind, group):
        self.beams[(group, kind)].append((start, end, width))

    def flush(self, materials):
        for group, kind in dict.fromkeys([*self.boxes, *self.beams]):
            vertices, faces = [], []

            def cuboid(points):
                offset = len(vertices)
                vertices.extend(points)
                faces.extend(tuple(offset + i for i in face) for face in (
                    (0, 1, 2, 3), (4, 7, 6, 5), (0, 4, 5, 1),
                    (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)))

            for a, b, c, d, low, high in self.boxes[(group, kind)]:
                cuboid([blender_point(u, v, y) for y in (low, high)
                        for u, v in ((a, b), (c, b), (c, d), (a, d))])
            for start, end, width in self.beams[(group, kind)]:
                tip, foot = Vector(blender_point(*end)), Vector(blender_point(*start))
                forward = (tip - foot).normalized()
                side = forward.cross(Vector((0, 0, 1))).normalized() * width / 2
                if not side.length:
                    side = Vector((width / 2, 0, 0))
                vertical = forward.cross(side).normalized() * width / 2
                cuboid([tuple(origin + i * side + j * vertical) for origin in (foot, tip)
                        for i, j in ((-1, -1), (-1, 1), (1, 1), (1, -1))])
            mesh = bpy.data.meshes.new(f"{self.label} / {group}")
            mesh.from_pydata(vertices, [], faces)
            mesh.update()
            obj = bpy.data.objects.new(mesh.name, mesh)
            obj.parent = self.parent
            obj.data.materials.append(materials[kind])
            obj["用途"] = group
            self.collection.objects.link(obj)


def wall_rect(wall, a, b, thickness):
    if wall.inside:
        edge = sorted((wall.fixed, wall.fixed + thickness * wall.inside))
    else:
        edge = (wall.fixed - thickness / 2, wall.fixed + thickness / 2)
    return (a, edge[0], b, edge[1]) if wall.axis == "x" else (edge[0], a, edge[1], b)


def centered_interval(wall, a, b, width):
    center = wall.fixed + 0.21 * wall.inside
    return ((a, center - width / 2, b, center + width / 2) if wall.axis == "x"
            else (center - width / 2, a, center + width / 2, b))


def add_wall(mesh, wall, low, top, section):
    width = DATA["wallSketchThickness"]["exterior" if wall.inside else "interior"]
    kind = "围护" if wall.inside else "室内隔墙"
    group = section if wall.inside else kind
    cursor = wall.start
    for opening in wall.openings:
        a, b = opening.center - opening.width / 2, opening.center + opening.width / 2
        if a < cursor or b > wall.end:
            raise ValueError(f"墙段洞口重叠或超界 {wall} {opening}")
        sill, head = low + opening.sill, low + opening.head
        mesh.box(wall_rect(wall, cursor, a, width), low, top, kind, group)
        mesh.box(wall_rect(wall, a, b, width), low, sill, kind, group)
        mesh.box(wall_rect(wall, a, b, width), head, top, kind, group)
        if opening.kind == "window":
            mesh.box(centered_interval(wall, a, b, 0.048), sill, head, "玻璃", section + "玻璃")
            for pos in (a, (a + b) / 2, b):
                mesh.box(centered_interval(wall, pos - 0.036, pos + 0.036, 0.088), sill, head, "窗框", section + "窗框")
            for y in (sill, head):
                mesh.box(centered_interval(wall, a, b, 0.088), y - 0.032, y + 0.032, "窗框", section + "窗框")
        cursor = b
    mesh.box(wall_rect(wall, cursor, wall.end, width), low, top, kind, group)


def add_flight(mesh, x, width, v0, v1, low, high, name, rail_sides=(-1, 1)):
    count = DATA["stairFlight"]["stepsPerFlight"]
    tread = (v1 - v0) / count
    rise = (high - low) / count
    group = f"{name} / 梯段"
    for i in range(count):
        a, b = sorted((v0 + i * tread, v0 + (i + 1) * tread))
        # 用逐级短截面保留踏步下缘和净空，避免一整块立方体堵住下层。
        mesh.box((x - width / 2, a, x + width / 2, b), low + i * rise - 0.22, low + (i + 1) * rise, "梯段", group)
    for side in rail_sides:
        rail_u = x + side * (width / 2 - 0.10)
        rail = f"{name} / 扶栏"
        mesh.beam((rail_u, v0 + tread / 2, low + rise + 0.91),
                  (rail_u, v1 - tread / 2, high + 0.91), 0.067, "扶栏", rail)
        for i in (0, 3, 6, 9, count - 1):
            v = v0 + (i + 0.5) * tread
            y = low + (i + 1) * rise
            mesh.beam((rail_u, v, y), (rail_u, v, y + 0.91), 0.036, "扶栏", rail)


def add_stairs(mesh, number, low, high):
    stair_data = DATA["stairFlight"]
    mid = (low + high) / 2
    for stair in DATA["stairs"]:
        a, north, b, corridor = stair["void"]
        name = stair["name"]
        inner = corridor - stair_data["run"]
        start = corridor - 0.20
        mesh.box((a, north, b, inner), mid - 0.24, mid, "梯段", name + " / 半层平台")
        mesh.box((a, inner, b, inner + 0.20), mid - 0.24, mid, "梯段", name + " / 半层平台")
        mesh.box((a, start, b, corridor + 0.04), low - 0.22, low, "梯段", name + " / 梯口")
        if stair["id"] == "central" and number == 1:
            center = (a + b) / 2
            add_flight(mesh, center, stair_data["centerFlightWidth"], start, inner, low, mid, name)
            for x in (a + 1.25, b - 1.25):
                add_flight(mesh, x, 2.12, inner, corridor, mid, high, name)
        else:
            width = stair_data["wingFlightWidth"]
            center = (a + b) / 2
            add_flight(mesh, center - width / 2 - 0.16, width, start, inner, low, mid, name)
            add_flight(mesh, center + width / 2 + 0.16, width, inner, corridor, mid, high, name)


def add_rail(mesh, start, end, y, group):
    x, z = start
    a, b = end
    mesh.beam((x, z, y + 0.98), (a, b, y + 0.98), 0.082, "扶栏", group)
    count = math.ceil(math.hypot(a - x, b - z) / 1.25)
    for j in range(count + 1):
        u, v = x + (a - x) * j / count, z + (b - z) * j / count
        mesh.beam((u, v, y), (u, v, y + 0.98), 0.045, "扶栏", group)


def add_floor(mesh, floor):
    number, y = floor["number"], floor["finishedY"]
    above = FLOORS[number]["finishedY"] if number < 4 else ENVELOPE["centralRoofDeck"]
    underside = above - DATA["slabThickness"]
    for rect in slab_pieces(floor):
        mesh.box(rect, y - DATA["slabThickness"], y, "楼板")
    for a, b, c, d in corridors(floor):
        mesh.box((a + 0.14, b + 0.10, c - 0.14, d - 0.10), y, y + 0.016, "公共通道")
    if number == 1:
        mesh.box((-6.20, -16.25, 6.20, -6.29), y, y + 0.016, "公共通道", "南门厅地坪")
    for wall in facade_walls(floor):
        south = wall.inside == -1 and wall.axis == "x"
        wing_face = wall.fixed not in (ENVELOPE["body"][1], ENVELOPE["body"][3]) or wall.axis == "z"
        top = ENVELOPE["wingRoofDeck"] - DATA["slabThickness"] if number == 3 and wing_face else underside
        if number == 1:
            mesh.box(wall_rect(wall, wall.start, wall.end, 0.50), 0, y, "楼板", "地上勒脚")
        add_wall(mesh, wall, y, top, "南侧围护" if south else "北侧与转角围护")
    for wall in interior_walls(floor):
        add_wall(mesh, wall, y, underside, "室内隔墙")
    shaft_a, shaft_b, shaft_c, shaft_d = DATA["liftPlaceholder"]
    for rect in ((shaft_a, shaft_b, shaft_c, shaft_b + 0.16),
                 (shaft_a, shaft_b, shaft_a + 0.16, shaft_d), (shaft_c - 0.16, shaft_b, shaft_c, shaft_d)):
        mesh.box(rect, y, underside, "电梯预留")
    if number < 4:
        add_stairs(mesh, number, y, above)
    if floor.get("hallVoid"):
        a, b, c, d = floor["hallVoid"]
        add_rail(mesh, (a, b - 0.07), (c, b - 0.07), y, "门厅挑空扶栏")
        add_rail(mesh, (a + 0.07, d + 0.07), (c - 0.07, d + 0.07), y, "门厅挑空扶栏")


def add_roof(mesh):
    for index, key in enumerate(("body", "westWing", "eastWing")):
        a, b, c, d = ENVELOPE[key]
        deck = ENVELOPE["centralRoofDeck"] if index == 0 else ENVELOPE["wingRoofDeck"]
        rim = DATA["confirmed"]["buildingHeight"] if index == 0 else ENVELOPE["wingRoofTop"]
        mesh.box((a - 0.35, b - 0.35, c + 0.35, d + 0.35), deck - 0.26, deck, "屋面", key + " / 屋盖")
        for rect in ((a - 0.47, b - 0.47, c + 0.47, b + 0.08), (a - 0.47, d - 0.08, c + 0.47, d + 0.47),
                     (a - 0.47, b + 0.08, a + 0.06, d - 0.08), (c - 0.06, b + 0.08, c + 0.47, d - 0.08)):
            mesh.box(rect, deck - 0.27, rim, "檐口", key + " / 檐口")


def add_portico(mesh):
    a, b, c, d = PORTICO["platform"]
    mesh.box((a, b, c, d), 0, FLOORS[0]["finishedY"], "楼板", "南门廊平台")
    for i in range(3):
        mesh.box((a, d + i * 0.32, c, d + (i + 1) * 0.32), 0, 0.36 - i * 0.12, "楼板", "南门廊台阶")
    for x in PORTICO["columnU"]:
        z = PORTICO["columnV"]
        for half, y0, y1 in ((0.51, 0.48, 0.72), (0.40, 0.72, 6.70), (0.51, 6.70, 6.94)):
            mesh.box((x - half, z - half, x + half, z + half), y0, y1, "围护", "南门廊六柱")
    x0, v0, x1, v1 = PORTICO["roof"]
    mesh.box((x0 + 0.32, v0, x1 - 0.32, v1), PORTICO["roofUnderside"], 7.28, "檐口", "南门廊屋檐")
    count = 42
    for i in range(count):
        low = x0 + (x1 - x0) * i / count
        high = x0 + (x1 - x0) * (i + 1) / count
        lift = 0.032 * max(0, abs((low + high) / 2) - 8.80) ** 2
        mesh.box((low, v0, high, v1), 7.22 + lift, PORTICO["roofCenterTop"] + lift, "屋面", "南门廊屋盖")
        mesh.box((low, v1 - 0.20, high, v1 + 0.09), 7.41 + lift, min(PORTICO["roofTop"], 7.60 + lift), "檐口", "南门廊屋檐")


def collection(name, parent):
    result = bpy.data.collections.new(name)
    parent.children.link(result)
    return result


def empty(name, destination, parent=None):
    result = bpy.data.objects.new(name, None)
    result.parent = parent
    destination.objects.link(result)
    return result


def frame_scene(scene, materials, target, offset, scale, surround):
    scene.world = bpy.data.worlds.new(scene.name + " / World")
    scene.world.color = (0.86, 0.87, 0.85)
    camera = bpy.data.objects.new(scene.name + " / 机位", bpy.data.cameras.new("建筑正交"))
    scene.collection.objects.link(camera)
    view = Vector(offset)
    camera.location = Vector(target) + view
    camera.rotation_euler = (-view).to_track_quat("-Z", "Y").to_euler()
    camera.data.type = "ORTHO"
    camera.data.ortho_scale = scale
    camera.data.clip_end = 700
    scene.camera = camera
    if surround:
        base = collection("预览底板（不导出）", scene.collection)
        backdrop = FloorMesh("预览", base)
        backdrop.box((-380, -380, 380, 380), -0.31, -0.05, "图底")
        backdrop.flush(materials)
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 20
    scene.cycles.use_denoising = True
    scene.world.use_nodes = True
    background = scene.world.node_tree.nodes.get("Background")
    background.inputs["Color"].default_value = (0.80, 0.85, 0.92, 1)
    background.inputs["Strength"].default_value = 0.82
    for name, location, strength, color, angle in (
        ("主光", (-45, -85, 125), 2.35, (1.0, 0.94, 0.86), 19),
        ("补光", (120, 45, 95), 0.48, (0.84, 0.91, 1.0), 25),
    ):
        light_data = bpy.data.lights.new(name, "SUN")
        light_data.energy = strength
        light_data.color = color
        light_data.angle = math.radians(angle)
        light = bpy.data.objects.new(name, light_data)
        scene.collection.objects.link(light)
        light.location = location
        light.rotation_euler = (-Vector(location)).to_track_quat("-Z", "Y").to_euler()
    shading = scene.display.shading
    shading.type = "SOLID"
    shading.light = "STUDIO"
    shading.color_type = "MATERIAL"
    shading.background_type = "WORLD"
    shading.show_shadows = False
    shading.show_cavity = True
    shading.cavity_type = "BOTH"
    shading.curvature_ridge_factor = 1.25
    shading.curvature_valley_factor = 1.10
    shading.show_object_outline = False
    scene.render.resolution_x = 1700
    scene.render.resolution_y = 1140
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"
    scene.view_settings.view_transform = "AgX"
    scene.unit_settings.system = "METRIC"
    scene.unit_settings.length_unit = "METERS"
    return camera


def main():
    cli = argparse.ArgumentParser()
    cli.add_argument("--output", type=Path, default=HERE)
    cli.add_argument("--renders", type=Path)
    options = cli.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    options.output.mkdir(parents=True, exist_ok=True)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.preferences.filepaths.save_version = 0
    materials = {name: material(name) for name in COLORS}
    scene = bpy.context.scene
    scene.name = "01 三号楼 · 装配"
    model = collection("教学三号楼 · 空间复原", scene.collection)
    root = empty("265003803 / 教学三号楼", model)
    root["verified"] = False
    root["campusAnchorXZ"] = DATA["coordinates"]["atlasAnchorXZ"]
    root["campusYawDegrees"] = DATA["coordinates"]["atlasYawDegrees"]
    root["校方总高"] = DATA["confirmed"]["buildingHeight"]
    root["尺寸说明"] = DATA["dimensionsNote"]
    levels = []
    for floor in FLOORS:
        folder = collection(f'{floor["id"]} / 第{floor["number"]}层', model)
        group = empty(floor["id"], folder, root)
        group["finishedY"] = floor["finishedY"]
        group["sourcePage"] = floor["sourcePage"]
        mesh = FloorMesh(floor["id"], folder, group)
        add_floor(mesh, floor)
        mesh.flush(materials)
        levels.append(folder)
    for title, build in (("屋面", add_roof), ("南门廊", add_portico)):
        folder = collection(title, model)
        mesh = FloorMesh(title, folder, empty(title, folder, root))
        build(mesh)
        mesh.flush(materials)

    assembly_view = frame_scene(scene, materials, (0, 17, 6), (56, -112, 72), 149, True)
    exploded = bpy.data.scenes.new("02 三号楼 · 分层检查")
    slices = collection("分层引用（装配场景可编辑）", exploded.collection)
    # 只在检查场景里拉开楼板，GLB 始终使用装配标高。
    for index, floor in enumerate(levels):
        instance = empty(floor.name, slices)
        instance.instance_type = "COLLECTION"
        instance.instance_collection = floor
        instance.location.x = 10.0 * index
        instance.location.y = 14.0 * index
        instance.location.z = 10.0 * index
    frame_scene(exploded, materials, (16, 38, 20), (34, -83, 79), 175, True)

    for obj in model.all_objects:
        obj.select_set(True)
    stem = options.output / "teaching-three"
    bpy.ops.export_scene.gltf(filepath=str(stem.with_suffix(".glb")), export_format="GLB",
                              use_selection=True, export_extras=True, export_yup=True)
    for obj in model.all_objects:
        obj.select_set(False)
    for workspace in bpy.data.workspaces:
        for screen in workspace.screens:
            for area in screen.areas:
                if area.type == "VIEW_3D":
                    area.spaces.active.region_3d.view_rotation = assembly_view.rotation_euler.to_quaternion()
                    area.spaces.active.region_3d.view_location = (0, 17, 6)
                    area.spaces.active.region_3d.view_distance = 134
                    area.spaces.active.region_3d.view_perspective = "ORTHO"
                    area.spaces.active.shading.color_type = "MATERIAL"
    bpy.ops.wm.save_as_mainfile(filepath=str(stem.with_suffix(".blend")))
    if options.renders:
        options.renders.mkdir(parents=True, exist_ok=True)
        for preview, name in ((scene, "assembly"), (exploded, "exploded")):
            preview.render.filepath = str(options.renders / f"{name}.png")
            bpy.ops.render.render(write_still=True, scene=preview.name)


if __name__ == "__main__":
    main()

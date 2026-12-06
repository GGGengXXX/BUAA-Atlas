"""从 OSM map API 的 XML 快照提取沙河校区底图。运行 python3 art-source/import-shahe-osm.py SNAPSHOT.osm。"""
import json
import math
from pathlib import Path
import sys
import xml.etree.ElementTree as ET

root = ET.parse(sys.argv[1]).getroot()
projection = dict(originLat=40.1574742, originLon=116.2571719,
                  metersPerDegreeLat=111034, metersPerDegreeLon=85203)
def project(node):
    return [round((float(node.get("lon")) - projection["originLon"]) * projection["metersPerDegreeLon"], 1),
            round((projection["originLat"] - float(node.get("lat"))) * projection["metersPerDegreeLat"], 1)]

def tags(element):
    return {tag.get("k"): tag.get("v") for tag in element.findall("tag")}

def inside(point, ring):
    x, z = point
    return sum((a[1] > z) != (b[1] > z) and
               x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]
               for a, b in zip(ring, ring[1:] + ring[:1])) % 2 == 1

def near_campus(point, distance):
    for a, b in zip(outline, outline[1:] + outline[:1]):
        dx, dz = b[0] - a[0], b[1] - a[1]
        t = max(0, min(1, ((point[0] - a[0])*dx + (point[1] - a[1])*dz) / (dx*dx + dz*dz)))
        if math.hypot(a[0] + t*dx - point[0], a[1] + t*dz - point[1]) < distance:
            return True
    return False

nodes = {el.get("id"): (project(el), tags(el)) for el in root.findall("node")}
ways = {el.get("id"): ([nodes[nd.get("ref")][0] for nd in el.findall("nd")], tags(el))
        for el in root.findall("way")}
outline = ways["353022942"][0][:-1]
result = dict(projection=projection, campusOutline=outline, buildings=[], roads=[], areas=[], points={}, trees=[])
road_widths = dict(footway=2.2, path=1.8, steps=2.2, service=4.5, residential=7.5, unclassified=8,
                   pedestrian=5, cycleway=2.5, primary=13, secondary=12, tertiary=10,
                   primary_link=7, secondary_link=7, tertiary_link=6)
for id, (points, tag) in ways.items():
    on_campus = any(inside(point, outline) or point in outline for point in points)
    highway = tag.get("highway")
    if highway in road_widths and tag.get("area") != "yes":
        outside = not on_campus and highway in {"primary", "secondary", "tertiary", "unclassified", "residential"}
        if on_campus or (outside and any(near_campus(point, 70) for point in points)):
            if not outside or all(-390 < x < 1580 and -390 < z < 1530 for x, z in points):
                kind = "path" if highway in ("footway", "path", "steps", "pedestrian", "cycleway") else "street"
                road = dict(id=id, points=points, width=road_widths[highway], kind=kind)
                if outside:
                    road["context"] = True
                if tag.get("foot") == "no":
                    road["foot"] = False
                if tag.get("name"):
                    road["name"] = tag["name"]
                result["roads"].append(road)
    if id == "353022942" or not on_campus or len(points) < 4 or points[0] != points[-1]:
        continue
    points = points[:-1]
    if tag.get("building") not in (None, "no", "construction"):
        record = dict(id=id, points=points)
        for key in ("name", "building", "height", "building:levels"):
            if key in tag:
                record[key] = tag[key]
        result["buildings"].append(record)
    kind = None
    if tag.get("natural") == "water" or id == "741597024":
        kind = "water"
    elif tag.get("leisure") in ("stadium", "pitch", "park", "garden", "swimming_pool"):
        kind = tag.get("sport", "").split(";")[0] or tag["leisure"]
    elif tag.get("landuse") in ("forest", "grass", "construction"):
        kind = tag["landuse"]
    elif tag.get("natural") == "scrub":
        kind = "grass"
    if kind:
        result["areas"].append(dict(id=id, points=points, kind=kind, **({"name": tag["name"]} if "name" in tag else {})))

for id, (point, tag) in nodes.items():
    if not (inside(point, outline) or near_campus(point, 15)):
        continue
    if tag.get("natural") == "tree":
        result["trees"].append(point)
    if tag.get("barrier") == "gate" or tag.get("tourism") in ("artwork", "viewpoint") or tag.get("crossing") == "marked":
        result["points"][id] = point

target = Path(__file__).resolve().parents[1] / "client/src/shahe/data/osm.json"
def compact(value):
    return json.dumps(value, ensure_ascii=False, separators=(",", ":"))
# 每条线或面独占一行，便于逐对象校阅和更新。
with target.open("w") as output:
    output.write("{\n")
    for index, (key, value) in enumerate(result.items()):
        output.write(f'  "{key}": ')
        if key in ("buildings", "roads", "areas"):
            output.write("[\n    " + ",\n    ".join(map(compact, value)) + "\n  ]")
        else:
            output.write(compact(value))
        output.write(",\n" if index < len(result)-1 else "\n")
    output.write("}\n")

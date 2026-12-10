import { Group } from "three";
import room from "../data/room.json" with { type: "json" };
import building from "../data/building.json" with { type: "json" };
import { palette } from "../palette.ts";
import { addBoxBetween } from "./box.ts";
import { addSign, buildCeiling, buildDoor, buildFloor, buildStairDoor, buildWalls, buildWindow } from "./shell.ts";
import { buildFurniture, buildSimplifiedDormFurniture } from "./furniture.ts";
import { buildAirConditioner, buildRadiator, buildTubeLights } from "./fixtures.ts";
import { buildLaundryInterior, buildShowerInterior, buildStairInterior, buildStairLanding } from "./amenity.ts";
import { buildEntrance, entranceItems } from "./entrance.ts";
import { buildCorridorProps } from "./details.ts";
import { buildGable } from "./gable.ts";
import { buildGablePlaque } from "./plaque.ts";
import { buildGroundStairLanding, entryLobby } from "./entry-lobby.ts";
import { buildStairSafety } from "./stair-safety.ts";

const { zero, one, half } = room.constants;
const roomWidth = room.room.footprint.width;
const roomDepth = room.room.footprint.depth;
const { clearHeight, floorThickness, ceilingThickness, wallThickness } = room.room.shell;
const { width: corridorWidth } = building.corridor;
const { count, floorHeight } = building.floors;
const { north, south } = building.bays;
const { referenceFloor, floorMultiplier, previewRoom } = building.numbering;
const {
  parapetHeight, parapetThickness, slabThickness, capHeight, capOverhang,
  flashingHeight, flashingDepth,
} = building.roof;

type Side = "north" | "south";
type AmenityKind = "shower" | "laundry" | "stair";
type Bay = number | AmenityKind | "toilet";

const bays = { north, south } as Record<Side, Bay[]>;
const bayCount = north.length;

export const buildingLength = bayCount * roomWidth;
export const buildingDepth = roomDepth * 2 + corridorWidth;
export const mainSlot = entranceItems.find((item) => item.variant === "main")!.slot;
export const bayX = (slot: number) => -buildingLength * half + (slot + half) * roomWidth;

/** 常开供步入参观的宿舍号（每层 06 示范间，以及 3F 中段多间宿舍）。 */
export const openDormRooms = new Set([106, 206, 305, 306, 307, 308, 309, 310, 406]);

function roomNumberOnFloor(referenceRoom: number, floor: number) {
  return floor * floorMultiplier + (referenceRoom % floorMultiplier);
}

function buildRoomInstance(
  bay: Exclude<Bay, "toilet">,
  floor: number,
  mirrorLaundry: boolean,
  entranceStair: boolean,
) {
  const shell = new Group();
  const detail = new Group();
  const stair = bay === "stair";
  const wetRoom = bay === "laundry" || bay === "shower" ? bay : undefined;

  shell.add(buildWalls(typeof bay === "number", stair, wetRoom, entranceStair ? entryLobby.low : undefined));
  if (!entranceStair) shell.add(buildWindow(stair, typeof bay === "number"));

  if (stair) {
    shell.add(buildStairDoor(floor));
    detail.add(buildStairSafety());
    shell.add(
      entranceStair
        ? buildGroundStairLanding()
        : floor === one
          ? buildFloor()
          : buildStairLanding(floor === count),
    );
    if (floor < count) shell.add(buildStairInterior());
    return { shell, detail };
  }

  shell.add(buildFloor(typeof bay === "number"), buildCeiling());
  if (typeof bay === "number") {
    const roomNumber = roomNumberOnFloor(bay, floor);
    shell.name = `宿舍 ${roomNumber}`;
    shell.userData.roomNumber = roomNumber;
    const open = openDormRooms.has(roomNumber);
    const preview = open || (bay === previewRoom && floor === referenceFloor);
    shell.add(buildDoor("dorm", roomNumber, open));
    if (open) {
      detail.add(buildFurniture(preview), buildRadiator(), buildAirConditioner(), buildTubeLights());
    } else {
      detail.add(buildSimplifiedDormFurniture(), buildTubeLights());
    }
  } else if (bay === "shower") {
    shell.add(buildDoor("shower", undefined, true));
    detail.add(buildShowerInterior());
  } else {
    if (mirrorLaundry) {
      shell.scale.x = -one;
      detail.scale.x = -one;
    }
    shell.add(buildDoor("utility", undefined, true));
    detail.add(buildLaundryInterior(mirrorLaundry));
    const toiletShell = new Group();
    toiletShell.name = "厕所外壳";
    toiletShell.position.x = -roomWidth;
    toiletShell.add(buildFloor(), buildCeiling(), buildWalls(false, false, "toilet"), buildWindow());
    shell.add(toiletShell);
    const toiletRad = new Group();
    toiletRad.position.x = -roomWidth;
    toiletRad.add(buildRadiator());
    detail.add(toiletRad, buildRadiator());
    const { signWidth, signHeight } = room.door.stair;
    const sign = addSign(shell, "洗衣间", signWidth, signHeight,
      [zero, room.door.opening.height + signHeight,
        roomDepth * half + room.room.shell.wallThickness + room.door.numberPlate.projection]);
    if (sign && mirrorLaundry) sign.scale.x = -one;
  }
  return { shell, detail };
}

function buildLevel(level: number) {
  const shell = new Group();
  const detail = new Group();
  const floor = level + one;
  shell.userData.floor = floor;
  detail.userData.floor = floor;
  const base = level * floorHeight;
  const zRoom = (corridorWidth + roomDepth) * half;
  const halfLength = buildingLength * half;
  const halfDepth = buildingDepth * half;
  const corridorHalf = corridorWidth * half;
  const start = -halfLength;

  for (let index = zero; index < bayCount; index += one) {
    const x = start + roomWidth * (index + half);
    for (const side of ["north", "south"] as const) {
      const row = bays[side];
      const bay = row[index];
      if (bay === "toilet") continue;
      const opposite = bays[side === "north" ? "south" : "north"][index];
      const toiletDirection = side === "south" ? one : -one;
      const mirrorLaundry = bay === "laundry" && row[index - toiletDirection] === "toilet";
      const entranceStair = floor === one && side === building.entrance.side && index === mainSlot && bay === "stair";
      const instance = buildRoomInstance(bay, floor, mirrorLaundry, entranceStair);
      if (entranceStair) instance.shell.userData.entranceStair = true;
      if (typeof bay !== "number") {
        instance.shell.userData.amenity = bay;
        if (typeof opposite === "number") instance.shell.userData.oppositeRoom = roomNumberOnFloor(opposite, floor);
      }
      const zPos = side === "north" ? -zRoom : zRoom;
      instance.shell.position.set(x, base, zPos);
      instance.detail.position.set(x, base, zPos);
      if (side === "south") {
        instance.shell.rotation.y = Math.PI;
        instance.detail.rotation.y = Math.PI;
      }
      shell.add(instance.shell);
      detail.add(instance.detail);
    }
  }

  addBoxBetween(shell, palette.floor,
    [start, base - floorThickness, -corridorHalf],
    [halfLength, base, corridorHalf], false);

  const ceiling = addBoxBetween(shell, palette.wall,
    [start, base + clearHeight, -corridorHalf],
    [halfLength, base + clearHeight + ceilingThickness, corridorHalf], false);
  ceiling.name = "顶棚";

  shell.add(buildGable(-one, level), buildGable(one, level));
  detail.add(buildCorridorProps(base, buildingLength));

  const bandY = base + floorHeight - 0.62;
  const bandH = 0.22;
  const bandT = 0.02;
  addBoxBetween(shell, palette.band,
    [start - bandT, bandY, -halfDepth - bandT], [halfLength + bandT, bandY + bandH, -halfDepth], false);
  addBoxBetween(shell, palette.band,
    [start - bandT, bandY, halfDepth], [halfLength + bandT, bandY + bandH, halfDepth + bandT], false);
  addBoxBetween(shell, palette.band,
    [-halfLength - bandT, bandY, -halfDepth - bandT], [-halfLength, bandY + bandH, halfDepth + bandT], false);
  addBoxBetween(shell, palette.band,
    [halfLength, bandY, -halfDepth - bandT], [halfLength + bandT, bandY + bandH, halfDepth + bandT], false);

  return { shell, detail };
}

export function buildSouthTwentyRaw() {
  const shell = new Group();
  shell.name = "南区20公寓 · 外壳与结构";
  const detail = new Group();
  detail.name = "南区20公寓 · 室内陈设";

  const entranceX = bayX(mainSlot);
  const left = entranceX - roomWidth * half;
  const right = entranceX + roomWidth * half;
  const halfLength = buildingLength * half;
  const halfDepth = buildingDepth * half;
  const front = halfDepth;
  const back = building.corridor.width * half;
  const thresholdZ = front + wallThickness;
  const { facadeOffset } = building.entrance.mainFit;

  // 建筑勒脚严格落在楼体轮廓内，从室外地面标高（entryLobby.low）托起首层楼板，不覆盖校园道路。
  const plinthBottom = entryLobby.low;
  const plinthTop = -floorThickness;
  addBoxBetween(shell, palette.exteriorWall,
    [-halfLength, plinthBottom, -halfDepth], [halfLength, plinthTop, back], false);
  addBoxBetween(shell, palette.exteriorWall,
    [-halfLength, plinthBottom, back], [left, plinthTop, front], false);
  addBoxBetween(shell, palette.exteriorWall,
    [right, plinthBottom, back], [halfLength, plinthTop, front], false);

  for (let level = zero; level < count; level += one) {
    const built = buildLevel(level);
    shell.add(built.shell);
    detail.add(built.detail);
  }

  const top = count * floorHeight;
  const roof = new Group();
  roof.name = "屋顶";
  shell.add(roof);

  addBoxBetween(roof, palette.roofFelt,
    [-halfLength, top, -halfDepth],
    [halfLength, top + slabThickness, halfDepth], false);

  const parapetTop = top + slabThickness + parapetHeight;
  const innerLength = halfLength - parapetThickness;
  const innerDepth = halfDepth - parapetThickness;

  addBoxBetween(roof, palette.exteriorWall,
    [-innerLength, top + slabThickness, -halfDepth],
    [innerLength, parapetTop, -innerDepth], false);
  addBoxBetween(roof, palette.exteriorWall,
    [-innerLength, top + slabThickness, innerDepth],
    [innerLength, parapetTop, halfDepth], false);
  addBoxBetween(roof, palette.exteriorWall,
    [-halfLength, top + slabThickness, -innerDepth],
    [-innerLength, parapetTop, innerDepth], false);
  addBoxBetween(roof, palette.exteriorWall,
    [innerLength, top + slabThickness, -innerDepth],
    [halfLength, parapetTop, innerDepth], false);

  const capSpan = parapetThickness + capOverhang / half;
  for (const side of [-one, one]) {
    const z = side * (halfDepth - parapetThickness * half);
    const x = side * (halfLength - parapetThickness * half);
    addBoxBetween(roof, palette.exteriorTrim,
      [-halfLength - capOverhang, parapetTop, z - capSpan * half],
      [halfLength + capOverhang, parapetTop + capHeight, z + capSpan * half], false);
    addBoxBetween(roof, palette.exteriorTrim,
      [x - capSpan * half, parapetTop, -innerDepth + capOverhang],
      [x + capSpan * half, parapetTop + capHeight, innerDepth - capOverhang], false);
    const innerZ = side * (innerDepth - flashingDepth * half);
    addBoxBetween(roof, palette.roofFelt,
      [-innerLength, top + slabThickness, innerZ - flashingDepth * half],
      [innerLength, top + slabThickness + flashingHeight, innerZ + flashingDepth * half], false);
  }

  addBoxBetween(roof, palette.exteriorWall,
    [-halfLength + 6.0, top + slabThickness, -1.4],
    [-halfLength + 9.2, top + slabThickness + 2.2, 1.2], false);

  for (const item of entranceItems) {
    const main = item.variant === "main";
    shell.add(
      buildEntrance(
        bayX(item.slot),
        main ? thresholdZ - facadeOffset : front + 0.02,
        item.variant,
        main ? entryLobby.low : zero,
      ),
    );
  }

  shell.add(buildGablePlaque(-one), buildGablePlaque(one));

  return { shell, detail };
}

import { Group } from 'three'
import room from '../data/room.json'
import building from '../data/building.json'
import { palette } from '../materials/palette'
import { addBoxBetween } from './box'
import { addSign, buildCeiling, buildDoor, buildFloor, buildStairDoor, buildWalls, buildWindow } from './shell'
import { buildFurniture } from './furniture'
import { buildAirConditioner, buildRadiator, buildTubeLights } from './fixtures'
import { buildLaundryInterior, buildShowerInterior, buildStairInterior, buildStairLanding } from './amenity'
import { buildEntrance, entranceItems } from './entrance'
import { buildCorridorProps } from './details'
import { buildGable } from './gable'
import { buildGablePlaque } from './plaque'
import { buildGroundStairLanding, entryLobby } from './entry-lobby'
import { buildStairSafety } from './stair-safety'

const { zero, one, half } = room.constants
const roomWidth = room.room.footprint.width
const roomDepth = room.room.footprint.depth
const { clearHeight, floorThickness, ceilingThickness, wallThickness } = room.room.shell
const { width: corridorWidth } = building.corridor
const { count, floorHeight } = building.floors
const { north, south } = building.bays
const { referenceFloor, floorMultiplier, previewRoom } = building.numbering
const { parapetHeight, parapetThickness, slabThickness, capHeight, capOverhang,
  flashingHeight, flashingDepth } = building.roof

type Side = 'north' | 'south'
type AmenityKind = 'shower' | 'laundry' | 'stair'
type Bay = number | AmenityKind | 'toilet'

const bays = { north, south } as Record<Side, Bay[]>
const bayCount = north.length

export const buildingLength = bayCount * roomWidth
export const buildingDepth = roomDepth * 2 + corridorWidth
const mainSlot = entranceItems.find((item) => item.variant === 'main')!.slot
const bayX = (slot: number) => -buildingLength * half + (slot + half) * roomWidth

function roomNumberOnFloor(referenceRoom: number, floor: number) {
  return floor * floorMultiplier + referenceRoom % floorMultiplier
}

function buildRoomInstance(bay: Exclude<Bay, 'toilet'>, floor: number, mirrorLaundry: boolean,
  entranceStair: boolean) {
  const group = new Group()
  const stair = bay === 'stair'
  const wetRoom = bay === 'laundry' || bay === 'shower' ? bay : undefined
  group.add(buildWalls(typeof bay === 'number', stair, wetRoom, entranceStair ? entryLobby.low : undefined))
  if (!entranceStair) group.add(buildWindow(stair, typeof bay === 'number'))
  if (stair) {
    group.add(buildStairDoor(floor), buildStairSafety())
    group.add(entranceStair ? buildGroundStairLanding()
      : floor === one ? buildFloor() : buildStairLanding(floor === count))
    if (floor < count) group.add(buildStairInterior())
    return group
  }

  group.add(buildFloor(typeof bay === 'number'), buildCeiling())
  if (typeof bay === 'number') {
    const roomNumber = roomNumberOnFloor(bay, floor)
    group.name = `宿舍 ${roomNumber}`
    group.userData.roomNumber = roomNumber
    const preview = bay === previewRoom && floor === referenceFloor
    group.add(buildDoor('dorm', roomNumber, false))
    group.add(buildFurniture(preview), buildRadiator(), buildAirConditioner(), buildTubeLights())
  } else if (bay === 'shower') {
    group.add(buildDoor('shower'), buildShowerInterior())
  } else {
    if (mirrorLaundry) group.scale.x = -one
    group.add(buildDoor('utility'), buildLaundryInterior(mirrorLaundry))
    const toiletShell = new Group()
    toiletShell.name = '厕所外壳'
    toiletShell.position.x = -roomWidth
    toiletShell.add(buildFloor(), buildCeiling(), buildWalls(false, false, 'toilet'), buildWindow(), buildRadiator())
    group.add(toiletShell, buildRadiator())
    const { signWidth, signHeight } = room.door.stair
    const sign = addSign(group, '洗衣间', signWidth, signHeight,
      [zero, room.door.opening.height + signHeight,
        roomDepth * half + room.room.shell.wallThickness + room.door.numberPlate.projection])
    if (sign && mirrorLaundry) sign.scale.x = -one
  }
  return group
}

function buildLevel(level: number) {
  const group = new Group()
  const floor = level + one
  group.userData.floor = floor
  const base = level * floorHeight
  const zRoom = (corridorWidth + roomDepth) * half
  const halfLength = buildingLength * half
  const halfDepth = buildingDepth * half
  const corridorHalf = corridorWidth * half
  const start = -halfLength

  for (let index = zero; index < bayCount; index += one) {
    const x = start + roomWidth * (index + half)
    for (const side of ['north', 'south'] as const) {
      const row = bays[side]
      const bay = row[index]
      if (bay === 'toilet') continue
      const opposite = bays[side === 'north' ? 'south' : 'north'][index]
      const toiletDirection = side === 'south' ? one : -one
      const mirrorLaundry = bay === 'laundry' && row[index - toiletDirection] === 'toilet'
      const entranceStair = floor === one && side === building.entrance.side && index === mainSlot && bay === 'stair'
      const instance = buildRoomInstance(bay, floor, mirrorLaundry, entranceStair)
      if (entranceStair) instance.userData.entranceStair = true
      if (typeof bay !== 'number') {
        instance.userData.amenity = bay
        if (typeof opposite === 'number') instance.userData.oppositeRoom = roomNumberOnFloor(opposite, floor)
      }
      instance.position.set(x, base, side === 'north' ? -zRoom : zRoom)
      if (side === 'south') {
        instance.rotation.y = Math.PI
      }
      group.add(instance)
    }
  }

  addBoxBetween(group, palette.floor,
    [start, base - floorThickness, -corridorHalf],
    [halfLength, base, corridorHalf], false)

  const ceiling = addBoxBetween(group, palette.wall,
    [start, base + clearHeight, -corridorHalf],
    [halfLength, base + clearHeight + ceilingThickness, corridorHalf], false)
  ceiling.name = '顶棚'

  group.add(buildGable(-one, level), buildGable(one, level))

  group.add(buildCorridorProps(base, buildingLength))

  const bandY = base + floorHeight - 0.62
  const bandH = 0.22
  const bandT = 0.02
  addBoxBetween(group, palette.band,
    [start - bandT, bandY, -halfDepth - bandT], [halfLength + bandT, bandY + bandH, -halfDepth], false)
  addBoxBetween(group, palette.band,
    [start - bandT, bandY, halfDepth], [halfLength + bandT, bandY + bandH, halfDepth + bandT], false)
  addBoxBetween(group, palette.band,
    [-halfLength - bandT, bandY, -halfDepth - bandT], [-halfLength, bandY + bandH, halfDepth + bandT], false)
  addBoxBetween(group, palette.band,
    [halfLength, bandY, -halfDepth - bandT], [halfLength + bandT, bandY + bandH, halfDepth + bandT], false)

  return group
}

export function buildBuilding() {
  const group = new Group()
  const ground = building.walkthrough.groundLevel
  const entranceX = bayX(mainSlot)
  const left = entranceX - roomWidth * half
  const right = entranceX + roomWidth * half
  const front = buildingDepth * half
  const back = building.corridor.width * half
  const thresholdZ = front + wallThickness
  const { facadeOffset, paving } = building.entrance.mainFit
  const pavingEnd = thresholdZ + paving.length
  const pavingLeft = entranceX - paving.width * half
  const pavingRight = entranceX + paving.width * half
  const foundation = entryLobby.low - floorThickness / half
  for (const [minX, maxX, minZ, maxZ] of [
    [-buildingLength, buildingLength, -buildingDepth, back],
    [-buildingLength, left, back, front],
    [right, buildingLength, back, front],
    [-buildingLength, pavingLeft, front, pavingEnd],
    [pavingRight, buildingLength, front, pavingEnd],
    [-buildingLength, buildingLength, pavingEnd, buildingDepth],
  ]) {
    addBoxBetween(group, palette.floor, [minX, foundation, minZ], [maxX, ground, maxZ], false)
  }
  addBoxBetween(group, palette.floor,
    [left, foundation, back], [right, entryLobby.low - floorThickness, front], false)
  addBoxBetween(group, palette.floor,
    [pavingLeft, foundation, front], [pavingRight, entryLobby.low - floorThickness, pavingEnd], false)
  for (let level = zero; level < count; level += one) {
    group.add(buildLevel(level))
  }

  const top = count * floorHeight
  const halfLength = buildingLength * half
  const halfDepth = buildingDepth * half
  const roof = new Group()
  roof.name = '屋顶'
  group.add(roof)

  addBoxBetween(roof, palette.roofFelt,
    [-halfLength, top, -halfDepth],
    [halfLength, top + slabThickness, halfDepth], false)

  const parapetTop = top + slabThickness + parapetHeight
  const innerLength = halfLength - parapetThickness
  const innerDepth = halfDepth - parapetThickness

  addBoxBetween(roof, palette.wall,
    [-innerLength, top + slabThickness, -halfDepth],
    [innerLength, parapetTop, -innerDepth], false)
  addBoxBetween(roof, palette.wall,
    [-innerLength, top + slabThickness, innerDepth],
    [innerLength, parapetTop, halfDepth], false)
  addBoxBetween(roof, palette.wall,
    [-halfLength, top + slabThickness, -innerDepth],
    [-innerLength, parapetTop, innerDepth], false)
  addBoxBetween(roof, palette.wall,
    [innerLength, top + slabThickness, -innerDepth],
    [halfLength, parapetTop, innerDepth], false)
  const capSpan = parapetThickness + capOverhang / half
  for (const side of [-one, one]) {
    const z = side * (halfDepth - parapetThickness * half)
    const x = side * (halfLength - parapetThickness * half)
    addBoxBetween(roof, palette.exteriorTrim,
      [-halfLength - capOverhang, parapetTop, z - capSpan * half],
      [halfLength + capOverhang, parapetTop + capHeight, z + capSpan * half], false)
    addBoxBetween(roof, palette.exteriorTrim,
      [x - capSpan * half, parapetTop, -innerDepth + capOverhang],
      [x + capSpan * half, parapetTop + capHeight, innerDepth - capOverhang], false)
    const innerZ = side * (innerDepth - flashingDepth * half)
    addBoxBetween(roof, palette.roofFelt,
      [-innerLength, top + slabThickness, innerZ - flashingDepth * half],
      [innerLength, top + slabThickness + flashingHeight, innerZ + flashingDepth * half], false)
  }

  addBoxBetween(roof, palette.wall,
    [-halfLength + 6.0, top + slabThickness, -1.4],
    [-halfLength + 9.2, top + slabThickness + 2.2, 1.2], false)

  for (const item of entranceItems) {
    const main = item.variant === 'main'
    group.add(buildEntrance(bayX(item.slot), main ? thresholdZ - facadeOffset : front + 0.02,
      item.variant, main ? entryLobby.low : zero))
  }

  group.add(buildGablePlaque(-one), buildGablePlaque(one))

  return group
}

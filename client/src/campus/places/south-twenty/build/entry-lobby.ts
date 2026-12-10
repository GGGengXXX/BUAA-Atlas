import { Group } from 'three'
import building from '../data/building.json' with { type: 'json' }
import room from '../data/room.json' with { type: 'json' }
import { palette } from '../palette.ts'
import { addBox, addBoxBetween } from './box.ts'
import { addSign } from './shell.ts'

const { zero, one, half } = room.constants
const { width, depth } = room.room.footprint
const { floorThickness, ceilingThickness, wallThickness } = room.room.shell
const { fit, reference } = building.entryLobby
const { frontLandingDepth, flightWidth, nosingWidth, nosingThickness, landingSlab } = room.amenities.stairwell.fit

export const entryLobby = {
  low: -reference.steps * fit.stepRise,
  stepsEnd: depth * half - frontLandingDepth,
  stepsStart: depth * half - frontLandingDepth - reference.steps * fit.tread,
}

export function buildGroundStairLanding() {
  const group = new Group()
  group.name = '一楼楼梯前室'
  const { low, stepsStart, stepsEnd } = entryLobby
  const end = depth * half
  const side = width * half
  const right = flightWidth - side
  addBoxBetween(group, palette.floor,
    [-side, low - floorThickness, -end - wallThickness], [side, low, stepsEnd], false)
  addBoxBetween(group, palette.floor, [-side, -landingSlab, stepsEnd], [side, zero, end], false)
  const ceiling = addBoxBetween(group, palette.wall,
    [-side, fit.ceilingY, stepsEnd], [side, fit.ceilingY + ceilingThickness, end], false)
  ceiling.name = '一楼楼梯平台顶棚'
  for (let index = zero; index < reference.steps; index += one) {
    const z = stepsStart + index * fit.tread
    const top = low + (index + one) * fit.stepRise
    addBoxBetween(group, palette.floor, [right, low, z], [side, top, z + fit.tread], false)
    addBoxBetween(group, palette.nosing,
      [right, top, z], [side, top + nosingThickness, z + nosingWidth], false)
  }
  const { boardWidth, boardHeight, boardBorder, boardY, boardZ } = fit
  addBox(group, palette.frame, [boardBorder, boardHeight, boardWidth], [side - boardBorder * half, boardY, boardZ])
  addBox(group, palette.band, [boardBorder, boardHeight - boardBorder, boardWidth - boardBorder],
    [side - boardBorder, boardY, boardZ], false)
  const board = addSign(group, '公告栏', boardWidth - boardBorder, boardHeight - boardBorder,
    [side - boardBorder / half, boardY, boardZ], 'notice')
  if (board) board.rotation.y = -Math.PI * half
  return group
}

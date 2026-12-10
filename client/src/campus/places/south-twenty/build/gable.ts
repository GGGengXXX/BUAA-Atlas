import { Group } from 'three'
import room from '../data/room.json' with { type: 'json' }
import building from '../data/building.json' with { type: 'json' }
import { addBox, addBoxBetween } from './box.ts'
import { palette } from '../palette.ts'

const { zero, one, half } = room.constants
const { floorHeight } = building.floors
const halfLength = building.bays.north.length * room.room.footprint.width * half
const halfDepth = room.room.footprint.depth + building.corridor.width * half

export function buildGable(sign: number, level: number) {
  const group = new Group()
  const { wall, window: w, serviceDoor: d } = building.gableFit
  const wallX = sign * halfLength
  const innerX = wallX - sign * wall.thickness
  const base = level * floorHeight
  const top = base + floorHeight
  const wallStrip = (bottom: number, head: number, from: number, to: number) => addBoxBetween(group, palette.exteriorWall,
    [Math.min(innerX, wallX), bottom, from], [Math.max(innerX, wallX), head, to], false)

  if (level > zero) {
    const frontX = wallX + sign * (w.reveal + w.frameDepth * half)
    const y = base + w.centerY
    const sill = y - w.height * half
    const head = y + w.height * half
    const edge = w.span * half
    wallStrip(base, top, -halfDepth, -edge)
    wallStrip(base, top, edge, halfDepth)
    wallStrip(base, sill, -edge, edge)
    wallStrip(head, top, -edge, edge)
    const paneHeight = w.height - w.frame / half
    const paneWidth = w.span - w.frame / half
    const pane = addBox(group, palette.transomGlass, [w.glassDepth, paneHeight, paneWidth],
      [frontX, y, zero], false)
    pane.name = sign < zero ? '走廊西窗' : '走廊东窗'
    for (const edge of [-one, one]) {
      addBox(group, palette.exteriorTrim, [w.frameDepth, w.frame, w.span],
        [frontX, y + edge * (w.height - w.frame) * half, zero], false)
      addBox(group, palette.exteriorTrim, [w.frameDepth, paneHeight, w.frame],
        [frontX, y, edge * (w.span - w.frame) * half], false)
    }
    addBox(group, palette.frame, [w.frameDepth, paneHeight, w.frame], [frontX, y, zero], false)
    addBox(group, palette.exteriorTrim, [w.sillProjection, w.sillHeight, w.span + w.frame / half],
      [wallX + sign * w.sillProjection * half, y - (w.height + w.sillHeight) * half, zero], false)
    return group
  }

  wallStrip(base, top, -halfDepth, halfDepth)
  const doorX = wallX + sign * d.leafDepth * half
  const doorFace = wallX + sign * d.leafDepth
  addBox(group, palette.doorFrame, [d.leafDepth, d.height + d.rebate, d.width + d.rebate / half],
    [doorX, (d.height + d.rebate) * half, zero], false)
  addBox(group, palette.door, [d.leafDepth, d.height, d.width], [doorFace, d.height * half, zero], false)
  const trimX = doorFace + sign * d.leafDepth * half
  addBox(group, palette.windowPane, [d.rebate * half, d.glassHeight, d.width - d.rebate / half],
    [trimX, d.height - d.glassAbove - d.glassHeight * half, zero], false)
  addBox(group, palette.steel, [d.rebate * half, d.kickHeight, d.width - d.rebate / half],
    [trimX, d.kickHeight * half + d.rebate, zero], false)
  addBox(group, palette.steel, [d.gripStock, d.gripStock, d.gripLength],
    [trimX + sign * d.rebate * half, d.gripHeight, sign * d.gripOffset], false)
  addBox(group, palette.exteriorTrim, [d.coverDepth, d.coverHeight, d.coverWidth],
    [wallX + sign * d.coverDepth * half, d.height + d.coverGap + d.coverHeight * half, zero], false)
  return group
}

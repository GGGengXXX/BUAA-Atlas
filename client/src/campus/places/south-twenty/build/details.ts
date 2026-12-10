import { CylinderGeometry, Group, Mesh } from 'three'
import room from '../data/room.json' with { type: 'json' }
import building from '../data/building.json' with { type: 'json' }
import { palette } from '../palette.ts'
import { addBox, addBoxBetween } from './box.ts'
import { addSign } from './shell.ts'

const { zero, half, one } = room.constants
const { clearHeight } = room.room.shell
const { width: corridorWidth, notices, ceilingServices: service } = building.corridor
const { width: roomWidth } = room.room.footprint

export function buildCorridorProps(base: number, length: number) {
  const group = new Group()
  const ceiling = base + clearHeight
  const corridorHalf = corridorWidth * half
  const halfLength = length * half

  for (const [z, radius] of service.pipes) {
    const pipe = new Mesh(new CylinderGeometry(radius, radius, length, service.radialSegments), palette.conduit)
    pipe.rotation.z = Math.PI * half
    pipe.position.set(zero, ceiling - service.pipeDrop, z)
    pipe.receiveShadow = true
    group.add(pipe)
  }

  for (const z of service.trayOffsets) {
    addBox(group, palette.cableTray, [length, service.trayHeight, service.trayWidth],
      [zero, ceiling - service.trayDrop, z], false)
    for (const side of [-one, one]) {
      addBox(group, palette.frame, [length, service.bracketHeight, service.hangerStock],
        [zero, ceiling - service.trayDrop - service.trayHeight * half,
          z + side * (service.trayWidth - service.hangerStock) * half], false)
    }
  }

  const traySpan = Math.max(...service.trayOffsets) - Math.min(...service.trayOffsets) + service.trayWidth
  for (let x = -halfLength + service.hangerPitch * half; x < halfLength; x += service.hangerPitch) {
    for (const z of service.trayOffsets) {
      addBox(group, palette.cableTray, [service.hangerStock, service.trayDrop, service.hangerStock],
        [x, ceiling - service.trayDrop * half, z], false)
    }
    addBox(group, palette.frame, [service.bracketHeight, service.bracketHeight, traySpan],
      [x, ceiling - service.trayDrop - service.trayHeight * half, zero], false)
  }

  const lampBase = new CylinderGeometry(service.lampBaseRadius, service.lampBaseRadius,
    service.lampBaseHeight, service.radialSegments)
  const lampLens = new CylinderGeometry(service.lampRadius, service.lampRadius,
    service.lampLensHeight, service.radialSegments)
  for (let x = -halfLength + service.lampPitch * half; x < halfLength; x += service.lampPitch) {
    const housing = new Mesh(lampBase, palette.appliance)
    housing.position.set(x, ceiling - service.lampBaseHeight * half, zero)
    const lens = new Mesh(lampLens, palette.showerDiffuser)
    lens.position.set(x, ceiling - service.lampBaseHeight - service.lampLensHeight * half, zero)
    group.add(housing, lens)
  }

  const { signWidth, signHeight } = room.door.stair
  for (const slot of service.signSlots) {
    const x = -halfLength + roomWidth * (slot + half)
    const y = ceiling - service.signDrop
    addBox(group, palette.skirting, [service.signDepth, signHeight, signWidth], [x, y, zero], false)
    for (const side of [-one, one]) {
      const faceX = x + side * (service.signDepth * half + room.door.numberPlate.projection)
      const sign = addSign(group, '安全出口', signWidth, signHeight, [faceX, y, zero], 'exit')
      if (sign) sign.rotation.y = side * Math.PI * half
    }
  }

  for (const side of [-one, one]) {
    const row = side < zero ? building.bays.north : building.bays.south
    for (const [slot, bay] of row.entries()) {
      const x = -halfLength + roomWidth * (slot + half)
      const opening = bay === 'toilet' ? zero : bay === 'stair' ? room.door.stair.openingWidth : room.door.opening.width
      const segment = (roomWidth - opening) * half
      const z = side * (corridorHalf - room.room.shell.wallThickness - service.skirtingDepth * half)
      for (const end of [-one, one]) {
        addBox(group, palette.skirting, [segment, service.skirtingHeight, service.skirtingDepth],
          [x + end * (opening + segment) * half, base + service.skirtingHeight * half, z], false)
      }
    }
  }

  const doorEdge = room.door.fit.centerX + room.door.opening.width * half
  for (const slot of notices.slots) {
    const x = -halfLength + roomWidth * (slot + half) + doorEdge + notices.doorGap + notices.width * half
    addBox(group, palette.band, [notices.width, notices.height, notices.depth],
      [x, base + notices.centerY, -corridorHalf + notices.wallOffset], false)
  }

  return group
}

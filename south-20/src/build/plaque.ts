import { CanvasTexture, DoubleSide, Group, Mesh, MeshBasicMaterial, PlaneGeometry, SRGBColorSpace } from 'three'
import room from '../data/room.json'
import building from '../data/building.json'
import { addBoxBetween } from './box'
import { palette } from '../materials/palette'

const { zero, half } = room.constants
const roomWidth = room.room.footprint.width
const plaque = building.gablePlaque

const halfLength = building.bays.north.length * roomWidth * half

function plaqueTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(plaque.textureHeight * plaque.width / plaque.height)
  canvas.height = plaque.textureHeight
  const context = canvas.getContext('2d')
  if (context) {
    context.fillStyle = palette.gablePlaque.color.getStyle()
    context.fillRect(zero, zero, canvas.width, canvas.height)
    context.fillStyle = palette.gablePlaqueText
    context.textAlign = 'center'
    context.textBaseline = 'middle'
    context.font = `bold ${canvas.height * 0.31}px "Microsoft YaHei", "PingFang SC", sans-serif`
    context.fillText('20 学生公寓', canvas.width * half, canvas.height * 0.37)
    context.font = `bold ${canvas.height * 0.125}px Arial, sans-serif`
    context.fillStyle = palette.gablePlaqueSubtitle
    context.fillText('STUDENT DORMITORY', canvas.width * half, canvas.height * 0.68)
  }
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  return texture
}

export function buildGablePlaque(sign: number) {
  const group = new Group()
  const { width, height, centerY: y, centerZ: z, depth: thickness, inset, edgeDepth } = plaque
  const inner = sign * halfLength
  const outer = sign * (halfLength + thickness)

  addBoxBetween(group, palette.gablePlaque,
    [Math.min(inner, outer), y - height * half, z - width * half],
    [Math.max(inner, outer), y + height * half, z + width * half], false)
  const rim = outer + sign * edgeDepth * half
  addBoxBetween(group, palette.windowTrack,
    [Math.min(rim, outer), y - height * half, z - width * half],
    [Math.max(rim, outer), y + height * half, z + width * half], false)

  const face = new Mesh(
    new PlaneGeometry(width - inset / half, height - inset / half),
    new MeshBasicMaterial({ map: plaqueTexture(), side: DoubleSide }),
  )
  face.position.set(outer + sign * edgeDepth, y, z)
  face.rotation.y = sign * Math.PI * half
  face.renderOrder = 2
  group.add(face)

  return group
}

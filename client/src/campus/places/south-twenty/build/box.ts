import { BoxGeometry, Group, Material, Mesh } from 'three'
import room from '../data/room.json' with { type: 'json' }

const { half } = room.constants

export function addBox(
  parent: Group,
  material: Material,
  size: [number, number, number],
  center: [number, number, number],
  castsShadow = true,
) {
  const geometry = new BoxGeometry(...size)
  const repeat = material.userData.surfaceRepeat as number[] | undefined
  if (repeat) {
    const [x, y, z] = size
    const { uv } = geometry.attributes
    // BoxGeometry lays out the faces as ±X, ±Y, ±Z.
    const faces = [[z, y], [z, y], [x, z], [x, z], [x, y], [x, y]]
    for (const [face, [width, height]] of faces.entries()) {
      for (let vertex = 0; vertex < 4; vertex += 1) {
        const index = face * 4 + vertex
        uv.setXY(index, uv.getX(index) * width / repeat[0], uv.getY(index) * height / repeat[1])
      }
    }
  }
  const mesh = new Mesh(geometry, material)
  mesh.position.set(...center)
  mesh.castShadow = castsShadow
  mesh.receiveShadow = true
  parent.add(mesh)
  return mesh
}

export function addBoxBetween(
  parent: Group,
  material: Material,
  from: [number, number, number],
  to: [number, number, number],
  castsShadow = true,
) {
  const [x, y, z] = from
  const [endX, endY, endZ] = to
  return addBox(parent, material, [endX - x, endY - y, endZ - z],
    [(x + endX) * half, (y + endY) * half, (z + endZ) * half], castsShadow)
}

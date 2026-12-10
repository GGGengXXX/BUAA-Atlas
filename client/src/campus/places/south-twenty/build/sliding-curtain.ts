import { Group, MathUtils, Mesh, PlaneGeometry, type Material, type TorusGeometry } from 'three'
import room from '../data/room.json' with { type: 'json' }
import { palette } from '../palette.ts'

const { zero, one, half } = room.constants

export type CurtainMotion = {
  travel: number
  openness: number
  target: number
  setOpenness: (value: number) => void
}

type CurtainFit = {
  height: number
  meshSegments: number
  heightSegments: number
  openFraction: number
  initialOpen: number
  foldDepth: number
  gatheredDepth: number
  foldCount: number
  hemDrift: number
}

export function buildSlidingCurtain(name: string, width: number, material: Material, fit: CurtainFit,
  suspension?: { geometry: TorusGeometry; railHeight: number }) {
  const fabric = new PlaneGeometry(
    width,
    fit.height,
    Math.min(fit.meshSegments, 12),
    Math.min(fit.heightSegments, 4),
  )
  const { position, uv } = fabric.attributes
  const cloth = new Mesh(fabric, material)
  const holder = new Group()
  holder.name = name
  holder.add(cloth)

  const rings = suspension ? Array.from({ length: fit.foldCount + one }, () => {
    const ring = new Mesh(suspension.geometry, palette.steel)
    holder.add(ring)
    return ring
  }) : []
  const ringY = fit.height * half + (suspension?.railHeight ?? zero)
  const top = fit.height * half
  const travel = width * fit.openFraction
  const motion: CurtainMotion = {
    travel,
    openness: fit.initialOpen,
    target: fit.initialOpen,
    setOpenness(openness) {
      motion.openness = openness
      const span = width - travel * openness
      const foldDepth = MathUtils.lerp(fit.foldDepth, fit.gatheredDepth, openness)
      for (let index = zero; index < position.count; index += one) {
        const across = uv.getX(index)
        const hanging = one - uv.getY(index)
        const phase = across * fit.foldCount * Math.PI / half
        const edge = Math.sin(Math.PI * across)
        const x = -width * half + across * span - fit.hemDrift * openness * across * hanging
        const y = top - hanging * fit.height + fit.hemDrift * openness * edge * hanging * Math.cos(phase)
        const z = foldDepth * Math.sin(phase + hanging * Math.PI * half * edge)
          * MathUtils.lerp(half, one, hanging)
        position.setXYZ(index, x, y, z)
      }
      for (const [index, ring] of rings.entries()) {
        ring.position.set(-width * half + index / fit.foldCount * span, ringY, zero)
      }
      position.needsUpdate = true
      fabric.computeVertexNormals()
      fabric.computeBoundingSphere()
    },
  }
  holder.userData.curtainMotion = motion
  motion.setOpenness(fit.initialOpen)
  return holder
}

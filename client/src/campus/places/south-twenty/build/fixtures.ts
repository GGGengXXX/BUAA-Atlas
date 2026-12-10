import { BoxGeometry, CylinderGeometry, Group, InstancedMesh, Matrix4, Mesh } from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import room from '../data/room.json' with { type: 'json' }
import { palette } from '../palette.ts'
import { addBox } from './box.ts'

const { zero, one, half } = room.constants
const { depth } = room.room.footprint
const { clearHeight } = room.room.shell
const end = depth * half

export function buildRadiator() {
  const group = new Group()
  const fit = room.fixtures.radiator.fit
  const { width: span, height } = room.fixtures.radiator.size
  const { centerX, bottom, wallGap, depth: thickness, sections, sectionGap, manifold } = fit
  const section = (span - sectionGap * (sections - one)) / sections
  const z = -end + wallGap + thickness * half
  const ribs = new InstancedMesh(new RoundedBoxGeometry(section, height, thickness,
    fit.roundSegments, fit.edgeRadius), palette.appliance, sections)
  const matrix = new Matrix4()
  for (let index = zero; index < sections; index += one) {
    const x = centerX - span * half + section * half + index * (section + sectionGap)
    ribs.setMatrixAt(index, matrix.makeTranslation(x, bottom + height * half, z))
  }
  ribs.receiveShadow = true
  group.add(ribs)
  const manifoldZ = z - thickness * half - manifold * half
  for (const y of [bottom + height - manifold, bottom + manifold]) {
    const bar = new Mesh(new CylinderGeometry(fit.pipeRadius, fit.pipeRadius, span + manifold,
      fit.radialSegments), palette.appliance)
    bar.rotation.z = Math.PI * half
    bar.position.set(centerX, y, manifoldZ)
    group.add(bar)
  }
  const valve = new Mesh(new CylinderGeometry(fit.valveRadius, fit.valveRadius,
    fit.valveLength, fit.radialSegments), palette.steel)
  valve.rotation.z = Math.PI * half
  valve.position.set(centerX + span * half + fit.valveLength * half, bottom + height - manifold, manifoldZ)
  group.add(valve)
  return group
}

export function buildAirConditioner() {
  const group = new Group()
  const fit = room.fixtures.airConditioner.fit
  const { width: span } = room.fixtures.airConditioner.size
  const { centerX, bottom, height, depth: thickness, wallGap, ventInset, ventHeight, ventDepth } =
    fit
  const z = -end + wallGap + thickness * half
  const casework = new Mesh(new RoundedBoxGeometry(span, height, thickness,
    fit.roundSegments, fit.caseRadius), palette.appliance)
  casework.position.set(centerX, bottom + height * half, z)
  casework.receiveShadow = true
  group.add(casework)
  const ventZ = z + thickness * half
  addBox(group, palette.vent, [span - ventInset - ventInset, ventHeight, ventDepth],
    [centerX, bottom + ventHeight, ventZ + ventDepth * half], false)
  const pitch = ventHeight / fit.louvres
  const louvres = new InstancedMesh(new BoxGeometry(span - ventInset / half,
    pitch - fit.louvreGap, ventDepth), palette.frame, fit.louvres)
  const matrix = new Matrix4()
  for (let i = zero; i < fit.louvres; i += one) {
    louvres.setMatrixAt(i, matrix.makeTranslation(centerX,
      bottom + ventHeight * half + pitch * (i + half), ventZ + ventDepth))
  }
  addBox(group, palette.exit, [fit.indicatorWidth, fit.indicatorHeight, ventDepth],
    [centerX + span * half - ventInset - fit.indicatorWidth * half, bottom + height * half, ventZ], false)
  group.add(louvres)
  return group
}

export function buildTubeLights() {
  const group = new Group()
  const { length, count } = room.fixtures.tubeLights.size
  const { x, zPositions, baseWidth, baseHeight, radius, radialSegments, drop } =
    room.fixtures.tubeLights.fit
  const y = clearHeight - drop - radius
  const geometry = new CylinderGeometry(radius, radius, length, radialSegments)
  geometry.rotateX(Math.PI * half)
  for (const z of zPositions.slice(zero, count)) {
    const tube = new Mesh(geometry, palette.tube)
    tube.position.set(x, y, z)
    group.add(tube)
    addBox(group, palette.frame, [baseWidth, baseHeight, length], [x, clearHeight - baseHeight * half, z], false)
  }
  const detector = room.fixtures.detector
  for (const [radius, height, bottom] of [
    [detector.rimRadius, detector.rimHeight, detector.rimHeight],
    [detector.radius, detector.height, detector.rimHeight + detector.height],
  ]) {
    const mesh = new Mesh(new CylinderGeometry(radius, radius, height, detector.segments), palette.appliance)
    mesh.position.set(detector.x, clearHeight - bottom + height * half, detector.z)
    group.add(mesh)
  }
  return group
}

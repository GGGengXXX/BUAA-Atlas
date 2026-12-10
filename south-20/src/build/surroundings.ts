import { BoxGeometry, CylinderGeometry, Group, InstancedMesh, Matrix4, Mesh, SphereGeometry } from 'three'
import building from '../data/building.json'
import room from '../data/room.json'
import { palette } from '../materials/palette'
import { addBox, addBoxBetween } from './box'

const fit = building.surroundings
const material = palette.surroundings
const { zero, one, half } = room.constants
const ground = building.walkthrough.groundLevel
const trunkGeometry = new CylinderGeometry(fit.trunkRadius * half, fit.trunkRadius, fit.trunkHeight, fit.trunkSegments)
const crownGeometry = new SphereGeometry(one, fit.crownSegments, fit.crownRings)

function buildTree(parent: Group, x: number, z: number, scale: number) {
  const tree = new Group()
  tree.position.set(x, ground, z)
  tree.scale.setScalar(scale)
  const trunk = new Mesh(trunkGeometry, material.bark)
  trunk.position.y = fit.trunkHeight * half
  tree.add(trunk)
  for (const [index, { center, radii }] of fit.crowns.entries()) {
    const crown = new Mesh(crownGeometry, material.foliage[index])
    crown.position.set(center[0], center[1], center[2])
    crown.scale.set(radii[0], radii[1], radii[2])
    tree.add(crown)
  }
  parent.add(tree)
}

function addDistantBlocks(group: Group, facadeDistance: number) {
  const panes: Matrix4[] = []
  for (const [index, { x, offset, span, depth, floors }] of fit.blocks.entries()) {
    const z = Math.sign(offset) * facadeDistance + offset
    const height = floors * fit.blockFloorHeight
    addBox(group, material.facades[index % material.facades.length], [span, height, depth],
      [x, ground + height * half, z], false)
    addBox(group, material.roof, [span + fit.roofOverhang / half, fit.roofStock, depth + fit.roofOverhang / half],
      [x, ground + height + fit.roofStock * half, z], false)
    const bays = Math.floor(span / fit.windowPitch)
    const facadeZ = z - Math.sign(z) * (depth + fit.windowStock) * half
    for (let floor = zero; floor < floors; floor += one) {
      for (let bay = zero; bay < bays; bay += one) {
        const paneX = x + (bay + half - bays * half) * fit.windowPitch
        const paneY = ground + (floor + half) * fit.blockFloorHeight
        panes.push(new Matrix4().makeTranslation(paneX, paneY, facadeZ))
      }
    }
  }
  const glazing = new InstancedMesh(new BoxGeometry(fit.windowWidth, fit.windowHeight, fit.windowStock),
    material.glazing, panes.length)
  panes.forEach((matrix, index) => glazing.setMatrixAt(index, matrix))
  group.add(glazing)
}

export function buildSurroundings(buildingLength: number, buildingDepth: number) {
  const group = new Group()
  group.name = '窗外 · 校园环境示意'
  const facadeDistance = buildingDepth * half
  const outerEdge = facadeDistance + fit.groundExtension
  const length = buildingLength + fit.groundExtension
  const baseY = ground - fit.surfaceStock
  for (const side of [-one, one]) {
    const nearZ = buildingDepth
    addBoxBetween(group, material.lawn, [-length, baseY, Math.min(side * nearZ, side * outerEdge)],
      [length, ground, Math.max(side * nearZ, side * outerEdge)], false)
    const pathZ = side * (facadeDistance + fit.pathOffset)
    const roadZ = side * (facadeDistance + fit.roadOffset)
    addBox(group, material.walk, [length / half, fit.surfaceStock, fit.pathWidth],
      [zero, ground, pathZ], false)
    addBox(group, material.road, [length / half, fit.surfaceStock, fit.roadWidth],
      [zero, ground, roadZ], false)
    for (const edge of [-one, one]) {
      addBox(group, material.curb, [length / half, fit.curbHeight, fit.curbWidth],
        [zero, ground + fit.curbHeight * half, roadZ + edge * fit.roadWidth * half], false)
    }
  }
  for (const [x, offset, scale] of fit.trees) {
    const z = Math.sign(offset) * facadeDistance + offset
    addBox(group, material.plantingSoil, [fit.bedSize, fit.surfaceStock, fit.bedSize], [x, ground, z], false)
    buildTree(group, x, z, scale)
  }
  addDistantBlocks(group, facadeDistance)
  return group
}

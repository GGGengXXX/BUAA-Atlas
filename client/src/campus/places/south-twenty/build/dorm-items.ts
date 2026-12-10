import { CylinderGeometry, Group, LatheGeometry, MathUtils, Mesh, PlaneGeometry, TorusGeometry, Vector2,
  type Material } from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import room from '../data/room.json' with { type: 'json' }
import { palette } from '../palette.ts'
import { addBox } from './box.ts'

const { zero, one, half } = room.constants
const fit = room.furniture.dailyItems
const material = palette.dailyItems
const segments = room.furniture.bed.bedding.roundSegments

function cylinder(parent: Group, finish: Material, top: number, bottom: number, height: number, y: number) {
  const part = new Mesh(new CylinderGeometry(top, bottom, height, fit.radialSegments), finish)
  part.position.y = y
  parent.add(part)
  return part
}

function rounded(size: number[], radius: number, finish: Material) {
  const [x, y, z] = size
  return new Mesh(new RoundedBoxGeometry(x, y, z, segments, radius), finish)
}

function onDesk(parent: Group, name: string, position: number[]) {
  const item = new Group()
  item.name = name
  item.position.set(position[0], zero, position[one])
  parent.add(item)
  return item
}

function makeDeskItems(lampSide: boolean) {
  const items = new Group()
  if (lampSide) {
    const lamp = fit.lamp
    const stand = onDesk(items, '台灯', lamp.position)
    cylinder(stand, material.lamp, lamp.baseRadius, lamp.baseRadius, lamp.baseHeight, lamp.baseHeight * half)
    cylinder(stand, material.lamp, lamp.mastRadius, lamp.mastRadius, lamp.mastHeight, lamp.baseHeight + lamp.mastHeight * half)
    const armY = lamp.baseHeight + lamp.mastHeight
    const arm = cylinder(stand, material.lamp, lamp.mastRadius, lamp.mastRadius, lamp.armLength, armY)
    arm.rotation.x = Math.PI * half
    arm.position.z = lamp.armLength * half
    const shade = cylinder(stand, material.lamp, lamp.shadeRadius, lamp.rimRadius, lamp.shadeHeight,
      armY - lamp.shadeHeight * half)
    shade.position.z = lamp.armLength
    shade.rotation.x = MathUtils.degToRad(lamp.tiltDegrees)

    const mug = fit.mug
    const cup = onDesk(items, '马克杯', mug.position)
    const rim = mug.radius - mug.lip
    const points = [[zero, zero], [rim, zero], [mug.radius, mug.base], [mug.radius, mug.height],
      [rim, mug.height], [rim, mug.base], [zero, mug.base]]
    cup.add(new Mesh(new LatheGeometry(points.map(([radius, y]) => new Vector2(radius, y)), fit.radialSegments), material.mug))
    const handle = new Mesh(new TorusGeometry(mug.handleRadius, mug.handleStock, fit.radialSegments, fit.radialSegments),
      material.mug)
    handle.position.set(zero, mug.height * half, mug.radius)
    handle.rotation.y = Math.PI * half
    cup.add(handle)
  } else {
    const bottle = fit.bottle
    const thermos = onDesk(items, '保温杯', bottle.position)
    cylinder(thermos, material.bottle, bottle.radius, bottle.radius, bottle.height, bottle.height * half)
    cylinder(thermos, material.bottleCap, bottle.capRadius, bottle.capRadius, bottle.capHeight,
      bottle.height + bottle.capHeight * half)
    const tissues = fit.tissues
    const box = onDesk(items, '纸巾盒', tissues.position)
    const caseMesh = rounded(tissues.size, tissues.radius, material.tissues)
    caseMesh.position.y = tissues.size[one] * half
    box.add(caseMesh)
    const [slotX, slotY, slotZ] = tissues.slot
    addBox(box, material.lamp, [slotX, slotY, slotZ], [zero, tissues.size[one] + slotY * half, zero], false)
    const [width, yInset, height] = tissues.tissue
    const paper = new Mesh(new PlaneGeometry(width, height), material.paper)
    const angle = MathUtils.degToRad(tissues.tiltDegrees)
    paper.rotation.x = angle
    paper.position.set(zero, tissues.size[one] + yInset + Math.sin(angle) * height * half, zero)
    box.add(paper)
  }
  return items
}

const deskItems = [makeDeskItems(true), makeDeskItems(false)]

export function buildDeskItems(lampSide: boolean) {
  return deskItems[lampSide ? zero : one].clone()
}

const pad = new Group()
pad.name = '抽屉里的便笺和铅笔'
const [padDepth, padHeight, padWidth] = fit.notePad.size
addBox(pad, material.paper, [padDepth, padHeight, padWidth], [zero, padHeight * half, zero], false)
addBox(pad, palette.bookCover[one], [padDepth, padHeight, fit.notePad.inset], [zero, padHeight * half, -padWidth * half], false)
const pencil = cylinder(pad, material.pencil, fit.notePad.pencilRadius, fit.notePad.pencilRadius, fit.notePad.pencilLength,
  fit.notePad.pencilRadius)
pencil.rotation.x = Math.PI * half
pencil.position.z = padWidth * half + fit.notePad.pencilOffsetZ
pencil.position.x = fit.notePad.inset

export function buildDrawerItems(face: number, bottom: number) {
  const items = pad.clone()
  items.position.set(face - fit.notePad.distanceFromFace, bottom, fit.notePad.offsetZ)
  return items
}

const towelStack = new Group()
towelStack.name = '叠放的毛巾'
for (const [index, finish] of material.towels.entries()) {
  const towel = rounded(fit.towels.size, fit.towels.radius, finish)
  towel.position.set(zero, (index + half) * fit.towels.size[one], index * fit.towels.stackOffset)
  towelStack.add(towel)
}

export function buildTowels(shelfY: number) {
  const towels = towelStack.clone()
  towels.position.y = shelfY
  return towels
}

const blankets = material.blanket.map((finish) => {
  const group = new Group()
  group.name = '折叠的被子'
  const blanket = fit.blanket
  const quilt = rounded(blanket.size, blanket.radius, finish)
  const [width, height, length] = blanket.size
  quilt.position.y = height * half
  group.add(quilt)
  addBox(group, material.blanketBand, [width - blanket.radius / half, blanket.bandHeight, blanket.bandWidth],
    [zero, height, (length - blanket.bandWidth) * half - blanket.radius], false)
  return group
})

export function buildBlanket(wardrobeEnd: number) {
  const { bed, bedRow } = room.furniture
  const blanket = blankets[wardrobeEnd > zero ? zero : one].clone()
  blanket.position.set(zero, bed.size.deckHeight + bed.bedding.mattressHeight,
    -wardrobeEnd * (bedRow.bedLength * half - fit.blanket.endInset))
  return blanket
}

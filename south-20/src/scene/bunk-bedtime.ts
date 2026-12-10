import { DoubleSide, MathUtils, Mesh, PlaneGeometry, Vector3, type Object3D } from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import type { CurtainMotion } from '../build/sliding-curtain'
import building from '../data/building.json'
import room from '../data/room.json'
import { palette } from '../materials/palette'
import { sleepStages } from './dorm-life'
import type { Resident } from './resident'

const { zero, one, half } = room.constants
const { bed, bedCurtain, bedRow, dailyItems } = room.furniture
const residentFit = building.walkthrough.resident
const fit = residentFit.chores.routines.sleepBunk

export function prepareBunkBedtime(bunk: Object3D, wardrobeEnd: number, resident: Resident) {
  const curtains: { node: Object3D; motion: CurtainMotion; start: number }[] = []
  bunk.getObjectByName('上铺床帘')?.traverse((node) => {
    const motion = node.userData.curtainMotion as CurtainMotion | undefined
    if (motion) curtains.push({ node, motion, start: motion.openness })
  })
  const aisle = curtains.find(({ node }) => node.name === '过道侧床帘')
  const folded = bunk.getObjectByName('折叠的被子')
  const mattressY = bed.size.deckHeight + bed.bedding.mattressHeight
  const pelvis = bunk.localToWorld(new Vector3(zero, mattressY + fit.hipClearance - residentFit.hipY,
    fit.hipFromCenter * wardrobeEnd))
  const insideShot = {
    position: bunk.localToWorld(new Vector3().fromArray(fit.insideShot).multiply(new Vector3(one, one, wardrobeEnd))),
    target: bunk.localToWorld(new Vector3().fromArray(fit.insideFocus).multiply(new Vector3(one, one, wardrobeEnd))),
  }

  const clothes = new Mesh(new RoundedBoxGeometry(fit.clothesSize[zero], fit.clothesSize[one], fit.clothesSize.at(-one)!,
    bed.bedding.roundSegments, fit.clothesRadius), resident.outerwearMaterial)
  clothes.name = '叠好的外衣'
  clothes.visible = false
  clothes.castShadow = true
  bunk.add(clothes)
  const [clothesX, clothesY, clothesZ] = fit.clothesRest
  const clothesRest = new Vector3(clothesX, mattressY + clothesY, clothesZ * wardrobeEnd)
  const [gripX, gripY, gripZ] = fit.clothesGrip
  const clothesGrip = new Vector3(gripX, mattressY + gripY, gripZ * wardrobeEnd)
  const hand = new Vector3()
  const handReach = new Vector3()

  const { quilt } = fit
  const fabric = new PlaneGeometry(quilt.width, quilt.footEnd + quilt.chestEnd, quilt.widthSegments, quilt.lengthSegments)
  const material = palette.dailyItems.blanket[wardrobeEnd > zero ? zero : one].clone()
  material.side = DoubleSide
  const cover = new Mesh(fabric, material)
  cover.name = '拉开的被子'
  cover.visible = false
  cover.castShadow = true
  cover.receiveShadow = true
  cover.position.set(zero, mattressY, -quilt.footEnd * wardrobeEnd)
  bunk.add(cover)
  const { position, uv } = fabric.attributes
  const fullLength = quilt.footEnd + quilt.chestEnd
  for (let index = zero; index < position.count; index += one) {
    const across = uv.getX(index)
    const along = uv.getY(index)
    const loft = MathUtils.lerp(quilt.footHeight, quilt.crestHeight, Math.sin(along * Math.PI * half))
    const y = MathUtils.lerp(quilt.edgeHeight, loft, Math.sin(across * Math.PI))
    position.setXYZ(index, (across - half) * quilt.width, y, along * fullLength * wardrobeEnd)
  }
  fabric.computeVertexNormals()

  return {
    pelvis,
    insideShot,
    begin(stopMoving: (motion: CurtainMotion) => void) {
      for (const curtain of curtains) {
        stopMoving(curtain.motion)
        curtain.start = curtain.motion.openness
      }
    },
    owns(motion: CurtainMotion) {
      return curtains.some((curtain) => curtain.motion === motion)
    },
    reset() {
      for (const { motion, start } of curtains) {
        motion.target = start
        if (motion.openness !== start) motion.setOpenness(start)
      }
      if (folded) folded.visible = true
      cover.visible = false
      clothes.visible = false
      resident.wearCoat(true)
    },
    update(stage: number, progress: number, yaw: number) {
      const phase = MathUtils.smoothstep(progress, zero, one)
      const recline = stage === sleepStages.cover
        ? MathUtils.lerp(fit.seatedRecline, one, MathUtils.smoothstep(progress, zero, fit.lieDownAt))
        : fit.seatedRecline
      resident.group.position.copy(pelvis)
      resident.poseOnBunk(yaw, recline)
      const closed = stage > sleepStages.curtain ? one : stage === sleepStages.curtain ? phase : zero
      for (const { motion, start } of curtains) {
        const openness = MathUtils.lerp(start, zero, closed)
        motion.target = openness
        if (motion.openness !== openness) motion.setOpenness(openness)
      }
      if (stage === sleepStages.curtain && aisle && aisle.start > zero && progress < one) {
        const width = bedRow.bedLength - bedCurtain.endInset / half
        const grip = width * half - aisle.motion.travel * aisle.motion.openness
        aisle.node.localToWorld(hand.set(grip, bedCurtain.height * half - fit.curtainGripBelowTop, zero))
        resident.holdProp(hand, Math.sin(progress * Math.PI))
      }

      const changing = stage === sleepStages.change
      const changed = stage > sleepStages.change || (changing && progress >= fit.changeAt)
      resident.wearCoat(!changed)
      clothes.visible = changed
      if (changing) {
        bunk.localToWorld(handReach.copy(clothesRest))
        bunk.localToWorld(hand.copy(clothesGrip))
        hand.lerp(handReach, MathUtils.smoothstep(progress, fit.changeAt, one))
        resident.holdProp(hand, Math.sin(progress * Math.PI))
        clothes.position.copy(bunk.worldToLocal(hand))
      } else {
        clothes.position.copy(clothesRest)
      }

      const lift = stage === sleepStages.cover ? MathUtils.smoothstep(progress, fit.lieDownAt, one) : zero
      cover.visible = lift > zero
      if (folded) folded.visible = !cover.visible
      if (cover.visible) {
        cover.scale.z = MathUtils.lerp(dailyItems.blanket.size.at(-one)! / fullLength, one, lift)
        cover.localToWorld(hand.set(zero, quilt.crestHeight, fullLength * wardrobeEnd))
        resident.holdProp(hand, Math.sin(lift * Math.PI))
      }
    },
  }
}

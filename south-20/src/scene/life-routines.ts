import { CanvasTexture, CatmullRomCurve3, CylinderGeometry, ExtrudeGeometry, Group, LatheGeometry, MathUtils, Mesh,
  MeshBasicMaterial, PlaneGeometry, QuadraticBezierCurve3, Quaternion, Shape, SphereGeometry, SRGBColorSpace, TorusGeometry, TubeGeometry, Vector2, Vector3, type Object3D } from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import room from '../data/room.json'
import building from '../data/building.json'
import { addBox } from '../build/box'
import type { CurtainMotion } from '../build/sliding-curtain'
import { palette } from '../materials/palette'
import type { Resident } from './resident'
import { packStages, showerStages, washerStages } from './dorm-life'
import { buildPackingBag } from './packing-bag'

const { zero, one, half } = room.constants
const { arms, chores, roundSegments, segments } = building.walkthrough.resident
const fit = chores.routines
const material = palette.resident
const heightAxis = new Vector3(zero, one, zero)
const yawOf = (direction: Vector3) => Math.atan2(direction.x, direction.z)
const easeBetween = (value: number, start: number, end: number) => MathUtils.smoothstep(value, start, end)

function fixtureShot(node: Object3D, camera: number[], focus: number[], z: number) {
  const world = ([x, y, offset]: number[]) => node.localToWorld(new Vector3(x, y, z + offset))
  return { position: world(camera), target: world(focus) }
}

function stream(parent: Group, height: number, x = zero, z = zero) {
  const water = new Mesh(new CylinderGeometry(fit.waterRadius * half, fit.waterRadius, height, segments), material.flowingWater)
  water.position.set(x, -height * half, z)
  parent.add(water)
}

function shirtGeometry([width, height, depth]: number[]) {
  const shape = new Shape()
  const points = room.amenities.laundry.dryingRails.clothes.outlines.tee
  for (const [index, [x, y]] of points.entries()) {
    if (index === zero) shape.moveTo(x * width, (half - y) * height)
    else shape.lineTo(x * width, (half - y) * height)
  }
  shape.closePath()
  return new ExtrudeGeometry(shape, { depth, bevelEnabled: false })
}

export function buildWashup(root: Object3D, laundry: Object3D, resident: Resident) {
  const { sink } = room.amenities.laundry
  const length = sink.rightStart - sink.endZ
  const tapZ = sink.endZ + length * half
  const spoutX = room.room.footprint.width * half - room.room.shell.wallThickness - sink.tapStock - sink.tapReach
  const tap = laundry.localToWorld(new Vector3(spoutX, sink.height + sink.tapHeight, tapZ))
  const mark = laundry.localToWorld(new Vector3(fit.sinkStandX, zero, tapZ))
  const facing = tap.clone().sub(mark).setY(zero)
  const yaw = yawOf(facing)
  const nearTap = tap.clone().addScaledVector(heightAxis, -fit.cupHeight)
  const handPoint = (coords: number[]) => new Vector3().fromArray(coords).applyAxisAngle(heightAxis, yaw).add(mark)
  const mouth = handPoint(fit.washMouth)
  const cupHold = handPoint(fit.washCupHold)
  const cupRest = handPoint(fit.washCupRest)
  const brushHold = handPoint(fit.washBrushGrip)
  const brushCarry = handPoint(fit.washBrushCarry)
  const water = new Group()
  water.name = '水龙头水流'
  water.position.copy(tap)
  stream(water, sink.tapHeight + sink.bowlDepth * half)
  const cup = new Group()
  cup.name = '左手的杯缸'
  const cupRadius = fit.cupRadius
  const cupHalf = fit.cupHeight * half
  const wall = fit.washCupWall
  const profile = [[zero, -cupHalf], [cupRadius - wall, -cupHalf], [cupRadius, -cupHalf + wall],
    [cupRadius, cupHalf], [cupRadius - wall, cupHalf], [cupRadius - wall, -cupHalf + wall], [zero, -cupHalf + wall]]
  cup.add(new Mesh(new LatheGeometry(profile.map(([r, y]) => new Vector2(r, y)), segments), palette.dailyItems.mug))
  const loop = new Mesh(new TorusGeometry(fit.washCupLoop, fit.washCupWire, roundSegments * segments, segments),
    palette.dailyItems.mug)
  loop.position.x = cupRadius
  cup.add(loop)
  cup.rotation.y = yaw
  const brush = new Group()
  brush.name = '右手的牙刷'
  const [width, height, depth] = fit.brush
  const gripFromBase = height * half * half
  addBox(brush, material.crossbodyFlap, [width, height, depth], [zero, height * half - gripFromBase, zero], false)
  addBox(brush, palette.dailyItems.paper, [width, height * half * half, depth],
    [zero, height - height * half * half * half - gripFromBase, depth * half], false)
  const hand = resident.rightHand
  brush.position.set(zero, -arms.foreLength + arms.fingerBaseY, arms.thumbZ)
  brush.visible = false
  hand.add(brush)
  const props = new Group()
  props.add(water, cup)
  props.visible = false
  root.add(props)
  const camera = fixtureShot(laundry, fit.washCamera, fit.washFocus, tapZ)
  const right = new Vector3()
  const left = new Vector3()
  const brushAim = new Vector3()
  const handRotation = new Quaternion()
  const brushingMotion = new Vector3(one, zero, zero).applyAxisAngle(heightAxis, yaw)
  return {
    camera,
    reset() {
      props.visible = false
      brush.visible = false
    },
    update(stage: number, phase: number, time: number) {
      props.visible = true
      brush.visible = true
      resident.group.position.copy(mark)
      cup.rotation.z = zero
      const rinse = stage === one + one
      const fill = easeBetween(phase, zero, half)
      const brushing = stage === one && phase >= half
      const lift = rinse ? one - fill : brushing ? easeBetween(phase, half, half + half * half) : zero
      water.visible = (stage === one && phase < half) || (rinse && phase < one)
      cup.position.copy(cupRest)
      if (rinse) {
        const tip = Math.sin(Math.PI * phase)
        cup.position.lerpVectors(cupHold, nearTap, tip)
        cup.rotation.z = tip * fit.brushTilt
      } else if (stage === one) {
        cup.position.lerpVectors(cupRest, nearTap, fill)
        if (brushing) cup.position.lerpVectors(nearTap, cupHold, easeBetween(phase, half, one))
      }
      cup.localToWorld(left.set(cupRadius + fit.washCupLoop * half, zero, zero))
      right.lerpVectors(brushCarry, brushHold, lift)
      const stroke = brushing ? Math.sin(time * chores.workHz * Math.PI / half) * fit.waterRadius : zero
      right.addScaledVector(brushingMotion, stroke * lift)
      resident.holdWashItems(right, left, yaw, rinse ? one : stage === one ? fill : zero)

      // Use the solved hand position so arm reach never pulls the handle away from the fingers.
      brushAim.copy(mouth)
      brushAim.addScaledVector(brushingMotion, stroke)
      brushAim.sub(brush.getWorldPosition(right)).normalize().lerp(heightAxis, one - lift).normalize()
      brush.quaternion.setFromUnitVectors(heightAxis, brushAim)
      brush.quaternion.premultiply(hand.getWorldQuaternion(handRotation).invert())
    },
  }
}

export function buildRestingSatchel() {
  const crossbody = building.walkthrough.resident.crossbody
  const bag = new Group()
  bag.name = '放下的斜挎包'
  const [bagWidth, bagHeight, bagDepth] = crossbody.case
  const [flapWidth, flapHeight, flapDepth] = crossbody.flap
  bag.add(new Mesh(new RoundedBoxGeometry(bagWidth, bagHeight, bagDepth, roundSegments, crossbody.radius), material.crossbody))
  const flap = new Mesh(new RoundedBoxGeometry(flapWidth, flapHeight, flapDepth, roundSegments, crossbody.radius),
    material.crossbodyFlap)
  flap.position.set(zero, crossbody.flapY, bagDepth * half)
  bag.add(flap)
  const [buckleWidth, buckleHeight, buckleDepth] = crossbody.buckle
  addBox(bag, material.bagTrim, [buckleWidth, buckleHeight, buckleDepth],
    [zero, zero, (bagDepth + flapDepth + buckleDepth) * half], false)
  const strap = new CatmullRomCurve3(fit.showerStorage.strap.map((point) => new Vector3().fromArray(point)))
  bag.add(new Mesh(new TubeGeometry(strap, segments, crossbody.strapWidth * half,
    building.walkthrough.resident.bag.strapSides), material.bagTrim))
  return bag
}

function buildBenchStorage(bench: Object3D, resident: Resident) {
  const storage = fit.showerStorage
  const tray = new Group()
  tray.name = '长椅上的随身物品'
  bench.add(tray)
  const coat = new Group()
  coat.name = '折放的外套'
  const [coatWidth, coatHeight, coatDepth] = storage.coatFold
  const band = coatDepth / storage.coatSeams.length
  for (const z of storage.coatSeams) {
    const fold = new Mesh(new RoundedBoxGeometry(coatWidth, coatHeight, band, roundSegments, storage.coatRadius),
      resident.outerwearMaterial)
    fold.position.z = z
    coat.add(fold)
  }
  addBox(coat, material.coatTrim, [storage.seamDepth, storage.seamDepth, coatDepth - storage.coatRadius],
    [zero, coatHeight * half - storage.seamDepth, zero], false)
  tray.add(coat)
  const coatSeat = new Vector3().fromArray(storage.coatSeat)
  const [standX, standZ] = storage.stand
  const stand = bench.localToWorld(new Vector3(standX, -room.amenities.shower.bench.height + room.amenities.shower.stallLayout.fit.floorThickness, standZ))
  const faceBench = yawOf(bench.localToWorld(coatSeat.clone()).sub(stand))
  const hand = new Vector3()
  const worn = new Vector3()
  const seat = new Vector3()
  function rest(coatOn: boolean) {
    resident.wearCoat(coatOn)
    coat.position.copy(coatSeat)
    coat.rotation.set(zero, zero, zero)
    coat.visible = !coatOn
  }
  return {
    stand, yaw: faceBench, rest,
    move(progress: number, take: boolean) {
      resident.group.position.copy(stand)
      resident.group.rotation.y = faceBench
      const carry = easeBetween(progress, storage.reachAt, storage.releaseAt)
      const attached = take ? progress >= storage.releaseAt : progress < storage.reachAt
      rest(attached)
      resident.group.localToWorld(worn.fromArray(storage.coatGrip))
      bench.localToWorld(seat.copy(coatSeat))
      const seatWeight = take ? one - carry : carry
      hand.lerpVectors(worn, seat, seatWeight)
      hand.y += Math.sin(Math.PI * carry) * storage.lift
      if (!attached) {
        coat.position.copy(hand)
        bench.worldToLocal(coat.position)
        coat.rotation.x = (one - seatWeight) * Math.PI * half * half
      }
      const reach = easeBetween(progress, zero, storage.reachAt) * (one - easeBetween(progress, storage.releaseAt, one))
      resident.reachFor(hand, faceBench, reach, { bend: seatWeight * reach, twoHands: true })
    },
  }
}

export function buildShowerRoutine(root: Object3D, shower: Object3D, resident: Resident) {
  const compartment = shower.getObjectByName('长椅旁淋浴隔间')
  const curtain = compartment?.getObjectByName('可开合淋浴隔间帘')
  const bench = shower.getObjectByName('换衣长椅')
  if (!compartment || !curtain || !bench) return
  const stall = compartment
  const valveLever = stall.getObjectByName('混水阀拨杆')
  const head = stall.getObjectByName('隔间花洒')
  const slot = stall.getObjectByName('校园卡卡槽')
  const indicator = stall.getObjectByName('校园卡卡槽指示灯') as Mesh | undefined
  if (!valveLever || !head || !slot || !indicator) return
  const change = fit.showerChange
  const lever = valveLever
  const motion = curtain.userData.curtainMotion as CurtainMotion
  const { fit: showerFit } = room.amenities.shower.stallLayout
  const { bottom } = room.amenities.shower.curtains.stall
  const onFloor = ([x, z]: number[]) => stall.localToWorld(new Vector3(x, showerFit.floorThickness, z))
  const start = onFloor(fit.showerStart)
  const threshold = onFloor(fit.showerThreshold)
  const inside = onFloor(fit.showerInside)
  const washing = onFloor(fit.showerWashing)
  const changeMark = onFloor(change.mark)
  const target = new Vector3()
  const heading = new Vector3()
  const inward = yawOf(inside.clone().sub(threshold))
  const walkingYaw = yawOf(threshold.clone().sub(start))
  const storage = buildBenchStorage(bench, resident)
  const fromBench = yawOf(start.clone().sub(storage.stand))
  const towardValve = yawOf(lever.getWorldPosition(new Vector3()).sub(washing))
  const [gripMargin, gripY, gripDepth] = fit.showerCurtainGrip
  const [approachAt, openedAt, enteredAt] = fit.showerEntryPhases
  const [openingAt, stepOutAt, outsideAt] = fit.showerExitPhases
  const [,, leverLength] = fit.showerValve.lever
  const water = new Group()
  water.name = '花洒水流'
  water.position.copy(head.getWorldPosition(new Vector3())).y -= showerFit.headThickness * half
  for (const [x, z] of fit.showerStreams) stream(water, showerFit.headHeight - bottom, x, z)
  water.visible = false
  root.add(water)
  const camera = fixtureShot(shower, fit.showerCamera, fit.showerFocus, stall.position.z)
  const stallPoint = (point: number[]) => stall.localToWorld(new Vector3().fromArray(point))
  const cardCamera = { position: stallPoint(change.cardCamera), target: stallPoint(change.cardFocus) }
  const clothesCamera = { position: stallPoint(change.clothesCamera), target: stallPoint(change.clothesFocus) }
  const rinseCamera = { position: stallPoint(change.rinseCamera), target: stallPoint(change.rinseFocus) }
  const hook = stallPoint(change.hook)
  const cleanHook = stallPoint(change.hook.map((axis, index) => axis + change.cleanOffset[index]))
  const chest = stallPoint([change.mark[zero], change.hook[one] - change.shirtSize[one], change.mark[one]])
  const shirtShape = shirtGeometry(change.shirtSize)
  const wornShirt = new Mesh(shirtShape, material.clothesBundle)
  const cleanShirt = new Mesh(shirtShape, material.showerCleanShirt)
  wornShirt.name = '隔间里的换下衣服'
  cleanShirt.name = '带进隔间的干净衣服'
  const [cardWidth, cardHeight, cardDepth] = building.walkthrough.resident.card
  const card = new Group()
  card.name = '插入卡槽的校园卡'
  addBox(card, material.card, [cardWidth, cardDepth, cardHeight], [zero, zero, zero], false)
  addBox(card, material.cardStripe, [change.cardExposed, cardDepth, cardHeight],
    [(cardWidth - change.cardExposed) * half, cardDepth, zero], false)
  stall.getWorldQuaternion(card.quaternion)
  const slotIn = slot.localToWorld(new Vector3(change.cardExposed - cardWidth * half, zero, zero))
  const slotOut = slot.localToWorld(new Vector3(cardWidth * half, zero, zero))
  const cardHand = stallPoint(change.cardInHand)
  const hooks = new Group()
  hooks.name = '隔间双挂钩'
  for (const point of [hook, cleanHook]) {
    const peg = addBox(hooks, palette.steel, change.hookSize as [number, number, number], [zero, zero, zero], false)
    peg.position.copy(point)
    peg.quaternion.copy(card.quaternion)
  }
  const props = new Group()
  props.add(card, wornShirt, cleanShirt)
  const kit = fit.showerKit
  const latherMark = onFloor(kit.latherMark)
  const latherCamera = { position: stallPoint(kit.latherCamera), target: stallPoint(kit.latherFocus) }
  const foamShape = new SphereGeometry(one, segments, segments)
  const [shampooFoam, bodyFoam] = kit.foam.map((coordinates) => {
    const group = new Group()
    group.visible = false
    const bubbles = coordinates.map(([x, y, z, radius]) => {
      const bubble = new Mesh(foamShape, palette.dailyItems.paper)
      bubble.position.set(x, y, z)
      group.add(bubble)
      return { bubble, radius }
    })
    resident.group.add(group)
    return { group, bubbles }
  })
  const [heldAt, bottleBackAt, scrubAt] = kit.usePhases
  const [scrubWidth, scrubHeight] = kit.scrubSwing
  const basket = room.amenities.shower.stallFixtures.basket
  const [bottleRadius, bottleHeight] = kit.bottleBody
  const [capRadius, capHeight] = kit.bottleCap
  const bottleYaw = yawOf(stall.getWorldDirection(new Vector3()))
  const bottles = kit.bottleText.map((name, index) => {
    const bottle = new Group()
    bottle.name = name
    bottle.add(new Mesh(new CylinderGeometry(bottleRadius, bottleRadius, bottleHeight, segments),
      index === zero ? palette.dailyItems.mug : palette.dailyItems.bottle))
    const cap = new Mesh(new CylinderGeometry(capRadius, capRadius, capHeight, segments), palette.dailyItems.paper)
    cap.position.y = (bottleHeight + capHeight) * half
    bottle.add(cap)
    const label = document.createElement('canvas')
    const [pixelW, pixelH] = kit.labelPixels
    label.width = pixelW
    label.height = pixelH
    const context = label.getContext('2d')
    if (context) {
      context.fillStyle = palette.signPaper
      context.fillRect(zero, zero, pixelW, pixelH)
      context.fillStyle = palette.dormNoticeInk
      context.textAlign = 'center'
      context.textBaseline = 'middle'
      context.font = `bold ${pixelH * half}px "Microsoft YaHei", sans-serif`
      context.fillText(name, pixelW * half, pixelH * half)
      const map = new CanvasTexture(label)
      map.colorSpace = SRGBColorSpace
      const [labelW, labelH] = kit.bottleLabel
      const front = new Mesh(new PlaneGeometry(labelW, labelH), new MeshBasicMaterial({ map, toneMapped: false }))
      front.position.z = bottleRadius
      bottle.add(front)
    }
    const rest = stallPoint([(showerFit.pitch - showerFit.dividerThickness) * half - basket.depth * half,
      basket.bottom + bottleHeight * half, -basket.inset + kit.bottleOffsets[index]])
    props.add(bottle)
    return { bottle, cap, rest }
  })
  const [towelW, towelH, towelD] = kit.towelSize
  const towel = new Mesh(new RoundedBoxGeometry(towelW, towelH, towelD, roundSegments, towelD * half), palette.dailyItems.towels[zero])
  towel.name = '擦澡用的毛巾'
  const towelRest = stallPoint(kit.towelOnHook)
  const towelPeg = addBox(hooks, palette.steel, change.hookSize as [number, number, number], [zero, zero, zero], false)
  towelPeg.position.copy(towelRest).y += towelH * half
  towelPeg.quaternion.copy(card.quaternion)
  props.add(towel)
  const kitHand = new Vector3()
  props.visible = false
  root.add(hooks, props)
  const benchCamera = {
    position: bench.localToWorld(new Vector3().fromArray(fit.showerStorage.shot))
      .addScaledVector(heightAxis, -room.amenities.shower.bench.height),
    target: bench.localToWorld(new Vector3().fromArray(fit.showerStorage.focus))
      .addScaledVector(heightAxis, -room.amenities.shower.bench.height),
  }
  const width = showerFit.pitch - showerFit.dividerThickness - showerFit.curtainSideGap / half
  let active = false
  let savedOpenness = motion.openness
  let savedTarget = motion.target
  let savedLever = lever.rotation.x
  let previousStage = -one
  let previousCooler = false
  let initialLever = zero
  const position = resident.group.position
  function moveCurtain(openness: number, amount: number, time: number) {
    motion.target = openness
    if (Math.abs(motion.openness - openness) > gripMargin * half || amount === zero) motion.setOpenness(openness)
    target.set(width * half - motion.travel * motion.openness - gripMargin, gripY, gripDepth)
    stall.localToWorld(target)
    const yaw = yawOf(heading.copy(target).sub(position))
    if (amount > zero) resident.reachFor(target, yaw, amount)
    else resident.poseWalk(yaw, time, false)
  }
  function turnValve(angle: number, yaw: number, amount: number) {
    lever.rotation.x = angle
    lever.localToWorld(target.set(zero, zero, leverLength * half))
    resident.reachFor(target, yaw, amount)
  }
  function setFoam({ group, bubbles }: typeof shampooFoam, amount: number) {
    group.visible = amount > zero
    if (!group.visible) return
    for (const { bubble, radius } of bubbles) bubble.scale.setScalar(radius * amount)
  }
  function scrub(x: number, y: number, z: number, time: number, amount: number) {
    const cycle = time * Math.PI / half
    resident.group.rotation.y = towardValve
    target.set(x + Math.sin(cycle) * scrubWidth, y + Math.cos(cycle) * scrubHeight, z)
    resident.group.localToWorld(target)
    resident.reachFor(target, towardValve, amount, { twoHands: true })
  }
  return {
    cameraFor(stage: number) {
      if (stage <= showerStages.store || stage === showerStages.retrieve) return benchCamera
      if (stage === showerStages.undress || stage === showerStages.change) return clothesCamera
      if (stage === showerStages.water || stage === showerStages.stop) return cardCamera
      if (stage === showerStages.warm) return rinseCamera
      if (stage >= showerStages.shampoo && stage <= showerStages.rinse) return latherCamera
      return camera
    },
    fovFor(stage: number) {
      return stage >= showerStages.undress && stage <= showerStages.change ? change.fov : chores.cameraFov
    },
    reset() {
      if (active) {
        motion.setOpenness(savedOpenness)
        motion.target = savedTarget
        lever.rotation.x = savedLever
      }
      active = false
      previousStage = -one
      water.visible = false
      props.visible = false
      shampooFoam.group.visible = bodyFoam.group.visible = false
      indicator.material = palette.showerReaderDisplay
      resident.setShowerClothing('everyday')
      storage.rest(true)
    },
    update(stage: number, progress: number, time: number, cooler = false) {
      if (!active) {
        savedOpenness = motion.openness
        savedTarget = motion.target
        savedLever = lever.rotation.x
      }
      active = true
      if (stage !== previousStage || cooler !== previousCooler) initialLever = lever.rotation.x
      previousStage = stage
      previousCooler = cooler
      const valveReady = easeBetween(progress, zero, half)
      const removing = stage === showerStages.stop
      const changing = stage === showerStages.change
      const inserting = stage === showerStages.water && !cooler
      const inserted = stage > showerStages.water && stage < showerStages.stop
        || stage === showerStages.water && (cooler || progress >= change.insertAt)
        || removing && progress < change.stopAt
      water.visible = inserted
      const foamGrowth = easeBetween(progress, scrubAt, one)
      setFoam(shampooFoam, stage === showerStages.shampoo ? foamGrowth : stage === showerStages.lather ? one
        : stage === showerStages.rinse ? one - easeBetween(progress, heldAt, half) : zero)
      setFoam(bodyFoam, stage === showerStages.lather ? foamGrowth
        : stage === showerStages.rinse ? one - easeBetween(progress, half, one) : zero)
      water.scale.y = one - fit.waterRadius * (one + Math.sin(time * Math.PI / half))
      indicator.material = inserted ? palette.exit : palette.showerReaderDisplay
      props.visible = true
      for (const { bottle, cap, rest } of bottles) {
        bottle.position.copy(rest)
        bottle.rotation.set(zero, bottleYaw, zero, 'YXZ')
        cap.rotation.x = zero
        cap.position.z = zero
      }
      towel.position.copy(towelRest)
      towel.rotation.set(zero, bottleYaw + Math.PI * half, zero, 'YXZ')
      card.visible = inserted || inserting || removing && progress < half
      card.position.copy(slotIn)
      wornShirt.visible = stage >= showerStages.undress && stage < showerStages.exit
        && (stage !== showerStages.undress || progress > zero)
      cleanShirt.visible = stage >= showerStages.enter && (stage < showerStages.change || changing && progress < change.changedAt)
      wornShirt.position.copy(hook)
      cleanShirt.position.copy(cleanHook)
      wornShirt.rotation.y = cleanShirt.rotation.y = card.rotation.y + Math.PI * half
      const changed = stage > showerStages.change || changing && progress >= change.changedAt
      const undressed = stage > showerStages.undress || stage === showerStages.undress && progress >= change.changedAt
      resident.setShowerClothing(changed ? 'clean' : undressed ? 'private' : 'everyday')
      if (stage === showerStages.arrive) {
        storage.rest(true)
        position.copy(storage.stand)
        resident.poseWalk(storage.yaw, time, false)
        return
      }
      if (stage === showerStages.store || stage === showerStages.retrieve) {
        storage.move(progress, stage === showerStages.retrieve)
        return
      }
      storage.rest(false)
      if (stage === showerStages.enter) {
        if (progress < approachAt) {
          const middle = approachAt * half
          if (progress < middle) {
            position.lerpVectors(storage.stand, start, easeBetween(progress, zero, middle))
            resident.poseWalk(fromBench, time, true)
          } else {
            position.lerpVectors(start, threshold, easeBetween(progress, middle, approachAt))
            resident.poseWalk(walkingYaw, time, true)
          }
        } else if (progress < openedAt) {
          position.copy(threshold)
          const pulled = easeBetween(progress, approachAt, openedAt)
          moveCurtain(MathUtils.lerp(savedOpenness, one, pulled), easeBetween(pulled, zero, half), time)
        } else if (progress < enteredAt) {
          position.lerpVectors(threshold, inside, easeBetween(progress, openedAt, enteredAt))
          moveCurtain(one, zero, time)
          resident.poseWalk(inward, time, true)
        } else {
          position.copy(inside)
          const pulled = easeBetween(progress, enteredAt, one)
          moveCurtain(one - pulled, pulled === one ? zero : one, time)
        }
        const carried = resident.group.localToWorld(target.set(-gripMargin, gripY, gripY * half * half))
        cleanShirt.position.lerpVectors(carried, cleanHook, easeBetween(progress, enteredAt, one))
        resident.holdProp(cleanShirt.position, one - easeBetween(progress, enteredAt, one))
      } else if (stage === showerStages.undress) {
        position.lerpVectors(inside, changeMark, easeBetween(progress, zero, half * half))
        const shirtYaw = yawOf(heading.copy(hook).sub(position))
        wornShirt.position.lerpVectors(chest, hook, easeBetween(progress, half * half, change.changedAt))
        resident.reachFor(wornShirt.position, shirtYaw, one - easeBetween(progress, change.changedAt, one))
      } else if (inserting) {
        position.lerpVectors(changeMark, washing, easeBetween(progress, change.insertAt, one))
        const insert = easeBetween(progress, zero, change.insertAt)
        card.position.copy(cardHand).lerp(slotOut, Math.min(one, insert / half))
          .lerp(slotIn, easeBetween(insert, half, one))
        const slotYaw = yawOf(heading.copy(slotIn).sub(position))
        resident.poseWalk(slotYaw, time, false)
        resident.holdProp(card.position, one - easeBetween(progress, change.insertAt, one))
      } else if (stage === showerStages.water || stage === showerStages.warm) {
        position.copy(washing)
        const turn = fit.showerValve.turn * (stage === showerStages.warm ? one : cooler ? -one : -half)
        turnValve(MathUtils.lerp(initialLever, turn, valveReady), towardValve, Math.sin(Math.PI * progress))
      } else if (stage === showerStages.shampoo || stage === showerStages.lather) {
        const tool = stage === showerStages.shampoo ? zero : one
        const stepAsideAt = heldAt * half
        position.copy(latherMark)
        if (stage === showerStages.shampoo && progress < stepAsideAt) {
          position.lerpVectors(washing, latherMark, easeBetween(progress, zero, stepAsideAt))
          resident.poseWalk(yawOf(heading.copy(latherMark).sub(washing)), time, true)
          return
        }
        const lift = easeBetween(progress, tool === zero ? stepAsideAt : zero, heldAt)
          * (one - easeBetween(progress, bottleBackAt, scrubAt))
        resident.group.rotation.y = towardValve
        const { bottle, cap, rest } = bottles[tool]
        if (progress < scrubAt) {
          resident.group.localToWorld(kitHand.fromArray(kit.bottleHands[tool]))
          bottle.position.lerpVectors(rest, kitHand, lift)
          bottle.rotation.z = -Math.PI * half * lift
          cap.rotation.x = -Math.PI * half * lift
          cap.position.z = -capRadius * lift
          resident.group.localToWorld(target.fromArray(kit.bottleHands[tool]).setX(zero))
          resident.reachFor(target, towardValve, lift)
          resident.holdProp(bottle.position, lift)
        } else {
          const [x, y, z] = kit.scrubHands[tool]
          scrub(x, y, z, time, easeBetween(progress, scrubAt, (scrubAt + one) * half))
        }
      } else if (stage === showerStages.rinse) {
        position.lerpVectors(latherMark, washing, easeBetween(progress, zero, heldAt))
        const [headX, headY, headZ] = kit.scrubHands[zero]
        const [bodyX, bodyY, bodyZ] = kit.scrubHands[one]
        const lower = easeBetween(progress, bottleBackAt, scrubAt)
        scrub(MathUtils.lerp(headX, bodyX, lower), MathUtils.lerp(headY, bodyY, lower),
          MathUtils.lerp(headZ, bodyZ, lower), time,
          easeBetween(progress, zero, heldAt) * (one - easeBetween(progress, scrubAt, one)))
      } else if (removing) {
        position.lerpVectors(washing, changeMark, easeBetween(progress, zero, change.stopAt))
        card.position.lerpVectors(slotIn, cardHand, easeBetween(progress, change.stopAt, half))
        resident.poseWalk(yawOf(heading.copy(slotIn).sub(position)), time, false)
        resident.holdProp(card.position, easeBetween(progress, zero, change.stopAt) * (one - easeBetween(progress, half, one)))
      } else if (changing) {
        position.copy(changeMark)
        if (progress < kit.towelRelease) {
          const peak = kit.towelRelease * half
          const lift = easeBetween(progress, zero, peak) * (one - easeBetween(progress, peak, kit.towelRelease))
          const yaw = yawOf(heading.copy(towelRest).sub(position))
          resident.group.rotation.y = yaw
          resident.group.localToWorld(kitHand.fromArray(kit.towelInHand))
          towel.position.lerp(kitHand, lift)
          towel.rotation.z = Math.sin(time * Math.PI / half) * lift * half
          target.copy(towel.position).y += towelH * half * half
          resident.reachFor(target, yaw, lift)
        } else {
          const dressing = easeBetween(progress, kit.changeStart, change.changedAt)
          cleanShirt.position.lerpVectors(cleanHook, chest, dressing)
          resident.reachFor(cleanShirt.position, yawOf(heading.copy(cleanHook).sub(position)),
            one - easeBetween(progress, change.changedAt, one))
        }
      } else if (progress < stepOutAt) {
        lever.rotation.x = zero
        position.lerpVectors(changeMark, inside, easeBetween(progress, zero, openingAt))
        moveCurtain(easeBetween(progress, openingAt, stepOutAt), one, time)
      } else {
        lever.rotation.x = zero
        const exit = easeBetween(progress, stepOutAt, outsideAt)
        position.lerpVectors(inside, threshold, exit)
        const middle = (outsideAt + one) * half
        if (progress >= middle) position.lerpVectors(start, storage.stand, easeBetween(progress, middle, one))
        else if (exit === one) position.lerpVectors(threshold, start, easeBetween(progress, outsideAt, middle))
        moveCurtain(MathUtils.lerp(one, savedOpenness, easeBetween(progress, outsideAt, one)), zero, time)
        const yaw = progress >= middle ? fromBench : exit < one ? inward : walkingYaw
        resident.poseWalk(progress === one ? storage.yaw : yaw + Math.PI, time, progress < one)
      }
    },
  }
}

export function buildPacking(root: Object3D, page: Vector3, resident: Resident, cameraPosition: Vector3) {
  const pack = buildPackingBag()
  const bag = pack.group
  const [, height] = fit.packSize
  const [dx, dy, dz] = fit.packOffset
  bag.position.copy(page).add(new Vector3(dx, dy, dz))
  bag.rotation.y = yawOf(cameraPosition.clone().sub(bag.position)) - Math.PI * half + fit.packViewAngle
  const [, pocketHeight] = fit.packPocket
  const [bookX, bookY, bookZ] = fit.packBook
  const book = new Group()
  book.name = '待装进书包的课本'
  const cover = room.furniture.desk.books.coverThickness
  addBox(book, palette.bookPages, [bookX, bookY, bookZ], [zero, zero, zero], false)
  for (const side of [-one, one]) {
    addBox(book, palette.bookCover[one], [bookX, cover, bookZ], [zero, side * bookY * half, zero], false)
  }
  const card = new Group()
  card.name = '收进书包的校园卡'
  const [cardW, cardH, cardD] = building.walkthrough.resident.card
  addBox(card, material.card, [cardW, cardD, cardH], [zero, zero, zero], false)
  addBox(card, material.cardStripe, [cardW, cardD, building.walkthrough.resident.cardStripe],
    [zero, cardD * half, -cardH * half + building.walkthrough.resident.cardInset], false)
  const [px, py, pz] = fit.packBookOffset
  book.position.copy(page).add(new Vector3(px, py, pz))
  card.position.copy(page).add(new Vector3(px, py, -pz))
  const bookStart = book.position.clone()
  const cardStart = card.position.clone()
  const pocket = bag.localToWorld(pack.pocketOpening)
  const rim = bag.localToWorld(pack.opening)
  const mainPull = pack.mainPull.getWorldPosition(new Vector3())
  const hand = new Vector3()
  const props = new Group()
  props.add(bag, book, card)
  props.visible = false
  root.add(props)
  return {
    reset() { props.visible = false },
    update(stage: number, progress: number, yaw: number) {
      props.visible = true
      const packingBook = stage === packStages.book
      const packingCard = stage === packStages.card
      const opening = stage === packStages.open
      const zipping = stage === packStages.zip
      book.position.copy(bookStart)
      card.position.copy(cardStart)
      book.rotation.set(zero, zero, zero)
      card.rotation.set(zero, zero, zero)
      const [gripAt, liftedAt, aboveAt, insertedAt] = fit.packPhases
      const reach = easeBetween(progress, zero, gripAt)
      const glance = easeBetween(progress, zero, gripAt * half)
      const release = easeBetween(progress, insertedAt, one)
      const zipperMotion = easeBetween(progress, gripAt, aboveAt)
      book.visible = stage < packStages.book || (packingBook && progress < insertedAt)
      card.visible = stage < packStages.card || (packingCard && progress < insertedAt)
      pack.setOpen(opening ? zipperMotion : packingBook ? one - release : zero, zipping ? zipperMotion : zero)

      if (stage === packStages.ready || opening || zipping) {
        if (zipping) pack.slider.getWorldPosition(hand)
        else hand.copy(mainPull).lerp(rim, zipperMotion)
        const settle = stage === packStages.ready ? zero : one - easeBetween(progress, aboveAt, one)
        resident.reachFor(hand, yaw, reach * settle, { seated: true, bend: true })
        resident.lookToward(hand, glance * settle)
        return
      }

      const item = packingCard ? card : book
      const lift = easeBetween(progress, gripAt, liftedAt)
      const carry = easeBetween(progress, liftedAt, aboveAt)
      const insert = easeBetween(progress, aboveAt, insertedAt)
      const landing = packingCard ? pocket : rim
      item.position.x = MathUtils.lerp(item.position.x, landing.x, carry)
      item.position.z = MathUtils.lerp(item.position.z, landing.z, carry)
      item.position.y = MathUtils.lerp(item.position.y, landing.y + fit.packLift, lift)
      item.position.y = MathUtils.lerp(item.position.y, landing.y - (packingCard ? pocketHeight : height) * half, insert)
      if (packingCard) item.rotation.set(lift * Math.PI * half, zero, lift * Math.PI * half)
      else item.rotation.set(zero, bag.rotation.y * lift, Math.PI * half * lift, 'YXZ')
      hand.fromArray(packingCard ? fit.packCardGrip : fit.packBookGrip).add(item.position)
      const grasp = reach * (one - release)
      resident.reachFor(hand, yaw, grasp, { seated: true, bend: true })
      resident.lookToward(hand.copy(item.position).lerp(landing, insert), glance * (one - release))
    },
  }
}

export function buildWasherLoad(root: Object3D, washer: Object3D, drum: Vector3) {
  const props = new Group()
  props.name = '洗衣篮与待洗衣物'
  const basket = new Group()
  const [w, h, d] = fit.basket
  const wall = fit.basketWall
  addBox(basket, material.crossbodyFlap, [w, wall, d], [zero, wall * half, zero], false)
  for (const edge of [-one, one]) {
    addBox(basket, material.crossbody, [wall, h, d], [edge * (w - wall) * half, h * half, zero], false)
    addBox(basket, material.crossbody, [w - wall / half, h, wall], [zero, h * half, edge * (d - wall) * half], false)
  }
  const local = washer.worldToLocal(drum.clone())
  const [x, y, z] = fit.basketOffset
  const basketPosition = washer.localToWorld(new Vector3(local.x + x, y, local.z + z))
  basket.position.copy(basketPosition)
  const [standWidth, standHeight, standDepth] = fit.basketStand
  const stand = addBox(props, palette.chair, [standWidth, standHeight, standDepth], [zero, zero, zero], false)
  stand.position.copy(basketPosition).addScaledVector(heightAxis, -standHeight * half)
  const bundle = new Mesh(shirtGeometry(fit.bundle), material.clothesBundle)
  bundle.name = '有领口和袖口的待洗 T 恤'
  const inBasket = basketPosition.clone().addScaledVector(heightAxis, h * half)
  const detergent = new Group()
  detergent.name = '蓝月亮洗衣液瓶'
  const bottle = fit.detergentBottle
  detergent.add(new Mesh(new LatheGeometry(bottle.profile.map(([radius, y]) => new Vector2(radius, y)), segments)
    .scale(one, one, bottle.depthRatio), material.detergentBottle))
  const [capRadius, capHeight, capY] = bottle.cap
  const cap = new Mesh(new CylinderGeometry(capRadius, capRadius, capHeight, segments), palette.dailyItems.paper)
  cap.position.y = capY
  detergent.add(cap)
  const [labelWidth, labelHeight, labelZ] = bottle.label
  const canvas = document.createElement('canvas')
  const [labelX, labelY] = bottle.labelPixels
  canvas.width = labelX
  canvas.height = labelY
  const labelInk = palette.resident.detergentLabel
  const labelContext = canvas.getContext('2d')
  if (labelContext) {
    labelContext.fillStyle = labelInk.background
    labelContext.fillRect(zero, zero, labelX, labelY)
    labelContext.textAlign = 'center'
    labelContext.fillStyle = labelInk.name
    labelContext.font = `bold ${Math.floor(labelX * half * half)}px "Microsoft YaHei", sans-serif`
    labelContext.fillText(bottle.title, labelX * half, labelY * half)
    labelContext.fillStyle = labelInk.subtitle
    labelContext.font = `${Math.floor(labelX * half * half * half)}px "Microsoft YaHei", sans-serif`
    labelContext.fillText(bottle.subtitle, labelX * half, labelY * (half + half * half))
    const map = new CanvasTexture(canvas)
    map.colorSpace = SRGBColorSpace
    const label = new Mesh(new PlaneGeometry(labelWidth, labelHeight), new MeshBasicMaterial({ map, toneMapped: false }))
    label.position.z = labelZ
    detergent.add(label)
  }
  const grip = new Vector3()
  const [restX, restY, restZ] = fit.detergentOffset
  const detergentRest = washer.localToWorld(new Vector3(local.x + restX, room.amenities.laundry.washer.height + restY, local.z + restZ))
  const atOpening = ([dx, dy, dz]: number[]) => washer.localToWorld(new Vector3(local.x + dx, local.y + dy, local.z + dz))
  const detergentMouth = atOpening(fit.detergentPour)
  const standYaw = yawOf(washer.localToWorld(new Vector3(zero, zero, one)).sub(washer.getWorldPosition(new Vector3())))
  const bottleIdle = new Quaternion().setFromAxisAngle(heightAxis, standYaw)
  const bottleTilted = bottleIdle.clone().multiply(new Quaternion().setFromAxisAngle(new Vector3(one, zero, zero), -bottle.tilt))
  const lip = new Vector3(zero, capY, zero)
  const pouredPosition = detergentMouth.clone().sub(lip.applyQuaternion(bottleTilted))
  const streamPath = new QuadraticBezierCurve3(detergentMouth, atOpening(bottle.streamControl), atOpening(bottle.streamEnd))
  const flow = new Mesh(new TubeGeometry(streamPath, segments, bottle.streamRadius, roundSegments), material.detergentLiquid)
  flow.name = '从瓶口向下流入滚筒的洗衣液'
  props.add(basket, bundle, detergent, flow)
  props.visible = false
  root.add(props)
  return {
    reset() { props.visible = false },
    update(stage: number, progress: number, time: number) {
      props.visible = true
      detergent.position.copy(detergentRest)
      detergent.quaternion.copy(bottleIdle)
      flow.visible = false
      if (stage === washerStages.pour && progress < fit.washerCloseAt) {
        const fraction = progress / fit.washerCloseAt
        const [liftStart, liftEnd] = bottle.liftAt
        const lift = easeBetween(fraction, liftStart, liftEnd) * (one - easeBetween(fraction, bottle.pourEnd, bottle.settleAt))
        const tilt = easeBetween(fraction, liftStart, bottle.pourStart) * (one - easeBetween(fraction, bottle.pourEnd, bottle.settleAt))
        detergent.position.lerp(pouredPosition, lift)
        detergent.quaternion.slerp(bottleTilted, tilt)
        flow.visible = fraction >= bottle.pourStart && fraction <= bottle.pourEnd
        cap.visible = fraction < liftStart || fraction >= bottle.settleAt
      } else {
        cap.visible = true
      }
      bundle.position.copy(inBasket)
      bundle.rotation.set(-Math.PI * half, standYaw, zero, 'YXZ')
      bundle.scale.setScalar(one)
      const loading = stage === washerStages.load
      const unloading = stage === washerStages.unload
      if (loading || unloading) {
        const phase = easeBetween(progress, unloading ? fit.washerUnloadAt : zero, one)
        const inDrum = loading ? phase : one - phase
        bundle.position.lerp(drum, inDrum)
        bundle.position.y += Math.sin(Math.PI * phase) * h
        bundle.rotation.x = -Math.PI * half * (one - inDrum)
        bundle.scale.setScalar(MathUtils.lerp(one, fit.shirtDrumScale, inDrum))
        bundle.scale.z *= MathUtils.lerp(one, fit.drumBundleDepthScale, inDrum)
      } else if (stage >= washerStages.pour && stage < washerStages.unload) {
        bundle.position.copy(drum)
        bundle.rotation.x = zero
        bundle.scale.setScalar(fit.shirtDrumScale)
        bundle.scale.z = fit.drumBundleDepthScale
        if (stage === washerStages.wash) bundle.rotation.z = time * Math.PI
      }
      detergent.localToWorld(grip.fromArray(bottle.grip))
      return { clothes: bundle.position, detergent: grip }
    },
  }
}

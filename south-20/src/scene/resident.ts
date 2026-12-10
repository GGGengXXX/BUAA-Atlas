import { BufferAttribute, BufferGeometry, CatmullRomCurve3, CircleGeometry, CylinderGeometry, Group, LatheGeometry, MathUtils, Matrix4, Mesh, PlaneGeometry, Quaternion, SphereGeometry, TorusGeometry, TubeGeometry,
  Vector2, Vector3, type Material, type Object3D } from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { MarchingCubes } from 'three/addons/objects/MarchingCubes.js'
import { addBox } from '../build/box'
import building from '../data/building.json'
import room from '../data/room.json'
import { palette } from '../materials/palette'
import { phoneScreenMaterial, updatePhoneScreen } from './phone-screen'

const fit = building.walkthrough.resident
const materials = palette.resident
const { zero, one, half } = room.constants
const writing = fit.chores.studyWriting
const visitGrip = fit.chores.routines.dormVisit.grip
const down = new Vector3(zero, -one, zero)
const up = new Vector3(zero, one, zero)
const forward = new Vector3(zero, zero, one)
const across = new Vector3(one, zero, zero)
const sides = [-one, one]
const sphere = new SphereGeometry(one, fit.segments, fit.segments)

function mesh(parent: Group, material: Material, geometry: BufferGeometry) {
  const part = new Mesh(geometry, material)
  part.castShadow = true
  parent.add(part)
  return part
}

function ellipsoid(parent: Group, material: Material, radii: number[], x: number, y: number, z: number) {
  const [width, height, depth] = radii
  const part = mesh(parent, material, sphere)
  part.scale.set(width, height, depth)
  part.position.set(x, y, z)
  return part
}

function profile(points: number[][], depthRatio: number) {
  return new LatheGeometry(points.map(([radius, y]) => new Vector2(radius, y)), fit.segments)
    .scale(one, one, depthRatio)
}

let writingHandGeometry: BufferGeometry | undefined

function buildWritingHandGeometry(skin: Material) {
  const { surface, palm, digits } = writing
  const { center, halfExtent, resolution, maxTriangles, fingerSamples, blend, knuckleRise, knuckleFalloff } = surface
  const origin = new Vector3().fromArray(center)
  const volumes = palm.map(({ center: [x, y, z], radii: [rx, ry, rz] }) =>
    ({ x, y, z, rx, ry, rz, edge: Math.min(rx, ry, rz) }))
  const fingers = digits.map(({ joints, radius, tipRadius }) => {
    const points = new CatmullRomCurve3(joints.map(joint => new Vector3().fromArray(joint))).getPoints(fingerSamples)
    const widths = points.map((_, index) => {
      const progress = index / fingerSamples
      const joint = progress * (joints.length - one)
      const nearest = Math.round(joint)
      const knuckle = nearest > zero && nearest < joints.length - one
        ? Math.max(zero, one - Math.abs(joint - nearest) / knuckleFalloff)
        : zero
      return MathUtils.lerp(radius, tipRadius, progress) + knuckle * knuckleRise
    })
    return points.slice(one).map((end, index) => {
      const start = points[index]
      const direction = end.clone().sub(start)
      return {
        start,
        direction,
        inverseLengthSquared: one / direction.lengthSq(),
        startRadius: widths[index],
        radiusStep: widths[index + one] - widths[index],
      }
    })
  })
  const merge = (left: number, right: number) => {
    const overlap = Math.max(zero, blend - Math.abs(left - right))
    return Math.min(left, right) - overlap * overlap * half * half / blend
  }
  const surfaceMesh = new MarchingCubes(resolution, skin, false, false, maxTriangles)
  surfaceMesh.isolation = zero
  const step = halfExtent * surfaceMesh.delta
  for (let z = zero; z < resolution; z += one) {
    const pz = origin.z - halfExtent + z * step
    for (let y = zero; y < resolution; y += one) {
      const py = origin.y - halfExtent + y * step
      for (let x = zero; x < resolution; x += one) {
        const px = origin.x - halfExtent + x * step
        let palmDistance = Infinity
        for (const volume of volumes) {
          const dx = (px - volume.x) / volume.rx
          const dy = (py - volume.y) / volume.ry
          const dz = (pz - volume.z) / volume.rz
          palmDistance = merge(palmDistance, (Math.sqrt(dx * dx + dy * dy + dz * dz) - one) * volume.edge)
        }
        let fingerDistance = Infinity
        for (const finger of fingers) {
          for (const segment of finger) {
            const { start, direction, inverseLengthSquared, startRadius, radiusStep } = segment
            const dx = px - start.x
            const dy = py - start.y
            const dz = pz - start.z
            const along = MathUtils.clamp((dx * direction.x + dy * direction.y + dz * direction.z) * inverseLengthSquared, zero, one)
            const rx = dx - along * direction.x
            const ry = dy - along * direction.y
            const rz = dz - along * direction.z
            fingerDistance = Math.min(fingerDistance, Math.sqrt(rx * rx + ry * ry + rz * rz) - startRadius - radiusStep * along)
          }
        }
        surfaceMesh.setCell(x, y, z, -merge(palmDistance, fingerDistance))
      }
    }
  }
  surfaceMesh.update()
  const componentsPerVertex = surfaceMesh.geometry.attributes.position.itemSize
  const vertexComponents = surfaceMesh.count * componentsPerVertex
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(surfaceMesh.positionArray.slice(zero, vertexComponents), componentsPerVertex))
  geometry.setAttribute('normal', new BufferAttribute(surfaceMesh.normalArray.slice(zero, vertexComponents), componentsPerVertex))
  geometry.scale(halfExtent, halfExtent, halfExtent)
  geometry.translate(origin.x, origin.y, origin.z)
  surfaceMesh.geometry.dispose()
  return geometry
}

function roundedPart(size: number[], radius: number) {
  const [width, height, depth] = size
  return new RoundedBoxGeometry(width, height, depth, fit.roundSegments, radius)
}

const { clothes, seasonalClothes, head, arms, legs, bag, characters, glasses } = fit
type Character = keyof typeof characters
type Style = (typeof materials.styles)[Character]
const { chores } = fit
const faceFit = head.expressions
export type FaceExpression = keyof typeof faceFit.poses
const expressionFields = ['corner', 'gap', 'width', 'eye', 'brow', 'pinch'] as const
const openingMonth = Number(new Intl.DateTimeFormat('en-US', {
  month: 'numeric',
  timeZone: seasonalClothes.timeZone,
}).format(new Date()))
const winter = seasonalClothes.winterMonths.includes(openingMonth)
const mild = seasonalClothes.jacketMonths.includes(openingMonth)

const restingForearm = new Vector3(zero, -Math.cos(arms.restElbow), Math.sin(arms.restElbow))
const headGeometry = profile(head.profile, head.depthRatio)
const upperArmGeometry = profile(arms.upperProfile, arms.depthRatio)
const thighGeometry = profile(legs.thighProfile, legs.depthRatio)
const shinGeometry = profile(legs.shinProfile, legs.depthRatio)

function faceSurface(x: number, y: number) {
  const index = head.profile.findIndex(([, height]) => height >= y)
  const [upper, high] = head.profile[index]
  const [lower, low] = head.profile[index - one]
  const radius = MathUtils.lerp(lower, upper, (y - low) / (high - low))
  return Math.sqrt(Math.max(zero, radius * radius - x * x)) * head.depthRatio
}

function buildMouth(parent: Group) {
  const group = new Group()
  group.name = '嘴唇与嘴角'
  parent.add(group)
  return [materials.lips, materials.mouthInterior, materials.lips].map((material) => {
    const part = new Mesh(new PlaneGeometry(one, one, faceFit.mouthSegments, one), material)
    group.add(part)
    return part.geometry
  })
}

function buildZipper(torsoProfile: number[][], torsoDepthRatio: number) {
  const { zipperRadius, zipperSides } = seasonalClothes
  const path = new CatmullRomCurve3(torsoProfile.slice(one, -one)
    .map(([radius, y]) => new Vector3(zero, y, radius * torsoDepthRatio + zipperRadius * half)))
  return new TubeGeometry(path, fit.segments * sides.length, zipperRadius, zipperSides)
}

function buildHead(parent: Group, character: Character, style: Style) {
  const look = characters[character]
  const pivot = new Group()
  const [x, y, z] = head.pivot
  pivot.name = '头颈转轴'
  pivot.position.set(x, head.anchorY + y, z)
  parent.add(pivot)
  const group = new Group()
  group.position.set(-x, -y, -z)
  group.scale.fromArray(look.faceScale)
  pivot.add(group)
  mesh(group, style.skin, headGeometry)
  const hair = new Group()
  hair.name = look.hairName
  group.add(hair)
  for (const { size, center: [x, y, z], tilt } of look.hair) {
    ellipsoid(hair, style.hair, size, x, y, z).rotation.z = tilt
  }
  ellipsoid(group, style.skin, head.nose, zero, head.noseY, head.noseZ)
  const mouth = buildMouth(group)
  const pupils = []
  const eyes = []
  const brows = []
  for (const side of sides) {
    ellipsoid(group, style.skin, head.ear, side * head.earX, head.earY, zero)
    const eye = new Group()
    eye.name = '眼睛'
    eye.position.set(side * head.eyeX, zero, head.eyeZ)
    group.add(eye)
    eyes.push(eye)
    ellipsoid(eye, materials.sclera, head.eye, zero, zero, zero)
    pupils.push(ellipsoid(eye, materials.hair, head.pupil, zero, zero, head.pupilZ - head.eyeZ))
    const brow = ellipsoid(group, style.hair, head.brow, side * head.eyeX, head.browY, head.eyeZ)
    brow.name = '眉毛'
    brows.push(brow)
  }
  const eyewear = character === 'study' ? addGlasses(group) : undefined
  return { pivot, pupils, eyes, brows, mouth, eyewear }
}

function addGlasses(parent: Group) {
  const group = new Group()
  group.name = '圆框眼镜'
  parent.add(group)
  const ring = new TorusGeometry(glasses.lensRadius, glasses.frameStock, bag.strapSides, fit.segments)
  const lens = new CircleGeometry(glasses.lensRadius, fit.segments)
  const [width, height, depth] = glasses.bridge
  addBox(group, materials.glasses, [width, height, depth], [zero, glasses.bridgeY, glasses.lensZ], false)
  for (const side of sides) {
    for (const [shape, material] of [[ring, materials.glasses], [lens, materials.lenses]] as const) {
      const part = mesh(group, material, shape)
      part.castShadow = false
      part.scale.y = glasses.lensHeightRatio
      part.position.set(side * glasses.lensX, glasses.lensY, glasses.lensZ)
    }
    const path = new CatmullRomCurve3(glasses.temple.map(([x, y, z]) => new Vector3(side * x, y, z)))
    mesh(group, materials.glasses, new TubeGeometry(path, fit.segments, glasses.frameStock, bag.strapSides))
  }
  return group
}

function buildBackpack(torso: Group, bagClearance: number, strapDepthScale: number) {
  const parent = new Group()
  parent.name = '双肩背包'
  torso.add(parent)
  const [,, depth] = bag.body
  const packZ = bag.z - bagClearance
  const pack = mesh(parent, materials.backpack, roundedPart(bag.body, bag.radius))
  pack.position.set(zero, bag.y, packZ)
  const pocket = mesh(parent, materials.bagTrim, roundedPart(bag.pocket, bag.radius))
  pocket.position.set(zero, bag.pocketY, packZ - depth * half)
  const [width, height, thickness] = bag.patch
  addBox(parent, materials.bagPatch, [width, height, thickness],
    [zero, bag.patchY, packZ - (depth + thickness) * half], false)
  for (const side of sides) {
    const path = new CatmullRomCurve3(bag.strapPath.map(([x, y, z]) => new Vector3(side * x, y, z * strapDepthScale)))
    mesh(parent, materials.bagTrim, new TubeGeometry(path, fit.segments, bag.strapRadius, bag.strapSides))
  }
  return parent
}

function buildShoe(character: Character, style: Style) {
  const shoe = characters[character].shoes
  const group = new Group()
  group.name = shoe.name
  const clearance = fit.hipY - legs.thighLength - legs.shinLength
  const soleHeight = shoe.sole[one]
  const sole = mesh(group, style.sole, roundedPart(shoe.sole, shoe.radius))
  sole.position.set(zero, soleHeight * half - clearance, shoe.forward)
  const upper = mesh(group, style.shoe, roundedPart(shoe.upper, shoe.radius))
  upper.position.set(zero, soleHeight + shoe.upper[one] * half - clearance, shoe.forward)
  for (const { size, center: [x, y, z] } of shoe.details) {
    const trim = mesh(group, style.shoeDetail, roundedPart(size, shoe.radius))
    trim.position.set(x, soleHeight + y - clearance, shoe.forward + z)
  }
  return group
}

export class Resident {
  readonly group = new Group()
  readonly outerwearMaterial: Material
  private readonly rig = new Group()
  private readonly torso = new Group()
  private readonly head: Group
  private readonly eyewear?: Group
  private readonly pupils: Mesh[]
  private readonly eyes: Group[]
  private readonly brows: Mesh[]
  private readonly lips: PlaneGeometry[]
  private readonly blinkOffset: number
  private readonly facePose = { ...faceFit.poses.neutral }
  private readonly limbs: { arm: Group; elbow: Group; hand: Group; thigh: Group; knee: Group; foot: Group; thumb: Mesh; fingers: Group[] }[] = []
  private readonly footwear: { shoe: Group; sock?: Mesh }[] = []
  private readonly card = new Group()
  private readonly phone = new Group()
  private readonly phoneGrips: { wrist: Vector3; thumbTipMesh: Mesh; thumbJoint: Vector3; thumbTip: Vector3 }[] = []
  private readonly writingGrip = new Group()
  private readonly writingBasis = new Matrix4()
  private readonly writingAcross = new Vector3()
  private readonly writingAlong = new Vector3()
  private readonly writingDepth = new Vector3()
  private readonly notebookGrip = new Group()
  private readonly gripWorldRotation = new Quaternion()
  private readonly reach = new Vector3()
  private readonly handTarget = new Vector3()
  private readonly bend = new Vector3()
  private readonly elbowDirection = new Vector3()
  private readonly wristDirection = new Vector3()
  private readonly gripDirection = new Vector3()
  private readonly gazeDirection = new Vector3()
  private readonly inverseShoulder = new Quaternion()
  private backpack?: Group
  private readonly coatParts: Group[] = []
  private readonly layersUnderCoat: Group[] = []
  private showerShirt?: Mesh
  private everydayShirt?: Material

  constructor(character: Character) {
    this.group.name = characters[character].name
    this.group.add(this.rig)
    this.rig.add(this.torso)
    const style = materials.styles[character]
    const sweater = winter && character === 'study'
    const removableLayers = character === 'laundry' || character === 'study'
    const vest = winter && character === 'laundry'
    const coat = winter && !sweater ? seasonalClothes.puffer : winter || mild ? seasonalClothes.jacket : undefined
    const sleeves = vest ? seasonalClothes.jacket : coat
    const torsoProfile = coat?.body ?? clothes.shirtProfile
    const torsoDepthRatio = coat?.depthRatio ?? clothes.shirtDepthRatio
    const collarY = torsoProfile.at(-one)![one]
    const color = winter ? style.winter : mild ? style.jacket : style.shirt
    this.outerwearMaterial = color
    const sleeveColor = vest ? style.trim : color
    const collar = sweater ? characters.study.collar : coat?.collar ?? clothes.collar
    const sleeveGeometry = profile(sleeves?.upperSleeve ?? arms.sleeveProfile, arms.depthRatio)
    const forearmGeometry = profile(sleeves?.lowerSleeve ?? arms.foreProfile, arms.depthRatio)
    ellipsoid(this.rig, style.pants, clothes.hips, zero, clothes.hipsY, zero)
    const torsoClothing = removableLayers ? this.removableCoatPart(this.torso) : this.torso
    mesh(torsoClothing, color, profile(torsoProfile, torsoDepthRatio))
    ellipsoid(torsoClothing, style.trim, collar, zero, collarY, zero)
    ellipsoid(this.torso, style.skin, clothes.neck, zero, collarY + clothes.neck[one] * half, zero)
    if (coat && !sweater) mesh(torsoClothing, materials.coatTrim, buildZipper(torsoProfile, torsoDepthRatio))
    if (removableLayers) {
      const inner = this.removableCoatPart(this.torso, true)
      const innerColor = character === 'study' ? materials.showerCleanShirt : style.trim
      const shirt = mesh(inner, innerColor, profile(clothes.shirtProfile, clothes.shirtDepthRatio))
      if (character === 'laundry') {
        this.showerShirt = shirt
        this.everydayShirt = innerColor
      }
      ellipsoid(inner, innerColor, clothes.collar, zero, clothes.shirtProfile.at(-one)![one], zero)
    }
    const face = buildHead(this.torso, character, style)
    this.head = face.pivot
    this.eyewear = face.eyewear
    this.pupils = face.pupils
    this.eyes = face.eyes
    this.brows = face.brows
    this.lips = face.mouth
    this.blinkOffset = faceFit.blinkOffsets[character]
    this.updateFace('neutral', zero, zero)
    if (character === 'traveler') this.backpack = buildBackpack(this.torso, coat?.bagClearance ?? zero, coat?.strapDepthScale ?? one)
    const shoe = buildShoe(character, style)

    for (const side of sides) {
      const arm = new Group()
      arm.position.set(side * fit.shoulderX, fit.shoulderY, zero)
      const removableSleeves = removableLayers && (mild || character === 'study')
      mesh(removableSleeves ? this.removableCoatPart(arm) : arm, sleeveColor, sleeveGeometry)
      if (removableSleeves) {
        const inner = this.removableCoatPart(arm, true)
        const innerColor = character === 'study' ? materials.showerCleanShirt : style.trim
        mesh(inner, innerColor, profile(arms.sleeveProfile, arms.depthRatio))
        if (sleeves) mesh(inner, style.skin, upperArmGeometry)
      }
      if (!sleeves) mesh(arm, style.skin, upperArmGeometry)
      this.torso.add(arm)

      const elbow = new Group()
      elbow.position.y = -arms.upperLength
      mesh(removableSleeves ? this.removableCoatPart(elbow) : elbow, sleeves ? sleeveColor : style.skin, forearmGeometry)
      if (removableSleeves) {
        mesh(this.removableCoatPart(elbow, true), style.skin, profile(arms.foreProfile, arms.depthRatio))
      }
      const hand = new Group()
      elbow.add(hand)
      ellipsoid(hand, style.skin, [arms.hand[0], Math.abs(arms.fingerBaseY) * half, arms.hand[2]],
        zero, -arms.foreLength + arms.fingerBaseY * half, zero)
      const thumb = ellipsoid(hand, style.skin, arms.thumb, -side * arms.hand[zero],
        -arms.foreLength + arms.thumbY, arms.thumbZ)
      thumb.rotation.z = -side * arms.fingerGripCurl
      const fingers = arms.fingerLengths.map((length, index) => {
        const finger = new Group()
        finger.position.set(side * (index - (arms.fingerLengths.length - one) * half) * arms.fingerSpacing,
          -arms.foreLength + arms.fingerBaseY, zero)
        const joint = length * arms.fingerJoint
        const tip = length - joint
        const radius = arms.fingerRadius
        ellipsoid(finger, style.skin, [radius, joint * half + radius * half, radius],
          zero, -joint * half, zero)
        const end = new Group()
        end.position.y = -joint
        end.rotation.x = -arms.fingerRestCurl
        finger.add(end)
        ellipsoid(end, style.skin, [radius * arms.fingerTaper, tip * half + radius * half, radius * arms.fingerTaper],
          zero, -tip * half, zero)
        hand.add(finger)
        return finger
      })
      arm.add(elbow)

      const thigh = new Group()
      thigh.position.set(side * fit.hipX, fit.hipY, zero)
      mesh(thigh, style.pants, thighGeometry)
      this.rig.add(thigh)

      const knee = new Group()
      knee.position.y = -legs.thighLength
      mesh(knee, style.pants, shinGeometry)
      thigh.add(knee)

      const foot = new Group()
      foot.position.y = -legs.shinLength
      knee.add(foot)
      const wornShoe = shoe.clone()
      foot.add(wornShoe)
      let sock: Mesh | undefined
      if (character === 'study') {
        const { sockSize, sockRadius } = chores.routines.sleepFootwear
        const clearance = fit.hipY - legs.thighLength - legs.shinLength
        sock = mesh(foot, style.sole, roundedPart(sockSize, sockRadius))
        sock.name = '袜子'
        sock.position.set(zero, sockSize[one] * half - clearance, characters.study.shoes.forward)
        sock.visible = false
      }
      this.footwear.push({ shoe: wornShoe, sock })
      this.limbs.push({ arm, elbow, hand, thigh, knee, foot, thumb, fingers })
    }

    const [cardWidth, cardHeight, cardDepth] = fit.card
    this.card.position.set(zero, -arms.foreLength + arms.cardGripY, arms.cardGripZ)
    addBox(this.card, materials.card, [cardWidth, cardHeight, cardDepth], [zero, zero, zero], false)
    addBox(this.card, materials.cardStripe, [cardWidth, fit.cardStripe, cardDepth],
      [zero, cardHeight * half - fit.cardInset, cardDepth], false)
    this.card.visible = false
    this.limbs[zero].elbow.add(this.card)
    const { size, rim, hold, tilt } = chores.phone
    const [width, height, depth] = size
    const caseMesh = new Mesh(roundedPart(size, rim), materials.bagTrim)
    this.phone.add(caseMesh)
    const screen = new Mesh(new PlaneGeometry(width - rim / half, depth - rim / half), phoneScreenMaterial())
    screen.name = '推塔对战画面'
    screen.rotation.x = -Math.PI * half
    screen.position.y = height * half + rim * half
    this.phone.add(screen)
    this.phone.position.set(hold[0], hold[1], hold[2])
    this.phone.rotation.x = tilt
    this.phone.visible = false
    this.phone.name = '双手握持的手机'
    this.torso.add(this.phone)
    const { grip } = chores.phone
    for (const side of sides) {
      const point = ([x, y, z]: number[]) => new Vector3(side * (width * half + x), y, z)
      const wrist = point(grip.wrist)
      const palm = point(grip.palm)
      this.shapeGrip(mesh(this.phone, style.skin, sphere), wrist, palm, grip.palmRadius, grip.palmDepthRatio)
      for (const [index, z] of grip.fingerOffsets.entries()) {
        const [startX, startY] = grip.fingerStart
        const [endX, endY] = grip.fingerEnd
        const tipX = MathUtils.lerp(startX, endX, grip.fingerSpans[index])
        const path = new CatmullRomCurve3([
          point([startX, startY, z - grip.fingerCurl]),
          point([startX, startY, z]),
          point([tipX * half, endY - grip.fingerRadius, z + grip.fingerRadius]),
          point([tipX, endY, z + grip.fingerRadius]),
        ])
        const radius = grip.fingerRadius * grip.fingerSpans[index]
        mesh(this.phone, style.skin, new TubeGeometry(path, bag.strapSides, radius, bag.strapSides))
        const tip = path.getPoint(one)
        ellipsoid(this.phone, style.skin, [radius, radius, radius], tip.x, tip.y, tip.z)
      }
      const thumbBase = point(grip.thumbBase)
      const thumbJoint = point(grip.thumbJoint)
      const thumbTip = point(grip.thumbTip)
      this.shapeGrip(mesh(this.phone, style.skin, sphere), thumbBase, thumbJoint, grip.thumbRadius)
      const thumbTipMesh = mesh(this.phone, style.skin, sphere)
      this.shapeGrip(thumbTipMesh, thumbJoint, thumbTip, grip.thumbRadius * arms.fingerTaper)
      this.phoneGrips.push({ wrist, thumbTipMesh, thumbJoint, thumbTip })
    }
    // The character faces +Z, so the arm at local -X is the right arm.
    this.limbs[zero].elbow.add(this.writingGrip)
    this.writingGrip.name = '右手三指握笔'
    this.writingGrip.visible = false
    this.buildWritingGrip(style.skin)
    if (character === 'traveler' || character === 'partner') {
      this.limbs[zero].elbow.add(this.notebookGrip)
      this.notebookGrip.name = '右手托住笔记本'
      this.notebookGrip.visible = false
      this.buildGripHand(this.notebookGrip, style.skin, visitGrip)
    }
  }

  private buildGripHand(grip: Group, skin: Material, layout: {
    wrist: number[]
    palm: { end: number[]; radius: number; depthRatio: number }
    web?: { from: number[]; to: number[]; radius: number }
    digits: { name: string; joints: number[][]; radii: number[] }[]
  }) {
    const part = (name: string, from: number[], to: number[], radius: number, depthRatio = one) => {
      const segment = mesh(grip, skin, sphere)
      segment.name = name
      this.shapeGrip(segment, new Vector3().fromArray(from), new Vector3().fromArray(to), radius, depthRatio)
    }
    const { palm, web } = layout
    part('右手手掌', layout.wrist, palm.end, palm.radius, palm.depthRatio)
    if (web) part('虎口', web.from, web.to, web.radius)
    for (const { name, joints, radii } of layout.digits) {
      for (const [index, radius] of radii.entries()) {
        part(index === radii.length - one ? `${name}指腹` : `${name}指节`, joints[index], joints[index + one], radius)
      }
    }
  }

  private buildWritingGrip(skin: Material) {
    const grip = this.writingGrip
    writingHandGeometry ??= buildWritingHandGeometry(skin)
    mesh(grip, skin, writingHandGeometry).name = '右手'
    for (const { name, joints, tipRadius, nail } of writing.digits) {
      if (!nail) continue
      const end = new Vector3().fromArray(joints[joints.length - one])
      const joint = new Vector3().fromArray(joints[joints.length - one - one])
      const along = end.clone().sub(joint).normalize()
      const surface = new Vector3().fromArray(nail.surface)
      const across = new Vector3().crossVectors(along, surface).normalize()
      surface.crossVectors(across, along)
      const position = joint.lerp(end, nail.position).addScaledVector(surface, tipRadius)
      const plate = ellipsoid(grip, materials.fingernail, nail.radii, position.x, position.y, position.z)
      plate.quaternion.setFromRotationMatrix(new Matrix4().makeBasis(across, along, surface))
      plate.name = `${name}指甲`
    }
    const { pencil } = writing
    const barrel = pencil.length - pencil.tipLength
    const wood = pencil.tipLength - pencil.leadLength
    const tip = -pencil.gripFromTip
    const shaft = mesh(grip, palette.dailyItems.pencil,
      new CylinderGeometry(pencil.radius, pencil.radius, barrel, pencil.sides))
    shaft.name = '右手铅笔'
    shaft.position.y = tip + pencil.tipLength + barrel * half
    const taper = mesh(grip, palette.dailyItems.paper,
      new CylinderGeometry(pencil.radius, pencil.leadRadius, wood, pencil.sides))
    taper.position.y = tip + pencil.leadLength + wood * half
    const lead = mesh(grip, materials.bagTrim, new CylinderGeometry(pencil.leadRadius, zero, pencil.leadLength, pencil.sides))
    lead.name = '铅笔尖'
    lead.position.y = tip + pencil.leadLength * half
  }

  private removableCoatPart(parent: Group, underneath = false) {
    const layer = new Group()
    layer.name = underneath ? '外套里面的衣服' : '可取下的外套'
    layer.visible = !underneath
    parent.add(layer)
    const parts = underneath ? this.layersUnderCoat : this.coatParts
    parts.push(layer)
    return layer
  }

  wearCoat(coatOn: boolean) {
    for (const part of this.coatParts) part.visible = coatOn
    for (const part of this.layersUnderCoat) part.visible = !coatOn
  }

  wearBackpack(worn: boolean) {
    if (this.backpack) this.backpack.visible = worn
  }

  setShowerClothing(state: 'everyday' | 'private' | 'clean') {
    if (!this.showerShirt || !this.everydayShirt) return
    this.showerShirt.material = state === 'private' ? materials.showerPrivacyLayer
      : state === 'clean' ? materials.showerCleanShirt : this.everydayShirt
  }

  holdProp(target: Vector3, amount: number, hand: 'right' | 'left' = 'right') {
    this.aimHand(hand === 'right' ? zero : one, target, arms.foreLength - arms.fingerBaseY * half, amount)
  }

  setGlassesWorn(worn: boolean) {
    if (this.eyewear) this.eyewear.visible = worn
  }

  createGlassesProp() {
    return this.eyewear?.clone()
  }

  removeGlasses(yaw: number, progress: number, tabletop: Vector3, prop: Group) {
    if (!this.eyewear) return
    const { liftAt, placeAt, lean } = chores.routines.sleepGlasses
    const lowering = MathUtils.smoothstep(progress, liftAt, placeAt)
    const reach = MathUtils.smoothstep(progress, zero, liftAt) * (one - MathUtils.smoothstep(progress, placeAt, one))
    this.poseWalk(yaw, zero, false)
    this.work(zero, true)
    this.lean(lean * lowering)
    this.setGlassesWorn(progress < liftAt)
    prop.visible = progress >= liftAt
    this.eyewear.getWorldScale(prop.scale)
    this.handTarget.copy(tabletop).y += (glasses.lensZ + glasses.frameStock) * prop.scale.z
    prop.position.lerpVectors(this.eyewear.getWorldPosition(prop.position), this.handTarget, lowering)
    this.eyewear.getWorldQuaternion(prop.quaternion)
    this.inverseShoulder.setFromAxisAngle(across, Math.PI * half)
    prop.quaternion.slerp(this.gripWorldRotation.setFromAxisAngle(up, yaw).multiply(this.inverseShoulder), lowering)
    prop.localToWorld(this.handTarget.set(-glasses.lensX, glasses.lensY, glasses.lensZ))
    this.aimHand(zero, this.handTarget, arms.foreLength - arms.fingerBaseY * half, reach)
  }

  holdNotebook(book: Object3D, opposite: boolean, amount: number) {
    if (amount === zero || !this.notebookGrip.parent) return
    const grip = this.notebookGrip
    const { elbow, hand } = this.limbs[zero]
    const side = opposite ? -one : one
    const depth = fit.chores.routines.dormVisit.notebook.at(-one)!
    book.localToWorld(grip.position.set(zero, zero, side * depth * half))
    book.getWorldQuaternion(grip.quaternion)
    if (opposite) grip.quaternion.multiply(this.gripWorldRotation.setFromAxisAngle(up, Math.PI))
    this.handTarget.fromArray(visitGrip.wrist).z += visitGrip.approachClearance * (one - amount)
    this.handTarget.applyQuaternion(grip.quaternion).add(grip.position)
    this.aimHand(zero, this.handTarget, arms.foreLength, one)
    // Keep the fingers outside the book edge along the whole approach.
    grip.quaternion.premultiply(elbow.getWorldQuaternion(this.inverseShoulder).invert())
    this.handTarget.fromArray(visitGrip.wrist).applyQuaternion(grip.quaternion)
    grip.position.copy(down).multiplyScalar(arms.foreLength).sub(this.handTarget)
    hand.visible = false
    grip.visible = true
  }

  poseWalk(yaw: number, time: number, moving: boolean) {
    this.group.rotation.y = yaw
    this.card.visible = false
    this.phone.visible = false
    this.writingGrip.visible = false
    this.notebookGrip.visible = false
    this.lean(zero)
    this.rig.rotation.x = zero
    const stride = moving ? Math.sin(time * fit.strideHz * Math.PI / half) : zero
    this.torso.rotation.y = stride * fit.shoulderTurn
    this.torso.rotation.z = zero
    this.head.rotation.set(zero, -this.torso.rotation.y, zero)
    this.setGaze(zero, zero)
    let stanceHeight = zero
    for (const [index, { arm, elbow, hand, thigh, knee, foot, thumb, fingers }] of this.limbs.entries()) {
      hand.visible = true
      const swing = stride * sides[index]
      const hipAngle = swing * fit.strideRadians
      const kneeAngle = Math.max(zero, swing) * fit.kneeBend
      arm.rotation.set(-hipAngle * fit.armSwing, zero, zero)
      elbow.rotation.set(-arms.restElbow - Math.max(zero, swing) * fit.elbowSwing, zero, zero)
      thigh.rotation.x = hipAngle
      knee.rotation.x = kneeAngle
      foot.rotation.x = -hipAngle - kneeAngle
      thumb.rotation.set(zero, zero, -sides[index] * arms.fingerGripCurl)
      for (const finger of fingers) finger.rotation.x = -arms.fingerRestCurl
      const legHeight = legs.thighLength * Math.cos(hipAngle) + legs.shinLength * Math.cos(hipAngle + kneeAngle)
      stanceHeight = Math.max(stanceHeight, legHeight)
    }
    this.rig.position.y = stanceHeight - legs.thighLength - legs.shinLength
  }

  poseTravel(yaw: number, time: number, distance: number, motion: number, headingChange: number, grade: number) {
    this.poseWalk(yaw, time, false)
    const { travelMotion } = fit
    const cycleLength = building.walkthrough.pace / fit.strideHz
    const stepLength = cycleLength * half / Math.hypot(one, grade)
    const cycle = distance / cycleLength
    const stride = Math.sin(cycle * Math.PI / half) * motion
    const step = Math.cos(cycle * Math.PI / (half * half))
    const breath = Math.sin(time * travelMotion.idleHz * Math.PI / half)
    const hipDrop = (travelMotion.hipDrop - step * travelMotion.hipBob) * motion
    this.rig.position.y = -hipDrop
    this.lean(travelMotion.bodyLean * motion + breath * travelMotion.breath)
    this.torso.rotation.y = stride * fit.shoulderTurn
    this.torso.rotation.z = stride * travelMotion.bodySway
    this.head.rotation.x = step * travelMotion.headNod * motion - this.torso.rotation.x * half
    this.head.rotation.y = headingChange * travelMotion.headLead - this.torso.rotation.y
    this.head.rotation.z = -this.torso.rotation.z * half
    this.setGaze(Math.sin(this.head.rotation.y) * travelMotion.gazeSlide, zero)

    const { thighLength, shinLength } = legs
    const thighSquared = thighLength * thighLength
    const shinSquared = shinLength * shinLength
    for (const [index, { arm, elbow, thigh, knee, foot }] of this.limbs.entries()) {
      const phase = (cycle + index * half) % one
      const swing = (phase - half) / half
      // On the ground the shoe travels backward relative to the body at walking speed.
      const reach = phase < half ? half - phase / half : -Math.cos(Math.PI * swing) * half
      const z = reach * stepLength * motion
      const lift = phase < half ? zero : Math.sin(Math.PI * swing) * travelMotion.footLift * motion
      const y = thighLength + shinLength - hipDrop - lift - z * grade
      const length = Math.min(Math.hypot(y, z), thighLength + shinLength)
      const legSquared = length * length
      const hipBend = (thighSquared + legSquared - shinSquared) * half / (thighLength * length)
      const kneeBend = (thighSquared + shinSquared - legSquared) * half / (thighLength * shinLength)
      thigh.rotation.x = -Math.atan2(z, y) - Math.acos(MathUtils.clamp(hipBend, -one, one))
      knee.rotation.x = Math.PI - Math.acos(MathUtils.clamp(kneeBend, -one, one))
      foot.rotation.x = -thigh.rotation.x - knee.rotation.x
      arm.rotation.x = reach * fit.strideRadians * fit.armSwing * motion / half
      elbow.rotation.x = -arms.restElbow - Math.max(zero, reach) * fit.elbowSwing * motion
    }
  }

  private setGaze(across: number, downwards: number) {
    for (const pupil of this.pupils) {
      pupil.position.x = across
      pupil.position.y = -downwards
    }
  }

  lookToward(target: Vector3, attention: number) {
    if (attention === zero) {
      this.head.rotation.set(zero, zero, zero)
      this.setGaze(zero, zero)
      return
    }
    const { headShare, yawLimit, pitchLimit } = chores.routines.packGaze
    const { pupilSlide, pupilDrop } = chores.phone.posture
    const direction = this.torso.worldToLocal(this.gazeDirection.copy(target))
      .sub(this.head.position)
    const yaw = Math.atan2(direction.x, Math.hypot(direction.y, direction.z))
    const pitch = Math.atan2(-direction.y, direction.z)
    const headYaw = MathUtils.clamp(yaw * headShare, -yawLimit, yawLimit)
    const headPitch = MathUtils.clamp(pitch * headShare, -pitchLimit, pitchLimit)
    this.head.rotation.set(headPitch * attention, headYaw * attention, zero)
    this.setGaze(pupilSlide * Math.sin(yaw - headYaw) * attention,
      pupilDrop * Math.sin(pitch - headPitch) * attention)
  }

  updateFace(expression: FaceExpression, time: number, seconds: number,
    options: { strength?: number; base?: FaceExpression; talking?: boolean } = {}) {
    const target = faceFit.poses[expression]
    const base = faceFit.poses[options.base ?? 'neutral']
    const strength = options.strength ?? one
    const blend = one - Math.exp(-seconds / faceFit.blendSeconds)
    for (const field of expressionFields) {
      this.facePose[field] = MathUtils.lerp(this.facePose[field], MathUtils.lerp(base[field], target[field], strength), blend)
    }
    const { corner, gap, width, eye, brow, pinch } = this.facePose
    const blinkPhase = MathUtils.euclideanModulo(time + this.blinkOffset, faceFit.blinkInterval) / faceFit.blinkDuration
    const blink = blinkPhase < one ? Math.sin(Math.PI * blinkPhase) : zero
    for (const [index, side] of sides.entries()) {
      this.eyes[index].scale.y = MathUtils.lerp(eye, faceFit.surfaceOffset / head.eye[one], blink)
      this.brows[index].position.y = head.browY + brow
      this.brows[index].position.z = faceSurface(side * head.eyeX, head.browY + brow) + faceFit.surfaceOffset
      this.brows[index].rotation.z = -side * head.browTilt + side * pinch
    }
    const speech = options.talking
      ? Math.abs(Math.sin(time * faceFit.speechHz * Math.PI)) * faceFit.speechOpening : zero
    for (const [strip, geometry] of this.lips.entries()) {
      const { position, uv } = geometry.attributes
      for (let vertex = zero; vertex < position.count; vertex += one) {
        const u = uv.getX(vertex) / half - one
        const fade = one - u * u
        const thickness = faceFit.lipThickness * fade
        const opening = (gap + speech) * fade * half
        const rows = [opening + thickness, opening, -opening, -opening - thickness]
        const y = head.mouthY + corner * u * u + rows[strip + (uv.getY(vertex) === one ? zero : one)]
        const x = u * faceFit.mouthHalfWidth * width
        position.setXYZ(vertex, x, y, faceSurface(x, y) + faceFit.surfaceOffset)
      }
      position.needsUpdate = true
      geometry.computeVertexNormals()
      geometry.computeBoundingSphere()
    }
  }

  swipe(reader: Vector3, weight: number) {
    this.aimHand(zero, reader, arms.foreLength - arms.cardGripY, weight)
    this.card.visible = true
  }

  private aimHand(side: number, reader: Vector3, handLength: number, weight: number, elbowSpread = zero) {
    const { arm, elbow, fingers } = this.limbs[side]
    this.torso.worldToLocal(this.reach.copy(reader)).sub(arm.position)
    const reachLength = this.reach.length()
    if (reachLength === zero) return
    this.reach.normalize()
    // Solve the elbow and wrist as two fixed-length links.
    const maxReach = arms.upperLength + handLength
    const distance = Math.max(Math.abs(arms.upperLength - handLength),
      Math.min(maxReach, reachLength))
    const upperLengthSquared = arms.upperLength * arms.upperLength
    const along = (upperLengthSquared - handLength * handLength + distance * distance) * half / distance
    const bendLength = Math.sqrt(Math.max(zero, upperLengthSquared - along * along))
    const bendAxis = Math.abs(down.dot(this.reach)) < one ? down : forward
    this.bend.copy(bendAxis)
    this.bend.x += sides[side] * elbowSpread
    this.bend.addScaledVector(this.reach, -this.bend.dot(this.reach)).setLength(bendLength)
    this.elbowDirection.copy(this.reach).multiplyScalar(along).add(this.bend)
    this.wristDirection.copy(this.reach).multiplyScalar(distance).sub(this.elbowDirection).normalize()
    this.elbowDirection.normalize().lerp(down, one - weight).normalize()
    arm.quaternion.setFromUnitVectors(down, this.elbowDirection)
    this.wristDirection.lerp(restingForearm, one - weight).normalize()
      .applyQuaternion(this.inverseShoulder.copy(arm.quaternion).invert())
    elbow.quaternion.setFromUnitVectors(down, this.wristDirection)
    for (const finger of fingers) {
      finger.rotation.x = -arms.fingerRestCurl - (arms.fingerGripCurl - arms.fingerRestCurl) * weight
    }
  }

  private shapeGrip(part: Mesh, start: Vector3, end: Vector3, radius: number, depthRatio = one) {
    this.gripDirection.subVectors(end, start)
    part.position.lerpVectors(start, end, half)
    part.scale.set(radius, this.gripDirection.length() * half + radius * half, radius * depthRatio)
    part.quaternion.setFromUnitVectors(down, this.gripDirection.normalize())
  }

  playPhone(time: number, exchange: number, partnerSide: number, yaw: number, lift = one, round = zero) {
    this.poseWalk(yaw, time, false)
    if (lift === zero) return
    const { hold, pickup, posture, thumbTap, grip } = chores.phone
    const [x, y, z] = pickup
    this.phone.position.set(x * (one - lift) + hold[zero] * lift,
      y + (hold[one] - y) * lift, z + (hold[sides.length] - z) * lift)
    this.phone.visible = lift > zero
    updatePhoneScreen(time, round)
    this.lean(posture.chestPitch * (one - exchange * half) * lift)
    this.torso.rotation.y = partnerSide * fit.shoulderTurn * exchange
    this.head.rotation.x = posture.nod * (one - exchange * half) * lift
    this.head.rotation.y = partnerSide * posture.lookAcross * exchange
    this.setGaze(partnerSide * posture.pupilSlide * exchange, posture.pupilDrop * lift * (one - exchange))
    for (const [index, { wrist, thumbTipMesh, thumbJoint, thumbTip }] of this.phoneGrips.entries()) {
      const tap = Math.max(zero, Math.sin(time * Math.PI / half + index)) * lift
      this.handTarget.copy(thumbTip)
      this.handTarget.z += tap * thumbTap
      this.handTarget.y -= tap * grip.tapDepth
      this.shapeGrip(thumbTipMesh, thumbJoint, this.handTarget, grip.thumbRadius * arms.fingerTaper)
      this.phone.localToWorld(this.handTarget.copy(wrist))
      this.limbs[index].hand.visible = false
      this.aimHand(index, this.handTarget, arms.foreLength, one, grip.elbowSpread)
    }
  }

  reachFor(target: Vector3, yaw: number, amount: number,
    options: { bend?: boolean | number; twoHands?: boolean; seated?: boolean } = {}) {
    this.poseWalk(yaw, zero, false)
    if (options.seated) this.work(zero, true)
    const bend = typeof options.bend === 'number' ? options.bend : options.bend ? amount : zero
    this.lean(chores.washerBend * bend)
    this.head.rotation.x = chores.washerLookDown + chores.washerBend * bend
    if (bend > zero && !options.seated) {
      const crouch = chores.washerSquatRadians * bend
      for (const { thigh, knee, foot } of this.limbs) {
        thigh.rotation.x = -crouch
        knee.rotation.x = crouch / half
        foot.rotation.x = -crouch
      }
      this.rig.position.y = (legs.thighLength + legs.shinLength) * (Math.cos(crouch) - one)
    }
    this.aimHand(one, target, arms.foreLength, amount)
    if (options.twoHands) {
      this.group.worldToLocal(this.handTarget.copy(target))
      this.handTarget.x -= fit.shoulderX
      this.group.localToWorld(this.handTarget)
      this.aimHand(zero, this.handTarget, arms.foreLength, amount)
    }
  }

  get rightHand() {
    return this.limbs[zero].hand
  }

  setShoesWorn(worn: boolean) {
    for (const { shoe, sock } of this.footwear) {
      if (!sock) continue
      shoe.visible = worn
      sock.visible = !worn
    }
  }

  createShoePair(spacing: number) {
    const pair = new Group()
    pair.name = '床梯旁脱下的鞋'
    const clearance = fit.hipY - legs.thighLength - legs.shinLength
    for (const [index, { shoe }] of this.footwear.entries()) {
      const placed = shoe.clone()
      placed.position.set(sides[index] * spacing * half, clearance, zero)
      placed.visible = true
      pair.add(placed)
    }
    return pair
  }

  holdWashItems(right: Vector3, left: Vector3, yaw: number, amount: number) {
    this.poseWalk(yaw, zero, false)
    this.lean(chores.routines.washLean * amount)
    this.head.rotation.x = chores.washerLookDown * amount
    this.aimHand(zero, right, arms.foreLength - arms.fingerBaseY, one)
    this.aimHand(one, left, arms.foreLength - arms.fingerBaseY * half, amount)
  }

  climbLadder(yaw: number, recline: number, grips: Vector3[], soles?: Vector3[], support = one, settling = zero, lean = zero) {
    this.poseWalk(yaw, zero, false)
    this.lean(lean)
    this.rig.rotation.x = -Math.PI * half * recline
    if (soles) {
      for (const [index, { thigh, knee, foot }] of this.limbs.entries()) {
        const sole = this.rig.worldToLocal(this.handTarget.copy(soles[index]))
        const y = sole.y - fit.hipY + (fit.hipY - legs.thighLength - legs.shinLength)
        const z = sole.z
        const upper = legs.thighLength
        const lower = legs.shinLength
        const distance = MathUtils.clamp(Math.hypot(y, z), Math.abs(upper - lower), upper + lower)
        const hip = Math.atan2(-z, -y) - Math.acos(MathUtils.clamp(
          (upper * upper + distance * distance - lower * lower) * half / (upper * distance), -one, one))
        const bend = Math.PI - Math.acos(MathUtils.clamp(
          (upper * upper + lower * lower - distance * distance) * half / (upper * lower), -one, one))
        thigh.rotation.x = MathUtils.lerp(thigh.rotation.x, hip, support)
        knee.rotation.x = MathUtils.lerp(knee.rotation.x, bend, support)
        foot.rotation.x = MathUtils.lerp(foot.rotation.x, -hip - bend, support)
      }
    }
    if (settling > zero) this.settleOnBunk(recline, settling)
    if (support > zero) {
      for (const [side, target] of grips.entries()) {
        this.aimHand(side, target, arms.foreLength - arms.fingerBaseY * half, support)
      }
    }
  }

  poseOnBunk(yaw: number, recline: number) {
    this.poseWalk(yaw, zero, false)
    const angle = Math.PI * half * recline
    this.rig.rotation.x = -angle
    this.settleOnBunk(recline, one)
  }

  private settleOnBunk(recline: number, amount: number) {
    const angle = Math.PI * half * recline
    const kneeBend = chores.routines.sleepBunk.kneeBend * (one - recline)
    this.rig.position.set(zero, fit.hipY * (one - Math.cos(angle)) * amount, fit.hipY * Math.sin(angle) * amount)
    for (const { arm, elbow, thigh, knee, foot } of this.limbs) {
      arm.rotation.x = MathUtils.lerp(arm.rotation.x, zero, amount)
      elbow.rotation.x = MathUtils.lerp(elbow.rotation.x, -arms.restElbow, amount)
      thigh.rotation.x = MathUtils.lerp(thigh.rotation.x, angle - Math.PI * half, amount)
      knee.rotation.x = MathUtils.lerp(knee.rotation.x, kneeBend, amount)
      foot.rotation.x = MathUtils.lerp(foot.rotation.x, -kneeBend, amount)
    }
  }

  explain(time: number, responding: number, yaw: number) {
    this.poseWalk(yaw, time, false)
    const nod = Math.sin(time * chores.workHz * Math.PI) * chores.phone.glance * half * responding
    this.head.rotation.x = nod
    this.limbs[one].arm.rotation.x = -chores.deskShoulder * responding
    this.limbs[one].elbow.rotation.x = -chores.deskElbow * responding + nod
  }

  studyAt(page: Vector3, paperEdge: Vector3, yaw: number, time: number, listening: number,
    stroke = { turn: zero, tilt: zero }) {
    this.poseWalk(yaw, time, false)
    this.work(time, true)
    this.lean(chores.washerBend * half)
    this.head.rotation.y = -chores.phone.glance * listening
    this.head.rotation.x = chores.deskLookDown * (one - listening)
    const { hand, elbow } = this.limbs[zero]
    const grip = this.writingGrip
    const gripYaw = yaw + stroke.turn * writing.wristTurn
    this.writingAcross.set(-one, zero, zero).applyAxisAngle(up, gripYaw)
    this.writingAlong.fromArray(writing.axis).normalize().applyAxisAngle(up, gripYaw)
      .applyAxisAngle(this.writingAcross, stroke.tilt * writing.wristTilt)
    this.writingDepth.crossVectors(this.writingAcross, this.writingAlong).normalize()
    this.writingAcross.crossVectors(this.writingAlong, this.writingDepth)
    this.writingBasis.makeBasis(this.writingAcross, this.writingAlong, this.writingDepth)
    grip.quaternion.setFromRotationMatrix(this.writingBasis)
    grip.position.copy(page).addScaledVector(this.writingAlong, writing.pencil.gripFromTip)
    this.handTarget.fromArray(writing.wrist).applyQuaternion(grip.quaternion).add(grip.position)
    this.aimHand(zero, this.handTarget, arms.foreLength, one, writing.elbowSpread)
    elbow.worldToLocal(grip.position)
    grip.quaternion.premultiply(elbow.getWorldQuaternion(this.inverseShoulder).invert())
    hand.visible = false
    grip.visible = true
    this.aimHand(one, paperEdge, arms.foreLength - arms.fingerBaseY * half, one)
  }

  private lean(angle: number) {
    // Rotate around the hips while the legs remain attached to the pelvis.
    this.torso.rotation.x = angle
    this.torso.position.y = fit.hipY * (one - Math.cos(angle))
    this.torso.position.z = -fit.hipY * Math.sin(angle)
  }

  work(time: number, seated: boolean) {
    const { chores } = fit
    const motion = Math.sin(time * chores.workHz * Math.PI / half) * chores.armSwing
    const shoulder = seated ? chores.deskShoulder : chores.washerShoulder
    const elbowAngle = seated ? chores.deskElbow : chores.washerElbow
    this.head.rotation.x = seated ? chores.deskLookDown : chores.washerLookDown
    for (const [index, { arm, elbow, thigh, knee }] of this.limbs.entries()) {
      if (seated) {
        thigh.rotation.x = -chores.seatedThigh
        knee.rotation.x = chores.seatedThigh
      }
      arm.rotation.x = -shoulder + motion * sides[index] * half
      elbow.rotation.x = -elbowAngle - motion * sides[index]
    }
  }
}

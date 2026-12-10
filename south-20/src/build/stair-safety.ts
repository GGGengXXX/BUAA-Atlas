import { CylinderGeometry, Group, Mesh, PointLight, QuadraticBezierCurve3, TubeGeometry, Vector3 } from 'three'
import room from '../data/room.json'
import { palette } from '../materials/palette'
import { addBox } from './box'
import { addSign } from './shell'

const { zero, one, half } = room.constants
const { width, depth } = room.room.footprint
const { wallThickness } = room.room.shell
const { fit, safety } = room.amenities.stairwell
const { hardwareSegments: segments } = room.door.fit
const { projection } = room.door.numberPlate
const wallX = -width * half
const doorZ = depth * half

function buildExtinguisher() {
  const group = new Group()
  group.name = '灭火器'
  const fire = safety.extinguisher
  group.position.set(wallX + fire.wallGap + fire.radius, fire.baseY, doorZ - fire.doorSetback)
  const body = new Mesh(new CylinderGeometry(fire.radius, fire.radius, fire.bodyHeight, segments), palette.fire)
  body.position.y = fire.bodyHeight * half
  const shoulder = new Mesh(new CylinderGeometry(fire.neckRadius, fire.radius, fire.shoulderHeight, segments), palette.fire)
  shoulder.position.y = fire.bodyHeight + fire.shoulderHeight * half
  const valveY = fire.bodyHeight + fire.shoulderHeight
  const valve = new Mesh(new CylinderGeometry(fire.neckRadius, fire.neckRadius, fire.neckHeight, segments), palette.steel)
  valve.position.y = valveY + fire.neckHeight * half
  group.add(body, shoulder, valve)
  addBox(group, palette.vent, [fire.leverDepth, fire.leverHeight, fire.leverWidth],
    [zero, valveY + fire.neckHeight, fire.leverWidth * half], false)
  addBox(group, palette.vent, [fire.bracketDepth, fire.bracketHeight, fire.bracketWidth],
    [-fire.radius - fire.wallGap + fire.bracketDepth * half, fire.bodyHeight * half, zero], false)
  const hose = new QuadraticBezierCurve3(
    new Vector3(zero, valveY + fire.neckHeight * half, -fire.neckRadius),
    new Vector3(zero, valveY + fire.neckHeight, -fire.hoseReach),
    new Vector3(zero, valveY - fire.hoseDrop, -fire.hoseReach),
  )
  group.add(new Mesh(new TubeGeometry(hose, segments, fire.hoseRadius, segments, false), palette.vent))
  const label = addSign(group, '灭火器', fire.labelWidth, fire.labelHeight,
    [fire.radius + projection, fire.bodyHeight * half, zero])
  if (label) label.rotation.y = Math.PI * half
  return group
}

export function buildStairSafety() {
  const group = new Group()
  group.name = '楼梯口消防与照明'
  group.add(buildExtinguisher())

  const z = doorZ - fit.frontLandingDepth * half
  const wallLamp = addBox(group, palette.appliance, [fit.landingLampDepth, fit.landingLampHeight, fit.landingLampWidth],
    [wallX + fit.landingLampDepth * half, fit.landingLampY, z], false)
  wallLamp.name = '楼梯平台灯'
  addBox(group, palette.showerDiffuser,
    [fit.landingLampDepth * half, fit.landingLampHeight * half, fit.landingLampWidth - fit.landingLampDepth],
    [wallX + fit.landingLampDepth, fit.landingLampY, z], false)
  const lighting = safety.landingLight
  const lamp = new PointLight(palette.showerDiffuser.color, lighting.intensity, lighting.range)
  lamp.position.set(wallX + lighting.wallOffset, fit.landingLampY, z)
  group.add(lamp)

  const emergency = addBox(group, palette.appliance, [fit.emergencyDepth, fit.emergencyHeight, fit.emergencyWidth],
    [wallX + fit.emergencyDepth * half, fit.emergencyY, z], false)
  emergency.name = '楼梯应急照明'
  const lensGeometry = new CylinderGeometry(fit.emergencyLensRadius, fit.emergencyLensRadius, fit.emergencyDepth * half, segments)
  for (const side of [-one, one]) {
    const lens = new Mesh(lensGeometry, palette.showerDiffuser)
    lens.rotation.z = -Math.PI * half
    lens.position.set(wallX + fit.emergencyDepth, fit.emergencyY, z + side * fit.emergencyWidth * half * half)
    group.add(lens)
  }

  const { signWidth, signHeight, signCenterY } = room.door.stair
  const { rim, depth: signDepth } = safety.exitSign
  const corridorFace = doorZ + wallThickness
  const signBox = addBox(group, palette.doorFrame, [signWidth + rim / half, signHeight + rim / half, signDepth],
    [zero, signCenterY, corridorFace + signDepth * half], false)
  signBox.name = '安全出口灯箱'
  addSign(group, '安全出口', signWidth, signHeight,
    [zero, signCenterY, corridorFace + signDepth + projection], 'exit')
  return group
}

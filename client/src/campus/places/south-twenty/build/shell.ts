import { CanvasTexture, CylinderGeometry, Group, MathUtils, Mesh, MeshBasicMaterial, PlaneGeometry, SRGBColorSpace, TorusGeometry,
  type Material } from 'three'
import room from '../data/room.json' with { type: 'json' }
import building from '../data/building.json' with { type: 'json' }
import { palette } from '../palette.ts'
import { buildCollegeSticker } from './college-sticker.ts'
import { addBox, addBoxBetween } from './box.ts'
import { buildSlidingCurtain } from './sliding-curtain.ts'

const { zero, one, half } = room.constants
const { width, depth } = room.room.footprint
const { wallThickness, clearHeight, floorThickness, ceilingThickness } = room.room.shell
const side = width * half
const end = depth * half
const stairDoor = room.door.stair
const plate = room.door.numberPlate
const dormDoor = room.door.fit
export type TransomMotion = { axis: 'tilt'; open: number }
export type WindowMotion = { axis: 'slide'; open: number }
const windowOpening = (stairwell: boolean) => stairwell
  ? { ...room.window.opening, sill: stairDoor.windowSill, height: stairDoor.windowHeight }
  : room.window.opening

const SIGN_ATLAS_COLS = 16
const SIGN_ATLAS_ROWS = 16
const SIGN_CELL_W = 128
const SIGN_CELL_H = 64
let signAtlasCanvas: HTMLCanvasElement | undefined
let signAtlasCtx: CanvasRenderingContext2D | null = null
let signAtlasTexture: CanvasTexture | undefined
let signAtlasMaterial: MeshBasicMaterial | undefined
const signAtlasSlots = new Map<string, number>()

function getSignAtlasMaterial() {
  if (signAtlasMaterial) return signAtlasMaterial
  if (typeof document !== 'undefined') {
    signAtlasCanvas = document.createElement('canvas')
    signAtlasCanvas.width = SIGN_ATLAS_COLS * SIGN_CELL_W
    signAtlasCanvas.height = SIGN_ATLAS_ROWS * SIGN_CELL_H
    signAtlasCtx = signAtlasCanvas.getContext('2d')
    signAtlasTexture = new CanvasTexture(signAtlasCanvas)
    signAtlasTexture.colorSpace = SRGBColorSpace
    signAtlasMaterial = new MeshBasicMaterial({
      map: signAtlasTexture,
      transparent: true,
      alphaTest: 0.1,
      toneMapped: false,
    })
  } else {
    signAtlasMaterial = new MeshBasicMaterial({ color: palette.signPaper, toneMapped: false })
  }
  return signAtlasMaterial
}

function allocateSignSlot(label: string, style: 'number' | 'exit' | 'floor' | 'notice') {
  const key = `${style}:${label}`
  const existing = signAtlasSlots.get(key)
  if (existing !== undefined) return existing
  const slot = signAtlasSlots.size
  if (slot >= SIGN_ATLAS_COLS * SIGN_ATLAS_ROWS) return slot % (SIGN_ATLAS_COLS * SIGN_ATLAS_ROWS)
  signAtlasSlots.set(key, slot)
  getSignAtlasMaterial()
  if (signAtlasCtx && signAtlasTexture) {
    const col = slot % SIGN_ATLAS_COLS
    const row = Math.floor(slot / SIGN_ATLAS_COLS)
    const ox = col * SIGN_CELL_W
    const oy = row * SIGN_CELL_H
    const pixels = SIGN_CELL_W
    const lines = SIGN_CELL_H
    signAtlasCtx.save()
    signAtlasCtx.clearRect(ox, oy, pixels, lines)
    signAtlasCtx.translate(ox, oy)
    signAtlasCtx.fillStyle = style === 'exit' ? palette.exitSignBackground : palette.signPaper
    if (style === 'floor') {
      const side = Math.min(pixels, lines)
      signAtlasCtx.lineWidth = side * plate.badgeBorderFraction
      signAtlasCtx.strokeStyle = palette.floorBadgeBorder
      signAtlasCtx.beginPath()
      signAtlasCtx.arc(pixels * half, lines * half, (side - signAtlasCtx.lineWidth) * half, zero, Math.PI / half)
      signAtlasCtx.fill()
      signAtlasCtx.stroke()
    } else if (style === 'notice') {
      signAtlasCtx.fillStyle = palette.dormNoticeInk
      signAtlasCtx.fillRect(zero, zero, pixels, lines)
      signAtlasCtx.fillStyle = palette.signPaper
      signAtlasCtx.fillRect(pixels * 0.035, lines * 0.08, pixels * 0.93, lines * 0.84)
      signAtlasCtx.fillStyle = palette.dormNoticeInk
      for (const lineY of [0.57, 0.69, 0.81]) {
        signAtlasCtx.fillRect(pixels * 0.12, lines * lineY, pixels * 0.38, lines * 0.027)
        signAtlasCtx.fillRect(pixels * 0.58, lines * lineY, pixels * 0.26, lines * 0.027)
      }
    } else {
      signAtlasCtx.fillRect(zero, zero, pixels, lines)
    }
    signAtlasCtx.fillStyle = style === 'exit' ? palette.exitSignInk
      : style === 'floor' ? palette.floorBadgeInk : palette.signInk
    signAtlasCtx.font = `bold ${Math.floor(lines * plate.fontFraction * (style === 'notice' ? half : one))}px "Microsoft YaHei", sans-serif`
    signAtlasCtx.textAlign = 'center'
    signAtlasCtx.textBaseline = 'middle'
    signAtlasCtx.fillText(label, pixels * half, lines * (style === 'notice' ? 0.31 : half), pixels * plate.fontFraction)
    signAtlasCtx.restore()
    signAtlasTexture.needsUpdate = true
  }
  return slot
}

export function addSign(parent: Group, label: string, width: number, height: number,
  position: [number, number, number], style: 'number' | 'exit' | 'floor' | 'notice' = 'number') {
  const material = getSignAtlasMaterial()
  const slot = allocateSignSlot(label, style)
  const col = slot % SIGN_ATLAS_COLS
  const row = Math.floor(slot / SIGN_ATLAS_COLS)
  const geometry = new PlaneGeometry(width, height)
  const uv = geometry.attributes.uv
  const padU = 1 / (SIGN_ATLAS_COLS * SIGN_CELL_W)
  const padV = 1 / (SIGN_ATLAS_ROWS * SIGN_CELL_H)
  const u0 = col / SIGN_ATLAS_COLS + padU
  const u1 = (col + 1) / SIGN_ATLAS_COLS - padU
  // Canvas row 0 is top -> UV v=1
  const v1 = 1 - row / SIGN_ATLAS_ROWS - padV
  const v0 = 1 - (row + 1) / SIGN_ATLAS_ROWS + padV
  uv.setXY(0, u0, v1)
  uv.setXY(1, u1, v1)
  uv.setXY(2, u0, v0)
  uv.setXY(3, u1, v0)
  const sign = new Mesh(geometry, material)
  sign.name = label
  sign.position.set(...position)
  parent.add(sign)
  return sign
}

export function buildFloor(dormitory = false) {
  const group = new Group()
  addBoxBetween(group, dormitory ? palette.dormFloor : palette.floor, [-side, -floorThickness, -end], [side, zero, end], false)
  return group
}

export function buildCeiling() {
  const group = new Group()
  group.name = '顶棚'
  addBoxBetween(group, palette.wall, [-side, clearHeight, -end],
    [side, clearHeight + ceilingThickness, end], false)
  return group
}

type Opening = { width: number; height: number; sill: number; wall: string }

function buildEndWall(opening: Opening, centerX: number, wallHeight: number, material: Material, bottom = zero) {
  const group = new Group()
  const lowZ = opening.wall === 'window' ? -end - wallThickness : end
  const highZ = lowZ + wallThickness
  const left = centerX - opening.width * half
  const right = centerX + opening.width * half
  const head = opening.sill + opening.height
  addBoxBetween(group, material, [-side, bottom, lowZ], [left, wallHeight, highZ], false)
  addBoxBetween(group, material, [right, bottom, lowZ], [side, wallHeight, highZ], false)
  addBoxBetween(group, material, [left, head, lowZ], [right, wallHeight, highZ], false)
  if (opening.sill > bottom) {
    addBoxBetween(group, material, [left, bottom, lowZ], [right, opening.sill, highZ], false)
  }
  return group
}

function buildDormDoorFrame() {
  const group = new Group()
  group.name = '宿舍门框'
  const { width, sill } = room.door.opening
  const { centerX, leafWidth, leafHeight, leafThickness, floorGap, headClearance, frame } = dormDoor
  const openingLeft = centerX - width * half
  const openingRight = centerX + width * half
  const leafLeft = centerX - leafWidth * half
  const leafRight = centerX + leafWidth * half
  const leafBottom = sill + floorGap
  const leafTop = leafBottom + leafHeight
  const frameTop = leafTop + headClearance
  const stopZ = end + leafThickness * half

  // Leave room for the leaf to swing inward, with a stop behind its edges when closed.
  for (const { inset, front, back } of [
    { inset: -frame.clearance, front: end - leafThickness * half, back: stopZ },
    { inset: frame.stopOverlap, front: stopZ, back: end + wallThickness },
  ]) {
    const left = leafLeft + inset
    const right = leafRight - inset
    const bottom = leafBottom + inset
    const top = leafTop - inset
    addBoxBetween(group, palette.doorFrame, [openingLeft, sill, front], [left, frameTop, back], false)
    addBoxBetween(group, palette.doorFrame, [right, sill, front], [openingRight, frameTop, back], false)
    addBoxBetween(group, palette.doorFrame, [left, top, front], [right, frameTop, back], false)
    addBoxBetween(group, palette.doorFrame, [left, sill, front], [right, bottom, back], false)
  }
  for (const side of [-one, one]) {
    addBox(group, palette.doorFrame, [frame.trimWidth, frameTop, frame.trimDepth],
      [centerX + side * width * half, frameTop * half, end + wallThickness + frame.trimDepth * half], false)
  }
  return group
}

export function buildWalls(dormitory = false, stairwell = false, wetRoom?: 'laundry' | 'toilet' | 'shower',
  entranceSill?: number) {
  const group = new Group()
  const wallHeight = stairwell ? building.floors.floorHeight : clearHeight
  const interior = wetRoom ? palette.tile : palette.wall
  if (wetRoom !== 'laundry') {
    addBoxBetween(group, interior, [-side - wallThickness, entranceSill ?? zero, -end - wallThickness],
      [-side, wallHeight, end + wallThickness], false)
  }
  if (wetRoom !== 'toilet') {
    addBoxBetween(group, interior, [side, entranceSill ?? zero, -end - wallThickness],
      [side + wallThickness, wallHeight, end + wallThickness], false)
  }
  if (entranceSill !== undefined) {
    const { openingWidth: width, height } = building.entrance.mainFit.door
    group.add(buildEndWall({ width, height, sill: entranceSill, wall: 'window' },
      zero, wallHeight, palette.exteriorWall, entranceSill))
  } else {
    group.add(buildEndWall(windowOpening(stairwell), room.window.fit.centerX, wallHeight, palette.exteriorWall))
  }
  if (dormitory) {
    const { skirtingHeight, skirtingDepth } = building.corridor.ceilingServices
    addBox(group, palette.skirting, [width, skirtingHeight, skirtingDepth],
      [zero, skirtingHeight * half, -end + skirtingDepth * half], false)
  }
  if (wetRoom === 'toilet') {
    addBoxBetween(group, palette.wall, [-side, zero, end], [side, wallHeight, end + wallThickness], false)
    return group
  }
  const doorOpening = room.door.opening
  const { centerX, floorGap, leafHeight, headClearance } = room.door.fit
  group.add(buildEndWall({
    ...doorOpening,
    width: stairwell ? stairDoor.openingWidth : doorOpening.width,
    height: stairwell ? stairDoor.openingHeight : doorOpening.height,
  }, centerX, wallHeight, palette.wall))
  if (!stairwell) {
    const { transomRail } = dormDoor
    const { width, height } = doorOpening
    const transomBottom = floorGap + leafHeight + headClearance
    const z = end + wallThickness * half
    for (const sign of [-one, one]) {
      addBox(group, palette.doorFrame, [transomRail * half, height, wallThickness],
        [centerX + sign * (width * half + transomRail * half), height * half, z], false)
    }
    for (const y of [transomBottom + transomRail * half, height - transomRail * half]) {
      addBox(group, palette.doorFrame, [width, transomRail, wallThickness], [centerX, y, z], false)
    }
    const glassHeight = height - transomBottom - transomRail / half
    if (dormitory) {
      group.add(buildDormDoorFrame())
      const fit = dormDoor.transom
      const sash = new Group()
      sash.name = '宿舍门上悬窗'
      sash.userData.transom = { axis: 'tilt', open: MathUtils.degToRad(fit.openDegrees) } satisfies TransomMotion
      sash.position.set(centerX, height - transomRail - fit.clearance, z)
      const sashWidth = width - fit.clearance / half
      const sashHeight = glassHeight - fit.clearance / half
      const paneHeight = sashHeight - fit.sashStock / half
      const paneWidth = sashWidth - fit.sashStock / half
      for (const edge of [-one, one]) {
        addBox(sash, palette.doorFrame, [sashWidth, fit.sashStock, fit.sashDepth],
          [zero, -sashHeight * half + edge * (sashHeight - fit.sashStock) * half, zero], false)
        addBox(sash, palette.doorFrame, [fit.sashStock, paneHeight, fit.sashDepth],
          [edge * (sashWidth - fit.sashStock) * half, -sashHeight * half, zero], false)
      }
      addBox(sash, palette.doorTransomPrivacy, [paneWidth, paneHeight, room.window.fit.glassDepth],
        [zero, -sashHeight * half, zero], false)
      const trimZ = z + (fit.sashDepth + fit.privacyStopDepth) * half
      const trim = fit.clearance + fit.privacyOverlap
      const centerY = height - transomRail - glassHeight * half
      const privacyDepth = room.window.fit.glassDepth
      const privacyZ = z + (fit.sashDepth + privacyDepth) * half
      const privacyPanel = addBox(group, palette.doorTransomPrivacy, [sashWidth, sashHeight, privacyDepth],
        [centerX, centerY, privacyZ], false)
      privacyPanel.name = '宿舍门小窗遮挡板'
      for (const edge of [-one, one]) {
        addBox(group, palette.doorFrame, [width, trim, fit.privacyStopDepth],
          [centerX, centerY + edge * (glassHeight - trim) * half, trimZ], false)
        addBox(group, palette.doorFrame, [trim, glassHeight - trim / half, fit.privacyStopDepth],
          [centerX + edge * (width - trim) * half, centerY, trimZ], false)
      }
      addBox(sash, palette.steel, [fit.handleWidth, fit.handleHeight, fit.handleDepth],
        [zero, -sashHeight + fit.sashStock * half, -(fit.sashDepth + fit.handleDepth) * half], false)
      group.add(sash)
    } else {
      addBox(group, palette.transomGlass, [width, glassHeight, room.window.fit.glassDepth],
        [centerX, (transomBottom + height) * half, z], false)
    }
  }
  return group
}

function addDormSashes(group: Group, centerX: number, middle: number, z: number, clearSpan: number, clearHeight: number) {
  const { stock, sashDepth, trackClearance, stopClearance, handleWidth, handleHeight, handleDepth, handleBottom } =
    room.window.sliding
  const tracks = room.window.fit.trackOffsets
  const sashWidth = clearSpan * half * half
  const sashHeight = clearHeight - room.window.fit.trackHeight - trackClearance / half
  const paneWidth = sashWidth - stock / half
  const paneHeight = sashHeight - stock / half
  const glass = new PlaneGeometry(paneWidth, paneHeight)
  const sashY = middle + room.window.fit.trackHeight * half
  for (const side of [-one, one]) {
    const fixedCenter = centerX + side * (clearSpan - sashWidth) * half
    const movingCenter = centerX + side * sashWidth * half
    for (const [track, x] of [fixedCenter, movingCenter].entries()) {
      const mount = new Group()
      mount.position.set(x, sashY, z + tracks[track])
      group.add(mount)
      const sash = new Group()
      mount.add(sash)
      for (const edge of [-one, one]) {
        addBox(sash, palette.frame, [sashWidth, stock, sashDepth],
          [zero, edge * (sashHeight - stock) * half, zero], false)
        addBox(sash, palette.frame, [stock, paneHeight, sashDepth],
          [edge * (sashWidth - stock) * half, zero, zero], false)
      }
      sash.add(new Mesh(glass, palette.dormWindowGlass))
      if (track !== one) continue
      sash.name = side < zero ? '左推拉窗' : '右推拉窗'
      sash.userData.windowMotion = { axis: 'slide', open: side * (sashWidth - stopClearance) } satisfies WindowMotion
      addBox(sash, palette.windowTrack, [handleWidth, handleHeight, handleDepth],
        [-side * (sashWidth - stock) * half, -sashHeight * half + handleBottom, (sashDepth + handleDepth) * half], false)
    }
  }
}

function makeWindow(stairwell: boolean, dormitory: boolean) {
  const group = new Group()
  const { width: span, height, sill } = windowOpening(stairwell)
  const { centerX, frame, glassDepth, mullionFractions, sillDepth, sillThickness, sillOverhang, trackHeight, trackOffsets } =
    room.window.fit
  const left = centerX - span * half
  const middle = sill + height * half
  const z = -end - wallThickness * half
  const clearSpan = span - frame - frame
  const clearHeight = height - frame - frame

  if (!dormitory) addBox(group, palette.windowPane, [clearSpan, clearHeight, glassDepth], [centerX, middle, z], false)
  addBox(group, palette.frame, [span + sillOverhang / half, sillThickness, sillDepth],
    [centerX, sill - sillThickness * half, z], false)
  for (const offset of trackOffsets) {
    addBox(group, palette.windowTrack, [clearSpan, trackHeight, trackHeight],
      [centerX, sill + frame + trackHeight * half, z + offset], false)
  }
  for (const y of [sill + frame * half, sill + height - frame * half]) {
    addBox(group, palette.frame, [span, frame, wallThickness], [centerX, y, z], false)
  }
  for (const x of [left + frame * half, left + span - frame * half]) {
    addBox(group, palette.frame, [frame, clearHeight, wallThickness], [x, middle, z], false)
  }
  if (dormitory) {
    group.name = '宿舍推拉窗'
    addDormSashes(group, centerX, middle, z, clearSpan, clearHeight)
  } else {
    for (const fraction of mullionFractions) {
      addBox(group, palette.frame, [frame, clearHeight, frame], [left + span * fraction, middle, z], false)
    }
  }
  return group
}

const dormWindow = makeWindow(false, true)
const curtainFit = room.window.curtain
const curtainRing = new TorusGeometry(curtainFit.ringRadius, curtainFit.ringTube, 4, 6).rotateY(Math.PI * half)

function buildDormWindowCurtains() {
  const group = new Group()
  group.name = '宿舍窗帘'
  const { opening, fit: { centerX } } = room.window
  const { sideOverhang, wallOffset, rodAboveOpening, rodRadius, rodEndOverhang, bracketStock, radialSegments,
    ringAboveCloth, height } = curtainFit
  const panelWidth = opening.width * half + sideOverhang
  const rodHalfSpan = panelWidth + rodEndOverhang
  const rodY = opening.sill + opening.height + rodAboveOpening
  const rodZ = -end + wallOffset
  const rod = new Mesh(new CylinderGeometry(rodRadius, rodRadius, rodHalfSpan / half, radialSegments), palette.steel)
  rod.rotation.z = Math.PI * half
  rod.position.set(centerX, rodY, rodZ)
  group.add(rod)

  for (const side of [-one, one]) {
    const bracketX = centerX + side * (rodHalfSpan - bracketStock * half)
    addBox(group, palette.steel, [bracketStock, bracketStock, wallOffset],
      [bracketX, rodY, -end + wallOffset * half], false)
    const panel = buildSlidingCurtain(side < zero ? '左窗帘' : '右窗帘', panelWidth, palette.dormWindowCurtain,
      curtainFit, { geometry: curtainRing, railHeight: ringAboveCloth })
    panel.position.set(centerX + side * panelWidth * half, rodY - ringAboveCloth - height * half, rodZ)
    panel.rotation.y = side < zero ? zero : Math.PI
    group.add(panel)
  }
  return group
}

export function buildWindow(stairwell = false, dormitory = false) {
  if (!dormitory) return makeWindow(stairwell, false)
  const group = dormWindow.clone()
  group.add(buildDormWindowCurtains())
  return group
}

export function buildDoor(style: 'dorm' | 'shower' | 'utility', roomNumber?: number,
  initiallyOpen = style !== 'shower') {
  const group = new Group()
  const { width, sill } = room.door.opening
  const { centerX, leafWidth, leafHeight, leafThickness, floorGap, openDegrees } = room.door.fit
  const swing = style === 'utility' ? -one : one
  const open = swing * MathUtils.degToRad(openDegrees)
  const leafZ = style === 'dorm' ? leafThickness * half : zero
  const hingeOffset = style === 'dorm' ? (width - leafWidth) * half : zero
  group.position.set(centerX - swing * (width * half - hingeOffset), sill + floorGap, end - leafZ)
  group.scale.x = swing
  group.rotation.y = initiallyOpen ? open : zero
  group.name = 'door'
  group.userData.door = { open, closed: zero }

  addBox(group, palette.door, [leafWidth, leafHeight, leafThickness],
    [leafWidth * half, leafHeight * half, leafZ])
  if (style === 'dorm') {
    const sticker = buildCollegeSticker()
    const { centerY, projection } = room.door.collegeSticker
    sticker.position.set(leafWidth * half, centerY, leafZ + leafThickness * half + projection)
    group.add(sticker)
    if (roomNumber !== undefined) {
      const { width, height, centerY, projection } = room.door.upperPanel
      const notice = addSign(group, String(roomNumber), width, height,
        [leafWidth * half, centerY, leafZ + leafThickness * half + projection], 'notice')
      if (notice) notice.name = '宿舍门信息卡'
      addSign(group, String(roomNumber), plate.width, plate.height,
        [leafWidth * half, plate.centerY, leafZ + leafThickness * half + plate.projection])
    }
  } else if (style === 'shower') {
    const vent = room.amenities.shower.doorVent
    const centerX = leafWidth * half
    const face = leafThickness * half
    addBox(group, palette.door, [vent.width, vent.height, vent.depth],
      [centerX, vent.bottom + vent.height * half, face + vent.depth * half], false)
    const slatHeight = (vent.height - vent.border - vent.border) / vent.slats
    for (let row = zero; row < vent.slats; row += room.constants.one) {
      const y = vent.bottom + vent.border + (row + half) * slatHeight
      const slat = addBox(group, palette.door, [vent.width - vent.border - vent.border, slatHeight, vent.depth],
        [centerX, y, face + vent.depth], false)
      slat.rotation.x = Math.atan2(vent.depth, slatHeight)
    }
  }
  const { handleY, handleInset, handleLength, handleStock, handleProjection,
    hingeRadius, hingeLength, hingeFractions, hardwareSegments } = dormDoor
  const handleX = leafWidth - handleInset
  for (const sign of [-one, one]) {
    addBox(group, palette.steel, [handleStock, handleStock, handleProjection],
      [handleX, handleY, leafZ + sign * (leafThickness + handleProjection) * half], false)
    addBox(group, palette.steel, [handleLength, handleStock, handleStock],
      [handleX - (handleLength - handleStock) * half, handleY, leafZ + sign * (leafThickness * half + handleProjection)], false)
  }
  const hingeGeometry = new CylinderGeometry(hingeRadius, hingeRadius, hingeLength, hardwareSegments)
  for (const fraction of hingeFractions) {
    const hinge = new Mesh(hingeGeometry, palette.steel)
    hinge.position.set(hingeRadius, leafHeight * fraction, zero)
    group.add(hinge)
  }
  return group
}

export function buildStairDoor(level: number) {
  const group = new Group()
  const { openingWidth, openingHeight, frame, visionWidth, visionBottom, visionHeight, glassThickness,
    signCenterY, floorBadgeSize } = stairDoor
  const { leafThickness, floorGap, openDegrees } = dormDoor
  const leafHeight = openingHeight - frame - floorGap
  const leafWidth = openingWidth * half - frame - floorGap * half
  const frameZ = end + wallThickness * half
  const hinge = openingWidth * half - frame
  const paneTop = visionBottom + visionHeight
  const stile = (leafWidth - visionWidth) * half
  addBox(group, palette.fireDoor, [openingWidth, frame, wallThickness],
    [zero, openingHeight - frame * half, frameZ], false)
  for (const sign of [-one, one]) {
    addBox(group, palette.fireDoor, [frame, openingHeight - frame, wallThickness],
      [sign * (hinge + frame * half), (openingHeight - frame) * half, frameZ], false)
    const leaf = new Group()
    leaf.name = 'door'
    leaf.position.set(-sign * hinge, floorGap, end)
    const openAngle = sign * MathUtils.degToRad(openDegrees)
    leaf.rotation.y = openAngle
    leaf.userData.door = { open: openAngle, closed: zero }
    const midX = sign * leafWidth * half
    addBox(leaf, palette.fireDoor, [leafWidth, visionBottom, leafThickness],
      [midX, visionBottom * half, zero])
    addBox(leaf, palette.fireDoor, [leafWidth, leafHeight - paneTop, leafThickness],
      [midX, (leafHeight + paneTop) * half, zero])
    for (const edge of [stile * half, leafWidth - stile * half]) {
      addBox(leaf, palette.fireDoor, [stile, visionHeight, leafThickness],
        [sign * edge, (visionBottom + paneTop) * half, zero])
    }
    addBox(leaf, palette.fireDoorGlass, [visionWidth, visionHeight, glassThickness],
      [midX, (visionBottom + paneTop) * half, zero], false)
    addBox(leaf, palette.steel, [frame, visionHeight * half, leafThickness + frame],
      [sign * (leafWidth - stile * half), visionBottom * half, zero], false)
    const { closerWidth, closerHeight, closerDepth, closerArmWidth } = stairDoor
    const closerX = sign * closerWidth
    const closerY = leafHeight - closerHeight
    addBox(leaf, palette.steel, [closerWidth, closerHeight, closerDepth],
      [closerX, closerY, -leafThickness * half - closerDepth * half], false)
    const arm = addBox(leaf, palette.steel, [closerWidth, closerArmWidth, closerArmWidth],
      [closerX * half, closerY + closerHeight, -leafThickness * half - closerDepth], false)
    arm.rotation.z = -sign * Math.atan2(closerHeight, closerWidth)
    group.add(leaf)
  }
  const badge = addSign(group, String(level), floorBadgeSize, floorBadgeSize,
    [zero, signCenterY, end - plate.projection], 'floor')
  if (badge) badge.rotation.y = Math.PI
  return group
}

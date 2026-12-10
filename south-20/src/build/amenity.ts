import { CanvasTexture, CurvePath, CylinderGeometry, DoubleSide, ExtrudeGeometry, Group, LatheGeometry, LineCurve3,
  MathUtils, Mesh, MeshStandardMaterial, PlaneGeometry, Shape, SRGBColorSpace, TorusGeometry, TubeGeometry,
  Vector2, Vector3 } from 'three'
import { Reflector } from 'three/examples/jsm/objects/Reflector.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import room from '../data/room.json'
import building from '../data/building.json'
import { palette } from '../materials/palette'
import { addBox, addBoxBetween } from './box'
import { addSign } from './shell'
import { buildSlidingCurtain } from './sliding-curtain'

const { zero, half, one } = room.constants
const { width, depth } = room.room.footprint
const { floorHeight, count } = building.floors
const halfWidth = width * half
const halfDepth = depth * half

let showerEntryMaterial: MeshStandardMaterial | undefined

function getShowerEntryMaterial() {
  if (showerEntryMaterial) return showerEntryMaterial
  const { entrance } = room.amenities.shower.curtains
  const canvas = document.createElement('canvas')
  canvas.width = entrance.textureWidth
  canvas.height = entrance.textureHeight
  const context = canvas.getContext('2d')
  if (!context) return palette.curtain
  context.fillStyle = palette.showerEntryCloth
  context.fillRect(zero, zero, canvas.width, canvas.height)
  context.fillStyle = palette.showerEntryLettering
  context.font = `bold ${canvas.width * entrance.fontFraction}px "Microsoft YaHei", "PingFang SC", sans-serif`
  context.textAlign = 'center'
  context.textBaseline = 'middle'
  const characters = Array.from(entrance.label)
  const lineHeight = canvas.height * entrance.lineFraction
  for (const [index, character] of characters.entries()) {
    const y = canvas.height * half + (index - (characters.length - room.constants.one) * half) * lineHeight
    context.fillText(character, canvas.width * half, y)
  }
  const map = new CanvasTexture(canvas)
  map.colorSpace = SRGBColorSpace
  showerEntryMaterial = new MeshStandardMaterial({ map, roughness: room.constants.one, side: DoubleSide })
  return showerEntryMaterial
}

let stallCloth: MeshStandardMaterial | undefined

function showerStallCloth(width: number) {
  if (stallCloth) return stallCloth
  const { stall, pattern } = room.amenities.shower.curtains
  const canvas = document.createElement('canvas')
  canvas.height = pattern.textureHeight
  canvas.width = Math.ceil(canvas.height * width / stall.height)
  const context = canvas.getContext('2d')
  if (!context) return palette.curtain
  context.fillStyle = palette.curtain.color.getStyle()
  context.fillRect(zero, zero, canvas.width, canvas.height)
  const cellWidth = canvas.width / pattern.columns
  const cellHeight = canvas.height / pattern.rows
  const inset = pattern.gap + pattern.stroke * half
  context.lineWidth = pattern.stroke
  for (let row = zero; row < pattern.rows; row += one) {
    for (let column = -one; column < pattern.columns; column += one) {
      const x = (column + row % palette.showerCurtainPattern.length * half) * cellWidth
      context.strokeStyle = palette.showerCurtainPattern[MathUtils.euclideanModulo(row + column, palette.showerCurtainPattern.length)]
      context.beginPath()
      context.roundRect(x + inset, row * cellHeight + inset,
        cellWidth - inset / half, cellHeight - inset / half, pattern.cornerRadius)
      context.stroke()
    }
  }
  const map = new CanvasTexture(canvas)
  map.colorSpace = SRGBColorSpace
  stallCloth = new MeshStandardMaterial({ map, roughness: room.constants.one, side: DoubleSide })
  return stallCloth
}

function buildStallCurtain(width: number, ringGeometry: TorusGeometry, railHeight: number) {
  return buildSlidingCurtain('可开合淋浴隔间帘', width, showerStallCloth(width),
    room.amenities.shower.curtains.stall, { geometry: ringGeometry, railHeight })
}

// 隔间局部 X 从入口左侧指向右侧，负 Z 朝隔间内部。
function addStallFixtures(stall: Group, opening: number) {
  const { reader, basket } = room.amenities.shower.stallFixtures
  const valve = building.walkthrough.resident.chores.routines.showerValve
  const left = -opening * half
  const right = opening * half
  const mixer = new Group()
  mixer.name = '花洒混水阀'
  mixer.position.set(right - valve.depth, valve.height, -valve.inset)
  const base = new Mesh(new CylinderGeometry(valve.radius, valve.radius, valve.depth,
    room.amenities.shower.stallLayout.fit.headSegments), palette.steel)
  base.rotation.z = Math.PI * half
  mixer.add(base)
  const lever = new Group()
  lever.name = '混水阀拨杆'
  lever.position.x = -valve.depth * half
  const [leverWidth, leverHeight, leverLength] = valve.lever
  addBox(lever, palette.steel, [leverWidth, leverHeight, leverLength], [zero, zero, leverLength * half], false)
  mixer.add(lever)
  stall.add(mixer)
  const readerZ = -reader.inset
  const readerFace = left + reader.depth + reader.panelDepth * half
  const faceWidth = reader.width - reader.bezel / half
  const faceHeight = reader.height - reader.bezel / half
  addBox(stall, palette.frame, [reader.depth, reader.height, reader.width],
    [left + reader.depth * half, reader.mountY, readerZ], false).name = '校园卡刷卡器'
  addBox(stall, palette.showerReaderFace, [reader.panelDepth, faceHeight, faceWidth],
    [readerFace, reader.mountY, readerZ], false)
  const displayX = readerFace + reader.panelDepth
  addBox(stall, palette.showerReaderDisplay, [reader.panelDepth, reader.displayHeight, faceWidth - reader.bezel / half],
    [displayX, reader.mountY + (faceHeight - reader.displayHeight) * half - reader.bezel, readerZ], false)
  const [slotDepth, slotHeight, slotWidth] = reader.slot
  addBox(stall, palette.showerReaderFace, [slotDepth, slotHeight, slotWidth],
    [displayX + reader.panelDepth, reader.mountY - reader.slotBelowCenter, readerZ], false).name = '校园卡卡槽'
  const indicator = addBox(stall, palette.showerReaderDisplay, [reader.panelDepth, reader.lightSize, reader.lightSize],
    [displayX, reader.mountY - faceHeight * half + reader.bezel + reader.lightSize * half, readerZ], false)
  indicator.name = '校园卡卡槽指示灯'

  const wires = new Group()
  const basketX = right - basket.depth * half
  const basketZ = -basket.inset
  const { wire } = basket
  for (let index = zero; index <= basket.widthIntervals; index += one) {
    const z = basketZ + (index / basket.widthIntervals - half) * basket.width
    addBox(wires, palette.steel, [basket.depth, wire, wire], [basketX, basket.bottom, z], false)
    addBox(wires, palette.steel, [wire, basket.height, wire],
      [right - basket.depth, basket.bottom + basket.height * half, z], false)
  }
  for (let index = zero; index <= basket.depthIntervals; index += one) {
    const x = basketX + (index / basket.depthIntervals - half) * basket.depth
    addBox(wires, palette.steel, [wire, wire, basket.width], [x, basket.bottom, basketZ], false)
    for (const side of [-one, one]) {
      addBox(wires, palette.steel, [wire, basket.height, wire],
        [x, basket.bottom + basket.height * half, basketZ + side * basket.width * half], false)
    }
  }
  const rimY = basket.bottom + basket.height
  addBox(wires, palette.steel, [wire, wire, basket.width], [right - basket.depth, rimY, basketZ], false)
  for (const side of [-one, one]) {
    addBox(wires, palette.steel, [basket.depth, wire, wire],
      [basketX, rimY, basketZ + side * basket.width * half], false)
  }
  const wireGeometries = (wires.children as Mesh[]).map(({ geometry, position }) =>
    geometry.translate(position.x, position.y, position.z))
  const mesh = new Mesh(mergeGeometries(wireGeometries), palette.steel)
  for (const geometry of wireGeometries) geometry.dispose()
  mesh.name = '洗漱用品篮'
  stall.add(mesh)
}

export function buildShowerInterior() {
  const group = new Group()
  const { curtains, lockers, vanity, switches, ceilingLights, bench, stallLayout } = room.amenities.shower
  const { entrance, stall } = curtains
  const { countPerSide, fit } = stallLayout
  const { clearHeight, wallThickness } = room.room.shell
  const innerEdge = fit.aisleWidth * half
  const outerEdge = halfWidth - wallThickness
  const backZ = -halfDepth + fit.endClearance
  const rowLength = countPerSide * fit.pitch
  const rowFront = backZ + rowLength

  // 入口帘子
  const fabric = new PlaneGeometry(entrance.width, entrance.height, entrance.meshSegments)
  const vertices = fabric.attributes.position
  for (let index = zero; index < vertices.count; index += one) {
    const across = vertices.getX(index) / entrance.width + half
    const hanging = half - vertices.getY(index) / entrance.height
    const fold = Math.sin(across * entrance.folds * Math.PI / half)
    vertices.setZ(index, entrance.foldDepth * fold * hanging)
  }
  fabric.computeVertexNormals()
  const entryCurtain = new Mesh(fabric, getShowerEntryMaterial())
  entryCurtain.name = '淋浴间入口帘'
  const entryZ = halfDepth + entrance.offsetBeyondDoor
  entryCurtain.position.set(zero, entrance.bottom + entrance.height * half, entryZ)
  group.add(entryCurtain)
  const { rail } = entrance
  addBox(group, palette.frame, [rail.width, rail.height, rail.depth],
    [zero, entrance.bottom + entrance.height + rail.height * half,
      entryZ], false)

  // 储物柜靠右墙，柜门朝向后窗。
  const lockerSpan = lockers.columns * lockers.width + (lockers.columns - one) * lockers.gap
  const firstLockerX = outerEdge - lockers.wallGap - lockerSpan + lockers.width * half
  const lockerFront = lockers.centerZ - lockers.depth * half
  const doorFace = lockerFront - lockers.doorDepth
  for (let column = zero; column < lockers.columns; column += one) {
    const x = firstLockerX + column * (lockers.width + lockers.gap)
    const lockX = x + lockers.width * half - lockers.lockOffset
    for (let row = zero; row < lockers.rows; row += one) {
      const y = lockers.bottom + lockers.height * half + row * (lockers.height + lockers.gap)
      addBox(group, palette.lockerBody, [lockers.width, lockers.height, lockers.depth],
        [x, y, lockers.centerZ], false)
      addBox(group, palette.lockerDoor,
        [lockers.width - lockers.doorInset, lockers.height - lockers.doorInset, lockers.doorDepth],
        [x, y, lockerFront - lockers.doorDepth * half], false)
      addBox(group, palette.lockerBody, [lockers.lockWidth, lockers.lockHeight, lockers.lockDepth],
        [lockX, y, doorFace - lockers.lockDepth * half], false)
      addBox(group, palette.steel, [lockers.pullWidth, lockers.pullHeight, lockers.pullDepth],
        [lockX, y, doorFace - lockers.lockDepth - lockers.pullDepth * half], false)
    }
  }

  // 长椅的长边贴住右排隔间靠入口的端板。
  const benchX = outerEdge - bench.length * half
  const benchZ = rowFront + (fit.dividerThickness + bench.depth) * half
  const benchTop = new Group()
  benchTop.name = '换衣长椅'
  benchTop.position.set(benchX, bench.height, benchZ)
  group.add(benchTop)
  const benchLegHeight = bench.height - bench.slatThickness
  const slatWidth = (bench.depth - (bench.slats - one) * bench.slatGap) / bench.slats
  for (let slat = zero; slat < bench.slats; slat += one) {
    const z = benchZ + (slat - (bench.slats - one) * half) * (slatWidth + bench.slatGap)
    addBox(group, palette.lockerDoor, [bench.length, bench.slatThickness, slatWidth],
      [benchX, bench.height - bench.slatThickness * half, z], false)
  }
  for (const sign of [-one, one]) {
    const x = benchX + sign * (bench.length * half - bench.legInset)
    addBox(group, palette.frame, [bench.legWidth, benchLegHeight, bench.depth],
      [x, benchLegHeight * half, benchZ], false)
  }

  // 左墙的不锈钢台面、镜子、双联开关和插座。
  const leftWall = -halfWidth + wallThickness
  const counterX = leftWall + vanity.wallGap + vanity.depth * half
  const supportHeight = vanity.height - vanity.topThickness
  addBox(group, palette.steel, [vanity.depth, vanity.topThickness, vanity.width],
    [counterX, vanity.height - vanity.topThickness * half, vanity.centerZ], false)
  for (const sign of [-one, one]) {
    const z = vanity.centerZ + sign * (vanity.width - vanity.supportThickness) * half
    addBox(group, palette.frame, [vanity.depth, supportHeight, vanity.supportThickness],
      [counterX, supportHeight * half, z], false)
  }
  const mirrorY = vanity.mirrorBottom + vanity.mirrorHeight * half
  const border = vanity.frameBorder + vanity.frameBorder
  addBox(group, palette.frame, [vanity.frameDepth, vanity.mirrorHeight + border, vanity.mirrorWidth + border],
    [leftWall + vanity.frameDepth * half, mirrorY, vanity.centerZ], false)
  const mirror = new Reflector(new PlaneGeometry(vanity.mirrorWidth, vanity.mirrorHeight), {
    color: palette.showerMirrorTint,
    textureWidth: vanity.reflectionResolution,
    textureHeight: vanity.reflectionResolution,
  })
  mirror.position.set(leftWall + vanity.frameDepth + vanity.faceOffset, mirrorY, vanity.centerZ)
  mirror.rotation.y = Math.PI * half
  group.add(mirror)

  for (const [y, z] of [[switches.switchY, switches.switchZ], [switches.outletY, switches.outletZ]]) {
    addBox(group, palette.showerSwitch, [switches.depth, switches.faceHeight, switches.faceWidth],
      [leftWall + switches.depth * half, y, z], false)
  }
  for (const sign of [-one, one]) {
    addBox(group, palette.frame, [switches.rockerDepth, switches.rockerHeight, switches.rockerWidth],
      [leftWall + switches.depth + switches.rockerDepth * half,
        switches.switchY, switches.switchZ + sign * switches.rockerOffset], false)
    addBox(group, palette.vent, [switches.rockerDepth, switches.slotHeight, switches.slotWidth],
      [leftWall + switches.depth, switches.outletY, switches.outletZ + sign * switches.slotOffset], false)
  }

  // 灯具紧贴吊顶，窄边框内是白色扩散板。
  const { size, housingDepth, diffuserDepth, rimWidth, positions } = ceilingLights
  const diffuserSize = size - rimWidth - rimWidth
  for (const [x, z] of positions) {
    addBox(group, palette.frame, [size, housingDepth, size],
      [x, clearHeight - housingDepth * half, z], false)
    addBox(group, palette.showerDiffuser, [diffuserSize, diffuserDepth, diffuserSize],
      [x, clearHeight - housingDepth - diffuserDepth * half, z], false)
  }

  // 两排隔间朝向同一条中间过道，过道一直通到后窗。
  const stallDepth = outerEdge - innerEdge
  const rowCenter = backZ + rowLength * half
  const opening = fit.pitch - fit.dividerThickness
  const fabricWidth = opening - fit.curtainSideGap / half
  const railRadius = fit.railStock * half
  const railHeight = stall.bottom + stall.height + railRadius
  const stallRail = new CylinderGeometry(railRadius, railRadius, rowLength, stall.ringSegments)
  stallRail.rotateX(Math.PI * half)
  const rings = new TorusGeometry(stall.ringRadius, stall.ringWire, stall.ringTubeSegments, stall.ringSegments)
  rings.rotateY(Math.PI * half)
  const headGeometry = new CylinderGeometry(fit.headRadius, fit.headRadius, fit.headThickness, fit.headSegments)
  addBoxBetween(group, palette.wetFloor, [-halfWidth, zero, -halfDepth],
    [halfWidth, fit.floorThickness, halfDepth], false)
  for (const sign of [-one, one]) {
    const x = sign * (innerEdge + stallDepth * half)
    const rod = new Mesh(stallRail, palette.steel)
    rod.position.set(sign * innerEdge, railHeight, rowCenter)
    group.add(rod)
    addBox(group, palette.vent, [fit.drainWidth, fit.drainHeight, rowLength],
      [sign * (outerEdge - fit.drainWidth), fit.floorThickness + fit.drainHeight * half, rowCenter], false)

    for (let index = zero; index <= countPerSide; index += one) {
      addBox(group, palette.frame, [stallDepth, fit.dividerHeight, fit.dividerThickness],
        [x, fit.dividerHeight * half, backZ + index * fit.pitch], false)
    }
    for (let index = zero; index < countPerSide; index += one) {
      const z = backZ + (index + half) * fit.pitch
      const head = new Mesh(headGeometry, palette.steel)
      head.name = '隔间花洒'
      head.position.set(zero, fit.headHeight, -stallDepth * half)
      const pipeBottom = fit.headHeight + fit.headThickness * half
      addBox(group, palette.steel, [fit.pipeStock, clearHeight - pipeBottom, fit.pipeStock],
        [x, (clearHeight + pipeBottom) * half, z], false)
      const compartment = new Group()
      if (sign === one && index === countPerSide - one) compartment.name = '长椅旁淋浴隔间'
      compartment.position.set(sign * innerEdge, zero, z)
      compartment.rotation.y = -sign * Math.PI * half
      compartment.add(head)
      const curtain = buildStallCurtain(fabricWidth, rings, railRadius)
      curtain.position.y = stall.bottom + stall.height * half
      compartment.add(curtain)
      addStallFixtures(compartment, opening)
      group.add(compartment)
    }
  }

  return group
}

let renderingLaundryMirror = false

function buildLaundryMirror(length: number) {
  const { mirrorHeight, mirrorResolution, mirrorRange } = room.amenities.laundry.sink
  const mirror = new Reflector(new PlaneGeometry(length, mirrorHeight), {
    color: palette.laundryMirrorTint,
    textureWidth: mirrorResolution,
    textureHeight: mirrorResolution,
  })
  mirror.name = '洗衣间长镜'
  const mirrorPosition = new Vector3()
  const cameraPosition = new Vector3()
  const renderReflection = mirror.onBeforeRender
  mirror.onBeforeRender = (...args) => {
    if (renderingLaundryMirror) return
    mirror.getWorldPosition(mirrorPosition)
    args[2].getWorldPosition(cameraPosition)
    if (mirrorPosition.distanceToSquared(cameraPosition) > mirrorRange * mirrorRange) return
    renderingLaundryMirror = true
    try {
      renderReflection.apply(mirror, args)
    } finally {
      renderingLaundryMirror = false
    }
  }
  return mirror
}

function addHangingLaundry(group: Group) {
  const { one } = room.constants
  const { clothes, height, spacing, segments } = room.amenities.laundry.dryingRails
  const { hookRadius, wireRadius, hangerWidth, hangerDrop, hangerCrown, thickness, drape } = clothes
  const hook = new TorusGeometry(hookRadius, wireRadius, segments, segments, Math.PI * (one + half))
  const shoulder = hangerWidth * half
  const points = [
    new Vector3(zero, -hookRadius, zero),
    new Vector3(zero, -hangerCrown, zero),
    new Vector3(-shoulder, -hangerDrop, zero),
    new Vector3(shoulder, -hangerDrop, zero),
    new Vector3(zero, -hangerCrown, zero),
  ]
  const hangerPath = new CurvePath<Vector3>()
  for (let index = one; index < points.length; index += one) {
    hangerPath.add(new LineCurve3(points[index - one], points[index]))
  }
  const hanger = new TubeGeometry(hangerPath, segments, wireRadius, segments)

  for (const garment of clothes.items) {
    const railX = garment.side * spacing * half
    const outfit = new Group()
    outfit.name = '衣架与晾晒衣物'
    outfit.position.set(railX, height, garment.z)
    outfit.rotation.y = MathUtils.degToRad(garment.yaw)
    outfit.add(new Mesh(hook, palette.frame), new Mesh(hanger, palette.frame))

    const outline = clothes.outlines[garment.kind as keyof typeof clothes.outlines]
    const shape = new Shape(outline.map(([x, y]) => new Vector2(x * garment.width, -y * garment.height)))
    const fabric = new ExtrudeGeometry(shape, { depth: thickness, bevelEnabled: false })
    const vertices = fabric.attributes.position
    for (let index = zero; index < vertices.count; index += one) {
      const x = vertices.getX(index) / garment.width
      const y = vertices.getY(index) / garment.height
      const folds = Math.sin((x * segments + y) * Math.PI * half)
      vertices.setZ(index, vertices.getZ(index) - thickness * half + folds * drape * -y)
    }
    fabric.computeVertexNormals()
    const cloth = new Mesh(fabric, palette.dryingCloth[garment.color])
    cloth.name = '晾晒衣物'
    cloth.position.y = -hangerDrop
    outfit.add(cloth)
    group.add(outfit)
  }
}

export function buildLaundryInterior(mirrored = false) {
  const group = new Group()
  const { fit, sink, washer, dryingRails } = room.amenities.laundry
  const { clearHeight, wallThickness } = room.room.shell
  const { one } = room.constants
  const passageStart = fit.passageCenterZ - fit.passageWidth * half
  const passageEnd = fit.passageCenterZ + fit.passageWidth * half
  const wallX = -halfWidth - fit.partitionThickness * half
  addBoxBetween(group, palette.tile, [wallX, zero, -halfDepth],
    [wallX + fit.partitionThickness, clearHeight, passageStart], false)
  addBoxBetween(group, palette.tile, [wallX, zero, passageEnd],
    [wallX + fit.partitionThickness, clearHeight, halfDepth], false)
  addBoxBetween(group, palette.tile, [wallX, fit.passageHeight, passageStart],
    [wallX + fit.partitionThickness, clearHeight, passageEnd], false)
  const { signWidth, signHeight } = room.door.stair
  const sign = addSign(group, '卫生间', signWidth, signHeight,
    [wallX + fit.partitionThickness + room.door.numberPlate.projection,
      fit.passageHeight + signHeight, fit.passageCenterZ])
  if (sign) {
    sign.rotation.y = Math.PI * half
    if (mirrored) sign.scale.x = -one
  }
  addBox(group, palette.wetFloor, [width / half, fit.tileHeight, depth],
    [-halfWidth, fit.tileHeight * half, zero], false)
  const lightGeometry = new CylinderGeometry(fit.ceilingLightRadius, fit.ceilingLightRadius,
    fit.ceilingLightDepth, washer.segments)
  for (const x of [zero, -width]) {
    for (const z of fit.ceilingLightZ) {
      const light = new Mesh(lightGeometry, palette.showerDiffuser)
      light.position.set(x, clearHeight - fit.ceilingLightDepth * half, z)
      group.add(light)
    }
  }

  for (const side of [-one, one]) {
    const sinkStart = side < zero ? sink.leftStart : sink.rightStart
    const length = sinkStart - sink.endZ
    const centerZ = (sinkStart + sink.endZ) * half
    const exposedWallX = halfWidth - (side < zero ? fit.partitionThickness * half : wallThickness)
    const sinkX = halfWidth - sink.depth * half
    const basinY = sink.height - sink.bowlDepth
    addBox(group, palette.steel, [sink.depth, sink.edge, length],
      [side * sinkX, basinY, centerZ], false)
    addBox(group, palette.vent, [sink.drainWidth, sink.drainThickness, sink.drainDepth],
      [side * sinkX, basinY + sink.edge * half, centerZ], false)
    for (const offset of [-half, zero, half]) {
      addBox(group, palette.steel, [sink.drainWidth, sink.drainThickness, sink.drainThickness],
        [side * sinkX, basinY + (sink.edge + sink.drainThickness) * half, centerZ + offset * sink.drainDepth], false)
    }
    for (const edge of [-one, one]) {
      addBox(group, palette.steel, [sink.edge, sink.bowlDepth, length],
        [side * sinkX + edge * (sink.depth - sink.edge) * half, basinY + sink.bowlDepth * half, centerZ], false)
      const z = centerZ + edge * (length - sink.edge) * half
      addBox(group, palette.steel, [sink.depth, sink.bowlDepth, sink.edge],
        [side * sinkX, basinY + sink.bowlDepth * half, z], false)
      addBox(group, palette.tile, [sink.depth - sink.edge, basinY, sink.support],
        [side * sinkX, basinY * half, z], false)
    }
    const mirror = buildLaundryMirror(length)
    mirror.position.set(side * (exposedWallX - sink.mirrorStandOff),
      sink.height + sink.mirrorGap + sink.mirrorHeight * half, centerZ)
    mirror.rotation.y = -side * Math.PI * half
    group.add(mirror)
    for (let tap = zero; tap < sink.tapCount; tap += one) {
      const z = sink.endZ + (tap + half) * length / sink.tapCount
      const x = exposedWallX - sink.tapStock
      const upright = new Mesh(new CylinderGeometry(sink.tapStock * half, sink.tapStock * half,
        sink.tapHeight, sink.screenSegments), palette.steel)
      upright.position.set(side * x, sink.height + sink.tapHeight * half, z)
      const spout = new Mesh(new CylinderGeometry(sink.tapStock * half, sink.tapStock * half,
        sink.tapReach, sink.screenSegments), palette.steel)
      spout.rotation.z = Math.PI * half
      spout.position.set(side * (x - sink.tapReach * half), sink.height + sink.tapHeight, z)
      group.add(upright, spout)
    }

    const washerX = washer.pairCenterX + side * (washer.width + washer.gap) * half
    const washerFace = -halfDepth + washer.backClearance + washer.depth
    addBox(group, palette.appliance, [washer.width, washer.height, washer.depth],
      [washerX, washer.height * half, washerFace - washer.depth * half])
    const opening = new Mesh(new CylinderGeometry(washer.glassRadius, washer.glassRadius,
      washer.faceDepth, washer.segments), palette.vent)
    opening.rotation.x = Math.PI * half
    opening.position.set(washerX, washer.windowCenterY, washerFace)
    group.add(opening)
    const lid = new Group()
    lid.name = side === one ? '右侧洗衣机门' : '左侧洗衣机门'
    lid.position.set(washerX - washer.ringRadius, washer.windowCenterY, washerFace + washer.faceDepth)
    group.add(lid)
    for (const [radius, material, offset] of [
      [washer.ringRadius, palette.frame, half], [washer.glassRadius, palette.washerDoorGlass, one],
    ] as const) {
      const drum = new Mesh(new CylinderGeometry(radius, radius, washer.faceDepth, washer.segments), material)
      drum.rotation.x = Math.PI * half
      drum.position.set(washer.ringRadius, zero, washer.faceDepth * offset)
      lid.add(drum)
    }
    const bezel = new Mesh(new TorusGeometry(washer.ringRadius - washer.bezelRadius,
      washer.bezelRadius, sink.screenSegments, washer.segments), palette.steel)
    bezel.position.set(washer.ringRadius, zero, washer.faceDepth)
    lid.add(bezel)
    const grip = addBox(lid, palette.steel, [washer.faceDepth, washer.faceDepth + washer.faceDepth, washer.faceDepth],
      [washer.ringRadius + washer.glassRadius, zero, washer.faceDepth + washer.faceDepth], false)
    grip.name = '洗衣机门把手'
    addBox(group, palette.frame, [washer.controlsWidth, washer.controlsHeight, washer.faceDepth],
      [washerX, washer.height - washer.controlsHeight, washerFace], false)
    const controlsY = washer.height - washer.controlsHeight
    const displayX = washerX - washer.controlsWidth * half + washer.displayWidth
    addBox(group, palette.vent, [washer.displayWidth, washer.displayHeight, washer.faceDepth],
      [displayX, controlsY, washerFace + washer.faceDepth * half], false)
    addBox(group, palette.washerDisplay, [washer.indicatorWidth, washer.displayHeight * half, washer.faceDepth * half],
      [displayX, controlsY, washerFace + washer.faceDepth], false)
    const dial = new Mesh(new CylinderGeometry(washer.dialRadius, washer.dialRadius,
      washer.faceDepth, washer.segments), palette.steel)
    dial.rotation.x = Math.PI * half
    dial.name = side === one ? '右侧洗衣机旋钮' : '左侧洗衣机旋钮'
    dial.position.set(washerX + washer.controlsWidth * half - washer.dialRadius,
      controlsY, washerFace + washer.faceDepth)
    group.add(dial)
  }

  const { radius, length, height, spacing, hangerRadius, hangerInset, segments } = dryingRails
  const pipeGeometry = new CylinderGeometry(radius, radius, length, segments)
  const hangerHeight = clearHeight - height
  const hangerGeometry = new CylinderGeometry(hangerRadius, hangerRadius, hangerHeight, segments)
  for (const side of [-one, one]) {
    const x = side * spacing * half
    const pipe = new Mesh(pipeGeometry, palette.steel)
    pipe.name = '晾衣杆'
    pipe.rotation.x = Math.PI * half
    pipe.position.set(x, height, zero)
    group.add(pipe)
    for (const end of [-one, one]) {
      const hanger = new Mesh(hangerGeometry, palette.steel)
      hanger.position.set(x, height + hangerHeight * half, end * (length * half - hangerInset))
      group.add(hanger)
    }
  }
  addHangingLaundry(group)

  const toilet = buildToiletRows(mirrored)
  toilet.position.x = -width
  group.add(toilet)
  return group
}

function buildToiletRows(mirrored: boolean) {
  const group = new Group()
  group.name = '厕所间'
  const { toilet: t, fit } = room.amenities.laundry
  const { one } = room.constants
  const stallFront = -halfWidth + t.stallDepth
  const platformTop = fit.tileHeight + t.platformHeight
  const panelBottom = platformTop + t.bottomGap
  const rowLength = t.pitch * t.count
  const rowCenter = t.rowBackZ + rowLength * half
  const dividerCenter = -halfWidth + t.stallDepth * half
  const pipeX = -halfWidth + t.overheadPipeInset
  const overhead = new Mesh(new CylinderGeometry(t.overheadPipeRadius, t.overheadPipeRadius,
    rowLength, t.profileSegments), palette.conduit)
  overhead.rotation.x = Math.PI * half
  overhead.position.set(pipeX, t.overheadPipeHeight, rowCenter)
  group.add(overhead)
  const drop = new CylinderGeometry(t.overheadPipeRadius, t.overheadPipeRadius, t.dropPipeLength, t.profileSegments)
  addBox(group, palette.tile, [t.stallDepth, t.platformHeight, rowLength],
    [dividerCenter, platformTop - t.platformHeight * half, rowCenter], false)
  addBox(group, palette.steel, [t.railStock, t.railStock, rowLength],
    [stallFront, panelBottom + t.doorHeight + t.railStock, rowCenter], false)

  const bowlProfile = [
    new Vector2(zero, zero), new Vector2(t.rimScale, zero), new Vector2(one, one),
    new Vector2(t.rimScale, one), new Vector2(t.drainScale, half), new Vector2(zero, half),
  ]
  const bowlGeometry = new LatheGeometry(bowlProfile, t.profileSegments)
  for (let index = zero; index <= t.count; index += one) {
    const z = t.rowBackZ + index * t.pitch
    addBox(group, palette.frame, [t.stallDepth, t.doorHeight, t.divider],
      [dividerCenter, panelBottom + t.doorHeight * half, z], false)
    addBox(group, palette.steel, [t.railStock, t.bottomGap, t.railStock],
      [stallFront, platformTop + t.bottomGap * half, z], false)
  }
  for (let index = zero; index < t.count; index += one) {
    const z = t.rowBackZ + (index + half) * t.pitch
    const branch = new Mesh(drop, palette.conduit)
    branch.position.set(pipeX, t.overheadPipeHeight + t.dropPipeLength * half, z)
    group.add(branch)
    const pan = new Mesh(bowlGeometry, palette.band)
    pan.name = '蹲便器'
    pan.scale.set(t.squatLength * half, t.squatDepth, t.squatWidth * half)
    pan.position.set(dividerCenter, platformTop, z)
    group.add(pan)

    const door = new Group()
    const span = t.pitch - t.divider - t.doorGap
    const open = -Math.PI * half
    door.name = 'door'
    door.position.set(stallFront, panelBottom, z - span * half)
    door.rotation.y = index === zero ? open : zero
    door.userData.door = { open, closed: zero }
    addBox(door, palette.lockerDoor, [t.divider, t.doorHeight, span],
      [zero, t.doorHeight * half, span * half], false)
    addBox(door, palette.steel, [t.pull, t.pullHeight, t.pull],
      [t.divider * half, t.pullY, span - t.pull], false)
    for (const y of t.hingeOffsets) {
      addBox(door, palette.steel, [t.divider, t.hingeHeight, t.hingeWidth],
        [t.divider * half, y, t.hingeWidth * half], false)
    }
    const label = addSign(door, String(t.count - index), room.door.numberPlate.height,
      room.door.numberPlate.height, [t.divider * half + room.door.numberPlate.projection,
        (t.doorHeight + t.pullY) * half, span * half])
    if (label) {
      label.rotation.y = Math.PI * half
      if (mirrored) label.scale.x = -one
    }
    group.add(door)
  }

  const { trough } = t
  const span = trough.startZ - trough.endZ
  const middleZ = (trough.startZ + trough.endZ) * half
  const front = halfWidth - trough.depth
  const bed = fit.tileHeight + trough.bedHeight
  const curbTop = fit.tileHeight + trough.curbHeight
  const channel = new Group()
  channel.name = '通长尿槽'
  addBoxBetween(channel, palette.tile, [front, fit.tileHeight, trough.endZ],
    [front + trough.curbWidth, curbTop, trough.startZ], false)
  addBoxBetween(channel, palette.tile, [front + trough.curbWidth, fit.tileHeight, trough.endZ],
    [halfWidth, bed, trough.startZ], false)
  for (const z of [trough.startZ - trough.screenThickness * half, trough.endZ + trough.screenThickness * half]) {
    addBox(channel, palette.tile, [trough.depth, trough.screenHeight, trough.screenThickness],
      [halfWidth - trough.depth * half, fit.tileHeight + trough.screenHeight * half, z], false)
  }
  const pipe = new Mesh(new CylinderGeometry(trough.pipeRadius, trough.pipeRadius,
    span - trough.screenThickness, t.profileSegments), palette.steel)
  pipe.rotation.x = Math.PI * half
  pipe.position.set(halfWidth - trough.pipeOffset, fit.tileHeight + trough.pipeHeight, middleZ)
  channel.add(pipe)
  const drain = new Mesh(new CylinderGeometry(trough.drainRadius, trough.drainRadius,
    trough.drainThickness, t.profileSegments), palette.vent)
  drain.position.set(halfWidth - trough.pipeOffset, bed + trough.drainThickness * half,
    trough.endZ + trough.screenThickness + trough.drainRadius)
  channel.add(drain)
  group.add(channel)
  return group
}

const stair = room.amenities.stairwell.fit
const stairZ = halfDepth - stair.frontLandingDepth

export function buildStairLanding(top: boolean) {
  const group = new Group()
  group.name = '楼层平台'
  addBoxBetween(group, palette.floor, [-halfWidth, -stair.landingSlab, stairZ],
    [halfWidth, zero, halfDepth], false)
  const gapEdge = halfWidth - stair.flightWidth
  addStairRail(group, [top ? -halfWidth : -gapEdge, zero, stairZ], [gapEdge, zero, stairZ])
  const sideX = -halfWidth + room.room.shell.wallThickness
  const landingZ = (stairZ + halfDepth) * half
  addBox(group, palette.skirting, [stair.stringerDepth, stair.landingSkirtingHeight, stair.frontLandingDepth],
    [sideX, stair.landingSkirtingHeight * half, landingZ], false)
  return group
}

function addStairRail(group: Group, start: [number, number, number], end: [number, number, number]) {
  const [startX, startY, startZ] = start
  const [endX, endY, endZ] = end
  const dx = endX - startX
  const dy = endY - startY
  const dz = endZ - startZ
  const length = Math.hypot(dx, dy, dz)
  const rail = addBox(group, palette.handrail, [stair.handrailWidth, stair.handrailHeight, length],
    [(startX + endX) * half, (startY + endY) * half + stair.railHeight, (startZ + endZ) * half], false)
  rail.rotation.order = 'YXZ'
  rail.rotation.y = Math.atan2(dx, dz)
  rail.rotation.x = -Math.atan2(dy, Math.hypot(dx, dz))
  const intervals = Math.ceil(Math.hypot(dx, dz) / (stair.tread * half))
  for (let index = zero; index <= intervals; index += room.constants.one) {
    const fraction = index / intervals
    addBox(group, palette.frame, [stair.postStock, stair.railHeight, stair.postStock],
      [startX + dx * fraction, startY + dy * fraction + stair.railHeight * half, startZ + dz * fraction], false)
  }
}

export function buildStairInterior() {
  const group = new Group()
  group.name = '层间双跑楼梯'
  const { one } = room.constants
  const switchbackY = floorHeight * half
  const switchbackZ = stairZ - stair.stepsPerFlight * stair.tread
  const rise = switchbackY / stair.stepsPerFlight
  addBoxBetween(group, palette.floor, [-halfWidth, switchbackY - stair.landingSlab, -halfDepth],
    [halfWidth, switchbackY, switchbackZ], false)

  for (const direction of [-one, one]) {
    const fromZ = direction < zero ? stairZ : switchbackZ
    const fromY = direction < zero ? zero : switchbackY
    const startX = direction < zero ? -halfWidth : halfWidth - stair.flightWidth
    const railX = direction < zero ? startX + stair.flightWidth - stair.postStock * half
      : startX + stair.postStock * half
    const run = stair.stepsPerFlight * stair.tread
    const wallX = direction * (halfWidth - room.room.shell.wallThickness)
    const stringer = addBox(group, palette.skirting,
      [stair.stringerDepth, stair.stringerHeight, Math.hypot(run, switchbackY)],
      [wallX, fromY + switchbackY * half + stair.stringerHeight * half, fromZ + direction * run * half], false)
    stringer.rotation.x = -direction * Math.atan2(switchbackY, run)
    for (let index = zero; index < stair.stepsPerFlight; index += one) {
      const edgeZ = fromZ + direction * index * stair.tread
      const y = fromY + (index + one) * rise
      addBox(group, palette.floor, [stair.flightWidth, rise + stair.stepSlab, stair.tread],
        [startX + stair.flightWidth * half, y - (rise + stair.stepSlab) * half,
          edgeZ + direction * stair.tread * half], false)
      addBox(group, palette.steel, [stair.flightWidth - stair.nosingInset, stair.nosingThickness, stair.nosingWidth],
        [startX + stair.flightWidth * half, y + stair.nosingThickness * half,
          edgeZ + direction * stair.nosingWidth * half], false)
      const tapeWidth = (stair.nosingWidth - stair.nosingBorder / half - stair.nosingDivider) * half
      for (const lane of [-one, one]) {
        const offset = stair.nosingWidth * half + lane * (tapeWidth + stair.nosingDivider) * half
        addBox(group, palette.nosing, [stair.flightWidth - stair.nosingInset - stair.nosingBorder / half,
          stair.nosingThickness * half, tapeWidth],
        [startX + stair.flightWidth * half, y + stair.nosingThickness + stair.nosingThickness * half * half,
          edgeZ + direction * offset], false)
      }
    }
    addStairRail(group, [railX, fromY + rise, fromZ],
      [railX, fromY + switchbackY, fromZ + direction * stair.stepsPerFlight * stair.tread])
  }
  const leftRail = -halfWidth + stair.flightWidth - stair.postStock * half
  addStairRail(group, [leftRail, switchbackY, switchbackZ], [-leftRail, switchbackY, switchbackZ])
  return group
}

import { BoxGeometry, Group, InstancedMesh, MathUtils, Matrix4, Mesh,
  CanvasTexture, SRGBColorSpace, type MeshStandardMaterial } from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import room from '../data/room.json' with { type: 'json' }
import { palette } from '../palette.ts'
import { addBox, addBoxBetween } from './box.ts'
import { buildSlidingCurtain } from './sliding-curtain.ts'
import { buildBlanket, buildDeskItems, buildDrawerItems, buildTowels } from './dorm-items.ts'

const { zero, one, half } = room.constants
const { bed, bedRow, ladder, desk, wardrobe, cornerShelves, entryCabinet, chair, bedCurtain } = room.furniture
const { bedLength } = bedRow
const bedding = bed.bedding
const mattressGeometry = new RoundedBoxGeometry(bed.size.width - bedding.sideInset / half,
  bedding.mattressHeight, bedLength - bedding.endInset / half, bedding.roundSegments, bedding.mattressRadius)
const pillowGeometry = new RoundedBoxGeometry(bedding.pillowWidth, bedding.pillowHeight,
  bedding.pillowLength, bedding.roundSegments, bedding.pillowRadius)
const braceGeometry = new BoxGeometry(bed.size.width - bed.parts.post / half,
  bedding.crossBraceHeight, bedding.crossBraceWidth)

export type StorageMotion = { axis: 'slide' | 'swing'; open: number }

function movingStorage(parent: Group, name: string, motion: StorageMotion) {
  const group = new Group()
  group.name = name
  group.userData.storage = motion
  parent.add(group)
  return group
}

function buildBedCurtain(wardrobeEnd: number) {
  const group = new Group()
  group.name = '上铺床帘'
  group.scale.z = wardrobeEnd
  const { height, bottomAboveDeck, rodStock, frameClearance, foldDepth,
    wallSideClearance, endInset, ladderClearance } = bedCurtain
  const aisleX = bed.size.width * half + frameClearance + foldDepth
  const wallX = -bed.size.width * half - wallSideClearance
  const end = bedLength * half - endInset
  const span = aisleX - wallX
  const center = (wallX + aisleX) * half
  const bottom = bed.size.deckHeight + bottomAboveDeck
  const rodY = bottom + height + rodStock * half
  const railX = (bed.size.width - bed.parts.post) * half
  const railY = bed.size.deckHeight + bed.parts.railHeight - bed.parts.railStock * half
  const sides = [
    { name: '过道侧床帘', x: aisleX, z: zero, length: end / half, yaw: Math.PI * half },
    { name: '靠墙侧床帘', x: wallX, z: zero, length: end / half, yaw: -Math.PI * half },
    { name: '床头帘', x: center, z: end, length: span, yaw: zero },
    { name: '床尾帘', x: center, z: -end, length: span, yaw: zero },
  ]
  for (const side of sides) {
    const curtain = buildSlidingCurtain(side.name, side.length, palette.bedCurtain, bedCurtain)
    curtain.position.set(side.x, bottom + height * half, side.z)
    curtain.rotation.y = side.yaw
    curtain.children[zero].receiveShadow = true
    group.add(curtain)
    const rod = addBox(group, palette.rail, [side.length, rodStock, rodStock], [side.x, rodY, side.z], false)
    rod.rotation.y = side.yaw
  }
  const ladderMount = -bedLength * half + ladder.width + bed.parts.railStock + ladderClearance
  for (const [x, frameX, firstMount] of [[aisleX, railX, ladderMount], [wallX, -railX, -end]]) {
    for (const z of [firstMount, end]) {
      addBox(group, palette.rail, [Math.abs(x - frameX), rodStock, rodStock],
        [(x + frameX) * half, railY, z], false)
      addBox(group, palette.rail, [rodStock, rodY - railY, rodStock],
        [x, (railY + rodY) * half, z], false)
    }
  }
  return group
}

function buildBedFrame(wardrobeEnd: number) {
  const group = new Group()
  const { width, deckHeight } = bed.size
  const { post, frameHeight, deckThickness, railHeight, railStock, railSupportFractions } = bed.parts
  const side = width * half
  const end = bedLength * half
  const postX = side - post * half
  const postZ = end - post * half
  for (const x of [-postX, postX]) {
    for (const z of [-postZ, postZ]) {
      addBox(group, palette.frame, [post, deckHeight, post], [x, deckHeight * half, z])
    }
    addBox(group, palette.frame, [post, frameHeight, bedLength], [x, deckHeight - frameHeight * half, zero])
  }
  for (const z of [-postZ, postZ]) {
    addBox(group, palette.frame, [width - post - post, frameHeight, post],
      [zero, deckHeight - frameHeight * half, z])
    addBox(group, palette.frame, [width - post, railStock, railStock],
      [zero, deckHeight + railHeight - railStock * half, z])
    for (const x of [-postX, postX]) {
      addBox(group, palette.frame, [post, railHeight, post], [x, deckHeight + railHeight * half, z])
    }
  }
  addBox(group, palette.desk, [width - post - post, deckThickness, bedLength - post - post],
    [zero, deckHeight - deckThickness * half, zero])

  const braces = new InstancedMesh(braceGeometry, palette.frame, bedding.crossBraceCount)
  const braceMatrix = new Matrix4()
  for (let i = zero; i < bedding.crossBraceCount; i += one) {
    const z = (i + one) * bedLength / (bedding.crossBraceCount + one) - end
    braces.setMatrixAt(i, braceMatrix.makeTranslation(zero, deckHeight - deckThickness - bedding.crossBraceHeight * half, z))
  }
  const mattress = new Mesh(mattressGeometry, palette.mattress)
  mattress.position.y = deckHeight + bedding.mattressHeight * half
  mattress.receiveShadow = true
  const pillow = new Mesh(pillowGeometry, palette.pillow)
  pillow.position.set(zero, deckHeight + bedding.mattressHeight + bedding.pillowHeight * half,
    wardrobeEnd * (end - bedding.pillowInset))
  pillow.receiveShadow = true
  group.add(braces, mattress, pillow, buildBlanket(wardrobeEnd))

  const railTop = deckHeight + railHeight
  const railStart = -end + ladder.width + railStock
  const railEnd = end - railStock * half
  const railSpan = railEnd - railStart
  addBox(group, palette.frame, [railStock, railStock, railSpan],
    [postX, railTop - railStock * half, (railStart + railEnd) * half * wardrobeEnd])
  addBox(group, palette.frame, [railStock, railStock, bedLength - railStock],
    [-postX, railTop - railStock * half, zero])
  for (const fraction of railSupportFractions) {
    addBox(group, palette.frame, [railStock, railHeight, railStock],
      [postX, deckHeight + railHeight * half,
        (railStart + railStock * half + (railSpan - railStock) * fraction) * wardrobeEnd])
    addBox(group, palette.frame, [railStock, railHeight, railStock],
      [-postX, deckHeight + railHeight * half,
        -end + railStock + (bedLength - railStock - railStock) * fraction])
  }
  return group
}

function buildLadder(wardrobeEnd: number) {
  const group = new Group()
  const { width, stock, rungDepth, rungHeights } = ladder
  const x = bed.size.width * half + rungDepth * half
  const z = -(bedLength - width) * half * wardrobeEnd
  for (const offset of [-half, half]) {
    addBox(group, palette.frame, [stock, bed.size.deckHeight, stock],
      [x, bed.size.deckHeight * half, z + offset * (width - stock)])
  }
  for (const height of rungHeights) {
    addBox(group, palette.rail, [rungDepth, stock, width - stock - stock], [x, height, z])
  }
  return group
}

function buildBook(depth: number, width: number, height: number, cover: MeshStandardMaterial,
  jacket?: MeshStandardMaterial) {
  const book = new Group()
  const { coverThickness, pageInset } = desk.books
  const innerHeight = height - coverThickness / half
  const spineSide = jacket ? one : -one
  addBox(book, cover, [depth, coverThickness, width], [zero, coverThickness * half, zero], false)
  const lidY = height - coverThickness * half
  if (jacket) {
    const lid = new Mesh(new BoxGeometry(depth, coverThickness, width),
      [cover, cover, jacket, cover, cover, cover])
    lid.position.y = lidY
    lid.receiveShadow = true
    book.add(lid)
  } else {
    addBox(book, cover, [depth, coverThickness, width], [zero, lidY, zero], false)
  }
  addBox(book, cover, [depth, innerHeight, coverThickness],
    [zero, height * half, spineSide * (width - coverThickness) * half], false)
  addBox(book, palette.bookPages, [depth - pageInset / half, innerHeight, width - coverThickness - pageInset],
    [zero, height * half, -spineSide * (coverThickness - pageInset) * half], false)
  return book
}

function buildBookStack() {
  const group = new Group()
  group.name = '桌面书堆'
  const { stack } = desk.books
  let bottom = zero
  for (const [index, { depth, width, height, yawDegrees }] of stack.entries()) {
    const cover = palette.bookCover[index % palette.bookCover.length]
    const book = buildBook(depth, width, height, cover)
    book.position.y = bottom
    book.rotation.y = MathUtils.degToRad(yawDegrees)
    group.add(book)
    bottom += height
  }
  return group
}

const bookStack = buildBookStack()

const textbookJackets = new Map<string, MeshStandardMaterial>()

function textbookJacket(title: string, cover: MeshStandardMaterial) {
  const existing = textbookJackets.get(title)
  if (existing) return existing
  if (typeof document === 'undefined') {
    textbookJackets.set(title, cover)
    return cover
  }

  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 320
  const context = canvas.getContext('2d')!
  context.fillStyle = cover.color.getStyle()
  context.fillRect(0, 0, canvas.width, canvas.height)
  context.fillStyle = '#f7f5ee'
  context.fillRect(20, 64, canvas.width - 40, 4)
  context.textAlign = 'center'
  context.font = 'bold 30px sans-serif'
  const [subject, edition] = title.split('（')
  context.fillText(subject, canvas.width / 2, 118, canvas.width - 40)
  context.font = '18px sans-serif'
  context.fillText(edition.replace('）', ''), canvas.width / 2, 156)
  context.strokeStyle = '#f7f5ee'
  context.globalAlpha = 0.65
  context.beginPath()
  context.moveTo(68, 254)
  context.bezierCurveTo(95, 175, 145, 282, 188, 209)
  context.stroke()

  const map = new CanvasTexture(canvas)
  map.colorSpace = SRGBColorSpace
  map.center.set(half, half)
  map.rotation = Math.PI * half
  map.anisotropy = room.views.lens.textureAnisotropy
  const jacket = palette.bookJacket.clone()
  jacket.map = map
  jacket.userData.noSnow = true
  textbookJackets.set(title, jacket)
  return jacket
}

function buildTextbooks() {
  const group = new Group()
  group.name = '桌面教材'
  const { covers, layout } = desk.books.textbooks
  for (const [index, entry] of layout.entries()) {
    const title = covers[entry.cover as keyof typeof covers].title
    const cover = palette.bookCover[index]
    const book = buildBook(entry.depth, entry.width, entry.height, cover, textbookJacket(title, cover))
    book.name = title
    book.position.z = entry.z
    book.rotation.y = MathUtils.degToRad(entry.yawDegrees)
    group.add(book)
  }
  return group
}

function buildDesk(withTextbooks: boolean, lampSide: boolean) {
  const group = new Group()
  const { length, depth, topHeight } = desk.size
  const { board, drawerHeight, drawerPullProjection, drawerPullHeight, drawerPullWidth,
    drawerDepth, drawerTravel, drawerStock, drawerClearance, shelfHeight, shelfDepth } = desk.parts
  const back = -bed.size.width * half + bed.parts.post
  const front = back + depth
  const end = length * half
  const underside = topHeight - board

  // 白色桌面
  addBoxBetween(group, palette.frame, [back, underside, -end], [front, topHeight, end])
  const books = withTextbooks ? buildTextbooks() : bookStack.clone()
  const offset = withTextbooks ? desk.books.textbooks.backOffset : desk.books.backOffset
  books.position.set(back + offset, topHeight, withTextbooks ? zero : end - desk.books.endOffset)
  const dailyItems = buildDeskItems(lampSide)
  dailyItems.position.set(back, topHeight, zero)
  group.add(books, dailyItems)

  // 柜侧立板止于桌面，让转角柜格朝书桌敞开。
  addBoxBetween(group, palette.frame, [back, zero, -end], [back + board, underside, end])
  addBoxBetween(group, palette.frame, [back, zero, -end], [front, shelfHeight, -end + board])
  addBoxBetween(group, palette.frame, [back, zero, end - board], [front, underside, end])

  // 横搁板在床端与同高的转角搁板对接。
  const shelf = addBoxBetween(group, palette.frame, [back + board, shelfHeight, -end],
    [back + shelfDepth, shelfHeight + board, end], false)
  shelf.name = '横搁板'

  const drawer = movingStorage(group, '书桌抽屉', { axis: 'slide', open: drawerTravel })
  const drawerEnd = end - board - drawerClearance
  const drawerBottom = underside - drawerHeight
  const drawerTop = underside - drawerClearance
  const drawerBack = front - drawerDepth
  const drawerFace = front - board
  addBoxBetween(drawer, palette.blue, [drawerFace, drawerBottom, -drawerEnd],
    [front, drawerTop, drawerEnd], false)
  addBox(drawer, palette.rail, [drawerPullProjection, drawerPullHeight, drawerPullWidth],
    [front + drawerPullProjection * half, underside - drawerHeight * half, zero], false)
  addBoxBetween(drawer, palette.cabinet, [drawerBack, drawerBottom, -drawerEnd],
    [drawerFace, drawerBottom + drawerStock, drawerEnd], false)
  for (const z of [-drawerEnd, drawerEnd - drawerStock]) {
    addBoxBetween(drawer, palette.cabinet, [drawerBack, drawerBottom + drawerStock, z],
      [drawerFace, drawerTop, z + drawerStock], false)
  }
  addBoxBetween(drawer, palette.cabinet, [drawerBack, drawerBottom + drawerStock, -drawerEnd + drawerStock],
    [drawerBack + drawerStock, drawerTop, drawerEnd - drawerStock], false)
  drawer.add(buildDrawerItems(drawerFace, drawerBottom + drawerStock))
  return group
}

function buildBedStorage(wardrobeEnd: number, withTextbooks: boolean, lampSide: boolean) {
  const group = new Group()
  group.name = '床柜一体'
  group.scale.z = wardrobeEnd
  const { deckHeight, width } = bed.size
  const { board, shelfHeight } = desk.parts
  const { depth } = wardrobe.parts
  const bedEnd = bedLength * half
  const deskEnd = bedEnd - wardrobe.size.length
  const closedCabinetStart = deskEnd + cornerShelves.length
  const closedCabinetLength = bedEnd - closedCabinetStart
  const underDeck = deckHeight - bed.parts.deckThickness
  const back = -width * half + bed.parts.post
  const front = back + depth

  const deskGroup = buildDesk(withTextbooks, lampSide)
  deskGroup.position.z = deskEnd - desk.size.length * half
  const closedCabinet = buildWardrobe(closedCabinetLength, depth, underDeck)
  closedCabinet.position.set((back + front) * half, zero, (closedCabinetStart + bedEnd) * half)
  group.add(deskGroup, closedCabinet)

  // 两块侧板顶住床板，柜格朝桌面敞开。
  for (const x of [back, front - board]) {
    const side = addBoxBetween(group, palette.frame, [x, zero, deskEnd],
      [x + board, underDeck, closedCabinetStart], false)
    side.name = '接床侧板'
  }
  for (const y of [...cornerShelves.lowerShelfHeights, shelfHeight]) {
    const shelf = addBoxBetween(group, palette.frame, [back + board, y, deskEnd],
      [front - board, y + board, closedCabinetStart], false)
    if (y === shelfHeight) shelf.name = '转角搁板'
  }
  return group
}

function buildCabinetShell(length: number, depth: number, height: number, stock: number, dividerY: number) {
  const group = new Group()
  const back = -depth * half
  const front = depth * half
  const end = length * half
  addBoxBetween(group, palette.cabinet, [back, zero, -end], [back + stock, height, end], false)
  for (const z of [-end, end - stock]) {
    addBoxBetween(group, palette.cabinet, [back + stock, zero, z], [front, height, z + stock], false)
  }
  for (const y of [zero, dividerY, height - stock]) {
    addBoxBetween(group, palette.cabinet, [back + stock, y, -end + stock],
      [front, y + stock, end - stock], false)
  }
  return group
}

function buildWardrobe(length: number, depth: number, bodyHeight: number) {
  const { panel, inset, lowerDoorHeight, pullWidth, pullHeight, openDegrees } = wardrobe.parts
  const front = depth * half
  const shell = buildCabinetShell(length, depth - panel, bodyHeight, panel, lowerDoorHeight - panel * half)
  shell.position.x = -panel * half
  const group = new Group()
  group.add(shell, buildTowels(lowerDoorHeight + panel * half))

  const doors = [
    { bottom: inset, top: lowerDoorHeight - inset },
    { bottom: lowerDoorHeight + inset, top: bodyHeight - inset },
  ]
  for (const { bottom, top } of doors) {
    const mid = (bottom + top) * half
    const doorWidth = length - inset / half
    const hinge = movingStorage(group, '床下柜门', { axis: 'swing', open: MathUtils.degToRad(openDegrees) })
    hinge.position.set(front - panel, zero, -doorWidth * half)
    addBox(hinge, palette.blue, [panel, top - bottom, doorWidth], [panel * half, mid, doorWidth * half], false)
    addBox(hinge, palette.frame, [pullWidth, pullHeight, pullWidth],
      [panel + pullWidth * half, mid, doorWidth - pullWidth], false)
  }
  return group
}

function buildChair() {
  const group = new Group()
  const { width, depth } = chair.footprint
  const { seatHeight, seatThickness, backHeight, backPanelHeight, legStock } = chair.parts
  const underSeat = seatHeight - seatThickness
  const rear = (depth - legStock) * half
  const side = (width - legStock) * half
  addBox(group, palette.chair, [depth, seatThickness, width], [zero, seatHeight - seatThickness * half, zero])
  for (const z of [-side, side]) {
    addBox(group, palette.chair, [legStock, underSeat, legStock], [-rear, underSeat * half, z])
    addBox(group, palette.chair, [legStock, backHeight, legStock], [rear, backHeight * half, z])
  }
  addBox(group, palette.chair, [seatThickness, backPanelHeight, width],
    [rear, backHeight - backPanelHeight * half, zero])
  return group
}

function buildEntryCabinet() {
  const c = entryCabinet
  const group = buildCabinetShell(c.length, c.depth, c.height, c.frame, c.lowerDoorHeight)
  group.name = '门边衣柜'
  const front = c.depth * half
  const pitch = (c.length - c.frame) / c.columns
  const doorWidth = pitch - c.frame
  const rows = [[c.frame, c.lowerDoorHeight], [c.lowerDoorHeight + c.frame, c.height - c.frame]]
  for (let column = zero; column < c.columns; column += one) {
    const z = -c.length * half + c.frame * half + (column + half) * pitch
    if (column > zero) {
      addBox(group, palette.cabinet, [c.depth - c.frame, c.height, c.frame],
        [c.frame * half, c.height * half, z - pitch * half], false)
    }
    const pullZ = doorWidth - c.handleInset
    for (const [bottom, top] of rows) {
      const handleY = (bottom + top) * half
      const skinX = c.doorSkin
      const hinge = movingStorage(group, '门边柜门', { axis: 'swing', open: MathUtils.degToRad(c.openDegrees) })
      hinge.position.set(front, zero, z - doorWidth * half)
      addBox(hinge, palette.dormLockerDoor, [c.doorSkin, top - bottom, doorWidth],
        [skinX * half, handleY, doorWidth * half], false)
      for (const end of [-half, half]) {
        addBox(hinge, palette.steel, [c.handleProjection, c.handleStock, c.handleStock],
          [skinX + c.handleProjection * half, handleY + end * (c.handleHeight - c.handleStock), pullZ], false)
      }
      addBox(hinge, palette.steel, [c.handleStock, c.handleHeight, c.handleStock],
        [skinX + c.handleProjection, handleY, pullZ], false)
      addBox(hinge, palette.steel, [c.handleStock, c.lockSize, c.lockSize],
        [skinX, handleY - c.lockOffset, pullZ], false)
      addBox(hinge, palette.vent, [c.ventHeight, c.labelHeight, c.labelWidth],
        [skinX, top - c.labelTopInset, doorWidth * half], false)
      for (let slit = zero; slit < c.ventSlats; slit += one) {
        addBox(hinge, palette.vent, [c.ventHeight, c.ventHeight, c.ventWidth],
          [skinX, bottom + c.ventBottomInset + slit * c.ventPitch, doorWidth * half], false)
      }
    }
  }
  return group
}

export function buildFurniture(preview = false) {
  const group = new Group()
  for (const placement of room.bedPlacements) {
    const unit = new Group()
    unit.name = `床位 ${placement.id}`
    const bedOffset = bedLength * half
    unit.position.set(placement.x, zero, bedRow.centerZ + (placement.doorSide ? bedOffset : -bedOffset))
    unit.rotation.y = MathUtils.degToRad(placement.yawDegrees)

    const chair = buildChair()
    const deskCenter = bedOffset - wardrobe.size.length - desk.size.length * half
    chair.position.set(placement.chairX, zero, deskCenter * placement.wardrobeEnd)

    unit.add(buildBedFrame(placement.wardrobeEnd), buildLadder(placement.wardrobeEnd),
      buildBedStorage(placement.wardrobeEnd, preview && placement.id === desk.books.textbooks.bedId, placement.doorSide), chair)
    if (bedCurtain.bedIds.includes(placement.id)) unit.add(buildBedCurtain(placement.wardrobeEnd))
    group.add(unit)

    if (placement.doorSide) {
      const cabinet = buildEntryCabinet()
      const cabinetX = Math.abs(placement.x) - room.room.footprint.width * half
        + entryCabinet.backClearance + entryCabinet.depth * half
      const cabinetZ = (bedOffset + entryCabinet.length * half) * placement.wardrobeEnd
      cabinet.position.set(cabinetX, zero, cabinetZ)
      unit.add(cabinet)
    }
  }
  return group
}

/** 关门宿舍用的透窗基础家具轮廓（保留上床下桌、床垫、蓝衣柜与桌椅空间层次，大幅降低不可见细节面数）。 */
export function buildSimplifiedDormFurniture() {
  const group = new Group()
  const bedOffset = bedLength * half
  const bedWidth = bed.size.width
  const deckHeight = bed.size.deckHeight
  for (const placement of room.bedPlacements) {
    const unit = new Group()
    unit.position.set(placement.x, zero, bedRow.centerZ + (placement.doorSide ? bedOffset : -bedOffset))
    unit.rotation.y = MathUtils.degToRad(placement.yawDegrees)
    // 上铺床板 + 床垫
    addBox(unit, palette.frame, [bedWidth, 0.08, bedLength], [zero, deckHeight, zero], false)
    addBox(unit, palette.mattress, [bedWidth - 0.06, 0.10, bedLength - 0.08], [zero, deckHeight + 0.09, zero], false)
    // 四角立柱
    for (const sx of [-one, one]) {
      for (const sz of [-one, one]) {
        addBox(unit, palette.frame, [0.05, deckHeight + 0.45, 0.05],
          [sx * (bedWidth * half - 0.03), (deckHeight + 0.45) * half, sz * (bedLength * half - 0.03)], false)
      }
    }
    // 书桌与衣柜
    const deskCenter = (bedOffset - wardrobe.size.length - desk.size.length * half) * placement.wardrobeEnd
    const wardCenter = (bedOffset - wardrobe.size.length * half) * placement.wardrobeEnd
    const wardDepth = desk.size.depth
    addBox(unit, palette.desk, [desk.size.depth, 0.04, desk.size.length], [zero, desk.size.topHeight, deskCenter], false)
    addBox(unit, palette.cabinet, [wardDepth, wardrobe.size.height, wardrobe.size.length],
      [zero, wardrobe.size.height * half, wardCenter], false)
    addBox(unit, palette.dormLockerDoor, [0.03, wardrobe.size.height - 0.1, wardrobe.size.length - 0.06],
      [-wardDepth * half, wardrobe.size.height * half, wardCenter], false)
    group.add(unit)
  }
  return group
}

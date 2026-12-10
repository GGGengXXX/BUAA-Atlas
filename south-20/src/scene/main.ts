import {
  ACESFilmicToneMapping,
  Color,
  DirectionalLight,
  HemisphereLight,
  MathUtils,
  OrthographicCamera,
  PCFShadowMap,
  PerspectiveCamera,
  Scene,
  WebGLRenderer,
  type Camera,
} from 'three'
import { Object3D, Raycaster, Vector2, Vector3 } from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import room from '../data/room.json'
import building from '../data/building.json'
import { palette } from '../materials/palette'
import { buildBuilding, buildingDepth, buildingLength } from '../build/building'
import { buildSurroundings } from '../build/surroundings'
import type { StorageMotion } from '../build/furniture'
import type { TransomMotion, WindowMotion } from '../build/shell'
import type { CurtainMotion } from '../build/sliding-curtain'
import { installModelIndex } from './model-index'
import { destinationsIn, Walkthrough, type Destination } from './walkthrough'
import { installDormLife, showerStages, sleepStages, visitStages, washerStages, type LifePerformance, type LifeReaction } from './dorm-life'
import { Resident, type FaceExpression } from './resident'
import { prepareBunkBedtime } from './bunk-bedtime'
import { buildPacking, buildShowerRoutine, buildWasherLoad, buildWashup } from './life-routines'
import { buildStudyNotes } from './study-notes'
import { buildDormVisit, placeDormBags } from './dorm-visit'

type ViewName = 'overview' | 'facade' | 'corridor' | 'top' | 'gable' | 'room' | 'roomWindow' | 'roomDesk' | 'dormDoor'
  | 'entryCabinets' | 'plaqueClose'
  | 'mainEntrance' | 'mainEntranceNight' | 'stair' | 'stairEast' | 'stairGround' | 'stairInside' | 'showerEntry' | 'shower' | 'laundry' | 'toilet'

type ViewSpec = {
  position: number[]
  target: number[]
  fov?: number
  up?: number[]
  padding?: number
}

const views = { ...building.views, mainEntranceNight: building.views.mainEntrance } as Record<ViewName, ViewSpec>
const { near, maxPixelRatio } = room.views.lens
const far = Math.max(room.views.lens.far, (buildingLength + buildingDepth) * 4)

function requireElement(id: string): HTMLElement {
  const element = document.getElementById(id)
  if (!element) {
    throw new Error(`页面缺少 #${id} 容器`)
  }
  return element
}

const container = requireElement('viewport')

const renderer = new WebGLRenderer({ antialias: true })
renderer.shadowMap.enabled = true
renderer.shadowMap.type = PCFShadowMap
renderer.toneMapping = ACESFilmicToneMapping
container.appendChild(renderer.domElement)

const scene = new Scene()
const background = new Color(palette.background)
scene.background = background
const model = buildBuilding()
scene.add(model, buildSurroundings(buildingLength, buildingDepth))
let route: Walkthrough | undefined
const entranceNight = model.getObjectByName('主入口夜间照明')!

const roof = model.getObjectByName('屋顶')!
const previewFloor = building.numbering.referenceFloor
const upperFloors = model.children.filter((object) => object.userData.floor > previewFloor)
const previewCeilings: Object3D[] = []
model.children.find((object) => object.userData.floor === previewFloor)?.traverse((object) => {
  if (object.name === '顶棚') previewCeilings.push(object)
})

const doors: Object3D[] = []
type ModelMotion = StorageMotion | TransomMotion | WindowMotion
const movingParts = new Map<Object3D, { motion: ModelMotion; target: number }>()
const movingCurtains = new Set<CurtainMotion>()
scene.traverse((object) => {
  if (object.name === 'door') {
    object.userData.target = object.rotation.y
    doors.push(object)
  }
})

const raycaster = new Raycaster()
const pointer = new Vector2()
let pointerDownX = 0
let pointerDownY = 0
let curtainDrag: {
  pointerId: number
  curtain: CurtainMotion
  startX: number
  startY: number
  travelOnScreen: Vector2
  openness: number
  moved: boolean
} | undefined

function pickModel(event: PointerEvent) {
  const rect = renderer.domElement.getBoundingClientRect()
  pointer.set(
    ((event.clientX - rect.left) / rect.width) * 2 - 1,
    -((event.clientY - rect.top) / rect.height) * 2 + 1,
  )
  raycaster.setFromCamera(pointer, activeCamera)
  return raycaster.intersectObject(model).find(({ object }) => {
    for (let node: Object3D | null = object; node; node = node.parent) {
      if (!node.visible) return false
    }
    return true
  })?.object
}

renderer.domElement.addEventListener('pointerdown', (event) => {
  pointerDownX = event.clientX
  pointerDownY = event.clientY
  if (curtainDrag || !event.isPrimary || event.button !== 0 || (route && !route.finished)) return
  for (let node: Object3D | null = pickModel(event) ?? null; node; node = node.parent) {
    const curtain = node.userData.curtainMotion as CurtainMotion | undefined
    if (!curtain) continue
    if (climb && bedtime?.routine.owns(curtain)) return
    const start = node.localToWorld(new Vector3()).project(activeCamera)
    const end = node.localToWorld(new Vector3(-curtain.travel, 0, 0)).project(activeCamera)
    const rect = renderer.domElement.getBoundingClientRect()
    curtainDrag = {
      pointerId: event.pointerId,
      curtain,
      startX: event.clientX,
      startY: event.clientY,
      travelOnScreen: new Vector2((end.x - start.x) * rect.width / 2, (start.y - end.y) * rect.height / 2),
      openness: curtain.openness,
      moved: false,
    }
    renderer.domElement.setPointerCapture(event.pointerId)
    event.stopImmediatePropagation()
    return
  }
}, { capture: true })

renderer.domElement.addEventListener('pointermove', (event) => {
  const drag = curtainDrag
  if (!drag || drag.pointerId !== event.pointerId) return
  event.stopImmediatePropagation()
  const dx = event.clientX - drag.startX
  const dy = event.clientY - drag.startY
  if (!drag.moved && Math.hypot(dx, dy) <= 4) return
  const { curtain, travelOnScreen } = drag
  if (travelOnScreen.lengthSq() <= 16) return
  drag.moved = true
  const fraction = (dx * travelOnScreen.x + dy * travelOnScreen.y) / travelOnScreen.lengthSq()
  curtain.target = Math.max(0, Math.min(1, drag.openness + fraction))
  movingCurtains.add(curtain)
}, { capture: true })

renderer.domElement.addEventListener('pointerup', (event) => {
  const drag = curtainDrag
  if (drag?.pointerId === event.pointerId) {
    curtainDrag = undefined
    renderer.domElement.releasePointerCapture(event.pointerId)
    if (!drag.moved && Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY) <= 4) {
      const { curtain } = drag
      curtain.target = curtain.target >= 0.5 ? 0 : 1
      movingCurtains.add(curtain)
    }
    event.stopImmediatePropagation()
    return
  }
  if (event.button !== 0 || (route && !route.finished)) return
  if (Math.abs(event.clientX - pointerDownX) > 4 || Math.abs(event.clientY - pointerDownY) > 4) return
  const hit = pickModel(event)
  for (let node: Object3D | null = hit ?? null; node; node = node.parent) {
    const motion = (node.userData.storage ?? node.userData.transom ?? node.userData.windowMotion) as ModelMotion | undefined
    if (motion) {
      const opening = movingParts.get(node)?.target ?? motionPosition(node, motion)
      movingParts.set(node, { motion, target: opening === 0 ? motion.open : 0 })
      return
    }
    if (node.name === 'door') {
      const state = node.userData.door as { open: number; closed: number }
      const isOpen = Math.abs(node.rotation.y - state.open) < 0.12
      node.userData.target = isOpen ? state.closed : state.open
      return
    }
  }
}, { capture: true })

renderer.domElement.addEventListener('lostpointercapture', (event) => {
  if (curtainDrag?.pointerId === event.pointerId) curtainDrag = undefined
})

function motionPosition(node: Object3D, motion: ModelMotion) {
  if (motion.axis === 'slide') return node.position.x
  return motion.axis === 'tilt' ? node.rotation.x : node.rotation.y
}

const hemisphere = new HemisphereLight(0xffffff, 0x9aa7b0, room.lighting.hemisphere)
scene.add(hemisphere)

const key = new DirectionalLight(0xfff3e0, room.lighting.key.intensity)
key.position.set(28, 42, 24)
key.castShadow = true
key.shadow.mapSize.set(room.lighting.key.shadowMap, room.lighting.key.shadowMap)
key.shadow.normalBias = room.lighting.key.normalBias
const extent = Math.max(buildingLength, buildingDepth) * 0.8
key.shadow.camera.left = -extent
key.shadow.camera.right = extent
key.shadow.camera.top = extent
key.shadow.camera.bottom = -extent
key.shadow.camera.near = near
key.shadow.camera.far = far
scene.add(key)

const fill = new DirectionalLight(0xdfe9f5, room.lighting.fill.intensity)
fill.position.set(-26, 20, -18)
scene.add(fill)

const perspective = new PerspectiveCamera(views.overview.fov ?? 45, 1, near, far)
const orthographic = new OrthographicCamera(-1, 1, 1, -1, near, far)
let activeCamera: PerspectiveCamera | OrthographicCamera = perspective

const controls = new OrbitControls<Camera>(perspective, renderer.domElement)
controls.enableDamping = true
controls.dampingFactor = 0.08

const buttons = Array.from(document.querySelectorAll<HTMLButtonElement>('button[data-view]'))

function setCutaway(visible: boolean) {
  roof.visible = !visible
  for (const object of [...upperFloors, ...previewCeilings]) object.visible = !visible
}

function setEntranceNight(night: boolean) {
  const { hemisphereScale, keyScale, fillScale } = building.entrance.mainFit.nightLighting.ambient
  entranceNight.visible = night
  background.set(night ? palette.nightBackground : palette.background)
  hemisphere.intensity = room.lighting.hemisphere * (night ? hemisphereScale : 1)
  key.intensity = room.lighting.key.intensity * (night ? keyScale : 1)
  fill.intensity = room.lighting.fill.intensity * (night ? fillScale : 1)
}

function applyView(name: ViewName) {
  const spec = views[name]
  const isTop = name === 'top'
  setCutaway(isTop)
  setEntranceNight(name === 'mainEntranceNight')
  const camera = isTop ? orthographic : perspective
  const aspect = container.clientWidth / Math.max(container.clientHeight, 1)

  if (isTop) {
    const padding = spec.padding ?? 1.15
    const halfDepth = Math.max(buildingDepth, buildingLength / aspect) * 0.5 * padding
    orthographic.left = -halfDepth * aspect
    orthographic.right = halfDepth * aspect
    orthographic.top = halfDepth
    orthographic.bottom = -halfDepth
    if (spec.up) {
      orthographic.up.set(spec.up[0], spec.up[1], spec.up[2])
    }
  } else {
    perspective.fov = spec.fov ?? 45
    perspective.aspect = aspect
  }

  camera.position.set(spec.position[0], spec.position[1], spec.position[2])
  camera.lookAt(spec.target[0], spec.target[1], spec.target[2])
  camera.updateProjectionMatrix()

  controls.object = camera
  controls.target.set(spec.target[0], spec.target[1], spec.target[2])
  controls.update()

  activeCamera = camera
  for (const button of buttons) {
    button.setAttribute('aria-pressed', String(button.dataset.view === name))
  }
}

let current: ViewName = 'overview'
const modelDestinations = destinationsIn(model)
const visitor = new Resident('traveler')
const studyResident = new Resident('study')
const partner = new Resident('partner')
const laundryResident = new Resident('laundry')
for (const resident of [visitor, studyResident, partner, laundryResident]) {
  resident.group.visible = false
  scene.add(resident.group)
}

const sampleRoom = modelDestinations.find(({ number }) => number === building.numbering.previewRoom)?.model
const deskBed = room.furniture.desk.books.textbooks.bedId
const deskBedModel = sampleRoom?.getObjectByName(`床位 ${deskBed}`)
const deskPlacement = room.bedPlacements.find(({ id }) => id === deskBed)
const { half, one, zero } = room.constants
const { resident: residentFit } = building.walkthrough
const { chores } = residentFit
let deskCamera: { position: Vector3; target: Vector3 } | undefined
let washerCamera: typeof deskCamera
let gameCamera: typeof deskCamera
let packingCamera: typeof deskCamera
let studyMark: Vector3 | undefined
let packingMark: Vector3 | undefined
let glassesRest: Vector3 | undefined
let studyPartnerMark: Vector3 | undefined
let studyPage: Vector3 | undefined
let studyNotes: ReturnType<typeof buildStudyNotes> | undefined
let deskYaw = zero
let studyPartnerYaw = zero
let washerYaw = zero
let washerDoor: Object3D | undefined
let washerHandle: Object3D | undefined
let washerDial: Object3D | undefined
let drumTarget: Vector3 | undefined
const washerTarget = new Vector3()
const washerMark = new Vector3()
let performanceActivity: LifePerformance | undefined
let performanceStage = 0
let performanceReply = false
let performanceReaction: LifeReaction | undefined
let reactionElapsed = zero
let coolerShower = false
let performanceRevision = 0
let performanceElapsed = 0
let actionRendered: (() => void) | undefined
const reactionFaces: Record<LifeReaction, [FaceExpression, FaceExpression]> = {
  correct: ['smile', 'delighted'],
  retry: ['concerned', 'focused'],
  hint: ['focused', 'smile'],
  victory: ['delighted', 'delighted'],
  setback: ['concerned', 'concerned'],
  progress: ['smile', 'smile'],
  tradeoff: ['concerned', 'focused'],
  cold: ['surprised', 'neutral'],
  done: ['relaxed', 'smile'],
}

function actionDuration() {
  const { routines } = chores
  if (performanceActivity === 'pack') return routines.packSeconds
  if (performanceActivity === 'shower') {
    return performanceStage === showerStages.store || performanceStage === showerStages.retrieve
      ? routines.showerStorage.seconds : routines.showerSeconds
  }
  if (performanceActivity === 'sleep') {
    if (performanceStage === sleepStages.glassesOff && bedtime?.glasses) return routines.sleepGlasses.seconds
    if (performanceStage === sleepStages.shoesOff && bedtime) return routines.sleepFootwear.seconds
    if (performanceStage === sleepStages.climbed && climb) return routines.climbSeconds
    if (performanceStage === sleepStages.curtain) return routines.sleepBunk.curtainSeconds
    if (performanceStage === sleepStages.change) return routines.sleepBunk.changeSeconds
    if (performanceStage === sleepStages.cover) return routines.sleepBunk.coverSeconds
  }
  if (performanceActivity === 'study' || performanceActivity === 'game' || performanceActivity === 'sleep') {
    return routines.responseSeconds
  }
  return routines.actionSeconds
}

function activityCamera(node: Object3D, position: number[], target: number[], x: number, z: number) {
  const world = (point: number[]) => node.localToWorld(new Vector3(point[0] + x, point[1], point[2] + z))
  return { position: world(position), target: world(target) }
}

if (deskBedModel && deskPlacement) {
  const { bed, bedRow, desk, wardrobe, chair } = room.furniture
  const deskCenter = (bedRow.bedLength * half - wardrobe.size.length - desk.size.length * half) * deskPlacement.wardrobeEnd
  studyMark = deskBedModel.localToWorld(new Vector3(
    deskPlacement.chairX, chair.parts.seatHeight - residentFit.hipY + residentFit.legRadius, deskCenter))
  const [packBack, packUp, packSide] = chores.routines.packSeatOffset
  packingMark = deskBedModel.localToWorld(new Vector3(
    deskPlacement.chairX + packBack, chair.parts.seatHeight - residentFit.hipY + residentFit.legRadius + packUp,
    deskCenter + packSide))
  const [glassesX, glassesY, glassesZ] = chores.routines.sleepGlasses.rest
  glassesRest = deskBedModel.localToWorld(new Vector3(glassesX, desk.size.topHeight + glassesY, deskCenter + glassesZ))
  const book = desk.books.textbooks.layout[0]
  studyPage = deskBedModel.localToWorld(new Vector3(-bed.size.width * half + bed.parts.post
    + desk.books.textbooks.backOffset + book.depth * half, desk.size.topHeight + book.height, deskCenter + book.z))
  studyNotes = buildStudyNotes(deskBedModel, deskCenter)
  const [x, y, z] = chores.studyPartner
  studyPartnerMark = deskBedModel.localToWorld(new Vector3(x, y, z + deskCenter))
  studyPartnerYaw = Math.atan2(studyMark.x - studyPartnerMark.x, studyMark.z - studyPartnerMark.z)
  const direction = deskBedModel.getWorldDirection(new Vector3())
  deskYaw = Math.atan2(direction.x, direction.z) - Math.PI * half
  deskCamera = activityCamera(deskBedModel, residentFit.chores.deskCamera, residentFit.chores.deskFocus, zero, deskCenter)
  packingCamera = activityCamera(deskBedModel, chores.routines.packCamera, chores.routines.packFocus, zero, deskCenter)
}

const gameMarks = sampleRoom && [-one, one].map((side) => ({
  position: sampleRoom.localToWorld(new Vector3(side * chores.partnerSide, zero, side * chores.partnerStagger)),
  yaw: worldHeading(sampleRoom) - side * chores.partnerFacing,
}))
if (sampleRoom) gameCamera = activityCamera(sampleRoom, chores.gameCamera, chores.gameFocus, zero, zero)

function worldHeading(node: Object3D) {
  const direction = node.getWorldDirection(new Vector3())
  return Math.atan2(direction.x, direction.z)
}

const laundryLocation = modelDestinations.find(({ kind, floor, model }) =>
  kind === 'laundry' && floor === previewFloor &&
  Math.abs(model.position.x - views.laundry.position[0]) < room.room.footprint.width * half)
const sampleLaundry = laundryLocation?.model
if (sampleLaundry) {
  const { washer } = room.amenities.laundry
  const face = -room.room.footprint.depth * half + washer.backClearance + washer.depth
  const x = washer.pairCenterX + (washer.width + washer.gap) * half
  const z = face + residentFit.chores.washerStandBack
  sampleLaundry.localToWorld(washerMark.set(x + chores.washerOperatorSide, zero, z))
  washerDoor = sampleLaundry.getObjectByName('右侧洗衣机门')
  washerHandle = washerDoor?.getObjectByName('洗衣机门把手')
  washerDial = sampleLaundry.getObjectByName('右侧洗衣机旋钮')
  drumTarget = sampleLaundry.localToWorld(new Vector3(x, washer.windowCenterY, face + washer.faceDepth))
  const toDrum = drumTarget.clone().sub(washerMark)
  washerYaw = Math.atan2(toDrum.x, toDrum.z)
  washerCamera = activityCamera(sampleLaundry, residentFit.chores.washerCamera, residentFit.chores.washerFocus, x, z)
}

const sampleShower = modelDestinations.find(({ kind, floor }) => kind === 'shower' && floor === previewFloor)?.model
const washup = sampleLaundry && buildWashup(scene, sampleLaundry, laundryResident)
const showerRoutine = sampleShower && buildShowerRoutine(scene, sampleShower, laundryResident)
const washerLoad = sampleLaundry && drumTarget && buildWasherLoad(scene, sampleLaundry, drumTarget)
const packing = studyPage && packingCamera && buildPacking(scene, studyPage, studyResident, packingCamera.position)
const visitFit = chores.routines.dormVisit
const visitHome = modelDestinations.find(({ number }) => number === visitFit.home)
const visitNeighbor = modelDestinations.find(({ number }) => number === visitFit.neighbor)
const dormVisit = visitHome && visitNeighbor && buildDormVisit(scene, visitHome.model, visitNeighbor.model, visitor, partner)
const storedBackpack = visitHome && placeDormBags(visitHome.model)
let lifeInTransit = false

const index = installModelIndex(modelDestinations, {
  start: startRoute,
  playback: () => {
    if (!route) return
    if (route.finished) {
      startRoute(route.destination, route.origin)
    } else {
      route.paused = !route.paused
      index.showRoute(route)
    }
  },
  exit: () => selectView(current),
})

const dayExposure = renderer.toneMappingExposure
let lifePreviousView: ViewName | undefined
let climb: { points: [Vector3, Vector3, Vector3]; rungs: number[]; soles: Vector3[]; grips: Vector3[];
  footAt: (side: number, height: number, result: Vector3) => void;
  gripAt: (side: number, height: number, result: Vector3) => void; landing: Vector3;
  yaw: number; restYaw: number; elapsed: number } | undefined
const bedtime = prepareBedtime()

installDormLife({
  show: (spot, lightsOut) => {
    lifePreviousView ??= current
    climb = undefined
    selectView(spot === 'bunk' ? 'room' : spot)
    renderer.toneMappingExposure = lightsOut && (spot === 'room' || spot === 'bunk')
      ? dayExposure * 0.46 : dayExposure
    if (spot === 'bunk') startBunkClimb()
  },
  perform: (activity, stage = 0, responding = false, revision = 0, onRendered, cooler = false, reaction) => {
    const changed = performanceActivity !== activity
    const stageChanged = performanceStage !== stage
    const previousAction = actionRendered
    if (changed && performanceActivity === 'sleep') {
      studyResident.setShoesWorn(true)
      studyResident.setGlassesWorn(true)
      if (bedtime) bedtime.shoes.visible = false
      if (bedtime?.glasses) bedtime.glasses.visible = false
      if (climb) bedtime?.routine.reset()
      climb = undefined
    }
    const visitTrip = activity === 'visit' && Boolean(onRendered) && (stage === visitStages.outward || stage === visitStages.home)
    const washerTrip = activity === 'washer' && stage === washerStages.home && Boolean(onRendered)
    const finishedLifeTrip = lifeInTransit && Boolean(route?.finished) && !visitTrip && !washerTrip
    if (changed && performanceActivity === 'visit') {
      dormVisit?.reset()
      selectView(current)
    }
    if (changed && performanceActivity === 'washer') {
      if (lifeInTransit || performanceStage >= washerStages.home) selectView(current)
    }
    lifeInTransit = visitTrip || washerTrip
    if (changed || stageChanged || performanceRevision !== revision) performanceElapsed = zero
    if (changed || performanceRevision !== revision || performanceReaction !== reaction) reactionElapsed = zero
    performanceActivity = activity
    performanceStage = stage
    performanceReply = responding
    performanceReaction = reaction
    coolerShower = cooler
    performanceRevision = revision
    actionRendered = onRendered
    if (visitTrip && previousAction !== onRendered && visitHome && visitNeighbor) {
      if (stage === visitStages.outward) startRoute(visitNeighbor, visitHome)
      else startRoute(visitHome, visitNeighbor)
    }
    if (washerTrip && previousAction !== onRendered && visitHome && laundryLocation) {
      washerLoad?.reset()
      startRoute(visitHome, laundryLocation, laundryResident)
    }
    if (finishedLifeTrip) selectView('room')
    const keepClimbShot = activity === 'sleep' && Boolean(climb)
    const shot = keepClimbShot ? (stageChanged && stage === sleepStages.change && bedtime?.routine.insideShot)
      : !lifeInTransit && (changed || onRendered || finishedLifeTrip)
      && (activity === 'visit' ? dormVisit?.camera(stage === visitStages.outward || stage === visitStages.borrow)
      : activity === 'pack' ? packingCamera : activity === 'study' ? deskCamera
      : activity === 'sleep' && stage === sleepStages.glassesOff ? packingCamera
      : activity === 'sleep' && stage === sleepStages.shoesOff ? bedtime?.shot
      : activity === 'game' || activity === 'sleep' ? gameCamera
        : activity === 'washer' ? washerCamera
        : activity === 'washup' ? washup?.camera : activity === 'shower' ? showerRoutine?.cameraFor(stage) : undefined)
    const deskMark = activity === 'pack' ? packingMark : activity === 'study' ? studyMark : undefined
    studyResident.group.visible = activity === 'study' || activity === 'pack' ? Boolean(deskMark)
      : (activity === 'game' || activity === 'sleep') && Boolean(gameMarks)
    partner.group.visible = activity === 'study' ? Boolean(studyPartnerMark)
      : (activity === 'game' || activity === 'sleep') && Boolean(gameMarks)
    laundryResident.group.visible = (activity === 'washer' && Boolean(sampleLaundry))
      || (activity === 'washup' && Boolean(washup)) || (activity === 'shower' && Boolean(showerRoutine))
    if (deskMark) {
      studyResident.group.position.copy(deskMark)
      studyResident.poseWalk(deskYaw, zero, false)
    }
    if (activity === 'study' && studyPartnerMark) partner.group.position.copy(studyPartnerMark)
    if ((activity === 'game' || (activity === 'sleep' && !climb)) && gameMarks) {
      studyResident.group.position.copy(gameMarks[0].position)
      partner.group.position.copy(gameMarks[1].position)
    }
    if (changed) {
      if (activity === 'washer' && sampleLaundry) {
        laundryResident.group.position.copy(washerMark)
      }
      if (activity !== 'washer') {
        if (washerDoor) washerDoor.rotation.y = zero
        washerLoad?.reset()
      }
      if (activity !== 'washup') washup?.reset()
      if (activity !== 'shower') showerRoutine?.reset()
      if (activity !== 'pack') packing?.reset()
      if (activity !== 'study') studyNotes?.hide()
    }
    if (shot) {
      perspective.fov = activity === 'pack' ? chores.routines.packFov
        : activity === 'game' ? chores.gameFov : activity === 'shower'
          ? showerRoutine?.fovFor(stage) ?? chores.cameraFov : chores.cameraFov
      perspective.updateProjectionMatrix()
      perspective.position.copy(shot.position)
      controls.target.copy(shot.target)
      controls.update()
    }
  },
  close: () => {
    climb = undefined
    renderer.toneMappingExposure = dayExposure
    selectView(lifePreviousView ?? 'overview')
    lifePreviousView = undefined
  },
})

function updateLifePerformance(time: number, seconds: number) {
  performanceElapsed += seconds
  reactionElapsed += seconds
  const t = Math.min(one, performanceElapsed / chores.washerReachSeconds)
  const reach = t * t * (3 - 2 * t)
  const progress = Math.min(one, performanceElapsed / actionDuration())
  const glance = performanceReply ? Math.sin(Math.PI * progress) : zero
  const phase = progress * progress * (3 - 2 * progress)
  if (performanceActivity === 'visit') {
    dormVisit?.update(performanceStage, progress, time, lifeInTransit)
  } else if (performanceActivity === 'game' && gameMarks) {
    const lift = performanceStage > zero ? one : actionRendered ? phase : zero
    studyResident.playPhone(time, glance, one, gameMarks[0].yaw, lift, performanceStage)
    partner.playPhone(time, glance, -one, gameMarks[1].yaw, lift, performanceStage)
  } else if (performanceActivity === 'study' && studyNotes) {
    const { tip, support, stroke } = studyNotes.update(seconds, performanceStage)
    studyResident.studyAt(tip, support, deskYaw, time, glance, stroke)
    if (studyPartnerMark) partner.explain(time, glance, studyPartnerYaw)
  } else if (performanceActivity === 'washer' && washerDoor && washerHandle && washerDial && drumTarget) {
    const stage = performanceStage
    if (stage === washerStages.home) return
    const { washerCloseAt, washerUnloadAt } = chores.routines
    const pouring = stage === washerStages.pour && progress < washerCloseAt
    const opening = stage === washerStages.unload && progress < washerUnloadAt
    const turn = stage === washerStages.open ? reach : stage === washerStages.unload
      ? Math.min(one, progress / washerUnloadAt) : zero
    const open = stage === washerStages.load || pouring ? one : stage === washerStages.pour
      ? one - MathUtils.smoothstep(progress, washerCloseAt, one) : turn
    washerDoor.rotation.y = -chores.washerDoorAngle * open
    const load = washerLoad?.update(stage, progress, time)
    if (stage === washerStages.arrive || stage === washerStages.ready) laundryResident.poseWalk(washerYaw, time, false)
    else if (pouring && load) {
      laundryResident.poseWalk(washerYaw, time, false)
      laundryResident.holdProp(load.detergent, reach, 'left')
    } else {
      const handlingClothes = stage === washerStages.load || (stage === washerStages.unload && !opening)
      if (handlingClothes) washerTarget.copy(load?.clothes ?? drumTarget)
      else (stage === washerStages.wash ? washerDial : washerHandle).getWorldPosition(washerTarget)
      const press = stage === washerStages.wash ? Math.sin(Math.PI * t) : reach
      laundryResident.reachFor(washerTarget, washerYaw, press, { bend: stage !== washerStages.wash, twoHands: handlingClothes })
    }
  } else if (performanceActivity === 'washup') {
    washup?.update(performanceStage, phase, time)
  } else if (performanceActivity === 'shower') {
    showerRoutine?.update(performanceStage, progress, time, coolerShower)
  } else if (performanceActivity === 'pack') {
    packing?.update(performanceStage, progress, deskYaw)
  } else if (performanceActivity === 'sleep' && climb && performanceStage >= sleepStages.curtain) {
    bedtime?.routine.update(performanceStage, progress, climb.restYaw)
  } else if (performanceActivity === 'sleep' && !climb && gameMarks) {
    if (performanceStage === sleepStages.glassesOff && bedtime?.glasses && glassesRest && packingMark) {
      studyResident.group.position.copy(packingMark)
      studyResident.removeGlasses(deskYaw, progress, glassesRest, bedtime.glasses)
    } else if (performanceStage === sleepStages.shoesOff && bedtime) {
      const { removeAt } = chores.routines.sleepFootwear
      const bend = progress < removeAt ? progress / removeAt : (one - progress) / (one - removeAt)
      studyResident.group.position.copy(bedtime.base)
      studyResident.reachFor(bedtime.foot, bedtime.yaw, bend, { bend })
      bedtime.shoes.visible = progress >= removeAt
      studyResident.setShoesWorn(!bedtime.shoes.visible)
    } else {
      studyResident.explain(time, glance, gameMarks[0].yaw)
    }
    partner.explain(time, glance, gameMarks[1].yaw)
  }

  const { reactionFadeAt, reactionSeconds } = residentFit.head.expressions
  const strength = one - MathUtils.smoothstep(reactionElapsed, reactionFadeAt, reactionSeconds)
  const faces = performanceReaction && reactionFaces[performanceReaction]
  const activeFace = performanceActivity === 'sleep' ? 'relaxed' : 'focused'
  if (studyResident.group.visible) {
    studyResident.updateFace(faces ? faces[zero] : activeFace, time, seconds, { base: activeFace, strength })
  }
  if (partner.group.visible) {
    const base = performanceActivity === 'game' ? 'focused' : 'neutral'
    partner.updateFace(faces ? faces[one] : base, time, seconds,
      { base, strength, talking: performanceReaction === 'hint' && performanceReply })
  }
  if (laundryResident.group.visible) {
    laundryResident.updateFace(faces ? faces[zero] : 'neutral', time, seconds, { base: 'neutral', strength })
  }
}

function prepareBedtime() {
  const placement = room.bedPlacements[0]
  const bunk = sampleRoom?.getObjectByName(`床位 ${placement.id}`)
  if (!bunk) return

  const { bed, bedRow, ladder } = room.furniture
  const { climbBodyReach, sleepFootwear } = chores.routines
  const ladderX = bed.size.width * half + ladder.rungDepth * half
  const bodyX = ladderX + climbBodyReach
  const ladderZ = -(bedRow.bedLength - ladder.width) * half * placement.wardrobeEnd
  const toWorld = (x: number, y: number, z: number) => bunk.localToWorld(new Vector3(x, y, z))
  const base = toWorld(bodyX, zero, ladderZ)
  const foot = toWorld(bodyX - building.walkthrough.resident.characters.study.shoes.forward, zero, ladderZ + residentFit.hipX)
  const yaw = worldHeading(bunk) - Math.PI * half
  const shoes = studyResident.createShoePair(sleepFootwear.pairSpacing)
  const [aisleOffset, alongBed] = sleepFootwear.besideLadder
  shoes.position.set(ladderX + aisleOffset, zero, ladderZ + alongBed * placement.wardrobeEnd)
  shoes.rotation.y = -Math.PI * half
  shoes.visible = false
  bunk.add(shoes)
  const glasses = studyResident.createGlassesProp()
  if (glasses) {
    glasses.visible = false
    scene.add(glasses)
  }
  const shot = activityCamera(bunk, sleepFootwear.shot, sleepFootwear.focus, zero, zero)
  const routine = prepareBunkBedtime(bunk, placement.wardrobeEnd, studyResident)
  return { placement, bunk, ladderX, bodyX, ladderZ, toWorld, base, foot, yaw, shoes, glasses, shot, routine }
}

function startBunkClimb() {
  if (!bedtime) return
  const { placement, bunk, ladderX, bodyX, ladderZ, toWorld, base, yaw, routine } = bedtime
  const { ladder } = room.furniture
  const { routines } = chores
  const rungs = [zero, ...ladder.rungHeights.map((height) => height + ladder.stock * half)]
  const { climbRail } = routines
  const top = toWorld(bodyX, rungs.at(-one - one)! - routines.climbTopCrouch - climbRail.upperCrouch, ladderZ)
  routine.begin((motion) => movingCurtains.delete(motion))
  const restYaw = worldHeading(bunk) - placement.wardrobeEnd * Math.PI
  const shot = activityCamera(bunk, routines.sleepShot, routines.sleepFocus, zero, zero)
  perspective.position.copy(shot.position)
  controls.target.copy(shot.target)
  controls.update()
  const footAt = (side: number, height: number, result: Vector3) => {
    const clearance = height === zero ? routines.climbBodyReach : routines.climbFootReach
    bunk.localToWorld(result.set(ladderX + clearance, height, ladderZ + side * residentFit.hipX))
  }
  const gripAt = (side: number, height: number, result: Vector3) => {
    const y = Math.min(room.furniture.bed.size.deckHeight - ladder.stock * half,
      climbRail.firstGripHeight + height * climbRail.heightGain)
    bunk.localToWorld(result.set(ladderX + ladder.stock * half, y, ladderZ + side * (ladder.width - ladder.stock) * half))
  }
  climb = { points: [base, top, routine.pelvis], rungs, soles: [new Vector3(), new Vector3()],
    grips: [new Vector3(), new Vector3()], footAt, gripAt, landing: new Vector3(),
    yaw, restYaw, elapsed: zero }
}

function updateBunkClimb(seconds: number) {
  if (!climb || performanceStage !== sleepStages.climbed) return
  const { climbSeconds, climbTransferAt, climbSoleLift, climbCrouch, climbTopCrouch, climbSupportRelease, climbRail, sleepBunk } = chores.routines
  climb.elapsed = Math.min(climbSeconds, climb.elapsed + seconds)
  const progress = climb.elapsed / climbSeconds
  const transfer = Math.max(zero, (progress - climbTransferAt) / (one - climbTransferAt))
  const { rungs, soles, grips, footAt, gripAt, landing } = climb
  const [base, top, mattress] = climb.points
  if (progress < climbTransferAt) {
    const steps = rungs.length - one
    const stride = progress / climbTransferAt * steps
    const index = Math.min(steps - one, Math.floor(stride))
    const fraction = stride - index
    const moving = index % soles.length
    const planted = one - moving
    const from = rungs[Math.max(zero, index - one)]
    const to = rungs[index + one]
    const standing = rungs[index]
    const phase = MathUtils.smoothstep(fraction, zero, one)
    const movingSide = moving === zero ? -one : one
    const handSlide = MathUtils.smoothstep(fraction, climbRail.slideAt, climbRail.gripAt)
    gripAt(-movingSide, standing, grips[planted])
    gripAt(movingSide, MathUtils.lerp(from, to, handSlide), grips[moving])
    footAt(-movingSide, standing, soles[planted])
    footAt(movingSide, from, soles[moving])
    footAt(movingSide, to, landing)
    soles[moving].lerp(landing, phase).y += Math.sin(fraction * Math.PI) * climbSoleLift
    const upper = MathUtils.smoothstep(stride / steps, climbRail.leanAt, one)
    const crouch = MathUtils.lerp(climbCrouch, climbTopCrouch, stride / steps) + upper * climbRail.upperCrouch
    studyResident.group.position.copy(base)
    studyResident.group.position.y = Math.min(soles[zero].y, soles[one].y) - crouch
    studyResident.climbLadder(climb.yaw, zero, grips, soles, one, zero, upper * climbRail.torsoLean)
  } else {
    const weight = one - MathUtils.smoothstep(transfer, zero, climbSupportRelease)
    const upperFoot = (rungs.length - one - one) % soles.length
    for (const [side, sole] of soles.entries()) {
      const height = rungs.at(side === upperFoot ? -one : -one - one)!
      const rail = side === zero ? -one : one
      footAt(rail, height, sole)
      gripAt(rail, height, grips[side])
    }
    const settling = MathUtils.smoothstep(transfer, zero, one)
    studyResident.group.position.lerpVectors(top, mattress, settling)
    studyResident.climbLadder(MathUtils.lerp(climb.yaw, climb.restYaw, settling), settling * sleepBunk.seatedRecline,
      grips, weight > zero ? soles : undefined, weight, settling, weight * climbRail.torsoLean)
  }
}

function startRoute(destination: Destination, origin?: Destination, actor = visitor) {
  route?.restoreScene()
  // Clear any orbit motion still damping before the walkthrough takes control.
  controls.enableDamping = false
  controls.update()
  controls.enableDamping = true
  controls.enabled = false
  setCutaway(false)
  setEntranceNight(false)
  activeCamera = perspective
  perspective.fov = building.walkthrough.fov
  perspective.updateProjectionMatrix()
  for (const button of buttons) button.setAttribute('aria-pressed', 'false')
  route = new Walkthrough(model, destination, actor, origin)
  updatePixelRatio()
  route.update(perspective, 0)
  if (!lifeInTransit) index.showRoute(route)
}

function selectView(name: ViewName) {
  route?.restoreScene()
  route = undefined
  updatePixelRatio()
  visitor.group.visible = false
  index.showRoute()
  controls.enabled = true
  current = name
  applyView(name)
}

function updatePixelRatio() {
  const limit = route && !route.finished ? building.walkthrough.maxPixelRatio : maxPixelRatio
  const ratio = Math.min(window.devicePixelRatio, limit)
  if (ratio !== renderer.getPixelRatio()) renderer.setPixelRatio(ratio)
}

function resize() {
  updatePixelRatio()
  const w = Math.max(container.clientWidth, 1)
  const h = Math.max(container.clientHeight, 1)
  renderer.setSize(w, h)
  perspective.aspect = w / h
  perspective.updateProjectionMatrix()
  if (!route && current === 'top') applyView(current)
}

for (const button of buttons) {
  button.addEventListener('click', () => {
    const name = button.dataset.view as ViewName | undefined
    if (!name || !(name in views)) {
      return
    }
    selectView(name)
  })
}

resize()
applyView('overview')

window.addEventListener('resize', resize)

let lastFrame: number | undefined
renderer.setAnimationLoop((time) => {
  const seconds = Math.min((time - (lastFrame ?? time)) / 1000, 0.1)
  lastFrame = time
  const lifeSeconds = document.hidden ? zero : seconds
  updateBunkClimb(lifeSeconds)
  if (route && !route.finished) {
    route.update(perspective, lifeSeconds)
    if (route.finished) {
      updatePixelRatio()
      controls.object = perspective
      controls.target.copy(route.target)
      controls.enabled = true
    }
    if (!lifeInTransit) index.showRoute(route)
  }
  if (storedBackpack) storedBackpack.visible = !route?.isOutside
  if (controls.enabled) controls.update()
  const doorBlend = 1 - Math.pow(1 - 0.18, seconds * 60)
  updateLifePerformance(time / 1000, lifeSeconds)
  for (const curtain of movingCurtains) {
    const { openness, target } = curtain
    const done = Math.abs(target - openness) <= 0.002
    curtain.setOpenness(done ? target : openness + (target - openness) * doorBlend)
    if (done) movingCurtains.delete(curtain)
  }
  for (const door of doors) {
    const target = door.userData.target
    if (typeof target !== 'number') continue
    const remaining = target - door.rotation.y
    door.rotation.y = Math.abs(remaining) <= 0.002 ? target : door.rotation.y + remaining * doorBlend
  }
  for (const [node, { motion, target }] of movingParts) {
    const current = motionPosition(node, motion)
    const done = Math.abs(target - current) <= 0.002
    const next = done ? target : current + (target - current) * doorBlend
    if (motion.axis === 'slide') node.position.x = next
    else if (motion.axis === 'tilt') node.rotation.x = next
    else node.rotation.y = next
    if (done) movingParts.delete(node)
  }
  renderer.render(scene, activeCamera)
  if (!document.hidden && actionRendered && (lifeInTransit ? route?.finished : performanceElapsed >= actionDuration())) {
    const complete = actionRendered
    actionRendered = undefined
    complete()
  }
})

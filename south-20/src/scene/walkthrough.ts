import { Vector3, type Object3D, type PerspectiveCamera } from 'three'
import building from '../data/building.json'
import room from '../data/room.json'
import { entryLobby } from '../build/entry-lobby'
import type { Resident } from './resident'

const { eyeHeight, pace, lookDistance, turnSeconds, doorSeconds, entryViewSeconds,
  outsideDistance, groundLevel, roomArrivalDepth, resident } = building.walkthrough
const { zero, one, half } = room.constants
const { width, depth } = room.room.footprint
const { wallThickness } = room.room.shell
const { floorHeight } = building.floors
const stairFit = room.amenities.stairwell.fit
const roomEnd = depth * half
const stairFront = roomEnd - stairFit.frontLandingDepth
const stairBack = stairFront - stairFit.stepsPerFlight * stairFit.tread
const flightCenter = (width - stairFit.flightWidth) * half
const showerCurtain = room.amenities.shower.curtains.entrance

type DestinationLocation = {
  id: string
  floor: number
  side: 'north' | 'south'
  name: string
  model: Object3D
}
export type Destination = DestinationLocation & (
  { kind: 'dorm'; number: number } |
  { kind: 'shower' | 'laundry' | 'toilet'; number?: never }
)

type Swipe = { reader: Vector3; camera: Vector3 }
type Pose = { position: Vector3; yaw: number }
type Stop = { position: Vector3; label: string; doors?: Object3D[]; curtain?: Object3D; holdSeconds?: number; swipe?: Swipe }
type Leg = { from: Pose; to: Pose; seconds: number; distance: number; startDistance: number;
  grade: number; label: string; doors?: Object3D[]; curtain?: Object3D; swipe?: Swipe }

const ease = (t: number) => t * t * (3 - 2 * t)
const shortTurn = (from: number, to: number) => Math.atan2(Math.sin(to - from), Math.cos(to - from))

export function destinationsIn(model: Object3D): Destination[] {
  return model.children.flatMap((level) => {
    const laundries = level.children.filter((child) => child.userData.amenity === 'laundry')
      .sort((a, b) => a.position.x - b.position.x)
    return level.children.flatMap((instance): Destination[] => {
      const location = {
        floor: level.userData.floor,
        side: instance.position.z < zero ? 'north' as const : 'south' as const,
        model: instance,
      }
      const { roomNumber, amenity } = instance.userData
      if (typeof roomNumber === 'number') {
        return [{ ...location, id: String(roomNumber), kind: 'dorm', number: roomNumber, name: `${roomNumber} 宿舍` }]
      }
      if (amenity === 'shower') {
        return [{ ...location, id: `shower-${instance.id}`, kind: 'shower', name: '淋浴间' }]
      }
      if (amenity === 'laundry') {
        const wing = laundries.length === one ? '' : instance === laundries[zero] ? '西侧' : '东侧'
        return [
          { ...location, id: `laundry-${instance.id}`, kind: 'laundry', name: `${wing}洗衣间` },
          { ...location, id: `toilet-${instance.id}`, kind: 'toilet', name: `${wing}卫生间` },
        ]
      }
      return []
    })
  })
}

export function destinationTitle(destination: Destination) {
  return destination.kind === 'dorm' ? destination.name : `${destination.floor} 楼 ${destination.name}`
}

function doorsIn(model: Object3D) {
  const doors: Object3D[] = []
  model.traverse((child) => {
    if (child.name === 'door') doors.push(child)
  })
  return doors
}

function eyeAt(model: Object3D, x: number, z: number, height = zero) {
  return model.localToWorld(new Vector3(x, height + eyeHeight, z))
}

function corridor(x: number, floor: number) {
  return new Vector3(x, (floor - one) * floorHeight + eyeHeight, zero)
}

function roomStops(destination: Destination) {
  const { model: instance, floor } = destination
  const doorX = room.door.fit.centerX
  const label = destinationTitle(destination)
  const curtain = destination.kind === 'shower' ? instance.getObjectByName('淋浴间入口帘') : undefined
  const position = eyeAt(instance, doorX, roomEnd + wallThickness + (curtain ? showerCurtain.offsetBeyondDoor : zero))
  const doors = doorsIn(instance).slice(zero, one)
  const stops: Stop[] = [{ position: corridor(position.x, floor), label: `${floor} 楼走廊` },
    { position, label, doors, curtain }]
  if (destination.kind === 'toilet') {
    const { passageCenterZ } = room.amenities.laundry.fit
    for (const [x, z] of [[doorX, passageCenterZ], [-width, passageCenterZ], [-width, passageCenterZ - roomArrivalDepth]]) {
      stops.push({ position: eyeAt(instance, x, z), label })
    }
  } else stops.push({ position: eyeAt(instance, doorX, roomEnd - roomArrivalDepth), label })
  return stops
}

function indoorStops(model: Object3D, origin: Destination, destination: Destination) {
  const departure = roomStops(origin).reverse()
  const jamb = departure.at(-one - one)!
  const inside = departure.at(-one - one - one)!
  inside.doors = jamb.doors
  inside.curtain = jamb.curtain
  jamb.doors = undefined
  jamb.curtain = undefined
  const stops = departure
  if (origin.floor !== destination.floor) {
    const firstFloor = model.children.find((child) => child.userData.floor === one)!
    const stair = firstFloor.children.find((child) => child.userData.entranceStair)!
    const landingZ = stairFront + stairFit.tread
    const backZ = stairBack - stairFit.tread
    const low = Math.min(origin.floor, destination.floor)
    const high = Math.max(origin.floor, destination.floor)
    const flights: Stop[] = []
    for (let floor = low; floor < high; floor += one) {
      const height = (floor - one) * floorHeight
      const upper = height + floorHeight
      const middle = height + floorHeight * half
      const label = '楼梯间'
      const at = (x: number, z: number, y: number) => ({ position: eyeAt(stair, x, z, y), label })
      flights.push(at(zero, landingZ, height), at(-flightCenter, landingZ, height), at(-flightCenter, stairFront, height),
        at(-flightCenter, stairBack, middle), at(-flightCenter, backZ, middle), at(flightCenter, backZ, middle),
        at(flightCenter, stairBack, middle), at(flightCenter, stairFront, upper), at(flightCenter, landingZ, upper),
        at(zero, landingZ, upper))
    }
    if (origin.floor > destination.floor) flights.reverse()
    const stairOn = (floor: number) => model.children.find((child) => child.userData.floor === floor)?.children.find(
      (child) => child.userData.amenity === 'stair' && child.position.x === stair.position.x)
    const startStair = stairOn(origin.floor)
    const endStair = stairOn(destination.floor)
    stops.push({ position: corridor(stair.position.x, origin.floor), label: `${origin.floor} 楼楼梯口`,
      doors: startStair && doorsIn(startStair) })
    flights[flights.length - one].doors = endStair && doorsIn(endStair)
    stops.push(...flights, { position: corridor(stair.position.x, destination.floor), label: `${destination.floor} 楼走廊` })
  }
  return [...stops, ...roomStops(destination)].filter((stop, index, all) =>
    index === zero || !stop.position.equals(all[index - one].position) || Boolean(stop.doors))
}

function planStops(model: Object3D, destination: Destination, origin?: Destination) {
  if (origin && origin.id !== destination.id) return indoorStops(model, origin, destination)
  const entrance = model.children.find((child) => child.userData.entrance === 'main')!
  const floors = model.children.filter((child) => typeof child.userData.floor === 'number')
  const firstFloor = floors.find((child) => child.userData.floor === one)!
  const stair = firstFloor.children.find((child) => child.userData.entranceStair)!
  const front = eyeAt(stair, zero, -roomEnd - wallThickness).z
  const entryX = entrance.position.x
  const landingZ = stairFront + stairFit.tread
  const backZ = stairBack - stairFit.tread
  const { paving, facadeOffset, reader } = building.entrance.mainFit
  const approach = building.entrance.canopyDepth
  const approachY = entryLobby.low + (groundLevel - entryLobby.low) * approach / paving.length
  const hallLabel = (floor: number) => `${floor} 楼走廊`
  const entryLabel = '南侧主入口'
  const stairLabel = '1 楼楼梯口'
  const entryEye = (z: number, y: number) => new Vector3(entryX, y + eyeHeight, z)
  const swipeFit = resident.swipe
  const readerPoint = entrance.localToWorld(new Vector3(reader.x, reader.y, facadeOffset + reader.depth))
  const scan = entryEye(readerPoint.z + swipeFit.standBack,
    entrance.position.y + (groundLevel - entrance.position.y) * (reader.depth + swipeFit.standBack) / paving.length)
  scan.x = readerPoint.x - swipeFit.standSide
  const scanCamera = entryEye(front + approach + swipeFit.standBack, approachY)
  scanCamera.x += swipeFit.cameraSide
  const stops: Stop[] = [
    { position: entryEye(front + paving.length + outsideDistance, groundLevel), label: '楼外' },
    { position: entryEye(front + paving.length, groundLevel), label: entryLabel },
    { position: entryEye(front + approach, approachY), label: entryLabel },
    { position: scan, label: entryLabel, doors: doorsIn(entrance), swipe: { reader: readerPoint, camera: scanCamera } },
    { position: entryEye(front, entryLobby.low), label: stairLabel },
    { position: eyeAt(stair, zero, entryLobby.stepsStart - building.entryLobby.fit.viewSetback, entryLobby.low),
      label: stairLabel, holdSeconds: entryViewSeconds },
    { position: eyeAt(stair, zero, entryLobby.stepsStart, entryLobby.low), label: stairLabel },
    { position: eyeAt(stair, zero, entryLobby.stepsEnd), label: stairLabel },
    { position: eyeAt(stair, zero, landingZ), label: stairLabel,
      doors: destination.floor === one ? doorsIn(stair) : undefined },
  ]

  if (destination.floor === one) {
    stops.push({ position: corridor(stair.position.x, one), label: hallLabel(one) })
  } else {
    for (let floor = one; floor < destination.floor; floor += one) {
      const height = (floor - one) * floorHeight
      const upper = height + floorHeight
      const middle = height + floorHeight * half
      const label = `楼梯 · 前往 ${floor + one} 楼`
      const at = (x: number, z: number, y: number) => ({ position: eyeAt(stair, x, z, y), label })
      stops.push(
        at(-flightCenter, landingZ, height),
        at(-flightCenter, stairFront, height),
        at(-flightCenter, stairBack, middle),
        at(-flightCenter, backZ, middle),
        at(flightCenter, backZ, middle),
        at(flightCenter, stairBack, middle),
        at(flightCenter, stairFront, upper),
        at(flightCenter, landingZ, upper),
      )
    }

    const exitFloor = floors.find((level) => level.userData.floor === destination.floor)!
    const exitStair = exitFloor.children.find((child) =>
      child.userData.amenity === 'stair' && child.position.x === stair.position.x)!
    stops.push(
      { position: eyeAt(stair, zero, landingZ, (destination.floor - one) * floorHeight),
        label: `${destination.floor} 楼楼梯口`, doors: doorsIn(exitStair) },
      { position: corridor(stair.position.x, destination.floor), label: hallLabel(destination.floor) },
    )
  }

  stops.push(...roomStops(destination))
  return stops.filter((stop, index) => index === zero || !stop.position.equals(stops[index - one].position)
    || Boolean(stop.doors))
}

function planLegs(stops: Stop[]) {
  const legs: Leg[] = []
  let previous: Pose | undefined
  let startDistance = zero
  for (let index = zero; index < stops.length - one; index += one) {
    const { position, doors, curtain, holdSeconds = zero, swipe } = stops[index]
    const next = stops[index + one]
    const delta = next.position.clone().sub(position)
    const distance = delta.length()
    const horizontal = Math.hypot(delta.x, delta.z)
    const yaw = horizontal > zero ? Math.atan2(delta.x, delta.z) : previous?.yaw ?? zero
    const from = { position, yaw }
    if (previous || doors || holdSeconds > zero) {
      const before = previous ?? from
      const angle = shortTurn(before.yaw, yaw)
      if (Math.abs(angle) > Number.EPSILON || doors || holdSeconds > zero) {
        legs.push({ from: before, to: { position, yaw: before.yaw + angle },
          distance: zero, startDistance, grade: zero,
          seconds: Math.max(turnSeconds * Math.abs(angle) / (Math.PI * half),
            swipe ? resident.swipe.seconds + doorSeconds : doors ? doorSeconds : zero, holdSeconds),
          label: next.label, doors, curtain, swipe })
      }
    }
    if (distance === zero) continue
    const to = { position: next.position, yaw }
    const grade = horizontal > zero ? delta.y / horizontal : zero
    legs.push({ from, to, distance, startDistance, grade, seconds: distance / pace, label: stops[index].label })
    startDistance += distance
    previous = to
  }
  return legs
}

export class Walkthrough {
  private readonly legs: Leg[]
  private readonly duration: number
  private readonly arrivalSeconds = resident.followDistance / pace
  private index = zero
  private elapsed = zero
  private totalElapsed = zero
  private startedLeg = false
  private passedReader = false
  private curtain?: { object: Object3D; x: number; scale: number }
  private readonly dormDoorTargets = new Map<Object3D, number>()
  private readonly cameraSpot = new Vector3()
  private readonly cameraAim = new Vector3()
  private readonly shotAim = new Vector3()
  private readonly entranceZ?: number
  readonly target = new Vector3()
  paused = false

  constructor(model: Object3D, readonly destination: Destination, private readonly visitor: Resident,
    readonly origin?: Destination) {
    this.legs = planLegs(planStops(model, destination, origin))
    this.duration = this.legs.reduce((total, leg) => total + leg.seconds, zero)
    const entranceDoors = this.legs.find((leg) => leg.swipe)?.doors
    this.entranceZ = entranceDoors?.[zero]?.getWorldPosition(new Vector3()).z
    for (const door of entranceDoors ?? []) {
      door.userData.target = door.userData.door.closed
    }
    for (const location of [origin, destination]) {
      if (location?.kind !== 'dorm') continue
      const door = doorsIn(location.model)[zero]
      if (door) this.dormDoorTargets.set(door, door.userData.target ?? door.rotation.y)
    }
    visitor.group.visible = true
  }

  get progress() { return Math.min(one, this.totalElapsed / (this.duration + this.arrivalSeconds)) }
  get finished() { return this.progress >= one }
  get isOutside() { return this.entranceZ !== undefined && this.visitor.group.position.z > this.entranceZ }
  get label() {
    if (this.finished) return `已到达 ${destinationTitle(this.destination)}`
    const leg = this.legs[this.index]
    if (leg?.swipe) return this.passedReader ? '校园卡验证通过 · 玻璃门已解锁' : '南侧主入口 · 刷校园卡'
    return leg?.label ?? `正在进入 ${destinationTitle(this.destination)}`
  }

  restoreScene() {
    for (const [door, target] of this.dormDoorTargets) door.userData.target = target
    this.dormDoorTargets.clear()
    if (!this.curtain) return
    const { object, x, scale } = this.curtain
    object.position.x = x
    object.scale.x = scale
    this.curtain = undefined
  }

  private aimCamera(camera: PerspectiveCamera, distance: number, seconds: number, swipe?: Swipe, swipeWeight = zero) {
    const trail = distance - resident.followDistance
    const first = this.legs[zero].from
    const last = this.legs.at(-one)!
    if (trail < zero) {
      this.cameraSpot.set(first.position.x + Math.sin(first.yaw) * trail, first.position.y,
        first.position.z + Math.cos(first.yaw) * trail)
    } else {
      // Sample the walked path so corners and doorways still constrain the camera's position.
      const leg = this.legs.find((leg) => leg.distance > zero && trail < leg.startDistance + leg.distance) ?? last
      const progress = Math.min(one, (trail - leg.startDistance) / leg.distance)
      this.cameraSpot.lerpVectors(leg.from.position, leg.to.position, progress)
    }
    this.cameraAim.copy(this.visitor.group.position)
    this.cameraAim.y += resident.shoulderY
    if (swipe) {
      this.cameraSpot.lerp(swipe.camera, swipeWeight)
      this.shotAim.copy(this.cameraAim).lerp(swipe.reader, half)
      this.cameraAim.lerp(this.shotAim, swipeWeight)
    } else if (this.index === this.legs.length) {
      const { position, yaw } = last.to
      const arrival = ease(Math.min(one, (this.totalElapsed - this.duration) / this.arrivalSeconds))
      this.shotAim.set(position.x + Math.sin(yaw) * lookDistance, position.y - resident.lookDown,
        position.z + Math.cos(yaw) * lookDistance)
      this.cameraAim.lerp(this.shotAim, arrival)
    }
    const blend = this.totalElapsed === zero ? one : one - Math.exp(-resident.cameraDamping * seconds)
    camera.position.lerp(this.cameraSpot, blend)
    this.target.copy(this.cameraAim)
    camera.lookAt(this.target)
  }

  update(camera: PerspectiveCamera, seconds: number) {
    if (this.paused || this.finished) return
    while (this.index < this.legs.length) {
      const leg = this.legs[this.index]
      if (!this.startedLeg) {
        if (!leg.swipe) for (const door of leg.doors ?? []) door.userData.target = door.userData.door.open
        if (leg.curtain) this.curtain = { object: leg.curtain, x: leg.curtain.position.x, scale: leg.curtain.scale.x }
        this.startedLeg = true
      }
      const advance = Math.min(seconds, leg.seconds - this.elapsed)
      this.elapsed += advance
      this.totalElapsed += advance
      seconds -= advance
      const progress = this.elapsed / leg.seconds
      const easedTurn = ease(progress)
      if (leg.curtain && this.curtain) {
        const fold = (one - showerCurtain.openWidthFraction) * easedTurn
        leg.curtain.scale.x = this.curtain.scale * (one - fold)
        leg.curtain.position.x = this.curtain.x - showerCurtain.width * half * fold
      }
      const yaw = leg.from.yaw + (leg.to.yaw - leg.from.yaw) * easedTurn
      let motion = zero
      let move = progress
      if (leg.distance > zero) {
        const ramp = Math.min(resident.travelMotion.transitionSeconds, leg.seconds * half)
        const before = this.legs[this.index - one]
        const after = this.legs[this.index + one]
        const start = before?.distance ? one : Math.min(one, this.elapsed / ramp)
        const end = after?.distance ? one : Math.min(one, (leg.seconds - this.elapsed) / ramp)
        motion = ease(start * end)
        // Ease departure and braking while preserving speed through straight sections.
        move = (this.elapsed - ramp * start * (one - start) ** 2 + ramp * end * (one - end) ** 2) / leg.seconds
      }
      const distance = leg.startDistance + leg.distance * move
      this.visitor.group.position.lerpVectors(leg.from.position, leg.to.position, move)
      this.visitor.group.position.y -= eyeHeight
      this.visitor.wearBackpack(this.isOutside)
      if (leg.swipe) {
        const tapAt = resident.swipe.tapAt
        const swipeWeight = ease(Math.min(progress / tapAt, (one - progress) / (one - tapAt)))
        const swipeYaw = progress < tapAt
          ? leg.from.yaw + shortTurn(leg.from.yaw, Math.PI) * ease(progress / tapAt)
          : Math.PI + shortTurn(Math.PI, leg.to.yaw) * ease((progress - tapAt) / (one - tapAt))
        const readerYaw = Math.atan2(leg.swipe.reader.x - leg.from.position.x, leg.swipe.reader.z - leg.from.position.z)
        this.visitor.poseTravel(swipeYaw, this.totalElapsed, distance, zero, shortTurn(swipeYaw, readerYaw) * swipeWeight, zero)
        this.visitor.updateFace('focused', this.totalElapsed, advance, { base: 'relaxed', strength: swipeWeight })
        this.visitor.swipe(leg.swipe.reader, swipeWeight)
        if (progress >= tapAt && !this.passedReader) {
          this.passedReader = true
          for (const door of leg.doors ?? []) door.userData.target = door.userData.door.open
        }
        this.aimCamera(camera, distance, advance, leg.swipe, Math.min(one, swipeWeight / half))
      } else {
        const headingChange = (leg.to.yaw - leg.from.yaw) * Math.sin(Math.PI * progress)
        this.visitor.poseTravel(yaw, this.totalElapsed, distance, motion, headingChange, leg.grade)
        this.visitor.updateFace('relaxed', this.totalElapsed, advance)
        this.aimCamera(camera, distance, advance)
      }
      if (this.elapsed < leg.seconds) break
      this.index += one
      this.elapsed = zero
      this.startedLeg = false
    }
    if (this.index === this.legs.length) {
      this.visitor.group.visible = false
      const advance = Math.min(seconds, this.duration + this.arrivalSeconds - this.totalElapsed)
      this.totalElapsed += advance
      const last = this.legs.at(-one)!
      const arrival = Math.max(zero, (this.totalElapsed - this.duration) / this.arrivalSeconds)
      const distance = last.startDistance + last.distance + resident.followDistance * ease(arrival)
      this.aimCamera(camera, distance, advance)
      if (this.finished) this.restoreScene()
    }
  }
}

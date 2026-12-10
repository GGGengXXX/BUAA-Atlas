import { Group, MathUtils, Vector3, type Object3D } from 'three'
import { addBox } from '../build/box'
import building from '../data/building.json'
import room from '../data/room.json'
import { palette } from '../materials/palette'
import { visitStages } from './dorm-life'
import type { Resident } from './resident'
import { buildPackingBag } from './packing-bag'
import { buildRestingSatchel } from './life-routines'

const fit = building.walkthrough.resident.chores.routines.dormVisit
const { zero, one, half } = room.constants
const yawTowards = (from: Vector3, to: Vector3) => Math.atan2(to.x - from.x, to.z - from.z)

export function placeDormBags(home: Object3D) {
  const cabinet = home.getObjectByName('门边衣柜')
  if (!cabinet) return
  const doors = cabinet.children.filter((part) => part.name === '门边柜门')
  const satchelDoor = doors[one]
  const backpackDoor = doors.at(-one)
  if (!satchelDoor || !backpackDoor) return
  const { entryCabinet } = room.furniture
  const width = (entryCabinet.length - entryCabinet.frame) / entryCabinet.columns - entryCabinet.frame
  const shelfY = entryCabinet.lowerDoorHeight + entryCabinet.frame

  const satchel = buildRestingSatchel()
  satchel.name = '门边衣柜里的挎包'
  satchel.position.set(zero, shelfY + building.walkthrough.resident.crossbody.case[one] * half,
    satchelDoor.position.z + width * half)
  satchel.rotation.y = -Math.PI * half
  cabinet.add(satchel)

  const backpack = buildPackingBag()
  backpack.setOpen(zero, one)
  backpack.group.name = '门边衣柜里的双肩背包'
  backpack.group.position.set(zero, shelfY, backpackDoor.position.z + width * half)
  cabinet.add(backpack.group)
  return backpack.group
}

export function buildDormVisit(scene: Object3D, home: Object3D, neighbor: Object3D, guest: Resident, host: Resident) {
  const book = new Group()
  book.name = '307 与 308 同学交接的笔记本'
  const [w, h, d] = fit.notebook
  addBox(book, palette.dailyItems.paper, [w, h, d], [zero, zero, zero], false)
  for (const side of [-one, one]) {
    addBox(book, palette.resident.card, [w, h * half * half, d], [zero, side * h * half, zero], false)
  }
  book.visible = false
  scene.add(book)
  const at = (model: Object3D, point: number[]) => model.localToWorld(new Vector3().fromArray(point))
  const mark = (model: Object3D, [x, z]: number[]) => at(model, [x, zero, z])
  const guestMark = mark(neighbor, fit.visitor)
  const hostMark = mark(neighbor, fit.host)
  const homeMark = mark(home, fit.visitor)
  const guestYaw = yawTowards(guestMark, hostMark)
  const hostYaw = yawTowards(hostMark, guestMark)
  const homeYaw = yawTowards(homeMark, mark(home, fit.host))
  const place = (resident: Resident, point: Vector3, yaw: number, time: number) => {
    resident.group.visible = true
    resident.group.position.copy(point)
    resident.poseWalk(yaw, time, false)
  }
  const hold = (resident: Resident, result: Vector3) => resident.group.localToWorld(result.fromArray(fit.hold))
  const start = new Vector3()
  const end = new Vector3()
  const handoff = guestMark.clone().lerp(hostMark, half)
  handoff.y += fit.exchangeHeight
  const carried = (resident: Resident) => {
    book.visible = true
    hold(resident, book.position)
    book.rotation.y = resident.group.rotation.y
    resident.holdNotebook(book, true, one)
  }
  return {
    camera(neighborRoom: boolean) {
      const model = neighborRoom ? neighbor : home
      return { position: at(model, fit.camera), target: at(model, fit.focus) }
    },
    reset() {
      book.visible = false
    },
    update(stage: number, progress: number, time: number, inTransit: boolean) {
      book.visible = false
      if (inTransit) {
        if (stage === visitStages.home && guest.group.visible) carried(guest)
        return
      }
      if (stage === visitStages.ready || stage === visitStages.home) {
        guest.wearBackpack(false)
        place(guest, homeMark, homeYaw, time)
        if (stage === visitStages.home) carried(guest)
        return
      }
      place(guest, guestMark, guestYaw, time)
      place(host, hostMark, hostYaw, time)
      hold(host, start)
      hold(guest, end)
      const pass = stage === visitStages.borrow ? MathUtils.smoothstep(progress, ...fit.pass as [number, number]) : zero
      book.visible = true
      book.position.lerpVectors(start, end, pass).lerp(handoff, Math.sin(Math.PI * pass))
      book.rotation.y = guestYaw
      const handoffProgress = stage === visitStages.borrow ? progress : zero
      host.holdNotebook(book, false, one - MathUtils.smoothstep(handoffProgress, ...fit.release as [number, number]))
      guest.holdNotebook(book, true, MathUtils.smoothstep(handoffProgress, ...fit.receive as [number, number]))
    },
  }
}

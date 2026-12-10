import { CanvasTexture, Group, Mesh, MeshBasicMaterial, PlaneGeometry, SRGBColorSpace, Vector3, type Object3D } from 'three'
import building from '../data/building.json'
import room from '../data/room.json'
import { palette } from '../materials/palette'

const fit = building.walkthrough.resident.chores.studyNotes
const { zero, one, half } = room.constants

export function buildStudyNotes(bed: Object3D, deskCenter: number) {
  const [width, depth] = fit.size
  const [x, y, z] = fit.offset
  const group = new Group()
  group.name = '右手演算用的草稿纸'
  group.position.set(x, room.furniture.desk.size.topHeight + y, deskCenter + z)
  group.rotation.y = Math.PI * half
  bed.add(group)
  const canvas = document.createElement('canvas')
  const [pixelsX, pixelsY] = fit.resolution
  canvas.width = pixelsX
  canvas.height = pixelsY
  const context = canvas.getContext('2d')
  const map = context ? new CanvasTexture(canvas) : null
  if (map) map.colorSpace = SRGBColorSpace
  const paper = new Mesh(new PlaneGeometry(width, depth), new MeshBasicMaterial({
    map, color: map ? palette.ui.surface : palette.signPaper, toneMapped: false,
  }))
  paper.rotation.x = -Math.PI * half
  group.add(paper)
  group.visible = false
  const tip = new Vector3()
  const support = new Vector3()
  let last = -one
  const elapsed = fit.rows.map(() => zero)

  return {
    update(seconds: number, question: number) {
      group.visible = true
      const row = Math.min(fit.formulas.length - one, question)
      elapsed[row] = Math.min(fit.secondsPerLine, elapsed[row] + seconds)
      const progress = elapsed[row] / fit.secondsPerLine
      const text = fit.formulas[row]
      const count = Math.floor(progress * text.length)
      const next = row * fit.resolution[zero] + count
      if (context && map && next !== last) {
        last = next
        context.fillStyle = palette.signPaper
        context.fillRect(zero, zero, pixelsX, pixelsY)
        context.fillStyle = palette.dormNoticeInk
        context.font = `${fit.fontSize}px "Microsoft YaHei", sans-serif`
        for (let index = zero; index <= row; index += one) {
          context.fillText(index === row ? text.slice(zero, count) : fit.formulas[index],
            pixelsX * fit.right, pixelsY * fit.rows[index])
        }
        map.needsUpdate = true
      }
      const across = fit.right + progress * (fit.left - fit.right)
      const phase = Math.PI * progress * text.length / half
      const fade = Math.sin(Math.PI * progress)
      const envelope = fade * fade
      const stroke = { turn: Math.sin(phase) * envelope, tilt: Math.cos(phase) * envelope }
      tip.set((across - half) * width, zero, (fit.rows[row] - half) * depth + stroke.turn * fit.strokeDepth)
      support.fromArray(fit.support)
      return { tip: group.localToWorld(tip), support: group.localToWorld(support), stroke }
    },
    hide() {
      group.visible = false
      elapsed.fill(zero)
      last = -one
    },
  }
}

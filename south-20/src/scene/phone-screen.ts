import { CanvasTexture, MeshBasicMaterial, SRGBColorSpace } from 'three'
import building from '../data/building.json'
import { palette } from '../materials/palette'

const layout = building.walkthrough.resident.chores.phone.screen
const ink = palette.resident.phoneScreen
const [width, height] = layout.size
const material = new MeshBasicMaterial({ color: ink.terrain, toneMapped: false })
let context: CanvasRenderingContext2D | null | undefined
let lastFrame = -1
let lastRound = -1

export function phoneScreenMaterial() {
  if (context === undefined && typeof document !== 'undefined') {
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    context = canvas.getContext('2d')
    if (context) {
      const map = new CanvasTexture(canvas)
      map.colorSpace = SRGBColorSpace
      material.map = map
      material.color.setScalar(1)
      material.needsUpdate = true
      updatePhoneScreen(0, 0)
    }
  }
  return material
}

function line(ctx: CanvasRenderingContext2D, points: number[][], color: string, weight: number) {
  ctx.beginPath()
  for (const [index, [x, y]] of points.entries()) {
    if (index === 0) ctx.moveTo(x, y)
    else ctx.lineTo(x, y)
  }
  ctx.strokeStyle = color
  ctx.lineWidth = weight
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.stroke()
}

function ring(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number, fill: string, stroke: string) {
  ctx.beginPath()
  ctx.arc(x, y, radius, 0, Math.PI * 2)
  ctx.fillStyle = fill
  ctx.fill()
  ctx.strokeStyle = stroke
  ctx.lineWidth = 1.5
  ctx.stroke()
}

export function updatePhoneScreen(time: number, round: number) {
  const ctx = context
  const frame = Math.floor(time * layout.rate)
  if (!ctx || (frame === lastFrame && round === lastRound)) return
  lastFrame = frame
  lastRound = round
  const [mapX, mapY, mapW, mapH] = layout.miniMap
  const [scoreX, scoreY, scoreW, scoreH] = layout.score
  ctx.fillStyle = ink.terrain
  ctx.fillRect(0, 0, width, height)
  line(ctx, layout.river, ink.river, layout.riverWidth)
  for (const path of [...layout.sideLanes, layout.lane]) line(ctx, path, ink.stone, layout.laneWidth)
  for (const [x, y, w, h] of layout.brush) {
    ctx.beginPath()
    ctx.ellipse(x, y, w, h, -0.18, 0, Math.PI * 2)
    ctx.fillStyle = ink.brush
    ctx.fill()
  }
  for (const [index, [x, y]] of layout.towers.entries()) {
    const team = index < layout.towers.length / 2 ? ink.ally : ink.opponent
    ring(ctx, x, y, 7, ink.ink, team)
    ctx.fillStyle = team
    ctx.fillRect(x - 2.5, y - 7, 5, 7)
  }
  const sway = Math.sin(time * 2.9 + round) * 6
  for (const [index, [x, y]] of layout.units.entries()) {
    const team = index < layout.units.length / 2 ? ink.ally : ink.opponent
    const push = team === ink.ally ? sway : -sway
    ring(ctx, x + push, y - push / 2, 4, team, ink.ink)
    line(ctx, [[x + push - 4, y - push / 2 - 7], [x + push + 4, y - push / 2 - 7]], team, 1.5)
  }
  const [heroX, heroY] = layout.character
  const attack = sway / 6
  ring(ctx, heroX + sway, heroY, 10 + attack * 2, ink.controls, ink.gold)
  ring(ctx, heroX + sway, heroY, 5, ink.ally, ink.line)
  line(ctx, [[heroX + sway, heroY], [heroX + 14 + sway, heroY - 9]], ink.gold, 2)

  ctx.fillStyle = ink.ink
  ctx.fillRect(mapX, mapY, mapW, mapH)
  ctx.save()
  ctx.translate(mapX, mapY)
  ctx.scale(mapW / width, mapH / height)
  line(ctx, layout.river, ink.river, layout.riverWidth)
  line(ctx, layout.lane, ink.stone, layout.laneWidth)
  for (const path of layout.sideLanes) line(ctx, path, ink.stone, layout.laneWidth)
  ring(ctx, heroX, heroY, 12, ink.ally, ink.line)
  ctx.restore()
  ctx.fillStyle = ink.ink
  ctx.fillRect(scoreX, scoreY, scoreW, scoreH)
  ctx.fillStyle = ink.line
  ctx.font = 'bold 10px sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(String(Math.max(1, round)) + '  /  5', scoreX + scoreW / 2, scoreY + scoreH / 2)
  for (const [index, [x, y, radius]] of layout.controls.entries()) {
    ring(ctx, x, y, radius, ink.ink, index === 0 ? ink.ally : ink.gold)
    ring(ctx, x, y, radius * 0.55, index === 0 ? ink.controls : index === 1 ? ink.spell : ink.river, ink.line)
  }
  if (material.map) material.map.needsUpdate = true
}

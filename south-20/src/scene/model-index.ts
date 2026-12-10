import building from '../data/building.json'
import { palette } from '../materials/palette'
import { destinationTitle, type Destination, type Walkthrough } from './walkthrough'

export function installModelIndex(destinations: Destination[], actions: {
  start: (destination: Destination, origin?: Destination) => void
  playback: () => void
  exit: () => void
}) {
  const toggle = document.querySelector<HTMLButtonElement>('#index-toggle')!
  const panel = document.querySelector<HTMLElement>('#model-index')!
  const status = document.querySelector<HTMLElement>('#route-status')!
  const modes = Array.from(panel.querySelectorAll<HTMLButtonElement>('[data-index-mode]'))
  const floorPicker = document.querySelector<HTMLElement>('#floor-picker')!
  const roomPicker = document.querySelector<HTMLElement>('#room-picker')!
  const start = document.querySelector<HTMLButtonElement>('#start-route')!
  const setOrigin = document.querySelector<HTMLButtonElement>('#set-route-origin')!
  const clearOrigin = document.querySelector<HTMLButtonElement>('#clear-route-origin')!
  const originLabel = document.querySelector<HTMLElement>('#route-origin-label')!
  const playback = document.querySelector<HTMLButtonElement>('#route-playback')!
  const exit = document.querySelector<HTMLButtonElement>('#route-exit')!
  const heading = document.querySelector<HTMLElement>('#route-destination')!
  const stage = document.querySelector<HTMLElement>('#route-stage')!
  const progress = document.querySelector<HTMLProgressElement>('#route-progress')!

  for (const [name, color] of Object.entries(palette.ui)) {
    document.documentElement.style.setProperty(`--ui-${name}`, color)
  }

  let floor = building.numbering.referenceFloor
  let selected: Destination | undefined
  let origin: Destination | undefined
  const floorButtons = new Map<number, HTMLButtonElement>()

  function setPanel(open: boolean) {
    toggle.setAttribute('aria-expanded', String(open))
    panel.hidden = !open
  }

  function updateSelection() {
    for (const button of roomPicker.querySelectorAll('button')) {
      button.setAttribute('aria-pressed', String(button.dataset.destination === selected?.id))
    }
    const same = selected?.id === origin?.id
    setOrigin.disabled = !selected || same
    clearOrigin.hidden = !origin
    originLabel.textContent = origin ? `起点为 ${destinationTitle(origin)}` : '起点为南侧主入口'
    start.disabled = !selected || same
    start.textContent = selected && !same ? `步行前往 ${destinationTitle(selected)}` : '选择目的地'
  }

  function appendGroup(name: string, items: Destination[], className: string) {
    if (!items.length) return
    const heading = document.createElement('h2')
    heading.textContent = name
    const group = document.createElement('div')
    group.className = className
    group.setAttribute('role', 'group')
    group.setAttribute('aria-label', name)
    for (const destination of items) {
      const button = document.createElement('button')
      button.type = 'button'
      button.dataset.destination = destination.id
      button.textContent = destination.kind === 'dorm' ? String(destination.number) : destination.name
      button.addEventListener('click', () => {
        selected = destination
        updateSelection()
      })
      group.append(button)
    }
    roomPicker.append(heading, group)
  }

  function renderLocations() {
    for (const [number, button] of floorButtons) {
      button.setAttribute('aria-pressed', String(number === floor))
    }
    roomPicker.replaceChildren()
    const locations = destinations.filter((destination) => destination.floor === floor)
    appendGroup('公共设施', locations.filter(({ kind }) => kind !== 'dorm'), 'view-buttons')
    for (const [side, name] of [['north', '北侧'], ['south', '南侧']] as const) {
      appendGroup(name, locations.filter((room) => room.kind === 'dorm' && room.side === side), 'room-buttons')
    }
    updateSelection()
  }

  for (const number of new Set(destinations.map((room) => room.floor))) {
    const button = document.createElement('button')
    button.type = 'button'
    button.textContent = `${number} 楼`
    button.addEventListener('click', () => {
      if (number === floor) return
      floor = number
      selected = undefined
      renderLocations()
    })
    floorButtons.set(number, button)
    floorPicker.append(button)
  }

  toggle.addEventListener('click', () => setPanel(panel.hidden === true))
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || panel.hidden) return
    setPanel(false)
    toggle.focus()
  })

  for (const button of modes) {
    button.addEventListener('click', () => {
      for (const mode of modes) {
        mode.setAttribute('aria-pressed', String(mode === button))
        document.getElementById(mode.getAttribute('aria-controls')!)!.hidden = mode !== button
      }
    })
  }

  for (const button of panel.querySelectorAll<HTMLButtonElement>('[data-close-index]')) {
    button.addEventListener('click', () => {
      setPanel(false)
      toggle.focus()
    })
  }

  setOrigin.addEventListener('click', () => {
    origin = selected
    updateSelection()
  })
  clearOrigin.addEventListener('click', () => {
    origin = undefined
    updateSelection()
  })
  start.addEventListener('click', () => {
    if (!selected || selected.id === origin?.id) return
    setPanel(false)
    actions.start(selected, origin)
    playback.focus()
  })
  playback.addEventListener('click', actions.playback)
  exit.addEventListener('click', () => {
    actions.exit()
    toggle.focus()
  })
  renderLocations()

  function showRoute(route?: Walkthrough) {
    status.hidden = !route
    if (!route) return
    const title = route.origin ? `${destinationTitle(route.origin)} → ${destinationTitle(route.destination)}`
      : `前往 ${destinationTitle(route.destination)}`
    const label = route.paused ? `已暂停 · ${route.label}` : route.label
    const action = route.finished ? '重走' : route.paused ? '继续' : '暂停'
    if (heading.textContent !== title) heading.textContent = title
    if (stage.textContent !== label) stage.textContent = label
    if (playback.textContent !== action) playback.textContent = action
    progress.value = route.progress
  }

  return { showRoute }
}

import { CatmullRomCurve3, ExtrudeGeometry, Group, Mesh, Path, Shape, TubeGeometry, Vector3 } from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { addBox } from '../build/box'
import building from '../data/building.json'
import room from '../data/room.json'
import { palette } from '../materials/palette'

const { zero, one, half } = room.constants
const { chores: { routines }, segments, roundSegments, bag: strapFit } = building.walkthrough.resident
const fit = routines.packShell
const { backpack, bagTrim, bagPatch } = palette.resident

function traceRoundedRectangle(path: Path, thickness: number, width: number, radius: number) {
  const x = thickness * half
  const y = width * half
  path.moveTo(-x + radius, -y)
  path.lineTo(x - radius, -y)
  path.quadraticCurveTo(x, -y, x, -y + radius)
  path.lineTo(x, y - radius)
  path.quadraticCurveTo(x, y, x - radius, y)
  path.lineTo(-x + radius, y)
  path.quadraticCurveTo(-x, y, -x, y - radius)
  path.lineTo(-x, -y + radius)
  path.quadraticCurveTo(-x, -y, -x + radius, -y)
}

function buildCompartment(parent: Group, thickness: number, height: number, width: number) {
  const { cornerRadius, wall, zipBandHeight } = fit
  const outline = new Shape()
  traceRoundedRectangle(outline, thickness, width, cornerRadius)
  const bottom = new ExtrudeGeometry(outline, { depth: wall, bevelEnabled: false, curveSegments: strapFit.strapSides })
  bottom.rotateX(-Math.PI * half)
  parent.add(new Mesh(bottom, backpack))

  const interior = new Path()
  traceRoundedRectangle(interior, thickness - wall / half, width - wall / half, cornerRadius - wall)
  outline.holes.push(interior)
  for (const [depth, bottomY, finish] of [
    [height - wall - zipBandHeight, wall, backpack],
    [zipBandHeight, height - zipBandHeight, bagTrim],
  ] as const) {
    const geometry = new ExtrudeGeometry(outline, { depth, bevelEnabled: false, curveSegments: strapFit.strapSides })
    geometry.rotateX(-Math.PI * half)
    const mesh = new Mesh(geometry, finish)
    mesh.position.y = bottomY
    parent.add(mesh)
  }
}

export function buildPackingBag() {
  const group = new Group()
  group.name = '桌上的长方体双肩书包'
  const [thickness, height, width] = routines.packSize
  const [pocketThickness, pocketHeight, pocketWidth] = routines.packPocket
  buildCompartment(group, thickness, height, width)

  const [pullX, pullY, pullZ] = fit.pull
  const mainPull = addBox(group, palette.steel, [pullX, pullZ, pullY],
    [thickness * half, height - pullZ * half, zero], false)
  mainPull.name = '主袋拉链头'

  const hingeX = -thickness * half
  const lid = new Group()
  lid.name = '掀开的主袋盖'
  lid.position.set(hingeX, height, zero)
  const lidPanel = new Mesh(new RoundedBoxGeometry(thickness, fit.lidHeight, width, roundSegments, fit.cornerRadius), backpack)
  lidPanel.position.set(-hingeX, fit.lidHeight * half, zero)
  lid.add(lidPanel)
  const handlePath = new CatmullRomCurve3(fit.handlePath.map(([x, y, z]) => new Vector3(x - hingeX, y - height, z)))
  const handle = new Mesh(new TubeGeometry(handlePath, segments, fit.handleRadius, strapFit.strapSides), bagTrim)
  handle.name = '书包顶部提手'
  lid.add(handle)
  group.add(lid)

  const pocket = new Group()
  pocket.name = '书包前袋'
  pocket.position.set(fit.pocketCenterX, fit.pocketBottom, zero)
  buildCompartment(pocket, pocketThickness, pocketHeight, pocketWidth)
  group.add(pocket)
  const mouth = fit.pocketBottom + pocketHeight
  const [start, end] = fit.pocketPullEnds
  const slider = addBox(group, palette.steel, [pullX, pullY, pullZ],
    [fit.pocketCenterX + pocketThickness * half, mouth - pullY * half, start], false)
  slider.name = '前袋拉链头'
  const [badgeX, badgeY, badgeZ] = fit.badge
  const [labelX, labelY, labelZ] = fit.badgeCenter
  addBox(group, bagPatch, [badgeX, badgeY, badgeZ], [labelX, labelY, labelZ], false)

  const shoulderPath = new CatmullRomCurve3(fit.shoulderPath.map(([x, y]) => new Vector3(x, y, zero)))
  const shoulder = new TubeGeometry(shoulderPath, segments, fit.strapThickness * half, strapFit.strapSides)
  shoulder.scale(one, one, fit.strapWidth / fit.strapThickness)
  for (const side of [-one, one]) {
    const strap = new Mesh(shoulder, bagTrim)
    strap.name = '书包肩带'
    strap.position.z = side * fit.shoulderOffset
    group.add(strap)
  }

  return {
    group,
    opening: new Vector3(zero, height, zero),
    pocketOpening: new Vector3(fit.pocketCenterX, mouth, zero),
    mainPull,
    slider,
    setOpen(mainOpen: number, pocketClosed: number) {
      lid.rotation.z = routines.packOpenTilt * mainOpen
      slider.position.z = start + (end - start) * pocketClosed
    },
  }
}

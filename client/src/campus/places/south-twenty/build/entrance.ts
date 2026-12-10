import {
  CanvasTexture, Group, MathUtils, Mesh, MeshBasicMaterial, PlaneGeometry, SRGBColorSpace,
} from "three";
import building from "../data/building.json" with { type: "json" };
import room from "../data/room.json" with { type: "json" };
import { palette } from "../palette.ts";
import { addBox, addBoxBetween } from "./box.ts";

const { zero, half, one } = room.constants;
const { doorWidth, doorHeight, canopyDepth, mainFit, mainAppearance, signText, steps, stepRise } = building.entrance;
const finish = palette.entrance;
const sides = [-one, one];

type Variant = "main" | "side";
type EntranceItem = { slot: number; variant: Variant };

export const entranceItems = building.entrance.items as EntranceItem[];

function printPlane(
  width: number,
  height: number,
  rasterHeight: number,
  paint: (context: CanvasRenderingContext2D, w: number, h: number) => void,
  fallbackColor = "#225774",
) {
  if (typeof document === "undefined") {
    return new Mesh(
      new PlaneGeometry(width, height),
      new MeshBasicMaterial({ color: fallbackColor, toneMapped: false }),
    );
  }
  const canvas = document.createElement("canvas");
  canvas.height = rasterHeight;
  canvas.width = Math.ceil((rasterHeight * width) / height);
  const context = canvas.getContext("2d");
  if (context) paint(context, canvas.width, canvas.height);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return new Mesh(
    new PlaneGeometry(width, height),
    new MeshBasicMaterial({ map: texture, alphaTest: half, toneMapped: false }),
  );
}

function label(
  group: Group,
  lines: string[],
  width: number,
  height: number,
  x: number,
  y: number,
  z: number,
  background: string,
  ink: string,
) {
  const panel = printPlane(width, height, mainFit.sign.textureHeight, (context, w, h) => {
    context.fillStyle = background;
    context.fillRect(0, 0, w, h);
    context.strokeStyle = ink;
    context.lineWidth = h * 0.025;
    context.strokeRect(w * 0.045, h * 0.08, w * 0.91, h * 0.84);
    context.fillStyle = ink;
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.font = `bold ${h * (lines.length === one ? 0.43 : 0.27)}px "Microsoft YaHei", sans-serif`;
    lines.forEach((line, index) => context.fillText(line, w * half, (h * (index + half)) / lines.length, w * 0.82));
  }, background);
  panel.position.set(x, y, z);
  group.add(panel);
}

function buildMainDoor(group: Group) {
  const door = mainFit.door;
  const metal = finish.mainDoorMetal;
  const trimWidth = (door.openingWidth - door.width) * half;
  const leafTop = door.height - door.headPanelHeight;
  const leafWidth = (door.width - door.gap) * half;
  const paneWidth = leafWidth - door.frame / half;
  const middleBottom = door.middleY - door.middleRail * half;
  const middleTop = door.middleY + door.middleRail * half;

  for (const side of sides) {
    const hinge = side * door.width * half;
    addBox(group, metal, [trimWidth, door.height, door.trimDepth],
      [hinge + side * trimWidth * half, door.height * half, zero]);

    const leaf = new Group();
    leaf.name = "door";
    // 向内敞开双扇玻璃门，便于玩家从校园步道直接步入一楼大厅。
    const openAngle = -side * MathUtils.degToRad(room.door.fit.openDegrees);
    leaf.rotation.y = openAngle;
    leaf.userData.door = { open: openAngle, closed: zero };
    leaf.position.set(hinge, zero, zero);
    group.add(leaf);

    const center = -side * leafWidth * half;
    for (const edge of [door.frame * half, leafWidth - door.frame * half]) {
      addBox(leaf, metal, [door.frame, leafTop, door.depth], [-side * edge, leafTop * half, zero]);
    }
    for (const [base, height] of [[zero, door.bottomRail], [middleBottom, door.middleRail],
      [leafTop - door.frame, door.frame]]) {
      addBox(leaf, metal, [paneWidth, height, door.depth], [center, base + height * half, zero]);
    }
    for (const [bottom, top] of [[door.bottomRail, middleBottom], [middleTop, leafTop - door.frame]]) {
      const pane = addBox(leaf, finish.glass, [paneWidth, top - bottom, door.glassDepth],
        [center, (bottom + top) * half, zero], false);
      pane.name = "主入口玻璃";
    }
    if (side < zero) {
      addBox(leaf, metal, [door.gap + door.frame * half, leafTop, door.glassDepth],
        [leafWidth + door.gap * half, leafTop * half, (door.depth + door.glassDepth) * half], false);
    }
    const handleX = -side * (leafWidth - door.handleInset);
    for (const face of sides) {
      addBox(leaf, palette.steel, [door.handleWidth, door.handleHeight, door.handleProjection],
        [handleX, door.middleY, face * (door.depth + door.handleProjection) * half], false);
    }
  }
  const head = addBox(group, metal, [door.openingWidth, door.headPanelHeight, door.trimDepth],
    [zero, leafTop + door.headPanelHeight * half, zero]);
  head.name = "主入口门楣封板";
  addBox(group, metal, [door.openingWidth, door.frame, door.thresholdDepth],
    [zero, -door.frame * half, zero], false);
}

function buildCanopy(group: Group) {
  const { canopy, sign, sconce } = mainFit;
  const span = canopy.width / canopy.panelCount;
  for (let index = zero; index < canopy.panelCount; index += one) {
    const x = -canopy.width * half + span * (index + half);
    addBox(group, finish.dark, [span - canopy.joint, canopy.height, canopyDepth],
      [x, canopy.bottom + canopy.height * half, canopyDepth * half]);
    addBox(group, finish.soffit, [span - canopy.joint, canopy.soffit, canopyDepth],
      [x, canopy.bottom - canopy.soffit * half, canopyDepth * half]);
  }
  for (const side of sides) {
    const x = side * sconce.x;
    addBox(group, palette.tube, [canopy.lampWidth, canopy.joint, canopy.lampWidth],
      [x, canopy.bottom - canopy.soffit, canopyDepth * half], false);
    addBox(group, finish.dark, [sconce.width, sconce.height, sconce.depth],
      [x, sconce.y, sconce.depth * half], false);
    addBox(group, palette.showerDiffuser, [sconce.width, sconce.height * half, sconce.depth],
      [x, sconce.y + sconce.height * half, sconce.depth * half], false);
  }

  const signZ = canopyDepth - sign.depth;
  const canopyTop = canopy.bottom + canopy.height;
  for (const fraction of sign.railFractions) {
    addBox(group, finish.dark, [sign.railWidth, sign.rail, sign.rail],
      [zero, sign.bottom + sign.height * fraction, signZ]);
  }
  const rackHeight = sign.bottom + sign.height * Math.max(...sign.railFractions) - canopyTop;
  for (const x of sign.supports) {
    addBox(group, finish.dark, [sign.rail, rackHeight, sign.rail],
      [x, canopyTop + rackHeight * half, signZ]);
  }
  const signY = sign.bottom + sign.height * half;
  const signFront = signZ + sign.depth;
  const paintLetters = (context: CanvasRenderingContext2D, w: number, h: number, ink: string) => {
    context.font = `900 ${h * 0.82}px "Microsoft YaHei", "PingFang SC", sans-serif`;
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.lineJoin = "round";
    context.strokeStyle = finish.letterEdge;
    context.lineWidth = h * 0.046;
    context.strokeText(signText, w * half, h * 0.53, w * 0.98);
    context.fillStyle = ink;
    context.fillText(signText, w * half, h * 0.53, w * 0.98);
  };
  const addLetters = (ink: string, z: number) => {
    const letters = printPlane(
      sign.width,
      sign.height,
      sign.textureHeight,
      (context, w, h) => paintLetters(context, w, h, ink),
      ink,
    );
    letters.position.set(zero, signY, z);
    group.add(letters);
  };
  addLetters(finish.letterEdge, signZ + sign.rail * half);
  addLetters(finish.letters, signFront);
}

function paintDrinks(context: CanvasRenderingContext2D, width: number, height: number) {
  const { rows, productsPerRow } = mainFit.vending;
  const shelf = height / rows;
  const cell = width / productsPerRow;
  context.fillStyle = finish.displayBacking;
  context.fillRect(0, 0, width, height);
  for (let row = 0; row < rows; row += 1) {
    const bottom = shelf * (row + 0.9);
    for (let column = 0; column < productsPerRow; column += 1) {
      const x = (column + 0.18) * cell;
      const body = cell * (0.62 + ((row + column) % 3) * 0.06);
      const bottle = (row + column) % 4 !== 0;
      const top = bottom - shelf * (0.56 + ((column * 7 + row) % 5) * 0.045);
      const color = finish.productColors[(column + row * 3) % finish.productColors.length];
      context.fillStyle = finish.productShade;
      context.fillRect(x + body * 0.13, top + shelf * 0.06, body, bottom - top);
      context.fillStyle = bottle ? finish.displayBorder : color;
      context.beginPath();
      context.roundRect(x, top + shelf * 0.13, body, bottom - top - shelf * 0.13, body * 0.22);
      context.fill();
      context.fillStyle = color;
      if (bottle) context.fillRect(x + body * 0.31, top, body * 0.38, shelf * 0.16);
      context.fillRect(x, top + shelf * 0.29, body, shelf * 0.22);
      context.fillStyle = finish.displayBorder;
      context.fillRect(x + body * 0.16, top + shelf * 0.37, body * 0.63, shelf * 0.036);
    }
    context.fillStyle = finish.displayBorder;
    context.fillRect(0, bottom, width, shelf * 0.072);
    context.fillStyle = finish.productShade;
    for (let column = 0; column < productsPerRow; column += 1) {
      context.fillRect((column + 0.34) * cell, bottom + shelf * 0.022, cell * 0.3, shelf * 0.025);
    }
  }
}

function buildVending(group: Group) {
  const v = mainFit.vending;
  const top = v.height;
  const face = v.depth;
  const displayWidth = v.width - v.frame / half;
  const displayY = v.base + v.displayHeight * half;
  const machine = new Group();
  machine.position.x = v.x;
  group.add(machine);
  addBox(machine, finish.vendingBody, [v.width, v.height, v.depth],
    [zero, v.height * half, face * half]);
  addBox(machine, finish.dark, [displayWidth + v.frame * half, v.displayHeight + v.frame * half, v.glassGap],
    [zero, displayY, face], false);
  const display = printPlane(displayWidth, v.displayHeight, v.textureHeight, paintDrinks, finish.displayBacking);
  display.position.set(zero, displayY, face + v.glassGap);
  machine.add(display);
  addBox(machine, palette.steel, [displayWidth, v.base - v.frame, v.glassGap],
    [zero, v.base * half, face], false);
  addBox(machine, finish.dark, [v.screenWidth, v.screenHeight, v.frame * half],
    [v.screenX, v.screenY, face + v.glassGap], false);
  addBox(machine, palette.doorUpperPanel, [v.screenWidth * half, v.screenHeight * half, v.glassGap],
    [v.screenX, v.screenY, face + v.frame * half], false);

  addBox(machine, finish.awning, [v.awningWidth, v.glassGap, face + v.awningDepth],
    [zero, top, (face + v.awningDepth) * half]);
  const fabric = new PlaneGeometry(v.awningWidth, v.awningHeight, v.segments);
  const vertices = fabric.attributes.position;
  for (let index = zero; index < vertices.count; index += one) {
    const phase = (vertices.getX(index) / v.awningWidth) * v.waves * Math.PI / half;
    const hanging = half - vertices.getY(index) / v.awningHeight;
    vertices.setY(index, vertices.getY(index) + v.scallop * Math.cos(phase) * hanging);
    vertices.setZ(index, v.fold * Math.sin(phase) * hanging);
  }
  fabric.computeVertexNormals();
  const valance = new Mesh(fabric, finish.awning);
  valance.position.set(zero, top - v.awningHeight * half, face + v.awningDepth);
  machine.add(valance);
}

function buildApproach(group: Group) {
  const { paving, fireBox, wallSign, reader } = mainFit;
  // 门前铺装微抬 24mm 平铺在校园地面上，防 Z-fighting 且无缝衔接南侧步道。
  const padLift = 0.024;
  for (let row = zero; row * paving.tileLength < paving.length; row += one) {
    const start = row * paving.tileLength;
    const end = Math.min(start + paving.tileLength, paving.length);
    const z = (start + end) * half;
    const left = -paving.width * half;
    for (let column = zero, x = left - (row % sides.length) * paving.tileWidth * half;
      x < -left; column += one, x += paving.tileWidth) {
      const from = Math.max(x, left);
      const to = Math.min(x + paving.tileWidth, -left);
      const material = finish.pavers[(column + row) % finish.pavers.length];
      addBox(group, material,
        [to - from - paving.joint, padLift, end - start - paving.joint],
        [(from + to) * half, padLift * half, z], false);
    }
  }
  for (const side of sides) {
    const x = side * fireBox.x;
    const y = fireBox.height * half;
    addBox(group, finish.fireCase, [fireBox.width, fireBox.height, fireBox.depth],
      [x, y, fireBox.depth * half]);
    addBox(group, finish.fireCase, [fireBox.width + fireBox.rim, fireBox.rim, fireBox.depth + fireBox.rim],
      [x, fireBox.height, fireBox.depth * half], false);
    label(group, mainAppearance.fireBoxText, fireBox.width - fireBox.rim, fireBox.height * half,
      x, y, fireBox.depth + fireBox.rim * half, finish.fireCase.color.getStyle(), finish.fireInk);
  }
  addBox(group, finish.metal, [wallSign.width, wallSign.height, wallSign.depth],
    [wallSign.x, wallSign.y, wallSign.depth * half], false);
  label(group, mainAppearance.wallSignText, wallSign.width, wallSign.height,
    wallSign.x, wallSign.y, wallSign.depth + paving.joint, finish.plaque, finish.plaqueInk);
  addBox(group, finish.dark, [reader.width, reader.height, reader.depth],
    [reader.x, reader.y, reader.depth * half], false);
  addBox(group, palette.exit, [reader.indicator, reader.indicator, paving.joint],
    [reader.x, reader.y, reader.depth], false);
}

function buildMain(group: Group) {
  const facade = new Group();
  facade.position.z = mainFit.facadeOffset;
  group.add(facade);
  buildMainDoor(facade);
  buildCanopy(facade);
  buildVending(facade);
  buildApproach(facade);
}

function buildSide(group: Group) {
  const s = building.entrance.sideFit;
  const { leafThickness, handleLength, handleProjection, handleStock, handleInset, handleY } = room.door.fit;
  const doorHalf = doorWidth * half;
  const baseDrop = -steps * stepRise;
  addBoxBetween(group, palette.exteriorWall,
    [-doorHalf - s.landingExtension, baseDrop, zero],
    [doorHalf + s.landingExtension, zero, s.landingDepth], false);
  // 东侧副入口外接三级台阶落回校园地面。
  const tread = 0.30;
  for (let i = zero; i < steps; i += one) {
    const top = -(i + one) * stepRise;
    if (top <= baseDrop + 0.001) continue;
    const z0 = s.landingDepth + i * tread;
    addBoxBetween(group, palette.exteriorTrim,
      [-doorHalf - s.landingExtension, baseDrop, z0],
      [doorHalf + s.landingExtension, top, z0 + tread], false);
  }
  addBox(group, finish.metal, [doorWidth + s.trim / half, s.trim, s.trimDepth],
    [zero, doorHeight + s.trim * half, s.trimDepth * half], false);

  const leafWidth = (doorWidth - leafThickness) * half;
  for (const side of sides) {
    addBox(group, finish.metal, [s.trim, doorHeight, s.trimDepth],
      [side * (doorHalf + s.trim * half), doorHeight * half, s.trimDepth * half], false);
    const x = side * (doorWidth - leafWidth) * half;
    addBox(group, palette.door, [leafWidth, doorHeight, leafThickness],
      [x, doorHeight * half, s.leafOffset]);
    addBox(group, finish.metal, [s.glazingWidth + s.glazingRebate, s.glazingHeight + s.glazingRebate, leafThickness],
      [x, s.glazingCenterY, s.leafOffset + leafThickness * half], false);
    addBox(group, palette.windowPane, [s.glazingWidth, s.glazingHeight, leafThickness * half],
      [x, s.glazingCenterY, s.leafOffset + leafThickness], false);
    addBox(group, palette.steel, [leafWidth - s.glazingRebate, s.kickHeight, leafThickness * half],
      [x, s.kickHeight * half, s.leafOffset + leafThickness * half], false);
    addBox(group, palette.steel, [handleLength, handleStock, handleProjection],
      [side * (handleInset + leafThickness), handleY, s.leafOffset + leafThickness * half + handleProjection * half], false);
  }

  const y = doorHeight + s.canopyHeightOffset;
  const slope = Math.atan2(s.canopyRise, s.canopyDepth);
  const sheetDepth = Math.hypot(s.canopyDepth, s.canopyRise);
  const sheet = addBox(group, palette.sideEntranceCanopy, [s.canopyWidth, s.canopyPanel, sheetDepth],
    [zero, y + s.canopyRise * half, s.canopyDepth * half]);
  sheet.rotation.x = slope;
  addBox(group, finish.dark, [s.canopyWidth, s.fasciaHeight, s.canopyPanel],
    [zero, y, s.canopyDepth], false);
  for (const side of sides) {
    const x = side * s.bracketOffset;
    const brace = addBox(group, finish.metal,
      [s.bracketWidth, s.bracketWidth, Math.hypot(s.canopyDepth, s.bracketDrop)],
      [x, y - s.bracketDrop * half, s.canopyDepth * half], false);
    brace.rotation.x = -Math.atan2(s.bracketDrop, s.canopyDepth);
  }
  for (const x of s.lampOffsets) {
    addBox(group, finish.dark, [s.lampWidth, s.lampHeight, s.lampDepth],
      [x, doorHeight - s.lampHeight * half, s.lampDepth * half], false);
    addBox(group, palette.showerDiffuser, [s.lampWidth * half, s.lampHeight * half, s.lampDepth * half],
      [x, doorHeight - s.lampHeight * half, s.lampDepth], false);
  }
}

export function buildEntrance(x: number, zFace: number, variant: Variant, elevation = zero) {
  const group = new Group();
  group.userData.entrance = variant;
  if (variant === "main") {
    buildMain(group);
  } else {
    buildSide(group);
  }
  group.position.set(x, elevation, zFace);
  return group;
}

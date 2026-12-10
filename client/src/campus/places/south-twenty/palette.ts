import { Color, DoubleSide, MeshBasicMaterial, MeshStandardMaterial, type MeshStandardMaterialParameters } from "three";
import { makeSurface } from "./surface.ts";

function indoorMat(params: MeshStandardMaterialParameters) {
  const mat = new MeshStandardMaterial(params);
  mat.userData.noSnow = true;
  if (!params.transparent) {
    const warmTint = new Color(params.color ?? "#e6dfd2").lerp(new Color("#fff4df"), 0.20);
    mat.emissive.copy(warmTint);
    mat.emissiveIntensity = 0.22;
  }
  return mat;
}

function outdoorMat(params: MeshStandardMaterialParameters) {
  return new MeshStandardMaterial(params);
}

function glassMat(params: MeshStandardMaterialParameters) {
  const mat = new MeshStandardMaterial(params);
  mat.userData._isWindowGlass = true;
  mat.userData.noSnow = true;
  return mat;
}

/**
 * 南区 20 公寓水彩调色板：
 * 保留 20 公寓实拍色相特征，同时对齐校园水彩暖光冷影色板与玻璃/积雪/自发光渲染标记。
 */
export const palette = {
  wall: makeSurface("paint", { color: "#f3eee4", roughness: 0.86 }, { indoors: true }),
  exteriorWall: makeSurface("concrete", { color: "#e3dbcc", roughness: 0.90 }, { indoors: false }),
  exteriorTrim: makeSurface("paint", { color: "#efe9dc", roughness: 0.72 }, { indoors: false }),
  roofFelt: makeSurface("concrete", { color: "#7f827c", roughness: 0.94 }, { indoors: false }),
  floor: makeSurface("concrete", { color: "#95958d", roughness: 0.62 }, { indoors: true }),
  dormFloor: makeSurface("tile", { color: "#dfd6c7", roughness: 0.60 }, { indoors: true }),
  frame: indoorMat({ color: "#d8d8d2", roughness: 0.72 }),
  appliance: indoorMat({ color: "#eae6dc", roughness: 0.52 }),
  desk: makeSurface("wood", { color: "#e2be8d", roughness: 0.68 }, { indoors: true }),
  cabinet: indoorMat({ color: "#d8cec0", roughness: 0.74 }),
  mattress: makeSurface("paint", { color: "#c5beb0", roughness: 0.96 }, { indoors: true }),
  pillow: indoorMat({ color: "#e7e1d4", roughness: 0.98 }),
  blue: indoorMat({ color: "#3f8cb8", roughness: 0.62 }),
  dormLockerDoor: indoorMat({ color: "#3c68a3", roughness: 0.62 }),
  bookCover: ["#3c667d", "#b56e43", "#6f7d59"].map((color) =>
    indoorMat({ color, roughness: 0.88 })),
  bookJacket: indoorMat({ color: "#e7e0d2", roughness: 0.86 }),
  bookPages: indoorMat({ color: "#f2e7ce", roughness: 0.98 }),
  bedCurtain: indoorMat({ color: "#739a98", roughness: 0.98, side: DoubleSide }),
  dormWindowCurtain: indoorMat({ color: "#7c92a8", roughness: 0.98, side: DoubleSide }),
  dailyItems: {
    blanket: ["#889ea9", "#a38d7d"].map((color) => indoorMat({ color, roughness: 0.97 })),
    blanketBand: indoorMat({ color: "#c9c8c0", roughness: 0.95 }),
    lamp: indoorMat({ color: "#404f57", roughness: 0.68, metalness: 0.14 }),
    mug: indoorMat({ color: "#78999f", roughness: 0.36 }),
    bottle: indoorMat({ color: "#966f67", roughness: 0.66, metalness: 0.10 }),
    bottleCap: indoorMat({ color: "#494d4c", roughness: 0.70 }),
    tissues: indoorMat({ color: "#bdbda8", roughness: 0.89 }),
    paper: indoorMat({ color: "#f2ede0", roughness: 0.95, side: DoubleSide }),
    pencil: indoorMat({ color: "#c4925e", roughness: 0.78 }),
    towels: ["#aebcb5", "#dbccb4"].map((color) => indoorMat({ color, roughness: 0.99 })),
  },
  chair: indoorMat({ color: "#2c66a4", roughness: 0.64 }),
  door: indoorMat({ color: "#dfd0ae", roughness: 0.74 }),
  doorFrame: indoorMat({ color: "#887e71", roughness: 0.64 }),
  doorTransomPrivacy: indoorMat({ color: "#c3cfcc", roughness: 0.82 }),
  windowTrack: outdoorMat({ color: "#8e9ba1", roughness: 0.50 }),
  windowPane: glassMat({ color: "#9db8c9", roughness: 0.20, metalness: 0.08 }),
  dormWindowGlass: indoorMat({
    color: "#b8d6e2", transparent: true, opacity: 0.18, depthWrite: false, roughness: 0.24, side: DoubleSide,
  }),
  gablePlaque: outdoorMat({ color: "#214ba8", roughness: 0.48 }),
  gablePlaqueText: "#f6f8fb",
  gablePlaqueSubtitle: "#dce6ff",
  transomGlass: indoorMat({
    color: "#c5d8da", roughness: 0.34, transparent: true, opacity: 0.56, depthWrite: false,
  }),
  dormNoticeInk: "#315a82",
  doorUpperPanel: new MeshBasicMaterial({ color: "#f7f5ee", toneMapped: false }),
  fireDoor: indoorMat({ color: "#5a7c92", roughness: 0.64 }),
  fireDoorGlass: indoorMat({
    color: "#c2d8e2", transparent: true, opacity: 0.34, depthWrite: false, roughness: 0.26,
  }),
  signPaper: "#f7f5ee",
  signInk: "#1e262c",
  floorBadgeInk: "#b23e3e",
  floorBadgeBorder: "#445f98",
  exitSignBackground: "#1e6340",
  exitSignInk: "#e4ffef",
  rail: indoorMat({ color: "#c5d0c9", roughness: 0.64 }),
  skirting: indoorMat({ color: "#434242", roughness: 0.70 }),
  cableTray: indoorMat({ color: "#b1afa6", roughness: 0.66 }),
  conduit: indoorMat({ color: "#d1cdc2", roughness: 0.72 }),
  vent: indoorMat({ color: "#657178", roughness: 0.68 }),
  band: outdoorMat({ color: "#f5f0e4", roughness: 0.78 }),
  steel: indoorMat({ color: "#c8ccd0", metalness: 0.20, roughness: 0.52 }),
  dryingCloth: ["#343e4c", "#e2d7bf", "#55595e", "#202a3b"].map((color) =>
    indoorMat({ color, roughness: 0.96 })),
  tile: makeSurface("tile", { color: "#f4f1e8", roughness: 0.46 }, { indoors: true }),
  wetFloor: makeSurface("tile", { color: "#c8d9e2", roughness: 0.52 }, { indoors: true }),
  nosing: indoorMat({ color: "#dfab4a", roughness: 0.60 }),
  handrail: indoorMat({ color: "#3d3d40", roughness: 0.58 }),
  fire: indoorMat({ color: "#b84034", roughness: 0.60 }),
  exit: new MeshBasicMaterial({ color: "#31945f", toneMapped: false }),
  curtain: indoorMat({ color: "#ecebe6", roughness: 0.98 }),
  showerCurtainPattern: ["#5a5d63", "#a9acb0"],
  showerReaderFace: indoorMat({ color: "#282e33", roughness: 0.52 }),
  showerReaderDisplay: indoorMat({ color: "#3f585c", roughness: 0.38 }),
  showerEntryCloth: "#aea9a3",
  showerEntryLettering: "#1b2024",
  lockerBody: indoorMat({ color: "#bebdb9", roughness: 0.68 }),
  lockerDoor: indoorMat({ color: "#d8d6d0", roughness: 0.62 }),
  showerSwitch: indoorMat({ color: "#f6f4ee", roughness: 0.56 }),
  showerDiffuser: new MeshBasicMaterial({ color: "#fffdf6", toneMapped: false }),
  showerMirrorTint: "#dbe4ea",
  mirror: glassMat({ color: "#d2e2ec", roughness: 0.14, metalness: 0.22 }),
  laundryMirrorTint: "#d5e2ea",
  washerDoorGlass: indoorMat({
    color: "#4d606f", roughness: 0.22, metalness: 0.16, transparent: true, opacity: 0.52, depthWrite: false,
  }),
  washerDisplay: new MeshBasicMaterial({ color: "#eab070", toneMapped: false }),
  glass: glassMat({ color: "#bed7e6", roughness: 0.18, metalness: 0.10 }),
  tube: new MeshBasicMaterial({ color: "#fffbf0", toneMapped: false }),
  sideEntranceCanopy: outdoorMat({ color: "#383f46", roughness: 0.72 }),
  entrance: {
    metal: outdoorMat({ color: "#687176", metalness: 0.32, roughness: 0.46 }),
    mainDoorMetal: outdoorMat({ color: "#a1a8ac", metalness: 0.30, roughness: 0.36 }),
    dark: outdoorMat({ color: "#2d3038", roughness: 0.68 }),
    soffit: outdoorMat({ color: "#babbb8", roughness: 0.62 }),
    glass: indoorMat({
      color: "#bddcf0", transparent: true, opacity: 0.22, roughness: 0.18, depthWrite: false,
    }),
    letters: "#3654ff",
    letterEdge: "#181a6e",
    nightLetters: "#4466ff",
    letterGlow: "#2348ff",
    lobbyLight: "#eef2ff",
    light: "#fff0d6",
    vendingBody: outdoorMat({ color: "#1c3160", roughness: 0.52 }),
    awning: outdoorMat({ color: "#28406e", roughness: 0.94, side: DoubleSide }),
    displayBacking: "#8096ae",
    displayBorder: "#f4faff",
    productShade: "#223b54",
    productColors: ["#3279c0", "#d6424e", "#7fae55", "#f6a947", "#6ec9b8", "#ebe3d3", "#6d4e85"],
    fireCase: outdoorMat({ color: "#942b2f", roughness: 0.58 }),
    fireInk: "#ffe0d7",
    plaque: "#28464e",
    plaqueInk: "#eaf2ee",
    pavers: ["#9a9893", "#a5a29b", "#aba79f", "#9e9d97"].map(
      (color) => outdoorMat({ color, roughness: 0.92 }),
    ),
  },
};

import { library, local, type Point } from "./data/campus.ts";

export type LocalBox = [number, number, number, number]; // 西、北、东、南边线
const { north, south, arcade, right, westDoor, southDoor, northDoor } = library;
const wall = 0.46;

// 西檐廊、本馆三个入口与中庭共用一张平面，供外壳、碰撞和寻路读取。
export const libraryWalls: LocalBox[] = [
  [arcade, north, arcade + wall, westDoor[0]], [arcade, westDoor[1], arcade + wall, south],
  [right - wall, north, right, south],
  [arcade, north, northDoor[0], north + wall], [northDoor[1], north, right, north + wall],
  [arcade, south - wall, southDoor[0], south], [southDoor[1], south - wall, right, south],
];
export const libraryShelves: LocalBox[] = [];
export const libraryDesks: LocalBox[] = [];
for (const v of [26, 31, 36, 80, 85, 90]) {
  libraryShelves.push([151, v, 162, v + 0.65]);
  libraryDesks.push([109.5, v, 115.5, v + 1.5]);
}
libraryShelves.push([112, 16.5, 120, 17.3], [149, 94, 161, 94.75]);
export const serviceDesk: LocalBox = [123, 93.5, 129, 95];
export const readingStairs: LocalBox = [147.8, 47.5, 164, 71];
export const libraryFurniture = [...libraryShelves, ...libraryDesks, serviceDesk, readingStairs];

export function libraryIndoors(x: number, z: number) {
  const [u, v] = local([x, z]);
  return u > arcade && u < right && v > north && v < south;
}

export const libraryEntrances: Record<string, Point> = {
  west: [104, (westDoor[0] + westDoor[1]) / 2],
  north: [(northDoor[0] + northDoor[1]) / 2, 3.2],
  south: [(southDoor[0] + southDoor[1]) / 2, 112],
};

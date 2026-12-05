import { defineMeta } from "../../engine/schema.ts";

export const meta = defineMeta({
  "id": "teaching-five",
  "name": "第五馆 · 一层教室",
  "building": "190444429",
  "entrance": {
    "point": [
      889.91,
      419.3
    ],
    "outward": -180
  },
  "verified": false,
  "sources": [
    "北门位置与朝向：OpenStreetMap 建筑 190444429，client/src/campus/data/entrances.js",
    "楼内布局为示意：北门厅、南北走廊、两侧教室/机房/研讨室；教室尺寸按常见 7 m × 7.5 m，待实地核对"
  ]
});

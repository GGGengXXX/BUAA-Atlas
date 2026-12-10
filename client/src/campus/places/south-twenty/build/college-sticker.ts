import { CanvasTexture, Mesh, MeshBasicMaterial, PlaneGeometry, SRGBColorSpace } from "three";
import room from "../data/room.json" with { type: "json" };

const [width, height] = room.door.collegeSticker.size;
const geometry = new PlaneGeometry(width, height);
let material: MeshBasicMaterial | undefined;

export function buildCollegeSticker() {
  if (!material) {
    if (typeof document !== "undefined") {
      const canvas = document.createElement("canvas");
      canvas.width = 256;
      canvas.height = Math.round((canvas.width * height) / width);
      const context = canvas.getContext("2d");
      if (context) {
        context.fillStyle = "#225774";
        context.beginPath();
        context.roundRect(8, 8, canvas.width - 16, canvas.height - 16, 40);
        context.fill();
        context.fillStyle = "#f7f5ee";
        context.textAlign = "center";
        context.textBaseline = "middle";
        context.font = "bold 94px sans-serif";
        context.fillText("20", canvas.width / 2, 91);
        context.font = "bold 27px sans-serif";
        context.fillText("学生公寓", canvas.width / 2, 158);
      }
      const map = new CanvasTexture(canvas);
      map.colorSpace = SRGBColorSpace;
      material = new MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false });
    } else {
      material = new MeshBasicMaterial({ color: "#225774", toneMapped: false });
    }
  }
  const sticker = new Mesh(geometry, material);
  sticker.name = "20 学生公寓门贴";
  return sticker;
}

import * as T from "three";

export const coachBlue = "#0d56b8";
export const coachWhite = "#f2f5f9";
const font = '"PingFang SC","Microsoft YaHei",sans-serif';

export function coachTexture(width: number, height: number, draw: (g: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement("canvas");
  canvas.width = width; canvas.height = height;
  draw(canvas.getContext("2d")!);
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

function sideLivery(north: boolean) {
  const width = 2048, height = 512;
  return coachTexture(width, height, (g) => {
    // 图稿以车头在左为基准。北面映射时反绘图形，校名和英文单独正向绘制。
    const x = (meters: number) => (meters + 5.90) / 11.80 * width;
    const y = (meters: number) => (3.30 - meters) / (3.30 - 0.42) * height;
    g.fillStyle = coachWhite;
    g.fillRect(0, 0, width, height);
    g.save();
    if (north) { g.translate(width, 0); g.scale(-1, 1); }
    const blue = g.createLinearGradient(0, 314, 0, 512);
    blue.addColorStop(0, "#116bd5");
    blue.addColorStop(0.64, coachBlue);
    blue.addColorStop(1, "#0a48a2");
    g.fillStyle = blue;
    g.beginPath();
    g.moveTo(0, 473);
    g.lineTo(537, 466);
    g.bezierCurveTo(661, 381, 803, 350, 1153, 354);
    g.bezierCurveTo(1007, 367, 933, 416, 877, 461);
    g.lineTo(938, 460);
    g.bezierCurveTo(1077, 369, 1156, 361, 1308, 375);
    g.bezierCurveTo(1592, 393, 1840, 388, 2048, 370);
    g.lineTo(width, height); g.lineTo(0, height);
    g.closePath(); g.fill();
    // 照片中的两道银灰线从车尾上方起势，向校名字样旁收尖。
    g.fillStyle = "#aebcc9";
    g.beginPath(); g.moveTo(2048, 296);
    g.bezierCurveTo(1908, 301, 1795, 323, 1555, 282);
    g.bezierCurveTo(1397, 255, 1288, 298, 1051, 331);
    g.bezierCurveTo(1276, 311, 1418, 279, 1552, 303);
    g.bezierCurveTo(1805, 348, 1956, 319, 2048, 319);
    g.closePath(); g.fill();
    g.fillStyle = "#ced8df";
    g.beginPath(); g.moveTo(2048, 329);
    g.bezierCurveTo(1806, 340, 1756, 356, 1543, 326);
    g.bezierCurveTo(1401, 306, 1271, 331, 1090, 348);
    g.bezierCurveTo(1349, 336, 1426, 325, 1545, 341);
    g.bezierCurveTo(1776, 377, 1877, 348, 2048, 342);
    g.closePath(); g.fill();

    // 车窗保留深色玻璃边框、座椅轮廓及不同开合状态的褶皱窗帘。
    const glassTop = y(2.98), glassBottom = y(1.99);
    g.fillStyle = "#151e27";
    g.fillRect(0, glassTop - 2, width, glassBottom - glassTop + 6);
    const pane = g.createLinearGradient(0, glassTop, 0, glassBottom);
    pane.addColorStop(0, "#345365");
    pane.addColorStop(0.40, "#263f4a");
    pane.addColorStop(0.77, "#233743");
    pane.addColorStop(1, "#172632");
    const start = x(north ? -3.96 : -5.38), end = x(5.64);
    const columns = north ? 7 : 8;
    for (let i = 0; i < columns; i++) {
      const step = (end - start) / columns, a = start + i * step + 7, b = a + step - 13;
      g.save();
      g.beginPath();
      g.roundRect(a, glassTop + 6, b - a, glassBottom - glassTop - 12, 8);
      g.clip();
      g.fillStyle = pane;
      g.fillRect(a, glassTop, b - a, glassBottom - glassTop);
      for (let j = 0; j < 2; j++) {
        const head = a + step * (0.36 + j * 0.44);
        g.fillStyle = j ? "#24303b" : "#303e48";
        g.beginPath();
        g.roundRect(head, glassBottom - 66 + j * 10, 42, 72, [14, 15, 3, 4]);
        g.fill();
        g.fillStyle = "#8e8480";
        g.beginPath();
        g.roundRect(head + 5, glassBottom - 63 + j * 10, 23, 24, 6);
        g.fill();
      }
      const curtain = i % 4 === 1 ? 0.66 : i % 4 === 3 ? 0.28 : 0.13;
      for (const side of [0, 1]) {
        const spread = 24 + (b - a) * (side ? curtain : 0.08);
        for (let j = 0; j < spread; j += 7) {
          const left = side ? b - j : a + j;
          g.fillStyle = i % 3 === 1 ? (j % 2 ? "#6489ad" : "#3a597b") : (j % 2 ? "#a3acae" : "#647f92");
          g.beginPath();
          g.moveTo(left, glassTop + 8);
          g.quadraticCurveTo(left - 5, glassTop + 62, left + (side ? 4 : -6), glassBottom - 14);
          g.lineTo(left + (side ? 9 : -1), glassBottom - 14);
          g.quadraticCurveTo(left + 2, glassTop + 62, left + 5, glassTop + 8);
          g.fill();
        }
      }
      const glaze = g.createLinearGradient(a, glassTop, b, glassBottom);
      glaze.addColorStop(0, "#bcd0dc55");
      glaze.addColorStop(0.39, "#65899b07");
      glaze.addColorStop(0.58, "#8bacbf1a");
      glaze.addColorStop(1, "#45687821");
      g.fillStyle = glaze;
      g.fillRect(a, glassTop + 6, b - a, glassBottom - glassTop - 12);
      g.fillStyle = "#c4d8e24a"; g.fillRect(a, glassTop + 7, b - a, 2);
      g.fillStyle = "#161f2877"; g.fillRect(a, glassBottom - 14, b - a, 4);
      g.restore();
    }
    g.strokeStyle = "#102e526e"; g.lineWidth = 2.0;
    for (const [a, b] of [[-2.7, -1.11], [-1.1, 0.48], [0.49, 2.11], [4.34, 5.47]]) {
      g.beginPath(); g.roundRect(x(a!), y(1.08), x(b!) - x(a!), y(0.48) - y(1.08), 4); g.stroke();
      g.fillStyle = "#1e3855";
      g.fillRect(x(b! - 0.25), y(0.88), 18, 8);
      g.fillStyle = "#94acd0";
      g.fillRect(x(b! - 0.244), y(0.886), 12, 2);
    }
    for (const u of [-5.08, -2.54, 1.22, 5.14]) {
      g.fillStyle = "#4b514e";
      g.fillRect(x(u), y(0.64), 22, 12);
      g.fillStyle = "#e0a54f";
      g.fillRect(x(u) + 3, y(0.64) + 2, 16, 7);
    }
    g.fillStyle = "#1d56a872";
    for (let i = 0; i < 11; i++) g.fillRect(x(4.69) + i * 9, y(0.78), 4, 22);
    g.restore();

    const center = north ? width - x(-3.51) : x(-3.51);
    const textX = north ? width - x(-2.28) : x(-1.64);
    const emblemX = north ? width - x(-1.03) : center;
    const emblemY = y(1.63);
    g.strokeStyle = "#1e659c"; g.lineWidth = 2;
    for (const radius of [32, 27]) {
      g.beginPath(); g.arc(emblemX, emblemY, radius, 0, Math.PI * 2); g.stroke();
    }
    // 按实拍车贴绘制圆徽内的飞行器、轨道和建校年份。
    g.beginPath(); g.ellipse(emblemX, emblemY - 4, 18, 8, -0.54, 0, Math.PI * 2); g.stroke();
    g.fillStyle = "#175992";
    g.beginPath(); g.moveTo(emblemX - 18, emblemY + 3); g.lineTo(emblemX + 17, emblemY - 15);
    g.lineTo(emblemX + 7, emblemY + 9); g.lineTo(emblemX + 2, emblemY + 1);
    g.lineTo(emblemX - 11, emblemY + 6); g.closePath(); g.fill();
    g.font = "700 10px sans-serif"; g.textAlign = "center";
    g.fillText("1952", emblemX, emblemY + 20);
    g.font = '700 45px "Kaiti SC", KaiTi, "STKaiti", serif';
    g.fillText("北京航空航天大学", textX, emblemY + 7, 336);
    g.font = '600 19px "Helvetica Neue", Arial, sans-serif';
    g.fillText("B E I H A N G   U N I V E R S I T Y", textX, emblemY + 33, 307);
  });
}

let liveryAtlas: T.CanvasTexture | undefined;
export function coachSideAtlas() {
  return liveryAtlas ??= coachTexture(2048, 1024, (g) => {
    for (const side of [false, true]) {
      const source = sideLivery(side);
      g.drawImage(source.image, 0, side ? 512 : 0);
      source.dispose();
    }
  });
}

export function routeTexture(text = "学院路 ⇄ 沙河") {
  return coachTexture(640, 128, (g) => {
    g.fillStyle = "#f8fafc"; g.fillRect(0, 0, 640, 128);
    g.fillStyle = "#0a4ca8"; g.textAlign = "center"; g.textBaseline = "middle";
    g.font = `800 93px ${font}`;
    g.fillText(text, 320, 65, 604);
  });
}

export function plateTexture(plate: string, fleet: string) {
  return coachTexture(512, 256, (g) => {
    g.fillStyle = "#dfb547"; g.fillRect(0, 0, 512, 128);
    g.strokeStyle = "#43371f"; g.lineWidth = 4;
    g.strokeRect(5, 5, 502, 118);
    g.fillStyle = "#333124";
    g.textAlign = "center"; g.textBaseline = "middle";
    g.font = `700 85px ${font}`;
    g.fillText(plate, 256, 66, 467);
    g.fillStyle = coachBlue; g.fillRect(0, 128, 512, 128);
    g.fillStyle = "#102436"; g.font = '800 105px "Helvetica Neue", sans-serif';
    g.fillText(fleet, 256, 198, 480);
  });
}

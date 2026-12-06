// 米。width 为连续车行铺面，edgeWidth 为两侧步行铺装合计。
// 断面位置、影像判读和误差见 art-source/campus-road-references.md。
export const roadWidths: Readonly<Partial<Record<string, { width: number; edgeWidth: number }>>> = {
  "42943243": { width: 9.5, edgeWidth: 4 }, // 校园东路北段
  "88777868": { width: 10.5, edgeWidth: 3.5 }, // 校园南路西中段
  "1413416410": { width: 10.5, edgeWidth: 4 }, // 校园南路运动场段
};

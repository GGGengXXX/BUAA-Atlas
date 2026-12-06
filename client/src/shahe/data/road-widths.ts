// 米。width 为连续车行铺面，edgeWidth 为两侧步行铺装合计。
// 样本位置与取值范围见 art-source/campus-road-references.md。
export const roadWidths: Readonly<Partial<Record<string, { width: number; edgeWidth: number }>>> = {
  "791195279": { width: 9, edgeWidth: 6 }, // 图书馆东侧南北路
  "992727793": { width: 10, edgeWidth: 5 }, // 南湖以南的东西路
  "992742376": { width: 11, edgeWidth: 3 }, // 东门至东区公寓路口
  "992742375": { width: 7.5, edgeWidth: 6.5 }, // 校车站北端接路，仅校准铺装总宽
  "992742374": { width: 9, edgeWidth: 4 }, // 东南主路，站台南端保留路缘间距
};

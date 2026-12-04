// Public image addresses from the corresponding university project reports.
// The photographs are requested from the publisher when the comparison opens.
const works = "https://zwb.buaa.edu.cn/__local/";
const campus = "https://imgpai.thepaper.cn/pphimage/20261025/";
const photos = {
  265004782: [
    campus + "5e7004a9-0b96-4d10-8c12-b7c318916f92.jpg",
    "一号楼北立面",
    "北京航空航天大学官方澎湃号",
  ],
  265004783: [
    campus + "5de7fc01-8e5d-43de-b247-576cd396bce0.jpg",
    "二号楼北立面",
    "北京航空航天大学官方澎湃号",
  ],
  265003803: [
    works + "2/9E/6E/3DB7C49168A6E4BCC11FDB84684_71D3BB96_84109.png",
    "三号楼南立面",
    "北航总务部",
  ],
  265003801: [
    works + "4/24/28/A70D127D2E596494A199FFE7EDB_4B7A1E9F_2EEC7.jpeg",
    "四号楼南立面",
    "北航总务部",
  ],
  741501052: [
    works + "2/1A/20/D66D7AB42749291A36529014CC0_D33AC0B5_B20D7.png",
    "五号楼入口与中部柱廊",
    "北航总务部",
  ],
  814254433: [
    works + "A/9E/6F/B19C532D1AF43CB10A7A2511393_B96778EE_C136A.png",
    "第一馆与东侧庭院",
    "北航总务部",
  ],
  "lab-court": [
    works + "2/6A/04/482D179A894948156B6E35AE68D_20EA925E_B52BA.png",
    "组团庭院的铺地与木座",
    "北航总务部",
  ],
};

function figure(src, caption, external = false) {
  const fig = document.createElement("figure"),
    image = new Image(),
    label = document.createElement("figcaption");
  label.textContent = caption;
  image.alt = caption;
  if (external) {
    const link = document.createElement("a");
    link.href = src;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    image.referrerPolicy = "no-referrer";
    image.onerror = () => {
      link.textContent = "照片加载失败，点此打开原图";
    };
    link.append(image);
    fig.append(link);
  } else fig.append(image);
  fig.append(label);
  image.src = src;
  return fig;
}

export function attachPhotoComparison(place, anchor, capture) {
  const photo = photos[place.id];
  if (!photo) return;
  const details = document.createElement("details"),
    summary = document.createElement("summary"),
    pair = document.createElement("div");
  summary.textContent = "展开实景对照";
  details.className = "elevation-comparison";
  details.append(summary, pair);
  anchor.before(details);
  details.addEventListener("toggle", () => {
    summary.textContent = details.open ? "收起实景对照" : "展开实景对照";
    if (!details.open || pair.childElementCount) return;
    const snap = capture();
    if (snap) pair.append(figure(snap, "当前漫步视角"));
    pair.append(figure(photo[0], photo[1] + " · " + photo[2], true));
  });
}

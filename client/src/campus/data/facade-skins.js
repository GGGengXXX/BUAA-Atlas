export async function loadFacadeSkins() {
  const skins = {};
  await Promise.all(Object.entries({
    main: "main-window",
    modern: "newmain-facade",
  }).map(async ([key, file]) => {
    const image = new Image();
    image.src = "./photos/" + file + ".jpg";
    try {
      await image.decode();
      skins[key] = image;
    } catch {
      // 照片贴图不可用时仍可使用程序生成的立面。
    }
  }));
  return skins;
}

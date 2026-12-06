import { readFile, writeFile } from "node:fs/promises";
import { rolldown } from "rolldown";
import { GLTFExporter } from "three/addons/exporters/GLTFExporter.js";
import { makeOldMain } from "./geometry.mjs";

const file = name => new URL(name, import.meta.url);
const output = name => file(`../../output/old-main-model/${name}`);
const dataText = await readFile(output("geometry.json"), "utf8");
const data = JSON.parse(dataText);

globalThis.FileReader = class BlobReader {
  async readAsArrayBuffer(blob) {
    this.result = await blob.arrayBuffer();
    this.onloadend();
  }
};

const { model } = makeOldMain(data);
const glb = await new GLTFExporter().parseAsync(model, { binary: true });
await writeFile(output("old-main-structure.glb"), Buffer.from(glb));

const bundle = await rolldown({
  input: file("viewer.mjs").pathname,
  plugins: [{
    name: "atlas-old-main-data",
    resolveId(id) {
      if (id === "atlas-old-main-data") return "\0atlas-old-main-data";
    },
    load(id) {
      if (id === "\0atlas-old-main-data") return `export default ${dataText};`;
    },
  }],
});
const generated = await bundle.generate({ format: "iife", minify: true });
const html = await readFile(file("viewer.html"), "utf8");
const script = generated.output[0].code.replaceAll("</script", "<\\/script");
await writeFile(output("index.html"), html.replace("<!-- ATLAS_BUNDLE -->", () => `<script>${script}</script>`));
console.log(`GLB ${Math.round(glb.byteLength/1024)} KB；预览已写入 index.html`);

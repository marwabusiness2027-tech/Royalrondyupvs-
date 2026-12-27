// Renders the 3D packs to public/images/*.webp. Run after changing lib/viewer3d.ts.
import { build } from "esbuild"; import { readFile } from "node:fs/promises"; import sharp from "sharp"; import { chromium } from "playwright-core";
const js = (await build({ stdin: { contents: 'export {mountViewer} from "./lib/viewer3d.ts"', resolveDir: "." }, bundle: true, write: false, format: "iife", globalName: "V" })).outputFiles[0].text;
const font = (await readFile("node_modules/@fontsource/cinzel/files/cinzel-latin-600-normal.woff2")).toString("base64");
const b = await chromium.launch({ executablePath: process.env.CHROME || "/usr/bin/google-chrome", args: ["--no-sandbox", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const p = await b.newPage({ viewport: { width: 1200, height: 1300 } });
await p.setContent(`<style>@font-face{font-family:Cinzel;font-weight:600;src:url(data:font/woff2;base64,${font})}canvas{width:1100px;height:1200px}</style><canvas id=c></canvas>`);
await p.addScriptTag({ content: js });
for (const [shape, name] of [["jar", "cream"], ["bottle", "oil"]]) {
  const url = await p.evaluate(async (s) => { const o = document.getElementById("c"), c = o.cloneNode(); o.replaceWith(c); await V.mountViewer(c, s, { still: true }); return c.toDataURL("image/png"); }, shape);
  await sharp(Buffer.from(url.split(",")[1], "base64")).trim().webp({ quality: 90 }).toFile(`public/images/${name}.webp`);
}
await b.close();

import { readFileSync, readdirSync, mkdirSync, writeFileSync, renameSync } from "node:fs";
import { dirname, extname, relative } from "node:path";
import { createHash } from "node:crypto";
import { build } from "esbuild";

const read = path => readFileSync(path, "utf8").replace(/\r\n?/g, "\n");
const mime = { ".webp": "image/webp", ".mp3": "audio/mpeg", ".woff2": "font/woff2", ".svg": "image/svg+xml" };
const resource = path => /\.(svg|css)$/.test(path) ? Buffer.from(read(path)) : readFileSync(path);
const encode = path => `data:${mime[extname(path)]};base64,${resource(path).toString("base64")}`;
const archive = {};
for (const file of readdirSync("assets/voice")) {
  if (file.endsWith(".mp3")) archive[`voice/${file}`] = encode(`assets/voice/${file}`);
}
for (const file of ["moon", "wreck", "lagoon", "palace", "figures"]) {
  archive[`${file}.webp`] = encode(`assets/${file}.webp`);
}
const config = { entryPoints:["src/main.js"], bundle:true, target:"es2020", minify:true, write:false, legalComments:"inline" };
const offline = await build({ ...config, format:"iife" });
const script = offline.outputFiles[0].text;
const notices = ["LICENSE", "vendor/three-LICENSE.txt", "assets/font-LICENSE.txt"].map(read).join("\n\n");
const html = read("index.html")
  .replace(/ *<link rel="preload".*\n/g,"")
  .replace('<link rel="stylesheet" href="style.css">', () => `<style>${read("style.css")}</style>`)
  .replace("favicon.svg",encode("favicon.svg"))
  .replace(/assets\/[\w.-]+\.(webp|woff2)/g,encode)
  .replace('<script type="module" src="src/main.js"></script>', "")
  .replace("</body>", () => `<script type="application/json" id="archive">${JSON.stringify(archive)}</script>
    <script type="text/plain" id="licenses">${notices}</script>
    <script>${script.replace(/<\/script/gi,"<\\/script")}</script></body>`);
mkdirSync("dist",{ recursive: true });
writeFileSync("dist/index.html",html);
console.log(`dist/index.html  ${(Buffer.byteLength(html)/1048576).toFixed(2)} MiB`);

const output = "dist/web";
const bundle = await build({ ...config, format:"esm", splitting:true, outdir:output });
const files = new Map(bundle.outputFiles.map(file => [relative(output,file.path), file.contents]));
for (const name of ["favicon.svg", "style.css", ...readdirSync("assets",{recursive:true})
  .filter(name => mime[extname(name)]).map(name => `assets/${name}`)]) {
  files.set(name,resource(name));
}
files.set("LICENSE.txt",notices);
const entry = read("index.html");
const digest = createHash("sha256").update(entry);
for (const name of [...files.keys()].sort()) digest.update(name).update(files.get(name));
const root = `r/${digest.digest("hex").slice(0,16)}/`;
for (const [name,content] of files) {
  const path = `${output}/${root}${name}`;
  mkdirSync(dirname(path),{ recursive:true });
  writeFileSync(path,content);
}
const site = entry.replace('<html lang="zh-CN">',`<html lang="zh-CN" data-root="${root}">`)
  .replace(/"(?=assets\/|favicon\.svg|style\.css)/g,`"${root}`)
  .replace('"src/main.js"',`"${root}main.js"`);
writeFileSync(`${output}/index.tmp`,site);
renameSync(`${output}/index.tmp`,`${output}/index.html`);
console.log(`${output}/index.html  ${root}  ${files.size} files`);

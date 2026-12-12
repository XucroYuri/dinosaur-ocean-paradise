import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, resolve, sep } from "node:path";
import { chromium } from "playwright-core";

export async function withBrowser(run, directory = ".", flags = []) {
  const root = resolve(directory);
  const mime = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml",
    ".woff2": "font/woff2", ".webp": "image/webp", ".mp3": "audio/mpeg" };
  const server = createServer(async (request, response) => {
    const file = resolve(root, "." + new URL(request.url, "http://localhost").pathname.replace(/\/$/, "/index.html"));
    try {
      if (!file.startsWith(root + sep)) throw new Error("outside root");
      const body = await readFile(file);
      response.writeHead(200, { "Content-Type": mime[extname(file)], "Content-Length": body.length }).end(body);
    } catch {
      response.writeHead(404).end();
    }
  });
  await new Promise(done => server.listen(0, "127.0.0.1", done));
  let browser;
  try {
    browser = await chromium.launch({
      ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: "chrome" }),
      args: ["--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", ...flags]
    });
    return await run(browser, `http://127.0.0.1:${server.address().port}/`);
  } finally {
    server.close();
    await browser?.close();
  }
}

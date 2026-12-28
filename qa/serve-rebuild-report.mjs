// Local, read-only evidence viewer. Generate the HTML from the results recorded so far.
import { createServer } from "node:http";
import { createReadStream } from "node:fs";
import { realpath, stat } from "node:fs/promises";
import { execFile } from "node:child_process";
import { extname, resolve, sep } from "node:path";
import { promisify } from "node:util";

const run = promisify(execFile);
const reportDirectory = await realpath("reports/rebuild");
const referenceDirectory = await realpath("qa/references/rebuild");
const allowedFiles = new Set(
  [
    "qa/audit.rebuild.config.json",
    "qa/rebuild-frames.json",
    "qa/rebuild-motion.json",
    "qa/rebuild-inventory.json",
    "qa/rebuild-sections.json",
    "qa/rebuild-variants.json",
    "docs/rebuild.md",
  ].map((file) => resolve(file)),
);
const types = {
  ".html": "text/html; charset=utf-8",
  ".json": "application/json",
  ".md": "text/plain; charset=utf-8",
  ".log": "text/plain; charset=utf-8",
  ".png": "image/png",
  ".webm": "video/webm",
};
let updated = 0;
let refreshing;
async function refresh() {
  if (Date.now() - updated < 20000) return;
  refreshing ??= run(process.execPath, ["qa/rebuild-report.mjs"])
    .then(() => {
      updated = Date.now();
    })
    .finally(() => {
      refreshing = undefined;
    });
  await refreshing;
}

const server = createServer(async (req, res) => {
  try {
    if (req.method !== "GET" && req.method !== "HEAD") {
      res.writeHead(405, { Allow: "GET, HEAD" }).end();
      return;
    }
    const path = decodeURIComponent(
      new URL(req.url, "http://127.0.0.1").pathname,
    );
    if (path === "/") {
      res.writeHead(302, { Location: "/reports/rebuild/index.html" }).end();
      return;
    }
    const target = await realpath(resolve("." + path));
    if (!(
      target.startsWith(reportDirectory + sep) ||
      target.startsWith(referenceDirectory + sep) ||
      allowedFiles.has(target)
    )) {
      res.writeHead(404).end();
      return;
    }
    if (target === resolve(reportDirectory, "index.html")) await refresh();
    const file = await stat(target);
    if (!file.isFile()) {
      res.writeHead(404).end();
      return;
    }
    const headers = {
      "Content-Type": types[extname(target)] || "application/octet-stream",
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "no-cache",
    };
    res.writeHead(200, { ...headers, "Content-Length": file.size });
    if (req.method === "HEAD") res.end();
    else
      createReadStream(target)
        .on("error", () => res.destroy())
        .pipe(res);
  } catch {
    if (!res.headersSent) res.writeHead(404);
    res.end();
  }
});
server.listen(3126, "127.0.0.1", () =>
  console.log("Audit results at http://127.0.0.1:3126"),
);

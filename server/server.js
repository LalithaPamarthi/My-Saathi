const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const mimeTypes = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".ico": "image/x-icon",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".ttf": "font/ttf"
};
const server = http.createServer((request, response) => {
  if (request.method !== "GET" && request.method !== "HEAD") {
    response.writeHead(405, { Allow: "GET, HEAD" });
    response.end("Method not allowed");
    return;
  }

  let pathname;
  try {
    pathname = decodeURIComponent(new URL(request.url, "http://localhost").pathname);
  } catch {
    response.writeHead(400);
    response.end("Invalid request path");
    return;
  }

  const requestedPath = pathname === "/" ? "index.html"
    : pathname === "/favicon.ico" ? path.join("public", "favicon.ico")
      : pathname.slice(1);
  const relativePath = requestedPath.split(/[\\/]+/).join(path.sep);
  if (relativePath !== "index.html"
    && !relativePath.startsWith(`src${path.sep}`)
    && !relativePath.startsWith(`public${path.sep}`)) {
    response.writeHead(404);
    response.end("Not found");
    return;
  }
  const filePath = path.resolve(root, relativePath);
  const resolvedRelativePath = path.relative(root, filePath);
  if (resolvedRelativePath === ".." || resolvedRelativePath.startsWith(`..${path.sep}`) || path.isAbsolute(resolvedRelativePath)) {
    response.writeHead(403);
    response.end("Forbidden");
    return;
  }
  if (resolvedRelativePath !== "index.html"
    && !resolvedRelativePath.startsWith(`src${path.sep}`)
    && !resolvedRelativePath.startsWith(`public${path.sep}`)) {
    response.writeHead(404);
    response.end("Not found");
    return;
  }

  const contentType = mimeTypes[path.extname(filePath).toLowerCase()];
  if (!contentType) {
    response.writeHead(404);
    response.end("Not found");
    return;
  }

  fs.readFile(filePath, (error, content) => {
    if (error) {
      response.writeHead(error.code === "ENOENT" ? 404 : 500);
      response.end(error.code === "ENOENT" ? "Not found" : "Could not read the requested file");
      return;
    }
    response.writeHead(200, {
      "Content-Type": contentType,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "no-store"
    });
    response.end(request.method === "HEAD" ? undefined : content);
  });
});

const port = Number(process.env.PORT || 4173);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error("PORT must be a valid TCP port number.");
}
server.listen(port, "0.0.0.0", () => {
  console.log(`My Saathi is ready on port ${port} (http://localhost:${port})`);
});

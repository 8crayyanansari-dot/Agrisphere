import assert from "node:assert/strict";
import http from "node:http";

const publicUrl = process.env.AGRISPHERE_PUBLIC_URL;

export function rewrite(text, url) {
  return text
    .replaceAll("http://127.0.0.1:8000", url)
    .replaceAll("http://localhost:8000", url);
}

if (process.argv.includes("--self-test")) {
  assert.equal(rewrite("API=http://127.0.0.1:8000", "https://example.com"), "API=https://example.com");
  process.exit(0);
}

if (!publicUrl) throw new Error("AGRISPHERE_PUBLIC_URL is required.");

http.createServer((request, response) => {
  const api = request.url?.startsWith("/api/");
  const port = api ? 8000 : 3000;
  const headers = { ...request.headers, host: `127.0.0.1:${port}` };
  delete headers["accept-encoding"];
  if (api) delete headers.origin;

  const upstream = http.request({
    hostname: api ? "127.0.0.1" : "::1",
    port,
    path: request.url,
    method: request.method,
    headers,
  }, (upstreamResponse) => {
    const responseHeaders = { ...upstreamResponse.headers };
    if (responseHeaders.location) responseHeaders.location = rewrite(responseHeaders.location, publicUrl);
    const contentType = String(responseHeaders["content-type"] || "");
    const textual = !api && /text|javascript|json|xml/.test(contentType);
    if (!textual) {
      response.writeHead(upstreamResponse.statusCode || 502, responseHeaders);
      upstreamResponse.pipe(response);
      return;
    }

    const chunks = [];
    upstreamResponse.on("data", (chunk) => chunks.push(chunk));
    upstreamResponse.on("end", () => {
      const body = rewrite(Buffer.concat(chunks).toString(), publicUrl);
      delete responseHeaders["content-length"];
      response.writeHead(upstreamResponse.statusCode || 502, responseHeaders);
      response.end(body);
    });
  });
  upstream.on("error", () => {
    response.writeHead(502, { "content-type": "text/plain" });
    response.end("AgriSphere local service is unavailable.");
  });
  request.pipe(upstream);
}).listen(3002, "127.0.0.1");

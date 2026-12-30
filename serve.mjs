// A tiny web server for this folder, on this PC only. node serve.mjs
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url)), port = +process.argv[2] || 8080;
const TYPE = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.wasm': 'application/wasm', '.glb': 'model/gltf-binary', '.json': 'application/json', '.webp': 'image/webp', '.opus': 'audio/ogg', '.png': 'image/png', '.jpg': 'image/jpeg' };
http.createServer((q, r) => {
  let f;
  try { f = path.join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname)) } catch { r.writeHead(400).end(); return }
  if (f !== root && !f.startsWith(root + path.sep)) { r.writeHead(403).end(); return }
  if (f.endsWith(path.sep) || f === root) f = path.join(f, 'index.html');
  fs.readFile(f, (e, b) => (e ? r.writeHead(404).end('Not here') : r.writeHead(200, { 'content-type': TYPE[path.extname(f)] || 'application/octet-stream' }).end(b)));
}).listen(port, '127.0.0.1', () => console.log(`http://localhost:${port}`));

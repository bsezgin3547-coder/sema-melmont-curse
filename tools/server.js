import http from "node:http";
import fs from "node:fs";
import { manifest } from "./manifest.js";
import { mockVoice, voiceService } from "./voice.js";
let voice = voiceService(mockVoice);
let mime = {
  html: "text/html; charset=utf-8",
  txt: "text/plain; charset=utf-8",
  css: "text/css",
  js: "text/javascript",
  json: "application/json",
  png: "image/png",
  webp: "image/webp",
  wav: "audio/wav",
  mp3: "audio/mpeg",
  ogg: "audio/ogg",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  mp4: "video/mp4",
  glb: "model/gltf-binary",
};
http
  .createServer(async (req, res) => {
    try {
      let path = req.url.split("?")[0].slice(1) || "index.html";
      res.setHeader("Cache-Control", "no-store");
      if (path === "voice" && req.method === "POST") {
        let payload = "";
        for await (let chunk of req) {
          payload += chunk;
          if (payload.length > 64000) throw Error();
        }
        res.end(JSON.stringify(await voice(JSON.parse(payload))));
        return;
      }
      if (path === "manifest.json") {
        res.end(JSON.stringify(manifest()));
        return;
      }
      path = decodeURIComponent(path);
      // Hand-uploaded folders keep free file names; media there can be seeked.
      const free = /^assets\/(audio\/music|ui\/menu|ui\/loading)\//.test(path);
      let type = mime[path.split(".").at(-1).toLowerCase()];
      if (
        !type ||
        path.includes("..") ||
        (!free &&
          !/^(index.html$|style.css$|main.js$|(assets|game|engine|editor)\/[\w./-]+$)/.test(
            path,
          ))
      )
        throw Error();
      res.setHeader("Content-Type", type);
      const body = fs.readFileSync(path);
      // Byte ranges let the browser seek inside media.
      const range = free && /^bytes=(\d+)-(\d*)$/.exec(req.headers.range ?? "");
      if (range && +range[1] < body.length) {
        const end = Math.min(body.length - 1, range[2] ? +range[2] : body.length - 1);
        res.writeHead(206, {
          "Accept-Ranges": "bytes",
          "Content-Range": `bytes ${range[1]}-${end}/${body.length}`,
        });
        res.end(body.subarray(+range[1], end + 1));
        return;
      }
      res.end(body);
    } catch {
      res.writeHead(404);
      res.end("Unavailable");
    }
  })
  .listen(4173, "127.0.0.1", () => console.log("http://127.0.0.1:4173"));

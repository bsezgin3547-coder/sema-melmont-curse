import http from "node:http";
import fs from "node:fs";
import { manifest } from "./manifest.js";
import { mockVoice, voiceService } from "./voice.js";
let voice = voiceService(mockVoice);
let mime = {
  html: "text/html; charset=utf-8",
  css: "text/css",
  js: "text/javascript",
  json: "application/json",
  png: "image/png",
  webp: "image/webp",
  wav: "audio/wav",
  mp3: "audio/mpeg",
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
      let type = mime[path.split(".").at(-1)];
      if (
        !type ||
        path.includes("..") ||
        !/^(index.html$|style.css$|main.js$|(assets|game|engine|editor)\/[\w./-]+$)/.test(
          path,
        )
      )
        throw Error();
      res.setHeader("Content-Type", type);
      res.end(fs.readFileSync(path));
    } catch {
      res.writeHead(404);
      res.end("Unavailable");
    }
  })
  .listen(4173, "127.0.0.1", () => console.log("http://127.0.0.1:4173"));

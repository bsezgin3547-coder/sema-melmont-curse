import fs from "node:fs";
export function manifest() {
  const entries = [],
    seen = new Set();
  for (let dir of ["assets", "game"]) {
    for (let name of fs.readdirSync(dir, { recursive: true }).sort()) {
      let path = dir + "/" + name.replaceAll("\\", "/");
      // Music is uploaded by hand: any file name, identified by its path.
      if (path.startsWith("assets/audio/music/")) {
        if (
          /\.(mp3|ogg|wav)$/i.test(path) &&
          !path.includes("/.") &&
          fs.lstatSync(path).isFile()
        )
          entries.push({ schemaVersion: 1, id: path.slice("assets/audio/".length), type: "music", path });
        continue;
      }
      // Menu video and loading pictures are uploaded by hand too: free names.
      if (/^assets\/ui\/(menu|loading)\//.test(path)) {
        const loading = path.startsWith("assets/ui/loading/");
        if (
          (loading ? /\.(png|jpe?g|webp)$/i : /\.mp4$/i).test(path) &&
          !path.includes("/.") &&
          fs.lstatSync(path).isFile()
        )
          entries.push({
            schemaVersion: 1,
            id: path.slice("assets/ui/".length),
            type: loading ? "loading" : "video",
            path,
          });
        continue;
      }
      // Games are identified by folder, so their file names may repeat.
      if (path.startsWith("game/games/")) {
        if (/\.(json|txt|png|webp|jpe?g|mp3|ogg|wav|mp4)$/.test(path) && /^[a-z0-9._/-]+$/.test(path) && !path.includes("/."))
          entries.push({ schemaVersion: 1, id: path.slice("game/".length), type: "game", path });
        continue;
      }
      if (path === "game/library.json") {
        entries.push({ schemaVersion: 1, id: "library", type: "data", path });
        continue;
      }
      if (!/\.(png|webp|mp3|wav|glb)$/.test(path) && path !== "game/project.json" && path !== "game/music.json" && path !== "game/loading.json" && !/^game\/packs\/[^/]+\.json$/.test(path))
        continue;
      if (
        !/^[a-z0-9._/-]+$/.test(path) ||
        path.includes("/.") ||
        fs.lstatSync(path).isSymbolicLink()
      )
        throw Error(path);
      const id = path
        .split("/")
        .at(-1)
        .replace(/\.[^.]+$/, "");
      if (seen.has(id) || !/^[a-z][a-z0-9._-]*$/.test(id))
        throw Error("Dosya kimliği · " + id);
      seen.add(id);
      entries.push({
        schemaVersion: 1,
        id,
        type: path.endsWith(".json")
          ? "data"
          : path.endsWith(".glb")
            ? "model"
            : /\.(wav|mp3)$/.test(path)
            ? "audio"
            : "image",
        path,
      });
    }
  }
  return entries.sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
}

import fs from "node:fs";
export function manifest() {
  const entries = [],
    seen = new Set();
  for (let dir of ["assets", "game"]) {
    for (let name of fs.readdirSync(dir, { recursive: true }).sort()) {
      let path = dir + "/" + name.replaceAll("\\", "/");
      if (!/\.(png|webp|mp3|wav)$/.test(path) && path !== "game/project.json" && !/^game\/packs\/[^/]+\.json$/.test(path))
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
          : /\.(wav|mp3)$/.test(path)
            ? "audio"
            : "image",
        path,
      });
    }
  }
  return entries.sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
}

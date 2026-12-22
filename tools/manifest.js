import fs from "node:fs";
export function manifest() {
  return ["assets", "game"]
    .flatMap((dir) =>
      fs.readdirSync(dir, { recursive: true }).map((f) => dir + "/" + f),
    )
    .sort()
    .filter((path) => /\.(png|webp|json|mp3|wav)$/.test(path))
    .map((path) => ({
      schemaVersion: 1,
      id: path.split("/").at(-1).split(".")[0],
      type: path.endsWith(".json")
        ? "data"
        : /\.(wav|mp3)$/.test(path)
          ? "audio"
          : "image",
      path,
    }))
    .map((v, i, a) => {
      if (a.findIndex((x) => x.id === v.id) !== i) throw Error(v.id);
      return v;
    });
}

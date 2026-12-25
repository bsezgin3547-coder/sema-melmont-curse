// A game's private files: pictures, sounds, music, loading screens and the menu video.
// manifest.assets = [{ type, file }]. A private picture or sound whose id equals a library one
// replaces it in that game only.
export const assetKinds = {
  image: { ext: ["png", "webp", "jpg", "jpeg"], prefix: "" },
  audio: { ext: ["wav", "mp3", "ogg"], prefix: "" },
  music: { ext: ["mp3", "ogg", "wav"], prefix: "music/" },
  loading: { ext: ["png", "jpg", "jpeg", "webp"], prefix: "loading/" },
  video: { ext: ["mp4"], prefix: "menu/" },
};
export const mime = {
  png: "image/png", webp: "image/webp", jpg: "image/jpeg", jpeg: "image/jpeg",
  wav: "audio/wav", mp3: "audio/mpeg", ogg: "audio/ogg", mp4: "video/mp4",
};
export const MAX_FILE = 25e6,
  MAX_TOTAL = 80e6;

const extension = (file) => file.split(".").at(-1);
export const assetId = ({ type, file }) =>
  assetKinds[type].prefix + (assetKinds[type].prefix ? file : file.replace(/\.[^.]+$/, ""));
const directory = (type, game) =>
  ({ music: "assets/audio/music/", loading: "assets/ui/loading/" })[type] ?? "assets/games/" + game + "/";

export function checkAssets(assets = []) {
  const fail = (what) => {
    throw Error("Özel dosya geçersiz · " + what);
  };
  if (!Array.isArray(assets)) fail("assets bir liste olmalı");
  const seen = new Set();
  for (const a of assets) {
    if (!assetKinds[a?.type]) fail("tür: " + a?.type);
    if (typeof a.file !== "string" || !/^[a-z][a-z0-9._-]*$/.test(a.file) || a.file.includes(".."))
      fail("dosya adı: küçük harf, rakam, nokta, tire (" + a.file + ")");
    if (!assetKinds[a.type].ext.includes(extension(a.file))) fail(a.type + " için dosya türü: " + a.file);
    if (seen.has(assetId(a))) fail("aynı kimlik iki kez: " + assetId(a));
    seen.add(assetId(a));
  }
  return assets;
}
// The data of a package file must be what its name says, and not too large.
export function checkData(file, url) {
  const head = "data:" + mime[extension(file)] + ";base64,";
  if (typeof url !== "string" || !url.startsWith(head) || !/^[A-Za-z0-9+/]*={0,2}$/.test(url.slice(head.length)))
    throw Error("Dosya verisi bozuk veya türü uymuyor: " + file);
  const size = ((url.length - head.length) * 3) / 4;
  if (size > MAX_FILE) throw Error("Dosya 25 MB sınırını aşıyor: " + file);
  return size;
}
// Puts the private entries into the asset list. urlOf(file) is where the file really is.
export function addAssets(list, game, assets, urlOf, register) {
  const added = (assets ?? []).map((a) => {
    const path = directory(a.type, game) + a.file;
    register(path, urlOf(a.file));
    return { schemaVersion: 1, id: assetId(a), type: a.type, path };
  });
  const own = new Set(added.map((a) => a.id));
  return [...list.filter((a) => !own.has(a.id)), ...added];
}

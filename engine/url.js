// Asset paths may carry hand-typed file names (spaces, capitals, non-ASCII).
// A game's private files are addressed by a path too; their real address is registered here.
const own = new Map();
export const setAssetUrl = (path, url) => own.set(path, url);
export const assetUrl = (path) => own.get(path) ?? "/" + path.split("/").map(encodeURIComponent).join("/");

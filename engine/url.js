// Asset paths may carry hand-typed file names (spaces, capitals, non-ASCII).
export const assetUrl = (path) => "/" + path.split("/").map(encodeURIComponent).join("/");

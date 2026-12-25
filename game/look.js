// Per game look: private files, theme colours, interface art and the title picture.
import { addAssets } from "../engine/assets.js";
import { setAssetUrl } from "../engine/url.js";

// CSS drops very long custom property values, so stored data gets a short address.
function blobUrl(data) {
  if (!data) return data;
  const [head, body] = data.split(",");
  const bytes = Uint8Array.from(atob(body), (c) => c.charCodeAt(0));
  return URL.createObjectURL(new Blob([bytes], { type: head.slice(5, head.indexOf(";")) }));
}

export function gameAssets(list, record) {
  const assets = record.manifest.assets ?? [];
  // Built-in games keep their files in their folder; browser games carry them as data.
  const urlOf = (file) => (record.builtin ? "/game/games/" + record.id + "/assets/" + file : blobUrl(record.assets?.[file]));
  const all = addAssets(list, record.id, assets, urlOf, setAssetUrl),
    added = all.slice(all.length - assets.length);
  return {
    list: all,
    ids: new Set(added.map((a) => a.id)),
    loading: added.filter((a) => a.type === "loading").map((a) => a.id.slice("loading/".length)),
  };
}

export function applyLook(manifest, media, own) {
  const root = document.documentElement;
  const paint = (name, id) => media[id]?.src && root.style.setProperty(name, 'url("' + media[id].src + '")');
  for (const [key, value] of Object.entries(manifest.theme ?? {})) root.style.setProperty("--theme-" + key, value);
  if (manifest.theme?.background) root.classList.add("themed");
  // A private "ui-panel.png" (and so on) replaces that piece of interface art.
  for (const id of own) if (id.startsWith("ui-")) paint("--" + id, id);
  paint("--menu-image", manifest.menu?.image);
}

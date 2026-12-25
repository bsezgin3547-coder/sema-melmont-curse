// Loading screen between big places, on a new game and on loading a save.
// A region is the map id up to the first dot ("s01.village" is in "s01").
// Rooms and doors inside one region never show it; travel maps (the cart ride) do.
import { parseLoading, pickImage, loadingDefaults } from "../engine/loading.js";
import { assetUrl } from "../engine/url.js";

export const LOADING_DIR = "assets/ui/loading/";
const GIVE_UP = 10; // seconds to wait for an image before playing on without it

export const regionOf = (id) => id.split(".")[0];
export const bigChange = (maps, from, to) =>
  from !== to && (regionOf(from) !== regionOf(to) || !!maps[from]?.travel);

export async function loadingScreen(app, list, own) {
  let file = loadingDefaults;
  try {
    const common = await (await fetch("/game/loading.json")).json();
    // The common picks and pictures belong to the game that declares "shared".
    file = parseLoading({ ...common, ...(own?.shared ? {} : { pool: [], areas: {} }), ...own });
  } catch (e) {
    console.warn("loading.json okunamadı", e.message);
  }
  const picked = [...file.pool, ...Object.values(file.areas).flat()];
  const library = list
    .filter((a) => a.type === "loading")
    .map((a) => a.path.slice(LOADING_DIR.length))
    .filter((n) => own?.shared || picked.includes(n));
  const box = document.createElement("div"),
    talk = document.querySelector("#talk");
  box.id = "loading";
  box.hidden = true;
  document.querySelector("main").append(box);
  let state, map, shown, waited;

  const hide = () => {
    loading.active = false;
    box.hidden = true;
    talk.inert = false;
    box.replaceChildren();
  };
  const loading = {
    active: false,
    library,
    file,
    config: structuredClone(file),
    // Without any image this does nothing and the game carries straight on.
    show(id) {
      state = app.s;
      map = id;
      const name = pickImage(loading.config, library, ["map:" + id, "region:" + regionOf(id)]);
      if (!name) return;
      const image = new Image();
      image.alt = "";
      shown = waited = 0;
      image.onerror = () => {
        if (box.firstChild === image) hide();
      };
      image.src = assetUrl(LOADING_DIR + name);
      box.replaceChildren(image);
      loading.active = true;
      box.hidden = false;
      talk.inert = true;
      document.activeElement?.blur();
    },
    // Called around every simulation step; a replaced state is not a transition.
    watch(s) {
      if (s !== state) {
        state = s;
        map = s.id;
      } else if (s.id !== map) {
        const from = map;
        map = s.id;
        if (bigChange(s.data.maps, from, s.id)) loading.show(s.id);
      }
    },
    update(dt) {
      if (!loading.active) return;
      // The minimum time counts from the moment the picture can be seen.
      const image = box.firstChild;
      if (image.complete && image.naturalWidth) shown += dt;
      else waited += dt;
      if ((shown && shown >= loading.config.seconds) || waited >= GIVE_UP) hide();
    },
  };
  return loading;
}

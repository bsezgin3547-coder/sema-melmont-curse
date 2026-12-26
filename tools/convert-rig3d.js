// node tools/convert-rig3d.js <animation_events.json> <id> <model.glb path in assets/>
// Writes game/packs/rig3d.<id>.json. Re-running replaces the clips and keeps hand-tuned settings.
import fs from "node:fs";
const [source, id, model] = process.argv.slice(2);
if (!model) throw Error("Kullanım: convert-rig3d.js <events.json> <id> <assets/...glb>");
const { animations } = JSON.parse(fs.readFileSync(source));
const file = "game/packs/rig3d." + id + ".json";
const anchors = {};
for (const name of ["root", "ground", "chest", "mouth", "right_hand", "left_hand", "vial_socket", "staff_grip", "staff_tip", "staff_butt"])
  anchors[name] = name;
const clips = {};
for (const [name, a] of Object.entries(animations))
  clips[name] = {
    duration: a.duration,
    loop: a.loop,
    ...(a.phase && { phase: a.phase }),
    ...(Object.hasOwn(animations, a.next) && { next: a.next }),
    // Event ids are unique per clip: a repeated name becomes "tug", "tug.2", …
    events: a.events.map((e, i) => {
      const nth = a.events.slice(0, i + 1).filter((o) => o.name === e.name).length;
      return { id: nth > 1 ? e.name + "." + nth : e.name, kind: "marker", time: e.time, ...(e.socket && { anchor: e.socket }) };
    }),
  };
const defaults = {
  model,
  pixelsPerMeter: 37,
  yaw: 0,
  ground: 0,
  camera: { azimuth: -52, elevation: 6 },
  view: { width: 5.2, height: 4.2, below: 0.9 },
  lights: {
    ambient: { sky: "#dde1ff", ground: "#55505a", intensity: 1.1 },
    sun: [
      { color: "#ffedd1", intensity: 2, azimuth: -92, elevation: 35 },
      { color: "#b8ccff", intensity: 0.7, azimuth: -32, elevation: 5 },
      { color: "#8ce6a6", intensity: 1.6, azimuth: 98, elevation: 35 },
    ],
  },
  emissive: { PD_Painted: 0.45, PD_Vial: 0.35 },
  crossfade: 0.15,
  rootNode: "root",
  states: { idle: "idle", move: "move" },
  anchors,
};
const old = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file)).rig3d[id] : {};
const rig = { ...defaults, ...old, model, clips };
fs.writeFileSync(file, JSON.stringify({ schemaVersion: 1, id: "rig3d." + id, type: "pack", rig3d: { [id]: rig } }, null, 1) + "\n");
console.log(file + " · " + Object.keys(clips).length + " klip");

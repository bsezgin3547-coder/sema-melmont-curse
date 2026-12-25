import { assetUrl } from "./url.js";
export class Mixer {
  active = new Map();
  levels = { main: 0.65, sfx: 1, music: 0.6, ambient: 0.6, dialogue: 1 };
  constructor(list) {
    this.list = list.filter((a) => a.type === "audio");
  }
  volume(group, value) {
    this.levels[group] = value;
    for (let [a, g] of this.active)
      a.volume = this.levels.main * this.levels[g];
  }
  play(id, group = "sfx", loop = false) {
    let file = this.list.find((a) => a.id === id);
    if (!file) return false;
    let a = new Audio(assetUrl(file.path));
    a.loop = loop;
    a.volume = this.levels.main * this.levels[group];
    this.active.set(a, group);
    a.onended = a.onerror = () => this.active.delete(a);
    a.play().catch(a.onerror);
    return true;
  }
  stop(group) {
    for (let [a, g] of this.active)
      if (!group || g === group) {
        a.pause();
        this.active.delete(a);
      }
  }
}

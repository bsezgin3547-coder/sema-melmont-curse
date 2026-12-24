// Streams one music track at a time and crossfades between them. Only the track
// being heard (and the one fading out) is ever loaded.
export const defaults = { schemaVersion: 1, volume: 1, loop: true, crossfade: 2, areas: {} };

export function parseMusic(data) {
  const m = { ...defaults, ...data };
  if (
    m.schemaVersion !== 1 ||
    !(m.volume >= 0 && m.volume <= 1) ||
    typeof m.loop !== "boolean" ||
    !(Number.isFinite(m.crossfade) && m.crossfade >= 0) ||
    !m.areas ||
    typeof m.areas !== "object" ||
    Array.isArray(m.areas) ||
    !Object.values(m.areas).every((v) => Array.isArray(v) && v.every((t) => typeof t === "string"))
  )
    throw Error("Geçersiz music.json");
  return structuredClone(m);
}

const url = (path) => "/" + path.split("/").map(encodeURIComponent).join("/");

export class MusicPlayer {
  voices = [];
  main = null;
  failed = new Set();
  preview = null;
  paused = false;
  stopped = false;
  finished = null; // the list that played through with looping off

  constructor(create = (src) => new Audio(src)) {
    this.create = create;
  }
  drop(v) {
    v.audio.pause();
    v.audio.removeAttribute?.("src");
    v.audio.load?.();
    this.voices = this.voices.filter((x) => x !== v);
    if (this.main === v) this.main = null;
  }
  start(v) {
    v.blocked = false;
    v.audio.play()?.catch((e) => {
      // Autoplay is refused until the player touches the page; unlock() retries.
      if (e.name === "NotAllowedError") v.blocked = true;
    });
  }
  unlock() {
    if (!this.paused) for (const v of this.voices) if (v.blocked) this.start(v);
  }
  switch(track) {
    let v = this.voices.find((x) => x.track === track && !x.audio.ended);
    if (!v) {
      v = { track, audio: this.create(url(track)), gain: 0 };
      v.audio.volume = 0;
      v.audio.onerror = () => {
        this.failed.add(track);
        this.drop(v);
      };
      this.voices.push(v);
      this.start(v);
    }
    this.main = v;
  }
  listen(track) {
    this.failed.delete(track);
    this.preview = track;
    this.stopped = this.finished = null;
    this.resume();
    if (this.main?.track === track && this.main.audio.ended) this.start(this.main);
  }
  pause() {
    this.paused = true;
    for (const v of this.voices) v.audio.pause();
  }
  resume() {
    if (!this.paused) return;
    this.paused = false;
    for (const v of this.voices) this.start(v);
  }
  stop() {
    this.stopped = true;
    this.paused = false;
    for (const v of [...this.voices]) this.drop(v);
  }
  // Back to the automatic soundtrack.
  release() {
    this.preview = null;
    this.stopped = false;
    this.resume();
  }
  seek(time) {
    const a = this.main?.audio;
    if (a && Number.isFinite(a.duration)) a.currentTime = Math.max(0, Math.min(a.duration, time));
  }
  update(dt, tracks, { level = 1, loop = true, crossfade = 2 } = {}) {
    if (this.paused || this.stopped) return;
    const list = (this.preview ? [this.preview] : tracks).filter((t) => !this.failed.has(t)),
      key = list.join("\n");
    if (key !== this.finished || loop) this.finished = null;
    if (!list.length) this.main = null;
    else if (!this.finished) {
      // A track that is already playing is never restarted.
      let i = list.indexOf(this.main?.track);
      if (i < 0) this.switch(list[0]);
      else {
        const a = this.main.audio,
          ending = list.length > 1 && a.duration > crossfade * 2 && a.duration - a.currentTime <= crossfade;
        if (a.ended || ending) {
          if (++i < list.length) this.switch(list[i]);
          else if (loop) {
            if (list.length === 1) this.start(this.main);
            else this.switch(list[0]);
          } else this.finished = key;
        }
      }
    }
    const step = crossfade > 0 ? dt / crossfade : 1;
    for (const v of [...this.voices]) {
      const on = v === this.main;
      v.gain = Math.max(0, Math.min(1, v.gain + (on ? step : -step)));
      v.audio.loop = on && loop && list.length === 1;
      v.audio.volume = Math.max(0, Math.min(1, level * v.gain));
      if (!on && !v.gain) this.drop(v);
    }
  }
}

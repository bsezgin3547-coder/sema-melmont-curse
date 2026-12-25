import { Camera, body, inside, move } from "./core.js";
import { entity } from "./animation.js";
import { control, projectiles, tick } from "./combat.js";
import { think } from "./ai.js";
import { test } from "./condition.js";
import { summon } from "./script.js";
import { advance3d, anchor3d } from "./rig3d.js";
export function world(data) {
  let s = {
    data,
    cfg: { ...data.settings },
    camera: new Camera(),
    events: [],
    discovered: [],
    time: 0,
    p: {
      ...entity(data, data.player, 0, 0),
      mana: 100,
      souls: data.settings.souls,
      gold: data.game?.startGold ?? 0,
      extraJump: false,
      airDash: false,
    },
  };
  enter(s, data.start);
  return s;
}
export function enter(s, id, spawn = "start") {
  let m = s.data.maps[id],
    pos = m?.spawns[spawn];
  if (!Array.isArray(pos)) throw Error("Geçersiz hedef " + id);
  let actors = m.entities.map(([type, x, y]) => entity(s.data, type, x, y));
  // Script-spawned enemies come back after a respawn or load until they are defeated.
  (s.story?.live[id] || []).forEach((row, i) => row && actors.push(summon(s, row, i)));
  s.encounter?.stop();
  Object.assign(s, {
    map: m,
    id,
    actors,
    shots: [],
    areas: [],
    effects: [],
    touch: new Set(),
    elapsed: 0,
    spawned: [],
    spawn,
  });
  let p = s.p;
  Object.assign(p, body(...pos, p.w, p.h), {
    clip: null,
    runTime: 0,
    hit: null,
    dash: 0,
    push: 0,
  });
  if (!s.discovered.includes(id)) s.discovered.push(id);
  s.events.push({ kind: "discover", target: id });
  s.camera.follow(p, m, 0);
}
export function nearby(s) {
  let near = (t) => Math.abs(s.p.x - t.x) < 70 && Math.abs(s.p.y - t.y) < 85;
  return [...s.actors.filter((t) => t.role === "npc" && !t.silent), ...s.map.doors]
    .filter(near)
    .sort((a, b) => Math.abs(a.x - s.p.x) - Math.abs(b.x - s.p.x))[0];
}
export function step(s, i, dt) {
  let { p, map } = s;
  s.time += dt;
  s.elapsed += dt;
  // A scripted ride only advances through the story.
  if (map.ride) return;
  if (map.travel) {
    if (s.elapsed >= map.travel.seconds || i.tap("use"))
      enter(s, map.travel.target);
    return;
  }
  if (!s.encounter?.captor && i.tap("use")) {
    let t = nearby(s);
    if (t?.target) {
      // A story boss fight cannot be left through the arena door.
      if (s.encounter && s.fight?.encounter === s.encounter) return;
      if (!test(s, t.requires)) return;
      enter(s, t.target, t.spawn);
      return;
    }
    if (t?.dialogue) {
      s.events.push({ kind: "talk", target: t.dialogue, actor: t.type });
      return;
    }
  }
  const previousX = p.x;
  if (!s.encounter?.captor) control(s, i, dt);
  else tick(p, dt);
  p.runTime = p.x === previousX ? 0 : (p.runTime || 0) + dt;
  for (let t of s.actors) {
    if (t.encounterPart || (!t.hp && !t.brain)) continue;
    if (t.role === "npc") {
      t.age += dt;
      t.vx = t.speed * Math.cos(t.age);
      move(t, map, dt, s.cfg.gravity);
      if (t.rig3d) {
        if (t.vx) t.face = Math.sign(t.vx);
        advance3d(s.data, t, dt, (e) =>
          s.events.push({
            kind: "animation",
            target: e.id,
            actor: t.type,
            clip: e.clip,
            anchor: e.anchor,
            at: e.anchor ? anchor3d(s.data, t, e.anchor) : null,
          }),
        );
      }
    } else think(s, t, dt);
  }
  if (s.spawned) s.actors.push(...s.spawned.splice(0));
  projectiles(s, dt);
  s.encounter?.update(dt);
  // Forget fallen story enemies before they leave the list, or their fight never ends.
  for (let t of s.actors)
    if (t.tag && !t.hp && s.story?.live[s.id]) s.story.live[s.id][t.liveId] = null;
  // Rigged actors stay until their death clip has finished.
  s.actors = s.actors.filter((t) => (t.encounterPart ? !t.gone : t.brain ? !t.gone : t.hp) && t.y < 700);
  s.effects = s.effects.filter((a) => (a.life -= dt) > 0);
  for (let t of map.triggers) {
    let active = inside(p.x, p.y, t.rect);
    if (active !== s.touch.has(t.id)) {
      s.events.push({ kind: active ? "enter" : "exit", target: t.id });
      if (active) s.touch.add(t.id);
      else s.touch.delete(t.id);
    }
  }
  if (p.y > 690 || (!p.hp && !s.story?.holdDeath)) {
    p.hp = p.max;
    enter(s, s.id, s.spawn);
  }
  s.camera.follow(p, map, dt);
}

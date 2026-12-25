// Plays the story without a player: used by the F2 scene jump and the flow tests.
// It only walks through doors that are really open, so an unreachable goal throws.
import { runStory, start, current } from "../engine/script.js";
import { choices, choose, proceed, cinema, processEvents } from "../engine/story.js";
import { enter } from "../engine/world.js";
import { test } from "../engine/condition.js";

export function reach(s, wanted) {
  const queue = [s.id],
    seen = new Set(queue);
  while (queue.length) {
    const id = queue.shift();
    if (wanted(s.data.maps[id], id)) {
      if (id !== s.id) enter(s, id);
      processEvents(s);
      return id;
    }
    for (let door of s.data.maps[id].doors)
      if (!seen.has(door.target) && test(s, door.requires)) {
        seen.add(door.target);
        queue.push(door.target);
      }
  }
  throw Error("Ulaşılamayan hedef · " + s.story.scene + "[" + s.story.step + "]");
}
const restPath = ["Oda kiralamak istiyorum.", "Odayı kirala", "Sabaha kadar dinlen", "Odama git", "Arabada uyu"];
function talkTo(s, actor) {
  s.events.push({ kind: "talk", target: s.data.types[actor].dialogue, actor });
  processEvents(s);
}
export function defeat(s, tag, ratio = 0) {
  for (let a of s.actors.filter((a) => a.tag === tag && a.hp)) {
    a.hp = Math.floor(a.max * ratio);
    if (a.hp) continue;
    s.events.push({ kind: "kill", target: a.type });
    if (s.story?.live[s.id]) s.story.live[s.id][a.liveId] = null;
  }
  processEvents(s);
  s.actors = s.actors.filter((a) => a.hp || a.brain);
}
// Moves the player to where the waiting command wants them, without resolving it.
export function goToGoal(s) {
  const c = current(s);
  const beside = (type) => {
    const id = reach(s, (m) => m.entities.some(([t]) => t === type || t.startsWith(type)));
    const [, x, y] = s.data.maps[id].entities.find(([t]) => t === type || t.startsWith(type));
    Object.assign(s.p, { x: x - 30, y, vx: 0, vy: 0 });
  };
  if (c?.do === "interact") beside(c.actor);
  else if (c?.if === "inn.slept") beside("npc.inn.");
  else if (c?.if?.at) reach(s, (m, id) => id === c.if.at);
  else if (c?.if?.x !== undefined) s.p.x = c.if.x + 1;
  else throw Error("Gidilecek bir hedef yok.");
}
// Satisfies the command the story is waiting on.
export function satisfy(s) {
  const c = current(s);
  if (!c) return;
  if (c.do === "interact") {
    reach(s, (m) => m.entities.some(([type]) => type === c.actor));
    talkTo(s, c.actor);
  } else if (c.do === "waitKill") {
    defeat(s, c.tag, c.until ? c.until.below && 0.4 : 0);
  } else if (c.do === "encounter") {
    s.encounter.boss.hp = 0;
    s.events.push({ kind: "kill", target: s.encounter.boss.type });
    s.encounter.stop();
    processEvents(s);
  } else if (c.if === "inn.slept") {
    const host = (m) => m.entities.find(([type]) => type.startsWith("npc.inn."));
    const id = reach(s, host);
    talkTo(s, host(s.data.maps[id])[0]);
  } else if (c.if?.at) reach(s, (m, id) => id === c.if.at);
  else if (c.if?.x !== undefined) s.p.x = c.if.x + 1;
  else throw Error("Sürücü bu koşulu bilmiyor · " + JSON.stringify(c.if));
}
export function answer(s, pick) {
  const list = choices(s);
  if (!list.length) return proceed(s);
  const rest = s.node.startsWith("inn.") || s.data.nodes[s.node].speakerId === "innkeeper" || s.node === "l815" || s.node === "l823" || s.node === "l829";
  const wanted = rest && restPath.map((t) => list.find((c) => c.text === t)).find(Boolean);
  choose(s, wanted || list[pick?.(s, list) ?? 0]);
}
export function advanceStory(s, pick) {
  if (s.ending) return false;
  if (s.movie) cinema(s, 0, true);
  else if (s.title) s.title = null;
  else if (s.node) answer(s, pick);
  else {
    runStory(s);
    if (s.story.halted || s.node || s.movie || s.title || s.ending) return true;
    satisfy(s);
  }
  return true;
}
// Replays the story from the beginning with the first answers until a scene starts.
export function skipTo(s, scene, pick) {
  if (!s.data.scenes[scene]) throw Error("Sahne yok · " + scene);
  start(s, s.data.story.start);
  if (scene === s.data.story.start) return s;
  s.story.halt = scene;
  const bad = (st, list) => (scene === "s09.bad" && st.node === "l724" ? list.length - 1 : pick?.(st, list));
  for (let n = 0; !s.story.halted; n++) {
    if (n > 5000 || !advanceStory(s, bad)) throw Error("Sahneye ulaşılamadı · " + scene);
  }
  delete s.story.halt;
  delete s.story.halted;
  return s;
}

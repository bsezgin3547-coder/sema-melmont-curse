// Runs the story as a flat list of data commands per scene. Position is {scene, step},
// so a save made while a command waits resumes exactly there.
import { test, value } from "./condition.js";
import { show, progress } from "./story.js";
import { enter } from "./world.js";
import { entity } from "./animation.js";
import { derive } from "./rpg.js";
import { startEncounter } from "./encounters.js";

const busy = (s) => s.node || s.movie || s.title || s.ending || !s.story;

function setFlag(s, id, on = true) {
  s.flags[id] = on;
  if (on) progress(s, { kind: "flag", target: id });
}
const foes = (s, tag) => s.actors.filter((a) => a.tag === tag);
export function summon(s, row, index) {
  const [type, x, y, tag] = row,
    a = entity(s.data, type, x, y);
  Object.assign(a, { tag, liveId: index });
  return a;
}
// Forget fallen story enemies so a reload or respawn does not revive them.
function prune(s) {
  const live = s.story.live;
  if (!live[s.id]) return;
  for (let a of s.actors)
    if (a.tag && !a.hp) live[s.id][a.liveId] = null;
}
function met(s, c) {
  prune(s);
  const alive = Object.values(s.story.live)
    .flat()
    .filter((r) => r && r[3] === c.tag);
  if (c.until) {
    const down = c.until.playerDown && !s.p.hp;
    if (down) s.story.downed = true;
    const hurt = foes(s, c.tag).some((a) => a.hp / a.max <= value(s, c.until.below ?? 0));
    if (down || hurt) return true;
  }
  return !alive.length;
}
function release(s, tag) {
  for (let list of Object.values(s.story.live))
    list.forEach((r, i) => r?.[3] === tag && (list[i] = null));
  s.actors = s.actors.filter((a) => a.tag !== tag);
}

// Each command: run returns "wait" to stay on the step, anything else advances.
// refs lists the data fields that must point at existing records.
export const commands = {
  say: { run: (s, c) => (show(s, c.node), progress(s, { kind: "talk", target: c.node })), refs: { node: "nodes" } },
  once: {
    run(s, c) {
      const id = c.pool.find((n) => !s.flags["seen." + n]);
      if (id) {
        s.flags["seen." + id] = true;
        show(s, id);
      }
    },
    refs: { pool: "nodes" },
  },
  movie: { run: (s, c) => void (s.movie = { id: c.id, time: 0 }), refs: { id: "movies" } },
  pause: { run: (s, c) => void (s.title = { text: "", sub: "", time: 0, seconds: c.seconds }) },
  title: { run: (s, c) => void (s.title = { text: c.text, sub: c.sub ?? "", black: !!c.black, time: 0, seconds: c.seconds ?? 3 }) },
  map: {
    run(s, c) {
      s.story.live = {};
      enter(s, c.id, c.spawn);
    },
    refs: { id: "maps" },
  },
  spawn: {
    run(s, c) {
      const list = (s.story.live[s.id] ??= []);
      const row = [c.type, c.x, c.y ?? 460, c.tag ?? "foe"];
      list.push(row);
      s.actors.push(summon(s, row, list.length - 1));
    },
    refs: { type: "types" },
  },
  waitKill: {
    run(s, c) {
      s.story.holdDeath = !!(c.until?.playerDown || c.lose);
      // "lose" turns a defeat into another story branch instead of a restart.
      const lost = c.lose && !s.p.hp;
      if (!lost && !met(s, c)) return "wait";
      s.story.holdDeath = false;
      const downed = lost || s.story.downed;
      delete s.story.downed;
      if (c.until || lost) release(s, c.tag);
      if (!s.p.hp) s.p.hp = 1;
      if (c.lose && downed) {
        start(s, c.lose);
        return "jump";
      }
    },
    refs: { lose: "scenes" },
  },
  // A scripted boss fight that lives on its arena map. Only a fallen boss counts as a win.
  encounter: {
    run(s, c) {
      const fight = s.fight?.step === c ? s.fight.encounter : null;
      // A controller with a death animation says when it is really over.
      if (fight && !fight.boss.hp && fight.defeated !== false) {
        s.fight = null;
        return;
      }
      if (!fight || s.encounter !== fight) {
        s.fight = { step: c, encounter: startEncounter(s, c.map, { testing: false }) };
      }
      return "wait";
    },
    refs: { map: "maps" },
  },
  item: {
    run(s, c) {
      const n = Math.max(0, (s.rpg.inventory[c.id] ?? 0) + (c.count ?? 1));
      s.rpg.inventory[c.id] = n;
      if (!n)
        for (const [slot, id] of Object.entries(s.rpg.equipment)) if (id === c.id) delete s.rpg.equipment[slot];
      derive(s);
    },
    refs: { id: "items" },
    instant: true,
  },
  var: {
    run(s, c) {
      s.vars[c.id] = c.set ?? (s.vars[c.id] ?? 0) + c.add;
    },
    instant: true,
  },
  interact: {
    run(s, c) {
      if (s.story.met !== c.actor) return "wait";
      s.story.met = null;
    },
    refs: { actor: "types" },
  },
  wait: { run: (s, c) => (test(s, c.if) ? undefined : "wait") },
  quest: { run: (s, c) => void (s.quests[c.id] ??= { stage: 0, count: 0, paid: false }), refs: { id: "quests" }, instant: true },
  flag: { run: (s, c) => setFlag(s, c.set, c.value ?? true), instant: true },
  give: {
    run(s, c) {
      s.p.gold += value(s, c.gold) ?? 0;
      s.p.souls += value(s, c.souls) ?? 0;
    },
    instant: true,
  },
  take: { run: (s, c) => void (s.p.gold = Math.max(0, s.p.gold - value(s, c.gold))), instant: true },
  purse: {
    run(s, c) {
      if (c.gold !== undefined) s.p.gold = value(s, c.gold);
      if (c.souls !== undefined) s.p.souls = value(s, c.souls);
    },
    instant: true,
  },
  damage: {
    run(s, c) {
      const amount = c.ratio !== undefined ? Math.round(s.p.max * value(s, c.ratio)) : value(s, c.amount);
      s.p.hp = Math.max(1, s.p.hp - amount);
      s.camera.shake = 5;
    },
    instant: true,
  },
  heal: { run: (s) => void (s.p.hp = s.p.max), instant: true },
  music: { run: (s, c) => void (s.music = c.id ?? "") },
  goto: {
    run(s, c) {
      start(s, c.scene);
      return "jump";
    },
    refs: { scene: "scenes" },
  },
  ending: {
    run(s, c) {
      s.flags["ending." + c.id] = true;
      s.ending = { id: c.id, title: c.title };
    },
  },
};
export function effect(s, c) {
  if (test(s, c.if)) commands[c.do].run(s, c);
}
export function start(s, scene, step = 0) {
  if (!s.data.scenes[scene]) throw Error("Sahne yok · " + scene);
  s.story ??= { live: {}, met: null, holdDeath: false };
  Object.assign(s.story, { scene, step, holdDeath: false, met: null });
  // The developer scene jump stops here before the first command runs.
  if (s.story.halt === scene) s.story.halted = true;
}
export function current(s) {
  return s.story && s.data.scenes[s.story.scene]?.steps[s.story.step];
}
export function runStory(s) {
  // The bound only guards against a goto cycle in edited data.
  for (let n = 0; n < 200 && !busy(s) && !s.story.halted; n++) {
    const scene = s.data.scenes[s.story.scene],
      c = scene.steps[s.story.step];
    if (!c) {
      if (!scene.next) return;
      start(s, scene.next);
      continue;
    }
    // Any command may carry an "if"; a waiting command uses it as its own goal.
    const result = c.do !== "wait" && !test(s, c.if) ? undefined : commands[c.do].run(s, c);
    if (result === "wait") return;
    if (result !== "jump") s.story.step++;
  }
}
// An NPC the script is waiting for answers the script instead of its repeatable menu.
export function intercept(s, e) {
  const c = current(s);
  if (c?.do !== "interact" || c.actor !== e.actor) return false;
  s.story.met = e.actor;
  return true;
}

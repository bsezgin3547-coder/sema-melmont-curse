import { easing } from "./pivot-rig.js";
import { duration, pose } from "./animation.js";
import { commands } from "./script.js";
import { checkRig3d } from "./rig3d.js";
export function validate(d) {
  function check(ok, label) {
    if (!ok) throw Error("Geçersiz alan · " + label);
  }
  const num = Number.isFinite,
    positive = (n) => num(n) && n > 0,
    has = (o, k) => Object.hasOwn(o, k),
    tuple = (a, n) => Array.isArray(a) && a.length === n && a.every(num);
  function walk(v) {
    if (typeof v === "number") check(num(v), "number");
    if (v && typeof v === "object")
      for (let [k, x] of Object.entries(v)) {
        check(
          !["__proto__", "constructor", "prototype"].includes(k) &&
            !/(api.?key|token|secret)/i.test(k),
          k,
        );
        walk(x);
      }
  }
  walk(d);
  check(
    d.schemaVersion === 1 &&
      has(d.maps, d.start) &&
      d.types[d.player]?.role === "player",
    "project",
  );
  for (let k of "speed jump gravity dash damage immunity dashDelay prayerRange prayerCost shotCost regen grapple whip spin roll unlock knockback dashTime dashShield prayerDelay revealTime bindTime shotDelay comboTime whipFactor airFactor comboFactor areaDelay".split(
    " ",
  ))
    check(positive(d.settings[k]), k);
  check(num(d.settings.souls) && d.settings.souls >= 0, "souls");
  for (let [id, m] of Object.entries(d.maps)) {
    check(positive(m.width) && tuple(m.spawns.start, 2), id);
    for (let k of [
      "solid",
      "slopes",
      "oneWay",
      "grapples",
      "entities",
      "doors",
      "triggers",
    ])
      check(Array.isArray(m[k]), id + "." + k);
    check(
      !m.layers ||
        (Array.isArray(m.layers) && m.layers.every((a) => num(a.parallax))),
      id + ".layers",
    );
    for (let pos of Object.values(m.spawns))
      check(tuple(pos, 2), id + ".spawns");
    for (let r of m.solid)
      check(tuple(r, 4) && r[2] > 0 && r[3] > 0, id + ".solid");
    for (let r of m.oneWay) check(tuple(r, 3) && r[2] > 0, id + ".oneWay");
    for (let r of m.slopes) check(tuple(r, 4) && r[0] < r[2], id + ".slopes");
    for (let r of m.grapples) check(tuple(r, 2), id + ".grapples");
    for (let r of m.triggers) check(tuple(r.rect, 4) && r.id, id + ".trigger");
    for (let [t, x, y] of m.entities)
      check(
        has(d.types, t) && d.types[t].role !== "player" && num(x) && num(y),
        id + ".entities",
      );
    for (let a of m.doors)
      check(
        num(a.x) &&
          num(a.y) &&
          has(d.maps, a.target) &&
          has(d.maps[a.target].spawns, a.spawn),
        id + ".doors",
      );
    if (m.encounter) check(typeof m.encounter.controller === "string", id + ".encounter");
    if (m.travel)
      check(
        has(d.maps, m.travel.target) && positive(m.travel.seconds),
        id + ".travel",
      );
  }
  for (let [id, t] of Object.entries(d.types)) {
    if (t.runClip) check(has(d.clips, t.runClip) && has(d.clips, t.idleClip), id + ".runClip");
    check(!t.rig || (d.rigs && has(d.rigs, t.rig)), id);
    check(!t.hurtbox || tuple(t.hurtbox, 4), id);
    check(positive(t.hp) && ["npc", "player", "enemy"].includes(t.role), id);
    check(!t.rig3d || (d.rig3d && has(d.rig3d, t.rig3d)), id + ".rig3d");
    // A silent NPC is never talked to, so it needs no dialogue.
    if (t.role === "npc") check((t.silent || has(d.nodes, t.dialogue)) && num(t.speed), id);
    if (t.role === "enemy")
      check(
        [t.delay, t.sight, t.speed, t.range, t.damage].every(positive) &&
          (!t.shot || has(d.shots, t.shot)) &&
          (!t.phases || (Array.isArray(t.phases) && t.phases.every(num))),
        id,
      );
  }
  for (let [id, t] of Object.entries(d.types)) {
    if (!t.brain) continue;
    const b = t.brain,
      clip = (name) => check(has(d.clips, name) && d.clips[name].rig === t.rig, id + ".clip " + name);
    check(t.role === "enemy" && positive(b.walkSpeed) && positive(t.w) && positive(t.h) && positive(t.size ?? 1), id);
    Object.values(b.anims).forEach(clip);
    for (let set of Object.values(b.weapons || { default: b })) {
      check(set.attacks.length, id + ".attacks");
      set.attacks.forEach((a) => clip(a.clip));
    }
    if (b.guard) clip(b.guard.clip);
    if (b.burrow) [b.burrow.down, b.burrow.move, b.burrow.up].forEach(clip);
    if (b.split) {
      clip(b.split.clip);
      check(b.split.into.every((k) => has(d.types, k)), id + ".split");
    }
    for (let shot of Object.values(b.shots || {})) check(has(d.shots, shot.id), id + ".shot");
  }
  checkRig3d(d.rig3d || {}, check);
  check(has(d.shots, d.wind), "wind");
  for (let a of Object.values(d.shots))
    check(
      tuple(a.mouth, 2) &&
        [a.speed, a.gravity, a.vy, a.life, a.damage].every(num) &&
        a.speed < 10000 &&
        a.speed > 0 &&
        Math.abs(a.vy) < 10000 &&
        Math.abs(a.gravity) < 10000 &&
        a.life > 0 &&
        a.life < 60,
      "shots",
    );
  check(d.clips.idle && d.clips.attack, "clips");
  for (let [id, c] of Object.entries(d.clips)) {
    if (c.pivotTracks) {
      const rig = d.rigs[c.rig];
      check(rig?.previewRig && positive(c.duration), id + ".rig");
      for (const [bone, channels] of Object.entries(c.pivotTracks)) {
        check(rig.bones.some(b => b.id === bone), id + ".bone");
        for (const [channel, keys] of Object.entries(channels)) {
          check(["x","y","rotation","flip","front","opacity"].includes(channel) &&
            Array.isArray(keys) && keys.length && keys.every((key, i) =>
              num(key.t) && key.t >= 0 && key.t <= c.duration && (!i || key.t >= keys[i-1].t) &&
              num(key.v) && Object.hasOwn(easing, key.ease)), id + ".keys");
        }
      }
    }
    if (c.tracks) {
      const rig = d.rigs?.[c.rig];
      check(rig && positive(c.duration) && c.duration < 60, id + ".rig");
      for (let [bone, track] of Object.entries(c.tracks))
        check(
          rig.bones.some((b) => b.id === bone) &&
            track.length === 3 &&
            track.every((k) =>
              Array.isArray(k)
                ? k.length % 2 === 0 && k.every((v, i) => num(v) || (i % 2 && v === null))
                : num(k) || k === null,
            ),
          id + ".tracks",
        );
    }
    check(
      positive(c.fps) &&
        c.fps <= 240 &&
        positive(c.scale) &&
        (c.pivotTracks || c.tracks || c.frames?.length) &&
        (c.speed === undefined || (positive(c.speed) && c.speed <= 10)),
      id,
    );
    for (let f of c.frames || []) {
      check(tuple(f.rect, 4) && tuple(f.foot, 2), id);
      pose(d.rig.bones, f.pose || {});
      for (let t of Object.values(f.baked || {})) check(tuple(t, 3), "baked");
      for (let t of Object.values(f.pose || {})) check(tuple(t, 3), "pose");
      for (let t of Object.values(f.anchors || {}))
        check(tuple(t, 2), "anchor");
    }
    check(Array.isArray(c.events) && (c.pivotTracks || c.tracks || Array.isArray(c.frames)), id);
    let ids = new Set(),
      last = 0;
    for (let e of c.events) {
      check(
        e.id &&
          [
            "hit",
            "impulse",
            "cameraShake",
            "invulnerability",
            "projectile",
            "spawn",
            "hidePart",
            "showPart",
            "sound",
            "effect",
            "marker",
          ].includes(e.kind) &&
          (!["impulse", "cameraShake", "invulnerability"].includes(e.kind) ||
            num(e.value)) &&
          !ids.has(e.id) &&
          num(e.time) &&
          e.time >= last &&
          (e.time < duration(c) || (e.kind === "marker" && e.time === duration(c))) &&
          (!["hit", "projectile", "spawn"].includes(e.kind) ||
            (e.kind === "hit"
              ? tuple(e.rect, 4)
              : has(e.kind === "spawn" ? d.types : d.shots, e.target))),
        id + ".events",
      );
      ids.add(e.id);
      last = e.time;
    }
  }
  for (let rig of [d.rig, ...Object.values(d.rigs || {})]) {
    let bones = pose(rig.bones, {});
    for (let b of rig.bones) check(tuple(b.transform, 3), "bone");
    for (let w of rig.waves || [])
      check(
        has(bones, w.bone) &&
          [0, 1, 2].includes(w.axis) &&
          num(w.hz) &&
          num(w.amount),
        "waves",
      );
    for (let a of rig.parts)
      for (let variant of Object.values(a.variants || {})) {
        let part = { ...a, ...variant };
        check(
          has(bones, part.bone) &&
            tuple(part.rect, 4) &&
            tuple(part.pivot, 2) &&
            (!part.scale || tuple(part.scale, 2)),
          "variant",
        );
      }
    for (let a of rig.parts)
      check(
        has(bones, a.bone) &&
          tuple(a.rect, 4) &&
          tuple(a.pivot, 2) &&
          (!a.scale || tuple(a.scale, 2)),
        "rig",
      );
  }
  const scenes = d.scenes || {},
    records = { ...d, scenes };
  // Mirrors engine/condition.js, so a broken tree is refused at import, not during play.
  function condition(c, where) {
    if (c === undefined) return;
    if (typeof c === "string") return check(c, where + ".if");
    check(c && typeof c === "object" && !Array.isArray(c) && Object.keys(c).length === 1, where + ".if");
    const [[key, x]] = Object.entries(c);
    if (key === "not") {
      check(x !== undefined, where + ".not");
      condition(x, where);
    } else if (key === "all" || key === "any") {
      check(Array.isArray(x) && x.every((a) => a !== undefined), where + "." + key);
      x.forEach((a) => condition(a, where));
    } else
      check(
        { gold: () => num(x) || (typeof x === "string" && x[0] === "$" && has(d.values || {}, x.slice(1))),
          at: () => has(d.maps, x), x: () => num(x), quest: () => has(d.quests, x),
          var: () => Array.isArray(x) && x.length === 3 && typeof x[0] === "string" &&
            [">=", "<=", ">", "<", "=", "!="].includes(x[1]) && num(x[2]) }[key]?.(),
        where + "." + key,
      );
  }
  for (let [id, m] of Object.entries(d.maps)) {
    m.doors.forEach((a) => condition(a.requires, id + ".doors"));
    (m.props || []).forEach((a) => condition(a.if, id + ".props"));
  }
  for (let [id, q] of Object.entries(d.quests))
    q.stages.forEach((a) => condition(a.requires, id));
  function command(c, where, instant) {
    const spec = has(commands, c.do) && commands[c.do];
    check(spec && (!instant || spec.instant), where + ".command " + c.do);
    condition(c.if, where);
    for (let [field, section] of Object.entries(spec.refs || {}))
      check(
        (field === "lose" && c[field] === undefined) ||
        [c[field]].flat().every((id) => has(records[section], id)),
        where + "." + c.do + "." + field,
      );
    for (let k of ["gold", "souls", "ratio", "amount", "below"])
      if (typeof c[k] === "string") check(has(d.values || {}, c[k].slice(1)), where + "." + k);
    if (c.do === "encounter") check(d.maps[c.map].encounter, where + ".encounter");
    if (c.do === "var") check(typeof c.id === "string" && (num(c.set) || num(c.add)), where + ".var");
    if (c.do === "item") check(c.count === undefined || Number.isInteger(c.count), where + ".count");
    if (c.do === "map") check(has(d.maps[c.id].spawns, c.spawn ?? "start"), where + ".spawn");
  }
  for (let [id, n] of Object.entries(d.nodes)) {
    check(typeof n.textTr === "string", id);
    condition(n.if, id);
    check(!n.next || has(d.nodes, n.next), id + ".next");
    check(!n.else || has(d.nodes, n.else), id + ".else");
    check(!n.speakerId || has(d.speakers || {}, n.speakerId), id + ".speaker");
    check(!n.choices || (Array.isArray(n.choices) && n.choices.length), id + ".choices");
    (n.do || []).forEach((c) => command(c, id, true));
    for (let a of n.choices || []) {
      condition(a.requires, id + ".choices");
      check(
        (!a.next || has(d.nodes, a.next)) &&
          (!a.accept || has(d.quests, a.accept)) &&
          (!a.movie || has(d.movies, a.movie)) &&
          (!a.goto || has(scenes, a.goto)),
        id + ".choices",
      );
      (a.do || []).forEach((c) => command(c, id, true));
    }
  }
  for (let [id, scene] of Object.entries(scenes)) {
    check(Array.isArray(scene.steps) && (!scene.next || has(scenes, scene.next)), id);
    scene.steps.forEach((c, i) => command(c, id + "[" + i + "]"));
  }
  check(!d.story || has(scenes, d.story.start), "story.start");
  for (let [id, a] of Object.entries(d.movies)) {
    const list = a.frames ?? [a];
    check(
      list.length && list.every((f) => positive(f.seconds) && num(f.pan ?? 0) && num(f.zoom ?? 0)),
      "movies " + id,
    );
  }
  for (let q of Object.values(d.quests)) {
    check(q.stages.length && (num(q.reward) || q.gold !== undefined), "quest");
    for (let a of q.stages)
      check(
        positive(a.amount) &&
          (a.kind === "flag" ||
            { kill: d.types, discover: d.maps, talk: d.nodes }[a.kind]?.[
              a.target
            ] ||
            (["enter", "exit"].includes(a.kind) &&
              Object.values(d.maps).some((m) =>
                m.triggers.some((t) => t.id === a.target),
              ))),
        "quest target",
      );
  }
  for (let k of Object.keys(d.inventory))
    check(has(d.items, k) && positive(d.inventory[k]), k);
  for (let a of [
    ...Object.values(d.perks),
    ...Object.values(d.items).filter((a) => a.slot),
  ])
    check(
      ["bonus", "reach", "aura", "wind"].includes(a.stat) &&
        num(a.value) &&
        (!a.requires || has(d.perks, a.requires)),
      "stat",
    );
  for (let [id, a] of Object.entries(d.perks)) {
    check(num(a.price) && a.price >= 0, id);
    let seen = new Set([id]);
    while (a.requires) {
      check(!seen.has(a.requires), id);
      seen.add(a.requires);
      a = d.perks[a.requires];
    }
  }
  return d;
}

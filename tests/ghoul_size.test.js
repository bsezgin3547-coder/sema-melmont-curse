import test from "node:test";
import assert from "node:assert/strict";
import d from "./data.js";
import { world, enter, step } from "../engine/world.js";
import { entity } from "../engine/animation.js";

const sizes = { "ghoul.standard": 2, "ghoul.acid": 3, "ghoul.red": 2, "ghoul.grave": 2, "ghoul.grave-front": 2, "ghoul.grave-back": 2 };

test("ghoul gövde ve vuruş kutuları ölçeklenir", () => {
  for (const [id, n] of Object.entries(sizes)) {
    const a = entity(d, id, 0, 0),
      t = d.types[id];
    assert.equal(a.h, t.h * n, id);
    assert.deepEqual(a.hurtbox, t.hurtbox.map((v) => v * n), id);
  }
});

// The player stands still at several distances; every ghoul must still land its attacks.
test("büyütülmüş ghoul saldırıları Sema'ya yetişir", () => {
  const names = new Map(Object.entries(d.clips).map(([k, v]) => [v, k]));
  for (const id of Object.keys(sizes)) {
    const landed = new Set();
    for (let dx = 20; dx <= 260; dx += 10) {
      const s = world(d);
      enter(s, "arena");
      s.p.hp = s.p.max = 1e9;
      s.actors = [entity(d, id, 2000 + dx, 460)];
      for (let i = 0; i < 1800; i++) {
        s.p.x = 2000;
        const before = s.p.hp;
        step(s, { dir: 0, tap: () => false }, 1 / 60);
        const a = s.actors[0];
        if (!a) break;
        if (s.p.hp < before && a.action?.kind === "attack") landed.add(names.get(a.clip));
        s.p.hp = s.p.max;
        s.p.immune = 0;
      }
    }
    const missing = d.types[id].brain.attacks
      .map((a) => a.clip)
      .filter((c) => d.clips[c].events.some((e) => e.kind === "hit") && !landed.has(c));
    assert.deepEqual(missing, [], id);
  }
});

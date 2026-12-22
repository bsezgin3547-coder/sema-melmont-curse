import test from "node:test";
import assert from "node:assert/strict";
import d from "../game/project.json" with { type: "json" };
import { world } from "../engine/world.js";
import {
  initStory,
  choose,
  choices,
  processEvents,
  cinema,
} from "../engine/story.js";
import { Mixer } from "../engine/audio.js";
test("tones, skip and reward once", () => {
  for (let i = 0; i < 3; i++) {
    let s = world(d);
    initStory(s);
    s.node = "chief";
    choose(s, choices(s)[i]);
    assert.equal(s.node, "ready");
    choose(s, choices(s)[0]);
    cinema(s, i ? 5 : 0, !i);
    assert(s.flags.intro);
    let start = s.p.souls;
    s.events.push(
      { kind: "discover", target: "field" },
      ...Array(2).fill({ kind: "kill", target: "wolf" }),
    );
    processEvents(s);
    assert.equal(s.p.souls, start + d.quests.hunt.reward);
  }
});
test("optional voice", () => assert.equal(new Mixer([]).play("absent"), false));

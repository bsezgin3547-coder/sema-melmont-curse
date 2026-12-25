// Draws the current story node. The story engine and its data stay the only source.
import { el } from "../engine/ui.js";
import { choices, choose, proceed } from "../engine/story.js";
import { fill } from "../engine/condition.js";

// The hero uses the painted bust, which follows the mask. Others use the node's own images.
export function portraits(s, n, media) {
  const look = s.data.types[s.data.player].hud ?? {},
    hero = fill(s, n.speaker) === (s.name ?? s.data.types[s.data.player].name),
    bust = hero && media[s.p.mask ? look.mask ?? look.portrait : look.portrait],
    side = n.side ?? "right",
    list = [];
  // All art faces right, so anyone facing left is mirrored.
  if (n.portrait) {
    const image = bust || media[n.portrait];
    list.push({
      side,
      image,
      label: image ? undefined : fill(s, n.portrait),
      mirror: (n.facing ?? (side === "right" ? "left" : "right")) === "left",
    });
  }
  for (const k of ["left", "right"]) {
    if (n.portrait || (hero && k === "right")) continue;
    const image = media[n[k]?.[n.emotion] || n[k]?.normal];
    if (image) list.push({ side: k, image });
  }
  if (!n.portrait && bust) list.push({ side: "right", image: bust, mirror: true });
  return list;
}

export function dialogue(app) {
  const talk = document.querySelector("#talk"),
    { input, mixer } = app;
  let last;
  const block = (parent, name) => {
    const box = el(parent, "div");
    box.className = name;
    return box;
  };
  function render() {
    const s = app.s,
      n = s.data.nodes[s.node];
    if (n === last) return;
    last = n;
    mixer.stop("dialogue");
    talk.replaceChildren();
    talk.hidden = !n;
    if (!n) return;
    mixer.play(fill(s, n.audio), "dialogue");
    const list = block(talk, "talk-choices"),
      stage = block(talk, "talk-stage"),
      shown = portraits(s, n, app.media);
    for (const { side, image, label, mirror } of shown) {
      if (!image) {
        const box = el(stage, "div");
        box.className = "talk-face placeholder " + side;
        el(box, "span", mirror ? "◀" : "▶");
        el(box, "small", label);
        continue;
      }
      const img = el(stage, "img");
      img.alt = "";
      img.src = image.src;
      img.className = "talk-face " + side + (mirror ? " mirror" : "") + (image.naturalHeight < 200 ? " small" : "");
    }
    const panel = block(stage, "talk-panel"),
      speaker = fill(s, n.speaker),
      right = shown.length === 1 && shown[0].side === "right";
    el(panel, "b", speaker).className = "talk-name" + (right ? " right" : "");
    if (n.textTr) el(panel, "p", fill(s, n.textTr)).className = speaker ? "" : "stage";
    const answered = (fn) => () => {
      fn();
      input.clear();
      last = null; // rebuild even when the same node, or none, follows
      render();
    };
    for (const a of choices(s))
      el(list, "button", fill(s, a.text), () => {
        answered(() => choose(s, a))();
        // After the redraw, so the next line's stop() does not cut the answer off.
        mixer.play(fill(s, a.audio), "dialogue");
      });
    if (!list.children.length)
      el(list, "button", n.next ? "Devam ▸" : "Kapat", answered(() => proceed(s)));
    if (list.children.length === 1) block(panel, "talk-next");
    list.querySelector("button").focus();
  }
  // The interact key advances a line that has a single way forward.
  window.addEventListener("keydown", (e) => {
    if (e.repeat || app.dialog.open || app.loading.active || !app.s.node) return;
    if (e.code !== input.bindings[input.profile].use) return;
    const buttons = talk.querySelectorAll("button");
    if (buttons.length === 1) {
      e.preventDefault();
      buttons[0].click();
    }
  });
  return render;
}

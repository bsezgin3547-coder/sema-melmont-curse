// Draws the current story node. The story engine and its data stay the only source.
import { el } from "../engine/ui.js";
import { choices, choose } from "../engine/story.js";

// The hero's painted bust follows the mask; other speakers use the node's own images.
export function portraits(s, n, media) {
  const hero = n.speaker === s.data.types[s.data.player].name;
  const list = [];
  for (const side of ["left", "right"]) {
    if (hero && side === "right") continue;
    const image = media[n[side]?.[n.emotion] || n[side]?.normal];
    if (image) list.push({ side, image });
  }
  if (hero) {
    const image = media[s.p.mask ? "ui-sema-mask" : "ui-sema"];
    // The bust is painted facing right, so it is mirrored on the right side.
    if (image) list.push({ side: "right", image, mirror: true });
  }
  return list;
}

export function dialogue(app) {
  const talk = document.querySelector("#talk");
  let last;
  return () => {
    const s = app.s,
      n = s.data.nodes[s.node];
    if (n === last) return;
    last = n;
    app.mixer.stop("dialogue");
    talk.replaceChildren();
    talk.hidden = !n;
    if (!n) return;
    app.mixer.play(n.audio, "dialogue");
    const block = (parent, name) => {
      const box = el(parent, "div");
      box.className = name;
      return box;
    };
    const list = block(talk, "talk-choices"),
      stage = block(talk, "talk-stage"),
      shown = portraits(s, n, app.media);
    for (const { side, image, mirror } of shown) {
      const img = el(stage, "img");
      img.alt = "";
      img.src = image.src;
      img.className = "talk-face " + side + (mirror ? " mirror" : "") + (image.naturalHeight < 200 ? " small" : "");
    }
    const panel = block(stage, "talk-panel");
    const speakerRight = n.speaker === s.data.types[s.data.player].name;
    el(panel, "b", n.speaker).className = "talk-name" + (speakerRight ? " right" : "");
    el(panel, "p", n.textTr);
    for (const a of choices(s))
      el(list, "button", a.text, () => {
        choose(s, a);
        app.input.clear();
        app.dialogue();
      });
    if (!list.children.length)
      el(list, "button", "Kapat", () => {
        s.node = null;
        app.dialogue();
      });
    if (list.children.length === 1) block(panel, "talk-next");
    list.querySelector("button").focus();
  };
}

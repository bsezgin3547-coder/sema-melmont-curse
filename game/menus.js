import { el, field, select } from "../engine/ui.js";
import { spin, cost, learn, useItem } from "../engine/rpg.js";
import { choices, choose, proceed } from "../engine/story.js";
import { fill, heroNames } from "../engine/condition.js";
import { save, decode } from "../engine/save.js";
import { actions } from "../engine/input.js";
import { keyName } from "./keys.js";
const labels =
  "Sol Sağ Zıpla Dash Kılıç Kırbaç Dua Maske Rüzgâr Etkileşim Çanta Harita Duraklat".split(
    " ",
  );
const button = (box, text, fn) => el(box, "button", text, fn);
export function menus(app) {
  let { dialog, input, mixer } = app;
  function guide() {
    let root = document.querySelector("#guide");
    if (!root) return;
    root.replaceChildren();
    for (let [i, a] of actions.entries()) {
      let code = input.bindings[input.profile][a];
      let span = el(root, "span");
      el(span, "b", keyName(code));
      span.append(" " + labels[i]);
    }
  }
  input.changed = guide;
  app.close = () => {
    app.locked = false;
    dialog.close();
    input.clear();
    guide();
  };
  dialog.oncancel = (e) => {
    e.preventDefault();
    if (!app.locked) app.close();
  };
  const screen = (title) => {
    const box = app.open(title);
    box.classList.add("ui-menu");
    return box;
  };
  // The title screen cannot be dismissed, only answered.
  app.title = () => {
    let box = screen("Sema Melmont's Curse");
    box.firstChild.remove();
    app.locked = true;
    const status = () => el(box, "p", "Kayıt yok veya bozuk.");
    button(box, "Yeni oyun", () => {
      let pick = screen("Adını seç");
      pick.firstChild.remove();
      for (let name of heroNames)
        button(pick, name, () => {
          app.close();
          app.newGame(name);
        });
      button(pick, "Geri", app.title);
    });
    if (localStorage.getItem("ghost"))
      button(box, "Devam et", () => {
        if (!restore("ghost") && !restore("ghost.backup")) status();
      });
    button(box, "Sandbox", () => {
      app.reset(app.data);
      app.close();
    });
  };
  function restore(key) {
    try {
      let { s, settings: b } = decode(app.data, localStorage.getItem(key));
      app.s = s;
      app.debug = false;
      app.track = null;
      mixer.stop();
      mixer.levels = b.levels;
      Object.assign(input, { bindings: b.bindings, profile: b.profile, zone: b.zone });
      app.close();
      return true;
    } catch {
      return false;
    }
  }
  app.open = (title) => {
    app.locked = false;
    dialog.classList.remove("ui-menu", "ui-growth");
    input.clear();
    dialog.replaceChildren();
    button(dialog, "Kapat ×", app.close);
    el(dialog, "h2", title);
    if (!dialog.open) dialog.showModal();
    return dialog;
  };
  app.maps = () => {
    let { s } = app,
      box = screen("Dünya haritası");
    for (let id of s.discovered) {
      let a = s.data.maps[id];
      el(
        box,
        "p",
        (s.id === id ? "◆ " : "◇ ") +
          a.name +
          "  →  " +
          (a.travel ? [a.travel.target] : a.doors.map((d) => d.target))
            .map((k) => (s.discovered.includes(k) ? s.data.maps[k].name : "?"))
            .join(" · "),
      );
    }
    for (let [id, q] of Object.entries(s.quests))
      el(
        box,
        "p",
        s.data.quests[id].name +
          " · " +
          (q.paid ? "Tamamlandı" : s.data.quests[id].stages[q.stage].label),
      );
  };
  app.inventory = () => {
    let { s } = app,
      { rpg: r, data: d } = s,
      w = r.wheel,
      box = screen("Çanta · " + s.p.souls + " ruh");
    let act = (name, f, off) => {
      const b = button(box, name, () => {
        f();
        app.inventory();
      });
      b.disabled = !!off;
      return b;
    };
    el(box, "h3", "Ekipman ve iksirler");
    for (let [k, n] of Object.entries(r.inventory)) {
      let a = d.items[k];
      const b = act(
        (r.equipment[a.slot] === k ? "✓ " : "") + a.name + " ×" + n,
        () => useItem(s, k),
        !n,
      );
      b.classList.add("ui-item", a.heal ? "ui-potion" : a.minutes ? "ui-purify" : "ui-gear");
    }
    el(box, "h3", "Perk ağacı");
    for (let [k, a] of Object.entries(d.perks))
      act(
        (r.perks.includes(k) ? "✓ " : "") +
          a.name +
          " · " +
          a.price +
          (a.requires ? " ← " + d.perks[a.requires].name : ""),
        () => learn(s, k),
        !r.perks.includes(k) && (s.p.souls < a.price || (a.requires && !r.perks.includes(a.requires))),
      );
    el(
      box,
      "h3",
      "Ruh çarkı · " + w.xp + " XP · " + Math.ceil(w.seconds) + " sn koruma",
    );
    for (let a of w.positive)
      act(
        (a.lock ? "🔒 " : "◇ ") + a.stat + " +" + a.value,
        () => (a.lock = !a.lock),
      );
    el(box, "p", w.negative.map((a) => a.stat + " " + a.value).join(" / "));
    act("Çevir · " + cost(s), () => spin(s), s.p.souls < cost(s));
  };
  async function fullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      el(screen("Tam ekran"), "p", "Tarayıcı bu görünümde tam ekrana izin vermiyor.");
    }
  }
  window.addEventListener("keydown", e => {
    if (e.code === "F4" && !e.repeat) { e.preventDefault(); fullscreen(); }
  });
  app.pause = () => {
    let box = screen("Duraklatıldı"),
      status = el(box, "p");
    button(box, "Tam ekran · F4", fullscreen);
    button(box, "Çanta", app.inventory);
    button(box, "Harita", app.maps);
    button(box, "Yardım", () => {
      const help = screen("Sema Melmont Curse");
      el(help, "p", "Ghost Engine · F4 tam ekran");
      el(help, "div").id = "guide";
      guide();
    });
    button(box, "Kaydet", () => {
      try {
        save(localStorage, app.s, input, mixer);
        status.textContent = "Kaydedildi";
      } catch (e) {
        status.textContent = e.message;
      }
    });
    for (let [name, key] of [
      ["Yükle", "ghost"],
      ["Yedekten yükle", "ghost.backup"],
    ]) {
      const load = button(box, name, () => {
        if (!restore(key)) status.textContent = "Kayıt yok veya bozuk. Oyun korundu.";
      });
      load.classList.add("ui-load");
    }
    el(box, "h3", "Kontrol profili");
    let names = ["Klavye + fare", "Sol el", "Gamepad · Xbox / PS"];
    select(box, names, names[input.profile], (v) => {
      input.switchTo(names.indexOf(v));
      app.pause();
    });
    field(box, "Deadzone", input.zone, (v) => {
      if (v >= 0 && v <= 0.95) input.zone = v;
    });
    el(
      box,
      "p",
      "KeyboardEvent.code veya B0–B17 gir. Çakışan tuşlar yer değiştirir.",
    );
    let profile = input.bindings[input.profile];
    for (let [j, a] of actions.entries())
      field(box, labels[j], profile[a], (v) => {
        if (v) {
          let old = actions.find((k) => profile[k] === v);
          if (old) profile[old] = profile[a];
          profile[a] = v;
        }
        app.pause();
      });
    el(box, "h3", "Ses · 0–1");
    for (let [k, n] of Object.entries(mixer.levels))
      field(box, k, n, (v) => {
        if (v >= 0 && v <= 1) mixer.volume(k, v);
      });
  };
  let talk = document.querySelector("#talk"),
    last;
  app.navigate = (pad) => {
    let prev = app.buttons || [];
    app.buttons = pad?.buttons.map((b) => b.pressed) || [];
    let tap = (k) => app.buttons[k] && !prev[k];
    if (!dialog.open && !app.s.node) return;
    let buttons = [...(dialog.open ? dialog : talk).querySelectorAll("button:not(:disabled)")];
    let i = buttons.indexOf(document.activeElement);
    let dir = tap(12) || tap(14) ? -1 : tap(13) || tap(15) ? 1 : 0;
    if (dir) buttons[(i + dir + buttons.length) % buttons.length]?.focus();
    if (tap(0)) buttons[Math.max(0, i)]?.click();
    if (dialog.open && !app.locked && (tap(1) || tap(9))) app.close();
  };
  function portrait(s, n) {
    const flip = n.facing === "left" ? "scaleX(-1)" : "";
    let im = app.media[n.portrait];
    if (im) {
      let img = el(talk, "img");
      img.src = im.src;
      img.style.float = n.side;
      img.style.transform = flip;
    } else {
      let box = el(talk, "div");
      box.className = "portrait";
      box.style.float = n.side;
      el(box, "span", n.facing === "left" ? "◀" : "▶");
      el(box, "small", fill(s, n.portrait));
    }
  }
  app.dialogue = () => {
    let s = app.s,
      n = s.data.nodes[s.node];
    if (n === last) return;
    last = n;
    mixer.stop("dialogue");
    talk.replaceChildren();
    talk.hidden = !n;
    if (!n) return;
    mixer.play(fill(s, n.audio), "dialogue");
    if (n.portrait) portrait(s, n);
    for (let side of ["left", "right"]) {
      let im = app.media[n[side]?.[n.emotion] || n[side]?.normal];
      if (im) {
        let img = el(talk, "img");
        img.src = im.src;
        img.style.float = side;
      }
    }
    if (n.speaker) el(talk, "b", fill(s, n.speaker));
    if (n.textTr) el(talk, "p", fill(s, n.textTr)).className = n.speaker ? "" : "stage";
    const answered = (fn) => () => {
      fn();
      input.clear();
      last = null; // rebuild even when the same node, or none, follows
      app.dialogue();
    };
    const pick = (a) => () => {
      answered(() => choose(s, a))();
      // After the redraw, so the next line's stop() does not cut the answer off.
      mixer.play(fill(s, a.audio), "dialogue");
    };
    for (let a of choices(s)) button(talk, fill(s, a.text), pick(a));
    if (!talk.querySelector("button"))
      button(talk, n.next ? "Devam ▸" : "Kapat", answered(() => proceed(s)));
    talk.querySelector("button").focus();
  };
  // The interact key advances a line that has a single way forward.
  window.addEventListener("keydown", (e) => {
    if (e.repeat || dialog.open || !app.s.node) return;
    if (e.code !== input.bindings[input.profile].use) return;
    let buttons = talk.querySelectorAll("button");
    if (buttons.length === 1) {
      e.preventDefault();
      buttons[0].click();
    }
  });
  for (let [id, f] of [
    ["pause", app.pause],
  ])
    document.getElementById(id).onclick = () => {
      if (!app.s.node && !app.s.movie && !app.s.title && !app.s.ending) f();
    };
  guide();
}

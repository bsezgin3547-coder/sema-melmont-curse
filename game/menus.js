import { el, field, select } from "../engine/ui.js";
import { useItem } from "../engine/rpg.js";
import { heroNames } from "../engine/condition.js";
import { growth } from "./growth.js";
import { dialogue } from "./dialogue.js";
import { save, decode, saveKey } from "../engine/save.js";
import { has } from "../engine/features.js";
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
    app.inMenu = false;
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
  // Title screens: a plain list on the left, over the menu video when there is one.
  const titleScreen = (title) => {
    const box = screen(title);
    box.classList.add("ui-title");
    box.firstChild.remove();
    return box;
  };
  const choose = (box) => {
    for (const b of box.querySelectorAll("button")) b.onmouseenter = () => b.focus();
    box.querySelector("button").focus();
  };
  // The title screen cannot be dismissed, only answered.
  app.title = () => {
    const game = app.data.game,
      key = saveKey(app.data);
    let box = titleScreen(game.title);
    app.locked = true;
    app.inMenu = true;
    const status = () => el(box, "p", "Kayıt yok veya bozuk.");
    button(box, "Yeni oyun", () => {
      const names = heroNames(app.data);
      if (names.length === 1) {
        app.close();
        app.newGame(names[0]);
        return;
      }
      let pick = titleScreen("Adını seç");
      for (let name of names)
        button(pick, name, () => {
          app.close();
          app.newGame(name);
        });
      button(pick, "Geri", app.title);
      choose(pick);
    });
    if (localStorage.getItem(key))
      button(box, "Devam et", () => {
        if (!restore(key) && !restore(key + ".backup")) status();
      });
    if (game.ui.sandbox)
      button(box, "Sandbox", () => {
        app.reset(app.data);
        app.close();
      });
    app.manage?.(box, button);
    choose(box);
  };
  // The story was edited since this save: nothing is changed until the player picks.
  function updated(loaded) {
    const box = titleScreen("Hikâye güncellendi");
    el(box, "p", "Kayıttaki sahne sonradan değiştirilmiş. Kaydın silinmez.");
    button(box, "Sahnenin başından devam et", () => {
      Object.assign(loaded.s.story, { step: 0, live: {} });
      loaded.s.actors = loaded.s.actors.filter((a) => !a.tag);
      apply(loaded);
    });
    button(box, "Kaldığım adımdan devam et", () => apply(loaded));
    button(box, "Vazgeç", app.title);
    choose(box);
  }
  function apply({ s, settings: b }) {
    app.s = s;
    app.equip(s);
    app.debug = false;
    mixer.stop();
    mixer.levels = b.levels;
    Object.assign(input, { bindings: b.bindings, profile: b.profile, zone: b.zone });
    app.close();
    app.loading.show(s.id);
  }
  function restore(key) {
    try {
      const loaded = decode(app.data, localStorage.getItem(key));
      if (loaded.changed) {
        app.locked = app.inMenu = true;
        updated(loaded);
      } else apply(loaded);
      return true;
    } catch {
      return false;
    }
  }
  app.open = (title) => {
    app.locked = false;
    dialog.classList.remove("ui-menu", "ui-growth", "ui-title");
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
      { rpg: r, data: d } = s;
    if (!["inventory", "wheel", "perks"].some((id) => has(d, id))) return;
    let box = screen(has(d, "souls") ? "Çanta · " + s.p.souls + " ruh" : "Çanta");
    box.classList.add("ui-growth");
    growth(box, app, (focus) => {
      app.inventory();
      dialog.querySelector('[data-key="' + focus + '"]')?.focus();
    });
    let act = (name, f, off) => {
      const b = button(box, name, () => {
        f();
        app.inventory();
      });
      b.disabled = !!off;
      return b;
    };
    if (!has(d, "inventory")) return;
    el(box, "h3", "Ekipman ve iksirler");
    for (let [k, n] of Object.entries(r.inventory)) {
      let a = d.items[k];
      if (!a.slot && !has(d, "potions")) continue;
      const b = act(
        (r.equipment[a.slot] === k ? "✓ " : "") + a.name + " ×" + n,
        () => useItem(s, k),
        !n,
      );
      b.classList.add("ui-item", a.heal ? "ui-potion" : a.minutes ? "ui-purify" : "ui-gear");
    }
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
      const help = screen(app.data.game.title);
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
      ["Yükle", saveKey(app.data)],
      ["Yedekten yükle", saveKey(app.data) + ".backup"],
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
  const talk = document.querySelector("#talk");
  app.navigate = (pad) => {
    let prev = app.buttons || [];
    app.buttons = pad?.buttons.map((b) => b.pressed) || [];
    if (app.loading.active) return;
    let tap = (k) => app.buttons[k] && !prev[k];
    if (!dialog.open && !app.s.node) return;
    let buttons = [...(dialog.open ? dialog : talk).querySelectorAll("button:not(:disabled)")];
    let i = buttons.indexOf(document.activeElement);
    let dir = tap(12) || tap(14) ? -1 : tap(13) || tap(15) ? 1 : 0;
    if (dir) buttons[(i + dir + buttons.length) % buttons.length]?.focus();
    if (tap(0)) buttons[Math.max(0, i)]?.click();
    if (dialog.open && !app.locked && (tap(1) || tap(9))) app.close();
  };
  app.dialogue = dialogue(app);
  for (let [id, f] of [
    ["pause", app.pause],
  ])
    document.getElementById(id).onclick = () => {
      if (!app.s.node && !app.s.movie && !app.s.title && !app.s.ending) f();
    };
  guide();
}

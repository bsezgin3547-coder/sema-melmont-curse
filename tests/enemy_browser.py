"""Fights every rigged enemy in the test map in Chromium. Needs `npm run dev`.

The running game loop, AI, rendering and sword input are real. The test only
moves Sema between stations and keeps her alive. It records what each enemy did
and what the canvas drew: rig part images, or the fallback box.
Usage: python3 tests/enemy_browser.py [shots-dir]
"""
import sys
from playwright.sync_api import sync_playwright

URL = "http://127.0.0.1:4173/?sandbox"
SHOTS = sys.argv[1] if len(sys.argv) > 1 else None

PROBE = """() => {
  const app = window.__app, ctx = CanvasRenderingContext2D.prototype;
  const rec = window.__rec = {images: new Set(), boxes: new Set(), seen: {}};
  const draw = ctx.drawImage, fill = ctx.fillRect;
  ctx.drawImage = function (im, ...a) { if (im.src) rec.images.add(new URL(im.src).pathname); return draw.call(this, im, ...a); };
  ctx.fillRect = function (x, y, w, h) {
    // The box fallback paints the body as fillRect(-w/2, -h, w, h) in the type colour.
    for (const t of app.s.actors)
      if (x === -t.w / 2 && y === -t.h && w === t.w && h === t.h) rec.boxes.add(t.type);
    return fill.call(this, x, y, w, h);
  };
  const sample = () => {
    const s = app.s;
    const names = new Map(Object.entries(s.data.clips).map(([k, v]) => [v, k]));
    for (const t of s.actors) {
      const r = rec.seen[t.type] ??= {states: {}, clips: {}, minX: t.x, maxX: t.x, hurtPlayer: false};
      r.states[t.state] = 1;
      r.clips[names.get(t.clip)] = 1;
      r.minX = Math.min(r.minX, t.x);
      r.maxX = Math.max(r.maxX, t.x);
    }
    requestAnimationFrame(sample);
  };
  sample();
}"""

with sync_playwright() as pw:
    browser = pw.chromium.launch(args=["--no-sandbox"])
    p = browser.new_page(viewport={"width": 1280, "height": 720})
    errors = []
    p.on("pageerror", lambda e: errors.append(str(e)))
    p.on("console", lambda m: m.type == "error" and errors.append(m.text))

    def expose(route):
        body = route.fetch().text()
        assert "menus(app);" in body
        route.fulfill(body=body.replace("menus(app);", "window.__app = app; menus(app);"),
                      content_type="text/javascript")

    p.route("**/main.js", expose)
    p.goto(URL)
    p.wait_for_function("window.__app?.s")
    p.wait_for_timeout(800)
    p.evaluate(PROBE)

    def hold(key, ms):
        p.keyboard.down(key)
        p.wait_for_timeout(ms)
        p.keyboard.up(key)

    def shot(name):
        if SHOTS:
            p.screenshot(path=f"{SHOTS}/{name}.png")

    # Walk from the village start to the arena door and enter with the real keys.
    for _ in range(60):
        x = p.evaluate("window.__app.s.p.x")
        if abs(x - 450) < 25:
            break
        hold("d" if x < 450 else "a", 100)
    hold("e", 80)
    p.wait_for_function("window.__app.s.id === 'arena'", timeout=3000)

    stations = p.evaluate("window.__app.s.map.entities")
    print("station                  damage  states / attack clips")
    failed = []
    for i, (kind, sx, _) in enumerate(stations):
        def living():
            return p.evaluate("""([lo, hi]) => window.__app.s.actors.filter(a => a.origin > lo && a.origin < hi)
                .map(a => ({type: a.type, x: a.x, hp: a.hp, state: a.state}))""", [sx - 250, sx + 250])

        def place(dx):
            p.evaluate("""([x]) => { const s = window.__app.s; s.p.x = x; s.p.y = 460; s.p.vx = s.p.vy = 0;
                s.p.hp = s.p.max = 1e6; s.p.face = 1; }""", [(living() or [{"x": sx}])[0]["x"] - dx])

        p.evaluate("window.__rec.images.clear()")
        rig, expected = p.evaluate("""k => { const d = window.__app.s.data, t = d.types[k];
            const set = t.brain.weapons?.[t.parts?.[t.brain.weaponSlot]] ?? t.brain;
            return [t.rig, set.attacks.map(a => a.clip)]; }""", kind)

        def unseen():
            seen = p.evaluate("k => Object.keys(window.__rec.seen[k]?.clips || {})", kind)
            return [c for c in expected if c not in seen and c + "_maimed" not in seen]

        place(420)  # out of sight: idle and patrol
        p.wait_for_timeout(5000)
        place(230)  # seen: chase or ranged attack
        p.wait_for_timeout(2500)
        shot(f"{i:02d}-{kind}-approach")
        hurt = False
        for dx in (34, 55, 75, 130, 34):
            place(dx)
            p.wait_for_timeout(2200)
            hurt = hurt or p.evaluate("window.__app.s.p.hp < window.__app.s.p.max")
        shot(f"{i:02d}-{kind}-fight")
        # Keep watching at mixed ranges until the whole attack list has played.
        for dx in (26, 44, 30, 62, 36, 100, 20, 50, 150, 28):
            if not unseen():
                break
            place(dx)
            p.wait_for_timeout(2500)
        missing = unseen()
        # Kill with real sword input, following the enemy and any split halves.
        death_shot = False
        for _ in range(250):
            left = living()
            if not left:
                break
            alive = [a for a in left if a["hp"] > 0]
            if alive:
                place(30)
                p.mouse.click(900, 300)
                p.wait_for_timeout(180)
            else:
                p.wait_for_timeout(350)
                if not death_shot:
                    shot(f"{i:02d}-{kind}-death")
                    death_shot = True
                p.wait_for_timeout(300)
        rec = p.evaluate("k => window.__rec.seen[k]", kind)
        states = sorted(rec["states"])
        attacks = sorted(c.split(".", 1)[1] for c in rec["clips"] if c and ("attack" in c or "shoot" in c))
        # The grave ghoul dies by splitting; its two halves play the death clips.
        halves = ["ghoul.grave-front", "ghoul.grave-back"] if "split" in states else []
        dead = all(p.evaluate("k => !!window.__rec.seen[k]?.states.dead", k) for k in halves or [kind])
        parts = p.evaluate("r => [...window.__rec.images].filter(i => i.includes('/en.' + r + '.')).length", rig)
        print(f"{kind:24} {str(hurt):6}  {','.join(states)} | {','.join(attacks)}")
        print(f"{'':24} rig parts drawn: {parts} · death seen: {dead} · attacks not seen: {missing or 'none'}")
        if living() or not dead or not parts or not hurt or "attack" not in states:
            failed.append(kind)

    halves = p.evaluate("Object.keys(window.__rec.seen).filter(k => k.includes('grave-'))")
    boxes = p.evaluate("[...window.__rec.boxes]")

    # The field map now spawns the rigged ghoul: enter it and look at what is drawn.
    p.evaluate("""async () => { const { enter } = await import('/engine/world.js');
        const s = window.__app.s; enter(s, 'field'); s.p.x = 600; s.p.hp = s.p.max = 1e6;
        window.__rec.boxes.clear(); window.__rec.images.clear(); }""")
    p.wait_for_timeout(1500)
    shot("field")
    field = p.evaluate("window.__app.s.actors.map(a => a.type)")
    drawn = p.evaluate("[...window.__rec.images].filter(i => i.includes('/en.ghoul1.')).length")
    print("field:", field, "· ghoul rig parts drawn:", drawn, "· boxes:", p.evaluate("[...window.__rec.boxes]"))
    assert "ghoul.standard" in field and "ghoul" not in field and drawn

    rigged = [b for b in boxes if b.startswith(("ghoul.", "skeleton"))]
    assert not failed, failed
    assert not rigged, rigged
    assert not errors, errors
    browser.close()
    print("Enemy playtest OK")

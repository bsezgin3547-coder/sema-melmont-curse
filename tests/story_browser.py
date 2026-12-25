"""Plays the story in Chromium through the real UI. Needs `npm run dev`.

Boss fights are ended and long walks skipped with the F2 test tools; the first
boss is also fought with real input. Usage: python3 tests/story_browser.py [shots-dir]
"""
import json
import shutil
import sys
from playwright.sync_api import sync_playwright

URL = "http://127.0.0.1:4173"
SHOTS = sys.argv[1] if len(sys.argv) > 1 else None

# Reads what the player can see; the story position is read from the module state.
def state(p):
    return p.evaluate("""() => {
      const talk = document.querySelector('#talk'), dialog = document.querySelector('dialog');
      return {talk: !talk.hidden, buttons: [...talk.querySelectorAll('button')].map(b => b.textContent),
        text: talk.innerText, speaker: talk.querySelector('b')?.textContent || '', dialog: dialog.open ? dialog.innerText : ''};
    }""")

def shot(p, name):
    if SHOTS:
        p.screenshot(path=f"{SHOTS}/{name}.png")

def click(p, name, scope="dialog"):
    p.locator(scope).get_by_role("button", name=name, exact=True).first.click()

def tool(p, label):
    p.keyboard.press("F2")
    click(p, "Hikâye editörü")
    if not p.locator("dialog").get_by_role("button", name="◆ Test · geçici", exact=True).count():
        click(p, "Test · geçici")
    text = p.locator("dialog").inner_text()
    button = p.locator("dialog").get_by_role("button", name=label, exact=True)
    if button.count():
        button.click()
        p.wait_for_timeout(120)
        if p.locator("dialog").is_visible():
            text = p.locator("dialog").inner_text()
            click(p, "Kapat ×")
            return text
    else:
        click(p, "Kapat ×")
    return text

def play(p, final_choice, name):
    p.goto(URL)
    p.wait_for_selector("dialog[open]")
    click(p, "Yeni oyun")
    click(p, name)
    seen, rest = set(), ["Oda kiralamak istiyorum.", "Odayı kirala", "Sabaha kadar dinlen", "Odama git"]
    fought = False
    for turn in range(2500):
        s = state(p)
        if "Yeni oyun" in s["dialog"]:  # E on the ending screen returns here
            return seen
        if s["talk"]:
            if name == "Sera":
                assert "Sema" not in s["text"], s["text"]
            seen.add(s["speaker"])
            if "Arnin..." in s["buttons"]:
                shot(p, "final-choice")
                choice = s["buttons"][final_choice]
            else:
                choice = next((t for t in rest if t in s["buttons"]), s["buttons"][0])
            p.locator("#talk").get_by_role("button", name=choice, exact=True).first.click()
            continue
        # Read what the story waits for first: pressing E blindly would re-talk to a nearby NPC.
        info = tool(p, "__none__")
        now = next((l for l in info.split("\n") if l.startswith("Şu an:")), "")
        if turn % 40 == 0:
            print(name, turn, now, flush=True)
        if "waitKill" in now or "encounter" in now:
            if not fought:
                fought = True
                p.wait_for_timeout(3000)
                shot(p, "first-boss")
                real_fight(p)
                continue
            tool(p, "Boss'u yen")
        elif "interact" in now or "wait ·" in now:
            tool(p, "Hedefe git")
            p.wait_for_timeout(100)
        # Cinematics, title cards and NPCs all answer to the interact key.
        p.keyboard.press("e")
        p.wait_for_timeout(90)
    raise AssertionError("son ekrana ulaşılamadı: " + tool(p, "__none__")[:600])

def real_fight(p):
    """Spriggan with keyboard and mouse only: walk up and swing."""
    for swing in range(70):
        p.keyboard.down("d" if swing % 10 < 7 else "a")
        p.wait_for_timeout(120)
        p.keyboard.up("d" if swing % 10 < 7 else "a")
        p.mouse.click(700, 300)
        p.wait_for_timeout(180)
        p.mouse.click(700, 300)
        p.keyboard.press("f")
        if state(p)["talk"]:
            return

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which("chromium"))
    for final, name in [(0, "Sema"), (2, "Sera")]:
        page = browser.new_page(viewport={"width": 1280, "height": 720})
        page.set_default_timeout(5000)
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
        speakers = play(page, final, name)
        shot(page, f"ending-{final}")
        assert not errors, errors
        assert {"Arnin", "Daelish", "Usta", "Nalenia"} <= speakers, speakers
        print("Story OK:", name, "final choice", final + 1, "speakers", len(speakers))
        page.close()
    # Save, reload the page and continue from the title screen.
    page = browser.new_page()
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.goto(URL)
    click(page, "Yeni oyun")
    click(page, "Sera")
    page.wait_for_timeout(300)
    page.keyboard.press("e")
    page.wait_for_timeout(300)
    page.keyboard.press("Escape")
    click(page, "Kaydet")
    saved = json.loads(page.evaluate("localStorage.ghost"))
    assert saved["name"] == "Sera" and saved["story"]["scene"] == "s00.cave", saved["story"]
    page.reload()
    click(page, "Devam et")
    page.wait_for_timeout(300)
    page.keyboard.press("Escape")
    click(page, "Kaydet")
    assert json.loads(page.evaluate("localStorage.ghost"))["story"] == saved["story"]
    assert not errors, errors
    print("Save / continue OK")
    browser.close()

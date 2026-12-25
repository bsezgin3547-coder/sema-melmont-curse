"""Usage: python tests/lacrimosa_browser.py [static development server URL]."""
import shutil
import sys
from playwright.sync_api import sync_playwright

url = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:4173"
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which("chromium"))
    page = browser.new_page()
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto(url + "/?sandbox")
    page.wait_for_selector("#pause")
    page.keyboard.press("F2")
    page.get_by_role("button", name="Lacrimosa rig önizlemesi").click()
    asset = page.get_by_label("Rig veya sahne")
    clip = page.get_by_label("Rig animasyonu")
    count = 0
    for group in ["boss.lacrimosa", "lacrimosa.attack_hand", "lacrimosa.shield_hand",
                  "lacrimosa.grab_arm", "lacrimosa.avatar"]:
        asset.select_option(group)
        for name in clip.locator("option").all_text_contents():
            clip.select_option(name)
            page.wait_for_function("n => document.querySelector('dialog output').textContent === n", arg=name)
            count += 1
        clip.select_option("protect_idle" if group.endswith("shield_hand") else "idle")
        page.wait_for_function("""() => {
          const c = document.querySelector('dialog canvas');
          return c.getContext('2d').getImageData(0,0,c.width,c.height).data.some((n,i) => i%4===3 && n>0);
        }""")
    assert count == 59, count
    for scene, name in [("Koruyucu eller", "emerge"), ("Yakalama ve sıkma", "crush"),
                        ("Avuçtan zincir kol", "rage_cast"), ("Kolların kopması", "phase3_idle"),
                        ("Avatar koşu ve saldırı", "body_slam")]:
        asset.select_option(scene)
        page.wait_for_function("n => document.querySelector('dialog output').textContent === n", arg=name)
        if scene == "Avuçtan zincir kol":
            page.wait_for_timeout(1150)
    assert not errors, errors
    print("F2: 5 rig, 59 klip ve 5 bileşik sahne geçti.")
    browser.close()

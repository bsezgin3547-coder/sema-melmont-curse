# Game manager flow: two games open, a TXT story becomes a game, it survives a reload,
# a broken story does not replace it, and it can be exported and imported again.
import pathlib, sys, tempfile
from playwright.sync_api import sync_playwright

URL = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:4173"
SHOTS = pathlib.Path(sys.argv[2]) if len(sys.argv) > 2 else None
STORY = """@format 1
@hikaye deneme-oyunu
@baslik Deneme Oyunu
@baslangic giris
== giris
@harita s00.village
sema: Merhaba dünya.
> Devam. | git: son
== son
@son bitti | baslik: Bitti
"""

def shot(page, name):
    if SHOTS:
        page.wait_for_timeout(300)
        page.screenshot(path=str(SHOTS / name))

with sync_playwright() as p, tempfile.TemporaryDirectory() as tmp:
    tmp = pathlib.Path(tmp)
    (tmp / "bolum_01.txt").write_text(STORY, encoding="utf-8")
    (tmp / "bozuk.txt").write_text(STORY + "@boss boss.yok\n", encoding="utf-8")
    browser = p.chromium.launch()
    page = browser.new_page(viewport={"width": 1280, "height": 720}, accept_downloads=True)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("dialog", lambda d: d.accept())
    button = lambda name: page.get_by_role("button", name=name, exact=True)

    page.goto(URL)
    button("Yeni oyun").wait_for()
    assert page.title().startswith("Sema Melmont")
    shot(page, "melmont.png")

    page.goto(URL + "/?oyun=kuzey-nobeti")
    button("Yeni oyun").click()
    page.locator("#talk").get_by_text("Mağaradan yine sesler").wait_for(timeout=15000)
    shot(page, "kuzey.png")

    page.goto(URL)
    button("Oyun yöneticisi").click()
    shot(page, "manager.png")
    button("Yeni oyun oluştur").click()
    page.get_by_label("Oyun adı").fill("Deneme Oyunu")
    page.get_by_label("Oyun adı").press("Tab")
    assert page.get_by_label("Oyun ID").input_value() == "deneme-oyunu"
    page.get_by_label("TXT dosyaları").set_input_files(str(tmp / "bolum_01.txt"))
    button("Derle ve doğrula").click()
    page.locator("pre.report").get_by_text("Sahneler").wait_for()
    shot(page, "compile.png")
    button("Kaydet ve baştan test et").click()
    page.wait_for_url("**oyun=deneme-oyunu")
    button("Yeni oyun").click()
    page.locator("#talk").get_by_text("Merhaba dünya.").wait_for(timeout=15000)

    page.reload()
    button("Oyun yöneticisi").click()
    card = page.locator(".game-card", has_text="Deneme Oyunu")
    card.get_by_role("button", name="Ayarlar ve hikâye").click()
    page.get_by_label("TXT dosyaları").set_input_files(str(tmp / "bozuk.txt"))
    button("Kaydet").click()
    page.locator("pre.report").get_by_text("boss.yok").first.wait_for()
    button("← Geri").click()
    with page.expect_download() as got:
        page.locator(".game-card", has_text="Deneme Oyunu").get_by_role("button", name="Dışa aktar (tam paket)").click()
    package = tmp / "paket.json"
    got.value.save_as(package)
    assert "boss.yok" not in package.read_text(encoding="utf-8")
    page.locator(".game-card", has_text="Deneme Oyunu").get_by_role("button", name="Kaldır").click()
    page.locator(".game-card", has_text="Deneme Oyunu").wait_for(state="detached")
    page.get_by_label("Paket içe aktar (.json)").set_input_files(str(package))
    page.locator(".game-card", has_text="Deneme Oyunu").wait_for()

    # Private art, theme and title background stay with that game and travel in the full package.
    page.locator(".game-card", has_text="Deneme Oyunu").get_by_role("button", name="Ayarlar ve hikâye").click()
    page.get_by_label("Dosya seç").set_input_files("assets/ui/loading/loading_screen1.png")
    page.get_by_label("Ana menü arka planı").select_option("loading_screen1")
    page.get_by_label("Vurgu rengi özel").check()
    page.get_by_label("Vurgu rengi", exact=True).fill("#33ccff")
    shot(page, "look.png")
    button("Kaydet").click()
    with page.expect_download() as got:
        page.locator(".game-card", has_text="Deneme Oyunu").get_by_role("button", name="Dışa aktar (tam paket)").click()
    got.value.save_as(tmp / "tam.json")
    assert "data:image/png;base64," in (tmp / "tam.json").read_text(encoding="utf-8")
    page.goto(URL + "/?oyun=deneme-oyunu")
    button("Yeni oyun").wait_for()
    style = page.evaluate("document.documentElement.getAttribute('style')")
    assert "--theme-accent" in style and "--menu-image" in style, style[:200]
    assert page.locator("#menu-video").count() == 0
    shot(page, "ozel-menu.png")
    page.goto(URL)
    page.locator("#menu-video").wait_for(state="attached")
    button("Oyun yöneticisi").click()

    # A built-in game is copied to an editable TXT game.
    page.locator(".game-card", has_text="Sema Melmont").get_by_role("button", name="Çoğalt").click()
    page.locator(".game-card", has_text="(kopya)").wait_for()
    button("Ortak kütüphane").click()
    page.get_by_text("Bosslar").wait_for()

    page.goto(URL + "/?oyun=deneme-oyunu&sahne=son")
    page.wait_for_timeout(1500)
    shot(page, "scene.png")

    page.goto(URL + "/?oyun=kuzey-nobeti&sandbox")
    page.wait_for_timeout(1500)
    page.keyboard.press("F2")
    button("Hikâye editörü").click()
    button("Taslağı doğrula").click()
    page.get_by_text("Doğrulandı").wait_for()
    shot(page, "editor.png")
    # The visual editor adds a scene to a browser TXT game and writes it back as TXT.
    page.goto(URL + "/?oyun=deneme-oyunu&sandbox")
    page.wait_for_timeout(1500)
    page.keyboard.press("F2")
    button("Hikâye editörü").click()
    page.get_by_label("Yeni sahne kimliği").fill("alternatif")
    page.get_by_label("Yeni sahne kimliği").press("Tab")
    with page.expect_download() as got:
        button("TXT indir").click()
    got.value.save_as(tmp / "cikti.txt")
    assert "== alternatif" in (tmp / "cikti.txt").read_text(encoding="utf-8")
    button("Oyuna kaydet (TXT)").click()
    page.get_by_text("Kaydedildi.").wait_for()
    page.goto(URL + "/?oyun=deneme-oyunu&sahne=alternatif")
    page.wait_for_timeout(1500)
    assert not errors, errors
    browser.close()
print("manager flow ok")

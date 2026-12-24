"""Exercises the F2 story editor tabs in Chromium. Needs `npm run dev`."""
import json
from playwright.sync_api import sync_playwright

URL = "http://127.0.0.1:4173/?sandbox"

with sync_playwright() as pw:
    browser = pw.chromium.launch(args=["--no-sandbox"])
    p = browser.new_page(accept_downloads=True, viewport={"width": 1280, "height": 900})
    errors = []
    p.on("pageerror", lambda e: errors.append(str(e)))
    p.on("console", lambda m: m.type == "error" and errors.append(m.text))
    p.goto(URL)
    p.wait_for_load_state("networkidle")
    p.wait_for_timeout(1000)
    box = p.locator("dialog")

    def click(name, nth=0):
        box.get_by_role("button", name=name, exact=True).nth(nth).click()

    def tab(name):
        if not box.get_by_role("button", name="◆ " + name, exact=True).count():
            click(name)

    def open_editor():
        p.keyboard.press("F2")
        click("Hikâye editörü")

    def fill(label, value, nth=0):
        el = box.get_by_label(label, exact=True).nth(nth)
        el.fill(value)
        el.dispatch_event("change")

    def body():
        return box.inner_text()

    open_editor()
    assert "yüklü paketlerle aynı" in body(), body()[:300]

    # Scene: add a command, edit it, reorder, delete.
    tab("Sahne")
    steps = box.get_by_role("button", name="Düzenle", exact=True)
    count = steps.count()
    click("Komut ekle")
    assert steps.count() == count + 1
    area = box.locator("textarea").first
    area.fill('{"do":"pause","seconds":5}')
    click("Adımı kaydet")
    assert "pause seconds=5" in body(), body()[-1500:]
    assert "DIŞA AKTARILABİLİR TASLAK" in body()
    click("↑", count)
    click("✕", count - 1)
    assert steps.count() == count
    click("Taslağı sıfırla")
    assert "yüklü paketlerle aynı" in body()

    # Dialogue: line, choice, new node.
    tab("Diyalog")
    fill("textTr", "Editör deneme repliği")
    assert box.get_by_label("textTr", exact=True).input_value() == "Editör deneme repliği"
    before = box.get_by_role("button", name="✕", exact=True).count()
    click("Seçenek ekle")
    assert box.get_by_role("button", name="✕", exact=True).count() == before + 1
    click("✕", before)
    click("Yeni düğüm (bundan sonra)")
    fill("textTr", "Yeni satır")
    click("Taslağı doğrula")
    assert "Doğrulandı" in body(), body()[:600]

    # Quest: name, stage, adjustable value.
    tab("Görev")
    fill("name", "Editör görevi")
    n = box.get_by_role("button", name="✕", exact=True).count()
    click("Aşama ekle")
    assert box.get_by_role("button", name="✕", exact=True).count() == n + 1
    click("✕", n)
    fill("prologueGold", "250")
    click("Taslağı doğrula")
    assert "Doğrulandı" in body(), body()[-400:]

    # Cinematic: frame duration and new frame.
    tab("Sinematik")
    fill("seconds", "7")
    frames = box.get_by_label("seconds", exact=True).count()
    click("Kare ekle")
    assert box.get_by_label("seconds", exact=True).count() == frames + 1
    click("Taslağı doğrula")
    assert "Doğrulandı" in body(), body()[-400:]

    # JSON: download, re-import, reject a broken file.
    tab("JSON")
    with p.expect_download() as info:
        box.get_by_role("button", name="İndir · story.core.json").click()
    pack = json.load(open(info.value.path(), encoding="utf-8"))
    assert pack["type"] == "pack" and pack["values"]["prologueGold"] == 250, pack.get("values")

    def upload(data):
        box.get_by_label("Paket içe aktar").set_input_files(
            {"name": "p.json", "mimeType": "application/json", "buffer": json.dumps(data).encode()})
        p.wait_for_timeout(300)

    pack["values"]["prologueGold"] = 275
    upload(pack)
    assert "İçe aktarıldı · story.core" in body(), body()[-400:]
    upload({"type": "nope"})
    assert "içerik paketi değil" in body(), body()[-400:]
    upload({**pack, "scenes": {"bad": {"chapter": "x", "name": "x", "steps": [{"do": "map", "id": "yok"}]}}})
    assert "İçe aktarıldı" not in body(), body()[-400:]
    click("Taslağı doğrula")
    assert "Doğrulandı" in body()
    tab("Görev")
    assert box.get_by_label("prologueGold", exact=True).input_value() == "275"

    # Cinematic preview runs the draft.
    tab("Sinematik")
    click("Oynat (geçici)")
    assert not box.is_visible()

    # Test tools: start from a scene, both endings, dialogue, flag.
    for label in ["Bu sahneden test et", "İyi sonu test et", "Kötü sonu test et", "Diyaloğu başlat"]:
        open_editor()
        tab("Test · geçici")
        assert "GEÇİCİ OTURUM" in body()
        click(label)
        p.wait_for_timeout(500)
        assert not box.is_visible(), label
    open_editor()
    tab("Test · geçici")
    fill("Bayrak ekle", "editor.test")
    assert "✓ editor.test" in body(), body()[-400:]

    assert not errors, errors
    browser.close()
    print("Story editor OK")

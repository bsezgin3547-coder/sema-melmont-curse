"""Run with the development server on port 4173 and a fresh dist/."""
from sema_browser import check_sema
import json
import shutil
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
from playwright.sync_api import sync_playwright

class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass

def check(browser, url, dev, static=False):
    check_sema(browser, url, dev)
    p = browser.new_page(viewport={"width":1280,"height":800})
    p.set_default_timeout(3500)
    errors=[]
    p.on("pageerror", lambda e: errors.append(str(e)))
    p.on("console", lambda m: errors.append(m.text) if m.type=="error" else None)
    if static:
        p.add_init_script("""Object.defineProperty(navigator, 'getGamepads', {
          value() { throw new DOMException('Denied', 'SecurityError') }
        })""")
    p.goto(url)
    base = url.split("?")[0].rstrip("/")
    for entry in p.request.get(base + "/manifest.json").json():
        response = p.request.get(base + "/" + entry["path"])
        assert response.ok and response.body(), entry["path"]
    p.wait_for_selector("#pause")
    key=p.keyboard.press
    def click(name):
        p.get_by_role("button",name=name,exact=True).click()
    def close():
        click("Kapat ×")
    def wait_for_gameplay():
        # Save restores and region changes block gameplay input while the image is shown.
        p.locator("#loading").wait_for(state="hidden")
    key("Tab")
    click("Kenshi · Çifte zıplama · 20")
    click("Çevir · 30")
    close()
    key("Escape")
    click("Kaydet")
    state=json.loads(p.evaluate("localStorage.ghost"))
    assert state["rpg"]["perks"]==["air"] and state["rpg"]["wheel"]["xp"]==1
    click("Yükle")
    wait_for_gameplay()
    key("Escape")
    click("Kaydet")
    p.evaluate("localStorage.ghost='{'")
    click("Yükle")
    assert "bozuk" in p.locator("dialog").inner_text()
    click("Yedekten yükle")
    wait_for_gameplay()
    p.keyboard.down("d")
    p.wait_for_timeout(650)
    p.keyboard.up("d")
    key("e")
    click("Elbette.")
    click("Görevi kabul et")
    key("e")
    p.wait_for_timeout(150)
    key("m")
    p.wait_for_selector("dialog[open]")
    assert "Savaş alanına git" in p.locator("dialog").inner_text()
    close()
    key("F2")
    if dev:
        p.locator("select").first.select_option("sprite")
        close()
        p.wait_for_timeout(120)
        key("F2")
        p.locator("select").first.select_option("rig")
        p.locator("select").nth(1).select_option("field")
        click("Git")
        p.locator("#loading").wait_for(state="visible")
        wait_for_gameplay()
        p.mouse.click(480,320)
        for k in ["r","q","f","Space","Space","Shift"]:
            key(k)
        p.wait_for_timeout(350)
        key("F2")
        p.get_by_role("button", name="Düşman spawn", exact=True).wait_for()
        click("ElevenLabs · Mock")
        click("Eksikleri üret")
        audio = p.wait_for_selector("audio")
        assert audio.get_attribute("src")
        p.wait_for_function("document.querySelector('audio').readyState >= 1")
        click("Eksikleri üret")
        p.get_by_text("Önbellek", exact=True).first.wait_for()
        close()
        key("F2")
        click("İçerik editörü")
        group=p.locator("dialog select").first
        for section in ["types","nodes","quests","clips"]:
            group.select_option(section)
        p.locator("dialog select").nth(1).select_option("attack")
        click("cut → imleç")
        assert json.loads(p.locator("textarea").input_value())["attack"]["events"][0]["time"]==0
        group.select_option("maps")
        area=p.locator("textarea")
        original=area.input_value()
        area.fill("{")
        click("Taslağı doğrula")
        assert p.locator("pre").inner_text()
        data=json.loads(original)
        data["village"]["name"]="Test Köyü"
        area.fill(json.dumps(data))
        with p.expect_download() as dl:
            click("JSON indir")
        path=dl.value.path()
        assert json.loads(path.read_text())["maps"]==data
        click("Taslağı sıfırla")
        p.locator('input[type=file]').set_input_files({"name":"project.json","mimeType":"application/json","buffer":path.read_bytes()})
        p.wait_for_function("document.querySelector('textarea').value.includes('Test Köyü')")
        click("Uygula ve baştan başlat")
        key("m")
        p.wait_for_selector("dialog[open]")
        assert "Test Köyü" in p.locator("dialog").inner_text()
        close()
        key("Escape")
        click("Kaydet")
        assert "korunuyor" in p.locator("dialog").inner_text()
        close()
        p.route("**/game/project.json", lambda route: route.fulfill(body="{",content_type="application/json"))
        p.reload()
        p.get_by_text("Proje yüklenemedi",exact=False).wait_for()
        p.unroute("**/game/project.json")
        # No media at all. Content packs stay: project maps use their enemy types.
        p.route("**/manifest.json", lambda route: route.fulfill(
            json=[a for a in route.fetch().json() if a["path"].startswith("game/packs/")]))
        p.reload()
        p.wait_for_selector("#pause")
        key("F2")
        p.locator("select").first.select_option("rig")
        close()
    else:
        assert not p.locator("dialog").is_visible()
    p.wait_for_timeout(200)
    assert not errors,errors
    print(url,"OK, no console/page errors")
    p.close()

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=shutil.which("chromium"))
    check(browser,"http://127.0.0.1:4173/?sandbox",True)
    for directory, dev in [("dist", False), ("dist-dev", True)]:
        handler = partial(Quiet, directory=directory)
        with ThreadingHTTPServer(("127.0.0.1",0),handler) as server:
            Thread(target=server.serve_forever,daemon=True).start()
            try:
                check(browser,"http://127.0.0.1:"+str(server.server_port)+"/?sandbox",dev,static=True)
            finally:
                server.shutdown()

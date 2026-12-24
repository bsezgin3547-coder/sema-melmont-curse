"""Run against the local development server."""
from shutil import which
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which("chromium"))
    for dpr in (1, 2):
        page = browser.new_page(device_scale_factor=dpr)
        page.add_init_script("""{
          const proto = CanvasRenderingContext2D.prototype;
          const draw = proto.drawImage, fill = proto.fillRect;
          proto.drawImage = function(img, ...args) {
            if (img.src?.endsWith('sema_idle.webp')) {
              const m = this.getTransform();
              window.heightRatio = args[7] * m.d / this.canvas.height;
              window.uniform = Math.abs(m.a) === m.d;
            }
            return draw.call(this,img,...args);
          };
          proto.fillRect = function(...args) {
            if(this.fillStyle === '#ffdf98') window.attackSeen = true;
            return fill.apply(this,args);
          };
        }""")
        page.goto("http://127.0.0.1:4173/?sandbox")
        for width,height in [(1920,1080),(390,844),(1600,700)]:
            page.set_viewport_size(dict(width=width,height=height))
            page.wait_for_function("""() => {
              const c=document.querySelector('canvas');
              return c.width===innerWidth*devicePixelRatio && c.height===innerHeight*devicePixelRatio
                && c.clientWidth===innerWidth && c.clientHeight===innerHeight
                && document.documentElement.scrollWidth===innerWidth && document.documentElement.scrollHeight===innerHeight
                && window.uniform && heightRatio>.22 && heightRatio<.25;
            }""")
        page.mouse.click(800,350)
        page.wait_for_function("window.attackSeen")
        page.locator("#pause").click()
        page.get_by_text("Yardım",exact=True).click()
        page.wait_for_selector("#guide b")
        page.keyboard.press("Escape")
        page.keyboard.press("F4")
        page.wait_for_function("!!document.fullscreenElement")
        page.locator("#pause").click()
        page.get_by_text("Tam ekran · F4",exact=True).click()
        page.wait_for_function("!document.fullscreenElement")
        page.keyboard.press("Escape")
        page.keyboard.press("F2")
        page.get_by_label("Zoom",exact=True).fill("2.5")
        page.get_by_label("Zoom",exact=True).press("Tab")
        page.wait_for_function("heightRatio > .27 && heightRatio < .29")
        page.close()
        print("Viewport, mouse, fullscreen, help and zoom OK at DPR",dpr)

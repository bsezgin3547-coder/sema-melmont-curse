"""Inspect actual Canvas draws while the sandbox responds to keyboard input."""
from itertools import groupby


def check_sema(browser, url, dev):
    page = browser.new_page()
    page.add_init_script(r"""(() => {
      window.semaDraws = [];
      // Drive the actual game callback at 60 Hz during timing assertions.
      let manual = false, pending, now;
      const raf = window.requestAnimationFrame.bind(window);
      window.requestAnimationFrame = callback => raf(time => {
        if (manual) pending = callback;
        else { now = time; callback(time); }
      });
      window.beginFrames = () => { manual = true; };
      window.hasFrame = () => Boolean(pending);
      window.frames = count => {
        window.requestAnimationFrame = callback => { pending = callback; };
        for (let i = 0; i < count; i++) pending(now += 1000 / 60);
      };
      const original = CanvasRenderingContext2D.prototype.drawImage;
      CanvasRenderingContext2D.prototype.drawImage = function(image, ...args) {
        const sprite = image.src?.match(/sema_(idle|run)\.webp$/);
        if (sprite && this.canvas === document.querySelector('canvas')) {
          const [x, y, w, h, dx, dy, dw, dh] = args;
          window.semaDraws.push({sprite:sprite[1], x, w, pivotX:-dx/(dw/w), mirror:this.getTransform().a,
                                 scale:dw/w, foot:-dy/(dh/h)});
        }
        return original.call(this, image, ...args);
      };
    })()""")
    page.goto(url)
    page.wait_for_function("window.semaDraws.at(-1)?.sprite === 'idle'")
    # Independently measure the decoded source. Every nontransparent column
    # must belong to exactly one frame, including loose hair and sword pixels.
    spans = page.evaluate("""async () => {
      const atlas = new Image();
      atlas.src = "/assets/characters/sema/sema_run.webp";
      await atlas.decode();
      const canvas = document.createElement("canvas");
      canvas.width = atlas.width;
      canvas.height = atlas.height;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(atlas, 0, 0);
      const {data} = ctx.getImageData(0, 0, atlas.width, atlas.height);
      const spans = [];
      let span;
      for (let x = 0; x < atlas.width; x++) {
        let bottom = 0;
        for (let y = 0; y < atlas.height; y++)
          if (data[(y * atlas.width + x) * 4 + 3]) bottom = y + 1;
        if (bottom) {
          if (!span) { span = [x, 0, 0]; spans.push(span); }
          span[1]++;
          span[2] = Math.max(span[2], bottom);
        } else span = undefined;
      }
      return spans;
    }""")
    assert [s[2] for s in spans] == [395, 395, 395, 377, 395, 395, 395, 396]
    # Atlas-local front-of-face positions (alpha > 127, rows 45–64).
    # A constant offset to this landmark avoids drift as hair/legs change width.
    face_x = dict(zip([s[0] for s in spans], [240, 213, 228, 244, 243, 221, 223, 219]))
    page.evaluate("window.beginFrames()")
    page.wait_for_function("window.hasFrame()", polling=20)
    page.evaluate("window.frames(6)")
    if dev:
        page.keyboard.press("F2")
        fps = page.get_by_role("spinbutton", name="Koşu FPS")
        assert fps.input_value() == "16"
        for entered, expected in [("11", "12"), ("25", "24"), ("16", "16")]:
            fps.fill(entered)
            fps.press("Tab")
            assert fps.input_value() == expected
        page.get_by_text("Kapat ×", exact=True).click()
    frames = [4, 303, 558, 814, 1088, 1380, 1650, 1925]
    cases = [("d", 1, 16), ("a", -1, 16)]
    if dev:
        cases.extend([("d", 1, 12), ("a", -1, 24)])
    for key, sign, rate in cases:
        if rate != 16:
            page.keyboard.press("F2")
            fps.fill(str(rate))
            fps.press("Tab")
            page.get_by_text("Kapat ×", exact=True).click()
        page.evaluate("window.semaDraws.length = 0")
        page.keyboard.down(key)
        page.evaluate("window.frames(60)")
        page.keyboard.up(key)
        page.evaluate("window.frames(5)")
        draws = page.evaluate("window.semaDraws")
        run = [d for d in draws if d["sprite"] == "run"]
        cycle = [x for x, _ in groupby(d["x"] for d in run)]
        assert rate <= len(cycle) <= rate + 1, cycle
        assert cycle == [frames[i % 8] for i in range(len(cycle))]
        assert {(d["x"], d["w"]) for d in run} == {(x, w) for x, w, _ in spans}
        assert all(abs(face_x[d["x"]] - d["pivotX"] - 90) < 1e-6 for d in run)
        assert all(d["mirror"] * sign > 0 for d in run)
        assert all(abs(d["scale"] - .145) < 1e-8 and abs(d["foot"] - 395) < 1e-6 for d in run)
        assert draws[-1]["sprite"] == "idle" and draws[-1]["mirror"] * sign > 0
    page.close()

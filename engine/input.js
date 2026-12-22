export const actions =
  "left right jump dash sword whip pray mask shoot use menu map pause".split(
    " ",
  );
export const profiles = [
  "KeyA KeyD Space ShiftLeft Mouse0 Mouse2 KeyQ KeyR KeyF KeyE Tab KeyM Escape",
  "KeyA KeyD KeyW ShiftLeft KeyF KeyG KeyQ KeyR KeyC KeyE Tab KeyZ Escape",
  "B14 B15 B0 B1 B2 B3 B4 B5 B7 B12 B8 B13 B9",
].map((s) => Object.fromEntries(actions.map((a, i) => [a, s.split(" ")[i]])));
export class Input {
  bindings = structuredClone(profiles);
  profile = 0;
  keyboard = 0;
  switchTo(profile) {
    if (profile === this.profile) return;
    if (profile !== 2) this.keyboard = profile;
    this.clear();
    this.profile = profile;
    this.changed?.();
  }
  held = new Set();
  pressed = new Set();
  released = new Set();
  zone = 0.2;
  axis = 0;
  key(code, on) {
    if (on && this.blocked?.has(code)) return;
    if (!on) this.blocked?.delete(code);
    if (on && !this.held.has(code)) this.pressed.add(code);
    if (!on && this.held.delete(code)) this.released.add(code);
    if (on) this.held.add(code);
  }
  clear() {
    this.held.clear();
    this.end();
    this.axis = 0;
  }
  end() {
    this.pressed.clear();
    this.released.clear();
  }
  has(a, set = this.held) {
    return set.has(this.bindings[this.profile][a]);
  }
  tap(a) {
    return this.has(a, this.pressed);
  }
  poll(pad) {
    if (!pad && this.connected && this.profile === 2)
      this.switchTo(this.keyboard);
    this.connected = !!pad;
    if (
      pad &&
      (pad.buttons.some((b) => b?.pressed) || Math.abs(pad.axes[0]) > this.zone)
    )
      this.switchTo(2);
    for (let i = 0; i < 18; i++) this.key("B" + i, !!pad?.buttons[i]?.pressed);
    let v = pad?.axes[0] || 0;
    this.axis =
      (Math.sign(v) * Math.max(0, Math.abs(v) - this.zone)) / (1 - this.zone);
  }
  get dir() {
    return (
      Number(this.has("right")) - Number(this.has("left")) ||
      (this.profile === 2 ? this.axis : 0)
    );
  }
  attach(canvas) {
    window.addEventListener("blur", () => this.clear());
    for (let on of [true, false]) {
      window.addEventListener(on ? "keydown" : "keyup", (e) => {
        if (document.querySelector("dialog[open]")) return;
        if (
          on &&
          this.profile === 2 &&
          Object.values(this.bindings[this.keyboard]).includes(e.code)
        )
          this.switchTo(this.keyboard);
        if (Object.values(this.bindings[this.profile]).includes(e.code))
          e.preventDefault();
        this.key(e.code, on);
      });
      (on ? canvas : window).addEventListener(
        on ? "mousedown" : "mouseup",
        (e) => this.key("Mouse" + e.button, on),
      );
    }
    canvas.oncontextmenu = (e) => e.preventDefault();
  }
}

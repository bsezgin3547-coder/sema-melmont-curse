const names = { Mouse0: "Sol tık", Mouse2: "Sağ tık", ShiftLeft: "Shift", Escape: "Esc" };
const pad = "A B X Y LB RB LT RT Select Start L3 R3 ↑ ↓ ← →".split(" ");
// Display name of a binding code: keyboard, mouse or standard gamepad button.
export const keyName = (code = "") =>
  names[code] ?? (/^B\d+$/.test(code) ? pad[+code.slice(1)] ?? code : code.replace("Key", ""));

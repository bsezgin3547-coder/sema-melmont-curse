export function el(parent, tag, text, fn) {
  let a = document.createElement(tag);
  a.textContent = text || "";
  parent.append(a);
  if (fn) a.onclick = fn;
  return a;
}
export function select(parent, items, initial, fn) {
  let input = el(parent, "select");
  for (let v of items) el(input, "option", v).value = v;
  input.value = initial;
  input.onchange = () => fn(input.value);
  return input;
}
export function field(parent, name, value, fn) {
  let label = el(parent, "label", name + " "),
    input = el(label, "input");
  input.type = typeof value === "number" ? "number" : "text";
  input.value = value;
  input.onchange = () =>
    fn(input.type === "number" ? input.valueAsNumber : input.value);
  return input;
}

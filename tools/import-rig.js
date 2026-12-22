import { validate } from "../engine/validate.js";
// Adapters receive the original file and return a candidate, never mutate the live project.
export function importRig(data, source, adapters) {
  let adapter = adapters.find((a) => a.recognizes(source));
  if (!adapter) throw Error("Tanınmayan rig biçimi");
  return validate({ ...data, rig: adapter.convert(source) });
}

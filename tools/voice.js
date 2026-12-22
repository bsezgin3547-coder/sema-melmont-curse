import { createHash } from "node:crypto";
export function voiceService(provider) {
  const cache = new Map();
  return async (rows) => {
    let out = [];
    for (let {
      voiceId,
      textJa,
      model,
      settings = {},
      force,
      generate,
    } of rows) {
      if (!generate || !voiceId || !textJa) {
        out.push({ skipped: true });
        continue;
      }
      let input = {
        voiceId,
        textJa,
        model,
        settings: Object.fromEntries(Object.entries(settings).sort()),
      };
      let key = createHash("sha256")
        .update(JSON.stringify(input))
        .digest("hex");
      let cached = !force && cache.has(key);
      if (!cached) cache.set(key, await provider(input));
      out.push({ key, cached, audio: cache.get(key) });
    }
    return out;
  };
}
// Offline preview tone. No network or credentials.
export async function mockVoice() {
  let b = Buffer.alloc(4044);
  b.write("RIFF");
  b.writeUInt32LE(b.length - 8, 4);
  b.write("WAVEfmt ", 8);
  b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20);
  b.writeUInt16LE(1, 22);
  b.writeUInt32LE(8000, 24);
  b.writeUInt32LE(8000, 28);
  b.writeUInt16LE(1, 32);
  b.writeUInt16LE(8, 34);
  b.write("data", 36);
  b.writeUInt32LE(4000, 40);
  for (let i = 0; i < 4000; i++) b[44 + i] = 128 + 32 * Math.sin(i * 0.3);
  return "data:audio/wav;base64," + b.toString("base64");
}
// The caller supplies the transport. The sandbox never installs a live transport.
export function elevenLabs(transport, readKey) {
  return async ({ voiceId, textJa, model, settings }) => {
    let key = readKey();
    if (!key) throw Error("Sunucuda ses anahtarı yok");
    let response = await transport(
      "https://api.elevenlabs.io/v1/text-to-speech/" +
        encodeURIComponent(voiceId),
      {
        method: "POST",
        headers: {
          "xi-api-key": key,
          "Content-Type": "application/json",
          Accept: "audio/mpeg",
        },
        body: JSON.stringify({
          text: textJa,
          model_id: model,
          voice_settings: settings,
          language_code: "ja",
        }),
      },
    );
    if (!response.ok) throw Error("Ses üretilemedi");
    return (
      "data:audio/mpeg;base64," +
      Buffer.from(await response.arrayBuffer()).toString("base64")
    );
  };
}

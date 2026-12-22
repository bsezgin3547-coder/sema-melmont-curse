// Installed as editor/voice.js in the static development build.
const previews = new Set();

export function previewVoices(rows) {
  return rows.map(({ generate, voiceId, textJa, model, settings = {}, force }) => {
    if (!generate || !voiceId || !textJa) return { skipped: true };
    const key = JSON.stringify([voiceId, textJa, model, Object.entries(settings).sort()]);
    const cached = !force && previews.has(key);
    previews.add(key);
    return { cached, audio: new URL("./mock.wav", import.meta.url).href };
  });
}

// Title screen background video, played forward and backward in turn.
// Browsers have no dependable negative playbackRate, so the way back is done by
// seeking. The sound is a second element that simply loops forward.
import { assetUrl } from "../engine/url.js";

// Each game names its own video ("menu.video" in game.json); without one the menu stays still.
export function menuVideo(app, list, id) {
  const path = list.find((a) => a.type === "video" && a.id === id)?.path;
  let source, video, audio, back, position;

  // Downloaded whole so that seeking never depends on the host's range support.
  const fetchSource = () =>
    (source ??= fetch(assetUrl(path)).then(async (r) => {
      if (!r.ok) throw Error(r.status);
      return URL.createObjectURL(await r.blob());
    }));
  const volume = () => app.mixer.levels.main * app.mixer.levels.ambient;
  const quiet = () => {}; // refused autoplay is retried on the next input
  const resume = () => {
    if (!video || video.hidden) return;
    if (!back && video.paused) video.play().catch(quiet);
    if (audio.paused) audio.play().catch(quiet);
  };
  for (const type of ["pointerdown", "keydown"]) window.addEventListener(type, resume, true);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) audio?.pause();
    else resume();
  });

  function start() {
    const own = (video = document.createElement("video"));
    own.id = "menu-video";
    own.muted = own.playsInline = true;
    own.preload = "auto";
    own.hidden = true; // the usual menu background stays until a frame is ready
    own.setAttribute("aria-hidden", "true");
    audio = new Audio();
    audio.loop = true;
    back = false;
    own.onloadeddata = () => {
      if (video !== own || !own.hidden) return;
      own.hidden = false;
      resume();
    };
    own.onerror = () => (own.hidden = true);
    document.querySelector("main").append(own);
    const sound = audio;
    fetchSource().then(
      (url) => {
        if (video !== own) return; // the menu was left meanwhile
        own.src = sound.src = url;
      },
      (e) => console.warn("Menü videosu yüklenemedi", e.message),
    );
  }
  function stop() {
    for (const media of [video, audio]) {
      media.pause();
      media.removeAttribute("src");
      media.load();
    }
    video.remove();
    video = audio = null;
  }

  return {
    update(dt) {
      if (!path) return;
      if (!app.inMenu) {
        if (video) stop();
        return;
      }
      if (!video) start();
      if (video.hidden) return;
      audio.volume = Math.max(0, Math.min(1, volume()));
      if (!back) {
        if (video.ended) {
          back = true;
          position = video.duration;
        }
        return;
      }
      position -= Math.min(dt, 0.1);
      if (position <= 0) {
        back = false;
        video.currentTime = 0;
        video.play().catch(quiet);
      } else if (!video.seeking) video.currentTime = position;
    },
  };
}

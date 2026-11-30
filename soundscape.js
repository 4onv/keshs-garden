import { fieldStops } from "./stops.js";

const crossfadeSeconds = 1.45;
const travelDwellMs = 260;
const controls = {
  off: ["Music off", "Play relaxing music"],
  loading: ["Loading…", "Cancel music"],
  playing: ["Music on", "Mute music"],
  unavailable: ["Music unavailable", "Retry music"],
};

function recordingFor(place, index, night) {
  if (place === "stars") return "stars";
  if (place === "isles" || place === "island")
    return (fieldStops[index] || fieldStops[0]).id;
  return night ? "gate-night" : "gate-day";
}

// Remember the envelope so another transition can start at the current gain,
// including on browsers without AudioParam.cancelAndHoldAtTime.
function fade(voice, target, seconds) {
  const now = voice.source.context.currentTime;
  const previous = voice.ramp;
  const progress = previous
    ? Math.min(1, (now - previous.start) / previous.duration)
    : 0;
  const level = previous
    ? previous.from + (previous.to - previous.from) * progress
    : 0;
  const param = voice.gain.gain;
  param.cancelScheduledValues(now);
  param.setValueAtTime(level, now);
  param.linearRampToValueAtTime(target, now + seconds);
  voice.ramp = { from: level, to: target, start: now, duration: seconds };
  if (target === 0) voice.source.stop(now + seconds + 0.01);
}

function play(session, id, buffer) {
  const { ctx, voices } = session;
  const source = ctx.createBufferSource();
  const gain = ctx.createGain();
  gain.gain.value = 0;
  source.buffer = buffer;
  source.loop = true;
  source.connect(gain).connect(session.master);
  const voice = { id, source, gain };
  source.onended = () => {
    source.disconnect();
    gain.disconnect();
    voices.delete(voice);
  };
  source.start();
  fade(voice, 1, session.active ? crossfadeSeconds : 0.45);
  for (const old of voices)
    fade(old, 0, old === session.active ? crossfadeSeconds : 0.12);
  voices.add(voice);
  session.active = voice;
}

export function mountSound(button, pauseInBackground = () => false) {
  const label = button.querySelector("#sound-label");
  const symbol = button.querySelector("use");
  let selected = "gate-day";
  let session = null;
  let foregroundActive = false;

  function showState(state) {
    const [text, action] = controls[state];
    const enabled = state === "loading" || state === "playing";
    label.textContent = text;
    button.setAttribute("aria-label", action);
    button.setAttribute("aria-pressed", String(enabled));
    button.setAttribute("aria-busy", String(state === "loading"));
    symbol.setAttribute(
      "href",
      "./assets/journey-icons.svg#" + (enabled ? "volume" : "mute"),
    );
  }

  function stop(unavailable = false) {
    const old = session;
    session = null;
    if (old) {
      clearTimeout(old.timer);
      old.request?.abort();
      old.cache.clear();
      for (const voice of old.voices) fade(voice, 0, 0.14);
      setTimeout(() => old.ctx.close().catch(() => {}), 170);
    }
    showState(unavailable ? "unavailable" : "off");
  }

  async function load(current, id, retry) {
    current.timer = null;
    const request = new AbortController();
    current.request = request;
    try {
      let buffer = current.cache.get(id);
      if (!buffer) {
        const response = await fetch(
          new URL("./music/" + id + ".mp3", import.meta.url),
          {
            signal: request.signal,
          },
        );
        if (!response.ok) throw new Error("Recording unavailable");
        const bytes = await response.arrayBuffer();
        if (request.signal.aborted) return;
        buffer = await current.ctx.decodeAudioData(bytes);
      }
      // Browsers cannot cancel decoding. Discard the result after travel or mute.
      if (request.signal.aborted) return;
      play(current, id, buffer);
      current.cache.delete(id);
      current.cache.set(id, buffer);
      // Keep one recent island around for the return trip.
      if (current.cache.size > 2)
        current.cache.delete(current.cache.keys().next().value);
      showState("playing");
    } catch {
      if (request.signal.aborted) return;
      if (retry) {
        current.timer = setTimeout(() => load(current, id, false), 900);
      } else if (!current.active) {
        stop(true);
      }
    } finally {
      if (current.request === request) current.request = null;
    }
  }

  function select(current, delay = travelDwellMs) {
    clearTimeout(current.timer);
    current.timer = null;
    current.request?.abort();
    current.request = null;
    if (current.active?.id === selected) return;
    const id = selected;
    if (delay) {
      // A quick sweep past several islands should resolve into one change of music.
      current.timer = setTimeout(() => load(current, id, true), delay);
    } else {
      void load(current, id, true);
    }
  }

  button.addEventListener("click", () => {
    if (session) {
      stop();
      return;
    }
    try {
      const Audio = window.AudioContext || window.webkitAudioContext;
      const ctx = new Audio();
      const master = ctx.createGain();
      master.gain.value = foregroundActive ? .22 : 1;
      master.connect(ctx.destination);
      const current = { ctx, master, voices: new Set(), cache: new Map() };
      session = current;
      showState("loading");
      // Resume inside the original gesture, before awaiting a recording.
      ctx.resume().catch(() => {
        if (session === current) stop(true);
      });
      select(current, 0);
    } catch {
      stop(true);
    }
  });

  // A returning visitor's next gesture can resume a device-interrupted context.
  function resume() {
    if (!document.hidden && session && session.ctx.state !== "running")
      session.ctx.resume().catch(() => {});
  }
  window.addEventListener("pageshow", resume);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) resume();
    else if (pauseInBackground()) session?.ctx.suspend().catch(() => {});
  });
  document.addEventListener("pointerdown", resume, { passive: true });
  document.addEventListener("keydown", resume);
  showState("off");

  return {
    setForegroundActive(active) {
      if (foregroundActive === active) return;
      foregroundActive = active;
      if (session) {
        const { ctx, master } = session;
        master.gain.setTargetAtTime(active ? .22 : 1, ctx.currentTime, active ? .08 : .22);
      }
    },
    setPlace(place, index = 0, night = false) {
      const next = recordingFor(place, index, night);
      if (next === selected) return;
      selected = next;
      if (session) select(session);
    },
    arrive() {
      if (
        session &&
        !session.timer &&
        !session.request &&
        session.active?.id !== selected
      )
        select(session);
    },
  };
}

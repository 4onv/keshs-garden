import { mountTypeSession } from "./typebench-session.js";

const samples = [
  { name: "Speckled cream", x: 19, y: 54, color: "#ddc7a6", note: 587.33,
    detail: "Turned on its side, the cream key reveals its cross-shaped socket. That little opening fits over the switch stem." },
  { name: "Ink blue", x: 50, y: 47, color: "#818da5", note: 440,
    detail: "Blue pools along the edges of F. The raised mark on top helps the left index finger find its place by touch." },
  { name: "Celadon", x: 77, y: 49, color: "#9da88a", note: 349.23,
    detail: "Across the home row, J guides the right index finger. The green glaze thins at the corners, letting the warm clay show through." },
];
const cuts = [
  [0, "Catch the typo", "00:00"],
  [3.667, "Replay the test", "00:04"],
  [9.333, "Practice the missed key", "00:09"],
  [13.667, "Open TypeLabz", "00:14"],
];

// Three short, tuned strikes for the virtual glaze samples.
function glazeNotes() {
  let audio, disposed = false;
  return {
    async strike(frequency) {
      try {
        const Context = window.AudioContext || window.webkitAudioContext;
        audio ??= new Context();
        if (audio.state !== "running") await audio.resume();
        if (disposed || audio.state !== "running") return;
        const now = audio.currentTime;
        for (const [ratio, level, decay] of [[1, .11, .52], [2.72, .027, .22], [4.1, .012, .09]]) {
          const tone = audio.createOscillator();
          const gain = audio.createGain();
          tone.frequency.value = frequency * ratio;
          gain.gain.setValueAtTime(.0001, now);
          gain.gain.exponentialRampToValueAtTime(level, now + .006);
          gain.gain.exponentialRampToValueAtTime(.0001, now + decay);
          tone.connect(gain).connect(audio.destination);
          tone.onended = () => { tone.disconnect(); gain.disconnect(); };
          tone.start(now);
          tone.stop(now + decay + .02);
        }
      } catch { /* Sample notes stay readable when audio is unavailable. */ }
    },
    dispose() {
      disposed = true;
      if (audio && audio.state !== "closed") audio.close().catch(() => {});
    },
  };
}

function mountWorkbench(panel, enterTyping, showShelf) {
  const tones = glazeNotes();
  panel.innerHTML = `
    <div class="ts-workspace">
      <figure class="ts-photo">
        <img class="ts-scene-image" src="./art/typelabz-workbench.webp" width="1536" height="1024" alt="A walnut keyboard with hand-glazed keys sits by the open workshop window above the clouds.">
        <div class="ts-pins" hidden></div>
        <button class="ts-flip" type="button">Inspect the keycaps</button>
      </figure>
      <section class="ts-journal">
        <div class="ts-work-intro">
          <h3>The keymaker’s bench</h3>
          <p>I built TypeLabz to answer a question I kept coming back to. Why does one side of the keyboard feel faster than the other?</p>
          <p>Try a line at the bench. The gap between two letters can tell you more than a words-per-minute score.</p>
          <button type="button" class="ts-primary">Try a line</button>
        </div>
        <div class="ts-samples" hidden>
          <h3>The glaze shelf</h3>
          <p>Tap a sample to hear its note and look closer.</p>
          <div class="ts-swatches" role="group" aria-label="Keycap samples"></div>
          <div class="ts-sample-note" aria-live="polite" aria-atomic="true"><h4></h4><p></p></div>
        </div>
      </section>
    </div>`;
  const image = panel.querySelector(".ts-scene-image");
  const pins = panel.querySelector(".ts-pins");
  const flip = panel.querySelector(".ts-flip");
  const intro = panel.querySelector(".ts-work-intro");
  const shelf = panel.querySelector(".ts-samples");
  const swatches = panel.querySelector(".ts-swatches");
  const note = panel.querySelector(".ts-sample-note");
  let shelfOpen = false;
  let selected = 0;
  function choose(index, sound) {
    selected = index;
    const sample = samples[index];
    note.querySelector("h4").textContent = sample.name;
    note.querySelector("p").textContent = sample.detail;
    for (const group of [swatches, pins]) {
      [...group.children].forEach((button, i) => button.setAttribute("aria-pressed", String(index === i)));
    }
    if (sound) void tones.strike(sample.note);
  }
  for (const [i, sample] of samples.entries()) {
    const pin = document.createElement("button");
    pin.type = "button";
    pin.className = "ts-pin";
    pin.setAttribute("aria-label", "Inspect " + sample.name);
    pin.style.left = sample.x + "%";
    pin.style.top = sample.y + "%";
    pin.addEventListener("click", () => choose(i, true));
    pins.append(pin);
    const swatch = document.createElement("button");
    swatch.type = "button";
    swatch.className = "ts-swatch";
    swatch.style.setProperty("--glaze", sample.color);
    swatch.textContent = sample.name;
    swatch.addEventListener("click", () => choose(i, true));
    swatches.append(swatch);
  }
  function setShelf(open) {
    shelfOpen = open;
    pins.hidden = shelf.hidden = !shelfOpen;
    intro.hidden = shelfOpen;
    flip.textContent = shelfOpen ? "Back to the workbench" : "Inspect the keycaps";
    image.src = shelfOpen ? "./art/typelabz-kiln.webp" : "./art/typelabz-workbench.webp";
    image.alt = shelfOpen
      ? "Three ceramic keycaps on slate. The cream key is turned over beside the ink blue F and celadon J."
      : "A walnut keyboard with hand-glazed keys sits by the open workshop window above the clouds.";
    choose(selected, false);
  }
  flip.addEventListener("click", () => setShelf(!shelfOpen));
  if (showShelf) setShelf(true);
  panel.querySelector(".ts-primary").addEventListener("click", enterTyping);
  return tones.dispose;
}

function mountFilm(panel, setForegroundActive) {
  panel.innerHTML = `
    <div class="ts-screenroom">
      <div class="ts-filmstage">
        <video controls playsinline preload="metadata" poster="./studio-film/poster.webp" aria-label="Find your slow keys, a TypeLabz short film">
          <source src="./studio-film/find-your-slow-keys.mp4" type="video/mp4">
          <source src="./studio-film/find-your-slow-keys.webm" type="video/webm">
          <track src="./studio-film/english.vtt" kind="captions" srclang="en" label="English">
          <a href="./studio-film/find-your-slow-keys.mp4">Download the short film</a>
        </video>
      </div>
      <section class="ts-journal ts-film-notes">
        <span class="ts-film-length">Short film · 17 seconds</span>
        <h3>Find your slow keys</h3>
        <p>One wrong letter in “pause” makes a good test case. Follow it from the original keystroke to a fresh practice run.</p>
        <div class="ts-cuts" role="group" aria-label="Film chapters"></div>
        <p class="ts-film-status" role="status"></p>
      </section>
    </div>`;
  const video = panel.querySelector("video");
  const list = panel.querySelector(".ts-cuts");
  for (const [time, label, displayTime] of cuts) {
    const button = document.createElement("button");
    button.type = "button";
    const stamp = document.createElement("span");
    stamp.textContent = displayTime;
    button.append(stamp, document.createTextNode(label));
    button.addEventListener("click", () => {
      video.currentTime = time;
      video.play().catch(() => {
        if (!panel.hidden && !video.paused) return;
        if (panel.isConnected && !panel.hidden)
          panel.querySelector(".ts-film-status").textContent = "Press play on the film to continue.";
      });
    });
    list.append(button);
  }
  const mark = () => {
    const active = cuts.findLastIndex(([time]) => video.currentTime + .03 >= time);
    [...list.children].forEach((button, i) => button.setAttribute("aria-current", i === active ? "true" : "false"));
  };
  video.addEventListener("timeupdate", mark);
  video.addEventListener("seeked", mark);
  mark();
  const mix = () => setForegroundActive(!video.paused && !video.ended && !video.muted && video.volume > 0);
  for (const event of ["playing", "volumechange", "pause", "ended"]) video.addEventListener(event, mix);
  video.addEventListener("playing", () => { panel.querySelector(".ts-film-status").textContent = ""; });
  const pause = () => { video.pause(); setForegroundActive(false); };
  const onHidden = () => { if (document.hidden) pause(); };
  document.addEventListener("visibilitychange", onHidden);
  panel.addEventListener("studioleave", pause);
  return () => {
    pause();
    for (const event of ["playing", "volumechange", "pause", "ended"]) video.removeEventListener(event, mix);
    document.removeEventListener("visibilitychange", onHidden);
    panel.removeEventListener("studioleave", pause);
  };
}

export function mountTypeStudio(host, firstChapter, setForegroundActive) {
  host.innerHTML = `
    <div class="ts-studio">
      <header class="ts-head">
        <div class="ts-masthead">
          <img src="./typelabz/keytrace.svg" width="38" height="38" alt="">
          <h2 id="type-studio-title">TypeLabz</h2>
          <span>Kiln House</span>
        </div>
        <div class="ts-tabs" role="tablist" aria-label="Studio rooms"></div>
      </header>
      <div class="ts-rooms"></div>
    </div>`;
  const tabs = host.querySelector(".ts-tabs");
  const rooms = host.querySelector(".ts-rooms");
  const chapters = new Map();
  let current;
  function open(id, focusTab = false) {
    const chapter = chapters.get(id);
    if (!chapter) return;
    if (current !== id) {
      chapters.get(current)?.panel.dispatchEvent(new Event("studioleave"));
      for (const [key, { tab, panel }] of chapters) {
        tab.setAttribute("aria-selected", String(key === id));
        tab.tabIndex = key === id ? 0 : -1;
        panel.hidden = key !== id;
      }
      current = id;
      if (!chapter.dispose) {
        if (id === "typing") chapter.dispose = mountTypeSession(chapter.panel);
        else if (id === "film") chapter.dispose = mountFilm(chapter.panel, setForegroundActive);
        else chapter.dispose = mountWorkbench(chapter.panel, () => open("typing", true), firstChapter === "glaze");
      }
    }
    if (focusTab) chapter.tab.focus({ preventScroll: true });
  }
  for (const [id, label] of [["workbench", "Workbench"], ["typing", "Typing bench"], ["film", "Screening room"]]) {
    const tab = document.createElement("button");
    tab.type = "button";
    tab.id = "ts-tab-" + id;
    tab.setAttribute("role", "tab");
    tab.setAttribute("aria-controls", "ts-room-" + id);
    tab.textContent = label;
    tab.addEventListener("click", () => open(id));
    const panel = document.createElement("div");
    panel.className = "ts-room";
    panel.id = "ts-room-" + id;
    panel.setAttribute("role", "tabpanel");
    panel.setAttribute("aria-labelledby", tab.id);
    tabs.append(tab);
    rooms.append(panel);
    chapters.set(id, { tab, panel });
  }
  tabs.addEventListener("keydown", event => {
    const ids = [...chapters.keys()];
    const i = ids.indexOf(current);
    const destination = { Home: 0, End: ids.length - 1, ArrowRight: (i + 1) % ids.length, ArrowLeft: (i + ids.length - 1) % ids.length };
    if (!Object.hasOwn(destination, event.key)) return;
    event.preventDefault();
    open(ids[destination[event.key]], true);
  });
  open(chapters.has(firstChapter) ? firstChapter : "workbench");
  return () => {
    for (const chapter of chapters.values()) chapter.dispose?.();
    host.replaceChildren();
  };
}

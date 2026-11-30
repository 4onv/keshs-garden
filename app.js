import { islands } from "./projects.js";
import { mountIslandMap } from "./island-map.js";
import { mountFlight } from "./flight.js";
import { mountNight } from "./night.js";
import { mountGateView } from "./gate-view.js";
import { mountMarginalia } from "./marginalia.js";
import { mountAtmosphere } from "./atmosphere.js";
import { mountSound } from "./soundscape.js";
import { mountFieldNotes } from "./field-notes.js";
import { fieldStops } from "./stops.js";

const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const world = $("#world"),
  chart = $("#map-dialog"),
  folio = $("#folio"),
  announce = $("#announcement");
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const portrait = matchMedia("(max-aspect-ratio: 4/5)");
const tallCourtyard = matchMedia("(max-aspect-ratio: 9/10)");
const touch = matchMedia("(pointer: coarse)");
const landingCamera = $(".landing-camera");
const sound = mountSound($("#sound"), () => folio.open && folio.matches(".garage-folio, .studio-folio"));
const atmosphere = mountAtmosphere($("#atmosphere"));
const notes = mountFieldNotes(folio, { onClose: resume, onForegroundActive: sound.setForegroundActive });
const islandMap = mountIslandMap(chart, islands);
const chapters = ["gate", "isles", "stars"];
const chapterNames = [
  "The Celestial Gate",
  "The Drifting Isles",
  "The Star Sea",
];
let place = "gate",
  selectedIsland = 0,
  lastIsland = 0,
  returnTo = "isles",
  busy = false;
let wheelDistance = 0,
  wheelSign = 0,
  lastWheel = 0,
  unlockAt = 0;
let pendingRoute = null,
  interlude = false;
const flight = mountFlight($("#isles"), {
  onSelect(index) {
    go("island", { index, from: "isles" });
  },
  onTravel(index) {
    lastIsland = index;
    if (place === "isles") {
      sound.setPlace(place, index, gateNight);
      updateHud();
    }
  },
});
const sky = mountNight($("#stars"), {
  islands,
  onDiscovery: showDiscovery,
  onSelect(index) {
    openProject(index, true);
  },
});

let gateNight = false,
  gatePitch = 0;
const marginalia = mountMarginalia({
  gatePlane: $("#gate-plane"),
  landingPlane: $("#landing-plane"),
  onDiscovery: showDiscovery,
  onGarage: (chapter) => openProject(selectedIsland, false, chapter),
});
const gateView = mountGateView($("#gate"), $("#gate-plane"), {
  onLook: refreshLook,
});
function refreshLook(pitch) {
  gatePitch = pitch;
  const overhead = pitch > 0.5;
  $("#look-up").setAttribute("aria-pressed", String(overhead));
  $("#look-up").setAttribute(
    "aria-label",
    overhead ? "Look back at the gate" : "Look up at the sky",
  );
  $("#look-up span").textContent = overhead ? "Look at the gate" : "Look up";
  $("#signature-star").hidden = !(
    gateNight &&
    place === "gate" &&
    pitch > 0.48
  );
  $("#through-gate").tabIndex = pitch > 0.52 ? -1 : 0;
  marginalia.setView(place, selectedIsland, gateNight, pitch);
}
let noteOrigin;
function hideDiscovery() {
  const panel = $("#sky-note");
  if (panel.contains(document.activeElement) && noteOrigin?.isConnected)
    noteOrigin.focus({ preventScroll: true });
  panel.hidden = true;
  noteOrigin = null;
}
function showDiscovery(note) {
  const panel = $("#sky-note");
  noteOrigin = document.activeElement;
  $("#sky-note-title").textContent = note.title;
  $("#sky-note-body").textContent = note.description;
  $("#sky-note-detail").textContent = note.detail || "";
  $("#sky-note-detail").hidden = !note.detail;
  panel.querySelector(".note-byline").textContent =
    place === "stars" ? "My zodiac notebook" : "From my notebook";
  const action = $("#sky-note-action");
  action.hidden = !note.action;
  action.textContent = note.actionLabel || "";
  action.onclick = note.action || null;
  panel.hidden = false;
  if (noteOrigin?.matches(":focus-visible"))
    $("#close-sky-note").focus({ preventScroll: true });
  announce.textContent = note.title + ". " + note.description;
}
$("#close-sky-note").addEventListener("click", hideDiscovery);
$("#signature-star").addEventListener("click", () =>
  showDiscovery({
    id: "zodiac-intro",
    title: "A note in the stars",
    description:
      "I love picking out the zodiac in a dark sky, so I tucked all twelve signs into this atlas. Each has a little note of its own. — me",
    actionLabel: "Find the constellations",
    action: async () => {
      hideDiscovery();
      await go("stars");
      sky.openIndex?.();
    },
  }),
);
$("#look-up").addEventListener("click", () => gateView.toggleLook());
$("#brand-home").addEventListener("click", (event) => {
  event.preventDefault();
  if (place === "gate") gateView.lookAt(0);
  else go("gate");
});
async function setLight(night) {
  const button = $("#light-switch");
  button.disabled = true;
  try {
    if (night) {
      const image = $("#gate-night");
      if (!image.getAttribute("src")) image.src = "./art/celestial-night.webp";
      await image.decode();
    }
    gateNight = night;
    world.dataset.night = String(night);
    button.setAttribute("aria-pressed", String(night));
    button.setAttribute(
      "aria-label",
      night ? "Switch the gate to afternoon" : "Switch the gate to night",
    );
    $("#light-symbol").setAttribute(
      "href",
      "./assets/journey-icons.svg#" + (night ? "sun" : "moon"),
    );
    $("#light-label").textContent = night ? "Afternoon" : "Night";
    if (place === "gate") sound.setPlace(place, 0, night);
    refreshLook(gatePitch);
    updateHud();
    hideDiscovery();
  } catch {
    gateNight = false;
    world.dataset.night = "false";
    announce.textContent =
      "The night painting could not load. Select Night to try again.";
  } finally {
    button.disabled = false;
  }
}
$("#light-switch").addEventListener("click", () => setLight(!gateNight));
portrait.addEventListener("change", updateHud);

function locationHash(next, index) {
  return next === "island" ? "#island/" + fieldStops[index].id : "#" + next;
}
function readRoute() {
  const value = location.hash.slice(1);
  if (value === "atlas") return { place: "isles" };
  if (value.startsWith("island/")) {
    const index = fieldStops.findIndex((entry) => entry.id === value.slice(7));
    if (index >= 0) return { place: "island", index };
  }
  return { place: chapters.includes(value) ? value : "gate" };
}
function updateHud() {
  const stop = fieldStops[selectedIsland];
  const hud = {
    gate: [
      gateNight ? "Celestial Gate · Moonlight" : "Celestial Gate · Afternoon",
      "Sky Atlas",
      "A collection of projects in the clouds.",
      "Explore the islands",
      "Or select the door",
    ],
    isles: [
      "Golden hour",
      chapterNames[1],
      fieldStops[lastIsland].name,
      lastIsland < fieldStops.length - 1
        ? "Fly to " + fieldStops[lastIsland + 1].name.replace(/^The /, "the ")
        : "Visit the Star Sea",
      touch.matches ? "Tap an island to land" : "Select an island to land",
    ],
    stars: [
      "Nightfall",
      chapterNames[2],
      "Above the cloud line",
      "Return to the gate",
      "Drag the sky to look around",
    ],
    island: [
      stop.time,
      stop.name,
      islands[selectedIsland].project?.title ||
        "Project space " + String(selectedIsland + 1).padStart(2, "0"),
      stop.id === "kiln-house" ? "Enter the studio" : "View project",
      "Select a glowing landmark",
    ],
  }[place];
  ["#time-label", "#place-name", "#place-detail", "#advance-label"].forEach(
    (s, i) => ($(s).textContent = hud[i]),
  );
  const hint = $("#travel-hint");
  hint.textContent = hud[4];
  const islandNumber = (place === "island" ? selectedIsland : lastIsland) + 1;
  $("#route-count").textContent =
    place === "island" || place === "isles"
      ? "Island " + islandNumber + " of " + islands.length
      : "Island directory";
  islandMap.mark(place, selectedIsland);
  if (place === "island") {
    const back = document.createElement("button");
    back.className = "landing-back";
    back.textContent =
      returnTo === "stars" ? "Return to the Star Sea" : "Return to the isles";
    back.addEventListener("click", () =>
      go(returnTo, { index: selectedIsland }),
    );
    hint.replaceChildren(back);
  }
}
function suspend() {
  interlude = true;
  gateView.leave();
  flight.leave();
  sky.leave();
  atmosphere.sync();
}
function resume() {
  if (document.querySelector("dialog[open]") || busy) return;
  interlude = false;
  if (place === "gate") gateView.enter();
  if (place === "isles") flight.enter();
  if (place === "stars") {
    sky.enter();
    sound.setPlace("stars", lastIsland, gateNight);
  }
  atmosphere.sync();
}
const kilnStations = document.createElement("div");
kilnStations.className = "kiln-stations";
kilnStations.setAttribute("role", "group");
kilnStations.setAttribute("aria-label", "TypeLabz studio stations");
for (const [chapter, title] of [
  ["glaze", "Glaze shelf"],
  ["typing", "Typing bench"],
  ["film", "Studio film"],
]) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "kiln-station";
  button.dataset.chapter = chapter;
  button.setAttribute("aria-haspopup", "dialog");
  button.setAttribute("aria-controls", "folio");
  const label = document.createElement("span");
  label.textContent = title;
  button.append(label);
  button.addEventListener("click", () => openProject(selectedIsland, false, chapter));
  kilnStations.append(button);
}
$("#landing-plane").append(kilnStations);

function landingCover(stop) {
  return tallCourtyard.matches && stop.portraitCover ? stop.portraitCover : stop.cover;
}
function applyScene(next, index, from) {
  gateView.leave();
  flight.leave();
  sky.leave();
  place = next;
  world.dataset.place = next;
  $$(".scene").forEach((s) => {
    const active = s.id === next;
    s.classList.toggle("active", active);
    s.inert = !active;
    s.setAttribute("aria-hidden", String(!active));
  });
  if (next === "island") {
    selectedIsland = index ?? selectedIsland;
    returnTo = from || returnTo;
    const stop = fieldStops[selectedIsland];
    const inCourtyard = stop.id === "kiln-house";
    $("#landing-plane").classList.toggle("kiln-courtyard", inCourtyard);
    kilnStations.hidden = !inCourtyard;
    $("#object-pin").hidden = inCourtyard;
    $("#landing-image").alt = stop.alt;
    $("#object-pin .pin-label").textContent = stop.object;
    $("#object-pin").style.left = stop.x + "%";
    $("#object-pin").style.top = stop.y + "%";
    $("#island").setAttribute("aria-label", stop.name);
    frameLanding();
  }
  if (next === "gate") gateView.enter();
  if (next === "isles") {
    if (Number.isInteger(index)) flight.goTo(index);
    flight.enter();
  }
  if (next === "stars") sky.enter(index);
  atmosphere.setPlace(next);
  sound.setPlace(
    next,
    next === "island" ? selectedIsland : lastIsland,
    gateNight,
  );
  refreshLook(gatePitch);
  hideDiscovery();
  updateHud();
  announce.textContent =
    "Arrived at " +
    (next === "island"
      ? fieldStops[selectedIsland].name
      : chapterNames[chapters.indexOf(next)]) +
    ".";
}
function frameLanding() {
  const stop = fieldStops[selectedIsland];
  const cover = landingCover(stop);
  if ($("#landing-image").getAttribute("src") !== cover)
    $("#landing-image").src = cover;
  if (stop.portraitCover) {
    $("#landing-plane").style.left = "50%";
    return;
  }
  const planeWidth = Math.max(world.clientWidth, world.clientHeight * 1.5),
    half = world.clientWidth / 2;
  const center = Math.max(
    half,
    Math.min(
      planeWidth - half,
      (planeWidth * stop.x) / 100,
    ),
  );
  $("#landing-plane").style.left = half + planeWidth / 2 - center + "px";
}
new ResizeObserver(() => {
  if (place === "island") frameLanding();
}).observe(world);
async function prepareScene(next, index) {
  const sources = {
    gate: gateNight ? "./art/celestial-night.webp" : "./art/celestial-day.webp",
    isles: "./art/" + fieldStops[index ?? lastIsland].flightImage,
    island: landingCover(fieldStops[index ?? selectedIsland]),
    stars: "./art/star-sea-sphere.webp",
  };
  const image = new Image();
  image.src = sources[next];
  await image.decode().catch(() => {});
}

// Two islands share one landing element. Preserve the outgoing painting while
// the same element is reframed around the next island's landmark.
function snapshotLanding() {
  const layer = document.createElement("div");
  layer.className = "scene departing";
  layer.inert = true;
  layer.setAttribute("aria-hidden", "true");
  const camera = landingCamera.cloneNode(true);
  camera
    .querySelectorAll("button, .marginalia-anchor")
    .forEach((node) => node.remove());
  camera.querySelectorAll("[id]").forEach((node) => node.removeAttribute("id"));
  layer.append(camera);
  world.prepend(layer);
  return layer;
}
async function go(next, { index, from, historyMode = "push" } = {}) {
  if (place === "gate" && next === "isles" && index === undefined) index = 0;
  if (place === "island" && next === "isles" && index === undefined)
    index = selectedIsland;
  if (busy) {
    pendingRoute = { next, index, from, historyMode };
    return;
  }
  if (place === next && (next !== "island" || index === selectedIsland)) {
    for (const dialog of $$("dialog[open]")) dialog.close();
    return;
  }
  busy = true;
  interlude = false;
  wheelDistance = 0;
  hideDiscovery();
  world.classList.add("in-transit");
  if (historyMode === "push")
    history.pushState({ from: from || place }, "", locationHash(next, index));
  const sameLanding = next === "island" && place === "island";
  const moveFocus = Boolean(document.activeElement?.closest(".scene, dialog"));
  const hud = $(".world-hud");
  let previous, incoming, fade, hudFade;
  try {
    const dialogs = $$("dialog[open]");
    await prepareScene(next, index);
    if (!reduced.matches) {
      for (const dialog of dialogs) dialog.classList.add("leaving");
      hudFade = hud.animate([{ opacity: 1 }, { opacity: 0 }], {
        duration: dialogs.length ? 200 : 130,
        fill: "both",
      });
      await hudFade.finished;
      previous = sameLanding ? snapshotLanding() : $("#" + place);
      previous.classList.add("departing");
    }
    for (const dialog of dialogs) {
      dialog.close();
      dialog.classList.remove("leaving");
    }
    applyScene(next, index, from);
    incoming = $("#" + next);
    if (!reduced.matches) {
      incoming.classList.add("arriving");
      fade = incoming.animate(
        [
          { opacity: 0, transform: "scale(1.012)" },
          { opacity: 1, transform: "none" },
        ],
        {
          duration: 740,
          easing: "cubic-bezier(.35,0,.2,1)",
          fill: "both",
        },
      );
      hudFade?.cancel();
      hudFade = hud.animate([{ opacity: 0 }, { opacity: 1 }], {
        duration: 380,
        delay: 170,
        fill: "both",
      });
      await fade.finished;
    }
  } finally {
    previous?.classList.remove("departing");
    if (sameLanding) previous?.remove();
    fade?.cancel();
    hudFade?.cancel();
    incoming?.classList.remove("arriving");
    busy = false;
    world.classList.remove("in-transit");
  }
  unlockAt = performance.now() + 220;
  if (
    moveFocus &&
    (document.activeElement === document.body ||
      document.activeElement?.closest(".scene[inert]"))
  )
    $("#advance").focus({ preventScroll: true });
  if (pendingRoute) {
    const route = pendingRoute;
    pendingRoute = null;
    go(route.next, route);
  }
}
function openChart() {
  if (busy) return;
  hideDiscovery();
  chart.showModal();
  suspend();
}
$("#chart-open").addEventListener("click", openChart);
$("#route-map").addEventListener("click", openChart);
chart.addEventListener("close", resume);
chart.addEventListener("click", (event) => {
  const link = event.target.closest("[data-island], [data-destination]");
  if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey)
    return;
  event.preventDefault();
  if (link.dataset.island) {
    const index = fieldStops.findIndex(
      (stop) => stop.id === link.dataset.island,
    );
    go("island", { index, from: "isles" });
  } else go(link.dataset.destination);
});
$$("dialog").forEach((dialog) => {
  dialog
    .querySelector("[data-dismiss]")
    .addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", (event) => {
    if (event.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    if (
      event.clientX < r.left ||
      event.clientX > r.right ||
      event.clientY < r.top ||
      event.clientY > r.bottom
    )
      dialog.close();
  });
});
function showNote(note) {
  if (busy) return;
  hideDiscovery();
  notes.show(note);
  suspend();
}
function openPip() {
  showNote({
    kicker: "Observatory field notes",
    title: "Pip",
    model: "pip",
    story:
      "Pip carries the observatory keys in a green scarf and a well-worn satchel. Turn the model to find the small brass sprout and the stitching on the strap.",
    actionText: "Visit the observatory",
    act: () => {
      go("island", { index: 0, from: "isles" });
    },
  });
}
function openProject(index, fromStars = false, chapter) {
  const data = islands[index],
    stop = fieldStops[index],
    project = data.project;
  const inStudio = stop.id === "kiln-house";
  if (fromStars && (project?.plates || inStudio) && !busy)
    sound.setPlace("island", index, gateNight);
  showNote({
    kicker: stop.name + " · Project " + String(index + 1).padStart(2, "0"),
    title: project?.title || "A project to come",
    story: project?.description || data.description,
    foot: project ? "" : "Reserved for a future project.",
    cover: project?.image || data.cover,
    alt: project?.image
      ? project.imageAlt || project.title + " preview"
      : data.alt,
    imageFit: project?.image ? "contain" : "cover",
    tags: project?.tags || [],
    url: project?.url,
    repoUrl: project?.repoUrl,
    plates: project?.plates,
    garageChapter: project?.plates ? chapter : undefined,
    studioChapter: inStudio ? chapter || "workbench" : undefined,
    actionText: fromStars
      ? "Land on this island"
      : returnTo === "stars"
        ? "Return to the Star Sea"
        : "Return to the isles",
    act: () => {
      if (fromStars) go("island", { index, from: "stars" });
      else go(returnTo, { index });
    },
  });
}
function inspectObject() {
  if (selectedIsland === 0) {
    go("stars", { index: 0 });
    return;
  }
  if (selectedIsland === 1) {
    showNote({
      kicker: "Glasshouse pollinator",
      title: "Mica",
      model: "mica",
      story:
        "A dusting of gold clings to Mica’s wing tips. Each evening she brings a buttercup back to the glasshouse before the petals close.",
      foot: "Drag to turn Mica in the light.",
      actionText: "Open the glasshouse ledger",
      act: () => openProject(1),
    });
    return;
  }
  openProject(selectedIsland);
}
$("#meet-pip").addEventListener("click", () => {
  if (chart.open) chart.close();
  openPip();
});
$("#harbor-model").addEventListener("click", () => {
  chart.close();
  showNote({
    kicker: "Observatory field notes",
    title: "The harbor in miniature",
    model: "harbor",
    story:
      "The telescope sits on the highest deck. Turn the island under the light to see the little garden and Pip’s landing below.",
    actionText: "Visit the observatory",
    act: () => {
      go("island", { index: 0, from: "isles" });
    },
  });
});
$("#object-pin").addEventListener("click", inspectObject);
$("#through-gate").addEventListener("click", () => go("isles"));
function forward() {
  if (place === "island") {
    openProject(selectedIsland);
    return;
  }
  if (place === "isles" && lastIsland < islands.length - 1) {
    flight.goTo(lastIsland + 1);
    unlockAt = performance.now() + 480;
    return;
  }
  go(chapters[(chapters.indexOf(place) + 1) % chapters.length]);
}
function backward() {
  if (place === "island") {
    go(returnTo, { index: selectedIsland });
    return;
  }
  if (place === "isles" && lastIsland > 0) {
    flight.goTo(lastIsland - 1);
    unlockAt = performance.now() + 480;
    return;
  }
  const i = chapters.indexOf(place);
  if (i > 0) go(chapters[i - 1]);
}
$("#advance").addEventListener("click", forward);
window.addEventListener("popstate", () => {
  const route = readRoute();
  go(route.place, {
    index: route.index,
    from: history.state?.from === "stars" ? "stars" : "isles",
    historyMode: "read",
  });
});
window.addEventListener("keydown", (e) => {
  if (
    e.defaultPrevented ||
    e.altKey ||
    e.ctrlKey ||
    e.metaKey ||
    document.querySelector("dialog[open]") ||
    busy
  )
    return;
  if (e.key === "Escape" && !$("#sky-note").hidden) {
    hideDiscovery();
    return;
  }
  if (place === "gate" && ["ArrowUp", "ArrowDown"].includes(e.key)) return;
  if (e.key.toLowerCase() === "m") {
    e.preventDefault();
    openChart();
    return;
  }
  if (e.key === "Escape" && place === "island") {
    backward();
    return;
  }
  if (
    e.key === "ArrowDown" ||
    e.key === "PageDown" ||
    (e.code === "Space" && !e.target.closest("button,a"))
  ) {
    e.preventDefault();
    forward();
  }
  if (e.key === "ArrowUp" || e.key === "PageUp") {
    e.preventDefault();
    backward();
  }
});
world.addEventListener(
  "wheel",
  (event) => {
    if (
      ["gate", "stars"].includes(place) ||
      event.target.closest("#sky-note") ||
      event.defaultPrevented ||
      event.ctrlKey ||
      event.shiftKey ||
      Math.abs(event.deltaX) > Math.abs(event.deltaY) ||
      interlude
    )
      return;
    event.preventDefault();
    const now = performance.now(),
      sign = Math.sign(event.deltaY);
    if (busy || now < unlockAt || !sign) {
      if (now - lastWheel < 90) unlockAt = Math.max(unlockAt, now + 120);
      lastWheel = now;
      return;
    }
    const unit =
      event.deltaMode === 1
        ? 16
        : event.deltaMode === 2
          ? world.clientHeight
          : 1;
    if (now - lastWheel > 270 || sign !== wheelSign) wheelDistance = 0;
    lastWheel = now;
    wheelSign = sign;
    wheelDistance += Math.min(250, Math.abs(event.deltaY) * unit);
    if (wheelDistance >= 160) {
      wheelDistance = 0;
      sign > 0 ? forward() : backward();
    }
  },
  { passive: false },
);
let gesture;
world.addEventListener(
  "touchstart",
  (e) => {
    if (
      e.touches.length !== 1 ||
      busy ||
      interlude ||
      e.target.closest(".world-header,.world-hud")
    ) {
      gesture = null;
      return;
    }
    gesture = { x: e.touches[0].clientX, y: e.touches[0].clientY };
  },
  { passive: true },
);
world.addEventListener(
  "touchend",
  (e) => {
    if (!gesture || busy || interlude || e.defaultPrevented) return;
    const dx = e.changedTouches[0].clientX - gesture.x,
      dy = e.changedTouches[0].clientY - gesture.y;
    gesture = null;
    if (
      Math.abs(dy) > 74 &&
      Math.abs(dy) > Math.abs(dx) * 1.5 &&
      !["gate", "stars"].includes(place)
    ) {
      dy < 0 ? forward() : backward();
    }
  },
  { passive: true },
);
world.addEventListener("touchcancel", () => (gesture = null), {
  passive: true,
});
$("#island").addEventListener("pointermove", (event) => {
  if (reduced.matches || event.pointerType !== "mouse") return;
  const x = event.clientX / innerWidth - 0.5,
    y = event.clientY / innerHeight - 0.5;
  landingCamera.style.transform =
    "scale(1.035) translate(" + x * 12 + "px," + y * 9 + "px)";
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    gateView.leave();
    flight.leave();
    sky.leave();
  } else resume();
});
const initial = readRoute();
applyScene(
  initial.place,
  initial.index,
  history.state?.from === "stars" ? "stars" : "isles",
);

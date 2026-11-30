import { mountTachometer } from "./cockpit-tachometer.js";

export function mountCockpitIgnition(lens, onEngineActive) {
  lens.classList.add("has-ignition");
  const controls = document.createElement("div");
  controls.className = "garage-ignition-controls";
  controls.setAttribute("role", "group");
  controls.setAttribute("aria-label", "Engine controls");

  const hotspot = document.createElement("button");
  hotspot.type = "button";
  hotspot.className = "garage-ignition-hotspot";
  const dial = document.createElement("canvas");
  dial.className = "garage-tachometer";
  dial.setAttribute("aria-hidden", "true");
  const gauge = mountTachometer(dial, hotspot);

  const start = document.createElement("button");
  start.type = "button";
  const rev = document.createElement("button");
  rev.type = "button";
  rev.textContent = "Rev engine";
  const status = document.createElement("span");
  status.className = "garage-ignition-status";
  status.setAttribute("role", "status");
  const speed = document.createElement("span");
  speed.className = "garage-engine-rpm";
  controls.append(start, rev, status, speed);

  let engine, disposed = false, state = "off", attempt = 0;
  const updateSpeed = rpm => {
    gauge.draw(rpm);
    const value = (Math.round(rpm / 10) * 10).toLocaleString("en-US") + " rpm";
    if (speed.textContent !== value) speed.textContent = value;
  };
  function update(stateName) {
    if (disposed) return;
    state = stateName;
    const on = state !== "off";
    hotspot.dataset.on = controls.dataset.on = String(on);
    start.textContent = on ? "Stop engine" : "Start engine";
    hotspot.setAttribute("aria-label", start.textContent + " on steering wheel");
    hotspot.title = start.textContent;
    rev.disabled = state !== "running";
    status.textContent = state === "starting" ? "Starting…" : on ? "Engine running" : "";
    onEngineActive(on);
    if (!on) updateSpeed(0);
  }
  async function load() {
    hotspot.disabled = start.disabled = true;
    try {
      const { createEngineSound } = await import("./giulia/engine-sound.js");
      if (disposed) return;
      engine = createEngineSound({ onChange: update, onRPM: rpm => { if (!disposed) updateSpeed(rpm); } });
      status.textContent = "";
    } catch {
      if (!disposed) status.textContent = "Engine audio unavailable. Try again.";
    } finally {
      if (!disposed) hotspot.disabled = start.disabled = false;
    }
  }
  async function toggle() {
    const launch = ++attempt;
    if (!engine) { await load(); return; }
    if (state !== "off") { engine.stop(); return; }
    status.textContent = "";
    // The module is ready before the control is enabled. Resume audio in the
    // actual click handler, including on phones that require a fresh gesture.
    const started = await engine.start().catch(() => false);
    if (!started && launch === attempt && !disposed && state === "off" && !document.hidden)
      status.textContent = "Sound unavailable. Press Start engine to retry.";
  }
  hotspot.addEventListener("click", toggle);
  start.addEventListener("click", toggle);
  rev.addEventListener("click", () => engine?.rev());
  // The shared engine stops itself on hide. Discard a cancelled start's
  // failure notice as well, including on a back/forward-cache restore.
  const invalidate = () => { attempt++; };
  const onVisibility = () => { if (document.hidden) invalidate(); };
  document.addEventListener("visibilitychange", onVisibility);
  window.addEventListener("pagehide", invalidate);
  update("off");
  void load();
  return {
    controls,
    setPlate(key, image) {
      if (!lens.contains(hotspot)) lens.append(dial, hotspot);
      void gauge.register(key, image);
    },
    dispose() {
      disposed = true;
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", invalidate);
      engine?.dispose();
      lens.classList.remove("has-ignition");
      onEngineActive(false);
      controls.remove();
      dial.remove();
      hotspot.remove();
    },
  };
}

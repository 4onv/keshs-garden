const bound = (value, low, high) => Math.min(high, Math.max(low, value));
const controls =
  'button, a, input, select, textarea, [contenteditable], [role="button"], [role="slider"]';

export function mountGateView(container, plane, { onLook } = {}) {
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const hover = matchMedia("(any-hover: hover) and (any-pointer: fine)");
  const listeners = new AbortController();
  const { signal } = listeners;
  let active = false;
  let pitch = 0;
  let target = 0;
  let frame = 0;
  let lastTime = 0;
  let easeMs = 125;
  let gazeX = 0,
    gazeY = 0,
    aimX = 0,
    aimY = 0;
  let reportedPitch;
  let width = 0,
    height = 0,
    base = 0;
  let pointer = null;
  let lastDrag = null;

  // The gate's finial and sill occupy 42%–76% of the square illustration.
  // Work in fractions of the artwork so the door and its hit target stay together.
  function paint() {
    if (!base) return;
    const narrow = width / height <= 1.05;
    // Anchor the illustrated door by its centre. When looking up, frame the
    // hidden star instead. Both hit targets travel with the same plane.
    const size = height * ((narrow ? 1.19 : 1.74) + pitch * (narrow ? 2 : 1.55));
    const centre = width * (0.5 + (narrow ? 0 : 0.22) * (1 - pitch));
    const y = height * ((narrow ? 0.56 : 0.485) - pitch * 0.06);
    const focus = 0.59 - 0.36 * pitch;
    const panX = gazeX * Math.min(width * 0.023, 48);
    const panY = gazeY * Math.min(height * 0.024, 28);
    const cameraDistance = Math.max(width, height) * 1.45;
    plane.style.transform = [
      `translate3d(${centre - panX}px, ${y - panY}px, 0)`,
      `perspective(${cameraDistance}px) rotateY(${-gazeX * 1.6}deg) rotateX(${gazeY * 1.1}deg)`,
      `scale(${size / base}) translate(${-base / 2}px, ${-focus * base}px)`,
    ].join(" ");
    container.style.setProperty("--sky-x", -panX * .48 + "px");
    container.style.setProperty("--sky-y", (pitch * height * .12 - panY * .48) + "px");
    container.style.setProperty("--look", pitch);
    if (pitch !== reportedPitch) {
      reportedPitch = pitch;
      onLook?.(pitch);
    }
  }

  function resize() {
    if (!active) return;
    width = container.clientWidth;
    height = container.clientHeight;
    if (!width || !height) return;
    base = Math.max(width, height * 1.18);
    plane.style.width = base + "px";
    plane.style.height = base + "px";
    paint();
  }

  function tick(now) {
    frame = 0;
    if (!active) return;
    const dt = lastTime ? Math.min(60, now - lastTime) : 16;
    lastTime = now;
    pitch = approach(pitch, target, dt, easeMs);
    gazeX = approach(gazeX, aimX, dt, 82);
    gazeY = approach(gazeY, aimY, dt, 82);
    paint();
    if (pitch !== target || gazeX !== aimX || gazeY !== aimY)
      frame = requestAnimationFrame(tick);
    else lastTime = 0;
  }

  function approach(value, goal, dt, duration) {
    const next = goal + (value - goal) * Math.exp(-dt / duration);
    return Math.abs(goal - next) < 0.0005 ? goal : next;
  }
  function setGaze(x, y) {
    if (aimX === x && aimY === y) return;
    aimX = x;
    aimY = y;
    if (active && !frame) frame = requestAnimationFrame(tick);
  }
  function aim(progress, time) {
    if (!Number.isFinite(progress)) return;
    target = bound(progress, 0, 1);
    easeMs = time;
    if (motion.matches || !active) {
      cancelAnimationFrame(frame);
      frame = lastTime = 0;
      pitch = target;
      if (active) paint();
    } else if (!frame && pitch !== target) {
      frame = requestAnimationFrame(tick);
    }
  }

  function canUse(event) {
    return (
      active &&
      !event.defaultPrevented &&
      !document.querySelector("dialog[open]")
    );
  }
  function isControl(target) {
    return target instanceof Element && Boolean(target.closest(controls));
  }
  function finishPointer(event) {
    if (!pointer || pointer.id !== event.pointerId) return;
    if (pointer.dragging && event.type === "pointerup") {
      lastDrag = { at: performance.now(), x: event.clientX, y: event.clientY };
    }
    if (container.hasPointerCapture(pointer.id))
      container.releasePointerCapture(pointer.id);
    pointer = null;
  }

  container.style.touchAction = "pinch-zoom";
  plane.style.transformOrigin = "0 0";
  plane.style.userSelect = "none";
  // A fingertip can first land on the illustrated door. Wait for a real drag
  // before capturing it, so a stationary tap still activates the door.
  container.addEventListener(
    "pointerdown",
    (event) => {
      if (!canUse(event) || !event.isPrimary || event.button !== 0) return;
      if (isControl(event.target) && !plane.contains(event.target)) return;
      lastDrag = null;
      pointer = {
        id: event.pointerId,
        x: event.clientX,
        y: event.clientY,
        start: target,
        dragging: false,
      };
    },
    { signal },
  );
  window.addEventListener(
    "pointermove",
    (event) => {
      if (!canUse(event) || !event.isPrimary) return;
      if (!pointer) {
        if (
          event.pointerType === "mouse" &&
          !event.buttons &&
          hover.matches &&
          !motion.matches
        ) {
          const rect = container.getBoundingClientRect();
          if (rect.width && rect.height) {
            setGaze(
              bound((2 * (event.clientX - rect.left)) / rect.width - 1, -1, 1),
              bound((2 * (event.clientY - rect.top)) / rect.height - 1, -1, 1),
            );
          }
        }
        return;
      }
      if (pointer.id !== event.pointerId) return;
      const dx = event.clientX - pointer.x;
      const dy = event.clientY - pointer.y;
      if (!pointer.dragging) {
        if (Math.hypot(dx, dy) < 6) return;
        pointer.dragging = true;
        container.setPointerCapture(event.pointerId);
      }
      if (event.cancelable) event.preventDefault();
      aim(pointer.start + dy / Math.max(180, height * 0.6), 60);
    },
    { signal, passive: false },
  );
  window.addEventListener("pointerup", finishPointer, { signal });
  window.addEventListener("pointercancel", finishPointer, { signal });
  window.addEventListener(
    "pointerout",
    (event) => {
      if (event.pointerType === "mouse" && !event.relatedTarget) setGaze(0, 0);
    },
    { signal },
  );
  window.addEventListener("blur", () => setGaze(0, 0), { signal });
  container.addEventListener(
    "dragstart",
    (event) => {
      if (active && plane.contains(event.target)) event.preventDefault();
    },
    { signal },
  );
  container.addEventListener(
    "click",
    (event) => {
      if (!lastDrag || !event.detail || performance.now() - lastDrag.at > 500)
        return;
      if (
        Math.hypot(event.clientX - lastDrag.x, event.clientY - lastDrag.y) > 16
      )
        return;
      event.preventDefault();
      event.stopImmediatePropagation();
    },
    { signal, capture: true },
  );

  container.addEventListener(
    "wheel",
    (event) => {
      if (!canUse(event) || event.ctrlKey || event.metaKey || event.shiftKey)
        return;
      if (isControl(event.target) && !plane.contains(event.target)) return;
      if (!event.deltaY || Math.abs(event.deltaX) > Math.abs(event.deltaY))
        return;
      event.preventDefault();
      event.stopPropagation();
      const unit =
        event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? height : 1;
      aim(target - (event.deltaY * unit) / bound(height * 0.78, 340, 660), 115);
    },
    { signal, passive: false },
  );
  window.addEventListener(
    "keydown",
    (event) => {
      if (
        !canUse(event) ||
        isControl(event.target) ||
        event.altKey ||
        event.ctrlKey ||
        event.metaKey ||
        event.shiftKey
      )
        return;
      if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
      event.preventDefault();
      event.stopPropagation();
      aim(target + (event.key === "ArrowUp" ? 0.18 : -0.18), 125);
    },
    { signal, capture: true },
  );
  function updateMotion() {
    gazeX = gazeY = aimX = aimY = 0;
    aim(target, 125);
    if (active) paint();
  }
  motion.addEventListener("change", updateMotion, { signal });
  hover.addEventListener("change", updateMotion, { signal });
  const observer = new ResizeObserver(resize);
  observer.observe(container);

  function leave() {
    active = false;
    if (pointer && container.hasPointerCapture(pointer.id))
      container.releasePointerCapture(pointer.id);
    pointer = lastDrag = null;
    cancelAnimationFrame(frame);
    frame = lastTime = 0;
    gazeX = gazeY = aimX = aimY = 0;
    target = pitch;
  }
  return {
    enter() {
      active = true;
      resize();
    },
    leave,
    toggleLook() {
      aim(target < 0.5 ? 1 : 0, 190);
    },
    lookAt(progress) {
      aim(progress, 190);
    },
    getPitch() {
      return pitch;
    },
    destroy() {
      leave();
      observer.disconnect();
      listeners.abort();
    },
  };
}

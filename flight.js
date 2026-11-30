import { fieldStops as destinations } from "./stops.js";

const limit = (value, low, high) => Math.min(high, Math.max(low, value));
const art = (name) => new URL("./art/" + name, import.meta.url).href;
const svgNamespace = "http://www.w3.org/2000/svg";

function svgNode(tag, attributes = {}) {
  const node = document.createElementNS(svgNamespace, tag);
  for (const [name, value] of Object.entries(attributes))
    node.setAttribute(name, value);
  return node;
}

function createArrow(direction) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "flight-turn flight-turn--" + direction;
  button.setAttribute(
    "aria-label",
    direction === "west" ? "Fly to previous island" : "Fly to next island",
  );
  const icon = svgNode("svg", { viewBox: "0 0 24 24", "aria-hidden": "true" });
  icon.append(
    svgNode("path", {
      d:
        direction === "west"
          ? "m14.5 5.5-6.5 6.5 6.5 6.5"
          : "m9.5 5.5 6.5 6.5-6.5 6.5",
    }),
  );
  button.append(icon);
  return button;
}

function createIsland(destination) {
  const button = document.createElement("button");
  button.className = "flight-isle";
  button.type = "button";
  button.setAttribute("aria-label", "Land at " + destination.name);

  const island = document.createElement("img");
  island.src = art(destination.flightImage);
  island.fetchPriority = "low";
  island.alt = "";
  island.draggable = false;
  island.decoding = "sync";
  const sign = document.createElement("span");
  sign.className = "flight-isle-sign";
  const pin = svgNode("svg", { viewBox: "0 0 18 18", "aria-hidden": "true" });
  pin.append(
    svgNode("path", {
      d: "m9 1.4 1.9 5.7L16.6 9l-5.7 1.9L9 16.6l-1.9-5.7L1.4 9l5.7-1.9z",
    }),
  );
  sign.append(pin, document.createTextNode(destination.name));
  button.append(island, sign);
  return button;
}

function createAirmailRoute() {
  const route = svgNode("g");
  const trail = svgNode("path", { class: "flight-trail" });
  const plane = svgNode("g", { class: "flight-mail" });
  plane.append(
    svgNode("path", { d: "m-12-5 24 3-15 8 1-6z", fill: "#fff6d8" }),
    svgNode("path", { d: "M-2 0 12-2-3 6z", fill: "#e9c383" }),
    svgNode("path", {
      d: "m-12-5 24 3-15 8 1-6zM-2 0l14-2",
      fill: "none",
      stroke: "#856745",
      "stroke-width": ".9",
      "stroke-linejoin": "round",
    }),
  );
  route.append(trail, plane);
  return { route, trail, plane };
}

export function mountFlight(
  container,
  { onSelect = () => {}, onTravel = () => {} } = {},
) {
  const root = document.createElement("div");
  root.className = "flight-world";
  root.tabIndex = -1;
  root.setAttribute("role", "region");
  root.setAttribute(
    "aria-label",
    "Island flight. Drag to fly, or use left and right arrow keys.",
  );
  const sky = document.createElement("div");
  sky.className = "flight-sky";
  const mist = document.createElement("div");
  mist.className = "flight-mist";
  const chart = svgNode("svg", {
    class: "flight-airways",
    "aria-hidden": "true",
  });
  const routes = destinations.slice(1).map(createAirmailRoute);
  chart.append(...routes.map((item) => item.route));
  const islands = destinations.map(createIsland);
  const west = createArrow("west");
  const east = createArrow("east");
  const arrival = document.createElement("span");
  arrival.className = "flight-announcement";
  arrival.setAttribute("aria-live", "polite");
  root.append(sky, chart, ...islands, mist, west, east, arrival);
  container.append(root);

  const controller = new AbortController();
  const listen = (element, event, handler, options = {}) =>
    element.addEventListener(event, handler, {
      ...options,
      signal: controller.signal,
    });
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  let active = false;
  let frame = 0;
  let lastTime = 0;
  let elapsed = 0;
  let selected = 0;
  let target = 0;
  let camera = 0;
  let leanX = 0;
  let leanY = 0;
  let easedX = 0;
  let easedY = 0;
  let drag = null;
  let suppressClickUntil = 0;
  let width = 0;
  let height = 0;
  let lastWheel = 0;

  function signalArrival(index, notify) {
    const changed = selected !== index;
    selected = index;
    islands.forEach((island, i) => {
      island.dataset.current = String(index === i);
    });
    west.disabled = index === 0;
    east.disabled = index === islands.length - 1;
    arrival.textContent = "Over " + destinations[index].name;
    if (notify && changed) onTravel(index);
  }

  function goTo(index) {
    if (!Number.isFinite(index)) return;
    target = limit(Math.round(index), 0, islands.length - 1);
    signalArrival(target, true);
    if (motion.matches || !active) camera = target;
    if (active) requestFrame();
  }

  function resize() {
    width = root.clientWidth;
    height = root.clientHeight;
    if (width && height) render();
  }

  function render() {
    if (!width || !height) return;
    const portrait = width < height * 0.95;
    const nearWidth = Math.min(
      width * (portrait ? 0.82 : 0.45),
      height * 0.54,
      570,
    );
    const spacing = width * (portrait ? 0.91 : 0.46);
    const routeProgress = camera / Math.max(1, islands.length - 1);
    const scenery =
      (1 - 2 * routeProgress) * Math.min(width * 0.065, portrait ? 24 : 46);
    sky.style.transform = `translate3d(${scenery + easedX * 5}px,${easedY * 3}px,0)`;
    mist.style.transform = `translate3d(${scenery * 1.8 + easedX * 22}px,${easedY * 9}px,0)`;

    const points = islands.map((island, i) => {
      const gap = i - camera;
      const distance = Math.abs(gap);
      const depth = 1 / (1 + distance * 0.73);
      const w = nearWidth * depth * (destinations[i].flightScale ?? 1);
      const h = w / destinations[i].flightRatio;
      const drift = motion.matches
        ? 0
        : Math.sin(elapsed * 0.00058 + i * 1.7) * 3 * depth;
      const x =
        width * 0.5 +
        (gap * spacing) / (1 + distance * 0.15) +
        easedX * (8 + 16 * depth);
      const y =
        height * (portrait ? 0.51 : 0.49) -
        height * 0.065 * (1 - depth) +
        easedY * (3 + 10 * depth);
      island.style.setProperty("--island-float", drift + "px");
      island.style.width = w + "px";
      island.style.height = h + "px";
      island.style.transform = `translate3d(${x - w / 2}px,${y - h / 2}px,0)`;
      island.style.zIndex = String(5 + Math.round(depth * 10));
      island.style.setProperty("--flight-haze", String(0.78 + 0.22 * depth));
      return { x, y: y + drift, w, h, depth };
    });

    routes.forEach(({ trail, plane }, i) => {
      const a = points[i];
      const b = points[i + 1];
      const x0 = a.x + a.w * 0.39;
      const y0 = a.y + a.h * 0.045;
      const x2 = b.x - b.w * 0.39;
      const y2 = b.y + b.h * 0.075;
      const x1 = (x0 + x2) / 2;
      const y1 =
        Math.max(y0, y2) + Math.min(height * 0.15, Math.abs(x2 - x0) * 0.52);
      trail.setAttribute("d", `M${x0} ${y0} Q${x1} ${y1} ${x2} ${y2}`);
      const t = motion.matches
        ? (0.35 + i * 0.37) % 1
        : (elapsed / (17100 + i * 1150) + 0.22 + i * 0.47) % 1;
      const u = 1 - t;
      const px = u * u * x0 + 2 * u * t * x1 + t * t * x2;
      const py = u * u * y0 + 2 * u * t * y1 + t * t * y2;
      const angle =
        (Math.atan2(
          u * (y1 - y0) + t * (y2 - y1),
          u * (x1 - x0) + t * (x2 - x1),
        ) *
          180) /
        Math.PI;
      plane.setAttribute(
        "transform",
        `translate(${px} ${py}) rotate(${angle}) scale(${Math.max(0.62, (a.depth + b.depth) / 2)})`,
      );
    });
  }

  function tick(now) {
    frame = 0;
    if (!active || document.hidden) return;
    const dt = lastTime ? Math.min(now - lastTime, 50) : 16;
    lastTime = now;
    elapsed += dt;
    const step = motion.matches
      ? 1
      : 1 - Math.exp(-dt / (drag?.moved ? 58 : 175));
    camera += (target - camera) * step;
    if (Math.abs(target - camera) < 0.0001) camera = target;
    easedX += ((motion.matches ? 0 : leanX) - easedX) * step;
    easedY += ((motion.matches ? 0 : leanY) - easedY) * step;
    render();
    if (!motion.matches) requestFrame();
  }

  function requestFrame() {
    if (!frame && active && !document.hidden)
      frame = requestAnimationFrame(tick);
  }

  islands.forEach((island, i) => {
    listen(island, "click", () => {
      if (performance.now() < suppressClickUntil || !active) return;
      goTo(i);
      onSelect(i);
    });
    listen(island, "focus", () => {
      if (island.matches(":focus-visible") && active) goTo(i);
    });
  });
  listen(west, "click", () => goTo(selected - 1));
  listen(east, "click", () => goTo(selected + 1));

  listen(root, "pointerdown", (event) => {
    if (
      !active ||
      !event.isPrimary ||
      event.button !== 0 ||
      event.target.closest(".flight-turn")
    )
      return;
    drag = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      start: camera,
      moved: false,
    };
  });
  listen(root, "pointermove", (event) => {
    if (!active || !event.isPrimary) return;
    if (drag?.id === event.pointerId) {
      const dx = event.clientX - drag.x;
      const dy = event.clientY - drag.y;
      if (!drag.moved && Math.abs(dx) > 7 && Math.abs(dx) > Math.abs(dy)) {
        drag.moved = true;
        root.setPointerCapture(event.pointerId);
        root.classList.add("flight-dragging");
      }
      if (drag.moved) {
        target = limit(
          drag.start - dx / Math.max(width * 0.52, 175),
          0,
          islands.length - 1,
        );
        requestFrame();
      }
    } else if (event.pointerType === "mouse") {
      const box = root.getBoundingClientRect();
      leanX = (event.clientX - box.left) / width - 0.5;
      leanY = (event.clientY - box.top) / height - 0.5;
    }
  });
  function finishDrag(event) {
    if (drag?.id !== event.pointerId) return;
    if (drag.moved) {
      suppressClickUntil = performance.now() + 280;
      const delta = target - drag.start;
      const snap =
        Math.abs(delta) > 0.18
          ? delta > 0
            ? Math.ceil(target)
            : Math.floor(target)
          : Math.round(target);
      goTo(snap);
    }
    if (root.hasPointerCapture(event.pointerId))
      root.releasePointerCapture(event.pointerId);
    root.classList.remove("flight-dragging");
    drag = null;
  }
  listen(window, "pointerup", finishDrag);
  listen(window, "pointercancel", finishDrag);
  listen(root, "pointerleave", () => {
    leanX = 0;
    leanY = 0;
  });
  listen(
    root,
    "wheel",
    (event) => {
      const delta = event.deltaX || (event.shiftKey ? event.deltaY : 0);
      if (
        !active ||
        !delta ||
        (Math.abs(event.deltaY) > Math.abs(event.deltaX) && !event.shiftKey)
      )
        return;
      event.preventDefault();
      event.stopPropagation();
      if (Math.abs(delta) > 5 && performance.now() - lastWheel > 450) {
        lastWheel = performance.now();
        goTo(selected + Math.sign(delta));
      }
    },
    { passive: false },
  );
  listen(window, "keydown", (event) => {
    if (
      !active ||
      event.defaultPrevented ||
      document.querySelector("dialog[open]") ||
      event.altKey ||
      event.metaKey ||
      event.ctrlKey ||
      (event.target !== document.body && !container.contains(event.target))
    )
      return;
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    goTo(selected + (event.key === "ArrowRight" ? 1 : -1));
  });
  listen(document, "visibilitychange", () => {
    lastTime = 0;
    if (!document.hidden) requestFrame();
  });
  listen(motion, "change", requestFrame);
  const observer = new ResizeObserver(resize);
  observer.observe(root);
  signalArrival(0, false);

  return {
    enter() {
      active = true;
      lastTime = 0;
      resize();
      requestFrame();
    },
    leave() {
      active = false;
      cancelAnimationFrame(frame);
      frame = 0;
      if (drag && root.hasPointerCapture(drag.id))
        root.releasePointerCapture(drag.id);
      drag = null;
      root.classList.remove("flight-dragging");
      leanX = leanY = 0;
      target = selected;
    },
    getIndex: () => selected,
    goTo,
    destroy() {
      this.leave();
      controller.abort();
      observer.disconnect();
      root.remove();
    },
  };
}

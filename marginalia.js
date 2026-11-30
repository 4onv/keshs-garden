import { fieldStops } from "./stops.js";

const discoveries = [
  {
    place: "island",
    island: "cloudmill",
    x: 40.2,
    y: 53,
    width: 7,
    height: 9,
    label: "Read the 63 pit board",
    note: {
      id: "paddock-63",
      title: "Russell, 63",
      description:
        "When F1 is on, George Russell is the driver I look for on the timing tower. That’s why there’s a 63 propped up outside my garage.",
      detail: "Race-weekend notes",
      garageChapter: "russell",
      actionLabel: "Open the No. 63 notebook",
    },
  },
  {
    place: "island",
    island: "cloudmill",
    x: 92,
    y: 48,
    width: 9,
    height: 9,
    label: "Look inside the second bay",
    note: {
      id: "paddock-c8",
      title: "One space for a C8",
      description:
        "The Giulia gets the wind tunnel. The silver car tucked under the fan is a Corvette C8, my all-time favorite. I’d happily spend an afternoon just walking around it.",
      detail: "From my dream garage",
    },
  },
  {
    place: "island",
    island: "cloudmill",
    x: 79.8,
    y: 34.4,
    width: 5.2,
    height: 6,
    label: "Unfold the GR pennant",
    note: {
      id: "paddock-pennant",
      title: "Interlagos, 2022",
      description:
        "I keep this pennant for the weekend George Russell won both the Sprint and his first Grand Prix. The No. 63 notebook holds the race reports.",
      garageChapter: "russell",
      actionLabel: "Read the race notebook",
    },
  },
  {
    place: "island",
    island: "cloudmill",
    x: 70.7,
    y: 46.5,
    width: 5,
    height: 5,
    label: "Look into the Giulia cockpit",
    note: {
      id: "paddock-cockpit",
      title: "The driver’s side",
      description:
        "Through the side glass you can see the deep instrument hoods and the tall paddles tucked behind the wheel.",
      garageChapter: "cockpit",
      actionLabel: "Inspect the cockpit",
    },
  },
  {
    place: "gate",
    x: 70.3,
    y: 15.5,
    width: 9,
    height: 5.5,
    label: "Watch the flock",
    note: {
      id: "gate-flock",
      title: "On the rising air",
      description:
        "The birds circle once above the gate. As each one banks, a pale underside flashes against the blue. They drift east together, barely beating their wings.",
      detail: "Naturalist’s notebook",
    },
  },
  {
    place: "island",
    island: "glasshouse",
    x: 32,
    y: 74,
    width: 6.5,
    height: 6,
    label: "Inspect the watering can",
    note: {
      id: "glasshouse-violet",
      title: "A violet from Mica",
      description:
        "A folded slip is tied to the watering can. Inside, a violet has dried almost translucent. Mica’s small handwriting gives the date as “the first morning after rain.”",
      detail: "Pressed between two sheets of glasshouse paper",
    },
  },
  {
    place: "island",
    island: "sky-post",
    x: 83.5,
    y: 21,
    width: 7.5,
    height: 5.5,
    label: "Unfold the paper plane",
    note: {
      id: "sky-post-card",
      title: "A postcard in the fold",
      description:
        "The plane opens along three soft creases. On the back of a watercolor someone has written, “Saw your lantern from the far ridge. Left the porch light on for you.”",
      detail: "Westbound postmark, just before sunset",
    },
  },
];

export function mountMarginalia({
  gatePlane,
  landingPlane,
  onDiscovery,
  onGarage,
}) {
  let view = { place: null, index: 0, night: false, pitch: 0 };
  const targets = new Map();

  function update(target) {
    const { spec, button, visible } = target;
    const present =
      spec.place === view.place &&
      (spec.place === "gate"
        ? !view.night && view.pitch > 0.13
        : spec.island === fieldStops[view.index]?.id);
    button.hidden = !(present && visible);
  }

  // Observe the wrapper rather than the button. A cropped landmark can
  // re-enter the tab order as soon as the camera brings it back into view.
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        const target = targets.get(entry.target);
        target.visible =
          entry.isIntersecting && entry.intersectionRatio >= 0.85;
        update(target);
      }
    },
    { rootMargin: "-54px -8px -74px -8px", threshold: [0, 0.85] },
  );

  for (const spec of discoveries) {
    const anchor = document.createElement("span");
    anchor.className = "marginalia-anchor";
    anchor.style.left = spec.x + "%";
    anchor.style.top = spec.y + "%";
    anchor.style.width = spec.width + "%";
    anchor.style.height = spec.height + "%";
    const button = document.createElement("button");
    button.type = "button";
    button.hidden = true;
    button.className = "marginalia-mark";
    button.setAttribute("aria-label", spec.label);
    button.setAttribute("aria-controls", "sky-note");
    const caption = document.createElement("span");
    caption.className = "marginalia-caption";
    caption.textContent = spec.label;
    button.append(caption);
    button.addEventListener("click", () => {
      const note = spec.note;
      onDiscovery(
        note.garageChapter && onGarage
          ? { ...note, action: () => onGarage(note.garageChapter) }
          : note,
      );
    });
    anchor.append(button);
    const plane = spec.place === "gate" ? gatePlane : landingPlane;
    plane.append(anchor);
    targets.set(anchor, { spec, button, visible: false });
    observer.observe(anchor);
  }

  return {
    setView(place, index = 0, night = false, pitch = 0) {
      view = { place, index, night, pitch };
      targets.forEach(update);
    },
    destroy() {
      observer.disconnect();
      for (const anchor of targets.keys()) anchor.remove();
      targets.clear();
    },
  };
}

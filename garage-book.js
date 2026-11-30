import { mountCockpitIgnition } from "./cockpit-ignition.js";

// All simulation plates below were captured in the working Giulia Aero Lab.
export const garagePlates = [
  {
    label: "Airflow",
    file: "streamlines",
    setting: "120 km/h · 0° yaw",
    title: "Over the bonnet",
    alt: "Streamlines rise over the nose of the red Giulia and follow the roof.",
    caption:
      "The threads follow the calculated air velocity. Slide the divider to compare them with the pressure on the same surface.",
  },
  {
    label: "Pressure",
    file: "pressure",
    setting: "120 km/h · 0° yaw",
    title: "Surface pressure",
    alt: "A pressure map on the same Giulia at the same viewing angle.",
    caption:
      "Higher pressure builds on the face of the nose as the oncoming air slows.",
  },
  {
    label: "Engine bay",
    file: "engine",
    setting: "2.9 L V6 · bonnet open",
    title: "Under the bonnet",
    alt: "The lined bonnet is raised above the V6 cover, twin intake ducts and the panels enclosing the front wheel arches.",
    caption:
      "Follow the two intake ducts back from the nose. The shaped inner wings wrap around the wheel arches on either side of the V6.",
  },
  {
    label: "Cockpit",
    file: "cabin",
    setting: "Driver’s seat · cabin reconstruction",
    title: "Behind the wheel",
    alt: "The Giulia’s flat-bottom leather wheel frames two hooded gauges. The navigation screen sits above the center air vents.",
    caption:
      "Press the red button on the wheel to start the V6. Give it a rev or switch the center display between navigation and trip information.",
  },
  {
    label: "Body model",
    file: "exterior",
    setting: "Exterior · three-quarter view",
    title: "The body under light",
    alt: "A front three-quarter view of the Giulia exterior model in the live lab.",
    caption:
      "The clearcoat catches a broad highlight above the front wheel. Orbit the body in the live lab to see that reflection move across the doors and rear quarter.",
  },
];

const studies = {
  exterior: {
    file: "giulia-body-study",
    title: "Rosso in the afternoon",
    alt: "A deep-red Giulia in a sunlit garage, with the windows reflected across its bonnet and front wing.",
    intro:
      "Follow the window reflections across the bonnet. Select a detail for a closer look.",
    parts: [
      {
        label: "Clearcoat",
        x: 39,
        y: 41,
        text: "The strip windows bend around the bonnet as one long highlight. In shadow, the same red drops almost to burgundy.",
      },
      {
        label: "Five-hole alloy",
        x: 55,
        y: 68,
        text: "The rounded openings reveal a red caliper and a darker brake disc. The tyre sidewall catches much less light than the machined rim.",
      },
      {
        label: "Cloverleaf",
        x: 61,
        y: 43,
        text: "The green four-leaf badge sits just above the side vent on its small white triangular ground.",
      },
    ],
  },
  cockpit: {
    file: "giulia-cockpit-study",
    title: "From the driver’s shoulder",
    alt: "The driver's view across a stitched leather wheel, brushed paddles, analog gauges and carbon-fibre console.",
    intro:
      "Press the red button on the wheel to start the V6. You can also inspect the trim and try the column-mounted paddles.",
    parts: [
      {
        label: "Wheel stitching",
        x: 34,
        y: 18,
        text: "A row of red thread follows the smooth leather rim. The seam changes direction at the thumb rest.",
      },
      {
        label: "Instrument hoods",
        x: 44,
        y: 34,
        text: "Each dial sits deep inside its own hood. In the overhead light, the dial glass picks up a reflection before the dark dial face does.",
      },
      {
        label: "Carbon weave",
        x: 87,
        y: 48,
        text: "A diagonal weave runs behind the clear surface of the trim. Its fine pattern continues where the reflection breaks.",
      },
    ],
  },
};

const raceArchive = [
  {
    label: "Interlagos",
    date: "13 November 2022",
    title: "The first Grand Prix win",
    result: "P1 · São Paulo Grand Prix",
    image: "1244756554",
    embed: "eu6DnPzITndCmQNDyAiFFg",
    signature: "-ZFD5VeVuIy48PtF1PXDdyc6k9BBhoVHrHNC0frVQtA=",
    height: 396,
    moment: "Russell and Hamilton celebrate their Mercedes one-two on the Interlagos podium.",
    credit: "Nelson Almeida / AFP via Getty Images",
    text: "This is the weekend I keep on the first page. Russell won Saturday’s Sprint, then led Hamilton home on Sunday for his first Grand Prix victory and a Mercedes one-two.",
    url: "https://www.formula1.com/en/latest/article/russell-takes-maiden-victory-as-hamilton-backs-up-mercedes-1-2-in-sao-paulo.212mwanKmfKE9cGauTgjL6",
  },
  {
    label: "Hungaroring",
    date: "30 July 2022",
    title: "Forty-four thousandths",
    result: "1:17.377 · Pole position",
    recordLabel: "Formula 1 qualifying record",
    image: "1411829950",
    embed: "S7Okcm0KSmx9ZVXriG6nfQ",
    signature: "bprqq2LSBb9mG1nOK1MvW7AIjEWa51qVZOT80MaONMM=",
    height: 396,
    moment: "Tom Kristensen presents Russell with the pole-position tyre at the Hungaroring.",
    credit: "Dan Mullan / Getty Images",
    text: "Russell crossed the line at the end of qualifying and took his first F1 pole. Only 0.044 seconds separated the No. 63 Mercedes from Carlos Sainz.",
    url: "https://www.formula1.com/en/results/2022/races/1117/hungary/qualifying",
  },
  {
    label: "Spielberg",
    date: "30 June 2024",
    title: "A second win in Spielberg",
    result: "P1 · Austrian Grand Prix",
    image: "2159947877",
    embed: "zwAAHVzbTHZMYzo4FM8Wdw",
    signature: "NjJzsI9G3pbNgcALDd7F0--7prWOi9vlp0E34fuJFiY=",
    height: 385,
    moment: "Trophy in one hand, fist in the air. Russell on the Red Bull Ring podium.",
    credit: "Clive Rose / Getty Images",
    text: "Verstappen and Norris made contact at Turn 3 on lap 64. Russell took the lead and finished 1.906 seconds ahead of Oscar Piastri, with Carlos Sainz third.",
    url: "https://www.formula1.com/en/results/2024/races/1239/austria/race-result",
  },
  {
    label: "Montréal",
    date: "15 June 2025",
    title: "Sunday from pole",
    result: "P1 · Canadian Grand Prix",
    image: "2220297709",
    embed: "zSpQjYbMQx9EWhTvLrhe2Q",
    signature: "vqNZwIZnWuiDEoJfBlQF2OtxYjACrkcmeuCJfKMY02E=",
    height: 396,
    moment: "Russell raises the winner’s trophy at Circuit Gilles-Villeneuve.",
    credit: "Clive Rose / Getty Images",
    text: "Starting on pole, Russell held the lead into the first corner and won in Montréal ahead of Max Verstappen. Kimi Antonelli joined him on the podium.",
    url: "https://www.formula1.com/en/latest/article/russell-takes-solid-victory-as-piastri-and-norris-collide-late-on-in.2cri9oFCALqhfsbvpqDfBq",
  },
];

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

function control(label, callback, className = "") {
  const button = element("button", className, label);
  button.type = "button";
  button.addEventListener("click", callback);
  return button;
}

function photo(file, alt, className = "") {
  const image = element("img", className);
  image.alt = alt;
  image.src = "./art/" + file + ".webp";
  image.draggable = false;
  return image;
}

function selectors(
  labels,
  select,
  active,
  groupName,
  className = "garage-options",
) {
  const group = element("div", className);
  group.setAttribute("role", "group");
  group.setAttribute("aria-label", groupName);
  const buttons = labels.map((label, index) =>
    control(label, () => select(index)),
  );
  group.append(...buttons);
  function mark(index) {
    buttons.forEach((button, i) =>
      button.setAttribute("aria-pressed", String(i === index)),
    );
  }
  mark(active);
  return { group, mark };
}

function caption(kicker, title, text) {
  const box = element("div", "garage-caption");
  box.setAttribute("aria-live", "polite");
  box.setAttribute("aria-atomic", "true");
  const heading = element("h3", "", title);
  const copy = element("p", "", text);
  box.append(element("small", "garage-setting", kicker), heading, copy);
  return { box, heading, copy };
}

function simulatorLink(view, label) {
  const link = element("a", "garage-report", label);
  link.href = "./giulia/index.html?view=" + view;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  return link;
}

function studyPage(host, key, onEngineActive) {
  const study = studies[key];
  const lens = element("div", "garage-lens");
  const image = photo(study.file, study.alt, "garage-study-image");
  lens.append(image);
  const info = caption("Illustrated material study", study.title, study.intro);
  info.box.append(
    simulatorLink(
      key,
      key === "cockpit" ? "Enter the 3D cockpit" : "Walk around the 3D car",
    ),
  );
  const options = element("div", "garage-options");
  const marks = [];
  const chips = [];
  let active = -1;
  const reset = control(
    "Full view",
    () => {
      const previous = active;
      inspect(-1);
      chips[previous]?.focus({ preventScroll: true });
    },
    "garage-full",
  );
  lens.append(reset);
  const paddle = key === "cockpit" ? paddleBench(lens) : null;
  function inspect(index) {
    active = index === active ? -1 : index;
    const part = study.parts[active];
    if (part) {
      const scale = 2.15;
      // Center a selected feature without uncovering the edge of the image.
      const offset = (percent) =>
        Math.max((1 - scale) * 100, Math.min(0, 50 - percent * scale)) + "%";
      image.style.setProperty("--detail-x", offset(part.x));
      image.style.setProperty("--detail-y", offset(part.y));
      image.style.setProperty("--detail-scale", scale);
    }
    lens.classList.toggle("has-detail", !!part);
    reset.hidden = !part;
    info.heading.textContent = part?.label || study.title;
    info.copy.textContent = part?.text || study.intro;
    marks.forEach((mark, i) => {
      mark.hidden = !!part;
      chips[i].setAttribute("aria-pressed", String(i === active));
    });
    if (paddle && part) paddle.set(false);
  }
  for (const [index, part] of study.parts.entries()) {
    const mark = control(
      "+",
      () => {
        inspect(index);
        reset.focus({ preventScroll: true });
      },
      "garage-marker",
    );
    mark.setAttribute("aria-label", "Inspect " + part.label.toLowerCase());
    mark.title = part.label;
    mark.style.left = part.x + "%";
    mark.style.top = part.y + "%";
    marks.push(mark);
    const chip = control(part.label, () => inspect(index));
    chips.push(chip);
    lens.append(mark);
    options.append(chip);
  }
  inspect(-1);
  if (paddle) {
    const toggle = control("Paddle check", () => {
      if (active >= 0) inspect(-1);
      paddle.set(!paddle.on);
      toggle.setAttribute("aria-pressed", String(paddle.on));
      marks.forEach((mark) => (mark.hidden = paddle.on));
    });
    paddle.toggle = toggle;
    toggle.setAttribute("aria-pressed", "false");
    options.append(toggle);
  }
  host.replaceChildren(lens, options, info.box);
  if (key === "cockpit") {
    const ignition = mountCockpitIgnition(lens, onEngineActive);
    lens.after(ignition.controls);
    ignition.setPlate("study", image);
    return ignition.dispose;
  }
}

function paddleBench(lens) {
  const test = element("div", "garage-paddle-bench");
  const screen = element("output", "garage-dash");
  screen.setAttribute("aria-live", "polite");
  const buttons = [-1, 1].map((delta) => {
    const button = control(
      delta > 0 ? "+" : "−",
      () => setGear(gear + delta),
      "garage-shift",
    );
    button.setAttribute(
      "aria-label",
      delta > 0 ? "Upshift one gear" : "Downshift one gear",
    );
    return button;
  });
  let gear = 1;
  function setGear(n) {
    gear = Math.max(1, Math.min(8, n));
    screen.value = "M" + gear;
    screen.setAttribute("aria-label", "Paddle check, gear " + gear);
    buttons[0].disabled = gear === 1;
    buttons[1].disabled = gear === 8;
  }
  test.append(screen, ...buttons);
  lens.append(test);
  test.hidden = true;
  return {
    get on() {
      return !test.hidden;
    },
    set(on) {
      test.hidden = !on;
      this.toggle?.setAttribute("aria-pressed", String(on));
      setGear(gear);
    },
  };
}

function simulatorPage(host, plates, onEngineActive) {
  const lens = element("div", "garage-lens garage-simulator");
  const info = caption("From the simulator", "", "");
  const link = simulatorLink("flow", "Open this view in the lab");
  const captureSwitch = control("View 3D capture", () => showCockpit(!capture), "garage-report garage-capture-switch");
  info.box.append(captureSwitch, link);
  let capture = false, trip = false, ignition;
  const driverImage = element("img");
  driverImage.draggable = false;
  const electronics = element("img", "garage-connect-screen");
  electronics.alt = "";
  electronics.setAttribute("aria-hidden", "true");
  const displaySwitch = control("Show trip display", () => {
    trip = !trip;
    showCockpit(capture);
  }, "garage-full");
  function showCockpit(useCapture) {
    capture = useCapture;
    const frameName = capture ? (trip ? "trip" : "cabin") : "driver-render";
    const frameUrl = "./art/giulia-" + frameName + ".webp";
    if (driverImage.getAttribute("src") !== frameUrl) driverImage.src = frameUrl;
    driverImage.alt = (capture ? "3D model capture" : "Cockpit material rendering") +
      " from the driver's seat, with the flat-bottom steering wheel, twin gauges and " +
      (trip ? "parked vehicle information." : "the Monza navigation map.");
    if (!capture) electronics.src = "./art/giulia-connect-" + (trip ? "trip" : "navigation") + ".webp";
    electronics.hidden = capture;
    displaySwitch.textContent = trip ? "Show navigation" : "Show trip display";
    captureSwitch.textContent = capture ? "View material rendering" : "View 3D capture";
    info.box.firstChild.textContent = (capture ? "3D model capture" : "Illustrated material rendering") + " · Driver’s seat";
    if (lens.firstElementChild !== driverImage) lens.replaceChildren(driverImage, electronics, displaySwitch);
    if (!ignition) {
      ignition = mountCockpitIgnition(lens, onEngineActive);
      lens.after(ignition.controls);
    }
    ignition.setPlate(capture ? "capture" : "rendering", driverImage);
  }
  const rangeLabel = element("label", "garage-compare");
  const range = element("input");
  range.type = "range";
  range.min = "0";
  range.max = "100";
  range.value = "53";
  range.setAttribute("aria-label", "Amount of pressure plate shown");
  rangeLabel.append(
    element("span", "", "Airflow"),
    range,
    element("span", "", "Pressure"),
  );
  const frames = [plates[0], ...plates.slice(2)];
  const picker = selectors(
    ["Aero comparison", ...frames.slice(1).map((f) => f.label)],
    select,
    0,
    "Simulator captures",
  );
  function updateComparison() {
    lens.style.setProperty("--comparison", range.value + "%");
    const view = Number(range.value) > 50 ? "pressure" : "flow";
    link.href = "./giulia/index.html?view=" + view;
  }
  function select(index) {
    const frame = frames[index];
    const cabin = frame.file === "cabin";
    if (!cabin) {
      ignition?.dispose();
      ignition = null;
      lens.replaceChildren(photo("giulia-" + frame.file, frame.alt));
    }
    rangeLabel.hidden = index !== 0;
    captureSwitch.hidden = !cabin;
    if (index === 0) {
      const pressure = photo(
        "giulia-" + plates[1].file,
        plates[1].alt,
        "garage-pressure",
      );
      lens.append(pressure, element("i", "garage-divider"));
      updateComparison();
    } else {
      const view = frame.file === "cabin" ? "cockpit" : frame.file;
      link.href = "./giulia/index.html?view=" + view;
    }
    info.heading.textContent = frame.title;
    info.copy.textContent = frame.caption;
    info.box.firstChild.textContent = "Simulator capture · " + frame.setting;
    if (cabin) showCockpit(capture);
    picker.mark(index);
  }
  range.addEventListener("input", updateComparison);
  select(0);
  host.replaceChildren(lens, rangeLabel, picker.group, info.box);
  return () => ignition?.dispose();
}

function tributePage(host) {
  const figure = element("figure", "garage-archive");
  const frame = element("iframe", "garage-race-photo");
  const note = element("figcaption", "garage-photo-note");
  const moment = element("span");
  const credit = element("a");
  credit.target = "_blank";
  credit.rel = "noopener noreferrer";
  note.append(moment, credit);
  figure.append(frame, note);
  const info = caption("", "", "");
  const report = element("a", "garage-report");
  report.target = "_blank";
  report.rel = "noopener noreferrer";
  info.box.append(report);
  const picker = selectors(
    raceArchive.map((r) => r.label),
    select,
    0,
    "Race archive",
  );
  function select(index) {
    const record = raceArchive[index];
    const params = new URLSearchParams({
      et: record.embed,
      tld: "com",
      sig: record.signature,
      caption: "false",
      ver: "2",
    });
    // Signed URLs from Getty's oEmbed endpoint retain the publisher's viewer and credits.
    const viewer = "https://embed.gettyimages.com/embed/" + record.image + "?" + params;
    if (frame.src !== viewer) frame.src = viewer;
    frame.title = record.moment;
    frame.style.aspectRatio = "594 / " + record.height;
    moment.textContent = record.moment;
    credit.textContent = "Photograph by " + record.credit;
    credit.href = "https://www.gettyimages.com/detail/" + record.image;
    info.box.firstChild.textContent = record.date + " · " + record.result;
    info.heading.textContent = record.title;
    info.copy.textContent = record.text;
    report.textContent = record.recordLabel || "Formula 1 race record";
    report.href = record.url;
    picker.mark(index);
  }
  select(0);
  host.replaceChildren(picker.group, figure, info.box);
}

export function showGaragePlates(
  container,
  plates,
  initialChapter = "exterior",
  onEngineActive = () => {},
) {
  const pages = ["exterior", "cockpit", "simulator", "russell"];
  const body = element("section", "garage-page");
  const picker = selectors(
    ["Exterior", "Cockpit", "Simulator", "Russell 63"],
    select,
    0,
    "Garage chapters",
    "garage-chapters",
  );
  let leaveChapter;
  function select(index) {
    leaveChapter?.();
    const chapter = pages[index];
    picker.mark(index);
    body.setAttribute("aria-label", picker.group.children[index].textContent);
    if (chapter === "simulator") leaveChapter = simulatorPage(body, plates, onEngineActive);
    else if (chapter === "russell") leaveChapter = tributePage(body);
    else leaveChapter = studyPage(body, chapter, onEngineActive);
  }
  select(Math.max(0, pages.indexOf(initialChapter)));
  container.replaceChildren(picker.group, body);
  return () => leaveChapter?.();
}

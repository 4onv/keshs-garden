export { fieldStops } from "./stops.js";

import { showGaragePlates } from "./garage-book.js";

const models = {
  pip: {
    orbit: "10deg 79deg auto",
    target: "0m 1.46m 0m",
    alt: "Pip in a green scarf and leather satchel, with a brass star hanging from a leafy sprout.",
  },
  mica: {
    orbit: "3deg 82deg auto",
    target: "0m 1.63m 0m",
    alt: "Mica the sky moth with feathery antennae, painted wings and a buttercup.",
  },
  harbor: {
    orbit: "26deg 70deg auto",
    target: "0m 0.8m 0m",
    alt: "The floating observatory in miniature, including the telescope, garden, and Pip’s deck.",
  },
};

function setProjectLink(anchor, url) {
  anchor.hidden = !url;
  if (url) {
    anchor.href = url;
    anchor.target = "_blank";
    anchor.rel = "noopener noreferrer";
  } else {
    anchor.removeAttribute("href");
  }
}

export function mountFieldNotes(dialog, { onClose, onForegroundActive }) {
  const plate = dialog.querySelector("#plate");
  const action = dialog.querySelector("#folio-action");
  const titleNode = dialog.querySelector("#folio-title");
  const kickerNode = dialog.querySelector("#folio-kicker");
  const storyNode = dialog.querySelector("#folio-story");
  const meta = dialog.querySelector("#folio-meta");
  const tagList = dialog.querySelector("#project-tags");
  const liveLink = dialog.querySelector("#project-link");
  const sourceLink = dialog.querySelector("#source-link");
  const linkRow = document.createElement("div");
  linkRow.className = "folio-links";
  action.before(linkRow);
  linkRow.append(liveLink, sourceLink);

  let revision = 0, leaveExhibit;
  async function loadModel(key, poster, ticket) {
    const current = () =>
      ticket === revision && dialog.open && plate.contains(poster);
    try {
      await import("./assets/model-viewer.min.js");
      if (!current()) return;
      const settings = models[key];
      const viewer = document.createElement("model-viewer");
      viewer.inert = true;
      viewer.setAttribute("aria-hidden", "true");
      viewer.className = "folio-viewer";
      for (const [name, value] of Object.entries({
        src: "./models/" + key + ".glb",
        alt: settings.alt,
        "camera-controls": "",
        "interaction-prompt": "none",
        "camera-orbit": settings.orbit,
        "camera-target": settings.target,
        "shadow-intensity": ".55",
        exposure: "1.04",
        "touch-action": "pan-y",
        loading: "eager",
      }))
        viewer.setAttribute(name, value);
      viewer.addEventListener(
        "load",
        () => {
          if (!current()) return;
          viewer.inert = false;
          viewer.removeAttribute("aria-hidden");
          poster.setAttribute("aria-hidden", "true");
          plate.classList.add("model-ready");
        },
        { once: true },
      );
      viewer.addEventListener(
        "error",
        () => {
          if (!current()) return;
          plate.classList.remove("model-ready");
          poster.removeAttribute("aria-hidden");
          viewer.remove();
        },
        { once: true },
      );
      plate.append(viewer);
    } catch {
      // The still render remains available when a browser cannot load the viewer.
    }
  }

  function show({
    kicker,
    title,
    story,
    foot = "",
    model,
    cover,
    alt = "",
    imageFit = "cover",
    actionText,
    act,
    url,
    repoUrl,
    tags = [],
    plates,
    garageChapter,
    studioChapter,
  }) {
    const ticket = ++revision;
    leaveExhibit?.();
    leaveExhibit = null;
    plate.removeAttribute("aria-busy");
    const hasModel = Object.hasOwn(models, model);
    titleNode.textContent = title;
    kickerNode.textContent = kicker || "";
    kickerNode.hidden = !kicker;
    storyNode.textContent = story || "";
    meta.textContent = foot;
    meta.hidden = !foot;
    action.textContent = actionText || "";
    action.hidden = !actionText;
    action.onclick = act || null;
    setProjectLink(liveLink, url);
    liveLink.textContent = studioChapter ? "Open full typing console" : plates ? "Open the simulator" : "Visit project";
    setProjectLink(sourceLink, repoUrl);
    linkRow.hidden = !url && !repoUrl;
    const labels = Array.isArray(tags)
      ? tags.filter((t) => typeof t === "string" && t.trim())
      : [];
    tagList.replaceChildren(
      ...labels.map((label) => {
        const item = document.createElement("li");
        item.textContent = label.trim();
        return item;
      }),
    );
    tagList.hidden = !labels.length;
    tagList.setAttribute("aria-label", "Project tags");
    plate.classList.remove("model-ready");
    const image = new Image();
    image.alt = hasModel ? models[model].alt : alt;
    image.className = hasModel ? "folio-poster" : "illustration";
    if (!hasModel && imageFit === "contain") image.classList.add("fit-project");
    if (hasModel || cover)
      image.src = hasModel ? "./models/" + model + ".webp" : cover;
    dialog.classList.toggle("garage-folio", Boolean(plates));
    dialog.classList.toggle("studio-folio", Boolean(studioChapter));
    dialog.setAttribute("aria-labelledby", "folio-title");
    if (studioChapter) {
      plate.replaceChildren();
      plate.setAttribute("aria-busy", "true");
      import("./type-studio.js").then(({ mountTypeStudio }) => {
        if (ticket !== revision || !dialog.open) return;
        leaveExhibit = mountTypeStudio(plate, studioChapter, onForegroundActive);
        dialog.setAttribute("aria-labelledby", "type-studio-title");
        plate.removeAttribute("aria-busy");
      }).catch(() => {
        if (ticket !== revision || !dialog.open) return;
        dialog.classList.remove("studio-folio");
        plate.removeAttribute("aria-busy");
        plate.replaceChildren(image);
      });
    } else if (plates) leaveExhibit = showGaragePlates(plate, plates, garageChapter, onForegroundActive);
    else plate.replaceChildren(image);
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
    if (hasModel) loadModel(model, image, ticket);
  }
  dialog.addEventListener("close", () => {
    if (dialog.open) return;
    revision++;
    leaveExhibit?.();
    leaveExhibit = null;
    plate.removeAttribute("aria-busy");
    plate.classList.remove("model-ready");
    plate.replaceChildren();
    onClose();
  });
  return { show, close: () => dialog.close() };
}

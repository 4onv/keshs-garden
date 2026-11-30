import { fieldStops } from "./stops.js";
import { garagePlates } from "./garage-book.js";

// Replace null with a project when you are ready to display it.
// Required fields: title, description. Optional: url, repoUrl, image, imageAlt, tags.
// Store local project images under public/art and use "./art/filename.webp".
const projects = {
  observatory: null,
  glasshouse: null,
  "sky-post": null,
  cloudmill: {
    title: "Giulia Aero Lab",
    description: "I built a virtual wind tunnel for the Alfa Romeo Giulia Quadrifoglio. Open the lab to orbit the body, lift the bonnet or take the driver’s seat.\n\nI’d park this Alfa beside a Corvette C8 and a Maserati Stradale. On race weekends, the No. 63 board comes out for George Russell.",
    url: "./giulia/index.html",
    plates: garagePlates,
    repoUrl: "https://github.com/4onv/giulia-aero-lab",
  },
  "kiln-house": {
    title: "TypeLabz",
    description: "I built TypeLabz to find out why I type faster on one side of the keyboard. It times each pair of letters and shows where I hesitate.\n\nTry a passage, replay it one key at a time, then practice a tricky pair in fresh words.",
    image: "./art/typelabz-preview.webp",
    imageAlt: "The TypeLabz typing console with its Keytrace logo and keyboard map.",
    tags: ["Typing", "Keyboard analytics", "Replay"],
    url: "./typelabz/index.html",
    repoUrl: "https://github.com/4onv/TypeLabz",
  },
  "echo-garden": null,
};

export const islands = fieldStops.map((stop) => ({
  ...stop,
  project: projects[stop.id] ?? null,
}));

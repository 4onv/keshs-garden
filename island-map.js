export function mountIslandMap(dialog, islands) {
  const chart = dialog.querySelector("#survey-chart");
  const directory = dialog.querySelector("#island-directory");
  const entries = islands.map((island, index) => {
    const number = String(index + 1).padStart(2, "0");
    function link(className) {
      const anchor = document.createElement("a");
      anchor.className = className;
      anchor.href = "#island/" + island.id;
      anchor.dataset.island = island.id;
      return anchor;
    }
    const pin = link("survey-pin");
    pin.style.left = island.mapPoint[0] + "%";
    pin.style.top = island.mapPoint[1] + "%";
    pin.textContent = number;
    pin.title = island.name;
    pin.setAttribute("aria-label", "Visit " + island.name);
    chart.append(pin);

    const row = link("survey-row");
    const numeral = document.createElement("span");
    numeral.className = "survey-number";
    numeral.textContent = number;
    numeral.setAttribute("aria-hidden", "true");
    const label = document.createElement("span");
    const name = document.createElement("strong");
    name.textContent = island.name;
    const detail = document.createElement("small");
    detail.textContent = island.project?.title || island.mapCaption;
    label.append(name, detail);
    row.append(numeral, label);
    const li = document.createElement("li");
    li.append(row);
    directory.append(li);
    for (const target of [row, pin]) {
      for (const event of ["pointerenter", "focus"])
        target.addEventListener(event, () => highlight(true));
      for (const event of ["pointerleave", "blur"])
        target.addEventListener(event, () => highlight(false));
    }
    function highlight(value) {
      row.classList.toggle("emphasized", value);
      pin.classList.toggle("emphasized", value);
    }
    return { pin, row };
  });
  return {
    mark(place, islandIndex) {
      entries.forEach(({ pin, row }, index) => {
        for (const element of [pin, row]) {
          if (place === "island" && index === islandIndex)
            element.setAttribute("aria-current", "location");
          else element.removeAttribute("aria-current");
        }
      });
      for (const button of dialog.querySelectorAll("[data-destination]")) {
        if (button.dataset.destination === place)
          button.setAttribute("aria-current", "location");
        else button.removeAttribute("aria-current");
      }
    },
  };
}

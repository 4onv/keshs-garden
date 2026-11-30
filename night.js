import { zodiac } from "./night-zodiac.js";

const TAU = Math.PI * 2;
const RAD = Math.PI / 180;
const initialPitch = 13 * RAD;
const limit = (number, min, max) => Math.max(min, Math.min(max, number));
const wrap = (angle) => Math.atan2(Math.sin(angle), Math.cos(angle));

// The angular offsets describe real positions on the celestial sphere.
const figures = {
  "observatory": {
    color: [255, 216, 145],
    stars: [
      [-35, 2],
      [-9, -14],
      [-6, -9],
      [25, -31],
      [34, -17],
      [3, 3],
      [-2, -3],
      [-28, 13],
      [-35, 14],
      [-40, 6],
      [-6, 9],
      [-25, 38],
      [-4, 14],
      [15, 36],
      [-4, 37],
    ],
    paths: [
      [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 0],
      [1, 6],
      [2, 5],
      [0, 7],
      [5, 10, 12],
      [11, 12, 13],
      [12, 14],
    ],
  },
  "glasshouse": {
    color: [178, 242, 214],
    stars: [
      [0, 1],
      [-14, -2],
      [-22, -12],
      [-16, -24],
      [-5, -20],
      [-7, -32],
      [1, -40],
      [11, -33],
      [10, -21],
      [22, -26],
      [31, -17],
      [24, -7],
      [13, -5],
      [17, 9],
      [7, 15],
      [0, 6],
      [-8, 15],
      [-19, 11],
      [-18, 3],
      [-5, 24],
      [-8, 40],
      [-24, 19],
      [-18, 31],
      [9, 19],
      [-1, 31],
    ],
    paths: [
      [0, 1, 2, 3, 4, 0],
      [4, 5, 6, 7, 8, 0],
      [8, 9, 10, 11, 12, 0],
      [12, 13, 14, 15, 0],
      [15, 16, 17, 18, 1],
      [0, 19, 20],
      [19, 21, 22, 20],
      [19, 23, 24, 20],
    ],
  },
  "sky-post": {
    color: [255, 190, 192],
    stars: [
      [-42, -4],
      [39, -31],
      [19, 23],
      [-5, 9],
      [-14, 25],
      [-17, 1],
      [-21, 18],
      [-33, 27],
      [-42, 25],
    ],
    paths: [
      [0, 1, 2, 3, 4, 5, 0],
      [5, 1, 3],
      [4, 6],
      [6, 7, 8],
    ],
  },
  "cloudmill": {
    // Four heart-shaped leaflets grow from the same star. The last path is the stem.
    description: "Alfa Romeo’s Quadrifoglio, a green four-leaf clover with a curved stem.",
    color: [157, 241, 171],
    stars: [
      [0, -4],
      [-5, -22], [-12, -34], [-21, -35], [-26, -29], [-24, -22], [-33, -24], [-38, -17], [-34, -9],
      [4, -22], [12, -35], [21, -36], [26, -29], [24, -22], [33, -24], [38, -17], [34, -9],
      [20, 0], [33, 6], [35, 15], [30, 21], [22, 18], [24, 27], [18, 32], [10, 29],
      [-5, 13], [-10, 27], [-18, 32], [-24, 27], [-22, 19], [-31, 21], [-36, 14], [-32, 5],
      [2, 12], [1, 26], [-3, 37], [-10, 45],
    ],
    paths: [
      [0, 1, 2, 3, 4, 5, 6, 7, 8, 0],
      [0, 9, 10, 11, 12, 13, 14, 15, 16, 0],
      [0, 17, 18, 19, 20, 21, 22, 23, 24, 0],
      [0, 25, 26, 27, 28, 29, 30, 31, 32, 0],
      [0, 33, 34, 35, 36],
    ],
  },
  "kiln-house": {
    description: "Keytrace, the TypeLabz logo: two stepped pulses of sage starlight ending at a copper cursor.",
    color: [166, 215, 184],
    starColor: "#d6f4db",
    brightNodes: [0, 2, 5, 6],
    flareNode: 6,
    cursorColor: "#f0bc89",
    // Center the logo's 64-unit artwork on the constellation's sky position.
    stars: [
      [5, 45], [15, 45], [15, 29], [26, 29], [26, 45],
      [37, 45], [37, 13], [48, 13], [48, 32], [58, 32],
    ].map(([x, y]) => [(x - 32) * 1.5, (y - 32) * 1.5]),
    paths: [[0, 1, 2, 3, 4, 5, 6, 7, 8, 9]],
  },
  "echo-garden": {
    color: [205, 199, 255],
    stars: [
      [-28, -29],
      [-21, -22],
      [-18, -9],
      [-23, 8],
      [-17, 23],
      [0, 34],
      [17, 23],
      [23, 8],
      [18, -9],
      [21, -22],
      [28, -29],
      [-19, -17],
      [19, -17],
      [-12, 13],
      [-7, 23],
      [0, 27],
      [7, 23],
      [12, 13],
      [-12, -17],
      [-6, -17],
      [0, -17],
      [6, -17],
      [12, -17],
    ],
    paths: [
      [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
      [11, 12],
      [18, 13],
      [19, 14],
      [20, 15],
      [21, 16],
      [22, 17],
    ],
  },
};

function direction(yaw, pitch) {
  const cosine = Math.cos(pitch);
  return [Math.sin(yaw) * cosine, Math.sin(pitch), Math.cos(yaw) * cosine];
}

function seededStars(count) {
  let seed = 6943;
  const random = () => {
    seed = (1664525 * seed + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  // A separate polar cap keeps stars round where the painted panorama converges.
  return Array.from({ length: count + 360 }, (_, index) => ({
    position: direction(
      random() * TAU,
      Math.asin(
        index < count ? 0.045 + random() * 0.955 : 0.86 + random() * 0.14,
      ),
    ),
    size: 0.38 + random() ** 3 * 1.35,
    phase: random() * TAU,
    speed: 0.5 + random() * 1.4,
  }));
}

function make(tag, className, text) {
  const node = document.createElement(tag);
  node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

// Every bearing samples the same panorama, including the meridian where longitude wraps.
const vertexSource = `
  attribute vec2 corner;
  varying vec2 plane;
  void main() { plane = corner; gl_Position = vec4(corner, 0., 1.); }
`;
const fragmentSource = `
  precision highp float;
  varying vec2 plane;
  uniform sampler2D surroundings;
  uniform vec2 halfView;
  uniform vec4 bearing;
  void main() {
    float sy = bearing.x, cy = bearing.y, sp = bearing.z, cp = bearing.w;
    vec3 right = vec3(cy, 0., -sy);
    vec3 up = vec3(-sy*sp, cp, -cy*sp);
    vec3 forward = vec3(sy*cp, sp, cy*cp);
    vec3 ray = normalize(forward + right*plane.x*halfView.x + up*plane.y*halfView.y);
    vec2 sphereUV = vec2(.5 + atan(ray.x,ray.z)/6.2831853, .5 + asin(ray.y)/3.14159265);
    vec3 landscape = texture2D(surroundings, sphereUV).rgb;
    gl_FragColor = vec4(landscape, 1.);
  }
`;

function createPanorama(canvas, textureImage) {
  const gl = canvas.getContext("webgl", {
    alpha: false,
    antialias: false,
    depth: false,
    powerPreference: "low-power",
  });
  if (!gl) return null;
  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, vertexSource],
    [gl.FRAGMENT_SHADER, fragmentSource],
  ]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
    gl.STATIC_DRAW,
  );
  const corner = gl.getAttribLocation(program, "corner");
  gl.enableVertexAttribArray(corner);
  gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texImage2D(
    gl.TEXTURE_2D,
    0,
    gl.RGBA,
    gl.RGBA,
    gl.UNSIGNED_BYTE,
    textureImage,
  );
  gl.uniform1i(gl.getUniformLocation(program, "surroundings"), 0);
  const angles = gl.getUniformLocation(program, "bearing");
  const halfView = gl.getUniformLocation(program, "halfView");
  return (yaw, pitch, tangent, aspect) => {
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform4f(
      angles,
      Math.sin(yaw),
      Math.cos(yaw),
      Math.sin(pitch),
      Math.cos(pitch),
    );
    gl.uniform2f(halfView, tangent * aspect, tangent);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };
}

export function mountNight(container, { onSelect, onDiscovery, islands }) {
  const world = make("div", "night-expanse");
  world.tabIndex = 0;
  world.setAttribute("role", "region");
  world.setAttribute(
    "aria-label",
    "Project constellations. Drag to look around the night sky, or use the left and right arrow keys to find a constellation.",
  );
  const fallback = make("div", "night-landscape");
  const globe = make("canvas", "night-sphere");
  const ink = make("canvas", "night-ink");
  for (const decorative of [fallback, globe, ink])
    decorative.setAttribute("aria-hidden", "true");
  const compass = make("div", "night-compass");
  compass.setAttribute("aria-hidden", "true");
  const bearing = make("span", "night-bearing");
  compass.append(make("i", "night-pin"), bearing);
  const selectors = make("div", "night-selector");
  selectors.setAttribute("role", "group");
  selectors.setAttribute("aria-label", "Constellation navigation");
  function navButton(label, glyph) {
    const button = make("button", "night-step", glyph);
    button.type = "button";
    button.setAttribute("aria-label", label);
    button.title = label;
    return button;
  }
  const previous = navButton("Previous constellation", "‹");
  const next = navButton("Next constellation", "›");
  const count = make("span", "night-count");
  count.setAttribute("aria-live", "polite");
  selectors.append(previous, count, next);
  world.append(fallback, globe, ink, compass, selectors);
  function locus(title, motif, yaw, pitch, isSign = false) {
    const button = make(
      "button",
      "night-locus" + (isSign ? " night-sign" : ""),
    );
    button.type = "button";
    button.hidden = true;
    button.setAttribute(
      "aria-label",
      (isSign ? "Read the sky note for " : "Explore ") + title,
    );
    if (!isSign && motif.description)
      button.setAttribute("aria-description", motif.description);
    const label = make("span", "night-caption", title);
    button.append(label, make("span", "night-caption-rule"));
    button.style.setProperty("--locus-color", motif.color.join(", "));
    world.append(button);
    return { motif, button, label, title, yaw, pitch, isSign };
  }
  const legends = islands.map((island, index) =>
    locus(
      island.project?.title || island.name,
      figures[island.id],
      (index * TAU) / islands.length,
      (19 + Math.sin(index * 2.47) * 4) * RAD,
    ),
  );
  const signs = zodiac.map((sign, index) =>
    locus(
      sign.title,
      { ...sign, color: [222, 220, 242] },
      (index * 30 + 17) * RAD,
      (index % 2 ? 62 : 46) * RAD,
      true,
    ),
  );
  const patterns = [...legends, ...signs];
  const notesIndex = make("div", "night-index");
  const notesToggle = make("button", "night-index-toggle", "Sky notes");
  notesToggle.type = "button";
  notesToggle.setAttribute("aria-controls", "zodiac-index");
  notesToggle.setAttribute("aria-expanded", "false");
  const panel = make("div", "night-index-panel");
  panel.id = "zodiac-index";
  panel.setAttribute("role", "group");
  panel.setAttribute("aria-label", "Locate a zodiac constellation");
  panel.hidden = true;
  panel.append(make("p", "night-index-heading", "Find a constellation"));
  panel.append(
    make(
      "p",
      "night-index-dedication",
      "I’ve always loved star signs. Pick one below, then select its stars to read my note. — me",
    ),
  );
  const signList = make("div", "night-sign-list");
  zodiac.forEach((sign, i) => {
    const pick = make("button", "night-pick", sign.title);
    pick.type = "button";
    pick.addEventListener("click", () => {
      closeIndex(false);
      world.focus({ preventScroll: true });
      locateSign(i, true);
    });
    signList.append(pick);
    signs[i].button.addEventListener("click", (event) => {
      if (event.detail !== 0 && performance.now() < suppressClick) return;
      onDiscovery?.({
        id: "zodiac-" + sign.id,
        title: sign.title,
        description: sign.description,
        detail: sign.detail,
      });
    });
  });
  panel.append(signList);
  notesIndex.append(notesToggle, panel);
  world.append(notesIndex);
  function openIndex() {
    panel.hidden = false;
    notesToggle.setAttribute("aria-expanded", "true");
    signList.firstElementChild.focus({ preventScroll: true });
  }
  function closeIndex(restoreFocus) {
    if (panel.hidden) return;
    panel.hidden = true;
    notesToggle.setAttribute("aria-expanded", "false");
    if (restoreFocus) notesToggle.focus({ preventScroll: true });
  }
  notesToggle.addEventListener("click", () =>
    panel.hidden ? openIndex() : closeIndex(true),
  );
  world.addEventListener("pointerdown", (event) => {
    if (!notesIndex.contains(event.target)) closeIndex(false);
  });
  container.append(world);
  const ctx = ink.getContext("2d");
  const stars = seededStars(960);
  const media = matchMedia("(prefers-reduced-motion: reduce)");
  const textureURL = "./art/star-sea-sphere.webp";
  let textures,
    panorama,
    loading = false;
  const wisp = new Image();
  let running = false,
    frame = 0,
    lastTime = 0,
    lastPaint = 0,
    lastIndex = -1;
  let width = 1,
    height = 1,
    ratio = 1,
    tangent = 0.6;
  let yaw = 0,
    pitch = initialPitch,
    target = null,
    pointer = null;
  let speedYaw = 0,
    speedPitch = 0,
    suppressClick = 0,
    dirty = true;

  function closest() {
    let best = 0;
    for (let index = 1; index < legends.length; index++) {
      if (
        Math.abs(wrap(legends[index].yaw - yaw)) <
        Math.abs(wrap(legends[best].yaw - yaw))
      )
        best = index;
    }
    return best;
  }
  function loadTextures() {
    if (loading) return;
    loading = true;
    world.classList.add("has-night-art");
    wisp.src = "./art/star-sea-wisp.webp";
    const image = new Image();
    image.onload = () => {
      textures = image;
      panorama = createPanorama(globe, image);
      dirty = true;
      if (running) paint(performance.now());
    };
    image.onerror = () => {
      loading = false;
    };
    image.src = textureURL;
  }
  globe.addEventListener("webglcontextlost", (event) => {
    event.preventDefault();
    panorama = null;
    globe.classList.remove("is-ready");
    dirty = true;
  });
  globe.addEventListener("webglcontextrestored", () => {
    panorama = textures && createPanorama(globe, textures);
    dirty = true;
  });
  function resize() {
    if (!world.clientWidth || !world.clientHeight) return;
    width = world.clientWidth;
    height = world.clientHeight;
    ratio = Math.min(
      devicePixelRatio || 1,
      1.6,
      2300 / Math.max(width, height),
    );
    for (const canvas of [globe, ink]) {
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
    }
    tangent = width < height ? 0.55 : 0.57;
    dirty = true;
  }
  new ResizeObserver(resize).observe(world);

  function aimAt(item, index, focusWhenLocated = false) {
    target = {
      index,
      yaw: item.yaw,
      pitch: item.pitch - (item.isSign ? 2 : 7) * RAD,
      focusButton: focusWhenLocated ? item.button : null,
    };
    speedYaw = 0;
    speedPitch = 0;
    if (media.matches) {
      yaw = target.yaw;
      pitch = target.pitch;
      target = null;
      dirty = true;
      if (running) paint(performance.now());
      if (focusWhenLocated) item.button.focus({ preventScroll: true });
    }
  }
  function goTo(index) {
    if (!legends.length) return;
    const n = ((index % legends.length) + legends.length) % legends.length;
    aimAt(legends[n], n);
  }
  function locateSign(index, focusWhenLocated = false) {
    if (!Number.isInteger(index) || !signs[index]) return;
    aimAt(signs[index], undefined, focusWhenLocated);
  }
  const cycle = (step) => goTo((target?.index ?? closest()) + step);
  previous.addEventListener("click", () => cycle(-1));
  next.addEventListener("click", () => cycle(1));
  for (const [index, { button }] of legends.entries()) {
    button.addEventListener("click", (event) => {
      if (event.detail !== 0 && performance.now() < suppressClick) return;
      onSelect(index);
    });
  }
  function keydown(event) {
    if (
      !running ||
      event.defaultPrevented ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      document.querySelector("dialog[open]")
    )
      return;
    if (!panel.hidden) {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        closeIndex(true);
      }
      return;
    }
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    event.stopPropagation();
    cycle(event.key === "ArrowRight" ? 1 : -1);
  }
  window.addEventListener("keydown", keydown, true);
  world.addEventListener("pointerdown", (event) => {
    if (
      !running ||
      event.button !== 0 ||
      event.target.closest(".night-selector,.night-index") ||
      pointer
    )
      return;
    pointer = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      dx: 0,
      dy: 0,
      last: performance.now(),
      drag: false,
    };
    target = null;
    speedYaw = 0;
    speedPitch = 0;
  });
  world.addEventListener("pointermove", (event) => {
    if (!pointer || pointer.id !== event.pointerId) return;
    const now = performance.now();
    const dx = event.clientX - pointer.x,
      dy = event.clientY - pointer.y;
    pointer.dx += dx;
    pointer.dy += dy;
    if (!pointer.drag && Math.hypot(pointer.dx, pointer.dy) > 6) {
      pointer.drag = true;
      world.setPointerCapture(event.pointerId);
      world.classList.add("is-dragging");
    }
    if (pointer.drag) {
      event.stopPropagation();
      if (event.cancelable) event.preventDefault();
      const gain = (2 * tangent) / height;
      yaw = wrap(yaw - dx * gain);
      pitch = limit(pitch + dy * gain, -9 * RAD, 64 * RAD);
      const elapsed = Math.max(0.012, (now - pointer.last) / 1000);
      speedYaw = limit((-dx * gain) / elapsed, -1.9, 1.9);
      speedPitch = limit((dy * gain) / elapsed, -0.7, 0.7);
      dirty = true;
    }
    pointer.x = event.clientX;
    pointer.y = event.clientY;
    pointer.last = now;
  });
  function endDrag(event) {
    if (!pointer || pointer.id !== event.pointerId) return;
    if (pointer.drag) {
      event.stopPropagation();
      suppressClick = performance.now() + 350;
      if (media.matches || performance.now() - pointer.last > 100) {
        speedYaw = 0;
        speedPitch = 0;
      }
      if (world.hasPointerCapture(pointer.id))
        world.releasePointerCapture(pointer.id);
    }
    pointer = null;
    world.classList.remove("is-dragging");
  }
  world.addEventListener("pointerup", endDrag);
  world.addEventListener("pointercancel", endDrag);
  world.addEventListener("pointerleave", () => {
    if (pointer && !pointer.drag) pointer = null;
  });
  world.addEventListener(
    "wheel",
    (event) => {
      if (event.ctrlKey || !running || panel.contains(event.target)) return;
      event.preventDefault();
      event.stopPropagation();
      target = null;
      const unit =
        event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? height : 1;
      yaw = wrap(yaw + event.deltaX * unit * 0.0026);
      pitch = limit(pitch - event.deltaY * unit * 0.0018, -9 * RAD, 64 * RAD);
      dirty = true;
    },
    { passive: false },
  );

  function paint(now) {
    if (!ctx || !running) return;
    if (dirty) {
      if (panorama) {
        panorama(yaw, pitch, tangent, width / height);
        globe.classList.add("is-ready");
      } else {
        const focal = height / (2 * tangent);
        const skyWidth = TAU * focal;
        const skyHeight = Math.PI * focal;
        const u = 0.5 + wrap(yaw) / TAU;
        const v = 0.5 - pitch / Math.PI;
        const yOffset = limit(
          height / 2 - v * skyHeight,
          height - skyHeight,
          0,
        );
        fallback.style.backgroundSize = skyWidth + "px " + skyHeight + "px";
        fallback.style.backgroundPosition =
          width / 2 - u * skyWidth + "px " + yOffset + "px";
      }
      const degrees = ((Math.round(yaw / RAD) % 360) + 360) % 360;
      bearing.textContent =
        ["N", "NE", "E", "SE", "S", "SW", "W", "NW"][
          Math.round(degrees / 45) % 8
        ] +
        "  " +
        String(degrees).padStart(3, "0") +
        "°";
    }
    const current = closest();
    if (lastIndex !== current && legends[current]) {
      count.textContent =
        String(current + 1).padStart(2, "0") +
        " / " +
        String(legends.length).padStart(2, "0");
      count.setAttribute(
        "aria-label",
        legends[current].title +
          ", constellation " +
          (current + 1) +
          " of " +
          legends.length,
      );
      lastIndex = current;
    }
    const sy = Math.sin(yaw),
      cy = Math.cos(yaw),
      sp = Math.sin(pitch),
      cp = Math.cos(pitch);
    const focal = height / (2 * tangent);
    function project(vector) {
      const horizontal = sy * vector[0] + cy * vector[2];
      const z = sp * vector[1] + cp * horizontal;
      if (z < 0.05) return null;
      return {
        x: width * 0.5 + ((cy * vector[0] - sy * vector[2]) * focal) / z,
        y: height * 0.5 - ((cp * vector[1] - sp * horizontal) * focal) / z,
        z,
      };
    }
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, width, height);
    const time = media.matches ? 4 : now / 1000;
    if (wisp.complete && wisp.naturalWidth) {
      const cloud = project(
        direction(-0.655 + Math.sin(time * 0.022) * 0.026, -0.17),
      );
      if (cloud) {
        const size = Math.min(focal * 0.66, 670) / cloud.z;
        ctx.globalAlpha = 0.2;
        ctx.drawImage(
          wisp,
          cloud.x - size / 2,
          cloud.y - size / 7,
          size,
          size / 3,
        );
        ctx.globalAlpha = 1;
      }
    }
    ctx.fillStyle = "#fff4d2";
    for (const star of stars) {
      const p = project(star.position);
      if (!p || p.x < 0 || p.y < 0 || p.x > width || p.y > height) continue;
      ctx.globalAlpha =
        0.38 + 0.38 * (0.5 + 0.5 * Math.sin(time * star.speed + star.phase));
      ctx.beginPath();
      ctx.arc(p.x, p.y, star.size, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    for (const item of patterns) {
      const origin = project(direction(item.yaw, item.pitch));
      if (
        !origin ||
        origin.x < -180 ||
        origin.y < 20 ||
        origin.x > width + 180 ||
        origin.y > height - 50
      ) {
        item.button.hidden = true;
        continue;
      }
      const angularScale =
        (item.isSign ? 0.51 : 1) *
        Math.min(0.0036, (width * 0.37) / (92 * focal));
      const pts = item.motif.stars.map(([x, y]) =>
        project(
          direction(
            item.yaw + (x * angularScale) / Math.cos(item.pitch),
            item.pitch - y * angularScale,
          ),
        ),
      );
      if (pts.some((p) => !p)) {
        item.button.hidden = true;
        continue;
      }
      const color = item.motif.color.join(",");
      ctx.strokeStyle = "rgba(" + color + (item.isSign ? ",.46)" : ",.70)");
      ctx.lineWidth = 1.2;
      ctx.lineJoin = "round";
      for (const line of item.motif.paths) {
        ctx.beginPath();
        ctx.moveTo(pts[line[0]].x, pts[line[0]].y);
        for (const index of line.slice(1))
          ctx.lineTo(pts[index].x, pts[index].y);
        ctx.stroke();
      }
      pts.forEach((p, i) => {
        if (item.motif.cursorColor && i === pts.length - 1) {
          ctx.fillStyle = item.motif.cursorColor;
          ctx.fillRect(p.x - 3, p.y - 4.5, 6, 9);
          return;
        }
        const key = item.motif.brightNodes?.includes(i) ?? (i % 4 === 0);
        const radius = item.isSign ? (key ? 1.9 : 1.1) : key ? 3.1 : 1.65;
        const alpha = 0.79 + 0.16 * Math.sin(time * 1.3 + i * 1.7);
        const flare = key && !item.isSign && (item.motif.flareNode === undefined || item.motif.flareNode === i);
        if (flare) {
          const glow = ctx.createRadialGradient(p.x, p.y, 0.5, p.x, p.y, 14);
          glow.addColorStop(0, "rgba(" + color + ",.57)");
          glow.addColorStop(1, "rgba(" + color + ",0)");
          ctx.fillStyle = glow;
          ctx.fillRect(p.x - 14, p.y - 14, 28, 28);
        }
        ctx.fillStyle = key && item.motif.starColor ? item.motif.starColor : "rgba(" + color + "," + alpha + ")";
        ctx.beginPath();
        ctx.arc(p.x, p.y, radius, 0, TAU);
        ctx.fill();
        if (flare) {
          ctx.fillStyle = item.motif.starColor || "#fff9e6";
          ctx.beginPath();
          ctx.moveTo(p.x, p.y - 7);
          ctx.lineTo(p.x + 1, p.y - 1);
          ctx.lineTo(p.x + 5.25, p.y);
          ctx.lineTo(p.x + 1, p.y + 1);
          ctx.lineTo(p.x, p.y + 7);
          ctx.lineTo(p.x - 1, p.y + 1);
          ctx.lineTo(p.x - 5.25, p.y);
          ctx.lineTo(p.x - 1, p.y - 1);
          ctx.closePath();
          ctx.fill();
        }
      });
      if (dirty || item.button.hidden) {
        const xs = pts.map((p) => p.x),
          ys = pts.map((p) => p.y);
        const minY = Math.min(...ys) - 12,
          maxY = Math.max(...ys) + 9;
        item.button.hidden = false;
        item.button.style.left = (Math.min(...xs) + Math.max(...xs)) / 2 + "px";
        item.button.style.top = minY + "px";
        item.button.style.width =
          Math.max(
            Math.max(...xs) - Math.min(...xs) + 20,
            Math.min(item.isSign ? 66 : 155, width * 0.65),
          ) + "px";
        item.button.style.paddingTop = maxY - minY + "px";
      }
    }
    dirty = false;
  }
  function tick(now) {
    if (!running) return;
    const dt = Math.min(0.055, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;
    let focusButton;
    if (target) {
      const distance = wrap(target.yaw - yaw),
        lift = target.pitch - pitch;
      const ease = 1 - Math.exp(-dt * 5.6);
      yaw = wrap(yaw + distance * ease);
      pitch += lift * ease;
      dirty = true;
      if (Math.abs(distance) + Math.abs(lift) < 0.0015) {
        yaw = target.yaw;
        pitch = target.pitch;
        focusButton = target.focusButton;
        target = null;
      }
    } else if (!pointer && Math.abs(speedYaw) + Math.abs(speedPitch) > 0.004) {
      const friction = Math.exp(-dt * 5);
      yaw = wrap(yaw + speedYaw * dt);
      pitch = limit(pitch + speedPitch * dt, -9 * RAD, 64 * RAD);
      speedYaw *= friction;
      speedPitch *= friction;
      dirty = true;
    }
    if (dirty || (!media.matches && now - lastPaint > 41)) {
      paint(now);
      lastPaint = now;
    }
    if (focusButton && document.activeElement === world)
      focusButton.focus({ preventScroll: true });
    frame = requestAnimationFrame(tick);
  }
  return {
    enter(index) {
      loadTextures();
      resize();
      dirty = true;
      if (!running) {
        running = true;
        lastTime = performance.now();
        frame = requestAnimationFrame(tick);
      }
      if (Number.isInteger(index)) goTo(index);
      paint(performance.now());
    },
    leave() {
      running = false;
      cancelAnimationFrame(frame);
      target = null;
      pointer = null;
      speedYaw = 0;
      speedPitch = 0;
      world.classList.remove("is-dragging");
      closeIndex(false);
    },
    openIndex,
    locateSign,
    goTo,
  };
}

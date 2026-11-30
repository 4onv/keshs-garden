const vertexSource = `
  attribute vec2 position;
  varying vec2 uv;
  void main() {
    uv = vec2(position.x * 0.5 + 0.5, 0.5 - position.y * 0.5);
    gl_Position = vec4(position, 0.0, 1.0);
  }
`;

const fragmentSource = `
  precision highp float;
  uniform sampler2D artwork;
  uniform sampler2D depthMap;
  uniform vec2 look;
  uniform float travel;
  varying vec2 uv;

  void main() {
    // A bright depth sample is close to the viewer. March from the front
    // toward the horizon so foreground silhouettes occlude the valley.
    vec2 rail = look * vec2(0.017, 0.015);
    rail += (vec2(0.52, 0.46) - uv) * travel * 0.15;
    vec2 edge = min(uv, 1.0 - uv);
    rail *= smoothstep(0.0, 0.06, min(edge.x, edge.y));

    float stepSize = 1.0 / 8.0;
    float lastError = -1.0;
    float intersection = 0.0;
    for (int i = 0; i <= 8; ++i) {
      float layer = 1.0 - float(i) * stepSize;
      float error = texture2D(depthMap, uv + rail * layer).r - layer;
      if (error >= 0.0) {
        float fraction = error / max(error - lastError, 0.0001);
        intersection = clamp(layer + stepSize * fraction, 0.0, 1.0);
        break;
      }
      lastError = error;
    }
    gl_FragColor = texture2D(artwork, uv + rail * intersection);
  }
`;

function compile(gl, type, source) {
  const shader = gl.createShader(type);
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return shader;
  const message = gl.getShaderInfoLog(shader);
  gl.deleteShader(shader);
  throw new Error(message);
}

function makeRenderer(gl, images) {
  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, vertexSource],
    [gl.FRAGMENT_SHADER, fragmentSource],
  ]) {
    const shader = compile(gl, type, source);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS))
    throw new Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 3, -1, -1, 3]),
    gl.STATIC_DRAW,
  );
  const position = gl.getAttribLocation(program, "position");
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

  const textures = images.map((image, index) => {
    const texture = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + index);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    for (const wrap of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T])
      gl.texParameteri(gl.TEXTURE_2D, wrap, gl.CLAMP_TO_EDGE);
    for (const filter of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER])
      gl.texParameteri(gl.TEXTURE_2D, filter, gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, image);
    gl.uniform1i(
      gl.getUniformLocation(program, index === 0 ? "artwork" : "depthMap"),
      index,
    );
    return texture;
  });
  const look = gl.getUniformLocation(program, "look");
  const travel = gl.getUniformLocation(program, "travel");
  return {
    draw(x, y, progress) {
      gl.uniform2f(look, x, y);
      gl.uniform1f(travel, progress);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    dispose() {
      textures.forEach((texture) => gl.deleteTexture(texture));
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
    },
  };
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = src;
  });
}

export function mountArrivalDepth(canvas, container, { onLook } = {}) {
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const events = new AbortController();
  const passive = { passive: true, signal: events.signal };
  const clamp = (value) => Math.max(-1, Math.min(1, value));
  let active = false;
  let destroyed = false;
  let gl, renderer, images, loading;
  let frame = 0,
    lastTime = 0,
    targetX = 0,
    targetY = 0,
    x = 0,
    y = 0,
    progress = 0;
  let drag;
  canvas.style.visibility = "hidden";

  function draw(time) {
    frame = 0;
    if (!active || !renderer || motion.matches) return;
    const cw = canvas.clientWidth,
      ch = canvas.clientHeight;
    if (!cw || !ch) return;
    const ratio = Math.min(devicePixelRatio || 1, 1.6, 2240 / Math.max(cw, ch));
    const width = Math.max(1, Math.round(cw * ratio)),
      height = Math.max(1, Math.round(ch * ratio));
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    gl.viewport(0, 0, width, height);
    const seconds = Math.max(1 / 120, Math.min((time - lastTime) / 1000, 0.05));
    const ease = 1 - Math.exp(-8.5 * seconds);
    lastTime = time;
    x += (targetX - x) * ease;
    y += (targetY - y) * ease;
    if (Math.abs(targetX - x) < 0.001) x = targetX;
    if (Math.abs(targetY - y) < 0.001) y = targetY;
    renderer.draw(x, y, progress);
    canvas.style.visibility = "visible";
    onLook?.(x, y);
    if (x !== targetX || y !== targetY) schedule();
  }
  function schedule() {
    if (!frame && active && renderer && !motion.matches)
      frame = requestAnimationFrame(draw);
  }
  async function prepare() {
    if (destroyed || motion.matches || renderer || loading) return;
    try {
      gl ||= canvas.getContext("webgl", {
        alpha: false,
        antialias: false,
        depth: false,
        powerPreference: "low-power",
      });
      if (!gl || gl.isContextLost()) return;
      const poster = canvas.parentElement?.querySelector("img");
      images ||= Promise.all([
        loadImage(
          canvas.dataset.image ||
            poster?.currentSrc ||
            poster?.src ||
            "./art/arrival.webp",
        ),
        loadImage(canvas.dataset.depth || "./art/arrival-depth.webp"),
      ]);
      loading = true;
      const pair = await images;
      if (destroyed || gl.isContextLost()) return;
      renderer = makeRenderer(gl, pair);
      schedule();
    } catch {
      images = undefined;
      canvas.style.visibility = "hidden";
    } finally {
      loading = false;
    }
  }

  container.addEventListener(
    "pointerdown",
    (event) => {
      if (
        !active ||
        !event.isPrimary ||
        event.button !== 0 ||
        event.target.closest?.("button, a, input, [role=button]")
      )
        return;
      drag = {
        id: event.pointerId,
        left: event.clientX,
        top: event.clientY,
        x: targetX,
        y: targetY,
      };
    },
    passive,
  );
  container.addEventListener(
    "pointermove",
    (event) => {
      if (!active || motion.matches || !event.isPrimary) return;
      const rect = container.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      if (drag?.id === event.pointerId) {
        targetX = clamp(
          drag.x +
            (drag.left - event.clientX) / Math.min(rect.width * 0.36, 265),
        );
        targetY = clamp(
          drag.y +
            (drag.top - event.clientY) / Math.min(rect.height * 0.45, 265),
        );
      } else if (event.pointerType === "mouse") {
        targetX = clamp((2 * (event.clientX - rect.left)) / rect.width - 1);
        targetY = clamp((2 * (event.clientY - rect.top)) / rect.height - 1);
      }
      schedule();
    },
    passive,
  );
  for (const type of ["pointerup", "pointercancel"]) {
    window.addEventListener(
      type,
      (event) => {
        if (drag?.id === event.pointerId) drag = undefined;
      },
      passive,
    );
  }
  container.addEventListener(
    "pointerleave",
    () => {
      if (drag) return;
      targetX = targetY = 0;
      schedule();
    },
    passive,
  );
  canvas.addEventListener(
    "webglcontextlost",
    (event) => {
      event.preventDefault();
      renderer = undefined;
      canvas.style.visibility = "hidden";
    },
    { signal: events.signal },
  );
  canvas.addEventListener(
    "webglcontextrestored",
    () => {
      if (active) prepare();
    },
    passive,
  );
  motion.addEventListener(
    "change",
    () => {
      if (motion.matches) {
        canvas.style.visibility = "hidden";
        targetX = targetY = x = y = 0;
        onLook?.(0, 0);
      } else if (active) {
        prepare();
        schedule();
      }
    },
    passive,
  );
  const size = new ResizeObserver(schedule);
  size.observe(canvas);
  return {
    enter() {
      if (destroyed) return;
      active = true;
      prepare();
      schedule();
    },
    leave() {
      active = false;
      drag = undefined;
      cancelAnimationFrame(frame);
      frame = progress = targetX = targetY = x = y = 0;
      canvas.style.visibility = "hidden";
      onLook?.(0, 0);
    },
    setTravel(value) {
      progress = Math.max(0, Math.min(1, Number(value) || 0));
      schedule();
    },
    destroy() {
      destroyed = true;
      active = false;
      cancelAnimationFrame(frame);
      events.abort();
      size.disconnect();
      renderer?.dispose();
      canvas.style.visibility = "hidden";
    },
  };
}

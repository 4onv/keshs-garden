// The particles drift between the islands.
export function mountAtmosphere(canvas) {
  const ctx = canvas.getContext("2d");
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  let frame = 0,
    previous = 0,
    clock = 0,
    place = "gate",
    progress = 0,
    width,
    height;
  const motes = Array.from({ length: 40 }, (_, i) => ({
    x: (i * 0.618034 + 0.16) % 1,
    y: (i * 0.414214 + 0.21) % 1,
    speed: 0.4 + (i % 8) / 8,
    sway: i * 1.91,
    size: 1 + (i % 5) * 0.48,
  }));
  function resize() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    const dpr = Math.min(devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  function render(now) {
    if (
      document.hidden ||
      place === "gate" ||
      place === "stars" ||
      still.matches ||
      document.querySelector("dialog[open]")
    ) {
      frame = 0;
      return;
    }
    if (!previous || now - previous > 200) previous = now;
    clock += Math.min(now - previous, 50) / 1000;
    previous = now;
    ctx.clearRect(0, 0, width, height);
    const count = width < 600 ? 17 : 32;
    for (const [i, m] of motes.slice(0, count).entries()) {
      const x = (((m.x + clock * 0.008 * m.speed) % 1.12) - 0.06) * width;
      const y =
        ((((m.y - clock * 0.013 * m.speed) % 1.1) + 1.1) % 1.1) * height -
        height * 0.05 +
        Math.sin(clock * 0.6 + m.sway) * 8;
      const scale = 1 + progress * (0.4 + m.speed);
      ctx.save();
      ctx.translate(
        (x - width * 0.5) * scale + width * 0.5,
        (y - height * 0.48) * scale + height * 0.48,
      );
      ctx.rotate(Math.sin(clock * 0.4 + m.sway) * 0.8);
      ctx.globalAlpha =
        0.36 + (0.5 + 0.5 * Math.sin(clock * 1.25 + m.sway)) * 0.42;
      ctx.fillStyle =
        i % 4 === 0 ? "#fff8d3" : i % 4 === 1 ? "#ffced8" : "#fff7d9";
      ctx.beginPath();
      ctx.ellipse(
        0,
        0,
        m.size * (i % 4 === 1 ? 1.8 : 1),
        m.size * 0.7,
        0.35,
        0,
        Math.PI * 2,
      );
      ctx.fill();
      if (i % 7 === 0) {
        ctx.strokeStyle = "#fff7cd";
        ctx.lineWidth = 0.65;
        ctx.beginPath();
        ctx.moveTo(0, -m.size * 2.5);
        ctx.lineTo(0, m.size * 2.5);
        ctx.moveTo(-m.size * 2, 0);
        ctx.lineTo(m.size * 2, 0);
        ctx.stroke();
      }
      ctx.restore();
    }
    frame = requestAnimationFrame(render);
  }
  function sync() {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    ctx.clearRect(0, 0, width, height);
    previous = 0;
    if (!document.hidden && !still.matches && place !== "stars" && place !== "gate")
      frame = requestAnimationFrame(render);
  }
  new ResizeObserver(resize).observe(canvas);
  resize();
  document.addEventListener("visibilitychange", sync);
  still.addEventListener("change", sync);
  return {
    setPlace(next) {
      place = next;
      sync();
    },
    setProgress(p) {
      progress = p;
    },
    sync,
  };
}

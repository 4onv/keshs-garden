// Calibration in each original plate's pixels: pivot, photographed pointer tip
// and counterweight, followed by the angle of the zero mark in screen space.
const plates = {
  study: { size: [1536, 1024], start: [26.15, 61.65], hub: [435, 361], tip: [400, 421], tail: 12, zero: 91, white: true },
  rendering: { size: [1586, 992], start: [20.92, 66.63], hub: [368, 403], tip: [296, 430], tail: 16, zero: 135 },
  capture: { size: [1600, 1000], start: [21.02, 66.53], hub: [362, 403], tip: [291, 428], tail: 17, zero: 135 },
};

export function mountTachometer(canvas, hotspot) {
  const radius = 88, size = radius * 2;
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d");
  let plate, clean, rpm = 0;

  function draw(value) {
    rpm = value;
    if (!clean) return;
    ctx.clearRect(0, 0, size, size);
    ctx.drawImage(clean, 0, 0);
    ctx.save();
    ctx.translate(radius, radius);
    // The wheel and left paddle partially obscure the raw capture's gauge.
    if (plate === plates.capture) {
      ctx.beginPath();
      ctx.moveTo(-77, -8); ctx.lineTo(-65, -28); ctx.lineTo(-44, -52);
      ctx.lineTo(-22, -63); ctx.lineTo(3, -73); ctx.lineTo(32, -78);
      ctx.lineTo(82, -84); ctx.lineTo(82, 82);
      ctx.lineTo(-48, 82); ctx.lineTo(-71, 4); ctx.closePath(); ctx.clip();
    }
    ctx.rotate((plate.zero + Math.min(8000, Math.max(0, rpm)) * .03375) * Math.PI / 180);
    const length = Math.hypot(plate.tip[0] - plate.hub[0], plate.tip[1] - plate.hub[1]);
    ctx.fillStyle = plate.white ? "#d0c6b6" : "#cb493c";
    ctx.beginPath();
    ctx.moveTo(length, 0); ctx.lineTo(1, 2.1); ctx.lineTo(-11, 1.8);
    ctx.lineTo(-11, -1.8); ctx.lineTo(1, -2.1); ctx.closePath(); ctx.fill();
    const cap = ctx.createRadialGradient(-1, -2, 0, 0, 0, 6);
    cap.addColorStop(0, plate.white ? "#44413b" : "#393b3a"); cap.addColorStop(1, "#131415");
    ctx.fillStyle = cap; ctx.beginPath(); ctx.arc(0, 0, 6, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  async function register(key, image) {
    const selected = plates[key];
    if (plate === selected && clean) return;
    plate = selected;
    clean = null;
    canvas.hidden = true;
    const [width, height] = selected.size, [x, y] = selected.hub;
    hotspot.style.left = selected.start[0] + "%";
    hotspot.style.top = selected.start[1] + "%";
    canvas.style.left = (x - radius) / width * 100 + "%";
    canvas.style.top = (y - radius) / height * 100 + "%";
    canvas.style.width = size / width * 100 + "%";
    canvas.style.height = size / height * 100 + "%";
    if (!ctx) return;
    try { await image.decode(); } catch { return; }
    if (plate !== selected || !canvas.isConnected) return;
    const patch = document.createElement("canvas");
    patch.width = patch.height = size;
    const work = patch.getContext("2d", { willReadFrequently: true });
    work.drawImage(image, x - radius, y - radius, size, size, 0, 0, size, size);
    const pixels = work.getImageData(0, 0, size, size);
    const surface = work.createImageData(size, size);
    const dx = selected.tip[0] - x, dy = selected.tip[1] - y;
    const length = Math.hypot(dx, dy), ux = dx / length, uy = dy / length;
    // Replace just the baked-in needle with the dial face immediately either
    // side of it. All numerals, tick marks and the rest of the plate stay sharp.
    for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
      const lx = i - radius, ly = j - radius;
      const along = lx * ux + ly * uy, across = -lx * uy + ly * ux;
      const halfWidth = 4.4 - Math.max(0, along / length) * 2.1;
      if (along < -selected.tail || along > length + 1 || Math.abs(across) > halfWidth) continue;
      const sx = radius + along * ux, sy = radius + along * uy;
      const left = 4 * (Math.round(sy + ux * 5.5) * size + Math.round(sx - uy * 5.5));
      const right = 4 * (Math.round(sy - ux * 5.5) * size + Math.round(sx + uy * 5.5));
      const out = 4 * (j * size + i), weight = .5 + across / 11;
      if (!selected.white && pixels.data[out] - pixels.data[out + 1] < 3) continue;
      for (let k = 0; k < 3; k++) surface.data[out + k] =
        pixels.data[left + k] * weight + pixels.data[right + k] * (1 - weight);
      surface.data[out + 3] = 255 * Math.min(1, halfWidth - Math.abs(across));
    }
    work.putImageData(surface, 0, 0);
    clean = patch;
    canvas.hidden = false;
    draw(rpm);
  }
  return { register, draw };
}

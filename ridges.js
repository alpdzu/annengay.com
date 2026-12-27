// Mountains made of sound: rows of lines behind the page. While the song plays,
// each new row in front takes the shape of what you hear and then drifts toward
// the horizon. Without sound they are low, slow hills. Clicks send a wave through.
(() => {
  if (!SITE.ridges) return;
  const canvas = document.getElementById("ridges");
  const pen = canvas.getContext("2d");
  const still = matchMedia("(prefers-reduced-motion: reduce)");

  const ROWS = 30;
  const POINTS = 96;
  const STEP = 150;     // milliseconds between two rows
  const HORIZON = 0.42; // how far down the screen the last row sits
  const BLACK = "#0B0B0C";

  const rows = Array.from({ length: ROWS + 1 }, () => new Float32Array(POINTS));
  const ripples = [];
  let width = 0, height = 0, scale = 1, born = 0, count = 0, last = 0, bins = null, energy = 0;

  // Smooth, repeatable noise for the quiet hills
  const hash = (n) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
  const noise = (x) => {
    const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f);
    return hash(i) * (1 - u) + hash(i + 1) * u;
  };
  const hill = (x, n) => {
    const a = noise(x * 0.11 + n * 0.03) * noise(x * 0.27 - n * 0.05 + 40);
    return Math.pow(a, 1.6) * 1.5 + noise(x * 0.8 + n * 0.3 + 90) * 0.05;
  };

  const newRow = (row) => {
    count++;
    const live = PAGE.analyser && !PAGE.music.paused;
    if (live) {
      bins ??= new Uint8Array(PAGE.analyser.frequencyBinCount);
      PAGE.analyser.getByteFrequencyData(bins);
    }
    energy += ((live ? 1 : 0) - energy) * 0.12;
    for (let i = 0; i < POINTS; i++) {
      let high = hill(i, count) * (1 - energy * 0.6);
      if (energy > 0.01 && bins) {
        // Low notes at both edges, high ones toward the middle, where the cards are.
        const side = 1 - Math.abs(i / (POINTS - 1) * 2 - 1);
        const at = 2 * Math.pow(140, 0.06 + side * 0.94);
        const from = Math.floor(at), to = Math.max(from + 1, Math.floor(at * 1.09));
        let loud = 0;
        for (let b = from; b < to; b++) loud += bins[b];
        loud /= (to - from) * 255;
        high += Math.pow(loud, 2.2) * (0.8 + 0.5 * hash(i * 3.7)) * energy;
      }
      row[i] = high;
    }
    // One pass of smoothing keeps peaks but rounds off the teeth.
    for (let i = 1; i < POINTS - 1; i++) row[i] = row[i] * 0.5 + (row[i - 1] + row[i + 1]) * 0.25;
  };

  const draw = (now) => {
    pen.setTransform(scale, 0, 0, scale, 0, 0);
    pen.clearRect(0, 0, width, height);
    pen.fillStyle = BLACK;
    pen.lineWidth = 1.25;
    pen.lineJoin = "round";
    const slide = Math.min(1, (now - born) / STEP);
    const top = height * HORIZON;
    // From the horizon to the front, so near rows hide what is behind them
    for (let r = ROWS; r >= 0; r--) {
      const near = 1 - (r + slide) / (ROWS + 1);         // 0 at the horizon, 1 in front
      if (near <= 0) continue;
      const depth = near * near;
      const y = top + (height * 1.04 - top) * depth;
      const tall = height * (0.03 + 0.2 * depth);
      const spread = Math.max(width, 700) * (1.02 + 0.45 * near);
      const left = (width - spread) / 2;
      const row = rows[r];
      const line = new Path2D();
      for (let i = 0; i < POINTS; i++) {
        const x = left + i / (POINTS - 1) * spread;
        let up = row[i] * tall;
        for (const wave of ripples) {
          const far = Math.hypot(x - wave.x, (y - wave.y) * 2.2);
          const off = (far - (now - wave.start) * 0.75) / 70;
          if (off > -3 && off < 3) up += Math.exp(-off * off) * 26 * wave.power * (0.35 + near) * wave.left;
        }
        line.lineTo(x, y - up);
      }
      // Black below the line, so a near hill hides the ones behind it
      const body = new Path2D(line);
      body.lineTo(left + spread, y + 80);
      body.lineTo(left, y + 80);
      pen.fill(body);
      pen.strokeStyle = `rgba(255, 255, 255, ${Math.min(1, near * 5) * (0.07 + 0.25 * near)})`;
      pen.stroke(line);
    }
  };

  const tick = (now) => {
    requestAnimationFrame(tick);
    if (now - last < 30) return;   // about 30 pictures a second is plenty here
    last = now;
    if (now - born > STEP * 4) born = now - STEP;
    while (now - born >= STEP) {
      born += STEP;
      const row = rows.pop();
      newRow(row);
      rows.unshift(row);
    }
    for (let i = ripples.length - 1; i >= 0; i--) {
      ripples[i].left = 1 - (now - ripples[i].start) / 2200;
      if (ripples[i].left <= 0) ripples.splice(i, 1);
    }
    draw(now);
  };

  const resize = () => {
    scale = Math.min(devicePixelRatio || 1, 2);
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    draw(born + STEP / 2);
  };

  PAGE.ripple = (x, y, power = 1) => {
    if (still.matches) return;
    if (ripples.length > 4) ripples.shift();
    ripples.push({ x, y, power, start: performance.now(), left: 1 });
  };
  // Only clicks beside the cards, so using the page does not shake it.
  document.addEventListener("pointerdown", (event) => {
    if (!event.target.closest(".card, button, .egg")) PAGE.ripple(event.clientX, event.clientY);
  });

  for (const row of [...rows].reverse()) newRow(row);   // oldest first
  new ResizeObserver(resize).observe(canvas);
  if (!still.matches) requestAnimationFrame(tick);
})();

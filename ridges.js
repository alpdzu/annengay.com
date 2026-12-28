// Mountains made of sound: rows of lines behind the page. While the song plays,
// each new row in front takes the shape of what you hear and then drifts toward
// the horizon. Without sound they are low, slow hills. Clicks send a wave through.
(() => {
  if (!SITE.ridges) return;
  const canvas = document.getElementById("ridges");
  const pen = canvas.getContext("2d");
  const still = matchMedia("(prefers-reduced-motion: reduce)");

  const ROWS = 32;
  const POINTS = 96;
  const STEP = 220;     // milliseconds between two rows
  const HORIZON = 0.42; // how far down the screen the last row sits
  const BLACK = "#0B0B0C";

  const rows = Array.from({ length: ROWS + 1 }, () => new Float32Array(POINTS));
  const ys = new Float32Array(POINTS);      // the heights of the row being drawn
  const usual = new Float32Array(POINTS);   // how loud each part of the song has been lately
  const ripples = [];
  let width = 0, height = 0, scale = 1, born = 0, count = 0, last = 0, bins = null, heard = null, energy = 0;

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

  // The loudest each note got since the last row, so no beat falls between two rows.
  const hear = () => {
    if (!PAGE.analyser || PAGE.music.paused) return;
    heard ??= new Uint8Array(PAGE.analyser.frequencyBinCount);
    bins ??= new Uint8Array(PAGE.analyser.frequencyBinCount);
    PAGE.analyser.getByteFrequencyData(heard);
    for (let b = 0; b < bins.length; b++) if (heard[b] > bins[b]) bins[b] = heard[b];
  };
  const newRow = (row, before) => {
    count++;
    const live = PAGE.analyser && !PAGE.music.paused;
    energy += ((live ? 1 : 0) - energy) * 0.17;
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
        // The browser measures after the volume slider, 70 dB from silent to full. Undo that.
        if (loud > 0) loud = Math.min(1, loud - 20 * Math.log10(Math.max(0.02, PAGE.music?.volume ?? 1) / 0.4) / 70);
        // What is louder than a moment ago stands out, so beats and new notes make the peaks.
        usual[i] += (loud - usual[i]) * 0.1;
        high += (Math.pow(loud, 2.2) * 0.8 + Math.max(0, loud - usual[i]) * 3.4) * (0.8 + 0.4 * hash(i * 3.7)) * energy;
      }
      row[i] = high;
    }
    // Two passes of smoothing keep the peaks but round them off, and a little of the row
    // before it stays in each one, so the hills flow into each other.
    for (let pass = 0; pass < 2; pass++) {
      let before = row[0];
      for (let i = 1; i < POINTS - 1; i++) {
        const here = row[i];
        row[i] = here * 0.5 + (before + row[i + 1]) * 0.25;
        before = here;
      }
    }
    if (before) for (let i = 0; i < POINTS; i++) row[i] = row[i] * 0.62 + before[i] * 0.38;
    bins?.fill(0);
  };

  // The sky follows the clock in config.js, with tonight's real moon.
  const clock = () => {
    const [h, m] = new Date().toLocaleTimeString("en-GB", { timeZone: SITE.timeZone || undefined, hour: "2-digit", minute: "2-digit" }).split(":");
    return Number(h) + Number(m) / 60;
  };
  // 0 new, 0.5 full. Counted from the new moon of 6 January 2000.
  const moonAge = () => ((Date.now() / 86400000 - 10962.76) / 29.530588853) % 1;
  let hour = SITE.sky ? clock() : 0;
  if (SITE.sky) setInterval(() => { hour = clock(); }, 30000);

  // The Great Bear: the seven stars of the Big Dipper, in the free space on the side
  // where the moon is not. Its lines show when the cursor comes near.
  const BEAR = [[0, 34], [24, 14], [42, 17], [62, 22], [67, 47], [97, 45], [98, 12]];
  const LINES = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 3]];
  let near = 0;
  const drawBear = (now, top, free, right) => {
    const big = Math.min(1.7, (free - 72) / 100);
    const left = right ? width - free + 48 : 24, high = Math.max(24, top * 0.16);
    const at = BEAR.map(([x, y]) => [left + x * big, high + y * big]);
    const close = hand && Math.hypot(hand[0] - left - 50 * big, hand[1] - high - 28 * big) < 80 * big;
    near += ((close ? 1 : 0) - near) * 0.1;
    pen.strokeStyle = `rgba(255, 255, 255, ${0.1 + 0.5 * near})`;
    pen.lineWidth = 1;
    pen.beginPath();
    for (const [a, b] of LINES) { pen.moveTo(...at[a]); pen.lineTo(...at[b]); }
    pen.stroke();
    at.forEach(([x, y], i) => {
      pen.fillStyle = `rgba(255, 255, 255, ${0.75 + 0.25 * Math.sin(now / 800 + i * 1.8)})`;
      pen.beginPath();
      pen.arc(x, y, i === 3 ? 1.4 : 2.1, 0, Math.PI * 2);   // Megrez is the faint one
      pen.fill();
    });
    if (near > 0.02) {
      pen.fillStyle = `rgba(255, 255, 255, ${0.72 * near})`;
      pen.font = '14px "Cantarell", sans-serif';
      pen.fillText(document.documentElement.lang === "tr" ? "Büyük Ayı" : "The Great Bear", left, high + 66 * big + 12);
    }
  };

  let hand = null;  // the cursor
  let orb = null;   // where the moon is now
  const drawSky = (now, top) => {
    const night = hour >= 19 || hour < 6;
    const part = night ? ((hour + 5) % 24) / 11 : (hour - 6) / 13;   // from rising to setting
    // It crosses the sky twice a day, so it is always up. On wide screens it rises in the space left of the boxes and sets on the right of them.
    const free = (width - 1024) / 2, inside = Math.max(0, free - 80) * ((part * 2) % 1);
    const x = free < 90 ? width * (0.06 + 0.88 * part) : part < 0.5 ? 40 + inside : width - free + 40 + inside;
    const y = top * (1.02 - 0.8 * Math.sin(part * Math.PI)), size = 20;
    // On narrow screens the boxes would cover it, so it only shows before entering.
    const shown = free >= 90 || document.documentElement.classList.contains("waiting");
    orb = shown ? [x, y] : null;
    // Stars at every hour: a few bright ones between many faint ones.
    const stars = Math.round(Math.min(170, Math.max(60, width * top / 5500)));
    for (let i = 0; i < stars; i++) {
      const sx = hash(i + 500) * width, sy = hash(i + 700) * top * 0.96;
      if (shown && Math.hypot(sx - x, sy - y) < size + 6) continue;   // not on the moon
      const twinkle = still.matches ? 1 : 0.7 + 0.3 * Math.sin(now / 900 + i * 2.1), bright = i % 9 === 0;
      pen.fillStyle = `rgba(255, 255, 255, ${(bright ? 0.95 : 0.3 + 0.45 * hash(i + 900)) * twinkle})`;
      pen.beginPath();
      pen.arc(sx, sy, bright ? 1.8 : 1.1, 0, Math.PI * 2);
      pen.fill();
    }
    if (free >= 132) drawBear(now, top, free, part < 0.5);
    if (!shown) return;
    pen.fillStyle = BLACK;
    pen.beginPath();
    pen.arc(x, y, size, 0, Math.PI * 2);
    pen.fill();
    const age = moonAge(), right = age < 0.5, bulge = Math.cos(age * Math.PI * 2);
    pen.fillStyle = "rgba(255, 255, 255, .06)";
    pen.fill();
    // The lit side: half a circle, closed by the curved edge of the shadow
    pen.fillStyle = "rgba(255, 255, 255, .72)";
    pen.beginPath();
    pen.arc(x, y, size, -Math.PI / 2, Math.PI / 2, !right);
    pen.ellipse(x, y, size * Math.abs(bulge), size, 0, Math.PI / 2, -Math.PI / 2, right ? bulge > 0 : bulge <= 0);
    pen.fill();
  };

  // New Year's Eve, from six in the evening to six in the morning. On your own
  // computer, ?newyear at the end of the address shows it on any day.
  const eve = () => {
    if (["localhost", "127.0.0.1"].includes(location.hostname) && location.search.includes("newyear")) return true;
    const [day, month] = new Date().toLocaleDateString("en-GB", { timeZone: SITE.timeZone || undefined, day: "2-digit", month: "2-digit" }).split("/");
    return month + day === "1231" && clock() >= 18 || month + day === "0101" && clock() < 6;
  };
  let party = SITE.newYear && eve();
  if (SITE.newYear) setInterval(() => { party = eve(); }, 30000);

  // Every rocket is worked out from its number, so nothing is stored.
  const drawFireworks = (now, top) => {
    const GAP = 700, LIFE = 2400;
    pen.lineCap = "round";
    for (let n = Math.floor((now - LIFE) / GAP); n <= now / GAP; n++) {
      const age = (now - n * GAP) / LIFE;
      if (age < 0 || age > 1) continue;
      const x = width * hash(n + 0.5), y = top * (0.12 + 0.5 * hash(n + 31));
      if (age < 0.25) {
        const up = 1 - (1 - age / 0.25) ** 2, at = top - (top - y) * up;
        pen.strokeStyle = "rgba(255, 255, 255, .6)";
        pen.lineWidth = 1.5;
        pen.beginPath();
        pen.moveTo(x, at);
        pen.lineTo(x, at + 12 * (1 - up) + 2);
        pen.stroke();
        continue;
      }
      const part = (age - 0.25) / 0.75, reach = (1 - (1 - part) ** 3) * (60 + 70 * hash(n + 3)), rays = 28;
      pen.lineWidth = 1.5;
      for (let i = 0; i < rays; i++) {
        const angle = i / rays * Math.PI * 2 + hash(n + i) * 0.2, far = reach * (0.7 + 0.3 * hash(n * 3 + i)), near = far * (0.7 + 0.22 * part);
        const drop = part * part * 34;
        pen.strokeStyle = `rgba(255, 255, 255, ${(1 - part) ** 1.4 * (0.5 + 0.5 * hash(i + Math.floor(now / 70)))})`;
        pen.beginPath();
        pen.moveTo(x + Math.cos(angle) * near, y + Math.sin(angle) * near + drop * 0.8);
        pen.lineTo(x + Math.cos(angle) * far, y + Math.sin(angle) * far + drop);
        pen.stroke();
      }
    }
  };

  // The ground rises a little under the cursor.
  let spot = null, lift = 0;
  addEventListener("pointermove", (event) => {
    if (event.pointerType === "mouse") hand = [event.clientX, event.clientY];
  }, { passive: true });
  document.documentElement.addEventListener("pointerleave", () => { hand = null; });

  const draw = (now) => {
    pen.setTransform(scale, 0, 0, scale, 0, 0);
    pen.clearRect(0, 0, width, height);
    pen.fillStyle = BLACK;
    pen.lineWidth = 1.25;
    pen.lineJoin = "round";
    const slide = Math.min(1, (now - born) / STEP);
    const top = height * HORIZON;
    if (SITE.sky) drawSky(now, top);
    if (party && !still.matches) drawFireworks(now, top);
    pen.fillStyle = BLACK;
    pen.lineWidth = 1.25;
    lift += ((hand ? 1 : 0) - lift) * 0.08;
    if (hand) spot = spot ? [spot[0] + (hand[0] - spot[0]) * 0.18, spot[1] + (hand[1] - spot[1]) * 0.18] : hand;
    // From the horizon to the front, so near rows hide what is behind them
    for (let r = ROWS; r >= 0; r--) {
      const near = 1 - (r + slide) / (ROWS + 1);         // 0 at the horizon, 1 in front
      if (near <= 0) continue;
      const depth = near * near;
      const y = top + (height * 1.1 - top) * depth;
      // A new row starts flat, below the screen, and grows as it moves in, so nothing pops up.
      const grown = Math.min(1, (r + slide) / 5), rise = grown * grown * (3 - 2 * grown);
      const tall = height * (0.03 + 0.2 * depth) * rise;
      const spread = Math.max(width, 700) * (1.02 + 0.45 * near);
      const left = (width - spread) / 2, gap = spread / (POINTS - 1);
      const row = rows[r];
      for (let i = 0; i < POINTS; i++) {
        const x = left + i * gap;
        let up = row[i] * tall;
        for (const wave of ripples) {
          const far = Math.hypot(x - wave.x, (y - wave.y) * 2.2);
          const off = (far - (now - wave.start) * 0.75) / 70;
          if (off > -3 && off < 3) up += Math.exp(-off * off) * 26 * wave.power * (0.35 + near) * wave.left;
        }
        if (spot && lift > 0.01) {
          const dx = (x - spot[0]) / 120, dy = (y - spot[1]) / 60, near2 = dx * dx + dy * dy;
          if (near2 < 6) up += Math.exp(-near2) * 22 * lift;
        }
        ys[i] = y - up;
      }
      // One soft curve through the middles of the points, without corners
      const line = new Path2D();
      line.moveTo(left, ys[0]);
      for (let i = 1; i < POINTS - 1; i++) line.quadraticCurveTo(left + i * gap, ys[i], left + (i + 0.5) * gap, (ys[i] + ys[i + 1]) / 2);
      line.lineTo(left + spread, ys[POINTS - 1]);
      // Black below the line, so a near hill hides the ones behind it
      const body = new Path2D(line);
      body.lineTo(left + spread, y + 2);
      body.lineTo(left, y + 2);
      pen.fillStyle = BLACK;   // set for every row, whatever was drawn before it
      pen.fill(body);
      // Far lines are thin and faint, near ones a little stronger
      pen.lineWidth = 0.7 + 0.9 * near;
      pen.strokeStyle = `rgba(255, 255, 255, ${Math.min(1, near * 4) * (0.06 + 0.26 * near)})`;
      pen.stroke(line);
    }
  };

  let pace = 14, late = 0, seen = 0;   // milliseconds between two pictures: about 60 a second
  const tick = (now) => {
    requestAnimationFrame(tick);
    if (now - last < pace) return;
    // Too slow for 60 pictures a second over 90 of them? Then 30 even ones look calmer.
    const gap = now - last;
    if (pace < 30 && gap < 200) {
      late += gap;
      if (++seen === 90) { if (late / seen > 20.5) pace = 30; late = seen = 0; }
    }
    last = now;
    hear();
    if (now - born > STEP * 4) born = now - STEP;
    while (now - born >= STEP) {
      born += STEP;
      const row = rows.pop();
      newRow(row, rows[0]);
      rows.unshift(row);
    }
    for (let i = ripples.length - 1; i >= 0; i--) {
      ripples[i].left = 1 - (now - ripples[i].start) / 2200;
      if (ripples[i].left <= 0) ripples.splice(i, 1);
    }
    draw(now);
  };

  const resize = () => {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    // At most 3.5 million points, about a 1440p screen, or 4K screens would crawl.
    scale = Math.min(devicePixelRatio || 1, 2, Math.sqrt(3500000 / Math.max(1, width * height)));
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    draw(born + STEP / 2);
  };

  PAGE.ripple = (x, y, power = 1) => {
    if (still.matches) return;
    if (ripples.length > 4) ripples.shift();
    ripples.push({ x, y, power, start: performance.now(), left: 1 });
  };
  // Click the moon and the page turns black on white, or back again.
  const onOrb = (event) => orb && !event.target.closest?.(".card, button, .egg") &&
    Math.hypot(event.clientX - orb[0], event.clientY - orb[1]) < 32;
  const flip = async () => {
    const root = document.documentElement, [x, y] = orb;
    const turn = () => { root.classList.toggle("flipped"); };
    if (!document.startViewTransition || still.matches) { turn(); return; }
    root.classList.add("flipping");
    const change = document.startViewTransition(turn);
    await change.ready.then(() => root.animate(
      { clipPath: [`circle(20px at ${x}px ${y}px)`, `circle(${Math.hypot(innerWidth, innerHeight)}px at ${x}px ${y}px)`] },
      { duration: 700, easing: "cubic-bezier(.4, 0, .2, 1)", pseudoElement: "::view-transition-new(root)" }), () => {});
    await change.finished;
    root.classList.remove("flipping");
  };
  if (SITE.sky) {
    document.addEventListener("click", (event) => { if (onOrb(event)) flip(); });
    addEventListener("pointermove", (event) => { document.documentElement.style.cursor = onOrb(event) ? "pointer" : ""; }, { passive: true });
  }
  // Only clicks beside the cards, so using the page does not shake it.
  document.addEventListener("pointerdown", (event) => {
    if (!event.target.closest(".card, button, .egg")) PAGE.ripple(event.clientX, event.clientY);
  });

  rows.reduceRight((before, row) => { newRow(row, before); return row; }, null);   // oldest first
  new ResizeObserver(resize).observe(canvas);
  if (!still.matches) requestAnimationFrame(tick);
})();

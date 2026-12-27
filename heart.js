// The bear's heart monitor: one lead of an ECG, drawn the way a bedside screen does it.
// The rate follows what is really going on: your Discord status, the music, the cursor.
(() => {
  if (!SITE.heart) return;
  const $ = (id) => document.getElementById(id);
  const canvas = $("trace"), pen = canvas.getContext("2d");
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  $("heart").hidden = false;

  const TEXT = {
    en: { title: "The bear's heartbeat", listen: "Listen to the heart", hush: "Stop listening", unit: "beats per minute", slow: "sinus bradycardia", normal: "sinus rhythm", fast: "sinus tachycardia",
      why: { scared: "Startled", watching: "Watching your cursor", gaming: "In a game", offline: "Asleep", idle: "Sleepy", music: "Listening to the song", online: "Calm", dnd: "Focused" } },
    tr: { title: "Ayının kalp atışı", listen: "Kalbi dinle", hush: "Dinlemeyi bırak", unit: "atım/dakika", slow: "sinüs bradikardisi", normal: "sinüs ritmi", fast: "sinüs taşikardisi",
      why: { scared: "Korktu", watching: "İmlecini izliyor", gaming: "Oyunda", offline: "Uyuyor", idle: "Uykulu", music: "Şarkıyı dinliyor", online: "Sakin", dnd: "Odaklanmış" } },
  };

  // Height of the trace, `s` seconds after the R peak, for a beat that lasts `rr` seconds.
  // The T wave moves closer when the heart is fast, like a real QT interval.
  const bump = (s, at, wide, high) => high * Math.exp(-(((s - at) / wide) ** 2));
  const lead = (s, rr) => {
    const qt = 0.29 * Math.sqrt(rr);
    let y = 0;
    for (const from of [s, s - rr]) {   // this beat, and the P wave of the next one
      y += bump(from, -0.16 * Math.min(1, rr + 0.2), 0.026, 0.13) + bump(from, -0.028, 0.009, -0.12)
        + bump(from, 0, 0.011, 1) + bump(from, 0.028, 0.010, -0.26) + bump(from, qt, 0.045 * Math.sqrt(rr) + 0.008, 0.24);
    }
    return y;
  };

  const SPEED = 64;   // pixels the trace moves in a second
  let width = 0, height = 0, scale = 1, trace = [], head = 0;
  let rate = 70, stress = 0, scared = 0, since = 0, rr = 60 / 70, last = 0, moved = 0, pointer = null, shown = "";

  const mind = () => {
    if (scared > 0) return "scared";
    if (PAGE.gaming) return "gaming";
    if (PAGE.status === "offline") return "offline";
    if (stress > 14) return "watching";
    if (PAGE.status === "idle") return "idle";
    if (PAGE.music && !PAGE.music.paused) return "music";
    return PAGE.status === "dnd" ? "dnd" : "online";
  };
  const BASE = { scared: 148, gaming: 124, offline: 46, watching: 76, idle: 56, music: 82, online: 70, dnd: 74 };

  const label = () => {
    const text = TEXT[document.documentElement.lang] || TEXT.en;
    const beats = Math.round(rate);
    const rhythm = beats < 60 ? text.slow : beats > 100 ? text.fast : text.normal;
    const next = document.documentElement.lang + beats + rhythm + mind();
    if (next === shown) return;
    shown = next;
    $("heart-title").textContent = text.title;
    $("rate").textContent = beats;
    $("rate-unit").textContent = text.unit;
    $("rhythm").textContent = text.why[mind()] + ", " + rhythm;
  };

  // On a tall screen the peaks stop growing and the trace stays in the middle.
  const y = (v) => { const high = Math.min(height, 128); return (height - high) / 2 + high * (0.74 - v * 0.62); };
  const draw = () => {
    pen.setTransform(scale, 0, 0, scale, 0, 0);
    pen.clearRect(0, 0, width, height);
    // ECG paper
    pen.strokeStyle = "rgba(255, 255, 255, .07)";
    pen.lineWidth = 1;
    pen.beginPath();
    for (let x = 0.5; x <= width; x += 16) { pen.moveTo(x, 0); pen.lineTo(x, height); }
    for (let line = 4.5; line <= height; line += 16) { pen.moveTo(0, line); pen.lineTo(width, line); }
    pen.stroke();
    // The trace, newest at the head, fading toward the part that is about to be overwritten
    pen.lineWidth = 2;
    pen.lineJoin = pen.lineCap = "round";
    const at = Math.floor(head);
    for (let part = 0; part < 8; part++) {
      const from = Math.floor((width - 16) * part / 8), to = Math.floor((width - 16) * (part + 1) / 8);
      pen.strokeStyle = `rgba(255, 255, 255, ${1 - part * 0.1})`;
      pen.beginPath();
      let open = false;
      for (let back = from; back <= to; back++) {
        const x = ((at - back) % width + width) % width;
        if (trace[x] === undefined) break;
        if (open && x !== width - 1) pen.lineTo(x, y(trace[x])); else pen.moveTo(x, y(trace[x]));
        open = true;
      }
      pen.stroke();
    }
    pen.fillStyle = "#FFFFFF";
    pen.beginPath();
    pen.arc(Math.min(width - 3, Math.max(3, at)), y(trace[at] ?? 0), 3, 0, Math.PI * 2);
    pen.fill();
  };

  // The stethoscope: a low "lub" when the valves close after the peak, a shorter "dub"
  // at the end of the T wave. The song goes quiet while you listen.
  let ears = null, before = 1;
  const thump = (at, low, long, loud) => {
    const tone = ears.createOscillator(), gain = ears.createGain();
    tone.frequency.setValueAtTime(low * 1.5, at);
    tone.frequency.exponentialRampToValueAtTime(low, at + long);
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(loud, at + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + long);
    tone.connect(gain).connect(ears.destination);
    tone.start(at);
    tone.stop(at + long + 0.02);
  };
  const nameButton = () => {
    const text = TEXT[document.documentElement.lang] || TEXT.en;
    $("listen").setAttribute("aria-pressed", String(Boolean(ears)));
    $("listen").setAttribute("aria-label", text.listen);
    $("listen").title = ears ? text.hush : text.listen;
  };
  $("listen").addEventListener("click", () => {
    const { music } = PAGE;
    if (ears) {
      ears.close();
      ears = null;
      if (music) music.volume = before;
    } else {
      const Context = window.AudioContext || window.webkitAudioContext;
      if (!Context) return;
      ears = new Context();
      if (music) { before = music.volume; music.volume = before * 0.15; }
    }
    nameButton();
  });
  // Moving the volume slider while listening is a new choice, not something to undo.
  $("volume").addEventListener("input", () => { if (ears && PAGE.music) before = PAGE.music.volume; });

  const beat = () => {
    rr = 60 / rate;
    label();
    if (ears?.state === "running" && !document.hidden) {
      thump(ears.currentTime + 0.03, 46, 0.13, 0.7);
      thump(ears.currentTime + 0.03 + 0.31 * Math.sqrt(rr), 62, 0.09, 0.42);
    }
    if (!still.matches && !document.hidden) {
      $("rate-icon").animate([{ transform: "scale(1.18)" }, { transform: "none" }], { duration: 260, easing: "ease-out" });
    }
  };

  // Move the heart on by `dt` seconds, and the trace with it.
  const live = (dt) => {
    stress *= Math.exp(-dt / 5);
    scared = Math.max(0, scared - dt);
    const target = Math.min(178, BASE[mind()] + stress);
    rate += (target - rate) * (1 - Math.exp(-dt / (target > rate ? 0.9 : 2.4)));
    const steps = Math.max(1, Math.ceil(dt * SPEED * 2));
    for (let i = 0; i < steps; i++) {
      since += dt / steps;
      if (since >= rr) { since -= rr; beat(); }
      const before = Math.floor(head);
      head = (head + dt * SPEED / steps) % width;
      const now = Math.floor(head), v = lead(since, rr);
      // Several samples share a pixel: keep the tallest, so no peak is ever skipped.
      if (now !== before || trace[now] === undefined || Math.abs(v) > Math.abs(trace[now])) trace[now] = v;
    }
  };

  const tick = (now) => {
    requestAnimationFrame(tick);
    const dt = Math.min(0.1, (now - last) / 1000);
    if (dt < 0.015) return;
    last = now;
    if (!width) return;
    live(dt);
    draw();
  };

  const resize = () => {
    const next = Math.round(canvas.clientWidth), tall = Math.round(canvas.clientHeight);
    if (!next || next === width && tall === height) return;
    const fresh = next !== width;
    width = next;
    height = tall;
    scale = Math.min(devicePixelRatio || 1, 3);
    canvas.width = width * scale;
    canvas.height = height * scale;
    if (fresh) {
      trace = [];
      head = 0;
      live(width / SPEED * 0.98);   // starts with a full screen, not an empty one
    }
    draw();
  };

  PAGE.poke = () => { scared = 5; if (still.matches) label(); };
  PAGE.soothe = () => { scared = stress = 0; rate = Math.min(rate, 72); label(); };
  addEventListener("pointermove", (event) => {
    if (pointer) {
      moved = Math.hypot(event.clientX - pointer[0], event.clientY - pointer[1]);
      if (moved < 400) stress = Math.min(38, stress + moved / 90);
    }
    pointer = [event.clientX, event.clientY];
  }, { passive: true });

  new ResizeObserver(resize).observe(canvas);
  nameButton();
  new MutationObserver(() => { label(); nameButton(); }).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
  label();
  if (still.matches) setInterval(() => { live(1); label(); draw(); }, 1000);
  else requestAnimationFrame(tick);
})();

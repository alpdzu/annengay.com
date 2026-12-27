(() => {
  const $ = (id) => document.getElementById(id);
  // Empty fields are only shown while you preview the page on your own computer.
  const preview = location.protocol === "file:" ||
    ["localhost", "127.0.0.1"].includes(location.hostname);

  const UI = {
    en: {
      links: "Links", copy: "Copy", copied: "Copied", notSet: "not set",
      noTagline: "Your tagline goes here", noText: "Not written yet",
      musicOn: "Play music", musicOff: "Mute music", song: "About the song",
    },
    tr: {
      links: "Bağlantılar", copy: "Kopyala", copied: "Kopyalandı", notSet: "ayarlanmadı",
      noTagline: "Kısa açıklaman buraya", noText: "Henüz yazılmadı",
      musicOn: "Müziği aç", musicOff: "Müziği kapat", song: "Şarkı hakkında",
    },
  };

  // Always English, unless this visitor picked a language before.
  const savedLang = () => {
    try { return localStorage.getItem("lang"); } catch { return null; }
  };
  let lang = savedLang();
  if (!Object.hasOwn(UI, lang)) lang = "en";

  // Text is either one string, or { en, tr }. Falls back to the other language.
  const t = (value) =>
    value && typeof value === "object" ? value[lang] || value.en || value.tr || "" : value || "";

  // Section text never borrows the other language: EN shows only en, TR only tr.
  const sectionText = (section) =>
    section.text && typeof section.text === "object" ? section.text[lang] || "" : section.text || "";

  const fill = (el, text, hint) => {
    el.hidden = !text && !preview;
    el.textContent = text || hint;
    el.classList.toggle("empty", !text);
  };

  // The font has no small raised letters (like ᵈᶻᵘ), so draw them as normal
  // letters in <sup>. That keeps them in the same style as the rest of the name.
  const RAISED = "ᵃᵇᶜᵈᵉᶠᵍʰⁱʲᵏˡᵐⁿᵒᵖʳˢᵗᵘᵛʷˣʸᶻ";
  const NORMAL = "abcdefghijklmnoprstuvwxyz";
  const showName = (name) => {
    const parts = name.split(new RegExp("([" + RAISED + "]+)")).filter(Boolean);
    $("name").replaceChildren(...parts.map((part) => {
      if (!RAISED.includes(part[0])) return part;
      const sup = document.createElement("sup");
      sup.textContent = [...part].map((c) => NORMAL[RAISED.indexOf(c)]).join("");
      return sup;
    }));
  };

  const icon = (name) => {
    const ns = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(ns, "svg");
    const use = document.createElementNS(ns, "use");
    const id = $("i-" + name) ? name : "link";
    use.setAttribute("href", "#i-" + id);
    svg.setAttribute("aria-hidden", "true");
    svg.append(use);
    return svg;
  };

  let timer;
  const say = (text) => {
    $("status").textContent = text;
    clearTimeout(timer);
    timer = setTimeout(() => { $("status").textContent = ""; }, 2500);
  };

  const gameLogos = () => {
    const row = document.createElement("span");
    row.className = "games";
    row.append(...SITE.games.map((game) => {
      const img = new Image(44, 44);
      img.src = game.image;
      img.alt = img.title = game.name;
      return img;
    }));
    return row;
  };

  const sectionBox = (section) => {
    const box = document.createElement("details");
    box.open = Boolean(section.open);
    // Remember what the visitor opened, so switching language keeps it.
    box.addEventListener("toggle", () => { section.open = box.open; });
    const title = document.createElement("summary");
    title.textContent = t(section.title);
    const text = document.createElement("p");
    fill(text, sectionText(section), UI[lang].noText);
    const [before, after] = text.textContent.split("{games}");
    if (after !== undefined) text.replaceChildren(before, gameLogos(), after);
    box.append(title, text);
    return box;
  };

  const linkRow = (link) => {
    const ui = UI[lang];
    const empty = !link.url && !link.copy;
    const el = document.createElement(empty ? "div" : link.copy ? "button" : "a");
    el.className = empty ? "link empty" : "link";
    if (link.copy) {
      el.type = "button";
      el.title = ui.copy + ": " + link.copy;
      el.addEventListener("click", async () => {
        try {
          await navigator.clipboard.writeText(link.copy);
          say(ui.copied + ": " + link.copy);
        } catch {
          say(t(link.label) + ": " + link.copy);
        }
      });
    } else if (link.url) {
      el.href = link.url;
      if (!link.url.startsWith("mailto:")) {
        el.target = "_blank";
        el.rel = "noopener me";
      }
    }

    const label = document.createElement("span");
    label.textContent = t(link.label);
    const handle = document.createElement("span");
    handle.className = "handle";
    handle.textContent = empty ? ui.notSet : t(link.handle) || link.copy || "";
    el.append(icon(link.icon), label, handle);

    const li = document.createElement("li");
    li.append(el);
    return li;
  };

  // Background music. Browsers usually block sound until the visitor clicks,
  // taps or presses a key, so if autoplay fails it starts on the first of those.
  const music = SITE.music && SITE.music.file ? new Audio() : null;
  let entered = !t(SITE.enter);

  // Always on, unless this visitor muted it before.
  let wanted = true;
  try { wanted = localStorage.getItem("music") !== "off"; } catch { /* private mode */ }

  const labelSound = () => {
    if (!music) return;
    const text = music.paused ? UI[lang].musicOn : UI[lang].musicOff;
    // Only a visitor who muted it sees the muted icon, not one still waiting for sound.
    $("sound").classList.toggle("playing", wanted);
    $("sound").setAttribute("aria-label", text);
    $("sound").title = text;
  };

  const clock = (seconds) =>
    Math.floor(seconds / 60) + ":" + String(Math.floor(seconds % 60)).padStart(2, "0");

  const setUpSong = () => {
    const showLength = () => {
      if (Number.isFinite(music.duration)) $("total").textContent = clock(music.duration);
    };
    music.addEventListener("loadedmetadata", showLength);
    music.addEventListener("durationchange", showLength);
    music.addEventListener("timeupdate", () => { $("now").textContent = clock(music.currentTime); });
    $("song").hidden = false;

    // Oscilloscope: one soft line that follows the sound wave.
    const canvas = $("scope");
    const pen = canvas.getContext("2d");
    const POINTS = 56;
    const line = new Float32Array(POINTS);
    const still = matchMedia("(prefers-reduced-motion: reduce)");
    let context, analyser, samples, frame = 0, loudest = 0;

    const draw = () => {
      const width = canvas.clientWidth, height = canvas.clientHeight;
      const scale = window.devicePixelRatio || 1;
      const w = Math.round(width * scale), h = Math.round(height * scale);
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      pen.setTransform(scale, 0, 0, scale, 0, 0);
      pen.clearRect(0, 0, width, height);
      pen.strokeStyle = "#FFFFFF";
      pen.lineWidth = 2;
      pen.lineCap = pen.lineJoin = "round";

      const x = (i) => 1 + (i / (POINTS - 1)) * (width - 2);
      // Fade the wave to nothing at both ends, and never let it leave the canvas.
      const y = (i) => height / 2 +
        Math.tanh(line[i]) * Math.sin((i / (POINTS - 1)) * Math.PI) * (height / 2 - 2);
      pen.beginPath();
      pen.moveTo(x(0), y(0));
      for (let i = 1; i < POINTS - 1; i++) {
        pen.quadraticCurveTo(x(i), y(i), (x(i) + x(i + 1)) / 2, (y(i) + y(i + 1)) / 2);
      }
      pen.lineTo(x(POINTS - 1), y(POINTS - 1));
      pen.stroke();
    };

    const tick = () => {
      const live = analyser && !music.paused && !still.matches;
      const step = 24;
      let start = 0;
      if (live) {
        analyser.getFloatTimeDomainData(samples);
        // Start where the wave crosses zero, so the line sways instead of jittering.
        const last = samples.length - POINTS * step;
        for (let i = 1; i < last; i++) {
          if (samples[i - 1] < 0 && samples[i] >= 0) { start = i; break; }
        }
      }
      const wave = new Float32Array(POINTS);
      let peak = 0;
      for (let i = 0; live && i < POINTS; i++) {
        for (let j = 0; j < step; j++) wave[i] += samples[start + i * step + j] / step;
        peak = Math.max(peak, Math.abs(wave[i]));
      }
      // Scale to the recent loudness, so quiet parts of the song still move.
      loudest = Math.max(peak, loudest * 0.99);
      const gain = 0.9 / (loudest + 0.01 * (music.volume || 1));

      let moving = 0;
      for (let i = 0; i < POINTS; i++) {
        line[i] += (wave[i] * gain - line[i]) * 0.3;
        moving = Math.max(moving, Math.abs(line[i]));
      }
      draw();
      frame = live || moving > 0.002 ? requestAnimationFrame(tick) : 0;
    };
    const animate = () => { if (!frame) frame = requestAnimationFrame(tick); };

    // The sound is only sent through the analyser once the browser lets it run.
    // Until then, or if it never does, the music simply plays without the wave.
    const listen = async () => {
      const Context = window.AudioContext || window.webkitAudioContext;
      if (!Context || location.protocol === "file:") return;
      try {
        context ??= new Context();
        await context.resume();
        if (!analyser && context.state === "running") {
          const node = context.createAnalyser();
          node.fftSize = 4096;
          const source = context.createMediaElementSource(music);
          source.connect(context.destination);
          source.connect(node);
          samples = new Float32Array(node.fftSize);
          analyser = node;
        }
        animate();
      } catch { /* no wave, the music still plays */ }
    };
    music.addEventListener("play", listen);
    // Some browsers only allow the analyser after a click, even if music is playing.
    document.addEventListener("click", () => { if (!analyser && !music.paused) listen(); });
    music.addEventListener("pause", animate);
    new ResizeObserver(draw).observe(canvas);
  };

  const setUpMusic = () => {
    music.preload = "metadata"; // enough to know the length
    music.loop = true;
    music.volume = SITE.music.volume;
    music.src = SITE.music.file;
    music.addEventListener("play", labelSound);
    music.addEventListener("pause", labelSound);
    setUpSong();

    const gestures = ["pointerdown", "pointerup", "click", "keydown"];
    const stopWaiting = () => gestures.forEach((g) => document.removeEventListener(g, onGesture));
    const start = () => music.play().then(stopWaiting, () => { /* blocked for now */ });
    const onGesture = (event) => {
      if (entered && wanted && !$("sound").contains(event.target)) start();
    };
    gestures.forEach((g) => document.addEventListener(g, onGesture));

    $("sound").hidden = false;
    $("sound").addEventListener("click", () => {
      // On the enter screen nothing plays yet, so this only sets the choice.
      wanted = entered ? music.paused : !wanted;
      try { localStorage.setItem("music", wanted ? "on" : "off"); } catch { /* private mode */ }
      if (!wanted) { stopWaiting(); music.pause(); }
      else if (entered) start();
      labelSound();
    });

    // Pause while the visitor is in another tab, e.g. watching one of the videos.
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) music.pause();
      else if (entered && wanted) start();
    });

    const begin = () => { if (wanted && !document.hidden) start(); };
    if (entered) begin();
    else $("enter").addEventListener("click", begin);
  };

  const setUpEnter = () => {
    const root = document.documentElement;
    const reveal = () => {
      const steps = document.querySelectorAll(".profile > :not(.sections, .links, .status, noscript), details, .links li, .song > *");
      steps.forEach((el, i) => { el.dataset.step = ""; el.style.setProperty("--i", i); });
      root.classList.add("entering");
      root.classList.remove("waiting");
      setTimeout(() => root.classList.remove("entering"), 1200 + steps.length * 50);
    };
    if (entered) { reveal(); return; }
    $("enter").addEventListener("click", () => {
      entered = true;
      reveal();
    });
    // Enter or space works without having to tab to the button first.
    document.addEventListener("keydown", (event) => {
      if (entered || event.target !== document.body) return;
      if (event.key === "Enter" || event.key === " ") { event.preventDefault(); $("enter").click(); }
    });
  };

  const render = () => {
    document.documentElement.lang = lang;
    document.title = t(SITE.name);
    showName(t(SITE.name));
    $("enter-text").textContent = t(SITE.enter);
    fill($("tagline"), t(SITE.tagline), UI[lang].noTagline);
    $("sections").replaceChildren(
      ...SITE.sections.filter((s) => preview || sectionText(s)).map(sectionBox));
    $("links").setAttribute("aria-label", UI[lang].links);
    $("links").replaceChildren(
      ...SITE.links.filter((l) => preview || l.url || l.copy).map(linkRow));
    $("status").textContent = "";
    if (music) {
      const link = SITE.music.creditLink;
      $("song").setAttribute("aria-label", UI[lang].song);
      $("credit").textContent = t(SITE.music.credit);
      $("credit-link").hidden = !link;
      if (link) {
        $("credit-link").textContent = t(link.label);
        $("credit-link").href = link.url;
      }
    }
    labelSound();
    for (const button of $("lang").children) {
      button.setAttribute("aria-pressed", String(button.dataset.lang === lang));
    }
  };

  for (const button of $("lang").children) {
    button.addEventListener("click", () => {
      lang = button.dataset.lang;
      try { localStorage.setItem("lang", lang); } catch { /* private mode */ }
      render();
    });
  }

  if (SITE.avatar) $("avatar").src = SITE.avatar;
  else $("avatar").remove();
  render();
  setUpEnter();
  if (music) setUpMusic();
})();

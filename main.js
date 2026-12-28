// Shared with the other scripts.
const PAGE = {};

(() => {
  const $ = (id) => document.getElementById(id);
  // Empty fields are only shown while you preview the page on your own computer.
  const preview = location.protocol === "file:" ||
    ["localhost", "127.0.0.1"].includes(location.hostname);

  const UI = {
    en: {
      links: "Links", copy: "Copy", copied: "Copied", notSet: "not set",
      noText: "Not written yet", total: "Total", recent: "Last 2 weeks", achievements: "Achievements", most: "Most Played Classes", h: "h",
      seek: "Song position", volume: "Volume",
      back: "Back 10 seconds", skip: "Forward 10 seconds",
      musicOn: "Play music", musicOff: "Mute music", song: "About the song",
      online: "Online", idle: "Idle", dnd: "Do not disturb", offline: "Offline",
      mine: "{} for me", updated: "Updated {}", playing: "Playing right now", hit: "Hit the logo", minutes: "min",
      doing: ["Playing {}", "Streaming {}", "Listening to {}", "Watching {}", "", "Competing in {}"],
    },
    tr: {
      links: "Bağlantılar", copy: "Kopyala", copied: "Kopyalandı", notSet: "ayarlanmadı",
      noText: "Henüz yazılmadı", total: "Toplam", recent: "Son 2 hafta", achievements: "Başarımlar", most: "En Çok Oynadığım Sınıflar", h: "sa",
      seek: "Şarkının konumu", volume: "Ses düzeyi",
      back: "10 saniye geri", skip: "10 saniye ileri",
      musicOn: "Müziği aç", musicOff: "Müziği kapat", song: "Şarkı hakkında",
      online: "Çevrimiçi", idle: "Boşta", dnd: "Rahatsız etmeyin", offline: "Çevrimdışı",
      mine: "Bende saat {}", updated: "{} güncellendi", playing: "Şu an oynuyorum", hit: "Logoya vur", minutes: "dk",
      doing: ["{} oynuyor", "{} yayınlıyor", "{} dinliyor", "{} izliyor", "", "{} yarışında"],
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

  const copyText = async (text, name) => {
    try {
      await navigator.clipboard.writeText(text);
      say(UI[lang].copied + ": " + text);
    } catch {
      say(name + ": " + text);
    }
  };

  // Turns [words](target) into something clickable.
  const richText = (text) => {
    const parts = [];
    let end = 0;
    for (const match of text.matchAll(/\[([^\]]+)\]\(([^)]+)\)/g)) {
      parts.push(text.slice(end, match.index));
      end = match.index + match[0].length;
      const [, words, target] = match;
      const copy = target.startsWith("copy:") ? target.slice(5) : "";
      // Always a link: a real button could be torn from the bracket before it.
      const el = document.createElement("a");
      el.className = "inline";
      el.textContent = words;
      if (copy) {
        el.href = "#";
        el.role = "button";
        el.title = UI[lang].copy + ": " + copy;
        el.addEventListener("click", (event) => { event.preventDefault(); copyText(copy, words); });
        el.addEventListener("keydown", (event) => {
          if (event.key === " ") { event.preventDefault(); el.click(); }
        });
      } else {
        el.href = target;
        if (!target.startsWith("mailto:")) { el.target = "_blank"; el.rel = "noopener"; }
      }
      parts.push(el);
    }
    return [...parts, text.slice(end)];
  };

  const showFetch = () => {
    const box = SITE.fastfetch;
    $("fetch").hidden = !box;
    if (!box) return;
    $("fetch-title").textContent = box.title;
    $("fetch-rows").replaceChildren(...box.rows.flatMap(([key, value]) => {
      const dt = document.createElement("dt");
      const dd = document.createElement("dd");
      dt.textContent = key;
      dd.textContent = t(value);
      return [dt, dd];
    }));
  };

  // The record: grooves, two streaks of light, and a round label with the cover on it.
  const paintRecord = (picture) => {
    const canvas = $("record"), pen = canvas.getContext("2d"), size = canvas.width, half = size / 2;
    const circle = (radius, color) => { pen.fillStyle = color; pen.beginPath(); pen.arc(half, half, radius, 0, Math.PI * 2); pen.fill(); };
    pen.clearRect(0, 0, size, size);
    circle(half - 1, "#1E1E20");
    pen.strokeStyle = "#3A3A3C";
    pen.lineWidth = 2.4;
    for (let radius = half * 0.45; radius < half - 4; radius += 9.5) { pen.beginPath(); pen.arc(half, half, radius, 0, Math.PI * 2); pen.stroke(); }
    if (pen.createConicGradient) {   // Safari before 16 goes without the light
      const light = pen.createConicGradient(40 / 180 * Math.PI - Math.PI / 2, half, half);
      for (const [at, alpha] of [[0, 0], [0.06, 0], [0.12, 0.3], [0.18, 0], [0.56, 0], [0.62, 0.3], [0.68, 0], [1, 0]]) light.addColorStop(at, `rgba(255, 255, 255, ${alpha})`);
      circle(half - 1, light);
    }
    pen.strokeStyle = "rgba(255, 255, 255, .4)";
    pen.lineWidth = 4;
    pen.beginPath();
    pen.arc(half, half, half - 3, 0, Math.PI * 2);
    pen.stroke();
    // The white ring keeps the cover's dark parts from melting into the record.
    const label = half * 0.44;
    circle(label, "#FFFFFF");
    pen.save();
    pen.beginPath();
    pen.arc(half, half, label - 5, 0, Math.PI * 2);
    pen.clip();
    if (picture) pen.drawImage(picture, half - label, half - label, label * 2, label * 2);
    else { pen.fillStyle = "#B9B9BA"; pen.fillRect(half, half - label, label, label * 2); }
    pen.restore();
    circle(label * 0.07, "#0B0B0C");
  };

  const showAlbum = () => {
    const album = SITE.favoriteAlbum;
    $("album").hidden = !album;
    if (!album) return;
    $("album-title").textContent = t(album.title);
    $("album-name").textContent = album.name;
    $("album-artist").textContent = album.artist;
    $("album-note").textContent = t(album.note);
    $("album-note").hidden = !t(album.note);
    const link = $("album-link");
    if (album.url) link.href = album.url;
    link.setAttribute("aria-label", album.name + ", " + album.artist);
    // Without a picture, or if it can't be loaded, the title is printed on the sleeve.
    const cover = $("cover");
    const print = () => {
      const words = document.createElement("span");
      words.setAttribute("aria-hidden", "true");
      words.textContent = album.name.split(" ").join("\n");
      cover.replaceChildren(words);
      paintRecord();
    };
    if (!album.cover) { print(); return; }
    if (cover.querySelector("img")) return;
    const picture = document.createElement("img");
    picture.alt = "";
    picture.addEventListener("error", print);
    // The middle of the record shows the same picture.
    picture.addEventListener("load", () => paintRecord(picture));
    picture.src = album.cover;
    cover.replaceChildren(picture);
  };

  // Favorite game, with numbers from Steam. Without them only the logo shows.
  let tf2 = null;
  const showGame = () => {
    const game = SITE.favoriteGame;
    $("game").hidden = !game;
    if (!game) return;
    const ui = UI[lang];
    $("game-title").textContent = t(game.title);
    $("game-logo").src = game.image;
    $("hit").setAttribute("aria-label", ui.hit);
    const playing = (presence?.activities || []).some((a) => a.type === 0 && a.name === game.name);
    $("game-name").textContent = playing ? ui.playing : game.name;
    $("game-stats").hidden = !tf2;
    if (!tf2) return;

    const hours = (n) => n.toLocaleString(lang) + " " + ui.h;
    const make = (tag, text) => {
      const el = document.createElement(tag);
      el.textContent = text;
      return el;
    };
    const rows = [
      [ui.recent, hours(tf2.recent)],
      [ui.achievements, tf2.achievements.join("/")],
    ];
    if (tf2.total) rows.unshift([ui.total, hours(tf2.total)]);
    $("game-rows").replaceChildren(...rows.flatMap(([key, value]) => [make("dt", key), make("dd", value)]));

    const top = tf2.classes.slice(0, game.classes);
    $("game-most").textContent = ui.most;
    $("game-classes").replaceChildren(...top.flatMap((one) => {
      const bar = make("dd", "");
      bar.style.setProperty("--part", one.hours / (top[0].hours || 1));
      bar.append(make("i", ""), make("span", hours(one.hours)));
      const name = make("dt", SITE.classMoves ? "" : one.name);
      if (SITE.classMoves) {
        const button = make("button", one.name);
        button.type = "button";
        button.addEventListener("click", () => PAGE.move?.(one.name));
        name.append(button);
      }
      return [name, bar];
    }));
    $("game-updated").textContent = ui.updated.replace("{}", ago(tf2.updated));
  };
  const ago = (when) => {
    const minutes = Math.min(0, (Date.parse(when) - Date.now()) / 60000);
    const say = new Intl.RelativeTimeFormat(lang, { numeric: "auto" });
    if (minutes > -60) return say.format(Math.round(minutes), "minute");
    if (minutes > -1440) return say.format(Math.round(minutes / 60), "hour");
    return say.format(Math.round(minutes / 1440), "day");
  };

  // Click the game's logo: a hit number pops out, sometimes a critical one.
  const setUpHits = () => {
    const button = $("hit"), logo = $("game-logo");
    const still = matchMedia("(prefers-reduced-motion: reduce)");
    let slow;
    button.addEventListener("click", () => {
      const crit = Math.random() < 0.12;
      const number = document.createElement("span");
      number.className = crit ? "damage crit" : "damage";
      number.setAttribute("aria-hidden", "true");
      // Pyro's flare gun: 30 damage, 90 on a critical hit.
      number.textContent = crit ? "CRITICAL HIT!\n-90" : "-30";
      number.style.left = 30 + Math.random() * 40 + "%";
      button.append(number);
      number.animate(still.matches
        ? [{ opacity: 1 }, { opacity: 1, offset: 0.8 }, { opacity: 0 }]
        : [{ opacity: 1, translate: "-50% 0" }, { opacity: 1, offset: 0.6 }, { opacity: 0, translate: "-50% -56px" }],
      { duration: crit ? 1300 : 900, easing: "cubic-bezier(.22, 1, .36, 1)" }).onfinish = () => number.remove();
      if (still.matches) return;
      const spin = logo.getAnimations().find((a) => a.animationName === "spin");
      spin?.updatePlaybackRate(crit ? 14 : 6);
      clearTimeout(slow);
      slow = setTimeout(() => spin?.updatePlaybackRate(1), crit ? 1100 : 500);
    });
  };
  const setUpGame = () => {
    if (!SITE.favoriteGame) return;
    // The copy that came with the site shows at once; the fresh numbers replace it.
    for (const url of ["tf2.json", "https://raw.githubusercontent.com/alpdzu/annengay.com/data/tf2.json"]) {
      fetch(url).then((answer) => answer.ok ? answer.json() : null).then((data) => {
        if (!data || tf2 && tf2.updated >= data.updated) return;
        tf2 = data;
        showGame();
      }).catch(() => { /* the other one may still work */ });
    }
  };

  // Live Discord status, read from Lanyard. Nothing is shown if it can't be read.
  let presence = null;
  const showPresence = () => {
    const ui = UI[lang];
    // Without an ID, your own computer shows an example so you can see the look.
    const example = !SITE.discordId && preview;
    const now = example
      ? { discord_status: "online", activities: [{ type: 0, name: "Deadlock" }] }
      : presence;
    mood(now ? now.discord_status : "online");
    $("dot").hidden = $("presence").hidden = !now;
    if (!now) return;
    const status = ["online", "idle", "dnd"].includes(now.discord_status) ? now.discord_status : "offline";
    const activity = (now.activities || []).find((a) => a.name && ui.doing[a.type]);
    const what = activity && (activity.type === 2 && activity.details ? activity.details : activity.name);
    $("dot").dataset.status = status;
    // How long a game has been running. Songs and videos restart too often for that.
    const start = activity?.type === 0 && activity.timestamps?.start;
    const minutes = start ? Math.floor((Date.now() - start) / 60000) : 0;
    const time = minutes >= 60 ? Math.floor(minutes / 60) + " " + ui.h + " " + (minutes % 60) + " " + ui.minutes
      : minutes + " " + ui.minutes;
    $("presence").replaceChildren(icon("discord"),
      ui[status] + (activity ? " · " + ui.doing[activity.type].replace("{}", () => what) : "") +
      (minutes > 0 ? " · " + time : ""));
    $("presence").classList.toggle("empty", example);
  };
  const setUpPresence = () => {
    if (!SITE.discordId) return;
    let failed = 0;
    const update = async () => {
      if (document.hidden) return;
      try {
        const answer = await fetch("https://api.lanyard.rest/v1/users/" + encodeURIComponent(SITE.discordId));
        if (!answer.ok) throw new Error(answer.status);
        presence = (await answer.json()).data;
        failed = 0;
      } catch {
        // One lost answer is no news. After three in a row the status is too old to show.
        if (++failed >= 3) presence = null;
      }
      showPresence();
      showGame();
    };
    update();
    setInterval(update, 30000);
    document.addEventListener("visibilitychange", update);
  };

  const myTime = () => new Date().toLocaleTimeString(lang === "tr" ? "tr" : "en-GB",
    { timeZone: SITE.timeZone, hour: "2-digit", minute: "2-digit" });
  const showClock = () => {
    $("clock").hidden = !SITE.timeZone;
    if (SITE.timeZone) $("clock").textContent = UI[lang].mine.replace("{}", myTime());
    const [day, month] = new Date().toLocaleDateString("en-GB",
      { timeZone: SITE.timeZone || undefined, day: "2-digit", month: "2-digit" }).split("/");
    $("hat").hidden = !SITE.birthday || SITE.birthday !== month + "-" + day;
  };

  // The bear: its eyes follow the cursor and blink, and it sleeps when Discord says offline.
  let mood = () => {};
  const setUpBear = () => {
    if (!SITE.liveBear || SITE.avatar !== "assets/avatar.png") return;
    const eyes = $("eyes"), pupils = eyes.firstElementChild, lid = eyes.lastElementChild;
    const still = matchMedia("(prefers-reduced-motion: reduce)");
    const parts = ["assets/bear.png", "assets/bear-pupils.png", "assets/bear-eyes.png"].map((src) => {
      const image = new Image();
      image.src = src;
      return image.decode();
    });
    let resting = 0;   // how far the lids are closed: 0 open, 1 asleep
    const close = (part) => { lid.style.transform = `translateY(${(part - 1) * 100}%)`; };
    mood = (status) => {
      resting = status === "offline" ? 1 : status === "idle" ? 0.45 : 0;
      close(resting);
      eyes.parentElement.classList.toggle("asleep", resting === 1);
      document.querySelector("link[rel=icon]").href = resting === 1 ? "assets/favicon-asleep.png" : "assets/favicon.png";
    };
    // The plain picture stays until all parts are there.
    Promise.all(parts).then(() => { $("avatar").src = "assets/bear.png"; eyes.hidden = false; }, () => {});

    const blink = () => {
      setTimeout(blink, 3000 + Math.random() * 5000);
      if (document.hidden || still.matches || resting === 1) return;
      close(1);
      setTimeout(() => close(resting), 130);
    };
    setTimeout(blink, 3000);
    addEventListener("pointermove", (event) => {
      if (still.matches) return;
      const box = eyes.getBoundingClientRect();
      const x = event.clientX - box.left - box.width / 2, y = event.clientY - box.top - box.height / 2;
      const far = Math.hypot(x, y) || 1, reach = Math.min(1, far / 160);
      pupils.style.transform = `translate(${x / far * reach * 3}px, ${y / far * reach * 3}px)`;
    }, { passive: true });
    // Poke it and it squeezes its eyes shut, or wakes up for a moment.
    $("avatar").parentElement.addEventListener("click", () => {
      close(resting === 1 ? 0.35 : 1);
      setTimeout(() => close(resting), resting === 1 ? 1600 : 420);
    });
  };

  // Opens and closes a section softly. A click halfway turns it around from there.
  const glide = (box, title, fold) => {
    let moving = null;
    title.addEventListener("click", (event) => {
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      event.preventDefault();
      const opening = !box.open || box.classList.contains("closing");
      const from = box.open ? fold.offsetHeight : 0;
      const seen = box.open ? getComputedStyle(fold).opacity : 0;
      moving?.cancel();
      box.open = true;
      box.classList.toggle("closing", !opening);
      moving = fold.animate(
        [{ height: from + "px", opacity: seen },
          { height: (opening ? fold.scrollHeight : 0) + "px", opacity: opening ? 1 : 0 }],
        { duration: 320, easing: "cubic-bezier(.3, 0, .2, 1)", fill: "both" });
      moving.onfinish = () => {
        if (!opening) box.open = false;
        box.classList.remove("closing");
        moving.cancel();
        moving = null;
      };
    });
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
    text.replaceChildren(...richText(text.textContent));
    const fold = document.createElement("div");
    fold.className = "fold";
    fold.append(text);
    box.append(title, fold);
    glide(box, title, fold);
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
      el.addEventListener("click", () => copyText(link.copy, t(link.label)));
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
    $("play").classList.toggle("playing", !music.paused);
    $("play").setAttribute("aria-label", text);
    $("play").title = text;
    for (const id of ["back", "skip"]) {
      $(id).setAttribute("aria-label", UI[lang][id]);
      $(id).title = UI[lang][id];
    }
    $("sound").setAttribute("aria-label", text);
    $("sound").title = text;
  };

  const clock = (seconds) =>
    Math.floor(seconds / 60) + ":" + String(Math.floor(seconds % 60)).padStart(2, "0");

  const setUpSong = () => {
    const seek = $("seek");
    let dragging = false;
    const showLength = () => {
      if (!Number.isFinite(music.duration)) return;
      $("total").textContent = clock(music.duration);
      seek.max = Math.floor(music.duration);
      showTime();
    };
    const position = () => dragging ? Number(seek.value) : music.currentTime;
    const showTime = () => {
      if (!dragging) seek.value = music.currentTime;
      $("now").textContent = clock(position());
      seek.setAttribute("aria-valuetext", clock(position()));
      draw();
    };
    // While dragging only the time moves; the song jumps when you let go.
    seek.addEventListener("input", () => { dragging = true; showTime(); });
    seek.addEventListener("change", () => {
      music.currentTime = Number(seek.value);
      dragging = false;
      showTime();
    });
    const jump = (by) => {
      if (!Number.isFinite(music.duration)) return;
      music.currentTime = (music.currentTime + by + music.duration) % music.duration;
      showTime();
    };
    $("back").addEventListener("click", () => jump(-10));
    $("skip").addEventListener("click", () => jump(10));
    $("play").addEventListener("click", () => $("sound").click());
    music.addEventListener("loadedmetadata", showLength);
    music.addEventListener("durationchange", showLength);
    // After a reload in the same tab the song goes on where it was.
    music.addEventListener("loadedmetadata", () => {
      try {
        const at = Number(sessionStorage.getItem("song"));
        if (at > 0 && at < music.duration - 5) music.currentTime = at;
      } catch { /* private mode */ }
    }, { once: true });
    addEventListener("pagehide", () => {
      try { sessionStorage.setItem("song", String(music.currentTime)); } catch { /* private mode */ }
    });
    music.addEventListener("timeupdate", showTime);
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
        Math.tanh(line[i]) * Math.sin((i / (POINTS - 1)) * Math.PI) * (Math.min(height, 104) / 2 - 2);
      pen.beginPath();
      pen.moveTo(x(0), y(0));
      for (let i = 1; i < POINTS - 1; i++) {
        pen.quadraticCurveTo(x(i), y(i), (x(i) + x(i + 1)) / 2, (y(i) + y(i + 1)) / 2);
      }
      pen.lineTo(x(POINTS - 1), y(POINTS - 1));
      pen.globalAlpha = 0.35;
      pen.stroke();
      pen.globalAlpha = 1;

      // The part already played is bright, with a dot where the song is now.
      const done = music.duration ? Math.min(1, position() / music.duration) : 0;
      const at = 6 + done * (width - 12);
      pen.save();
      pen.beginPath();
      pen.rect(0, 0, at, height);
      pen.clip();
      pen.beginPath();
      pen.moveTo(x(0), y(0));
      for (let i = 1; i < POINTS - 1; i++) {
        pen.quadraticCurveTo(x(i), y(i), (x(i) + x(i + 1)) / 2, (y(i) + y(i + 1)) / 2);
      }
      pen.stroke();
      pen.restore();
      pen.fillStyle = "#FFFFFF";
      pen.beginPath();
      pen.arc(at, y(Math.round(done * (POINTS - 1))), 5, 0, Math.PI * 2);
      pen.fill();
    };

    let drawn = 0;
    const tick = (now) => {
      if (now - drawn < 12) { frame = requestAnimationFrame(tick); return; }   // no need for 255 a second
      drawn = now;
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
          analyser = PAGE.analyser = node;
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
    // iPhones don't let a page change the volume, so they get no slider.
    if (Math.abs(music.volume - SITE.music.volume) < 0.01) {
      const slider = $("volume");
      try {
        const saved = localStorage.getItem("volume");
        if (saved !== null && saved >= 0 && saved <= 1) music.volume = Number(saved);
      } catch { /* keep the default */ }
      const paint = () => slider.style.setProperty("--fill", slider.value + "%");
      slider.value = Math.round(music.volume * 100);
      paint();
      $("volume-row").hidden = false;
      slider.addEventListener("input", () => { music.volume = slider.value / 100; paint(); });
      slider.addEventListener("change", () => {
        try { localStorage.setItem("volume", String(music.volume)); } catch { /* private mode */ }
        if (!wanted && music.volume) $("sound").click(); // turning it up also unmutes
      });
    }
    if (SITE.music.creditLink && "mediaSession" in navigator && window.MediaMetadata) {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: document.title, artist: t(SITE.music.creditLink.label),
        artwork: [{ src: new URL("assets/avatar.png", location.href).href, sizes: "384x384", type: "image/png" }],
      });
    }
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
      const steps = document.querySelectorAll(".profile > :not(.sections, .links, noscript), details, .links li, .song > *");
      steps.forEach((el, i) => { el.dataset.step = ""; el.style.setProperty("--i", i); });
      root.classList.add("entering");
      root.classList.remove("waiting");
      PAGE.ripple?.(innerWidth / 2, innerHeight / 2, 1.6);
      setTimeout(() => root.classList.remove("entering"), 1200 + steps.length * 50);
    };
    if (entered) { reveal(); return; }
    const sleepy = SITE.sleepyEnter && SITE.liveBear;
    $("sleeper").hidden = !sleepy;
    $("enter").addEventListener("click", () => {
      if (entered) return;
      entered = true;
      if (!sleepy || matchMedia("(prefers-reduced-motion: reduce)").matches) { reveal(); return; }
      $("sleeper").classList.add("awake");
      setTimeout(reveal, 480);   // long enough to see it open its eyes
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
    $("tagline").textContent = t(SITE.tagline);
    $("tagline").hidden = !t(SITE.tagline);
    showFetch();
    showAlbum();
    showGame();
    showPresence();
    showClock();
    $("seek").setAttribute("aria-label", UI[lang].seek);
    $("volume").setAttribute("aria-label", UI[lang].volume);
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

  const setLang = (next) => {
    if (next === lang) return;
    lang = next;
    try { localStorage.setItem("lang", lang); } catch { /* private mode */ }
    render();
    // The new words fade in, so the switch is not a hard cut.
    for (const card of document.querySelectorAll(".card")) {
      for (const part of card.children) part.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 240, easing: "ease-out" });
    }
  };
  for (const button of $("lang").children) {
    button.addEventListener("click", () => setLang(button.dataset.lang));
  }

  // What the background needs from this file.
  Object.defineProperties(PAGE, Object.getOwnPropertyDescriptors({
    music,
    get lang() { return lang; },
    // online, idle, dnd or offline
    get status() { return presence ? presence.discord_status : "online"; },
  }));

  if (SITE.avatar) $("avatar").src = SITE.avatar;
  else $("avatar").remove();
  setUpBear();
  render();
  setInterval(showClock, 5000);
  setUpPresence();
  setUpGame();
  setUpHits();
  setUpEnter();
  if (music) setUpMusic();
})();

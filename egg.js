// Easter eggs: type a secret word anywhere on the page and its picture takes
// over the screen as a fast slideshow. Click or press Escape to stop it.
(() => {
  const eggs = (SITE.easterEggs || []).filter((egg) => egg.word)
    .map((egg) => ({ ...egg, word: egg.word.toLowerCase() }));
  if (!eggs.length) return;

  const MOVE = 330;   // milliseconds a slide takes to fly in
  const HOLD = 270;   // milliseconds it stays before the next one
  const EASE = "cubic-bezier(.2, .8, .2, 1)";
  // from: where the slide comes from. push: it shoves the last one out, with a
  // black gap between them. The rest makes each slide look different.
  const SLIDES = [
    { from: "bottom" },
    { from: "left", zoom: 1.35 },
    { from: "left", flip: true },
    { from: "top", zoom: 1.7 },
    { from: "top", flip: true, zoom: 1.2 },
    { from: "right", push: true },
    { from: "bottom", zoom: 1.5, flip: true },
    { from: "right", push: true, zoom: 1.15 },
    { from: "left", zoom: 1.9 },
    { from: "bottom", flip: true },
    { from: "top", zoom: 1.3 },
    { from: "right", push: true, zoom: 2.2 },
  ];
  const OFFSET = { bottom: [0, 1], top: [0, -1], left: [-1, 0], right: [1, 0] };
  const at = ([x, y], far = 100) => `translate(${x * far}%, ${y * far}%)`;
  const still = matchMedia("(prefers-reduced-motion: reduce)");

  let stop = null;
  const load = (egg) => {
    if (egg.picture) return;
    egg.picture = new Image();
    egg.picture.src = egg.image;
  };
  const wait = (ms, signal) => new Promise((done) => {
    const timer = setTimeout(done, ms);
    signal.addEventListener("abort", () => { clearTimeout(timer); done(); });
  });

  const makeSlide = (picture, { zoom = 1, flip = false }) => {
    const slide = document.createElement("div");
    const img = picture.cloneNode();
    img.alt = "";
    slide.append(img);
    if (!still.matches) {
      const side = flip ? -1 : 1;
      const scale = (extra) => ({ transform: `scale(${side * zoom * extra}, ${zoom * extra})` });
      img.animate([scale(1), scale(1.12)], { duration: 2 * (MOVE + HOLD), fill: "both" });
    }
    return slide;
  };

  const play = async (egg) => {
    if (stop) return;
    const ending = new AbortController();
    const { signal } = ending;
    stop = () => ending.abort();
    load(egg);
    const { picture } = egg;
    try { await picture.decode(); } catch { stop = egg.picture = null; return; }

    const stage = document.createElement("div");
    stage.className = egg.whole ? "egg whole" : "egg";
    stage.setAttribute("aria-hidden", "true");
    stage.addEventListener("click", stop);
    document.body.append(stage);

    if (still.matches) {
      stage.append(makeSlide(picture, {}));
      await wait(3000, signal);
    } else {
      let last = null;
      for (const slide of SLIDES) {
        if (signal.aborted) break;
        const next = makeSlide(picture, slide), from = OFFSET[slide.from], old = last;
        stage.append(next);
        const options = { duration: MOVE, easing: EASE, fill: "both" };
        next.animate([{ transform: at(from, slide.push ? 140 : 100) }, { transform: "none" }], options);
        if (old && slide.push) old.animate([{ transform: "none" }, { transform: at(from, -140) }], options);
        last = next;
        await wait(MOVE + HOLD, signal);
        old?.remove();
      }
    }
    // Timed, not "when the animation ends", so it also closes on time on a slow device.
    stage.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 250, fill: "both" });
    await new Promise((done) => setTimeout(done, 250));
    stage.remove();
    stop = null;
  };

  // Lets the terminal start one. Returns false if the word is no secret.
  PAGE.playEgg = (word) => {
    const egg = eggs.find((one) => one.word === word.toLowerCase());
    if (egg) play(egg);
    return Boolean(egg);
  };

  const longest = Math.max(...eggs.map((egg) => egg.word.length));
  let typed = "";
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") { stop?.(); return; }
    if (event.target.matches?.("input[type=text]")) return;   // the terminal checks its own words
    if (event.key.length !== 1 || event.ctrlKey || event.metaKey || event.altKey) return;
    typed = (typed + event.key.toLowerCase()).slice(-longest);
    for (const egg of eggs) {
      if (typed.endsWith(egg.word.slice(0, 3))) load(egg);   // fetch the picture just in time
      if (typed.endsWith(egg.word)) { typed = ""; play(egg); break; }
    }
  });
})();

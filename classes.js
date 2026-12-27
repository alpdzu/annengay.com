// Every TF2 class has a move. Click a class in the box, or type its name anywhere.
(() => {
  if (!SITE.classMoves) return;
  const $ = (id) => document.getElementById(id);
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const EASE = "cubic-bezier(.22, 1, .36, 1)";
  const wait = (ms) => new Promise((done) => setTimeout(done, ms));
  const some = (from, to) => from + Math.random() * (to - from);
  const middle = (el) => { const b = el.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; };
  const bear = () => $("dot").parentElement;
  const logo = () => $("game-logo");

  // Puts something on the page for one animation, then takes it away again.
  const throwOut = (what, x, y, size, frames, options) => {
    const el = document.createElement("div");
    el.className = "thrown" + (size ? "" : " shot");
    el.setAttribute("aria-hidden", "true");
    el.style.left = x + "px";
    el.style.top = y + "px";
    if (size) {
      el.style.width = el.style.height = size + "px";
      el.style.margin = `${-size / 2}px`;
      el.innerHTML = what;   // only the drawings below, never text from outside
    } else el.textContent = what;
    document.body.append(el);
    const run = el.animate(frames, { easing: EASE, fill: "both", ...options });
    run.onfinish = () => el.remove();
    return run.finished.catch(() => {});
  };
  const number = (text, x, y) => throwOut(text, x, y, 0,
    [{ opacity: 1, translate: "-50% -50%" }, { opacity: 1, offset: 0.6 }, { opacity: 0, translate: "-50% calc(-50% - 48px)" }], { duration: 900 });
  const spin = (rate, ms) => {
    const turning = logo().getAnimations().find((one) => one.animationName === "spin");
    turning?.updatePlaybackRate(rate);
    setTimeout(() => turning?.updatePlaybackRate(1), ms);
  };

  const CROSS = '<svg viewBox="0 0 24 24"><path d="M9 2h6v7h7v6h-7v7H9v-7H2V9h7Z"/></svg>';
  const BOMB = '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"/><path d="M12 1v4M12 19v4M1 12h4M19 12h4M4 4l3 3M17 17l3 3M20 4l-3 3M7 17l-3 3" style="stroke:#fff;stroke-width:2.500"/></svg>';
  const DOT = '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="7"/></svg>';

  const MOVES = {
    // Rocket jump
    async soldier() {
      const [x, y] = middle(bear());
      PAGE.ripple?.(x, y + 60, 1.8);
      PAGE.poke?.();
      number("-41", x + 64, y);
      await bear().animate([{ transform: "none" }, { transform: "translateY(-120px) rotate(-14deg)", easing: "cubic-bezier(.4, 0, 1, 1)" }, { transform: "none" }],
        { duration: 1100, easing: "cubic-bezier(0, .6, .4, 1)" }).finished;
      PAGE.ripple?.(x, y + 60, 1.2);
    },
    // Bonk
    async scout() {
      spin(16, 2600);
      PAGE.poke?.();
      const eyes = $("eyes").firstElementChild;
      await eyes.animate([{ transform: "translate(-4px, 0)" }, { transform: "translate(4px, 0)" }],
        { duration: 110, iterations: 22, direction: "alternate" }).finished;
    },
    async pyro() { PAGE.burn?.(); await wait(2600); },
    // Stickies, then boom
    async demoman() {
      const [cx, cy] = middle(logo());
      const spots = Array.from({ length: 5 }, (_, i) => [cx + Math.cos(i * 1.257 + 0.3) * 46, cy + Math.sin(i * 1.257 + 0.3) * 46]);
      for (const [i, [x, y]] of spots.entries()) {
        throwOut(BOMB, x, y, 26, [{ opacity: 0, transform: "translateY(-160px) rotate(-200deg)" }, { opacity: 1, transform: "none", offset: 0.35 }, { opacity: 1, transform: "none", offset: 0.96 }, { opacity: 0, transform: "scale(2)" }],
          { duration: 1500 - i * 40 });
        await wait(90);
      }
      await wait(1000);
      for (const [x, y] of spots) { number("-" + Math.round(some(90, 130)), x, y); PAGE.ripple?.(x, y, 0.8); await wait(50); }
    },
    async heavy() {
      $("game").animate([{ transform: "translateX(-1px)" }, { transform: "translateX(1px)" }], { duration: 60, iterations: 36, direction: "alternate" });
      for (let i = 0; i < 24; i++) {
        const [x, y] = middle(logo());
        number("-9", x + some(-70, 70), y + some(-44, 44));
        await wait(90);
      }
    },
    // A sentry, one level at a time
    async engineer() {
      for (const level of [1, 2, 3]) {
        const [x, y] = middle(logo());
        number("Level " + level, x, y - 56);
        await $("hit").animate([{ transform: "none" }, { transform: `scale(${1 - 0.06 * level})`, offset: 0.25 }, { transform: "none" }], { duration: 420, easing: EASE }).finished;
        await wait(200);
      }
    },
    async medic() {
      const [x, y] = middle(bear());
      PAGE.soothe?.();
      for (let i = 0; i < 12; i++) {
        const size = some(12, 22), side = some(-64, 64);
        throwOut(CROSS, x + side, y + some(10, 44), size, [{ opacity: 0, transform: "none" }, { opacity: 1, offset: 0.2 }, { opacity: 0, transform: `translateY(${-some(70, 130)}px)` }], { duration: some(1100, 1700) });
        await wait(90);
      }
    },
    async sniper() {
      const [x, y] = middle(logo());
      const from = [some(-260, -120), some(-90, 160)];
      await throwOut(DOT, x, y, 14, [
        { opacity: 0, transform: `translate(${from[0]}px, ${from[1]}px)` }, { opacity: 1, offset: 0.12, transform: `translate(${from[0] * 0.7}px, ${from[1]}px)` },
        { transform: `translate(24px, -30px)`, offset: 0.55 }, { transform: "translate(-8px, 6px)", offset: 0.75 }, { opacity: 1, transform: "none" }], { duration: 1700, easing: "ease-in-out" });
      number("-150", x, y - 20);
      spin(10, 700);
    },
    // Cloaks for a moment
    async spy() {
      await bear().animate([{ opacity: 1 }, { opacity: 0.05, offset: 0.2 }, { opacity: 0.05, offset: 0.55 }, { opacity: 0.2, offset: 0.6 }, { opacity: 0.05, offset: 0.66 }, { opacity: 0.05, offset: 0.85 }, { opacity: 1 }],
        { duration: 3400 }).finished;
    },
  };

  let busy = false;
  PAGE.move = async (name) => {
    const move = MOVES[name.toLowerCase()];
    if (!move || busy || document.documentElement.classList.contains("waiting")) return;
    if (still.matches) { const [x, y] = middle(logo()); throwOut(name, x, y, 0, [{ opacity: 1, translate: "-50% -50%" }, { opacity: 1, translate: "-50% -50%" }], { duration: 900 }); return; }
    busy = true;
    try { await move(); } catch { /* the page changed under it */ }
    busy = false;
  };

  let typed = "";
  document.addEventListener("keydown", (event) => {
    if (event.key.length !== 1 || event.ctrlKey || event.metaKey || event.altKey) return;
    typed = (typed + event.key.toLowerCase()).slice(-8);
    const name = Object.keys(MOVES).find((one) => typed.endsWith(one));
    if (name) { typed = ""; PAGE.move(name); }
  });
})();

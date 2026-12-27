// The small terminal. Everything it says comes from config.js and the live
// numbers on the page, so there is nothing to edit here.
(() => {
  const $ = (id) => document.getElementById(id);
  if (!SITE.terminal) return;
  $("term").hidden = false;

  const output = $("output"), input = $("command"), ghost = $("ghost"), screen = $("screen");
  const started = Date.now();
  const past = [];
  let at = 0, vim = false;

  const TEXT = {
    en: {
      label: "Type a command", hello: ["Type a command, or pick one:", ""],
      help: "Commands", unknown: "fish: Unknown command: {}", noFile: "cat: {}: No such file or directory",
      which: "Try one of these:", opening: "Opening {}", copied: "{} is on Discord as {}",
      music: { on: "Playing", off: "Muted", none: "No music here" }, volume: "Volume {}%", volumeHow: "volume 0 to 100",
      uptime: "You have been here for {}", minute: "min", second: "s",
      sudo: "alp is not going to give you root", rm: "Nice try", update: "there is nothing to do",
      vim: "You are in vim now", vimStuck: "Still in vim. Maybe :q", vimOut: "You made it out",
      bye: "There is no exit, only links", hours: "h", total: "hours in Team Fortress 2",
      status: "Discord: {}", noStatus: "Discord did not answer", none: "No numbers right now",
      about: {
        help: "this list", ls: "files and links", cat: "read a file", open: "open a link", tf2: "hours per class",
        fastfetch: "this computer", music: "on or off", volume: "0 to 100", lang: "en or tr", clear: "empty the screen",
      },
    },
    tr: {
      label: "Bir komut yaz", hello: ["Bir komut yaz ya da birini seç:", ""],
      help: "Komutlar", unknown: "fish: Bilinmeyen komut: {}", noFile: "cat: {}: Böyle bir dosya yok",
      which: "Şunlardan birini dene:", opening: "{} açılıyor", copied: "{} Discord'da {}",
      music: { on: "Çalıyor", off: "Sessiz", none: "Burada müzik yok" }, volume: "Ses %{}", volumeHow: "volume 0 ile 100 arası",
      uptime: "{} süredir buradasın", minute: "dk", second: "sn",
      sudo: "alp sana root vermeyecek", rm: "İyi denemeydi", update: "yapılacak bir şey yok",
      vim: "Artık vim'desin", vimStuck: "Hâlâ vim'desin. Belki :q", vimOut: "Çıkmayı başardın",
      bye: "Çıkış yok, sadece bağlantılar var", hours: "sa", total: "saat Team Fortress 2",
      status: "Discord: {}", noStatus: "Discord yanıt vermedi", none: "Şu an sayı yok",
      about: {
        help: "bu liste", ls: "dosyalar ve bağlantılar", cat: "dosya oku", open: "bağlantı aç", tf2: "sınıf başına saat",
        fastfetch: "bu bilgisayar", music: "aç ya da kapat", volume: "0 ile 100 arası", lang: "en ya da tr", clear: "ekranı temizle",
      },
    },
  };
  const text = () => TEXT[PAGE.lang];

  // Output helpers. Everything goes in as plain text, never as HTML.
  const print = (...lines) => {
    for (const line of lines) {
      const p = document.createElement("p");
      if (line instanceof Node) p.append(line);
      else p.textContent = line || "\u00a0";
      output.append(p);
    }
  };
  const table = (pairs) => {
    const dl = document.createElement("dl");
    for (const [key, value] of pairs) {
      const dt = document.createElement("dt"), dd = document.createElement("dd");
      dt.append(key);
      dd.append(value);
      dl.append(dt, dd);
    }
    output.append(dl);
  };
  // A word that runs a command when clicked, so phones don't need the keyboard.
  const chip = (command, label = command) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "chip";
    button.textContent = label;
    button.addEventListener("click", () => run(command));
    return button;
  };
  const chips = (commands) => {
    const row = document.createElement("span");
    row.className = "chips";
    row.append(...commands.map((one) => chip(...[].concat(one))));
    print(row);
  };

  const plain = (value) => value.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1");
  const files = () => Object.fromEntries(
    SITE.sections.map((one, i) => [i ? "domain.txt" : "about.txt", plain(PAGE.sectionText(one))]).slice(0, 2));
  // Short names for the links: tuxdig, youtube, youtube2, instagram ...
  const links = () => {
    const named = {};
    for (const link of SITE.links.filter((one) => one.url || one.copy)) {
      const base = link.icon === "link" ? new URL(link.url).hostname.split(".").at(-2) : link.icon;
      let name = base;
      for (let n = 2; named[name]; n++) name = base + n;
      named[name] = link;
    }
    return named;
  };

  const COMMANDS = {
    help() { table(Object.entries(text().about).map(([name, what]) => [chip(name), what])); },
    ls() {
      chips(Object.keys(files()).map((name) => ["cat " + name, name]));
      chips(Object.keys(links()).map((name) => ["open " + name, name]));
    },
    cat(name) {
      const all = files();
      if (!name) { print(text().which); chips(Object.keys(all).map((one) => ["cat " + one, one])); return; }
      const found = all[name] ?? all[name + ".txt"];
      if (found === undefined) print(text().noFile.replace("{}", () => name));
      else print(...found.split("\n"));
    },
    open(name) {
      const link = links()[(name || "").toLowerCase()];
      if (!link) { print(text().which); chips(Object.keys(links()).map((one) => ["open " + one, one])); return; }
      if (link.copy) { PAGE.copyText(link.copy, PAGE.t(link.label)); print(text().copied.replace("{}", "alp").replace("{}", () => link.copy)); return; }
      print(text().opening.replace("{}", () => PAGE.t(link.handle) || PAGE.t(link.label)));
      window.open(link.url, "_blank", "noopener");
    },
    tf2() {
      const data = PAGE.tf2;
      if (!data) { print(text().none); return; }
      print(data.total.toLocaleString(PAGE.lang) + " " + text().total);
      const most = data.classes[0].hours || 1;
      table(data.classes.map((one) =>
        [one.name, "█".repeat(Math.max(1, Math.round(one.hours / most * 12))) + " " + one.hours]));
    },
    fastfetch() {
      if (!SITE.fastfetch) return;
      print(SITE.fastfetch.title);
      table(SITE.fastfetch.rows.map(([key, value]) => [key, PAGE.t(value)]));
    },
    music(what) {
      const { music } = PAGE;
      if (!music) { print(text().music.none); return; }
      const on = what === "on" ? true : what === "off" ? false : music.paused;
      PAGE.setMusic(on);
      print(text().music[on ? "on" : "off"]);
    },
    volume(value) {
      const part = Number(value);
      if (!value || !(part >= 0 && part <= 100) || !PAGE.setVolume) { print(text().volumeHow); return; }
      PAGE.setVolume(part / 100);
      print(text().volume.replace("{}", Math.round(part)));
    },
    lang(to) {
      PAGE.setLang(to === "en" || to === "tr" ? to : PAGE.lang === "en" ? "tr" : "en");
      print(PAGE.lang === "en" ? "English" : "Türkçe");
    },
    clear() { output.replaceChildren(); },

    // Not in the list
    whoami() { print("guest"); },
    date() { print(SITE.timeZone ? PAGE.myTime() : new Date().toLocaleTimeString()); },
    status() { print(PAGE.status ? text().status.replace("{}", PAGE.status) : text().noStatus); },
    uptime() {
      const s = Math.round((Date.now() - started) / 1000), m = Math.floor(s / 60);
      print(text().uptime.replace("{}", (m ? m + " " + text().minute + " " : "") + s % 60 + " " + text().second));
    },
    echo(...words) { print(words.join(" ")); },
    history() { print(...past); },
    pwd() { print("/home/guest"); },
    uname() { print("Linux annengay.com cachyos"); },
    sudo() { print(text().sudo); },
    rm() { print(text().rm); },
    pacman() { print(":: Synchronizing package databases...", " " + text().update); },
    vim() { vim = true; $("prompt").textContent = ":"; print(text().vim); },
    exit() { print(text().bye); },
  };
  const ALIAS = { "?": "help", neofetch: "fastfetch", vi: "vim", nvim: "vim", nano: "vim", ll: "ls", play: "music on", pause: "music off",
    mute: "music off", vol: "volume", cd: "ls", quit: "exit", logout: "exit", paru: "pacman", yay: "pacman", about: "cat about.txt" };

  const run = (line) => {
    line = line.trim();
    if (vim) line = line.replace(/^:/, "");
    const echo = document.createElement("p");
    echo.className = "ran";
    echo.textContent = (vim ? ":" : "~> ") + line;
    output.append(echo);
    if (line) { if (past.at(-1) !== line) past.push(line); at = past.length; }
    if (vim) {
      if (/^(q|wq|x|qa)!?$/.test(line)) { vim = false; $("prompt").textContent = "~>"; print(text().vimOut); }
      else if (line) print(text().vimStuck);
    } else if (line) {
      let [name, ...rest] = line.split(/\s+/);
      name = name.toLowerCase();
      if (Object.hasOwn(ALIAS, name)) [name, ...rest] = [...ALIAS[name].split(" "), ...rest];
      if (Object.hasOwn(COMMANDS, name)) COMMANDS[name](...rest);
      else if (!PAGE.playEgg?.(name)) print(text().unknown.replace("{}", () => name));
    }
    while (output.childElementCount > 200) output.firstChild.remove();
    input.value = "";
    suggest();
    screen.scrollTop = screen.scrollHeight;
  };

  // Like fish: the rest of a known command shows in grey, Tab or the right arrow takes it.
  const guess = () => {
    const typed = input.value;
    if (!typed || vim) return "";
    const known = [...past].reverse().concat(
      Object.keys(TEXT.en.about),
      Object.keys(files()).map((one) => "cat " + one),
      Object.keys(links()).map((one) => "open " + one),
      "music on", "music off", "volume 50", "lang tr", "lang en");
    return known.find((one) => one.startsWith(typed) && one !== typed) || "";
  };
  const suggest = () => { ghost.textContent = guess(); };

  input.addEventListener("input", suggest);
  input.addEventListener("keydown", (event) => {
    const end = input.selectionStart === input.value.length;
    if ((event.key === "Tab" && !event.shiftKey || event.key === "ArrowRight") && end && ghost.textContent) {
      event.preventDefault();
      input.value = ghost.textContent;
      suggest();
    } else if (event.key === "ArrowUp" || event.key === "ArrowDown") {
      event.preventDefault();
      at = Math.max(0, Math.min(past.length, at + (event.key === "ArrowUp" ? -1 : 1)));
      input.value = past[at] || "";
      suggest();
    } else if (event.key.toLowerCase() === "l" && event.ctrlKey) {
      event.preventDefault();
      COMMANDS.clear();
    }
  });
  $("line").addEventListener("submit", (event) => { event.preventDefault(); run(input.value); });
  // A click anywhere in the box puts the cursor in it, unless text is being selected.
  $("term").addEventListener("click", (event) => {
    if (!event.target.closest("button") && getSelection().isCollapsed) input.focus({ preventScroll: true });
  });

  const greet = () => {
    input.setAttribute("aria-label", text().label);
    if (past.length) return;   // keep what the visitor already did
    output.replaceChildren();
    print(text().hello[0]);
    chips(["help", "ls", "tf2", "cat about.txt"]);
  };
  PAGE.onLang = greet;
  greet();
})();

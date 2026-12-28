// This is the only file you need to edit.
//
// Leave a url or text as "" and it stays hidden on the live site.
// (When you open the page on your own computer, empty ones show up faded.)
//
// Any text can be one string for both languages, or one for each:
//   { en: "Hello", tr: "Merhaba" }
// If you only fill in one language, it is shown in both. The exception is the
// text of the sections below: en shows only in EN, tr shows only in TR.

const SITE = {
  name: "alpᵈᶻᵘ",
  tagline: "",                    // one short line under your name (optional)

  // The terminal box beside your profile (at the bottom on phones). Delete a row or change its text freely.
  // Set to null for no box.
  fastfetch: {
    title: "alp@cachyos",
    rows: [
      ["OS", "CachyOS"],
      ["Host", "ROG Strix G16"],
      ["DE", "KDE Plasma 6"],
      ["Shell", "fish"],
      ["CPU", "Core i7-14650HX"],
      ["GPU", "RTX 5060 Laptop"],
      ["RAM", "16 GB"],
      ["Screen", "27\" 1440p 255 Hz"],
    ],
  },

  // Live Discord status: your user ID (a long number, not your name).
  // It only works while you are in the Lanyard server: https://discord.gg/UrXF2cfJ7F
  // Set to "" to turn it off.
  discordId: "1408464279018930227",

  avatar: "assets/avatar.png",    // put a picture in /assets and change this, e.g. "assets/me.png"

  // The first screen. Its click lets the browser play the music right away.
  // Set to "" to skip it and go straight to the page.
  enter: { en: "Click to enter", tr: "Girmek için tıkla" },

  // The time where you are, under your Discord status. Set to "" to hide it.
  // It tells visitors which part of the world you live in.
  timeZone: "Europe/Istanbul",

  // The bear's eyes follow the cursor and blink, get sleepy while you are idle on
  // Discord, and close while you are offline. false shows the plain picture above.
  liveBear: true,

  // The bear sleeps on the first screen and wakes up when someone enters.
  sleepyEnter: true,

  // Click a class in the TF2 box, or type its name anywhere, to see its move.
  classMoves: true,

  // A sky over the lines: stars, and the sun or tonight's real moon, where it would be on your clock.
  // Clicking it turns the page black on white, and back. At night the Great Bear is up there too.
  sky: true,

  // Fireworks in the sky on New Year's Eve, by your clock.
  newYear: true,

  // Your birthday as "MM-DD", e.g. "04-23". The bear wears a party hat that day.
  // Leave it "" to keep it private: anyone can read this file.
  birthday: "",

  // Lines behind the page that move with the song. false turns them off.
  ridges: true,

  // A small bear that wanders over the lines.
  walkingBear: true,

  // White smoke that follows the cursor. false turns it off.
  smoke: true,

  // Easter eggs: typing one of these words on the page starts a fast slideshow
  // of its picture. Add or delete lines freely.
  //   whole   true = show the whole picture instead of filling the screen with it
  easterEggs: [
    { word: "alpdzu", image: "assets/egg.webp" },
    { word: "steamsad", image: "assets/steamsad.webp", whole: true },
  ],

  // Background music, on repeat. volume goes from 0 (silent) to 1 (full).
  // Visitors can change the volume; this is where it starts.
  // iPhones ignore volume, so the file itself is also made quieter.
  // Set file to "" for no music.
  music: {
    file: "assets/music.mp3",
    volume: 0.4,
    credit: {
      en: "This song was made by my amazing and talented friend, Cade. If you'd like to hear more of his music, check here:",
      tr: "Bu şarkıyı yetenekli arkadaşım Cade yaptı. Diğer müziklerini de dinlemek istersen buraya bakabilirsin:",
    },
    creditLink: { label: "cademann.com", url: "https://cademann.com" },
  },

  // The TF2 box on the right (near the bottom on phones). Its numbers come from
  // your public Steam profile and refresh every few hours (see .github/tf2.py).
  // Set to null for no box.
  favoriteGame: {
    title: { en: "My Favorite Game:", tr: "En Sevdiğim Oyun:" },
    name: "Team Fortress 2",
    image: "assets/tf2.png",
    classes: 6,   // how many of your most played classes to show
  },

  // The album box under the fastfetch box. Set to null for no box.
  //   cover  put a picture in /assets and write it here, e.g. "assets/album.jpg".
  //          Leave it "" and the title is printed on a plain sleeve instead.
  //   note   one small line under the artist (optional)
  //   url    where a click on the album goes (optional)
  favoriteAlbum: {
    title: { en: "My Favorite Album:", tr: "En Sevdiğim Albüm:" },
    name: "Good Ass Job",
    artist: "Pastelle Collective",
    cover: "assets/album.webp",
    note: { en: "15 songs, 66 minutes", tr: "15 şarkı, 66 dakika" },
    url: "https://www.reddit.com/r/Yedits/comments/1b03o3z/the_pastelle_collective_presents_good_ass_job/",
  },

  // Text sections. Click a title to open or close it.
  //   text   use \n for a new line. If a language is empty, the section
  //          is hidden in that language on the live site
  //          [words](https://...) makes a link, [words](mailto:...) an email
  //          link, and [words](copy:something) copies something when clicked
  //   open   true = already open when the page loads
  sections: [
    {
      title: { en: "About me", tr: "Hakkımda" },
      text: {
        en: "Hello, I am Alp.\n\nA medicine student for ~1 year.\n\nIf you'd like to reach me, you can text me on Discord ([@alpdzu](copy:alpdzu)) or email me at [alpdzu@gmail.com](mailto:alpdzu@gmail.com).",
        tr: "Merhaba, ben Alp.\n\nYaklaşık 1 yıldır tıp öğrencisiyim.\n\nBana ulaşmak isterseniz discordumdan ([@alpdzu](copy:alpdzu)) veya [alpdzu@gmail.com](mailto:alpdzu@gmail.com) mail adresimden ulaşabilirsiniz.",
      },
      open: true,
    },
    {
      title: { en: "Why I own this domain", tr: "Bu domaini neden aldım" },
      text: { en: "funny.", tr: "komik." },
      open: false,
    },
  ],

  // Shown top to bottom in this order.
  //   icon   youtube instagram discord steam roblox tiktok x github spotify twitch
  //          reddit telegram whatsapp facebook snapchat soundcloud linkedin bluesky
  //          pinterest threads patreon lastfm playstation xbox email link
  //   label  the text on the button
  //   handle small text on the right (optional)
  //   url    where it goes. For email use "mailto:you@example.com"
  //   copy   use this instead of url to copy text when clicked,
  //          e.g. copy: "my_discord_name"
  links: [
    { icon: "link",      label: { en: "My other website", tr: "Diğer sitem" }, handle: "tuxdig.com", url: "https://tuxdig.com" },
    { icon: "youtube",   label: { en: "YouTube (main)", tr: "YouTube (ana hesabım)" }, handle: "@alpdzu", url: "https://www.youtube.com/@alpdzu" },
    { icon: "youtube",   label: { en: "YouTube (alt)", tr: "YouTube (yan hesabım)" }, handle: "@haerzo", url: "https://www.youtube.com/@haerzo/" },
    { icon: "instagram", label: "Instagram", handle: "@alpdzu", url: "https://www.instagram.com/alpdzu/" },
    { icon: "discord",   label: "Discord",   handle: "@alpdzu", copy: "alpdzu" },
    { icon: "steam",     label: "Steam",     handle: "alpdzu", url: "https://steamcommunity.com/id/alpdzu/" },
  ],
};

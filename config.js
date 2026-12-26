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
  tagline: "I Use CachyOS, btw.",   // one short line under your name, same in both languages
  avatar: "assets/avatar.png",    // put a picture in /assets and change this, e.g. "assets/me.png"

  // The first screen. Its click lets the browser play the music right away.
  // Set to "" to skip it and go straight to the page.
  enter: { en: "Click to enter", tr: "Girmek için tıkla" },

  // White smoke that follows the cursor. false turns it off.
  smoke: true,

  // Easter egg: typing this word on the page starts a fast slideshow.
  // Set word to "" to turn it off.
  easterEgg: { word: "alpdzu", image: "assets/egg.webp" },

  // Background music, on repeat. volume goes from 0 (silent) to 1 (full).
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

  // Text sections. Click a title to open or close it.
  //   text   use \n for a new line. If a language is empty, the section
  //          is hidden in that language on the live site
  //   open   true = already open when the page loads
  sections: [
    {
      title: { en: "About me", tr: "Hakkımda" },
      text: {
        en: "Hello, I am Alp.\n\nA medicine student for ~2 years.\n\nI love playing Team Fortress 2 and Deadlock.\n\nIf you'd like to reach me, you can text me on Discord (@alpdzu) or email me at alpdzu@gmail.com.\n\nibonun yarrağı",
        tr: "Merhaba, ben Alp.\n\nYaklaşık 2 yıldır tıp öğrencisiyim.\n\nTeam Fortress 2 ve Deadlock oynamayı seviyorum.\n\nBana ulaşmak isterseniz discordumdan (@alpdzu) veya alpdzu@gmail.com mail adresimden ulaşabilirsiniz.\n\nibonun yarrağı",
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
    { icon: "roblox",    label: { en: "Roblox (main)", tr: "Roblox (ana hesabım)" }, handle: "@alpdzu", url: "https://www.roblox.com/users/11545611614/profile" },
    { icon: "roblox",    label: { en: "Roblox (old)", tr: "Roblox (eski hesabım)" }, handle: "@haerzo", url: "https://www.roblox.com/users/97130231/profile" },
  ],
};

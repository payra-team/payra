const React = require("react");
const { renderToStaticMarkup } = require("react-dom/server");
const sharp = require("sharp");
const pptxgen = require("pptxgenjs");
const {
  LuMessageCircle,
  LuUsers,
  LuShield,
  LuZap,
  LuSearch,
  LuImage,
  LuSparkles,
  LuLock,
  LuDatabase,
  LuMonitor,
  LuSend,
  LuReply,
  LuSmilePlus,
  LuKeyRound,
  LuLayers,
  LuGraduationCap,
  LuRadio,
} = require("react-icons/lu");

const INK = "1C1730";
const VIOLET = "6E56CF";
const LAV = "EDE7FF";
const PAPER = "F6F4FB";
const WHITE = "FFFFFF";
const MUTED = "6B6578";
const SOFT = "F3F0FA";
const font = "Calibri";

async function iconData(Icon, color) {
  const svg = renderToStaticMarkup(
    React.createElement(Icon, { color, size: 256, strokeWidth: 2 })
  );
  const buf = await sharp(Buffer.from(svg)).png().toBuffer();
  return "image/png;base64," + buf.toString("base64");
}

function shadow() {
  return { type: "outer", color: "1C1730", blur: 14, opacity: 0.1, offset: 3, angle: 90 };
}

async function main() {
  const I = {
    chat: await iconData(LuMessageCircle, "#6E56CF"),
    users: await iconData(LuUsers, "#6E56CF"),
    shield: await iconData(LuShield, "#6E56CF"),
    zap: await iconData(LuZap, "#6E56CF"),
    search: await iconData(LuSearch, "#6E56CF"),
    image: await iconData(LuImage, "#6E56CF"),
    spark: await iconData(LuSparkles, "#6E56CF"),
    lock: await iconData(LuLock, "#6E56CF"),
    db: await iconData(LuDatabase, "#FFFFFF"),
    monitor: await iconData(LuMonitor, "#6E56CF"),
    send: await iconData(LuSend, "#6E56CF"),
    reply: await iconData(LuReply, "#6E56CF"),
    smile: await iconData(LuSmilePlus, "#6E56CF"),
    key: await iconData(LuKeyRound, "#6E56CF"),
    layers: await iconData(LuLayers, "#6E56CF"),
    grad: await iconData(LuGraduationCap, "#6E56CF"),
    radio: await iconData(LuRadio, "#6E56CF"),
    chatW: await iconData(LuMessageCircle, "#FFFFFF"),
    sparkW: await iconData(LuSparkles, "#FFFFFF"),
  };

  const pres = new pptxgen();
  pres.defineLayout({ name: "WIDE", width: 13.333, height: 7.5 });
  pres.layout = "WIDE";
  pres.title = "Payra — SDP-2";
  pres.author = "Payra team";
  pres.subject = "University project presentation";

  const badge = (slide, x, y, data, bg = LAV) => {
    slide.addShape(pres.shapes.OVAL, {
      x, y, w: 0.5, h: 0.5, fill: { color: bg },
    });
    slide.addImage({ data, x: x + 0.11, y: y + 0.11, w: 0.28, h: 0.28 });
  };

  const footer = (slide) => {
    slide.addText("Payra   ·   SDP-2", {
      x: 0.55, y: 7.08, w: 5, h: 0.26,
      fontFace: font, fontSize: 12, color: MUTED, margin: 0, isTextBox: true,
    });
  };

  const bg = (slide) => {
    slide.addShape(pres.shapes.RECTANGLE, {
      x: 0, y: 0, w: 13.333, h: 7.5, fill: { color: PAPER },
    });
  };

  const h1 = (slide, text) => {
    slide.addText(text, {
      x: 0.55, y: 0.32, w: 12.2, h: 0.58,
      fontFace: font, fontSize: 30, bold: true, color: INK, margin: 0, isTextBox: true,
    });
  };

  const windowFrame = (slide, x, y, w, h, caption) => {
    slide.addShape(pres.shapes.ROUNDED_RECTANGLE, {
      x, y, w, h, fill: { color: WHITE }, rectRadius: 0.12, shadow: shadow(),
    });
    slide.addShape(pres.shapes.ROUNDED_RECTANGLE, {
      x, y, w, h: 0.4, fill: { color: "EFEAF8" }, rectRadius: 0.12,
    });
    slide.addShape(pres.shapes.RECTANGLE, {
      x, y: y + 0.2, w, h: 0.22, fill: { color: "EFEAF8" },
    });
    ["E7A3A3", "E6C97A", "8FCB9B"].forEach((c, i) => {
      slide.addShape(pres.shapes.OVAL, {
        x: x + 0.16 + i * 0.2, y: y + 0.13, w: 0.13, h: 0.13, fill: { color: c },
      });
    });
    slide.addText("Payra", {
      x: x + 0.85, y: y + 0.06, w: 2.2, h: 0.28,
      fontFace: font, fontSize: 12, color: MUTED, margin: 0, isTextBox: true,
    });
    const innerH = h - 1.05;
    slide.addShape(pres.shapes.ROUNDED_RECTANGLE, {
      x: x + 0.16, y: y + 0.52, w: w - 0.32, h: innerH,
      fill: { color: LAV }, rectRadius: 0.08,
    });
    slide.addText("Add screenshot", {
      x: x + 0.3, y: y + 0.52 + innerH / 2 - 0.28, w: w - 0.6, h: 0.32,
      fontFace: font, fontSize: 16, bold: true, color: VIOLET, align: "center",
      margin: 0, isTextBox: true,
    });
    slide.addText(caption, {
      x: x + 0.2, y: y + h - 0.42, w: w - 0.4, h: 0.3,
      fontFace: font, fontSize: 12, color: MUTED, align: "center",
      margin: 0, isTextBox: true,
    });
  };

  // 1 Title
  {
    const s = pres.addSlide();
    s.addShape(pres.shapes.RECTANGLE, {
      x: 0, y: 0, w: 13.333, h: 7.5, fill: { color: INK },
    });
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, {
      x: 0.65, y: 1.35, w: 1.2, h: 0.4, fill: { color: VIOLET }, rectRadius: 0.08,
    });
    s.addText("SDP-2", {
      x: 0.65, y: 1.35, w: 1.2, h: 0.4,
      fontFace: font, fontSize: 14, bold: true, color: WHITE, align: "center",
      margin: 0, isTextBox: true,
    });
    s.addText("Payra", {
      x: 0.6, y: 1.9, w: 6.5, h: 1.05,
      fontFace: font, fontSize: 64, bold: true, color: WHITE, margin: 0, isTextBox: true,
    });
    s.addText("Desktop messenger for campus conversations.", {
      x: 0.65, y: 3.05, w: 6.4, h: 0.45,
      fontFace: font, fontSize: 20, color: "D9D0F0", margin: 0, isTextBox: true,
    });
    const pills = [
      [I.chatW, "Live chat"],
      [I.users && I.chatW, "Groups"],
      [I.sparkW, "Payra AI"],
    ];
    // fix groups icon white
    const whiteUsers = await iconData(LuUsers, "#FFFFFF");
    const pillIcons = [I.chatW, whiteUsers, I.sparkW];
    const pillLabels = ["Live chat", "Groups", "Payra AI"];
    pillLabels.forEach((label, i) => {
      const x = 0.65 + i * 2.15;
      s.addShape(pres.shapes.ROUNDED_RECTANGLE, {
        x, y: 3.75, w: 2.0, h: 0.52, fill: { color: "2A2344" }, rectRadius: 0.1,
      });
      s.addImage({ data: pillIcons[i], x: x + 0.14, y: 3.88, w: 0.26, h: 0.26 });
      s.addText(label, {
        x: x + 0.48, y: 3.84, w: 1.4, h: 0.34,
        fontFace: font, fontSize: 14, color: WHITE, margin: 0, isTextBox: true,
      });
    });
    s.addText("Python   ·   PySide6   ·   Supabase   ·   Gemini free tier", {
      x: 0.65, y: 6.55, w: 7, h: 0.32,
      fontFace: font, fontSize: 14, color: "B7A9E0", margin: 0, isTextBox: true,
    });
    windowFrame(s, 8.15, 1.25, 4.55, 5.0, "Login or app icon");
  }

  // 2 Agenda
  {
    const s = pres.addSlide();
    bg(s);
    h1(s, "Four parts, then a live demo");
    const items = [
      [I.grad, "01", "Why Payra", "One campus app the team can explain from screen to database."],
      [I.layers, "02", "How it is built", "Desktop UI, service modules, Supabase, and a separate AI call."],
      [I.chat, "03", "What you will see", "Search, messages, replies, reactions, groups, and Payra AI."],
      [I.shield, "04", "What we can defend", "Row-level security, local keys, and a free Gemini quota."],
    ];
    items.forEach((item, i) => {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const x = 0.55 + col * 6.4;
      const y = 1.25 + row * 2.7;
      s.addShape(pres.shapes.ROUNDED_RECTANGLE, {
        x, y, w: 6.15, h: 2.5, fill: { color: WHITE }, rectRadius: 0.14, shadow: shadow(),
      });
      badge(s, x + 0.28, y + 0.32, item[0]);
      s.addText(item[1], {
        x: x + 4.5, y: y + 0.38, w: 1.3, h: 0.4,
        fontFace: font, fontSize: 18, bold: true, color: VIOLET, align: "right",
        margin: 0, isTextBox: true,
      });
      s.addText(item[2], {
        x: x + 0.28, y: y + 1.05, w: 5.5, h: 0.4,
        fontFace: font, fontSize: 20, bold: true, color: INK, margin: 0, isTextBox: true,
      });
      s.addText(item[3], {
        x: x + 0.28, y: y + 1.52, w: 5.5, h: 0.7,
        fontFace: font, fontSize: 15, color: MUTED, margin: 0, isTextBox: true,
      });
    });
    footer(s);
  }

  // 3 Why
  {
    const s = pres.addSlide();
    bg(s);
    h1(s, "The project had to be a real product");
    const cards = [
      [I.grad, "The brief", "SDP-2 needs a system we designed, built, and can walk through in a viva."],
      [I.chat, "The product", "A desktop messenger: accounts, 1:1 chat, groups, images, and live updates."],
      [I.spark, "The extra", "Payra AI sits beside chat. It does not mix into human conversations."],
    ];
    cards.forEach((c, i) => {
      const x = 0.55 + i * 4.2;
      s.addShape(pres.shapes.ROUNDED_RECTANGLE, {
        x, y: 1.3, w: 4.0, h: 5.2, fill: { color: WHITE }, rectRadius: 0.14, shadow: shadow(),
      });
      badge(s, x + 0.3, yPos(1.6), c[0]);
      s.addText(c[1], {
        x: x + 0.3, y: 2.35, w: 3.4, h: 0.5,
        fontFace: font, fontSize: 22, bold: true, color: INK, margin: 0, isTextBox: true,
      });
      s.addText(c[2], {
        x: x + 0.3, y: 3.0, w: 3.4, h: 1.6,
        fontFace: font, fontSize: 16, color: MUTED, margin: 0, isTextBox: true,
      });
      s.addShape(pres.shapes.ROUNDED_RECTANGLE, {
        x: x + 0.3, y: 5.35, w: 3.4, h: 0.7, fill: { color: SOFT }, rectRadius: 0.1,
      });
      s.addText(["Own the stack", "Show it live", "Keep it separate"][i], {
        x: x + 0.3, y: 5.48, w: 3.4, h: 0.42,
        fontFace: font, fontSize: 15, bold: true, color: VIOLET, align: "center",
        margin: 0, isTextBox: true,
      });
    });
    footer(s);
  }

  function yPos(n) { return n; }

  // 4 Capabilities
  {
    const s = pres.addSlide();
    bg(s);
    h1(s, "Six capabilities, one signed-in user");
    const tiles = [
      [I.key, "Auth", "Email sign-in and a profile row"],
      [I.chat, "Direct chat", "Find or create a 1:1 thread"],
      [I.users, "Groups", "Title, members, and admin roles"],
      [I.image, "Images", "Optimized files in Storage"],
      [I.zap, "Realtime", "New messages appear without refresh"],
      [I.spark, "Payra AI", "Free Gemini, local history"],
    ];
    tiles.forEach((t, i) => {
      const col = i % 3;
      const row = Math.floor(i / 3);
      const x = 0.55 + col * 4.2;
      const y = 1.3 + row * 2.7;
      s.addShape(pres.shapes.ROUNDED_RECTANGLE, {
        x, y, w: 4.0, h: 2.5, fill: { color: WHITE }, rectRadius: 0.14, shadow: shadow(),
      });
      badge(s, x + 0.28, y + 0.32, t[0]);
      s.addText(t[1], {
        x: x + 0.95, y: y + 0.38, w: 2.7, h: 0.4,
        fontFace: font, fontSize: 20, bold: true, color: INK, margin: 0, isTextBox: true,
      });
      s.addText(t[2], {
        x: x + 0.28, y: y + 1.15, w: 3.4, h: 0.9,
        fontFace: font, fontSize: 16, color: MUTED, margin: 0, isTextBox: true,
      });
    });
    footer(s);
  }

  // 5 Architecture
  {
    const s = pres.addSlide();
    bg(s);
    h1(s, "Every click follows four steps");
    const steps = [
      [I.monitor, "Screen", "A PySide6 widget emits a signal"],
      [I.layers, "Shell", "The main window runs the work"],
      [I.send, "Service", "auth, chat, storage, or AI"],
      [I.db, "Store", "Supabase, or Gemini for AI"],
    ];
    steps.forEach((step, i) => {
      const x = 0.5 + i * 3.25;
      const dark = i === 3;
      s.addShape(pres.shapes.ROUNDED_RECTANGLE, {
        x, y: 1.7, w: 2.95, h: 3.35,
        fill: { color: dark ? VIOLET : WHITE },
        rectRadius: 0.14,
        shadow: shadow(),
      });
      s.addShape(pres.shapes.OVAL, {
        x: x + 1.15, y: 2.0, w: 0.64, h: 0.64,
        fill: { color: dark ? "5B45B0" : LAV },
      });
      s.addImage({ data: step[0], x: x + 1.31, y: 2.16, w: 0.32, h: 0.32 });
      s.addText(step[1], {
        x: x + 0.15, y: 2.85, w: 2.65, h: 0.45,
        fontFace: font, fontSize: 20, bold: true, color: dark ? WHITE : INK, align: "center",
        margin: 0, isTextBox: true,
      });
      s.addText(step[2], {
        x: x + 0.2, y: 3.4, w: 2.55, h: 1.1,
        fontFace: font, fontSize: 15, color: dark ? "EDE7FF" : MUTED, align: "center",
        margin: 0, isTextBox: true,
      });
      if (i < 3) {
        s.addShape(pres.shapes.RIGHT_ARROW, {
          x: x + 2.98, y: 3.15, w: 0.24, h: 0.22, fill: { color: VIOLET },
        });
      }
    });
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, {
      x: 0.55, y: 5.3, w: 12.2, h: 1.4, fill: { color: WHITE }, rectRadius: 0.12,
    });
    s.addText("The app ships the anon key only. Postgres row-level security decides which rows that user may read or write.", {
      x: 0.85, y: 5.65, w: 11.6, h: 0.7,
      fontFace: font, fontSize: 16, color: INK, margin: 0, isTextBox: true,
    });
    footer(s);
  }

  // 6 Login
  {
    const s = pres.addSlide();
    bg(s);
    h1(s, "Sign-in creates a real account");
    windowFrame(s, 0.5, 1.25, 7.6, 5.4, "Login window: brand panel and form");
    const notes = [
      [I.key, "Auth", "Email and password go to Supabase Auth."],
      [I.users, "Profile", "A profiles row holds the display name and photo."],
      [I.lock, "Session", "The token stays on this computer for the next launch."],
    ];
    notes.forEach((n, i) => {
      const y = 1.3 + i * 1.75;
      s.addShape(pres.shapes.ROUNDED_RECTANGLE, {
        x: 8.35, y, w: 4.45, h: 1.6, fill: { color: WHITE }, rectRadius: 0.12, shadow: shadow(),
      });
      badge(s, 8.55, y + 0.22, n[0]);
      s.addText(n[1], {
        x: 9.2, y: y + 0.28, w: 3.3, h: 0.38,
        fontFace: font, fontSize: 16, bold: true, color: INK, margin: 0, isTextBox: true,
      });
      s.addText(n[2], {
        x: 8.55, y: y + 0.85, w: 4.0, h: 0.6,
        fontFace: font, fontSize: 14, color: MUTED, margin: 0, isTextBox: true,
      });
    });
    footer(s);
  }

  // 7 Shell
  {
    const s = pres.addSlide();
    bg(s);
    h1(s, "The signed-in window has four jobs");
    windowFrame(s, 0.45, 1.22, 7.3, 5.45, "Main window with one chat open");
    const bits = [
      [I.layers, "Nav", "Chats, groups, starred, AI, profile"],
      [I.search, "List", "Search, then the conversations you belong to"],
      [I.chat, "Thread", "Bubbles, time, images, replies"],
      [I.send, "Composer", "Text, emoji, image, send"],
    ];
    bits.forEach((b, i) => {
      const y = 1.25 + i * 1.35;
      badge(s, 8.05, y + 0.15, b[0]);
      s.addText(b[1], {
        x: 8.7, y: y + 0.05, w: 4.1, h: 0.36,
        fontFace: font, fontSize: 18, bold: true, color: INK, margin: 0, isTextBox: true,
      });
      s.addText(b[2], {
        x: 8.7, y: y + 0.42, w: 4.15, h: 0.6,
        fontFace: font, fontSize: 14, color: MUTED, margin: 0, isTextBox: true,
      });
    });
    footer(s);
  }

  // 8 Search
  {
    const s = pres.addSlide();
    bg(s);
    h1(s, "Search filters chats already on screen");
    const steps = [
      ["1", I.search, "Type", "The search box emits each change."],
      ["2", I.layers, "Match", "Name, preview, and initials are compared in memory."],
      ["3", I.db, "Source", "Those chats were loaded from memberships and conversations."],
    ];
    const dbDark = await iconData(LuDatabase, "#6E56CF");
    steps[2][1] = dbDark;
    steps.forEach((step, i) => {
      const x = 0.5 + i * 4.2;
      s.addShape(pres.shapes.ROUNDED_RECTANGLE, {
        x, y: 1.2, w: 4.0, h: 2.15, fill: { color: WHITE }, rectRadius: 0.12, shadow: shadow(),
      });
      badge(s, x + 0.22, yTop(1.42), step[1]);
      s.addText(step[0], {
        x: x + 3.15, y: 1.42, w: 0.6, h: 0.4,
        fontFace: font, fontSize: 18, bold: true, color: VIOLET, align: "right",
        margin: 0, isTextBox: true,
      });
      s.addText(step[2], {
        x: x + 0.85, y: 1.48, w: 2.2, h: 0.4,
        fontFace: font, fontSize: 18, bold: true, color: INK, margin: 0, isTextBox: true,
      });
      s.addText(step[3], {
        x: x + 0.22, y: 2.15, w: 3.55, h: 0.9,
        fontFace: font, fontSize: 14, color: MUTED, margin: 0, isTextBox: true,
      });
    });
    windowFrame(s, 0.5, 3.55, 12.3, 3.15, "Recent chats with a search word typed");
    footer(s);
  }

  function yTop(n) { return n; }

  // 9 Message lifecycle
  {
    const s = pres.addSlide();
    bg(s);
    h1(s, "A message is one row, then a live update");
    const cells = [
      [I.chat, "Open", "Load the newest 40 messages and mark the chat read."],
      [I.send, "Send", "Insert conversation, sender, text, and an optional image or reply."],
      [I.radio, "Realtime", "Other open apps append the bubble and play a sound."],
      [I.search, "Older", "Scroll up. The next page starts before the oldest time on screen."],
    ];
    cells.forEach((c, i) => {
      const y = 1.2 + i * 1.4;
      s.addShape(pres.shapes.ROUNDED_RECTANGLE, {
        x: 0.55, y, w: 12.2, h: 1.25, fill: { color: WHITE }, rectRadius: 0.12, shadow: shadow(),
      });
      badge(s, 0.78, y + 0.36, c[0]);
      s.addText(c[1], {
        x: 1.5, y: y + 0.22, w: 2.2, h: 0.4,
        fontFace: font, fontSize: 18, bold: true, color: INK, margin: 0, isTextBox: true,
      });
      s.addText(c[2], {
        x: 1.5, y: y + 0.64, w: 10.8, h: 0.42,
        fontFace: font, fontSize: 15, color: MUTED, margin: 0, isTextBox: true,
      });
    });
    footer(s);
  }

  // 10 Reply and react
  {
    const s = pres.addSlide();
    bg(s);
    h1(s, "Reply quotes a message. React marks it.");
    // left
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, {
      x: 0.45, y: 1.18, w: 6.15, h: 5.5, fill: { color: WHITE }, rectRadius: 0.14, shadow: shadow(),
    });
    badge(s, 0.7, 1.38, I.reply);
    s.addText("Reply", {
      x: 1.35, y: 1.46, w: 4, h: 0.38,
      fontFace: font, fontSize: 20, bold: true, color: INK, margin: 0, isTextBox: true,
    });
    s.addText("The new row stores reply_to_id. A click on the quote scrolls to the original and flashes it.", {
      x: 0.7, y: 2.05, w: 5.65, h: 0.85,
      fontFace: font, fontSize: 15, color: MUTED, margin: 0, isTextBox: true,
    });
    windowFrame(s, 0.7, 3.05, 5.65, 3.35, "Menu, or a sent reply with a quote");
    // right
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, {
      x: 6.8, y: 1.18, w: 6.05, h: 5.5, fill: { color: WHITE }, rectRadius: 0.14, shadow: shadow(),
    });
    badge(s, 7.05, 1.38, I.smile);
    s.addText("React", {
      x: 7.7, y: 1.46, w: 4, h: 0.38,
      fontFace: font, fontSize: 20, bold: true, color: INK, margin: 0, isTextBox: true,
    });
    s.addText("One emoji per person in message_reactions. The same emoji again removes it.", {
      x: 7.05, y: 2.05, w: 5.55, h: 0.85,
      fontFace: font, fontSize: 15, color: MUTED, margin: 0, isTextBox: true,
    });
    windowFrame(s, 7.05, 3.05, 5.55, 3.35, "Reaction chips under a bubble");
    footer(s);
  }

  // 11 Groups
  {
    const s = pres.addSlide();
    bg(s);
    h1(s, "People, groups, and files use different stores");
    const rows = [
      [I.chat, "New chat", "A database function finds or creates the 1:1 conversation."],
      [I.users, "New group", "Title plus the first members. Admins can add people later."],
      [I.shield, "Roles", "The last admin cannot leave until someone else is an admin."],
      [I.image, "Photos", "Files go to Storage. The profile or message stores only the URL."],
    ];
    rows.forEach((r, i) => {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const x = 0.55 + col * 6.4;
      const y = 1.25 + row * 2.7;
      s.addShape(pres.shapes.ROUNDED_RECTANGLE, {
        x, y, w: 6.15, h: 2.5, fill: { color: WHITE }, rectRadius: 0.14, shadow: shadow(),
      });
      badge(s, x + 0.28, y + 0.32, r[0]);
      s.addText(r[1], {
        x: x + 0.95, y: y + 0.38, w: 4.8, h: 0.4,
        fontFace: font, fontSize: 20, bold: true, color: INK, margin: 0, isTextBox: true,
      });
      s.addText(r[2], {
        x: x + 0.28, y: y + 1.15, w: 5.55, h: 0.95,
        fontFace: font, fontSize: 16, color: MUTED, margin: 0, isTextBox: true,
      });
    });
    footer(s);
  }

  // 12 AI
  {
    const s = pres.addSlide();
    bg(s);
    h1(s, "Payra AI never shares the inbox");
    windowFrame(s, 0.45, 1.22, 7.15, 5.4, "Payra AI with one question and one answer");
    const notes = [
      [I.spark, "Separate screen", "Opened from the nav, not from a human chat."],
      [I.lock, "Local history", "Saved on this computer, not in Supabase."],
      [I.zap, "Free tier", "Short prompts. A used-up daily quota shows a message."],
      [I.shield, "No billing path", "The app cannot turn on a paid Google plan."],
    ];
    notes.forEach((n, i) => {
      const y = 1.22 + i * 1.35;
      badge(s, 7.85, y + 0.12, n[0]);
      s.addText(n[1], {
        x: 8.5, y: y + 0.05, w: 4.3, h: 0.34,
        fontFace: font, fontSize: 16, bold: true, color: INK, margin: 0, isTextBox: true,
      });
      s.addText(n[2], {
        x: 8.5, y: y + 0.42, w: 4.3, h: 0.7,
        fontFace: font, fontSize: 14, color: MUTED, margin: 0, isTextBox: true,
      });
    });
    footer(s);
  }

  // 13 Security
  {
    const s = pres.addSlide();
    bg(s);
    h1(s, "Four rules we can defend in a viva");
    const items = [
      [I.key, "Anon key only", "The service-role key never ships in the desktop app."],
      [I.shield, "Row-level security", "You read a chat only if you are a member of it."],
      [I.lock, ".env stays local", "Keys are gitignored. Teammates get them in a private zip."],
      [I.spark, "AI stays apart", "Human messages are not uploaded as the model’s memory."],
    ];
    items.forEach((item, i) => {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const x = 0.55 + col * 6.4;
      const y = 1.25 + row * 2.7;
      s.addShape(pres.shapes.ROUNDED_RECTANGLE, {
        x, y, w: 6.15, h: 2.5, fill: { color: WHITE }, rectRadius: 0.14, shadow: shadow(),
      });
      badge(s, x + 0.28, y + 0.32, item[0]);
      s.addText(item[1], {
        x: x + 0.95, y: y + 0.38, w: 4.8, h: 0.42,
        fontFace: font, fontSize: 20, bold: true, color: INK, margin: 0, isTextBox: true,
      });
      s.addText(item[2], {
        x: x + 0.28, y: y + 1.15, w: 5.55, h: 0.95,
        fontFace: font, fontSize: 16, color: MUTED, margin: 0, isTextBox: true,
      });
    });
    footer(s);
  }

  // 14 Demo
  {
    const s = pres.addSlide();
    bg(s);
    h1(s, "Show these six moments");
    const steps = [
      [I.key, "Sign in", "Use a live account, not demo mode."],
      [I.search, "Search", "Type a name. The list narrows."],
      [I.send, "Send", "A second computer should see it arrive."],
      [I.reply, "Reply", "Click the quote. The original flashes."],
      [I.smile, "React", "Add an emoji, then tap it to remove it."],
      [I.spark, "Ask AI", "One short question on the AI screen."],
    ];
    steps.forEach((step, i) => {
      const col = i % 3;
      const row = Math.floor(i / 3);
      const x = 0.5 + col * 4.2;
      const y = 1.3 + row * 2.7;
      s.addShape(pres.shapes.ROUNDED_RECTANGLE, {
        x, y, w: 4.0, h: 2.5, fill: { color: WHITE }, rectRadius: 0.14, shadow: shadow(),
      });
      s.addText(String(i + 1).padStart(2, "0"), {
        x: x + 0.25, y: y + 0.22, w: 0.7, h: 0.4,
        fontFace: font, fontSize: 16, bold: true, color: VIOLET, margin: 0, isTextBox: true,
      });
      badge(s, x + 3.2, y + 0.22, step[0]);
      s.addText(step[1], {
        x: x + 0.25, y: y + 0.85, w: 3.5, h: 0.4,
        fontFace: font, fontSize: 20, bold: true, color: INK, margin: 0, isTextBox: true,
      });
      s.addText(step[2], {
        x: x + 0.25, y: y + 1.35, w: 3.5, h: 0.8,
        fontFace: font, fontSize: 15, color: MUTED, margin: 0, isTextBox: true,
      });
    });
    footer(s);
  }

  // 15 Close
  {
    const s = pres.addSlide();
    s.addShape(pres.shapes.RECTANGLE, {
      x: 0, y: 0, w: 13.333, h: 7.5, fill: { color: INK },
    });
    s.addShape(pres.shapes.OVAL, {
      x: 0.7, y: 1.7, w: 0.7, h: 0.7, fill: { color: VIOLET },
    });
    s.addImage({ data: I.chatW, x: 0.9, y: 1.9, w: 0.32, h: 0.32 });
    s.addText("Payra", {
      x: 0.65, y: 2.55, w: 12, h: 0.95,
      fontFace: font, fontSize: 60, bold: true, color: WHITE, margin: 0, isTextBox: true,
    });
    s.addText("Messages that find their way.", {
      x: 0.7, y: 3.55, w: 10, h: 0.45,
      fontFace: font, fontSize: 22, color: "D9D0F0", margin: 0, isTextBox: true,
    });
    const end = ["Open any screen", "Name the service", "Name the table"];
    end.forEach((label, i) => {
      const x = 0.7 + i * 3.5;
      s.addShape(pres.shapes.ROUNDED_RECTANGLE, {
        x, y: 4.5, w: 3.25, h: 0.7, fill: { color: "2A2344" }, rectRadius: 0.1,
      });
      s.addText(label, {
        x, y: 4.64, w: 3.25, h: 0.42,
        fontFace: font, fontSize: 15, color: WHITE, align: "center", margin: 0, isTextBox: true,
      });
    });
    s.addText("Questions", {
      x: 0.7, y: 6.45, w: 6, h: 0.35,
      fontFace: font, fontSize: 16, color: "B7A9E0", margin: 0, isTextBox: true,
    });
  }

  await pres.writeFile({
    fileName: "/Volumes/MAC_ST/mk/projects/payra/docs/Payra-SDP-Presentation.pptx",
  });
  console.log("wrote pptx");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

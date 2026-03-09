const API = "";
let currentBotId = null;
let bots = [];
let currentAvatar = "";
let selectedTraits = new Set();
let customTraits = [];
let pendingImages = [];
let pendingFiles = [];
let searchResults = [];
let searchIdx = -1;
let conversationData = [];
let currentMood = "ปกติ";
let typingSoundEnabled = localStorage.getItem("typingSoundEnabled") === "true";

const MOOD_LIST = [
  { id: "ปกติ",     emoji: "😊", color: "#9898b0" },
  { id: "สดใส",     emoji: "🌟", color: "#facc15" },
  { id: "เศร้า",     emoji: "😢", color: "#60a5fa" },
  { id: "โกรธ",     emoji: "😤", color: "#f44" },
  { id: "ขี้เล่น",    emoji: "😜", color: "#f472b6" },
  { id: "โรแมนติก",  emoji: "🥰", color: "#ec4899" },
  { id: "เท่",       emoji: "😎", color: "#6366f1" },
  { id: "ตื่นเต้น",   emoji: "🤩", color: "#f97316" },
  { id: "เหนื่อย",   emoji: "😴", color: "#94a3b8" },
  { id: "ลึกลับ",    emoji: "🔮", color: "#8b5cf6" },
  { id: "ซึ้ง",      emoji: "🥺", color: "#a78bfa" },
  { id: "ติสท์",     emoji: "🎨", color: "#14b8a6" },
];

const PRESET_TRAITS = [
  "ร่าเริง", "ใจดี", "ขี้อาย", "ตลก", "สุภาพ", "เปรี้ยว",
  "ลึกลับ", "อบอุ่น", "ฉลาด", "ขี้เล่น", "จริงจัง", "น่ารัก",
  "เท่", "ซื่อสัตย์", "กวนๆ", "ห่วงใย", "มั่นใจ", "เย็นชา",
  "ติสท์", "แก่นแก้ว", "ช่างคิด", "มีอารมณ์ขัน", "ชอบอีโมจิ", "พูดเก่ง",
];

function iconSvg(name, size = 18) {
  const el = document.createElement("div");
  el.innerHTML = `<i data-lucide="${name}" style="width:${size}px;height:${size}px;"></i>`;
  if (typeof lucide !== "undefined") lucide.createIcons({ nodes: [el] });
  return el.innerHTML;
}

const GENDER_ICONS = {
  male: () => iconSvg("user-round", 18),
  female: () => iconSvg("user-round", 18),
  nonbinary: () => iconSvg("users-round", 18),
};

// ─── DOM Elements ────────────────────────────

const $botList = document.getElementById("bot-list");
const $emptyState = document.getElementById("empty-state");
const $chatArea = document.getElementById("chat-area");
const $chatBotName = document.getElementById("chat-bot-name");
const $chatBotPersonality = document.getElementById("chat-bot-personality");
const $chatHeaderAvatar = document.getElementById("chat-header-avatar");
const $messages = document.getElementById("messages");
const $messageInput = document.getElementById("message-input");
const $btnSend = document.getElementById("btn-send");
const $btnNewBot = document.getElementById("btn-new-bot");
const $btnSettings = document.getElementById("btn-settings");
const $btnMemories = document.getElementById("btn-memories");
const $btnClearChat = document.getElementById("btn-clear-chat");
const $btnDeleteRoom = document.getElementById("btn-delete-room");
const $btnAttachImage = document.getElementById("btn-attach-image");
const $btnAttachFile = document.getElementById("btn-attach-file");
const $inputChatImage = document.getElementById("input-chat-image");
const $inputChatFile = document.getElementById("input-chat-file");
const $attachmentPreview = document.getElementById("attachment-preview");
const $sidebar = document.getElementById("sidebar");
const $sidebarOverlay = document.getElementById("sidebar-overlay");
const $btnSidebarToggle = document.getElementById("btn-sidebar-toggle");
const $btnOpenSidebarEmpty = document.getElementById("btn-open-sidebar-empty");

const $btnHeaderMore = document.getElementById("btn-header-more");
const $headerMoreMenu = document.getElementById("header-more-menu");
const $btnPins = document.getElementById("btn-pins");
const $modalPins = document.getElementById("modal-pins");
const $pinsList = document.getElementById("pins-list");
const $pinFilterTags = document.getElementById("pin-filter-tags");
const $btnClearPins = document.getElementById("btn-clear-pins");
const $btnPinsClose = document.getElementById("btn-pins-close");

const $btnSearch = document.getElementById("btn-search");
const $searchBar = document.getElementById("search-bar");
const $searchInput = document.getElementById("search-input");
const $searchCount = document.getElementById("search-count");
const $btnSearchPrev = document.getElementById("btn-search-prev");
const $btnSearchNext = document.getElementById("btn-search-next");
const $btnSearchClose = document.getElementById("btn-search-close");

const $btnSoundToggle = document.getElementById("btn-sound-toggle");
const $soundIconOn = document.getElementById("sound-icon-on");
const $soundIconOff = document.getElementById("sound-icon-off");
const $soundLabel = document.getElementById("sound-label");
const $soundToggleTrack = document.getElementById("sound-toggle-track");

const $btnMoodPicker = document.getElementById("btn-mood-picker");
const $moodPicker = document.getElementById("mood-picker");
const $moodEmoji = document.getElementById("mood-emoji");
const $moodName = document.getElementById("mood-name");
const $moodTags = document.getElementById("mood-tags");

const $modalSettings = document.getElementById("modal-settings");
const $modalTitle = document.getElementById("modal-title");
const $inputBotName = document.getElementById("input-bot-name");
const $inputSystemPrompt = document.getElementById("input-system-prompt");
const $inputCustomTrait = document.getElementById("input-custom-trait");
const $personalityTags = document.getElementById("personality-tags");
const $avatarPreview = document.getElementById("avatar-preview");
const $avatarImg = document.getElementById("avatar-img");
const $avatarPlaceholder = document.querySelector(".avatar-placeholder");
const $btnUploadAvatar = document.getElementById("btn-upload-avatar");
const $btnRemoveAvatar = document.getElementById("btn-remove-avatar");
const $inputAvatarFile = document.getElementById("input-avatar-file");
const $btnModalSave = document.getElementById("btn-modal-save");
const $btnModalCancel = document.getElementById("btn-modal-cancel");
const $btnModalDelete = document.getElementById("btn-modal-delete");

const $modalMemories = document.getElementById("modal-memories");
const $memoriesList = document.getElementById("memories-list");
const $btnClearMemories = document.getElementById("btn-clear-memories");
const $btnMemoriesClose = document.getElementById("btn-memories-close");

let modalMode = "create";

// ─── API Helpers ─────────────────────────────

async function api(method, path, body) {
  const opts = { method, headers: { "Content-Type": "application/json" } };
  if (body) opts.body = JSON.stringify(body);
  const res = await fetch(API + path, opts);
  if (!res.ok) throw new Error(`API error: ${res.status}`);
  return res.json();
}

// ─── Avatar Helpers ──────────────────────────

function getBotAvatarHTML(bot, size) {
  if (bot && bot.avatar) {
    return `<img src="${bot.avatar}" alt="${esc(bot.bot_name)}" style="width:${size}px;height:${size}px;">`;
  }
  return iconSvg("bot", Math.round(size * 0.5));
}

function setHeaderAvatar(bot) {
  if (bot && bot.avatar) {
    $chatHeaderAvatar.innerHTML = `<img src="${bot.avatar}" alt="avatar">`;
  } else {
    $chatHeaderAvatar.innerHTML = iconSvg("bot", 22);
  }
}

// ─── Theme Toggle ────────────────────────────

const $btnThemeToggle = document.getElementById("btn-theme-toggle");
const $themeIconDark = document.getElementById("theme-icon-dark");
const $themeIconLight = document.getElementById("theme-icon-light");
const $themeLabel = document.getElementById("theme-label");
const $metaThemeColor = document.getElementById("meta-theme-color");

function getCurrentTheme() {
  return document.documentElement.getAttribute("data-theme") || "dark";
}

function applyTheme(theme) {
  document.body.classList.add("theme-transitioning");
  document.documentElement.setAttribute("data-theme", theme);
  localStorage.setItem("theme", theme);

  if (theme === "light") {
    $themeIconDark.classList.add("hidden");
    $themeIconLight.classList.remove("hidden");
    $themeLabel.textContent = "โหมดมืด";
    if ($metaThemeColor) $metaThemeColor.content = "#ffffff";
  } else {
    $themeIconDark.classList.remove("hidden");
    $themeIconLight.classList.add("hidden");
    $themeLabel.textContent = "โหมดสว่าง";
    if ($metaThemeColor) $metaThemeColor.content = "#0f0f14";
  }

  setTimeout(() => document.body.classList.remove("theme-transitioning"), 350);
}

function toggleTheme() {
  applyTheme(getCurrentTheme() === "dark" ? "light" : "dark");
}

applyTheme(getCurrentTheme());

// ─── Sidebar Toggle ──────────────────────────

function isMobile() {
  return window.innerWidth < 768;
}

function openSidebar() {
  $sidebar.classList.add("open");
  $sidebarOverlay.classList.remove("hidden");
}

function closeSidebar() {
  $sidebar.classList.remove("open");
  $sidebarOverlay.classList.add("hidden");
}

// ─── Bot List ────────────────────────────────

async function loadBots() {
  bots = await api("GET", "/api/bots");
  renderBotList();
}

function renderBotList() {
  $botList.innerHTML = "";
  bots.forEach((bot) => {
    const el = document.createElement("div");
    el.className = `bot-item${bot.id === currentBotId ? " active" : ""}`;
    const avatarContent = getBotAvatarHTML(bot, 38);
    el.innerHTML = `
      <div class="bot-item-avatar">${avatarContent}</div>
      <div class="bot-item-info">
        <div class="bot-item-name">${esc(bot.bot_name)}</div>
        <div class="bot-item-personality">${esc(bot.personality)}</div>
      </div>
      <button class="bot-item-delete" title="ลบห้องแชท">${iconSvg("x", 14)}</button>
    `;
    el.querySelector(".bot-item-info").onclick = () => selectBot(bot.id);
    el.querySelector(".bot-item-avatar").onclick = () => selectBot(bot.id);
    el.querySelector(".bot-item-delete").onclick = (e) => {
      e.stopPropagation();
      deleteBotById(bot.id, bot.bot_name);
    };
    $botList.appendChild(el);
  });
}

async function selectBot(botId) {
  currentBotId = botId;
  const bot = bots.find((b) => b.id === botId);
  if (!bot) return;

  $emptyState.classList.add("hidden");
  $chatArea.classList.remove("hidden");
  $chatBotName.textContent = bot.bot_name;
  $chatBotPersonality.textContent = bot.personality;
  setHeaderAvatar(bot);
  setMoodIndicator(bot.mood || "ปกติ", false);
  updateRelationshipBadge();
  updateMemoryBadge();
  renderBotList();

  if (isMobile()) closeSidebar();

  await loadConversations();
  showDailyGreeting(bot);
}

// ─── Mood System ─────────────────────────────

function getMoodInfo(moodId) {
  return MOOD_LIST.find((m) => m.id === moodId) || MOOD_LIST[0];
}

function setMoodIndicator(moodId, animate = false) {
  const prevMood = currentMood;
  currentMood = moodId;
  const info = getMoodInfo(moodId);
  $moodEmoji.textContent = info.emoji;
  $moodName.textContent = info.id;
  $moodName.style.color = info.color;

  $chatArea.style.setProperty("--m-color", info.color);
  $chatArea.style.setProperty("--m-glow", info.color + "25");

  $btnMoodPicker.style.borderColor = info.color;
  $btnMoodPicker.style.background = info.color + "15";

  applyMoodBackground();
  startAmbientParticles();

  if (animate && prevMood !== moodId) {
    spawnMoodParticles(info.emoji, info.color);
    triggerHeaderFlash();
    triggerMoodBounce();
  }
}

function spawnMoodParticles(emoji, color) {
  const fx = document.getElementById("mood-fx");
  if (!fx) return;

  const ripple = document.createElement("div");
  ripple.className = "mood-ripple";
  fx.appendChild(ripple);
  setTimeout(() => ripple.remove(), 900);

  const header = document.getElementById("chat-header");
  const rect = header ? header.getBoundingClientRect() : { bottom: 56, left: 0, width: window.innerWidth };
  const fxRect = fx.getBoundingClientRect();

  for (let i = 0; i < 8; i++) {
    const p = document.createElement("div");
    p.className = "mood-particle";
    p.textContent = emoji;

    const startX = (rect.width * 0.3) + Math.random() * (rect.width * 0.4);
    const startY = rect.bottom - fxRect.top;

    const driftX = (Math.random() - 0.5) * 80;
    const driftX2 = driftX + (Math.random() - 0.5) * 40;
    const rot = (Math.random() - 0.5) * 60;
    const rot2 = rot + (Math.random() - 0.5) * 90;

    p.style.left = startX + "px";
    p.style.top = startY + "px";
    p.style.setProperty("--px", driftX + "px");
    p.style.setProperty("--px2", driftX2 + "px");
    p.style.setProperty("--pr", rot + "deg");
    p.style.setProperty("--pr2", rot2 + "deg");
    p.style.animationDelay = (i * 0.06) + "s";
    p.style.fontSize = (1.2 + Math.random() * 0.8) + "rem";

    fx.appendChild(p);
    setTimeout(() => p.remove(), 1600);
  }
}

function triggerHeaderFlash() {
  const header = document.getElementById("chat-header");
  if (!header) return;
  header.classList.remove("mood-flash");
  void header.offsetWidth;
  header.classList.add("mood-flash");
  setTimeout(() => header.classList.remove("mood-flash"), 1300);
}

function triggerMoodBounce() {
  $btnMoodPicker.classList.remove("mood-bounce");
  void $btnMoodPicker.offsetWidth;
  $btnMoodPicker.classList.add("mood-bounce");
  setTimeout(() => $btnMoodPicker.classList.remove("mood-bounce"), 600);
}

function renderMoodPicker() {
  $moodPicker.innerHTML = "";
  MOOD_LIST.forEach((m) => {
    const btn = document.createElement("button");
    const isActive = m.id === currentMood;
    btn.className = `mood-picker-item${isActive ? " active" : ""}`;
    btn.innerHTML = `<span class="mood-picker-emoji">${m.emoji}</span><span>${esc(m.id)}</span>`;
    if (isActive) {
      btn.style.borderColor = m.color;
      btn.style.color = m.color;
      btn.style.background = m.color + "15";
    }
    btn.onclick = () => pickMoodQuick(m.id);
    $moodPicker.appendChild(btn);
  });
}

function toggleMoodPicker() {
  const isOpen = !$moodPicker.classList.contains("hidden");
  if (isOpen) {
    closeMoodPicker();
  } else {
    renderMoodPicker();
    $moodPicker.classList.remove("hidden");
    if (isMobile()) {
      const header = document.getElementById("chat-header");
      if (header) {
        const rect = header.getBoundingClientRect();
        $moodPicker.style.top = rect.bottom + 4 + "px";
      }
    }
  }
}

function closeMoodPicker() {
  $moodPicker.classList.add("hidden");
}

async function pickMoodQuick(moodId) {
  closeMoodPicker();
  setMoodIndicator(moodId, true);

  if (!currentBotId) return;
  try {
    await api("PATCH", `/api/bots/${currentBotId}/mood`, { mood: moodId });
    const idx = bots.findIndex((b) => b.id === currentBotId);
    if (idx !== -1) bots[idx].mood = moodId;
  } catch (e) {
    console.error("Failed to update mood", e);
  }
}

function renderMoodTags() {
  $moodTags.innerHTML = "";
  MOOD_LIST.forEach((m) => {
    const tag = document.createElement("span");
    tag.className = `mood-tag${m.id === currentMood ? " selected" : ""}`;
    tag.innerHTML = `<span>${m.emoji}</span> ${esc(m.id)}`;
    tag.style.setProperty("--mood-color", m.color);
    tag.onclick = () => {
      currentMood = m.id;
      renderMoodTags();
    };
    $moodTags.appendChild(tag);
  });
}

// ─── Conversations ───────────────────────────

async function loadConversations() {
  if (!currentBotId) return;
  conversationData = await api("GET", `/api/bots/${currentBotId}/conversations?limit=100`);
  $messages.innerHTML = "";
  conversationData.forEach((c) => {
    appendMessage(c.role === "user" ? "user" : "bot", c.content, null, c.id, c.reaction, false, c.created_at);
  });
  scrollToBottom();
  updateRelationshipBadge();
}

function appendMessage(type, content, attachments, convoId, reaction, animate, timestamp) {
  const bot = bots.find((b) => b.id === currentBotId);
  const div = document.createElement("div");
  div.className = `message ${type}`;
  if (type === "bot" && animate) {
    const anim = getMoodMsgAnim();
    if (anim) div.classList.add(anim);
  }
  if (convoId) div.dataset.convoId = convoId;

  let avatarContent;
  if (type === "user") {
    avatarContent = iconSvg("user", 18);
  } else if (bot && bot.avatar) {
    avatarContent = `<img src="${bot.avatar}" alt="bot">`;
  } else {
    avatarContent = iconSvg("bot", 18);
  }

  let bubbleHTML = "";
  if (content) bubbleHTML += esc(content);

  if (attachments) {
    if (attachments.images && attachments.images.length) {
      bubbleHTML += `<div class="bubble-images">`;
      attachments.images.forEach((src) => {
        bubbleHTML += `<img src="${src}" class="bubble-image" onclick="window.open(this.src)">`;
      });
      bubbleHTML += `</div>`;
    }
    if (attachments.files && attachments.files.length) {
      attachments.files.forEach((f) => {
        bubbleHTML += `<div class="bubble-file">${iconSvg("file-text", 16)} ${esc(f.name)}</div>`;
      });
    }
  }

  const timeStr = formatMsgTime(timestamp);

  let actionsHTML = "";
  if (type === "bot") {
    let displayReaction = reaction;
    if (reaction === "like") displayReaction = "👍";
    if (reaction === "dislike") displayReaction = "👎";
    const reactionDisplay = displayReaction ? `<span class="msg-reaction-display">${displayReaction}</span>` : "";
    actionsHTML = `<div class="msg-actions">
      <span class="msg-time">${timeStr}</span>
      <button class="msg-action-btn btn-copy" title="คัดลอก">${iconSvg("copy", 14)}</button>
      <button class="msg-action-btn btn-pin" title="ปักหมุด">${iconSvg("pin", 14)}</button>
      <button class="msg-action-btn btn-react" title="รีแอค">${iconSvg("smile-plus", 14)}</button>
      ${reactionDisplay}
    </div>`;
  } else {
    actionsHTML = `<div class="msg-meta"><span class="msg-time">${timeStr}</span></div>`;
  }

  div.innerHTML = `
    <div class="message-avatar">${avatarContent}</div>
    <div class="message-content-wrap">
      <div class="message-bubble">${bubbleHTML}</div>
      ${actionsHTML}
    </div>
  `;

  if (type === "bot") {
    const btnCopy = div.querySelector(".btn-copy");
    if (btnCopy) btnCopy.onclick = () => copyMessage(btnCopy, content);

    const btnPin = div.querySelector(".btn-pin");
    if (btnPin) btnPin.onclick = (e) => { e.stopPropagation(); showPinTagPicker(btnPin, content); };

    const btnReact = div.querySelector(".btn-react");
    if (btnReact) btnReact.onclick = (e) => { e.stopPropagation(); showEmojiPicker(btnReact, div); };
  }

  $messages.appendChild(div);
  return div;
}

const THINKING_PHRASES_BY_MOOD = {
  "ปกติ":     ["กำลังคิด", "รอแป๊บนะ", "อืมม...", "เดี๋ยวนะ", "คิดอยู่...", "แป๊บเดียว"],
  "สดใส":     ["เย้! รอแป๊บ~", "กำลังคิดอยู่น้า!", "ตื่นเต้นจัง!", "อิอิ เดี๋ยวนะ~", "สนุกจัง!"],
  "เศร้า":     ["อืม... รอก่อนนะ", "เดี๋ยว...คิดอยู่", "กำลังคิด...", "ฮืม...", "อืมม์..."],
  "โกรธ":     ["หึ... เดี๋ยว", "รอก่อน!", "กำลังคิด..!", "อย่ารีบสิ", "เดี๋ยวก่อน"],
  "ขี้เล่น":    ["เดี๋ยวก่อนน้า~", "อุ๊ปส์ คิดอยู่", "หุหุ~", "กำลังคิดมุกอยู่", "รอแป๊บ จิ้ ๆ"],
  "โรแมนติก":  ["กำลังคิดถึง...", "รอแป๊บนะคนดี", "เดี๋ยวนะที่รัก~", "อืม~ คิดอยู่ค่ะ", "หวานใจ รอแป๊บ"],
  "เท่":       ["...", "เดี๋ยว", "อืม", "กำลังคิด", "รอ"],
  "ตื่นเต้น":   ["ว้าว! เดี๋ยวนะ!", "กำลังคิด!!", "โอ้โห!", "เจ๋งมาก เดี๋ยว!", "เร็วๆ นี้!!"],
  "เหนื่อย":   ["อืม... ง่วง", "เดี๋ยว...นะ", "หาว~", "คิดไม่ค่อยออก", "ซซซ... อ้า ตื่นแล้ว"],
  "ลึกลับ":    ["...", "กำลังถอดรหัส...", "อืมม...", "มีบางอย่าง...", "สัมผัสได้..."],
  "ซึ้ง":      ["กำลังรู้สึก...", "เดี๋ยวนะ...", "คิดอยู่...", "อืมม...", "รู้สึกยังไงนะ..."],
  "ติสท์":     ["กำลังวาดความคิด...", "สร้างสรรค์อยู่~", "เดี๋ยว... อาร์ตกำลังมา", "อืมม~ สวยงาม", "จินตนาการ..."],
};

function getThinkingPhrases() {
  return THINKING_PHRASES_BY_MOOD[currentMood] || THINKING_PHRASES_BY_MOOD["ปกติ"];
}
let thinkingInterval = null;

function showTyping() {
  const bot = bots.find((b) => b.id === currentBotId);
  let avatarContent;
  if (bot && bot.avatar) {
    avatarContent = `<img src="${bot.avatar}" alt="bot">`;
  } else {
    avatarContent = iconSvg("bot", 18);
  }

  const phrases = getThinkingPhrases();
  const phrase = phrases[Math.floor(Math.random() * phrases.length)];

  const div = document.createElement("div");
  div.className = "message bot";
  div.id = "typing";
  div.innerHTML = `
    <div class="message-avatar">${avatarContent}</div>
    <div class="message-bubble typing-bubble">
      <div class="typing-indicator">
        <div class="typing-dots">
          <span></span><span></span><span></span>
        </div>
        <span class="typing-text">${esc(phrase)}</span>
      </div>
    </div>
  `;
  $messages.appendChild(div);
  scrollToBottom();

  const textEl = div.querySelector(".typing-text");
  let phraseIdx = phrases.indexOf(phrase);
  thinkingInterval = setInterval(() => {
    phraseIdx = (phraseIdx + 1) % phrases.length;
    if (textEl) {
      textEl.style.opacity = "0";
      setTimeout(() => {
        textEl.textContent = phrases[phraseIdx];
        textEl.style.opacity = "1";
      }, 200);
    }
  }, 2800);
}

function removeTyping() {
  if (thinkingInterval) { clearInterval(thinkingInterval); thinkingInterval = null; }
  const el = document.getElementById("typing");
  if (el) el.remove();
  removeSeen();
}

let seenTimeout = null;

function showSeen() {
  removeSeen();
  const bot = bots.find((b) => b.id === currentBotId);
  let avatarContent;
  if (bot && bot.avatar) {
    avatarContent = `<img src="${bot.avatar}" alt="bot">`;
  } else {
    avatarContent = iconSvg("bot", 18);
  }
  const div = document.createElement("div");
  div.className = "message bot";
  div.id = "seen-indicator";
  div.innerHTML = `
    <div class="message-avatar">${avatarContent}</div>
    <div class="message-bubble seen-bubble">
      <span class="seen-text">${iconSvg("check-check", 14)} อ่านแล้ว</span>
    </div>
  `;
  $messages.appendChild(div);
  scrollToBottom();
  if (typeof lucide !== "undefined") lucide.createIcons({ nodes: [div] });

  seenTimeout = setTimeout(() => {
    removeSeen();
    showTyping();
  }, 800 + Math.random() * 600);
}

function removeSeen() {
  if (seenTimeout) { clearTimeout(seenTimeout); seenTimeout = null; }
  const el = document.getElementById("seen-indicator");
  if (el) el.remove();
}

function scrollToBottom() {
  $messages.scrollTop = $messages.scrollHeight;
}

function startStreamMessage() {
  const bot = bots.find((b) => b.id === currentBotId);
  const div = document.createElement("div");
  div.className = "message bot";
  const anim = getMoodMsgAnim();
  if (anim) div.classList.add(anim);
  div.id = "stream-msg";

  let avatarContent;
  if (bot && bot.avatar) {
    avatarContent = `<img src="${bot.avatar}" alt="bot">`;
  } else {
    avatarContent = iconSvg("bot", 18);
  }

  div.innerHTML = `
    <div class="message-avatar">${avatarContent}</div>
    <div class="message-content-wrap">
      <div class="message-bubble"><span class="stream-text"></span><span class="stream-cursor"></span></div>
    </div>
  `;
  $messages.appendChild(div);
  scrollToBottom();
  return div;
}

function appendStreamChunk(streamDiv, text) {
  const delay = getStreamDelay();
  if (delay <= 0) {
    const span = streamDiv.querySelector(".stream-text");
    if (span) span.textContent += text;
    scrollToBottom();
  } else {
    queueStreamChunk(streamDiv, text);
  }
}

function stripImgTags(text) {
  return text.replace(/\[IMG:\s*.+?\]/g, "").trim();
}

function endStreamMessage(streamDiv, fullText, searchMeta) {
  flushStreamQueue();
  streamDiv.removeAttribute("id");
  const cursor = streamDiv.querySelector(".stream-cursor");
  if (cursor) cursor.remove();

  const cleanText = stripImgTags(fullText);
  const bubble = streamDiv.querySelector(".message-bubble");
  if (bubble) {
    bubble.innerHTML = esc(cleanText);
    const imgContainer = streamDiv.querySelector(".bot-images-container");
    if (imgContainer) bubble.appendChild(imgContainer);

    if (searchMeta && searchMeta.sources && searchMeta.sources.length) {
      const sourcesDiv = document.createElement("div");
      sourcesDiv.className = "search-sources";
      sourcesDiv.innerHTML = `<div class="search-sources-header">${iconSvg("globe", 12)} <span>ค้นหาจากเว็บ</span></div>`
        + searchMeta.sources.map(url => {
          let domain = "";
          try { domain = new URL(url).hostname.replace("www.", ""); } catch(e) { domain = url; }
          return `<a href="${esc(url)}" target="_blank" rel="noopener" class="search-source-link">${iconSvg("external-link", 10)} ${esc(domain)}</a>`;
        }).join("");
      bubble.appendChild(sourcesDiv);
    }
  }

  const wrap = streamDiv.querySelector(".message-content-wrap");
  if (wrap) {
    const timeStr = formatMsgTime();
    const actionsHTML = `<div class="msg-actions">
      <span class="msg-time">${timeStr}</span>
      <button class="msg-action-btn btn-copy" title="คัดลอก">${iconSvg("copy", 14)}</button>
      <button class="msg-action-btn btn-pin" title="ปักหมุด">${iconSvg("pin", 14)}</button>
      <button class="msg-action-btn btn-react" title="รีแอค">${iconSvg("smile-plus", 14)}</button>
    </div>`;
    wrap.insertAdjacentHTML("beforeend", actionsHTML);

    const btnCopy = wrap.querySelector(".btn-copy");
    const btnPin = wrap.querySelector(".btn-pin");
    const btnReact = wrap.querySelector(".btn-react");
    if (btnCopy) btnCopy.onclick = () => copyMessage(btnCopy, cleanText);
    if (btnPin) btnPin.onclick = (e) => { e.stopPropagation(); showPinTagPicker(btnPin, cleanText); };
    if (btnReact) btnReact.onclick = (e) => { e.stopPropagation(); showEmojiPicker(btnReact, streamDiv); };
  }

  if (typeof lucide !== "undefined") lucide.createIcons({ nodes: [streamDiv] });
}

function appendBotImage(streamDiv, dataUrl) {
  const bubble = streamDiv.querySelector(".message-bubble");
  if (!bubble) return;
  let container = bubble.querySelector(".bot-images-container");
  if (!container) {
    container = document.createElement("div");
    container.className = "bot-images-container";
    bubble.appendChild(container);
  }
  const img = document.createElement("img");
  img.src = dataUrl;
  img.className = "bot-generated-image";
  img.alt = "รูปภาพจากบอท";
  img.onclick = () => window.open(dataUrl, "_blank");
  container.appendChild(img);
  scrollToBottom();
}

function showSearchIndicator(streamDiv, query) {
  const bubble = streamDiv.querySelector(".message-bubble");
  if (!bubble) return;
  const existing = bubble.querySelector(".search-indicator");
  if (existing) return;
  const indicator = document.createElement("div");
  indicator.className = "search-indicator";
  indicator.innerHTML = `
    <div class="search-indicator-icon">${iconSvg("globe", 14)}</div>
    <div class="search-indicator-text">
      <span>กำลังค้นหา...</span>
      <span class="search-query">${esc(query)}</span>
    </div>
    <div class="search-indicator-spinner"></div>
  `;
  const streamText = bubble.querySelector(".stream-text");
  if (streamText) streamText.style.display = "none";
  const cursor = bubble.querySelector(".stream-cursor");
  if (cursor) cursor.style.display = "none";
  bubble.prepend(indicator);
  scrollToBottom();
}

function removeSearchIndicator(streamDiv) {
  const indicator = streamDiv.querySelector(".search-indicator");
  if (indicator) indicator.remove();
  const bubble = streamDiv.querySelector(".message-bubble");
  if (bubble) {
    const streamText = bubble.querySelector(".stream-text");
    if (streamText) streamText.style.display = "";
    const cursor = bubble.querySelector(".stream-cursor");
    if (cursor) cursor.style.display = "";
  }
}

function showImgGenerating(streamDiv) {
  const bubble = streamDiv.querySelector(".message-bubble");
  if (!bubble) return;
  const indicator = document.createElement("div");
  indicator.className = "img-generating-indicator";
  indicator.innerHTML = `
    <div class="img-gen-spinner"></div>
    <span>กำลังสร้างรูปภาพ...</span>
  `;
  bubble.appendChild(indicator);
  scrollToBottom();
}

function removeImgGenerating(streamDiv) {
  const indicator = streamDiv.querySelector(".img-generating-indicator");
  if (indicator) indicator.remove();
}

// ─── Send Message (Streaming) ────────────────

async function sendMessage() {
  const text = $messageInput.value.trim();
  const hasAttachments = pendingImages.length > 0 || pendingFiles.length > 0;
  if ((!text && !hasAttachments) || !currentBotId) return;

  const images = [...pendingImages];
  const files = [...pendingFiles];

  $messageInput.value = "";
  autoResize($messageInput);
  clearAttachments();

  const attachObj = {
    images: images.map((i) => i.dataUrl),
    files: files.map((f) => ({ name: f.name })),
  };
  appendMessage("user", text, attachObj);
  scrollToBottom();

  $btnSend.disabled = true;
  showSeen();

  try {
    const body = {
      bot_id: currentBotId,
      message: text,
      images: images.map((i) => i.dataUrl),
      files: files.map((f) => ({ name: f.name, content: f.content })),
    };

    const res = await fetch(API + "/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });

    removeTyping();

    if (!res.ok) throw new Error(`API error: ${res.status}`);

    const streamDiv = startStreamMessage();
    startTypingSound();
    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let fullText = "";
    let buffer = "";
    let searchMeta = null;

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });

      const lines = buffer.split("\n");
      buffer = lines.pop() || "";

      for (const line of lines) {
        if (!line.startsWith("data: ")) continue;
        try {
          const data = JSON.parse(line.slice(6));
          if (data.search) {
            searchMeta = data.search;
            showSearchIndicator(streamDiv, data.search.query);
          }
          if (data.chunk) {
            removeSearchIndicator(streamDiv);
            fullText += data.chunk;
            appendStreamChunk(streamDiv, data.chunk);
          }
          if (data.done) {
            stopTypingSound();
            endStreamMessage(streamDiv, fullText, searchMeta);
            playNotificationSound();
            updateRelationshipBadge();
            setTimeout(updateMemoryBadge, 3000);
          }
          if (data.img_generating) {
            showImgGenerating(streamDiv);
          }
          if (data.bot_image) {
            removeImgGenerating(streamDiv);
            appendBotImage(streamDiv, data.bot_image);
          }
          if (data.convo_id) {
            streamDiv.dataset.convoId = data.convo_id;
          }
          if (data.mood && data.mood !== currentMood) {
            setMoodIndicator(data.mood, true);
            const idx = bots.findIndex((b) => b.id === currentBotId);
            if (idx !== -1) bots[idx].mood = data.mood;
          }
          if (data.error) {
            stopTypingSound();
            endStreamMessage(streamDiv, "เกิดข้อผิดพลาด: " + data.error);
          }
        } catch (e) { /* skip malformed */ }
      }
    }

    if (!fullText) {
      endStreamMessage(streamDiv, "ไม่ได้รับการตอบกลับ");
    }

  } catch (err) {
    stopTypingSound();
    removeTyping();
    appendMessage("bot", "เกิดข้อผิดพลาด กรุณาลองใหม่อีกครั้ง");
    console.error(err);
  } finally {
    $btnSend.disabled = false;
    $messageInput.focus();
  }
}

// ─── Copy Message ────────────────────────────

function copyMessage(btn, text) {
  navigator.clipboard.writeText(text).then(() => {
    const orig = btn.innerHTML;
    btn.innerHTML = iconSvg("check", 14);
    btn.classList.add("copied");
    if (typeof lucide !== "undefined") lucide.createIcons({ nodes: [btn] });
    setTimeout(() => {
      btn.innerHTML = orig;
      btn.classList.remove("copied");
      if (typeof lucide !== "undefined") lucide.createIcons({ nodes: [btn] });
    }, 2000);
  }).catch(() => {});
}

// ─── Message Reactions ───────────────────────

const EMOJI_REACTIONS = ["❤️", "😂", "😮", "😢", "🔥", "👍", "👎", "💯", "🥰", "😡", "👏", "🤔"];

let activeEmojiPicker = null;

function showEmojiPicker(btnReact, msgDiv) {
  closeEmojiPicker();

  const picker = document.createElement("div");
  picker.className = "emoji-picker-popup";
  picker.innerHTML = EMOJI_REACTIONS.map(e =>
    `<button class="emoji-pick-btn" data-emoji="${e}">${e}</button>`
  ).join("") + `<button class="emoji-pick-btn emoji-pick-clear" data-emoji="" title="ลบรีแอค">✕</button>`;

  picker.querySelectorAll(".emoji-pick-btn").forEach(btn => {
    btn.onclick = (ev) => {
      ev.stopPropagation();
      const emoji = btn.dataset.emoji;
      setReaction(msgDiv, emoji || null);
      closeEmojiPicker();
    };
  });

  const actions = btnReact.closest(".msg-actions");
  if (actions) {
    actions.style.position = "relative";
    actions.appendChild(picker);
  }

  activeEmojiPicker = picker;
  setTimeout(() => {
    document.addEventListener("click", closeEmojiPickerOutside, { once: true });
  }, 10);
}

function closeEmojiPicker() {
  if (activeEmojiPicker) {
    activeEmojiPicker.remove();
    activeEmojiPicker = null;
  }
}

function closeEmojiPickerOutside(e) {
  if (activeEmojiPicker && !activeEmojiPicker.contains(e.target)) {
    closeEmojiPicker();
  }
}

async function setReaction(msgDiv, emoji) {
  const convoId = msgDiv.dataset.convoId;
  const actions = msgDiv.querySelector(".msg-actions");
  if (!actions) return;

  let display = actions.querySelector(".msg-reaction-display");
  if (emoji) {
    if (!display) {
      display = document.createElement("span");
      display.className = "msg-reaction-display";
      actions.appendChild(display);
    }
    display.textContent = emoji;
    display.classList.add("reaction-pop");
    setTimeout(() => display.classList.remove("reaction-pop"), 300);
  } else {
    if (display) display.remove();
  }

  if (convoId) {
    try {
      await api("POST", `/api/conversations/${convoId}/reaction`, { reaction: emoji });
    } catch (e) { /* ignore */ }
  }
}

// ─── Search ──────────────────────────────────

function openSearch() {
  $searchBar.classList.remove("hidden");
  $searchInput.value = "";
  $searchCount.textContent = "";
  searchResults = [];
  searchIdx = -1;
  clearSearchHighlights();
  $searchInput.focus();
}

function closeSearch() {
  $searchBar.classList.add("hidden");
  $searchInput.value = "";
  searchResults = [];
  searchIdx = -1;
  clearSearchHighlights();
}

function clearSearchHighlights() {
  $messages.querySelectorAll(".message.search-highlight").forEach((el) => {
    el.classList.remove("search-highlight");
  });
  $messages.querySelectorAll(".search-match").forEach((el) => {
    el.outerHTML = el.textContent;
  });
}

function performSearch() {
  const q = $searchInput.value.trim().toLowerCase();
  clearSearchHighlights();
  searchResults = [];
  searchIdx = -1;

  if (!q) {
    $searchCount.textContent = "";
    return;
  }

  const allMsgs = $messages.querySelectorAll(".message");
  allMsgs.forEach((msg) => {
    const bubble = msg.querySelector(".message-bubble");
    if (!bubble) return;
    const text = bubble.textContent.toLowerCase();
    if (text.includes(q)) {
      searchResults.push(msg);
      msg.classList.add("search-highlight");
    }
  });

  if (searchResults.length > 0) {
    searchIdx = 0;
    scrollToSearchResult();
  }
  updateSearchCount();
}

function updateSearchCount() {
  if (searchResults.length === 0 && $searchInput.value.trim()) {
    $searchCount.textContent = "ไม่พบ";
  } else if (searchResults.length > 0) {
    $searchCount.textContent = `${searchIdx + 1}/${searchResults.length}`;
  } else {
    $searchCount.textContent = "";
  }
}

function scrollToSearchResult() {
  if (searchIdx < 0 || searchIdx >= searchResults.length) return;
  const el = searchResults[searchIdx];
  el.scrollIntoView({ behavior: "smooth", block: "center" });
  updateSearchCount();
}

function searchNext() {
  if (searchResults.length === 0) return;
  searchIdx = (searchIdx + 1) % searchResults.length;
  scrollToSearchResult();
}

function searchPrev() {
  if (searchResults.length === 0) return;
  searchIdx = (searchIdx - 1 + searchResults.length) % searchResults.length;
  scrollToSearchResult();
}

// ─── Notification Sound ──────────────────────

let soundEnabled = localStorage.getItem("soundEnabled") !== "false";

function applySoundUI() {
  if (soundEnabled) {
    $soundIconOn.classList.remove("hidden");
    $soundIconOff.classList.add("hidden");
    $soundLabel.textContent = "เสียงแจ้งเตือน";
    $soundToggleTrack.classList.add("sound-on");
  } else {
    $soundIconOn.classList.add("hidden");
    $soundIconOff.classList.remove("hidden");
    $soundLabel.textContent = "ปิดเสียง";
    $soundToggleTrack.classList.remove("sound-on");
  }
}

function toggleSound() {
  soundEnabled = !soundEnabled;
  localStorage.setItem("soundEnabled", soundEnabled);
  applySoundUI();
}

function playNotificationSound() {
  if (!soundEnabled) return;
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.type = "sine";
    osc.frequency.setValueAtTime(880, ctx.currentTime);
    osc.frequency.setValueAtTime(1100, ctx.currentTime + 0.08);

    gain.gain.setValueAtTime(0.15, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.25);

    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + 0.25);
  } catch (e) { /* audio not available */ }
}

applySoundUI();

// ─── Personality Tags ────────────────────────

function renderPersonalityTags() {
  $personalityTags.innerHTML = "";
  PRESET_TRAITS.forEach((trait) => {
    const tag = document.createElement("span");
    tag.className = `trait-tag${selectedTraits.has(trait) ? " selected" : ""}`;
    tag.textContent = trait;
    tag.onclick = () => toggleTrait(trait, tag);
    $personalityTags.appendChild(tag);
  });

  customTraits.forEach((trait) => {
    const tag = document.createElement("span");
    tag.className = `trait-tag custom${selectedTraits.has(trait) ? " selected" : ""}`;
    tag.innerHTML = `${esc(trait)} <span class="remove-trait">✕</span>`;
    tag.onclick = (e) => {
      if (e.target.classList.contains("remove-trait")) {
        removeCustomTrait(trait);
      } else {
        toggleTrait(trait, tag);
      }
    };
    $personalityTags.appendChild(tag);
  });
}

function toggleTrait(trait, el) {
  if (selectedTraits.has(trait)) {
    selectedTraits.delete(trait);
    el.classList.remove("selected");
  } else {
    selectedTraits.add(trait);
    el.classList.add("selected");
  }
}

function addCustomTrait(trait) {
  trait = trait.trim();
  if (!trait || PRESET_TRAITS.includes(trait) || customTraits.includes(trait)) return;
  customTraits.push(trait);
  selectedTraits.add(trait);
  renderPersonalityTags();
}

function removeCustomTrait(trait) {
  customTraits = customTraits.filter((t) => t !== trait);
  selectedTraits.delete(trait);
  renderPersonalityTags();
}

function getPersonalityString() {
  return Array.from(selectedTraits).join(", ");
}

function setPersonalityFromString(str) {
  selectedTraits.clear();
  customTraits = [];
  if (!str) return;

  const traits = str.split(",").map((t) => t.trim()).filter(Boolean);
  traits.forEach((trait) => {
    selectedTraits.add(trait);
    if (!PRESET_TRAITS.includes(trait)) {
      customTraits.push(trait);
    }
  });
}

// ─── Avatar Upload ───────────────────────────

function resetAvatarUI() {
  currentAvatar = "";
  $avatarImg.classList.add("hidden");
  $avatarImg.src = "";
  $avatarPlaceholder.classList.remove("hidden");
  $btnRemoveAvatar.classList.add("hidden");
}

function setAvatarUI(dataUrl) {
  currentAvatar = dataUrl;
  $avatarImg.src = dataUrl;
  $avatarImg.classList.remove("hidden");
  $avatarPlaceholder.classList.add("hidden");
  $btnRemoveAvatar.classList.remove("hidden");
}

function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const maxSize = 200;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        let w = img.width, h = img.height;
        if (w > h) { h = maxSize * h / w; w = maxSize; }
        else { w = maxSize * w / h; h = maxSize; }
        canvas.width = w;
        canvas.height = h;
        canvas.getContext("2d").drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL("image/webp", 0.8));
      };
      img.onerror = reject;
      img.src = reader.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

// ─── Settings Modal ──────────────────────────

function setGenderRadio(value) {
  const radio = document.querySelector(`input[name="bot-gender"][value="${value}"]`);
  if (radio) radio.checked = true;
}

function getGenderRadio() {
  const checked = document.querySelector('input[name="bot-gender"]:checked');
  return checked ? checked.value : "female";
}

function openCreateModal() {
  modalMode = "create";
  $modalTitle.textContent = "สร้างบอทใหม่";
  $inputBotName.value = "";
  setGenderRadio("female");
  resetAvatarUI();
  setPersonalityFromString("");
  renderPersonalityTags();
  currentMood = "ปกติ";
  renderMoodTags();
  renderRelationshipTags(document.getElementById("relationship-tags"), "เพื่อน");
  $inputCustomTrait.value = "";
  $inputSystemPrompt.value = "";
  $btnModalDelete.classList.add("hidden");
  $modalSettings.classList.remove("hidden");
  $inputBotName.focus();
}

function openEditModal() {
  const bot = bots.find((b) => b.id === currentBotId);
  if (!bot) return;
  modalMode = "edit";
  $modalTitle.textContent = "ตั้งค่าบอท";
  $inputBotName.value = bot.bot_name;
  setGenderRadio(bot.gender || "female");

  if (bot.avatar) {
    setAvatarUI(bot.avatar);
  } else {
    resetAvatarUI();
  }

  setPersonalityFromString(bot.personality || "");
  renderPersonalityTags();
  currentMood = bot.mood || "ปกติ";
  renderMoodTags();
  renderRelationshipTags(document.getElementById("relationship-tags"), bot.relationship || "เพื่อน");
  $inputCustomTrait.value = "";
  $inputSystemPrompt.value = bot.system_prompt || "";
  $btnModalDelete.classList.remove("hidden");
  $modalSettings.classList.remove("hidden");
  $inputBotName.focus();
}

function closeSettingsModal() {
  $modalSettings.classList.add("hidden");
}

async function saveBot() {
  const name = $inputBotName.value.trim();
  const gender = getGenderRadio();
  const personality = getPersonalityString();
  const relationship = getSelectedRelationship();
  const systemPrompt = $inputSystemPrompt.value.trim();

  if (!name || !personality) {
    alert("กรุณากรอกชื่อและเลือกนิสัยอย่างน้อย 1 อัน");
    return;
  }

  try {
    if (modalMode === "create") {
      const newBot = await api("POST", "/api/bots", {
        bot_name: name,
        avatar: currentAvatar,
        gender: gender,
        personality: personality,
        mood: currentMood,
        relationship: relationship,
        system_prompt: systemPrompt,
      });
      await loadBots();
      selectBot(newBot.id);
    } else {
      await api("PATCH", `/api/bots/${currentBotId}`, {
        bot_name: name,
        avatar: currentAvatar,
        gender: gender,
        personality: personality,
        mood: currentMood,
        relationship: relationship,
        system_prompt: systemPrompt,
      });
      await loadBots();
      const bot = bots.find((b) => b.id === currentBotId);
      if (bot) {
        $chatBotName.textContent = bot.bot_name;
        $chatBotPersonality.textContent = bot.personality;
        setHeaderAvatar(bot);
        setMoodIndicator(bot.mood || "ปกติ", true);
        updateRelationshipBadge();
      }
    }
    closeSettingsModal();
  } catch (err) {
    alert("เกิดข้อผิดพลาด: " + err.message);
  }
}

async function deleteBot() {
  if (!currentBotId) return;
  await deleteBotById(currentBotId);
  closeSettingsModal();
}

async function deleteBotById(botId, botName) {
  const bot = bots.find((b) => b.id === botId);
  const name = botName || bot?.bot_name || "บอทนี้";
  if (!confirm(`ต้องการลบห้องแชท "${name}" จริงหรือไม่?\n\nข้อความ, ความจำ และข้อมูลทั้งหมดจะถูกลบถาวร`)) return;

  try {
    await api("DELETE", `/api/bots/${botId}`);
    if (currentBotId === botId) {
      currentBotId = null;
      $chatArea.classList.add("hidden");
      $emptyState.classList.remove("hidden");
    }
    await loadBots();
  } catch (err) {
    alert("เกิดข้อผิดพลาด: " + err.message);
  }
}

async function deleteCurrentRoom() {
  if (!currentBotId) return;
  await deleteBotById(currentBotId);
}

// ─── Memories Modal ──────────────────────────

async function openMemoriesModal() {
  if (!currentBotId) return;
  $modalMemories.classList.remove("hidden");
  await loadMemories();
}

function closeMemoriesModal() {
  $modalMemories.classList.add("hidden");
}

const MEMORY_TYPE_LABELS = {
  user_fact: { label: "ข้อมูลผู้ใช้", lucide: "user", color: "#7c5cfc" },
  fact: { label: "ข้อมูลผู้ใช้", lucide: "user", color: "#7c5cfc" },
  bot_said: { label: "บอทเคยพูด", lucide: "message-square", color: "#f59e0b" },
  topic: { label: "หัวข้อที่คุย", lucide: "pin", color: "#10b981" },
  shared: { label: "เรื่องร่วมกัน", lucide: "heart-handshake", color: "#ec4899" },
  summary: { label: "สรุปบทสนทนา", lucide: "file-text", color: "#6366f1" },
};

const MEMORY_TYPE_ORDER = ["user_fact", "fact", "bot_said", "topic", "shared", "summary"];

async function updateMemoryBadge() {
  if (!currentBotId) return;
  try {
    const stats = await api("GET", `/api/bots/${currentBotId}/memories/stats`);
    const $count = document.getElementById("memory-count");
    const $badge = document.getElementById("memory-badge");
    if (!$count || !$badge) return;

    $count.textContent = stats.total;
    $badge.classList.toggle("memory-badge-empty", stats.total === 0);
    $badge.classList.toggle("memory-badge-low", stats.total > 0 && stats.total < 10);
    $badge.classList.toggle("memory-badge-mid", stats.total >= 10 && stats.total < 30);
    $badge.classList.toggle("memory-badge-high", stats.total >= 30);
  } catch (e) { /* ignore */ }
}

function renderMemoryStats(memories) {
  const $stats = document.getElementById("memory-stats");
  if (!$stats) return;

  const total = memories.length;
  const byType = {};
  let totalImportance = 0;
  memories.forEach(m => {
    const t = m.memory_type || "fact";
    byType[t] = (byType[t] || 0) + 1;
    totalImportance += (m.importance || 5);
  });
  const avgImp = total > 0 ? (totalImportance / total).toFixed(1) : "0";

  let typeBarsHTML = "";
  const typeKeys = Object.keys(byType).sort((a, b) => (byType[b] - byType[a]));
  typeKeys.forEach(t => {
    const info = MEMORY_TYPE_LABELS[t] || MEMORY_TYPE_LABELS.fact;
    const pct = Math.round((byType[t] / total) * 100);
    typeBarsHTML += `
      <div class="mem-stat-type">
        <div class="mem-stat-type-label" style="color:${info.color}">
          ${iconSvg(info.lucide, 12)} ${info.label}
        </div>
        <div class="mem-stat-bar-wrap">
          <div class="mem-stat-bar" style="width:${pct}%;background:${info.color}"></div>
        </div>
        <span class="mem-stat-num">${byType[t]}</span>
      </div>`;
  });

  let levelText, levelColor, levelIcon;
  if (total === 0) { levelText = "ไม่มีความจำ"; levelColor = "#666"; levelIcon = "brain"; }
  else if (total < 5) { levelText = "เพิ่งเริ่มจำ"; levelColor = "#9898b0"; levelIcon = "brain"; }
  else if (total < 15) { levelText = "จำได้บ้าง"; levelColor = "#60a5fa"; levelIcon = "brain"; }
  else if (total < 30) { levelText = "จำได้ดี"; levelColor = "#34d399"; levelIcon = "brain"; }
  else if (total < 60) { levelText = "ความจำเยี่ยม"; levelColor = "#facc15"; levelIcon = "sparkles"; }
  else { levelText = "จำได้ทุกอย่าง"; levelColor = "#f472b6"; levelIcon = "crown"; }

  $stats.innerHTML = `
    <div class="mem-stats-overview">
      <div class="mem-stats-total">
        <div class="mem-stats-total-number" style="color:${levelColor}">${total}</div>
        <div class="mem-stats-total-label">ความจำทั้งหมด</div>
      </div>
      <div class="mem-stats-info">
        <div class="mem-stats-level" style="color:${levelColor}">
          ${iconSvg(levelIcon, 14)} ${levelText}
        </div>
        <div class="mem-stats-avg">ความสำคัญเฉลี่ย: <strong>${avgImp}</strong>/10</div>
      </div>
    </div>
    <div class="mem-stats-types">${typeBarsHTML}</div>
  `;
  if (typeof lucide !== "undefined") lucide.createIcons({ nodes: [$stats] });
}

async function loadMemories() {
  const memories = await api("GET", `/api/bots/${currentBotId}/memories`);

  renderMemoryStats(memories);

  if (memories.length === 0) {
    $memoriesList.innerHTML = '<div class="memories-empty">ยังไม่มีความจำ เริ่มแชทเพื่อให้บอทจดจำข้อมูล</div>';
    return;
  }

  $memoriesList.innerHTML = "";
  memories.forEach((m) => {
    const typeInfo = MEMORY_TYPE_LABELS[m.memory_type] || MEMORY_TYPE_LABELS.fact;
    const el = document.createElement("div");
    el.className = "memory-item";
    el.innerHTML = `
      <span class="memory-type-badge" style="background:${typeInfo.color}20;color:${typeInfo.color}">${iconSvg(typeInfo.lucide, 12)} ${typeInfo.label}</span>
      <div class="memory-content">${esc(m.content)}</div>
      <div class="memory-importance">${m.importance}/10</div>
      <button class="memory-delete" data-id="${m.id}" title="ลบ">✕</button>
    `;
    el.querySelector(".memory-delete").onclick = async () => {
      await api("DELETE", `/api/memories/${m.id}`);
      await loadMemories();
      updateMemoryBadge();
    };
    $memoriesList.appendChild(el);
  });
}

async function clearMemories() {
  if (!currentBotId) return;
  if (!confirm("ต้องการลบความจำทั้งหมดจริงหรือไม่?")) return;
  await api("DELETE", `/api/bots/${currentBotId}/memories`);
  await loadMemories();
  updateMemoryBadge();
}

async function clearChat() {
  if (!currentBotId) return;
  if (!confirm("ต้องการลบประวัติแชททั้งหมดจริงหรือไม่?")) return;
  await api("DELETE", `/api/bots/${currentBotId}/conversations`);
  $messages.innerHTML = "";
}

// ─── Chat Wallpaper ──────────────────────────

const WALLPAPERS = [
  { id: "none", label: "ไม่มี", preview: "transparent", css: "" },
  {
    id: "stars",
    label: "ดวงดาว",
    preview: "linear-gradient(135deg, #0f0c29, #302b63, #24243e)",
    css: `background: linear-gradient(135deg, #0f0c29, #302b63, #24243e);
      background-image: linear-gradient(135deg, #0f0c29, #302b63, #24243e),
      radial-gradient(1px 1px at 10% 20%, rgba(255,255,255,0.4) 0%, transparent 100%),
      radial-gradient(1px 1px at 40% 60%, rgba(255,255,255,0.3) 0%, transparent 100%),
      radial-gradient(1.5px 1.5px at 70% 30%, rgba(255,255,255,0.5) 0%, transparent 100%),
      radial-gradient(1px 1px at 80% 80%, rgba(255,255,255,0.3) 0%, transparent 100%),
      radial-gradient(1px 1px at 25% 75%, rgba(255,255,255,0.25) 0%, transparent 100%),
      radial-gradient(1px 1px at 55% 15%, rgba(255,255,255,0.35) 0%, transparent 100%);`,
  },
  {
    id: "sakura",
    label: "ซากุระ",
    preview: "linear-gradient(135deg, #fce4ec, #f8bbd0, #f48fb1)",
    css: "background: linear-gradient(160deg, #fce4ec 0%, #f8bbd0 50%, #f48fb1 100%);",
  },
  {
    id: "ocean",
    label: "ทะเล",
    preview: "linear-gradient(180deg, #0077b6, #00b4d8, #90e0ef)",
    css: "background: linear-gradient(180deg, #023e8a 0%, #0077b6 40%, #00b4d8 70%, #90e0ef 100%);",
  },
  {
    id: "sunset",
    label: "พระอาทิตย์ตก",
    preview: "linear-gradient(180deg, #1a1a2e, #e94560, #f5a623)",
    css: "background: linear-gradient(180deg, #1a1a2e 0%, #16213e 20%, #e94560 60%, #f5a623 100%);",
  },
  {
    id: "forest",
    label: "ป่า",
    preview: "linear-gradient(180deg, #1b4332, #2d6a4f, #52b788)",
    css: "background: linear-gradient(180deg, #1b4332 0%, #2d6a4f 50%, #52b788 100%);",
  },
  {
    id: "aurora",
    label: "ออโรร่า",
    preview: "linear-gradient(135deg, #0f0c29, #1a6b4a, #6b21a8, #0f0c29)",
    css: "background: linear-gradient(135deg, #0f0c29 0%, #1a6b4a 30%, #6b21a8 60%, #0f0c29 100%);",
  },
  {
    id: "pastel",
    label: "พาสเทล",
    preview: "linear-gradient(135deg, #a8e6cf, #dcedc1, #ffd3b6, #ffaaa5)",
    css: "background: linear-gradient(135deg, #a8e6cf 0%, #dcedc1 33%, #ffd3b6 66%, #ffaaa5 100%);",
  },
  {
    id: "midnight",
    label: "เที่ยงคืน",
    preview: "linear-gradient(180deg, #020024, #090979, #00d4ff)",
    css: "background: linear-gradient(180deg, #020024 0%, #090979 50%, #00d4ff 100%);",
  },
  {
    id: "lavender",
    label: "ลาเวนเดอร์",
    preview: "linear-gradient(135deg, #e8d5f5, #c9a5e8, #a776d4)",
    css: "background: linear-gradient(135deg, #e8d5f5 0%, #c9a5e8 50%, #a776d4 100%);",
  },
  {
    id: "fire",
    label: "ไฟ",
    preview: "linear-gradient(180deg, #1a0000, #8b0000, #ff4500, #ffa500)",
    css: "background: linear-gradient(180deg, #1a0000 0%, #8b0000 30%, #ff4500 65%, #ffa500 100%);",
  },
  {
    id: "candy",
    label: "แคนดี้",
    preview: "linear-gradient(135deg, #ff9a9e, #fecfef, #fad0c4, #a18cd1)",
    css: "background: linear-gradient(135deg, #ff9a9e 0%, #fecfef 33%, #fad0c4 66%, #a18cd1 100%);",
  },
  {
    id: "minimal",
    label: "มินิมอล",
    preview: "linear-gradient(180deg, #f5f5f5, #e8e8e8)",
    css: "background: linear-gradient(180deg, #f5f5f5 0%, #e8e8e8 100%);",
  },
];

let currentWallpaper = localStorage.getItem("chat-wallpaper") || "none";

function applyWallpaper(id) {
  currentWallpaper = id;
  localStorage.setItem("chat-wallpaper", id);
  applyMoodBackground();
  document.querySelectorAll(".wp-item").forEach(el => {
    el.classList.toggle("active", el.dataset.wp === id);
  });
}

function openWallpaperModal() {
  const $modal = document.getElementById("modal-wallpaper");
  const $grid = document.getElementById("wallpaper-grid");
  $grid.innerHTML = "";

  WALLPAPERS.forEach(wp => {
    const item = document.createElement("button");
    item.className = "wp-item" + (currentWallpaper === wp.id ? " active" : "");
    item.dataset.wp = wp.id;
    item.innerHTML = `
      <div class="wp-preview" style="background:${wp.preview};">
        ${wp.id === "none" ? '<span class="wp-none-x">✕</span>' : ""}
      </div>
      <span class="wp-label">${wp.label}</span>
    `;
    item.onclick = () => {
      applyWallpaper(wp.id);
      $grid.querySelectorAll(".wp-item").forEach(el => el.classList.remove("active"));
      item.classList.add("active");
    };
    $grid.appendChild(item);
  });

  $modal.classList.remove("hidden");
}

function closeWallpaperModal() {
  document.getElementById("modal-wallpaper").classList.add("hidden");
}

document.getElementById("btn-wallpaper").onclick = openWallpaperModal;
document.getElementById("btn-wallpaper-close").onclick = closeWallpaperModal;
document.querySelector("#modal-wallpaper .modal-backdrop").onclick = closeWallpaperModal;

// ─── Attachments ─────────────────────────────

function renderAttachmentPreview() {
  const hasItems = pendingImages.length > 0 || pendingFiles.length > 0;
  $attachmentPreview.classList.toggle("hidden", !hasItems);
  $attachmentPreview.innerHTML = "";

  pendingImages.forEach((img, i) => {
    const el = document.createElement("div");
    el.className = "attach-item";
    el.innerHTML = `
      <img src="${img.dataUrl}" alt="${esc(img.name)}">
      <span class="attach-item-name">${esc(img.name)}</span>
      <button class="attach-item-remove" title="ลบ">${iconSvg("x", 14)}</button>
    `;
    el.querySelector(".attach-item-remove").onclick = () => {
      pendingImages.splice(i, 1);
      renderAttachmentPreview();
    };
    $attachmentPreview.appendChild(el);
  });

  pendingFiles.forEach((file, i) => {
    const el = document.createElement("div");
    el.className = "attach-item";
    el.innerHTML = `
      ${iconSvg("file-text", 20)}
      <span class="attach-item-name">${esc(file.name)}</span>
      <button class="attach-item-remove" title="ลบ">${iconSvg("x", 14)}</button>
    `;
    el.querySelector(".attach-item-remove").onclick = () => {
      pendingFiles.splice(i, 1);
      renderAttachmentPreview();
    };
    $attachmentPreview.appendChild(el);
  });
}

function clearAttachments() {
  pendingImages = [];
  pendingFiles = [];
  renderAttachmentPreview();
}

function imageToDataUrl(file, maxSize = 800) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        let w = img.width, h = img.height;
        if (w > maxSize || h > maxSize) {
          if (w > h) { h = maxSize * h / w; w = maxSize; }
          else { w = maxSize * w / h; h = maxSize; }
        }
        canvas.width = w;
        canvas.height = h;
        canvas.getContext("2d").drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL("image/jpeg", 0.85));
      };
      img.onerror = reject;
      img.src = reader.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function readFileAsText(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsText(file);
  });
}

async function handleImageFiles(fileList) {
  for (const file of fileList) {
    if (!file.type.startsWith("image/")) continue;
    try {
      const dataUrl = await imageToDataUrl(file);
      pendingImages.push({ name: file.name, dataUrl });
    } catch (e) {
      console.error("Failed to read image:", e);
    }
  }
  renderAttachmentPreview();
}

async function handleTextFiles(fileList) {
  for (const file of fileList) {
    try {
      const content = await readFileAsText(file);
      const truncated = content.length > 10000 ? content.slice(0, 10000) + "\n... (ตัดเหลือ 10,000 ตัวอักษร)" : content;
      pendingFiles.push({ name: file.name, content: truncated });
    } catch (e) {
      console.error("Failed to read file:", e);
    }
  }
  renderAttachmentPreview();
}

// ─── Utils ───────────────────────────────────

function esc(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

function formatMsgTime(dateStr) {
  if (!dateStr) return formatMsgTime(new Date().toISOString());
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return "";
  const now = new Date();
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  const time = `${hh}:${mm}`;
  const isToday = d.toDateString() === now.toDateString();
  if (isToday) return time;
  const dd = String(d.getDate()).padStart(2, "0");
  const mo = String(d.getMonth() + 1).padStart(2, "0");
  return `${dd}/${mo} ${time}`;
}

function autoResize(el) {
  el.style.height = "auto";
  el.style.height = Math.min(el.scrollHeight, 120) + "px";
}

// ─── Event Listeners ─────────────────────────

$btnSidebarToggle.onclick = openSidebar;
$sidebarOverlay.onclick = closeSidebar;
$btnOpenSidebarEmpty.onclick = openSidebar;
$btnThemeToggle.onclick = toggleTheme;
$btnSoundToggle.onclick = toggleSound;
$btnNewBot.onclick = () => { if (isMobile()) closeSidebar(); openCreateModal(); };
$btnSettings.onclick = openEditModal;
$btnMemories.onclick = openMemoriesModal;
$btnPins.onclick = openPinsModal;
$btnClearChat.onclick = clearChat;
$btnDeleteRoom.onclick = deleteCurrentRoom;
$btnSend.onclick = sendMessage;
$btnModalSave.onclick = saveBot;
$btnModalCancel.onclick = closeSettingsModal;
$btnModalDelete.onclick = deleteBot;
$btnMemoriesClose.onclick = closeMemoriesModal;
$btnClearMemories.onclick = clearMemories;
$btnPinsClose.onclick = closePinsModal;
$btnClearPins.onclick = () => { if (confirm("ต้องการลบหมุดทั้งหมดจริงหรือไม่?")) { clearAllPins(); renderPinsModal(); } };
$modalPins.querySelector(".modal-backdrop").onclick = closePinsModal;
$btnMoodPicker.onclick = toggleMoodPicker;
document.getElementById("btn-typing-sound-toggle").onclick = toggleTypingSound;

$btnHeaderMore.onclick = (e) => {
  e.stopPropagation();
  $headerMoreMenu.classList.toggle("hidden");
};
document.getElementById("btn-more-pins").onclick = () => { $headerMoreMenu.classList.add("hidden"); openPinsModal(); };
document.getElementById("btn-more-memories").onclick = () => { $headerMoreMenu.classList.add("hidden"); openMemoriesModal(); };
document.getElementById("btn-more-settings").onclick = () => { $headerMoreMenu.classList.add("hidden"); openEditModal(); };
document.getElementById("btn-more-clear").onclick = () => { $headerMoreMenu.classList.add("hidden"); clearChat(); };
document.getElementById("btn-more-delete").onclick = () => { $headerMoreMenu.classList.add("hidden"); deleteCurrentRoom(); };

document.addEventListener("click", (e) => {
  if (!$moodPicker.classList.contains("hidden") &&
      !$moodPicker.contains(e.target) &&
      !$btnMoodPicker.contains(e.target)) {
    closeMoodPicker();
  }
  if (!$headerMoreMenu.classList.contains("hidden") &&
      !$headerMoreMenu.contains(e.target) &&
      !$btnHeaderMore.contains(e.target)) {
    $headerMoreMenu.classList.add("hidden");
  }
});
$btnSearch.onclick = openSearch;
$btnSearchClose.onclick = closeSearch;
$btnSearchNext.onclick = searchNext;
$btnSearchPrev.onclick = searchPrev;
let searchDebounceTimer = null;
$searchInput.addEventListener("input", () => {
  clearTimeout(searchDebounceTimer);
  searchDebounceTimer = setTimeout(performSearch, 200);
});
$searchInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") { e.preventDefault(); searchNext(); }
  if (e.key === "Escape") closeSearch();
});

$modalSettings.querySelector(".modal-backdrop").onclick = closeSettingsModal;
$modalMemories.querySelector(".modal-backdrop").onclick = closeMemoriesModal;

$messageInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && !e.shiftKey) {
    e.preventDefault();
    sendMessage();
  }
});

$messageInput.addEventListener("input", () => autoResize($messageInput));

$btnUploadAvatar.onclick = () => $inputAvatarFile.click();

$inputAvatarFile.onchange = async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  try {
    const dataUrl = await fileToBase64(file);
    setAvatarUI(dataUrl);
  } catch (err) {
    alert("ไม่สามารถอ่านไฟล์รูปได้");
  }
  $inputAvatarFile.value = "";
};

$btnRemoveAvatar.onclick = resetAvatarUI;

$inputCustomTrait.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    e.preventDefault();
    addCustomTrait($inputCustomTrait.value);
    $inputCustomTrait.value = "";
  }
});

$btnAttachImage.onclick = () => $inputChatImage.click();
$btnAttachFile.onclick = () => $inputChatFile.click();

$inputChatImage.onchange = async (e) => {
  await handleImageFiles(e.target.files);
  $inputChatImage.value = "";
};

$inputChatFile.onchange = async (e) => {
  await handleTextFiles(e.target.files);
  $inputChatFile.value = "";
};

$messageInput.addEventListener("paste", async (e) => {
  const items = e.clipboardData?.items;
  if (!items) return;
  const imageFiles = [];
  for (const item of items) {
    if (item.type.startsWith("image/")) {
      const file = item.getAsFile();
      if (file) imageFiles.push(file);
    }
  }
  if (imageFiles.length) {
    e.preventDefault();
    await handleImageFiles(imageFiles);
  }
});

// ─── Daily Greeting ──────────────────────────

const GREETING_BY_TIME = {
  morning:   ["สวัสดีตอนเช้า", "อรุณสวัสดิ์", "เช้านี้เป็นยังไงบ้าง"],
  afternoon: ["สวัสดีตอนบ่าย", "บ่ายนี้ว่างไหม", "ตอนบ่ายแล้วนะ"],
  evening:   ["สวัสดีตอนเย็น", "เย็นนี้สบายดีไหม", "เย็นแล้วนะ~"],
  night:     ["สวัสดีตอนดึก", "ยังไม่นอนเหรอ", "ดึกแล้วนะ"],
};

const GREETING_MOOD_SUFFIX = {
  "ปกติ":     ["วันนี้เป็นยังไงบ้าง~", "มีอะไรเล่าให้ฟังไหม"],
  "สดใส":     ["วันนี้อารมณ์ดีสุดๆ!", "พร้อมสนุกแล้ว!"],
  "เศร้า":     ["อยู่นี่นะ ถ้าอยากคุย...", "วันนี้รู้สึกยังไงบ้าง..."],
  "โกรธ":     ["หึ... มาคุยก็ได้", "ว่าไง"],
  "ขี้เล่น":    ["มาเล่นกัน~!", "เตรียมรับมุกไว้เลย!"],
  "โรแมนติก":  ["คิดถึงจัง~", "ดีใจที่ได้เจอ"],
  "เท่":       ["โย", "มาแล้วเหรอ"],
  "ตื่นเต้น":   ["ว้าว มาแล้ว!!", "ตื่นเต้นจัง!"],
  "เหนื่อย":   ["หาว~ มาแล้วเหรอ...", "ง่วงจัง..."],
  "ลึกลับ":    ["รู้สึกถึงพลังงานบางอย่าง...", "...มาแล้วสินะ"],
  "ซึ้ง":      ["ดีใจจังที่ได้เจอนะ...", "มีเรื่องอะไรในใจไหม..."],
  "ติสท์":     ["บรรยากาศวันนี้สวยนะ~", "แรงบันดาลใจมาเต็ม!"],
};

function getTimeOfDay() {
  const h = new Date().getHours();
  if (h >= 5 && h < 12) return "morning";
  if (h >= 12 && h < 17) return "afternoon";
  if (h >= 17 && h < 21) return "evening";
  return "night";
}

function showDailyGreeting(bot) {
  if (!bot) return;
  const key = `greeting_${bot.id}`;
  const today = new Date().toDateString();
  if (localStorage.getItem(key) === today) return;

  localStorage.setItem(key, today);

  const tod = getTimeOfDay();
  const greets = GREETING_BY_TIME[tod];
  const greet = greets[Math.floor(Math.random() * greets.length)];
  const mood = bot.mood || "ปกติ";
  const info = getMoodInfo(mood);
  const suffixes = GREETING_MOOD_SUFFIX[mood] || GREETING_MOOD_SUFFIX["ปกติ"];
  const suffix = suffixes[Math.floor(Math.random() * suffixes.length)];

  const text = `${info.emoji} ${greet}~ ${suffix}`;

  setTimeout(() => {
    appendMessage("bot", text, null, null, null, true);
    scrollToBottom();
    playNotificationSound();
  }, 600);
}

// ─── Mood Typing Speed ───────────────────────

const MOOD_STREAM_DELAY = {
  "ปกติ":     10,
  "สดใส":     0,
  "เศร้า":     40,
  "โกรธ":     5,
  "ขี้เล่น":    5,
  "โรแมนติก":  15,
  "เท่":       20,
  "ตื่นเต้น":   0,
  "เหนื่อย":   45,
  "ลึกลับ":    25,
  "ซึ้ง":      20,
  "ติสท์":     15,
};

let streamChunkQueue = [];
let streamDrainTimer = null;
let activeStreamDiv = null;

function getStreamDelay() {
  return MOOD_STREAM_DELAY[currentMood] ?? 10;
}

function queueStreamChunk(streamDiv, text) {
  activeStreamDiv = streamDiv;
  streamChunkQueue.push(text);
  if (!streamDrainTimer) drainStreamQueue();
}

function drainStreamQueue() {
  if (streamChunkQueue.length === 0) {
    streamDrainTimer = null;
    return;
  }
  const text = streamChunkQueue.shift();
  const span = activeStreamDiv?.querySelector(".stream-text");
  if (span) span.textContent += text;
  scrollToBottom();

  const delay = getStreamDelay();
  if (delay <= 0) {
    drainStreamQueue();
  } else {
    streamDrainTimer = setTimeout(drainStreamQueue, delay);
  }
}

function flushStreamQueue() {
  if (streamDrainTimer) { clearTimeout(streamDrainTimer); streamDrainTimer = null; }
  if (activeStreamDiv) {
    const span = activeStreamDiv.querySelector(".stream-text");
    if (span) span.textContent += streamChunkQueue.join("");
  }
  streamChunkQueue = [];
  activeStreamDiv = null;
}

// ─── Mood Chat Background ────────────────────

const MOOD_BACKGROUNDS = {
  "ปกติ":     "none",
  "สดใส":     "radial-gradient(ellipse at bottom center, rgba(250,204,21,0.06) 0%, transparent 60%)",
  "เศร้า":     "radial-gradient(ellipse at top center, rgba(96,165,250,0.06) 0%, transparent 60%)",
  "โกรธ":     "radial-gradient(ellipse at bottom right, rgba(255,68,68,0.05) 0%, transparent 50%), radial-gradient(ellipse at top left, rgba(255,68,68,0.04) 0%, transparent 50%)",
  "ขี้เล่น":    "radial-gradient(ellipse at bottom center, rgba(244,114,182,0.05) 0%, transparent 60%)",
  "โรแมนติก":  "radial-gradient(ellipse at center, rgba(236,72,153,0.06) 0%, transparent 55%)",
  "เท่":       "radial-gradient(ellipse at bottom left, rgba(99,102,241,0.06) 0%, transparent 55%)",
  "ตื่นเต้น":   "radial-gradient(ellipse at bottom center, rgba(249,115,22,0.06) 0%, transparent 55%)",
  "เหนื่อย":   "radial-gradient(ellipse at center, rgba(148,163,184,0.04) 0%, transparent 50%)",
  "ลึกลับ":    "radial-gradient(ellipse at bottom center, rgba(139,92,246,0.07) 0%, transparent 55%)",
  "ซึ้ง":      "radial-gradient(ellipse at top center, rgba(167,139,250,0.06) 0%, transparent 55%)",
  "ติสท์":     "radial-gradient(ellipse at bottom right, rgba(20,184,166,0.06) 0%, transparent 55%)",
};

function applyMoodBackground() {
  const moodBg = MOOD_BACKGROUNDS[currentMood] || "none";
  const wp = WALLPAPERS.find(w => w.id === currentWallpaper);
  if (wp && wp.css && currentWallpaper !== "none") {
    const wpBg = wp.css.match(/background:\s*(.+);/)?.[1] || "";
    if (moodBg !== "none" && wpBg) {
      $messages.setAttribute("style", `background: ${moodBg}, ${wpBg};`);
    } else {
      $messages.setAttribute("style", wp.css);
    }
  } else {
    $messages.style.background = moodBg;
  }
}

// ─── Ambient Mood Particles ──────────────────

const MOOD_AMBIENT = {
  "ปกติ":     { chars: [], rate: 0 },
  "สดใส":     { chars: ["✨", "⭐", "🌟", "💫"], rate: 2500 },
  "เศร้า":     { chars: ["💧", "🌧", "💦"], rate: 3000 },
  "โกรธ":     { chars: ["🔥", "⚡", "💢"], rate: 2000 },
  "ขี้เล่น":    { chars: ["🎈", "🎉", "🎀", "🍬"], rate: 2800 },
  "โรแมนติก":  { chars: ["💕", "💖", "🌹", "💗"], rate: 2500 },
  "เท่":       { chars: ["❄️", "🧊", "💎"], rate: 3500 },
  "ตื่นเต้น":   { chars: ["🎆", "🌈", "⚡", "🎇"], rate: 2000 },
  "เหนื่อย":   { chars: ["💤", "☁️", "🌙"], rate: 4000 },
  "ลึกลับ":    { chars: ["🔮", "👁️", "🌀", "✧"], rate: 3000 },
  "ซึ้ง":      { chars: ["🥺", "💫", "🦋"], rate: 3200 },
  "ติสท์":     { chars: ["🎨", "🖌️", "🌸", "🍃"], rate: 3000 },
};

let ambientInterval = null;
const MAX_AMBIENT = 6;

function startAmbientParticles() {
  stopAmbientParticles();
  const cfg = MOOD_AMBIENT[currentMood];
  if (!cfg || !cfg.chars.length || !cfg.rate) return;

  const fx = document.getElementById("mood-fx");
  if (!fx) return;

  ambientInterval = setInterval(() => {
    if (fx.querySelectorAll(".ambient-particle").length >= MAX_AMBIENT) return;

    const ch = cfg.chars[Math.floor(Math.random() * cfg.chars.length)];
    const p = document.createElement("div");
    p.className = "ambient-particle";
    p.textContent = ch;

    const x = 5 + Math.random() * 90;
    const startY = 60 + Math.random() * 30;
    const dur = 3 + Math.random() * 3;
    const dx = (Math.random() - 0.5) * 40;
    const dy = -(40 + Math.random() * 60);
    const rot = (Math.random() - 0.5) * 60;
    const opacity = 0.12 + Math.random() * 0.18;
    const size = 0.8 + Math.random() * 0.6;

    p.style.left = x + "%";
    p.style.top = startY + "%";
    p.style.fontSize = size + "rem";
    p.style.setProperty("--a-dur", dur + "s");
    p.style.setProperty("--a-dx", dx + "px");
    p.style.setProperty("--a-dy", dy + "px");
    p.style.setProperty("--a-rot", rot + "deg");
    p.style.setProperty("--a-opacity", opacity);

    fx.appendChild(p);
    setTimeout(() => p.remove(), dur * 1000 + 100);
  }, cfg.rate);
}

function stopAmbientParticles() {
  if (ambientInterval) { clearInterval(ambientInterval); ambientInterval = null; }
  const fx = document.getElementById("mood-fx");
  if (fx) fx.querySelectorAll(".ambient-particle").forEach((p) => p.remove());
}

// ─── Mood Message Animations ─────────────────

const MOOD_MSG_ANIM = {
  "ปกติ":     "",
  "สดใส":     "msg-anim-bounce",
  "เศร้า":     "msg-anim-droop",
  "โกรธ":     "msg-anim-shake",
  "ขี้เล่น":    "msg-anim-bounce",
  "โรแมนติก":  "msg-anim-float",
  "เท่":       "msg-anim-slide",
  "ตื่นเต้น":   "msg-anim-bounce",
  "เหนื่อย":   "msg-anim-slow",
  "ลึกลับ":    "msg-anim-fade",
  "ซึ้ง":      "msg-anim-float",
  "ติสท์":     "msg-anim-fade",
};

function getMoodMsgAnim() {
  return MOOD_MSG_ANIM[currentMood] || "";
}

// ─── Relationship System ──────────────────────

const RELATIONSHIPS = [
  { id: "เพื่อน",       icon: "😊", color: "#34d399", label: "เพื่อน" },
  { id: "เพื่อนสนิท",   icon: "💛", color: "#facc15", label: "เพื่อนสนิท" },
  { id: "แฟน",         icon: "💖", color: "#f472b6", label: "แฟน" },
  { id: "พี่น้อง",      icon: "👫", color: "#60a5fa", label: "พี่น้อง" },
  { id: "คนรู้จัก",     icon: "🤝", color: "#9898b0", label: "คนรู้จัก" },
  { id: "รุ่นพี่",       icon: "🌟", color: "#a78bfa", label: "รุ่นพี่" },
  { id: "รุ่นน้อง",     icon: "🐣", color: "#fbbf24", label: "รุ่นน้อง" },
  { id: "ครูกับลูกศิษย์", icon: "📚", color: "#38bdf8", label: "ครู-ลูกศิษย์" },
  { id: "ไอดอล",       icon: "✨", color: "#c084fc", label: "ไอดอล" },
  { id: "คู่หมั้น",      icon: "💍", color: "#fb7185", label: "คู่หมั้น" },
];

function getRelationshipMeta(relId) {
  return RELATIONSHIPS.find(r => r.id === relId) || RELATIONSHIPS[0];
}

function renderRelationshipTags(container, selected) {
  container.innerHTML = "";
  RELATIONSHIPS.forEach(r => {
    const tag = document.createElement("button");
    tag.type = "button";
    tag.className = "relationship-tag" + (selected === r.id ? " active" : "");
    tag.dataset.rel = r.id;
    tag.innerHTML = `<span class="rel-tag-icon">${r.icon}</span> ${r.label}`;
    tag.addEventListener("click", () => {
      container.querySelectorAll(".relationship-tag").forEach(t => t.classList.remove("active"));
      tag.classList.add("active");
    });
    container.appendChild(tag);
  });
}

function getSelectedRelationship() {
  const active = document.querySelector("#relationship-tags .relationship-tag.active");
  return active ? active.dataset.rel : "เพื่อน";
}

function updateRelationshipBadge() {
  const bot = bots.find(b => b.id === currentBotId);
  if (!bot) return;
  const relId = bot.relationship || "เพื่อน";
  const rel = getRelationshipMeta(relId);
  const $icon = document.getElementById("rel-icon");
  const $label = document.getElementById("rel-label");
  const $badge = document.getElementById("relationship-badge");
  if (!$icon || !$label || !$badge) return;
  $icon.textContent = rel.icon;
  $label.textContent = rel.label;
  $badge.style.setProperty("--rel-color", rel.color);
  $badge.style.setProperty("--rel-bg", rel.color + "18");
  $badge.style.borderColor = rel.color + "50";
}

// ─── Message Pin + Tags ──────────────────────

const PIN_TAGS = [
  { id: "สำคัญ",  color: "#f44",    icon: "⚡" },
  { id: "ตลก",    color: "#facc15", icon: "😂" },
  { id: "น่าจำ",   color: "#60a5fa", icon: "💡" },
  { id: "หวาน",   color: "#f472b6", icon: "💕" },
  { id: "เก่ง",    color: "#34d399", icon: "🌟" },
];

function getPins() {
  if (!currentBotId) return [];
  try {
    return JSON.parse(localStorage.getItem(`pins_${currentBotId}`) || "[]");
  } catch { return []; }
}

function savePins(pins) {
  if (!currentBotId) return;
  localStorage.setItem(`pins_${currentBotId}`, JSON.stringify(pins));
}

function addPin(content, tag) {
  const pins = getPins();
  const exists = pins.some((p) => p.content === content && p.tag === tag);
  if (exists) return;
  pins.unshift({ content, tag, time: new Date().toISOString(), id: Date.now().toString() });
  savePins(pins);
}

function removePin(pinId) {
  const pins = getPins().filter((p) => p.id !== pinId);
  savePins(pins);
}

function clearAllPins() {
  if (!currentBotId) return;
  localStorage.removeItem(`pins_${currentBotId}`);
}

let activePinPicker = null;

function showPinTagPicker(btnEl, content) {
  closePinTagPicker();
  const actions = btnEl.closest(".msg-actions");
  if (!actions) return;
  actions.style.position = "relative";

  const picker = document.createElement("div");
  picker.className = "pin-tag-picker";
  PIN_TAGS.forEach((t) => {
    const tag = document.createElement("span");
    tag.className = "pin-tag";
    tag.style.borderColor = t.color;
    tag.style.color = t.color;
    tag.style.background = t.color + "15";
    tag.innerHTML = `${t.icon} ${esc(t.id)}`;
    tag.onclick = (e) => {
      e.stopPropagation();
      addPin(content, t.id);
      closePinTagPicker();
      btnEl.innerHTML = iconSvg("pin-off", 14);
      btnEl.classList.add("copied");
      if (typeof lucide !== "undefined") lucide.createIcons({ nodes: [btnEl] });
      setTimeout(() => {
        btnEl.innerHTML = iconSvg("pin", 14);
        btnEl.classList.remove("copied");
        if (typeof lucide !== "undefined") lucide.createIcons({ nodes: [btnEl] });
      }, 1500);
    };
    picker.appendChild(tag);
  });

  actions.appendChild(picker);
  activePinPicker = picker;

  setTimeout(() => {
    document.addEventListener("click", closePinTagPickerOutside, { once: true });
  }, 0);
}

function closePinTagPicker() {
  if (activePinPicker) { activePinPicker.remove(); activePinPicker = null; }
}

function closePinTagPickerOutside(e) {
  if (activePinPicker && !activePinPicker.contains(e.target)) {
    closePinTagPicker();
  }
}

let pinFilterTag = null;

function openPinsModal() {
  if (!currentBotId) return;
  pinFilterTag = null;
  $modalPins.classList.remove("hidden");
  renderPinsModal();
}

function closePinsModal() {
  $modalPins.classList.add("hidden");
}

function renderPinsModal() {
  const pins = getPins();
  renderPinFilterTags(pins);

  const filtered = pinFilterTag ? pins.filter((p) => p.tag === pinFilterTag) : pins;

  if (filtered.length === 0) {
    $pinsList.innerHTML = '<div class="pins-empty">ยังไม่มีข้อความที่ปักหมุด</div>';
    return;
  }

  $pinsList.innerHTML = "";
  filtered.forEach((p) => {
    const tagInfo = PIN_TAGS.find((t) => t.id === p.tag) || PIN_TAGS[0];
    const el = document.createElement("div");
    el.className = "pin-item";
    el.innerHTML = `
      <div class="pin-item-content">${esc(p.content)}</div>
      <div class="pin-item-meta">
        <span class="pin-tag" style="border-color:${tagInfo.color};color:${tagInfo.color};background:${tagInfo.color}15">${tagInfo.icon} ${esc(p.tag)}</span>
        <span class="pin-item-time">${formatMsgTime(p.time)}</span>
        <button class="pin-item-delete" title="ลบ">✕</button>
      </div>
    `;
    el.querySelector(".pin-item-delete").onclick = () => {
      removePin(p.id);
      renderPinsModal();
    };
    $pinsList.appendChild(el);
  });
}

function renderPinFilterTags(pins) {
  $pinFilterTags.innerHTML = "";
  const tagCounts = {};
  pins.forEach((p) => { tagCounts[p.tag] = (tagCounts[p.tag] || 0) + 1; });

  const allBtn = document.createElement("button");
  allBtn.className = `pin-filter-btn${!pinFilterTag ? " active" : ""}`;
  allBtn.textContent = `ทั้งหมด (${pins.length})`;
  allBtn.onclick = () => { pinFilterTag = null; renderPinsModal(); };
  $pinFilterTags.appendChild(allBtn);

  PIN_TAGS.forEach((t) => {
    if (!tagCounts[t.id]) return;
    const btn = document.createElement("button");
    btn.className = `pin-filter-btn${pinFilterTag === t.id ? " active" : ""}`;
    btn.textContent = `${t.icon} ${t.id} (${tagCounts[t.id]})`;
    btn.onclick = () => { pinFilterTag = t.id; renderPinsModal(); };
    $pinFilterTags.appendChild(btn);
  });
}

// ─── Typing Sound Effect ─────────────────────

let typingSoundCtx = null;

function initTypingSoundCtx() {
  if (!typingSoundCtx) {
    typingSoundCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
  return typingSoundCtx;
}

function playTypingClick() {
  if (!typingSoundEnabled) return;
  try {
    const ctx = initTypingSoundCtx();
    const buf = ctx.createBuffer(1, ctx.sampleRate * 0.02, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.004));
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const gain = ctx.createGain();
    gain.gain.value = 0.04;
    const filter = ctx.createBiquadFilter();
    filter.type = "highpass";
    filter.frequency.value = 2000;
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start();
  } catch {}
}

let typingSoundInterval = null;

function startTypingSound() {
  stopTypingSound();
  if (!typingSoundEnabled) return;
  playTypingClick();
  typingSoundInterval = setInterval(playTypingClick, 60 + Math.random() * 40);
}

function stopTypingSound() {
  if (typingSoundInterval) { clearInterval(typingSoundInterval); typingSoundInterval = null; }
}

function applyTypingSoundUI() {
  const $track = document.getElementById("typing-sound-track");
  const $label = document.getElementById("typing-sound-label");
  if ($track) {
    $track.classList.toggle("sound-on", typingSoundEnabled);
  }
  if ($label) {
    $label.textContent = typingSoundEnabled ? "เสียงพิมพ์" : "ปิดเสียงพิมพ์";
  }
}

function toggleTypingSound() {
  typingSoundEnabled = !typingSoundEnabled;
  localStorage.setItem("typingSoundEnabled", typingSoundEnabled);
  applyTypingSoundUI();
}

applyTypingSoundUI();

// ─── Mobile Viewport Fix ─────────────────────

if (window.visualViewport) {
  window.visualViewport.addEventListener("resize", () => {
    document.documentElement.style.setProperty(
      "--vh",
      `${window.visualViewport.height * 0.01}px`
    );
  });
}

// ─── PWA: Service Worker + Install Prompt ────

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("/sw.js").catch(() => {});
}

let deferredInstallPrompt = null;

window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  deferredInstallPrompt = e;
  const dismissed = localStorage.getItem("pwa_dismissed");
  if (dismissed === new Date().toDateString()) return;
  const banner = document.getElementById("pwa-install-banner");
  if (banner) banner.classList.remove("hidden");
});

document.getElementById("btn-pwa-install")?.addEventListener("click", async () => {
  if (!deferredInstallPrompt) return;
  deferredInstallPrompt.prompt();
  await deferredInstallPrompt.userChoice;
  deferredInstallPrompt = null;
  const banner = document.getElementById("pwa-install-banner");
  if (banner) banner.classList.add("hidden");
});

document.getElementById("btn-pwa-dismiss")?.addEventListener("click", () => {
  localStorage.setItem("pwa_dismissed", new Date().toDateString());
  const banner = document.getElementById("pwa-install-banner");
  if (banner) banner.classList.add("hidden");
});

window.addEventListener("appinstalled", () => {
  deferredInstallPrompt = null;
  const banner = document.getElementById("pwa-install-banner");
  if (banner) banner.classList.add("hidden");
});

// ─── Init ────────────────────────────────────

let splashHidden = false;
function hideSplash() {
  if (splashHidden) return;
  splashHidden = true;
  const splash = document.getElementById("splash-screen");
  if (!splash) return;
  splash.classList.add("splash-hide");
  setTimeout(() => splash.remove(), 600);
}

setTimeout(hideSplash, 4000);

async function init() {
  applyWallpaper(currentWallpaper);
  try {
    await loadBots();
  } catch (e) {
    console.error("Failed to load bots:", e);
  } finally {
    hideSplash();
  }
}

init();

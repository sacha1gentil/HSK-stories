(function () {
  "use strict";

  const STORAGE_KEY = "hsk2-stories-app-v1";
  const PUNCT_RE = /^[，。？！、：；“”‘’《》（）…—]+$/;
  const SENTENCE_END_RE = /^[。？！]$/;

  // Icônes SVG intégrées pour la page de garde (avec prise en charge des emojis en repli)
  const STORY_ICONS = {
    market: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>',
    train: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="3" width="16" height="15" rx="3"/><path d="M4 11h16"/><path d="M12 3v8"/><circle cx="8.5" cy="14.5" r="1"/><circle cx="15.5" cy="14.5" r="1"/><path d="M8 18l-2 3"/><path d="M16 18l2 3"/></svg>',
    rain: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M20 16.58A5 5 0 0 0 18 7h-1.26A8 8 0 1 0 4 15.25"/><line x1="8" y1="16" x2="7" y2="20"/><line x1="12" y1="18" x2="11" y2="22"/><line x1="16" y1="16" x2="15" y2="20"/></svg>',
    house: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9.5"/><path d="M9 21v-6h6v6"/></svg>',
    gift: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13"/><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/><path d="M7.5 8a2.5 2.5 0 0 1 0-5C10 3 12 8 12 8s2-5 4.5-5a2.5 2.5 0 0 1 0 5"/></svg>',
    book: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/><line x1="8" y1="7" x2="16" y2="7"/><line x1="8" y1="11" x2="14" y2="11"/></svg>',
    park: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22v-7"/><path d="M12 3c-3.5 0-6 2.8-6 6 0 2.7 2 5 6 5s6-2.3 6-5c0-3.2-2.5-6-6-6z"/><path d="M4 22h16"/></svg>',
    "phone-off": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="7" y="2" width="10" height="20" rx="2"/><line x1="2" y1="2" x2="22" y2="22"/><line x1="12" y1="18" x2="12.01" y2="18"/></svg>',
    coffee: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M17 8h1a4 4 0 1 1 0 8h-1"/><path d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z"/><line x1="6" y1="2" x2="6" y2="4"/><line x1="10" y1="2" x2="10" y2="4"/><line x1="14" y1="2" x2="14" y2="4"/></svg>',
    mountain: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="m8 3 4 8 5-5 5 15H2L8 3z"/><path d="m11 11 2.5 3 2.5-2"/></svg>',
    food: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11h18a8 8 0 0 1-8 8h-2a8 8 0 0 1-8-8Z"/><path d="M7 19l-1 3"/><path d="M17 19l1 3"/><path d="M8 3v4"/><path d="M12 2v5"/><path d="M16 3v4"/></svg>',
    music: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>',
    plane: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z"/></svg>',
    school: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/></svg>',
    family: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="7" r="3"/><circle cx="17" cy="9" r="2.5"/><path d="M3 20v-1a5 5 0 0 1 10 0v1"/><path d="M14 20v-1a4 4 0 0 1 7 0v1"/></svg>',
    sport: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M3.6 9h16.8"/><path d="M3.6 15h16.8"/><path d="M12 3a14 14 0 0 0 0 18"/><path d="M12 3a14 14 0 0 1 0 18"/></svg>',
    city: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="8" width="7" height="13"/><rect x="10" y="3" width="11" height="18"/><line x1="14" y1="7" x2="17" y2="7"/><line x1="14" y1="11" x2="17" y2="11"/><line x1="14" y1="15" x2="17" y2="15"/></svg>',
    clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15 14"/></svg>',
    heart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>',
    sun: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg>',
    bike: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="5.5" cy="17.5" r="3.5"/><circle cx="18.5" cy="17.5" r="3.5"/><path d="M15 6a1 1 0 1 0 0-2 1 1 0 0 0 0 2zm-3 11.5V14l-3-3 4-3 2 3h2"/></svg>',
    star: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>'
  };

  let state = loadState();
  let coverFilter = "all";
  let searchQuery = "";
  let vocabFilter = "all";
  let activeStoryId = null;
  let selectedWordIdx = null;
  let showTranslation = false;
  let toastTimer = null;

  // État audio synchronisé (MP3 + Web Speech fallback)
  let ttsSentences = [];
  let ttsPlaying = false;
  let ttsQueueIdx = 0;
  let activeTimings = [];
  let tokenToSentenceMap = new Map();
  let currentHighlightedSent = null;
  let currentHighlightedTok = null;
  let audioSyncRaf = null;
  let isScrubbing = false;
  let wordAudioStopTimer = null;

  const storyAudio = new Audio();
  storyAudio.preload = "auto";
  const wordAudio = new Audio();
  wordAudio.preload = "auto";

  // Références DOM
  const brandHomeBtn = document.getElementById("brandHomeBtn");
  const vocabBtn = document.getElementById("vocabBtn");
  const savedWordsBadge = document.getElementById("savedWordsBadge");
  const importBtn = document.getElementById("importBtn");
  const importInput = document.getElementById("importInput");
  const themeBtn = document.getElementById("themeBtn");
  const themeIconSun = document.getElementById("themeIconSun");
  const themeIconMoon = document.getElementById("themeIconMoon");

  const coverView = document.getElementById("coverView");
  const coverSubtitle = document.getElementById("coverSubtitle");
  const coverProgressText = document.getElementById("coverProgressText");
  const coverProgressBar = document.getElementById("coverProgressBar");
  const coverProgressFill = document.getElementById("coverProgressFill");
  const filterTabBtns = Array.from(document.querySelectorAll(".filter-tab"));
  const countAll = document.getElementById("countAll");
  const countUnread = document.getElementById("countUnread");
  const countRead = document.getElementById("countRead");
  const countFavorites = document.getElementById("countFavorites");
  const searchInput = document.getElementById("searchInput");
  const searchClearBtn = document.getElementById("searchClearBtn");
  const storiesGrid = document.getElementById("storiesGrid");
  const coverEmptyState = document.getElementById("coverEmptyState");
  const resetFilterBtn = document.getElementById("resetFilterBtn");

  const readerView = document.getElementById("readerView");
  const backToCoverBtn = document.getElementById("backToCoverBtn");
  const prevStoryBtn = document.getElementById("prevStoryBtn");
  const nextStoryBtn = document.getElementById("nextStoryBtn");
  const readerIndex = document.getElementById("readerIndex");
  const markReadBtn = document.getElementById("markReadBtn");
  const markReadIcon = document.getElementById("markReadIcon");
  const markReadLabel = document.getElementById("markReadLabel");
  const readerFavBtn = document.getElementById("readerFavBtn");
  const readerIconBadge = document.getElementById("readerIconBadge");
  const readerTitleZh = document.getElementById("readerTitleZh");
  const readerTitlePinyin = document.getElementById("readerTitlePinyin");
  const readerTitleFr = document.getElementById("readerTitleFr");

  const pinyinBtns = Array.from(document.querySelectorAll("[data-pinyin]"));
  const hskColorsBtn = document.getElementById("hskColorsBtn");
  const toggleTranslationBtn = document.getElementById("toggleTranslationBtn");
  const fontDownBtn = document.getElementById("fontDownBtn");
  const fontUpBtn = document.getElementById("fontUpBtn");
  const fontSizeLabel = document.getElementById("fontSizeLabel");
  const ttsPlayBtn = document.getElementById("ttsPlayBtn");
  const ttsPlayIcon = document.getElementById("ttsPlayIcon");
  const ttsPlayLabel = document.getElementById("ttsPlayLabel");
  const ttsStopBtn = document.getElementById("ttsStopBtn");
  const ttsRateSelect = document.getElementById("ttsRateSelect");
  const audioPlayerBar = document.getElementById("audioPlayerBar");
  const audioBackBtn = document.getElementById("audioBackBtn");
  const audioFwdBtn = document.getElementById("audioFwdBtn");
  const audioScrub = document.getElementById("audioScrub");
  const audioCurrentTime = document.getElementById("audioCurrentTime");
  const audioDuration = document.getElementById("audioDuration");
  const autoScrollBtn = document.getElementById("autoScrollBtn");

  const storyContent = document.getElementById("storyContent");
  const translationPanel = document.getElementById("translationPanel");
  const hideTranslationBtn = document.getElementById("hideTranslationBtn");
  const translationContent = document.getElementById("translationContent");
  const distBar1 = document.getElementById("distBar1");
  const distBar2 = document.getElementById("distBar2");
  const distBar3 = document.getElementById("distBar3");
  const distLegend = document.getElementById("distLegend");
  const storyStatsSummary = document.getElementById("storyStatsSummary");
  const hsk3List = document.getElementById("hsk3List");

  const wordInspector = document.getElementById("wordInspector");
  const inspWord = document.getElementById("inspWord");
  const inspPinyin = document.getElementById("inspPinyin");
  const inspHsk = document.getElementById("inspHsk");
  const inspMeaning = document.getElementById("inspMeaning");
  const inspPrevBtn = document.getElementById("inspPrevBtn");
  const inspNextBtn = document.getElementById("inspNextBtn");
  const inspSpeakBtn = document.getElementById("inspSpeakBtn");
  const inspPlayFromBtn = document.getElementById("inspPlayFromBtn");
  const inspSaveBtn = document.getElementById("inspSaveBtn");
  const inspCloseBtn = document.getElementById("inspCloseBtn");

  const vocabModal = document.getElementById("vocabModal");
  const closeVocabBtn = document.getElementById("closeVocabBtn");
  const vocabFilterBtns = Array.from(document.querySelectorAll("[data-vocab-filter]"));
  const vocabList = document.getElementById("vocabList");
  const vocabEmpty = document.getElementById("vocabEmpty");
  const exportVocabBtn = document.getElementById("exportVocabBtn");
  const clearVocabBtn = document.getElementById("clearVocabBtn");
  const toastEl = document.getElementById("toast");

  function loadState() {
    const fallback = {
      readIds: [],
      favoriteIds: [],
      savedWords: [],
      importedStories: [],
      pinyinMode: "all",
      showHskColors: true,
      fontSize: 100,
      theme: "dark",
      themeUserSet: false,
      ttsRate: 1,
      autoScroll: true
    };
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      const userSetTheme = Boolean(parsed && parsed.themeUserSet);
      return {
        readIds: Array.isArray(parsed.readIds) ? parsed.readIds : [],
        favoriteIds: Array.isArray(parsed.favoriteIds) ? parsed.favoriteIds : [],
        savedWords: Array.isArray(parsed.savedWords) ? parsed.savedWords : [],
        importedStories: Array.isArray(parsed.importedStories) ? parsed.importedStories : [],
        pinyinMode: ["all", "hsk3", "none"].includes(parsed.pinyinMode) ? parsed.pinyinMode : "all",
        showHskColors: typeof parsed.showHskColors === "boolean" ? parsed.showHskColors : true,
        fontSize: Number.isFinite(parsed.fontSize) ? Math.min(150, Math.max(80, parsed.fontSize)) : 100,
        theme: userSetTheme && parsed.theme === "light" ? "light" : "dark",
        themeUserSet: userSetTheme,
        ttsRate: [0.7, 0.85, 1, 1.15].includes(Number(parsed.ttsRate)) ? Number(parsed.ttsRate) : 1,
        autoScroll: typeof parsed.autoScroll === "boolean" ? parsed.autoScroll : true
      };
    } catch (e) {
      return fallback;
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      // Ignorer si localStorage est plein ou indisponible
    }
  }

  function getAllStories() {
    const bundled = (window.HSK_STORIES_BUNDLE && Array.isArray(window.HSK_STORIES_BUNDLE.stories))
      ? window.HSK_STORIES_BUNDLE.stories.map(function (s) {
          return Object.assign({}, s, { _imported: false });
        })
      : [];
    const imported = state.importedStories.map(function (s) {
      return Object.assign({}, s, { _imported: true });
    });
    return bundled.concat(imported).sort(function (a, b) {
      return Number(a.id) - Number(b.id);
    });
  }

  function getStoryById(id) {
    return getAllStories().find(function (s) {
      return Number(s.id) === Number(id);
    }) || null;
  }

  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.remove("hidden");
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toastEl.classList.add("hidden");
    }, 2800);
  }

  function applyTheme() {
    const dark = state.theme === "dark";
    document.body.classList.toggle("theme-dark", dark);
    themeIconSun.classList.toggle("hidden", !dark);
    themeIconMoon.classList.toggle("hidden", dark);
  }

  function hexToRgba(hex, alpha) {
    const clean = String(hex || "#2563eb").replace("#", "");
    if (!/^[0-9a-fA-F]{6}$/.test(clean)) {
      return "rgba(37, 99, 235, " + alpha + ")";
    }
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    return "rgba(" + r + ", " + g + ", " + b + ", " + alpha + ")";
  }

  function renderIconHtml(iconKey) {
    const key = String(iconKey || "book").trim();
    if (STORY_ICONS[key]) {
      return STORY_ICONS[key];
    }
    // Si l'utilisateur met un emoji directement dans "icon" (ex: "🚲"), on l'affiche tel quel
    if (key.length <= 4 && !/^[a-z0-9-]+$/i.test(key)) {
      return '<span class="story-icon-emoji">' + escapeHtml(key) + "</span>";
    }
    return STORY_ICONS.book;
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function formatDuration(mins) {
    return String(mins).replace(".", ",") + " min";
  }

  function updateTopBadges() {
    savedWordsBadge.textContent = String(state.savedWords.length);
  }

  // ---------------- PAGE DE GARDE ----------------

  function renderCover() {
    const stories = getAllStories();
    const total = stories.length;
    const readCount = stories.filter(function (s) {
      return state.readIds.includes(s.id);
    }).length;
    const favCount = stories.filter(function (s) {
      return state.favoriteIds.includes(s.id);
    }).length;
    const unreadCount = total - readCount;

    coverSubtitle.textContent = total + " histoire" + (total > 1 ? "s" : "") +
      " · Vocabulaire HSK 1–2 avec 5 % de mots HSK 3 · ~3–4 min de lecture orale";
    coverProgressText.textContent = readCount + " / " + total + " lues";
    coverProgressBar.setAttribute("aria-valuemax", String(Math.max(total, 1)));
    coverProgressBar.setAttribute("aria-valuenow", String(readCount));
    const pct = total > 0 ? Math.round((readCount / total) * 100) : 0;
    coverProgressFill.style.width = pct + "%";

    countAll.textContent = String(total);
    countUnread.textContent = String(unreadCount);
    countRead.textContent = String(readCount);
    countFavorites.textContent = String(favCount);

    const q = searchQuery.trim().toLowerCase();
    const filtered = stories.filter(function (s) {
      const isRead = state.readIds.includes(s.id);
      const isFav = state.favoriteIds.includes(s.id);
      if (coverFilter === "unread" && isRead) return false;
      if (coverFilter === "read" && !isRead) return false;
      if (coverFilter === "favorites" && !isFav) return false;
      if (q) {
        const hay = [
          s.title && s.title.zh,
          s.title && s.title.pinyin,
          s.title && s.title.fr,
          s.stats && Array.isArray(s.stats.hsk3_words_used) ? s.stats.hsk3_words_used.join(" ") : ""
        ].join(" ").toLowerCase();
        if (hay.indexOf(q) === -1) return false;
      }
      return true;
    });

    storiesGrid.innerHTML = "";
    coverEmptyState.classList.toggle("hidden", filtered.length > 0);

    for (const story of filtered) {
      const isRead = state.readIds.includes(story.id);
      const isFav = state.favoriteIds.includes(story.id);
      const accent = story.accent || "#2563eb";
      const card = document.createElement("article");
      card.className = "story-card";
      card.style.setProperty("--card-accent", accent);
      card.style.setProperty("--card-accent-bg", hexToRgba(accent, 0.16));
      card.style.setProperty("--card-accent-border", hexToRgba(accent, 0.34));
      card.style.setProperty("--card-accent-glow", hexToRgba(accent, 0.22));

      const stats = story.stats || {};
      const numStr = "#" + String(story.id).padStart(2, "0");

      const topRow = document.createElement("div");
      topRow.className = "story-card-top";

      const numSpan = document.createElement("span");
      numSpan.className = "story-num";
      numSpan.textContent = numStr;
      topRow.appendChild(numSpan);

      const topBadges = document.createElement("div");
      topBadges.className = "story-top-badges";

      if (story._imported) {
        const impBadge = document.createElement("span");
        impBadge.className = "badge-imported";
        impBadge.textContent = "Importée";
        topBadges.appendChild(impBadge);

        const delBtn = document.createElement("button");
        delBtn.type = "button";
        delBtn.className = "card-del-btn";
        delBtn.title = "Supprimer cette histoire importée";
        delBtn.setAttribute("aria-label", "Supprimer cette histoire importée");
        delBtn.textContent = "✕";
        delBtn.addEventListener("click", function (ev) {
          ev.stopPropagation();
          deleteImportedStory(story.id);
        });
        topBadges.appendChild(delBtn);
      }

      if (isRead) {
        const readBadge = document.createElement("span");
        readBadge.className = "badge-read";
        readBadge.textContent = "Lu ✓";
        topBadges.appendChild(readBadge);
      }

      const starBtn = document.createElement("button");
      starBtn.type = "button";
      starBtn.className = "card-star-btn" + (isFav ? " is-fav" : "");
      starBtn.title = isFav ? "Retirer des favoris" : "Ajouter aux favoris";
      starBtn.setAttribute("aria-label", starBtn.title);
      starBtn.textContent = "★";
      starBtn.addEventListener("click", function (ev) {
        ev.stopPropagation();
        toggleFavorite(story.id);
      });
      topBadges.appendChild(starBtn);
      topRow.appendChild(topBadges);
      card.appendChild(topRow);

      const trigger = document.createElement("button");
      trigger.type = "button";
      trigger.className = "story-card-trigger";
      trigger.innerHTML =
        '<div class="story-icon-circle">' + renderIconHtml(story.icon) + "</div>" +
        '<div class="story-card-titles">' +
          '<div class="story-card-zh">' + escapeHtml(story.title.zh) + "</div>" +
          '<div class="story-card-fr">' + escapeHtml(story.title.fr) + "</div>" +
        "</div>";
      trigger.addEventListener("click", function () {
        openStory(story.id);
      });
      card.appendChild(trigger);

      const metaRow = document.createElement("div");
      metaRow.className = "story-card-meta";
      metaRow.innerHTML =
        '<span class="meta-pill">' + escapeHtml(String(stats.total_characters || 0)) + " caractères</span>";
      card.appendChild(metaRow);

      storiesGrid.appendChild(card);
    }
  }

  function toggleFavorite(storyId) {
    const idx = state.favoriteIds.indexOf(storyId);
    if (idx >= 0) {
      state.favoriteIds.splice(idx, 1);
    } else {
      state.favoriteIds.push(storyId);
    }
    saveState();
    renderCover();
    if (activeStoryId === storyId) {
      updateReaderHeaderState(getStoryById(storyId));
    }
  }

  function toggleRead(storyId) {
    const idx = state.readIds.indexOf(storyId);
    if (idx >= 0) {
      state.readIds.splice(idx, 1);
    } else {
      state.readIds.push(storyId);
    }
    saveState();
    renderCover();
    if (activeStoryId === storyId) {
      updateReaderHeaderState(getStoryById(storyId));
    }
  }

  function deleteImportedStory(storyId) {
    state.importedStories = state.importedStories.filter(function (s) {
      return Number(s.id) !== Number(storyId);
    });
    state.readIds = state.readIds.filter(function (id) { return Number(id) !== Number(storyId); });
    state.favoriteIds = state.favoriteIds.filter(function (id) { return Number(id) !== Number(storyId); });
    saveState();
    renderCover();
    showToast("Histoire importée supprimée.");
  }

  // ---------------- LECTEUR D'HISTOIRE ----------------

  function showCoverView() {
    stopTts();
    closeInspector();
    activeStoryId = null;
    readerView.classList.add("hidden");
    coverView.classList.remove("hidden");
    renderCover();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function openStory(storyId) {
    const story = getStoryById(storyId);
    if (!story) return;

    stopTts();
    closeInspector();
    activeStoryId = story.id;
    showTranslation = false;
    translationPanel.classList.add("hidden");
    toggleTranslationBtn.classList.remove("active");
    toggleTranslationBtn.setAttribute("aria-pressed", "false");

    coverView.classList.add("hidden");
    readerView.classList.remove("hidden");

    const stories = getAllStories();
    const pos = stories.findIndex(function (s) { return Number(s.id) === Number(story.id); });
    readerIndex.textContent = "#" + String(story.id).padStart(2, "0") + " (" + (pos + 1) + "/" + stories.length + ")";
    prevStoryBtn.disabled = pos <= 0;
    nextStoryBtn.disabled = pos >= stories.length - 1;

    const accent = story.accent || "#2563eb";
    readerIconBadge.style.color = accent;
    readerIconBadge.style.backgroundColor = hexToRgba(accent, 0.13);
    readerIconBadge.style.border = "1px solid " + hexToRgba(accent, 0.28);
    readerIconBadge.innerHTML = renderIconHtml(story.icon);

    readerTitleZh.textContent = story.title.zh;
    readerTitlePinyin.textContent = story.title.pinyin;
    readerTitleFr.textContent = story.title.fr;

    updateReaderHeaderState(story);
    applyReaderToolbarState();
    renderStoryTokens(story);
    configureStoryAudio(story);
    renderTranslation(story);
    renderStoryFooter(story);
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  function updateReaderHeaderState(story) {
    if (!story) return;
    const isRead = state.readIds.includes(story.id);
    const isFav = state.favoriteIds.includes(story.id);

    markReadBtn.classList.toggle("is-read", isRead);
    markReadIcon.textContent = isRead ? "✓" : "○";
    markReadLabel.textContent = isRead ? "Lue" : "Marquer comme lue";

    readerFavBtn.classList.toggle("is-fav", isFav);
  }

  function applyReaderToolbarState() {
    pinyinBtns.forEach(function (btn) {
      btn.classList.toggle("active", btn.dataset.pinyin === state.pinyinMode);
    });
    hskColorsBtn.classList.toggle("active", state.showHskColors);
    hskColorsBtn.setAttribute("aria-pressed", String(state.showHskColors));

    storyContent.classList.toggle("show-hsk", state.showHskColors);
    storyContent.classList.toggle("pinyin-none", state.pinyinMode === "none");
    document.documentElement.style.setProperty("--story-scale", String(state.fontSize / 100));
    fontSizeLabel.textContent = state.fontSize + "%";
    ttsRateSelect.value = String(state.ttsRate);
    autoScrollBtn.classList.toggle("active", state.autoScroll);
    autoScrollBtn.setAttribute("aria-pressed", String(state.autoScroll));
  }

  function splitIntoSentencesAndParagraphs(words) {
    // Regroupe les tokens en phrases puis en paragraphes lisibles (3-4 phrases par paragraphe)
    const sentences = [];
    let current = [];
    let openQuote = false;

    for (let i = 0; i < words.length; i++) {
      const tok = words[i];
      current.push({ tok: tok, idx: i });

      if (tok.word === "“") openQuote = true;
      if (tok.word === "”") openQuote = false;

      if (SENTENCE_END_RE.test(tok.word)) {
        // Rattacher un guillemet fermant immédiat à la même phrase
        const next = words[i + 1];
        if (next && next.word === "”") {
          i++;
          current.push({ tok: next, idx: i });
          openQuote = false;
        }
        sentences.push(current);
        current = [];
      }
    }
    if (current.length > 0) {
      sentences.push(current);
    }

    const paragraphs = [];
    let para = [];
    for (let sIdx = 0; sIdx < sentences.length; sIdx++) {
      para.push({ sentIdx: sIdx, items: sentences[sIdx] });
      const text = sentences[sIdx].map(function (x) { return x.tok.word; }).join("");
      const hasUnclosedQuote = (text.split("“").length - 1) > (text.split("”").length - 1);
      if (para.length >= 3 && !hasUnclosedQuote && sIdx < sentences.length - 1) {
        paragraphs.push(para);
        para = [];
      }
    }
    if (para.length > 0) {
      paragraphs.push(para);
    }

    return { sentences: sentences, paragraphs: paragraphs };
  }

  function renderStoryTokens(story) {
    const grouped = splitIntoSentencesAndParagraphs(story.words || []);
    ttsSentences = grouped.sentences.map(function (items) {
      return items.map(function (x) { return x.tok.word; }).join("");
    });
    tokenToSentenceMap = new Map();

    storyContent.innerHTML = "";
    const frag = document.createDocumentFragment();

    for (const para of grouped.paragraphs) {
      const pEl = document.createElement("p");
      pEl.className = "story-paragraph";

      for (const sent of para) {
        const sSpan = document.createElement("span");
        sSpan.className = "sentence";
        sSpan.dataset.sentIdx = String(sent.sentIdx);

        for (const item of sent.items) {
          tokenToSentenceMap.set(item.idx, sent.sentIdx);
          const tok = item.tok;
          if (PUNCT_RE.test(tok.word) || tok.hsk === null) {
            const pSpan = document.createElement("span");
            pSpan.className = "punct";
            pSpan.textContent = tok.word;
            sSpan.appendChild(pSpan);
          } else {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "word-token hsk-" + tok.hsk;
            btn.dataset.idx = String(item.idx);
            if (selectedWordIdx === item.idx) {
              btn.classList.add("selected");
            }

            const showRt =
              state.pinyinMode === "all" ||
              (state.pinyinMode === "hsk3" && tok.hsk === 3);

            if (showRt && tok.pinyin) {
              const ruby = document.createElement("ruby");
              ruby.textContent = tok.word;
              const rt = document.createElement("rt");
              rt.textContent = tok.pinyin;
              ruby.appendChild(rt);
              btn.appendChild(ruby);
            } else {
              btn.textContent = tok.word;
            }

            btn.addEventListener("click", function () {
              selectWord(item.idx);
            });
            sSpan.appendChild(btn);
          }
        }
        pEl.appendChild(sSpan);
      }
      frag.appendChild(pEl);
    }
    storyContent.appendChild(frag);
    currentHighlightedTok = null;
    currentHighlightedSent = null;
    if (hasStoryAudioFile(story) && (ttsPlaying || (storyAudio.currentTime || 0) > 0)) {
      highlightSyncAtTime(storyAudio.currentTime);
    }
  }

  function renderTranslation(story) {
    translationContent.innerHTML = "";
    const parts = String(story.translation_fr || "").split(/\n\s*\n/);
    for (const part of parts) {
      const trimmed = part.trim();
      if (!trimmed) continue;
      const p = document.createElement("p");
      p.textContent = trimmed;
      translationContent.appendChild(p);
    }
  }

  function renderStoryFooter(story) {
    const s = story.stats || {};
    distBar1.style.width = (s.hsk1_pct || 0) + "%";
    distBar2.style.width = (s.hsk2_pct || 0) + "%";
    distBar3.style.width = (s.hsk3_pct || 0) + "%";

    distLegend.innerHTML =
      '<span class="dist-item"><i class="dist-dot" style="background:#64748b"></i>HSK 1 : <strong>' + (s.hsk1_pct || 0) + '%</strong> (' + (s.hsk1_tokens || 0) + ')</span>' +
      '<span class="dist-item"><i class="dist-dot" style="background:#2563eb"></i>HSK 2 : <strong>' + (s.hsk2_pct || 0) + '%</strong> (' + (s.hsk2_tokens || 0) + ')</span>' +
      '<span class="dist-item"><i class="dist-dot" style="background:#f59e0b"></i>HSK 3 : <strong>' + (s.hsk3_pct || 0) + '%</strong> (' + (s.hsk3_tokens || 0) + ')</span>';

    storyStatsSummary.textContent =
      (s.total_characters || 0) + " caractères · " +
      (s.total_word_tokens || 0) + " mots · " +
      (s.unique_words || 0) + " mots uniques · durée orale estimée : " +
      formatDuration(story.estimated_duration_minutes || 3.4);

    // Construire la liste des mots HSK 3 uniques avec pinyin + sens FR depuis story.words
    const hsk3Map = new Map();
    for (const tok of (story.words || [])) {
      if (tok.hsk === 3 && !hsk3Map.has(tok.word)) {
        hsk3Map.set(tok.word, tok);
      }
    }

    hsk3List.innerHTML = "";
    for (const entry of hsk3Map.values()) {
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = "hsk3-chip";
      chip.title = "Cliquer pour écouter « " + entry.word + " »";
      chip.innerHTML =
        "<strong>" + escapeHtml(entry.word) + "</strong>" +
        "<span>" + escapeHtml(entry.pinyin) + " · " + escapeHtml(entry.meaning) + "</span>";
      chip.addEventListener("click", function () {
        speakChineseText(entry.word);
      });
      hsk3List.appendChild(chip);
    }
  }

  // ---------------- INSPECTEUR DE MOT ----------------

  function selectWord(idx) {
    const story = getStoryById(activeStoryId);
    if (!story || !story.words || !story.words[idx]) return;
    const tok = story.words[idx];
    if (PUNCT_RE.test(tok.word) || tok.hsk === null) return;

    selectedWordIdx = idx;
    const allTokenBtns = storyContent.querySelectorAll(".word-token");
    allTokenBtns.forEach(function (el) {
      el.classList.toggle("selected", Number(el.dataset.idx) === idx);
    });

    inspWord.textContent = tok.word;
    inspPinyin.textContent = tok.pinyin;
    inspHsk.textContent = "HSK " + tok.hsk;
    inspHsk.className = "insp-hsk hsk-" + tok.hsk;
    inspMeaning.textContent = tok.meaning;
    updateSaveButtonState(tok.word);

    wordInspector.classList.remove("hidden");
  }

  function stepWord(delta) {
    const story = getStoryById(activeStoryId);
    if (!story || !story.words) return;
    let i = selectedWordIdx === null ? 0 : selectedWordIdx + delta;
    while (i >= 0 && i < story.words.length) {
      const tok = story.words[i];
      if (!PUNCT_RE.test(tok.word) && tok.hsk !== null) {
        selectWord(i);
        const btn = storyContent.querySelector('.word-token[data-idx="' + i + '"]');
        if (btn) btn.scrollIntoView({ block: "nearest", behavior: "smooth" });
        return;
      }
      i += delta;
    }
  }

  function closeInspector() {
    selectedWordIdx = null;
    wordInspector.classList.add("hidden");
    storyContent.querySelectorAll(".word-token.selected").forEach(function (el) {
      el.classList.remove("selected");
    });
  }

  function isWordSaved(word) {
    return state.savedWords.some(function (w) { return w.word === word; });
  }

  function updateSaveButtonState(word) {
    const saved = isWordSaved(word);
    inspSaveBtn.classList.toggle("is-saved", saved);
    inspSaveBtn.textContent = saved ? "✓ Enregistré" : "+ Mes mots";
  }

  function toggleSaveCurrentWord() {
    const story = getStoryById(activeStoryId);
    if (!story || selectedWordIdx === null) return;
    const tok = story.words[selectedWordIdx];
    if (!tok) return;

    const existingIdx = state.savedWords.findIndex(function (w) { return w.word === tok.word; });
    if (existingIdx >= 0) {
      state.savedWords.splice(existingIdx, 1);
      showToast("« " + tok.word + " » retiré de Mes mots.");
    } else {
      state.savedWords.unshift({
        word: tok.word,
        pinyin: tok.pinyin,
        meaning: tok.meaning,
        hsk: tok.hsk
      });
      showToast("« " + tok.word + " » ajouté à Mes mots.");
    }
    saveState();
    updateTopBadges();
    updateSaveButtonState(tok.word);
  }

  // ---------------- AUDIO CHINOIS SYNCHRONISE (+ REPLI WEB SPEECH) ----------------

  function formatMmSs(seconds) {
    const safe = Math.max(0, Math.floor(Number(seconds) || 0));
    const mins = Math.floor(safe / 60);
    const secs = safe % 60;
    return mins + ":" + String(secs).padStart(2, "0");
  }

  function hasStoryAudioFile(story) {
    return Boolean(story && story.audio && story.audio.file);
  }

  function getStoryDurationSec(story) {
    if (Number.isFinite(storyAudio.duration) && storyAudio.duration > 0) {
      return storyAudio.duration;
    }
    if (story && story.audio && Number.isFinite(story.audio.duration_sec)) {
      return story.audio.duration_sec;
    }
    return 0;
  }

  function configureStoryAudio(story) {
    cancelSyncLoop();
    clearSyncHighlights();
    ttsPlaying = false;
    isScrubbing = false;

    if (hasStoryAudioFile(story)) {
      activeTimings = Array.isArray(story.audio.word_timings) ? story.audio.word_timings : [];
      if (storyAudio.dataset.file !== story.audio.file) {
        storyAudio.dataset.file = story.audio.file;
        storyAudio.src = story.audio.file;
      }
      storyAudio.pause();
      storyAudio.currentTime = 0;
      storyAudio.playbackRate = state.ttsRate;

      const dur = story.audio.duration_sec || 0;
      audioCurrentTime.textContent = "0:00";
      audioDuration.textContent = dur > 0 ? formatMmSs(dur) : "0:00";
      audioScrub.disabled = false;
      audioScrub.min = "0";
      audioScrub.max = String(dur > 0 ? dur : 100);
      audioScrub.value = "0";
      audioBackBtn.disabled = false;
      audioFwdBtn.disabled = false;
      audioPlayerBar.classList.remove("no-mp3");
    } else {
      activeTimings = [];
      storyAudio.pause();
      storyAudio.removeAttribute("src");
      delete storyAudio.dataset.file;
      audioCurrentTime.textContent = "0:00";
      audioDuration.textContent = "--:--";
      audioScrub.disabled = true;
      audioScrub.value = "0";
      audioBackBtn.disabled = true;
      audioFwdBtn.disabled = true;
      audioPlayerBar.classList.add("no-mp3");
    }
    updateTtsButtons();
  }

  function findTimingForTime(timeSec) {
    if (!activeTimings || activeTimings.length === 0) return null;
    let lo = 0;
    let hi = activeTimings.length - 1;
    let candidate = -1;

    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      const entry = activeTimings[mid];
      if (entry[1] - 0.03 <= timeSec) {
        candidate = mid;
        lo = mid + 1;
      } else {
        hi = mid - 1;
      }
    }
    if (candidate >= 0) {
      const entry = activeTimings[candidate];
      if (timeSec <= entry[2] + 0.06) {
        return entry[0];
      }
    }
    return null;
  }

  function findTimingForToken(tokIdx) {
    if (!activeTimings || activeTimings.length === 0) return null;
    for (let i = 0; i < activeTimings.length; i++) {
      if (activeTimings[i][0] >= tokIdx) {
        return activeTimings[i];
      }
    }
    return null;
  }

  function clearSyncHighlights() {
    currentHighlightedTok = null;
    currentHighlightedSent = null;
    storyContent.querySelectorAll(".word-token.tts-word-active").forEach(function (el) {
      el.classList.remove("tts-word-active");
    });
    storyContent.querySelectorAll(".sentence.tts-active").forEach(function (el) {
      el.classList.remove("tts-active");
    });
  }

  function highlightSyncAtTime(timeSec) {
    const tokIdx = findTimingForTime(timeSec);
    if (tokIdx !== currentHighlightedTok) {
      if (currentHighlightedTok !== null) {
        const prevWordEl = storyContent.querySelector('.word-token[data-idx="' + currentHighlightedTok + '"]');
        if (prevWordEl) prevWordEl.classList.remove("tts-word-active");
      }
      currentHighlightedTok = tokIdx;

      if (tokIdx !== null) {
        const activeWordEl = storyContent.querySelector('.word-token[data-idx="' + tokIdx + '"]');
        if (activeWordEl) {
          activeWordEl.classList.add("tts-word-active");
          if (state.autoScroll && ttsPlaying) {
            const rect = activeWordEl.getBoundingClientRect();
            const topBound = 155;
            const bottomBound = window.innerHeight - 135;
            if (rect.top < topBound || rect.bottom > bottomBound) {
              activeWordEl.scrollIntoView({ block: "center", behavior: "smooth" });
            }
          }
        }
        const sentIdx = tokenToSentenceMap.has(tokIdx) ? tokenToSentenceMap.get(tokIdx) : null;
        if (sentIdx !== currentHighlightedSent) {
          highlightTtsSentence(sentIdx);
        }
      }
    }
  }

  function updateAudioUiProgress() {
    const story = getStoryById(activeStoryId);
    const dur = getStoryDurationSec(story);
    const cur = storyAudio.currentTime || 0;
    audioCurrentTime.textContent = formatMmSs(cur);
    if (dur > 0) {
      audioDuration.textContent = formatMmSs(dur);
      if (!isScrubbing) {
        audioScrub.max = String(dur);
        audioScrub.value = String(Math.min(cur, dur));
      }
    }
  }

  function syncLoopStep() {
    if (!ttsPlaying) {
      audioSyncRaf = null;
      return;
    }
    highlightSyncAtTime(storyAudio.currentTime);
    updateAudioUiProgress();
    audioSyncRaf = window.requestAnimationFrame(syncLoopStep);
  }

  function startSyncLoop() {
    cancelSyncLoop();
    audioSyncRaf = window.requestAnimationFrame(syncLoopStep);
  }

  function cancelSyncLoop() {
    if (audioSyncRaf !== null) {
      window.cancelAnimationFrame(audioSyncRaf);
      audioSyncRaf = null;
    }
  }

  function pickChineseVoice() {
    if (!("speechSynthesis" in window)) return null;
    const voices = window.speechSynthesis.getVoices() || [];
    return (
      voices.find(function (v) { return /^zh[-_]CN/i.test(v.lang); }) ||
      voices.find(function (v) { return /^zh/i.test(v.lang); }) ||
      null
    );
  }

  function findWordAudioSlice(word, preferredStoryId, preferredTokIdx) {
    if (preferredStoryId !== null && preferredTokIdx !== null) {
      const prefStory = getStoryById(preferredStoryId);
      if (hasStoryAudioFile(prefStory) && Array.isArray(prefStory.audio.word_timings)) {
        const entry = prefStory.audio.word_timings.find(function (t) { return t[0] === preferredTokIdx; });
        if (entry) return { file: prefStory.audio.file, start: entry[1], end: entry[2] };
      }
    }

    const candidates = [];
    const active = getStoryById(activeStoryId);
    if (active) candidates.push(active);
    for (const st of getAllStories()) {
      if (!active || Number(st.id) !== Number(active.id)) candidates.push(st);
    }

    for (const st of candidates) {
      if (!hasStoryAudioFile(st) || !Array.isArray(st.words) || !Array.isArray(st.audio.word_timings)) {
        continue;
      }
      const timingMap = new Map();
      for (const t of st.audio.word_timings) {
        timingMap.set(t[0], t);
      }
      for (let i = 0; i < st.words.length; i++) {
        if (st.words[i].word === word && timingMap.has(i)) {
          const entry = timingMap.get(i);
          return { file: st.audio.file, start: entry[1], end: entry[2] };
        }
      }
    }
    return null;
  }

  function stopWordAudio() {
    if (wordAudioStopTimer !== null) {
      clearInterval(wordAudioStopTimer);
      wordAudioStopTimer = null;
    }
    wordAudio.pause();
  }

  function playWordSlice(slice) {
    stopWordAudio();
    if (ttsPlaying) {
      pauseStoryAudio();
    }
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }

    const clipStart = Math.max(0, slice.start - 0.03);
    const clipEnd = slice.end + 0.08;

    const beginPlay = function () {
      wordAudio.onloadedmetadata = null;
      wordAudio.playbackRate = state.ttsRate;
      wordAudio.currentTime = clipStart;
      wordAudio.play().catch(function () {
        showToast("Impossible de lire l'extrait audio.");
      });
      wordAudioStopTimer = setInterval(function () {
        if (wordAudio.paused || wordAudio.ended || wordAudio.currentTime >= clipEnd) {
          stopWordAudio();
        }
      }, 20);
    };

    if (wordAudio.dataset.file !== slice.file) {
      wordAudio.dataset.file = slice.file;
      wordAudio.src = slice.file;
      wordAudio.onloadedmetadata = beginPlay;
      wordAudio.load();
    } else if (wordAudio.readyState >= 1) {
      beginPlay();
    } else {
      wordAudio.onloadedmetadata = beginPlay;
    }
  }

  function speakChineseText(text, preferredTokIdx) {
    const slice = findWordAudioSlice(
      text,
      preferredTokIdx !== undefined ? activeStoryId : null,
      preferredTokIdx !== undefined ? preferredTokIdx : null
    );
    if (slice) {
      playWordSlice(slice);
      return;
    }

    if (!("speechSynthesis" in window)) {
      showToast("La synthèse vocale n'est pas disponible dans ce navigateur.");
      return;
    }
    stopTts();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = "zh-CN";
    utter.rate = state.ttsRate;
    const voice = pickChineseVoice();
    if (voice) utter.voice = voice;
    window.speechSynthesis.speak(utter);
  }

  function pauseStoryAudio() {
    storyAudio.pause();
    ttsPlaying = false;
    cancelSyncLoop();
    updateTtsButtons();
  }

  function startOrToggleStoryTts() {
    const story = getStoryById(activeStoryId);
    if (hasStoryAudioFile(story)) {
      stopWordAudio();
      if (!storyAudio.paused) {
        pauseStoryAudio();
        return;
      }
      if (storyAudio.ended || (storyAudio.duration && storyAudio.currentTime >= storyAudio.duration - 0.05)) {
        storyAudio.currentTime = 0;
      }
      storyAudio.playbackRate = state.ttsRate;
      storyAudio.play().then(function () {
        ttsPlaying = true;
        updateTtsButtons();
        startSyncLoop();
      }).catch(function () {
        ttsPlaying = false;
        updateTtsButtons();
        showToast("Erreur lors du chargement de " + story.audio.file);
      });
      return;
    }

    // Repli Web Speech API pour histoires importées sans MP3
    if (!("speechSynthesis" in window)) {
      showToast("La synthèse vocale n'est pas disponible pour cette histoire importée.");
      return;
    }
    if (ttsPlaying) {
      stopTts();
      return;
    }
    if (ttsSentences.length === 0) return;

    if (!pickChineseVoice()) {
      showToast("Aucune voix chinoise locale détectée ; lecture avec la voix par défaut.");
    }
    ttsPlaying = true;
    ttsQueueIdx = 0;
    updateTtsButtons();
    speakNextSentence();
  }

  function seekStoryAudio(newTimeSec, autoPlay) {
    const story = getStoryById(activeStoryId);
    if (!hasStoryAudioFile(story)) return;
    const dur = getStoryDurationSec(story);
    const clamped = Math.max(0, dur > 0 ? Math.min(dur, newTimeSec) : Math.max(0, newTimeSec));
    storyAudio.currentTime = clamped;
    highlightSyncAtTime(clamped);
    updateAudioUiProgress();
    updateTtsButtons();
    if (autoPlay && storyAudio.paused) {
      startOrToggleStoryTts();
    }
  }

  function playFromToken(tokIdx) {
    const story = getStoryById(activeStoryId);
    if (!story) return;

    if (hasStoryAudioFile(story)) {
      const timing = findTimingForToken(tokIdx);
      if (timing) {
        seekStoryAudio(Math.max(0, timing[1] - 0.04), true);
        return;
      }
    }

    // Repli Web Speech par phrase
    if ("speechSynthesis" in window && tokenToSentenceMap.has(tokIdx)) {
      stopTts();
      ttsPlaying = true;
      ttsQueueIdx = tokenToSentenceMap.get(tokIdx);
      updateTtsButtons();
      speakNextSentence();
    }
  }

  function speakNextSentence() {
    if (!ttsPlaying || ttsQueueIdx >= ttsSentences.length) {
      stopTts();
      return;
    }
    highlightTtsSentence(ttsQueueIdx);

    const utter = new SpeechSynthesisUtterance(ttsSentences[ttsQueueIdx]);
    utter.lang = "zh-CN";
    utter.rate = state.ttsRate;
    const voice = pickChineseVoice();
    if (voice) utter.voice = voice;

    utter.onend = function () {
      if (!ttsPlaying) return;
      ttsQueueIdx++;
      speakNextSentence();
    };
    utter.onerror = function () {
      stopTts();
    };

    window.speechSynthesis.speak(utter);
  }

  function highlightTtsSentence(idx) {
    currentHighlightedSent = idx;
    storyContent.querySelectorAll(".sentence").forEach(function (el) {
      el.classList.toggle("tts-active", Number(el.dataset.sentIdx) === idx);
    });
    if (idx !== null && !hasStoryAudioFile(getStoryById(activeStoryId))) {
      const active = storyContent.querySelector('.sentence[data-sent-idx="' + idx + '"]');
      if (active && state.autoScroll) active.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }
  }

  function stopTts() {
    ttsPlaying = false;
    ttsQueueIdx = 0;
    cancelSyncLoop();
    stopWordAudio();
    storyAudio.pause();
    if (storyAudio.readyState >= 1) {
      storyAudio.currentTime = 0;
    }
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    clearSyncHighlights();
    updateAudioUiProgress();
    updateTtsButtons();
  }

  function updateTtsButtons() {
    const hasProgress = hasStoryAudioFile(getStoryById(activeStoryId)) && (storyAudio.currentTime || 0) > 0.25;
    ttsPlayBtn.classList.toggle("is-playing", ttsPlaying);
    ttsPlayIcon.textContent = ttsPlaying ? "⏸" : "▶";
    ttsPlayLabel.textContent = ttsPlaying ? "Pause" : (hasProgress ? "Reprendre" : "Écouter");
    ttsStopBtn.classList.toggle("hidden", !ttsPlaying && !hasProgress);
  }

  // ---------------- MODALE MES MOTS ----------------

  function openVocabModal() {
    renderVocabList();
    vocabModal.classList.remove("hidden");
  }

  function closeVocabModal() {
    vocabModal.classList.add("hidden");
  }

  function renderVocabList() {
    const filtered = state.savedWords.filter(function (w) {
      if (vocabFilter === "all") return true;
      return String(w.hsk) === String(vocabFilter);
    });

    vocabList.innerHTML = "";
    vocabEmpty.classList.toggle("hidden", filtered.length > 0);

    for (const w of filtered) {
      const row = document.createElement("div");
      row.className = "vocab-row";

      const info = document.createElement("div");
      info.className = "vocab-row-info";
      info.innerHTML =
        '<span class="vocab-row-hanzi">' + escapeHtml(w.word) + "</span>" +
        '<span class="vocab-row-pinyin">' + escapeHtml(w.pinyin) + "</span>" +
        '<span class="insp-hsk hsk-' + w.hsk + '">HSK ' + w.hsk + "</span>" +
        '<span class="vocab-row-meaning">' + escapeHtml(w.meaning) + "</span>";
      row.appendChild(info);

      const actions = document.createElement("div");
      actions.className = "vocab-row-actions";

      const speakBtn = document.createElement("button");
      speakBtn.type = "button";
      speakBtn.className = "btn-secondary-sm";
      speakBtn.textContent = "🔊";
      speakBtn.title = "Écouter";
      speakBtn.addEventListener("click", function () {
        speakChineseText(w.word);
      });

      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "btn-danger-sm";
      delBtn.textContent = "✕";
      delBtn.title = "Supprimer";
      delBtn.addEventListener("click", function () {
        state.savedWords = state.savedWords.filter(function (x) { return x.word !== w.word; });
        saveState();
        updateTopBadges();
        renderVocabList();
        if (selectedWordIdx !== null) {
          const st = getStoryById(activeStoryId);
          if (st && st.words[selectedWordIdx]) {
            updateSaveButtonState(st.words[selectedWordIdx].word);
          }
        }
      });

      actions.appendChild(speakBtn);
      actions.appendChild(delBtn);
      row.appendChild(actions);
      vocabList.appendChild(row);
    }
  }

  function exportSavedWords() {
    if (state.savedWords.length === 0) {
      showToast("Aucun mot à exporter.");
      return;
    }
    const blob = new Blob([JSON.stringify(state.savedWords, null, 2)], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "mes-mots-hsk2.json";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  // ---------------- IMPORT JSON CLIENT ----------------

  function normalizeImportedStory(raw, fallbackId) {
    if (!raw || !raw.title || !Array.isArray(raw.words) || raw.words.length === 0) {
      return null;
    }
    const fullText = raw.full_text_zh || raw.words.map(function (w) { return w.word || ""; }).join("");
    const cjkMatches = fullText.match(/[\u4E00-\u9FFF]/g) || [];
    const totalChars = cjkMatches.length;

    let h1 = 0, h2 = 0, h3 = 0, totalTok = 0;
    const uniqAll = new Set();
    const uniq3 = new Set();
    for (const tok of raw.words) {
      if (!tok.word || PUNCT_RE.test(tok.word) || tok.hsk === null) continue;
      totalTok++;
      uniqAll.add(tok.word);
      if (tok.hsk === 1) h1++;
      else if (tok.hsk === 2) h2++;
      else if (tok.hsk === 3) { h3++; uniq3.add(tok.word); }
    }
    const round1 = function (v) { return Math.round(v * 10) / 10; };
    const stats = raw.stats || {
      total_characters: totalChars,
      total_word_tokens: totalTok,
      hsk1_tokens: h1,
      hsk2_tokens: h2,
      hsk3_tokens: h3,
      hsk1_pct: totalTok ? round1((100 * h1) / totalTok) : 0,
      hsk2_pct: totalTok ? round1((100 * h2) / totalTok) : 0,
      hsk3_pct: totalTok ? round1((100 * h3) / totalTok) : 0,
      unique_words: uniqAll.size,
      unique_hsk3: uniq3.size,
      hsk3_words_used: Array.from(uniq3).sort(),
      out_of_vocab_tokens: 0
    };

    return {
      id: Number.isFinite(Number(raw.id)) ? Number(raw.id) : fallbackId,
      icon: raw.icon || "book",
      accent: raw.accent || "#2563eb",
      title: {
        zh: String(raw.title.zh || ""),
        pinyin: String(raw.title.pinyin || ""),
        fr: String(raw.title.fr || "")
      },
      estimated_duration_minutes: raw.estimated_duration_minutes || round1(totalChars / 135),
      full_text_zh: fullText,
      translation_fr: String(raw.translation_fr || ""),
      stats: stats,
      words: raw.words
    };
  }

  function handleImportFiles(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function () {
      try {
        const parsed = JSON.parse(String(reader.result));
        const list = Array.isArray(parsed.stories) ? parsed.stories : [parsed];
        const existingIds = new Set(getAllStories().map(function (s) { return Number(s.id); }));
        let nextId = Math.max(0, ...Array.from(existingIds)) + 1;
        let added = 0;

        for (const item of list) {
          const norm = normalizeImportedStory(item, nextId);
          if (!norm) continue;
          while (existingIds.has(norm.id)) {
            norm.id = nextId++;
          }
          existingIds.add(norm.id);
          nextId = Math.max(nextId, norm.id + 1);
          state.importedStories.push(norm);
          added++;
        }

        if (added === 0) {
          showToast("Format JSON invalide pour une histoire.");
          return;
        }
        saveState();
        renderCover();
        showToast(added + " histoire" + (added > 1 ? "s importées" : " importée") + " avec succès !");
      } catch (err) {
        showToast("Erreur lors de la lecture du fichier JSON.");
      }
    };
    reader.readAsText(file, "utf-8");
  }

  // ---------------- ÉVÉNEMENTS ----------------

  brandHomeBtn.addEventListener("click", showCoverView);
  backToCoverBtn.addEventListener("click", showCoverView);

  themeBtn.addEventListener("click", function () {
    state.theme = state.theme === "dark" ? "light" : "dark";
    state.themeUserSet = true;
    saveState();
    applyTheme();
  });

  importBtn.addEventListener("click", function () {
    importInput.value = "";
    importInput.click();
  });

  importInput.addEventListener("change", function (e) {
    if (e.target.files && e.target.files[0]) {
      handleImportFiles(e.target.files[0]);
    }
  });

  filterTabBtns.forEach(function (btn) {
    btn.addEventListener("click", function () {
      coverFilter = btn.dataset.filter;
      filterTabBtns.forEach(function (b) {
        const active = b === btn;
        b.classList.toggle("active", active);
        b.setAttribute("aria-selected", String(active));
      });
      renderCover();
    });
  });

  searchInput.addEventListener("input", function () {
    searchQuery = searchInput.value;
    searchClearBtn.classList.toggle("hidden", searchQuery.length === 0);
    renderCover();
  });

  searchClearBtn.addEventListener("click", function () {
    searchInput.value = "";
    searchQuery = "";
    searchClearBtn.classList.add("hidden");
    renderCover();
  });

  resetFilterBtn.addEventListener("click", function () {
    coverFilter = "all";
    searchQuery = "";
    searchInput.value = "";
    searchClearBtn.classList.add("hidden");
    filterTabBtns.forEach(function (b) {
      const active = b.dataset.filter === "all";
      b.classList.toggle("active", active);
      b.setAttribute("aria-selected", String(active));
    });
    renderCover();
  });

  prevStoryBtn.addEventListener("click", function () {
    const stories = getAllStories();
    const pos = stories.findIndex(function (s) { return Number(s.id) === Number(activeStoryId); });
    if (pos > 0) openStory(stories[pos - 1].id);
  });

  nextStoryBtn.addEventListener("click", function () {
    const stories = getAllStories();
    const pos = stories.findIndex(function (s) { return Number(s.id) === Number(activeStoryId); });
    if (pos >= 0 && pos < stories.length - 1) openStory(stories[pos + 1].id);
  });

  markReadBtn.addEventListener("click", function () {
    if (activeStoryId !== null) toggleRead(activeStoryId);
  });

  readerFavBtn.addEventListener("click", function () {
    if (activeStoryId !== null) toggleFavorite(activeStoryId);
  });

  pinyinBtns.forEach(function (btn) {
    btn.addEventListener("click", function () {
      state.pinyinMode = btn.dataset.pinyin;
      saveState();
      applyReaderToolbarState();
      const story = getStoryById(activeStoryId);
      if (story) renderStoryTokens(story);
    });
  });

  hskColorsBtn.addEventListener("click", function () {
    state.showHskColors = !state.showHskColors;
    saveState();
    applyReaderToolbarState();
  });

  function toggleTranslation() {
    showTranslation = !showTranslation;
    translationPanel.classList.toggle("hidden", !showTranslation);
    toggleTranslationBtn.classList.toggle("active", showTranslation);
    toggleTranslationBtn.setAttribute("aria-pressed", String(showTranslation));
    if (showTranslation) {
      translationPanel.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }
  }

  toggleTranslationBtn.addEventListener("click", toggleTranslation);
  hideTranslationBtn.addEventListener("click", function () {
    if (showTranslation) toggleTranslation();
  });

  fontDownBtn.addEventListener("click", function () {
    state.fontSize = Math.max(80, state.fontSize - 10);
    saveState();
    applyReaderToolbarState();
  });

  fontUpBtn.addEventListener("click", function () {
    state.fontSize = Math.min(150, state.fontSize + 10);
    saveState();
    applyReaderToolbarState();
  });

  ttsPlayBtn.addEventListener("click", startOrToggleStoryTts);
  ttsStopBtn.addEventListener("click", stopTts);
  audioBackBtn.addEventListener("click", function () {
    seekStoryAudio((storyAudio.currentTime || 0) - 5, false);
  });
  audioFwdBtn.addEventListener("click", function () {
    seekStoryAudio((storyAudio.currentTime || 0) + 5, false);
  });

  audioScrub.addEventListener("pointerdown", function () { isScrubbing = true; });
  audioScrub.addEventListener("pointerup", function () { isScrubbing = false; });
  audioScrub.addEventListener("input", function () {
    isScrubbing = true;
    const t = Number(audioScrub.value) || 0;
    audioCurrentTime.textContent = formatMmSs(t);
    highlightSyncAtTime(t);
  });
  audioScrub.addEventListener("change", function () {
    isScrubbing = false;
    seekStoryAudio(Number(audioScrub.value) || 0, false);
  });

  autoScrollBtn.addEventListener("click", function () {
    state.autoScroll = !state.autoScroll;
    saveState();
    applyReaderToolbarState();
  });

  ttsRateSelect.addEventListener("change", function () {
    state.ttsRate = Number(ttsRateSelect.value) || 1;
    saveState();
    const story = getStoryById(activeStoryId);
    if (hasStoryAudioFile(story)) {
      storyAudio.playbackRate = state.ttsRate;
    } else if (ttsPlaying) {
      const idx = ttsQueueIdx;
      stopTts();
      ttsPlaying = true;
      ttsQueueIdx = idx;
      updateTtsButtons();
      speakNextSentence();
    }
  });

  storyAudio.addEventListener("loadedmetadata", updateAudioUiProgress);
  storyAudio.addEventListener("ended", function () {
    ttsPlaying = false;
    cancelSyncLoop();
    clearSyncHighlights();
    updateAudioUiProgress();
    updateTtsButtons();
  });

  inspPrevBtn.addEventListener("click", function () { stepWord(-1); });
  inspNextBtn.addEventListener("click", function () { stepWord(1); });
  inspSpeakBtn.addEventListener("click", function () {
    const story = getStoryById(activeStoryId);
    if (story && selectedWordIdx !== null && story.words[selectedWordIdx]) {
      speakChineseText(story.words[selectedWordIdx].word, selectedWordIdx);
    }
  });
  inspPlayFromBtn.addEventListener("click", function () {
    if (selectedWordIdx !== null) {
      playFromToken(selectedWordIdx);
    }
  });
  inspSaveBtn.addEventListener("click", toggleSaveCurrentWord);
  inspCloseBtn.addEventListener("click", closeInspector);

  vocabBtn.addEventListener("click", openVocabModal);
  closeVocabBtn.addEventListener("click", closeVocabModal);
  vocabModal.addEventListener("click", function (e) {
    if (e.target === vocabModal) closeVocabModal();
  });

  vocabFilterBtns.forEach(function (btn) {
    btn.addEventListener("click", function () {
      vocabFilter = btn.dataset.vocabFilter;
      vocabFilterBtns.forEach(function (b) { b.classList.toggle("active", b === btn); });
      renderVocabList();
    });
  });

  exportVocabBtn.addEventListener("click", exportSavedWords);
  clearVocabBtn.addEventListener("click", function () {
    if (state.savedWords.length === 0) return;
    if (!window.confirm("Voulez-vous vraiment supprimer tous vos mots enregistrés ?")) return;
    state.savedWords = [];
    saveState();
    updateTopBadges();
    renderVocabList();
    if (selectedWordIdx !== null) {
      const st = getStoryById(activeStoryId);
      if (st && st.words[selectedWordIdx]) {
        updateSaveButtonState(st.words[selectedWordIdx].word);
      }
    }
  });

  document.addEventListener("keydown", function (e) {
    if (e.target && (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA" || e.target.tagName === "SELECT")) {
      return;
    }
    if (e.key === "Escape") {
      if (!vocabModal.classList.contains("hidden")) {
        closeVocabModal();
      } else if (!wordInspector.classList.contains("hidden")) {
        closeInspector();
      } else if (activeStoryId !== null) {
        showCoverView();
      }
      return;
    }
    if (activeStoryId === null || !vocabModal.classList.contains("hidden")) return;

    if (e.code === "Space") {
      if (!e.target || e.target.tagName !== "BUTTON" || e.target.classList.contains("word-token")) {
        e.preventDefault();
        startOrToggleStoryTts();
        return;
      }
    }

    if (e.key === "p" || e.key === "P") {
      const modes = ["all", "hsk3", "none"];
      const next = modes[(modes.indexOf(state.pinyinMode) + 1) % modes.length];
      state.pinyinMode = next;
      saveState();
      applyReaderToolbarState();
      const st = getStoryById(activeStoryId);
      if (st) renderStoryTokens(st);
    } else if (e.key === "t" || e.key === "T") {
      toggleTranslation();
    } else if (e.key === "ArrowLeft" && selectedWordIdx !== null) {
      e.preventDefault();
      stepWord(-1);
    } else if (e.key === "ArrowRight" && selectedWordIdx !== null) {
      e.preventDefault();
      stepWord(1);
    }
  });

  // Initialisation
  applyTheme();
  updateTopBadges();
  renderCover();
})();

var STORAGE_BASE = "calendar-checklist";
var SESSION_KEY = SESSION_KEY || `${STORAGE_BASE}:session`;
var SLOGAN_KEY = `${STORAGE_BASE}:slogan`;
var THEME_KEY = `${STORAGE_BASE}:theme`;
var VOLUME_KEY = `${STORAGE_BASE}:volume`;
const WEEKDAYS = ["周一", "周二", "周三", "周四", "周五", "周六", "周日"];
const LUNAR_DAY_NAMES = [
  "",
  "初一",
  "初二",
  "初三",
  "初四",
  "初五",
  "初六",
  "初七",
  "初八",
  "初九",
  "初十",
  "十一",
  "十二",
  "十三",
  "十四",
  "十五",
  "十六",
  "十七",
  "十八",
  "十九",
  "二十",
  "廿一",
  "廿二",
  "廿三",
  "廿四",
  "廿五",
  "廿六",
  "廿七",
  "廿八",
  "廿九",
  "三十",
];
const SOLAR_TERM_INFO = [
  0, 21208, 42467, 63836, 85337, 107014, 128867, 150921, 173149, 195551, 218072,
  240693, 263343, 285989, 308563, 331033, 353350, 375494, 397447, 419210,
  440795, 462224, 483532, 504758,
];
const SOLAR_YEAR_MS = 31556925974.7;
const SOLAR_TERM_BASE_UTC = Date.UTC(1900, 0, 6, 2, 5);
const SOLAR_TERM_CACHE = new Map();
const SOLAR_TERMS = [
  {
    name: "小寒",
    bg: "radial-gradient(circle at 18% 18%, rgba(255,255,255,.9), transparent 22%), linear-gradient(135deg, #eff8ff 0%, #8bb6c8 52%, #35516a 100%)",
  },
  {
    name: "大寒",
    bg: "radial-gradient(circle at 72% 22%, rgba(255,255,255,.82), transparent 24%), linear-gradient(145deg, #e8eef7 0%, #a6b4c8 44%, #26364c 100%)",
  },
  {
    name: "立春",
    bg: "radial-gradient(circle at 26% 28%, rgba(255,220,225,.8), transparent 25%), linear-gradient(140deg, #e4f8da 0%, #72b56f 50%, #2f6f5c 100%)",
  },
  {
    name: "雨水",
    bg: "repeating-linear-gradient(115deg, rgba(255,255,255,.38) 0 2px, transparent 2px 14px), linear-gradient(145deg, #d8edf7 0%, #78a9c2 48%, #315e78 100%)",
  },
  {
    name: "惊蛰",
    bg: "radial-gradient(circle at 76% 18%, rgba(255,232,121,.8), transparent 18%), linear-gradient(135deg, #d7f2b9 0%, #69b875 50%, #2b635f 100%)",
  },
  {
    name: "春分",
    bg: "radial-gradient(circle at 22% 28%, rgba(255,196,213,.9), transparent 22%), radial-gradient(circle at 75% 18%, rgba(255,248,190,.72), transparent 20%), linear-gradient(145deg, #eaf7d6 0%, #82c37b 52%, #476b7c 100%)",
  },
  {
    name: "清明",
    bg: "radial-gradient(circle at 24% 20%, rgba(255,255,255,.76), transparent 24%), linear-gradient(145deg, #def2e9 0%, #87c6a4 48%, #3f806e 100%)",
  },
  {
    name: "谷雨",
    bg: "repeating-linear-gradient(110deg, rgba(255,255,255,.32) 0 2px, transparent 2px 16px), linear-gradient(145deg, #d7f0d0 0%, #74b66d 48%, #506f35 100%)",
  },
  {
    name: "立夏",
    bg: "radial-gradient(circle at 78% 20%, rgba(255,234,144,.84), transparent 21%), linear-gradient(145deg, #dff5bd 0%, #52a963 50%, #1f6f79 100%)",
  },
  {
    name: "小满",
    bg: "linear-gradient(115deg, rgba(255,220,113,.55) 0 16%, transparent 16% 100%), linear-gradient(145deg, #e9f3b8 0%, #b5b85c 46%, #60723a 100%)",
  },
  {
    name: "芒种",
    bg: "repeating-linear-gradient(75deg, rgba(255,239,154,.45) 0 4px, transparent 4px 18px), linear-gradient(145deg, #f7dc7b 0%, #c18a2e 50%, #6a5d28 100%)",
  },
  {
    name: "夏至",
    bg: "radial-gradient(circle at 72% 24%, rgba(255,242,128,.95), transparent 24%), linear-gradient(145deg, #b8eef2 0%, #39a59a 46%, #176a62 100%)",
  },
  {
    name: "小暑",
    bg: "radial-gradient(circle at 80% 18%, rgba(255,221,110,.9), transparent 21%), linear-gradient(145deg, #f7d87b 0%, #d26f3a 50%, #70533d 100%)",
  },
  {
    name: "大暑",
    bg: "radial-gradient(circle at 76% 22%, rgba(255,236,145,.86), transparent 24%), linear-gradient(145deg, #f6bd5b 0%, #c84936 48%, #682f4f 100%)",
  },
  {
    name: "立秋",
    bg: "radial-gradient(circle at 24% 24%, rgba(255,230,162,.72), transparent 24%), linear-gradient(145deg, #f6d58a 0%, #ba7a3b 50%, #4c654c 100%)",
  },
  {
    name: "处暑",
    bg: "linear-gradient(120deg, rgba(255,240,177,.52) 0 18%, transparent 18% 100%), linear-gradient(145deg, #f3cf82 0%, #a9824c 48%, #426f7d 100%)",
  },
  {
    name: "白露",
    bg: "radial-gradient(circle at 28% 24%, rgba(255,255,255,.85), transparent 22%), radial-gradient(circle at 74% 70%, rgba(222,248,255,.7), transparent 18%), linear-gradient(145deg, #d7eef1 0%, #7ba9a3 48%, #3b5f68 100%)",
  },
  {
    name: "秋分",
    bg: "radial-gradient(circle at 76% 24%, rgba(255,223,137,.78), transparent 21%), linear-gradient(145deg, #f5d082 0%, #c66e3c 50%, #566b77 100%)",
  },
  {
    name: "寒露",
    bg: "radial-gradient(circle at 24% 22%, rgba(229,255,255,.72), transparent 20%), linear-gradient(145deg, #c8e9e3 0%, #5f9a93 48%, #2e4b69 100%)",
  },
  {
    name: "霜降",
    bg: "radial-gradient(circle at 28% 18%, rgba(255,255,255,.82), transparent 20%), linear-gradient(145deg, #ece7d8 0%, #a47756 48%, #384a62 100%)",
  },
  {
    name: "立冬",
    bg: "radial-gradient(circle at 72% 18%, rgba(218,237,255,.66), transparent 24%), linear-gradient(145deg, #cad9e6 0%, #697b92 46%, #1f2f48 100%)",
  },
  {
    name: "小雪",
    bg: "radial-gradient(circle at 22% 18%, rgba(255,255,255,.92), transparent 18%), radial-gradient(circle at 70% 62%, rgba(255,255,255,.72), transparent 15%), linear-gradient(145deg, #eef6fb 0%, #91abc2 48%, #31475f 100%)",
  },
  {
    name: "大雪",
    bg: "radial-gradient(circle at 30% 20%, rgba(255,255,255,.95), transparent 24%), radial-gradient(circle at 68% 72%, rgba(255,255,255,.8), transparent 19%), linear-gradient(145deg, #f4f9ff 0%, #b6c8d8 46%, #29384f 100%)",
  },
  {
    name: "冬至",
    bg: "radial-gradient(circle at 74% 24%, rgba(255,214,128,.78), transparent 19%), linear-gradient(145deg, #253a57 0%, #18243a 52%, #3f2c4f 100%)",
  },
];
const DEFAULT_THEME = "night";
const THEMES = ["night", "ocean"];
const DEFAULT_SLOGAN = "把每天当成末日来相待！";
const CLOCK_STARS = 130;
const TAU = Math.PI * 2;
const PLANETS = [
  { radius: 0.008, orbit: 0.17, speed: 4.2, color: "#b8a58c" },
  { radius: 0.011, orbit: 0.23, speed: 3.2, color: "#e4c27b" },
  { radius: 0.012, orbit: 0.29, speed: 2.6, color: "#58a6ff" },
  { radius: 0.009, orbit: 0.35, speed: 2.15, color: "#e16b4f" },
  { radius: 0.022, orbit: 0.44, speed: 1.35, color: "#d9a66f" },
  { radius: 0.019, orbit: 0.53, speed: 1.06, color: "#d7c28f", ring: true },
  { radius: 0.015, orbit: 0.62, speed: 0.82, color: "#7dd3fc" },
  { radius: 0.015, orbit: 0.71, speed: 0.68, color: "#7c8cff" },
];
const BGM_LIBRARY = {
  ocean: [
    {
      id: "forest-rhapsody",
      title: "森林狂想曲",
      src: "assets/audio/forest-rhapsody.mp3",
      default: true,
    },
    {
      id: "kikujiro-summer",
      title: "菊次郎的夏天",
      src: "assets/audio/kikujiro-summer.mp3",
    },
    { id: "summer-bay", title: "夏湾微风", mood: "ocean", seed: 17, root: 261.63, bpm: 92, duration: 46 },
    { id: "palm-holiday", title: "棕榈假日", mood: "ocean", seed: 31, root: 293.66, bpm: 96, duration: 50 },
    { id: "blue-coast", title: "蓝岸午后", mood: "ocean", seed: 47, root: 246.94, bpm: 88, duration: 48 },
  ],
  night: [
    {
      id: "night-firefly-and-you",
      title: "夜萤火虫和你",
      src: "assets/audio/night-firefly-and-you.mp3",
      default: true,
    },
    { id: "void-depth", title: "虚空深处", mood: "night", seed: 71, root: 55, bpm: 46, duration: 54 },
    { id: "dark-nebula", title: "暗星星云", mood: "night", seed: 83, root: 49, bpm: 42, duration: 58 },
    { id: "gravity-well", title: "引力井回响", mood: "night", seed: 97, root: 61.74, bpm: 48, duration: 56 },
  ],
};
const clockState = {
  ctx: null,
  size: 0,
  lastReadout: "",
  stars: createStars(CLOCK_STARS),
  lastTickSecond: -1,
  flameStartTime: 0,
};
const themeState = {
  ctx: null,
  width: 0,
  height: 0,
  lastNow: 0,
  theme: DEFAULT_THEME,
  stars: createBackdropStars(260),
  meteors: [],
  clouds: createClouds(8),
  nextMeteorAt: 0,
};
const musicState = {
  audioCtx: null,
  masterGain: null,
  source: null,
  mediaElement: null,
  mediaSource: null,
  trackGain: null,
  currentTrack: null,
  currentDuration: 0,
  startedAt: 0,
  offset: 0,
  volume: 0.55,
  unlocked: false,
  paused: false,
  justUnlockedAt: 0,
  dragging: false,
  switching: false,
  activeToken: 0,
  buffers: new Map(),
};

const authState = {
  userId: null,
  username: null,
};

const state = {
  view: "month",
  cursor: startOfDay(new Date()),
  selectedKey: null,
  selectedTodoId: null,
  draggedId: null,
  dragArmedId: null,
  store: {},
};

const elements = {
  themeCanvas: document.querySelector("#themeCanvas"),
  themeSettingsBtn: document.querySelector("#themeSettingsBtn"),
  themeMenu: document.querySelector("#themeMenu"),
  themeOptions: document.querySelectorAll("[data-theme-option]"),
  volumeSlider: document.querySelector("#volumeSlider"),
  musicTrackName: document.querySelector("#musicTrackName"),
  musicTime: document.querySelector("#musicTime"),
  musicProgress: document.querySelector("#musicProgress"),
  prevBgmBtn: document.querySelector("#prevBgmBtn"),
  nextBgmBtn: document.querySelector("#nextBgmBtn"),
  musicPlayToggle: document.querySelector("#musicPlayToggle"),
  sloganText: document.querySelector("#sloganText"),
  solarClockCanvas: document.querySelector("#solarClockCanvas"),
  clockReadout: document.querySelector("#clockReadout"),
  periodTitle: document.querySelector("#periodTitle"),
  prevBtn: document.querySelector("#prevBtn"),
  nextBtn: document.querySelector("#nextBtn"),
  todayBtn: document.querySelector("#todayBtn"),
  monthViewBtn: document.querySelector("#monthViewBtn"),
  weekViewBtn: document.querySelector("#weekViewBtn"),
  weekdayRow: document.querySelector("#weekdayRow"),
  calendarGrid: document.querySelector("#calendarGrid"),
  dayDialog: document.querySelector("#dayDialog"),
  closeDialogBtn: document.querySelector("#closeDialogBtn"),
  dialogDate: document.querySelector("#dialogDate"),
  dialogTitle: document.querySelector("#dialogTitle"),
  todoForm: document.querySelector("#todoForm"),
  todoInput: document.querySelector("#todoInput"),
  todoStatus: document.querySelector("#todoStatus"),
  todoList: document.querySelector("#todoList"),
  // Auth elements
  welcomeToast: document.querySelector("#welcomeToast"),
  welcomeText: document.querySelector("#welcomeText"),
  settingsUsername: document.querySelector("#settingsUsername"),
  logoutMenuBtn: document.querySelector("#logoutMenuBtn"),
  changePwdMenuBtn: document.querySelector("#changePwdMenuBtn"),
  changePwdDialog: document.querySelector("#changePwdDialog"),
  closeChangePwdBtn: document.querySelector("#closeChangePwdBtn"),
  changePwdForm: document.querySelector("#changePwdForm"),
  oldPwd: document.querySelector("#oldPwd"),
  newPwd: document.querySelector("#newPwd"),
  changePwdError: document.querySelector("#changePwdError"),
};

function tryCreateFormatter(locale, options) {
  try {
    return new Intl.DateTimeFormat(locale, options);
  } catch {
    return null;
  }
}

const formatters = {
  monthTitle: new Intl.DateTimeFormat("zh-CN", { year: "numeric", month: "long" }),
  shortDate: new Intl.DateTimeFormat("zh-CN", { month: "short", day: "numeric" }),
  lunar: tryCreateFormatter("zh-CN-u-ca-chinese", { month: "long", day: "numeric" }),
  clock: new Intl.DateTimeFormat("zh-CN", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }),
  fullDate: new Intl.DateTimeFormat("zh-CN", {
    year: "numeric",
    month: "long",
    day: "numeric",
    weekday: "long",
  }),
};

const icons = {
  grip:
    '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M9 6h.01" /><path d="M9 12h.01" /><path d="M9 18h.01" /><path d="M15 6h.01" /><path d="M15 12h.01" /><path d="M15 18h.01" /></svg>',
  up: '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="m18 15-6-6-6 6" /></svg>',
  down: '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="m6 9 6 6 6-6" /></svg>',
  trash:
    '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M3 6h18" /><path d="M8 6V4h8v2" /><path d="m19 6-1 14H6L5 6" /><path d="M10 11v5" /><path d="M14 11v5" /></svg>',
};

initApp();

async function initApp() {
  try {
    const session = readSession();
    if (!session) {
      location.replace("./login.html");
      return;
    }

    authState.userId = session.userId;
    authState.username = session.username;
    await boot();
    showWelcome();
  } catch (err) {
    console.error("[initApp] 初始化失败:", err);
    // 即使出错也尝试显示用户名
    updateUsernameDisplay();
  }
}

function getTodoStorageKey() {
  return `${STORAGE_BASE}:todos:${authState.userId}:v1`;
}

function getSloganStorageKey() {
  return `${SLOGAN_KEY}:${authState.userId}`;
}

function showWelcome() {
  elements.welcomeText.textContent = `欢迎您：${authState.username}`;
  elements.welcomeToast.hidden = false;
  elements.welcomeToast.classList.remove("is-exiting");

  window.setTimeout(() => {
    elements.welcomeToast.classList.add("is-exiting");
  }, 2000);

  window.setTimeout(() => {
    elements.welcomeToast.hidden = true;
  }, 2500);
}

function updateUsernameDisplay() {
  if (elements.settingsUsername) {
    elements.settingsUsername.textContent = authState.username;
    elements.themeSettingsBtn.title = `${authState.username} - 主题设置`;
    elements.themeSettingsBtn.setAttribute("aria-label", `${authState.username} - 主题设置`);
  }
}

function logout() {
  // 通知服务端销毁 session（fire-and-forget）
  apiPost("/logout", {}).catch(function () {});
  clearSession();
  location.href = "./login.html";
}

function showChangePwdDialog() {
  elements.changePwdDialog.showModal();
  elements.changePwdError.textContent = "";
  elements.changePwdForm.reset();
  elements.oldPwd.focus();
}

async function handleChangePwd(event) {
  event.preventDefault();

  const oldPwd = elements.oldPwd.value;
  const newPwd = elements.newPwd.value;

  if (!oldPwd || !newPwd) {
    elements.changePwdError.textContent = "请填写旧密码和新密码";
    return;
  }

  try {
    const res = await authChangePassword(authState.username, oldPwd, newPwd);
    if (res.ok) {
      elements.changePwdError.textContent = "";
      elements.changePwdDialog.close();
      showChangePwdSuccess();
    } else {
      elements.changePwdError.textContent = res.error || "修改失败";
    }
  } catch (err) {
    if (err.message === "SESSION_EXPIRED") return;
    elements.changePwdError.textContent = "网络错误，请确认服务已启动";
  }
}

function showChangePwdSuccess() {
  elements.welcomeText.textContent = "密码修改成功";
  elements.welcomeToast.hidden = false;
  elements.welcomeToast.classList.remove("is-exiting");

  window.setTimeout(() => {
    elements.welcomeToast.classList.add("is-exiting");
  }, 1500);

  window.setTimeout(() => {
    elements.welcomeToast.hidden = true;
  }, 2000);
}

function bindAuthEvents() {
  elements.logoutMenuBtn.addEventListener("click", () => {
    elements.themeMenu.hidden = true;
    logout();
  });
  elements.changePwdMenuBtn.addEventListener("click", () => {
    elements.themeMenu.hidden = true;
    showChangePwdDialog();
  });

  elements.closeChangePwdBtn.addEventListener("click", () => elements.changePwdDialog.close());
  elements.changePwdForm.addEventListener("submit", handleChangePwd);
}

async function boot() {
  var range = getViewDateRange();
  try {
    state.store = await loadTodos(range.startAt, range.endAt);
  } catch (err) {
    if (err.message === "SESSION_EXPIRED") return;
    console.error("[boot] loadTodos 失败:", err);
    state.store = {};
  }

  // 每个模块独立初始化，一个失败不影响其他
  try { initMusic(); } catch (e) { console.error("[boot] initMusic 失败:", e); }
  try { initTheme(); } catch (e) { console.error("[boot] initTheme 失败:", e); }
  try { initSlogan(); } catch (e) { console.error("[boot] initSlogan 失败:", e); }
  try { initSolarClock(); } catch (e) { console.error("[boot] initSolarClock 失败:", e); }
  try { renderWeekdayRow(); } catch (e) { console.error("[boot] renderWeekdayRow 失败:", e); }
  try { bindEvents(); } catch (e) { console.error("[boot] bindEvents 失败:", e); }
  try { render(); } catch (e) { console.error("[boot] render 失败:", e); }
  try { bindAuthEvents(); } catch (e) { console.error("[boot] bindAuthEvents 失败:", e); }
  try { updateUsernameDisplay(); } catch (e) { console.error("[boot] updateUsernameDisplay 失败:", e); }
}

function bindEvents() {
  elements.prevBtn.addEventListener("click", () => shiftPeriod(-1));
  elements.nextBtn.addEventListener("click", () => shiftPeriod(1));
  elements.todayBtn.addEventListener("click", () => {
    state.cursor = startOfDay(new Date());
    render();
  });

  [elements.monthViewBtn, elements.weekViewBtn].forEach((button) => {
    button.addEventListener("click", () => {
      state.view = button.dataset.view;
      render();
    });
  });

  elements.calendarGrid.addEventListener("click", (event) => {
    const cell = event.target.closest(".day-cell");
    if (!cell) return;
    openDay(cell.dataset.dateKey);
  });

  elements.closeDialogBtn.addEventListener("click", () => elements.dayDialog.close());

  elements.dayDialog.addEventListener("close", () => {
    state.selectedKey = null;
    state.selectedTodoId = null;
  });

  elements.todoForm.addEventListener("submit", (event) => {
    event.preventDefault();
    addTodo();
  });

  elements.todoList.addEventListener("click", handleTodoClick);
  elements.todoList.addEventListener("change", handleTodoChange);
  elements.todoList.addEventListener("pointerdown", handleTodoPointerDown);
  elements.todoList.addEventListener("dragstart", handleDragStart);
  elements.todoList.addEventListener("dragover", handleDragOver);
  elements.todoList.addEventListener("dragleave", handleDragLeave);
  elements.todoList.addEventListener("drop", handleDrop);
  elements.todoList.addEventListener("dragend", clearDragState);
}

function initTheme() {
  const savedTheme = localStorage.getItem(THEME_KEY);
  const theme = THEMES.includes(savedTheme) ? savedTheme : getTimeBasedTheme();
  setTheme(theme, false);
  bindThemeControls();
  initThemeCanvas();
  startAutoThemeTimer();
}

function getTimeBasedTheme() {
  const hour = new Date().getHours();
  return hour >= 6 && hour < 18 ? "ocean" : "night";
}

function startAutoThemeTimer() {
  window.setInterval(() => {
    // 只在用户未手动保存主题偏好时自动切换
    if (localStorage.getItem(THEME_KEY)) return;

    const timeTheme = getTimeBasedTheme();
    if (timeTheme !== themeState.theme) {
      setTheme(timeTheme, false);
    }
  }, 60000);
}

function bindThemeControls() {
  if (!elements.themeSettingsBtn || !elements.themeMenu) return;

  elements.themeSettingsBtn.setAttribute("aria-expanded", "false");
  elements.themeSettingsBtn.addEventListener("click", (event) => {
    event.stopPropagation();
    const shouldOpen = elements.themeMenu.hidden;
    elements.themeMenu.hidden = !shouldOpen;
    elements.themeSettingsBtn.setAttribute("aria-expanded", String(shouldOpen));
  });

  elements.themeMenu.addEventListener("click", (event) => {
    const option = event.target.closest("[data-theme-option]");
    if (!option) return;

    setTheme(option.dataset.themeOption);
    elements.themeMenu.hidden = true;
    elements.themeSettingsBtn.setAttribute("aria-expanded", "false");
  });

  document.addEventListener("click", (event) => {
    if (event.target.closest(".theme-settings")) return;
    elements.themeMenu.hidden = true;
    elements.themeSettingsBtn.setAttribute("aria-expanded", "false");
  });
}

function setTheme(theme, persist = true) {
  const nextTheme = THEMES.includes(theme) ? theme : DEFAULT_THEME;
  const shouldSwitchMusic = !musicState.currentTrack || themeState.theme !== nextTheme;
  themeState.theme = nextTheme;
  document.body.classList.remove("theme-night", "theme-ocean");
  document.body.classList.add(`theme-${nextTheme}`);

  elements.themeOptions.forEach((option) => {
    option.setAttribute("aria-pressed", String(option.dataset.themeOption === nextTheme));
  });

  if (persist) {
    localStorage.setItem(THEME_KEY, nextTheme);
  }

  if (nextTheme === "night") {
    themeState.nextMeteorAt = 0;
  }

  if (shouldSwitchMusic) {
    playDefaultTrackForTheme(nextTheme);
  }
}

function initMusic() {
  const savedVolume = Number(localStorage.getItem(VOLUME_KEY));
  musicState.volume = Number.isFinite(savedVolume) ? Math.min(1, Math.max(0, savedVolume)) : 0.55;

  if (elements.volumeSlider) {
    elements.volumeSlider.value = String(Math.round(musicState.volume * 100));
    elements.volumeSlider.addEventListener("input", () => {
      setMusicVolume(Number(elements.volumeSlider.value) / 100);
    });
  }

  if (elements.musicProgress) {
    elements.musicProgress.addEventListener("pointerdown", () => {
      musicState.dragging = true;
    });

    elements.musicProgress.addEventListener("input", () => {
      updateMusicDisplay(progressValueToSeconds());
    });

    elements.musicProgress.addEventListener("change", () => {
      seekMusic(progressValueToSeconds());
    });
  }

  elements.prevBgmBtn?.addEventListener("click", skipRandomTrack);
  elements.nextBgmBtn?.addEventListener("click", skipRandomTrack);
  elements.musicPlayToggle?.addEventListener("click", toggleMusicPlayback);
  window.addEventListener("pointerup", () => {
    if (musicState.dragging) {
      seekMusic(progressValueToSeconds());
    }
  });
  window.addEventListener("pointercancel", () => {
    musicState.dragging = false;
  });

  window.addEventListener("pointerdown", unlockMusic, { once: true });
  requestAnimationFrame(updateMusicProgress);
}

function setMusicVolume(volume) {
  musicState.volume = Math.min(1, Math.max(0, volume));
  localStorage.setItem(VOLUME_KEY, String(musicState.volume));

  if (!musicState.masterGain || !musicState.audioCtx) return;
  const now = musicState.audioCtx.currentTime;
  musicState.masterGain.gain.cancelScheduledValues(now);
  musicState.masterGain.gain.setTargetAtTime(musicState.volume, now, 0.08);
}

function unlockMusic() {
  if (musicState.unlocked) return;

  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) return;

  musicState.audioCtx = new AudioContextClass();
  musicState.masterGain = musicState.audioCtx.createGain();
  musicState.masterGain.gain.value = musicState.volume;
  musicState.masterGain.connect(musicState.audioCtx.destination);
  musicState.unlocked = true;
  musicState.paused = false;
  musicState.justUnlockedAt = performance.now();
  musicState.audioCtx.resume?.();

  if (musicState.currentTrack) {
    startTrack(musicState.currentTrack, musicState.offset, true);
  }
  updatePlayToggle();
}

function toggleMusicPlayback() {
  if (!musicState.unlocked) {
    unlockMusic();
    return;
  }

  if (!musicState.paused && performance.now() - musicState.justUnlockedAt < 300) {
    return;
  }

  if (musicState.paused) {
    resumeMusic();
  } else {
    pauseMusic();
  }
}

function pauseMusic() {
  if (!musicState.currentTrack) return;

  musicState.offset = getCurrentMusicPosition();
  musicState.paused = true;
  stopCurrentTrack(0.25);
  updateMusicDisplay(musicState.offset);
  updatePlayToggle();
}

function resumeMusic() {
  if (!musicState.currentTrack) return;

  unlockMusic();
  musicState.paused = false;
  startTrack(musicState.currentTrack, musicState.offset, true);
  updatePlayToggle();
}

function updatePlayToggle() {
  if (!elements.musicPlayToggle) return;

  const isPaused = musicState.paused;
  elements.musicPlayToggle.setAttribute("aria-label", isPaused ? "播放" : "暂停");
  elements.musicPlayToggle.title = isPaused ? "播放" : "暂停";
  elements.musicPlayToggle.innerHTML = isPaused
    ? '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="m8 5 12 7-12 7Z" /></svg>'
    : '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M8 5v14" /><path d="M16 5v14" /></svg>';
}

function playRandomTrackForTheme(theme) {
  const library = BGM_LIBRARY[theme] ?? BGM_LIBRARY[DEFAULT_THEME];
  const options =
    library.length > 1 && musicState.currentTrack
      ? library.filter((track) => track.id !== musicState.currentTrack.id)
      : library;
  const track = options[Math.floor(Math.random() * options.length)];
  selectMusicTrack(track);
}

function playDefaultTrackForTheme(theme) {
  const library = BGM_LIBRARY[theme] ?? BGM_LIBRARY[DEFAULT_THEME];
  const track = library.find((item) => item.default) ?? library[0];
  selectMusicTrack(track);
}

function selectMusicTrack(track) {
  musicState.currentTrack = track;
  musicState.offset = 0;
  musicState.startedAt = musicState.audioCtx?.currentTime ?? 0;
  musicState.paused = false;
  updateMusicDisplay(0);
  updatePlayToggle();

  if (musicState.unlocked) {
    startTrack(track, 0, true);
  }
}

function skipRandomTrack() {
  unlockMusic();
  playRandomTrackForTheme(themeState.theme);
}

function startTrack(track, offset = 0, fadeIn = true) {
  if (!musicState.audioCtx || !musicState.masterGain) return;

  musicState.paused = false;
  updatePlayToggle();
  stopCurrentTrack(1.2);

  if (track.src) {
    startMediaTrack(track, offset, fadeIn);
    return;
  }

  startGeneratedTrack(track, offset, fadeIn);
}

function startGeneratedTrack(track, offset = 0, fadeIn = true) {
  const ctx = musicState.audioCtx;
  const source = ctx.createBufferSource();
  const gain = ctx.createGain();
  const buffer = getTrackBuffer(track);
  const startOffset = Math.min(Math.max(0, offset), Math.max(0, track.duration - 0.1));
  const token = (musicState.activeToken += 1);

  source.buffer = buffer;
  source.connect(gain);
  gain.connect(musicState.masterGain);

  const now = ctx.currentTime;
  gain.gain.setValueAtTime(fadeIn ? 0 : 1, now);
  gain.gain.linearRampToValueAtTime(1, now + (fadeIn ? 1.4 : 0.01));

  musicState.source = source;
  musicState.mediaElement = null;
  musicState.mediaSource = null;
  musicState.trackGain = gain;
  musicState.currentDuration = buffer.duration;
  musicState.startedAt = now;
  musicState.offset = startOffset;
  musicState.switching = false;

  source.onended = () => {
    if (musicState.activeToken !== token || musicState.source !== source || musicState.switching || musicState.dragging || musicState.paused) {
      return;
    }
    playRandomTrackForTheme(themeState.theme);
  };

  source.start(now, startOffset);
}

function startMediaTrack(track, offset = 0, fadeIn = true) {
  const ctx = musicState.audioCtx;
  const token = (musicState.activeToken += 1);

  // Use XMLHttpRequest to load the file as ArrayBuffer,
  // then decode and play via createBufferSource.
  // This avoids createMediaElementSource's CORS issue under file:// protocol.
  const xhr = new XMLHttpRequest();
  xhr.open("GET", track.src);
  xhr.responseType = "arraybuffer";

  xhr.onload = () => {
    if (musicState.activeToken !== token) return;

    ctx.decodeAudioData(
      xhr.response,
      (buffer) => {
        if (musicState.activeToken !== token) return;

        const source = ctx.createBufferSource();
        const gain = ctx.createGain();
        source.buffer = buffer;
        source.connect(gain);
        gain.connect(musicState.masterGain);

        const now = ctx.currentTime;
        gain.gain.setValueAtTime(fadeIn ? 0 : 1, now);
        gain.gain.linearRampToValueAtTime(1, now + (fadeIn ? 1.4 : 0.01));

        const duration = buffer.duration;
        const startOffset = Math.min(Math.max(0, offset), Math.max(0, duration - 0.1));

        musicState.source = source;
        musicState.mediaElement = null;
        musicState.mediaSource = null;
        musicState.trackGain = gain;
        musicState.currentDuration = buffer.duration;
        musicState.startedAt = now;
        musicState.offset = startOffset;
        musicState.switching = false;

        updateMusicDisplay(startOffset);

        source.onended = () => {
          if (musicState.activeToken !== token || musicState.source !== source || musicState.switching || musicState.dragging || musicState.paused) {
            return;
          }
          playRandomTrackForTheme(themeState.theme);
        };

        source.start(now, startOffset);
      },
      () => {
        if (musicState.activeToken !== token) return;
        startFallbackTrack(track, offset, fadeIn);
      },
    );
  };

  xhr.onerror = () => {
    if (musicState.activeToken !== token) return;
    startFallbackTrack(track, offset, fadeIn);
  };

  xhr.send();
}

function startFallbackTrack(track, offset = 0, fadeIn = true) {
  const fallbackTrack = getRandomGeneratedTrackForTheme(themeState.theme, track.id);
  if (!fallbackTrack) return;

  musicState.currentTrack = fallbackTrack;
  musicState.offset = Math.min(offset, fallbackTrack.duration - 0.1);
  updateMusicDisplay(musicState.offset);
  startTrack(fallbackTrack, musicState.offset, fadeIn);
}

function getRandomGeneratedTrackForTheme(theme, excludedId) {
  const library = BGM_LIBRARY[theme] ?? BGM_LIBRARY[DEFAULT_THEME];
  const candidates = library.filter((item) => !item.src && item.id !== excludedId);
  return candidates[Math.floor(Math.random() * candidates.length)] ?? null;
}

function stopCurrentTrack(fadeDuration = 0.8) {
  if ((!musicState.source && !musicState.mediaElement) || !musicState.trackGain || !musicState.audioCtx) return;

  const source = musicState.source;
  const audio = musicState.mediaElement;
  const gain = musicState.trackGain;
  const now = musicState.audioCtx.currentTime;
  musicState.switching = true;
  gain.gain.cancelScheduledValues(now);
  gain.gain.setTargetAtTime(0, now, Math.max(0.02, fadeDuration / 4));
  window.setTimeout(() => {
    try {
      source?.stop();
    } catch {
      // The source may have already ended naturally.
    }

    if (audio) {
      audio.pause();
      audio.removeAttribute("src");
      audio.load();
    }
  }, fadeDuration * 1000 + 80);

  musicState.source = null;
  musicState.mediaElement = null;
  musicState.mediaSource = null;
}

function seekMusic(position) {
  if (!musicState.currentTrack) return;

  const duration = getCurrentTrackDuration();
  const nextPosition = Math.min(Math.max(0, position), duration - 0.1);
  musicState.dragging = false;
  musicState.offset = nextPosition;
  updateMusicDisplay(nextPosition);

  if (musicState.unlocked && !musicState.paused) {
    startTrack(musicState.currentTrack, nextPosition, true);
  }
}

function progressValueToSeconds() {
  if (!musicState.currentTrack || !elements.musicProgress) return 0;
  return (Number(elements.musicProgress.value) / 1000) * getCurrentTrackDuration();
}

function getCurrentMusicPosition() {
  if (!musicState.currentTrack) return 0;
  if (musicState.mediaElement) {
    return Math.min(getCurrentTrackDuration(), musicState.mediaElement.currentTime || musicState.offset);
  }

  if (!musicState.unlocked || !musicState.audioCtx || !musicState.source) return musicState.offset;

  return Math.min(
    getCurrentTrackDuration(),
    musicState.offset + musicState.audioCtx.currentTime - musicState.startedAt,
  );
}

function updateMusicProgress() {
  if (!musicState.dragging) {
    updateMusicDisplay(getCurrentMusicPosition());
  }

  requestAnimationFrame(updateMusicProgress);
}

function updateMusicDisplay(position) {
  const track = musicState.currentTrack;
  if (!track) return;

  const duration = getCurrentTrackDuration();

  if (elements.musicTrackName) {
    elements.musicTrackName.textContent = track.title;
  }

  if (elements.musicTime) {
    elements.musicTime.textContent = `${formatDuration(position)} / ${formatDuration(duration)}`;
  }

  if (elements.musicProgress && !musicState.dragging) {
    elements.musicProgress.value = String(Math.round((position / duration) * 1000));
  }
}

function getCurrentTrackDuration() {
  if (Number.isFinite(musicState.currentDuration) && musicState.currentDuration > 0) return musicState.currentDuration;
  const mediaDuration = musicState.mediaElement?.duration;
  if (Number.isFinite(mediaDuration) && mediaDuration > 0) return mediaDuration;
  const bufferDuration = musicState.source?.buffer?.duration;
  if (Number.isFinite(bufferDuration) && bufferDuration > 0) return bufferDuration;
  return musicState.currentTrack?.duration ?? 1;
}

function formatDuration(seconds) {
  const value = Math.max(0, Math.floor(seconds));
  const minutes = String(Math.floor(value / 60)).padStart(2, "0");
  const rest = String(value % 60).padStart(2, "0");
  return `${minutes}:${rest}`;
}

function getTrackBuffer(track) {
  const sampleRate = musicState.audioCtx.sampleRate;
  const cacheKey = `${track.id}:${sampleRate}`;
  if (!musicState.buffers.has(cacheKey)) {
    musicState.buffers.set(cacheKey, renderProceduralBgm(track, sampleRate));
  }

  return musicState.buffers.get(cacheKey);
}

function renderProceduralBgm(track, sampleRate) {
  const frameCount = Math.floor(track.duration * sampleRate);
  const buffer = musicState.audioCtx.createBuffer(2, frameCount, sampleRate);
  const left = buffer.getChannelData(0);
  const right = buffer.getChannelData(1);

  if (track.mood === "night") {
    fillNightTrack(track, left, right, sampleRate);
  } else {
    fillOceanTrack(track, left, right, sampleRate);
  }

  return buffer;
}

function fillOceanTrack(track, left, right, sampleRate) {
  const duration = track.duration;
  const bpm = track.bpm;
  const root = track.root;
  const progression = [
    [0, 4, 7, 11],
    [-5, -1, 2, 7],
    [-7, -3, 0, 4],
    [-2, 2, 5, 9],
  ];
  const arp = [0, 7, 11, 14, 12, 11, 7, 4];
  const random = createSeededRandom(track.seed * 19);
  const phases = progression[0].map(() => random() * TAU);
  let noise = 0;

  for (let index = 0; index < left.length; index += 1) {
    const t = index / sampleRate;
    const beat = (t * bpm) / 60;
    const bar = Math.floor(beat / 4) % progression.length;
    const chord = progression[bar];
    const fade = getTrackFade(t, duration);

    let pad = 0;
    chord.forEach((note, noteIndex) => {
      const freq = root * ratioForSemitones(note - 12);
      pad += Math.sin(TAU * freq * t + phases[noteIndex]) * 0.026;
      pad += Math.sin(TAU * freq * 2.01 * t + phases[noteIndex] * 0.7) * 0.012;
    });
    pad *= 0.78 + Math.sin(t * 0.42 + track.seed) * 0.12;

    const step = Math.floor(beat * 2) % arp.length;
    const stepPhase = (beat * 2) % 1;
    const arpNote = arp[(step + track.seed) % arp.length] + (bar % 2 ? 12 : 0);
    const pluckFreq = root * ratioForSemitones(arpNote);
    const pluckEnv = Math.exp(-stepPhase * 7.8);
    const pluck = Math.sin(TAU * pluckFreq * t) * pluckEnv * 0.105;

    const shakerPhase = (beat * 4) % 1;
    const shakerEnv = Math.exp(-shakerPhase * 20);
    noise = noise * 0.93 + (random() * 2 - 1) * 0.07;
    const shaker = noise * shakerEnv * 0.036;
    const bass = Math.sin(TAU * root * 0.5 * t) * 0.035;
    const wave = Math.sin(t * 0.74 + track.seed) * 0.018 + noise * 0.008;

    const sample = clampSample((pad + bass + pluck + shaker + wave) * fade);
    const pan = Math.sin(t * 0.27 + track.seed) * 0.08;
    left[index] = clampSample(sample * (1 - pan) + pad * 0.1);
    right[index] = clampSample(sample * (1 + pan) - pad * 0.06);
  }
}

function fillNightTrack(track, left, right, sampleRate) {
  const duration = track.duration;
  const bpm = track.bpm;
  const root = track.root;
  const progression = [
    [0, 3, 7, 10],
    [-5, -2, 2, 7],
    [-8, -5, 0, 3],
    [-2, 1, 5, 8],
  ];
  const random = createSeededRandom(track.seed * 23);
  const phases = progression[0].map(() => random() * TAU);
  let noise = 0;

  for (let index = 0; index < left.length; index += 1) {
    const t = index / sampleRate;
    const beat = (t * bpm) / 60;
    const bar = Math.floor(beat / 8) % progression.length;
    const chord = progression[bar];
    const fade = getTrackFade(t, duration);

    let drone = 0;
    chord.forEach((note, noteIndex) => {
      const freq = root * ratioForSemitones(note - 12);
      drone += Math.sin(TAU * freq * t + phases[noteIndex]) * 0.045;
      drone += Math.sin(TAU * freq * 0.5 * t + phases[noteIndex] * 1.7) * 0.04;
    });
    drone *= 0.82 + Math.sin(t * 0.18 + track.seed) * 0.16;

    const pulsePhase = (beat / 2) % 1;
    const pulseEnv = Math.exp(-pulsePhase * 5.2);
    const pulse = Math.sin(TAU * root * 0.5 * t) * pulseEnv * 0.11;
    const hitPhase = beat % 16;
    const hitEnv = hitPhase < 1.4 ? Math.exp(-hitPhase * 2.8) : 0;
    const hit = Math.sin(TAU * root * 0.25 * t) * hitEnv * 0.2;

    noise = noise * 0.985 + (random() * 2 - 1) * 0.015;
    const voidAir = noise * (0.035 + Math.sin(t * 0.11) * 0.01);
    const shimmer = Math.sin(TAU * root * 8 * t + Math.sin(t * 0.2) * 3) * 0.012;

    const sample = clampSample((drone + pulse + hit + voidAir + shimmer) * fade);
    const width = Math.sin(t * 0.13 + track.seed) * 0.12;
    left[index] = clampSample(sample * (1 - width) + drone * 0.08);
    right[index] = clampSample(sample * (1 + width) - drone * 0.08);
  }
}

function ratioForSemitones(semitones) {
  return 2 ** (semitones / 12);
}

function getTrackFade(time, duration) {
  return Math.min(1, time / 2.2, (duration - time) / 2.2);
}

function clampSample(value) {
  return Math.max(-0.92, Math.min(0.92, value));
}

function initThemeCanvas() {
  const canvas = elements.themeCanvas;
  if (!canvas) return;

  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  themeState.ctx = ctx;

  const resize = () => resizeThemeCanvas(canvas, ctx);
  window.addEventListener("resize", resize);
  resize();
  requestAnimationFrame(drawThemeBackdrop);
}

function resizeThemeCanvas(canvas, ctx) {
  const width = window.innerWidth;
  const height = window.innerHeight;
  const dpr = window.devicePixelRatio || 1;
  const pixelWidth = Math.max(1, Math.floor(width * dpr));
  const pixelHeight = Math.max(1, Math.floor(height * dpr));

  if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
    canvas.width = pixelWidth;
    canvas.height = pixelHeight;
  }

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  themeState.width = width;
  themeState.height = height;
}

function drawThemeBackdrop(now) {
  const ctx = themeState.ctx;
  if (!ctx) return;

  const width = themeState.width || window.innerWidth;
  const height = themeState.height || window.innerHeight;
  const delta = themeState.lastNow ? Math.min(48, now - themeState.lastNow) : 16;
  themeState.lastNow = now;

  if (themeState.theme === "ocean") {
    drawOceanBackdrop(ctx, width, height, now, delta);
  } else {
    drawNightBackdrop(ctx, width, height, now, delta);
  }

  requestAnimationFrame(drawThemeBackdrop);
}

function drawNightBackdrop(ctx, width, height, now, delta) {
  const bg = ctx.createLinearGradient(0, 0, 0, height);
  bg.addColorStop(0, "#020617");
  bg.addColorStop(0.52, "#07111f");
  bg.addColorStop(1, "#0b1020");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  themeState.stars.forEach((star) => {
    const x = star.x * width;
    const y = star.y * height;
    const pulse = 0.38 + 0.62 * Math.sin(now * 0.001 * star.speed + star.phase);
    ctx.globalAlpha = star.alpha * pulse;
    ctx.fillStyle = star.tint;
    ctx.beginPath();
    ctx.arc(x, y, star.size, 0, TAU);
    ctx.fill();
  });

  ctx.globalAlpha = 1;
  maybeSpawnMeteor(now, width, height);
  drawMeteors(ctx, delta);
}

function maybeSpawnMeteor(now, width, height) {
  if (!themeState.nextMeteorAt) {
    themeState.nextMeteorAt = now + 1200 + Math.random() * 4200;
    return;
  }

  if (now < themeState.nextMeteorAt) return;

  const fromLeft = Math.random() > 0.5;
  const speed = 0.55 + Math.random() * 0.45;
  themeState.meteors.push({
    x: fromLeft ? -width * 0.12 : width * 1.12,
    y: height * (0.08 + Math.random() * 0.36),
    vx: (fromLeft ? 1 : -1) * speed,
    vy: 0.18 + Math.random() * 0.2,
    length: 120 + Math.random() * 120,
    age: 0,
    life: 760 + Math.random() * 360,
  });

  themeState.nextMeteorAt = now + 1800 + Math.random() * 6200;
}

function drawMeteors(ctx, delta) {
  themeState.meteors = themeState.meteors.filter((meteor) => {
    meteor.age += delta;
    const x = meteor.x + meteor.vx * meteor.age;
    const y = meteor.y + meteor.vy * meteor.age;
    const speedLength = Math.hypot(meteor.vx, meteor.vy);
    const tailX = x - (meteor.vx / speedLength) * meteor.length;
    const tailY = y - (meteor.vy / speedLength) * meteor.length;
    const alpha = Math.max(0, 1 - meteor.age / meteor.life);

    const gradient = ctx.createLinearGradient(x, y, tailX, tailY);
    gradient.addColorStop(0, `rgba(255, 255, 255, ${alpha})`);
    gradient.addColorStop(0.28, `rgba(122, 216, 255, ${alpha * 0.72})`);
    gradient.addColorStop(1, "rgba(122, 216, 255, 0)");
    ctx.strokeStyle = gradient;
    ctx.lineWidth = 2.2;
    ctx.shadowColor = "rgba(125, 211, 252, 0.85)";
    ctx.shadowBlur = 14 * alpha;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(tailX, tailY);
    ctx.stroke();
    ctx.shadowBlur = 0;

    return meteor.age < meteor.life;
  });
}

function drawOceanBackdrop(ctx, width, height, now, delta) {
  const skyLine = Math.max(180, height * 0.24);
  const sky = ctx.createLinearGradient(0, 0, 0, skyLine);
  sky.addColorStop(0, "#bfefff");
  sky.addColorStop(0.65, "#d9f7ff");
  sky.addColorStop(1, "#eefcff");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, skyLine);

  drawClouds(ctx, width, skyLine, now, delta);
  drawOcean(ctx, width, height, skyLine, now);
  drawPalmCluster(ctx, width, height, now);
}

function drawClouds(ctx, width, skyLine, now, delta) {
  themeState.clouds.forEach((cloud) => {
    cloud.x += (cloud.speed * delta) / 1000;
    if (cloud.x > 1.22) {
      cloud.x = -0.22;
      cloud.y = 0.14 + Math.random() * 0.62;
    }

    const x = cloud.x * width;
    const y = cloud.y * skyLine;
    const scale = cloud.scale * Math.max(0.72, Math.min(1.25, width / 1180));

    ctx.save();
    ctx.globalAlpha = cloud.alpha;
    ctx.fillStyle = "rgba(255, 255, 255, 0.86)";
    ctx.shadowColor = "rgba(88, 157, 190, 0.16)";
    ctx.shadowBlur = 18;

    cloud.blobs.forEach((blob, index) => {
      const morph = 1 + Math.sin(now * 0.0012 + cloud.phase + index) * 0.12;
      ctx.beginPath();
      ctx.ellipse(
        x + blob.x * scale,
        y + blob.y * scale,
        blob.rx * scale * morph,
        blob.ry * scale * (2 - morph),
        0,
        0,
        TAU,
      );
      ctx.fill();
    });

    ctx.shadowBlur = 0;
    ctx.restore();
  });
}

function drawOcean(ctx, width, height, skyLine, now) {
  const water = ctx.createLinearGradient(0, skyLine, 0, height);
  water.addColorStop(0, "#74d7ed");
  water.addColorStop(0.42, "#1598b6");
  water.addColorStop(1, "#0d5d78");
  ctx.fillStyle = water;
  ctx.fillRect(0, skyLine, width, height - skyLine);

  for (let layer = 0; layer < 5; layer += 1) {
    const amplitude = 8 + layer * 3;
    const baseY = skyLine + 18 + layer * 28;
    const speed = now * (0.0007 + layer * 0.00012);
    ctx.beginPath();
    ctx.moveTo(0, height);

    for (let x = 0; x <= width + 16; x += 16) {
      const y = baseY + Math.sin(x * 0.012 + speed + layer) * amplitude;
      ctx.lineTo(x, y);
    }

    ctx.lineTo(width, height);
    ctx.closePath();
    ctx.fillStyle = `rgba(255, 255, 255, ${0.08 + layer * 0.018})`;
    ctx.fill();
  }
}

function drawPalmCluster(ctx, width, height, now) {
  drawPalm(ctx, 42, height + 16, 0.94, 1, now, 0);
  drawPalm(ctx, 98, height + 20, 0.72, 1, now, 1.7);
  drawPalm(ctx, width - 42, height + 16, 0.94, -1, now, 2.4);
  drawPalm(ctx, width - 98, height + 20, 0.72, -1, now, 0.8);
}

function drawPalm(ctx, baseX, baseY, scale, lean, now, phase) {
  const sway = Math.sin(now * 0.0014 + phase) * 0.1;
  const trunkHeight = 150;
  const topX = lean * (18 + sway * 28);
  const topY = -trunkHeight;

  ctx.save();
  ctx.translate(baseX, baseY);
  ctx.scale(scale, scale);
  ctx.lineCap = "round";

  ctx.strokeStyle = "#8b5e34";
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(lean * 8, -44, lean * 18 + sway * 20, -96, topX, topY);
  ctx.stroke();

  ctx.strokeStyle = "rgba(101, 67, 33, 0.55)";
  ctx.lineWidth = 2;
  for (let mark = 0; mark < 8; mark += 1) {
    const y = -mark * 17 - 14;
    ctx.beginPath();
    ctx.moveTo(lean * 2 - 8, y);
    ctx.lineTo(lean * 2 + 8, y - 4);
    ctx.stroke();
  }

  ctx.translate(topX, topY);
  for (let leaf = 0; leaf < 7; leaf += 1) {
    const angle = -Math.PI / 2 + (leaf - 3) * 0.45 + sway * (leaf % 2 ? 1.4 : 0.9);
    const length = 58 + (leaf % 3) * 10;
    const endX = Math.cos(angle) * length;
    const endY = Math.sin(angle) * length;
    ctx.strokeStyle = leaf % 2 ? "#2f8f5b" : "#39a66b";
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(endX * 0.42, endY * 0.52 - 10, endX, endY);
    ctx.stroke();
  }

  ctx.restore();
}

function initSlogan() {
  if (!elements.sloganText) return;

  // 1. 优先从 session 取（登录时已写入）
  var session = readSession();
  var initialSlogan = (session && session.slogan) || DEFAULT_SLOGAN;
  elements.sloganText.textContent = initialSlogan;
  adjustSloganFontSize();

  // 2. 异步从服务端拉取最新 slogan
  loadServerSlogan().then(function (text) {
    if (text) {
      elements.sloganText.textContent = text;
      adjustSloganFontSize();
    }
  });

  elements.sloganText.addEventListener("keydown", function (event) {
    if (event.key !== "Enter") return;
    event.preventDefault();
    elements.sloganText.blur();
  });

  elements.sloganText.addEventListener("input", function () {
    adjustSloganFontSize();
  });

  elements.sloganText.addEventListener("blur", function () {
    var text = normalizeSlogan(elements.sloganText.textContent);
    var nextText = text || DEFAULT_SLOGAN;
    elements.sloganText.textContent = nextText;
    adjustSloganFontSize();
    saveServerSlogan(nextText);
  });

  // 窗口大小变化时重新计算字号
  window.addEventListener("resize", adjustSloganFontSize);
}

var _sloganMeasureCanvas = null;
function adjustSloganFontSize() {
  var el = elements.sloganText;
  if (!el) return;

  var panel = el.parentNode; // .slogan-panel
  if (!panel) return;

  var text = el.textContent || "";
  if (!text) return;

  // 可用宽度 = panel 宽度 - 左右 padding
  var panelStyle = window.getComputedStyle(panel);
  var panelWidth = panel.clientWidth;
  var padLeft = parseFloat(panelStyle.paddingLeft) || 22;
  var padRight = parseFloat(panelStyle.paddingRight) || 28;
  var availableWidth = panelWidth - padLeft - padRight;

  if (availableWidth <= 0) return;

  // 用 canvas measureText 精确测量
  if (!_sloganMeasureCanvas) {
    _sloganMeasureCanvas = document.createElement("canvas");
  }
  var ctx = _sloganMeasureCanvas.getContext("2d");

  var minSize = 16;
  var maxSize = 64;
  var bestSize = minSize;
  var fontFamily = '"Trebuchet MS", "Arial Black", Impact, sans-serif';

  // 二分搜索最佳字号
  while (minSize <= maxSize) {
    var mid = Math.floor((minSize + maxSize) / 2);
    ctx.font = "900 " + mid + "px " + fontFamily;
    var textWidth = ctx.measureText(text).width;

    if (textWidth <= availableWidth * 0.95) {
      bestSize = mid;
      minSize = mid + 1;
    } else {
      maxSize = mid - 1;
    }
  }

  el.style.fontSize = bestSize + "px";
}

function normalizeSlogan(value) {
  return value.replace(/\s+/g, " ").trim().slice(0, 128);
}

function loadServerSlogan() {
  var url = "/slogan?username=" + encodeURIComponent(authState.userId);
  return apiGet(url)
    .then(function (res) { return res.ok ? res.slogan || "" : ""; })
    .catch(function (err) {
      if (err.message === "SESSION_EXPIRED") throw err;
      return "";
    });
}

function saveServerSlogan(text) {
  updateSessionSlogan(text);
  apiPost("/slogan", { username: authState.userId, slogan: text }).catch(function (err) {
    if (err.message !== "SESSION_EXPIRED") {
      // ignore
    }
  });
}

function initSolarClock() {
  const canvas = elements.solarClockCanvas;
  if (!canvas) return;

  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  clockState.ctx = ctx;

  const resize = () => resizeClockCanvas(canvas, ctx);
  if (window.ResizeObserver) {
    new ResizeObserver(resize).observe(canvas);
  } else {
    window.addEventListener("resize", resize);
  }

  resize();
  requestAnimationFrame(drawSolarClock);
}

function resizeClockCanvas(canvas, ctx) {
  const rect = canvas.getBoundingClientRect();
  const size = Math.max(1, Math.min(rect.width, rect.height));
  const dpr = window.devicePixelRatio || 1;
  const pixelSize = Math.max(1, Math.floor(size * dpr));

  if (canvas.width !== pixelSize || canvas.height !== pixelSize) {
    canvas.width = pixelSize;
    canvas.height = pixelSize;
  }

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  clockState.size = size;
}

function drawSolarClock(now) {
  const canvas = elements.solarClockCanvas;
  const ctx = clockState.ctx;
  if (!canvas || !ctx) return;

  const rect = canvas.getBoundingClientRect();
  const size = Math.max(1, Math.min(rect.width, rect.height));
  if (Math.abs(size - clockState.size) > 0.5) {
    resizeClockCanvas(canvas, ctx);
  }

  const center = size / 2;
  const radius = size * 0.48;
  ctx.clearRect(0, 0, size, size);

  ctx.save();
  ctx.beginPath();
  ctx.arc(center, center, radius, 0, TAU);
  ctx.clip();
  drawClockSpace(ctx, center, center, radius, now);
  drawSolarSystem(ctx, center, center, radius, now);
  ctx.restore();

  drawClockRing(ctx, center, center, radius);
  drawClockHands(ctx, center, center, radius);
  updateClockReadout();
  requestAnimationFrame(drawSolarClock);
}

function drawClockSpace(ctx, cx, cy, radius, now) {
  const gradient = ctx.createRadialGradient(cx, cy, radius * 0.04, cx, cy, radius);
  gradient.addColorStop(0, "#182b58");
  gradient.addColorStop(0.44, "#0b1430");
  gradient.addColorStop(1, "#030712");
  ctx.fillStyle = gradient;
  ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);

  clockState.stars.forEach((star) => {
    const x = cx + (star.x - 0.5) * radius * 2;
    const y = cy + (star.y - 0.5) * radius * 2;
    const dx = x - cx;
    const dy = y - cy;
    if (dx * dx + dy * dy > radius * radius) return;

    const pulse = 0.45 + 0.55 * Math.sin(now * 0.0016 * star.twinkle + star.phase);
    ctx.globalAlpha = star.alpha * pulse;
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(x, y, star.size, 0, TAU);
    ctx.fill();
  });

  ctx.globalAlpha = 1;
}

function drawSolarSystem(ctx, cx, cy, radius, now) {
  const time = now * 0.001;

  PLANETS.forEach((planet) => {
    const orbitRadius = radius * planet.orbit;
    ctx.beginPath();
    ctx.arc(cx, cy, orbitRadius, 0, TAU);
    ctx.strokeStyle = "rgba(180, 216, 255, 0.14)";
    ctx.lineWidth = 1;
    ctx.stroke();
  });

  const sunRadius = radius * 0.075;
  const sun = ctx.createRadialGradient(cx, cy, sunRadius * 0.1, cx, cy, sunRadius * 2.2);
  sun.addColorStop(0, "#fff7b3");
  sun.addColorStop(0.34, "#ffc857");
  sun.addColorStop(0.72, "rgba(255, 122, 24, 0.48)");
  sun.addColorStop(1, "rgba(255, 122, 24, 0)");
  ctx.fillStyle = sun;
  ctx.beginPath();
  ctx.arc(cx, cy, sunRadius * 2.2, 0, TAU);
  ctx.fill();
  ctx.fillStyle = "#ffdd66";
  ctx.beginPath();
  ctx.arc(cx, cy, sunRadius, 0, TAU);
  ctx.fill();

  PLANETS.forEach((planet, index) => {
    const orbitRadius = radius * planet.orbit;
    const angle = time * planet.speed * 0.22 + index * 0.9;
    const x = cx + Math.cos(angle) * orbitRadius;
    const y = cy + Math.sin(angle) * orbitRadius;
    const planetRadius = Math.max(2, radius * planet.radius);

    if (planet.ring) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(-0.45);
      ctx.strokeStyle = "rgba(241, 217, 154, 0.74)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(0, 0, planetRadius * 1.8, planetRadius * 0.72, 0, 0, TAU);
      ctx.stroke();
      ctx.restore();
    }

    ctx.fillStyle = planet.color;
    ctx.shadowColor = planet.color;
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.arc(x, y, planetRadius, 0, TAU);
    ctx.fill();
    ctx.shadowBlur = 0;
  });
}

function drawClockRing(ctx, cx, cy, radius) {
  ctx.save();
  ctx.strokeStyle = "rgba(207, 244, 255, 0.58)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, radius - 1, 0, TAU);
  ctx.stroke();

  for (let index = 0; index < 60; index += 1) {
    const angle = (index / 60) * TAU - Math.PI / 2;
    const isHour = index % 5 === 0;
    const outer = radius * 0.94;
    const inner = radius * (isHour ? 0.84 : 0.89);
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(angle) * inner, cy + Math.sin(angle) * inner);
    ctx.lineTo(cx + Math.cos(angle) * outer, cy + Math.sin(angle) * outer);
    ctx.strokeStyle = isHour ? "rgba(255, 226, 130, 0.78)" : "rgba(207, 244, 255, 0.28)";
    ctx.lineWidth = isHour ? 2 : 1;
    ctx.stroke();
  }

  ctx.restore();
}

function drawClockHands(ctx, cx, cy, radius) {
  var date = new Date();
  var seconds = date.getSeconds(); // 整数秒：每1秒跳动一次
  var minutes = date.getMinutes() + date.getSeconds() / 60;
  var hours = (date.getHours() % 12) + minutes / 60;

  // 检测秒针跳动,记录火焰动画起始时间
  if (seconds !== clockState.lastTickSecond) {
    clockState.lastTickSecond = seconds;
    clockState.flameStartTime = performance.now();
  }

  var secondAngle = (seconds / 60) * TAU - Math.PI / 2;
  var minuteAngle = (minutes / 60) * TAU - Math.PI / 2;
  var hourAngle = (hours / 12) * TAU - Math.PI / 2;

  var flameElapsed = performance.now() - clockState.flameStartTime;
  drawSecondFlame(ctx, cx, cy, radius, secondAngle, flameElapsed);
  drawHand(ctx, cx, cy, hourAngle, radius * 0.46, 5, "#e8f2ff", 10);
  drawHand(ctx, cx, cy, minuteAngle, radius * 0.68, 3, "#9be7ff", 12);
  drawHand(ctx, cx, cy, secondAngle, radius * 0.82, 1.8, "#ff9f43", 18);

  ctx.fillStyle = "#fff1a8";
  ctx.shadowColor = "#ffb84d";
  ctx.shadowBlur = 12;
  ctx.beginPath();
  ctx.arc(cx, cy, radius * 0.035, 0, TAU);
  ctx.fill();
  ctx.shadowBlur = 0;
}

function drawSecondFlame(ctx, cx, cy, radius, secondAngle, elapsed) {
  if (elapsed > 500) return;

  ctx.save();

  // 渐入渐出：sin(π * t/500ms) → 0→1→0
  var alpha = Math.sin(Math.PI * elapsed / 500);

  // 秒针总长 = radius * 0.82，火焰占后半段（从长度 0.38 到 0.90）
  var flameStartR = radius * 0.38;  // 火焰起于秒针中点偏内
  var flameTipR = radius * 0.90;    // 火焰延伸超过秒针尖端

  var cosA = Math.cos(secondAngle);
  var sinA = Math.sin(secondAngle);

  // 秒针后端（靠近圆心侧）和尖端
  var baseX = cx + cosA * flameStartR;
  var baseY = cy + sinA * flameStartR;

  // 下垂感：火焰向后摇曳方向（逆时针 + 轻微向内）
  var swayAngle = secondAngle - 0.35;

  // 三层火焰：外→内，暗→亮
  var layers = [
    { scale: 1.0,  coreA: 0.48, edgeA: 0,   color: "#dd3300", glow: "#cc2200" },
    { scale: 0.68, coreA: 0.74, edgeA: 0.05, color: "#ff6618", glow: "#ee4400" },
    { scale: 0.38, coreA: 0.94, edgeA: 0.12, color: "#ffbb33", glow: "#ff8800" },
  ];

  for (var l = 0; l < layers.length; l++) {
    var layer = layers[l];
    var s = layer.scale;
    var a = alpha * (layer.coreA - layer.edgeA) + layer.edgeA;
    if (a <= 0.01) continue;

    // 基础宽度（火焰两侧展开的距离）
    var halfWidth = radius * (0.06 + s * 0.085);

    // 沿秒针方向分布 5 个火舌，每个火舌从秒针向外展开
    var tongues = [
      { t: 0.0,  len: halfWidth * 0.68, swayExtra: 0.12, taper: 0.8 },
      { t: 0.22, len: halfWidth * 1.0,  swayExtra: 0.18, taper: 0.6 },
      { t: 0.48, len: halfWidth * 1.0,  swayExtra: 0.06, taper: 0.35 },
      { t: 0.72, len: halfWidth * 0.72, swayExtra: -0.04, taper: 0.2 },
      { t: 0.92, len: halfWidth * 0.38, swayExtra: -0.1,  taper: 0.1 },
    ];

    // 外轮廓：依次经过各火舌的右侧外顶点、远端、左侧外顶点
    var rightPoints = [];
    var leftPoints = [];

    for (var ti = 0; ti < tongues.length; ti++) {
      var tg = tongues[ti];
      var r = flameStartR + (flameTipR - flameStartR) * tg.t;
      var px = cx + cosA * r;
      var py = cy + sinA * r;
      var len = tg.len;
      var sw = secondAngle - 0.28 * s + tg.swayExtra * (1 - s * 0.6);

      // 右侧火舌顶点
      var rTipAngle = secondAngle + 1.57 + sw * 0.35;
      var rx = px + Math.cos(rTipAngle) * len;
      var ry = py + Math.sin(rTipAngle) * len;
      rightPoints.push({ x: rx, y: ry, r: r, t: tg.t });

      // 左侧火舌顶点
      var lTipAngle = secondAngle - 1.57 + sw * 0.28;
      var lx = px + Math.cos(lTipAngle) * len;
      var ly = py + Math.sin(lTipAngle) * len;
      leftPoints.push({ x: lx, y: ly, r: r, t: tg.t });
    }

    // 远端摇曳尖角
    var distalLen = halfWidth * 0.65 * s;
    var distalX = cx + Math.cos(swayAngle) * (flameTipR + distalLen * 0.55);
    var distalY = cy + Math.sin(swayAngle) * (flameTipR + distalLen * 0.55);

    // ====== 绘制火焰外轮廓 ======
    ctx.beginPath();

    // 从秒针根部右侧出发
    ctx.moveTo(baseX + Math.cos(secondAngle + 1.57) * halfWidth * 0.25,
              baseY + Math.sin(secondAngle + 1.57) * halfWidth * 0.25);

    // 沿右侧外轮廓，连接各火舌顶点
    for (var ri = 0; ri < rightPoints.length; ri++) {
      var rp = rightPoints[ri];
      if (ri === 0) {
        ctx.lineTo(rp.x, rp.y);
      } else {
        var prevRp = rightPoints[ri - 1];
        // 右侧凸起 — 火舌间形成火焰波浪
        var midRX = (prevRp.x + rp.x) / 2 + (rp.y - prevRp.y) * 0.25;
        var midRY = (prevRp.y + rp.y) / 2 - (rp.x - prevRp.x) * 0.25;
        ctx.quadraticCurveTo(midRX, midRY, rp.x, rp.y);
      }
    }

    // 远端：从右侧末梢绕到尖角
    var lastRP = rightPoints[rightPoints.length - 1];
    var rcpx = (lastRP.x + distalX) / 2 + (distalY - lastRP.y) * 0.6;
    var rcpy = (lastRP.y + distalY) / 2 - (distalX - lastRP.x) * 0.6;
    ctx.quadraticCurveTo(rcpx, rcpy, distalX, distalY);

    // 远端绕到左侧末梢
    var firstLP = leftPoints[leftPoints.length - 1];
    var lcpx = (distalX + firstLP.x) / 2 + (firstLP.y - distalY) * 0.5;
    var lcpy = (distalY + firstLP.y) / 2 - (firstLP.x - distalX) * 0.5;
    ctx.quadraticCurveTo(lcpx, lcpy, firstLP.x, firstLP.y);

    // 沿左侧外轮廓回绕
    for (var li = leftPoints.length - 2; li >= 0; li--) {
      var lp = leftPoints[li];
      var nextLp = leftPoints[li + 1];
      var midLX = (nextLp.x + lp.x) / 2 - (lp.y - nextLp.y) * 0.25;
      var midLY = (nextLp.y + lp.y) / 2 + (lp.x - nextLp.x) * 0.25;
      ctx.quadraticCurveTo(midLX, midLY, lp.x, lp.y);
    }

    // 闭合回起点
    ctx.closePath();

    // 径向渐变：从秒针根部的白热核心向外部渐暗
    var gradStartX = cx + cosA * (flameStartR + flameTipR) * 0.58;
    var gradStartY = cy + sinA * (flameStartR + flameTipR) * 0.58;
    var grad = ctx.createRadialGradient(
      gradStartX, gradStartY, radius * 0.02,
      cx + cosA * flameTipR, cy + sinA * flameTipR, radius * (0.3 + s * 0.2)
    );
    grad.addColorStop(0,      layer.color);
    grad.addColorStop(0.35 * s + 0.15, layer.color);
    grad.addColorStop(0.62, layer.glow);
    grad.addColorStop(1, "transparent");

    ctx.globalAlpha = a;
    ctx.fillStyle = grad;
    ctx.shadowColor = layer.glow;
    ctx.shadowBlur = 8 + s * 18;
    ctx.fill();
  }

  ctx.restore();
}

function drawHand(ctx, cx, cy, angle, length, width, color, glow) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = "round";
  ctx.shadowColor = color;
  ctx.shadowBlur = glow;
  ctx.beginPath();
  ctx.moveTo(cx - Math.cos(angle) * length * 0.08, cy - Math.sin(angle) * length * 0.08);
  ctx.lineTo(cx + Math.cos(angle) * length, cy + Math.sin(angle) * length);
  ctx.stroke();
  ctx.restore();
}

function updateClockReadout() {
  if (!elements.clockReadout) return;

  const date = new Date();
  const nextReadout = formatters.clock.format(date);
  if (nextReadout === clockState.lastReadout) return;

  clockState.lastReadout = nextReadout;
  elements.clockReadout.textContent = nextReadout;
  elements.clockReadout.setAttribute("datetime", date.toTimeString().slice(0, 8));
}

function createStars(count) {
  const random = createSeededRandom(42);

  return Array.from({ length: count }, () => ({
    x: random(),
    y: random(),
    size: 0.45 + random() * 1.25,
    alpha: 0.35 + random() * 0.65,
    phase: random() * TAU,
    twinkle: 0.45 + random() * 1.4,
  }));
}

function createBackdropStars(count) {
  const random = createSeededRandom(1309);
  const tints = ["#ffffff", "#d9f7ff", "#ffe5ad", "#b7ccff"];

  return Array.from({ length: count }, () => ({
    x: random(),
    y: random(),
    size: 0.35 + random() * random() * 2.4,
    alpha: 0.22 + random() * 0.78,
    phase: random() * TAU,
    speed: 0.45 + random() * 1.9,
    tint: tints[Math.floor(random() * tints.length)],
  }));
}

function createClouds(count) {
  const random = createSeededRandom(2026);

  return Array.from({ length: count }, () => ({
    x: -0.2 + random() * 1.38,
    y: 0.12 + random() * 0.66,
    scale: 0.58 + random() * 0.72,
    speed: 0.008 + random() * 0.02,
    alpha: 0.58 + random() * 0.32,
    phase: random() * TAU,
    blobs: [
      { x: -38, y: 10, rx: 34, ry: 18 },
      { x: -12, y: -4, rx: 32, ry: 23 },
      { x: 18, y: 0, rx: 38, ry: 22 },
      { x: 48, y: 12, rx: 28, ry: 16 },
    ],
  }));
}

function createSeededRandom(seed) {
  let value = seed;

  return () => {
    value = (value * 1664525 + 1013904223) % 4294967296;
    return value / 4294967296;
  };
}

function render() {
  renderViewButtons();
  renderTitle();
  renderCalendar();
  refreshTodos();
}

function renderWeekdayRow() {
  elements.weekdayRow.replaceChildren(
    ...WEEKDAYS.map((weekday) => {
      const label = document.createElement("span");
      label.textContent = weekday;
      return label;
    }),
  );
}

function renderViewButtons() {
  const isMonth = state.view === "month";
  elements.monthViewBtn.setAttribute("aria-selected", String(isMonth));
  elements.weekViewBtn.setAttribute("aria-selected", String(!isMonth));
  elements.calendarGrid.dataset.view = state.view;
}

function renderTitle() {
  if (state.view === "month") {
    elements.periodTitle.textContent = formatters.monthTitle.format(state.cursor);
    return;
  }

  const start = startOfWeek(state.cursor);
  const end = addDays(start, 6);
  elements.periodTitle.textContent = `${formatters.shortDate.format(start)} - ${formatters.shortDate.format(end)}`;
}

function renderCalendar() {
  const dates = state.view === "month" ? getMonthDates(state.cursor) : getWeekDates(state.cursor);
  elements.calendarGrid.replaceChildren(...dates.map(createDayCell));
}

function createDayCell(date) {
  const dateKey = toDateKey(date);
  const todos = getTodos(dateKey);
  const activeTodos = todos.filter((todo) => !todo.done);
  const doneTodos = todos.filter((todo) => todo.done);
  const lunarDate = formatLunarDate(date);
  const solarTerm = getSolarTerm(date);
  const topTodo = activeTodos[0];
  const hasTodos = todos.length > 0;
  const allComplete = hasTodos && activeTodos.length === 0;

  const cell = document.createElement("button");
  cell.type = "button";
  cell.className = "day-cell";
  cell.dataset.dateKey = dateKey;

  if (state.view === "month" && date.getMonth() !== state.cursor.getMonth()) {
    cell.classList.add("is-muted");
  }

  if (isSameDay(date, new Date())) {
    cell.classList.add("is-today");
  }

  if (allComplete) {
    cell.classList.add("is-complete");
  }

  if (solarTerm) {
    cell.classList.add("has-solar-term");
    cell.style.setProperty("--term-bg", solarTerm.bg);
  }

  const status = hasTodos
    ? `${activeTodos.length} 项未完成, ${doneTodos.length} 项已完成`
    : "暂无事项";
  const dateMeta = [lunarDate, solarTerm?.name].filter(Boolean).join(" ");
  cell.setAttribute("aria-label", `${formatters.fullDate.format(date)} ${dateMeta} ${status}`);

  const head = document.createElement("div");
  head.className = "day-head";

  const dateLabel = document.createElement("span");
  dateLabel.className = "day-date";

  const solar = document.createElement("span");
  solar.className = "solar-date";
  solar.textContent = String(date.getDate());
  dateLabel.append(solar);

  if (lunarDate) {
    const lunar = document.createElement("span");
    lunar.className = "lunar-date";
    lunar.textContent = lunarDate;
    dateLabel.append(lunar);
  }

  if (solarTerm) {
    const term = document.createElement("span");
    term.className = "solar-term-name";
    term.textContent = solarTerm.name;
    dateLabel.append(term);
  }

  head.append(dateLabel);

  if (hasTodos) {
    const counts = document.createElement("span");
    counts.className = "day-counts";

    if (activeTodos.length) {
      counts.append(createCountPill("active", "未完成", activeTodos, date));
    }

    if (doneTodos.length) {
      counts.append(createCountPill("done", "已完成", doneTodos, date));
    }

    head.append(counts);
  }

  cell.append(head);

  if (!allComplete && topTodo) {
    const summary = document.createElement("span");
    summary.className = "summary-line";

    const dot = document.createElement("span");
    dot.className = "summary-dot";

    const text = document.createElement("span");
    text.className = "summary-text";
    text.textContent = topTodo.text;

    summary.append(dot, text);
    cell.append(summary);
  }

  return cell;
}

function createCountPill(type, label, todos, date) {
  const pill = document.createElement("span");
  pill.className = `count-pill is-${type}-count`;
  pill.setAttribute("aria-label", `${label} ${todos.length} 项`);

  const number = document.createElement("span");
  number.className = "count-number";
  number.textContent = String(todos.length);

  const preview = document.createElement("span");
  preview.className = "todo-preview";
  preview.setAttribute("role", "tooltip");

  const title = document.createElement("span");
  title.className = "preview-title";
  title.textContent = `${formatters.shortDate.format(date)} ${label}`;

  const list = document.createElement("span");
  list.className = "preview-list";

  todos.forEach((todo) => {
    const item = document.createElement("span");
    item.className = "preview-item";
    item.textContent = todo.text;
    list.append(item);
  });

  preview.append(title, list);
  pill.append(number, preview);
  return pill;
}

function formatLunarDate(date) {
  if (!formatters.lunar) return "";
  try {
    const parts = formatters.lunar.formatToParts(date);
    const month = parts.find((part) => part.type === "month")?.value ?? "";
    const dayValue = parts.find((part) => part.type === "day")?.value ?? "";
    const dayNumber = Number.parseInt(dayValue, 10);
    const dayName = LUNAR_DAY_NAMES[dayNumber] ?? dayValue;
    return `${month}${dayName}`;
  } catch {
    return "";
  }
}

function getSolarTerm(date) {
  const year = date.getFullYear();
  if (!SOLAR_TERM_CACHE.has(year)) {
    SOLAR_TERM_CACHE.set(year, createSolarTermMap(year));
  }

  return SOLAR_TERM_CACHE.get(year).get(toDateKey(date)) ?? null;
}

function createSolarTermMap(year) {
  const terms = new Map();

  SOLAR_TERMS.forEach((term, index) => {
    const termDate = getSolarTermDate(year, index);
    terms.set(toDateKey(termDate), term);
  });

  return terms;
}

function getSolarTermDate(year, termIndex) {
  const termMoment = new Date(
    SOLAR_TERM_BASE_UTC + SOLAR_YEAR_MS * (year - 1900) + SOLAR_TERM_INFO[termIndex] * 60000,
  );

  return new Date(termMoment.getUTCFullYear(), termMoment.getUTCMonth(), termMoment.getUTCDate());
}

function openDay(dateKey) {
  state.selectedKey = dateKey;
  state.selectedTodoId = null;
  renderDialog();

  if (!elements.dayDialog.open) {
    elements.dayDialog.showModal();
  }

  window.setTimeout(() => elements.todoInput.focus(), 0);
}

function renderDialog() {
  if (!state.selectedKey) return;

  const date = dateFromKey(state.selectedKey);
  const todos = getTodos(state.selectedKey);
  const doneCount = todos.filter((todo) => todo.done).length;

  elements.dialogDate.textContent = formatters.fullDate.format(date);
  elements.todoStatus.textContent = todos.length
    ? `${todos.length} 项 / ${doneCount} 项完成`
    : "暂无事项";
  elements.todoList.replaceChildren();

  if (!todos.length) {
    const empty = document.createElement("li");
    empty.className = "empty-state";
    empty.textContent = "暂无事项";
    elements.todoList.append(empty);
    return;
  }

  todos.forEach((todo, index) => {
    elements.todoList.append(createTodoItem(todo, index, todos.length));
  });
}

function createTodoItem(todo, index, total) {
  const item = document.createElement("li");
  item.className = "todo-item";
  item.dataset.id = todo.id;
  item.draggable = true;

  if (todo.done) item.classList.add("is-done");
  if (todo.id === state.selectedTodoId) item.classList.add("is-selected");

  const dragHandle = makeIconButton("grip", "拖动排序", "drag");
  dragHandle.classList.add("drag-handle");

  const checkbox = document.createElement("input");
  checkbox.className = "todo-check";
  checkbox.type = "checkbox";
  checkbox.checked = todo.done;
  checkbox.dataset.action = "toggle";
  checkbox.setAttribute("aria-label", todo.done ? "标记未完成" : "标记完成");

  const text = document.createElement("span");
  text.className = "todo-text";
  text.textContent = todo.text;

  const actions = document.createElement("div");
  actions.className = "item-actions";
  actions.append(
    makeIconButton("up", "上移", "up", index === 0),
    makeIconButton("down", "下移", "down", index === total - 1),
    makeIconButton("trash", "删除", "delete", false, "danger-button"),
  );

  item.append(dragHandle, checkbox, text, actions);
  return item;
}

function makeIconButton(iconName, label, action, disabled = false, extraClass = "") {
  const button = document.createElement("button");
  button.type = "button";
  button.className = `icon-button ${extraClass}`.trim();
  button.dataset.action = action;
  button.disabled = disabled;
  button.title = label;
  button.setAttribute("aria-label", label);
  button.innerHTML = icons[iconName];
  return button;
}

function handleTodoClick(event) {
  const item = event.target.closest(".todo-item");
  if (!item) return;

  state.selectedTodoId = item.dataset.id;

  const actionButton = event.target.closest("[data-action]");
  const action = actionButton?.dataset.action;

  if (action === "up") {
    moveTodo(item.dataset.id, -1);
    return;
  }

  if (action === "down") {
    moveTodo(item.dataset.id, 1);
    return;
  }

  if (action === "delete") {
    deleteTodo(item.dataset.id);
    return;
  }

  if (action === "toggle") {
    return;
  }

  renderDialog();
}

function handleTodoChange(event) {
  const checkbox = event.target.closest('[data-action="toggle"]');
  if (!checkbox) return;

  const item = checkbox.closest(".todo-item");
  setTodoDone(item.dataset.id, checkbox.checked);
}

function handleTodoPointerDown(event) {
  const handle = event.target.closest(".drag-handle");
  state.dragArmedId = handle?.closest(".todo-item")?.dataset.id ?? null;
}

function handleDragStart(event) {
  const item = event.target.closest(".todo-item");
  if (!item || state.dragArmedId !== item.dataset.id) {
    event.preventDefault();
    return;
  }

  state.draggedId = item.dataset.id;
  state.selectedTodoId = item.dataset.id;
  item.classList.add("is-dragging");
  event.dataTransfer.effectAllowed = "move";
  event.dataTransfer.setData("text/plain", item.dataset.id);
}

function handleDragOver(event) {
  if (!state.draggedId) return;

  const item = event.target.closest(".todo-item");
  if (!item || item.dataset.id === state.draggedId) return;

  event.preventDefault();
  clearDropHints();

  const rect = item.getBoundingClientRect();
  const after = event.clientY > rect.top + rect.height / 2;
  item.classList.add(after ? "drop-after" : "drop-before");
}

function handleDragLeave(event) {
  const item = event.target.closest(".todo-item");
  if (!item || item.contains(event.relatedTarget)) return;
  item.classList.remove("drop-before", "drop-after");
}

function handleDrop(event) {
  if (!state.draggedId) return;

  const item = event.target.closest(".todo-item");
  if (!item || item.dataset.id === state.draggedId) return;

  event.preventDefault();
  const rect = item.getBoundingClientRect();
  const after = event.clientY > rect.top + rect.height / 2;
  reorderTodo(state.draggedId, item.dataset.id, after);
  clearDragState();
}

function clearDragState() {
  state.draggedId = null;
  state.dragArmedId = null;
  clearDropHints();
  elements.todoList.querySelectorAll(".is-dragging").forEach((item) => item.classList.remove("is-dragging"));
}

function clearDropHints() {
  elements.todoList
    .querySelectorAll(".drop-before, .drop-after")
    .forEach((item) => item.classList.remove("drop-before", "drop-after"));
}

function addTodo() {
  const text = elements.todoInput.value.trim();
  if (!text || !state.selectedKey) return;

  const todos = getTodos(state.selectedKey);
  const activeTodos = todos.filter((todo) => !todo.done);
  const doneTodos = todos.filter((todo) => todo.done);
  const newTodo = {
    id: createId(),
    text,
    done: false,
    createdAt: Date.now(),
  };

  state.selectedTodoId = newTodo.id;
  commitTodos([...activeTodos, newTodo, ...doneTodos]);
  elements.todoInput.value = "";
  elements.todoInput.focus();
}

function setTodoDone(todoId, done) {
  const todos = getTodos(state.selectedKey);
  const index = todos.findIndex((todo) => todo.id === todoId);
  if (index === -1) return;

  const [todo] = todos.splice(index, 1);
  todo.done = done;

  if (done) {
    todos.push(todo);
  } else {
    const firstDoneIndex = todos.findIndex((item) => item.done);
    if (firstDoneIndex === -1) {
      todos.push(todo);
    } else {
      todos.splice(firstDoneIndex, 0, todo);
    }
  }

  state.selectedTodoId = todoId;
  commitTodos(todos);
}

function moveTodo(todoId, direction) {
  const todos = getTodos(state.selectedKey);
  const index = todos.findIndex((todo) => todo.id === todoId);
  const nextIndex = index + direction;
  if (index === -1 || nextIndex < 0 || nextIndex >= todos.length) return;

  const [todo] = todos.splice(index, 1);
  todos.splice(nextIndex, 0, todo);
  state.selectedTodoId = todoId;
  commitTodos(todos);
}

function reorderTodo(draggedId, targetId, afterTarget) {
  const todos = getTodos(state.selectedKey);
  const draggedIndex = todos.findIndex((todo) => todo.id === draggedId);
  if (draggedIndex === -1) return;

  const [dragged] = todos.splice(draggedIndex, 1);
  const targetIndex = todos.findIndex((todo) => todo.id === targetId);
  if (targetIndex === -1) return;

  todos.splice(targetIndex + (afterTarget ? 1 : 0), 0, dragged);
  state.selectedTodoId = draggedId;
  commitTodos(todos);
}

function deleteTodo(todoId) {
  const todos = getTodos(state.selectedKey);
  const index = todos.findIndex((todo) => todo.id === todoId);
  if (index === -1) return;

  todos.splice(index, 1);
  state.selectedTodoId = todos[Math.min(index, todos.length - 1)]?.id ?? null;
  commitTodos(todos);
}

function commitTodos(todos) {
  setTodos(state.selectedKey, todos);
  renderCalendar();
  renderDialog();
}

function getTodos(dateKey) {
  return state.store[dateKey]?.todos ?? [];
}

function setTodos(dateKey, todos) {
  if (!dateKey) return;

  if (todos.length) {
    state.store[dateKey] = { todos };
  } else {
    delete state.store[dateKey];
  }

  saveTodos();
}

function normalizeTodoStore(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};

  return Object.fromEntries(
    Object.entries(raw).map(([dateKey, day]) => [
      dateKey,
      {
        todos: Array.isArray(day?.todos)
          ? day.todos
              .filter((todo) => typeof todo?.text === "string" && todo.text.trim())
              .map((todo) => ({
                id: String(todo.id || createId()),
                text: todo.text.trim(),
                done: Boolean(todo.done),
                createdAt: Number(todo.createdAt) || Date.now(),
              }))
          : [],
      },
    ]),
  );
}

async function loadTodos(startAt, endAt) {
  // 优先从服务端按日期范围加载
  try {
    var params = "userId=" + encodeURIComponent(authState.userId);
    if (startAt) params += "&startAt=" + encodeURIComponent(startAt);
    if (endAt) params += "&endAt=" + encodeURIComponent(endAt);
    var res = await apiGet("/todos?" + params);
    if (res.ok && res.data && typeof res.data.todos === "object") {
      return normalizeTodoStore(res.data.todos);
    }
  } catch (err) {
    if (err.message === "SESSION_EXPIRED") throw err;
    console.warn("[loadTodos] 从服务端加载失败:", err);
  }

  // 降级：从 localStorage 加载（返回全量，不按范围过滤）
  try {
    var key = getTodoStorageKey();
    var parsed = JSON.parse(localStorage.getItem(key) || "{}");
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      return normalizeTodoStore(parsed);
    }
  } catch (_) {}

  return {};
}

function getViewDateRange() {
  if (state.view === "month") {
    var monthStart = new Date(state.cursor.getFullYear(), state.cursor.getMonth(), 1);
    var monthEnd = new Date(state.cursor.getFullYear(), state.cursor.getMonth() + 1, 0);
    return { startAt: toDateKey(monthStart), endAt: toDateKey(monthEnd) };
  }
  // week view: Monday - Sunday
  var start = startOfWeek(state.cursor);
  var end = addDays(start, 6);
  return { startAt: toDateKey(start), endAt: toDateKey(end) };
}

async function refreshTodos() {
  var range = getViewDateRange();
  var data = await loadTodos(range.startAt, range.endAt);
  if (data && Object.keys(data).length > 0) {
    // 合并：服务端数据覆写本地缓存对应日期
    Object.assign(state.store, data);
    renderCalendar();
  }
}

function saveTodos() {
  // 同步写入 localStorage 作为本地备份（无延迟）
  try {
    localStorage.setItem(getTodoStorageKey(), JSON.stringify(state.store));
  } catch (_) {}

  // 异步同步到服务端（fire-and-forget，不影响 UI）
  apiPost("/todos", { userId: authState.userId, todos: state.store }).catch(function (err) {
    if (err.message !== "SESSION_EXPIRED") {
      console.warn("[saveTodos] 同步到服务端失败:", err);
    }
  });
}

function shiftPeriod(direction) {
  state.cursor =
    state.view === "month" ? addMonths(state.cursor, direction) : addDays(state.cursor, direction * 7);
  render();
}

function getMonthDates(date) {
  const monthStart = new Date(date.getFullYear(), date.getMonth(), 1);
  const monthEnd = new Date(date.getFullYear(), date.getMonth() + 1, 0);
  const gridStart = startOfWeek(monthStart);
  const gridEnd = endOfWeek(monthEnd);
  const dates = [];

  for (let cursor = gridStart; cursor <= gridEnd; cursor = addDays(cursor, 1)) {
    dates.push(cursor);
  }

  return dates;
}

function getWeekDates(date) {
  const weekStart = startOfWeek(date);
  return Array.from({ length: 7 }, (_, index) => addDays(weekStart, index));
}

function startOfWeek(date) {
  const value = startOfDay(date);
  const day = value.getDay();
  const offset = (day + 6) % 7;
  value.setDate(value.getDate() - offset);
  return value;
}

function endOfWeek(date) {
  return addDays(startOfWeek(date), 6);
}

function startOfDay(date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function addDays(date, amount) {
  const next = new Date(date);
  next.setDate(next.getDate() + amount);
  return next;
}

function addMonths(date, amount) {
  return new Date(date.getFullYear(), date.getMonth() + amount, 1);
}

function isSameDay(left, right) {
  return toDateKey(left) === toDateKey(right);
}

function toDateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function dateFromKey(dateKey) {
  const [year, month, day] = dateKey.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function createId() {
  if (window.crypto?.randomUUID) return window.crypto.randomUUID();
  return `todo-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

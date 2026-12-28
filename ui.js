/* ============================================================
   AURELIA CHESS — UI Controller, Animations & Interactions
   Click & Drag-and-Drop, Review History, Victory Particles,
   Settings Persistence, Audio Feedback & Responsive Controls.
   ============================================================ */
(function (global) {
  'use strict';

  const STORAGE_KEY = 'aurelia_chess_settings_v1';
  const GAME_STORAGE_KEY = 'aurelia_chess_game_v1';
  const PROFILE_STORAGE_KEY = 'aurelia_chess_profile_v1';
  const FILES = global.ChessConstants.FILES;

  const DEFAULT_SETTINGS = {
    appearance: 'light', // 'light' | 'dark'
    sound: true,
    volume: 75,
    hints: true,
    coords: true,
    animations: true,
    autoQueen: false,
    boardTheme: 'walnut'
  };

  const DEFAULT_PROFILE = {
    v: 1,
    coins: 100,
    xp: 0,
    wins: 0,
    losses: 0,
    draws: 0,
    streak: 0,
    bestStreak: 0
  };

  const LEVELS = [
    { level: 1, title: 'Novice', minXp: 0 },
    { level: 2, title: 'Pawn', minXp: 100 },
    { level: 3, title: 'Apprentice', minXp: 240 },
    { level: 4, title: 'Knight', minXp: 420 },
    { level: 5, title: 'Bishop', minXp: 650 },
    { level: 6, title: 'Rook', minXp: 950 },
    { level: 7, title: 'Tactician', minXp: 1320 },
    { level: 8, title: 'Strategist', minXp: 1780 },
    { level: 9, title: 'Master', minXp: 2350 },
    { level: 10, title: 'Grandmaster', minXp: 3050 }
  ];

  const COIN_REWARDS = {
    ai: {
      easy: { win: 30, loss: -10, draw: 10, winXp: 60, lossXp: 15, drawXp: 30 },
      medium: { win: 50, loss: -20, draw: 15, winXp: 100, lossXp: 20, drawXp: 45 },
      hard: { win: 80, loss: -30, draw: 25, winXp: 160, lossXp: 25, drawXp: 65 }
    },
    pvp: {
      win: 25,
      draw: 10,
      winXp: 40,
      drawXp: 25
    }
  };

  const state = {
    engine: new global.ChessEngine(),
    // Menu selection (NEVER overwrites an active/saved match until Play Now is clicked)
    menuMode: 'ai',
    menuDifficulty: 'medium',
    menuColorPref: 'w',
    // Active match settings
    mode: 'ai',          // 'ai' | 'pvp'
    difficulty: 'medium', // 'easy' | 'medium' | 'hard'
    playerColorPref: 'w', // 'w' | 'b' | 'random'
    humanColor: 'w',      // resolved color in AI mode
    flipped: false,
    selected: null,       // { r, c }
    legalForSelected: [],
    viewPly: null,        // null = live, number = reviewing snapshot ply
    gameStarted: false,
    gameOver: false,
    resultModalShown: false,
    rewardApplied: false,
    lastReward: null,
    profileBeforeReward: null,
    victoryTimer: null,
    aiThinking: false,
    aiTimer: null,
    pendingPromotion: null, // { fromR, fromC, toR, toC }
    settings: loadSettings(),
    profile: loadProfile(),
    // Timer
    elapsedSec: 0,
    clockInterval: null,
    // Drag
    drag: null,
    // Confetti
    confettiRAF: null,
    confettiParticles: []
  };

  const el = {};

  function $(id) {
    return document.getElementById(id);
  }

  function cacheElements() {
    el.menuScreen = $('menu-screen');
    el.gameScreen = $('game-screen');
    el.btnMenuPlay = $('btn-menu-play');
    el.btnMenuResume = $('btn-menu-resume');
    el.btnMenuResumeTitle = $('btn-menu-resume-title');
    el.btnMenuResumeMeta = $('btn-menu-resume-meta');
    el.btnMenuLevels = $('btn-menu-levels');
    el.btnOpenLevels = $('btn-open-levels');
    el.btnMenuSettings = $('btn-menu-settings');
    el.menuAiOptions = $('menu-ai-options');
    el.menuDiffGroup = $('menu-difficulty-group');
    el.menuColorGroup = $('menu-color-group');
    el.menuLevelNum = $('menu-level-num');
    el.menuLevelTitle = $('menu-level-title');
    el.menuXpText = $('menu-xp-text');
    el.menuXpBar = $('menu-xp-bar');
    el.menuCoinVal = $('menu-coin-val');

    el.btnBackMenu = $('btn-back-menu');
    el.headerModePill = $('header-mode-pill');
    el.headerLevelVal = $('header-level-val');
    el.headerCoinVal = $('header-coin-val');
    el.turnIndicator = $('turn-indicator');
    el.turnText = $('turn-text');
    el.btnSoundToggle = $('btn-sound-toggle');
    el.iconSoundOn = $('icon-sound-on');
    el.iconSoundOff = $('icon-sound-off');
    el.btnFlipBoard = $('btn-flip-board');
    el.btnOpenSettings = $('btn-open-settings');

    el.board = $('board');
    el.dragLayer = $('drag-layer');
    el.reviewBanner = $('review-banner');
    el.reviewBannerText = $('review-banner-text');
    el.btnJumpLive = $('btn-jump-live');

    el.playerTop = $('player-top');
    el.playerTopAvatar = $('player-top-avatar');
    el.playerTopName = $('player-top-name');
    el.playerTopBadge = $('player-top-badge');
    el.playerTopThinking = $('player-top-thinking');
    el.playerTopCaptured = $('player-top-captured');
    el.playerTopAdv = $('player-top-adv');
    el.playerTopTurn = $('player-top-turn');

    el.playerBottom = $('player-bottom');
    el.playerBottomAvatar = $('player-bottom-avatar');
    el.playerBottomName = $('player-bottom-name');
    el.playerBottomBadge = $('player-bottom-badge');
    el.playerBottomThinking = $('player-bottom-thinking');
    el.playerBottomCaptured = $('player-bottom-captured');
    el.playerBottomAdv = $('player-bottom-adv');
    el.playerBottomTurn = $('player-bottom-turn');

    el.gameClock = $('game-clock');
    el.statusHeadline = $('status-headline');
    el.statusSubline = $('status-subline');
    el.moveHistory = $('move-history');
    el.btnHistStart = $('btn-hist-start');
    el.btnHistPrev = $('btn-hist-prev');
    el.btnHistNext = $('btn-hist-next');
    el.btnHistEnd = $('btn-hist-end');

    el.btnUndo = $('btn-undo');
    el.btnRestart = $('btn-restart');
    el.btnNewGame = $('btn-new-game');
    el.btnShowResult = $('btn-show-result');
    el.btnMUndo = $('btn-m-undo');
    el.btnMRestart = $('btn-m-restart');
    el.btnMNew = $('btn-m-new');

    el.promoModal = $('promotion-modal');
    el.promoChoices = $('promotion-choices');
    el.btnPromoCancel = $('btn-promo-cancel');

    el.settingsModal = $('settings-modal');
    el.btnCloseSettings = $('btn-close-settings');
    el.btnSettingsDone = $('btn-settings-done');
    el.optAppearance = $('opt-appearance');
    el.optSound = $('opt-sound');
    el.optVolume = $('opt-volume');
    el.optVolumeVal = $('opt-volume-val');
    el.optHints = $('opt-hints');
    el.optCoords = $('opt-coords');
    el.optAnim = $('opt-anim');
    el.optAutoQueen = $('opt-autoqueen');
    el.optBoardTheme = $('opt-board-theme');

    el.levelsModal = $('levels-modal');
    el.btnCloseLevels = $('btn-close-levels');
    el.btnLevelsDone = $('btn-levels-done');
    el.lvlModalLevel = $('lvl-modal-level');
    el.lvlModalRank = $('lvl-modal-rank');
    el.lvlModalCoins = $('lvl-modal-coins');
    el.lvlModalRecord = $('lvl-modal-record');
    el.levelsList = $('levels-list');

    el.victoryModal = $('victory-modal');
    el.victoryEmblem = $('victory-emblem');
    el.victoryEyebrow = $('victory-eyebrow');
    el.victoryTitle = $('victory-title');
    el.victorySubtitle = $('victory-subtitle');
    el.rewardLevelup = $('reward-levelup');
    el.rewardCoinsChip = $('reward-coins-chip');
    el.rewardXpChip = $('reward-xp-chip');
    el.victoryLevelLabel = $('victory-level-label');
    el.victoryXpBar = $('victory-xp-bar');
    el.victoryXpText = $('victory-xp-text');
    el.statMoves = $('stat-moves');
    el.statCaptures = $('stat-captures');
    el.statTime = $('stat-time');
    el.btnVictoryRematch = $('btn-victory-rematch');
    el.btnVictoryReview = $('btn-victory-review');
    el.btnVictoryMenu = $('btn-victory-menu');
    el.victoryCanvas = $('victory-canvas');

    el.toast = $('toast');
  }

  function loadSettings() {
    try {
      const raw = global.localStorage.getItem(STORAGE_KEY);
      if (!raw) return { ...DEFAULT_SETTINGS };
      const parsed = JSON.parse(raw);
      const merged = { ...DEFAULT_SETTINGS, ...parsed };
      if (merged.appearance !== 'light' && merged.appearance !== 'dark') {
        merged.appearance = 'light';
      }
      return merged;
    } catch (_) {
      return { ...DEFAULT_SETTINGS };
    }
  }

  function saveSettings() {
    try {
      global.localStorage.setItem(STORAGE_KEY, JSON.stringify(state.settings));
    } catch (_) {}
  }

  function loadProfile() {
    try {
      const raw = global.localStorage.getItem(PROFILE_STORAGE_KEY);
      if (!raw) return { ...DEFAULT_PROFILE };
      const d = JSON.parse(raw);
      return {
        v: 1,
        coins: Math.max(0, parseInt(d.coins, 10) || 0),
        xp: Math.max(0, parseInt(d.xp, 10) || 0),
        wins: Math.max(0, parseInt(d.wins, 10) || 0),
        losses: Math.max(0, parseInt(d.losses, 10) || 0),
        draws: Math.max(0, parseInt(d.draws, 10) || 0),
        streak: Math.max(0, parseInt(d.streak, 10) || 0),
        bestStreak: Math.max(0, parseInt(d.bestStreak, 10) || 0)
      };
    } catch (_) {
      return { ...DEFAULT_PROFILE };
    }
  }

  function saveProfile() {
    try {
      global.localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(state.profile));
    } catch (_) {}
  }

  function getLevelInfo(xp) {
    const safeXp = Math.max(0, xp || 0);
    let current = LEVELS[0];
    for (let i = 0; i < LEVELS.length; i++) {
      if (safeXp >= LEVELS[i].minXp) {
        current = LEVELS[i];
      }
    }
    if (current.level < LEVELS.length) {
      const next = LEVELS[current.level];
      const span = next.minXp - current.minXp;
      const into = safeXp - current.minXp;
      return {
        level: current.level,
        title: current.title,
        minXp: current.minXp,
        nextXp: next.minXp,
        into,
        span,
        pct: Math.max(0, Math.min(100, Math.round((into / span) * 100))),
        isMax: false
      };
    }
    // Dynamic levels past Grandmaster (every +800 XP)
    const extraXp = safeXp - current.minXp;
    const extraLvls = Math.floor(extraXp / 800);
    const level = current.level + extraLvls;
    const minXp = current.minXp + extraLvls * 800;
    const into = safeXp - minXp;
    return {
      level,
      title: extraLvls > 0 ? 'Legend' : current.title,
      minXp,
      nextXp: minXp + 800,
      into,
      span: 800,
      pct: Math.max(0, Math.min(100, Math.round((into / 800) * 100))),
      isMax: false
    };
  }

  function renderProfileUI() {
    const info = getLevelInfo(state.profile.xp);
    if (el.menuLevelNum) el.menuLevelNum.textContent = String(info.level);
    if (el.menuLevelTitle) el.menuLevelTitle.textContent = info.title;
    if (el.menuXpText) el.menuXpText.textContent = `${info.into} / ${info.span} XP`;
    if (el.menuXpBar) el.menuXpBar.style.width = `${info.pct}%`;
    if (el.menuCoinVal) el.menuCoinVal.textContent = String(state.profile.coins);

    if (el.headerLevelVal) el.headerLevelVal.textContent = `Lv.${info.level}`;
    if (el.headerCoinVal) el.headerCoinVal.textContent = String(state.profile.coins);
  }

  function renderLevelsModal() {
    const info = getLevelInfo(state.profile.xp);
    el.lvlModalLevel.textContent = `Lv. ${info.level}`;
    el.lvlModalRank.textContent = info.title;
    el.lvlModalCoins.textContent = String(state.profile.coins);
    el.lvlModalRecord.textContent = `${state.profile.wins}-${state.profile.losses}-${state.profile.draws}`;

    const frag = document.createDocumentFragment();
    for (const lv of LEVELS) {
      const row = document.createElement('div');
      const isCurrent = info.level === lv.level;
      const isReached = info.level > lv.level;
      row.className = `level-row${isReached ? ' reached' : ''}${isCurrent ? ' current' : ''}`;

      const badge = document.createElement('span');
      badge.className = 'level-row-num';
      badge.textContent = String(lv.level);

      const meta = document.createElement('div');
      meta.className = 'level-row-info';
      const title = document.createElement('strong');
      title.textContent = lv.title;
      const req = document.createElement('span');
      req.textContent = `${lv.minXp} XP`;
      meta.appendChild(title);
      meta.appendChild(req);

      const status = document.createElement('span');
      status.className = 'level-row-status';
      status.textContent = isCurrent ? 'Current' : isReached ? 'Unlocked' : 'Locked';

      row.appendChild(badge);
      row.appendChild(meta);
      row.appendChild(status);
      frag.appendChild(row);
    }

    el.levelsList.innerHTML = '';
    el.levelsList.appendChild(frag);
  }

  function applyMatchRewards(status) {
    if (state.rewardApplied) return state.lastReward;
    state.profileBeforeReward = { ...state.profile };
    const beforeInfo = getLevelInfo(state.profile.xp);
    let coinDelta = 0;
    let xpGain = 0;

    if (state.mode === 'ai') {
      const table = COIN_REWARDS.ai[state.difficulty] || COIN_REWARDS.ai.medium;
      if (status.result === 'draw') {
        coinDelta = table.draw;
        xpGain = table.drawXp;
        state.profile.draws++;
        state.profile.streak = 0;
      } else if (status.winner === state.humanColor) {
        coinDelta = table.win;
        xpGain = table.winXp;
        state.profile.wins++;
        state.profile.streak++;
        if (state.profile.streak > state.profile.bestStreak) {
          state.profile.bestStreak = state.profile.streak;
        }
      } else {
        coinDelta = table.loss; // negative
        xpGain = table.lossXp;
        state.profile.losses++;
        state.profile.streak = 0;
      }
    } else {
      if (status.result === 'draw') {
        coinDelta = COIN_REWARDS.pvp.draw;
        xpGain = COIN_REWARDS.pvp.drawXp;
        state.profile.draws++;
      } else {
        coinDelta = COIN_REWARDS.pvp.win;
        xpGain = COIN_REWARDS.pvp.winXp;
        state.profile.wins++;
      }
    }

    const oldCoins = state.profile.coins;
    state.profile.coins = Math.max(0, oldCoins + coinDelta);
    const actualCoinDelta = state.profile.coins - oldCoins;
    state.profile.xp += xpGain;
    saveProfile();

    const afterInfo = getLevelInfo(state.profile.xp);
    const reward = {
      coinDelta: actualCoinDelta,
      xpGain,
      leveledUp: afterInfo.level > beforeInfo.level,
      oldLevel: beforeInfo.level,
      newLevel: afterInfo.level,
      afterInfo
    };
    state.rewardApplied = true;
    state.lastReward = reward;
    renderProfileUI();
    return reward;
  }

  function revertMatchRewards() {
    if (!state.rewardApplied) return;
    if (state.profileBeforeReward) {
      state.profile = { ...state.profileBeforeReward };
      saveProfile();
    }
    state.profileBeforeReward = null;
    state.rewardApplied = false;
    state.lastReward = null;
    renderProfileUI();
  }

  function cancelVictoryModal() {
    if (state.victoryTimer) {
      clearTimeout(state.victoryTimer);
      state.victoryTimer = null;
    }
  }

  function clearSavedGame() {
    try {
      global.localStorage.removeItem(GAME_STORAGE_KEY);
    } catch (_) {}
  }

  function saveGameState() {
    try {
      if (!state.gameStarted || state.gameOver || state.engine.history.length === 0) {
        clearSavedGame();
        return;
      }
      const payload = {
        v: 1,
        mode: state.mode,
        difficulty: state.difficulty,
        playerColorPref: state.playerColorPref,
        humanColor: state.humanColor,
        flipped: state.flipped,
        elapsedSec: state.elapsedSec,
        moves: state.engine.history.map((m) => m.uci),
        updatedAt: Date.now()
      };
      global.localStorage.setItem(GAME_STORAGE_KEY, JSON.stringify(payload));
    } catch (_) {}
  }

  function syncMenuControls() {
    document.querySelectorAll('.mode-card').forEach((c) => {
      const selected = c.dataset.mode === state.menuMode;
      c.classList.toggle('selected', selected);
      c.setAttribute('aria-checked', selected ? 'true' : 'false');
    });
    el.menuAiOptions.classList.toggle('hidden', state.menuMode !== 'ai');

    el.menuDiffGroup.querySelectorAll('.seg-btn').forEach((b) => {
      b.classList.toggle('selected', b.dataset.difficulty === state.menuDifficulty);
    });
    el.menuColorGroup.querySelectorAll('.seg-btn').forEach((b) => {
      b.classList.toggle('selected', b.dataset.color === state.menuColorPref);
    });
  }

  function updateResumeButton() {
    const canResume = state.gameStarted && !state.gameOver && state.engine.history.length > 0;
    el.btnMenuResume.classList.toggle('hidden', !canResume);
    if (!canResume || !el.btnMenuResumeMeta) return;
    const movesCount = Math.ceil(state.engine.history.length / 2);
    if (state.mode === 'ai') {
      const lvl = state.difficulty.charAt(0).toUpperCase() + state.difficulty.slice(1);
      const col = state.humanColor === 'w' ? 'White' : 'Black';
      el.btnMenuResumeMeta.textContent = `vs AI · ${lvl} (${col}) · Move ${movesCount}`;
    } else {
      el.btnMenuResumeMeta.textContent = `Player vs Player · Move ${movesCount}`;
    }
  }

  function loadSavedGame() {
    try {
      const raw = global.localStorage.getItem(GAME_STORAGE_KEY);
      if (!raw) return false;
      const data = JSON.parse(raw);
      if (!data || data.v !== 1 || !Array.isArray(data.moves) || data.moves.length === 0) {
        clearSavedGame();
        return false;
      }
      const validModes = ['ai', 'pvp'];
      const validDiffs = ['easy', 'medium', 'hard'];
      const validColorPrefs = ['w', 'b', 'random'];
      const validColors = ['w', 'b'];
      if (
        !validModes.includes(data.mode) ||
        !validDiffs.includes(data.difficulty) ||
        !validColorPrefs.includes(data.playerColorPref) ||
        !validColors.includes(data.humanColor)
      ) {
        clearSavedGame();
        return false;
      }

      const restored = new global.ChessEngine();
      for (const uci of data.moves) {
        if (typeof uci !== 'string' || !restored.moveUCI(uci)) {
          clearSavedGame();
          return false;
        }
      }

      if (restored.getStatus().over) {
        clearSavedGame();
        return false;
      }

      state.engine = restored;
      state.mode = data.mode;
      state.difficulty = data.difficulty;
      state.playerColorPref = data.playerColorPref;
      state.humanColor = data.humanColor;
      state.flipped = Boolean(data.flipped);
      state.elapsedSec = Math.max(0, parseInt(data.elapsedSec, 10) || 0);
      state.selected = null;
      state.legalForSelected = [];
      state.viewPly = null;
      state.pendingPromotion = null;
      state.gameStarted = true;
      state.gameOver = false;
      state.resultModalShown = false;
      state.rewardApplied = false;
      state.lastReward = null;
      state.profileBeforeReward = null;

      // Sync menu controls to match the saved game on initial load
      state.menuMode = data.mode;
      state.menuDifficulty = data.difficulty;
      state.menuColorPref = data.playerColorPref;
      syncMenuControls();
      return true;
    } catch (_) {
      clearSavedGame();
      return false;
    }
  }

  function resumeSavedGame() {
    // Always restore strictly from saved match snapshot so menu selections never override it
    const loadedFromStorage = loadSavedGame();
    if (!loadedFromStorage && !(state.gameStarted && !state.gameOver)) {
      updateResumeButton();
      return;
    }
    showGameScreen();
    startClock();
    renderAll();
    if (state.mode === 'ai' && !state.gameOver && state.engine.turn !== state.humanColor) {
      scheduleAIMove();
    }
  }

  function applySettings() {
    const isDark = state.settings.appearance === 'dark';
    document.body.classList.toggle('theme-dark', isDark);
    document.body.classList.toggle('theme-light', !isDark);

    const themeMeta = document.querySelector?.('meta[name="theme-color"]');
    if (themeMeta) {
      themeMeta.setAttribute('content', isDark ? '#0b0e14' : '#f5f0e6');
    }

    global.ChessAudio.setEnabled(state.settings.sound);
    global.ChessAudio.setVolume(state.settings.volume / 100);
    document.body.setAttribute('data-board', state.settings.boardTheme);

    el.iconSoundOn.classList.toggle('hidden', !state.settings.sound);
    el.iconSoundOff.classList.toggle('hidden', state.settings.sound);

    // Sync settings modal inputs
    if (el.optAppearance) {
      el.optAppearance.querySelectorAll('.seg-btn').forEach((btn) => {
        btn.classList.toggle('selected', btn.dataset.appearance === state.settings.appearance);
      });
    }
    el.optSound.checked = state.settings.sound;
    el.optVolume.value = state.settings.volume;
    el.optVolumeVal.textContent = `${state.settings.volume}%`;
    el.optHints.checked = state.settings.hints;
    el.optCoords.checked = state.settings.coords;
    el.optAnim.checked = state.settings.animations;
    el.optAutoQueen.checked = state.settings.autoQueen;

    el.optBoardTheme.querySelectorAll('.theme-swatch').forEach((btn) => {
      btn.classList.toggle('selected', btn.dataset.board === state.settings.boardTheme);
    });
  }

  let toastTimer = null;
  function showToast(msg) {
    el.toast.textContent = msg;
    el.toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.toast.classList.remove('show');
    }, 2200);
  }

  function formatTime(sec) {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  function startClock() {
    stopClock();
    el.gameClock.textContent = formatTime(state.elapsedSec);
    state.clockInterval = setInterval(() => {
      if (!state.gameOver && state.gameStarted && state.engine.history.length > 0) {
        state.elapsedSec++;
        el.gameClock.textContent = formatTime(state.elapsedSec);
      }
    }, 1000);
  }

  function stopClock() {
    if (state.clockInterval) {
      clearInterval(state.clockInterval);
      state.clockInterval = null;
    }
  }

  function cancelAI() {
    if (state.aiTimer) {
      clearTimeout(state.aiTimer);
      state.aiTimer = null;
    }
    state.aiThinking = false;
  }

  function isLiveView() {
    return state.viewPly === null;
  }

  function isHumanTurn() {
    if (state.gameOver || !isLiveView() || state.aiThinking) return false;
    if (state.mode === 'pvp') return true;
    return state.engine.turn === state.humanColor;
  }

  // ==================== SCREEN & MATCH FLOW ====================
  function showMenu() {
    cancelAI();
    cancelVictoryModal();
    stopConfetti();
    el.promoModal.classList.add('hidden');
    el.victoryModal.classList.add('hidden');
    el.levelsModal.classList.add('hidden');
    el.menuScreen.classList.add('active');
    el.gameScreen.classList.remove('active');
    renderProfileUI();
    updateResumeButton();
  }

  function showGameScreen() {
    el.menuScreen.classList.remove('active');
    el.gameScreen.classList.add('active');
  }

  function startNewGame() {
    cancelAI();
    cancelVictoryModal();
    stopConfetti();
    state.engine.reset();
    // Commit menu selections into active game state
    state.mode = state.menuMode;
    state.difficulty = state.menuDifficulty;
    state.playerColorPref = state.menuColorPref;

    state.selected = null;
    state.legalForSelected = [];
    state.viewPly = null;
    state.pendingPromotion = null;
    state.gameStarted = true;
    state.gameOver = false;
    state.resultModalShown = false;
    state.rewardApplied = false;
    state.lastReward = null;
    state.profileBeforeReward = null;
    state.elapsedSec = 0;

    if (state.mode === 'ai') {
      if (state.playerColorPref === 'random') {
        state.humanColor = Math.random() < 0.5 ? 'w' : 'b';
      } else {
        state.humanColor = state.playerColorPref;
      }
      state.flipped = state.humanColor === 'b';
    } else {
      state.humanColor = 'w';
      state.flipped = false;
    }

    el.promoModal.classList.add('hidden');
    el.victoryModal.classList.add('hidden');
    el.btnShowResult.classList.add('hidden');
    clearSavedGame();

    showGameScreen();
    startClock();
    renderAll();

    if (state.mode === 'ai' && state.humanColor === 'b') {
      showToast('You are playing as Black');
      scheduleAIMove();
    } else if (state.mode === 'ai' && state.playerColorPref === 'random') {
      showToast(`Playing as ${state.humanColor === 'w' ? 'White' : 'Black'}`);
    }
  }

  function restartMatch() {
    global.ChessAudio.playClick();
    cancelAI();
    cancelVictoryModal();
    stopConfetti();
    state.engine.reset();
    state.selected = null;
    state.legalForSelected = [];
    state.viewPly = null;
    state.pendingPromotion = null;
    state.gameOver = false;
    state.resultModalShown = false;
    state.rewardApplied = false;
    state.lastReward = null;
    state.profileBeforeReward = null;
    state.elapsedSec = 0;

    el.promoModal.classList.add('hidden');
    el.victoryModal.classList.add('hidden');
    el.btnShowResult.classList.add('hidden');
    clearSavedGame();

    startClock();
    renderAll();
    showToast('Match restarted');

    if (state.mode === 'ai' && state.humanColor === 'b') {
      scheduleAIMove();
    }
  }

  // ==================== BOARD RENDERING ====================
  function getSquareElement(r, c) {
    return el.board.querySelector(`.square[data-r="${r}"][data-c="${c}"]`);
  }

  function renderAll() {
    renderHeader();
    renderBoard();
    renderPlayerBars();
    renderStatusPanel();
    renderHistory();
    renderActionButtons();
  }

  function renderHeader() {
    if (state.mode === 'ai') {
      const cap = state.difficulty.charAt(0).toUpperCase() + state.difficulty.slice(1);
      el.headerModePill.textContent = `vs AI · ${cap}`;
    } else {
      el.headerModePill.textContent = 'Player vs Player';
    }

    const snap = getDisplaySnapshot();
    const isLive = isLiveView();
    const status = isLive ? state.engine.getStatus() : null;

    el.turnIndicator.classList.remove('turn-w', 'turn-b', 'in-check');
    el.turnIndicator.classList.add(`turn-${snap.turn}`);

    if (status && status.over) {
      if (status.result === 'draw') {
        el.turnText.textContent = 'Draw';
      } else {
        el.turnText.textContent = `${status.winner === 'w' ? 'White' : 'Black'} Wins`;
      }
    } else if (state.aiThinking && isLive) {
      el.turnText.textContent = 'AI Thinking…';
    } else if (status && status.inCheck) {
      el.turnIndicator.classList.add('in-check');
      el.turnText.textContent = `${snap.turn === 'w' ? 'White' : 'Black'} in Check!`;
    } else {
      el.turnText.textContent = `${snap.turn === 'w' ? 'White' : 'Black'} to Move`;
    }
  }

  function getDisplayPly() {
    return isLiveView() ? state.engine.history.length : state.viewPly;
  }

  function getDisplaySnapshot() {
    return state.engine.getSnapshotAt(getDisplayPly());
  }

  function renderBoard() {
    const snap = getDisplaySnapshot();
    const board = snap.board;
    const lastMove = snap.lastMove;
    const isLive = isLiveView();
    const status = isLive ? state.engine.getStatus() : null;

    // Locate king in check for display
    let checkKing = null;
    if (isLive && status.inCheck) {
      checkKing = state.engine.findKing(snap.turn);
    }

    const legalMap = new Map();
    if (isLive && state.selected && state.settings.hints) {
      for (const m of state.legalForSelected) {
        const key = `${m.toR},${m.toC}`;
        // Deduplicate promotion variants for visual dot
        if (!legalMap.has(key)) {
          legalMap.set(key, m);
        }
      }
    }

    const frag = document.createDocumentFragment();
    const canInteract = isHumanTurn();

    for (let vr = 0; vr < 8; vr++) {
      for (let vc = 0; vc < 8; vc++) {
        const r = state.flipped ? 7 - vr : vr;
        const c = state.flipped ? 7 - vc : vc;

        const sq = document.createElement('div');
        const isLight = (r + c) % 2 === 0;
        sq.className = `square ${isLight ? 'light' : 'dark'}`;
        sq.dataset.r = r;
        sq.dataset.c = c;
        sq.setAttribute('role', 'gridcell');
        sq.setAttribute('aria-label', `${FILES[c]}${8 - r}`);

        if (lastMove && ((lastMove.fromR === r && lastMove.fromC === c) || (lastMove.toR === r && lastMove.toC === c))) {
          sq.classList.add('last-move');
        }
        if (isLive && state.selected && state.selected.r === r && state.selected.c === c) {
          sq.classList.add('selected');
        }
        if (checkKing && checkKing.r === r && checkKing.c === c) {
          sq.classList.add('in-check');
        }

        // Edge coordinates
        if (state.settings.coords) {
          if (vc === 0) {
            const rankLbl = document.createElement('span');
            rankLbl.className = 'coord coord-rank';
            rankLbl.textContent = String(8 - r);
            sq.appendChild(rankLbl);
          }
          if (vr === 7) {
            const fileLbl = document.createElement('span');
            fileLbl.className = 'coord coord-file';
            fileLbl.textContent = FILES[c];
            sq.appendChild(fileLbl);
          }
        }

        // Legal move hint
        const hintMove = legalMap.get(`${r},${c}`);
        if (hintMove) {
          const hint = document.createElement('span');
          const isCapture = Boolean(hintMove.captured || hintMove.enPassant);
          hint.className = `move-hint ${isCapture ? 'capture' : 'quiet'}`;
          sq.appendChild(hint);
        }

        // Piece
        const code = board[r][c];
        if (code) {
          const pieceEl = document.createElement('div');
          pieceEl.className = 'piece';
          if (isLive && state.selected && state.selected.r === r && state.selected.c === c) {
            pieceEl.classList.add('selected-lift');
          }
          if (!canInteract || code[0] !== snap.turn) {
            pieceEl.classList.add('readonly');
          }
          pieceEl.innerHTML = global.ChessPieces.getPieceSVG(code);
          sq.appendChild(pieceEl);
        }

        frag.appendChild(sq);
      }
    }

    el.board.innerHTML = '';
    el.board.appendChild(frag);

    // Review banner
    if (isLive) {
      el.reviewBanner.classList.add('hidden');
    } else {
      el.reviewBanner.classList.remove('hidden');
      const ply = state.viewPly;
      if (ply === 0) {
        el.reviewBannerText.textContent = 'Viewing starting position';
      } else {
        const rec = state.engine.history[ply - 1];
        const moveNum = Math.ceil(ply / 2);
        el.reviewBannerText.textContent = `Viewing move ${moveNum}${ply % 2 === 1 ? '.' : '...'} ${rec.san}`;
      }
    }
  }

  function renderPlayerBars() {
    const topColor = state.flipped ? 'w' : 'b';
    const bottomColor = state.flipped ? 'b' : 'w';
    const displayPly = getDisplayPly();
    const snap = getDisplaySnapshot();
    const cap = state.engine.getCapturedInfo(displayPly);
    const status = isLiveView() ? state.engine.getStatus() : null;

    const fillBar = (color, barEl, avatarEl, nameEl, badgeEl, thinkingEl, capturedEl, advEl, turnEl) => {
      const isWhite = color === 'w';
      const isAI = state.mode === 'ai' && color !== state.humanColor;
      const isActive = !state.gameOver && isLiveView() && snap.turn === color;
      const inCheck = Boolean(status && status.inCheck && snap.turn === color);

      barEl.classList.toggle('active-turn', isActive);
      barEl.classList.toggle('in-check', inCheck);

      avatarEl.innerHTML = global.ChessPieces.getPieceSVG(color + 'K');
      if (state.mode === 'ai') {
        const lvl = state.difficulty.charAt(0).toUpperCase() + state.difficulty.slice(1);
        nameEl.textContent = isAI ? `Aurelia AI (${lvl})` : (isWhite ? 'White' : 'Black');
        badgeEl.textContent = isAI ? 'AI' : 'You';
        badgeEl.classList.remove('hidden');
      } else {
        nameEl.textContent = isWhite ? 'White Player' : 'Black Player';
        badgeEl.classList.add('hidden');
      }

      thinkingEl.classList.toggle('hidden', !(isAI && state.aiThinking));
      turnEl.classList.toggle('hidden', !isActive || (isAI && state.aiThinking));

      // Captured pieces taken by this player
      const taken = isWhite ? cap.byWhite : cap.byBlack;
      capturedEl.innerHTML = taken
        .map((code) => `<span class="captured-piece">${global.ChessPieces.getPieceSVG(code)}</span>`)
        .join('');

      // Material advantage badge
      const myAdv = isWhite ? cap.diff : -cap.diff;
      if (myAdv > 0) {
        advEl.textContent = `+${myAdv}`;
        advEl.classList.remove('hidden');
      } else {
        advEl.classList.add('hidden');
      }
    };

    fillBar(
      topColor,
      el.playerTop, el.playerTopAvatar, el.playerTopName, el.playerTopBadge,
      el.playerTopThinking, el.playerTopCaptured, el.playerTopAdv, el.playerTopTurn
    );
    fillBar(
      bottomColor,
      el.playerBottom, el.playerBottomAvatar, el.playerBottomName, el.playerBottomBadge,
      el.playerBottomThinking, el.playerBottomCaptured, el.playerBottomAdv, el.playerBottomTurn
    );
  }

  function renderStatusPanel() {
    el.statusHeadline.classList.remove('check', 'win');
    el.gameClock.textContent = formatTime(state.elapsedSec);

    if (!isLiveView()) {
      const ply = state.viewPly;
      el.statusHeadline.textContent = 'Reviewing History';
      el.statusSubline.textContent = ply === 0
        ? 'Initial position'
        : `After move ${Math.ceil(ply / 2)} · ${state.engine.history[ply - 1].san}`;
      return;
    }

    const status = state.engine.getStatus();
    const turnName = state.engine.turn === 'w' ? 'White' : 'Black';
    const moveNum = state.engine.fullMoveNumber;

    if (status.over) {
      el.statusHeadline.classList.add('win');
      if (status.reason === 'checkmate') {
        el.statusHeadline.textContent = `${status.winner === 'w' ? 'White' : 'Black'} Wins!`;
        el.statusSubline.textContent = `Checkmate in ${Math.ceil(state.engine.history.length / 2)} moves`;
      } else if (status.reason === 'stalemate') {
        el.statusHeadline.textContent = 'Draw — Stalemate';
        el.statusSubline.textContent = 'No legal moves remaining';
      } else if (status.reason === 'insufficient') {
        el.statusHeadline.textContent = 'Draw — Material';
        el.statusSubline.textContent = 'Insufficient material to checkmate';
      } else if (status.reason === 'repetition') {
        el.statusHeadline.textContent = 'Draw — Repetition';
        el.statusSubline.textContent = 'Threefold position repetition';
      } else if (status.reason === 'fifty') {
        el.statusHeadline.textContent = 'Draw — 50 Moves';
        el.statusSubline.textContent = '50 moves without capture or pawn push';
      }
      return;
    }

    if (state.aiThinking) {
      el.statusHeadline.textContent = 'AI is thinking…';
      el.statusSubline.textContent = `Analyzing best response · Move ${moveNum}`;
      return;
    }

    if (status.inCheck) {
      el.statusHeadline.classList.add('check');
      el.statusHeadline.textContent = `${turnName} is in Check!`;
      el.statusSubline.textContent = 'Must protect the king';
      return;
    }

    el.statusHeadline.textContent = `${turnName} to move`;
    const last = state.engine.history[state.engine.history.length - 1];
    el.statusSubline.textContent = last
      ? `Last move: ${last.san} · Move ${moveNum}`
      : 'Opening position · Move 1';
  }

  function renderHistory() {
    const history = state.engine.history;
    const activePly = getDisplayPly();

    el.btnHistStart.disabled = activePly === 0;
    el.btnHistPrev.disabled = activePly === 0;
    el.btnHistNext.disabled = activePly >= history.length;
    el.btnHistEnd.disabled = activePly >= history.length;

    if (history.length === 0) {
      el.moveHistory.innerHTML = '<div class="history-empty">Make a move to begin the match.</div>';
      return;
    }

    const frag = document.createDocumentFragment();
    for (let i = 0; i < history.length; i += 2) {
      const row = document.createElement('div');
      row.className = 'history-row';

      const num = document.createElement('span');
      num.className = 'move-num';
      num.textContent = `${Math.floor(i / 2) + 1}.`;
      row.appendChild(num);

      const wBtn = document.createElement('button');
      wBtn.type = 'button';
      const wPly = i + 1;
      wBtn.className = `move-cell${activePly === wPly ? ' active' : ''}`;
      wBtn.textContent = history[i].san;
      wBtn.addEventListener('click', () => jumpToPly(wPly));
      row.appendChild(wBtn);

      const bBtn = document.createElement('button');
      bBtn.type = 'button';
      if (history[i + 1]) {
        const bPly = i + 2;
        bBtn.className = `move-cell${activePly === bPly ? ' active' : ''}`;
        bBtn.textContent = history[i + 1].san;
        bBtn.addEventListener('click', () => jumpToPly(bPly));
      } else {
        bBtn.className = 'move-cell empty';
        bBtn.disabled = true;
        bBtn.textContent = '—';
      }
      row.appendChild(bBtn);

      frag.appendChild(row);
    }

    el.moveHistory.innerHTML = '';
    el.moveHistory.appendChild(frag);

    // Auto-scroll to active move
    const activeCell = el.moveHistory.querySelector('.move-cell.active');
    if (activeCell) {
      activeCell.scrollIntoView({ block: 'nearest' });
    }
  }

  function renderActionButtons() {
    const canUndo = state.engine.history.length > 0 && !state.aiThinking;
    el.btnUndo.disabled = !canUndo;
    el.btnMUndo.disabled = !canUndo;
    el.btnShowResult.classList.toggle('hidden', !state.gameOver);
  }

  // ==================== HISTORY NAVIGATION ====================
  function jumpToPly(ply) {
    const total = state.engine.history.length;
    const clamped = Math.max(0, Math.min(ply, total));
    state.viewPly = clamped === total ? null : clamped;
    state.selected = null;
    state.legalForSelected = [];
    global.ChessAudio.playClick();
    renderAll();
  }

  // ==================== SMOOTH MOVE ANIMATION ====================
  function animatePieceFlight(fromR, fromC, toR, toC, pieceCode, duration = 200) {
    if (!state.settings.animations) return Promise.resolve();
    const fromSq = getSquareElement(fromR, fromC);
    const toSq = getSquareElement(toR, toC);
    if (!fromSq || !toSq) return Promise.resolve();

    const r1 = fromSq.getBoundingClientRect();
    const r2 = toSq.getBoundingClientRect();
    if (!r1.width || !r2.width) return Promise.resolve();

    const size = r1.width * 0.86;
    const fly = document.createElement('div');
    fly.className = 'piece-fly';
    fly.style.width = `${size}px`;
    fly.style.height = `${size}px`;
    fly.style.left = `${r1.left + (r1.width - size) / 2}px`;
    fly.style.top = `${r1.top + (r1.height - size) / 2}px`;
    fly.innerHTML = global.ChessPieces.getPieceSVG(pieceCode);
    el.dragLayer.appendChild(fly);

    // Hide origin piece briefly during flight
    const originPiece = fromSq.querySelector('.piece');
    if (originPiece) originPiece.style.visibility = 'hidden';

    const dx = r2.left - r1.left;
    const dy = r2.top - r1.top;

    return new Promise((resolve) => {
      const anim = fly.animate(
        [
          { transform: 'translate3d(0, 0, 0)' },
          { transform: `translate3d(${dx}px, ${dy}px, 0)` }
        ],
        { duration, easing: 'cubic-bezier(0.22, 0.82, 0.25, 1)' }
      );
      const done = () => {
        fly.remove();
        resolve();
      };
      anim.onfinish = done;
      anim.oncancel = done;
    });
  }

  // ==================== MOVE EXECUTION ====================
  function executeMove(fromR, fromC, toR, toC, promotion = null, skipAnimation = false) {
    if (!isLiveView() || state.gameOver) return false;

    const legal = state.engine.getLegalMovesFrom(fromR, fromC);
    const matching = legal.filter((m) => m.toR === toR && m.toC === toC);
    if (matching.length === 0) return false;

    // Check pawn promotion choice
    const needsPromo = matching.some((m) => Boolean(m.promotion));
    if (needsPromo && !promotion) {
      if (state.settings.autoQueen) {
        promotion = 'Q';
      } else {
        openPromotionModal(fromR, fromC, toR, toC, state.engine.turn);
        return true;
      }
    }

    const movingPiece = state.engine.getPiece(fromR, fromC);

    const finalize = () => {
      const rec = state.engine.makeMove(fromR, fromC, toR, toC, promotion);
      if (!rec) return false;

      state.selected = null;
      state.legalForSelected = [];
      state.viewPly = null;

      // Play appropriate sound effect
      if (rec.isCheckmate) {
        global.ChessAudio.playCheckmate();
      } else if (rec.isStalemate) {
        global.ChessAudio.playDraw();
      } else if (rec.promotion) {
        global.ChessAudio.playPromote();
        if (rec.isCheck) setTimeout(() => global.ChessAudio.playCheck(), 150);
      } else if (rec.castle) {
        global.ChessAudio.playCastle();
        if (rec.isCheck) setTimeout(() => global.ChessAudio.playCheck(), 180);
      } else if (rec.captured) {
        global.ChessAudio.playCapture();
        if (rec.isCheck) setTimeout(() => global.ChessAudio.playCheck(), 110);
      } else if (rec.isCheck) {
        global.ChessAudio.playCheck();
      } else {
        global.ChessAudio.playMove();
      }

      const status = state.engine.getStatus();
      if (status.over) {
        state.gameOver = true;
        applyMatchRewards(status);
        clearSavedGame();
        renderAll();
        if (!rec.isCheckmate && !rec.isStalemate) {
          global.ChessAudio.playDraw();
        }
        cancelVictoryModal();
        state.victoryTimer = setTimeout(() => {
          state.victoryTimer = null;
          if (state.gameOver) {
            openVictoryModal(status);
          }
        }, 520);
      } else {
        saveGameState();
        renderAll();
        if (state.mode === 'ai' && state.engine.turn !== state.humanColor) {
          scheduleAIMove();
        }
      }
      return true;
    };

    if (skipAnimation || !state.settings.animations) {
      return finalize();
    }

    // Animate moving piece (and rook if castling)
    const castleMove = matching.find((m) => m.castle);
    const promises = [animatePieceFlight(fromR, fromC, toR, toC, movingPiece, 195)];
    if (castleMove) {
      const row = movingPiece[0] === 'w' ? 7 : 0;
      const rookFromC = castleMove.castle === 'K' ? 7 : 0;
      const rookToC = castleMove.castle === 'K' ? 5 : 3;
      const rookCode = state.engine.getPiece(row, rookFromC);
      if (rookCode) {
        promises.push(animatePieceFlight(row, rookFromC, row, rookToC, rookCode, 220));
      }
    }

    // Clear selection hints immediately for crisp feel
    state.selected = null;
    state.legalForSelected = [];
    el.board.querySelectorAll('.move-hint').forEach((n) => n.remove());
    el.board.querySelectorAll('.square.selected').forEach((n) => n.classList.remove('selected'));

    Promise.all(promises).then(finalize);
    return true;
  }

  function scheduleAIMove() {
    cancelAI();
    if (state.gameOver || state.mode !== 'ai' || state.engine.turn === state.humanColor) return;

    state.aiThinking = true;
    renderHeader();
    renderPlayerBars();
    renderStatusPanel();
    renderActionButtons();

    const delay = state.difficulty === 'easy' ? 380 : state.difficulty === 'medium' ? 420 : 320;
    state.aiTimer = setTimeout(() => {
      state.aiTimer = null;
      if (state.gameOver || !state.gameStarted) {
        state.aiThinking = false;
        return;
      }

      const best = global.ChessAI.chooseBestMove(state.engine, state.difficulty);
      state.aiThinking = false;

      if (!best) {
        renderAll();
        return;
      }

      executeMove(best.fromR, best.fromC, best.toR, best.toC, best.promotion || null, false);
    }, delay);
  }

  function handleUndo() {
    if (state.engine.history.length === 0 || state.aiThinking) return;
    global.ChessAudio.playClick();
    cancelAI();
    cancelVictoryModal();
    stopConfetti();
    el.victoryModal.classList.add('hidden');
    el.promoModal.classList.add('hidden');
    el.btnShowResult.classList.add('hidden');

    const wasFinished = state.gameOver || state.rewardApplied;
    if (wasFinished) {
      revertMatchRewards();
    }

    if (state.mode === 'ai') {
      // Undo back to human's turn so the player doesn't just watch the AI replay
      if (state.engine.turn === state.humanColor && state.engine.history.length >= 2) {
        state.engine.undoMove();
        state.engine.undoMove();
      } else {
        state.engine.undoMove();
      }
      // If somehow still AI's turn (e.g., undone to initial move 0 as Black)
      if (state.engine.turn !== state.humanColor && state.engine.history.length === 0) {
        state.viewPly = null;
        state.selected = null;
        state.legalForSelected = [];
        state.gameOver = false;
        saveGameState();
        renderAll();
        scheduleAIMove();
        return;
      }
    } else {
      state.engine.undoMove();
    }

    state.selected = null;
    state.legalForSelected = [];
    state.viewPly = null;
    state.gameOver = false;
    state.resultModalShown = false;
    saveGameState();
    renderAll();
    showToast('Move undone');
  }

  // ==================== POINTER INTERACTION (CLICK + DRAG) ====================
  function squareFromPoint(clientX, clientY) {
    const rect = el.board.getBoundingClientRect();
    if (
      clientX < rect.left ||
      clientX > rect.right ||
      clientY < rect.top ||
      clientY > rect.bottom
    ) {
      return null;
    }
    const vc = Math.floor(((clientX - rect.left) / rect.width) * 8);
    const vr = Math.floor(((clientY - rect.top) / rect.height) * 8);
    if (vc < 0 || vc > 7 || vr < 0 || vr > 7) return null;
    const r = state.flipped ? 7 - vr : vr;
    const c = state.flipped ? 7 - vc : vc;
    return { r, c };
  }

  function clearDragHighlight() {
    el.board.querySelectorAll('.square.drag-over').forEach((n) => n.classList.remove('drag-over'));
  }

  function selectSquare(r, c) {
    state.selected = { r, c };
    state.legalForSelected = state.engine.getLegalMovesFrom(r, c);
    renderBoard();
  }

  function clearSelection() {
    if (!state.selected) return;
    state.selected = null;
    state.legalForSelected = [];
    renderBoard();
  }

  function onBoardPointerDown(e) {
    global.ChessAudio.unlock();
    if (e.button !== 0 && e.pointerType === 'mouse') return;

    if (!isHumanTurn()) {
      if (!isLiveView()) {
        showToast('Return to live position to play');
      }
      return;
    }

    const sq = squareFromPoint(e.clientX, e.clientY);
    if (!sq) return;

    const piece = state.engine.getPiece(sq.r, sq.c);
    const isOwnPiece = Boolean(piece && piece[0] === state.engine.turn);

    // If a piece is already selected and user taps a legal destination -> move immediately
    if (state.selected) {
      if (state.selected.r === sq.r && state.selected.c === sq.c) {
        // Clicking the selected piece starts potential drag, or toggles off on release
        state.drag = {
          pointerId: e.pointerId,
          fromR: sq.r,
          fromC: sq.c,
          startX: e.clientX,
          startY: e.clientY,
          pieceCode: piece,
          active: false,
          wasSelected: true,
          ghost: null
        };
        el.board.setPointerCapture?.(e.pointerId);
        return;
      }

      const isLegalTarget = state.legalForSelected.some((m) => m.toR === sq.r && m.toC === sq.c);
      if (isLegalTarget) {
        e.preventDefault();
        executeMove(state.selected.r, state.selected.c, sq.r, sq.c, null, false);
        return;
      }
    }

    if (isOwnPiece) {
      e.preventDefault();
      selectSquare(sq.r, sq.c);
      state.drag = {
        pointerId: e.pointerId,
        fromR: sq.r,
        fromC: sq.c,
        startX: e.clientX,
        startY: e.clientY,
        pieceCode: piece,
        active: false,
        wasSelected: false,
        ghost: null
      };
      el.board.setPointerCapture?.(e.pointerId);
    } else {
      clearSelection();
    }
  }

  function onBoardPointerMove(e) {
    const d = state.drag;
    if (!d || d.pointerId !== e.pointerId) return;

    const dist = Math.hypot(e.clientX - d.startX, e.clientY - d.startY);
    if (!d.active && dist >= 6) {
      d.active = true;
      const sqEl = getSquareElement(d.fromR, d.fromC);
      const sqSize = sqEl ? sqEl.getBoundingClientRect().width : 64;
      const originPiece = sqEl ? sqEl.querySelector('.piece') : null;
      if (originPiece) originPiece.classList.add('drag-origin');

      const ghost = document.createElement('div');
      ghost.className = 'drag-ghost';
      ghost.style.width = `${sqSize}px`;
      ghost.style.height = `${sqSize}px`;
      ghost.innerHTML = global.ChessPieces.getPieceSVG(d.pieceCode);
      el.dragLayer.appendChild(ghost);
      d.ghost = ghost;
    }

    if (d.active && d.ghost) {
      const yOffset = e.pointerType === 'touch' ? -24 : 0;
      d.ghost.style.left = `${e.clientX}px`;
      d.ghost.style.top = `${e.clientY + yOffset}px`;

      clearDragHighlight();
      const target = squareFromPoint(e.clientX, e.clientY);
      if (target) {
        const targetEl = getSquareElement(target.r, target.c);
        if (targetEl) targetEl.classList.add('drag-over');
      }
    }
  }

  function onBoardPointerUp(e) {
    const d = state.drag;
    if (!d || d.pointerId !== e.pointerId) return;
    state.drag = null;

    clearDragHighlight();
    if (d.ghost) {
      d.ghost.remove();
      d.ghost = null;
    }

    if (d.active) {
      const target = squareFromPoint(e.clientX, e.clientY);
      if (target && (target.r !== d.fromR || target.c !== d.fromC)) {
        const isLegal = state.legalForSelected.some((m) => m.toR === target.r && m.toC === target.c);
        if (isLegal) {
          executeMove(d.fromR, d.fromC, target.r, target.c, null, true);
          return;
        }
        // Invalid drop
        global.ChessAudio.playIllegal();
      }
      renderBoard();
      return;
    }

    // Simple click/tap toggle off if piece was already selected before click
    if (d.wasSelected) {
      clearSelection();
    }
  }

  function onBoardPointerCancel() {
    if (!state.drag) return;
    clearDragHighlight();
    if (state.drag.ghost) state.drag.ghost.remove();
    state.drag = null;
    renderBoard();
  }

  // ==================== PROMOTION MODAL ====================
  function openPromotionModal(fromR, fromC, toR, toC, color) {
    state.pendingPromotion = { fromR, fromC, toR, toC };
    const options = [
      { code: 'Q', label: 'Queen' },
      { code: 'R', label: 'Rook' },
      { code: 'B', label: 'Bishop' },
      { code: 'N', label: 'Knight' }
    ];
    el.promoChoices.innerHTML = '';
    for (const opt of options) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'promo-btn';
      btn.innerHTML = `${global.ChessPieces.getPieceSVG(color + opt.code)}<span>${opt.label}</span>`;
      btn.addEventListener('click', () => {
        const pending = state.pendingPromotion;
        state.pendingPromotion = null;
        el.promoModal.classList.add('hidden');
        if (pending) {
          executeMove(pending.fromR, pending.fromC, pending.toR, pending.toC, opt.code, false);
        }
      });
      el.promoChoices.appendChild(btn);
    }
    el.promoModal.classList.remove('hidden');
  }

  // ==================== VICTORY MODAL & CONFETTI ====================
  function openVictoryModal(status) {
    const cap = state.engine.getCapturedInfo();
    const totalMoves = Math.ceil(state.engine.history.length / 2);
    const reward = applyMatchRewards(status);

    el.statMoves.textContent = String(totalMoves);
    el.statCaptures.textContent = String(cap.totalCaptures);
    el.statTime.textContent = formatTime(state.elapsedSec);

    // Coins & XP display
    if (el.rewardCoinsChip) {
      const sign = reward.coinDelta > 0 ? '+' : '';
      el.rewardCoinsChip.textContent = `${sign}${reward.coinDelta} Coins`;
      el.rewardCoinsChip.classList.toggle('coin-gain', reward.coinDelta >= 0);
      el.rewardCoinsChip.classList.toggle('coin-loss', reward.coinDelta < 0);
    }
    if (el.rewardXpChip) {
      el.rewardXpChip.textContent = `+${reward.xpGain} XP`;
    }
    if (el.rewardLevelup) {
      el.rewardLevelup.classList.toggle('hidden', !reward.leveledUp);
      if (reward.leveledUp) {
        el.rewardLevelup.textContent = `LEVEL UP! → Lv. ${reward.newLevel}`;
      }
    }
    if (el.victoryLevelLabel) {
      el.victoryLevelLabel.textContent = `Lv. ${reward.afterInfo.level} · ${reward.afterInfo.title}`;
    }
    if (el.victoryXpBar) {
      el.victoryXpBar.style.width = `${reward.afterInfo.pct}%`;
    }
    if (el.victoryXpText) {
      el.victoryXpText.textContent = `${reward.afterInfo.into} / ${reward.afterInfo.span}`;
    }

    if (status.result === 'draw') {
      el.victoryEmblem.innerHTML = global.ChessPieces.getDrawSVG();
      const map = {
        stalemate: ['Stalemate', 'Game Drawn', 'No legal moves remain without being in check.'],
        insufficient: ['Insufficient Material', 'Game Drawn', 'Neither side has enough material to checkmate.'],
        repetition: ['Threefold Repetition', 'Game Drawn', 'The same position appeared three times.'],
        fifty: ['50-Move Rule', 'Game Drawn', 'Fifty moves passed without a pawn move or capture.']
      };
      const [eye, title, sub] = map[status.reason] || ['Draw', 'Game Drawn', 'An evenly matched battle.'];
      el.victoryEyebrow.textContent = eye;
      el.victoryTitle.textContent = title;
      el.victorySubtitle.textContent = sub;
    } else {
      el.victoryEmblem.innerHTML = global.ChessPieces.getCrownSVG();
      const winnerLabel = status.winner === 'w' ? 'White' : 'Black';
      const playerWon = state.mode === 'ai' && status.winner === state.humanColor;
      const aiWon = state.mode === 'ai' && status.winner !== state.humanColor;

      el.victoryEyebrow.textContent = 'Checkmate';
      if (playerWon) {
        el.victoryTitle.textContent = 'Victory!';
        el.victorySubtitle.textContent = `Checkmate — you defeated Aurelia AI (${state.difficulty}).`;
      } else if (aiWon) {
        el.victoryTitle.textContent = 'Defeat';
        el.victorySubtitle.textContent = `Aurelia AI (${state.difficulty}) delivered checkmate.`;
      } else {
        el.victoryTitle.textContent = `${winnerLabel} Wins!`;
        el.victorySubtitle.textContent = `A masterful checkmate by ${winnerLabel}.`;
      }

      if (!aiWon) {
        launchConfetti();
      }
    }

    state.resultModalShown = true;
    el.victoryModal.classList.remove('hidden');
  }

  function launchConfetti() {
    stopConfetti();
    const canvas = el.victoryCanvas;
    const ctx = canvas.getContext('2d');
    const resize = () => {
      canvas.width = global.innerWidth;
      canvas.height = global.innerHeight;
    };
    resize();

    const colors = ['#FFF2B2', '#D4AF37', '#F5D878', '#B88D1E', '#E8E2D2'];
    const particles = [];
    for (let i = 0; i < 95; i++) {
      particles.push({
        x: canvas.width * (0.2 + Math.random() * 0.6),
        y: -20 - Math.random() * 240,
        vx: (Math.random() - 0.5) * 4.2,
        vy: 2.2 + Math.random() * 3.8,
        size: 4 + Math.random() * 6,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.14,
        color: colors[Math.floor(Math.random() * colors.length)],
        life: 1
      });
    }
    state.confettiParticles = particles;

    const tick = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      let alive = 0;
      for (const p of state.confettiParticles) {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.04;
        p.rot += p.vRot;
        if (p.y > canvas.height * 0.72) {
          p.life -= 0.018;
        }
        if (p.life <= 0 || p.y > canvas.height + 30) continue;
        alive++;
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size * 0.55);
        ctx.restore();
      }
      if (alive > 0) {
        state.confettiRAF = requestAnimationFrame(tick);
      } else {
        stopConfetti();
      }
    };
    state.confettiRAF = requestAnimationFrame(tick);
  }

  function stopConfetti() {
    if (state.confettiRAF) {
      cancelAnimationFrame(state.confettiRAF);
      state.confettiRAF = null;
    }
    const ctx = el.victoryCanvas.getContext('2d');
    ctx.clearRect(0, 0, el.victoryCanvas.width, el.victoryCanvas.height);
  }

  // ==================== EVENT BINDINGS ====================
  function bindEvents() {
    // Menu mode cards (only update menuMode; never touch saved/active match)
    document.querySelectorAll('.mode-card').forEach((card) => {
      card.addEventListener('click', () => {
        global.ChessAudio.unlock();
        global.ChessAudio.playClick();
        document.querySelectorAll('.mode-card').forEach((c) => {
          c.classList.remove('selected');
          c.setAttribute('aria-checked', 'false');
        });
        card.classList.add('selected');
        card.setAttribute('aria-checked', 'true');
        state.menuMode = card.dataset.mode;
        el.menuAiOptions.classList.toggle('hidden', state.menuMode !== 'ai');
      });
    });

    // Menu difficulty (only update menuDifficulty)
    el.menuDiffGroup.querySelectorAll('.seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        global.ChessAudio.unlock();
        global.ChessAudio.playClick();
        el.menuDiffGroup.querySelectorAll('.seg-btn').forEach((b) => b.classList.remove('selected'));
        btn.classList.add('selected');
        state.menuDifficulty = btn.dataset.difficulty;
      });
    });

    // Menu color (only update menuColorPref)
    el.menuColorGroup.querySelectorAll('.seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        global.ChessAudio.unlock();
        global.ChessAudio.playClick();
        el.menuColorGroup.querySelectorAll('.seg-btn').forEach((b) => b.classList.remove('selected'));
        btn.classList.add('selected');
        state.menuColorPref = btn.dataset.color;
      });
    });

    el.btnMenuPlay.addEventListener('click', () => {
      global.ChessAudio.unlock();
      global.ChessAudio.playClick();
      startNewGame();
    });

    el.btnMenuResume.addEventListener('click', () => {
      global.ChessAudio.unlock();
      global.ChessAudio.playClick();
      resumeSavedGame();
    });

    const openLevels = () => {
      global.ChessAudio.unlock();
      global.ChessAudio.playClick();
      renderLevelsModal();
      el.levelsModal.classList.remove('hidden');
    };
    el.btnMenuLevels.addEventListener('click', openLevels);
    el.btnOpenLevels.addEventListener('click', openLevels);

    const closeLevels = () => {
      global.ChessAudio.playClick();
      el.levelsModal.classList.add('hidden');
    };
    el.btnCloseLevels.addEventListener('click', closeLevels);
    el.btnLevelsDone.addEventListener('click', closeLevels);
    el.levelsModal.addEventListener('click', (e) => {
      if (e.target === el.levelsModal) closeLevels();
    });

    el.btnMenuSettings.addEventListener('click', () => {
      global.ChessAudio.unlock();
      global.ChessAudio.playClick();
      el.settingsModal.classList.remove('hidden');
    });

    // Header buttons
    el.btnBackMenu.addEventListener('click', () => {
      global.ChessAudio.playClick();
      showMenu();
    });

    el.btnSoundToggle.addEventListener('click', () => {
      global.ChessAudio.unlock();
      state.settings.sound = !state.settings.sound;
      applySettings();
      saveSettings();
      if (state.settings.sound) global.ChessAudio.playClick();
      showToast(state.settings.sound ? 'Sound enabled' : 'Sound muted');
    });

    el.btnFlipBoard.addEventListener('click', () => {
      global.ChessAudio.playClick();
      state.flipped = !state.flipped;
      saveGameState();
      renderBoard();
      renderPlayerBars();
    });

    el.btnOpenSettings.addEventListener('click', () => {
      global.ChessAudio.playClick();
      el.settingsModal.classList.remove('hidden');
    });

    // Board pointer events
    el.board.addEventListener('pointerdown', onBoardPointerDown);
    el.board.addEventListener('pointermove', onBoardPointerMove);
    el.board.addEventListener('pointerup', onBoardPointerUp);
    el.board.addEventListener('pointercancel', onBoardPointerCancel);

    // Prevent browser context menu/native drag on board
    el.board.addEventListener('dragstart', (e) => e.preventDefault());
    el.board.addEventListener('contextmenu', (e) => e.preventDefault());

    // Review banner
    el.btnJumpLive.addEventListener('click', () => jumpToPly(state.engine.history.length));

    // History nav
    el.btnHistStart.addEventListener('click', () => jumpToPly(0));
    el.btnHistPrev.addEventListener('click', () => jumpToPly(getDisplayPly() - 1));
    el.btnHistNext.addEventListener('click', () => jumpToPly(getDisplayPly() + 1));
    el.btnHistEnd.addEventListener('click', () => jumpToPly(state.engine.history.length));

    // Action buttons (desktop & mobile)
    el.btnUndo.addEventListener('click', handleUndo);
    el.btnMUndo.addEventListener('click', handleUndo);
    el.btnRestart.addEventListener('click', restartMatch);
    el.btnMRestart.addEventListener('click', restartMatch);
    el.btnNewGame.addEventListener('click', () => {
      global.ChessAudio.playClick();
      showMenu();
    });
    el.btnMNew.addEventListener('click', () => {
      global.ChessAudio.playClick();
      showMenu();
    });
    el.btnShowResult.addEventListener('click', () => {
      el.victoryModal.classList.remove('hidden');
    });

    // Promotion cancel
    el.btnPromoCancel.addEventListener('click', () => {
      state.pendingPromotion = null;
      el.promoModal.classList.add('hidden');
      clearSelection();
    });

    // Settings controls
    const closeSettings = () => {
      global.ChessAudio.playClick();
      el.settingsModal.classList.add('hidden');
    };
    el.btnCloseSettings.addEventListener('click', closeSettings);
    el.btnSettingsDone.addEventListener('click', closeSettings);
    el.settingsModal.addEventListener('click', (e) => {
      if (e.target === el.settingsModal) closeSettings();
    });

    if (el.optAppearance) {
      el.optAppearance.querySelectorAll('.seg-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          global.ChessAudio.playClick();
          state.settings.appearance = btn.dataset.appearance;
          applySettings();
          saveSettings();
        });
      });
    }

    el.optSound.addEventListener('change', () => {
      state.settings.sound = el.optSound.checked;
      applySettings();
      saveSettings();
      if (state.settings.sound) global.ChessAudio.playClick();
    });
    el.optVolume.addEventListener('input', () => {
      state.settings.volume = parseInt(el.optVolume.value, 10);
      applySettings();
      saveSettings();
    });
    el.optHints.addEventListener('change', () => {
      state.settings.hints = el.optHints.checked;
      saveSettings();
      renderBoard();
    });
    el.optCoords.addEventListener('change', () => {
      state.settings.coords = el.optCoords.checked;
      saveSettings();
      renderBoard();
    });
    el.optAnim.addEventListener('change', () => {
      state.settings.animations = el.optAnim.checked;
      saveSettings();
    });
    el.optAutoQueen.addEventListener('change', () => {
      state.settings.autoQueen = el.optAutoQueen.checked;
      saveSettings();
    });
    el.optBoardTheme.querySelectorAll('.theme-swatch').forEach((btn) => {
      btn.addEventListener('click', () => {
        global.ChessAudio.playClick();
        state.settings.boardTheme = btn.dataset.board;
        applySettings();
        saveSettings();
      });
    });

    // Victory modal buttons
    el.btnVictoryRematch.addEventListener('click', restartMatch);
    el.btnVictoryReview.addEventListener('click', () => {
      stopConfetti();
      el.victoryModal.classList.add('hidden');
    });
    el.btnVictoryMenu.addEventListener('click', () => {
      global.ChessAudio.playClick();
      showMenu();
    });

    // Save elapsed clock before leaving or hiding tab
    global.addEventListener('pagehide', saveGameState);
    global.addEventListener('beforeunload', saveGameState);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') saveGameState();
    });

    // Keyboard shortcuts
    global.addEventListener('keydown', (e) => {
      if (!el.gameScreen.classList.contains('active')) return;
      if (e.key === 'Escape') {
        if (!el.settingsModal.classList.contains('hidden')) {
          el.settingsModal.classList.add('hidden');
        } else if (!el.levelsModal.classList.contains('hidden')) {
          el.levelsModal.classList.add('hidden');
        } else if (!el.promoModal.classList.contains('hidden')) {
          state.pendingPromotion = null;
          el.promoModal.classList.add('hidden');
        } else {
          clearSelection();
        }
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        handleUndo();
      } else if (e.key.toLowerCase() === 'f' && !e.metaKey && !e.ctrlKey && !e.altKey) {
        state.flipped = !state.flipped;
        saveGameState();
        renderBoard();
        renderPlayerBars();
      } else if (e.key === 'ArrowLeft') {
        jumpToPly(getDisplayPly() - 1);
      } else if (e.key === 'ArrowRight') {
        jumpToPly(getDisplayPly() + 1);
      }
    });
  }

  function init() {
    global.ChessPieces.ensureDefs();
    cacheElements();
    applySettings();
    bindEvents();
    renderProfileUI();
    loadSavedGame();
    updateResumeButton();
    renderAll();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  // Expose debug/test handle cleanly
  global.AureliaChess = { state, startNewGame, restartMatch, jumpToPly };
})(window);

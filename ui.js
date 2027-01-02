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
  const OPPONENT_STORAGE_KEY = 'aurelia_chess_opponent_v1';
  const FILES = global.ChessConstants.FILES;

  const DEFAULT_SETTINGS = {
    appearance: 'light', // 'light' | 'dark'
    sound: true,
    volume: 75,
    hints: true,
    coords: true,
    animations: true,
    autoQueen: false,
    evalBar: true,
    boardTheme: 'walnut'
  };

  const DEFAULT_PROFILE = {
    v: 1,
    registered: false,
    name: '',
    nickname: '',
    avatarId: 'classic-m',
    coins: 100,
    xp: 0,
    elo: 800,
    trophies: 0,
    wins: 0,
    losses: 0,
    draws: 0,
    streak: 0,
    bestStreak: 0,
    dailyStreak: 0,
    lastDailyClaim: '',
    dailyDate: '',
    dailyGames: 0,
    dailyWins: 0,
    dailyPuzzles: 0,
    claimedMissions: [],
    unlockedArenas: ['walnut'],
    solvedPuzzles: [],
    achievements: [],
    beatMaster: false,
    pvpMatches: 0
  };

  // Chess.com-style 8 League Tiers
  const LEAGUES = [
    { id: 'wood', name: 'Yog‘och', icon: '🪵', minTrophies: 0 },
    { id: 'stone', name: 'Tosh', icon: '🪨', minTrophies: 30 },
    { id: 'bronze', name: 'Bronza', icon: '🥉', minTrophies: 90 },
    { id: 'silver', name: 'Kumush', icon: '🥈', minTrophies: 180 },
    { id: 'crystal', name: 'Kristall', icon: '💎', minTrophies: 320 },
    { id: 'elite', name: 'Elita', icon: '⚔️', minTrophies: 520 },
    { id: 'champion', name: 'Chempion', icon: '👑', minTrophies: 800 },
    { id: 'legend', name: 'Afsona', icon: '🌟', minTrophies: 1200 }
  ];

  // Realistic leaderboard rivals so the player climbs from #12 up to #1
  const LEADERBOARD_RIVALS = [
    { name: 'Dilshod Karimov', nick: 'dilshod_gm', avatarId: 'beard-m', trophies: 420, elo: 1620 },
    { name: 'Nodira Yusupova', nick: 'nodira_q', avatarId: 'classic-f', trophies: 345, elo: 1510 },
    { name: 'Amira GM', nick: 'amira_chess', avatarId: 'hijab-f', trophies: 290, elo: 1460 },
    { name: 'Rustam Aliyev', nick: 'rustam_pro', avatarId: 'scholar-m', trophies: 225, elo: 1380 },
    { name: 'Jasur Toshmatov', nick: 'jasur_k', avatarId: 'classic-m', trophies: 175, elo: 1290 },
    { name: 'Madina Rahimova', nick: 'madina_b', avatarId: 'artist-f', trophies: 130, elo: 1180 },
    { name: 'Malika Orifova', nick: 'malika_w', avatarId: 'curly-f', trophies: 92, elo: 1120 },
    { name: 'Otabek Qodirov', nick: 'otabek_r', avatarId: 'cap-m', trophies: 62, elo: 1030 },
    { name: 'Sardor Ismoilov', nick: 'sardor_uz', avatarId: 'classic-m', trophies: 38, elo: 940 },
    { name: 'Shoxrux Tursunov', nick: 'shoxrux_99', avatarId: 'beard-m', trophies: 20, elo: 870 },
    { name: 'Tim', nick: 'tim_beginner', avatarId: 'cap-m', trophies: 8, elo: 640 }
  ];

  // 7-day daily login gift calendar
  const DAILY_GIFTS = [
    { day: 1, icon: '🪙', label: '+20 ●', coins: 20, xp: 25, trophies: 0 },
    { day: 2, icon: '✨', label: '+30 ●', coins: 30, xp: 35, trophies: 0 },
    { day: 3, icon: '🏆', label: '+40 ● +10🏆', coins: 40, xp: 40, trophies: 10 },
    { day: 4, icon: '🪙', label: '+50 ●', coins: 50, xp: 50, trophies: 0 },
    { day: 5, icon: '🔥', label: '+65 ● +15🏆', coins: 65, xp: 60, trophies: 15 },
    { day: 6, icon: '💎', label: '+85 ●', coins: 85, xp: 75, trophies: 0 },
    { day: 7, icon: '🎁', label: '+150 ● +30🏆', coins: 150, xp: 120, trophies: 30 }
  ];

  const DAILY_MISSIONS = [
    { id: 'm-play', title: '1 ta o‘yin o‘ynang', goal: 1, coins: 25, xp: 30, trophies: 5, getVal: (p) => p.dailyGames || 0 },
    { id: 'm-win', title: '1 ta g‘alaba qozoning', goal: 1, coins: 35, xp: 40, trophies: 10, getVal: (p) => p.dailyWins || 0 },
    { id: 'm-puzzle', title: '2 ta masala yeching', goal: 2, coins: 40, xp: 50, trophies: 15, getVal: (p) => p.dailyPuzzles || 0 }
  ];

  function todayKey() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function yesterdayKey() {
    const d = new Date();
    d.setDate(d.getDate() - 1);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function ensureDailyReset() {
    const today = todayKey();
    if (state.profile.dailyDate !== today) {
      state.profile.dailyDate = today;
      state.profile.dailyGames = 0;
      state.profile.dailyWins = 0;
      state.profile.dailyPuzzles = 0;
      state.profile.claimedMissions = [];
      saveProfile();
    }
  }

  function getLeagueInfo(trophies) {
    const t = Math.max(0, trophies || 0);
    let idx = 0;
    for (let i = 0; i < LEAGUES.length; i++) {
      if (t >= LEAGUES[i].minTrophies) idx = i;
    }
    const current = LEAGUES[idx];
    const next = LEAGUES[idx + 1] || null;
    if (!next) {
      return { current, next: null, idx, pct: 100 };
    }
    const span = next.minTrophies - current.minTrophies;
    const into = t - current.minTrophies;
    return {
      current,
      next,
      idx,
      pct: Math.max(0, Math.min(100, Math.round((into / span) * 100)))
    };
  }

  function getLeaderboardData() {
    const me = {
      isMe: true,
      name: state.profile.name || 'Siz',
      nick: state.profile.nickname || 'player',
      avatarId: state.profile.avatarId || 'classic-m',
      trophies: Math.max(0, state.profile.trophies || 0),
      elo: Math.max(100, state.profile.elo || 800)
    };
    const list = LEADERBOARD_RIVALS.map((r) => ({ ...r, isMe: false })).concat([me]);
    list.sort((a, b) => (b.trophies - a.trophies) || (b.elo - a.elo));
    const myRank = list.findIndex((x) => x.isMe) + 1;
    return { list, myRank };
  }

  function hasPendingGifts() {
    ensureDailyReset();
    if (state.profile.lastDailyClaim !== todayKey()) return true;
    for (const m of DAILY_MISSIONS) {
      const done = (state.profile.claimedMissions || []).includes(m.id);
      if (!done && m.getVal(state.profile) >= m.goal) return true;
    }
    return false;
  }

  // 8 illustrated human portrait avatars (inline SVG — zero external links)
  const AVATARS = [
    {
      id: 'classic-m',
      label: 'Classic',
      svg: `<svg viewBox="0 0 80 80" xmlns="http://www.w3.org/2000/svg"><rect width="80" height="80" fill="#efe4ce"/><path d="M16 80c2-16 12-24 24-24s22 8 24 24" fill="#2b3648"/><path d="M33 56l7 10 7-10" fill="#f7f2e8"/><path d="M38.5 64l1.5 16 1.5-16L40 60z" fill="#b88d1f"/><rect x="34" y="45" width="12" height="14" rx="5" fill="#e5b892"/><ellipse cx="40" cy="34" rx="14.5" ry="16.5" fill="#f0c7a4"/><path d="M25 32c0-11 7-18 15-18 9 0 15 6 15 18-2-6-6-10-14-10-8 0-13 3-16 10z" fill="#2b211a"/><path d="M25.5 29c-2 2-1.5 6 .5 7M54.5 29c2 2 1.5 6-.5 7" stroke="#e5b892" stroke-width="2" fill="none"/><circle cx="34.5" cy="34" r="1.8" fill="#2a221c"/><circle cx="45.5" cy="34" r="1.8" fill="#2a221c"/><path d="M31.5 29.5c2-1.5 4.5-1.5 6 0M42.5 29.5c2-1.5 4.5-1.5 6 0" stroke="#3b2c22" stroke-width="1.6" stroke-linecap="round" fill="none"/><path d="M35.5 41.5c3 2.5 6 2.5 9 0" stroke="#a6684f" stroke-width="1.8" stroke-linecap="round" fill="none"/></svg>`
    },
    {
      id: 'classic-f',
      label: 'Grace',
      svg: `<svg viewBox="0 0 80 80" xmlns="http://www.w3.org/2000/svg"><rect width="80" height="80" fill="#f5e3df"/><path d="M21 36c0-14 8-22 19-22s19 8 19 22v18c0 6-6 9-19 9s-19-3-19-9z" fill="#3e261b"/><path d="M16 80c3-16 12-23 24-23s21 7 24 23" fill="#7d2e3d"/><rect x="34.5" y="45" width="11" height="14" rx="5" fill="#edc2a1"/><path d="M32 57c3 4 13 4 16 0" stroke="#f5dfa0" stroke-width="2.2" fill="none" stroke-linecap="round"/><ellipse cx="40" cy="35" rx="13.5" ry="15.5" fill="#f5cfb0"/><path d="M26.5 32c2-9 8-12 13.5-12s11.5 3 13.5 12c-3-4-7-6-13.5-6s-10.5 2-13.5 6z" fill="#3e261b"/><circle cx="26" cy="39" r="2" fill="#e6b83f"/><circle cx="54" cy="39" r="2" fill="#e6b83f"/><circle cx="34.5" cy="34.5" r="1.7" fill="#2c2119"/><circle cx="45.5" cy="34.5" r="1.7" fill="#2c2119"/><path d="M32 30.2c2-1.2 4-1.2 5.5 0M42.5 30.2c1.5-1.2 3.5-1.2 5.5 0" stroke="#4a2e20" stroke-width="1.4" stroke-linecap="round" fill="none"/><path d="M36 42c2.8 2 5.2 2 8 0" stroke="#b9565a" stroke-width="2" stroke-linecap="round" fill="none"/></svg>`
    },
    {
      id: 'scholar-m',
      label: 'Scholar',
      svg: `<svg viewBox="0 0 80 80" xmlns="http://www.w3.org/2000/svg"><rect width="80" height="80" fill="#dfe8e1"/><path d="M16 80c2-15 11-23 24-23s22 8 24 23" fill="#2d4f43"/><rect x="33" y="52" width="14" height="9" rx="3" fill="#233d34"/><rect x="34.5" y="45" width="11" height="10" rx="4" fill="#dfae86"/><ellipse cx="40" cy="34" rx="14" ry="16" fill="#ecc29d"/><path d="M25.5 31c0-11 6.5-17 14.5-17 9 0 14.5 6 14.5 17-3-5-6.5-8-14.5-8-7.5 0-11.5 2.5-14.5 8z" fill="#3a322c"/><circle cx="34" cy="34.5" r="4.8" fill="none" stroke="#2c2620" stroke-width="1.8"/><circle cx="46" cy="34.5" r="4.8" fill="none" stroke="#2c2620" stroke-width="1.8"/><line x1="38.8" y1="34.5" x2="41.2" y2="34.5" stroke="#2c2620" stroke-width="1.8"/><circle cx="34" cy="34.5" r="1.5" fill="#2a221c"/><circle cx="46" cy="34.5" r="1.5" fill="#2a221c"/><path d="M36 42c2.5 1.8 5.5 1.8 8 0" stroke="#9d634a" stroke-width="1.7" stroke-linecap="round" fill="none"/></svg>`
    },
    {
      id: 'artist-f',
      label: 'Aria',
      svg: `<svg viewBox="0 0 80 80" xmlns="http://www.w3.org/2000/svg"><rect width="80" height="80" fill="#e6e0f0"/><path d="M22 34c0-13 8-21 18-21s18 8 18 21v14c0 5-5 7-18 7s-18-2-18-7z" fill="#1e1b26"/><path d="M16 80c3-16 12-23 24-23s21 7 24 23" fill="#463e5d"/><path d="M34 57l6 9 6-9" fill="#fbf7f0"/><rect x="34.5" y="45" width="11" height="14" rx="5" fill="#d9a582"/><ellipse cx="40" cy="34.5" rx="13.5" ry="15.5" fill="#e7ba99"/><path d="M26 30c3-8 8.5-10 14-10s11 2 14 10c-4-3-8-4.5-14-4.5S30 27 26 30z" fill="#1e1b26"/><circle cx="34.2" cy="34.5" r="4.5" fill="none" stroke="#b88c24" stroke-width="1.6"/><circle cx="45.8" cy="34.5" r="4.5" fill="none" stroke="#b88c24" stroke-width="1.6"/><line x1="38.7" y1="34.5" x2="41.3" y2="34.5" stroke="#b88c24" stroke-width="1.6"/><circle cx="34.2" cy="34.5" r="1.5" fill="#231d19"/><circle cx="45.8" cy="34.5" r="1.5" fill="#231d19"/><path d="M36 42.5c2.5 1.8 5.5 1.8 8 0" stroke="#a65258" stroke-width="1.8" stroke-linecap="round" fill="none"/></svg>`
    },
    {
      id: 'beard-m',
      label: 'Master',
      svg: `<svg viewBox="0 0 80 80" xmlns="http://www.w3.org/2000/svg"><rect width="80" height="80" fill="#dce5ee"/><path d="M14 80c3-16 13-24 26-24s23 8 26 24" fill="#263140"/><path d="M31 57l9 12 9-12" fill="#d4af37"/><path d="M34 57l6 8 6-8" fill="#f7f4ee"/><rect x="34" y="45" width="12" height="14" rx="5" fill="#c99570"/><ellipse cx="40" cy="34" rx="14.5" ry="16" fill="#d9a884"/><path d="M25.5 32c0-11 6.5-17.5 14.5-17.5s14.5 6.5 14.5 17.5c-2.5-6-6-9-14.5-9s-12 3-14.5 9z" fill="#3b322b"/><path d="M26 36c0 9 5.5 15 14 15s14-6 14-15c-3 4-6 6-14 6s-11-2-14-6z" fill="#3b322b"/><circle cx="34.5" cy="33.5" r="1.7" fill="#241c17"/><circle cx="45.5" cy="33.5" r="1.7" fill="#241c17"/><path d="M31.5 29.5c2-1.5 4.2-1.5 6 0M42.5 29.5c1.8-1.5 4-1.5 6 0" stroke="#3b322b" stroke-width="1.8" stroke-linecap="round" fill="none"/><path d="M36 42c2.5 1.8 5.5 1.8 8 0" stroke="#d9a884" stroke-width="1.8" stroke-linecap="round" fill="none"/></svg>`
    },
    {
      id: 'curly-f',
      label: 'Luna',
      svg: `<svg viewBox="0 0 80 80" xmlns="http://www.w3.org/2000/svg"><rect width="80" height="80" fill="#f7e7d4"/><g fill="#2d1e15"><circle cx="24" cy="28" r="9"/><circle cx="56" cy="28" r="9"/><circle cx="21" cy="38" r="8"/><circle cx="59" cy="38" r="8"/><circle cx="30" cy="19" r="9"/><circle cx="50" cy="19" r="9"/><circle cx="40" cy="16" r="9"/></g><path d="M16 80c3-16 12-23 24-23s21 7 24 23" fill="#b66a2e"/><rect x="34.5" y="45" width="11" height="14" rx="5" fill="#9c6644"/><circle cx="40" cy="63" r="3" fill="#f2cf66"/><ellipse cx="40" cy="35" rx="13.5" ry="15" fill="#b57a52"/><circle cx="34.5" cy="34.5" r="1.7" fill="#1e140f"/><circle cx="45.5" cy="34.5" r="1.7" fill="#1e140f"/><path d="M31.5 30c2-1.2 4-1.2 5.5 0M43 30c1.5-1.2 3.5-1.2 5.5 0" stroke="#2d1e15" stroke-width="1.5" stroke-linecap="round" fill="none"/><path d="M35.5 41.5c3 3 6 3 9 0" stroke="#f7e2d0" stroke-width="2" stroke-linecap="round" fill="none"/></svg>`
    },
    {
      id: 'cap-m',
      label: 'Leo',
      svg: `<svg viewBox="0 0 80 80" xmlns="http://www.w3.org/2000/svg"><rect width="80" height="80" fill="#dff0ea"/><path d="M15 80c3-15 12-23 25-23s22 8 25 23" fill="#3a6b8a"/><path d="M34 57l6 8 6-8" fill="#f4efe5"/><rect x="34.5" y="45" width="11" height="14" rx="5" fill="#e6b993"/><ellipse cx="40" cy="35" rx="14" ry="15.5" fill="#f2caa6"/><path d="M25 29c0-10 7-16 15-16 8.5 0 15 6 15 16H25z" fill="#22384a"/><path d="M25 28h32c2 0 3 2 1 3H25z" fill="#182936"/><circle cx="34.5" cy="36" r="1.7" fill="#231c16"/><circle cx="45.5" cy="36" r="1.7" fill="#231c16"/><path d="M32 32c2-1 4-1 5.5 0M42.5 32c1.5-1 3.5-1 5.5 0" stroke="#473326" stroke-width="1.5" stroke-linecap="round" fill="none"/><path d="M35.5 42.5c3 2.5 6 2.5 9 0" stroke="#a6644c" stroke-width="1.8" stroke-linecap="round" fill="none"/></svg>`
    },
    {
      id: 'hijab-f',
      label: 'Amira',
      svg: `<svg viewBox="0 0 80 80" xmlns="http://www.w3.org/2000/svg"><rect width="80" height="80" fill="#f3ebd3"/><path d="M18 80c2-19 10-30 22-30s20 11 22 30" fill="#8b6928"/><path d="M20 42c0-17 9-28 20-28s20 11 20 28c0 16-6 27-20 27S20 58 20 42z" fill="#c79e3c"/><path d="M22 50c4 8 10 12 18 12s14-4 18-12v14H22z" fill="#a88128"/><ellipse cx="40" cy="36" rx="12.8" ry="14.8" fill="#efd0b3"/><circle cx="40" cy="54" r="2.8" fill="#fff2b8" stroke="#7a5b14" stroke-width="1"/><circle cx="34.8" cy="35.5" r="1.6" fill="#2b2119"/><circle cx="45.2" cy="35.5" r="1.6" fill="#2b2119"/><path d="M32 31.2c2-1.2 4-1.2 5.4 0M42.6 31.2c1.4-1.2 3.4-1.2 5.4 0" stroke="#533726" stroke-width="1.4" stroke-linecap="round" fill="none"/><path d="M36 42.5c2.6 2 5.4 2 8 0" stroke="#b66062" stroke-width="1.8" stroke-linecap="round" fill="none"/></svg>`
    }
  ];

  function getAvatarSVG(id) {
    const found = AVATARS.find((a) => a.id === id) || AVATARS[0];
    return found.svg;
  }

  function sanitizeNickname(raw) {
    return String(raw || '').replace(/^@+/, '').replace(/[^a-zA-Z0-9._-]/g, '').slice(0, 20);
  }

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

  // 5 named AI opponents (inspired by Chess Fly & Checkers Online)
  const AI_BOTS = [
    { id: 'beginner', name: 'Tim', elo: 600, avatarId: 'cap-m', label: 'Boshlang‘ich', win: 20, loss: -5, draw: 8, winXp: 40, lossXp: 10, drawXp: 20 },
    { id: 'easy', name: 'Sardor', elo: 900, avatarId: 'classic-m', label: 'Oson', win: 30, loss: -10, draw: 10, winXp: 60, lossXp: 15, drawXp: 30 },
    { id: 'medium', name: 'Malika', elo: 1250, avatarId: 'classic-f', label: 'O‘rta', win: 50, loss: -20, draw: 15, winXp: 100, lossXp: 20, drawXp: 45 },
    { id: 'hard', name: 'Rustam', elo: 1600, avatarId: 'scholar-m', label: 'Qiyin', win: 80, loss: -30, draw: 25, winXp: 160, lossXp: 25, drawXp: 65 },
    { id: 'master', name: 'Amira', elo: 1950, avatarId: 'hijab-f', label: 'Grossmeyster', win: 120, loss: -40, draw: 40, winXp: 240, lossXp: 35, drawXp: 90 }
  ];

  function getBotById(id) {
    return AI_BOTS.find((b) => b.id === id) || AI_BOTS[2];
  }

  const WORLD_ARENAS = [
    { id: 'walnut', city: 'Toshkent', flag: '🇺🇿', desc: 'Issiq yong‘oq yog‘ochi', minLevel: 1, cost: 0, colors: ['#ead9bc', '#7a4f30'] },
    { id: 'emerald', city: 'Istanbul', flag: '🇹🇷', desc: 'Zumrad marmar zal', minLevel: 2, cost: 150, colors: ['#dde4dc', '#385c4f'] },
    { id: 'slate', city: 'London', flag: '🇬🇧', desc: 'Qirollik ko‘k klubi', minLevel: 3, cost: 250, colors: ['#cfd6e0', '#3c4a5f'] },
    { id: 'obsidian', city: 'Parij', flag: '🇫🇷', desc: 'Oltin va qora zal', minLevel: 4, cost: 400, colors: ['#d9cdb5', '#4b4238'] }
  ];

  const ACHIEVEMENTS = [
    { id: 'first-win', icon: '🏆', title: 'Birinchi g‘alaba', desc: 'Istalgan o‘yinda g‘alaba qozoning', coins: 25, xp: 40, check: (p) => p.wins >= 1 },
    { id: 'five-wins', icon: '👑', title: 'Tajribali o‘yinchi', desc: '5 ta g‘alabaga erishing', coins: 60, xp: 100, check: (p) => p.wins >= 5 },
    { id: 'streak-3', icon: '🔥', title: 'Ketma-ket 3 g‘alaba', desc: '3 ta o‘yinni ketma-ket yuting', coins: 50, xp: 80, check: (p) => p.bestStreak >= 3 },
    { id: 'first-puzzle', icon: '🧩', title: 'Birinchi masala', desc: '1 ta taktik masalani yeching', coins: 20, xp: 35, check: (p) => (p.solvedPuzzles || []).length >= 1 },
    { id: 'five-puzzles', icon: '🎯', title: 'Taktika ustasi', desc: '5 ta masalani yeching', coins: 50, xp: 90, check: (p) => (p.solvedPuzzles || []).length >= 5 },
    { id: 'all-puzzles', icon: '🧠', title: 'Daho shaxmatchi', desc: 'Barcha 12 ta masalani yeching', coins: 120, xp: 200, check: (p) => (p.solvedPuzzles || []).length >= 12 },
    { id: 'beat-master', icon: '⭐', title: 'Grossmeyster yengildi', desc: 'Amira (1950) ustidan g‘alaba', coins: 150, xp: 250, check: (p) => Boolean(p.beatMaster) },
    { id: 'pvp-fan', icon: '🤝', title: 'Do‘stlar bilan', desc: 'PvP o‘yinida qatnashing', coins: 25, xp: 40, check: (p) => (p.pvpMatches || 0) >= 1 },
    { id: 'rich-300', icon: '💰', title: 'Oltin xazina', desc: '300 ta tanga to‘plang', coins: 40, xp: 60, check: (p) => p.coins >= 300 },
    { id: 'level-5', icon: '🛡️', title: '5-daraja', desc: '5-darajaga (Bishop) yeting', coins: 80, xp: 100, check: (p) => getLevelInfo(p.xp).level >= 5 }
  ];

  const COIN_REWARDS = {
    ai: {
      beginner: { win: 20, loss: -5, draw: 8, winXp: 40, lossXp: 10, drawXp: 20, winTrophy: 8, drawTrophy: 3 },
      easy: { win: 30, loss: -10, draw: 10, winXp: 60, lossXp: 15, drawXp: 30, winTrophy: 12, drawTrophy: 4 },
      medium: { win: 50, loss: -20, draw: 15, winXp: 100, lossXp: 20, drawXp: 45, winTrophy: 18, drawTrophy: 6 },
      hard: { win: 80, loss: -30, draw: 25, winXp: 160, lossXp: 25, drawXp: 65, winTrophy: 26, drawTrophy: 8 },
      master: { win: 120, loss: -40, draw: 40, winXp: 240, lossXp: 35, drawXp: 90, winTrophy: 38, drawTrophy: 12 }
    },
    pvp: {
      win: 25,
      draw: 10,
      winXp: 40,
      drawXp: 25,
      winTrophy: 15,
      drawTrophy: 5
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
    opponent: loadSavedOpponent(),
    oppSelectedAvatar: 'beard-m',
    oppModalStartsGame: true,
    authEditMode: false,
    authSelectedAvatar: 'classic-m',
    // Timer
    elapsedSec: 0,
    clockInterval: null,
    // Drag
    drag: null,
    // Confetti
    confettiRAF: null,
    confettiParticles: [],
    // Coach hint highlight
    coachHint: null, // { fromR, fromC, toR, toC, text }
    // Puzzles state
    puzzleIndex: 0,
    puzzleEngine: null,
    puzzleSelected: null,
    puzzleLegal: [],
    puzzleSolvedCurrent: false,
    // PWA install prompt
    deferredInstallPrompt: null,
    // Active tab in Levels modal
    levelsTab: 'league'
  };

  const el = {};

  function $(id) {
    return document.getElementById(id);
  }

  function cacheElements() {
    el.authScreen = $('auth-screen');
    el.authEyebrow = $('auth-eyebrow');
    el.authTitle = $('auth-title');
    el.authSubtitle = $('auth-subtitle');
    el.authForm = $('auth-form');
    el.avatarGrid = $('avatar-grid');
    el.authName = $('auth-name');
    el.authNick = $('auth-nick');
    el.authError = $('auth-error');
    el.btnAuthSubmit = $('btn-auth-submit');
    el.btnAuthCancel = $('btn-auth-cancel');

    el.menuScreen = $('menu-screen');
    el.gameScreen = $('game-screen');
    el.btnMenuPlay = $('btn-menu-play');
    el.btnMenuResume = $('btn-menu-resume');
    el.btnMenuResumeTitle = $('btn-menu-resume-title');
    el.btnMenuResumeMeta = $('btn-menu-resume-meta');
    el.btnMenuLevels = $('btn-menu-levels');
    el.btnOpenLevels = $('btn-open-levels');
    el.btnEditProfile = $('btn-edit-profile');
    el.btnLvlEditProfile = $('btn-lvl-edit-profile');
    el.btnMenuSettings = $('btn-menu-settings');
    el.menuAiOptions = $('menu-ai-options');
    el.menuPvpOptions = $('menu-pvp-options');
    el.menuOppAvatar = $('menu-opp-avatar');
    el.menuOppName = $('menu-opp-name');
    el.btnEditOpp = $('btn-edit-opp');
    el.menuBotGrid = $('menu-bot-grid');
    el.menuDiffGroup = $('menu-difficulty-group');
    el.menuColorGroup = $('menu-color-group');
    el.btnMenuPuzzles = $('btn-menu-puzzles');
    el.btnMenuGifts = $('btn-menu-gifts');
    el.giftBadgeDot = $('gift-badge-dot');
    el.btnInstallApp = $('btn-install-app');
    el.menuEloVal = $('menu-elo-val');
    el.menuLeagueName = $('menu-league-name');
    el.menuRankVal = $('menu-rank-val');
    el.menuTrophyVal = $('menu-trophy-val');
    el.menuStreakVal = $('menu-streak-val');
    el.btnStatElo = $('btn-stat-elo');
    el.btnStatLeague = $('btn-stat-league');
    el.btnStatTrophies = $('btn-stat-trophies');
    el.btnStatStreak = $('btn-stat-streak');
    el.rewardTrophyChip = $('reward-trophy-chip');
    el.rewardEloChip = $('reward-elo-chip');
    el.tabPanelLeague = $('tab-panel-league');
    el.leagueHeroIcon = $('league-hero-icon');
    el.leagueHeroName = $('league-hero-name');
    el.leagueHeroRank = $('league-hero-rank');
    el.leagueHeroSub = $('league-hero-sub');
    el.leagueHeroBar = $('league-hero-bar');
    el.leagueTiersStrip = $('league-tiers-strip');
    el.leaderboardList = $('leaderboard-list');
    el.giftsModal = $('gifts-modal');
    el.btnCloseGifts = $('btn-close-gifts');
    el.giftsStreakPill = $('gifts-streak-pill');
    el.dailyCalendar = $('daily-calendar');
    el.btnClaimDaily = $('btn-claim-daily');
    el.missionsList = $('missions-list');
    el.btnOpenChest = $('btn-open-chest');
    el.menuPlayerAvatar = $('menu-player-avatar');
    el.menuPlayerName = $('menu-player-name');
    el.menuPlayerNick = $('menu-player-nick');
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

    el.evalBarWrap = $('eval-bar-wrap');
    el.evalFillWhite = $('eval-fill-white');
    el.evalScoreLabel = $('eval-score-label');
    el.coachBanner = $('coach-banner');
    el.coachText = $('coach-text');
    el.btnCoachClose = $('btn-coach-close');

    el.btnUndo = $('btn-undo');
    el.btnHint = $('btn-hint');
    el.btnMHint = $('btn-m-hint');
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
    el.optEvalBar = $('opt-evalbar');
    el.optAutoQueen = $('opt-autoqueen');
    el.optBoardTheme = $('opt-board-theme');

    el.levelsModal = $('levels-modal');
    el.levelsTabs = $('levels-tabs');
    el.tabPanelLevels = $('tab-panel-levels');
    el.tabPanelAchievements = $('tab-panel-achievements');
    el.tabPanelArenas = $('tab-panel-arenas');
    el.achievementsList = $('achievements-list');
    el.arenasList = $('arenas-list');

    el.puzzleModal = $('puzzle-modal');
    el.btnClosePuzzle = $('btn-close-puzzle');
    el.puzzleBadge = $('puzzle-badge');
    el.puzzleTitle = $('puzzle-title');
    el.puzzleCounter = $('puzzle-counter');
    el.puzzleStars = $('puzzle-stars');
    el.puzzleTurn = $('puzzle-turn');
    el.puzzleSolvedPill = $('puzzle-solved-pill');
    el.puzzleBoard = $('puzzle-board');
    el.puzzleFeedback = $('puzzle-feedback');
    el.btnPuzzlePrev = $('btn-puzzle-prev');
    el.btnPuzzleHint = $('btn-puzzle-hint');
    el.btnPuzzleReset = $('btn-puzzle-reset');
    el.btnPuzzleNext = $('btn-puzzle-next');
    el.btnCloseLevels = $('btn-close-levels');
    el.btnLevelsDone = $('btn-levels-done');
    el.lvlPlayerAvatar = $('lvl-player-avatar');
    el.lvlPlayerName = $('lvl-player-name');
    el.lvlPlayerNick = $('lvl-player-nick');
    el.lvlModalLevel = $('lvl-modal-level');

    el.pvpOppModal = $('pvp-opponent-modal');
    el.pvpOppForm = $('pvp-opp-form');
    el.oppAvatarGrid = $('opp-avatar-grid');
    el.oppName = $('opp-name');
    el.oppError = $('opp-error');
    el.btnOppStart = $('btn-opp-start');
    el.btnOppCancel = $('btn-opp-cancel');
    el.btnCloseOpp = $('btn-close-opp');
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
      const name = typeof d.name === 'string' ? d.name.trim().slice(0, 24) : '';
      const nickname = sanitizeNickname(d.nickname);
      const avatarId = AVATARS.some((a) => a.id === d.avatarId) ? d.avatarId : 'classic-m';
      return {
        v: 1,
        registered: Boolean(d.registered && name && nickname),
        name,
        nickname,
        avatarId,
        coins: Math.max(0, parseInt(d.coins, 10) || 0),
        xp: Math.max(0, parseInt(d.xp, 10) || 0),
        elo: Math.max(100, parseInt(d.elo, 10) || 800),
        trophies: Math.max(0, parseInt(d.trophies, 10) || 0),
        wins: Math.max(0, parseInt(d.wins, 10) || 0),
        losses: Math.max(0, parseInt(d.losses, 10) || 0),
        draws: Math.max(0, parseInt(d.draws, 10) || 0),
        streak: Math.max(0, parseInt(d.streak, 10) || 0),
        bestStreak: Math.max(0, parseInt(d.bestStreak, 10) || 0),
        dailyStreak: Math.max(0, parseInt(d.dailyStreak, 10) || 0),
        lastDailyClaim: typeof d.lastDailyClaim === 'string' ? d.lastDailyClaim : '',
        dailyDate: typeof d.dailyDate === 'string' ? d.dailyDate : '',
        dailyGames: Math.max(0, parseInt(d.dailyGames, 10) || 0),
        dailyWins: Math.max(0, parseInt(d.dailyWins, 10) || 0),
        dailyPuzzles: Math.max(0, parseInt(d.dailyPuzzles, 10) || 0),
        claimedMissions: Array.isArray(d.claimedMissions) ? d.claimedMissions : [],
        unlockedArenas: Array.isArray(d.unlockedArenas) ? d.unlockedArenas : ['walnut'],
        solvedPuzzles: Array.isArray(d.solvedPuzzles) ? d.solvedPuzzles : [],
        achievements: Array.isArray(d.achievements) ? d.achievements : [],
        beatMaster: Boolean(d.beatMaster),
        pvpMatches: Math.max(0, parseInt(d.pvpMatches, 10) || 0)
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

  function loadSavedOpponent() {
    try {
      const raw = global.localStorage.getItem(OPPONENT_STORAGE_KEY);
      if (!raw) return { name: '', avatarId: 'beard-m' };
      const d = JSON.parse(raw);
      return {
        name: typeof d.name === 'string' ? d.name.trim().slice(0, 24) : '',
        avatarId: AVATARS.some((a) => a.id === d.avatarId) ? d.avatarId : 'beard-m'
      };
    } catch (_) {
      return { name: '', avatarId: 'beard-m' };
    }
  }

  function saveOpponent() {
    try {
      global.localStorage.setItem(OPPONENT_STORAGE_KEY, JSON.stringify(state.opponent));
    } catch (_) {}
  }

  function renderOppAvatarPicker() {
    if (!el.oppAvatarGrid) return;
    const frag = document.createDocumentFragment();
    for (const av of AVATARS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      const isSelected = av.id === state.oppSelectedAvatar;
      btn.className = `avatar-choice${isSelected ? ' selected' : ''}`;
      btn.dataset.avatar = av.id;
      btn.setAttribute('role', 'radio');
      btn.setAttribute('aria-checked', isSelected ? 'true' : 'false');
      btn.innerHTML = `<span class="avatar-choice-img">${av.svg}</span><span class="avatar-choice-name">${av.label}</span>`;
      btn.addEventListener('click', () => {
        global.ChessAudio.unlock();
        global.ChessAudio.playClick();
        state.oppSelectedAvatar = av.id;
        el.oppAvatarGrid.querySelectorAll('.avatar-choice').forEach((node) => {
          const active = node.dataset.avatar === av.id;
          node.classList.toggle('selected', active);
          node.setAttribute('aria-checked', active ? 'true' : 'false');
        });
      });
      frag.appendChild(btn);
    }
    el.oppAvatarGrid.innerHTML = '';
    el.oppAvatarGrid.appendChild(frag);
  }

  function pickDefaultOppAvatar() {
    if (state.opponent && state.opponent.avatarId && state.opponent.avatarId !== state.profile.avatarId) {
      return state.opponent.avatarId;
    }
    const diff = AVATARS.find((a) => a.id !== state.profile.avatarId);
    return diff ? diff.id : 'beard-m';
  }

  function getAIAvatarId(difficulty) {
    const bot = getBotById(difficulty);
    if (bot.avatarId !== state.profile.avatarId) return bot.avatarId;
    const alt = AVATARS.find((a) => a.id !== state.profile.avatarId);
    return alt ? alt.id : bot.avatarId;
  }

  function renderBotPicker() {
    if (!el.menuBotGrid) return;
    const frag = document.createDocumentFragment();
    for (const bot of AI_BOTS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      const active = state.menuDifficulty === bot.id;
      btn.className = `bot-card${active ? ' selected' : ''}`;
      btn.dataset.bot = bot.id;
      btn.setAttribute('role', 'radio');
      btn.setAttribute('aria-checked', active ? 'true' : 'false');
      btn.title = `${bot.name} · ${bot.elo} (${bot.label})`;
      btn.innerHTML = `
        <span class="bot-avatar">${getAvatarSVG(bot.avatarId)}</span>
        <span class="bot-name">${bot.name}</span>
        <span class="bot-elo">${bot.elo}</span>
      `;
      btn.addEventListener('click', () => {
        global.ChessAudio.unlock();
        global.ChessAudio.playClick();
        state.menuDifficulty = bot.id;
        el.menuBotGrid.querySelectorAll('.bot-card').forEach((n) => {
          const isSel = n.dataset.bot === bot.id;
          n.classList.toggle('selected', isSel);
          n.setAttribute('aria-checked', isSel ? 'true' : 'false');
        });
      });
      frag.appendChild(btn);
    }
    el.menuBotGrid.innerHTML = '';
    el.menuBotGrid.appendChild(frag);
  }

  function renderOpponentPreviewUI() {
    if (el.menuOppAvatar) {
      const avId = (state.opponent && AVATARS.some((a) => a.id === state.opponent.avatarId))
        ? state.opponent.avatarId
        : pickDefaultOppAvatar();
      el.menuOppAvatar.innerHTML = getAvatarSVG(avId);
    }
    if (el.menuOppName) {
      el.menuOppName.textContent = (state.opponent && state.opponent.name) ? state.opponent.name : '2-o‘yinchi';
    }
  }

  function openPvpOpponentModal(startAfterSave = true) {
    if (!el.pvpOppModal) {
      if (startAfterSave) startNewGame();
      return;
    }
    state.oppModalStartsGame = Boolean(startAfterSave);
    el.oppError.classList.add('hidden');
    el.oppName.value = (state.opponent && state.opponent.name) || '';
    state.oppSelectedAvatar = pickDefaultOppAvatar();
    if (el.btnOppStart) {
      el.btnOppStart.textContent = state.oppModalStartsGame ? 'O‘yinni boshlash' : 'Saqlash';
    }
    renderOppAvatarPicker();
    el.pvpOppModal.classList.remove('hidden');
    requestAnimationFrame(() => el.oppName?.focus());
  }

  function handlePvpOpponentSubmit(e) {
    if (e && e.preventDefault) e.preventDefault();
    global.ChessAudio.unlock();

    const name = String(el.oppName.value || '').trim().slice(0, 24);
    if (name.length < 2) {
      el.oppError.textContent = 'Iltimos, kamida 2 ta harfdan iborat ism kiriting.';
      el.oppError.classList.remove('hidden');
      global.ChessAudio.playIllegal();
      return;
    }

    el.oppError.classList.add('hidden');
    global.ChessAudio.playClick();

    state.opponent = {
      name,
      avatarId: AVATARS.some((a) => a.id === state.oppSelectedAvatar)
        ? state.oppSelectedAvatar
        : 'beard-m'
    };
    saveOpponent();
    renderOpponentPreviewUI();
    el.pvpOppModal.classList.add('hidden');
    if (state.oppModalStartsGame) {
      startNewGame();
    } else {
      renderPlayerBars();
    }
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
    const displayName = state.profile.name || 'Player';
    const displayNick = state.profile.nickname ? `@${state.profile.nickname}` : '@player';
    const avatarSvg = getAvatarSVG(state.profile.avatarId);

    if (el.menuPlayerAvatar) el.menuPlayerAvatar.innerHTML = avatarSvg;
    if (el.menuPlayerName) el.menuPlayerName.textContent = displayName;
    if (el.menuPlayerNick) el.menuPlayerNick.textContent = displayNick;

    if (el.lvlPlayerAvatar) el.lvlPlayerAvatar.innerHTML = avatarSvg;
    if (el.lvlPlayerName) el.lvlPlayerName.textContent = displayName;
    if (el.lvlPlayerNick) el.lvlPlayerNick.textContent = displayNick;

    if (el.menuLevelNum) el.menuLevelNum.textContent = String(info.level);
    if (el.menuLevelTitle) el.menuLevelTitle.textContent = info.title;
    if (el.menuXpText) el.menuXpText.textContent = `${info.into} / ${info.span} XP`;
    if (el.menuXpBar) el.menuXpBar.style.width = `${info.pct}%`;
    if (el.menuCoinVal) el.menuCoinVal.textContent = String(state.profile.coins);

    if (el.headerLevelVal) el.headerLevelVal.textContent = `Lv.${info.level}`;
    if (el.headerCoinVal) el.headerCoinVal.textContent = String(state.profile.coins);

    // Elo / League / Rank / Trophies / Daily Streak / Gift badge
    const league = getLeagueInfo(state.profile.trophies);
    const lb = getLeaderboardData();
    if (el.menuEloVal) el.menuEloVal.textContent = String(state.profile.elo || 800);
    if (el.menuLeagueName) el.menuLeagueName.textContent = `${league.current.icon} ${league.current.name}`;
    if (el.menuRankVal) el.menuRankVal.textContent = `#${lb.myRank}`;
    if (el.menuTrophyVal) el.menuTrophyVal.textContent = `🏆 ${state.profile.trophies || 0}`;
    if (el.menuStreakVal) el.menuStreakVal.textContent = `🔥 ${state.profile.dailyStreak || 0}`;
    if (el.giftBadgeDot) el.giftBadgeDot.classList.toggle('hidden', !hasPendingGifts());

    renderOpponentPreviewUI();
  }

  function renderAvatarPicker() {
    if (!el.avatarGrid) return;
    const frag = document.createDocumentFragment();
    for (const av of AVATARS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      const isSelected = av.id === state.authSelectedAvatar;
      btn.className = `avatar-choice${isSelected ? ' selected' : ''}`;
      btn.dataset.avatar = av.id;
      btn.setAttribute('role', 'radio');
      btn.setAttribute('aria-checked', isSelected ? 'true' : 'false');
      btn.innerHTML = `<span class="avatar-choice-img">${av.svg}</span><span class="avatar-choice-name">${av.label}</span>`;
      btn.addEventListener('click', () => {
        global.ChessAudio.unlock();
        global.ChessAudio.playClick();
        state.authSelectedAvatar = av.id;
        el.avatarGrid.querySelectorAll('.avatar-choice').forEach((node) => {
          const active = node.dataset.avatar === av.id;
          node.classList.toggle('selected', active);
          node.setAttribute('aria-checked', active ? 'true' : 'false');
        });
      });
      frag.appendChild(btn);
    }
    el.avatarGrid.innerHTML = '';
    el.avatarGrid.appendChild(frag);
  }

  function openAuthScreen(isEdit = false) {
    cancelAI();
    cancelVictoryModal();
    stopConfetti();
    state.authEditMode = Boolean(isEdit);
    state.authSelectedAvatar = state.profile.avatarId || 'classic-m';

    el.authError.classList.add('hidden');
    el.authName.value = state.profile.name || '';
    el.authNick.value = state.profile.nickname || '';

    if (isEdit) {
      el.authEyebrow.textContent = 'Profil';
      el.authTitle.textContent = 'Profilni tahrirlash';
      el.authSubtitle.textContent = 'Ism, nik yoki profilingiz rasmini yangilang.';
      el.btnAuthSubmit.textContent = 'Saqlash';
      el.btnAuthCancel.classList.remove('hidden');
    } else {
      el.authEyebrow.textContent = 'Aurelia Chess';
      el.authTitle.textContent = 'Kirish';
      el.authSubtitle.textContent = 'O‘zingizga ism, nik va profil rasmini tanlang.';
      el.btnAuthSubmit.textContent = 'Kirish';
      el.btnAuthCancel.classList.add('hidden');
    }

    renderAvatarPicker();

    el.levelsModal.classList.add('hidden');
    el.settingsModal.classList.add('hidden');
    if (el.pvpOppModal) el.pvpOppModal.classList.add('hidden');
    el.menuScreen.classList.remove('active');
    el.gameScreen.classList.remove('active');
    el.authScreen.classList.add('active');
  }

  function handleAuthSubmit(e) {
    if (e && e.preventDefault) e.preventDefault();
    global.ChessAudio.unlock();

    const name = String(el.authName.value || '').trim().slice(0, 24);
    const nick = sanitizeNickname(el.authNick.value);

    if (name.length < 2) {
      el.authError.textContent = 'Iltimos, kamida 2 ta harfdan iborat ism kiriting.';
      el.authError.classList.remove('hidden');
      global.ChessAudio.playIllegal();
      return;
    }
    if (nick.length < 2) {
      el.authError.textContent = 'Nik kamida 2 ta belgi (harf, raqam, _ yoki .) bo‘lishi kerak.';
      el.authError.classList.remove('hidden');
      global.ChessAudio.playIllegal();
      return;
    }

    el.authError.classList.add('hidden');
    global.ChessAudio.playClick();

    state.profile.name = name;
    state.profile.nickname = nick;
    state.profile.avatarId = AVATARS.some((a) => a.id === state.authSelectedAvatar)
      ? state.authSelectedAvatar
      : 'classic-m';
    state.profile.registered = true;
    saveProfile();

    el.authScreen.classList.remove('active');
    showMenu();
    renderAll();
    showToast(state.authEditMode ? 'Profil saqlandi!' : `Xush kelibsiz, ${name}!`);
  }

  function checkAndGrantAchievements() {
    if (!Array.isArray(state.profile.achievements)) state.profile.achievements = [];
    const newly = [];
    for (const ach of ACHIEVEMENTS) {
      if (state.profile.achievements.includes(ach.id)) continue;
      if (ach.check(state.profile)) {
        state.profile.achievements.push(ach.id);
        state.profile.coins += ach.coins;
        state.profile.xp += ach.xp;
        newly.push(ach);
      }
    }
    if (newly.length > 0) {
      saveProfile();
      renderProfileUI();
      showToast(`${newly[0].icon} Yutuq: ${newly[0].title}! (+${newly[0].coins} tanga)`);
    }
  }

  function renderAchievementsList() {
    if (!el.achievementsList) return;
    const unlocked = state.profile.achievements || [];
    const frag = document.createDocumentFragment();
    for (const ach of ACHIEVEMENTS) {
      const done = unlocked.includes(ach.id);
      const row = document.createElement('div');
      row.className = `ach-row${done ? ' unlocked' : ''}`;
      row.innerHTML = `
        <span class="ach-icon">${ach.icon}</span>
        <div class="ach-info">
          <strong>${ach.title}</strong>
          <span>${ach.desc}</span>
        </div>
        <span class="ach-reward">${done ? '✓ Olindi' : `+${ach.coins} ●`}</span>
      `;
      frag.appendChild(row);
    }
    el.achievementsList.innerHTML = '';
    el.achievementsList.appendChild(frag);
  }

  function renderLeagueTab() {
    const t = Math.max(0, state.profile.trophies || 0);
    const league = getLeagueInfo(t);
    const { list, myRank } = getLeaderboardData();

    if (el.leagueHeroIcon) el.leagueHeroIcon.textContent = league.current.icon;
    if (el.leagueHeroName) el.leagueHeroName.textContent = `${league.current.name} ligasi`;
    if (el.leagueHeroRank) el.leagueHeroRank.textContent = `#${myRank} o‘rin`;
    if (el.leagueHeroSub) {
      el.leagueHeroSub.textContent = league.next
        ? `Keyingi liga: ${league.next.icon} ${league.next.name} (${t} / ${league.next.minTrophies} 🏆)`
        : `Eng yuqori Afsona ligasi! (${t} 🏆)`;
    }
    if (el.leagueHeroBar) el.leagueHeroBar.style.width = `${league.pct}%`;

    if (el.leagueTiersStrip) {
      el.leagueTiersStrip.innerHTML = LEAGUES.map((lv, i) => {
        const cls = i === league.idx ? 'current' : i < league.idx ? 'reached' : '';
        return `<span class="tier-pill ${cls}">${lv.icon} ${lv.name}</span>`;
      }).join('');
    }

    if (el.leaderboardList) {
      const frag = document.createDocumentFragment();
      list.forEach((p, idx) => {
        const rank = idx + 1;
        const lv = getLeagueInfo(p.trophies).current;
        const row = document.createElement('div');
        row.className = `lb-row${p.isMe ? ' me' : ''}${rank <= 3 ? ` top${rank}` : ''}`;
        const rankTxt = rank === 1 ? '🥇' : rank === 2 ? '🥈' : rank === 3 ? '🥉' : String(rank);
        row.innerHTML = `
          <span class="lb-rank">${rankTxt}</span>
          <span class="lb-avatar">${getAvatarSVG(p.avatarId)}</span>
          <div class="lb-meta">
            <strong>${p.name}${p.isMe ? ' (Siz)' : ''}</strong>
            <span>${lv.icon} ${lv.name} · ${p.elo} Elo</span>
          </div>
          <span class="lb-score">🏆 ${p.trophies}</span>
        `;
        frag.appendChild(row);
      });
      el.leaderboardList.innerHTML = '';
      el.leaderboardList.appendChild(frag);
    }
  }

  function renderGiftsModal() {
    ensureDailyReset();
    const today = todayKey();
    const claimedToday = state.profile.lastDailyClaim === today;
    const streak = state.profile.dailyStreak || 0;
    const activeDay = claimedToday
      ? ((streak - 1) % 7) + 1
      : (state.profile.lastDailyClaim === yesterdayKey() ? (streak % 7) + 1 : 1);

    if (el.giftsStreakPill) el.giftsStreakPill.textContent = `🔥 ${streak} kunlik seriya`;

    if (el.dailyCalendar) {
      const frag = document.createDocumentFragment();
      DAILY_GIFTS.forEach((g) => {
        const tile = document.createElement('div');
        const isClaimed = g.day < activeDay || (g.day === activeDay && claimedToday);
        const isToday = g.day === activeDay && !claimedToday;
        tile.className = `day-tile${g.day === 7 ? ' day-7' : ''}${isClaimed ? ' claimed' : ''}${isToday ? ' today' : ''}`;
        tile.innerHTML = `
          <span class="day-num">${g.day}-kun</span>
          <span class="day-icon">${isClaimed ? '✅' : g.icon}</span>
          <span class="day-reward">${g.label}</span>
        `;
        frag.appendChild(tile);
      });
      el.dailyCalendar.innerHTML = '';
      el.dailyCalendar.appendChild(frag);
    }

    if (el.btnClaimDaily) {
      el.btnClaimDaily.disabled = claimedToday;
      el.btnClaimDaily.textContent = claimedToday
        ? '✓ Bugungi sovg‘a olindi (ertaga qaytib keling)'
        : `🎁 ${activeDay}-kun sovg‘asini olish`;
    }

    if (el.missionsList) {
      const claimed = state.profile.claimedMissions || [];
      const frag = document.createDocumentFragment();
      DAILY_MISSIONS.forEach((m) => {
        const val = Math.min(m.goal, m.getVal(state.profile));
        const isDone = claimed.includes(m.id);
        const isReady = !isDone && val >= m.goal;
        const pct = Math.round((val / m.goal) * 100);
        const row = document.createElement('div');
        row.className = `mission-row${isReady ? ' ready' : ''}${isDone ? ' done' : ''}`;

        const info = document.createElement('div');
        info.className = 'mission-info';
        info.innerHTML = `
          <strong>${m.title} (${val}/${m.goal})</strong>
          <span>+${m.coins} ● · +${m.xp} XP · +${m.trophies} 🏆</span>
          <span class="xp-bar-track"><span class="xp-bar-fill" style="width:${pct}%"></span></span>
        `;

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `btn btn-sm mission-claim-btn ${isReady ? 'btn-gold' : 'btn-panel'}`;
        btn.disabled = !isReady;
        btn.textContent = isDone ? '✓ Olindi' : isReady ? 'Olish!' : `${val}/${m.goal}`;
        btn.addEventListener('click', () => claimMission(m));

        row.appendChild(info);
        row.appendChild(btn);
        frag.appendChild(row);
      });
      el.missionsList.innerHTML = '';
      el.missionsList.appendChild(frag);
    }

    if (el.btnOpenChest) {
      el.btnOpenChest.disabled = (state.profile.coins || 0) < 50;
    }
  }

  function openGiftsModal() {
    if (!el.giftsModal) return;
    renderGiftsModal();
    el.giftsModal.classList.remove('hidden');
  }

  function claimDailyGift() {
    ensureDailyReset();
    const today = todayKey();
    if (state.profile.lastDailyClaim === today) return;
    const isConsecutive = state.profile.lastDailyClaim === yesterdayKey();
    state.profile.dailyStreak = isConsecutive ? (state.profile.dailyStreak || 0) + 1 : 1;
    state.profile.lastDailyClaim = today;
    const dayIdx = (state.profile.dailyStreak - 1) % 7;
    const gift = DAILY_GIFTS[dayIdx];
    state.profile.coins += gift.coins;
    state.profile.xp += gift.xp;
    state.profile.trophies = (state.profile.trophies || 0) + gift.trophies;
    saveProfile();
    checkAndGrantAchievements();
    renderProfileUI();
    renderGiftsModal();
    global.ChessAudio.playCheckmate();
    launchConfetti();
    showToast(`🎁 ${gift.day}-kun sovg‘asi: +${gift.coins} ●, +${gift.xp} XP${gift.trophies ? `, +${gift.trophies} 🏆` : ''}`);
  }

  function claimMission(m) {
    ensureDailyReset();
    if (!Array.isArray(state.profile.claimedMissions)) state.profile.claimedMissions = [];
    if (state.profile.claimedMissions.includes(m.id)) return;
    if (m.getVal(state.profile) < m.goal) return;
    state.profile.claimedMissions.push(m.id);
    state.profile.coins += m.coins;
    state.profile.xp += m.xp;
    state.profile.trophies = (state.profile.trophies || 0) + m.trophies;
    saveProfile();
    checkAndGrantAchievements();
    renderProfileUI();
    renderGiftsModal();
    global.ChessAudio.playPromote();
    showToast(`✅ Vazifa bajarildi: +${m.coins} ●, +${m.trophies} 🏆`);
  }

  function openMysteryChest() {
    if ((state.profile.coins || 0) < 50) {
      showToast('Kamida 50 ta tanga kerak!');
      return;
    }
    state.profile.coins -= 50;
    const rewards = [
      { text: '💰 +120 tanga!', apply: (p) => { p.coins += 120; } },
      { text: '🏆 +25 kubok!', apply: (p) => { p.trophies = (p.trophies || 0) + 25; } },
      { text: '✨ +140 XP!', apply: (p) => { p.xp += 140; } },
      { text: '🎁 JEKPOT: +90 tanga va +20 🏆!', apply: (p) => { p.coins += 90; p.trophies = (p.trophies || 0) + 20; } },
      { text: '🪙 +65 tanga va +45 XP!', apply: (p) => { p.coins += 65; p.xp += 45; } }
    ];
    const prize = rewards[Math.floor(Math.random() * rewards.length)];
    prize.apply(state.profile);
    saveProfile();
    checkAndGrantAchievements();
    renderProfileUI();
    renderGiftsModal();
    global.ChessAudio.playCheckmate();
    launchConfetti();
    showToast(`🧰 Sovg‘a qutisi: ${prize.text}`);
  }

  function renderArenasList() {
    if (!el.arenasList) return;
    const info = getLevelInfo(state.profile.xp);
    const owned = Array.isArray(state.profile.unlockedArenas) ? state.profile.unlockedArenas : ['walnut'];
    const frag = document.createDocumentFragment();
    for (const arena of WORLD_ARENAS) {
      const unlocked = info.level >= arena.minLevel || owned.includes(arena.id) || arena.cost === 0;
      const active = state.settings.boardTheme === arena.id;
      const card = document.createElement('button');
      card.type = 'button';
      card.className = `arena-card${active ? ' active' : ''}`;
      card.innerHTML = `
        <div class="arena-head">
          <span class="arena-flag">${arena.flag}</span>
          <span class="arena-mini">
            <i style="background:${arena.colors[0]}"></i>
            <i style="background:${arena.colors[1]}"></i>
            <i style="background:${arena.colors[1]}"></i>
            <i style="background:${arena.colors[0]}"></i>
          </span>
        </div>
        <strong>${arena.city}</strong>
        <span>${arena.desc}</span>
        <span class="arena-status">${active ? '✓ Tanlangan' : unlocked ? 'Tanlash' : `Lv.${arena.minLevel} yoki ${arena.cost} ●`}</span>
      `;
      card.addEventListener('click', () => {
        global.ChessAudio.playClick();
        if (!unlocked) {
          if ((state.profile.coins || 0) >= arena.cost) {
            state.profile.coins -= arena.cost;
            if (!Array.isArray(state.profile.unlockedArenas)) state.profile.unlockedArenas = ['walnut'];
            state.profile.unlockedArenas.push(arena.id);
            saveProfile();
            renderProfileUI();
            showToast(`🎉 ${arena.flag} ${arena.city} arenasi ochildi!`);
          } else {
            showToast(`${arena.city} arenasi Lv.${arena.minLevel} da yoki ${arena.cost} ● ga ochiladi`);
            return;
          }
        }
        state.settings.boardTheme = arena.id;
        applySettings();
        saveSettings();
        renderArenasList();
        showToast(`${arena.flag} ${arena.city} arenasi tanlandi!`);
      });
      frag.appendChild(card);
    }
    el.arenasList.innerHTML = '';
    el.arenasList.appendChild(frag);
  }

  function switchLevelsTab(tab) {
    state.levelsTab = tab;
    if (el.levelsTabs) {
      el.levelsTabs.querySelectorAll('.tab-btn').forEach((b) => {
        b.classList.toggle('active', b.dataset.tab === tab);
      });
    }
    if (el.tabPanelLeague) el.tabPanelLeague.classList.toggle('hidden', tab !== 'league');
    if (el.tabPanelLevels) el.tabPanelLevels.classList.toggle('hidden', tab !== 'levels');
    if (el.tabPanelAchievements) el.tabPanelAchievements.classList.toggle('hidden', tab !== 'achievements');
    if (el.tabPanelArenas) el.tabPanelArenas.classList.toggle('hidden', tab !== 'arenas');
    if (tab === 'league') renderLeagueTab();
    if (tab === 'achievements') renderAchievementsList();
    if (tab === 'arenas') renderArenasList();
  }

  function renderLevelsModal() {
    checkAndGrantAchievements();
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
    switchLevelsTab(state.levelsTab || 'league');
  }

  function applyMatchRewards(status) {
    if (state.rewardApplied) return state.lastReward;
    ensureDailyReset();
    state.profileBeforeReward = { ...state.profile };
    const beforeInfo = getLevelInfo(state.profile.xp);
    let coinDelta = 0;
    let xpGain = 0;
    let trophyGain = 0;
    let eloDelta = 0;
    state.profile.dailyGames = (state.profile.dailyGames || 0) + 1;

    if (state.mode === 'ai') {
      const table = COIN_REWARDS.ai[state.difficulty] || COIN_REWARDS.ai.medium;
      const bot = getBotById(state.difficulty);
      const myElo = state.profile.elo || 800;
      const expected = 1 / (1 + Math.pow(10, (bot.elo - myElo) / 400));
      let actualScore = 0.5;
      if (status.result === 'draw') {
        coinDelta = table.draw;
        xpGain = table.drawXp;
        trophyGain = table.drawTrophy || 4;
        actualScore = 0.5;
        state.profile.draws++;
        state.profile.streak = 0;
      } else if (status.winner === state.humanColor) {
        coinDelta = table.win;
        xpGain = table.winXp;
        trophyGain = table.winTrophy || 12;
        actualScore = 1;
        state.profile.wins++;
        state.profile.dailyWins = (state.profile.dailyWins || 0) + 1;
        state.profile.streak++;
        if (state.difficulty === 'master') state.profile.beatMaster = true;
        if (state.profile.streak > state.profile.bestStreak) {
          state.profile.bestStreak = state.profile.streak;
        }
      } else {
        coinDelta = table.loss; // negative
        xpGain = table.lossXp;
        trophyGain = 0;
        actualScore = 0;
        state.profile.losses++;
        state.profile.streak = 0;
      }
      eloDelta = Math.round(32 * (actualScore - expected));
      state.profile.elo = Math.max(100, myElo + eloDelta);
    } else {
      state.profile.pvpMatches = (state.profile.pvpMatches || 0) + 1;
      if (status.result === 'draw') {
        coinDelta = COIN_REWARDS.pvp.draw;
        xpGain = COIN_REWARDS.pvp.drawXp;
        trophyGain = COIN_REWARDS.pvp.drawTrophy || 5;
        state.profile.draws++;
      } else {
        coinDelta = COIN_REWARDS.pvp.win;
        xpGain = COIN_REWARDS.pvp.winXp;
        trophyGain = COIN_REWARDS.pvp.winTrophy || 15;
        state.profile.wins++;
        state.profile.dailyWins = (state.profile.dailyWins || 0) + 1;
      }
    }

    const oldCoins = state.profile.coins;
    state.profile.coins = Math.max(0, oldCoins + coinDelta);
    const actualCoinDelta = state.profile.coins - oldCoins;
    state.profile.xp += xpGain;
    state.profile.trophies = (state.profile.trophies || 0) + trophyGain;
    saveProfile();
    checkAndGrantAchievements();

    const afterInfo = getLevelInfo(state.profile.xp);
    const reward = {
      coinDelta: actualCoinDelta,
      xpGain,
      trophyGain,
      eloDelta,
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
        opponent: state.mode === 'pvp' ? state.opponent : null,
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
    if (el.menuPvpOptions) {
      el.menuPvpOptions.classList.toggle('hidden', state.menuMode !== 'pvp');
    }

    if (el.menuBotGrid) renderBotPicker();
    if (el.menuDiffGroup) {
      el.menuDiffGroup.querySelectorAll('.seg-btn').forEach((b) => {
        b.classList.toggle('selected', b.dataset.difficulty === state.menuDifficulty);
      });
    }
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
      const bot = getBotById(state.difficulty);
      const col = state.humanColor === 'w' ? 'Oq' : 'Qora';
      el.btnMenuResumeMeta.textContent = `vs ${bot.name} (${bot.elo}) · ${col} · Yurish ${movesCount}`;
    } else {
      const p1 = state.profile.registered ? state.profile.name : 'White';
      const p2 = state.opponent && state.opponent.name ? state.opponent.name : 'Black';
      el.btnMenuResumeMeta.textContent = `${p1} vs ${p2} · Yurish ${movesCount}`;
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
      const validDiffs = ['beginner', 'easy', 'medium', 'hard', 'master'];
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
      if (data.mode === 'pvp' && data.opponent && typeof data.opponent.name === 'string') {
        state.opponent = {
          name: data.opponent.name.trim().slice(0, 24),
          avatarId: AVATARS.some((a) => a.id === data.opponent.avatarId) ? data.opponent.avatarId : 'beard-m'
        };
      }
      state.flipped = Boolean(data.flipped);
      state.elapsedSec = Math.max(0, parseInt(data.elapsedSec, 10) || 0);
      state.selected = null;
      state.legalForSelected = [];
      state.viewPly = null;
      clearCoachHint();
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
    if (el.optEvalBar) el.optEvalBar.checked = state.settings.evalBar !== false;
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
    if (el.pvpOppModal) el.pvpOppModal.classList.add('hidden');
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
    renderEvalBar();
    renderBoard();
    renderPlayerBars();
    renderStatusPanel();
    renderHistory();
    renderActionButtons();
  }

  function clearCoachHint() {
    state.coachHint = null;
    if (el.coachBanner) el.coachBanner.classList.add('hidden');
  }

  function explainMoveUz(move, engine) {
    const pieceNames = { P: 'Piyoda', N: 'Ot', B: 'Fil', R: 'Ruh', Q: 'Farzin', K: 'Shoh' };
    const pName = pieceNames[move.piece[1]] || 'Dona';
    const targetSq = `${FILES[move.toC]}${8 - move.toR}`;
    const sim = engine.clone();
    const rec = sim.makeMove(move.fromR, move.fromC, move.toR, move.toC, move.promotion || null);
    if (rec && rec.isCheckmate) return `${rec.san} — Mot qiluvchi hal qiluvchi zarba!`;
    if (move.castle === 'K') return `O-O — Qisqa rokirovka qilib shohni himoyalang!`;
    if (move.castle === 'Q') return `O-O-O — Uzun rokirovka qilib ruhni o‘yinga qo‘shing!`;
    if (move.promotion) return `${rec ? rec.san : targetSq} — Piyodani farzinga aylantiring!`;
    if (rec && rec.isCheck) return `${rec.san} — Shoh bering va bosimni oshiring!`;
    if (move.captured) return `${rec ? rec.san : targetSq} — ${pieceNames[move.captured[1]] || 'donani'} urib oling!`;
    return `${rec ? rec.san : `${pName} → ${targetSq}`} — ${pName}ni faolroq katakka olib chiqing.`;
  }

  function showCoachHint() {
    if (!isHumanTurn()) {
      showToast('Maslahat faqat sizning yurishingizda ishlaydi');
      return;
    }
    if (!global.ChessAI || !global.ChessAI.analyzeBestMove) return;
    const res = global.ChessAI.analyzeBestMove(state.engine, 900);
    if (!res || !res.move) {
      showToast('Yurish topilmadi');
      return;
    }
    const m = res.move;
    const text = explainMoveUz(m, state.engine);
    state.coachHint = { fromR: m.fromR, fromC: m.fromC, toR: m.toR, toC: m.toC, text };
    if (el.coachText) el.coachText.textContent = text;
    if (el.coachBanner) el.coachBanner.classList.remove('hidden');
    global.ChessAudio.playClick();
    renderBoard();
  }

  function renderEvalBar() {
    if (!el.evalBarWrap || !el.evalFillWhite || !el.evalScoreLabel) return;
    const visible = state.settings.evalBar !== false;
    el.evalBarWrap.classList.toggle('hidden', !visible);
    if (!visible || !global.ChessAI || !global.ChessAI.evaluateBoard) return;

    const snap = getDisplaySnapshot();
    const isLive = isLiveView();
    const status = isLive ? state.engine.getStatus() : null;
    if (status && status.reason === 'checkmate') {
      const whiteWon = status.winner === 'w';
      el.evalFillWhite.style.width = whiteWon ? '100%' : '0%';
      el.evalScoreLabel.textContent = whiteWon ? '1-0' : '0-1';
      return;
    }

    const evalTarget = isLive ? state.engine : { board: snap.board, turn: snap.turn };
    const rawCp = global.ChessAI.evaluateBoard(evalTarget);
    // Convert from side-to-move perspective to White perspective
    const whiteCp = evalTarget.turn === 'w' ? rawCp : -rawCp;
    const pawns = whiteCp / 100;
    const clamped = Math.max(-800, Math.min(800, whiteCp));
    const pct = Math.round(50 + (clamped / 800) * 46);
    el.evalFillWhite.style.width = `${pct}%`;
    const sign = pawns > 0.05 ? '+' : '';
    el.evalScoreLabel.textContent = `${sign}${pawns.toFixed(1)}`;
  }

  function renderHeader() {
    if (state.mode === 'ai') {
      const bot = getBotById(state.difficulty);
      el.headerModePill.textContent = `vs ${bot.name} · ${bot.elo}`;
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
        if (isLive && state.coachHint) {
          if (state.coachHint.fromR === r && state.coachHint.fromC === c) sq.classList.add('coach-from');
          if (state.coachHint.toR === r && state.coachHint.toC === c) sq.classList.add('coach-to');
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

      const showHumanProfile = state.profile.registered && (
        (state.mode === 'ai' && !isAI) ||
        (state.mode === 'pvp' && isWhite)
      );
      const showOpponentProfile = (state.mode === 'pvp' && !isWhite) || (state.mode === 'ai' && isAI);

      if (showHumanProfile) {
        avatarEl.classList.add('has-photo');
        avatarEl.innerHTML = getAvatarSVG(state.profile.avatarId);
      } else if (showOpponentProfile) {
        avatarEl.classList.add('has-photo');
        if (state.mode === 'ai' && isAI) {
          avatarEl.innerHTML = getAvatarSVG(getAIAvatarId(state.difficulty));
        } else {
          const oppAvatarId = (state.opponent && AVATARS.some((a) => a.id === state.opponent.avatarId))
            ? state.opponent.avatarId
            : pickDefaultOppAvatar();
          avatarEl.innerHTML = getAvatarSVG(oppAvatarId);
        }
      } else {
        avatarEl.classList.remove('has-photo');
        avatarEl.innerHTML = global.ChessPieces.getPieceSVG(color + 'K');
      }

      if (state.mode === 'ai') {
        const bot = getBotById(state.difficulty);
        const humanLabel = state.profile.registered
          ? `${state.profile.name} (@${state.profile.nickname})`
          : (isWhite ? 'White' : 'Black');
        nameEl.textContent = isAI ? `${bot.name} (${bot.elo})` : humanLabel;
        badgeEl.textContent = isAI ? bot.label : 'Siz';
        badgeEl.classList.remove('hidden');
      } else {
        const p1Label = state.profile.registered
          ? `${state.profile.name} (@${state.profile.nickname})`
          : 'White Player';
        const p2Label = (state.opponent && state.opponent.name) ? state.opponent.name : '2-o‘yinchi';
        nameEl.textContent = isWhite ? p1Label : p2Label;
        badgeEl.textContent = isWhite ? 'White' : 'Black';
        badgeEl.classList.remove('hidden');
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
      clearCoachHint();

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
      el.rewardCoinsChip.textContent = `${sign}${reward.coinDelta} Tanga`;
      el.rewardCoinsChip.classList.toggle('coin-gain', reward.coinDelta >= 0);
      el.rewardCoinsChip.classList.toggle('coin-loss', reward.coinDelta < 0);
    }
    if (el.rewardXpChip) {
      el.rewardXpChip.textContent = `+${reward.xpGain} XP`;
    }
    if (el.rewardTrophyChip) {
      el.rewardTrophyChip.textContent = `+${reward.trophyGain || 0} 🏆`;
    }
    if (el.rewardEloChip) {
      const ed = reward.eloDelta || 0;
      const es = ed >= 0 ? '+' : '';
      el.rewardEloChip.textContent = state.mode === 'ai' ? `${es}${ed} Elo` : `${state.profile.elo || 800} Elo`;
      el.rewardEloChip.classList.toggle('elo-gain', ed >= 0);
      el.rewardEloChip.classList.toggle('elo-loss', ed < 0);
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

      const bot = getBotById(state.difficulty);
      el.victoryEyebrow.textContent = 'Checkmate';
      if (playerWon) {
        el.victoryTitle.textContent = 'G‘alaba!';
        el.victorySubtitle.textContent = `Shoh-mot! Siz ${bot.name} (${bot.elo}) ustidan g‘alaba qozondingiz.`;
      } else if (aiWon) {
        el.victoryTitle.textContent = 'Mag‘lubiyat';
        el.victorySubtitle.textContent = `${bot.name} (${bot.elo}) shoh-mot qildi. Yana urinib ko‘ring!`;
      } else {
        const winnerName = status.winner === 'w'
          ? (state.profile.registered ? state.profile.name : 'White')
          : ((state.opponent && state.opponent.name) ? state.opponent.name : 'Black');
        el.victoryTitle.textContent = `${winnerName} Wins!`;
        el.victorySubtitle.textContent = `A masterful checkmate by ${winnerName}.`;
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
        if (el.menuPvpOptions) {
          el.menuPvpOptions.classList.toggle('hidden', state.menuMode !== 'pvp');
          if (state.menuMode === 'pvp') renderOpponentPreviewUI();
        }
      });
    });

    if (el.btnEditOpp) {
      el.btnEditOpp.addEventListener('click', () => {
        global.ChessAudio.unlock();
        global.ChessAudio.playClick();
        openPvpOpponentModal(false);
      });
    }

    // Menu difficulty (safe guard for legacy segmented control + new bot grid)
    if (el.menuDiffGroup) {
      el.menuDiffGroup.querySelectorAll('.seg-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          global.ChessAudio.unlock();
          global.ChessAudio.playClick();
          el.menuDiffGroup.querySelectorAll('.seg-btn').forEach((b) => b.classList.remove('selected'));
          btn.classList.add('selected');
          state.menuDifficulty = btn.dataset.difficulty;
        });
      });
    }

    // Levels modal tabs (Darajalar / Yutuqlar / Arenalar)
    if (el.levelsTabs) {
      el.levelsTabs.querySelectorAll('.tab-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          global.ChessAudio.playClick();
          switchLevelsTab(btn.dataset.tab);
        });
      });
    }

    // Coach Hint buttons
    if (el.btnHint) el.btnHint.addEventListener('click', showCoachHint);
    if (el.btnMHint) el.btnMHint.addEventListener('click', showCoachHint);
    if (el.btnCoachClose) el.btnCoachClose.addEventListener('click', () => {
      clearCoachHint();
      renderBoard();
    });

    if (el.optEvalBar) {
      el.optEvalBar.addEventListener('change', () => {
        state.settings.evalBar = el.optEvalBar.checked;
        saveSettings();
        renderEvalBar();
      });
    }

    // Interactive Tactical Puzzles bindings
    if (el.btnMenuGifts) {
      el.btnMenuGifts.addEventListener('click', () => {
        global.ChessAudio.unlock();
        global.ChessAudio.playClick();
        openGiftsModal();
      });
    }
    const closeGifts = () => {
      global.ChessAudio.playClick();
      if (el.giftsModal) el.giftsModal.classList.add('hidden');
    };
    if (el.btnCloseGifts) el.btnCloseGifts.addEventListener('click', closeGifts);
    if (el.giftsModal) {
      el.giftsModal.addEventListener('click', (e) => {
        if (e.target === el.giftsModal) closeGifts();
      });
    }
    if (el.btnClaimDaily) el.btnClaimDaily.addEventListener('click', claimDailyGift);
    if (el.btnOpenChest) el.btnOpenChest.addEventListener('click', openMysteryChest);

    // Quick profile stat pills open Leagues / Gifts
    const openLeagueTab = () => {
      global.ChessAudio.unlock();
      global.ChessAudio.playClick();
      state.levelsTab = 'league';
      renderLevelsModal();
      el.levelsModal.classList.remove('hidden');
    };
    if (el.btnStatElo) el.btnStatElo.addEventListener('click', openLeagueTab);
    if (el.btnStatLeague) el.btnStatLeague.addEventListener('click', openLeagueTab);
    if (el.btnStatTrophies) el.btnStatTrophies.addEventListener('click', openLeagueTab);
    if (el.btnStatStreak) el.btnStatStreak.addEventListener('click', () => {
      global.ChessAudio.unlock();
      global.ChessAudio.playClick();
      openGiftsModal();
    });

    if (el.btnMenuPuzzles) {
      el.btnMenuPuzzles.addEventListener('click', () => {
        global.ChessAudio.unlock();
        global.ChessAudio.playClick();
        openPuzzleModal(state.puzzleIndex || 0);
      });
    }
    const closePuzzle = () => {
      global.ChessAudio.playClick();
      if (el.puzzleModal) el.puzzleModal.classList.add('hidden');
    };
    if (el.btnClosePuzzle) el.btnClosePuzzle.addEventListener('click', closePuzzle);
    if (el.puzzleModal) {
      el.puzzleModal.addEventListener('click', (e) => {
        if (e.target === el.puzzleModal) closePuzzle();
      });
    }
    if (el.btnPuzzlePrev) el.btnPuzzlePrev.addEventListener('click', () => {
      global.ChessAudio.playClick();
      const total = (global.ChessPuzzles || []).length;
      if (total > 0) loadPuzzle((state.puzzleIndex - 1 + total) % total);
    });
    if (el.btnPuzzleNext) el.btnPuzzleNext.addEventListener('click', () => {
      global.ChessAudio.playClick();
      const total = (global.ChessPuzzles || []).length;
      if (total > 0) loadPuzzle((state.puzzleIndex + 1) % total);
    });
    if (el.btnPuzzleReset) el.btnPuzzleReset.addEventListener('click', () => {
      global.ChessAudio.playClick();
      loadPuzzle(state.puzzleIndex);
    });
    if (el.btnPuzzleHint) el.btnPuzzleHint.addEventListener('click', showPuzzleHint);

    // PWA Install Prompt
    global.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      state.deferredInstallPrompt = e;
      if (el.btnInstallApp) el.btnInstallApp.classList.remove('hidden');
    });
    if (el.btnInstallApp) {
      el.btnInstallApp.addEventListener('click', async () => {
        if (!state.deferredInstallPrompt) return;
        state.deferredInstallPrompt.prompt();
        const choice = await state.deferredInstallPrompt.userChoice;
        if (choice && choice.outcome === 'accepted') {
          el.btnInstallApp.classList.add('hidden');
          showToast('Ilova o‘rnatildi!');
        }
        state.deferredInstallPrompt = null;
      });
    }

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
      if (state.menuMode === 'pvp') {
        openPvpOpponentModal(true);
      } else {
        startNewGame();
      }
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

    // Login / Profile Edit form bindings
    if (el.authForm) {
      el.authForm.addEventListener('submit', handleAuthSubmit);
    }
    if (el.btnAuthCancel) {
      el.btnAuthCancel.addEventListener('click', () => {
        global.ChessAudio.playClick();
        el.authScreen.classList.remove('active');
        showMenu();
      });
    }
    if (el.btnEditProfile) {
      el.btnEditProfile.addEventListener('click', () => {
        global.ChessAudio.playClick();
        openAuthScreen(true);
      });
    }
    if (el.btnLvlEditProfile) {
      el.btnLvlEditProfile.addEventListener('click', () => {
        global.ChessAudio.playClick();
        openAuthScreen(true);
      });
    }

    // PvP Opponent setup modal bindings
    if (el.pvpOppForm) {
      el.pvpOppForm.addEventListener('submit', handlePvpOpponentSubmit);
    }
    const closeOppModal = () => {
      global.ChessAudio.playClick();
      el.pvpOppModal.classList.add('hidden');
    };
    if (el.btnOppCancel) el.btnOppCancel.addEventListener('click', closeOppModal);
    if (el.btnCloseOpp) el.btnCloseOpp.addEventListener('click', closeOppModal);
    if (el.pvpOppModal) {
      el.pvpOppModal.addEventListener('click', (e) => {
        if (e.target === el.pvpOppModal) closeOppModal();
      });
    }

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
      if (e.key === 'Escape') {
        if (!el.settingsModal.classList.contains('hidden')) {
          el.settingsModal.classList.add('hidden');
          return;
        }
        if (!el.levelsModal.classList.contains('hidden')) {
          el.levelsModal.classList.add('hidden');
          return;
        }
        if (el.pvpOppModal && !el.pvpOppModal.classList.contains('hidden')) {
          el.pvpOppModal.classList.add('hidden');
          return;
        }
        if (el.puzzleModal && !el.puzzleModal.classList.contains('hidden')) {
          el.puzzleModal.classList.add('hidden');
          return;
        }
        if (el.giftsModal && !el.giftsModal.classList.contains('hidden')) {
          el.giftsModal.classList.add('hidden');
          return;
        }
      }
      if (!el.gameScreen.classList.contains('active')) return;
      if (e.key === 'Escape') {
        if (!el.promoModal.classList.contains('hidden')) {
          state.pendingPromotion = null;
          el.promoModal.classList.add('hidden');
        } else {
          clearSelection();
        }
      } else if (e.key.toLowerCase() === 'h' && !e.metaKey && !e.ctrlKey && !e.altKey) {
        showCoachHint();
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

  // ==================== INTERACTIVE TACTICAL PUZZLES ====================
  function openPuzzleModal(index = 0) {
    const list = global.ChessPuzzles || [];
    if (list.length === 0 || !el.puzzleModal) return;
    loadPuzzle(index);
    el.puzzleModal.classList.remove('hidden');
  }

  function loadPuzzle(index) {
    const list = global.ChessPuzzles || [];
    if (list.length === 0) return;
    const safeIdx = ((index % list.length) + list.length) % list.length;
    const p = list[safeIdx];
    state.puzzleIndex = safeIdx;
    state.puzzleEngine = new global.ChessEngine(p.fen);
    state.puzzleSelected = null;
    state.puzzleLegal = [];
    state.puzzleHintMove = null;
    state.puzzleSolvedCurrent = (state.profile.solvedPuzzles || []).includes(p.id);

    if (el.puzzleBadge) el.puzzleBadge.textContent = p.category;
    if (el.puzzleTitle) el.puzzleTitle.textContent = p.title;
    if (el.puzzleCounter) el.puzzleCounter.textContent = `${safeIdx + 1} / ${list.length}`;
    if (el.puzzleStars) el.puzzleStars.textContent = '★'.repeat(p.stars) + '☆'.repeat(3 - p.stars);
    if (el.puzzleTurn) el.puzzleTurn.textContent = state.puzzleEngine.turn === 'w' ? 'Oq yuradi' : 'Qora yuradi';
    if (el.puzzleSolvedPill) {
      el.puzzleSolvedPill.textContent = `${(state.profile.solvedPuzzles || []).length}/${list.length} yechildi`;
    }
    if (el.puzzleFeedback) {
      el.puzzleFeedback.className = 'puzzle-feedback';
      el.puzzleFeedback.textContent = state.puzzleSolvedCurrent
        ? '✓ Avval yechilgan — yana sinab ko‘rishingiz mumkin!'
        : 'Eng yaxshi yurishni toping va mot qiling!';
    }
    renderPuzzleBoard();
  }

  function showPuzzleHint() {
    const list = global.ChessPuzzles || [];
    const p = list[state.puzzleIndex];
    if (!p || !state.puzzleEngine) return;
    const uci = p.solution[0];
    const from = global.ChessConstants.algebraicToSq(uci.slice(0, 2));
    const to = global.ChessConstants.algebraicToSq(uci.slice(2, 4));
    state.puzzleHintMove = { fromR: from.r, fromC: from.c, toR: to.r, toC: to.c };
    if (el.puzzleFeedback) {
      el.puzzleFeedback.className = 'puzzle-feedback';
      el.puzzleFeedback.textContent = `💡 ${p.hint}`;
    }
    global.ChessAudio.playClick();
    renderPuzzleBoard();
  }

  function handlePuzzleSquareClick(r, c) {
    const list = global.ChessPuzzles || [];
    const p = list[state.puzzleIndex];
    const eng = state.puzzleEngine;
    if (!p || !eng || eng.getStatus().over) return;

    if (state.puzzleSelected) {
      const targetMove = state.puzzleLegal.find((m) => m.toR === r && m.toC === c);
      if (targetMove) {
        const expected = p.solution[0];
        const moveUci = `${FILES[targetMove.fromC]}${8 - targetMove.fromR}${FILES[targetMove.toC]}${8 - targetMove.toR}${(targetMove.promotion || '').toLowerCase()}`;
        if (moveUci === expected || moveUci.slice(0, 4) === expected.slice(0, 4)) {
          eng.makeMove(targetMove.fromR, targetMove.fromC, targetMove.toR, targetMove.toC, targetMove.promotion || null);
          state.puzzleSelected = null;
          state.puzzleLegal = [];
          state.puzzleHintMove = null;
          global.ChessAudio.playCheckmate();
          launchConfetti();

          if (!Array.isArray(state.profile.solvedPuzzles)) state.profile.solvedPuzzles = [];
          if (!state.profile.solvedPuzzles.includes(p.id)) {
            ensureDailyReset();
            state.profile.solvedPuzzles.push(p.id);
            state.profile.dailyPuzzles = (state.profile.dailyPuzzles || 0) + 1;
            state.profile.coins += p.rewardCoins || 15;
            state.profile.xp += p.rewardXp || 30;
            state.profile.trophies = (state.profile.trophies || 0) + 10;
            saveProfile();
            renderProfileUI();
            checkAndGrantAchievements();
            if (el.puzzleSolvedPill) {
              el.puzzleSolvedPill.textContent = `${state.profile.solvedPuzzles.length}/${list.length} yechildi`;
            }
          }
          if (el.puzzleFeedback) {
            el.puzzleFeedback.className = 'puzzle-feedback ok';
            el.puzzleFeedback.textContent = `🎉 Barakalla! ${p.explanation} (+${p.rewardCoins || 15} tanga, +10 🏆)`;
          }
          renderPuzzleBoard();
          return;
        }
        // Wrong move feedback
        global.ChessAudio.playIllegal();
        state.puzzleSelected = null;
        state.puzzleLegal = [];
        if (el.puzzleFeedback) {
          el.puzzleFeedback.className = 'puzzle-feedback err';
          el.puzzleFeedback.textContent = 'Bu eng yaxshi yurish emas. Yana urinib ko‘ring yoki «Yordam» tugmasini bosing!';
        }
        renderPuzzleBoard();
        return;
      }
    }

    const piece = eng.getPiece(r, c);
    if (piece && piece[0] === eng.turn) {
      state.puzzleSelected = { r, c };
      state.puzzleLegal = eng.getLegalMovesFrom(r, c);
      renderPuzzleBoard();
    } else {
      state.puzzleSelected = null;
      state.puzzleLegal = [];
      renderPuzzleBoard();
    }
  }

  function renderPuzzleBoard() {
    if (!el.puzzleBoard || !state.puzzleEngine) return;
    const eng = state.puzzleEngine;
    const flipped = eng.turn === 'b' && eng.history.length === 0;
    const lastMove = eng.history[eng.history.length - 1] || null;
    const legalMap = new Set(state.puzzleLegal.map((m) => `${m.toR},${m.toC}`));
    const frag = document.createDocumentFragment();

    for (let vr = 0; vr < 8; vr++) {
      for (let vc = 0; vc < 8; vc++) {
        const r = flipped ? 7 - vr : vr;
        const c = flipped ? 7 - vc : vc;
        const sq = document.createElement('div');
        sq.className = `square ${(r + c) % 2 === 0 ? 'light' : 'dark'}`;
        if (state.puzzleSelected && state.puzzleSelected.r === r && state.puzzleSelected.c === c) {
          sq.classList.add('selected');
        }
        if (lastMove && ((lastMove.fromR === r && lastMove.fromC === c) || (lastMove.toR === r && lastMove.toC === c))) {
          sq.classList.add('last-move');
        }
        if (state.puzzleHintMove) {
          if (state.puzzleHintMove.fromR === r && state.puzzleHintMove.fromC === c) sq.classList.add('coach-from');
          if (state.puzzleHintMove.toR === r && state.puzzleHintMove.toC === c) sq.classList.add('coach-to');
        }
        if (legalMap.has(`${r},${c}`)) {
          const hint = document.createElement('span');
          hint.className = `move-hint ${eng.getPiece(r, c) ? 'capture' : 'quiet'}`;
          sq.appendChild(hint);
        }
        const code = eng.getPiece(r, c);
        if (code) {
          const pe = document.createElement('div');
          pe.className = 'piece';
          pe.innerHTML = global.ChessPieces.getPieceSVG(code);
          sq.appendChild(pe);
        }
        sq.addEventListener('click', () => {
          global.ChessAudio.unlock();
          handlePuzzleSquareClick(r, c);
        });
        frag.appendChild(sq);
      }
    }
    el.puzzleBoard.innerHTML = '';
    el.puzzleBoard.appendChild(frag);
  }

  function registerServiceWorker() {
    if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    }
  }

  function init() {
    global.ChessPieces.ensureDefs();
    cacheElements();
    applySettings();
    bindEvents();
    renderBotPicker();
    renderProfileUI();
    loadSavedGame();
    updateResumeButton();
    renderAll();
    registerServiceWorker();

    if (!state.profile.registered) {
      openAuthScreen(false);
    } else {
      showMenu();
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  // Expose debug/test handle cleanly
  global.AureliaChess = { state, startNewGame, restartMatch, jumpToPly };
})(window);

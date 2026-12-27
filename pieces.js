/* ============================================================
   AURELIA CHESS — Realistic Luxury Staunton SVG Pieces
   Shared <defs> gradients injected once for crisp zero-collision
   rendering across board, drag ghost, captured tray & modals.
   ============================================================ */
(function (global) {
  'use strict';

  const DEFS_SVG = `
  <svg id="chess-svg-defs" aria-hidden="true" style="position:absolute;width:0;height:0;overflow:hidden;pointer-events:none">
    <defs>
      <!-- Ivory / White Piece Gradients -->
      <linearGradient id="wp-body" x1="18%" y1="8%" x2="86%" y2="92%">
        <stop offset="0%" stop-color="#fffdf7"/>
        <stop offset="32%" stop-color="#f5ecd8"/>
        <stop offset="68%" stop-color="#d9c8a5"/>
        <stop offset="100%" stop-color="#a89068"/>
      </linearGradient>
      <linearGradient id="wp-hi" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#ffffff" stop-opacity="0.92"/>
        <stop offset="55%" stop-color="#fff7e2" stop-opacity="0.22"/>
        <stop offset="100%" stop-color="#8b7047" stop-opacity="0.1"/>
      </linearGradient>
      <linearGradient id="wp-base" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stop-color="#c3ae86"/>
        <stop offset="28%" stop-color="#fff7e4"/>
        <stop offset="62%" stop-color="#e3d3b1"/>
        <stop offset="100%" stop-color="#997f57"/>
      </linearGradient>
      <linearGradient id="wp-gold" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stop-color="#9a751b"/>
        <stop offset="45%" stop-color="#f3d87a"/>
        <stop offset="100%" stop-color="#856314"/>
      </linearGradient>

      <!-- Obsidian / Black Piece Gradients -->
      <linearGradient id="bp-body" x1="16%" y1="6%" x2="84%" y2="94%">
        <stop offset="0%" stop-color="#5d6370"/>
        <stop offset="28%" stop-color="#31353e"/>
        <stop offset="66%" stop-color="#191c22"/>
        <stop offset="100%" stop-color="#0b0d11"/>
      </linearGradient>
      <linearGradient id="bp-hi" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#a6b0c4" stop-opacity="0.48"/>
        <stop offset="45%" stop-color="#525a6c" stop-opacity="0.1"/>
        <stop offset="100%" stop-color="#000000" stop-opacity="0"/>
      </linearGradient>
      <linearGradient id="bp-base" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stop-color="#101217"/>
        <stop offset="30%" stop-color="#4e5461"/>
        <stop offset="64%" stop-color="#22262e"/>
        <stop offset="100%" stop-color="#0b0c10"/>
      </linearGradient>
      <linearGradient id="bp-gold" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stop-color="#8e6c1a"/>
        <stop offset="50%" stop-color="#ecd076"/>
        <stop offset="100%" stop-color="#7c5d14"/>
      </linearGradient>
    </defs>
  </svg>`;

  function ensureDefs() {
    if (typeof document !== 'undefined' && !document.getElementById('chess-svg-defs')) {
      document.body.insertAdjacentHTML('afterbegin', DEFS_SVG);
    }
  }

  function palette(color) {
    if (color === 'w') {
      return {
        body: 'url(#wp-body)',
        hi: 'url(#wp-hi)',
        base: 'url(#wp-base)',
        trim: 'url(#wp-gold)',
        stroke: '#4a3922',
        detail: '#7e6540',
        specular: 'rgba(255,255,255,0.72)'
      };
    }
    return {
      body: 'url(#bp-body)',
      hi: 'url(#bp-hi)',
      base: 'url(#bp-base)',
      trim: 'url(#bp-gold)',
      stroke: '#c8a64a',
      detail: '#d4b55b',
      specular: 'rgba(218,225,240,0.34)'
    };
  }

  // Classic Staunton silhouettes sculpted in 100x100 viewBox
  const SHAPES = {
    // PAWN
    P: (p, isW) => `
      <g stroke="${p.stroke}" stroke-width="${isW ? '2.4' : '1.9'}" stroke-linecap="round" stroke-linejoin="round">
        <!-- Base -->
        <path d="M23 86 C23 81 29 77 33 74 L67 74 C71 77 77 81 77 86 C77 88.5 74.5 90 71 90 L29 90 C25.5 90 23 88.5 23 86 Z" fill="${p.base}"/>
        <path d="M28 84.5 Q50 81.5 72 84.5" fill="none" stroke="${p.trim}" stroke-width="1.6"/>
        <!-- Body -->
        <path d="M35 74 C38 64 41 53 40 43 L60 43 C59 53 62 64 65 74 Z" fill="${p.body}"/>
        <path d="M40 44 C41.5 53 39 63 36.5 73 L44 73 C44.5 63 45 53 44 44 Z" fill="${p.hi}" stroke="none"/>
        <!-- Collar -->
        <path d="M35 41.5 C35 39 41.5 37.5 50 37.5 C58.5 37.5 65 39 65 41.5 C65 44 58.5 45.5 50 45.5 C41.5 45.5 35 44 35 41.5 Z" fill="${p.base}"/>
        <!-- Head -->
        <circle cx="50" cy="26.5" r="12.8" fill="${p.body}"/>
        <path d="M41.5 24 C42.5 18.2 47.2 15.8 51.5 16.5 C46.8 18.5 44.5 21.8 43.8 26.8 Z" fill="${p.specular}" stroke="none"/>
        <!-- Trim ring -->
        <path d="M33 74.2 H67" stroke="${p.trim}" stroke-width="2"/>
      </g>`,

    // ROOK
    R: (p, isW) => `
      <g stroke="${p.stroke}" stroke-width="${isW ? '2.4' : '1.9'}" stroke-linecap="round" stroke-linejoin="round">
        <!-- Base -->
        <path d="M20 86 C20 81.5 25 77.5 29.5 75 L70.5 75 C75 77.5 80 81.5 80 86 C80 88.8 77.2 90 74 90 L26 90 C22.8 90 20 88.8 20 86 Z" fill="${p.base}"/>
        <path d="M25 84.5 Q50 82 75 84.5" fill="none" stroke="${p.trim}" stroke-width="1.6"/>
        <!-- Tower body -->
        <path d="M30 75 L34.5 36 L65.5 36 L70 75 Z" fill="${p.body}"/>
        <path d="M36 37 L32.2 74 L41 74 L42.5 37 Z" fill="${p.hi}" stroke="none"/>
        <!-- Embrasure / window -->
        <path d="M45 56 C45 52 55 52 55 56 L55 64 L45 64 Z" fill="${isW ? '#8b734e' : '#090b0f'}" stroke="${p.detail}" stroke-width="1.3"/>
        <!-- Collar -->
        <path d="M29 33 L71 33 L68 38.5 L32 38.5 Z" fill="${p.base}"/>
        <!-- Battlements -->
        <path d="M24 15 H35 V23 H43 V15 H57 V23 H65 V15 H76 V29 L71 33 H29 L24 29 Z" fill="${p.body}"/>
        <path d="M26 17 H33 V25 H45 V17 H50 V31 H30 L26 28 Z" fill="${p.hi}" stroke="none"/>
        <path d="M26.5 28.5 H73.5" stroke="${p.trim}" stroke-width="1.8"/>
        <path d="M30 75 H70" stroke="${p.trim}" stroke-width="2"/>
        <path d="M33 44 H67" stroke="${p.detail}" stroke-width="1.1" opacity="0.5"/>
      </g>`,

    // KNIGHT
    N: (p, isW) => `
      <g stroke="${p.stroke}" stroke-width="${isW ? '2.4' : '1.9'}" stroke-linecap="round" stroke-linejoin="round">
        <!-- Base -->
        <path d="M21 86 C21 81 26.5 77 31.5 74.5 L68.5 74.5 C73.5 77 79 81 79 86 C79 88.8 76.5 90 73 90 L27 90 C23.5 90 21 88.8 21 86 Z" fill="${p.base}"/>
        <path d="M26 84.5 Q50 82 74 84.5" fill="none" stroke="${p.trim}" stroke-width="1.6"/>
        <!-- Main Horse Silhouette -->
        <path d="M30 74.5
                 C30 62 35.5 52 44.5 46
                 C38.5 45 31 49.5 25.5 51
                 C21.5 52 18.5 48.5 19.5 44.5
                 C20.5 40.5 26 36.2 31.2 31.2
                 C33.5 28.8 35.5 24 38.2 19.5
                 L37.5 11.5
                 L45.8 17.5
                 L51 11.2
                 L54.2 19
                 C67 22.5 75.5 34.5 75.5 52.5
                 C75.5 60.5 73 67.5 69.5 74.5 Z"
              fill="${p.body}"/>
        <!-- Sculpted light plane -->
        <path d="M33.5 73 C33.5 61 39 51 47.5 45.5 C40 43.5 32 48.2 26 49.5 C22.5 50 21 47.2 22 44.2 C23.5 40.2 29 36.2 34 31 C36.5 28.5 39 23.5 41.5 19.5 L40.5 15 L46.2 19.8 L50 15.5 L51 22 C46.5 27 42.5 32.5 42.5 41 C49.5 41 53.5 45.5 52.5 52 C44.5 55.5 40.5 63.5 40.5 73 Z"
              fill="${p.hi}" stroke="none"/>
        <!-- Mane flow lines -->
        <path d="M54 22 C63.5 26 69.5 36.5 69.5 52.5 C69.5 59.5 67.8 66 64.8 72" fill="none" stroke="${p.trim}" stroke-width="2" opacity="0.88"/>
        <path d="M56.5 28 C62.5 33 65.2 42 65.2 52.5 C65.2 59 63.6 64.5 61 70" fill="none" stroke="${p.detail}" stroke-width="1.4" opacity="0.68"/>
        <!-- Eye & Nostril -->
        <path d="M35.2 30.8 C36.6 29.2 39.2 29.2 40.5 30.6 C39 32.2 36.4 32.2 35.2 30.8 Z" fill="${isW ? '#43331e' : '#f2d57c'}" stroke="none"/>
        <circle cx="37.6" cy="30.5" r="0.9" fill="${isW ? '#fff' : '#111'}" stroke="none"/>
        <path d="M24.2 44.5 C25.2 43.2 27 43.4 27.6 44.8" fill="none" stroke="${p.stroke}" stroke-width="1.7"/>
        <!-- Jaw contour -->
        <path d="M22.5 48.2 C27 46.8 34 42.8 40 42.2" fill="none" stroke="${p.detail}" stroke-width="1.2" opacity="0.55"/>
        <!-- Base trim -->
        <path d="M30 74.5 H70" stroke="${p.trim}" stroke-width="2"/>
      </g>`,

    // BISHOP
    B: (p, isW) => `
      <g stroke="${p.stroke}" stroke-width="${isW ? '2.4' : '1.9'}" stroke-linecap="round" stroke-linejoin="round">
        <!-- Base -->
        <path d="M20 86 C20 81 26 77 31 74.5 L69 74.5 C74 77 80 81 80 86 C80 88.8 77.2 90 74 90 L26 90 C22.8 90 20 88.8 20 86 Z" fill="${p.base}"/>
        <path d="M25.5 84.5 Q50 81.8 74.5 84.5" fill="none" stroke="${p.trim}" stroke-width="1.6"/>
        <!-- Stem -->
        <path d="M34 74.5 C37 64 39.5 56 39 48.5 H61 C60.5 56 63 64 66 74.5 Z" fill="${p.body}"/>
        <path d="M39.5 49 C40 57 38 64.5 35.5 73.5 L44 73.5 C44.5 64.5 45 57 44 49 Z" fill="${p.hi}" stroke="none"/>
        <!-- Collar -->
        <path d="M31.5 46 C31.5 43.2 39.8 41.2 50 41.2 C60.2 41.2 68.5 43.2 68.5 46 C68.5 48.8 60.2 50.5 50 50.5 C39.8 50.5 31.5 48.8 31.5 46 Z" fill="${p.base}"/>
        <!-- Mitre -->
        <path d="M50 14.5 C60.5 22 66.2 32 63.2 42.2 H36.8 C33.8 32 39.5 22 50 14.5 Z" fill="${p.body}"/>
        <path d="M49.5 16 C40.8 23.2 36.2 32 38.6 41.2 L47.2 41.2 C45.8 31.5 46.5 23 49.5 16 Z" fill="${p.hi}" stroke="none"/>
        <!-- Diagonal Mitre Cut -->
        <path d="M51.5 25 L62.2 34.5" stroke="${isW ? '#4a3922' : '#f2d57c'}" stroke-width="2.3"/>
        <!-- Tiny Cross -->
        <path d="M50 28 V36.5 M45.8 32.2 H54.2" stroke="${p.trim}" stroke-width="2"/>
        <!-- Finial Ball -->
        <circle cx="50" cy="11.2" r="4.2" fill="${p.trim}"/>
        <path d="M31.5 74.5 H68.5" stroke="${p.trim}" stroke-width="2"/>
      </g>`,

    // QUEEN
    Q: (p, isW) => `
      <g stroke="${p.stroke}" stroke-width="${isW ? '2.4' : '1.9'}" stroke-linecap="round" stroke-linejoin="round">
        <!-- Base -->
        <path d="M18 86 C18 80.5 24 76.5 29.5 74 L70.5 74 C76 76.5 82 80.5 82 86 C82 88.8 79.2 90 76 90 L24 90 C20.8 90 18 88.8 18 86 Z" fill="${p.base}"/>
        <path d="M24 84.5 Q50 81.5 76 84.5" fill="none" stroke="${p.trim}" stroke-width="1.7"/>
        <!-- Gown / Body -->
        <path d="M29.5 74 C32 63 34 54.5 33 48 H67 C66 54.5 68 63 70.5 74 Z" fill="${p.body}"/>
        <path d="M34 48.5 C34.8 56 33 64 31 73 H42.5 C43 64 43.2 56 42.5 48.5 Z" fill="${p.hi}" stroke="none"/>
        <!-- Crown Cup -->
        <path d="M27.5 46 L15.5 23.5 L31 35 L34.5 16.5 L44.5 32.5 L50 13.5 L55.5 32.5 L65.5 16.5 L69 35 L84.5 23.5 L72.5 46 Z" fill="${p.body}"/>
        <path d="M29 45 L18 25 L32 36.2 L35 19 L44 33.8 L49.5 16 L49.5 45 Z" fill="${p.hi}" stroke="none"/>
        <!-- Crown Band -->
        <path d="M27 45.5 C27 42.5 37.3 40.5 50 40.5 C62.7 40.5 73 42.5 73 45.5 C73 48.5 62.7 50.5 50 50.5 C37.3 50.5 27 48.5 27 45.5 Z" fill="${p.base}"/>
        <!-- Jewels / Pearls on Crown Tips -->
        <circle cx="14.5" cy="21" r="3.6" fill="${p.trim}"/>
        <circle cx="34.2" cy="14" r="3.6" fill="${p.trim}"/>
        <circle cx="50" cy="10.8" r="4.1" fill="${p.trim}"/>
        <circle cx="65.8" cy="14" r="3.6" fill="${p.trim}"/>
        <circle cx="85.5" cy="21" r="3.6" fill="${p.trim}"/>
        <!-- Band detail & base trim -->
        <path d="M32 45.5 Q50 48.5 68 45.5" fill="none" stroke="${p.trim}" stroke-width="1.8"/>
        <circle cx="50" cy="60" r="3" fill="${p.trim}" stroke="${p.stroke}" stroke-width="1.2"/>
        <path d="M29.5 74 H70.5" stroke="${p.trim}" stroke-width="2.1"/>
      </g>`,

    // KING
    K: (p, isW) => `
      <g stroke="${p.stroke}" stroke-width="${isW ? '2.4' : '1.9'}" stroke-linecap="round" stroke-linejoin="round">
        <!-- Cross -->
        <path d="M46.8 6.5 H53.2 V11.8 H58.5 V17.2 H53.2 V24 H46.8 V17.2 H41.5 V11.8 H46.8 Z" fill="${p.trim}"/>
        <!-- Base -->
        <path d="M18 86 C18 80.5 24 76.5 29.5 74 L70.5 74 C76 76.5 82 80.5 82 86 C82 88.8 79.2 90 76 90 L24 90 C20.8 90 18 88.8 18 86 Z" fill="${p.base}"/>
        <path d="M24 84.5 Q50 81.5 76 84.5" fill="none" stroke="${p.trim}" stroke-width="1.7"/>
        <!-- Torso -->
        <path d="M29.5 74 C32 63 34 55 33 48.5 H67 C66 55 68 63 70.5 74 Z" fill="${p.body}"/>
        <path d="M34 49 C34.8 56.5 33 64 31 73 H42.5 C43 64 43.2 56.5 42.5 49 Z" fill="${p.hi}" stroke="none"/>
        <!-- Crown Lobes -->
        <path d="M50 28 C44 20.5 23 19.5 18.5 32.5 C15.2 42 25.5 46.5 30 48.5 H70 C74.5 46.5 84.8 42 81.5 32.5 C77 19.5 56 20.5 50 28 Z" fill="${p.body}"/>
        <path d="M50 29 C44 22.5 25.5 22 21.5 33 C19 40 26.5 44.5 31 47 H49.5 Z" fill="${p.hi}" stroke="none"/>
        <!-- Center Imperial Arch -->
        <path d="M50 27.5 C45 31.5 43.5 38.5 44 47.5 M50 27.5 C55 31.5 56.5 38.5 56 47.5" fill="none" stroke="${p.trim}" stroke-width="1.7"/>
        <path d="M50 23.8 V47.5" stroke="${p.detail}" stroke-width="1.4" opacity="0.65"/>
        <!-- Crown Collar -->
        <path d="M27.5 48 C27.5 45 37.5 43 50 43 C62.5 43 72.5 45 72.5 48 C72.5 51 62.5 52.8 50 52.8 C37.5 52.8 27.5 51 27.5 48 Z" fill="${p.base}"/>
        <path d="M32 48 Q50 50.8 68 48" fill="none" stroke="${p.trim}" stroke-width="1.8"/>
        <path d="M29.5 74 H70.5" stroke="${p.trim}" stroke-width="2.1"/>
      </g>`
  };

  function getPieceSVG(code, className) {
    ensureDefs();
    if (!code || code.length < 2) return '';
    const color = code[0];
    const type = code[1];
    const shapeFn = SHAPES[type];
    if (!shapeFn) return '';
    const p = palette(color);
    const cls = className ? ` class="${className}"` : '';
    return `<svg${cls} viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${shapeFn(p, color === 'w')}</svg>`;
  }

  function getCrownSVG() {
    return `<svg viewBox="0 0 96 96" fill="none" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="vicGold" x1="12" y1="12" x2="84" y2="84" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#FFF5C4"/>
          <stop offset="45%" stop-color="#D4AF37"/>
          <stop offset="100%" stop-color="#8A6410"/>
        </linearGradient>
      </defs>
      <circle cx="48" cy="48" r="42" fill="url(#vicGold)" fill-opacity="0.12" stroke="url(#vicGold)" stroke-width="2"/>
      <path d="M24 61L18 33L34 45L48 25L62 45L78 33L72 61H24Z" fill="url(#vicGold)" fill-opacity="0.9" stroke="#FFF4C2" stroke-width="1.8" stroke-linejoin="round"/>
      <rect x="24" y="65" width="48" height="7" rx="3.5" fill="url(#vicGold)"/>
      <circle cx="18" cy="30" r="3.5" fill="#FFF3BD"/>
      <circle cx="48" cy="21" r="4" fill="#FFF3BD"/>
      <circle cx="78" cy="30" r="3.5" fill="#FFF3BD"/>
    </svg>`;
  }

  function getDrawSVG() {
    return `<svg viewBox="0 0 96 96" fill="none" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="drawGold" x1="12" y1="12" x2="84" y2="84" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#E7E0CF"/>
          <stop offset="50%" stop-color="#C8AF6A"/>
          <stop offset="100%" stop-color="#766439"/>
        </linearGradient>
      </defs>
      <circle cx="48" cy="48" r="42" fill="url(#drawGold)" fill-opacity="0.12" stroke="url(#drawGold)" stroke-width="2"/>
      <path d="M30 40H66M30 56H66" stroke="url(#drawGold)" stroke-width="6" stroke-linecap="round"/>
    </svg>`;
  }

  global.ChessPieces = {
    ensureDefs,
    getPieceSVG,
    getCrownSVG,
    getDrawSVG
  };
})(window);

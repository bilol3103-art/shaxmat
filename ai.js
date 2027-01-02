/* ============================================================
   AURELIA CHESS — Multi-Level Tactical AI Engine
   Easy / Medium / Hard with Opening Book, Piece-Square Tables,
   Alpha-Beta Pruning, Quiescence Search & Iterative Deepening.
   ============================================================ */
(function (global) {
  'use strict';

  const INF = 1000000;
  const MATE_SCORE = 900000;

  const MAT_VALUE = {
    P: 100,
    N: 320,
    B: 335,
    R: 500,
    Q: 900,
    K: 20000
  };

  // Piece-square tables from White's perspective (row 0 = rank 8, row 7 = rank 1)
  const PST_PAWN = [
    [ 0,  0,  0,  0,  0,  0,  0,  0],
    [50, 50, 50, 55, 55, 50, 50, 50],
    [12, 12, 22, 34, 34, 22, 12, 12],
    [ 6,  6, 14, 28, 28, 14,  6,  6],
    [ 0,  2,  8, 24, 24,  8,  2,  0],
    [ 4, -4, -8,  4,  4, -8, -4,  4],
    [ 5, 10, 10,-22,-22, 10, 10,  5],
    [ 0,  0,  0,  0,  0,  0,  0,  0]
  ];

  const PST_KNIGHT = [
    [-50,-40,-30,-30,-30,-30,-40,-50],
    [-40,-20,  0,  2,  2,  0,-20,-40],
    [-30,  2, 12, 16, 16, 12,  2,-30],
    [-30,  6, 16, 22, 22, 16,  6,-30],
    [-30,  2, 16, 22, 22, 16,  2,-30],
    [-30,  6, 12, 16, 16, 12,  6,-30],
    [-40,-20,  0,  5,  5,  0,-20,-40],
    [-50,-38,-30,-30,-30,-30,-38,-50]
  ];

  const PST_BISHOP = [
    [-20,-10,-10,-10,-10,-10,-10,-20],
    [-10,  0,  0,  0,  0,  0,  0,-10],
    [-10,  2,  6, 10, 10,  6,  2,-10],
    [-10,  6,  8, 12, 12,  8,  6,-10],
    [-10,  2, 10, 12, 12, 10,  2,-10],
    [-10, 10, 10, 10, 10, 10, 10,-10],
    [-10,  6,  0,  0,  0,  0,  6,-10],
    [-20,-10,-10,-10,-10,-10,-10,-20]
  ];

  const PST_ROOK = [
    [ 0,  0,  0,  2,  2,  0,  0,  0],
    [ 6, 12, 12, 12, 12, 12, 12,  6],
    [-5,  0,  0,  0,  0,  0,  0, -5],
    [-5,  0,  0,  0,  0,  0,  0, -5],
    [-5,  0,  0,  0,  0,  0,  0, -5],
    [-5,  0,  0,  0,  0,  0,  0, -5],
    [-5,  0,  0,  0,  0,  0,  0, -5],
    [ 0,  0,  2,  8,  8,  2,  0,  0]
  ];

  const PST_QUEEN = [
    [-20,-10,-10, -5, -5,-10,-10,-20],
    [-10,  0,  0,  0,  0,  0,  0,-10],
    [-10,  0,  5,  5,  5,  5,  0,-10],
    [ -5,  0,  5,  6,  6,  5,  0, -5],
    [  0,  0,  5,  6,  6,  5,  0, -5],
    [-10,  5,  5,  5,  5,  5,  0,-10],
    [-10,  0,  5,  0,  0,  0,  0,-10],
    [-20,-10,-10, -5, -5,-10,-10,-20]
  ];

  const PST_KING_MG = [
    [-30,-40,-40,-50,-50,-40,-40,-30],
    [-30,-40,-40,-50,-50,-40,-40,-30],
    [-30,-40,-40,-50,-50,-40,-40,-30],
    [-30,-40,-40,-50,-50,-40,-40,-30],
    [-20,-30,-30,-40,-40,-30,-30,-20],
    [-10,-20,-20,-20,-20,-20,-20,-10],
    [ 20, 20,  0,  0,  0,  0, 20, 20],
    [ 20, 32, 12,  0,  0, 12, 32, 20]
  ];

  const PST_KING_EG = [
    [-50,-35,-25,-20,-20,-25,-35,-50],
    [-30,-15,  0,  8,  8,  0,-15,-30],
    [-25, -5, 16, 24, 24, 16, -5,-25],
    [-25,  0, 22, 32, 32, 22,  0,-25],
    [-25,  0, 22, 32, 32, 22,  0,-25],
    [-25, -5, 16, 24, 24, 16, -5,-25],
    [-30,-20,  0,  6,  6,  0,-20,-30],
    [-50,-35,-25,-20,-20,-25,-35,-50]
  ];

  const PST_MAP = {
    P: PST_PAWN,
    N: PST_KNIGHT,
    B: PST_BISHOP,
    R: PST_ROOK,
    Q: PST_QUEEN
  };

  // Curated opening book (UCI move history -> candidate UCI replies)
  const OPENING_BOOK = {
    '': ['e2e4', 'd2d4', 'c2c4', 'g1f3'],
    'e2e4': ['e7e5', 'c7c5', 'e7e6', 'c7c6'],
    'd2d4': ['d7d5', 'g8f6', 'e7e6'],
    'c2c4': ['e7e5', 'c7c5', 'g8f6'],
    'g1f3': ['d7d5', 'g8f6', 'c7c5'],
    'e2e4 e7e5': ['g1f3', 'b1c3', 'f1c4'],
    'e2e4 e7e5 g1f3': ['b8c6', 'g8f6'],
    'e2e4 e7e5 g1f3 b8c6': ['f1b5', 'f1c4', 'd2d4'],
    'e2e4 e7e5 g1f3 b8c6 f1c4': ['f8c5', 'g8f6'],
    'e2e4 e7e5 g1f3 b8c6 f1b5': ['a7a6', 'g8f6'],
    'e2e4 c7c5': ['g1f3', 'b1c3'],
    'e2e4 c7c5 g1f3': ['d7d6', 'b8c6', 'e7e6'],
    'e2e4 e7e6': ['d2d4'],
    'e2e4 e7e6 d2d4': ['d7d5'],
    'e2e4 c7c6': ['d2d4'],
    'e2e4 c7c6 d2d4': ['d7d5'],
    'd2d4 d7d5': ['c2c4', 'g1f3', 'c1f4'],
    'd2d4 d7d5 c2c4': ['e7e6', 'c7c6', 'd5c4'],
    'd2d4 g8f6': ['c2c4', 'g1f3', 'c1f4'],
    'd2d4 g8f6 c2c4': ['e7e6', 'g7g6']
  };

  function evaluateBoard(engine) {
    const b = engine.board;
    let score = 0;
    let wBishops = 0;
    let bBishops = 0;
    let nonPawnMat = 0;

    // First pass: detect game phase (endgame vs middlegame)
    let wKingPos = null;
    let bKingPos = null;

    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const p = b[r][c];
        if (!p) continue;
        const color = p[0];
        const type = p[1];

        if (type === 'K') {
          if (color === 'w') wKingPos = { r, c };
          else bKingPos = { r, c };
          continue;
        }

        if (type !== 'P') nonPawnMat += MAT_VALUE[type];
        if (type === 'B') {
          if (color === 'w') wBishops++;
          else bBishops++;
        }

        const val = MAT_VALUE[type] + PST_MAP[type][color === 'w' ? r : 7 - r][c];
        score += color === 'w' ? val : -val;
      }
    }

    // Bishop pair bonus
    if (wBishops >= 2) score += 32;
    if (bBishops >= 2) score -= 32;

    // King PST (interpolated smoothly by phase)
    const isEndgame = nonPawnMat <= 2600;
    const kingTable = isEndgame ? PST_KING_EG : PST_KING_MG;
    if (wKingPos) score += kingTable[wKingPos.r][wKingPos.c];
    if (bKingPos) score -= kingTable[7 - bKingPos.r][bKingPos.c];

    // Return score from side-to-move's perspective (for negamax)
    return engine.turn === 'w' ? score : -score;
  }

  function scoreMoveForOrdering(m, killerMove) {
    let s = 0;
    if (m.captured) {
      // MVV-LVA: Most Valuable Victim - Least Valuable Attacker
      s += 10000 + MAT_VALUE[m.captured[1]] * 10 - MAT_VALUE[m.piece[1]];
    }
    if (m.promotion) {
      s += 9000 + MAT_VALUE[m.promotion];
    }
    if (m.castle) {
      s += 450;
    }
    if (
      killerMove &&
      killerMove.fromR === m.fromR &&
      killerMove.fromC === m.fromC &&
      killerMove.toR === m.toR &&
      killerMove.toC === m.toC
    ) {
      s += 5000;
    }
    // Slight preference for central squares
    const centerDist = Math.abs(3.5 - m.toR) + Math.abs(3.5 - m.toC);
    s += Math.round((7 - centerDist) * 3);
    return s;
  }

  function sortMoves(moves, killerMove) {
    return moves
      .map((m) => ({ m, s: scoreMoveForOrdering(m, killerMove) }))
      .sort((a, b) => b.s - a.s)
      .map((item) => item.m);
  }

  function quiescence(engine, alpha, beta, qDepth, deadline) {
    if (Date.now() > deadline) return evaluateBoard(engine);

    const standPat = evaluateBoard(engine);
    if (standPat >= beta) return beta;
    if (standPat > alpha) alpha = standPat;
    if (qDepth <= 0) return alpha;

    const legal = engine.getLegalMoves(engine.turn);
    const tactical = legal.filter((m) => m.captured || m.promotion);
    if (tactical.length === 0) return alpha;

    const ordered = sortMoves(tactical, null);
    for (let i = 0; i < ordered.length; i++) {
      const m = ordered[i];
      const undo = engine._applyRaw(m);
      const score = -quiescence(engine, -beta, -alpha, qDepth - 1, deadline);
      engine._unapplyRaw(m, undo);

      if (score >= beta) return beta;
      if (score > alpha) alpha = score;
    }
    return alpha;
  }

  function negamax(engine, depth, alpha, beta, ply, killers, deadline, state) {
    if (state.nodes++ % 1024 === 0 && Date.now() > deadline) {
      state.aborted = true;
      return 0;
    }

    const legal = engine.getLegalMoves(engine.turn);
    if (legal.length === 0) {
      if (engine.isInCheck(engine.turn)) {
        return -MATE_SCORE + ply; // Prefer faster mates
      }
      return 0; // Stalemate
    }

    if (depth <= 0) {
      return quiescence(engine, alpha, beta, state.maxQDepth, deadline);
    }

    const ordered = sortMoves(legal, killers[ply] || null);
    let bestScore = -INF;

    for (let i = 0; i < ordered.length; i++) {
      const m = ordered[i];
      const undo = engine._applyRaw(m);
      const score = -negamax(engine, depth - 1, -beta, -alpha, ply + 1, killers, deadline, state);
      engine._unapplyRaw(m, undo);

      if (state.aborted) return 0;

      if (score > bestScore) bestScore = score;
      if (score > alpha) {
        alpha = score;
        if (alpha >= beta) {
          if (!m.captured) {
            killers[ply] = m;
          }
          break;
        }
      }
    }
    return bestScore;
  }

  function searchRoot(engine, depth, maxQDepth, deadline, pvHint) {
    const legal = engine.getLegalMoves(engine.turn);
    if (legal.length === 0) return null;

    let ordered = sortMoves(legal, null);
    if (pvHint) {
      const idx = ordered.findIndex(
        (m) =>
          m.fromR === pvHint.fromR &&
          m.fromC === pvHint.fromC &&
          m.toR === pvHint.toR &&
          m.toC === pvHint.toC &&
          (m.promotion || null) === (pvHint.promotion || null)
      );
      if (idx > 0) {
        const [pv] = ordered.splice(idx, 1);
        ordered.unshift(pv);
      }
    }

    const killers = {};
    const state = { nodes: 0, aborted: false, maxQDepth };
    const scoredMoves = [];
    let alpha = -INF;
    const beta = INF;

    for (let i = 0; i < ordered.length; i++) {
      const m = ordered[i];
      const undo = engine._applyRaw(m);
      const score = -negamax(engine, depth - 1, -beta, -alpha, 1, killers, deadline, state);
      engine._unapplyRaw(m, undo);

      if (state.aborted) {
        return { aborted: true, scoredMoves };
      }

      scoredMoves.push({ move: m, score });
      if (score > alpha) alpha = score;
    }

    scoredMoves.sort((a, b) => b.score - a.score);
    return { aborted: false, scoredMoves };
  }

  function pickFromBook(engine) {
    const line = engine.getUCILine();
    const candidates = OPENING_BOOK[line];
    if (!candidates || candidates.length === 0) return null;

    const uci = candidates[Math.floor(Math.random() * candidates.length)];
    const from = global.ChessConstants.algebraicToSq(uci.slice(0, 2));
    const to = global.ChessConstants.algebraicToSq(uci.slice(2, 4));
    if (!from || !to) return null;

    const legal = engine.getLegalMoves(engine.turn);
    return (
      legal.find(
        (m) => m.fromR === from.r && m.fromC === from.c && m.toR === to.r && m.toC === to.c
      ) || null
    );
  }

  function chooseBestMove(engine, difficulty = 'medium') {
    const sim = engine.clone();
    const legal = sim.getLegalMoves(sim.turn);
    if (legal.length === 0) return null;
    if (legal.length === 1) return legal[0];

    // Use opening book on Medium & Hard for natural opening variety
    if (difficulty !== 'easy' && sim.history.length < 8) {
      const bookMove = pickFromBook(sim);
      if (bookMove) return bookMove;
    }

    const now = Date.now();

    if (difficulty === 'beginner') {
      // Very friendly beginner bot (Tim 600): depth 1, frequently picks suboptimal moves
      const res = searchRoot(sim, 1, 0, now + 300, null);
      if (!res || res.scoredMoves.length === 0) {
        return legal[Math.floor(Math.random() * legal.length)];
      }
      const list = res.scoredMoves;
      if (Math.random() < 0.65 && list.length > 3) {
        const pool = list.slice(Math.min(1, list.length - 1), Math.min(8, list.length));
        return pool[Math.floor(Math.random() * pool.length)].move;
      }
      const top = list.slice(0, Math.min(3, list.length));
      return top[Math.floor(Math.random() * top.length)].move;
    }

    if (difficulty === 'easy') {
      // Friendly casual level (Sardor 900): depth 1, occasionally picks from top few moves
      const res = searchRoot(sim, 1, 0, now + 400, null);
      if (!res || res.scoredMoves.length === 0) {
        return legal[Math.floor(Math.random() * legal.length)];
      }
      const list = res.scoredMoves;
      // 35% chance to play a slightly imperfect move from the top 5
      if (Math.random() < 0.35 && list.length > 2) {
        const pool = list.slice(0, Math.min(5, list.length));
        return pool[Math.floor(Math.random() * pool.length)].move;
      }
      // Otherwise pick among top 2
      const top = list.slice(0, Math.min(2, list.length));
      return top[Math.floor(Math.random() * top.length)].move;
    }

    if (difficulty === 'medium') {
      // Solid club level (Malika 1250): depth 2 + quiescence(2), slight variety within 28cp
      const res = searchRoot(sim, 2, 2, now + 900, null);
      if (!res || res.scoredMoves.length === 0) {
        return legal[0];
      }
      const best = res.scoredMoves[0].score;
      const close = res.scoredMoves.filter((x) => best - x.score <= 28);
      return close[Math.floor(Math.random() * close.length)].move;
    }

    const isMaster = difficulty === 'master';
    // Hard (Rustam 1600) & Master (Amira GM 1950): iterative deepening
    const pieceCount = sim.board.flat().filter(Boolean).length;
    const targetDepth = isMaster ? (pieceCount <= 12 ? 4 : 3) : (pieceCount <= 10 ? 4 : 3);
    const deadline = now + (isMaster ? 1850 : 1250);
    let bestMove = legal[0];
    let bestList = [];

    for (let d = 1; d <= targetDepth; d++) {
      const res = searchRoot(sim, d, d >= 3 ? 3 : 2, deadline, bestMove);
      if (!res || res.aborted || res.scoredMoves.length === 0) {
        break;
      }
      bestList = res.scoredMoves;
      bestMove = bestList[0].move;
      // Stop early if forced mate found
      if (bestList[0].score > MATE_SCORE - 100) {
        break;
      }
    }

    // Tiny variety only among essentially equal best moves
    const tol = isMaster ? 0 : 8;
    if (tol > 0 && bestList.length > 1 && bestList[0].score < MATE_SCORE - 100) {
      const bestScore = bestList[0].score;
      const topEq = bestList.filter((x) => bestScore - x.score <= tol);
      if (topEq.length > 1) {
        return topEq[Math.floor(Math.random() * topEq.length)].move;
      }
    }
    return bestMove;
  }

  // Coach / Hint analysis: returns { move, score } from side-to-move's perspective
  function analyzeBestMove(engine, maxMs = 950) {
    const sim = engine.clone();
    const legal = sim.getLegalMoves(sim.turn);
    if (legal.length === 0) return null;
    if (legal.length === 1) {
      return { move: legal[0], score: evaluateBoard(sim) };
    }
    const deadline = Date.now() + maxMs;
    let best = { move: legal[0], score: 0 };
    for (let d = 1; d <= 3; d++) {
      const res = searchRoot(sim, d, d >= 3 ? 2 : 1, deadline, best.move);
      if (!res || res.aborted || res.scoredMoves.length === 0) break;
      best = res.scoredMoves[0];
      if (best.score > MATE_SCORE - 100) break;
    }
    return best;
  }

  global.ChessAI = {
    chooseBestMove,
    evaluateBoard,
    analyzeBestMove,
    MATE_SCORE
  };
})(window);

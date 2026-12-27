/* ============================================================
   AURELIA CHESS — Complete Official Chess Rules Engine
   Supports: Legal moves, Check, Checkmate, Stalemate, Castling,
   En Passant, Pawn Promotion, 50-Move Rule, Threefold Repetition,
   Insufficient Material, SAN Notation, Undo, FEN & Perft.
   ============================================================ */
(function (global) {
  'use strict';

  const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
  const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

  const PIECE_VALUE = { P: 1, N: 3, B: 3, R: 5, Q: 9, K: 0 };
  const CAPTURE_SORT_ORDER = { Q: 0, R: 1, B: 2, N: 3, P: 4 };

  const KNIGHT_DIRS = [
    [-2, -1], [-2, 1], [-1, -2], [-1, 2],
    [1, -2], [1, 2], [2, -1], [2, 1]
  ];
  const BISHOP_DIRS = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
  const ROOK_DIRS = [[-1, 0], [1, 0], [0, -1], [0, 1]];
  const KING_DIRS = [
    [-1, -1], [-1, 0], [-1, 1],
    [0, -1],           [0, 1],
    [1, -1],  [1, 0],  [1, 1]
  ];

  function inBounds(r, c) {
    return r >= 0 && r < 8 && c >= 0 && c < 8;
  }

  function opp(color) {
    return color === 'w' ? 'b' : 'w';
  }

  function sqToAlgebraic(r, c) {
    return FILES[c] + (8 - r);
  }

  function algebraicToSq(sq) {
    if (!sq || sq.length !== 2) return null;
    const c = FILES.indexOf(sq[0]);
    const r = 8 - parseInt(sq[1], 10);
    if (!inBounds(r, c)) return null;
    return { r, c };
  }

  function cloneBoard(board) {
    const out = new Array(8);
    for (let r = 0; r < 8; r++) {
      out[r] = board[r].slice();
    }
    return out;
  }

  function cloneCastling(c) {
    return { wK: c.wK, wQ: c.wQ, bK: c.bK, bQ: c.bQ };
  }

  class ChessEngine {
    constructor(fen = START_FEN) {
      this.loadFEN(fen);
    }

    reset() {
      this.loadFEN(START_FEN);
    }

    clone() {
      const c = new ChessEngine(this.toFEN());
      c.history = this.history.map((h) => ({ ...h }));
      c.positionCounts = new Map(this.positionCounts);
      return c;
    }

    loadFEN(fen) {
      const parts = fen.trim().split(/\s+/);
      const rows = parts[0].split('/');
      if (rows.length !== 8) {
        throw new Error('Invalid FEN: expected 8 ranks');
      }

      this.board = Array.from({ length: 8 }, () => new Array(8).fill(null));
      for (let r = 0; r < 8; r++) {
        let c = 0;
        for (const ch of rows[r]) {
          if (ch >= '1' && ch <= '8') {
            c += parseInt(ch, 10);
          } else {
            const color = ch === ch.toUpperCase() ? 'w' : 'b';
            const type = ch.toUpperCase();
            this.board[r][c] = color + type;
            c++;
          }
        }
      }

      this.turn = parts[1] === 'b' ? 'b' : 'w';

      const cast = parts[2] || '-';
      this.castling = {
        wK: cast.includes('K'),
        wQ: cast.includes('Q'),
        bK: cast.includes('k'),
        bQ: cast.includes('q')
      };

      this.enPassant = parts[3] && parts[3] !== '-' ? algebraicToSq(parts[3]) : null;
      this.halfMoveClock = parseInt(parts[4] || '0', 10) || 0;
      this.fullMoveNumber = parseInt(parts[5] || '1', 10) || 1;

      this.history = [];
      this.snapshots = [this._createSnapshot(null)];
      this.positionCounts = new Map();
      this._recordPosition();
    }

    toFEN(includeCounters = true) {
      const ranks = [];
      for (let r = 0; r < 8; r++) {
        let line = '';
        let empty = 0;
        for (let c = 0; c < 8; c++) {
          const p = this.board[r][c];
          if (!p) {
            empty++;
          } else {
            if (empty > 0) {
              line += empty;
              empty = 0;
            }
            line += p[0] === 'w' ? p[1] : p[1].toLowerCase();
          }
        }
        if (empty > 0) line += empty;
        ranks.push(line);
      }

      let cast = '';
      if (this.castling.wK) cast += 'K';
      if (this.castling.wQ) cast += 'Q';
      if (this.castling.bK) cast += 'k';
      if (this.castling.bQ) cast += 'q';
      if (!cast) cast = '-';

      const ep = this.enPassant ? sqToAlgebraic(this.enPassant.r, this.enPassant.c) : '-';

      if (!includeCounters) {
        return `${ranks.join('/')} ${this.turn} ${cast} ${ep}`;
      }
      return `${ranks.join('/')} ${this.turn} ${cast} ${ep} ${this.halfMoveClock} ${this.fullMoveNumber}`;
    }

    _positionKey() {
      // For threefold repetition, include ep square only if an en passant capture is actually legal
      const base = this.toFEN(false);
      const parts = base.split(' ');
      if (parts[3] !== '-' && !this._hasLegalEnPassant()) {
        parts[3] = '-';
      }
      return parts.join(' ');
    }

    _hasLegalEnPassant() {
      if (!this.enPassant) return false;
      const moves = this.getLegalMoves(this.turn);
      return moves.some((m) => m.enPassant);
    }

    _recordPosition() {
      const key = this._positionKey();
      this.positionCounts.set(key, (this.positionCounts.get(key) || 0) + 1);
      return key;
    }

    _createSnapshot(lastMove) {
      return {
        board: cloneBoard(this.board),
        turn: this.turn,
        castling: cloneCastling(this.castling),
        enPassant: this.enPassant ? { ...this.enPassant } : null,
        halfMoveClock: this.halfMoveClock,
        fullMoveNumber: this.fullMoveNumber,
        lastMove: lastMove ? { ...lastMove } : null
      };
    }

    getPiece(r, c) {
      return inBounds(r, c) ? this.board[r][c] : null;
    }

    findKing(color) {
      const target = color + 'K';
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          if (this.board[r][c] === target) return { r, c };
        }
      }
      return null;
    }

    isSquareAttacked(r, c, byColor) {
      // Pawn attacks
      const pawnDir = byColor === 'w' ? 1 : -1; // Pawns attacking (r, c) sit on r + pawnDir
      const pawnRow = r + pawnDir;
      const enemyPawn = byColor + 'P';
      if (inBounds(pawnRow, c - 1) && this.board[pawnRow][c - 1] === enemyPawn) return true;
      if (inBounds(pawnRow, c + 1) && this.board[pawnRow][c + 1] === enemyPawn) return true;

      // Knight attacks
      const enemyKnight = byColor + 'N';
      for (let i = 0; i < 8; i++) {
        const nr = r + KNIGHT_DIRS[i][0];
        const nc = c + KNIGHT_DIRS[i][1];
        if (inBounds(nr, nc) && this.board[nr][nc] === enemyKnight) return true;
      }

      // King attacks
      const enemyKing = byColor + 'K';
      for (let i = 0; i < 8; i++) {
        const kr = r + KING_DIRS[i][0];
        const kc = c + KING_DIRS[i][1];
        if (inBounds(kr, kc) && this.board[kr][kc] === enemyKing) return true;
      }

      // Diagonal sliders (Bishop / Queen)
      const enemyB = byColor + 'B';
      const enemyQ = byColor + 'Q';
      for (let i = 0; i < 4; i++) {
        const dr = BISHOP_DIRS[i][0];
        const dc = BISHOP_DIRS[i][1];
        let nr = r + dr;
        let nc = c + dc;
        while (inBounds(nr, nc)) {
          const p = this.board[nr][nc];
          if (p) {
            if (p === enemyB || p === enemyQ) return true;
            break;
          }
          nr += dr;
          nc += dc;
        }
      }

      // Orthogonal sliders (Rook / Queen)
      const enemyR = byColor + 'R';
      for (let i = 0; i < 4; i++) {
        const dr = ROOK_DIRS[i][0];
        const dc = ROOK_DIRS[i][1];
        let nr = r + dr;
        let nc = c + dc;
        while (inBounds(nr, nc)) {
          const p = this.board[nr][nc];
          if (p) {
            if (p === enemyR || p === enemyQ) return true;
            break;
          }
          nr += dr;
          nc += dc;
        }
      }

      return false;
    }

    isInCheck(color = this.turn) {
      const k = this.findKing(color);
      if (!k) return false;
      return this.isSquareAttacked(k.r, k.c, opp(color));
    }

    // Fast raw move application (used internally for legality test & AI search)
    _applyRaw(move) {
      const b = this.board;
      const undo = {
        piece: b[move.fromR][move.fromC],
        captured: move.enPassant ? b[move.fromR][move.toC] : b[move.toR][move.toC],
        castling: cloneCastling(this.castling),
        enPassant: this.enPassant,
        halfMoveClock: this.halfMoveClock,
        fullMoveNumber: this.fullMoveNumber,
        turn: this.turn
      };

      const movingPiece = undo.piece;
      const color = movingPiece[0];
      const type = movingPiece[1];

      // Clear source
      b[move.fromR][move.fromC] = null;

      // En passant capture removes adjacent pawn
      if (move.enPassant) {
        b[move.fromR][move.toC] = null;
      }

      // Place piece (or promoted piece)
      b[move.toR][move.toC] = move.promotion ? color + move.promotion : movingPiece;

      // Castling moves rook
      if (move.castle === 'K') {
        const row = color === 'w' ? 7 : 0;
        b[row][5] = b[row][7];
        b[row][7] = null;
      } else if (move.castle === 'Q') {
        const row = color === 'w' ? 7 : 0;
        b[row][3] = b[row][0];
        b[row][0] = null;
      }

      // Update castling rights
      if (type === 'K') {
        if (color === 'w') {
          this.castling.wK = false;
          this.castling.wQ = false;
        } else {
          this.castling.bK = false;
          this.castling.bQ = false;
        }
      }
      // Rook moved
      if (move.fromR === 7 && move.fromC === 0) this.castling.wQ = false;
      if (move.fromR === 7 && move.fromC === 7) this.castling.wK = false;
      if (move.fromR === 0 && move.fromC === 0) this.castling.bQ = false;
      if (move.fromR === 0 && move.fromC === 7) this.castling.bK = false;
      // Rook captured on home square
      if (move.toR === 7 && move.toC === 0) this.castling.wQ = false;
      if (move.toR === 7 && move.toC === 7) this.castling.wK = false;
      if (move.toR === 0 && move.toC === 0) this.castling.bQ = false;
      if (move.toR === 0 && move.toC === 7) this.castling.bK = false;

      // Update en passant square
      if (type === 'P' && Math.abs(move.toR - move.fromR) === 2) {
        this.enPassant = { r: (move.fromR + move.toR) >> 1, c: move.fromC };
      } else {
        this.enPassant = null;
      }

      // Halfmove & fullmove clocks
      if (type === 'P' || undo.captured) {
        this.halfMoveClock = 0;
      } else {
        this.halfMoveClock++;
      }
      if (color === 'b') {
        this.fullMoveNumber++;
      }

      this.turn = opp(color);
      return undo;
    }

    _unapplyRaw(move, undo) {
      const b = this.board;
      const color = undo.piece[0];

      b[move.fromR][move.fromC] = undo.piece;

      if (move.enPassant) {
        b[move.toR][move.toC] = null;
        b[move.fromR][move.toC] = undo.captured;
      } else {
        b[move.toR][move.toC] = undo.captured;
      }

      if (move.castle === 'K') {
        const row = color === 'w' ? 7 : 0;
        b[row][7] = b[row][5];
        b[row][5] = null;
      } else if (move.castle === 'Q') {
        const row = color === 'w' ? 7 : 0;
        b[row][0] = b[row][3];
        b[row][3] = null;
      }

      this.castling = undo.castling;
      this.enPassant = undo.enPassant;
      this.halfMoveClock = undo.halfMoveClock;
      this.fullMoveNumber = undo.fullMoveNumber;
      this.turn = undo.turn;
    }

    _generatePseudoLegalMoves(color) {
      const moves = [];
      const b = this.board;
      const enemy = opp(color);

      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          const piece = b[r][c];
          if (!piece || piece[0] !== color) continue;
          const type = piece[1];

          if (type === 'P') {
            const dir = color === 'w' ? -1 : 1;
            const startRow = color === 'w' ? 6 : 1;
            const promoRow = color === 'w' ? 0 : 7;

            // Single push
            const r1 = r + dir;
            if (inBounds(r1, c) && !b[r1][c]) {
              if (r1 === promoRow) {
                for (const promo of ['Q', 'R', 'B', 'N']) {
                  moves.push({ fromR: r, fromC: c, toR: r1, toC: c, piece, captured: null, promotion: promo });
                }
              } else {
                moves.push({ fromR: r, fromC: c, toR: r1, toC: c, piece, captured: null });
                // Double push
                const r2 = r + dir * 2;
                if (r === startRow && !b[r2][c]) {
                  moves.push({ fromR: r, fromC: c, toR: r2, toC: c, piece, captured: null, doublePawn: true });
                }
              }
            }

            // Captures & en passant
            for (const dc of [-1, 1]) {
              const nc = c + dc;
              if (!inBounds(r1, nc)) continue;
              const target = b[r1][nc];
              if (target && target[0] === enemy) {
                if (r1 === promoRow) {
                  for (const promo of ['Q', 'R', 'B', 'N']) {
                    moves.push({ fromR: r, fromC: c, toR: r1, toC: nc, piece, captured: target, promotion: promo });
                  }
                } else {
                  moves.push({ fromR: r, fromC: c, toR: r1, toC: nc, piece, captured: target });
                }
              } else if (this.enPassant && this.enPassant.r === r1 && this.enPassant.c === nc) {
                const epCaptured = b[r][nc];
                if (epCaptured === enemy + 'P') {
                  moves.push({ fromR: r, fromC: c, toR: r1, toC: nc, piece, captured: epCaptured, enPassant: true });
                }
              }
            }
          } else if (type === 'N') {
            for (let i = 0; i < 8; i++) {
              const nr = r + KNIGHT_DIRS[i][0];
              const nc = c + KNIGHT_DIRS[i][1];
              if (!inBounds(nr, nc)) continue;
              const target = b[nr][nc];
              if (!target || target[0] === enemy) {
                moves.push({ fromR: r, fromC: c, toR: nr, toC: nc, piece, captured: target || null });
              }
            }
          } else if (type === 'B' || type === 'R' || type === 'Q') {
            const dirs =
              type === 'B' ? BISHOP_DIRS :
              type === 'R' ? ROOK_DIRS :
              KING_DIRS;
            for (let i = 0; i < dirs.length; i++) {
              const dr = dirs[i][0];
              const dc = dirs[i][1];
              let nr = r + dr;
              let nc = c + dc;
              while (inBounds(nr, nc)) {
                const target = b[nr][nc];
                if (!target) {
                  moves.push({ fromR: r, fromC: c, toR: nr, toC: nc, piece, captured: null });
                } else {
                  if (target[0] === enemy) {
                    moves.push({ fromR: r, fromC: c, toR: nr, toC: nc, piece, captured: target });
                  }
                  break;
                }
                nr += dr;
                nc += dc;
              }
            }
          } else if (type === 'K') {
            for (let i = 0; i < 8; i++) {
              const nr = r + KING_DIRS[i][0];
              const nc = c + KING_DIRS[i][1];
              if (!inBounds(nr, nc)) continue;
              const target = b[nr][nc];
              if (!target || target[0] === enemy) {
                moves.push({ fromR: r, fromC: c, toR: nr, toC: nc, piece, captured: target || null });
              }
            }

            // Castling
            const homeRow = color === 'w' ? 7 : 0;
            if (r === homeRow && c === 4 && !this.isSquareAttacked(homeRow, 4, enemy)) {
              const canK = color === 'w' ? this.castling.wK : this.castling.bK;
              const canQ = color === 'w' ? this.castling.wQ : this.castling.bQ;
              if (
                canK &&
                b[homeRow][7] === color + 'R' &&
                !b[homeRow][5] &&
                !b[homeRow][6] &&
                !this.isSquareAttacked(homeRow, 5, enemy) &&
                !this.isSquareAttacked(homeRow, 6, enemy)
              ) {
                moves.push({ fromR: homeRow, fromC: 4, toR: homeRow, toC: 6, piece, captured: null, castle: 'K' });
              }
              if (
                canQ &&
                b[homeRow][0] === color + 'R' &&
                !b[homeRow][3] &&
                !b[homeRow][2] &&
                !b[homeRow][1] &&
                !this.isSquareAttacked(homeRow, 3, enemy) &&
                !this.isSquareAttacked(homeRow, 2, enemy)
              ) {
                moves.push({ fromR: homeRow, fromC: 4, toR: homeRow, toC: 2, piece, captured: null, castle: 'Q' });
              }
            }
          }
        }
      }

      return moves;
    }

    getLegalMoves(color = this.turn) {
      const pseudo = this._generatePseudoLegalMoves(color);
      const legal = [];
      for (let i = 0; i < pseudo.length; i++) {
        const m = pseudo[i];
        const undo = this._applyRaw(m);
        if (!this.isInCheck(color)) {
          legal.push(m);
        }
        this._unapplyRaw(m, undo);
      }
      return legal;
    }

    getLegalMovesFrom(r, c) {
      const piece = this.getPiece(r, c);
      if (!piece || piece[0] !== this.turn) return [];
      return this.getLegalMoves(this.turn).filter((m) => m.fromR === r && m.fromC === c);
    }

    // Build standard algebraic notation for a legal move before executing it
    _buildSAN(move, allLegal) {
      if (move.castle === 'K') return 'O-O';
      if (move.castle === 'Q') return 'O-O-O';

      const type = move.piece[1];
      let san = '';

      if (type === 'P') {
        if (move.captured) {
          san += FILES[move.fromC] + 'x';
        }
      } else {
        san += type;
        // Disambiguation among other legal moves of same piece type to same square
        const conflicts = allLegal.filter(
          (other) =>
            other.piece === move.piece &&
            other.toR === move.toR &&
            other.toC === move.toC &&
            (other.fromR !== move.fromR || other.fromC !== move.fromC)
        );
        if (conflicts.length > 0) {
          const sameFile = conflicts.some((o) => o.fromC === move.fromC);
          const sameRank = conflicts.some((o) => o.fromR === move.fromR);
          if (!sameFile) {
            san += FILES[move.fromC];
          } else if (!sameRank) {
            san += String(8 - move.fromR);
          } else {
            san += FILES[move.fromC] + String(8 - move.fromR);
          }
        }
        if (move.captured) san += 'x';
      }

      san += sqToAlgebraic(move.toR, move.toC);
      if (move.promotion) {
        san += '=' + move.promotion;
      }
      return san;
    }

    moveUCI(uci) {
      if (!uci || uci.length < 4) return null;
      const from = algebraicToSq(uci.slice(0, 2));
      const to = algebraicToSq(uci.slice(2, 4));
      if (!from || !to) return null;
      const promo = uci.length >= 5 ? uci[4].toUpperCase() : null;
      return this.makeMove(from.r, from.c, to.r, to.c, promo);
    }

    makeMove(fromR, fromC, toR, toC, promotion = null) {
      const legal = this.getLegalMoves(this.turn);
      const promoUpper = promotion ? promotion.toUpperCase() : null;

      let chosen = legal.find(
        (m) =>
          m.fromR === fromR &&
          m.fromC === fromC &&
          m.toR === toR &&
          m.toC === toC &&
          (m.promotion ? m.promotion === promoUpper : true)
      );

      // If promotion not specified for a promoting pawn move, default to Queen
      if (!chosen && !promoUpper) {
        chosen = legal.find(
          (m) =>
            m.fromR === fromR &&
            m.fromC === fromC &&
            m.toR === toR &&
            m.toC === toC &&
            m.promotion === 'Q'
        );
      }

      if (!chosen) return null;

      let san = this._buildSAN(chosen, legal);
      const undo = this._applyRaw(chosen);

      // Append + or # to SAN
      const inCheck = this.isInCheck(this.turn);
      const opponentLegal = this.getLegalMoves(this.turn);
      const isCheckmate = inCheck && opponentLegal.length === 0;
      const isStalemate = !inCheck && opponentLegal.length === 0;

      if (isCheckmate) {
        san += '#';
      } else if (inCheck) {
        san += '+';
      }

      const uci =
        sqToAlgebraic(chosen.fromR, chosen.fromC) +
        sqToAlgebraic(chosen.toR, chosen.toC) +
        (chosen.promotion ? chosen.promotion.toLowerCase() : '');

      const record = {
        ...chosen,
        san,
        uci,
        color: undo.piece[0],
        isCheck: inCheck,
        isCheckmate,
        isStalemate,
        prevCastling: undo.castling,
        prevEnPassant: undo.enPassant,
        prevHalfMoveClock: undo.halfMoveClock,
        prevFullMoveNumber: undo.fullMoveNumber,
        posKey: null
      };

      record.posKey = this._recordPosition();
      this.history.push(record);
      this.snapshots.push(this._createSnapshot(record));
      return record;
    }

    undoMove() {
      if (this.history.length === 0) return null;
      const last = this.history.pop();
      this.snapshots.pop();

      // Decrement repetition count
      if (last.posKey) {
        const prev = this.positionCounts.get(last.posKey) || 0;
        if (prev <= 1) {
          this.positionCounts.delete(last.posKey);
        } else {
          this.positionCounts.set(last.posKey, prev - 1);
        }
      }

      // Restore exact board state
      const undo = {
        piece: last.piece,
        captured: last.captured,
        castling: cloneCastling(last.prevCastling),
        enPassant: last.prevEnPassant,
        halfMoveClock: last.prevHalfMoveClock,
        fullMoveNumber: last.prevFullMoveNumber,
        turn: last.color
      };
      this._unapplyRaw(last, undo);
      return last;
    }

    isInsufficientMaterial() {
      const pieces = [];
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          const p = this.board[r][c];
          if (!p || p[1] === 'K') continue;
          pieces.push({ p, r, c });
        }
      }
      if (pieces.length === 0) return true; // K vs K
      if (pieces.length === 1) {
        const t = pieces[0].p[1];
        return t === 'N' || t === 'B'; // K+N vs K or K+B vs K
      }
      if (pieces.length === 2) {
        const [a, b] = pieces;
        // K+B vs K+B on same color squares
        if (a.p[1] === 'B' && b.p[1] === 'B' && a.p[0] !== b.p[0]) {
          const colorA = (a.r + a.c) % 2;
          const colorB = (b.r + b.c) % 2;
          return colorA === colorB;
        }
      }
      return false;
    }

    isThreefoldRepetition() {
      const key = this._positionKey();
      return (this.positionCounts.get(key) || 0) >= 3;
    }

    getStatus() {
      const legal = this.getLegalMoves(this.turn);
      const inCheck = this.isInCheck(this.turn);

      if (legal.length === 0) {
        if (inCheck) {
          return {
            over: true,
            result: opp(this.turn),
            reason: 'checkmate',
            inCheck: true,
            winner: opp(this.turn)
          };
        }
        return {
          over: true,
          result: 'draw',
          reason: 'stalemate',
          inCheck: false,
          winner: null
        };
      }

      if (this.isInsufficientMaterial()) {
        return {
          over: true,
          result: 'draw',
          reason: 'insufficient',
          inCheck,
          winner: null
        };
      }

      if (this.halfMoveClock >= 100) {
        return {
          over: true,
          result: 'draw',
          reason: 'fifty',
          inCheck,
          winner: null
        };
      }

      if (this.isThreefoldRepetition()) {
        return {
          over: true,
          result: 'draw',
          reason: 'repetition',
          inCheck,
          winner: null
        };
      }

      return {
        over: false,
        result: null,
        reason: null,
        inCheck,
        winner: null
      };
    }

    getCapturedInfo(upToPly = this.history.length) {
      const capturedByWhite = [];
      const capturedByBlack = [];
      for (let i = 0; i < upToPly && i < this.history.length; i++) {
        const m = this.history[i];
        if (!m.captured) continue;
        if (m.color === 'w') capturedByWhite.push(m.captured);
        else capturedByBlack.push(m.captured);
      }

      const sortPieces = (arr) =>
        arr.slice().sort((a, b) => CAPTURE_SORT_ORDER[a[1]] - CAPTURE_SORT_ORDER[b[1]]);

      // Material balance computed from snapshot board (accurately reflects promotions too)
      const snap = this.snapshots[Math.min(upToPly, this.snapshots.length - 1)] || this.snapshots[0];
      let wMat = 0;
      let bMat = 0;
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          const p = snap.board[r][c];
          if (!p) continue;
          if (p[0] === 'w') wMat += PIECE_VALUE[p[1]];
          else bMat += PIECE_VALUE[p[1]];
        }
      }

      return {
        byWhite: sortPieces(capturedByWhite),
        byBlack: sortPieces(capturedByBlack),
        diff: wMat - bMat, // >0 means White is ahead
        totalCaptures: capturedByWhite.length + capturedByBlack.length
      };
    }

    getSnapshotAt(ply) {
      const clamped = Math.max(0, Math.min(ply, this.snapshots.length - 1));
      return this.snapshots[clamped];
    }

    getUCILine() {
      return this.history.map((m) => m.uci).join(' ');
    }

    // Perft helper for engine correctness verification
    perft(depth) {
      if (depth === 0) return 1;
      const moves = this.getLegalMoves(this.turn);
      if (depth === 1) return moves.length;
      let nodes = 0;
      for (let i = 0; i < moves.length; i++) {
        const undo = this._applyRaw(moves[i]);
        nodes += this.perft(depth - 1);
        this._unapplyRaw(moves[i], undo);
      }
      return nodes;
    }
  }

  global.ChessEngine = ChessEngine;
  global.ChessConstants = {
    FILES,
    START_FEN,
    PIECE_VALUE,
    sqToAlgebraic,
    algebraicToSq,
    opp
  };
})(window);

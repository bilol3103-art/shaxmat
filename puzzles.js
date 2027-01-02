/* ============================================================
   AURELIA CHESS — Curated Tactical Puzzles (Offline)
   Every puzzle is verified against ChessEngine for exact legality
   and checkmate / decisive tactical result.
   ============================================================ */
(function (global) {
  'use strict';

  const PUZZLES = [
    {
      id: 'pz-01',
      title: 'Bolalar moti',
      category: 'Mot · 1 yurishda',
      stars: 1,
      rewardCoins: 15,
      rewardXp: 30,
      fen: 'r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4',
      solution: ['h5f7'],
      hint: 'f7 piyodasiga qarang — uni faqat shoh himoya qilmoqda.',
      explanation: 'Qxf7# — Farzin c4 fili himoyasi ostida f7 piyodasini urib mot qiladi!'
    },
    {
      id: 'pz-02',
      title: 'Orqa qator moti',
      category: 'Mot · 1 yurishda',
      stars: 1,
      rewardCoins: 15,
      rewardXp: 30,
      fen: '6k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 1',
      solution: ['a1a8'],
      hint: 'Qora shohning oldida o‘z piyodalari devor bo‘lib qolgan.',
      explanation: 'Ra8# — Ruh 8-qatorga tushib, shohga qochish yo‘li qoldirmasdan mot qiladi!'
    },
    {
      id: 'pz-03',
      title: 'Ahmoqlar moti',
      category: 'Mot · 1 yurishda',
      stars: 1,
      rewardCoins: 15,
      rewardXp: 30,
      fen: 'rnbqkbnr/pppp1ppp/8/4p3/6P1/5P2/PPPPP2P/RNBQKBNR b KQkq - 0 2',
      solution: ['d8h4'],
      hint: 'Oq shohning h4–e1 diagonali butunlay ochilib qolgan.',
      explanation: 'Qh4# — Tarixdagi eng tez mot! Qora farzin diagonal orqali shohni mot qiladi.'
    },
    {
      id: 'pz-04',
      title: 'Arab moti',
      category: 'Mot · 1 yurishda',
      stars: 1,
      rewardCoins: 15,
      rewardXp: 30,
      fen: '7k/6R1/5N2/8/8/8/8/6K1 w - - 0 1',
      solution: ['g7h7'],
      hint: 'Ruh bilan shohning yoniga chiqing — f6 oti uni qo‘riqlaydi.',
      explanation: 'Rh7# — Klassik Arab moti! Ruh f6 oti himoyasida shohni mot qiladi.'
    },
    {
      id: 'pz-05',
      title: 'Shoh va Farzin moti',
      category: 'Mot · 1 yurishda',
      stars: 1,
      rewardCoins: 15,
      rewardXp: 30,
      fen: '7k/5Q2/6K1/8/8/8/8/8 w - - 0 1',
      solution: ['f7g7'],
      hint: 'Shohingiz farzinni qo‘riqlaydi — burchakdagi katakni ko‘ring.',
      explanation: 'Qg7# — Farzin oq shoh himoyasi ostida qora shohni burchakda mot qiladi!'
    },
    {
      id: 'pz-06',
      title: 'Ikki ruh moti',
      category: 'Mot · 1 yurishda',
      stars: 1,
      rewardCoins: 15,
      rewardXp: 30,
      fen: '3k4/R7/1R6/8/8/8/8/4K3 w - - 0 1',
      solution: ['b6b8'],
      hint: 'Bir ruh 7-qatorni kesmoqda, ikkinchisi bilan 8-qatorga chiqing.',
      explanation: 'Rb8# — Klassik zinapoya (ladder) moti!'
    },
    {
      id: 'pz-07',
      title: 'Bo‘g‘ma mot (Ot)',
      category: 'Mot · 1 yurishda',
      stars: 2,
      rewardCoins: 20,
      rewardXp: 35,
      fen: '6rk/6pp/8/4N3/8/8/5PPP/6K1 w - - 0 1',
      solution: ['e5f7'],
      hint: 'Otni f7 katagiga sakratib, qora shohni o‘z donalari orasida bo‘g‘ib qo‘ying!',
      explanation: 'Nf7# — Klassik bo‘g‘ma mot! Qora shoh o‘z ruhi va piyodalari orasida qamalib qoladi!'
    },
    {
      id: 'pz-08',
      title: 'Opera moti',
      category: 'Mot · 1 yurishda',
      stars: 2,
      rewardCoins: 20,
      rewardXp: 35,
      fen: '1n2kb1r/p4ppp/4q3/4p1B1/4P3/8/PPP2PPP/3R2K1 w - - 0 1',
      solution: ['d1d8'],
      hint: 'g5 fili d8 katagini qo‘riqlaydi — ruh bilan mashhur Opera motini yakunlang!',
      explanation: 'Rd8# — Pol Morfining mashhur 1858-yilgi Opera o‘yinidagi moti!'
    },
    {
      id: 'pz-09',
      title: 'Fil va Ruh zarbasi',
      category: 'Mot · 1 yurishda',
      stars: 2,
      rewardCoins: 20,
      rewardXp: 35,
      fen: '6k1/5p1p/5Bp1/8/8/8/5PPP/3R2K1 w - - 0 1',
      solution: ['d1d8'],
      hint: 'f6 fili g7 va h8 kataklarini qamrab olgan — ruh bilan 8-qatorga chiqing!',
      explanation: 'Rd8# — Oq fil qochish yo‘llarini yopadi, ruh esa 8-qatorda mot qiladi!'
    },
    {
      id: 'pz-10',
      title: 'Boden moti (Ikki fil)',
      category: 'Mot · 1 yurishda',
      stars: 3,
      rewardCoins: 30,
      rewardXp: 50,
      fen: '2kr4/p2n4/2p5/8/5B2/3B4/PPP2PPP/4R1K1 w - - 0 1',
      solution: ['d3a6'],
      hint: 'Ikki fil diagonal bo‘ylab kesishib qora shohni qafasga soladi!',
      explanation: 'Ba6# — Mashhur Boden moti! Ikkala fil kesishma diagonallarni yopadi.'
    },
    {
      id: 'pz-11',
      title: 'Epaulet moti',
      category: 'Mot · 1 yurishda',
      stars: 2,
      rewardCoins: 25,
      rewardXp: 40,
      fen: '3rkr2/8/8/8/8/4Q3/5PPP/6K1 w - - 0 1',
      solution: ['e3e6'],
      hint: 'Qora shohning ikki yonida o‘z ruhlari yo‘lni to‘sib turibdi — markazdan zarba bering!',
      explanation: 'Qe6# — Epaulet moti! Qora shoh o‘z ruhlari orasida qocholmaydi.'
    },
    {
      id: 'pz-12',
      title: 'Qaldirg‘och moti',
      category: 'Mot · 1 yurishda',
      stars: 2,
      rewardCoins: 25,
      rewardXp: 40,
      fen: 'r5k1/5ppp/8/8/8/5Q2/5PPP/6K1 w - - 0 1',
      solution: ['f3a8'],
      hint: 'a8 ruhiga qarang — agar uni ursangiz, orqa qator bo‘shab mot bo‘ladi!',
      explanation: 'Qxa8# — Himoyasiz ruhni urib, orqa qator motini amalga oshirasiz!'
    }
  ];

  global.ChessPuzzles = PUZZLES;
})(window);

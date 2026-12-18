// CARDRAW's top-level games: the one list every page reads.
// The dex (index.html: logo row, packs, catalogue), the wishlist (game rows, phone sheet), my page (game tabs),
// auth.js (old saves' ids -> names) and the footer credits (site-footer.js) are all built from it, on desktop and
// phone alike. To add a game, add it here (in the dex's order) and drop its logo at assets/tcg/<id>.png; nothing
// else needs to list it. Packs and card lists for a game still live in index.html.
//   id: short id (logo file, saved entries)   name: Korean name, shown everywhere and stored with saved cards
//   en: English name   short: short label   prefix: monogram shown until the logo loads
//   region: print region tag on the logo (only for a game sold in more than one language)
//   credit: copyright line for the footer
window.CARDRAW_GAMES = [
  { id: 'pokemon', name: '포켓몬 카드 게임', en: 'Pokémon TCG', short: '포켓몬', prefix: 'PK', region: 'KR · JP',
    credit: '©Pokémon. ©Nintendo/Creatures Inc./GAME FREAK inc.' },
  { id: 'pokemon-en', name: '포켓몬 카드 게임 영문판', en: 'Pokémon TCG (English)', short: '포켓몬 영문판', prefix: 'EN', region: 'EN',
    credit: '' },   // shares the Pokémon line above
  { id: 'onepiece', name: '원피스 카드 게임', en: 'One Piece Card Game', short: '원피스', prefix: 'OP',
    credit: '©Eiichiro Oda/Shueisha, Toei Animation' },
  { id: 'digimon', name: '디지몬 카드 게임', en: 'Digimon Card Game', short: '디지몬', prefix: 'DG',
    credit: '©Akiyoshi Hongo, Toei Animation · ©BANDAI' },
  { id: 'ws', name: '바이스 슈발츠', en: 'Weiß Schwarz', short: '바이스', prefix: 'WS',
    credit: '©bushiroad All Rights Reserved.' },
  { id: 'nibel', name: '니벨 아레나', en: 'Nibel Arena', short: '니벨', prefix: 'NA',
    credit: '©GEMBLO COMPANY Inc.' },
  { id: 'unionarena', name: '유니온 아레나', en: 'Union Arena', short: '유니온 아레나', prefix: 'UA',
    credit: '©BANDAI' },
  { id: 'wuwa', name: '명조 배틀', en: 'Wuthering Waves', short: '명조', prefix: 'WW',
    credit: '©Kuro Games' },
  // NARUTO CARD GAME is Bandai's, out in Korea in June 2027
  { id: 'naruto', name: '나루토 카드 게임', en: 'NARUTO CARD GAME', short: '나루토', prefix: 'NR',
    credit: '©Masashi Kishimoto/Shueisha, TV Tokyo, Pierrot · ©BANDAI' },
  // Riftbound (League of Legends TCG) is Riot's; the dex follows the English edition. Logo only for now (no packs yet)
  { id: 'riftbound', name: '리프트 바운드', en: 'Riftbound', short: '리프트 바운드', prefix: 'RB',
    credit: '©Riot Games' }
];

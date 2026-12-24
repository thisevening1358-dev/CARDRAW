// CARDRAW accounts, shared by every page: nickname, ID and password only, no email or other personal data.
// Supabase Auth keeps the (hashed) passwords. An ID maps to an internal placeholder address (<id>@users.cardraw.local)
// that is never mailed ("Confirm email" is off on the project). Tables and rules: supabase/*.sql.
// Also keeps two card lists in step between this browser and the account:
//   wishlist  localStorage "cardraw.wishlist"  event "cardraw:wishlist"  user_cards kind 'wish'
//   owned     localStorage "cardraw.owned"     event "cardraw:owned"     user_cards kind 'own'
// Needs the supabase-js UMD build loaded first. Exposes window.CardrawAuth.
(() => {
  const SUPABASE_URL = 'https://etjwhrxferiogwfregtr.supabase.co';
  const SUPABASE_KEY = 'sb_publishable_mh28hmb3sdCZKgrabpYZHA_yP7pVqcH';   // publishable: meant to be public
  const LISTS = [
    { kind: 'wish', key: 'cardraw.wishlist', base: 'cardraw.wishlist.synced', event: 'cardraw:wishlist' },
    { kind: 'own', key: 'cardraw.owned', base: 'cardraw.owned.synced', event: 'cardraw:owned' }
  ];
  const SHOWCASE = 'cardraw.showcase';
  // every top-level game, from games.js (load it before this file): id -> name, in the dex's order. Older saves
  // stored the id ("pokemon"); gameOf maps it to the name.
  const GAME_NAMES = Object.fromEntries((window.CARDRAW_GAMES || []).map(g => [g.id, g.name]));
  const ID_RE = /^[a-z0-9_]{4,16}$/;
  const NICK_GAP = 30 * 24 * 3600 * 1000;

  /* Auto sign-in ("자동 로그인"): the session lives in localStorage and survives closing the browser. Without it the
     session goes to sessionStorage and ends with the tab. The choice ("cardraw.autologin": '1' / '0') is read on every
     write, so it can be set right before signing in; no choice yet (accounts from before this) keeps it. */
  const AUTO = 'cardraw.autologin';
  const keepsSession = () => { try { return localStorage.getItem(AUTO) !== '0'; } catch (_) { return true; } };
  const sessionStore = {
    getItem(k) { try { return localStorage.getItem(k) ?? sessionStorage.getItem(k); } catch (_) { return null; } },
    setItem(k, v) {
      try {
        const [use, other] = keepsSession() ? [localStorage, sessionStorage] : [sessionStorage, localStorage];
        use.setItem(k, v); other.removeItem(k);
      } catch (_) {}
    },
    removeItem(k) { try { localStorage.removeItem(k); sessionStorage.removeItem(k); } catch (_) {} }
  };
  const sb = window.supabase && window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, {
    auth: { persistSession: true, autoRefreshToken: true, storageKey: 'cardraw.auth', storage: sessionStore }
  });
  /* Storage full: this browser keeps both card lists in localStorage (about 5MB a site, so roughly 15,000 cards
     between them). A write that no longer fits used to fail without a word; now a short notice says so. Every page
     that saves a list loads this file, so they all share the one notice (window.CARDRAW_STORAGE_FULL). */
  const LIST_KEYS = new Set(['cardraw.wishlist', 'cardraw.owned']);
  const isFull = e => !!e && (e.name === 'QuotaExceededError' || e.name === 'NS_ERROR_DOM_QUOTA_REACHED' || e.code === 22 || e.code === 1014);
  let fullEl = null, fullTimer = 0;
  function storageFull() {
    if (!document.body) return;
    if (!fullEl) {
      const css = document.createElement('style');
      css.textContent = `
        .cd-full { position: fixed; left: 50%; bottom: calc(28px + env(safe-area-inset-bottom)); z-index: 60;
          width: max-content; max-width: calc(100vw - 40px); box-sizing: border-box; display: flex; gap: 12px; align-items: flex-start;
          padding: 14px 20px 14px 16px; border-radius: 16px; background: #121418; color: #fff; font-family: inherit; word-break: keep-all;
          box-shadow: 0 16px 34px -12px rgb(18 20 24 / .45); pointer-events: none;
          opacity: 0; transform: translate(-50%, 10px); transition: opacity .35s, transform .45s cubic-bezier(.2, .8, .2, 1); }
        .cd-full.is-on { opacity: 1; transform: translate(-50%, 0); }
        .cd-full i { flex: none; margin-top: 1px; font-size: 20px; color: #8e9bf0; }
        .cd-full b { display: block; font-size: 14px; font-weight: 700; line-height: 1.45; }
        .cd-full span { display: block; margin-top: 2px; font-size: 12.5px; font-weight: 500; line-height: 1.5; color: rgb(255 255 255 / .68); }
        @media (prefers-reduced-motion: reduce) { .cd-full { transition: opacity .2s; transform: translate(-50%, 0); } }`;
      document.head.appendChild(css);
      fullEl = document.createElement('div');
      fullEl.className = 'cd-full';
      fullEl.setAttribute('role', 'alert');
      fullEl.innerHTML = '<i class="ph-bold ph-warning-circle" aria-hidden="true"></i><p><b>저장 공간이 가득 차서 카드를 담지 못했어요.</b><span>위시리스트나 보유 카드를 조금 정리하면 다시 담을 수 있어요.</span></p>';
      fullEl.querySelector('p').style.margin = '0';
      document.body.appendChild(fullEl);
    }
    clearTimeout(fullTimer);
    requestAnimationFrame(() => fullEl.classList.add('is-on'));
    fullTimer = setTimeout(() => fullEl.classList.remove('is-on'), 5200);
  }
  window.CARDRAW_STORAGE_FULL = storageFull;
  // set() answers whether the write landed, so the sync never records a list it could not keep
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (_) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { if (LIST_KEYS.has(k) && isFull(e)) storageFull(); return false; } },
    del(k) { try { localStorage.removeItem(k); } catch (_) {} }
  };
  const emailOf = id => `${id}@users.cardraw.local`;
  const gameOf = c => GAME_NAMES[c.game] || c.game || '';
  const keyOf = c => [gameOf(c), c.set || '', c.code].join('|');
  const read = L => { const l = store.get(L.key, []); return Array.isArray(l) ? l : []; };
  const announce = L => dispatchEvent(new CustomEvent(L.event, { detail: { fromSync: true } }));

  // Supabase's messages, in the site's words
  function say(e) {
    const m = String((e && (e.message || e.error_description)) || e || '');
    if (/already registered|already exists|duplicate/i.test(m)) return '이미 쓰고 있는 아이디예요.';
    if (/invalid login credentials/i.test(m)) return '아이디 또는 비밀번호가 맞지 않아요.';
    if (/password.*(at least|short|weak|characters)|weak_password/i.test(m)) return '비밀번호는 영문과 숫자를 섞어 8자 이상으로 해주세요.';
    if (/current password|reauthentication|nonce/i.test(m)) return '현재 비밀번호가 맞지 않아요.';
    if (/rate limit|too many/i.test(m)) return '요청이 너무 많아요. 잠시 후 다시 해주세요.';
    if (/database error saving new user/i.test(m)) return '아이디나 닉네임 형식을 확인해주세요.';
    if (/showcase/i.test(m)) return '대표 카드를 저장하지 못했어요. 잠시 후 다시 해주세요.';
    if (/failed to fetch|network/i.test(m)) return '연결이 불안정해요. 잠시 후 다시 해주세요.';
    return '문제가 생겼어요. 잠시 후 다시 해주세요.';
  }
  const fail = e => { const err = new Error(say(e)); err.cause = e; throw err; };

  // form checks, so the server only sees well-formed input
  function checkId(id) { if (!ID_RE.test(id)) throw new Error('아이디는 영문 소문자, 숫자, 밑줄(_)로 4~16자예요.'); }
  function checkPassword(pw) { if (pw.length < 8 || !/[a-z]/i.test(pw) || !/\d/.test(pw)) throw new Error('비밀번호는 영문과 숫자를 섞어 8자 이상으로 해주세요.'); }
  function checkNickname(n) { if (!n || [...n].length > 12) throw new Error('닉네임은 1~12자예요.'); }

  async function session() {
    if (!sb) return null;
    const { data } = await sb.auth.getSession();
    return data.session || null;
  }
  // newer columns (nickname_changed_at, showcase) come from later migrations: read what exists
  async function profile() {
    const s = await session(); if (!s) return null;
    const cols = ['username, nickname, created_at, nickname_changed_at, showcase', 'username, nickname, created_at, nickname_changed_at', 'username, nickname, created_at'];
    for (const c of cols) {
      const { data, error } = await sb.from('profiles').select(c).eq('id', s.user.id).maybeSingle();
      if (!error) {
        if (data && Array.isArray(data.showcase)) store.set(SHOWCASE, data.showcase);
        return data || { username: s.user.user_metadata?.username, nickname: s.user.user_metadata?.nickname };
      }
      if (!/column|does not exist|schema cache/i.test(error.message || '')) fail(error);
    }
    return { username: s.user.user_metadata?.username, nickname: s.user.user_metadata?.nickname };
  }

  async function signUp({ id, password, nickname }) {
    id = (id || '').trim().toLowerCase(); nickname = (nickname || '').trim();
    checkId(id); checkNickname(nickname); checkPassword(password);
    const { data, error } = await sb.auth.signUp({ email: emailOf(id), password, options: { data: { username: id, nickname } } });
    if (error) fail(error);
    // an existing address comes back as a user with no identities instead of an error
    if (data.user && Array.isArray(data.user.identities) && !data.user.identities.length) throw new Error('이미 쓰고 있는 아이디예요.');
    await sync();
    return data;
  }
  // keep: true stays signed in after the browser closes, false ends with the tab, undefined leaves the last choice
  async function signIn({ id, password, keep }) {
    id = (id || '').trim().toLowerCase();
    if (!id || !password) throw new Error('아이디와 비밀번호를 입력해주세요.');
    if (keep !== undefined) store.set(AUTO, keep ? 1 : 0);
    const { data, error } = await sb.auth.signInWithPassword({ email: emailOf(id), password });
    if (error) fail(error);
    await sync();
    return data;
  }
  // signing out leaves nothing of the account in this browser
  async function signOut() {
    if (sb) await sb.auth.signOut();
    LISTS.forEach(L => { store.del(L.key); store.del(L.base); announce(L); });
    store.del(SHOWCASE);
  }
  async function updateNickname(nickname) {
    nickname = (nickname || '').trim(); checkNickname(nickname);
    const s = await session(); if (!s) throw new Error('로그인이 필요해요.');
    const { error } = await sb.from('profiles').update({ nickname }).eq('id', s.user.id);
    // the database allows one change every 30 days (supabase/002_nickname_cooldown.sql); its hint is the next date
    if (error && /nickname_cooldown/.test(error.message || '')) {
      let at = error.hint ? new Date(error.hint) : null;
      if (!at || isNaN(at)) at = nextNicknameChange(await profile().catch(() => null));   // the date from the last change
      throw new Error(at && !isNaN(at) ? `닉네임은 30일에 한 번 바꿀 수 있어요. ${at.getMonth() + 1}월 ${at.getDate()}일부터 다시 바꿀 수 있어요.` : '닉네임은 30일에 한 번 바꿀 수 있어요.');
    }
    if (error) fail(error);
  }
  // when the nickname can next change (null: now)
  const nextNicknameChange = p => {
    const t = p && p.nickname_changed_at ? new Date(p.nickname_changed_at).getTime() + NICK_GAP : 0;
    return t > Date.now() ? new Date(t) : null;
  };
  // the showcase: up to five owned cards, kept on the profile (supabase/003_showcase.sql)
  async function updateShowcase(items) {
    const list = (items || []).slice(0, 5).map(c => ({ game: gameOf(c), set: c.set || '', code: c.code, name: c.name, image: c.image || '', cat: c.cat || c.rarity || '' }));
    const s = await session(); if (!s) throw new Error('로그인이 필요해요.');
    const { error } = await sb.from('profiles').update({ showcase: list }).eq('id', s.user.id);
    if (error) fail(error);
    store.set(SHOWCASE, list);
    return list;
  }
  // there is no email to recover a password, so changing one always asks for the current one
  async function changePassword(current, next) {
    checkPassword(next);
    const s = await session(); if (!s) throw new Error('로그인이 필요해요.');
    const check = await sb.auth.signInWithPassword({ email: s.user.email, password: current });
    if (check.error) throw new Error('현재 비밀번호가 맞지 않아요.');
    const { error } = await sb.auth.updateUser({ password: next, current_password: current });
    if (error) fail(error);
  }

  /* Card list sync, per list: a three-way merge of this browser (L), the account (R) and what both held at the last
     sync (B), so an add or a removal on either side wins over "nothing happened" on the other. Cards kept while
     signed out join the account at the first sign-in (B is empty then). */
  // the API hands back at most 1000 rows a request, so the account's list is read a page at a time (in a fixed
  // order, so pages neither skip nor repeat). Reading only the first page made every card past 1000 look removed
  // elsewhere, and they dropped out of this browser's list
  const PAGE = 1000;
  async function fetchAll(kind) {
    const rows = [];
    // steps by what actually came back, so a server cap below 1000 still pages through; an empty page ends it
    for (let from = 0; ; ) {
      const { data, error } = await sb.from('user_cards').select('game, set_id, code, data').eq('kind', kind)
        .order('game').order('set_id').order('code').range(from, from + PAGE - 1);
      if (error) return { error };
      if (!data.length) return { rows };
      rows.push(...data); from += data.length;
    }
  }
  async function syncList(Ls) {
    const { rows, error } = await fetchAll(Ls.kind);
    if (error) return;
    const L = new Map(read(Ls).map(c => [keyOf(c), c]));
    const R = new Map(rows.map(r => [[r.game, r.set_id, r.code].join('|'), r.data]));
    const B = new Set(store.get(Ls.base, []));
    const out = new Map(), add = [], drop = [], renamed = [];
    for (const [k, c] of L) {
      if (R.has(k)) { out.set(k, c); if (R.get(k) && R.get(k).name !== c.name) renamed.push(c); }   // a corrected name (freshen)
      else if (!B.has(k)) { out.set(k, c); add.push(c); }        // new here: send it up
    }                                                             // (in B, gone from R: removed elsewhere)
    for (const [k, c] of R) {
      if (L.has(k)) continue;
      if (B.has(k)) drop.push(k);                                 // removed here: remove there
      else out.set(k, c);                                         // new there: bring it down
    }
    // sent up in batches of 500, so a long list never goes as one oversized request
    const row = c => ({ kind: Ls.kind, game: gameOf(c), set_id: c.set || '', code: c.code, data: { ...c, game: gameOf(c) } });
    for (let i = 0; i < add.length; i += 500) {
      const { error: e } = await sb.from('user_cards').upsert(add.slice(i, i + 500).map(row),
        { onConflict: 'user_id,kind,game,set_id,code', ignoreDuplicates: true });
      if (e) return;
    }
    for (let i = 0; i < renamed.length; i += 500) {
      await sb.from('user_cards').upsert(renamed.slice(i, i + 500).map(row), { onConflict: 'user_id,kind,game,set_id,code' });
    }
    for (const k of drop) {
      const [game, set_id, code] = k.split('|');
      await sb.from('user_cards').delete().match({ kind: Ls.kind, game, set_id, code });
    }
    const next = [...out.values()];
    const before = JSON.stringify(read(Ls));
    // a list too big to keep here leaves the last sync's record as it was: recording it anyway would make the next
    // sync read the cards that did not fit as removed here, and delete them from the account
    if (!store.set(Ls.key, next)) return;
    store.set(Ls.base, [...out.keys()]);
    if (JSON.stringify(next) !== before) announce(Ls);
  }
  let running = null, again = false;
  function sync() {
    if (!sb) return Promise.resolve();
    if (running) { again = true; return running; }
    running = (async () => {
      if (!(await session())) return;
      for (const L of LISTS) await syncList(L);
    })().catch(() => {}).finally(() => {
      running = null;
      if (again) { again = false; sync(); } else freshen().catch(() => {});
    });
    return running;
  }
  /* Saved cards keep a copy of the name they were saved with, so a name corrected in the dex later (a Weiss Schwarz
     translation, say) would stay old on the wishlist, my page and the account. Each page load reads the current names
     for the games whose card lists are files, fixes the saved copies (both lists and the showcase), shows them again
     and sends them up with the next sync. Pokémon and One Piece lists live in the dex's scripts; they are left as saved. */
  const NAME_SOURCES = {
    '바이스 슈발츠': {
      sets: true,   // one file per pack
      load: set => fetch(`data/ws/${encodeURIComponent(set)}.json`, { cache: 'no-cache' }).then(r => r.ok ? r.json() : null)
        .then(d => ({ [set]: (d && d.cards) || [] }))
    },
    '디지몬 카드 게임': {
      load: () => fetch('data/digimon-cards.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : null)
        .then(d => d ? { ...Object.fromEntries(Object.entries(d.packs || {}).map(([k, p]) => [k, p.cards || []])), promo: d.promo || [] } : {})
    },
    '유니온 아레나': {
      sets: true,   // one file per pack
      load: set => fetch(`data/ua/${encodeURIComponent(set)}.json`, { cache: 'no-cache' }).then(r => r.ok ? r.json() : null)
        .then(d => ({ [set]: (d && d.cards) || [] }))
    },
    '니벨 아레나': {
      load: () => fetch('data/nibel-cards.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : null)
        .then(d => (d && d.packs) || {})
    },
    '명조 배틀': {
      load: () => fetch('data/wuwa-cards.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : null)
        .then(d => (d && d.packs) || {})
    },
    '나루토 카드 게임': {
      load: () => fetch('data/naruto-cards.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : null)
        .then(d => (d && d.packs) || {})
    },
    '리프트 바운드': {
      load: () => fetch('data/riftbound-cards.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : null)
        .then(d => (d && d.packs) || {})
    }
  };
  async function freshen() {
    const showcase = store.get(SHOWCASE, []);
    const lists = LISTS.map(L => read(L));
    const all = [...lists.flat(), ...(Array.isArray(showcase) ? showcase : [])];
    const names = {};   // game -> set -> code -> name
    const jobs = new Map();
    for (const c of all) {
      const g = gameOf(c), src = NAME_SOURCES[g];
      if (!src || !c.set) continue;
      const id = src.sets ? `${g}|${c.set}` : g;
      if (!jobs.has(id)) jobs.set(id, src.load(c.set).then(m => {
        const at = names[g] || (names[g] = {});
        for (const [set, cards] of Object.entries(m)) at[set] = Object.fromEntries(cards.map(x => [x.code, x.name]));
      }).catch(() => {}));
    }
    if (!jobs.size) return;
    await Promise.all(jobs.values());
    const fix = c => { const n = names[gameOf(c)]?.[c.set]?.[c.code]; return n && n !== c.name ? { ...c, name: n } : c; };
    LISTS.forEach((L, i) => {
      const next = lists[i].map(fix);
      if (next.some((c, j) => c !== lists[i][j])) { store.set(L.key, next); announce(L); soon(); }
    });
    if (Array.isArray(showcase)) {
      const next = showcase.map(fix);
      if (next.some((c, j) => c !== showcase[j])) {
        store.set(SHOWCASE, next);
        dispatchEvent(new CustomEvent('cardraw:showcase', { detail: { list: next } }));
      }
    }
    // the showcase kept on the account (what my page shows signed in)
    const p = sb && await profile().catch(() => null);
    if (p && Array.isArray(p.showcase)) {
      const next = p.showcase.map(fix);
      if (next.some((c, j) => c !== p.showcase[j])) {
        await updateShowcase(next).catch(() => {});
        dispatchEvent(new CustomEvent('cardraw:showcase', { detail: { list: next } }));
      }
    }
  }

  // local changes (the dex's buttons, the wishlist page, my page) go up shortly after; other tabs' changes too
  let timer = 0;
  const soon = () => { clearTimeout(timer); timer = setTimeout(sync, 400); };
  LISTS.forEach(L => addEventListener(L.event, e => { if (!(e.detail && e.detail.fromSync)) soon(); }));
  addEventListener('storage', e => { if (LISTS.some(L => L.key === e.key)) soon(); });
  // and down again when the visitor comes back to the tab
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') soon(); });
  sync();
  if (!sb) freshen().catch(() => {});   // with an account, freshen runs as each sync ends

  // the card game (game.html): its server functions in supabase/004_game.sql, and the account's owned copies.
  // Each returns { data, error }; a refused call's error.message is a GAME_* code.
  const game = {
    rpc: (fn, args) => sb ? sb.rpc(fn, args) : Promise.resolve({ data: null, error: { message: 'GAME_OFFLINE' } }),
    async cards() {
      if (!sb) return { data: null, error: { message: 'GAME_OFFLINE' } };
      const out = [];
      for (let from = 0; ; from += 1000) {     // the API hands out at most 1,000 rows a request
        const ask = cols => sb.from('game_cards').select(cols).order('obtained_at', { ascending: false }).order('id').range(from, from + 999);
        let { data, error } = await ask('id, set_id, n, obtained_at, fit');            // fit: null, 'sleeve' or 'loader' (supabase/026)
        if (error && /\bfit\b/.test(error.message || '')) ({ data, error } = await ask('id, set_id, n, obtained_at'));   // 026 not run yet: the rest goes on without it
        if (error) return { data: null, error };
        out.push(...data);
        if (data.length < 1000) return { data: out, error: null };
      }
    }
  };

  window.CardrawAuth = {
    session, profile, signUp, signIn, signOut, updateNickname, nextNicknameChange, updateShowcase, changePassword, sync,
    keyOf, gameOf, games: Object.values(GAME_NAMES), available: !!sb, game
  };
})();

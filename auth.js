// CARDRAW accounts, shared by every page: nickname, ID and password only, no email or other personal data.
// Supabase Auth keeps the (hashed) passwords. An ID maps to an internal placeholder address (<id>@users.cardraw.local)
// that is never mailed ("Confirm email" is off on the project). Tables and rules: supabase/schema.sql.
// Also keeps the wishlist in step between this browser (localStorage "cardraw.wishlist") and the account.
// Needs the supabase-js UMD build loaded first. Exposes window.CardrawAuth.
(() => {
  const SUPABASE_URL = 'https://etjwhrxferiogwfregtr.supabase.co';
  const SUPABASE_KEY = 'sb_publishable_mh28hmb3sdCZKgrabpYZHA_yP7pVqcH';   // publishable: meant to be public
  const WISH = 'cardraw.wishlist', BASE = 'cardraw.wishlist.synced';
  const GAME_NAMES = { pokemon: '포켓몬 카드 게임', onepiece: '원피스 카드 게임', digimon: '디지몬 카드 게임', ws: '바이스 슈발츠', nibel: '니벨 아레나' };
  const ID_RE = /^[a-z0-9_]{4,16}$/;

  const sb = window.supabase && window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, {
    auth: { persistSession: true, autoRefreshToken: true, storageKey: 'cardraw.auth' }
  });
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (_) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) {} },
    del(k) { try { localStorage.removeItem(k); } catch (_) {} }
  };
  const emailOf = id => `${id}@users.cardraw.local`;
  const gameOf = c => GAME_NAMES[c.game] || c.game || '';
  const keyOf = c => [gameOf(c), c.set || '', c.code].join('|');
  const local = () => { const l = store.get(WISH, []); return Array.isArray(l) ? l : []; };
  const changed = () => dispatchEvent(new CustomEvent('cardraw:wishlist', { detail: { fromSync: true } }));

  // Supabase's messages, in the site's words
  function say(e) {
    const m = String((e && (e.message || e.error_description)) || e || '');
    if (/already registered|already exists|duplicate/i.test(m)) return '이미 쓰고 있는 아이디예요.';
    if (/invalid login credentials/i.test(m)) return '아이디 또는 비밀번호가 맞지 않아요.';
    if (/password.*(at least|short|weak|characters)|weak_password/i.test(m)) return '비밀번호는 영문과 숫자를 섞어 8자 이상으로 해주세요.';
    if (/current password|reauthentication|nonce/i.test(m)) return '현재 비밀번호가 맞지 않아요.';
    if (/rate limit|too many/i.test(m)) return '요청이 너무 많아요. 잠시 후 다시 해주세요.';
    if (/database error saving new user/i.test(m)) return '아이디나 닉네임 형식을 확인해주세요.';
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
  async function profile() {
    const s = await session(); if (!s) return null;
    const { data, error } = await sb.from('profiles').select('username, nickname, created_at').eq('id', s.user.id).maybeSingle();
    if (error) fail(error);
    return data || { username: s.user.user_metadata?.username, nickname: s.user.user_metadata?.nickname };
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
  async function signIn({ id, password }) {
    id = (id || '').trim().toLowerCase();
    if (!id || !password) throw new Error('아이디와 비밀번호를 입력해주세요.');
    const { data, error } = await sb.auth.signInWithPassword({ email: emailOf(id), password });
    if (error) fail(error);
    await sync();
    return data;
  }
  // signing out leaves nothing of the account in this browser
  async function signOut() {
    if (sb) await sb.auth.signOut();
    store.del(WISH); store.del(BASE);
    changed();
  }
  async function updateNickname(nickname) {
    nickname = (nickname || '').trim(); checkNickname(nickname);
    const s = await session(); if (!s) throw new Error('로그인이 필요해요.');
    const { error } = await sb.from('profiles').update({ nickname }).eq('id', s.user.id);
    if (error) fail(error);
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

  /* Wishlist sync: a three-way merge of this browser (L), the account (R) and what both held at the last sync (B),
     so an add or a removal on either side wins over "nothing happened" on the other. Cards wished while signed out
     join the account at the first sign-in (B is empty then). */
  let running = null, again = false;
  function sync() {
    if (!sb) return Promise.resolve();
    if (running) { again = true; return running; }
    running = (async () => {
      const s = await session(); if (!s) return;
      const { data: rows, error } = await sb.from('user_cards').select('game, set_id, code, data').eq('kind', 'wish');
      if (error) return;
      const L = new Map(local().map(c => [keyOf(c), c]));
      const R = new Map(rows.map(r => [[r.game, r.set_id, r.code].join('|'), r.data]));
      const B = new Set(store.get(BASE, []));
      const out = new Map(), add = [], drop = [];
      for (const [k, c] of L) {
        if (R.has(k)) out.set(k, c);
        else if (!B.has(k)) { out.set(k, c); add.push(c); }        // new here: send it up
      }                                                             // (in B, gone from R: removed elsewhere)
      for (const [k, c] of R) {
        if (L.has(k)) continue;
        if (B.has(k)) drop.push(k);                                 // removed here: remove there
        else out.set(k, c);                                         // new there: bring it down
      }
      if (add.length) {
        const { error: e } = await sb.from('user_cards').upsert(add.map(c => ({
          kind: 'wish', game: gameOf(c), set_id: c.set || '', code: c.code, data: { ...c, game: gameOf(c) }
        })), { onConflict: 'user_id,kind,game,set_id,code', ignoreDuplicates: true });
        if (e) return;
      }
      for (const k of drop) {
        const [game, set_id, code] = k.split('|');
        await sb.from('user_cards').delete().match({ kind: 'wish', game, set_id, code });
      }
      const next = [...out.values()];
      const before = JSON.stringify(local());
      store.set(WISH, next);
      store.set(BASE, [...out.keys()]);
      if (JSON.stringify(next) !== before) changed();
    })().catch(() => {}).finally(() => {
      running = null;
      if (again) { again = false; sync(); }
    });
    return running;
  }
  // local changes (the dex's hearts, the wishlist page) go up shortly after; other tabs' changes too
  let timer = 0;
  const soon = () => { clearTimeout(timer); timer = setTimeout(sync, 400); };
  addEventListener('cardraw:wishlist', e => { if (!(e.detail && e.detail.fromSync)) soon(); });
  addEventListener('storage', e => { if (e.key === WISH) soon(); });
  // and down again when the visitor comes back to the tab
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') soon(); });
  sync();

  window.CardrawAuth = { session, profile, signUp, signIn, signOut, updateNickname, changePassword, sync, available: !!sb };
})();

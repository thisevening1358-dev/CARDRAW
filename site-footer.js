// The site footer, shared by every page: policy links, contact, the fan-site notice and each game's rights line.
// Drop-in: <link rel="stylesheet" href="site-footer.css"> + <script src="site-footer.js" defer></script>.
// Appends <footer class="sf"> to the end of <body>; overlays on the pages are fixed, so the footer always follows
// the page's own content.
(() => {
  const CONTACT = 'hodu135890@gmail.com';
  // each game's rights line, from games.js (one list for every page; load it before this file)
  const RIGHTS = (window.CARDRAW_GAMES || []).filter(g => g.credit).map(g => [g.name, g.credit]);
  const here = location.pathname.split('/').pop();
  const link = (href, text, cls = '') =>
    `<a class="sf-link${cls}" href="${href}"${here === href ? ' aria-current="page"' : ''}>${text}</a>`;

  const f = document.createElement('footer');
  f.className = 'sf';
  f.innerHTML = `
    <div class="sf-in">
      <div class="sf-top">
        <div class="sf-brand">
          <a class="sf-name" href="./">카드로우</a>
          <p>트레이딩 카드 게임 도감 · 비상업 팬 프로젝트</p>
        </div>
        <nav class="sf-nav" aria-label="사이트 메뉴">
          ${link('game.html', '카드 수집 게임')}
          ${link('privacy.html', '개인정보처리방침', ' is-key')}
          ${link('terms.html', '이용약관')}
          <a class="sf-link" href="mailto:${CONTACT}">문의 및 권리 침해 신고</a>
        </nav>
      </div>
      <p class="sf-notice">카드로우는 비공식 팬 사이트이며, 각 카드 게임의 제작사·유통사와 관련이 없습니다.
        카드 이미지와 명칭, 로고에 대한 권리는 각 권리자에게 있습니다. 권리자의 요청이 있으면 확인 후 바로 내립니다.</p>
      <dl class="sf-rights">
        ${RIGHTS.map(([g, r]) => `<div><dt>${g}</dt><dd>${r}</dd></div>`).join('')}
      </dl>
      <div class="sf-base">
        <p>콜라보 카드의 원작 권리는 각 원작 권리자에게 있습니다. 일부 포켓몬 이름 데이터: PokeAPI · 영문판 카드 데이터: TCGdex · 디지몬 카드 데이터: <a href="https://github.com/jeffinitelyjeff/open-tcg-json" target="_blank" rel="noopener">open-tcg-json</a> · 리프트 바운드 프로모 카드 데이터: <a href="https://riftcodex.com" target="_blank" rel="noopener">Riftcodex</a> · <a href="https://riftbound.org" target="_blank" rel="noopener">riftbound.org</a></p>
        <p>© ${new Date().getFullYear()} 카드로우 · <a href="mailto:${CONTACT}">${CONTACT}</a></p>
      </div>
    </div>`;
  const put = () => { document.body.appendChild(f); track(); };
  if (document.body) put(); else document.addEventListener('DOMContentLoaded', put);

  /* Where the footer starts on screen, as --sf-edge (px from the top of the viewport, 0 to the viewport height) on
     <html>. A page's full-screen fixed layer can mask itself off below it, e.g. the dex's moving film grain, which
     stops at the footer. */
  function track() {
    let raf = 0;
    const set = () => {
      raf = 0;
      const top = Math.max(0, Math.min(innerHeight, f.getBoundingClientRect().top));
      document.documentElement.style.setProperty('--sf-edge', top.toFixed(0) + 'px');
    };
    const soon = () => { if (!raf) raf = requestAnimationFrame(set); };
    addEventListener('scroll', soon, { passive: true });
    addEventListener('resize', soon);
    new ResizeObserver(soon).observe(document.body);
    set();
  }
})();

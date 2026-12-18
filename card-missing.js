/* Cards whose image is not published yet.
   Only the Pokémon and One Piece card images are in the repository (owner 2026-12-19: "포켓몬과 원피스만 넣고,
   나머지는 이미지 없는 카드 베이스에 안내 적어줘"). Any other card image (assets/cards/...) that fails to load is
   swapped for the page's own blank card base with a short note. Locally every image exists, so nothing changes there.
   - dex tiles (index.html): the article carries data-short/-rar/-name/-code and becomes the printed card base
   - elsewhere (wishlist, my page, the detail sheet): the image becomes the page's .blank face
   Load it in <head> (not deferred): image errors do not bubble, so the listener must exist before images load. */
(() => {
  const NOTE = '카드 이미지 준비 중';
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const css = document.createElement('style');
  css.textContent = `
    .dcard-art .cm-note { position: absolute; left: 0; right: 0; bottom: 6cqw; text-align: center;
      font-size: 4.4cqw; font-weight: 700; letter-spacing: -0.01em; color: #5d626c; }
    .blank .cm-note { display: block; margin-top: .45em; font-size: .78em; font-weight: 600; opacity: .8; }`;
  document.head.appendChild(css);

  // the card's name from whatever the page put around the image
  const nameOf = img => {
    const alt = (img.getAttribute('alt') || '').replace(/ 카드$/, '').trim();
    if (alt) return alt;
    const lab = img.closest('[aria-label]')?.getAttribute('aria-label') || '';
    const fromLabel = lab.replace(/ (자세히 보기|크게 보기)$/, '').trim();
    return fromLabel || img.closest('.sp-float')?.querySelector('.sp-name')?.textContent || '';
  };

  document.addEventListener('error', e => {
    const img = e.target;
    if (!(img instanceof HTMLImageElement) || !/assets\/cards\//.test(img.getAttribute('src') || '')) return;
    const art = img.closest('.dcard.has-img');
    if (art && art.dataset.short !== undefined) {             // a dex tile: the printed card base
      const d = art.dataset;
      art.classList.remove('has-img');
      art.innerHTML = `
        <div class="dcard-top"><span class="dcard-game">${esc(d.short)}</span>${d.rar ? `<span class="dcard-rar">${esc(d.rar)}</span>` : ''}</div>
        <div class="dcard-art" aria-hidden="true">${esc((d.name || '').charAt(0))}<span class="cm-note">${NOTE}</span></div>
        <div class="dcard-name">${esc(d.name)}</div>
        <div class="dcard-code">${esc(d.code)}</div>
        <div class="dcard-brand" aria-hidden="true">CARDRAW</div>`;
      return;
    }
    const blank = document.createElement('span');               // other pages: their blank face
    blank.className = 'blank';
    blank.innerHTML = `<span>${esc(nameOf(img))}<span class="cm-note">${NOTE}</span></span>`;
    img.closest('.dcard.has-img')?.classList.remove('has-img');
    img.replaceWith(blank);
  }, true);
})();

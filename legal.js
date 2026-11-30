// Policy pages: builds the contents list from the articles (section[id] > h2) and marks the one being read.
(() => {
  const toc = document.querySelector('.toc ol'), secs = [...document.querySelectorAll('.doc section[id]')];
  if (!toc || !secs.length) return;
  toc.innerHTML = secs.map((s, i) =>
    `<li><a href="#${s.id}"><span>${String(i + 1).padStart(2, '0')}</span>${s.querySelector('h2').textContent}</a></li>`).join('');
  const links = [...toc.querySelectorAll('a')];
  const mark = () => {
    // the last article whose top has passed a third of the way down the screen
    let at = 0;
    secs.forEach((s, i) => { if (s.getBoundingClientRect().top < innerHeight * 0.33) at = i; });
    if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) at = secs.length - 1;
    links.forEach((a, i) => a.classList.toggle('is-on', i === at));
  };
  addEventListener('scroll', mark, { passive: true });
  addEventListener('resize', mark);
  mark();
})();

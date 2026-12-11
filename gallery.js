(() => {
  const modal = document.querySelector('.figure-modal');
  if (!modal?.showModal) return;
  const image = modal.querySelector('img');
  const caption = modal.querySelector('figcaption');
  const original = modal.querySelector('.figure-open');
  const previous = modal.querySelector('[data-prev]');
  const next = modal.querySelector('[data-next]');
  const position = modal.querySelector('.figure-position');
  let group = [], index = 0, revision = 0, trigger, touch;

  function show(at) {
    if (at < 0 || at >= group.length) return;
    index = at;
    const link = group[index];
    const thumb = link.querySelector('img');
    const preview = thumb.currentSrc || thumb.src;
    const ticket = ++revision;
    image.src = preview;
    image.alt = thumb.alt;
    original.href = link.href;
    caption.textContent = link.closest('figure').querySelector('figcaption').textContent;
    position.textContent = `第 ${index + 1} / ${group.length} 张`;
    previous.disabled = index === 0;
    next.disabled = index === group.length - 1;
    if (preview === link.href) return;
    const full = new Image();
    full.src = link.href;
    full.decode().then(() => {
      if (ticket === revision && modal.open) image.src = full.src;
    }).catch(() => {});
  }
  document.addEventListener('click', event => {
    const link = event.target.closest('[data-figure]');
    if (!link || event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    trigger = link;
    group = [...link.closest('article').querySelectorAll('[data-figure]')]
      .sort((a, b) => Number(a.dataset.figure) - Number(b.dataset.figure));
    modal.showModal();
    show(group.indexOf(link));
  });
  previous.addEventListener('click', () => show(index - 1));
  next.addEventListener('click', () => show(index + 1));
  modal.addEventListener('keydown', event => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    show(index + (event.key === 'ArrowLeft' ? -1 : 1));
  });
  image.addEventListener('touchstart', event => {
    touch = event.touches.length === 1 ? event.touches[0] : null;
  }, { passive: true });
  image.addEventListener('touchcancel', () => { touch = null; });
  image.addEventListener('touchend', event => {
    if (!touch) return;
    const end = event.changedTouches[0];
    const dx = end.clientX - touch.clientX, dy = end.clientY - touch.clientY;
    touch = null;
    if (Math.abs(dx) > 44 && Math.abs(dx) > 1.4 * Math.abs(dy)) show(index + (dx < 0 ? 1 : -1));
  }, { passive: true });
  modal.addEventListener('click', event => { if (event.target === modal) modal.close(); });
  modal.addEventListener('close', () => {
    revision++;
    group = [];
    touch = null;
    image.removeAttribute('src');
    trigger?.focus({ preventScroll: true });
  });
})();

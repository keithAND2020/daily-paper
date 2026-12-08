const modal = document.querySelector('.figure-modal');
const image = modal.querySelector('img');
const caption = modal.querySelector('figcaption');
const original = modal.querySelector('.figure-open');
let trigger;
let selection = 0;

document.addEventListener('click', event => {
  const link = event.target.closest('[data-figure]');
  if (!link || event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  trigger = link;
  const thumbnail = link.querySelector('img');
  const ticket = ++selection;
  const preview = thumbnail.currentSrc || thumbnail.src;
  image.src = preview;
  image.alt = thumbnail.alt;
  caption.textContent = link.closest('figure').querySelector('figcaption').textContent;
  original.href = link.href;
  modal.showModal();
  if (preview === link.href) return;
  const full = new Image();
  full.src = link.href;
  full.decode().then(() => {
    if (ticket === selection && modal.open) image.src = full.src;
  }).catch(() => { /* Keep the preview and the direct link available. */ });
});

modal.addEventListener('click', event => {
  if (event.target === modal) modal.close();
});

modal.addEventListener('close', () => {
  selection++;
  image.removeAttribute('src');
  trigger?.focus({ preventScroll: true });
});

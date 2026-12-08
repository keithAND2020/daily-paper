const modal = document.querySelector('.figure-modal');
const image = modal.querySelector('img');
const caption = modal.querySelector('figcaption');
const original = modal.querySelector('.figure-open');
let trigger;

document.addEventListener('click', event => {
  const link = event.target.closest('[data-figure]');
  if (!link || event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  trigger = link;
  image.src = link.href;
  image.alt = link.querySelector('img').alt;
  caption.textContent = link.closest('figure').querySelector('figcaption').textContent;
  original.href = link.href;
  modal.showModal();
});

modal.addEventListener('click', event => {
  if (event.target === modal) modal.close();
});

modal.addEventListener('close', () => {
  image.removeAttribute('src');
  trigger?.focus({ preventScroll: true });
});

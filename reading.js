(() => {
  const detailCards = [...document.querySelectorAll('details.paper-detail')];
  const modes = document.querySelector('.reading-mode');
  if (modes && detailCards.length) {
    const buttons = [...modes.querySelectorAll('button')];
    function syncModes() {
      const expanded = detailCards.filter(card => card.open).length;
      for (const button of buttons) {
        const active = button.dataset.depth === 'deep' ? expanded === detailCards.length : expanded === 0;
        button.setAttribute('aria-pressed', String(active));
      }
    }
    modes.hidden = false;
    modes.addEventListener('click', event => {
      const button = event.target.closest('[data-depth]');
      if (button) for (const card of detailCards) card.open = button.dataset.depth === 'deep';
    });
    for (const card of detailCards) card.addEventListener('toggle', syncModes);
    syncModes();
  }

  const nav = document.querySelector('.issue-nav');
  const toggle = nav.querySelector('.nav-toggle');
  const links = [...nav.querySelectorAll('a[data-topic]')];
  const sections = links.map(link => document.getElementById(link.dataset.topic));
  const mobile = matchMedia('(max-width: 53rem)');
  const setOpen = open => toggle.setAttribute('aria-expanded', String(open));
  nav.classList.add('interactive');
  function resize() {
    toggle.hidden = !mobile.matches;
    setOpen(false);
  }
  function updateCurrent() {
    const section = sections.findLast(el => el.getBoundingClientRect().top <= 72) ?? sections[0];
    if (toggle.dataset.topic === section.id) return;
    toggle.dataset.topic = section.id;
    for (const link of links) {
      if (link.dataset.topic === section.id) {
        link.setAttribute('aria-current', 'location');
        toggle.querySelector('b').textContent = link.querySelector('b').textContent;
      } else link.removeAttribute('aria-current');
    }
  }
  toggle.addEventListener('click', () => setOpen(toggle.getAttribute('aria-expanded') !== 'true'));
  nav.addEventListener('click', event => {
    const link = event.target.closest('a[data-topic]');
    if (!link) return;
    setOpen(false);
    document.getElementById(link.dataset.topic).focus({ preventScroll: true });
  });
  document.addEventListener('click', event => { if (!nav.contains(event.target)) setOpen(false); });
  nav.addEventListener('keydown', event => {
    if (event.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
      setOpen(false);
      toggle.focus();
    }
  });
  // Observe top-edge crossings, including jumps directly into a long section.
  let observer;
  function observe() {
    observer?.disconnect();
    if ('IntersectionObserver' in window) {
      observer = new IntersectionObserver(updateCurrent, { rootMargin: `-70px 0px -${Math.max(0, document.documentElement.clientHeight - 72)}px 0px` });
      for (const section of sections) observer.observe(section);
    }
    updateCurrent();
  }
  mobile.addEventListener('change', resize);
  window.addEventListener('resize', observe);
  window.addEventListener('hashchange', updateCurrent);
  resize();
  observe();
})();

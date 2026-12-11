(() => {
  const prefix = 'arxiv-day:';
  const read = (key, fallback) => {
    try { return JSON.parse(localStorage.getItem(prefix + key)) ?? fallback; } catch { return fallback; }
  };
  const store = (key, value) => {
    try { localStorage.setItem(prefix + key, JSON.stringify(value)); } catch { /* Private storage is optional. */ }
  };
  const settings = document.querySelector('.reader-settings');
  const select = settings.querySelector('.theme-choice');
  const system = matchMedia('(prefers-color-scheme: dark)');
  function theme() {
    let choice;
    try { choice = localStorage.getItem(prefix + 'theme'); } catch {}
    select.value = ['dark','light'].includes(choice) ? choice : 'system';
    applyTheme();
  }
  function applyTheme() {
    const dark = select.value === 'dark' || (select.value === 'system' && system.matches);
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    document.querySelector('meta[name="theme-color"]').content = dark ? '#1b2032' : '#fbf5fa';
  }
  settings.hidden = false;
  theme();
  select.addEventListener('change', () => {
    try { localStorage.setItem(prefix + 'theme', select.value); } catch {}
    applyTheme();
  });
  system.addEventListener('change', applyTheme);
  window.addEventListener('storage', event => { if (event.key === prefix + 'theme' || !event.key) theme(); });
  document.addEventListener('click', event => { if (settings.open && !settings.contains(event.target)) settings.open = false; });
  settings.addEventListener('keydown', event => {
    if (event.key === 'Escape') { settings.open = false; settings.querySelector('summary').focus(); }
  });

  const abstracts = [...document.querySelectorAll('.full-abstract')];
  function language(mode) {
    for (const abstract of abstracts) {
      abstract.dataset.mode = mode;
      abstract.querySelector('.abstract-modes').hidden = false;
      for (const button of abstract.querySelectorAll('[data-lang]')) button.setAttribute('aria-pressed', String(button.dataset.lang === mode));
    }
  }
  const preferred = read('abstract-view', 'both');
  language(['en','zh'].includes(preferred) ? preferred : 'both');
  document.addEventListener('click', event => {
    const button = event.target.closest('[data-lang]');
    if (button) { language(button.dataset.lang); store('abstract-view', button.dataset.lang); }
  });

  const home = document.querySelector('.home-personal');
  if (home) {
    const inputs = [...home.querySelectorAll('input')];
    const list = home.querySelector('.pin-links');
    const resume = home.querySelector('.resume-link');
    let pins;
    function renderPins() {
      list.replaceChildren();
      for (const input of inputs) {
        input.checked = pins.includes(input.value);
        if (!input.checked) continue;
        const link = document.createElement('a');
        link.dataset.topic = input.value;
        link.href = input.dataset.ref;
        link.textContent = `${input.dataset.name} · ${input.dataset.count}`;
        list.append(link);
      }
    }
    function restore() {
      const value = read('pins', ['ai-astronomy']);
      pins = Array.isArray(value) ? value : [];
      renderPins();
      const last = read('last-paper', {});
      const valid = typeof last?.ref === 'string' && /^\d{4}-\d{2}-\d{2}\.html#paper-[0-9a-f]{12}$/.test(last.ref);
      resume.hidden = !valid;
      if (valid) { resume.href = 'daily/' + last.ref; resume.textContent = `继续读 · ${last.title}`; }
    }
    home.hidden = false;
    restore();
    home.addEventListener('change', event => {
      const input = event.target;
      if (!inputs.includes(input)) return;
      pins = pins.filter(id => id !== input.value);
      if (input.checked) pins.push(input.value);
      store('pins', pins);
      renderPins();
    });
    window.addEventListener('pageshow', restore);
    window.addEventListener('storage', restore);
  }

  const papers = [...document.querySelectorAll('article.paper[id]')];
  if (papers.length && 'IntersectionObserver' in window) {
    const visible = new Set();
    let current = '', timer;
    function remember() {
      const anchor = innerHeight * .37;
      let best, distance = Infinity;
      for (const paper of visible) {
        const bounds = paper.getBoundingClientRect();
        if (bounds.top > innerHeight || bounds.bottom < 64) continue;
        const gap = Math.max(bounds.top-anchor, anchor-bounds.bottom, 0);
        if (gap < distance) { best = paper; distance = gap; }
      }
      if (!best || best.id === current) return;
      current = best.id;
      store('last-paper', { ref: location.pathname.split('/').pop() + '#' + current, title: best.querySelector('h3').textContent });
    }
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) entry.isIntersecting ? visible.add(entry.target) : visible.delete(entry.target);
      clearTimeout(timer); timer = setTimeout(remember, 180);
    }, { rootMargin: '-18% 0px -38% 0px' });
    papers.forEach(paper => observer.observe(paper));
    window.addEventListener('pagehide', remember);
  }

  for (const panel of document.querySelectorAll('.comparison')) {
    const control = panel.querySelector('input');
    const stage = panel.querySelector('.crop-stage');
    const viewport = panel.querySelector('.crop-viewport');
    const hold = panel.querySelector('[data-hold]');
    const zoom = panel.querySelector('[data-zoom]');
    panel.addEventListener('toggle', () => {
      if (!panel.open) return;
      for (const img of panel.querySelectorAll('img[data-src]')) { img.src = img.dataset.src; delete img.dataset.src; }
      panel.querySelector('.crop-tools').hidden = false;
    });
    const split = value => stage.style.setProperty('--split', value + '%');
    control.addEventListener('input', () => split(control.value));
    function dragDivider(event) {
      const box = stage.getBoundingClientRect();
      control.value = String(Math.max(0, Math.min(100, Math.round(100 * (event.clientX - box.left) / box.width))));
      split(control.value);
    }
    stage.addEventListener('pointerdown', event => {
      if (!event.isPrimary || stage.classList.contains('zoomed')) return;
      stage.setPointerCapture(event.pointerId);
      dragDivider(event);
    });
    stage.addEventListener('pointermove', event => {
      if (stage.hasPointerCapture(event.pointerId)) dragDivider(event);
    });
    hold.addEventListener('pointerdown', event => { hold.setPointerCapture(event.pointerId); split(100); });
    for (const event of ['pointerup','pointercancel','lostpointercapture','blur']) hold.addEventListener(event, () => split(control.value));
    hold.addEventListener('keydown', event => { if ([' ', 'Enter'].includes(event.key)) { event.preventDefault(); split(100); } });
    hold.addEventListener('keyup', () => split(control.value));
    zoom.addEventListener('click', () => {
      const active = stage.classList.toggle('zoomed');
      zoom.setAttribute('aria-pressed', String(active));
      zoom.textContent = active ? '恢复全图' : '放大 2 倍';
      viewport.scrollLeft = (viewport.scrollWidth - viewport.clientWidth) / 2;
      viewport.scrollTop = (viewport.scrollHeight - viewport.clientHeight) / 2;
    });
  }
})();

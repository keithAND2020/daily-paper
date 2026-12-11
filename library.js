(() => {
  const storageKey = 'arxiv-day:reading-list:v1';
  const catalog = document.getElementById('catalog-data');
  const form = document.querySelector('.library-filters');
  const notice = document.querySelector('.save-notice');
  let saved = new Set();
  let memoryOnly = false;
  function readSaved() {
    if (memoryOnly) return;
    try {
      const values = JSON.parse(localStorage.getItem(storageKey) || '[]');
      saved = new Set(Array.isArray(values) ? values : []);
    } catch { memoryOnly = true; }
  }
  function changeSaved(ref, add) {
    readSaved();
    if (add) saved.add(ref); else saved.delete(ref);
    try { localStorage.setItem(storageKey, JSON.stringify([...saved])); }
    catch { memoryOnly = true; }
    if (notice) notice.textContent = (add ? '已加入待读。' : '已移出待读。') + (memoryOnly ? '当前浏览器仅能在此页面暂存。' : '');
  }
  function mark(button) {
    const selected = saved.has(button.dataset.save);
    button.textContent = selected ? '✓ 已加入待读' : '＋ 加入待读';
    button.setAttribute('aria-pressed', String(selected));
  }
  let refresh = () => {};
  function sync() {
    readSaved();
    document.querySelectorAll('button[data-save]').forEach(mark);
    refresh();
  }
  readSaved();
  for (const button of document.querySelectorAll('button[data-save]')) {
    button.hidden = false;
    mark(button);
  }
  document.addEventListener('click', event => {
    const button = event.target.closest('button[data-save]');
    if (!button) return;
    const ref = button.dataset.save;
    // File URLs may isolate each file's local storage. Manage these saves on the library page.
    if (location.protocol === 'file:' && !catalog) {
      location.href = '../library.html?saved=1&add=' + encodeURIComponent(ref);
      return;
    }
    readSaved();
    changeSaved(ref, !saved.has(ref));
    mark(button);
    refresh();
    if (catalog) {
      const replacement = [...document.querySelectorAll('button[data-save]')].find(item => item.dataset.save === ref);
      (replacement || form.elements.saved).focus({ preventScroll: true });
    }
  });
  window.addEventListener('storage', event => { if (event.key === storageKey || event.key === null) sync(); });
  window.addEventListener('pageshow', sync);
  if (!catalog) return;

  const rows = JSON.parse(catalog.textContent);
  const normalize = text => text.normalize('NFKC').toLowerCase();
  const searchable = rows.map(row => normalize([row.title, row.en, row.authors, row.org, row.brief, row.keywords, row.label].join('\n')));
  const params = new URLSearchParams(location.search);
  for (const name of ['q', 'topic', 'date']) form.elements[name].value = params.get(name) || '';
  form.elements.saved.checked = params.get('saved') === '1';
  const add = params.get('add');
  if (add && rows.some(row => row.ref === add)) changeSaved(add, true);
  const results = document.querySelector('.library-results');
  const more = document.querySelector('.more-results');
  let limit = 20;
  const make = (tag, text, className) => {
    const el = document.createElement(tag);
    el.textContent = text;
    if (className) el.className = className;
    return el;
  };
  function result(row) {
    const item = document.createElement('li');
    item.dataset.topic = row.topic;
    const topic = make('span', row.label, 'topic-tag');
    const meta = make('div', '', 'result-meta');
    meta.append(topic, make('time', row.date));
    const title = make('a', row.title);
    title.href = 'daily/' + row.ref;
    const heading = document.createElement('h2');
    heading.append(title);
    const en = make('p', row.en, 'meta');
    en.lang = 'en';
    const bookmark = make('button', '', 'save-button');
    bookmark.type = 'button';
    bookmark.dataset.save = row.ref;
    mark(bookmark);
    item.append(meta, heading, en);
    if (row.authors || row.org) {
      const credits = document.createElement('details');
      credits.append(make('summary', '作者与单位'), make('p', row.authors), make('p', row.org));
      item.append(credits);
    }
    item.append(bookmark);
    return item;
  }
  function updateURL() {
    const url = new URL(location.href);
    url.search = new URLSearchParams([...new FormData(form)].filter(([,value]) => value)).toString();
    try { history.replaceState(null, '', url); } catch { /* Some file origins restrict URL updates. */ }
  }
  refresh = () => {
    const { topic, date, q, saved: filter } = form.elements;
    const terms = normalize(q.value.trim()).split(/\s+/).filter(Boolean);
    const hits = rows.filter((row, i) => (!topic.value || row.topic === topic.value) && (!date.value || row.date === date.value)
      && (!filter.checked || saved.has(row.ref)) && terms.every(term => searchable[i].includes(term)));
    results.replaceChildren(...hits.slice(0,limit).map(result));
    document.querySelector('.library-status').textContent = hits.length ? `找到 ${hits.length} 条，当前显示 ${Math.min(limit, hits.length)} 条。` : filter.checked && !saved.size ? '待读清单是空的。可以从论文卡或搜索结果加入第一篇。' : '没有匹配的论文。试试其他关键词，或放宽筛选条件。';
    more.hidden = hits.length <= limit;
  };
  function filterChanged() { limit = 20; updateURL(); refresh(); }
  form.addEventListener('input', filterChanged);
  form.addEventListener('submit', event => { event.preventDefault(); filterChanged(); });
  form.addEventListener('reset', event => {
    event.preventDefault();
    for (const name of ['q', 'date', 'topic']) form.elements[name].value = '';
    form.elements.saved.checked = false;
    filterChanged();
  });
  more.addEventListener('click', () => { limit += 20; refresh(); });
  if (add) updateURL();
  refresh();
})();

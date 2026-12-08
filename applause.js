(function () {
  const button = document.querySelector('.like-button');
  const number = button.querySelector('.like-count');
  const status = document.querySelector('.like-status');
  const counter = 'https://abacus.jasoncameron.dev';
  const key = 'keithand2020.github.io/daily-paper-applause';
  let total = null;
  let reading = false;
  let writing = false;
  let statusTimer;
  let refreshTimer;

  function showStatus(message) {
    clearTimeout(statusTimer);
    status.textContent = message;
    if (message) statusTimer = setTimeout(() => { status.textContent = ''; }, 6000);
  }

  async function request(operation) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8500);
    try {
      const response = await fetch(`${counter}/${operation}/${key}`, {
        cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer', signal: controller.signal,
      });
      if (!response.ok) throw new Error(String(response.status));
      const { value } = await response.json();
      if (!Number.isSafeInteger(value) || value < 517) throw new Error('Invalid counter response');
      total = Math.max(total ?? 517, value);
      number.textContent = total.toLocaleString('zh-CN');
      button.setAttribute('aria-label', `为日报点赞，目前共 ${total} 个赞`);
    } finally {
      clearTimeout(timeout);
    }
  }

  async function refresh() {
    if (reading || writing || document.hidden) return;
    reading = true;
    try { await request('get'); }
    catch { if (total === null) button.title = '点赞总数暂时无法同步'; }
    finally { reading = false; }
    if (total !== null) button.title = '点赞 +1';
  }

  button.addEventListener('click', async () => {
    if (writing) return;
    writing = true;
    button.disabled = true;
    button.setAttribute('aria-busy', 'true');
    showStatus('');
    try {
      await request('hit');
      button.title = '点赞 +1';
      showStatus(`已点赞，共 ${number.textContent} 个赞`);
      button.dispatchEvent(new Event('applause-confirmed'));
    } catch {
      showStatus('暂时无法确认点赞，正在刷新总数');
      // A timed-out increment may already have reached the server. Only reread.
      setTimeout(refresh, 0);
    } finally {
      writing = false;
      button.disabled = false;
      button.removeAttribute('aria-busy');
    }
  });

  function watch() {
    clearInterval(refreshTimer);
    if (document.hidden) return;
    refresh();
    refreshTimer = setInterval(refresh, 60000);
  }
  document.addEventListener('visibilitychange', watch);
  window.addEventListener('pageshow', watch);
  window.addEventListener('online', refresh);
  button.hidden = false;
  watch();
})();

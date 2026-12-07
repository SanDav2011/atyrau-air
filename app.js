// Телефонға орнату: service worker тіркеу, «сақталған деректер» жолағы және орнату батырмасы.
(() => {
  const me = document.currentScript.src;
  const lang = document.documentElement.lang;
  const T = ({
    kk: { off: 'Интернет жоқ: сақталған деректер көрсетіліп тұр. Уақытына қараңыз.', btn: 'Телефонға орнату', close: 'Жабу' },
    ru: { off: 'Нет интернета: показаны сохранённые данные. Смотрите на время.', btn: 'Установить на телефон', close: 'Закрыть' },
    en: { off: 'No internet: showing saved data. Check the time.', btn: 'Install on phone', close: 'Close' },
  })[lang] || {};
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register(new URL('sw.js', me).href).catch(() => {});
    navigator.serviceWorker.addEventListener('message', e => { if (e.data === 'cached-data') offline(true); });
    navigator.serviceWorker.startMessages();
  }

  let bar = null;
  function offline(on) {
    if (!on) { if (bar) bar.remove(); bar = null; return; }
    if (bar) return;
    bar = document.createElement('div');
    bar.setAttribute('role', 'status');
    bar.textContent = T.off;
    bar.style.cssText = 'position:sticky;top:0;z-index:2000;background:#eab308;color:#10233f;font-weight:700;text-align:center;padding:8px 12px;font-size:14px';
    document.body.prepend(bar);
  }
  if (!navigator.onLine) offline(true);
  addEventListener('offline', () => offline(true));
  addEventListener('online', () => offline(false));
})();

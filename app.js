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

  // батырма тек басты бет пен Атырау бетінде және браузер орнатуды ұсынғанда ғана шығады
  if (!/(\/|index\.html|atyrau\.html)$/.test(location.pathname)) return;
  let box = null;
  const hide = () => { if (box) box.remove(); box = null; };
  addEventListener('beforeinstallprompt', ev => {
    ev.preventDefault();
    try { if (sessionStorage.getItem('noInstall')) return; } catch (e) {}
    hide();
    box = document.createElement('div');
    box.id = 'installBox';
    box.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);bottom:calc(12px + env(safe-area-inset-bottom));z-index:2000;display:flex;gap:4px;background:#0b4f7a;border:2px solid #fff;border-radius:999px;box-shadow:0 6px 24px rgba(0,30,70,.4);white-space:nowrap';
    const css = 'background:none;border:0;color:#fff;font:700 15px/1 inherit;font-family:inherit;min-height:44px;cursor:pointer;';
    const go = document.createElement('button'), no = document.createElement('button');
    go.type = no.type = 'button';
    go.textContent = '📲 ' + T.btn; go.style.cssText = css + 'padding:0 8px 0 18px';
    no.textContent = '✕'; no.setAttribute('aria-label', T.close); no.style.cssText = css + 'min-width:44px';
    go.onclick = async () => { hide(); ev.prompt(); };
    no.onclick = () => { hide(); try { sessionStorage.setItem('noInstall', '1'); } catch (e) {} };
    box.append(go, no);
    document.body.append(box);
  });
  addEventListener('appinstalled', hide);
})();

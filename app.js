// Телефонға орнату: service worker тіркеу, «сақталған деректер» жолағы және орнату батырмасы.
(() => {
  const me = document.currentScript.src;
  const lang = document.documentElement.lang;
  // бет басындағы логотип: тар экранда жазу орнына тек белгі қалады
  const brand = document.querySelector('a.brand');
  if (brand) {
    const logo = new Image(34, 34);
    logo.src = new URL('img/logo.png', me).href;
    logo.alt = '';
    brand.setAttribute('aria-label', brand.getAttribute('aria-label') || brand.textContent.trim());
    brand.prepend(logo);
    const css = document.createElement('style');
    css.textContent = 'a.brand{display:inline-flex!important;align-items:center;gap:8px;min-height:44px}a.brand img{border-radius:50%;background:#fff}@media (max-width:560px){a.brand{font-size:0!important;gap:0;margin-right:2px}a.brand img{width:28px;height:28px}}';
    document.head.append(css);
  }
  const T = ({
    kk: { off: 'Интернет жоқ: сақталған деректер көрсетіліп тұр. Уақытына қараңыз.', btn: 'Телефонға орнату', close: 'Жабу', ios: 'Орнату: Safari-де «Бөлісу» → «Басты экранға қосу»' },
    ru: { off: 'Нет интернета: показаны сохранённые данные. Смотрите на время.', btn: 'Установить на телефон', close: 'Закрыть', ios: 'Установить: в Safari «Поделиться» → «На экран „Домой“»' },
    en: { off: 'No internet: showing saved data. Check the time.', btn: 'Install on phone', close: 'Close', ios: 'Install: in Safari tap Share → Add to Home Screen' },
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
    const css = 'background:none;border:0;color:#fff;font-family:inherit;font-size:15px;font-weight:700;min-height:44px;cursor:pointer;';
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

  // айфон/айпад орнату терезесін ұсынбайды — қысқа нұсқау көрсетеміз (орнатылып қойса, шықпайды)
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (!ios || navigator.standalone || matchMedia('(display-mode: standalone)').matches) return;
  try { if (sessionStorage.getItem('noInstall')) return; } catch (e) {}
  box = document.createElement('div');
  box.id = 'installBox';
  box.style.cssText = 'position:fixed;left:12px;right:12px;max-width:420px;margin:0 auto;bottom:calc(12px + env(safe-area-inset-bottom));z-index:2000;display:flex;align-items:center;gap:4px;background:#0b4f7a;color:#fff;border:2px solid #fff;border-radius:16px;box-shadow:0 6px 24px rgba(0,30,70,.4)';
  const text = document.createElement('span'), x = document.createElement('button');
  text.textContent = '📲 ' + T.ios; text.style.cssText = 'flex:1;padding:8px 0 8px 14px;font-size:14px;font-weight:700;line-height:1.35;text-align:left';
  x.type = 'button'; x.textContent = '✕'; x.setAttribute('aria-label', T.close);
  x.style.cssText = 'background:none;border:0;color:#fff;font-size:16px;min-width:44px;min-height:44px;cursor:pointer';
  x.onclick = () => { hide(); try { sessionStorage.setItem('noInstall', '1'); } catch (e) {} };
  box.append(text, x);
  document.body.append(box);
})();

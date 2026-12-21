// Қоғамдық PM2,5 датчиктерінің қосымша қабаты (AirGradient, CC BY-SA 4.0).
// Әдепкіде өшірулі; деректер тек қосылғанда жүктеледі. Посттарға, дабылға, модельге қатысы жоқ.
(() => {
  const base = document.currentScript.src;
  const T = {
    kk: { short: 'PM2,5', toggle: 'Қоғамдық датчиктер (PM2,5)', social: 'Әлеуметтік датчиктер', note: 'Ресми пост емес, тексерілмеген. Қазіргі көрсеткіш.', by: 'Дерек берген', none: 'Жаңа дерек жоқ', fail: 'Дерек жүктелмеді', noname: 'Атаусыз датчик', unit: 'мкг/м³', at: 'Өлшенген уақыты', via: 'Дерек' },
    ru: { short: 'PM2,5', toggle: 'Общественные датчики (PM2,5)', social: 'Общественные датчики', note: 'Не официальный пост, не проверено. Текущие показания.', by: 'Данные предоставил', none: 'Свежих данных нет', fail: 'Данные не загрузились', noname: 'Датчик без названия', unit: 'мкг/м³', at: 'Время замера', via: 'Данные' },
    en: { short: 'PM2.5', toggle: 'Community sensors (PM2.5)', social: 'Community sensors', note: 'Not an official station, unverified. Current readings.', by: 'Data contributed by', none: 'No fresh data', fail: 'Data failed to load', noname: 'Unnamed sensor', unit: 'µg/m³', at: 'Measured at', via: 'Data' },
  };
  const t = T[document.documentElement.lang] || T.kk;
  const h = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const link = (url, text) => /^https?:\/\//.test(url) ? `<a href="${h(url)}" target="_blank" rel="noopener">${h(text)}</a>` : h(text);
  const ATTR = `Data provided by ${link('https://www.airgradient.com', 'AirGradient')} · ${link('https://creativecommons.org/licenses/by-sa/4.0/', 'Licensed under CC-BY-SA 4.0')}`;
  const LIMIT = 160; // ҚР ДСМ-70, PM2,5 бір реттік шегі
  const color = v => v < LIMIT / 2 ? '#16a34a' : v <= LIMIT ? '#eab308' : '#dc2626';
  const hhmm = d => d.toLocaleTimeString('kk-KZ', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Almaty' });

  // 2 сағаттан ескі көрсеткіш көрсетілмейді
  let cache = null;
  async function load() {
    if (!cache) {
      const r = await fetch(new URL('data/sensors.json?t=' + Date.now(), base));
      if (!r.ok) throw new Error(r.status);
      cache = (await r.json()).sensors.map(s => ({ ...s, name: s.name || t.noname }));
    }
    // GitHub cron үзіліспен жұмыс істейді (3–7 сағат), сондықтан 12 сағатқа дейінгі өлшем көрсетіледі (уақыты попапта)
    return cache.filter(s => Date.now() - Date.parse(s.time) < 12 * 3600e3);
  }
  const info = s => `<b>${h(s.name)}</b><br>PM2,5: <b>${h(s.pm25)}</b> ${t.unit}<br>${t.at}: ${hhmm(new Date(s.time))}<br>`
    + `${s.by ? `${t.by}: ${link(s.url, s.by)}<br>` : ''}<small>${t.note}<br>${ATTR}</small>`;

  const css = document.createElement('style');
  css.textContent = '.sensor-btn{background:#fff;color:#c2410c;border:2px solid #f97316;font-weight:700}.sensor-btn:hover{background:#fff7ed}'
    + '.sensor-btn.on,.sensor-btn.on:hover{background:#f97316;color:#fff}.sensor-note{flex-basis:100%;font-size:13px;color:#9a3412}.sensor-note[hidden]{display:none}'
    + '.sensor-mark{border:1px solid #fff;box-shadow:0 0 2px rgba(0,0,0,.6);opacity:.9}'
    + '#legend .sensor-toggle{cursor:pointer}#legend .sensor-toggle input{margin-right:6px;vertical-align:-2px}#legend .sensor-attr{flex-basis:100%;text-align:center;font-size:12px;opacity:.85}#legend .sensor-attr a{color:inherit}';
  document.head.appendChild(css);

  const pols = document.getElementById('pollutants');
  if (typeof L !== 'undefined' && typeof map !== 'undefined' && pols) {
    // қала картасы: қосқыш «Зат» батырмаларының қатарында тұрады, картада шаршы белгілер
    const layer = L.layerGroup();
    // #pollutants ішін бет қайта жазады, сондықтан батырма оның сыртында, бірақ бір қатарда
    const row = document.createElement('div');
    row.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px';
    pols.before(row); row.appendChild(pols); pols.style.display = 'contents';
    row.insertAdjacentHTML('beforeend', `<button type="button" class="sensor-btn" style="order:1" title="${t.social}" aria-pressed="false">${t.short}</button><div class="sensor-note" style="order:2" aria-live="polite" hidden></div>`);
    const btn = row.querySelector('.sensor-btn'), msg = row.querySelector('.sensor-note');
    const say = text => { msg.textContent = text; msg.hidden = !text; };
    let on = false;
    const set = v => { on = v; btn.classList.toggle('on', v); btn.setAttribute('aria-pressed', String(v)); };
    btn.onclick = async () => {
      set(!on);
      layer.clearLayers();
      if (!on) { say(''); layer.remove(); map.attributionControl.removeAttribution(ATTR); return; }
      say(`${t.social}. ${t.note}`);
      try {
        const list = await load();
        if (!on) return;
        layer.clearLayers();
        for (const s of list) L.marker([s.lat, s.lng], { icon: L.divIcon({ className: '', iconSize: [12, 12], html: `<div class="sensor-mark" style="width:12px;height:12px;background:${color(s.pm25)}"></div>` }), title: `${s.name}: PM2,5 ${s.pm25}`, zIndexOffset: -500 }).bindPopup(info(s)).addTo(layer);
        layer.addTo(map); map.attributionControl.addAttribution(ATTR);
        if (!list.length) say(`${t.social}. ${t.none}`);
      } catch { set(false); say(t.fail); }
    };
    return;
  }

  // ел картасы (SVG): датчиктер тек жақындатқанда сызылады
  const legend = document.getElementById('legend');
  if (!legend || typeof renderPoints !== 'function') return;
  legend.insertAdjacentHTML('beforeend', `<label class="sensor-toggle"><input type="checkbox">■ ${t.toggle}</label><span class="sensor-attr" hidden>${t.note} ${ATTR}</span>`);
  const cb = legend.querySelector('.sensor-toggle input'), attr = legend.querySelector('.sensor-attr'), full = attr.innerHTML;
  let list = [];
  window.drawSensors = detail => {
    if (!cb.checked || !detail) return;
    for (const s of list) {
      const [x, y] = toScreen(s.lng, s.lat);
      if (x < 0 || y < 0 || x > MW || y > MH) continue;
      const r = el('rect', { x: x - 4, y: y - 4, width: 8, height: 8, fill: color(s.pm25), stroke: '#fff', 'stroke-width': 1 });
      pts.insertBefore(r, pts.firstChild); // қалалар үстінде қалсын
      const show = e => showTip(`■ ${s.name} · PM2,5 ${s.pm25} ${t.unit} · ${hhmm(new Date(s.time))}${s.by ? ' · ' + s.by : ''}`, e);
      r.addEventListener('mousemove', show); r.addEventListener('click', show); r.addEventListener('mouseleave', hideTip);
    }
  };
  cb.onchange = async () => {
    attr.hidden = !cb.checked;
    attr.innerHTML = full;
    if (cb.checked) try { list = await load(); } catch { list = []; cb.checked = false; attr.textContent = t.fail; }
    hideTip(); applyView();
  };
})();

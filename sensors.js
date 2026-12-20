// Қоғамдық PM2,5 датчиктерінің қосымша қабаты (AirGradient, CC BY-SA 4.0).
// Әдепкіде өшірулі; деректер тек қосылғанда жүктеледі. Посттарға, дабылға, модельге қатысы жоқ.
(() => {
  const base = document.currentScript.src;
  const T = {
    kk: { short: 'PM2,5 датчиктері', toggle: 'Қоғамдық датчиктер (PM2,5)', note: 'Ресми пост емес, тексерілмеген. Қазіргі көрсеткіш.', by: 'Дерек берген', none: 'Жаңа дерек жоқ', fail: 'Дерек жүктелмеді', noname: 'Атаусыз датчик', unit: 'мкг/м³', at: 'Өлшенген уақыты', via: 'Дерек' },
    ru: { short: 'Датчики PM2,5', toggle: 'Общественные датчики (PM2,5)', note: 'Не официальный пост, не проверено. Текущие показания.', by: 'Данные предоставил', none: 'Свежих данных нет', fail: 'Данные не загрузились', noname: 'Датчик без названия', unit: 'мкг/м³', at: 'Время замера', via: 'Данные' },
    en: { short: 'PM2.5 sensors', toggle: 'Community sensors (PM2.5)', note: 'Not an official station, unverified. Current readings.', by: 'Data contributed by', none: 'No fresh data', fail: 'Data failed to load', noname: 'Unnamed sensor', unit: 'µg/m³', at: 'Measured at', via: 'Data' },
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
    return cache.filter(s => Date.now() - Date.parse(s.time) < 2 * 3600e3);
  }
  const info = s => `<b>${h(s.name)}</b><br>PM2,5: <b>${h(s.pm25)}</b> ${t.unit}<br>${t.at}: ${hhmm(new Date(s.time))}<br>`
    + `${s.by ? `${t.by}: ${link(s.url, s.by)}<br>` : ''}<small>${t.note}<br>${ATTR}</small>`;

  const css = document.createElement('style');
  css.textContent = '.sensor-ctl{background:#fff;color:#111;border-radius:6px;display:flex;flex-wrap:wrap;align-items:center;gap:6px;padding:5px 8px;font-size:13px;max-width:230px;box-shadow:0 1px 5px rgba(0,0,0,.4)}'
    + '@media(max-width:640px){.leaflet-bottom.leaflet-left .sensor-ctl{margin-bottom:42px}}'
    + '.sensor-ctl label{cursor:pointer;display:flex;gap:6px;align-items:center}.sensor-ctl small{flex-basis:100%;opacity:.75}.sensor-ctl small[hidden],.sensor-ctl button[hidden]{display:none}.sensor-ctl button{border:0;background:none;color:#1d4ed8;font-size:18px;line-height:1;padding:2px 4px;cursor:pointer}'
    + '.sensor-mark{border:1px solid #fff;box-shadow:0 0 2px rgba(0,0,0,.6);opacity:.9}'
    + '#legend .sensor-toggle{cursor:pointer}#legend .sensor-toggle input{margin-right:6px;vertical-align:-2px}#legend .sensor-attr{flex-basis:100%;text-align:center;font-size:12px;opacity:.85}#legend .sensor-attr a{color:inherit}';
  document.head.appendChild(css);

  if (typeof L !== 'undefined' && typeof map !== 'undefined') {
    // қала картасы (Leaflet): шаршы белгілер
    const layer = L.layerGroup();
    new (L.Control.extend({ options: { position: 'bottomleft' }, onAdd() {
      const box = L.DomUtil.create('div', 'sensor-ctl');
      // түсіндірме жиналып тұрады, ⓘ батырмасымен ашылады (картаны жаппауы үшін)
      box.innerHTML = `<label title="${t.toggle}"><input type="checkbox"> ${t.short}</label><button type="button" aria-label="${t.note}" aria-expanded="false" hidden>ⓘ</button><small hidden></small>`;
      L.DomEvent.disableClickPropagation(box); L.DomEvent.disableScrollPropagation(box);
      const cb = box.querySelector('input'), msg = box.querySelector('small'), more = box.querySelector('button');
      const say = text => { msg.textContent = text; msg.hidden = !text; more.setAttribute('aria-expanded', String(!!text)); };
      more.onclick = () => say(msg.hidden ? t.note : '');
      cb.onchange = async () => {
        layer.clearLayers();
        say(''); more.hidden = !cb.checked;
        if (!cb.checked) { layer.remove(); map.attributionControl.removeAttribution(ATTR); return; }
        try {
          const list = await load();
          if (!cb.checked) return;
          layer.clearLayers();
          for (const s of list) L.marker([s.lat, s.lng], { icon: L.divIcon({ className: '', iconSize: [12, 12], html: `<div class="sensor-mark" style="width:12px;height:12px;background:${color(s.pm25)}"></div>` }), title: `${s.name}: PM2,5 ${s.pm25}`, zIndexOffset: -500 }).bindPopup(info(s)).addTo(layer);
          layer.addTo(map); map.attributionControl.addAttribution(ATTR);
          if (!list.length) say(t.none);
        } catch { say(t.fail); cb.checked = false; more.hidden = true; }
      };
      return box;
    } }))().addTo(map);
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

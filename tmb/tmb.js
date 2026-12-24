const TMB_EN = document.documentElement.lang === 'en';
// Mapa etapów, mapki dni i profile wysokości. Dane: plik JSON z atrybutu data-json elementu #map.
// Duża mapa trasy: na całą szerokość ekranu, pełny ekran, obracanie (leaflet-rotate), kółko myszy po kliknięciu.
window.TMB_BIG = { scrollWheelZoom: false, boxZoom: false, zoomSnap: 0.25, zoomDelta: 0.5, wheelPxPerZoomLevel: 120, rotate: true, touchRotate: true, shiftKeyRotate: false, rotateControl: { closeOnZeroBearing: false, position: 'topleft' } };
window.tmbWide = function (el) {
  if (typeof el === 'string') el = document.getElementById(el);
  el.classList.add('big'); el.style.marginLeft = '0'; el.style.width = '';
  const left = el.getBoundingClientRect().left, vw = document.documentElement.clientWidth;
  el.style.marginLeft = -left + 'px'; el.style.width = vw + 'px'; return el;
};
window.tmbBigMap = function (map) {
  const el = map.getContainer(); el.classList.add('big');
  const fit = () => { if (!el.classList.contains('fs')) tmbWide(el); map.invalidateSize(); };
  fit(); addEventListener('resize', fit); 
  map.on('click', () => map.scrollWheelZoom.enable());
  el.addEventListener('mouseleave', () => el.classList.contains('fs') || map.scrollWheelZoom.disable());
  const Fs = L.Control.extend({ options: { position: 'topright' }, onAdd() {
    const b = L.DomUtil.create('button', 'tmb-fs'); b.type = 'button'; b.title = TMB_EN ? 'Full screen' : 'Pełny ekran'; b.setAttribute('aria-label', b.title); b.textContent = '⛶';
    L.DomEvent.disableClickPropagation(b);
    const set = on => { el.classList.toggle('fs', on); document.documentElement.classList.toggle('tmb-noscroll', on);
      b.textContent = on ? '✕' : '⛶'; b.title = on ? (TMB_EN ? 'Exit full screen' : 'Zamknij pełny ekran') : (TMB_EN ? 'Full screen' : 'Pełny ekran');
      on ? map.scrollWheelZoom.enable() : map.scrollWheelZoom.disable(); setTimeout(fit, 30); };
    b.onclick = () => set(!el.classList.contains('fs'));
    addEventListener('keydown', e => { if (e.key === 'Escape' && el.classList.contains('fs')) set(false); });
    return b; } });
  map.addControl(new Fs());
};
// Szerokie tabele (klasa tmb-widetbl): na całą szerokość ekranu, z marginesem.
(function () {
  const go = () => document.querySelectorAll('.tmb-widetbl').forEach(el => {
    el.style.marginLeft = ''; el.style.width = '';
    const vw = document.documentElement.clientWidth; if (vw < 900) return;
    const left = el.getBoundingClientRect().left, g = Math.max(24, left > 200 ? 48 : 24);
    el.style.marginLeft = (g - left) + 'px'; el.style.width = (vw - 2 * g) + 'px';
  });
  go(); addEventListener('resize', go);
})();
(async function () {
  const box = document.getElementById('map'); if (!box) return;
  const src = new URL(box.dataset.json, location.href);
  const tiles = m => L.tileLayer('https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png', { maxZoom: 17,
    attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>, SRTM, <a href="https://opentopomap.org">OpenTopoMap</a> (CC-BY-SA)' }).addTo(m);
  const map = L.map(tmbWide('map'), TMB_BIG); tiles(map); tmbBigMap(map);
  const data = await (await fetch(src)).json();
  const rows = [...document.querySelectorAll('.tmb-tbl.etapy tbody tr')];
  const lines = [];
  const pinCls = i => i ? (data.huts[i].tent ? ' tent' : '') : ' home';
  const info = i => { const c = rows[i].cells; return '<b>Dzień ' + (i + 1) + '</b><br>' + c[1].textContent + '<br>' + c[2].textContent + ' km, w górę / w dół ' + c[3].textContent + ', ok. ' + c[4].textContent + (i < 10 ? '<br>Nocleg: ' + c[5].textContent : '') + '<br><a href="#dzien-' + (i + 1) + '">Opis dnia</a>'; };
  function pick(i, zoom) {
    lines.forEach((l, k) => l.setStyle({ weight: k === i ? 7 : 4, opacity: i === null || k === i ? .95 : .45 }));
    rows.forEach((r, k) => r.classList.toggle('on', k === i));
    if (i === null) return;
    if (zoom) map.fitBounds(lines[i].getBounds(), { padding: [30, 30] });
    lines[i].openPopup();
  }
  data.stages.forEach((st, i) => {
    const l = L.polyline(st.line, { color: i % 2 ? '#1D4ED8' : '#FF6B2C', weight: 4, opacity: .95 }).addTo(map);
    l.bindPopup(info(i)); l.on('click', () => pick(i, false)); lines.push(l);
  });
  data.huts.forEach((h, i) => {
    if (h.same) return;
    const icon = L.divIcon({ className: '', html: '<div class="tmb-pin' + pinCls(i) + '">' + (i ? (h.label || i) : 'S') + '</div>', iconSize: [24, 24], iconAnchor: [12, 12] });
    L.marker(h.ll, { icon, title: h.name }).addTo(map).bindTooltip(i ? 'Nocleg ' + (h.label || i) + ': ' + h.name : 'Start i meta: Les Houches');
  });
  const all = L.featureGroup(lines); map.fitBounds(all.getBounds(), { padding: [20, 20] });
  const gpx = v => new URL(v.gpx, src).href;
  const vLayer = L.layerGroup(data.variants.map(v => L.polyline(v.line, { color: '#7C3AED', weight: 3.5, opacity: .9, dashArray: '6 6' })
    .bindPopup('<b>Wariant: ' + v.name + '</b> (dzień ' + v.day + ')<br>' + v.km.toLocaleString('pl-PL') + ' km, w górę ' + v.up + ' m, w dół ' + v.dn + ' m, najwyżej ' + v.max + ' m<br><a href="' + gpx(v) + '" download>Pobierz GPX</a>'))).addTo(map);
  const POI = { water: ['Woda pitna', '#0EA5E9'], shop: ['Sklep', '#16A34A'], atm: ['Bankomat', '#111827'] };
  const pl = {};
  for (const k in POI) pl[k] = L.layerGroup(data.poi.filter(x => x.t === k).map(x => L.circleMarker(x.ll, { radius: 5, color: '#fff', weight: 1.5, fillColor: POI[k][1], fillOpacity: 1 })
    .bindTooltip(POI[k][0] + (x.n ? ': ' + x.n : '') + ', dzień ' + x.day)));
  pl.shop.addTo(map); pl.atm.addTo(map);
  L.control.layers(null, { 'Warianty (fioletowe)': vLayer, 'Woda pitna (niebieskie)': pl.water, 'Sklepy (zielone)': pl.shop, 'Bankomaty (czarne)': pl.atm }, { collapsed: innerWidth < 600 }).addTo(map);
  rows.forEach((r, i) => r.addEventListener('click', () => { pick(i, true); box.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center' }); }));
  map.on('popupclose', () => pick(null));
  // Mapka każdego dnia, tworzona, gdy opis dnia wjeżdża w widok.
  const mk = (ll, t, cls) => L.marker(ll, { icon: L.divIcon({ className: '', html: '<div class="tmb-pin' + (cls || '') + '">' + t + '</div>', iconSize: [24, 24], iconAnchor: [12, 12] }) });
  const lab = i => data.huts[i].label || i;
  const mini = i => {
    const el = document.getElementById('mapa-' + (i + 1)); if (!el || el.dataset.done) return; el.dataset.done = 1;
    const m = L.map(tmbWide(el), TMB_BIG); tiles(m); tmbBigMap(m);
    const st = data.stages[i];
    const line = L.polyline(st.line, { color: i % 2 ? '#1D4ED8' : '#FF6B2C', weight: 5, opacity: .95 }).addTo(m);
    data.variants.filter(v => v.day === i + 1).forEach(v => L.polyline(v.line, { color: '#7C3AED', weight: 3.5, opacity: .9, dashArray: '6 6' })
      .bindTooltip('Wariant: ' + v.name).addTo(m));
    data.poi.filter(x => x.day === i + 1).forEach(x => L.circleMarker(x.ll, { radius: 4.5, color: '#fff', weight: 1.5, fillColor: POI[x.t][1], fillOpacity: 1 })
      .bindTooltip(POI[x.t][0] + (x.n ? ': ' + x.n : '')).addTo(m));
    const a = st.from || data.huts[i].ll, b = st.to || (i < 10 ? data.huts[i + 1].ll : data.huts[0].ll);
    mk(a, st.fromLabel || (i ? lab(i) : 'S'), st.fromLabel ? '' : pinCls(i)).bindTooltip(st.fromName || (i ? 'Start: ' + data.huts[i].name : 'Start: Les Houches')).addTo(m);
    mk(b, st.toLabel || (i < 10 ? lab(i + 1) : 'S'), st.toLabel ? '' : pinCls(i < 10 ? i + 1 : 0)).bindTooltip(st.toName || (i < 10 ? 'Nocleg: ' + data.huts[i + 1].name : 'Meta: Les Houches')).addTo(m);
    m.fitBounds(line.getBounds(), { padding: [18, 18] });
  };
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { mini(+e.target.id.split('-')[1] - 1); io.unobserve(e.target); } }), { rootMargin: '300px' });
    document.querySelectorAll('.tmb-mini').forEach(el => io.observe(el));
  } else data.stages.forEach((_, i) => mini(i));
  const W = 640, H = 120, P = 26, yMin = 900, yMax = 2700;
  data.stages.forEach((st, i) => {
    const day = document.getElementById('dzien-' + (i + 1)); if (!day) return;
    day.querySelector('.tmb-stat').textContent = st.km.toLocaleString('pl-PL') + ' km, w górę ' + st.up + ' m, w dół ' + st.dn + ' m, najwyżej ' + st.max + ' m, marsz ok. ' + rows[i].cells[4].textContent;
    const pr = st.prof, xMax = 23;
    const X = k => P + k / xMax * (W - P - 6), Y = e => 8 + (yMax - e) / (yMax - yMin) * (H - 28);
    const pts = pr.map(p => X(p[0]).toFixed(1) + ',' + Y(p[1]).toFixed(1)).join(' ');
    const col = i % 2 ? '#1D4ED8' : '#FF6B2C';
    let g = '';
    for (const e of [1000, 1500, 2000, 2500]) g += '<line x1="' + P + '" x2="' + (W - 6) + '" y1="' + Y(e) + '" y2="' + Y(e) + '" stroke="#D5DBDF" stroke-width=".6"/><text x="' + (P - 4) + '" y="' + (Y(e) + 3) + '" font-size="9" fill="#5A6570" text-anchor="end">' + e + '</text>';
    for (let k = 0; k <= 22; k += 2) g += '<text x="' + X(k) + '" y="' + (H - 6) + '" font-size="9" fill="#5A6570" text-anchor="middle">' + k + '</text>';
    day.querySelector('.tmb-prof').innerHTML = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Profil wysokości dnia ' + (i + 1) + '">' + g +
      '<polygon points="' + X(0) + ',' + Y(yMin) + ' ' + pts + ' ' + X(pr[pr.length - 1][0]) + ',' + Y(yMin) + '" fill="' + col + '" fill-opacity=".18"/>' +
      '<polyline points="' + pts + '" fill="none" stroke="' + col + '" stroke-width="1.6"/></svg>';
  });
})();

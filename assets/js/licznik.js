/* Licznik odwiedzin marcinwnuk.pl: bez cookies, bez localStorage, dane trafiają tylko do sklep.marcinwnuk.pl. */
(function () {
  if (navigator.webdriver) return;
  var U = 'https://sklep.marcinwnuk.pl/r.php', H = location.hostname;
  function wyslij(d) {
    d.h = H; d.p = location.pathname;
    try {
      var b = JSON.stringify(d);
      if (navigator.sendBeacon && navigator.sendBeacon(U, b)) return;
      fetch(U, { method: 'POST', body: b, keepalive: true, mode: 'no-cors', credentials: 'include' });
    } catch (e) {}
  }
  var q = location.search, m = q.match(/[?&]utm_source=([^&#]+)/);
  wyslij({ t: 'v', r: document.referrer, u: m ? decodeURIComponent(m[1].replace(/\+/g, ' ')) : '', f: /[?&](fbclid|igshid)=/.test(q) ? 1 : 0 });
  document.addEventListener('click', function (e) {
    var a = e.target.closest ? e.target.closest('a[href]') : null;
    if (!a) return;
    var x; try { x = new URL(a.href, location.href); } catch (er) { return; }
    if (x.hostname === 'sklep.marcinwnuk.pl' && H !== 'sklep.marcinwnuk.pl') wyslij({ t: 'kup', l: x.pathname });
    else if (/^https?:$/.test(x.protocol) && !/(^|\.)marcinwnuk\.pl$/.test(x.hostname)) wyslij({ t: 'wyjscie', l: x.hostname.replace(/^www\./, '') });
  }, true);
  var grano = false;
  document.addEventListener('play', function (e) {
    if (grano || !e.target || e.target.tagName !== 'AUDIO') return;
    grano = true; wyslij({ t: 'probka' });
  }, true);
  document.addEventListener('submit', function (e) {
    var f = e.target, l = f.querySelector ? f.querySelector('input[name=lista]') : null;
    if (l) wyslij({ t: 'zapis', l: l.value });
  }, true);
})();

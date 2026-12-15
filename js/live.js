/* Live data: Paris Market AI brief + anonymous visit counting.
   Paris Market AI: reads the same data.json the project page uses, so the
   homepage changes every time the daily job on the Mac publishes a new file. */
(function () {
  'use strict';

  /* ---- Visit counting (GoatCounter, cookie-free) ----
     1. Create a free account at goatcounter.com and pick a code, e.g. "g11sharma".
     2. Put that code below and deploy. Dashboard: https://<code>.goatcounter.com */
  var GOATCOUNTER_CODE = 'gaurav11sharma';
  var LIVE_HOSTS = ['g11-sharma.netlify.app', 'g11-sharma.g11-sharma.workers.dev'];
  if (GOATCOUNTER_CODE !== 'YOUR-CODE' && LIVE_HOSTS.indexOf(location.hostname) > -1) {
    var gc = document.createElement('script');
    gc.async = true;
    gc.src = 'https://gc.zgo.at/count.js';
    gc.setAttribute('data-goatcounter', 'https://' + GOATCOUNTER_CODE + '.goatcounter.com/count');
    document.body.appendChild(gc);
  }

  /* ---- Paris Market AI: latest brief ---- */
  var box = document.getElementById('pmaToday');
  if (!box) return;
  var DATA = 'projects/paris-market-ai/data.json';
  var data = null;
  var $ = function (id) { return document.getElementById(id); };
  var lang = function () { return document.documentElement.lang === 'fr' ? 'fr' : 'en'; };
  var tr = function (k) { var l = lang(); return (translations[l] && translations[l][k]) || translations.en[k]; };

  function pct(x) {
    var v = (x * 100).toFixed(2);
    return (x >= 0 ? '+' : '') + (lang() === 'fr' ? v.replace('.', ',') : v) + ' %';
  }
  function fmtDate(iso) {
    var p = iso.split('-');
    var d = new Date(+p[0], +p[1] - 1, +p[2]);
    return d.toLocaleDateString(lang() === 'fr' ? 'fr-FR' : 'en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
  }
  function firstSentences(text, n) {
    var parts = String(text || '').split(/(?<=[.!?])\s+/);
    return parts.slice(0, n).join(' ');
  }

  function render() {
    if (!data) return;
    var m = data.market || {};
    $('pmaDate').textContent = fmtDate(data.date);
    $('pmaCac').textContent = Math.round(m.cac).toLocaleString(lang() === 'fr' ? 'fr-FR' : 'en-GB');
    var chg = $('pmaChg');
    chg.textContent = pct(m.cac_day);
    chg.className = m.cac_day >= 0 ? 'up' : 'down';
    var qa = (data.qa && data.qa[0]) || {};
    $('pmaText').textContent = firstSentences(lang() === 'fr' ? qa.a_fr : qa.a_en, 2);
    var names = {};
    (data.stocks || []).forEach(function (s) { names[s.t] = s.n; });
    var top = ((data.lists && data.lists.short_buy) || []).slice(0, 3).map(function (t) {
      return (names[t] || t).replace(/ (Société Anonyme|SA|S\.A\.)$/i, '') ;
    });
    $('pmaTop').textContent = top.join(' · ');
    // Stale if older than 4 days (covers weekends and a bank holiday)
    var p = data.date.split('-');
    var age = (Date.now() - new Date(+p[0], +p[1] - 1, +p[2]).getTime()) / 864e5;
    var st = $('pmaStale');
    st.hidden = age <= 4;
    st.textContent = tr('pma_stale');
    box.hidden = false;
  }

  fetch(DATA, { cache: 'no-cache' })
    .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(function (d) { if (d && d.date && d.market) { data = d; render(); } })
    .catch(function () { /* no data: the strip stays hidden */ });

  // Re-render when the language changes
  new MutationObserver(render).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
})();

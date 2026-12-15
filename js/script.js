(function () {
  'use strict';

  var SUPPORTED = ['en', 'fr'];
  var KEY = 'preferredLang';
  var root = document.documentElement;
  var current = 'en';

  function stored() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function save(l) { try { localStorage.setItem(KEY, l); } catch (e) {} }
  function detect() {
    var q = new URLSearchParams(location.search).get('lang');
    if (SUPPORTED.indexOf(q) > -1) return q;
    var s = stored();
    if (SUPPORTED.indexOf(s) > -1) return s;
    return 'fr'; // French by default; EN only when chosen or asked for with ?lang=en
  }
  function t(k) { return (translations[current] && translations[current][k]) || translations.en[k] || ''; }

  function setLanguage(lang, persist) {
    if (!translations[lang]) return;
    current = lang;
    var dict = translations[lang];
    document.querySelectorAll('[data-i18n]').forEach(function (el) {
      var v = dict[el.dataset.i18n]; if (v) el.textContent = v;
    });
    document.querySelectorAll('[data-i18n-alt]').forEach(function (el) {
      var v = dict[el.dataset.i18nAlt]; if (v) el.alt = v;
    });
    document.querySelectorAll('[data-i18n-aria]').forEach(function (el) {
      var v = dict[el.dataset.i18nAria]; if (v) el.setAttribute('aria-label', v);
    });
    document.title = dict.meta_title;
    var d = document.querySelector('meta[name="description"]');
    if (d) d.setAttribute('content', dict.meta_description);
    root.lang = lang;
    document.querySelectorAll('.lang-btn').forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.dataset.lang === lang));
    });
    document.querySelectorAll('[data-lang-link]').forEach(function (a) {
      a.setAttribute('href', a.dataset.langLink + '?lang=' + lang);
    });
    if (persist) save(lang);
  }
  setLanguage(detect(), false);

  /* Mobile nav */
  var toggle = document.getElementById('navToggle');
  var menu = document.getElementById('navMenu');
  function closeMenu(returnFocus) {
    if (!menu.classList.contains('open')) return;
    menu.classList.remove('open');
    toggle.setAttribute('aria-expanded', 'false');
    if (returnFocus) toggle.focus();
  }
  toggle.addEventListener('click', function () {
    var open = menu.classList.toggle('open');
    toggle.setAttribute('aria-expanded', String(open));
  });
  menu.querySelectorAll('.nav-link').forEach(function (a) { a.addEventListener('click', function () { closeMenu(false); }); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeMenu(true); });
  document.addEventListener('click', function (e) {
    if (!menu.contains(e.target) && !toggle.contains(e.target)) closeMenu(false);
  });

  document.querySelectorAll('.lang-btn').forEach(function (b) {
    b.addEventListener('click', function () {
      setLanguage(b.dataset.lang, true);
      var url = new URL(location.href);
      url.searchParams.set('lang', b.dataset.lang);
      history.replaceState(null, '', url);
      closeMenu(false);
    });
  });

  /* Project filters, shareable as ?f=ai */
  var filters = document.querySelectorAll('.filter');
  var items = document.querySelectorAll('#work [data-cat]');
  function applyFilter(f, updateUrl) {
    filters.forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.filter === f)); });
    items.forEach(function (el) {
      var cats = el.dataset.cat.split(' ');
      el.hidden = !(f === 'all' || cats.indexOf(f) > -1);
    });
    if (updateUrl) {
      var url = new URL(location.href);
      if (f === 'all') url.searchParams.delete('f'); else url.searchParams.set('f', f);
      history.replaceState(null, '', url);
    }
  }
  filters.forEach(function (b) { b.addEventListener('click', function () { applyFilter(b.dataset.filter, true); }); });
  var f0 = new URLSearchParams(location.search).get('f');
  if (['ai', 'epm', 'pm'].indexOf(f0) > -1) applyFilter(f0, false);

  /* Active nav link */
  if ('IntersectionObserver' in window) {
    var links = {};
    document.querySelectorAll('.nav-link').forEach(function (a) { links[a.getAttribute('href').slice(1)] = a; });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        Object.keys(links).forEach(function (k) { links[k].classList.remove('active'); });
        if (links[en.target.id]) links[en.target.id].classList.add('active');
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    document.querySelectorAll('main section[id]').forEach(function (s) { io.observe(s); });
  }

  /* Contact form: Web3Forms (free). Get an access key at web3forms.com with your
     e-mail address and paste it here. Only a reply with success:true counts as sent. */
  var WEB3FORMS_KEY = '74247132-d518-426b-8559-c93590e1cd39';
  var form = document.getElementById('contactForm');
  var status = document.getElementById('formStatus');
  function show(msg, type) { status.textContent = msg; status.className = 'form-status' + (type ? ' is-' + type : ''); }
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var first = null;
    form.querySelectorAll('[required]').forEach(function (el) {
      var bad = !el.checkValidity();
      el.setAttribute('aria-invalid', String(bad));
      if (bad && !first) first = el;
    });
    if (first) { first.reportValidity(); first.focus(); return; }
    var btn = form.querySelector('button[type="submit"]');
    btn.disabled = true;
    show(t('form_sending'));
    var payload = Object.fromEntries(new FormData(form));
    payload.access_key = WEB3FORMS_KEY;
    fetch('https://api.web3forms.com/submit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(payload)
    }).then(function (res) { return res.json(); }).then(function (r) {
      if (!r || r.success !== true) throw new Error('not sent');
      show(t('form_success'), 'success'); form.reset(); form.querySelectorAll('[aria-invalid]').forEach(function (el) { el.removeAttribute('aria-invalid'); });
    }).catch(function () {
      show(t('form_error'), 'error');
    }).finally(function () { btn.disabled = false; });
  });

  /* Demo videos: no autoplay for people who prefer reduced motion */
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) {
    document.querySelectorAll('video[autoplay]').forEach(function (v) { v.removeAttribute('autoplay'); v.pause(); v.controls = true; });
  }

  document.getElementById('year').textContent = new Date().getFullYear();
})();

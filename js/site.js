/* Shared: theme (dark/light), language (EN / BN-BD with Bangla numerals), wood choice + density, nav. */
(function () {
  'use strict';
  const LS = {
    get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : v; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* storage may be blocked */ } }
  };
  const root = document.documentElement;

  /* ---------- language ---------- */
  const lang = LS.get('sb-lang', 'en') === 'bn' ? 'bn' : 'en';
  root.lang = lang === 'bn' ? 'bn-BD' : 'en';
  if (lang === 'bn') {
    const l = document.createElement('link'); l.rel = 'stylesheet';
    l.href = 'https://fonts.googleapis.com/css2?family=Noto+Sans+Bengali:wght@400;600;700&display=swap';
    document.head.appendChild(l);
  }
  const dict = {};
  Object.keys(window.I18N_PAIRS || {}).forEach(k => { dict[k] = window.I18N_PAIRS[k][lang === 'bn' ? 1 : 0]; });
  const BN = '০১২৩৪৫৬৭৮৯';
  const n = s => lang === 'bn' ? String(s).replace(/[0-9]/g, d => BN[d]) : String(s);
  function t(k, vars) {
    let s = dict[k]; if (s === undefined) s = k;
    if (vars) s = s.replace(/\{(\w+)\}/g, (m, name) => (vars[name] !== undefined ? vars[name] : m));
    return s;
  }
  function loc(el) { // Bangla numerals in every text node under el
    if (lang !== 'bn') return;
    const w = document.createTreeWalker(el || document.body, NodeFilter.SHOW_TEXT, {
      acceptNode: nd => /[0-9]/.test(nd.nodeValue) && !/^(SCRIPT|STYLE|TEXTAREA|OPTION)$/.test(nd.parentNode.nodeName) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT
    });
    const list = []; while (w.nextNode()) list.push(w.currentNode);
    list.forEach(nd => { nd.nodeValue = n(nd.nodeValue); });
  }
  function applyI18n(el) {
    (el || document).querySelectorAll('[data-i18n]').forEach(e => { e.innerHTML = t(e.dataset.i18n); });
    loc(el || document.body);
  }
  const r = (v, d) => String(+(+v).toFixed(d === undefined ? 1 : d));

  /* ---------- theme ---------- */
  let theme = LS.get('sb-theme', (window.matchMedia && matchMedia('(prefers-color-scheme: light)').matches) ? 'light' : 'dark');
  root.dataset.theme = theme;
  function toggleTheme() {
    theme = theme === 'dark' ? 'light' : 'dark'; LS.set('sb-theme', theme); root.dataset.theme = theme;
    window.dispatchEvent(new CustomEvent('sb-theme', { detail: theme }));
    const b = document.getElementById('themeBtn'); if (b) { b.textContent = theme === 'dark' ? '☀' : '☾'; b.title = t(theme === 'dark' ? 'theme.toLight' : 'theme.toDark'); }
  }
  function setLang() { LS.set('sb-lang', lang === 'bn' ? 'en' : 'bn'); location.reload(); }

  /* ---------- wood ---------- */
  const WOODS = [
    { id: 'ply', d: 600 }, { id: 'birch', d: 680 }, { id: 'pine', d: 500 }, { id: 'mdf', d: 750 },
    { id: 'teak', d: 650 }, { id: 'sal', d: 880 }, { id: 'mahogany', d: 540 }, { id: 'walnut', d: 640 }
  ];
  const wood = { id: LS.get('sb-wood', 'ply'), custom: LS.get('sb-custom', '0') === '1', density: +LS.get('sb-density', 600) };
  if (!WOODS.some(w => w.id === wood.id)) wood.id = 'ply';
  if (!(wood.density >= 100 && wood.density <= 3000)) wood.density = 600;
  const listeners = [];
  function emit() {
    LS.set('sb-wood', wood.id); LS.set('sb-custom', wood.custom ? '1' : '0'); LS.set('sb-density', String(wood.density));
    listeners.forEach(f => f(wood));
  }
  function setWood(id) { const w = WOODS.find(x => x.id === id); if (!w) return; wood.id = id; wood.custom = false; wood.density = w.d; emit(); }
  function setDensity(d) { d = Math.max(100, Math.min(3000, Math.round(+d || 0))); if (!d) return; wood.custom = true; wood.density = d; emit(); }
  function woodControls(box) {
    box.classList.add('wc');
    box.innerHTML = '<label>' + t('wood.material') + '<select class="sel">' + WOODS.map(w => '<option value="' + w.id + '">' + t('wood.' + w.id) + ' · ' + n(w.d) + '</option>').join('') + '<option value="custom">' + t('wood.custom') + '</option></select></label>' +
      '<label>' + t('wood.density') + ' <b class="dv"></b><input class="rng" type="range" min="300" max="1200" step="10"></label>' +
      '<label class="numl"><input class="num" type="number" min="100" max="3000" step="10"> <span>' + t('u.dens') + '</span></label>' +
      '<p class="wnote">' + t('wood.note') + '</p>';
    const sel = box.querySelector('.sel'), rng = box.querySelector('.rng'), num = box.querySelector('.num'), dv = box.querySelector('.dv');
    function sync() { sel.value = wood.custom ? 'custom' : wood.id; rng.value = wood.density; if (document.activeElement !== num) num.value = wood.density; dv.textContent = n(wood.density) + ' ' + t('u.dens'); }
    sel.onchange = () => { if (sel.value === 'custom') setDensity(wood.density); else setWood(sel.value); };
    rng.oninput = () => setDensity(rng.value); num.oninput = () => { if (+num.value >= 100) setDensity(num.value); };
    listeners.push(sync); sync();
  }
  function woodSelect(sel) { // compact species picker for the viewer toolbar
    sel.innerHTML = WOODS.map(w => '<option value="' + w.id + '">' + t('wood.' + w.id) + '</option>').join('');
    sel.onchange = () => setWood(sel.value);
    const sync = () => { sel.value = wood.id; }; listeners.push(sync); sync();
  }

  /* ---------- nav ---------- */
  function mountNav(el, active, extras) {
    const links = [['index.html', 'nav.home'], ['shulker-box.html', 'nav.box'], ['shulker-box-xl.html', 'nav.xl'], ['cutlist.html', 'nav.cut']];
    el.className = 'nav';
    el.innerHTML = '<a class="brand" href="index.html">' + t('brand') + '</a>' +
      links.map(l => '<a href="' + l[0] + '"' + (l[0] === active ? ' class="on"' : '') + '>' + t(l[1]) + '</a>').join('') +
      (extras || []).map(l => '<a class="x" href="' + l[0] + '">' + t(l[1]) + '</a>').join('') +
      '<span class="sp"></span><button id="langBtn" class="nb" type="button">' + t('lang.other') + '</button>' +
      '<button id="themeBtn" class="nb" type="button" title="' + t(theme === 'dark' ? 'theme.toLight' : 'theme.toDark') + '">' + (theme === 'dark' ? '☀' : '☾') + '</button>';
    el.querySelector('#langBtn').onclick = setLang; el.querySelector('#themeBtn').onclick = toggleTheme;
  }

  const tagHTML = k => '<span class="tag ' + k + '">' + t('tag.' + k) + '</span>';
  const totals = S => window.Shulker.totals(S, wood.density);
  window.SITE = { lang, theme: () => theme, t, n, r, loc, applyI18n, wood, WOODS, setWood, setDensity, woodControls, woodSelect, onWood: f => listeners.push(f), mountNav, tag: tagHTML, totals, toggleTheme };
})();

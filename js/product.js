/* Product page: interactive 3D, click-to-inspect, EN/BN, wood + live weight.
   Needs THREE, OrbitControls, Shulker, SITE, window.PRODUCT */
(function () {
  'use strict';
  const P = window.PRODUCT, S = P.S, SH = window.Shulker, X = window.SITE, C = SH.CASTER, T = THREE;
  const t = X.t, n = X.n, r = X.r, tag = X.tag, lang = X.lang;
  const $ = (s, rt) => (rt || document).querySelector(s);
  const INFO = SH.info(S), KEYS = Object.keys(INFO), clampQty = S > 20 ? 8 : 4;
  const IN = ' ' + t('u.in'), MMU = ' ' + t('u.mm'), KG = ' ' + t('u.kg');
  const mm = v => r(v * 25.4, 1);
  const pv = { S, S1: r(S - 1, 1), S14: r(S - 1.4, 1), S15: r(S - 1.5, 1), lid: r(S - 5.5, 1), lidH: S - 5 };
  const woodName = () => X.wood.custom ? t('wood.custom') : t('wood.' + X.wood.id);
  const kgOf = (vol) => vol * 0.000016387 * X.wood.density;

  /* part names inside the model are English; show Bangla when needed */
  const NM = { 'Tray bottom board': 'ট্রের তলার বোর্ড', 'Tray panel': 'ট্রের প্যানেল', 'Lip panel': 'লিপ প্যানেল', 'Inside platform': 'ভেতরের প্ল্যাটফর্ম', 'Lid panel': 'ঢাকনার প্যানেল', 'Lid top board': 'ঢাকনার ওপরের বোর্ড', 'Clamp': 'ক্ল্যাম্প', 'Caster': 'চাকা', 'Weld-nut': 'ওয়েল্ড-নাট', 'front-left': 'সামনে-বাম', 'front-right': 'সামনে-ডান', 'back-left': 'পেছনে-বাম', 'back-right': 'পেছনে-ডান', 'left': 'বাম', 'right': 'ডান', 'front': 'সামনে', 'back': 'পেছনে', '(with brake)': '(ব্রেকসহ)' };
  const NMRE = new RegExp(Object.keys(NM).sort((a, b) => b.length - a.length).map(s => s.replace(/[()]/g, '\\$&')).join('|'), 'g');
  const instName = nm => lang === 'bn' ? n(nm.replace(NMRE, m => NM[m])) : nm;

  /* ---------- page ---------- */
  document.body.className = 'page';
  document.body.innerHTML = `
  <nav id="nav"></nav>
  <section class="hero-p">
    <div class="stage" id="stage">
      <div class="title"><h1>${t('nav.' + P.id)}</h1><p>${t('pr.sub', { S, H: r(S + SH.WH, 2) })}</p></div>
      <div class="hint">${t('pr.hint')}</div>
      <div class="tip" id="tip"></div>
      <div class="toolbar">
        <div class="seg" id="modes"><button data-m="closed" class="on">${t('mode.closed')}</button><button data-m="open">${t('mode.open')}</button><button data-m="exploded">${t('mode.exploded')}</button></div>
        <div class="seg" id="fin"><button data-f="wood" class="on">${t('fin.wood')}</button><button data-f="shulker">${t('fin.shulker')}</button></div>
        <div class="seg"><select class="sel" id="tbWood" aria-label="${t('wood.material')}"></select></div>
        <div class="seg"><button id="bWheels" class="on">${t('tb.casters')}</button><button id="bTex" class="on">${t('tb.tex')}</button></div>
        <div class="seg"><button id="zOut" aria-label="−">−</button><button id="zIn" aria-label="+">+</button><button id="bReset">${t('tb.reset')}</button></div>
      </div>
    </div>
    <aside class="insp" id="insp"></aside>
  </section>

  <section class="section"><div class="eyebrow">${t('at.eye')}</div><h2>${t('at.h', { name: t('nav.' + P.id) })}</h2>
    <p class="lead">${t('blurb.' + P.id)}</p>
    <div class="grid4" id="tiles"></div>
    <div class="legend">${t('legend', { guide: tag('guide'), listing: tag('listing'), est: tag('est'), proposed: tag('proposed') })}</div>
  </section>

  <section class="section" id="weight"><div class="eyebrow">${t('wt.eye')}</div><h2 id="wth"></h2>
    <p class="lead" id="wlead"></p>
    <div id="woodctl"></div>
    <table><thead><tr><th>${t('wt.item')}</th><th>${t('wt.qty')}</th><th>${t('wt.each')}</th><th>${t('wt.sub')}</th></tr></thead><tbody id="wt"></tbody></table>
  </section>

  <section class="section" id="cutlist"><div class="eyebrow">${t('ct.eye')}</div><h2>${t('ct.h')}</h2>
    <p class="lead">${t('ct.lead', { S })}</p>
    <table><thead><tr><th>${t('th.part')}</th><th>${t('th.piece')}</th><th>${t('th.size')}</th><th>${t('th.thick')}</th><th>${t('th.qty')}</th><th>${t('th.kg')}</th></tr></thead><tbody id="cut"></tbody></table>
  </section>

  <section class="section" id="mount"><div class="eyebrow">${t('mt.eye')}</div><h2>${t('mt.h')}</h2>
    <p class="lead">${t('mt.lead')}</p>
    <div class="steps">
      ${[1, 2, 3, 4].map(i => `<div class="tile"><span class="stepn">${i}</span><h3>${t('st' + i + '.h')}</h3><p>${t('st' + i + '.p')}</p></div>`).join('')}
    </div>
    <div class="tile" style="margin-top:16px"><div id="xsec"></div><p style="color:var(--mute);font-size:13.5px;margin-top:10px">${t('mt.note')}</p></div>
    <div class="legend">${t('mt.tools')}</div>
  </section>

  <section class="section" id="wheels"><div class="eyebrow">${t('wh.eye')}</div><h2>${t('wh.h')}</h2>
    <p class="lead">${t('wh.lead', { name: t('nav.' + P.id) })}</p>
    <div class="verdict" id="verdict"></div>
    <div class="check" id="checks"></div>
    <div class="pn"><a class="btn" href="https://techtools.com.bd/product/2-inch-pu-swivel-caster-wheels/" target="_blank" rel="noopener">${t('wh.b1')}</a>
      <a class="btn ghost" href="${P.other.href}">${t('wh.b2', { name: t('nav.' + P.other.id) })}</a></div>
  </section>
  <div class="foot" style="padding:30px;text-align:center;color:var(--mute);font-size:12.5px">${t('foot.src')}</div>`;
  X.mountNav($('#nav'), P.href, [['#weight', 'nav.weight'], ['#cutlist', 'nav.cut'], ['#mount', 'nav.mount'], ['#wheels', 'nav.wheels']]);
  X.woodControls($('#woodctl')); X.woodSelect($('#tbWood'));

  /* ---------- data rows ---------- */
  const R = (a, b, k) => ({ a, b, k });
  const clampRows = () => [
    R(t('cl.type'), t('cl.typev'), 'proposed'),
    R(t('cl.qty'), t('cl.qtyv', { n: clampQty, p: clampQty / 4 }), 'proposed'),
    R(t('cl.lid'), t('cl.lidv'), 'proposed'), R(t('cl.lever'), t('cl.leverv'), 'proposed'), R(t('cl.hook'), t('cl.hookv'), 'proposed'), R(t('cl.tray'), t('cl.trayv'), 'proposed'),
    R(t('cl.pos'), t('cl.posv', { two: S > 20 ? t('cl.two') : '' }), 'proposed'), R(t('cl.mat'), t('cl.matv'), 'proposed'), R(t('cl.screw'), t('cl.screwv'), 'proposed')
  ];
  const casterRows = () => [
    R(t('ca.dia'), '2' + IN + ' (50.8' + MMU + ')', 'listing'), R(t('ca.load'), t('ca.loadv'), 'listing'), R(t('ca.wheel'), t('ca.wheelv'), 'listing'),
    R(t('ca.frame'), t('ca.framev'), 'listing'), R(t('ca.bear'), t('ca.bearv'), 'listing'), R(t('ca.brake'), t('ca.brakev'), 'listing'),
    R(t('ca.pack'), t('ca.packv'), 'listing'), R(t('ca.screws'), t('ca.screwsv'), 'listing'),
    R(t('ca.width'), C.width + IN + ' (' + mm(C.width) + MMU + ')', 'est'), R(t('ca.height'), C.height + IN + ' (' + mm(C.height) + MMU + ')', 'est'),
    R(t('ca.plate'), t('ca.platev'), 'est'), R(t('ca.bolts'), t('ca.boltsv'), 'est'),
    R(t('ca.fast'), t('ca.fastv'), 'proposed'), R(t('ca.qty'), t('ca.qtyv'), 'proposed'), R(t('ca.pos'), t('ca.posv', { inset: C.inset }), 'proposed')
  ];
  const nutRows = () => [
    R(t('nu.nut'), t('nu.nutv'), 'est'), R(t('nu.blades'), t('nu.bladesv'), 'proposed'), R(t('nu.colour'), t('nu.colourv'), 'proposed'), R(t('nu.qty'), t('nu.qtyv'), 'proposed'),
    R(t('nu.hole'), t('nu.holev'), 'proposed'), R(t('nu.fit'), t('nu.fitv'), 'proposed'), R(t('nu.loc'), t('nu.locv'), 'proposed'), R(t('nu.why'), t('nu.whyv'), 'proposed'),
    R(t('nu.bolt'), t('nu.boltv'), 'est'), R(t('nu.holes'), t('nu.holesv'), 'est')
  ];

  /* ---------- inspector ---------- */
  const insp = $('#insp');
  let selKey = null, selInst = null, nutFocus = null;
  const rowsHTML = rs => '<div class="rows">' + rs.map(q => '<div class="row"><span>' + q.a + '</span><span>' + q.b + ' ' + tag(q.k) + '</span></div>').join('') + '</div>';
  function chipsHTML(sel) {
    const keys = KEYS.concat(['clamp', 'caster', 'nut']), lab = { clamp: t('chip.clamp'), caster: t('chip.caster'), nut: t('chip.nut') };
    return '<div class="chiplabel">' + t('insp.select') + '</div><div class="chips">' + keys.map(k => '<button class="chip' + (k === sel ? ' on' : '') + '" data-k="' + k + '">' + (lab[k] || k) + '</button>').join('') + '</div>';
  }
  function renderInsp() {
    const key = selKey, inst = selInst, T0 = X.totals(S); let h = '';
    if (!key) {
      h = '<div class="eyebrow">' + t('insp.eye') + '</div><h2>' + t('insp.h') + '</h2><p class="sub">' + t('insp.sub') + '</p>' + rowsHTML([
        R(t('row.outer'), t('row.outerv', { S, mm: mm(S) }), 'guide'), R(t('row.lidtray'), t('row.lidtrayv', { lidH: pv.lidH }), 'guide'),
        R(t('row.pieces'), t('row.piecesv'), 'guide'), R(t('row.whole'), t('row.wholev', { kg: r(T0.kg, 1) }), 'est'),
        R(t('row.clamps'), clampQty, 'proposed'), R(t('row.casters'), t('row.castersv'), 'listing')]) + chipsHTML(null);
    } else if (key === 'clamp') {
      h = '<div class="eyebrow">' + t('cl.eye') + '</div><h2><span class="badge">⚿</span>' + t('cl.title') + '</h2><p class="sub">' + (inst ? instName(inst.name) : t('cl.all')) + '</p>' + rowsHTML(clampRows()) +
        '<ul><li>' + t('cl.n1') + '</li><li>' + t('cl.n2') + '</li></ul>' + chipsHTML(key);
    } else if (key === 'nut') {
      h = '<div class="eyebrow">' + t('nu.eye') + '</div><h2><span class="badge">⬡</span>' + t('nu.title') + '</h2><p class="sub">' + (inst ? instName(inst.name) : t('nu.all')) + '</p>' + rowsHTML(nutRows()) +
        '<ul><li>' + t('nu.n1') + '</li><li>' + t('nu.n2') + '</li></ul>' + chipsHTML(key);
    } else if (key === 'caster') {
      h = '<div class="eyebrow">' + t('ca.eye') + '</div><h2><span class="badge">◎</span>' + t('ca.title') + '</h2><p class="sub">' + (inst ? instName(inst.name) : t('ca.all')) + '</p>' + rowsHTML(casterRows()) +
        '<ul><li>' + t('ca.n1') + '</li></ul>' + chipsHTML(key);
    } else {
      const p = INFO[key], d = p.dims, notes = ['n1', 'n2'].map(k => (key + '.' + k)).filter(k => t('p.' + k) !== 'p.' + k);
      const matv = (key === 'F' || key === 'G') ? t('mat.lip') : t('mat.board', { wood: woodName(), t: d[2], mm: mm(d[2]) });
      h = '<div class="eyebrow">' + t('part.eye', { L: p.letter }) + '</div><h2><span class="badge">' + p.letter + '</span>' + t('p.' + key + '.title') + '</h2><p class="sub">' + (inst ? t('insp.selected', { name: instName(inst.name) }) : t('p.' + key + '.where')) + '</p>' +
        rowsHTML([R(t('row.size'), d[0] + ' × ' + d[1] + IN + ' (' + Math.round(d[0] * 25.4) + ' × ' + Math.round(d[1] * 25.4) + MMU + ')', 'guide'),
          R(t('row.thick'), d[2] + IN + ' (' + mm(d[2]) + MMU + ')', 'guide'), R(t('row.qty'), p.qty, 'guide'), R(t('row.material'), matv, 'guide'),
          R(t('row.where'), t('p.' + key + '.where'), 'guide'), R(t('row.kg'), t('row.kgv', { kg: r(kgOf(p.vol), 2), d: X.wood.density }), 'est')]) +
        '<p class="sub" style="margin-top:14px">' + t('p.' + key + '.role', pv) + '</p><ul>' + notes.map(k => '<li>' + t('p.' + k, pv) + '</li>').join('') + '</ul>' + chipsHTML(key);
    }
    insp.innerHTML = h; X.loc(insp);
    insp.querySelectorAll('.chip').forEach(b => b.onclick = () => select(b.dataset.k, null, true));
  }

  /* ---------- live sections (re-rendered when the wood changes) ---------- */
  function renderDyn() {
    const T0 = X.totals(S);
    $('#tiles').innerHTML =
      '<div class="tile"><b>' + S + IN + '</b><span>' + t('tile.outer', { mm: mm(S) }) + '</span></div>' +
      '<div class="tile"><b>' + r(T0.totalH, 2) + IN + '</b><span>' + t('tile.height') + ' ' + tag('est') + '</span></div>' +
      '<div class="tile"><b>' + r(T0.litres, 0) + ' ' + t('u.l') + '</b><span>' + t('tile.inside', { a: T0.iw, b: T0.ih }) + '</span></div>' +
      '<div class="tile"><b>≈ ' + r(T0.kg, 1) + KG + '</b><span>' + t('tile.weight') + ' ' + tag('est') + '</span></div>';
    $('#wth').textContent = t('wt.h', { kg: r(T0.kg, 1) });
    $('#wlead').textContent = t('wt.lead', { n: clampQty });
    const rows = KEYS.map(k => { const q = INFO[k]; return [q.letter + ' · ' + t('p.' + k + '.title'), q.qty, kgOf(q.vol), kgOf(q.vol) * q.qty]; });
    rows.push([t('wt.cl'), clampQty, SH.HW.clamp, T0.clampsKg], [t('wt.ca'), 4, SH.HW.caster, T0.castersKg], [t('wt.fa'), '—', '—', T0.screwsKg]);
    $('#wt').innerHTML = rows.map(q => '<tr><td>' + q[0] + '</td><td>' + q[1] + '</td><td>' + (typeof q[2] === 'number' ? r(q[2], 2) + KG : q[2]) + '</td><td>' + r(q[3], 2) + KG + '</td></tr>').join('') +
      '<tr><td colspan="3"><b>' + t('wt.total') + '</b> ' + tag('est') + '</td><td><b>' + r(T0.kg, 1) + KG + '</b> (' + r(T0.kg * 2.20462, 1) + ' ' + t('u.lb') + ')</td></tr>';
    $('#cut').innerHTML = KEYS.map(k => { const q = INFO[k];
      return '<tr data-k="' + k + '"><td><span class="badge" style="min-width:28px;height:28px;font-size:14px">' + q.letter + '</span></td><td>' + t('p.' + k + '.title') + '</td><td>' + q.dims[0] + ' × ' + q.dims[1] + '</td><td>' + q.dims[2] + IN + '</td><td>' + q.qty + '</td><td>' + r(kgOf(q.vol), 2) + '</td></tr>'; }).join('') +
      '<tr><td colspan="3"><b>' + t('ct.total') + '</b></td><td>' + t('ct.mix') + '</td><td><b>15</b></td><td><b>' + r(T0.panelsKg, 2) + '</b></td></tr>';
    document.querySelectorAll('#cut tr[data-k]').forEach(tr => { tr.onclick = () => { select(tr.dataset.k, null, true); window.scrollTo({ top: 0, behavior: 'smooth' }); }; });
    const pct = T0.kg / C.loadKg * 100;
    $('#verdict').innerHTML = '<h3>' + t('wh.vt') + '</h3><p>' + t('wh.vp', { name: t('nav.' + P.id), kg: r(T0.kg, 1), est: tag('est'), pct: r(pct, 0), listing: tag('listing'), h: C.height, H: r(T0.totalH, 2), S }) + '</p>';
    const okS = [t('ok1', { kg: r(T0.kg, 0) }), t('ok2'), t('ok3', { a: S - 2 * C.inset }), t('ok4', { inset: C.inset }), t('ok5')];
    const warnS = [t('w1'), t('w2'), t('w3'), t('w4'), (S > 20 ? t('w5xl', { a: S - 2 * C.inset, est: tag('est') }) : t('w5s', { a: S - 2 * C.inset, est: tag('est') })), t('w6')];
    $('#checks').innerHTML = '<div class="tile"><h3 style="font-size:22px;margin-bottom:8px">' + t('wh.okh') + '</h3>' + okS.map(s => '<div class="ok"><span>' + s + '</span></div>').join('') +
      '</div><div class="tile"><h3 style="font-size:22px;margin-bottom:8px">' + t('wh.warnh') + '</h3>' + warnS.map(s => '<div class="warn"><span>' + s + '</span></div>').join('') + '</div>';
    document.querySelectorAll('#cut tr[data-k]').forEach(tr => { tr.style.background = tr.dataset.k === selKey ? 'rgba(255,154,46,.16)' : ''; });
    X.loc($('#tiles')); X.loc($('#weight')); X.loc($('#cutlist')); X.loc($('#wheels'));
    renderInsp();
  }
  const sv = [
    '<svg viewBox="0 0 640 330" style="width:100%;max-width:700px;display:block;margin:auto" role="img" fill="none" stroke="currentColor" stroke-width="1.4" font-size="12">',
    '<rect x="40" y="30" width="360" height="102" fill="#7fc8a3" fill-opacity=".4"/><text x="410" y="86" fill="currentColor" stroke="none">' + t('sv.plat') + '</text>',
    '<rect x="40" y="132" width="360" height="102" fill="#d9b27a" fill-opacity=".55"/><text x="410" y="188" fill="currentColor" stroke="none">' + t('sv.base') + '</text>',
    '<rect x="148" y="30" width="64" height="32" fill="#222" fill-opacity=".9"/><path d="M138 36h10v26l-10 6zM212 36h10v32l-10-6z" fill="#111"/>',
    '<rect x="158" y="62" width="44" height="172" fill="var(--bg2)"/>',
    '<rect x="40" y="234" width="360" height="18" fill="#777" fill-opacity=".8"/><text x="410" y="247" fill="currentColor" stroke="none">' + t('sv.plate') + '</text>',
    '<rect x="162" y="42" width="36" height="236" fill="#999"/><rect x="144" y="252" width="72" height="22" fill="#777"/><text x="230" y="268" fill="currentColor" stroke="none">' + t('sv.bolt') + '</text>',
    '<path d="M222 46h50"/><text x="278" y="50" fill="currentColor" stroke="none">' + t('sv.nut') + '</text>',
    '<path d="M138 50h-40"/><text x="6" y="78" fill="currentColor" stroke="none">' + t('sv.blade') + '</text>',
    '</svg>'].join('');
  $('#xsec').innerHTML = sv; X.loc($('#mount')); X.loc($('.stage .title')); X.loc($('#nav')); X.loc($('.hint'));
  X.loc($('.toolbar'));

  /* ---------- 3D ---------- */
  const stage = $('#stage');
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.outputEncoding = T.sRGBEncoding; renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
  stage.insertBefore(renderer.domElement, stage.firstChild);
  const scene = new T.Scene(); scene.environment = SH.makeEnv(renderer);
  const cam = new T.PerspectiveCamera(28, 1, .5, 1200);
  const model = SH.build(S, { wood: X.wood.id }); scene.add(model.root);
  const key = new T.DirectionalLight(0xfff1dd, 1.7); key.position.set(-S * 1.6, S * 3, S * 1.8); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048); const sc = key.shadow.camera; sc.left = sc.bottom = -S * 2.4; sc.right = sc.top = S * 2.4; sc.near = 1; sc.far = S * 10; key.shadow.bias = -.0004; key.shadow.radius = 5;
  scene.add(key, new T.HemisphereLight(0xffffff, 0xb9b4aa, .55));
  const floor = new T.Mesh(new T.PlaneGeometry(900, 900), new T.ShadowMaterial({ opacity: .22 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  const themeFx = () => { const d = X.theme() === 'dark'; floor.material.opacity = d ? .55 : .22; renderer.toneMappingExposure = d ? .95 : 1.05; };
  themeFx(); window.addEventListener('sb-theme', themeFx);

  const controls = new T.OrbitControls(cam, renderer.domElement);
  controls.enablePan = false; controls.enableZoom = false; controls.enableDamping = true; controls.dampingFactor = .08;
  controls.minPolarAngle = .15; controls.maxPolarAngle = Math.PI / 2 + .45; controls.rotateSpeed = .8;
  cam.position.set(S * 1.5, S * 1.15, S * 2.1);
  let auto = true, zoom = 1, goal = null;
  controls.addEventListener('start', () => { auto = false; goal = null; });

  const MODES = {
    closed: { lift: 0, spread: 0, clamp: 0, wheelDrop: 0, nutFloat: 0 }, open: { lift: 1, spread: 0, clamp: 1, wheelDrop: 0, nutFloat: 0 },
    exploded: { lift: 1, spread: 1, clamp: 1, wheelDrop: 1, nutFloat: 1 }
  };
  let mode = 'closed', cur = Object.assign({}, MODES.closed), want = Object.assign({}, MODES.closed), wheelsOn = true;
  function setMode(m) {
    mode = m; want = Object.assign({}, MODES[m]); if (!wheelsOn) want.wheelDrop = 0;
    document.querySelectorAll('#modes button').forEach(b => b.classList.toggle('on', b.dataset.m === m));
  }
  document.querySelectorAll('#modes button').forEach(b => b.onclick = () => setMode(b.dataset.m));
  document.querySelectorAll('#fin button').forEach(b => b.onclick = () => { model.setFinish(b.dataset.f); document.querySelectorAll('#fin button').forEach(x => x.classList.toggle('on', x === b)); });
  $('#bWheels').onclick = function () {
    wheelsOn = !wheelsOn; this.classList.toggle('on', wheelsOn); model.wheelsG.visible = wheelsOn; model.root.position.y = wheelsOn ? 0 : -SH.WH;
    want.wheelDrop = wheelsOn ? MODES[mode].wheelDrop : 0;
  };
  let texOn = true; $('#bTex').onclick = function () { texOn = !texOn; this.classList.toggle('on', texOn); model.setTextures(texOn); };
  $('#zIn').onclick = () => { zoom = Math.max(.45, zoom * .84); };
  $('#zOut').onclick = () => { zoom = Math.min(1.6, zoom / .84); };
  $('#bReset').onclick = () => { zoom = 1; auto = true; setMode('closed'); select(null); goal = { th: Math.atan2(S * 1.5, S * 2.1), ph: 1.18 }; };
  X.onWood(() => { model.setWood(X.wood.id); renderDyn(); });
  model.setWood(X.wood.id);

  function select(k, inst, focus) {
    selKey = k; selInst = inst;
    nutFocus = k === 'nut' ? { cluster: inst ? Math.floor((parseInt(inst.id.split('-')[1], 10) - 1) / 4) : 0 } : null;
    model.highlight(k ? (p => p.key === k) : null);
    if (k && focus) {
      if ((k === 'F' || k === 'G' || k === 'H') && mode === 'closed') setMode('open');
      if (k === 'nut' && mode !== 'exploded') setMode('exploded');
      if (k === 'nut') goal = { th: .5, ph: .75 };
      else if (k === 'caster') goal = { th: .7, ph: 1.5 }; else if (k === 'clamp') goal = { th: .6, ph: 1.3 };
      else if (k === 'F' || k === 'G' || k === 'H') goal = { th: .7, ph: .9 };
      auto = false;
    }
    want.nutFloat = (k === 'nut' ? 1.5 : MODES[mode].nutFloat);
    renderInsp();
    document.querySelectorAll('#cut tr[data-k]').forEach(tr => { tr.style.background = tr.dataset.k === k ? 'rgba(255,154,46,.16)' : ''; });
  }
  renderDyn();

  /* picking */
  const ray = new T.Raycaster(), mouse = new T.Vector2(); let down = null;
  function pick(e) {
    const rc = renderer.domElement.getBoundingClientRect();
    mouse.set(((e.clientX - rc.left) / rc.width) * 2 - 1, -((e.clientY - rc.top) / rc.height) * 2 + 1);
    ray.setFromCamera(mouse, cam);
    const hits = ray.intersectObjects(model.pickables.filter(m => m.visible !== false && (wheelsOn || m.userData.inst.kind !== 'caster')), false);
    return hits.length ? hits[0].object.userData.inst : null;
  }
  const tip = $('#tip'), cvs = renderer.domElement;
  cvs.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY }; });
  cvs.addEventListener('pointerup', e => {
    if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 5) { const i = pick(e); select(i ? i.key : null, i, i && i.key === 'nut'); }
    down = null;
  });
  cvs.addEventListener('pointermove', e => {
    if (e.buttons) { tip.style.opacity = 0; return; }
    const i = pick(e); cvs.style.cursor = i ? 'pointer' : 'grab';
    if (i) { const rc = stage.getBoundingClientRect(); tip.textContent = n((INFO[i.key] ? INFO[i.key].letter + ' · ' : '') + instName(i.name)); tip.style.left = (e.clientX - rc.left) + 'px'; tip.style.top = (e.clientY - rc.top) + 'px'; tip.style.opacity = 1; }
    else tip.style.opacity = 0;
  });
  cvs.addEventListener('pointerleave', () => { tip.style.opacity = 0; });

  function resize() { const w = stage.clientWidth, h = stage.clientHeight; renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }
  new ResizeObserver(resize).observe(stage); resize();

  const nutP = new T.Vector3(), nutTmp = new T.Vector3();
  const sph = new T.Spherical(), off = new T.Vector3(); let last = performance.now();
  const u = S / 26;
  function frame(now) {
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    const k = 1 - Math.pow(.0009, dt);
    Object.keys(cur).forEach(nm => { cur[nm] += (want[nm] - cur[nm]) * k; });
    model.setState(cur);
    const baseY = wheelsOn ? 0 : -SH.WH;
    const top = SH.WH + S + cur.lift * .72 * S + cur.spread * 15 * u * 1.15 + baseY;
    const bot = (wheelsOn ? -cur.wheelDrop * 7 : 0);
    const h = top - bot, midY = (top + bot) / 2 - (cur.spread * 4);
    const asp = cam.aspect, tv = Math.tan(T.MathUtils.degToRad(cam.fov / 2)), th = tv * asp;
    const widthNeed = S * 1.5 + cur.spread * 7 * u * 1.15 * 2;
    const fit = Math.max((h * 1.34) / (2 * tv), (widthNeed * 1.2) / (2 * th));
    let rWant = fit * zoom, tx = 0, ty = midY, tz = 0;
    if (nutFocus) {
      const ns = model.insts.filter(i => i.key === 'nut').slice(nutFocus.cluster * 4, nutFocus.cluster * 4 + 4);
      nutP.set(0, 0, 0); ns.forEach(nn => { nn.meshes[0].getWorldPosition(nutTmp); nutP.add(nutTmp); }); nutP.multiplyScalar(1 / ns.length);
      tx = nutP.x; ty = nutP.y; tz = nutP.z; rWant = 4.6 * zoom;
    }
    off.copy(cam.position).sub(controls.target); sph.setFromVector3(off);
    sph.radius += (rWant - sph.radius) * (1 - Math.pow(nutFocus ? .0006 : .002, dt));
    const kt = 1 - Math.pow(nutFocus ? .0006 : .002, dt);
    controls.target.x += (tx - controls.target.x) * kt; controls.target.y += (ty - controls.target.y) * kt; controls.target.z += (tz - controls.target.z) * kt;
    if (goal) {
      let dth = goal.th - sph.theta; dth = Math.atan2(Math.sin(dth), Math.cos(dth));
      sph.theta += dth * (1 - Math.pow(.004, dt)); sph.phi += (goal.ph - sph.phi) * (1 - Math.pow(.004, dt));
      if (Math.abs(dth) < .004 && Math.abs(goal.ph - sph.phi) < .004) goal = null;
    }
    if (auto) sph.theta += dt * .22;
    off.setFromSpherical(sph); cam.position.copy(controls.target).add(off);
    controls.update(); renderer.render(scene, cam);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  const q = new URLSearchParams(location.search).get('part');
  if (q && (INFO[q] || ['clamp', 'caster', 'nut'].includes(q))) setTimeout(() => select(q, null, true), 500);
  window.__shulker = { model, select, setMode, cam, controls, get state() { return cur; } };
})();

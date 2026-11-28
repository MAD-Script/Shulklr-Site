/* Product page: interactive 3D + click-to-inspect. Needs THREE, OrbitControls, Shulker, window.PRODUCT */
(function () {
  'use strict';
  const P = window.PRODUCT, S = P.S, SH = window.Shulker, C = SH.CASTER, T = THREE;
  const $ = (s, r) => (r || document).querySelector(s);
  const inch = v => (Math.round(v * 100) / 100) + ' in';
  const mm = v => Math.round(v * 25.4 * 10) / 10 + ' mm';
  const both = v => inch(v) + ' (' + mm(v) + ')';
  const tg = (k, label) => '<span class="tag ' + k + '">' + (label || k) + '</span>';
  const TAGS = { guide: 'Build guide', listing: 'Listing', est: 'Estimate', proposed: 'Proposed' };
  const tag = k => tg(k, TAGS[k]);
  const TOT = SH.totals(S), INFO = SH.info(S);
  const clampQty = S > 20 ? 8 : 4;

  /* ---------- page ---------- */
  document.body.classList.add('light');
  document.body.innerHTML = `
  <nav class="nav"><a class="brand" href="index.html">Shulker</a>
    <a href="index.html">Overview</a>
    <a href="shulker-box.html" class="${S < 20 ? 'on' : ''}">Shulker Box</a>
    <a href="shulker-box-xl.html" class="${S > 20 ? 'on' : ''}">Shulker Box XL</a>
    <a href="#weight">Weight</a><a href="#wheels">Wheels</a><a href="#cutlist">Cut list</a></nav>
  <section class="hero-p">
    <div class="stage" id="stage">
      <div class="title"><h1>${P.name}</h1><p>${S} × ${S} × ${S} in box · ${S} × ${S} × ${(S + SH.WH).toFixed(2)} in on casters</p></div>
      <div class="hint">Drag to rotate · click any part</div>
      <div class="tip" id="tip"></div>
      <div class="toolbar">
        <div class="seg" id="modes"><button data-m="closed" class="on">Closed</button><button data-m="open">Open</button><button data-m="exploded">Exploded</button></div>
        <div class="seg" id="fin"><button data-f="ply" class="on">Plywood</button><button data-f="shulker">Shulker</button></div>
        <div class="seg"><button id="bWheels" class="on">Casters</button><button id="bTex" class="on">Textures</button></div>
        <div class="seg"><button id="zOut" aria-label="Zoom out">−</button><button id="zIn" aria-label="Zoom in">+</button><button id="bReset">Reset</button></div>
      </div>
    </div>
    <aside class="insp" id="insp"></aside>
  </section>

  <section class="section"><div class="eyebrow">At a glance</div><h2>${P.name} in numbers.</h2>
    <p class="lead">${P.blurb}</p>
    <div class="grid4">
      <div class="tile"><b>${S} in</b><span>Outer cube · ${mm(S)}</span></div>
      <div class="tile"><b>${TOT.totalH.toFixed(2)} in</b><span>Overall height on casters ${tag('est')}</span></div>
      <div class="tile"><b>${TOT.litres.toFixed(0)} L</b><span>Usable inside, ${TOT.iw} × ${TOT.iw} × ${TOT.ih} in</span></div>
      <div class="tile"><b>≈ ${TOT.kg.toFixed(1)} kg</b><span>Whole box, empty, with clamps and casters ${tag('est')}</span></div>
    </div>
    <div class="legend">${tag('guide')} from the Build Guide · ${tag('listing')} from the caster listing · ${tag('est')} typical value, check it · ${tag('proposed')} added in this model, not in the folder</div>
  </section>

  <section class="section" id="weight"><div class="eyebrow">Weight</div><h2>Whole box: about ${TOT.kg.toFixed(1)} kg.</h2>
    <p class="lead">Empty, ready to roll: panels, ${TOT.clampQty} clamps, 4 casters and fasteners. Panel weights come from the cut list with plywood assumed at 600 kg/m³; hardware weights are typical values. Weigh a finished box to confirm.</p>
    <table><thead><tr><th>Item</th><th>Qty</th><th>Each</th><th>Subtotal</th></tr></thead><tbody id="wt"></tbody></table>
  </section>

  <section class="section" id="cutlist"><div class="eyebrow">Cut list</div><h2>15 pieces. Click a row.</h2>
    <p class="lead">Every size below comes straight from the Build Guide for the ${S} in box. Clicking a row highlights those parts in the model.</p>
    <table><thead><tr><th>Part</th><th>Piece</th><th>Size (in)</th><th>Thick</th><th>Qty</th></tr></thead><tbody id="cut"></tbody></table>
  </section>

  <section class="section" id="wheels"><div class="eyebrow">Caster check</div><h2>Will the 2 inch PU casters work?</h2>
    <p class="lead">Short answer: yes for ${P.name}, with a few things to confirm before ordering. The model above already carries four of them.</p>
    <div class="verdict" id="verdict"></div>
    <div class="check" id="checks"></div>
    <div class="pn"><a class="btn" href="https://techtools.com.bd/product/2-inch-pu-swivel-caster-wheels/" target="_blank" rel="noopener">View the caster listing</a>
      <a class="btn ghost" href="${P.other.href}">See ${P.other.name}</a></div>
  </section>
  <div class="foot" style="padding:30px;text-align:center;color:var(--mute);font-size:12.5px">Part sizes: Build Guide PDFs in this folder. Caster facts: techtools.com.bd listing. Everything tagged Estimate or Proposed is not from a source document.</div>`;

  /* ---------- data for hardware ---------- */
  const R = (a, b, k) => ({ a, b, k });
  const clampRows = [
    R('Type', 'Toggle draw latch: lever, hook link and catch plate', 'proposed'),
    R('Quantity', clampQty + ' per box (' + (clampQty / 4) + ' per side)', 'proposed'),
    R('Lid half (base plate)', '1.0 × 2.0 in (25 × 51 mm), 0.08 in thick', 'proposed'),
    R('Lever', '0.8 × 1.9 in (20 × 48 mm)', 'proposed'),
    R('Hook link', '2.4 in (61 mm) drop, 0.58 in wide', 'proposed'),
    R('Tray half (catch plate)', '0.9 × 1.4 in (23 × 36 mm)', 'proposed'),
    R('Position', 'Straddles the 5 in lid and tray seam, centred on each side' + (S > 20 ? ' at 30% and 70% of the width' : ''), 'proposed'),
    R('Material', 'Zinc-plated or stainless steel', 'proposed'),
    R('Screws', '4 per half, no longer than 3/8 in (10 mm) so tips stay inside the 0.5 in board', 'proposed')
  ];
  const casterRows = [
    R('Wheel diameter', both(2), 'listing'),
    R('Load capacity', 'Up to 200 kg (listing does not say per wheel or per set)', 'listing'),
    R('Wheel', 'Polyurethane (PU), non-marking', 'listing'),
    R('Frame', 'Metal frame, iron plated', 'listing'),
    R('Bearing', 'Ball bearing, 360° swivel', 'listing'),
    R('Brakes', '2 of the 4 wheels lock', 'listing'),
    R('Pack / price', '4 pcs, black, ৳700 listed (page text also says ৳850)', 'listing'),
    R('Screws', 'Not included', 'listing'),
    R('Wheel width', both(C.width), 'est'),
    R('Height, plate to floor', both(C.height), 'est'),
    R('Top plate', C.plateL + ' × ' + C.plateW + ' in (' + Math.round(C.plateL * 25.4) + ' × ' + Math.round(C.plateW * 25.4) + ' mm)', 'est'),
    R('Bolt pattern', C.holeX + ' × ' + C.holeZ + ' in, 4 holes about 0.2 in (5 mm)', 'est'),
    R('Quantity', '4 per box (one set)', 'proposed'),
    R('Position', C.inset + ' in in from each edge, under the tray bottom. The swivel sweep (about 1.6 in, est.) stays inside the footprint.', 'proposed')
  ];

  /* ---------- inspector ---------- */
  const insp = $('#insp');
  function rowsHTML(rs) { return '<div class="rows">' + rs.map(r => '<div class="row"><span>' + r.a + '</span><span>' + r.b + ' ' + tag(r.k) + '</span></div>').join('') + '</div>'; }
  function chipsHTML(sel) {
    const keys = Object.keys(INFO).concat(['clamp', 'caster']);
    const lab = { clamp: 'Clamps', caster: 'Wheels' };
    return '<div class="chiplabel">Select a part</div><div class="chips">' + keys.map(k => '<button class="chip' + (k === sel ? ' on' : '') + '" data-k="' + k + '">' + (lab[k] || k) + '</button>').join('') + '</div>';
  }
  function renderInsp(key, inst) {
    let h = '';
    if (!key) {
      h = '<div class="eyebrow">Inspector</div><h2>Click any panel, clamp or wheel.</h2><p class="sub">Each part reports its size, material and role. Try Exploded to reach the inside parts.</p>' +
        rowsHTML([
          R('Outer size', both(S) + ' cube', 'guide'),
          R('Lid / tray', (S - 5) + ' in lid on a 5 in tray', 'guide'),
          R('Pieces', INFO.A.qty + INFO.B.qty + INFO.C.qty + INFO.D.qty + INFO.E.qty + INFO.F.qty + INFO.G.qty + INFO.H.qty + ' (11 at 0.5 in, 4 at 0.2 in)', 'guide'),
          R('Whole box weight', '≈ ' + TOT.kg.toFixed(1) + ' kg empty', 'est'), R('Clamps', clampQty, 'proposed'), R('Casters', '4 × 2 in PU swivel', 'listing')
        ]) + chipsHTML(null);
    } else if (key === 'clamp') {
      h = '<div class="eyebrow">Clamp</div><h2><span class="badge">⚿</span>Toggle latch</h2><p class="sub">' + (inst ? inst.name : 'All clamps') + '</p>' + rowsHTML(clampRows) +
        '<ul><li>No clamp is specified in the folder. This is a proposed latch sized to the 0.5 in boards.</li><li>The lever opens first, then the lid lifts straight up off the lip.</li></ul>' + chipsHTML(key);
    } else if (key === 'caster') {
      h = '<div class="eyebrow">Wheel</div><h2><span class="badge">◎</span>2 in PU swivel caster</h2><p class="sub">' + (inst ? inst.name : 'All four') + '</p>' + rowsHTML(casterRows) +
        '<ul><li>The listing gives diameter, load, materials and brakes only. Plate size, bolt pattern and height are typical values: ask the seller for a drawing.</li></ul>' + chipsHTML(key);
    } else {
      const p = INFO[key], d = p.dims;
      h = '<div class="eyebrow">Part ' + p.letter + '</div><h2><span class="badge">' + p.letter + '</span>' + p.title + '</h2><p class="sub">' + (inst ? 'Selected: ' + inst.name : p.where) + '</p>' +
        rowsHTML([
          R('Size', d[0] + ' × ' + d[1] + ' in (' + Math.round(d[0] * 25.4) + ' × ' + Math.round(d[1] * 25.4) + ' mm)', 'guide'),
          R('Thickness', both(d[2]), 'guide'),
          R('Quantity', p.qty, 'guide'),
          R('Material', p.material, 'guide'),
          R('Location', p.where, 'guide'),
          R('Weight each', '≈ ' + p.kg.toFixed(2) + ' kg (assumes 600 kg/m³)', 'est')
        ]) + '<p class="sub" style="margin-top:14px">' + p.role + '</p><ul>' + p.notes.map(n => '<li>' + n + '</li>').join('') + '</ul>' + chipsHTML(key);
    }
    insp.innerHTML = h;
    insp.querySelectorAll('.chip').forEach(b => b.onclick = () => select(b.dataset.k, null, true));
  }

  /* ---------- cut list + wheel check ---------- */
  (function () {
    const rows = Object.keys(INFO).map(k => { const q = INFO[k]; return [q.letter + ' · ' + q.title, q.qty, q.kg, q.kg * q.qty]; });
    rows.push(['Clamps (proposed)', TOT.clampQty, SH.HW.clamp, TOT.clampsKg], ['Casters, 2 in PU', 4, SH.HW.caster, TOT.castersKg], ['Screws and fasteners', '—', '—', TOT.screwsKg]);
    $('#wt').innerHTML = rows.map(r => '<tr><td>' + r[0] + '</td><td>' + r[1] + '</td><td>' + (typeof r[2] === 'number' ? r[2].toFixed(2) + ' kg' : r[2]) + '</td><td>' + r[3].toFixed(2) + ' kg</td></tr>').join('') +
      '<tr><td colspan="3"><b>Whole box, empty</b> ' + tag('est') + '</td><td><b>' + TOT.kg.toFixed(1) + ' kg</b> (' + (TOT.kg * 2.20462).toFixed(1) + ' lb)</td></tr>';
  })();
  $('#cut').innerHTML = Object.keys(INFO).map(k => {
    const p = INFO[k];
    return '<tr data-k="' + k + '"><td><span class="badge" style="min-width:28px;height:28px;font-size:14px">' + p.letter + '</span></td><td>' + p.title + '</td><td>' + p.dims[0] + ' × ' + p.dims[1] + '</td><td>' + p.dims[2] + ' in</td><td>' + p.qty + '</td></tr>';
  }).join('') + '<tr><td colspan="3"><b>Total</b></td><td>11 at 0.5 in · 4 at 0.2 in</td><td><b>15</b></td></tr>';
  document.querySelectorAll('#cut tr[data-k]').forEach(tr => tr.onclick = () => { select(tr.dataset.k, null, true); window.scrollTo({ top: 0, behavior: 'smooth' }); });

  const pct = TOT.kg / C.loadKg * 100, payload = Math.max(0, C.loadKg - TOT.kg);
  $('#verdict').innerHTML = '<h3>Suitable. Four casters, one set per box.</h3><p>Empty, the ' + P.name + ' is about ' + TOT.kg.toFixed(1) + ' kg ' + tag('est') + ', which is ' + pct.toFixed(0) + '% of the 200 kg the listing quotes ' + tag('listing') +
    '. The wheels are not the limit here: the 0.5 in tray bottom is. Casters add about ' + C.height + ' in ' + tag('est') + ', so the box stands ' + TOT.totalH.toFixed(2) + ' in tall on a ' + S + ' in square footprint. The casters sit outside the ' + S + ' in cube, below it.</p>';
  const okS = [
    'Rated up to 200 kg on the listing, against about ' + TOT.kg.toFixed(0) + ' kg empty.',
    'Soft PU tread is non-marking and floor-safe on tile, wood and concrete.',
    'Four casters, ' + (S - 2 * C.inset) + ' in apart, give a stable square stance.',
    'Mounted ' + C.inset + ' in from the edges, a swivelling wheel stays inside the footprint.',
    'One 4-piece set per box. Two casters have brakes, so the box can be parked.'
  ];
  const warnS = [
    'Screws are not included. Use screws or bolts no longer than 3/8 in (10 mm) so they do not break through the 0.5 in tray bottom, which has the platform on top.',
    'Plate size, bolt pattern and height are not on the listing. Ask the seller, then drill to the real pattern.',
    'Load is not stated per wheel or per set. Treat 200 kg as the whole set.',
    'Only 2 of 4 casters brake. Confirm whether the brake also locks the swivel. Put both braked casters on one side.',
    (S > 20 ? 'The ' + S + ' in span between casters is wide for a 0.5 in board. For heavy payloads add two stiffener rails across the underside. ' : 'The 0.5 in tray bottom spans ' + (S - 2 * C.inset) + ' in between casters. Spread heavy items out. ') + tag('est'),
    '2 in wheels roll best on smooth floors. Gaps, door thresholds and carpet will stop them.'
  ];
  $('#checks').innerHTML = '<div class="tile"><h3 style="font-size:22px;margin-bottom:8px">What works</h3>' + okS.map(s => '<div class="ok"><span>' + s + '</span></div>').join('') +
    '</div><div class="tile"><h3 style="font-size:22px;margin-bottom:8px">Confirm before ordering</h3>' + warnS.map(s => '<div class="warn"><span>' + s + '</span></div>').join('') + '</div>';

  /* ---------- 3D ---------- */
  const stage = $('#stage');
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.outputEncoding = T.sRGBEncoding; renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
  stage.insertBefore(renderer.domElement, stage.firstChild);
  const scene = new T.Scene(); scene.environment = SH.makeEnv(renderer);
  const cam = new T.PerspectiveCamera(28, 1, 1, 1200);
  const model = SH.build(S); scene.add(model.root);
  const key = new T.DirectionalLight(0xfff1dd, 1.7); key.position.set(-S * 1.6, S * 3, S * 1.8); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048); const sc = key.shadow.camera; sc.left = sc.bottom = -S * 2.4; sc.right = sc.top = S * 2.4; sc.near = 1; sc.far = S * 10; key.shadow.bias = -.0004; key.shadow.radius = 5;
  scene.add(key, new T.HemisphereLight(0xffffff, 0xb9b4aa, .55));
  const floor = new T.Mesh(new T.PlaneGeometry(900, 900), new T.ShadowMaterial({ opacity: .22 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);

  const controls = new T.OrbitControls(cam, renderer.domElement);
  controls.enablePan = false; controls.enableZoom = false; controls.enableDamping = true; controls.dampingFactor = .08;
  controls.minPolarAngle = .15; controls.maxPolarAngle = Math.PI / 2 + .45; controls.rotateSpeed = .8;
  cam.position.set(S * 1.5, S * 1.15, S * 2.1);
  let auto = true, zoom = 1, goal = null, camGoalKeep = false;
  controls.addEventListener('start', () => { auto = false; goal = null; });

  const MODES = { closed: { lift: 0, spread: 0, clamp: 0, wheelDrop: 0 }, open: { lift: 1, spread: 0, clamp: 1, wheelDrop: 0 }, exploded: { lift: 1, spread: 1, clamp: 1, wheelDrop: 1 } };
  let mode = 'closed', cur = Object.assign({}, MODES.closed), want = Object.assign({}, MODES.closed), wheelsOn = true;
  function setMode(m) {
    mode = m; want = Object.assign({}, MODES[m]);
    if (!wheelsOn) want.wheelDrop = 0;
    document.querySelectorAll('#modes button').forEach(b => b.classList.toggle('on', b.dataset.m === m));
  }
  document.querySelectorAll('#modes button').forEach(b => b.onclick = () => setMode(b.dataset.m));
  $('#bWheels').onclick = function () {
    wheelsOn = !wheelsOn; this.classList.toggle('on', wheelsOn);
    model.wheelsG.visible = wheelsOn;
    model.root.position.y = wheelsOn ? 0 : -SH.WH; // box rests on the floor when casters are hidden
  };
  document.querySelectorAll('#fin button').forEach(b => b.onclick = () => { model.setFinish(b.dataset.f); document.querySelectorAll('#fin button').forEach(x => x.classList.toggle('on', x === b)); });
  let texOn = true; $('#bTex').onclick = function () { texOn = !texOn; this.classList.toggle('on', texOn); model.setTextures(texOn); };
  $('#zIn').onclick = () => { zoom = Math.max(.45, zoom * .84); };
  $('#zOut').onclick = () => { zoom = Math.min(1.6, zoom / .84); };
  $('#bReset').onclick = () => { zoom = 1; auto = true; setMode('closed'); select(null); goal = { th: Math.atan2(S * 1.5, S * 2.1), ph: 1.18 }; };

  function select(k, inst, focus) {
    selKey = k; model.highlight(k ? (p => p.key === k) : null);
    renderInsp(k, inst);
    if (k && focus) {
      if ((k === 'F' || k === 'G' || k === 'H') && mode === 'closed') setMode('open');
      if (k === 'caster') goal = { th: .7, ph: 1.5 }; else if (k === 'clamp') goal = { th: .6, ph: 1.3 };
      else if (k === 'F' || k === 'G' || k === 'H') goal = { th: .7, ph: .9 };
      auto = false;
    }
    document.querySelectorAll('#cut tr[data-k]').forEach(tr => tr.style.background = tr.dataset.k === k ? 'rgba(255,154,46,.16)' : '');
  }
  let selKey = null;
  renderInsp(null);

  /* picking */
  const ray = new T.Raycaster(), mouse = new T.Vector2(); let down = null, hoverInst = null;
  function pick(e) {
    const r = renderer.domElement.getBoundingClientRect();
    mouse.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(mouse, cam);
    const hits = ray.intersectObjects(model.pickables.filter(m => m.visible !== false && (wheelsOn || m.userData.inst.kind !== 'caster')), false);
    return hits.length ? hits[0].object.userData.inst : null;
  }
  const tip = $('#tip'), cvs = renderer.domElement;
  cvs.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY }; });
  cvs.addEventListener('pointerup', e => {
    if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 5) { const i = pick(e); select(i ? i.key : null, i, false); }
    down = null;
  });
  cvs.addEventListener('pointermove', e => {
    if (e.buttons) { tip.style.opacity = 0; return; }
    const i = pick(e); hoverInst = i; cvs.style.cursor = i ? 'pointer' : 'grab';
    if (i) { const r = stage.getBoundingClientRect(); tip.textContent = (INFO[i.key] ? INFO[i.key].letter + ' · ' : '') + i.name; tip.style.left = (e.clientX - r.left) + 'px'; tip.style.top = (e.clientY - r.top) + 'px'; tip.style.opacity = 1; }
    else tip.style.opacity = 0;
  });
  cvs.addEventListener('pointerleave', () => { tip.style.opacity = 0; });

  function resize() {
    const w = stage.clientWidth, h = stage.clientHeight; renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(stage); resize();

  const sph = new T.Spherical(), off = new T.Vector3(), tgt = new T.Vector3(0, (S + SH.WH) / 2, 0);
  let spin = 0, last = performance.now();
  const u = S / 26;
  function frame(now) {
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    const k = 1 - Math.pow(.0009, dt);
    Object.keys(cur).forEach(n => { cur[n] += (want[n] - cur[n]) * k; });
    model.setState(cur);
    // framing from state
    const baseY = wheelsOn ? 0 : -SH.WH;
    const top = SH.WH + S + cur.lift * .72 * S + cur.spread * 15 * u * 1.15 + baseY;
    const bot = (wheelsOn ? -cur.wheelDrop * 7 : 0);
    const h = top - bot, midY = (top + bot) / 2 - (cur.spread * 4);
    const asp = cam.aspect, tv = Math.tan(T.MathUtils.degToRad(cam.fov / 2)), th = tv * asp;
    const widthNeed = S * 1.5 + cur.spread * 7 * u * 1.15 * 2;   // diagonal of the cube + exploded spread
    const fit = Math.max((h * 1.34) / (2 * tv), (widthNeed * 1.2) / (2 * th));
    const rWant = fit * zoom;
    off.copy(cam.position).sub(controls.target); sph.setFromVector3(off);
    sph.radius += (rWant - sph.radius) * (1 - Math.pow(.002, dt));
    controls.target.y += (midY - controls.target.y) * (1 - Math.pow(.002, dt));
    if (goal) {
      let dth = goal.th - sph.theta; dth = Math.atan2(Math.sin(dth), Math.cos(dth));
      sph.theta += dth * (1 - Math.pow(.004, dt)); sph.phi += (goal.ph - sph.phi) * (1 - Math.pow(.004, dt));
      if (Math.abs(dth) < .004 && Math.abs(goal.ph - sph.phi) < .004) goal = null;
    }
    if (auto) sph.theta += dt * .22;
    off.setFromSpherical(sph); cam.position.copy(controls.target).add(off);
    controls.update();
    renderer.render(scene, cam);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  window.__shulker = { model, select, setMode, cam, controls, get state() { return cur; } };
})();

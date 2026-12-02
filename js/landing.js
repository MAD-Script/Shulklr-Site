/* Landing: one fixed WebGL canvas, scroll drives camera + explode state. */
(function () {
  'use strict';
  const T = THREE, SH = window.Shulker, X = window.SITE, t = X.t, $ = (s, r) => (r || document).querySelector(s);
  X.mountNav($('#nav'), 'index.html', [['#c1', 'nav.sizes'], ['#c3', 'nav.inside'], ['#c3b', 'nav.nuts'], ['#c4', 'nav.wheels']]);
  X.applyI18n(document);
  const cvs = $('#bg');
  const renderer = new T.WebGLRenderer({ canvas: cvs, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.outputEncoding = T.sRGBEncoding; renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = .95;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
  const scene = new T.Scene(); scene.environment = SH.makeEnv(renderer);
  const cam = new T.PerspectiveCamera(26, 1, 1, 2000);

  const small = SH.build(18, { outlines: false }), big = SH.build(26, { outlines: false });
  scene.add(small.root, big.root);
  small.setWood(X.wood.id); big.setWood(X.wood.id); X.onWood(() => { small.setWood(X.wood.id); big.setWood(X.wood.id); });

  const key = new T.DirectionalLight(0xffeedd, 1.9); key.position.set(-60, 130, 90); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048); const sc = key.shadow.camera; sc.left = sc.bottom = -110; sc.right = sc.top = 110; sc.near = 10; sc.far = 400; key.shadow.bias = -.0005; key.shadow.radius = 6;
  const rim = new T.DirectionalLight(0x9db8ff, .7); rim.position.set(90, 50, -80);
  scene.add(key, rim, new T.HemisphereLight(0xffffff, 0x2a2622, .35));

  // floor pool
  const fl = document.createElement('canvas'); fl.width = fl.height = 256; const fg = fl.getContext('2d');
  const rg = fg.createRadialGradient(128, 128, 0, 128, 128, 128); rg.addColorStop(0, '#fff'); rg.addColorStop(.55, '#aaa'); rg.addColorStop(1, '#000');
  fg.fillStyle = rg; fg.fillRect(0, 0, 256, 256);
  const floor = new T.Mesh(new T.CircleGeometry(190, 64), new T.MeshStandardMaterial({ color: 0x0a0a0c, roughness: .92, metalness: 0, transparent: true, alphaMap: new T.CanvasTexture(fl) }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = -.02; floor.receiveShadow = true; scene.add(floor);
  const themeFx = () => { const d = X.theme() === 'dark'; floor.material.color.set(d ? 0x0a0a0c : 0xd9d9df); renderer.toneMappingExposure = d ? .95 : 1.1; };
  themeFx(); window.addEventListener('sb-theme', themeFx);

  /* keyframes per chapter */
  const KF = [
    { az: 38, el: 13, r: 150, tx: -11, ty: 13, tz: 0, off: .27, lift: 0, spread: 0, wd: 0, clamp: 0, sx: -26, nf: 0 },
    { az: 24, el: 11, r: 138, tx: -12, ty: 13, tz: 0, off: -.2, lift: 0, spread: 0, wd: 0, clamp: 0, sx: -26, nf: 0 },
    { az: 32, el: 17, r: 118, tx: -2, ty: 25, tz: 0, off: .2, lift: 1, spread: 0, wd: 0, clamp: 1, sx: -46, nf: 0 },
    { az: 42, el: 19, r: 222, tx: 0, ty: 33, tz: 0, off: -.2, lift: 1, spread: 1, wd: 0, clamp: 1, sx: -110, nf: 1 },
    { az: 38, el: 34, r: 15, tx: -10.5, ty: 15, tz: -10.5, off: .2, lift: 1, spread: 1, wd: 0, clamp: 1, sx: -110, nf: 1.4 },
    { az: 36, el: 3, r: 96, tx: -9, ty: 5, tz: 0, off: .2, lift: 0, spread: 0, wd: 1, clamp: 0, sx: -26, nf: 0 },
    { az: 28, el: 8, r: 52, tx: -6, ty: 20, tz: 13, off: -.2, lift: 0, spread: 0, wd: 0, clamp: 0, sx: -26, nf: 0 },
    { az: 32, el: 15, r: 162, tx: -11, ty: 13, tz: 0, off: 0, lift: 0, spread: 0, wd: 0, clamp: 0, sx: -26, nf: 0 }
  ];
  const NAMES = Object.keys(KF[0]);
  const chapters = [...document.querySelectorAll('.chapter')];
  let anchors = [];
  function measure() {
    anchors = chapters.map(c => {
      const mid = c.offsetTop + c.offsetHeight / 2 - innerHeight / 2, hw = c.offsetHeight * .16;
      return [mid - hw, mid + hw];
    });
  }
  const ease = x => x * x * (3 - 2 * x);
  function target(y) {
    const out = {};
    let i = 0;
    if (y <= anchors[0][1]) return Object.assign(out, KF[0]);
    if (y >= anchors[anchors.length - 1][0]) return Object.assign(out, KF[KF.length - 1]);
    while (i < anchors.length - 1 && y > anchors[i + 1][0]) i++;
    if (y <= anchors[i][1]) return Object.assign(out, KF[i]);
    const a = anchors[i][1], b = anchors[i + 1][0], t = ease(Math.min(1, Math.max(0, (y - a) / (b - a))));
    NAMES.forEach(n => { out[n] = KF[i][n] + (KF[i + 1][n] - KF[i][n]) * t; });
    return out;
  }

  /* pins for the exploded chapter */
  const IN = ' ' + t('u.in');
  const pinDefs = [['Lid panel · left', 'B', 'pin.lid', '20.5 × 26 × 0.5' + IN], ['Tray panel · left', 'D', 'pin.tray', '4.5 × 26 × 0.5' + IN], ['Lip panel · left', 'F', 'pin.lip', '6.5 × 25 × 0.2' + IN], ['Inside platform', 'H', 'pin.plat', '24.6 × 24.6 × 0.5' + IN], ['Weld-nut 1 · front-left', '⬡', 'pin.nut', t('pin.nutd')], ['Lid top board', 'A', 'pin.top', '26 × 26 × 0.5' + IN]];
  const pinHost = $('#pins'), pins = pinDefs.map(d => {
    const el = document.createElement('div'); el.className = 'pin'; el.innerHTML = '<i>' + d[1] + '</i><span>' + X.n(t(d[2]) + ' · ' + d[3]) + '</span>'; pinHost.appendChild(el);
    return { el, inst: big.insts.find(p => p.name === d[0]) };
  });
  const v3 = new T.Vector3();

  /* numbers */
  const sums = { box: small.totals, xl: big.totals };
  document.querySelectorAll('[data-f]').forEach(el => {
    const [a, b] = el.dataset.f.split('.'); const v = sums[a][b];
    el.textContent = X.n(b === 'litres' ? Math.round(v) : v.toFixed(2).replace(/\.?0+$/, ''));
  });

  function resize() { renderer.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; measure(); }
  addEventListener('resize', resize); addEventListener('load', () => { resize(); });
  resize();

  const cur = Object.assign({}, KF[0]), sph = new T.Spherical(), tgt = new T.Vector3();
  let last = performance.now(), t0 = last;
  const mobile = () => innerWidth < 800;
  function frame(now) {
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    const y = scrollY, tg = target(y), k = 1 - Math.pow(.0025, dt);
    NAMES.forEach(n => { cur[n] += (tg[n] - cur[n]) * k; });
    const spread = cur.spread;
    big.setState({ lift: cur.lift, spread, clamp: cur.clamp, wheelDrop: cur.wd, nutFloat: cur.nf, spin: y * .012, swivel: Math.sin(y * .004) * .25 * (1 - cur.wd) });
    small.setState({ lift: Math.min(1, cur.lift), spread: 0, clamp: cur.clamp, wheelDrop: cur.wd, spin: y * .012 });
    big.root.position.x = 0; small.root.position.x = cur.sx;
    small.root.visible = cur.sx > -100;

    const az = (cur.az + Math.sin((now - t0) / 4200) * 3.5) * Math.PI / 180, el = cur.el * Math.PI / 180;
    const asp = innerWidth / innerHeight, rad = cur.r * (asp < 1 ? 1.5 : asp < 1.4 ? 1.12 : 1);
    tgt.set(cur.tx, cur.ty, cur.tz);
    cam.position.set(tgt.x + rad * Math.cos(el) * Math.sin(az), tgt.y + rad * Math.sin(el), tgt.z + rad * Math.cos(el) * Math.cos(az));
    cam.lookAt(tgt);
    const off = mobile() ? 0 : cur.off;
    cam.setViewOffset(innerWidth, innerHeight, -off * innerWidth, mobile() ? innerHeight * .12 : 0, innerWidth, innerHeight);
    cam.updateProjectionMatrix();
    renderer.render(scene, cam);

    // pins
    const pa = Math.max(0, Math.min(1, (spread - .75) * 4)) * (mobile() ? 0 : 1);
    pins.forEach(p => {
      if (!p.inst) return;
      p.inst.meshes[0].getWorldPosition(v3); v3.project(cam);
      const x = (v3.x * .5 + .5) * innerWidth, yy = (-v3.y * .5 + .5) * innerHeight;
      p.el.style.transform = 'translate(' + (x + 10) + 'px,' + (yy - 12) + 'px)'; p.el.style.opacity = pa;
    });
    $('#cue').style.opacity = y > 60 ? 0 : 1;
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  window.__landing = { big, small, cam };
})();

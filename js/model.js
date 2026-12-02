/* Shulker Box 3D model — built from the cut lists in the Build Guides (units: inches).
   Requires THREE r128 (global). Exposes window.Shulker. */
(function (global) {
  'use strict';
  const T = THREE;
  const MM = 25.4;
  const DENSITY = 600; // kg/m3, assumed for plywood (estimate)

  /* Caster: only diameter, load, material, set size come from the techtools.com.bd listing.
     Everything flagged est:true is a typical value for a 2 in swivel caster and must be confirmed. */
  const CASTER = {
    dia: 2.0, width: 0.8, height: 2.75, plateL: 2.0, plateW: 1.6,
    holeX: 1.5, holeZ: 1.1, offset: 0.55, inset: 2.5, loadKg: 200
  };
  const WH = CASTER.height;
  const HW = { clamp: .09, caster: .15, screws: .3 }; // kg each, estimates for steel latches / 2 in casters / fasteners

  /* ---------- helpers ---------- */
  function rng(seed) {
    return function () {
      seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function canvasTex(w, h, draw, srgb) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    const tx = new T.CanvasTexture(c);
    tx.wrapS = tx.wrapT = T.RepeatWrapping; tx.anisotropy = 8;
    if (srgb !== false) tx.encoding = T.sRGBEncoding;
    return tx;
  }

  /* ---------- procedural textures (cached) ---------- */
  const cache = {};
  /* Procedural wood: original, generated here (not a copy of any texture pack).
     Colour, normal and roughness maps come from one height field, so grain, pores and shine agree. */
  const WOODS = {
    ply:      { base: '#d9b87f', dark: '#9b6b36', light: '#efdcb2', kind: 'ply',   fine: 1.0 },
    birch:    { base: '#e8d3a6', dark: '#bd9358', light: '#f8edd2', kind: 'ply',   fine: 1.5 },
    pine:     { base: '#e0bb78', dark: '#b06a26', light: '#f3daa4', kind: 'solid', fine: .8, knots: 2 },
    mdf:      { base: '#b5915f', dark: '#9a794c', light: '#c9aa77', kind: 'mdf',   fine: 0 },
    teak:     { base: '#a56d38', dark: '#69391a', light: '#c58f50', kind: 'solid', fine: 1.2 },
    sal:      { base: '#7a4a2a', dark: '#43240f', light: '#9a6238', kind: 'solid', fine: 1.0 },
    mahogany: { base: '#8c4a31', dark: '#52241a', light: '#ae6c4e', kind: 'solid', fine: 1.3 },
    walnut:   { base: '#6c4934', dark: '#38210f', light: '#8c6448', kind: 'solid', fine: 1.1 }
  };
  const hexRGB = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const lerp = (a, b, t) => a + (b - a) * t, clamp01 = (v) => v < 0 ? 0 : v > 1 ? 1 : v;
  function hash(i, j, s) {
    let h = Math.imul(i, 374761393) ^ Math.imul(j, 668265263) ^ Math.imul(s, 1274126177);
    h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
  }
  function pn(x, y, px, py, s) { // periodic value noise
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    const x0 = ((xi % px) + px) % px, x1 = (x0 + 1) % px, y0 = ((yi % py) + py) % py, y1 = (y0 + 1) % py;
    const A = hash(x0, y0, s), B = hash(x1, y0, s), C = hash(x0, y1, s), D = hash(x1, y1, s);
    return A + (B - A) * u + (C - A) * v + (A - B - C + D) * u * v;
  }
  function tex(N, fillFn, srgb) {
    const c = document.createElement('canvas'); c.width = c.height = N;
    const g = c.getContext('2d'), id = g.createImageData(N, N); fillFn(id.data); g.putImageData(id, 0, 0);
    const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8;
    if (srgb) t.encoding = T.sRGBEncoding; return t;
  }
  function woodMaps(id, variant) {
    const key = 'w:' + id + ':' + variant; if (cache[key]) return cache[key];
    const W = WOODS[id], N = 512, seed = variant * 131 + id.length * 17 + id.charCodeAt(0);
    const c0 = hexRGB(W.base), c1 = hexRGB(W.dark), c2 = hexRGB(W.light);
    const col = new Uint8ClampedArray(N * N * 4), hgt = new Float32Array(N * N), rgh = new Float32Array(N * N);
    const knots = []; const kr = rng(seed + 9);
    for (let i = 0; i < (W.knots || 0); i++) knots.push([kr(), kr(), .035 + kr() * .035]);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const fx = x / N, fy = y / N, o = y * N + x;
      let tn, h, pore = 0;
      if (W.kind === 'mdf') {
        const a = pn(fx * 160, fy * 160, 160, 160, seed + 1), b = pn(fx * 300, fy * 300, 300, 300, seed + 2);
        tn = .5 + (a - .5) * .28 + (b - .5) * .2; h = a * .5 + b * .5;
      } else {
        const warp = pn(fx * 3, fy * 6, 3, 6, seed + 1) * .5 + pn(fx * 8, fy * 12, 8, 12, seed + 2) * .18;
        const band = pn(fx * 2, fy * 14 + warp, 2, 14, seed + 3);
        const streak = pn(fx * 6, fy * 64, 6, 64, seed + 4);
        const fib = pn(fx * 14, fy * 230, 14, 230, seed + 5);
        const fib2 = pn(fx * 30, fy * 440, 30, 440, seed + 6);
        const por = pn(fx * 70, fy * 320, 70, 320, seed + 7);
        tn = .5 + (band - .5) * .42 + (streak - .5) * .4 * W.fine + (fib - .5) * .46 + (fib2 - .5) * .28;
        if (W.kind === 'ply' && Math.abs(fy - .5) < .0025) tn -= .25; // veneer joint line
        if (por > .8) { pore = (por - .8) * 4; tn -= pore * .22; }
        for (const k of knots) {
          const dx = (fx - k[0] + 1.5) % 1 - .5, dy = ((fy - k[1] + 1.5) % 1 - .5) * 2.2, d = Math.sqrt(dx * dx + dy * dy);
          if (d < k[2]) { const q = clamp01(1 - d / k[2]); tn = lerp(tn, .12 + .1 * Math.sin(d * 420), q * .85); }
        }
        h = fib * .45 + fib2 * .3 + streak * .15 - pore * .9;
      }
      tn = clamp01(tn);
      const r = tn < .5 ? lerp(c1[0], c0[0], tn * 2) : lerp(c0[0], c2[0], (tn - .5) * 2);
      const g = tn < .5 ? lerp(c1[1], c0[1], tn * 2) : lerp(c0[1], c2[1], (tn - .5) * 2);
      const b = tn < .5 ? lerp(c1[2], c0[2], tn * 2) : lerp(c0[2], c2[2], (tn - .5) * 2);
      col[o * 4] = r; col[o * 4 + 1] = g; col[o * 4 + 2] = b; col[o * 4 + 3] = 255;
      hgt[o] = h; rgh[o] = .5 + (W.kind === 'mdf' ? .2 : (1 - tn) * .16 + pore * .12);
    }
    const K = W.kind === 'mdf' ? 1.2 : 3.2;
    const out = {
      map: tex(N, d => d.set(col), true),
      normal: tex(N, d => {
        for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
          const xl = hgt[y * N + (x + N - 1) % N], xr = hgt[y * N + (x + 1) % N], yu = hgt[((y + N - 1) % N) * N + x], yd = hgt[((y + 1) % N) * N + x];
          let nx = (xl - xr) * K, ny = (yd - yu) * K, nz = 1; const l = Math.sqrt(nx * nx + ny * ny + 1);
          const o = (y * N + x) * 4; d[o] = (nx / l * .5 + .5) * 255; d[o + 1] = (ny / l * .5 + .5) * 255; d[o + 2] = (nz / l * .5 + .5) * 255; d[o + 3] = 255;
        }
      }, false),
      rough: tex(N, d => { for (let i = 0; i < N * N; i++) { const v = clamp01(rgh[i]) * 255; d[i * 4] = v; d[i * 4 + 1] = v; d[i * 4 + 2] = v; d[i * 4 + 3] = 255; } }, false)
    };
    return (cache[key] = out);
  }
  function woodEdge(id) {
    const key = 'e:' + id; if (cache[key]) return cache[key];
    const W = WOODS[id];
    return (cache[key] = canvasTex(256, 128, (g, w, h) => {
      const r = rng(5 + id.length), c0 = W.base, c1 = W.dark, c2 = W.light;
      if (W.kind === 'ply') {
        const layers = 7, lh = h / layers;
        for (let i = 0; i < layers; i++) {
          g.fillStyle = i % 2 ? c1 : c2; g.fillRect(0, i * lh, w, lh);
          g.fillStyle = 'rgba(60,34,10,.5)'; g.fillRect(0, i * lh, w, 1.3);
        }
        g.globalAlpha = .35; g.fillStyle = c0; g.fillRect(0, 0, w, h); g.globalAlpha = 1;
      } else if (W.kind === 'mdf') {
        g.fillStyle = c0; g.fillRect(0, 0, w, h);
      } else {
        g.fillStyle = c0; g.fillRect(0, 0, w, h);
        for (let i = 0; i < 14; i++) { // end-grain growth rings seen from the side
          g.strokeStyle = 'rgba(40,22,8,' + (.12 + r() * .22) + ')'; g.lineWidth = .8 + r() * 1.4;
          const y = r() * h; g.beginPath(); g.moveTo(0, y);
          for (let x = 0; x <= w; x += 16) g.lineTo(x, y + Math.sin(x / w * 6.28 * (1 + Math.floor(r() * 2)) + i) * 3);
          g.stroke();
        }
      }
      for (let i = 0; i < 1100; i++) {
        g.fillStyle = (r() < .5 ? 'rgba(40,22,8,' : 'rgba(255,240,210,') + (r() * .2) + ')'; g.fillRect(r() * w, r() * h, 1 + r() * 4, 1);
      }
    }));
  }
  function noiseTex(name, base, spread, speck, w, h, streak) {
    if (cache[name]) return cache[name];
    return (cache[name] = canvasTex(256, 256, (g, W, H) => {
      const r = rng(name.length * 31);
      g.fillStyle = base; g.fillRect(0, 0, W, H);
      for (let i = 0; i < speck; i++) {
        const a = r() * spread;
        g.fillStyle = r() < .5 ? 'rgba(255,255,255,' + a + ')' : 'rgba(0,0,0,' + a + ')';
        g.fillRect(r() * W, r() * H, streak ? 8 + r() * 30 : 1 + r() * 2, 1 + r() * (streak ? 0.6 : 2));
      }
    }));
  }
  /* Original purple pixel finish (not a copy of any game asset) */
  function pixelTex(name, base, spreadL, seed, streaks) {
    if (cache[name]) return cache[name];
    const tx = canvasTex(32, 32, (g, w, h) => {
      const r = rng(seed), c = new T.Color(base);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const l = (r() - .5) * spreadL, col = c.clone().offsetHSL(0, 0, l);
        g.fillStyle = '#' + col.getHexString(); g.fillRect(x, y, 1, 1);
      }
      for (let i = 0; i < streaks; i++) { // lighter diagonal glints
        const x = Math.floor(r() * w), y = Math.floor(r() * h), n = 2 + Math.floor(r() * 4);
        g.fillStyle = 'rgba(255,230,255,.22)';
        for (let k = 0; k < n; k++) g.fillRect((x + k) % w, (y + k) % h, 1, 1);
      }
    });
    tx.magFilter = T.NearestFilter; tx.minFilter = T.NearestFilter; tx.generateMipmaps = false;
    return (cache[name] = tx);
  }
  function makeEnv(renderer) {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 512;
    const g = c.getContext('2d');
    const gr = g.createLinearGradient(0, 0, 0, 512);
    gr.addColorStop(0, '#a9aeb8'); gr.addColorStop(.5, '#e6e3dc'); gr.addColorStop(.52, '#8a867f'); gr.addColorStop(1, '#4a4743');
    g.fillStyle = gr; g.fillRect(0, 0, 1024, 512);
    g.filter = 'blur(14px)';
    [[120, 80, 220, 70], [520, 50, 260, 60], [820, 110, 150, 90], [330, 150, 120, 40]].forEach(b => {
      g.fillStyle = 'rgba(255,255,255,.95)'; g.fillRect(b[0], b[1], b[2], b[3]);
    });
    g.filter = 'none';
    const tex = new T.CanvasTexture(c); tex.mapping = T.EquirectangularReflectionMapping; tex.encoding = T.sRGBEncoding;
    const pm = new T.PMREMGenerator(renderer);
    const env = pm.fromEquirectangular(tex).texture;
    tex.dispose(); pm.dispose();
    return env;
  }

  /* ---------- part info (from the cut list) ---------- */
  function info(S) {
    const t = .5, lt = .2, lid = S - 5.5, mm = v => Math.round(v * MM * 10) / 10;
    const mk = (o) => Object.assign({ unit: 'in' }, o, {
      dimsMM: o.dims.map(mm), vol: o.dims[0] * o.dims[1] * o.dims[2],
      kg: o.dims[0] * o.dims[1] * o.dims[2] * 0.000016387 * DENSITY
    });
    return {
      A: mk({ letter: 'A', title: 'Top and bottom boards', dims: [S, S, t], qty: 2, instance: '',
        material: 'Wood board, 0.5 in (12.7 mm)', where: 'Lid top and tray bottom',
        role: 'The tray bottom carries the platform, the load and the casters. The lid top closes the box.',
        notes: ['Outer faces line up flush with the panels: ' + S + ' in square.', 'The four casters bolt to the underside of the tray bottom.'] }),
      B: mk({ letter: 'B', title: 'Lid panels · left and right', dims: [lid, S, t], qty: 2,
        material: 'Wood board, 0.5 in (12.7 mm)', where: 'Lid, left and right sides',
        role: 'Run the full ' + S + ' in depth. The front and back lid panels fit between them.',
        notes: ['Lid is ' + (S - 5) + ' in tall in total (' + lid + ' in panel + 0.5 in top board).'] }),
      C: mk({ letter: 'C', title: 'Lid panels · front and back', dims: [lid, S - 1, t], qty: 2,
        material: 'Wood board, 0.5 in (12.7 mm)', where: 'Lid, front and back sides',
        role: 'Fit between the left and right lid panels.',
        notes: ['Lid inside width = ' + (S - 1) + ' in, which slides over the lip.'] }),
      D: mk({ letter: 'D', title: 'Tray panels · left and right', dims: [4.5, S, t], qty: 2,
        material: 'Wood board, 0.5 in (12.7 mm)', where: 'Tray, left and right sides',
        role: 'Run the full ' + S + ' in depth. Carry the clamp catches.', notes: ['Tray is 5 in tall (4.5 in panel + 0.5 in bottom board).'] }),
      E: mk({ letter: 'E', title: 'Tray panels · front and back', dims: [4.5, S - 1, t], qty: 2,
        material: 'Wood board, 0.5 in (12.7 mm)', where: 'Tray, front and back sides',
        role: 'Fit between the left and right tray panels.', notes: ['Tray inside width = ' + (S - 1) + ' in, equal to the lip outside width.'] }),
      F: mk({ letter: 'F', title: 'Lip panels · left and right', dims: [6.5, S - 1, lt], qty: 2,
        material: 'Inside lip panel, 0.2 in (5.1 mm). Material not stated in guide.', where: 'Inside the tray, left and right',
        role: 'Stands 2 in above the tray rim so the lid slides down over it and stays located.',
        notes: ['Sand about 1/16 in off the lip edges so the lid slides on easily.'] }),
      G: mk({ letter: 'G', title: 'Lip panels · front and back', dims: [6.5, S - 1.4, lt], qty: 2,
        material: 'Inside lip panel, 0.2 in (5.1 mm). Material not stated in guide.', where: 'Inside the tray, front and back',
        role: 'Close the lip between F panels.', notes: ['Lip inside width = ' + (S - 1.4) + ' in, equal to the platform.'] }),
      H: mk({ letter: 'H', title: 'Inside platform board', dims: [S - 1.4, S - 1.4, t], qty: 1,
        material: 'Wood board, 0.5 in (12.7 mm)', where: 'Inside the lip, resting on the tray bottom',
        role: 'The floor of the usable space.', notes: ['Sand about 1/16 in off the platform edges so it drops in.', 'Usable interior is about ' + (S - 1.4) + ' × ' + (S - 1.4) + ' × ' + (S - 1.5) + ' in.'] })
    };
  }
  function totals(S, density) {
    const I = info(S), d = density || DENSITY; let kg = 0, n = 0;
    Object.values(I).forEach(p => { kg += p.vol * 0.000016387 * d * p.qty; n += p.qty; });
    const iw = S - 1.4, ih = S - 1.5, litres = iw * iw * ih * 0.016387;
    const clampQty = S > 20 ? 8 : 4, clampsKg = clampQty * HW.clamp, castersKg = 4 * HW.caster, screwsKg = HW.screws;
    return { pieces: n, panelsKg: kg, kg: kg + clampsKg + castersKg + screwsKg, clampQty, clampsKg, castersKg, screwsKg, litres, iw, ih, totalH: S + WH };
  }

  /* ---------- the model ---------- */
  function build(S, opts) {
    opts = opts || {};
    const t = .5, lt = .2, u = S / 26;
    const root = new T.Group(), boxG = new T.Group(), wheelsG = new T.Group();
    boxG.position.y = WH; wheelsG.position.y = WH;
    root.add(boxG, wheelsG);
    const insts = [], mats = [], levers = [], casters = [], pickables = [];
    const INFO = info(S);
    const rnd = rng(S * 7);

    function mat(o, flat) {
      const m = new T.MeshStandardMaterial(o);
      m.userData.full = { map: o.map || null, bump: o.bumpMap || null, normal: null, rough: null, roughness: m.roughness, color: m.color.clone() };
      m.userData.flat = new T.Color(flat);
      m.userData.orig = { full: Object.assign({}, m.userData.full, { color: m.color.clone() }), flat: new T.Color(flat), rough: m.roughness, metal: m.metalness };
      mats.push(m); return m;
    }
    const steelTex = noiseTex('steel', '#c5c9ce', .18, 1600, 256, 256, true);
    const steel = () => mat({ color: 0xffffff, map: steelTex, metalness: 1, roughness: .32 }, 0xb9bec4);
    const darkSteel = () => mat({ color: 0x4a4d52, metalness: .9, roughness: .45 }, 0x555555);
    const tire = () => mat({ color: 0x232325, roughness: .88, metalness: 0, map: noiseTex('tire', '#2a2a2c', .15, 900, 256, 256, false) }, 0x333333);

    function planarUV(geo, dims, thickAxis, off, edgeMode) {
      const pos = geo.attributes.position, nor = geo.attributes.normal, uv = geo.attributes.uv;
      for (let i = 0; i < pos.count; i++) {
        const c = [pos.getX(i) + dims[0] / 2, pos.getY(i) + dims[1] / 2, pos.getZ(i) + dims[2] / 2];
        const ax = Math.abs(nor.getX(i)) > .5 ? 0 : Math.abs(nor.getY(i)) > .5 ? 1 : 2;
        if (ax === thickAxis || !edgeMode) {
          const a = [0, 1, 2].filter(q => q !== ax);
          uv.setXY(i, (c[a[0]] + off[0]) / 16, (c[a[1]] + off[1]) / 16);
        } else {
          const other = [0, 1, 2].find(q => q !== ax && q !== thickAxis);
          uv.setXY(i, (c[other] + off[0]) / 16, c[thickAxis] / t);
        }
      }
    }
    function box(w, h, d, m, x, y, z, parent) {
      const me = new T.Mesh(new T.BoxGeometry(w, h, d), m);
      me.position.set(x, y, z); me.castShadow = me.receiveShadow = true;
      if (parent) parent.add(me); return me;
    }
    function cyl(r, h, m, x, y, z, parent, rx, rz, seg) {
      const me = new T.Mesh(new T.CylinderGeometry(r, r, h, seg || 24), m);
      me.position.set(x, y, z); if (rx) me.rotation.x = rx; if (rz) me.rotation.z = rz;
      me.castShadow = me.receiveShadow = true; if (parent) parent.add(me); return me;
    }
    function tag(obj, inst) {
      obj.traverse(o => { if (o.isMesh) { o.userData.inst = inst; inst.meshes.push(o); pickables.push(o); } });
    }

    /* panels */
    const defs = [
      ['A', 'Tray bottom board', 'base', 0, S, 0, t, 0, S, 1, [0, 0, 0]],
      ['D', 'Tray panel · left', 'tray', 0, t, t, 5, 0, S, 0, [-7, 2, 0]],
      ['D', 'Tray panel · right', 'tray', S - t, S, t, 5, 0, S, 0, [7, 2, 0]],
      ['E', 'Tray panel · front', 'tray', t, S - t, t, 5, 0, t, 2, [0, 2, -7]],
      ['E', 'Tray panel · back', 'tray', t, S - t, t, 5, S - t, S, 2, [0, 2, 7]],
      ['F', 'Lip panel · left', 'lip', t, t + lt, t, 7, t, S - t, 0, [-4.5, 9.5, 0]],
      ['F', 'Lip panel · right', 'lip', S - t - lt, S - t, t, 7, t, S - t, 0, [4.5, 9.5, 0]],
      ['G', 'Lip panel · front', 'lip', t + lt, S - t - lt, t, 7, t, t + lt, 2, [0, 9.5, -4.5]],
      ['G', 'Lip panel · back', 'lip', t + lt, S - t - lt, t, 7, S - t - lt, S - t, 2, [0, 9.5, 4.5]],
      ['H', 'Inside platform', 'plat', t + lt, S - t - lt, t, 2 * t, t + lt, S - t - lt, 1, [0, 5, 0]],
      ['B', 'Lid panel · left', 'lid', 0, t, 5, S - t, 0, S, 0, [-7, 2, 0]],
      ['B', 'Lid panel · right', 'lid', S - t, S, 5, S - t, 0, S, 0, [7, 2, 0]],
      ['C', 'Lid panel · front', 'lid', t, S - t, 5, S - t, 0, t, 2, [0, 2, -7]],
      ['C', 'Lid panel · back', 'lid', t, S - t, 5, S - t, S - t, S, 2, [0, 2, 7]],
      ['A', 'Lid top board', 'lid', 0, S, S - t, S, 0, S, 1, [0, 15, 0]]
    ];
    const byName = {};
    defs.forEach((d, i) => {
      const [key, name, grp, x0, x1, y0, y1, z0, z1, ta, off] = d;
      const dims = [x1 - x0, y1 - y0, z1 - z0];
      const geo = new T.BoxGeometry(dims[0], dims[1], dims[2]);
      const variant = Math.floor(rnd() * 4);
      const offs = [rnd() * 16, rnd() * 16];
      planarUV(geo, dims, ta, offs, grp !== 'lip' && grp !== 'plat');
      let ms;
      const tint = new T.Color().setHSL(.09, .1, .9 + rnd() * .1);
      if (grp === 'lip') {
        const m = mat({ color: 0xffffff, map: noiseTex('lip', '#3f6bd1', .1, 1200, 256, 256, false), roughness: .5, metalness: .02 }, 0x7ba0e0);
        m.userData.role = 'lip'; ms = [m, m];
      } else if (grp === 'plat') {
        const m = mat({ color: 0xffffff, map: noiseTex('felt', '#78a38b', .22, 3200, 256, 256, false), roughness: .95 }, 0xafd1bf);
        ms = [m, m];
      } else {
        const face = mat({ color: tint, roughness: 1, metalness: 0, normalScale: new T.Vector2(.9, .9) }, 0xddb98c);
        const edge = mat({ color: 0xffffff, roughness: .75 }, 0xc4986a);
        face.userData.variant = variant; face.userData.tint = tint.clone();
        face.userData.role = 'face'; edge.userData.role = 'edge'; face.userData.grp = edge.userData.grp = grp;
        ms = [face, edge];
      }
      // BoxGeometry groups: +x,-x,+y,-y,+z,-z ; material 0 = broad face, 1 = edge
      geo.groups.forEach((g, gi) => { g.materialIndex = (Math.floor(gi / 2) === ta) ? 0 : 1; });
      const mesh = new T.Mesh(geo, ms);
      mesh.position.set((x0 + x1) / 2 - S / 2, (y0 + y1) / 2, (z0 + z1) / 2 - S / 2);
      mesh.castShadow = mesh.receiveShadow = true;
      const node = new T.Group(); node.add(mesh); boxG.add(node);
      const inst = { id: key + '-' + i, key, name, grp, node, meshes: [], off, kind: 'panel' };
      tag(mesh, inst); insts.push(inst); byName[name] = inst;
    });

    /* clamps (proposed hardware — not in the folder) */
    function clampHalves() {
      const lid = new T.Group(), tray = new T.Group();
      const s = steel(), d = darkSteel();
      box(1.0, 2.0, .08, s, 0, 6.35, .04, lid);
      [[-.32, 5.65], [.32, 5.65], [-.32, 7.0], [.32, 7.0]].forEach(p => cyl(.07, .05, d, p[0], p[1], .1, lid, Math.PI / 2));
      box(.08, .5, .3, s, -.46, 6.9, .2, lid); box(.08, .5, .3, s, .46, 6.9, .2, lid);
      const lever = new T.Group(); lever.position.set(0, 6.9, .22); lid.add(lever);
      box(.8, 1.9, .1, s, 0, -.95, .03, lever);
      box(.8, .16, .2, d, 0, -1.9, .1, lever); // grip lip
      const link = new T.Group(); link.position.set(0, -1.1, 0); lever.add(link);
      box(.05, 2.4, .05, d, -.26, -1.2, 0, link); box(.05, 2.4, .05, d, .26, -1.2, 0, link);
      box(.58, .07, .1, d, 0, -2.4, 0, link);
      box(.9, 1.4, .08, s, 0, 3.4, .04, tray);
      box(.7, .09, .22, s, 0, 3.0, .15, tray);
      [[-.3, 2.9], [.3, 2.9], [-.3, 3.9], [.3, 3.9]].forEach(p => cyl(.06, .05, d, p[0], p[1], .1, tray, Math.PI / 2));
      return { lid, tray, lever };
    }
    const faces = [
      { n: 'left', rot: -Math.PI / 2, pos: l => [-S / 2, l - S / 2], lidP: 'Lid panel · left', trayP: 'Tray panel · left' },
      { n: 'right', rot: Math.PI / 2, pos: l => [S / 2, l - S / 2], lidP: 'Lid panel · right', trayP: 'Tray panel · right' },
      { n: 'front', rot: Math.PI, pos: l => [l - S / 2, -S / 2], lidP: 'Lid panel · front', trayP: 'Tray panel · front' },
      { n: 'back', rot: 0, pos: l => [l - S / 2, S / 2], lidP: 'Lid panel · back', trayP: 'Tray panel · back' }
    ];
    const lats = S > 20 ? [S * .3, S * .7] : [S / 2];
    let ci = 0;
    faces.forEach(f => lats.forEach(l => {
      const h = clampHalves(); const p = f.pos(l);
      [h.lid, h.tray].forEach(gr => { gr.position.set(p[0], 0, p[1]); gr.rotation.y = f.rot; });
      byName[f.lidP].node.add(h.lid); byName[f.trayP].node.add(h.tray);
      const inst = { id: 'clamp-' + (++ci), key: 'clamp', name: 'Clamp ' + ci + ' · ' + f.n, meshes: [], kind: 'clamp', grp: 'hw' };
      tag(h.lid, inst); tag(h.tray, inst); insts.push(inst); levers.push(h.lever);
    }));

    /* casters */
    function makeCaster(braked) {
      const g = new T.Group(), sw = new T.Group(); g.add(sw);
      const s = steel(), d = darkSteel(), tr = tire();
      box(CASTER.plateL, .09, CASTER.plateW, d, 0, -.045, 0, g);
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(p => {
        cyl(.15, .05, s, p[0] * CASTER.holeX / 2, -.115, p[1] * CASTER.holeZ / 2, g);
        cyl(.07, .02, darkSteel(), p[0] * CASTER.holeX / 2, -.14, p[1] * CASTER.holeZ / 2, g);
      });
      cyl(.62, .1, s, 0, -.14, 0, sw);
      box(1.0, .06, 1.3, d, 0, -.22, CASTER.offset, sw);
      [-1, 1].forEach(sd => box(.05, 1.9, 1.3, d, sd * .47, -1.15, CASTER.offset, sw));
      const wheel = new T.Group(); wheel.position.set(0, -(WH - CASTER.dia / 2), CASTER.offset); sw.add(wheel);
      cyl(CASTER.dia / 2, CASTER.width, tr, 0, 0, 0, wheel, 0, Math.PI / 2, 40);
      cyl(.5, CASTER.width + .04, s, 0, 0, 0, wheel, 0, Math.PI / 2, 24);
      cyl(.11, 1.1, d, 0, 0, 0, wheel, 0, Math.PI / 2, 12);
      for (let k = 0; k < 6; k++) { // spokes-ish marks on hub so rolling is visible
        const a = k / 6 * Math.PI * 2;
        box(.045, .5, .045, d, 0, 0, 0, wheel).rotation.x = a;
        wheel.children[wheel.children.length - 1].position.set(.43, 0, 0);
      }
      if (braked) box(.56, .07, .95, d, 0, -(WH - CASTER.dia / 2) + 1.08, CASTER.offset + .12, sw); // brake pedal above the tire
      return { g, wheel, braked };
    }
    const ci2 = CASTER.inset, cpos = [[ci2, ci2, 'front-left'], [S - ci2, ci2, 'front-right'], [ci2, S - ci2, 'back-left'], [S - ci2, S - ci2, 'back-right']];
    cpos.forEach((c, i) => {
      const braked = i < 2; // two braked casters per set (listing); placed on the front pair
      const mk = makeCaster(braked);
      mk.g.position.set(c[0] - S / 2, 0, c[1] - S / 2); mk.base = mk.g.position.clone();
      wheelsG.add(mk.g);
      const inst = { id: 'caster-' + i, key: 'caster', name: 'Caster · ' + c[2] + (braked ? ' (with brake)' : ''), meshes: [], kind: 'caster', grp: 'wheel', braked };
      tag(mk.g, inst); insts.push(inst); casters.push(mk);
    });

    /* weld-nuts: black M5 nut (8 mm across flats, 4 mm high, estimates) with 4 welded blades, set flush in the top face of the inside platform board (H).
       They float up out of the platform in the exploded view. */
    const NUT = { af: 8 / 25.4, h: 4 / 25.4, blade: .09, float: 5, hit: 1.0 };
    const baseNode = byName['Inside platform'].node;
    const nutMat = mat({ color: 0x050505, roughness: .42, metalness: .4 }, 0x111111);
    const nutHoleMat = mat({ color: 0x8a8a8a, roughness: .5, metalness: .6 }, 0x888888);
    const discMat = new T.MeshBasicMaterial({ color: 0x0b0b0b });
    const guideMat = new T.LineBasicMaterial({ color: 0xff9a2e, transparent: true, opacity: .55 });
    const nutGroups = [], nutOutlines = [], nutGuides = [], nutDiscs = [];
    let ni = 0;
    cpos.forEach(c => [-1, 1].forEach(sx => [-1, 1].forEach(sz => {
      const x0 = c[0] - S / 2 + sx * CASTER.holeX / 2, z0 = c[1] - S / 2 + sz * CASTER.holeZ / 2, y0 = 2 * t - NUT.h / 2 + .006;
      const g = new T.Group();
      const hex = new T.Mesh(new T.CylinderGeometry(NUT.af / Math.sqrt(3), NUT.af / Math.sqrt(3), NUT.h, 6), nutMat);
      hex.rotation.y = Math.PI / 6; hex.castShadow = hex.receiveShadow = true; g.add(hex);
      const hole = new T.Mesh(new T.CylinderGeometry(.075, .075, NUT.h + .01, 16), nutHoleMat);
      hole.position.y = .003; g.add(hole);
      for (let k = 0; k < 4; k++) {
        const bl = new T.Mesh(new T.BoxGeometry(NUT.blade, NUT.h + .06, .035), nutMat);
        const an = k * Math.PI / 2;
        bl.position.set(Math.cos(an) * (NUT.af / 2 + NUT.blade / 2), -.03, Math.sin(an) * (NUT.af / 2 + NUT.blade / 2));
        bl.rotation.y = -an; bl.castShadow = true; g.add(bl);
      }
      // large invisible click box (about 1 in square) so a nut is easy to hit
      const hit = new T.Mesh(new T.BoxGeometry(NUT.hit, NUT.hit, NUT.hit), new T.MeshStandardMaterial({ transparent: true, opacity: 0, depthWrite: false, colorWrite: false }));
      hit.position.y = .25; hit.userData.isHit = true; g.add(hit);
      const ol = new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(NUT.hit, NUT.hit, NUT.hit)), new T.LineBasicMaterial({ color: 0xff9a2e, transparent: true, opacity: .8 }));
      ol.position.y = .25; ol.visible = false; g.add(ol); nutOutlines.push(ol);
      g.position.set(x0, y0, z0); g.userData.baseY = y0; baseNode.add(g); nutGroups.push(g);
      const disc = new T.Mesh(new T.CylinderGeometry(.19, .19, .004, 20), discMat); disc.position.set(x0, 2 * t + .004, z0); disc.visible = false; baseNode.add(disc); nutDiscs.push(disc);
      const gl = new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(0, 0, 0), new T.Vector3(0, 1, 0)]), guideMat);
      gl.position.set(x0, 2 * t, z0); gl.visible = false; baseNode.add(gl); nutGuides.push(gl);
      const inst = { id: 'nut-' + (++ni), key: 'nut', name: 'Weld-nut ' + ni + ' · ' + c[2], meshes: [], kind: 'nut', grp: 'hw' };
      tag(g, inst); insts.push(inst);
    })));

    /* state */
    const state = { lift: 0, spread: 0, wheelDrop: 0, clamp: 0, spin: 0, swivel: 0, nutFloat: 0 };
    const K = 1.15;
    function setState(s) {
      Object.assign(state, s);
      const L = state.lift * .72 * S, sp = state.spread * u * K;
      insts.forEach(p => {
        if (!p.node) return;
        let x = p.off[0] * sp, y = p.off[1] * sp, z = p.off[2] * sp;
        if (p.grp === 'lid') y += L;
        p.node.position.set(x, y, z);
      });
      const nf = state.nutFloat, showOl = opts.outlines !== false && nf > .3;
      nutGroups.forEach((g, i) => {
        g.position.y = g.userData.baseY + nf * NUT.float;
        nutOutlines[i].visible = showOl; nutDiscs[i].visible = nf > .05;
        nutGuides[i].visible = nf > .05; nutGuides[i].scale.y = Math.max(.001, nf * NUT.float);
      });
      levers.forEach(l => { l.rotation.x = -Math.min(1, state.clamp) * 1.95; });
      wheelsG.position.y = WH - state.wheelDrop * 7;
      casters.forEach(c => {
        c.g.position.set(c.base.x * (1 + .5 * state.wheelDrop), 0, c.base.z * (1 + .5 * state.wheelDrop));
        c.wheel.rotation.x = state.spin;
        c.g.children[0].rotation.y = state.swivel;
      });
    }
    let texOn = true, finish = 'wood', woodId = opts.wood || 'ply';
    function setTextures(on) {
      texOn = on;
      mats.forEach(m => {
        const f = m.userData.full;
        if (on) { m.map = f.map; m.bumpMap = f.bump; m.normalMap = f.normal; m.roughnessMap = f.rough; m.color.copy(f.color); m.roughness = f.roughness; }
        else { m.map = null; m.bumpMap = null; m.normalMap = null; m.roughnessMap = null; m.color.copy(m.userData.flat); m.roughness = f.rough ? .6 : f.roughness; }
        m.needsUpdate = true;
      });
    }
    function applySkin() {
      mats.forEach(m => {
        const role = m.userData.role; if (!role) return;
        const o = m.userData.orig, W = WOODS[woodId];
        if (finish === 'shulker') {
          let map, flat;
          if (role === 'face') { const lid = m.userData.grp === 'lid'; map = pixelTex(lid ? 'sk-lid' : 'sk-tray', lid ? '#8a4fb0' : '#b085cf', .16, lid ? 3 : 8, 26); flat = lid ? 0x8a4fb0 : 0xb085cf; }
          else if (role === 'edge') { map = pixelTex('sk-edge', '#6a3a8c', .12, 21, 8); flat = 0x6a3a8c; }
          else { map = pixelTex('sk-lip', '#e2cdf2', .1, 5, 10); flat = 0xe2cdf2; }
          m.userData.full = { map, bump: null, normal: null, rough: null, roughness: .55, color: new T.Color(0xffffff) }; m.userData.flat = new T.Color(flat);
          m.metalness = .05;
        } else if (role === 'face') {
          const wm = woodMaps(woodId, m.userData.variant);
          m.userData.full = { map: wm.map, bump: null, normal: wm.normal, rough: wm.rough, roughness: 1, color: m.userData.tint.clone() };
          m.userData.flat = new T.Color(W.base); m.metalness = 0;
        } else if (role === 'edge') {
          m.userData.full = { map: woodEdge(woodId), bump: null, normal: null, rough: null, roughness: .75, color: new T.Color(0xffffff) };
          m.userData.flat = new T.Color(W.dark); m.metalness = 0;
        } else { m.userData.full = o.full; m.userData.flat = o.flat; m.metalness = o.metal; }
      });
      setTextures(texOn);
    }
    function setFinish(f) { finish = f; applySkin(); }
    function setWood(id) { if (WOODS[id]) { woodId = id; applySkin(); } }
    applySkin();
    const hl = new T.Color(0xff9a2e);
    function highlight(pred, strength) {
      insts.forEach(p => {
        const on = pred && pred(p);
        p.meshes.forEach(me => (Array.isArray(me.material) ? me.material : [me.material]).forEach(m => {
          m.emissive.copy(on ? hl : new T.Color(0)); m.emissiveIntensity = on ? (strength || .45) : 0;
        }));
      });
    }
    setState({});
    return { root, boxG, wheelsG, insts, pickables, setState, setTextures, setFinish, setWood, highlight, state, S, info: INFO, totals: totals(S), casters };
  }

  global.Shulker = { WOODS, HW, build, info, totals, makeEnv, CASTER, WH, DENSITY, MM };
})(window);

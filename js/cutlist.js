/* Cut list page: both boxes, live weights from the chosen wood. */
(function () {
  'use strict';
  const SH = window.Shulker, X = window.SITE, t = X.t, r = X.r, tag = X.tag;
  const BOXES = [{ id: 'box', S: 18, href: 'shulker-box.html' }, { id: 'xl', S: 26, href: 'shulker-box-xl.html' }];
  const IN = ' ' + t('u.in'), KG = ' ' + t('u.kg');
  document.body.className = 'page';
  document.body.innerHTML = '<nav id="nav"></nav><section class="section"><div class="eyebrow">' + t('cp.eye') + '</div><h2>' + t('cp.h') + '</h2><p class="lead">' + t('cp.lead') + '</p>' +
    '<div id="woodctl"></div><div class="pn" style="margin-top:18px"><button class="btn ghost" id="prn">' + t('cp.print') + '</button></div>' +
    '<div class="cutgrid" id="grid"></div><p class="lead" style="margin-top:22px;font-size:14px">' + t('cp.note') + '</p>' +
    '<div class="legend">' + t('legend', { guide: tag('guide'), listing: tag('listing'), est: tag('est'), proposed: tag('proposed') }) + '</div></section>';
  X.mountNav(document.getElementById('nav'), 'cutlist.html', []);
  X.woodControls(document.getElementById('woodctl'));
  document.getElementById('prn').onclick = () => window.print();
  function card(b) {
    const INFO = SH.info(b.S), T0 = X.totals(b.S), d = X.wood.density; let a05 = 0, a02 = 0;
    const rows = Object.keys(INFO).map(k => {
      const p = INFO[k], area = p.dims[0] * p.dims[1] * p.qty; if (p.dims[2] > .3) a05 += area; else a02 += area;
      const each = p.vol * 0.000016387 * d;
      return '<tr><td><a class="badge" style="min-width:26px;height:26px;font-size:13px" href="' + b.href + '?part=' + k + '">' + p.letter + '</a></td><td>' + t('p.' + k + '.title') + '</td><td>' + p.dims[0] + ' × ' + p.dims[1] + '</td><td>' + p.dims[2] + '</td><td>' + p.qty + '</td><td>' + r(each, 2) + '</td><td>' + r(each * p.qty, 2) + '</td></tr>';
    }).join('');
    const ft = v => r(v / 144, 2), m2 = v => r(v * 0.00064516, 3);
    return '<div class="cutcard"><h3>' + t('nav.' + b.id) + '</h3><div class="meta">' + b.S + ' × ' + b.S + ' × ' + b.S + IN + ' · ' + t('cp.pieces', { n: T0.pieces }) + '</div>' +
      '<div style="overflow:auto"><table><thead><tr><th>' + t('th.part') + '</th><th>' + t('th.piece') + '</th><th>' + t('cp.size') + '</th><th>' + t('u.in') + '</th><th>' + t('th.qty') + '</th><th>' + t('th.kg') + '</th><th>' + t('cp.sub') + '</th></tr></thead><tbody>' + rows +
      '<tr class="tot"><td colspan="4">' + t('cp.panels') + '</td><td>' + T0.pieces + '</td><td></td><td>' + r(T0.panelsKg, 2) + '</td></tr>' +
      '<tr class="tot"><td colspan="6">' + t('wt.total') + ' ' + tag('est') + '</td><td>' + r(T0.kg, 1) + '</td></tr></tbody></table></div>' +
      '<div class="meta" style="margin-top:12px"><b>' + t('cp.area') + '</b><br>' + t('cp.a05') + ': ' + t('cp.areav', { ft: ft(a05), m: m2(a05) }) + '<br>' + t('cp.a02') + ': ' + t('cp.areav', { ft: ft(a02), m: m2(a02) }) + '</div>' +
      '<a class="go" href="' + b.href + '">' + t('cp.open') + ' →</a></div>';
  }
  function render() { const g = document.getElementById('grid'); g.innerHTML = BOXES.map(card).join(''); X.loc(g); }
  X.onWood(render); render(); X.loc(document.body);
})();

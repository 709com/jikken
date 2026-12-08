// このファイルは、二番窓口「文京区パズル」です。
// ピースを、指で地図の正しい場所へ運びます。4つの段階：1ピース（区の形の板）／4ピース／町名（19）／小中学校（30校。場所に印を置く）。
// 形は data/machi.js（国の統計の境界データを加工）、学校の場所は data/gakko.js。はまると、光って、少し震えて、カチッと鳴ります。
// 記録は保存も送信もしません。
(function () {
  'use strict';
  var M = self.BK_MACHI, root, api, h, st, G = null, AC = null;
  var TRAY = 470;
  // 4ピース：区の形を、でっぱりのある線で4つに切り分ける（切り方は、このパズルのための自作。行政の区分ではありません）
  var FOUR = [
    { name: '北西のかけら', label: '北西', c: [300, 300], clip: 'M-100,-100 L520,-100 L520,190 A40,40 0 0 1 520,270 L520,430 L320,430 A40,40 0 0 0 240,430 L-100,430 Z' },
    { name: '北東のかけら', label: '北東', c: [720, 260], clip: 'M520,-100 L1100,-100 L1100,430 L800,430 A40,40 0 0 1 720,430 L520,430 L520,270 A40,40 0 0 0 520,190 Z' },
    { name: '南西のかけら', label: '南西', c: [330, 570], clip: 'M-100,430 L240,430 A40,40 0 0 1 320,430 L520,430 L520,590 A40,40 0 0 0 520,670 L520,1000 L-100,1000 Z' },
    { name: '南東のかけら', label: '南東', c: [760, 610], clip: 'M520,430 L720,430 A40,40 0 0 0 800,430 L1100,430 L1100,1000 L520,1000 L520,670 A40,40 0 0 1 520,590 Z' }
  ];
  var LEVELS = {
    ku: { label: '1ピース', pieces: function () { return [M.ku]; }, tol: 60, font: 60, q: 'この区は、どこ？',
      note: '文京区の形の板に、文京区を1枚はめます。まずは、ここから。' },
    four: { label: '4ピース', pieces: function () { return FOUR; }, tol: 60, font: 44, q: 'このかけらは、どこ？',
      note: '文京区を4つに切り分けました。切り方はパズル用で、行政の区分ではありません。' },
    town: { label: '町名19', pieces: function () { return M.towns; }, tol: 55, font: 32, q: 'この町は、どこ？', hint: true,
      note: '19の町を、正しい場所へ。' },
    gakko: { label: '学校30', pieces: function () { return M.sho.concat(M.chu); }, tol: 48, font: 21, q: 'この学校は、どこ？', hint: true, ghost: true,
      note: '区立の小学校20校と中学校10校を、建っている場所へ。町の名前を手がかりにどうぞ。' }
  };
  function setKids(el) { el.replaceChildren.apply(el, [].slice.call(arguments, 1).filter(Boolean)); }
  function svgEl(tag, attrs) {
    var e = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    for (var i = 2; i < arguments.length; i++) [].concat(arguments[i]).forEach(function (x) { e.append(x); });
    return e;
  }
  function stop() { if (G) { clearInterval(G.tick); G = null; } }
  function cut(t, cls) { // 区の形を、切り分けの線で切り抜いた1かけら
    var id = 'pzq' + FOUR.indexOf(t);
    return [svgEl('path', { d: M.ku.d, 'clip-path': 'url(#' + id + ')', class: cls + ' pz-hit pin on' }),
      svgEl('path', { d: t.clip, 'clip-path': 'url(#pzku)', class: 'pz-cut' })];
  }
  function shapes(t) { // ピースの絵。町は面、学校は校舎の印
    if (t.clip) return cut(t, 'pz-shape');
    if (t.d) return [svgEl('path', { d: t.d, class: 'pz-hit' }), svgEl('path', { d: t.d, class: 'pz-shape' })];
    var x = t.c[0], y = t.c[1];
    return [svgEl('circle', { cx: x, cy: y, r: 75, class: 'pz-hit pin' }),
      svgEl('path', { class: 'pz-shape', d: 'M' + (x - 30) + ' ' + (y + 22) + ' V' + (y - 8) + ' L' + x + ' ' + (y - 30) + ' L' + (x + 30) + ' ' + (y - 8) + ' V' + (y + 22) + ' Z' }),
      svgEl('path', { class: 'pz-flag', d: 'M' + x + ' ' + (y - 30) + ' V' + (y - 58) + ' h20 v12 h-20' }),
      svgEl('circle', { cx: x, cy: y, r: 5, class: 'pz-aim' })];
  }

  // 「カチッ」という音（計算で作る。録音は使わない）
  function click(big) {
    try {
      if (!AC) { var C = self.AudioContext || self.webkitAudioContext; if (!C) return; AC = new C(); }
      if (AC.state === 'suspended') AC.resume();
      var t = AC.currentTime, o = AC.createOscillator(), g = AC.createGain();
      o.type = 'triangle'; o.frequency.setValueAtTime(big ? 1500 : 2100, t); o.frequency.exponentialRampToValueAtTime(big ? 500 : 900, t + 0.05);
      g.gain.setValueAtTime(0.25, t); g.gain.exponentialRampToValueAtTime(0.001, t + (big ? 0.35 : 0.07));
      o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + 0.4);
    } catch (e) {}
    if (navigator.vibrate) navigator.vibrate(big ? [30, 40, 60] : 18); // 震える（使える端末だけ。iPhoneは画面の動きで）
  }
  function shake(el, cls) { el.classList.remove(cls); void el.getBoundingClientRect(); el.classList.add(cls); }

  function start() {
    stop();
    var L = LEVELS[st.level], all = L.pieces();
    G = { L: L, pts: [], order: all.slice().sort(function () { return Math.random() - 0.5; }), i: 0, miss: 0, t0: Date.now() };
    G.board = svgEl('g', null);
    G.board.append(svgEl('path', { d: M.ku.d, class: 'pz-land' }));
    if (L.hint) M.towns.forEach(function (t) { G.board.append(svgEl('path', { d: t.d, class: 'pz-hint' })); });
    G.board.append(svgEl('path', { d: M.ku.d, class: 'pz-edge' }));
    if (L.ghost) M.towns.forEach(function (t) { G.board.append(svgEl('text', { x: t.c[0], y: t.c[1] + 12, class: 'pz-ghost', 'text-anchor': 'middle' }, t.name)); });
    G.placed = svgEl('g', null); G.layer = svgEl('g', null);
    G.svg = svgEl('svg', { viewBox: '0 0 ' + M.width + ' ' + (M.height + TRAY), class: 'pz-svg', role: 'img', 'aria-label': '文京区の地図と、ピース' },
      svgEl('rect', { x: 0, y: M.height, width: M.width, height: TRAY, class: 'pz-tray' }),
      svgEl('text', { x: 24, y: M.height + 44, class: 'pz-traytxt' }, 'ピース置き場'),
      svgEl('defs', null, svgEl('clipPath', { id: 'pzku' }, svgEl('path', { d: M.ku.d })),
        FOUR.map(function (f, i) { return svgEl('clipPath', { id: 'pzq' + i }, svgEl('path', { d: f.clip })); })),
      G.board, G.placed, G.layer);
    G.q = h('b'); G.left = h('span'); G.msg = h('p', { class: 'pz-msg', 'aria-live': 'polite' }); G.time = h('span');
    setKids(root,
      h('p', { class: 'pz-q' }, L.q + '　', G.q),
      h('p', { class: 'pz-stat' }, G.left, G.time),
      G.svg, G.msg,
      h('button', { class: 'btn line', type: 'button', onclick: function () { stop(); build(); } }, 'やめる'));
    G.tick = setInterval(function () { if (G) G.time.textContent = '　' + clock(Date.now() - G.t0); }, 1000);
    next();
  }
  function clock(ms) { var s = Math.floor(ms / 1000); return Math.floor(s / 60) + '分' + ('0' + s % 60).slice(-2) + '秒'; }
  function point(e) { // 指の位置を、地図の座標に直す
    var p = G.svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY;
    return p.matrixTransform(G.svg.getScreenCTM().inverse());
  }
  function next() {
    if (G.i >= G.order.length) return finish();
    var L = G.L, t = G.order[G.i], home = [M.width / 2 - t.c[0], M.height + TRAY / 2 + 20 - t.c[1]], off = home.slice(), grab = null;
    G.q.textContent = t.name; G.left.textContent = 'のこり ' + (G.order.length - G.i) + (t.d || t.clip ? 'ピース' : '校');
    var piece = svgEl('g', { class: 'pz-piece' }); shapes(t).forEach(function (x) { piece.append(x); });
    var move = function () { piece.setAttribute('transform', 'translate(' + off[0].toFixed(1) + ' ' + off[1].toFixed(1) + ')'); };
    move(); G.layer.replaceChildren(piece);
    piece.addEventListener('pointerdown', function (e) {
      var p = point(e); grab = [p.x - off[0], p.y - off[1]]; piece.setPointerCapture(e.pointerId); piece.classList.add('drag'); e.preventDefault();
    });
    piece.addEventListener('pointermove', function (e) {
      if (!grab) return; var p = point(e); off = [p.x - grab[0], p.y - grab[1]]; move();
    });
    var drop = function () {
      if (!grab) return; grab = null; piece.classList.remove('drag');
      if (Math.sqrt(off[0] * off[0] + off[1] * off[1]) < L.tol) { // 正しい場所の近くなら、カチッとはまる
        var last = G.i === G.order.length - 1;
        var near = !t.d && !t.clip && G.pts.some(function (q) { return Math.abs(q[0] - t.c[0]) < 70 && Math.abs(q[1] - t.c[1]) < 26; }); // 近い学校は、名前を下に書く
        if (t.clip) cut(t, 'pz-ok pop c' + FOUR.indexOf(t)).forEach(function (x) { G.placed.append(x); });
        else G.placed.append(t.d ? svgEl('path', { d: t.d, class: 'pz-ok pop c' + (G.order.length === 1 ? 0 : L.pieces().indexOf(t) % 4) }) : svgEl('circle', { cx: t.c[0], cy: t.c[1], r: 11, class: 'pz-dot pop' }));
        G.placed.append(svgEl('text', { x: t.c[0], y: t.c[1] + (t.d || t.clip ? L.font / 3 : near ? 32 : -16), class: 'pz-name', 'font-size': L.font, 'text-anchor': 'middle' }, t.label || t.name));
        if (!t.d && !t.clip) G.pts.push(t.c);
        click(last); shake(G.svg, last ? 'fin' : 'snap');
        G.msg.textContent = t.name + '、カチッ。正解です。'; G.i++;
        if (last) { G.layer.replaceChildren(); var mine = G; setTimeout(function () { if (G === mine) finish(); }, 900); } else next();
        return;
      }
      if (t.c[1] + off[1] < M.height) { G.miss++; G.msg.textContent = 'そこは、' + t.name + 'ではないようです。'; shake(piece, 'no'); }
      off = home.slice(); move();
    };
    piece.addEventListener('pointerup', drop); piece.addEventListener('pointercancel', drop);
  }
  function finish() {
    var ms = Date.now() - G.t0, miss = G.miss, map = G.svg, n = G.order.length, id = st.level, title;
    G.layer.replaceChildren(); // 置き場を片づける
    map.querySelectorAll('.pz-tray, .pz-traytxt').forEach(function (x) { x.remove(); });
    stop();
    map.setAttribute('viewBox', '0 0 ' + M.width + ' ' + M.height); map.setAttribute('class', 'pz-svg');
    if (id === 'ku') title = miss === 0 ? '文京区民（仮免）' : '文京区を見失った人';
    else if (id === 'four') title = miss === 0 ? '文京区民（本免許）' : '東西南北があやしい区民';
    else if (id === 'town') title = miss === 0 ? '区内地理　師範' : miss <= 3 ? 'ご近所の達人' : miss <= 9 ? 'ふつうの区民' : '引っ越してきたばかり';
    else title = miss === 0 ? '通学路の生き字引' : miss <= 4 ? '学区にくわしい人' : miss <= 12 ? 'ふつうの区民' : '引っ越してきたばかり';
    setKids(root,
      h('div', { class: 'result' },
        h('p', { class: 'q', text: n === 1 ? '1ピース、はまりました' : (id === 'gakko' ? n + '校、ぜんぶ 置けました' : n + 'ピース、ぜんぶ はまりました') }),
        h('p', { class: 'big' }, h('span', { class: 'num', text: clock(ms) }), 'まちがい ' + miss + '回　「' + title + '」'),
        h('p', { class: 'say', text: id === 'ku' ? '完成です。次は、4ピースへどうぞ。' : id === 'four' ? '完成です。次は、町名（19ピース）へどうぞ。' : miss === 0 ? '一度もまちがえずに完成です。地図なしで、区内を歩けます。' : '完成です。まちがえたところは、こんど歩いてみてください。' })),
      map,
      h('button', { class: 'btn', type: 'button', onclick: start }, 'もう一度'),
      h('button', { class: 'btn line', type: 'button', onclick: build }, '段階を選びなおす'),
      credit());
  }
  function credit() {
    return h('div', null,
      h('p', { class: 'small', text: '形の出どころ：' + M.source.title + '（' + M.source.date + ' 取得）。形を少し簡単にしています。正確な境界を示すものではありません。' }),
      h('p', { class: 'small' }, h('a', { href: M.source.url, target: '_blank', rel: 'noopener', text: M.source.url })),
      h('p', { class: 'small', text: '学校の場所の出どころ：' + M.gakko.title + '（' + M.gakko.date + ' 確認）。印は、おおよその位置です。' }),
      h('p', { class: 'small' }, h('a', { href: M.gakko.url, target: '_blank', rel: 'noopener', text: M.gakko.url })));
  }
  function build() {
    setKids(root,
      h('p', { text: '出てきたピースを、指で地図の正しい場所へ運んでください。はまると、カチッと鳴ります。' }),
      h('span', { class: 'lbl', text: '段階' }),
      h('div', { class: 'seg pz-seg', role: 'group' }, ['ku', 'four', 'town', 'gakko'].map(function (id) {
        return h('button', { type: 'button', 'aria-pressed': String(st.level === id), onclick: function () { st.level = id; build(); } }, LEVELS[id].label);
      })),
      h('p', { class: 'small', text: LEVELS[st.level].note }),
      h('button', { class: 'btn', type: 'button', onclick: start }, 'はじめる'),
      credit());
  }
  self.Bunkyo.register('puzzle', {
    mount: function (el, a) {
      root = el; api = a; h = a.h; st = st || { level: 'ku' };
      if (!document.getElementById('puzzle-css')) document.head.append(h('link', { id: 'puzzle-css', rel: 'stylesheet', href: './apps/puzzle.css' }));
      build();
    },
    unmount: stop
  });
})();

// このファイルは、二番窓口「文京区パズル」です。
// 区内19の町のピースを、地図の正しい場所へ指で運びます。町の形は data/machi.js（国の統計の境界データを加工）。
// 記録は保存も送信もしません。
(function () {
  'use strict';
  var M = self.BK_MACHI, root, api, h, st, G = null;
  var TRAY = 420, TOL = 55; // ピース置き場の高さ／正解とみなす近さ（地図の横を1000としたとき）
  function setKids(el) { el.replaceChildren.apply(el, [].slice.call(arguments, 1).filter(Boolean)); }
  function svgEl(tag, attrs) {
    var e = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    for (var i = 2; i < arguments.length; i++) e.append(arguments[i]);
    return e;
  }
  function stop() { if (G) { clearInterval(G.tick); G = null; } }

  function start() {
    stop();
    var order = M.towns.slice().sort(function () { return Math.random() - 0.5; });
    G = { order: order, i: 0, miss: 0, t0: Date.now(), done: [] };
    G.board = svgEl('g', null);
    M.towns.forEach(function (t) { G.board.append(svgEl('path', { d: t.d, class: 'pz-land' + (st.level === 'easy' ? ' line' : '') })); });
    G.placed = svgEl('g', null); G.layer = svgEl('g', null);
    G.svg = svgEl('svg', { viewBox: '0 0 ' + M.width + ' ' + (M.height + TRAY), class: 'pz-svg', role: 'img', 'aria-label': '文京区の地図と、町のピース' },
      svgEl('rect', { x: 0, y: M.height, width: M.width, height: TRAY, class: 'pz-tray' }),
      svgEl('text', { x: 24, y: M.height + 44, class: 'pz-traytxt' }, 'ピース置き場'),
      G.board, G.placed, G.layer);
    G.q = h('b'); G.left = h('span'); G.msg = h('p', { class: 'pz-msg', 'aria-live': 'polite' }); G.time = h('span');
    setKids(root,
      h('p', { class: 'pz-q' }, 'この町は、どこ？　', G.q),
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
    var t = G.order[G.i], home = [M.width / 2 - t.c[0], M.height + TRAY / 2 + 20 - t.c[1]], off = home.slice(), grab = null;
    G.q.textContent = t.name; G.left.textContent = 'のこり ' + (G.order.length - G.i) + '町';
    var piece = svgEl('g', { class: 'pz-piece' }, svgEl('path', { d: t.d, class: 'pz-hit' }), svgEl('path', { d: t.d, class: 'pz-shape' }));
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
      if (Math.sqrt(off[0] * off[0] + off[1] * off[1]) < TOL) { // 正しい場所の近くなら、ぴたりとはまる
        G.placed.append(svgEl('path', { d: t.d, class: 'pz-ok c' + (M.towns.indexOf(t) % 4) }), svgEl('text', { x: t.c[0], y: t.c[1] + 10, class: 'pz-name', 'text-anchor': 'middle' }, t.name));
        G.msg.textContent = t.name + '、正解です。'; G.i++; next(); return;
      }
      if (t.c[1] + off[1] < M.height) { G.miss++; G.msg.textContent = 'そこは、' + t.name + 'ではないようです。'; }
      off = home.slice(); move();
    };
    piece.addEventListener('pointerup', drop); piece.addEventListener('pointercancel', drop);
  }
  function finish() {
    var ms = Date.now() - G.t0, miss = G.miss, map = G.svg;
    G.layer.replaceChildren(); // 最後のピースと置き場を片づける
    map.querySelectorAll('.pz-tray, .pz-traytxt').forEach(function (x) { x.remove(); });
    stop();
    map.setAttribute('viewBox', '0 0 ' + M.width + ' ' + M.height);
    var title = miss === 0 ? '区内地理　師範' : miss <= 3 ? 'ご近所の達人' : miss <= 9 ? 'ふつうの区民' : '引っ越してきたばかり';
    setKids(root,
      h('div', { class: 'result' },
        h('p', { class: 'q', text: '19の町、ぜんぶ はまりました' }),
        h('p', { class: 'big' }, h('span', { class: 'num', text: clock(ms) }), 'まちがい ' + miss + '回　「' + title + '」'),
        h('p', { class: 'say', text: miss === 0 ? '一度もまちがえずに完成です。地図なしで、区内を歩けます。' : '完成です。まちがえた町は、こんど歩いてみてください。' })),
      map,
      h('button', { class: 'btn', type: 'button', onclick: start }, 'もう一度'),
      h('button', { class: 'btn line', type: 'button', onclick: build }, 'むずかしさを選びなおす'),
      credit());
  }
  function credit() {
    return h('div', null,
      h('p', { class: 'small', text: '町の形の出どころ：' + M.source.title + '（' + M.source.date + ' 取得）。丁目をまとめ、形を少し簡単にしています。正確な境界を示すものではありません。' }),
      h('p', { class: 'small' }, h('a', { href: M.source.url, target: '_blank', rel: 'noopener', text: M.source.url })));
  }
  function build() {
    setKids(root,
      h('p', { text: '文京区には、19の町があります。出てきた町のピースを、指で地図の正しい場所へ運んでください。' }),
      h('span', { class: 'lbl', text: 'むずかしさ' }),
      h('div', { class: 'seg', role: 'group' }, [['easy', 'やさしい（境目あり）'], ['hard', 'むずかしい（区の形だけ）']].map(function (it) {
        return h('button', { type: 'button', 'aria-pressed': String(st.level === it[0]), onclick: function () { st.level = it[0]; build(); } }, it[1]);
      })),
      h('button', { class: 'btn', type: 'button', onclick: start }, 'はじめる'),
      credit());
  }
  self.Bunkyo.register('puzzle', {
    mount: function (el, a) {
      root = el; api = a; h = a.h; st = st || { level: 'easy' };
      if (!document.getElementById('puzzle-css')) document.head.append(h('link', { id: 'puzzle-css', rel: 'stylesheet', href: './apps/puzzle.css' }));
      build();
    },
    unmount: stop
  });
})();

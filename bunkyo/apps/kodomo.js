// このファイルは、六番窓口「こどもの作品」です。
// 作者の子どもたちが、AIを使って作ったゲームを、もとのまま枠の中に表示します（kodomo/ の中に置いてあります）。
// 何も保存・送信しません。音は端末の中で作ります。
(function () {
  'use strict';
  var root, h;
  var LIST = [
    { dir: 'okago', name: 'なおきを おかごに いれて', by: '5さいの作品', desc: 'うえの なおきを おとして、おかごに 5にん いれよう。',
      note: '出てくる顔写真は、作者の父（このアプリの作者）です。本人が使ってよいと言いました。' },
    { dir: 'othello', name: 'いびつオセロ', by: '8さいの作品', desc: '置くたびに、コマの形と大きさが変わります。',
      note: '「オセロ」は、ほかの会社の登録商標です。このゲームは、その会社とは関係ありません。' },
    { dir: 'kioku', name: '記憶力テスト', by: '10さいの作品', desc: 'なおきの注文を覚えて、順番どおりに料理を用意しよう。',
      note: '出てくる顔写真は、作者の父（このアプリの作者）です。本人が使ってよいと言いました。' },
    { dir: 'ousama', name: 'おうさま ようがんから にげろ', by: '14さいの作品', desc: 'あしばを とんで、できるだけ とおくへ。',
      note: 'このゲームは、点数などを保存せず、外にも送りません。' }
  ];
  function list() {
    root.replaceChildren(
      h('p', { text: '作者の子どもたちが、AIを使って作ったゲームです。中身は、もとのままです。' }),
      h('ul', { class: 'kd-list' }, LIST.map(function (g) {
        return h('li', null, h('button', { class: 'kd-card', type: 'button', onclick: function () { play(g); } },
          h('span', { class: 'kd-by', text: g.by }), h('strong', { text: g.name }), h('span', { class: 'kd-desc', text: g.desc })));
      })),
      h('p', { class: 'small', text: 'どのゲームも、点数などを保存せず、外にも送りません。' }));
  }
  function play(g) {
    root.replaceChildren(
      h('button', { class: 'btn ghost', type: 'button', onclick: list }, '‹ 作品の一覧へ'),
      h('p', { class: 'kd-by', text: g.by + '「' + g.name + '」' }),
      h('iframe', { class: 'kd-frame', src: './kodomo/' + g.dir + '/index.html', title: g.name }),
      h('p', { class: 'small', text: g.note }));
    root.scrollIntoView({ block: 'start' });
  }
  self.Bunkyo.register('kodomo', {
    mount: function (el, a) {
      root = el; h = a.h;
      if (!document.getElementById('kodomo-css')) document.head.append(h('link', { id: 'kodomo-css', rel: 'stylesheet', href: './apps/kodomo.css' }));
      list();
    },
    unmount: function () { if (root) root.replaceChildren(); }
  });
})();

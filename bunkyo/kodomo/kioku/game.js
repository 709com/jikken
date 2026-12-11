// 10さいの作者が、AI（Muse）で作ったゲームです。中身はもとのままです。
// アプリに入れるために、1つのファイルだったものを3つに分け、外から読み込む文字（フォント）だけ外しました。
"use strict";
/* ---------- 料理イラスト（図形で描画） ---------- */
var FOODS = [
 {id:"ramen", name:"ラーメン", svg:'<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M30 22 L62 8 M38 24 L72 12" stroke="#8a5a2b" stroke-width="4" stroke-linecap="round"/><path d="M14 44 h72 l-7 30 a8 8 0 0 1 -8 6 H29 a8 8 0 0 1 -8 -6 Z" fill="#c73e2e"/><path d="M14 44 h72 l-2 9 H16 Z" fill="#a93224"/><ellipse cx="50" cy="44" rx="36" ry="8" fill="#f6c453"/><path d="M28 43 q5-5 10 0 q5 5 10 0 q5-5 10 0 q5 5 10 0" fill="none" stroke="#fde9b8" stroke-width="4" stroke-linecap="round"/><circle cx="34" cy="41" r="7" fill="#fff"/><path d="M30 41 a4 4 0 1 1 4 4 a2.4 2.4 0 1 0 -2.4-2.4" fill="none" stroke="#ef7fa5" stroke-width="2.4"/><ellipse cx="66" cy="41" rx="8" ry="6" fill="#fff"/><circle cx="66" cy="41" r="3.4" fill="#f39c2c"/><rect x="38" y="82" width="24" height="5" rx="2" fill="#8f2b1f"/></svg>'},
 {id:"curry", name:"カレー", svg:'<svg viewBox="0 0 100 100" aria-hidden="true"><ellipse cx="50" cy="72" rx="40" ry="15" fill="#e8e2d4"/><ellipse cx="50" cy="69" rx="34" ry="12" fill="#fff"/><path d="M18 68 a32 20 0 0 1 34-18 l0 20 a34 12 0 0 1-34-2Z" fill="#9c5a24"/><path d="M52 50 a26 18 0 0 1 30 18 a34 12 0 0 1-30 2Z" fill="#fffdf6"/><circle cx="66" cy="56" r="2" fill="#e5d9bd"/><circle cx="74" cy="62" r="2" fill="#e5d9bd"/><circle cx="62" cy="64" r="2" fill="#e5d9bd"/><rect x="30" y="56" width="8" height="8" rx="2" fill="#e67e22" transform="rotate(18 34 60)"/><rect x="40" y="62" width="8" height="8" rx="2" fill="#d9a441" transform="rotate(-14 44 66)"/><circle cx="36" cy="50" r="4" fill="#7a4416"/><path d="M70 30 q6 8 2 14" fill="none" stroke="#b9c4cc" stroke-width="3" stroke-linecap="round"/></svg>'},
 {id:"sushi", name:"寿司", svg:'<svg viewBox="0 0 100 100" aria-hidden="true"><rect x="10" y="70" width="80" height="10" rx="3" fill="#3c4a3a"/><rect x="16" y="52" width="20" height="20" rx="7" fill="#fffdf6"/><path d="M14 54 q12-10 24 0 l-2 8 H16Z" fill="#f28c5a"/><rect x="40" y="52" width="20" height="20" rx="7" fill="#fffdf6"/><path d="M38 54 q12-10 24 0 l-2 8 H40Z" fill="#d64550"/><rect x="64" y="52" width="20" height="20" rx="7" fill="#fffdf6"/><path d="M62 54 q12-10 24 0 l-2 8 H64Z" fill="#f6c453"/><rect x="71" y="48" width="6" height="24" fill="#2e4634"/><path d="M20 50 q6-3 12 0 M44 50 q6-3 12 0" stroke="#fff" stroke-width="2.4" fill="none" stroke-linecap="round"/><circle cx="86" cy="64" r="4" fill="#8fbf5a"/></svg>'},
 {id:"burger", name:"ハンバーガー", svg:'<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M16 42 a34 24 0 0 1 68 0Z" fill="#eda54e"/><ellipse cx="36" cy="30" rx="3" ry="1.8" fill="#fff3d6" transform="rotate(-20 36 30)"/><ellipse cx="52" cy="25" rx="3" ry="1.8" fill="#fff3d6"/><ellipse cx="66" cy="31" rx="3" ry="1.8" fill="#fff3d6" transform="rotate(20 66 31)"/><path d="M14 46 q9 8 18 0 q9 8 18 0 q9 8 18 0 q9 8 18 0 l0 5 H14Z" fill="#7fbf4d"/><path d="M18 54 h64 l-10 10-12-7-12 8-12-8Z" fill="#f6b73c"/><rect x="16" y="62" width="68" height="9" rx="4.5" fill="#7a4416"/><path d="M16 74 h68 a6 10 0 0 1-6 10 H22 a6 10 0 0 1-6-10Z" fill="#eda54e"/></svg>'},
 {id:"salad", name:"サラダ", svg:'<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M14 52 h72 l-6 26 a8 8 0 0 1-8 6 H28 a8 8 0 0 1-8-6Z" fill="#4a7fa5"/><path d="M14 52 h72 l-1.6 7 H15.6Z" fill="#3a688a"/><circle cx="30" cy="44" r="12" fill="#7fbf4d"/><circle cx="50" cy="38" r="13" fill="#97d35f"/><circle cx="70" cy="44" r="12" fill="#6db33f"/><circle cx="40" cy="46" r="7" fill="#e0483e"/><circle cx="62" cy="47" r="7" fill="#e0483e"/><circle cx="40" cy="44" r="2.2" fill="#ff9a8a"/><circle cx="62" cy="45" r="2.2" fill="#ff9a8a"/><ellipse cx="52" cy="48" rx="7" ry="4.4" fill="#cfe8a8" transform="rotate(-16 52 48)"/><path d="M26 40 q4-4 8 0 M64 38 q4-4 8 0" stroke="#4e7d2e" stroke-width="2.6" fill="none" stroke-linecap="round"/></svg>'},
 {id:"cake", name:"ケーキ", svg:'<svg viewBox="0 0 100 100" aria-hidden="true"><ellipse cx="50" cy="84" rx="38" ry="8" fill="#e8e2d4"/><path d="M22 80 L78 80 L78 44 L22 62Z" fill="#fff3f6"/><path d="M22 70 L78 58 L78 66 L22 76Z" fill="#ef7fa5"/><path d="M22 62 L78 44 L78 50 L22 66Z" fill="#ffd9e4"/><path d="M78 44 L78 80 L70 80 L70 48Z" fill="#f6b8cc"/><circle cx="72" cy="38" r="8" fill="#e0483e"/><path d="M72 31 q2-6 8-7 q-1 6-6 8" fill="#5da244"/><circle cx="69" cy="35" r="2.2" fill="#ff9a8a"/></svg>'},
 {id:"juice", name:"ジュース", svg:'<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M58 8 L48 40" stroke="#d6452c" stroke-width="6" stroke-linecap="round"/><path d="M28 32 h44 l-4 52 a6 6 0 0 1-6 5 H38 a6 6 0 0 1-6-5Z" fill="#dff2f7"/><path d="M30.5 44 h39 l-3 40 a5 5 0 0 1-5 4.4 H38.5 a5 5 0 0 1-5-4.4Z" fill="#f39c2c"/><ellipse cx="50" cy="44" rx="19.5" ry="3.6" fill="#f7b354"/><circle cx="44" cy="62" r="3" fill="#ffd9a0"/><circle cx="56" cy="74" r="2.4" fill="#ffd9a0"/><circle cx="72" cy="34" r="11" fill="#f7b354"/><circle cx="72" cy="34" r="8.6" fill="#fde3b8"/><path d="M72 26 v16 M64 34 h16 M66.5 28.5 l11 11 M77.5 28.5 l-11 11" stroke="#f39c2c" stroke-width="2"/></svg>'},
 {id:"miso", name:"味噌汁", svg:'<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M36 14 q5 7 0 13 M52 11 q5 7 0 13 M68 14 q5 7 0 13" fill="none" stroke="#b9c4cc" stroke-width="3.4" stroke-linecap="round"/><path d="M14 46 h72 l-7 30 a8 8 0 0 1-8 6 H29 a8 8 0 0 1-8-6Z" fill="#5a3a2a"/><path d="M14 46 h72 l-2 9 H16Z" fill="#472c1f"/><ellipse cx="50" cy="46" rx="36" ry="8" fill="#c98d4e"/><rect x="30" y="41" width="9" height="7" rx="1.6" fill="#fff6e0" transform="rotate(-8 34 44)"/><rect x="58" y="42" width="9" height="7" rx="1.6" fill="#fff6e0" transform="rotate(10 62 45)"/><path d="M44 45 q6-4 11 0 q-5 4-11 0Z" fill="#3e6b3a"/><circle cx="72" cy="45" r="2.6" fill="#7fbf4d"/><rect x="38" y="84" width="24" height="5" rx="2" fill="#3c2618"/></svg>'},
 {id:"pizza", name:"ピザ", svg:'<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M14 26 Q50 8 86 26 L52 88 a4 4 0 0 1-7 0Z" fill="#f6c453"/><path d="M14 26 Q50 8 86 26 L82 34 Q50 18 18 34Z" fill="#d98e3b"/><circle cx="38" cy="38" r="8" fill="#c73e2e"/><circle cx="64" cy="36" r="8" fill="#c73e2e"/><circle cx="50" cy="58" r="7.4" fill="#c73e2e"/><circle cx="35" cy="35" r="2" fill="#e88a7a"/><circle cx="61" cy="33" r="2" fill="#e88a7a"/><circle cx="47" cy="55" r="2" fill="#e88a7a"/><path d="M28 50 q4-5 9-2 q-3 5-9 2Z" fill="#5da244"/><path d="M64 52 q5-4 9 0 q-4 5-9 0Z" fill="#5da244"/><path d="M44 74 q3 6 0 10 M56 70 q3 5 0 9" stroke="#f6c453" stroke-width="4" fill="none" stroke-linecap="round"/></svg>'},
 {id:"onigiri", name:"おにぎり", svg:'<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M50 12 L86 78 a6 6 0 0 1-5 9 H19 a6 6 0 0 1-5-9Z" fill="#fffdf6" stroke="#e3d9c4" stroke-width="2.4"/><rect x="38" y="56" width="24" height="31" rx="3" fill="#2e4634"/><circle cx="42" cy="36" r="1.9" fill="#3a3a3a"/><circle cx="56" cy="30" r="1.9" fill="#3a3a3a"/><circle cx="50" cy="44" r="1.9" fill="#3a3a3a"/><circle cx="34" cy="50" r="1.9" fill="#3a3a3a"/><circle cx="66" cy="50" r="1.9" fill="#3a3a3a"/><circle cx="50" cy="24" r="5" fill="#e0483e"/></svg>'},
 {id:"takoyaki", name:"たこ焼き", svg:'<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M66 14 L52 44" stroke="#c9a05a" stroke-width="4" stroke-linecap="round"/><ellipse cx="50" cy="76" rx="40" ry="13" fill="#e8e2d4"/><circle cx="30" cy="60" r="15" fill="#c47b3a"/><circle cx="56" cy="54" r="16" fill="#d18a44"/><circle cx="76" cy="64" r="13" fill="#c47b3a"/><path d="M18 54 q12-8 24 0 M42 47 q14-8 28 0 M65 58 q11-7 22 0" fill="none" stroke="#6e3f16" stroke-width="5" stroke-linecap="round"/><path d="M20 60 l7-5 7 5 7-5 M44 54 l8-5 8 5 8-5 M66 64 l6-4 6 4" fill="none" stroke="#fff6e0" stroke-width="3" stroke-linecap="round"/><circle cx="34" cy="50" r="1.8" fill="#5da244"/><circle cx="60" cy="44" r="1.8" fill="#5da244"/><circle cx="78" cy="56" r="1.8" fill="#5da244"/></svg>'},
 {id:"ice", name:"アイス", svg:'<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M32 52 h36 L52 92 a3.4 3.4 0 0 1-6 0Z" fill="#e0a55c"/><path d="M37 62 l22 12 M63 62 L41 74 M41 80 l12-7" stroke="#c07f35" stroke-width="2.6"/><circle cx="38" cy="42" r="15" fill="#97d3c0"/><circle cx="62" cy="42" r="15" fill="#ef9db8"/><circle cx="50" cy="28" r="14" fill="#fff3d6"/><circle cx="50" cy="13" r="5.4" fill="#e0483e"/><path d="M50 9 q3-5 8-5" fill="none" stroke="#5da244" stroke-width="2.6" stroke-linecap="round"/><circle cx="45" cy="24" r="2" fill="#f6c453"/><circle cx="56" cy="31" r="2" fill="#ef7fa5"/><circle cx="34" cy="38" r="2" fill="#fff"/></svg>'}
];
var byId = {};
FOODS.forEach(function(f){ byId[f.id]=f; });

var HEART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-8-5.3-10.2-10A5.6 5.6 0 0 1 12 5.4 5.6 5.6 0 0 1 22.2 11C20 15.7 12 21 12 21Z" fill="#d6452c"/></svg>';

/* ---------- 状態 ---------- */
var state = {
  phase:"idle", round:1, score:0, lives:3, order:[], picked:0,
  correctTotal:0, cleared:0, sound:true, lock:false
};
var timers = [];
function later(fn,ms){ var t=setTimeout(fn,ms); timers.push(t); return t; }
function clearTimers(){ timers.forEach(clearTimeout); timers=[]; if(memInterval){clearInterval(memInterval); memInterval=null;} }
var memInterval = null;

var $ = function(id){ return document.getElementById(id); };
var bubble=$("bubble"), partsEl=$("parts"), trayRow=$("trayRow"), messageEl=$("message");

function shuffle(a){ a=a.slice(); for(var i=a.length-1;i>0;i--){ var j=Math.floor(Math.random()*(i+1)); var t=a[i];a[i]=a[j];a[j]=t; } return a; }
function esc(s){ return s.replace(/&/g,"&amp;").replace(/</g,"&lt;"); }

/* ---------- 効果音 ---------- */
var audioCtx=null;
function beep(freq,dur,type,delay,vol){
  if(!state.sound) return;
  try{
    if(!audioCtx) audioCtx=new (window.AudioContext||window.webkitAudioContext)();
    if(audioCtx.state==="suspended") audioCtx.resume();
    var t=audioCtx.currentTime+(delay||0);
    var o=audioCtx.createOscillator(), g=audioCtx.createGain();
    o.type=type||"sine"; o.frequency.value=freq;
    g.gain.setValueAtTime(vol||0.16,t);
    g.gain.exponentialRampToValueAtTime(0.001,t+dur);
    o.connect(g); g.connect(audioCtx.destination);
    o.start(t); o.stop(t+dur+0.02);
  }catch(e){}
}
function sndReveal(i){ beep(520+i*70,0.14,"sine",0,0.12); }
function sndCorrect(){ beep(880,0.16,"sine",0,0.16); beep(1318,0.22,"sine",0.09,0.14); }
function sndWrong(){ beep(196,0.3,"sawtooth",0,0.1); beep(147,0.34,"sawtooth",0.05,0.09); }
function sndClear(){ [659,784,988,1318].forEach(function(f,i){ beep(f,0.24,"triangle",i*0.11,0.16); }); }
function sndOver(){ [523,440,349,262].forEach(function(f,i){ beep(f,0.32,"triangle",i*0.17,0.15); }); }

/* ---------- 表示更新 ---------- */
function renderHud(){
  $("scoreVal").textContent=state.score;
  $("roundVal").textContent=state.round;
  var h="";
  for(var i=0;i<3;i++) h+='<span class="'+(i<state.lives?"":"off")+'">'+HEART+"</span>";
  $("hearts").innerHTML=h;
  $("hearts").setAttribute("aria-label","ライフ"+state.lives);
}
function setMessage(html){ messageEl.innerHTML=html; }
function charAnim(cls){
  var c=$("charCol"); c.classList.remove("bounce","shake");
  void c.offsetWidth; c.classList.add(cls);
}
function renderTray(){
  if(!state.order.length){
    trayRow.innerHTML='<span class="bubbleSub">注文が来たら、ここに並べていくよ</span>';
    return;
  }
  var html="";
  state.order.forEach(function(id,i){
    if(i<state.picked){
      html+='<div class="slot filled">'+byId[id].svg+'<span class="snum">'+(i+1)+"</span></div>";
    }else{
      html+='<div class="slot"><span class="empty">？</span><span class="snum">'+(i+1)+"</span></div>";
    }
  });
  trayRow.innerHTML=html;
}
function renderParts(choices){
  partsEl.innerHTML="";
  choices.forEach(function(id){
    var f=byId[id];
    var b=document.createElement("button");
    b.type="button"; b.className="part"; b.dataset.id=id;
    b.setAttribute("aria-label",f.name+"を選ぶ");
    b.innerHTML=f.svg+'<div class="pname">'+esc(f.name)+"</div>";
    b.addEventListener("click",function(){ pick(id,b); });
    partsEl.appendChild(b);
  });
}

/* ---------- ラウンド設定 ---------- */
function itemCount(round){ return Math.min(2+(round-1),6); }
function memorizeSeconds(round,count){
  var sec = count*1.7 - (round-1)*0.45;
  return Math.max(sec, count*0.8, 2.6);
}

function startGame(){
  clearTimers();
  state.round=1; state.score=0; state.lives=3;
  state.correctTotal=0; state.cleared=0;
  $("overlay").hidden=true;
  renderHud();
  startRound();
}

function startRound(){
  clearTimers();
  state.phase="memorize"; state.picked=0; state.lock=false;
  var count=itemCount(state.round);
  state.order=shuffle(FOODS.map(function(f){return f.id;})).slice(0,count);

  /* 選択肢：正解＋はずれを混ぜてシャッフル */
  var others=shuffle(FOODS.map(function(f){return f.id;}).filter(function(id){return state.order.indexOf(id)<0;}));
  var choiceCount=Math.min(12,count+4);
  var choices=shuffle(state.order.concat(others.slice(0,choiceCount-count)));
  renderParts(choices);
  partsEl.classList.add("locked");
  $("panelSub").textContent="まだ選べないよ。注文を覚えてね";
  renderTray(); renderHud();

  setMessage("ラウンド"+state.round+"：なおきの注文を<span class='hl'>覚えてね</span>！（"+count+"品）");
  var chips=state.order.map(function(id,i){
    var f=byId[id];
    return '<div class="orderChip hidden" data-id="'+id+'"><span class="num">'+(i+1)+"</span>"+f.svg+'<div class="fname">'+esc(f.name)+"</div></div>";
  }).join("");
  bubble.innerHTML='<p class="bubbleTitle">なおきの注文</p><div class="orderRow">'+chips+"</div>"+
    '<button type="button" id="memorizedBtn" hidden>覚えた！</button>';
  $("memorizedBtn").addEventListener("click",function(){ beginPick(); });

  /* 順番に1品ずつ表示 */
  var chipEls=bubble.querySelectorAll(".orderChip");
  chipEls.forEach(function(el,i){
    later(function(){ el.classList.remove("hidden"); sndReveal(i); }, 350+i*450);
  });
  var revealDone=350+count*450;
  later(function(){
    if(state.phase!=="memorize") return;
    var btn=$("memorizedBtn"); if(btn) btn.hidden=false;
    startMemorizeTimer(memorizeSeconds(state.round,count));
  }, revealDone);
}

function startMemorizeTimer(seconds){
  var row=$("timerRow"), fill=$("timerFill"), text=$("timerText");
  row.classList.add("show");
  var end=Date.now()+seconds*1000;
  function tick(){
    var remain=Math.max(0,(end-Date.now())/1000);
    fill.style.width=(remain/seconds*100)+"%";
    text.textContent="あと"+remain.toFixed(1)+"秒";
    if(remain<=0){
      clearInterval(memInterval); memInterval=null;
      beginPick();
    }
  }
  tick();
  memInterval=setInterval(tick,50);
}

function beginPick(){
  if(state.phase!=="memorize") return;
  clearTimers();
  state.phase="pick";
  $("timerRow").classList.remove("show");
  var q=state.order.map(function(id,i){
    return '<div class="qmark" data-q="'+i+'">？</div>';
  }).join("");
  bubble.innerHTML='<p class="bubbleBig">注文はなんだっけ？</p>'+
    '<p class="bubbleSub">思い出して、順番どおりに用意してね</p>'+
    '<div class="qmarks">'+q+"</div>";
  partsEl.classList.remove("locked");
  $("panelSub").textContent="1品目から順番に選んでね";
  setMessage("吹き出しが隠れたよ。<span class='hl'>1品目</span>から選んでね");
  beep(740,0.15,"triangle",0,0.12);
}

function scorePop(btn,text){
  var r=btn.getBoundingClientRect();
  var el=document.createElement("div");
  el.className="scorePop"; el.textContent=text;
  el.style.left=(r.left+r.width/2-24)+"px";
  el.style.top=(r.top-6)+"px";
  document.body.appendChild(el);
  setTimeout(function(){ el.remove(); },950);
}

function pick(id,btn){
  if(state.phase!=="pick"||state.lock||btn.disabled) return;
  var expected=state.order[state.picked];
  if(id===expected){
    state.picked++; state.correctTotal++;
    var pts=100;
    state.score+=pts;
    btn.disabled=true; btn.classList.add("picked");
    scorePop(btn,"+"+pts);
    sndCorrect();
    var q=bubble.querySelector('[data-q="'+(state.picked-1)+'"]');
    if(q){ q.classList.add("done"); q.innerHTML=byId[id].svg; }
    renderTray(); renderHud();
    if(state.picked>=state.order.length){
      roundClear();
    }else{
      setMessage("正解！次は<span class='hl'>"+(state.picked+1)+"品目</span>だよ");
      $("panelSub").textContent=(state.picked+1)+"品目を選んでね（あと"+(state.order.length-state.picked)+"品）";
    }
  }else{
    state.lives--; state.lock=true;
    btn.classList.add("wrong");
    sndWrong(); charAnim("shake"); renderHud();
    setMessage("ちがうよ！ライフが減った…（あと<span class='hl'>"+state.lives+"</span>）");
    later(function(){
      btn.classList.remove("wrong");
      state.lock=false;
      if(state.lives<=0){ gameOver(); }
      else setMessage("落ち着いて。<span class='hl'>"+(state.picked+1)+"品目</span>はどれだったかな？");
    },650);
  }
}

function roundClear(){
  state.phase="clear"; state.cleared++;
  var bonus=state.order.length*50;
  state.score+=bonus;
  partsEl.classList.add("locked");
  sndClear(); charAnim("bounce"); renderHud();
  var recovered=false;
  if(state.round%3===0 && state.lives<3){ state.lives++; recovered=true; renderHud(); }
  var list=state.order.map(function(id){return byId[id].name;}).join("、");
  bubble.innerHTML='<p class="bubbleBig">ありがとう！全部そろった！</p>'+
    '<p class="bubbleSub">'+esc(list)+"</p>"+
    '<p class="bubbleSub" style="margin-top:8px">クリアボーナス +'+bonus+"点"+(recovered?"／ライフが1つ回復したよ":"")+"</p>";
  setMessage("ラウンド"+state.round+"クリア！次の注文が来るよ");
  $("panelSub").textContent="おつかれさま！";
  later(function(){ state.round++; startRound(); },2100);
}

function gameOver(){
  state.phase="over";
  clearTimers();
  partsEl.classList.add("locked");
  $("timerRow").classList.remove("show");
  sndOver();
  var expected=state.order[state.picked];
  bubble.innerHTML='<p class="bubbleBig">うーん、注文とちがう…</p>'+
    '<p class="bubbleSub">'+(state.picked+1)+"品目は「"+esc(byId[expected].name)+"」だったよ</p>";
  setMessage("ゲームオーバー");
  var rank = state.round>=8 ? "記憶の達人！" :
             state.round>=6 ? "すごい記憶力！" :
             state.round>=4 ? "なかなかの記憶力！" :
             state.round>=2 ? "まずまずの記憶力" : "これから伸びる記憶力";
  $("rankText").textContent=rank;
  $("resRound").textContent=state.round;
  $("resScore").textContent=state.score;
  $("resCorrect").textContent=state.correctTotal+"品";
  $("resCleared").textContent=state.cleared+"回";
  later(function(){
    $("startCard").hidden=true;
    $("resultCard").hidden=false;
    $("overlay").hidden=false;
    $("againBtn").focus();
  },1400);
}

/* ---------- 初期表示 ---------- */
bubble.innerHTML='<p class="bubbleBig">おなかすいたなあ</p><p class="bubbleSub">スタートを押すと注文するよ</p>';
renderParts(shuffle(FOODS.map(function(f){return f.id;})).slice(0,6));
renderHud(); renderTray();

$("startBtn").addEventListener("click",function(){ beep(659,0.15,"triangle",0,0.12); startGame(); });
$("againBtn").addEventListener("click",function(){ beep(659,0.15,"triangle",0,0.12); startGame(); });
$("soundBtn").addEventListener("click",function(){
  state.sound=!state.sound;
  this.textContent=state.sound?"音：オン":"音：オフ";
  this.setAttribute("aria-pressed",state.sound?"true":"false");
  if(state.sound) beep(880,0.14,"sine",0,0.12);
});

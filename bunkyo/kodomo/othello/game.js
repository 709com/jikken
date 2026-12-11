// 8さいの作者が、AI（Muse）で作ったゲームです。中身はもとのままです。
// アプリに入れるために、1つのファイルだったものを3つに分けました。
(function(){
  "use strict";
  var EMPTY=0, BLACK=1, WHITE=2;
  var DIRS=[[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]];
  var boardEl=document.getElementById("board");
  var msgEl=document.getElementById("message");
  var msgText=document.getElementById("message-text");
  var turnDot=document.getElementById("turn-dot");
  var countB=document.getElementById("count-black");
  var countW=document.getElementById("count-white");
  var scoreB=document.getElementById("score-black");
  var scoreW=document.getElementById("score-white");
  var resultEl=document.getElementById("result");
  var resultBig=document.getElementById("result-big");
  var resultDetail=document.getElementById("result-detail");

  var cells=[];        // {color, shape}
  var cellEls=[];
  var turn=BLACK;
  var busy=false;      // コンピューター思考中・アニメ中
  var gameOver=false;
  var lastMove=-1;
  var level="normal";
  var soundOn=true;
  var audioCtx=null;
  var gameId=0;

  /* ---------- いびつな形の生成 ---------- */
  function rand(a,b){return a+Math.random()*(b-a);}
  function pick(arr){return arr[Math.floor(Math.random()*arr.length)];}

  function makeShape(){
    var kind=pick(["big","big","small","small","triangle","triangle","blob","blob","blob","oval","poly","squish"]);
    var s={kind:kind, rot:rand(0,360), dx:rand(-4,4), dy:rand(-4,4), scale:1, pts:null, rx:0, ry:0};
    if(kind==="big"){ s.scale=rand(0.92,1.02); }
    else if(kind==="small"){ s.scale=rand(0.42,0.58); }
    else if(kind==="triangle"){ s.scale=rand(0.8,1.0); }
    else if(kind==="oval"){ s.rx=rand(34,46); s.ry=rand(20,30); }
    else if(kind==="squish"){ s.rx=rand(24,32); s.ry=rand(38,47); }
    else if(kind==="poly"){
      var n=pick([5,5,6,4]); s.pts=[];
      for(var i=0;i<n;i++){
        var ang=(i/n)*Math.PI*2;
        var r=rand(30,46);
        s.pts.push([50+Math.cos(ang)*r, 50+Math.sin(ang)*r]);
      }
    } else { /* blob */
      var m=pick([7,8,8,9]); s.pts=[];
      for(var j=0;j<m;j++){
        var a2=(j/m)*Math.PI*2;
        var r2=rand(26,47);
        s.pts.push([50+Math.cos(a2)*r2, 50+Math.sin(a2)*r2]);
      }
    }
    return s;
  }

  function smoothPath(pts){
    var n=pts.length, d="";
    for(var i=0;i<n;i++){
      var p0=pts[(i-1+n)%n], p1=pts[i], p2=pts[(i+1)%n], p3=pts[(i+2)%n];
      var c1x=p1[0]+(p2[0]-p0[0])/6, c1y=p1[1]+(p2[1]-p0[1])/6;
      var c2x=p2[0]-(p3[0]-p1[0])/6, c2y=p2[1]-(p3[1]-p1[1])/6;
      if(i===0) d+="M"+p1[0].toFixed(1)+" "+p1[1].toFixed(1)+" ";
      d+="C"+c1x.toFixed(1)+" "+c1y.toFixed(1)+" "+c2x.toFixed(1)+" "+c2y.toFixed(1)+" "+p2[0].toFixed(1)+" "+p2[1].toFixed(1)+" ";
    }
    return d+"Z";
  }

  function shapeSVG(shape,color,cls){
    var fill = color===BLACK ? "#16161a" : "#fffdf4";
    var stroke = color===BLACK ? "rgba(255,255,255,.85)" : "rgba(0,0,0,.6)";
    var hi = color===BLACK ? "rgba(255,255,255,.35)" : "rgba(0,0,0,.10)";
    var inner="";
    var R=44*shape.scale;
    if(shape.kind==="big"||shape.kind==="small"){
      inner='<circle cx="50" cy="50" r="'+R.toFixed(1)+'"/>';
    } else if(shape.kind==="triangle"){
      var pts=[];
      for(var i=0;i<3;i++){
        var a=-Math.PI/2 + i*(Math.PI*2/3);
        pts.push((50+Math.cos(a)*R*1.08).toFixed(1)+","+(50+Math.sin(a)*R*1.08).toFixed(1));
      }
      inner='<polygon points="'+pts.join(" ")+'" stroke-linejoin="round"/>';
    } else if(shape.kind==="oval"||shape.kind==="squish"){
      inner='<ellipse cx="50" cy="50" rx="'+shape.rx.toFixed(1)+'" ry="'+shape.ry.toFixed(1)+'"/>';
    } else if(shape.kind==="poly"){
      inner='<polygon points="'+shape.pts.map(function(p){return p[0].toFixed(1)+","+p[1].toFixed(1);}).join(" ")+'" stroke-linejoin="round"/>';
    } else {
      inner='<path d="'+smoothPath(shape.pts)+'"/>';
    }
    return '<svg class="piece '+(cls||"")+'" viewBox="0 0 100 100" aria-hidden="true">'
      +'<g transform="translate('+shape.dx.toFixed(1)+" "+shape.dy.toFixed(1)+') rotate('+shape.rot.toFixed(0)+' 50 50)" '
      +'fill="'+fill+'" stroke="'+stroke+'" stroke-width="4">'+inner+'</g>'
      +'<ellipse cx="38" cy="34" rx="13" ry="8" fill="'+hi+'" transform="rotate(-24 38 34)"/>'
      +'</svg>';
  }

  /* ---------- オセロのルール ---------- */
  function idx(r,c){return r*8+c;}
  function inside(r,c){return r>=0&&r<8&&c>=0&&c<8;}

  function flipsFor(state,r,c,color){
    if(state[idx(r,c)]!==EMPTY) return [];
    var opp = color===BLACK?WHITE:BLACK;
    var all=[];
    for(var d=0;d<8;d++){
      var dr=DIRS[d][0], dc=DIRS[d][1];
      var line=[], rr=r+dr, cc=c+dc;
      while(inside(rr,cc)&&state[idx(rr,cc)]===opp){ line.push(idx(rr,cc)); rr+=dr; cc+=dc; }
      if(line.length&&inside(rr,cc)&&state[idx(rr,cc)]===color){ all=all.concat(line); }
    }
    return all;
  }
  function legalMoves(state,color){
    var moves=[];
    for(var r=0;r<8;r++)for(var c=0;c<8;c++){
      var f=flipsFor(state,r,c,color);
      if(f.length) moves.push({r:r,c:c,flips:f});
    }
    return moves;
  }
  function stateOf(){ return cells.map(function(x){return x.color;}); }
  function counts(){
    var b=0,w=0;
    cells.forEach(function(x){ if(x.color===BLACK)b++; else if(x.color===WHITE)w++; });
    return {b:b,w:w};
  }

  /* ---------- コンピューター ---------- */
  var WEIGHT=[
    [120,-20, 20,  5,  5, 20,-20,120],
    [-20,-40, -5, -5, -5, -5,-40,-20],
    [ 20, -5, 15,  3,  3, 15, -5, 20],
    [  5, -5,  3,  3,  3,  3, -5,  5],
    [  5, -5,  3,  3,  3,  3, -5,  5],
    [ 20, -5, 15,  3,  3, 15, -5, 20],
    [-20,-40, -5, -5, -5, -5,-40,-20],
    [120,-20, 20,  5,  5, 20,-20,120]
  ];
  function evaluate(state){
    var score=0;
    for(var r=0;r<8;r++)for(var c=0;c<8;c++){
      var v=state[idx(r,c)];
      if(v===WHITE) score+=WEIGHT[r][c];
      else if(v===BLACK) score-=WEIGHT[r][c];
    }
    score += (legalMoves(state,WHITE).length - legalMoves(state,BLACK).length)*6;
    return score;
  }
  function applyTo(state,move,color){
    var next=state.slice();
    next[idx(move.r,move.c)]=color;
    move.flips.forEach(function(i){next[i]=color;});
    return next;
  }
  function minimax(state,depth,color){
    var moves=legalMoves(state,color);
    var opp=color===BLACK?WHITE:BLACK;
    if(depth===0) return evaluate(state);
    if(!moves.length){
      if(!legalMoves(state,opp).length){
        var b=0,w=0;
        state.forEach(function(v){if(v===BLACK)b++;else if(v===WHITE)w++;});
        return (w-b)*20;
      }
      return minimax(state,depth-1,opp);
    }
    var best = color===WHITE ? -Infinity : Infinity;
    for(var i=0;i<moves.length;i++){
      var v=minimax(applyTo(state,moves[i],color),depth-1,opp);
      if(color===WHITE) best=Math.max(best,v); else best=Math.min(best,v);
    }
    return best;
  }
  function chooseMove(state){
    var moves=legalMoves(state,WHITE);
    if(!moves.length) return null;
    if(level==="easy"){
      /* たまに角は取るが、だいたい気まぐれ */
      if(Math.random()<0.75) return pick(moves);
    }
    var depth = level==="hard" ? 3 : 1;
    var empties=state.filter(function(v){return v===EMPTY;}).length;
    if(level==="hard"&&empties<=9) depth=empties;
    var best=null,bestVal=-Infinity;
    /* 同点のときはランダムに散らす */
    var shuffled=moves.slice().sort(function(){return Math.random()-0.5;});
    for(var i=0;i<shuffled.length;i++){
      var m=shuffled[i];
      var v = depth<=1
        ? WEIGHT[m.r][m.c] + m.flips.length*4 + rand(0,6)
        : minimax(applyTo(state,m,WHITE),depth-1,BLACK) + rand(0,2);
      if(v>bestVal){bestVal=v;best=m;}
    }
    return best;
  }

  /* ---------- 音 ---------- */
  function pop(freq){
    if(!soundOn) return;
    try{
      if(!audioCtx) audioCtx=new (window.AudioContext||window.webkitAudioContext)();
      if(audioCtx.state==="suspended") audioCtx.resume();
      var o=audioCtx.createOscillator(), g=audioCtx.createGain();
      o.type="sine"; o.frequency.setValueAtTime(freq,audioCtx.currentTime);
      o.frequency.exponentialRampToValueAtTime(freq*0.55,audioCtx.currentTime+0.09);
      g.gain.setValueAtTime(0.16,audioCtx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001,audioCtx.currentTime+0.11);
      o.connect(g); g.connect(audioCtx.destination);
      o.start(); o.stop(audioCtx.currentTime+0.12);
    }catch(e){}
  }

  /* ---------- 描画 ---------- */
  function buildBoard(){
    boardEl.innerHTML=""; cellEls=[];
    for(var r=0;r<8;r++)for(var c=0;c<8;c++){
      (function(r,c){
        var b=document.createElement("button");
        b.type="button"; b.className="cell"; b.setAttribute("role","gridcell");
        b.addEventListener("click",function(){ onCell(r,c); });
        boardEl.appendChild(b); cellEls.push(b);
      })(r,c);
    }
  }
  function render(anim){
    anim=anim||{};
    var state=stateOf();
    var legal = (!gameOver&&turn===BLACK&&!busy) ? legalMoves(state,BLACK) : [];
    var legalSet={};
    legal.forEach(function(m){legalSet[idx(m.r,m.c)]=true;});
    for(var r=0;r<8;r++)for(var c=0;c<8;c++){
      var i=idx(r,c), el=cellEls[i], cell=cells[i];
      el.classList.toggle("legal",!!legalSet[i]);
      el.classList.toggle("last",i===lastMove);
      var label=(r+1)+"行"+(c+1)+"列";
      if(cell.color===BLACK) label+="：黒のコマ";
      else if(cell.color===WHITE) label+="：白のコマ";
      else if(legalSet[i]) label+="：ここに置けます";
      else label+="：空き";
      el.setAttribute("aria-label",label);
      el.disabled = !legalSet[i];
      if(cell.color!==EMPTY){
        var cls="";
        if(anim.pop===i) cls="pop";
        else if(anim.flip&&anim.flip.indexOf(i)>=0) cls="flip";
        el.innerHTML=shapeSVG(cell.shape,cell.color,cls);
      } else {
        el.innerHTML="";
      }
    }
    var n=counts();
    countB.textContent=n.b; countW.textContent=n.w;
    scoreB.classList.toggle("active",!gameOver&&turn===BLACK);
    scoreW.classList.toggle("active",!gameOver&&turn===WHITE);
    turnDot.className="dot"+(turn===WHITE?" white":"");
  }
  function say(text,thinking){
    msgText.textContent=text;
    msgEl.classList.toggle("thinking",!!thinking);
  }

  /* ---------- 進行 ---------- */
  function place(move,color,done){
    var gid=gameId;
    var i=idx(move.r,move.c);
    cells[i]={color:color,shape:makeShape()};
    lastMove=i;
    pop(color===BLACK?420:330);
    render({pop:i});
    /* 少し置いてから、近い順にひっくり返す（形はそのまま色だけ変える） */
    var flips=move.flips.slice().sort(function(a,b){
      var da=Math.abs(Math.floor(a/8)-move.r)+Math.abs(a%8-move.c);
      var db=Math.abs(Math.floor(b/8)-move.r)+Math.abs(b%8-move.c);
      return da-db;
    });
    var step=0;
    function next(){
      if(gid!==gameId) return;
      if(step>=flips.length){ setTimeout(function(){ if(gid===gameId) done(); },120); return; }
      var fi=flips[step++];
      cells[fi].color=color;
      pop(520+step*40);
      render({flip:[fi]});
      setTimeout(next,110);
    }
    setTimeout(function(){ if(gid===gameId) next(); },240);
  }

  function afterMove(mover){
    var state=stateOf();
    var next = mover===BLACK?WHITE:BLACK;
    var nextMoves=legalMoves(state,next);
    var moverMoves=legalMoves(state,mover);
    if(!nextMoves.length&&!moverMoves.length){ finish(); return; }
    if(!nextMoves.length){
      /* パス */
      turn=mover;
      if(next===WHITE){
        say("コンピューターは置ける場所がないのでパスです。もう一度あなたの番です。");
        busy=false; render();
      } else {
        say("あなたは置ける場所がないのでパスです。コンピューターの番です。",true);
        render();
        (function(g){setTimeout(function(){if(g===gameId)computerTurn();},900);})(gameId);
      }
      return;
    }
    turn=next;
    if(turn===BLACK){
      busy=false;
      say("あなたの番です。点線のマスに置けます。");
      render();
    } else {
      say("コンピューターの番です。考え中…",true);
      render();
      (function(g){setTimeout(function(){if(g===gameId)computerTurn();},650);})(gameId);
    }
  }

  function onCell(r,c){
    if(busy||gameOver||turn!==BLACK) return;
    var state=stateOf();
    var flips=flipsFor(state,r,c,BLACK);
    if(!flips.length) return;
    busy=true; render();
    place({r:r,c:c,flips:flips},BLACK,function(){ afterMove(BLACK); });
  }

  function computerTurn(){
    if(gameOver) return;
    var move=chooseMove(stateOf());
    if(!move){ afterMove(WHITE); return; }
    place(move,WHITE,function(){ afterMove(WHITE); });
  }

  function finish(){
    gameOver=true; busy=false; render();
    var n=counts();
    var big,detail="黒 "+n.b+" 個、白 "+n.w+" 個。";
    if(n.b>n.w){ big="あなたの勝ち！"; detail+="いびつなコマたちも大喜びです。"; }
    else if(n.w>n.b){ big="コンピューターの勝ち"; detail+="次は形の運も味方につけましょう。"; }
    else { big="引き分け！"; detail+="形はばらばらでも、数はぴったり同じでした。"; }
    resultBig.textContent=big;
    resultDetail.textContent=detail;
    resultEl.classList.add("show");
    say("対局が終わりました。おつかれさまでした。");
    pop(660); setTimeout(function(){pop(880);},160);
  }

  function reset(){
    gameId++;
    cells=[];
    for(var i=0;i<64;i++) cells.push({color:EMPTY,shape:null});
    cells[idx(3,3)]={color:WHITE,shape:makeShape()};
    cells[idx(3,4)]={color:BLACK,shape:makeShape()};
    cells[idx(4,3)]={color:BLACK,shape:makeShape()};
    cells[idx(4,4)]={color:WHITE,shape:makeShape()};
    turn=BLACK; busy=false; gameOver=false; lastMove=-1;
    resultEl.classList.remove("show");
    say("あなたの番です。点線のマスに置けます。");
    render();
  }

  document.getElementById("restart").addEventListener("click",function(){
    pop(500); reset();
  });
  var levelBtns=document.querySelectorAll("[data-level]");
  levelBtns.forEach(function(btn){
    btn.addEventListener("click",function(){
      level=btn.getAttribute("data-level");
      levelBtns.forEach(function(b){b.setAttribute("aria-pressed",b===btn?"true":"false");});
    });
  });
  var soundBtn=document.getElementById("sound");
  soundBtn.addEventListener("click",function(){
    soundOn=!soundOn;
    soundBtn.textContent=soundOn?"音：あり":"音：なし";
    soundBtn.setAttribute("aria-pressed",soundOn?"true":"false");
    if(soundOn) pop(520);
  });

  buildBoard();
  reset();
})();

// 5さいの作者が、AI（Muse）で作ったゲームです。中身はもとのままです。
// アプリに入れるために、1つのファイルだったものを3つに分け、外から読み込む文字（フォント）だけ外しました。
(function(){
"use strict";
var W=420,H=620;
var cv=document.getElementById('cv'),ctx=cv.getContext('2d');
var dpr=Math.min(window.devicePixelRatio||1,2);
cv.width=W*dpr; cv.height=H*dpr; ctx.setTransform(dpr,0,0,dpr,0,0);

var img=new Image(); img.src='assets/naoki.jpg';
var reduced=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- じょうたい ---------- */
var state='start'; /* start / play / clear / over */
var level=1,score=0,best=0,lives=3,count=0,goal=5,totalIn=0,clearedLevels=0;
var circles=[],particles=[],popups=[];
var basketHalf=150;               /* おかごの うちがわ はんぶん */
var CX=210,FLOOR=556,GROUND=592,WALLTOP=392,WALLT=15;
var spawner=null,spawnTimer=0,falling=null;
var wind=0;                        /* かぜの つよさ（よこ むき かそくど） */
var manualUntil=0,manualX=null,spawnDir=1;
var overTimer=0,toastTimer=null;
var ringColors=['#e8613c','#2e9e6b','#3a7bd5','#f2a71b','#9b59c9','#e84a6f','#17a2a2'];

/* ---------- おと ---------- */
var soundOn=true,ac=null;
function audio(){ if(!ac){ try{ac=new (window.AudioContext||window.webkitAudioContext)();}catch(e){} }
  if(ac&&ac.state==='suspended')ac.resume(); return ac; }
function tone(f0,f1,dur,type,vol,delay){
  if(!soundOn)return; var a=audio(); if(!a)return;
  var t=a.currentTime+(delay||0),o=a.createOscillator(),g=a.createGain();
  o.type=type||'sine'; o.frequency.setValueAtTime(f0,t);
  o.frequency.exponentialRampToValueAtTime(Math.max(f1,1),t+dur);
  g.gain.setValueAtTime(vol||0.16,t); g.gain.exponentialRampToValueAtTime(0.001,t+dur);
  o.connect(g); g.connect(a.destination); o.start(t); o.stop(t+dur+0.02);
}
function sndDrop(){ tone(900,300,0.28,'sine',0.10); }
function sndLand(){ tone(220,140,0.12,'triangle',0.18); }
function sndIn(){ tone(660,660,0.10,'sine',0.16); tone(880,880,0.14,'sine',0.16,0.09); tone(1320,1320,0.20,'sine',0.14,0.18); }
function sndSpill(){ tone(500,160,0.4,'triangle',0.16); }
function sndClear(){ [523,659,784,1047,1319].forEach(function(f,i){tone(f,f,0.22,'triangle',0.17,i*0.11);}); }
function sndOver(){ [392,330,262].forEach(function(f,i){tone(f,f,0.3,'triangle',0.15,i*0.2);}); }

/* ---------- HUD ---------- */
var $=function(id){return document.getElementById(id);};
function updateHUD(){
  $('levelVal').textContent=level;
  $('scoreVal').textContent=score;
  var h=''; for(var i=0;i<3;i++) h+='<span class="'+(i<lives?'':'off')+'">♥</span>';
  $('hearts').innerHTML=h;
  $('hearts').setAttribute('aria-label','はーと '+lives+'こ');
  $('countVal').textContent=count+' / '+goal;
  var d=''; for(var j=0;j<goal;j++) d+='<span class="dot'+(j<count?' on':'')+'"></span>';
  $('dots').innerHTML=d;
  var wl=$('windLab');
  if(level>=3&&state==='play'){
    wl.style.display='inline';
    wl.textContent = wind===0 ? 'かぜ なし' : ('かぜ '+(wind>0?'→':'←').repeat(Math.abs(wind)>90?2:1));
  } else wl.style.display='none';
  $('dropBtn').disabled = !(state==='play'&&spawner&&!falling);
}
function toast(msg){
  var t=$('toast'); t.textContent=msg; t.classList.add('show');
  $('live').textContent=msg;
  clearTimeout(toastTimer);
  toastTimer=setTimeout(function(){t.classList.remove('show');},1100);
}

/* ---------- れべる ---------- */
function levelParams(){
  goal=Math.min(5+(level-1),10);
  basketHalf=Math.max(150-(level-1)*9,106);
}
function newRadius(){
  if(level===1)return 38;
  if(level===2)return 34+Math.random()*8;
  return 30+Math.random()*16;
}
function newWind(){
  if(level<3){wind=0;return;}
  var opts=[-1,-0.55,0,0.55,1];
  wind=opts[Math.floor(Math.random()*opts.length)]*Math.min(55+(level-3)*22,150);
}
function spawn(){
  spawner={x:CX+(Math.random()*120-60),y:96,r:newRadius(),
           color:ringColors[Math.floor(Math.random()*ringColors.length)]};
  spawnDir=Math.random()<0.5?-1:1;
  newWind(); updateHUD();
}
function startLevel(){
  circles=[];particles=[];popups=[];count=0;falling=null;spawner=null;
  levelParams(); spawnTimer=0.35; state='play'; updateHUD();
}
function startGame(){
  level=1;score=0;lives=3;totalIn=0;clearedLevels=0;
  $('startOv').hidden=true;$('overOv').hidden=true;$('clearOv').hidden=true;
  startLevel();
  toast('おかごに いれよう！');
}

/* ---------- おとす ---------- */
function drop(){
  if(state!=='play'||!spawner||falling)return;
  var c={x:spawner.x,y:spawner.y,vx:0,vy:30,r:spawner.r,angle:0,av:0,
         color:spawner.color,counted:false,spilled:false,dead:false,
         settle:0,still:0,landed:false,fade:1,contact:false};
  circles.push(c); falling=c; spawner=null;
  sndDrop(); updateHUD();
}

/* ---------- ぶつり ---------- */
var GRAV=1500;
function collideWall(c,x0,y0,x1,y1){
  var nx=Math.max(x0,Math.min(c.x,x1)),ny=Math.max(y0,Math.min(c.y,y1));
  var dx=c.x-nx,dy=c.y-ny,d2=dx*dx+dy*dy;
  if(d2>=c.r*c.r)return;
  var d=Math.sqrt(d2),ux,uy;
  if(d<0.001){ /* なかに はいった：うえへ おしだす */
    c.y=y0-c.r; if(c.vy>0)c.vy*=-0.15; c.contact=true; return;
  }
  ux=dx/d; uy=dy/d;
  c.x+=ux*(c.r-d); c.y+=uy*(c.r-d);
  var vn=c.vx*ux+c.vy*uy;
  if(vn<0){
    var rest=(vn<-260)?0.28:0.05;
    c.vx-=(1+rest)*vn*ux; c.vy-=(1+rest)*vn*uy;
    /* まさつ */
    c.vx*=0.94; c.av=c.vx/Math.max(c.r,1)*0.6;
    if(uy<-0.6)c.contact=true;
  }
}
function physics(dt){
  var i,j,c;
  for(i=0;i<circles.length;i++){
    c=circles[i]; if(c.dead)continue;
    c.contact=false;
    c.vy+=GRAV*dt;
    if(!c.counted&&!c.spilled&&c.y<WALLTOP) c.vx+=wind*dt;   /* かぜ */
    c.vx*=Math.pow(0.35,dt*0.12);                              /* くうき */
    c.x+=c.vx*dt; c.y+=c.vy*dt;
    c.angle+=c.av*dt; c.av*=Math.pow(0.2,dt);
    /* かべ（がめんの はし） */
    if(c.x<c.r){c.x=c.r; if(c.vx<0)c.vx*=-0.35;}
    if(c.x>W-c.r){c.x=W-c.r; if(c.vx>0)c.vx*=-0.35;}
    /* おかごの かべと そこ */
    collideWall(c,CX-basketHalf-WALLT,WALLTOP,CX-basketHalf,GROUND);
    collideWall(c,CX+basketHalf,WALLTOP,CX+basketHalf+WALLT,GROUND);
    collideWall(c,CX-basketHalf,FLOOR,CX+basketHalf,GROUND);
    /* そとの じめん */
    if(c.y+c.r>GROUND&&(c.x<CX-basketHalf-WALLT||c.x>CX+basketHalf+WALLT)){
      c.y=GROUND-c.r;
      if(c.vy>240)c.vy*=-0.25; else c.vy=0;
      c.vx*=0.82; c.av=c.vx/Math.max(c.r,1); c.contact=true;
    }
    if(c.y>H+80)c.dead=true;
  }
  /* なおき どうし */
  for(i=0;i<circles.length;i++)for(j=i+1;j<circles.length;j++){
    var a=circles[i],b=circles[j];
    if(a.dead||b.dead)continue;
    var dx=b.x-a.x,dy=b.y-a.y,min=a.r+b.r,d2=dx*dx+dy*dy;
    if(d2>=min*min||d2<0.01)continue;
    var d=Math.sqrt(d2),ux=dx/d,uy=dy/d,overlap=(min-d)/2;
    a.x-=ux*overlap;a.y-=uy*overlap;b.x+=ux*overlap;b.y+=uy*overlap;
    var rvx=b.vx-a.vx,rvy=b.vy-a.vy,vn=rvx*ux+rvy*uy;
    if(vn<0){
      var imp=-(1.16)*vn/2;
      a.vx-=imp*ux;a.vy-=imp*uy;b.vx+=imp*ux;b.vy+=imp*uy;
      /* よこの まさつで ころがりを おさえる */
      var tx=-uy,ty=ux,vt=rvx*tx+rvy*ty,f=vt*0.06;
      a.vx+=f*tx;a.vy+=f*ty;b.vx-=f*tx;b.vy-=f*ty;
      if(Math.abs(uy)>0.5){a.contact=true;b.contact=true;}
    }
  }
  /* しずかに させる */
  for(i=0;i<circles.length;i++){
    c=circles[i]; if(c.dead)continue;
    var sp=Math.hypot(c.vx,c.vy);
    if(c.contact&&sp<70){ c.vx*=Math.pow(0.001,dt); c.av*=Math.pow(0.001,dt);
      if(sp<26)c.vy*=Math.pow(0.001,dt); }
    if(sp<14&&c.contact){c.vx=0;if(Math.abs(c.vy)<14)c.vy=0;c.av*=0.8;}
    /* ころがりの みため */
    if(c.contact&&Math.abs(c.vx)>4)c.av=c.vx/c.r*0.85;
  }
}

/* ---------- はんてい ---------- */
function insideBasket(c){
  return c.x>CX-basketHalf+4&&c.x<CX+basketHalf-4&&c.y<FLOOR&&c.y>WALLTOP-c.r*2.2;
}
function judge(dt){
  for(var i=0;i<circles.length;i++){
    var c=circles[i]; if(c.dead||c.spilled)continue;
    var sp=Math.hypot(c.vx,c.vy);
    if(!c.landed&&c.contact&&sp<420){c.landed=true;sndLand();}
    /* はいった！ */
    if(!c.counted&&insideBasket(c)&&sp<70){
      c.settle+=dt;
      if(c.settle>0.32){
        c.counted=true;count++;totalIn++;score+=100;
        sndIn(); sparkle(c.x,c.y-c.r);
        popups.push({x:c.x,y:c.y-c.r-14,text:'+100',t:0});
        toast(['やった！','いいね！','はいった！','すごい！'][Math.floor(Math.random()*4)]);
        updateHUD();
        if(count>=goal&&state==='play'){levelClear();return;}
      }
    } else if(!c.counted){ c.settle=0; }
    /* こぼれた */
    var outside=(c.x<CX-basketHalf-WALLT+6||c.x>CX+basketHalf+WALLT-6);
    if(outside&&c.y+c.r>=GROUND-2&&c.y>WALLTOP){
      c.spilled=true;
      if(c.counted){c.counted=false;count=Math.max(0,count-1);}
      lives=Math.max(0,lives-1);
      sndSpill(); toast('あちゃー！ こぼれた');
      updateHUD();
      if(lives<=0&&state==='play'){overTimer=1.0;}
    }
    /* おちた なおきが おちついたら つぎへ */
    if(falling===c){
      if(c.counted||c.spilled){falling=null;spawnTimer=0.5;updateHUD();}
      else if(sp<34&&c.contact){c.still+=dt;
        if(c.still>0.7){falling=null;spawnTimer=0.5;updateHUD();}}
      else c.still=0;
    }
    if(c.spilled){c.fade-=dt*0.55;if(c.fade<=0)c.dead=true;}
  }
  circles=circles.filter(function(c){return !c.dead;});
}
function levelClear(){
  state='clear';clearedLevels++;score+=500;
  var healed=false;
  if(lives<3){lives++;healed=true;}
  sndClear(); confetti();
  $('clearMsg').textContent='れべる '+level+' くりあ！ +500てん'+(healed?'　はーとが 1こ かいふく！':'');
  $('clearOv').hidden=false;
  updateHUD();
}
function gameOver(){
  state='over';best=Math.max(best,score);sndOver();
  $('overMsg').textContent=clearedLevels>0
    ? 'まほうの ことば「もじょせいんちゃだな！」を '+clearedLevels+'かい となえたね！'
    : 'つぎは おかごに いっぱい いれよう！';
  $('resScore').textContent=score;
  $('resLevel').textContent=level;
  $('resTotal').textContent=totalIn+'にん';
  $('resBest').textContent=best;
  $('overOv').hidden=false;
  updateHUD();
}

/* ---------- きらきら ---------- */
function sparkle(x,y){
  if(reduced)return;
  for(var i=0;i<14;i++){
    var a=Math.random()*Math.PI*2,s=60+Math.random()*130;
    particles.push({x:x,y:y,vx:Math.cos(a)*s,vy:Math.sin(a)*s-70,t:0,life:0.7,
      col:ringColors[Math.floor(Math.random()*ringColors.length)],r:3+Math.random()*3,grav:260});
  }
}
function confetti(){
  if(reduced)return;
  for(var i=0;i<90;i++){
    particles.push({x:Math.random()*W,y:-20-Math.random()*160,
      vx:(Math.random()-0.5)*70,vy:90+Math.random()*130,t:0,life:2.6,
      col:ringColors[Math.floor(Math.random()*ringColors.length)],
      r:3.5+Math.random()*3.5,grav:60,spin:Math.random()*6.28});
  }
}

/* ---------- えがく ---------- */
var clouds=[{x:60,y:56,s:1},{x:330,y:40,s:0.8},{x:210,y:120,s:0.6},{x:90,y:190,s:0.55},{x:350,y:210,s:0.65}];
function drawCloud(x,y,s){
  ctx.fillStyle='rgba(255,255,255,.92)';
  ctx.beginPath();
  ctx.arc(x,y,20*s,0,6.29);ctx.arc(x+22*s,y+3*s,15*s,0,6.29);
  ctx.arc(x-22*s,y+4*s,14*s,0,6.29);ctx.arc(x+2*s,y-9*s,15*s,0,6.29);
  ctx.fill();
}
function drawNaoki(x,y,r,angle,color,alpha){
  ctx.save();ctx.globalAlpha=alpha==null?1:alpha;
  ctx.translate(x,y);ctx.rotate(angle||0);
  ctx.beginPath();ctx.arc(0,0,r,0,6.29);ctx.closePath();
  ctx.save();ctx.clip();
  if(img.complete&&img.naturalWidth)ctx.drawImage(img,-r,-r,r*2,r*2);
  else{ctx.fillStyle='#ffd9a8';ctx.fillRect(-r,-r,r*2,r*2);
       ctx.fillStyle='#7a4a16';ctx.font='800 '+r+'px sans-serif';
       ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('な',0,2);}
  ctx.restore();
  ctx.lineWidth=5;ctx.strokeStyle=color||'#e8613c';ctx.stroke();
  ctx.lineWidth=2;ctx.strokeStyle='rgba(255,255,255,.9)';
  ctx.beginPath();ctx.arc(0,0,r-3.5,0,6.29);ctx.stroke();
  ctx.restore();
}
function basketPath(inset,topY){
  var hw=basketHalf+WALLT-inset,bot=GROUND-inset*0.4;
  ctx.beginPath();
  ctx.moveTo(CX-hw,topY);
  ctx.lineTo(CX+hw,topY);
  ctx.lineTo(CX+hw-26,bot);
  ctx.quadraticCurveTo(CX,bot+12,CX-hw+26,bot);
  ctx.closePath();
}
function drawBasketBack(){
  basketPath(0,WALLTOP);
  ctx.fillStyle='#e8c491';ctx.fill();
  /* うちがわの かげ */
  ctx.save();basketPath(6,WALLTOP+4);ctx.clip();
  var g=ctx.createLinearGradient(0,WALLTOP,0,GROUND);
  g.addColorStop(0,'rgba(120,72,20,.28)');g.addColorStop(0.5,'rgba(120,72,20,0)');
  ctx.fillStyle=g;ctx.fillRect(CX-basketHalf-20,WALLTOP,(basketHalf+20)*2,GROUND-WALLTOP);
  ctx.restore();
}
function drawBasketFront(){
  /* まえがわ（うっすら あみめ） */
  ctx.save();basketPath(0,WALLTOP+26);ctx.clip();
  ctx.fillStyle='rgba(196,138,66,.30)';
  ctx.fillRect(CX-basketHalf-30,WALLTOP+20,(basketHalf+30)*2,GROUND-WALLTOP);
  ctx.strokeStyle='rgba(146,94,38,.55)';ctx.lineWidth=5;
  for(var y=WALLTOP+52;y<GROUND;y+=26){
    ctx.beginPath();ctx.moveTo(CX-basketHalf-30,y);ctx.lineTo(CX+basketHalf+30,y);ctx.stroke();
  }
  ctx.lineWidth=4;
  for(var x=CX-basketHalf-10;x<CX+basketHalf+20;x+=30){
    ctx.beginPath();ctx.moveTo(x,WALLTOP+24);ctx.lineTo(x-8,GROUND);ctx.stroke();
  }
  ctx.restore();
  /* ふち */
  ctx.beginPath();
  ctx.ellipse(CX,WALLTOP+26,basketHalf+WALLT,17,0,0,Math.PI);
  ctx.lineWidth=11;ctx.strokeStyle='#a96f2e';ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(CX,WALLTOP+26,basketHalf+WALLT,17,0,0,Math.PI);
  ctx.lineWidth=4;ctx.strokeStyle='#d29a4e';ctx.stroke();
  /* よこの かべ（もちて） */
  [-1,1].forEach(function(s){
    var x=CX+s*(basketHalf+WALLT/2);
    ctx.fillStyle='#b57e36';
    ctx.beginPath();
    ctx.roundRect(x-WALLT/2-2,WALLTOP-6,WALLT+4,GROUND-WALLTOP-14,8);
    ctx.fill();
    ctx.strokeStyle='rgba(120,72,20,.5)';ctx.lineWidth=3;
    for(var y=WALLTOP+22;y<GROUND-30;y+=26){
      ctx.beginPath();ctx.moveTo(x-WALLT/2-2,y);ctx.lineTo(x+WALLT/2+2,y);ctx.stroke();
    }
  });
  /* そこ */
  ctx.fillStyle='#a96f2e';
  ctx.beginPath();ctx.roundRect(CX-basketHalf+8,GROUND-16,(basketHalf-8)*2,16,8);ctx.fill();
}
function draw(now){
  /* そら */
  var sky=ctx.createLinearGradient(0,0,0,H);
  sky.addColorStop(0,'#aee3f9');sky.addColorStop(0.55,'#d8f3fd');sky.addColorStop(1,'#fdf3d8');
  ctx.fillStyle=sky;ctx.fillRect(0,0,W,H);
  /* たいよう */
  ctx.fillStyle='#ffd94d';ctx.beginPath();ctx.arc(374,52,27,0,6.29);ctx.fill();
  ctx.strokeStyle='rgba(255,190,40,.8)';ctx.lineWidth=5;ctx.lineCap='round';
  for(var i=0;i<8;i++){var a=i/8*6.283+(reduced?0:now*0.00012);
    ctx.beginPath();
    ctx.moveTo(374+Math.cos(a)*35,52+Math.sin(a)*35);
    ctx.lineTo(374+Math.cos(a)*45,52+Math.sin(a)*45);ctx.stroke();}
  clouds.forEach(function(c,idx){
    var x=reduced?c.x:((c.x+now*0.008*(idx%2?1:0.6))%(W+140))-70;
    drawCloud(x,c.y,c.s);
  });
  /* かぜの はっぱ */
  if(state==='play'&&wind!==0&&!reduced){
    ctx.fillStyle='rgba(90,170,90,.75)';
    for(var k=0;k<7;k++){
      var lx=((now*0.12*Math.sign(wind)+k*83)%(W+60)+(W+60))%(W+60)-30;
      var ly=150+((k*67)%230)+Math.sin(now*0.004+k)*10;
      ctx.save();ctx.translate(lx,ly);ctx.rotate(now*0.004+k);
      ctx.beginPath();ctx.ellipse(0,0,8,4,0,0,6.29);ctx.fill();ctx.restore();
    }
  }
  /* じめん */
  ctx.fillStyle='#8fd06a';ctx.fillRect(0,GROUND,W,H-GROUND);
  ctx.fillStyle='#79bd55';ctx.fillRect(0,GROUND,W,7);
  ctx.fillStyle='rgba(255,255,255,.85)';
  [[30,606],[86,612],[352,608],[396,613],[150,614],[286,612]].forEach(function(p){
    ctx.beginPath();ctx.arc(p[0],p[1],3.4,0,6.29);ctx.fill();
    ctx.fillStyle='#ffb7c9';ctx.beginPath();ctx.arc(p[0],p[1],1.6,0,6.29);ctx.fill();
    ctx.fillStyle='rgba(255,255,255,.85)';
  });

  drawBasketBack();

  /* なおきたち */
  circles.forEach(function(c){drawNaoki(c.x,c.y,c.r,c.angle,c.color,Math.max(c.fade,0));});

  drawBasketFront();

  /* うえの なおき */
  if(spawner&&(state==='play')){
    /* ねらい せん */
    ctx.save();ctx.setLineDash([4,9]);ctx.strokeStyle='rgba(90,60,20,.4)';ctx.lineWidth=3;
    ctx.beginPath();ctx.moveTo(spawner.x,spawner.y+spawner.r+6);
    ctx.lineTo(spawner.x,WALLTOP+16);ctx.stroke();ctx.restore();
    /* ひもと ぼう */
    ctx.strokeStyle='#8a6d4f';ctx.lineWidth=3;
    ctx.beginPath();ctx.moveTo(spawner.x-16,26);ctx.lineTo(spawner.x-spawner.r*0.55,spawner.y-spawner.r*0.72);
    ctx.moveTo(spawner.x+16,26);ctx.lineTo(spawner.x+spawner.r*0.55,spawner.y-spawner.r*0.72);ctx.stroke();
    ctx.fillStyle='#a96f2e';
    ctx.beginPath();ctx.roundRect(spawner.x-34,16,68,13,6);ctx.fill();
    var bob=reduced?0:Math.sin(now*0.005)*3;
    drawNaoki(spawner.x,spawner.y+bob,spawner.r,Math.sin(now*0.003)*0.06,spawner.color,1);
  }
  /* きらきら */
  particles.forEach(function(p){
    ctx.save();ctx.globalAlpha=Math.max(0,1-p.t/p.life);
    ctx.fillStyle=p.col;ctx.translate(p.x,p.y);ctx.rotate(p.spin||0);
    ctx.fillRect(-p.r,-p.r*0.55,p.r*2,p.r*1.1);ctx.restore();
  });
  /* +100 */
  popups.forEach(function(p){
    ctx.save();ctx.globalAlpha=Math.max(0,1-p.t/0.9);
    ctx.font='800 24px "M PLUS Rounded 1c",sans-serif';
    ctx.textAlign='center';ctx.lineWidth=5;ctx.strokeStyle='rgba(255,255,255,.9)';
    ctx.strokeText(p.text,p.x,p.y-p.t*46);
    ctx.fillStyle='#2e9e6b';ctx.fillText(p.text,p.x,p.y-p.t*46);ctx.restore();
  });
}

/* ---------- メイン ---------- */
var last=performance.now();
function frame(now){
  var dt=Math.min((now-last)/1000,0.033);last=now;
  if(state==='play'||state==='clear'||state==='over'){
    if(state==='play'){
      if(spawnTimer>0){spawnTimer-=dt;if(spawnTimer<=0&&!spawner&&!falling)spawn();}
      if(spawner){
        var speed=Math.min(105+(level-1)*13,195);
        if(now<manualUntil&&manualX!=null){
          spawner.x+=(manualX-spawner.x)*Math.min(1,dt*14);
        }else{
          spawner.x+=spawnDir*speed*dt;
          var lo=spawner.r+6,hi=W-spawner.r-6;
          if(spawner.x<lo){spawner.x=lo;spawnDir=1;}
          if(spawner.x>hi){spawner.x=hi;spawnDir=-1;}
        }
        spawner.x=Math.max(spawner.r+4,Math.min(W-spawner.r-4,spawner.x));
      }
      if(overTimer>0){overTimer-=dt;if(overTimer<=0&&state==='play')gameOver();}
    }
    var steps=3,sdt=dt/steps;
    for(var s=0;s<steps;s++){physics(sdt);if(state==='play')judge(sdt/1);if(state!=='play')break;}
  }
  particles=particles.filter(function(p){
    p.t+=dt;p.vy+=(p.grav||0)*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;
    if(p.spin!=null)p.spin+=dt*5;
    return p.t<p.life&&p.y<H+30;
  });
  popups=popups.filter(function(p){p.t+=dt;return p.t<0.9;});
  draw(now);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
updateHUD();

/* ---------- そうさ ---------- */
function canvasX(e){
  var r=cv.getBoundingClientRect();
  return (e.clientX-r.left)/r.width*W;
}
var downInfo=null;
cv.addEventListener('pointermove',function(e){
  if(state!=='play'||!spawner)return;
  if(e.pointerType==='mouse'||downInfo){
    manualX=canvasX(e);manualUntil=performance.now()+2600;
    if(downInfo)downInfo.moved=Math.max(downInfo.moved,Math.abs(e.clientX-downInfo.x));
  }
});
cv.addEventListener('pointerdown',function(e){
  audio();
  downInfo={x:e.clientX,y:e.clientY,t:performance.now(),moved:0};
  if(e.pointerType!=='mouse'){manualX=canvasX(e);manualUntil=performance.now()+2600;}
});
cv.addEventListener('pointerup',function(e){
  if(!downInfo)return;
  var quick=performance.now()-downInfo.t<350&&downInfo.moved<14;
  downInfo=null;
  if(quick)drop();
});
cv.addEventListener('pointercancel',function(){downInfo=null;});
document.addEventListener('keydown',function(e){
  if(e.code==='Space'||e.code==='ArrowDown'){
    e.preventDefault();
    if(state==='start')startGame();
    else if(state==='clear')nextLevel();
    else if(state==='over')startGame();
    else drop();
  }
  if((e.code==='ArrowLeft'||e.code==='ArrowRight')&&spawner){
    manualX=spawner.x+(e.code==='ArrowLeft'?-46:46);
    manualUntil=performance.now()+900;
  }
});
function nextLevel(){
  level++;$('clearOv').hidden=true;startLevel();
  var note=level===2?'なおきの おおきさが かわるよ！'
    :level===3?'かぜが ふくよ！ きをつけて！'
    :'おかごが すこし せまくなったよ！';
  toast('れべる '+level+'！');
  $('live').textContent='れべる '+level+'。'+note;
  setTimeout(function(){if(state==='play')toast(note);},1150);
}
$('dropBtn').addEventListener('click',function(){audio();drop();});
$('startBtn').addEventListener('click',function(){audio();startGame();});
$('againBtn').addEventListener('click',function(){audio();startGame();});
$('nextBtn').addEventListener('click',function(){audio();nextLevel();});
$('soundBtn').addEventListener('click',function(){
  soundOn=!soundOn;
  this.innerHTML='おと<br>'+(soundOn?'あり':'なし');
  this.setAttribute('aria-pressed',soundOn?'true':'false');
  if(soundOn){audio();sndIn();}
});
})();

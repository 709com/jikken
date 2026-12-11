// 14さいの作者が、AI（Muse）で作ったゲームです。中身はもとのままです。
// アプリに入れるために、1つのファイルだったものを3つに分け、外から読み込む文字（フォント）だけ外しました。
(function () {
  "use strict";

  var canvas = document.getElementById("game");
  var ctx = canvas.getContext("2d");
  var stage = document.getElementById("stage");

  var hudDist = document.getElementById("hud-dist");
  var hudScore = document.getElementById("hud-score");
  var hudGems = document.getElementById("hud-gems");
  var warnEl = document.getElementById("warn");
  var jumpBtn = document.getElementById("jump-btn");
  var soundBtn = document.getElementById("sound-btn");
  var soundIcon = document.getElementById("sound-icon");
  var soundLabel = document.getElementById("sound-label");
  var pauseBtn = document.getElementById("pause-btn");
  var startOverlay = document.getElementById("start-overlay");
  var pauseOverlay = document.getElementById("pause-overlay");
  var overOverlay = document.getElementById("over-overlay");

  /* ===== きほんの すうじ ===== */
  var VIEW_H = 540;          // たての ひろさ（いつも おなじ）
  var viewW = 960;           // よこの ひろさ（がめんで かわる）
  var GRAVITY = 1900;
  var JUMP_V = -850;
  var DOUBLE_V = -780;

  var state = "start";       // start / playing / paused / over
  var soundOn = true;
  var best = { dist: 0, score: 0 };

  var player, platforms, items, particles, rings;
  var cameraX, nextX, lastPlatY;
  var lavaY, elapsed, distance, coins, gems, itemScore;
  var holding, holdTime, coyote, jumpBuffer, runPhase, squash, deadTimer, shake;
  var timeNow = 0;

  function rand(a, b) { return a + Math.random() * (b - a); }
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }

  /* ===== おと ===== */
  var audioCtx = null;
  function ensureAudio() {
    if (!audioCtx) {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (AC) audioCtx = new AC();
    }
    if (audioCtx && audioCtx.state === "suspended") audioCtx.resume();
  }
  function tone(freq, dur, type, vol, slideTo, delay) {
    if (!soundOn || !audioCtx) return;
    var t0 = audioCtx.currentTime + (delay || 0);
    var osc = audioCtx.createOscillator();
    var gain = audioCtx.createGain();
    osc.type = type || "sine";
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(vol || 0.16, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain); gain.connect(audioCtx.destination);
    osc.start(t0); osc.stop(t0 + dur + 0.02);
  }
  var sfx = {
    jump:   function () { tone(480, 0.18, "sine", 0.18, 920); },
    double: function () { tone(700, 0.16, "sine", 0.18, 1250); tone(1050, 0.14, "triangle", 0.12, 1500, 0.05); },
    coin:   function () { tone(1180, 0.09, "square", 0.07); tone(1560, 0.16, "square", 0.07, null, 0.07); },
    gem:    function () { tone(880, 0.12, "triangle", 0.16); tone(1175, 0.12, "triangle", 0.16, null, 0.08); tone(1568, 0.22, "triangle", 0.16, null, 0.16); },
    land:   function () { tone(150, 0.1, "sine", 0.12, 80); },
    start:  function () { tone(523, 0.14, "triangle", 0.16); tone(659, 0.14, "triangle", 0.16, null, 0.11); tone(784, 0.26, "triangle", 0.18, null, 0.22); },
    over:   function () { tone(620, 0.22, "sawtooth", 0.08, 420); tone(420, 0.3, "sawtooth", 0.08, 240, 0.18); tone(240, 0.5, "sawtooth", 0.08, 110, 0.42); },
    click:  function () { tone(700, 0.07, "triangle", 0.12, 900); }
  };

  /* ===== あしばと たからもの ===== */
  function addItemsOn(plat) {
    var r = Math.random();
    if (r < 0.30) {
      // ほうせき 1こ（たかい ところ）
      items.push({ x: plat.x + plat.w / 2, y: plat.y - 118, type: "gem", taken: false, phase: rand(0, 6.28) });
    } else if (r < 0.85) {
      // こいんの れつ（やまなり）
      var n = 3 + Math.floor(Math.random() * 3);
      var sx = plat.x + plat.w / 2 - (n - 1) * 26;
      for (var i = 0; i < n; i++) {
        var arc = Math.sin((i / (n - 1)) * Math.PI) * 42;
        items.push({ x: sx + i * 52, y: plat.y - 66 - arc, type: "coin", taken: false, phase: rand(0, 6.28) });
      }
    }
  }

  function genPlatform() {
    var t = clamp(distance / 320, 0, 1);               // すすむほど むずかしく
    var gap = rand(78, 128 + 78 * t);
    var w = rand(250 - 78 * t, 350 - 84 * t);
    var maxY = Math.min(448, lavaY - 88);
    var y = clamp(lastPlatY + rand(-96, 72), 218, Math.max(240, maxY));
    var plat = { x: nextX + gap, y: y, w: w, seed: Math.random() * 100 };
    platforms.push(plat);
    addItemsOn(plat);
    nextX = plat.x + plat.w;
    lastPlatY = y;
  }

  function resetGame() {
    player = { x: 190, y: 430, vy: 0, grounded: true, jumps: 0, plat: null };
    platforms = [{ x: -140, y: 430, w: 660, seed: 3 }];
    items = [];
    particles = [];
    rings = [];
    nextX = 520;
    lastPlatY = 430;
    lavaY = 536;
    elapsed = 0;
    distance = 0;
    coins = 0;
    gems = 0;
    itemScore = 0;
    holding = false;
    holdTime = 0;
    coyote = 0;
    jumpBuffer = 0;
    runPhase = 0;
    squash = 0;
    deadTimer = 0;
    shake = 0;
    cameraX = player.x - viewW * 0.32;
    // さいしょは やさしい あしばを ならべる
    var first = [
      { gap: 84, w: 320, y: 414 },
      { gap: 92, w: 300, y: 382 },
      { gap: 88, w: 320, y: 410 },
      { gap: 98, w: 290, y: 368 }
    ];
    for (var i = 0; i < first.length; i++) {
      var p = { x: nextX + first[i].gap, y: first[i].y, w: first[i].w, seed: i * 7 + 1 };
      platforms.push(p);
      addItemsOn(p);
      nextX = p.x + p.w;
      lastPlatY = p.y;
    }
    while (nextX < cameraX + viewW + 700) genPlatform();
    updateHud(true);
    warnEl.className = "";
  }

  function score() { return Math.floor(distance) * 10 + itemScore; }

  var lastHud = "";
  function updateHud(force) {
    var key = Math.floor(distance) + "/" + score() + "/" + gems;
    if (!force && key === lastHud) return;
    lastHud = key;
    hudDist.textContent = Math.floor(distance);
    hudScore.textContent = score();
    hudGems.textContent = gems;
  }

  /* ===== じゃんぷ ===== */
  function pressJump() {
    ensureAudio();
    if (state === "start" || state === "over") { startGame(); return; }
    if (state !== "playing") return;
    holding = true;
    holdTime = 0;
    jumpBuffer = 0.12;
    tryJump();
  }
  function releaseJump() {
    holding = false;
    if (state === "playing" && player.vy < -400) player.vy = -400;
  }
  function tryJump() {
    if (player.grounded || coyote > 0) {
      player.vy = JUMP_V;
      player.grounded = false;
      player.plat = null;
      player.jumps = 1;
      coyote = 0;
      jumpBuffer = 0;
      squash = -0.35;
      dust(player.x, player.y, 7);
      sfx.jump();
    } else if (player.jumps < 2) {
      player.vy = DOUBLE_V;
      player.jumps = 2;
      jumpBuffer = 0;
      squash = -0.3;
      rings.push({ x: player.x, y: player.y - 4, r: 12, a: 0.85 });
      sparkle(player.x, player.y - 8, 10, "#ffd23e");
      sfx.double();
    }
  }

  function dust(x, y, n) {
    for (var i = 0; i < n; i++) {
      particles.push({
        x: x + rand(-16, 16), y: y - rand(0, 5),
        vx: rand(-70, 20), vy: rand(-55, -8),
        r: rand(4, 9), life: rand(0.3, 0.6), t: 0,
        color: "rgba(255,240,214,", grav: -60
      });
    }
  }
  function sparkle(x, y, n, color) {
    for (var i = 0; i < n; i++) {
      var a = rand(0, Math.PI * 2), sp = rand(50, 190);
      particles.push({
        x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 40,
        r: rand(3, 6), life: rand(0.35, 0.7), t: 0,
        color: color, grav: 260, star: true
      });
    }
  }

  /* ===== ゲームの すすみ ===== */
  function update(dt) {
    elapsed += dt;
    var speed = 252 + Math.min(178, distance * 0.5);
    var prevFeet = player.y;

    player.x += speed * dt;
    distance = Math.max(0, (player.x - 190) / 50);
    runPhase += dt * (player.grounded ? speed / 26 : 4);

    // ようがんが あがる（すすむほど はやく）
    var lavaSpeed = 1.5 + Math.min(7.5, elapsed * 0.05 + distance * 0.009);
    lavaY = Math.max(332, lavaY - lavaSpeed * dt);

    if (holding) holdTime += dt;
    if (coyote > 0) coyote -= dt;
    if (jumpBuffer > 0) { jumpBuffer -= dt; if (jumpBuffer > 0) tryJump(); }
    if (squash !== 0) squash *= Math.pow(0.0001, dt); // すばやく もどる
    if (Math.abs(squash) < 0.01) squash = 0;
    if (shake > 0) shake = Math.max(0, shake - dt * 26);

    if (player.grounded) {
      var p = player.plat;
      if (!p || player.x + 16 < p.x || player.x - 16 > p.x + p.w) {
        player.grounded = false;
        player.plat = null;
        player.vy = 0;
        coyote = 0.11;
        if (player.jumps === 0) player.jumps = 1; // おちた あとは 1かいだけ とべる
      } else {
        player.y = p.y;
      }
    }
    if (!player.grounded) {
      var g = GRAVITY;
      if (holding && player.vy < 0 && holdTime < 0.26) g = GRAVITY * 0.42; // ながおしで たかく
      player.vy = Math.min(1250, player.vy + g * dt);
      player.y += player.vy * dt;

      // あしばに のる
      if (player.vy >= 0) {
        for (var i = 0; i < platforms.length; i++) {
          var pl = platforms[i];
          if (player.x + 17 > pl.x && player.x - 17 < pl.x + pl.w &&
              prevFeet <= pl.y + 14 && player.y >= pl.y) {
            player.y = pl.y;
            player.vy = 0;
            player.grounded = true;
            player.plat = pl;
            player.jumps = 0;
            squash = 0.4;
            dust(player.x, player.y, 6);
            sfx.land();
            if (jumpBuffer > 0) tryJump();
            break;
          }
        }
      }
    }

    // たからものを とる
    var pcx = player.x, pcy = player.y - 34;
    for (var j = 0; j < items.length; j++) {
      var it = items[j];
      if (it.taken) continue;
      var dx = it.x - pcx, dy = it.y - pcy;
      if (dx * dx + dy * dy < 46 * 46) {
        it.taken = true;
        if (it.type === "coin") {
          coins++; itemScore += 50;
          lavaY = Math.min(536, lavaY + 5);
          sparkle(it.x, it.y, 8, "#ffd23e");
          sfx.coin();
        } else {
          gems++; itemScore += 150;
          lavaY = Math.min(536, lavaY + 20);
          sparkle(it.x, it.y, 16, "#5ee7ff");
          sfx.gem();
        }
      }
    }

    cameraX = player.x - viewW * 0.32;
    while (nextX < cameraX + viewW + 700) genPlatform();
    platforms = platforms.filter(function (pl) { return pl.x + pl.w > cameraX - 220; });
    items = items.filter(function (it) { return !it.taken && it.x > cameraX - 220; });

    // ようがんの ひのこ
    if (Math.random() < dt * 14) {
      particles.push({
        x: cameraX + rand(0, viewW), y: lavaY - rand(0, 8),
        vx: rand(-16, 16), vy: rand(-95, -45),
        r: rand(2.5, 5.5), life: rand(0.7, 1.6), t: 0,
        color: Math.random() < 0.5 ? "#ffb02e" : "#ff6a1a", grav: -30, star: true
      });
    }

    warnEl.className = (lavaY - player.y < 76) ? "show" : "";
    updateHud(false);

    // ようがんに つかまった
    if (player.y >= lavaY - 4) gameOver();
  }

  function updateParticles(dt) {
    for (var i = particles.length - 1; i >= 0; i--) {
      var p = particles[i];
      p.t += dt;
      if (p.t >= p.life) { particles.splice(i, 1); continue; }
      p.vy += (p.grav || 0) * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
    for (var j = rings.length - 1; j >= 0; j--) {
      rings[j].r += dt * 190;
      rings[j].a -= dt * 2.4;
      if (rings[j].a <= 0) rings.splice(j, 1);
    }
  }

  /* ===== えを かく ===== */
  function rr(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawBackground() {
    var sky = ctx.createLinearGradient(0, 0, 0, VIEW_H);
    sky.addColorStop(0, "#2b1450");
    sky.addColorStop(0.45, "#6d2568");
    sky.addColorStop(0.78, "#c94b3f");
    sky.addColorStop(1, "#f2760a");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, viewW, VIEW_H);

    // ほし
    ctx.fillStyle = "rgba(255,255,255,.75)";
    for (var i = 0; i < 46; i++) {
      var sx = ((i * 173.3 - cameraX * 0.05) % (viewW + 40) + viewW + 40) % (viewW + 40) - 20;
      var sy = (i * 67.7) % 190 + 12;
      var tw = 0.5 + 0.5 * Math.sin(timeNow * 2.4 + i * 1.7);
      ctx.globalAlpha = 0.25 + 0.55 * tw;
      ctx.beginPath(); ctx.arc(sx, sy, i % 5 === 0 ? 2.4 : 1.5, 0, 6.29); ctx.fill();
    }
    ctx.globalAlpha = 1;

    // ゆうひ
    var sunX = viewW * 0.78, sunY = 150;
    var glow = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 150);
    glow.addColorStop(0, "rgba(255,205,90,.85)");
    glow.addColorStop(1, "rgba(255,140,40,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(sunX - 160, sunY - 160, 320, 320);
    ctx.fillStyle = "#ffd76a";
    ctx.beginPath(); ctx.arc(sunX, sunY, 44, 0, 6.29); ctx.fill();
    ctx.fillStyle = "#ffb02e";
    ctx.beginPath(); ctx.arc(sunX, sunY + 8, 44, 0.15, Math.PI - 0.15); ctx.fill();

    // くも
    ctx.fillStyle = "rgba(255,214,190,.5)";
    for (var c = 0; c < 6; c++) {
      var cx = ((c * 330 + 90 - cameraX * 0.12) % (viewW + 360) + viewW + 360) % (viewW + 360) - 180;
      var cy = 52 + (c % 3) * 44;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 58, 17, 0, 0, 6.29);
      ctx.ellipse(cx + 36, cy + 5, 42, 14, 0, 0, 6.29);
      ctx.ellipse(cx - 38, cy + 6, 40, 13, 0, 0, 6.29);
      ctx.fill();
    }

    // かざん（とおく）
    drawVolcanoes(0.16, 470, "#4a1e5e", 620);
    // おしろの とう（まんなか）
    drawCastles(0.3, 492, "#38134d");
    // おか（ちかく）
    drawHills(0.5, 520, "#2a0f42");
  }

  function drawVolcanoes(par, baseY, color, spacing) {
    ctx.fillStyle = color;
    var off = -((cameraX * par) % spacing);
    for (var x = off - spacing; x < viewW + spacing; x += spacing) {
      var peakX = x + spacing * 0.5, peakY = baseY - 250;
      ctx.beginPath();
      ctx.moveTo(x, baseY);
      ctx.lineTo(peakX - 46, peakY);
      ctx.lineTo(peakX + 46, peakY);
      ctx.lineTo(x + spacing, baseY);
      ctx.closePath(); ctx.fill();
      // ようがんの ながれ
      ctx.strokeStyle = "rgba(255,106,26,.9)";
      ctx.lineWidth = 9;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(peakX, peakY + 4);
      ctx.quadraticCurveTo(peakX - 26, peakY + 90, peakX - 62, baseY - 40);
      ctx.stroke();
      ctx.strokeStyle = "rgba(255,176,46,.85)";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(peakX + 12, peakY + 4);
      ctx.quadraticCurveTo(peakX + 40, peakY + 80, peakX + 86, baseY - 60);
      ctx.stroke();
      // ふんか
      ctx.fillStyle = "rgba(255,140,40,.95)";
      for (var i = 0; i < 5; i++) {
        var fy = peakY - 8 - ((timeNow * 46 + i * 23) % 62);
        var fx = peakX + Math.sin(timeNow * 3 + i * 2.1) * 20;
        ctx.globalAlpha = 1 - (peakY - fy) / 80;
        ctx.beginPath(); ctx.arc(fx, fy, 5 - i * 0.5, 0, 6.29); ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.fillStyle = color;
    }
  }

  function drawCastles(par, baseY, color) {
    ctx.fillStyle = color;
    var spacing = 520;
    var off = -((cameraX * par) % spacing);
    for (var x = off - spacing; x < viewW + spacing; x += spacing) {
      var bx = x + 150;
      ctx.fillRect(bx, baseY - 118, 92, 118);
      ctx.fillRect(bx - 34, baseY - 82, 34, 82);
      ctx.fillRect(bx + 92, baseY - 82, 34, 82);
      // やね
      ctx.beginPath();
      ctx.moveTo(bx - 8, baseY - 118); ctx.lineTo(bx + 46, baseY - 168); ctx.lineTo(bx + 100, baseY - 118);
      ctx.closePath(); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(bx - 40, baseY - 82); ctx.lineTo(bx - 17, baseY - 118); ctx.lineTo(bx + 6, baseY - 82);
      ctx.closePath(); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(bx + 86, baseY - 82); ctx.lineTo(bx + 109, baseY - 118); ctx.lineTo(bx + 132, baseY - 82);
      ctx.closePath(); ctx.fill();
      // まどの あかり
      ctx.fillStyle = "rgba(255,205,90,.95)";
      ctx.fillRect(bx + 38, baseY - 96, 15, 22);
      ctx.fillRect(bx - 24, baseY - 62, 11, 16);
      ctx.fillRect(bx + 104, baseY - 62, 11, 16);
      ctx.fillStyle = color;
    }
  }

  function drawHills(par, baseY, color) {
    ctx.fillStyle = color;
    var spacing = 430;
    var off = -((cameraX * par) % spacing);
    ctx.beginPath();
    ctx.moveTo(-10, VIEW_H);
    for (var x = off - spacing; x < viewW + spacing; x += spacing) {
      ctx.quadraticCurveTo(x + spacing * 0.5, baseY - 130, x + spacing, baseY - 18);
    }
    ctx.lineTo(viewW + 10, VIEW_H);
    ctx.closePath(); ctx.fill();
  }

  function drawPlatforms() {
    for (var i = 0; i < platforms.length; i++) {
      var p = platforms[i];
      var x = p.x - cameraX;
      if (x + p.w < -30 || x > viewW + 30) continue;
      var depth = 30;
      // いしの からだ（したは ほそく）
      ctx.fillStyle = "#5d4a7a";
      ctx.beginPath();
      ctx.moveTo(x + 3, p.y + 8);
      ctx.lineTo(x + p.w - 3, p.y + 8);
      ctx.lineTo(x + p.w - 26, p.y + depth + 16);
      ctx.lineTo(x + p.w / 2, p.y + depth + 30);
      ctx.lineTo(x + 26, p.y + depth + 16);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#6e5a8f";
      rr(x, p.y, p.w, depth, 11); ctx.fill();
      // いしの もよう
      ctx.strokeStyle = "rgba(40,22,66,.45)";
      ctx.lineWidth = 3;
      for (var k = 1; k < 4; k++) {
        var lx = x + (p.w / 4) * k + Math.sin(p.seed + k) * 8;
        ctx.beginPath(); ctx.moveTo(lx, p.y + 12); ctx.lineTo(lx - 4, p.y + depth - 4); ctx.stroke();
      }
      // うえの くさ
      ctx.fillStyle = "#3fae5a";
      rr(x - 3, p.y - 7, p.w + 6, 17, 8); ctx.fill();
      ctx.fillStyle = "#57c96f";
      rr(x - 3, p.y - 7, p.w + 6, 8, 4); ctx.fill();
      // くさの は
      ctx.strokeStyle = "#57c96f";
      ctx.lineWidth = 3;
      ctx.lineCap = "round";
      for (var g = 0; g < Math.floor(p.w / 46); g++) {
        var gx = x + 20 + g * 46 + ((p.seed * 13 + g * 29) % 18);
        ctx.beginPath();
        ctx.moveTo(gx, p.y - 6);
        ctx.quadraticCurveTo(gx - 3, p.y - 16, gx - 7, p.y - 19);
        ctx.moveTo(gx + 5, p.y - 6);
        ctx.quadraticCurveTo(gx + 6, p.y - 17, gx + 11, p.y - 20);
        ctx.stroke();
      }
      // はな
      if (p.w > 210) {
        var fx2 = x + 34 + (p.seed * 37) % (p.w - 68);
        ctx.fillStyle = "#ff8fb2";
        for (var pet = 0; pet < 5; pet++) {
          var a = pet / 5 * Math.PI * 2;
          ctx.beginPath(); ctx.arc(fx2 + Math.cos(a) * 5, p.y - 13 + Math.sin(a) * 5, 4.2, 0, 6.29); ctx.fill();
        }
        ctx.fillStyle = "#ffd23e";
        ctx.beginPath(); ctx.arc(fx2, p.y - 13, 3.6, 0, 6.29); ctx.fill();
      }
    }
  }

  function drawItems() {
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      if (it.taken) continue;
      var x = it.x - cameraX;
      if (x < -40 || x > viewW + 40) continue;
      var y = it.y + Math.sin(timeNow * 3 + it.phase) * 5;
      if (it.type === "coin") {
        var sq = Math.abs(Math.cos(timeNow * 4 + it.phase)) * 0.75 + 0.25;
        ctx.save();
        ctx.translate(x, y); ctx.scale(sq, 1);
        ctx.fillStyle = "#ffd23e";
        ctx.beginPath(); ctx.arc(0, 0, 14, 0, 6.29); ctx.fill();
        ctx.fillStyle = "#ffb02e";
        ctx.beginPath(); ctx.arc(0, 0, 10.5, 0, 6.29); ctx.fill();
        ctx.fillStyle = "#ffe98a";
        ctx.beginPath(); ctx.arc(0, 0, 6.5, 0, 6.29); ctx.fill();
        ctx.restore();
      } else {
        ctx.save();
        ctx.translate(x, y);
        var pulse = 1 + Math.sin(timeNow * 4 + it.phase) * 0.08;
        ctx.scale(pulse, pulse);
        ctx.shadowColor = "rgba(94,231,255,.9)";
        ctx.shadowBlur = 16;
        ctx.fillStyle = "#39c2e8";
        ctx.beginPath();
        ctx.moveTo(0, -20); ctx.lineTo(15, -6); ctx.lineTo(0, 22); ctx.lineTo(-15, -6);
        ctx.closePath(); ctx.fill();
        ctx.shadowBlur = 0;
        ctx.fillStyle = "#a5f0ff";
        ctx.beginPath();
        ctx.moveTo(0, -20); ctx.lineTo(15, -6); ctx.lineTo(-15, -6);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = "rgba(255,255,255,.9)";
        ctx.beginPath();
        ctx.moveTo(-6, -14); ctx.lineTo(1, -6); ctx.lineTo(-8, -6);
        ctx.closePath(); ctx.fill();
        ctx.restore();
      }
    }
  }

  function drawLava() {
    var top = lavaY;
    var grad = ctx.createLinearGradient(0, top, 0, VIEW_H);
    grad.addColorStop(0, "#ff8a1a");
    grad.addColorStop(0.25, "#f24e0c");
    grad.addColorStop(1, "#a81608");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(-10, VIEW_H + 10);
    ctx.lineTo(-10, top + Math.sin(timeNow * 3.2) * 4);
    for (var x = 0; x <= viewW + 40; x += 40) {
      var wy = top + Math.sin(timeNow * 3.4 + (x + cameraX) * 0.018) * 5;
      ctx.quadraticCurveTo(x - 20, wy - 7, x, wy);
    }
    ctx.lineTo(viewW + 10, VIEW_H + 10);
    ctx.closePath(); ctx.fill();

    // あかるい なみがしら
    ctx.strokeStyle = "#ffd23e";
    ctx.lineWidth = 5;
    ctx.lineCap = "round";
    ctx.beginPath();
    for (var x2 = 0; x2 <= viewW + 40; x2 += 40) {
      var wy2 = top + Math.sin(timeNow * 3.4 + (x2 + cameraX) * 0.018) * 5;
      if (x2 === 0) ctx.moveTo(x2 - 10, wy2);
      else ctx.quadraticCurveTo(x2 - 20, wy2 - 7, x2, wy2);
    }
    ctx.stroke();

    // あわ
    for (var i = 0; i < 16; i++) {
      var bx = ((i * 211.7 - cameraX * 0.85) % (viewW + 80) + viewW + 80) % (viewW + 80) - 40;
      var cyc = (timeNow * 0.55 + i * 0.37) % 1;
      var by = top + 14 + cyc * Math.max(10, VIEW_H - top - 22);
      var br = 4 + cyc * 9;
      ctx.fillStyle = "rgba(255,205,80," + (0.75 - cyc * 0.4) + ")";
      ctx.beginPath(); ctx.arc(bx, by, br, 0, 6.29); ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,.55)";
      ctx.beginPath(); ctx.arc(bx - br * 0.3, by - br * 0.3, br * 0.32, 0, 6.29); ctx.fill();
    }
    // くろい いわの かけら
    ctx.fillStyle = "rgba(70,16,10,.85)";
    for (var j = 0; j < 7; j++) {
      var rx = ((j * 317.3 - cameraX * 0.9) % (viewW + 160) + viewW + 160) % (viewW + 160) - 80;
      var ry = top + 12 + Math.sin(timeNow * 2.2 + j * 1.9) * 3;
      ctx.beginPath();
      ctx.ellipse(rx, ry, 30 + (j % 3) * 12, 8, 0, 0, 6.29);
      ctx.fill();
    }
  }

  function drawKing() {
    var x = player.x - cameraX;
    var feetY = player.y;
    var air = !player.grounded;
    var run = Math.sin(runPhase);
    var bob = player.grounded ? Math.abs(Math.cos(runPhase)) * -4 : 0;
    var tilt = air ? clamp(player.vy / 2600, -0.16, 0.22) : 0.06;

    // かげ
    if (player.grounded) {
      ctx.fillStyle = "rgba(30,10,50,.3)";
      ctx.beginPath(); ctx.ellipse(x, feetY + 5, 27, 7, 0, 0, 6.29); ctx.fill();
    }

    ctx.save();
    ctx.translate(x, feetY + bob);
    ctx.rotate(tilt);
    var sqY = 1 - squash * 0.35, sqX = 1 + squash * 0.28;
    ctx.scale(sqX, sqY);

    // まんと（あかい）
    var flutter = Math.sin(timeNow * 11) * 6 + (air ? -12 : 0);
    ctx.fillStyle = "#c81f3a";
    ctx.beginPath();
    ctx.moveTo(-6, -56);
    ctx.quadraticCurveTo(-40, -48 + flutter * 0.4, -52, -16 + flutter);
    ctx.quadraticCurveTo(-34, -8 + flutter, -16, -14);
    ctx.lineTo(-10, -40);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#e0344f";
    ctx.beginPath();
    ctx.moveTo(-6, -56);
    ctx.quadraticCurveTo(-30, -50 + flutter * 0.3, -40, -24 + flutter * 0.8);
    ctx.quadraticCurveTo(-24, -18, -12, -26);
    ctx.closePath(); ctx.fill();

    // あし
    ctx.lineCap = "round";
    ctx.strokeStyle = "#3a2a6e";
    ctx.lineWidth = 11;
    var legA, legB;
    if (air) {
      legA = { kx: 12, ky: -16, fx: 20, fy: -4 };
      legB = { kx: -8, ky: -18, fx: -16, fy: -8 };
    } else {
      legA = { kx: run * 16, ky: -15, fx: run * 24, fy: run > 0 ? -2 : -9 };
      legB = { kx: -run * 16, ky: -15, fx: -run * 24, fy: run > 0 ? -9 : -2 };
    }
    ctx.beginPath(); ctx.moveTo(-4, -26); ctx.quadraticCurveTo(legB.kx, legB.ky, legB.fx, legB.fy); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(5, -26); ctx.quadraticCurveTo(legA.kx, legA.ky, legA.fx, legA.fy); ctx.stroke();
    // くつ
    ctx.fillStyle = "#5a3418";
    ctx.beginPath(); ctx.ellipse(legA.fx + 5, legA.fy - 1, 10, 5.5, 0, 0, 6.29); ctx.fill();
    ctx.beginPath(); ctx.ellipse(legB.fx + 5, legB.fy - 1, 10, 5.5, 0, 0, 6.29); ctx.fill();

    // ろーぶ（むらさき）
    var robe = ctx.createLinearGradient(0, -62, 0, -14);
    robe.addColorStop(0, "#8b3fc0");
    robe.addColorStop(1, "#5e2489");
    ctx.fillStyle = robe;
    ctx.beginPath();
    ctx.moveTo(-17, -14);
    ctx.quadraticCurveTo(-20, -44, -13, -58);
    ctx.quadraticCurveTo(0, -66, 14, -58);
    ctx.quadraticCurveTo(21, -42, 18, -14);
    ctx.quadraticCurveTo(0, -8, -17, -14);
    ctx.closePath(); ctx.fill();
    // きんの へり
    ctx.strokeStyle = "#ffd23e";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-17, -15);
    ctx.quadraticCurveTo(0, -9, 18, -15);
    ctx.stroke();
    // おび
    ctx.fillStyle = "#ffb02e";
    rr(-16, -34, 34, 9, 4); ctx.fill();
    ctx.fillStyle = "#39c2e8";
    ctx.beginPath(); ctx.arc(2, -29.5, 4.6, 0, 6.29); ctx.fill();

    // うで
    ctx.strokeStyle = "#7a34ad";
    ctx.lineWidth = 10;
    var armSwing = air ? -20 : run * 15;
    ctx.beginPath(); ctx.moveTo(-9, -52); ctx.quadraticCurveTo(-20, -40, -18 - armSwing * 0.5, -28 + (air ? -8 : 0)); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(12, -52); ctx.quadraticCurveTo(23, -42, 21 + armSwing * 0.5, -30 + (air ? -14 : 0)); ctx.stroke();
    ctx.fillStyle = "#ffcf9e";
    ctx.beginPath(); ctx.arc(-18 - armSwing * 0.5, -28 + (air ? -8 : 0), 6, 0, 6.29); ctx.fill();
    ctx.beginPath(); ctx.arc(21 + armSwing * 0.5, -30 + (air ? -14 : 0), 6, 0, 6.29); ctx.fill();

    // あたま
    ctx.fillStyle = "#ffcf9e";
    ctx.beginPath(); ctx.arc(3, -74, 17, 0, 6.29); ctx.fill();
    // ひげ
    ctx.fillStyle = "#f4f0e6";
    ctx.beginPath();
    ctx.moveTo(-11, -70);
    ctx.quadraticCurveTo(-13, -50, 0, -44);
    ctx.quadraticCurveTo(4, -52, 8, -45);
    ctx.quadraticCurveTo(19, -52, 17, -70);
    ctx.quadraticCurveTo(3, -60, -11, -70);
    ctx.closePath(); ctx.fill();
    // はな・ほっぺ
    ctx.fillStyle = "#ffb27a";
    ctx.beginPath(); ctx.arc(14, -71, 4.4, 0, 6.29); ctx.fill();
    ctx.fillStyle = "rgba(255,130,130,.65)";
    ctx.beginPath(); ctx.arc(7, -66, 4.6, 0, 6.29); ctx.fill();
    // め
    var scared = lavaY - player.y < 76 && state === "playing";
    ctx.fillStyle = "#33241a";
    if (state === "over") {
      ctx.strokeStyle = "#33241a"; ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(6, -80); ctx.lineTo(13, -73);
      ctx.moveTo(13, -80); ctx.lineTo(6, -73);
      ctx.stroke();
    } else {
      ctx.beginPath(); ctx.arc(10, -77, scared ? 3.4 : 2.7, 0, 6.29); ctx.fill();
      ctx.fillStyle = "#fff";
      ctx.beginPath(); ctx.arc(11, -78, 1.1, 0, 6.29); ctx.fill();
    }
    // くち
    ctx.strokeStyle = "#a34a2a";
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    if (scared || state === "over") ctx.arc(12, -62, 3.6, 0, 6.29);
    else ctx.arc(10, -65, 5, 0.25, Math.PI * 0.75);
    ctx.stroke();

    // おうかん
    ctx.save();
    ctx.translate(2, -90);
    ctx.rotate(Math.sin(runPhase * 0.5) * 0.05 + (air ? -0.08 : 0));
    ctx.fillStyle = "#ffd23e";
    ctx.beginPath();
    ctx.moveTo(-16, 4);
    ctx.lineTo(-16, -12); ctx.lineTo(-8, -3);
    ctx.lineTo(-3, -17); ctx.lineTo(3, -4);
    ctx.lineTo(9, -18); ctx.lineTo(14, -4);
    ctx.lineTo(18, -12); ctx.lineTo(18, 4);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#ffb02e";
    rr(-16, 1, 34, 7, 3); ctx.fill();
    var jewelCols = ["#e0344f", "#39c2e8", "#3fae5a"];
    for (var ji = 0; ji < 3; ji++) {
      ctx.fillStyle = jewelCols[ji];
      ctx.beginPath(); ctx.arc(-8 + ji * 9.5, 4.5, 3, 0, 6.29); ctx.fill();
    }
    ctx.fillStyle = "#fff3b0";
    ctx.beginPath(); ctx.arc(-15, -13, 3.2, 0, 6.29); ctx.fill();
    ctx.beginPath(); ctx.arc(1, -18, 3.4, 0, 6.29); ctx.fill();
    ctx.beginPath(); ctx.arc(17, -13, 3.2, 0, 6.29); ctx.fill();
    ctx.restore();

    ctx.restore();
  }

  function drawParticles() {
    for (var i = 0; i < particles.length; i++) {
      var p = particles[i];
      var a = 1 - p.t / p.life;
      var x = p.x - cameraX;
      if (p.color.indexOf("rgba") === 0) ctx.fillStyle = p.color + (a * 0.55) + ")";
      else { ctx.globalAlpha = a; ctx.fillStyle = p.color; }
      ctx.beginPath(); ctx.arc(x, p.y, p.r * (p.star ? a : 1.4 - a * 0.4), 0, 6.29); ctx.fill();
      ctx.globalAlpha = 1;
    }
    for (var j = 0; j < rings.length; j++) {
      var r = rings[j];
      ctx.strokeStyle = "rgba(255,210,62," + Math.max(0, r.a) + ")";
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.ellipse(r.x - cameraX, r.y, r.r, r.r * 0.36, 0, 0, 6.29);
      ctx.stroke();
    }
  }

  function draw() {
    ctx.save();
    if (shake > 0) ctx.translate(rand(-shake, shake), rand(-shake, shake));
    drawBackground();
    drawPlatforms();
    drawItems();
    drawLava();
    drawKing();
    drawParticles();
    ctx.restore();
  }

  /* ===== がめんの おおきさ ===== */
  function resize() {
    var rect = stage.getBoundingClientRect();
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.max(1, Math.round(rect.width * dpr));
    canvas.height = Math.max(1, Math.round(rect.height * dpr));
    viewW = clamp(VIEW_H * (rect.width / Math.max(1, rect.height)), 430, 980);
    var scale = canvas.height / VIEW_H;
    ctx.setTransform(scale, 0, 0, scale, (canvas.width - viewW * scale) / 2, 0);
  }
  window.addEventListener("resize", resize);

  /* ===== ながれ ===== */
  function startGame() {
    ensureAudio();
    resetGame();
    state = "playing";
    startOverlay.hidden = true;
    pauseOverlay.hidden = true;
    overOverlay.hidden = true;
    jumpBtn.textContent = "じゃんぷ！";
    sfx.start();
  }

  function gameOver() {
    if (state !== "playing") return;
    state = "over";
    shake = 9;
    warnEl.className = "";
    sparkle(player.x, lavaY - 16, 30, "#ffb02e");
    sparkle(player.x, lavaY - 30, 18, "#ff6a1a");
    sfx.over();
    var d = Math.floor(distance), s = score();
    var newBest = s > best.score;
    if (newBest) best = { dist: d, score: s };
    var rank;
    if (d >= 350) rank = "でんせつの おうさま！";
    else if (d >= 230) rank = "おうさまきゅう！ すごい！";
    else if (d >= 130) rank = "とっても すごい！";
    else if (d >= 60) rank = "いい かんじ！";
    else rank = "もうすこし！ つぎは いけるよ";
    document.getElementById("rank").textContent = rank;
    document.getElementById("r-dist").textContent = d;
    document.getElementById("r-score").textContent = s;
    document.getElementById("r-gems").textContent = gems;
    document.getElementById("r-coins").textContent = coins;
    document.getElementById("best-line").textContent = newBest
      ? "やった！ あたらしい さいこうきろく！"
      : "さいこうきろく： " + best.dist + " めーとる／" + best.score + " てん";
    jumpBtn.textContent = "じゃんぷ！";
    setTimeout(function () { if (state === "over") overOverlay.hidden = false; }, 650);
  }

  function pauseGame() {
    if (state !== "playing") return;
    state = "paused";
    holding = false;
    pauseOverlay.hidden = false;
  }
  function resumeGame() {
    if (state !== "paused") return;
    ensureAudio();
    state = "playing";
    pauseOverlay.hidden = true;
    sfx.click();
  }

  /* ===== そうさ ===== */
  function bindPress(el) {
    el.addEventListener("pointerdown", function (e) {
      e.preventDefault();
      jumpBtn.classList.add("pressed");
      pressJump();
    });
    var release = function (e) {
      if (e) e.preventDefault();
      jumpBtn.classList.remove("pressed");
      releaseJump();
    };
    el.addEventListener("pointerup", release);
    el.addEventListener("pointercancel", release);
    el.addEventListener("pointerleave", release);
    el.addEventListener("contextmenu", function (e) { e.preventDefault(); });
  }
  bindPress(canvas);
  bindPress(jumpBtn);

  document.getElementById("start-btn").addEventListener("click", startGame);
  document.getElementById("again-btn").addEventListener("click", startGame);
  document.getElementById("resume-btn").addEventListener("click", resumeGame);
  document.getElementById("restart-btn").addEventListener("click", startGame);
  pauseBtn.addEventListener("click", function () {
    ensureAudio();
    if (state === "playing") { pauseGame(); sfx.click(); }
    else if (state === "paused") resumeGame();
  });
  soundBtn.addEventListener("click", function () {
    ensureAudio();
    soundOn = !soundOn;
    soundIcon.textContent = soundOn ? "♪" : "×";
    soundLabel.textContent = soundOn ? "おと あり" : "おと なし";
    if (soundOn) sfx.click();
  });

  var keyDown = false;
  window.addEventListener("keydown", function (e) {
    if (e.code === "Space" || e.code === "ArrowUp") {
      e.preventDefault();
      if (e.repeat || keyDown) return;
      keyDown = true;
      jumpBtn.classList.add("pressed");
      if (state === "paused") { resumeGame(); return; }
      pressJump();
    } else if (e.code === "KeyP" || e.code === "Escape") {
      if (state === "playing") pauseGame();
      else if (state === "paused") resumeGame();
    } else if (e.code === "Enter") {
      if (state === "start" || state === "over") startGame();
      else if (state === "paused") resumeGame();
    }
  });
  window.addEventListener("keyup", function (e) {
    if (e.code === "Space" || e.code === "ArrowUp") {
      keyDown = false;
      jumpBtn.classList.remove("pressed");
      releaseJump();
    }
  });
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) pauseGame();
  });

  /* ===== めいんの わ ===== */
  var lastT = performance.now();
  function frame(now) {
    var dt = Math.min(0.033, (now - lastT) / 1000);
    lastT = now;
    timeNow += dt;
    if (state === "playing") update(dt);
    else if (state === "start") {
      // すたーとがめんでも すこし うごく
      runPhase += dt * 9;
      cameraX = player.x - viewW * 0.17;
      if (Math.random() < dt * 8) {
        particles.push({
          x: cameraX + rand(0, viewW), y: lavaY - rand(0, 6),
          vx: rand(-14, 14), vy: rand(-85, -40),
          r: rand(2.5, 5), life: rand(0.7, 1.4), t: 0,
          color: "#ffb02e", grav: -30, star: true
        });
      }
    }
    if (state !== "paused") updateParticles(dt);
    draw();
    requestAnimationFrame(frame);
  }

  resize();
  resetGame();
  jumpBtn.textContent = "じゃんぷ！";
  requestAnimationFrame(frame);
})();

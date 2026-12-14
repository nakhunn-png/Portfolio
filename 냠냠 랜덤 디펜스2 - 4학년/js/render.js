/* 전투 화면 그리기 (field 캔버스). 배경은 스테이지마다 한 번만 bg 캔버스에 그린다. */
var G = globalThis.G || (globalThis.G = {});

G.Render = (function () {
  var bg, fg, bctx, ctx, darkCanvas = null, tintCanvas = null;
  // 2026-12-01 강화한 무기 그림 (이모지를 한 번만 그려 두고 돌려 쓴다)
  var WEAPON_EMOJI = { sword: '🗡️', spear: '🔱' }, emojiCache = {};
  // 화살: 나무 살 + 쇠 촉 + 빨간 깃 (size = 전체 길이쯤). 날아가는 쪽(ang)을 본다
  function drawArrow(x, y, ang, size) {
    var L = size * 1.25, w = Math.max(2, size / 9);
    ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.lineCap = 'round';
    ctx.strokeStyle = '#3a2a3f'; ctx.lineWidth = w + 2; ctx.beginPath(); ctx.moveTo(-L / 2, 0); ctx.lineTo(L / 2 - w * 2, 0); ctx.stroke();
    ctx.strokeStyle = '#a8743f'; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(-L / 2, 0); ctx.lineTo(L / 2 - w * 2, 0); ctx.stroke();
    ctx.fillStyle = '#d9dee3'; ctx.strokeStyle = '#3a2a3f'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(L / 2 + w, 0); ctx.lineTo(L / 2 - w * 3, -w * 2); ctx.lineTo(L / 2 - w * 3, w * 2); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#e8505b';
    [-1, 1].forEach(function (sg) { ctx.beginPath(); ctx.moveTo(-L / 2 + w * 4, 0); ctx.lineTo(-L / 2, sg * w * 2.2); ctx.lineTo(-L / 2 - w, sg * w * 2.2); ctx.lineTo(-L / 2 + w * 2, 0); ctx.closePath(); ctx.fill(); ctx.stroke(); });
    ctx.restore();
  }
  // 총알: 놋쇠 몸통 + 구리 머리, 뒤로 바람 줄 2개
  function drawBullet(x, y, ang, size) {
    var L = size * 0.95, h = size * 0.42;
    ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
    ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 2; ctx.lineCap = 'round';
    [-h * 0.3, h * 0.3].forEach(function (oy) { ctx.beginPath(); ctx.moveTo(-L * 1.2, oy); ctx.lineTo(-L * 0.65, oy); ctx.stroke(); });
    ctx.strokeStyle = '#3a2a3f'; ctx.lineWidth = 2;
    ctx.fillStyle = '#e8b53a'; ctx.beginPath(); ctx.rect(-L / 2, -h / 2, L * 0.55, h); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#d0703a'; ctx.beginPath(); ctx.moveTo(L * 0.05, -h / 2); ctx.quadraticCurveTo(L * 0.5, -h / 2, L / 2, 0); ctx.quadraticCurveTo(L * 0.5, h / 2, L * 0.05, h / 2); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.fillRect(-L / 2 + 3, -h / 2 + 2, L * 0.45, Math.max(2, h * 0.18));
    ctx.restore();
  }
  function emojiCanvas(ch, px) {
    var key = ch + px;
    if (!emojiCache[key]) {
      var c = document.createElement('canvas'), n = Math.ceil(px * 1.4); c.width = c.height = n;
      var g = c.getContext('2d'); g.font = px + 'px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(ch, n / 2, n / 2 + px * 0.06); emojiCache[key] = c;
    }
    return emojiCache[key];
  }
  function drawEmoji(ch, x, y, size, ang, alpha) {
    var c = emojiCanvas(ch, Math.round(size));
    ctx.save(); ctx.globalAlpha = alpha; ctx.translate(x, y); if (ang) ctx.rotate(ang); ctx.drawImage(c, -c.width / 2, -c.height / 2); ctx.restore();
  }
  var SHOT_COLOR = { sword: '#ffffff', archer: '#8a5a32', mage: '#7fe3ff', knight: '#c9a05a', chef: '#ffd23f', ice: '#bdf3ff', hero: '#ffe27a' };

  function init() {
    bg = document.getElementById('bg'); fg = document.getElementById('field');
    bctx = bg.getContext('2d'); ctx = fg.getContext('2d');
  }
  // L: { paths, slots, hero } (전투 B 도 같은 이름을 갖고 있다)
  function drawBackground(stageNo, L) {
    bctx.clearRect(0, 0, 960, 540);
    var st = G.stageByNo(stageNo), art = (st && st.bg) || stageNo;   // 2026-12-11 새 섬의 스테이지는 빌려 온 모습(bg)의 배경을 그린다
    G.MapArt.draw(bctx, art, { paths: L.paths, slots: L.slots, hero: L.hero !== undefined ? L.hero : L.heroPos, diff: L.diff });
  }
  function clear() { ctx.clearRect(0, 0, 960, 540); }

  function heroSprite(id, x, y, t, cast) {
    var jump = cast > 0 ? -8 : Math.sin(t * 2.4) * 2;
    if (cast > 0) { ctx.fillStyle = 'rgba(255,226,122,.55)'; ctx.beginPath(); ctx.arc(x, y - 30, 40, 0, Math.PI * 2); ctx.fill(); }
    G.Pixel.drawSprite(ctx, G.CharArt.sprite(id), x, y + 4 + jump, 72, false);
  }

  // 2026-12-11 레전더리 별: 2성부터 발밑에 금색 별
  function drawStars(x, y, n) {
    if (!(n > 1)) return;
    ctx.font = '15px Jua, sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 3; ctx.strokeStyle = '#3a2a3f';
    var txt = new Array(n + 1).join('★'); ctx.strokeText(txt, x, y + 22); ctx.fillStyle = '#ffd23f'; ctx.fillText(txt, x, y + 22);
  }
  // 준비 시간에도 출전 칸 친구들과 영웅이 보이도록
  function drawUnits(L, lineup, heroId, t, selected) {
    L.slots.forEach(function (s, i) {
      if (selected === i) {
        ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 5; ctx.beginPath(); ctx.ellipse(s.x, s.y, 44, 18, 0, 0, Math.PI * 2); ctx.stroke();
      }
      var id = lineup[i]; if (!id) return;
      G.Pixel.drawSprite(ctx, G.CharArt.sprite(id), s.x, s.y + 4 + Math.sin(t * 3 + i) * 2, 64, false);
      drawStars(s.x, s.y, lineup.stars && lineup.stars[i]);
    });
    if (heroId) heroSprite(heroId, L.heroPos.x, L.heroPos.y, t, 0);
  }

  function frame(B, t) {
    clear();
    // 느림 구역
    B.zones.forEach(function (z) {
      var a = 1 - z.t / z.life;
      ctx.fillStyle = 'rgba(127,119,221,' + (0.28 * a + 0.1) + ')'; ctx.strokeStyle = 'rgba(206,203,246,' + (0.8 * a) + ')'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(z.x, z.y, z.r, 0, Math.PI * 2); ctx.fill(); ctx.setLineDash([10, 8]); ctx.lineDashOffset = -t * 30; ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = '#ffffff'; ctx.font = '26px Jua, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('⏳', z.x, z.y + 9);
    });
    // 길막기 방패
    B.barriers.forEach(function (b) {
      var blink = b.life - b.t < 1.2 && Math.floor(t * 8) % 2;
      if (blink) return;
      ctx.fillStyle = '#3aa0f0'; ctx.strokeStyle = '#3a2a3f'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(b.x - 26, b.y - 40); ctx.lineTo(b.x + 26, b.y - 40); ctx.lineTo(b.x + 26, b.y - 10); ctx.lineTo(b.x, b.y + 8); ctx.lineTo(b.x - 26, b.y - 10); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ffffff'; ctx.fillRect(b.x - 3, b.y - 34, 6, 30); ctx.fillRect(b.x - 13, b.y - 24, 26, 6);
    });
    // 보스 공격 예고: 빨간 원이 점점 차오르고, 다 차면 떨어진다
    B.hazards.forEach(function (z) {
      var k = Math.min(1, z.t / z.warn);
      ctx.fillStyle = 'rgba(226,75,74,.18)'; ctx.strokeStyle = '#e24b4a'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(z.x, z.y, z.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(226,75,74,.45)'; ctx.beginPath(); ctx.arc(z.x, z.y, z.r * k, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffffff'; ctx.font = '26px Jua, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('!', z.x, z.y + 9);
    });
    // 적 (y 순서)
    var list = B.enemies.slice().sort(function (a, b) { return G.Battle.pos(B, a).y - G.Battle.pos(B, b).y; });
    list.forEach(function (e) {
      var p = G.Battle.pos(B, e), hop = e.blocked ? 0 : Math.abs(Math.sin(t * 8 + e.bob)) * 4;
      ctx.fillStyle = 'rgba(58,42,63,.22)'; ctx.beginPath(); ctx.ellipse(p.x, p.y + 2, 15, 5, 0, 0, Math.PI * 2); ctx.fill();
      if (e.turbo) { ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(p.x, p.y - 20, 24, 0, Math.PI * 2); ctx.stroke(); }
      // 느려지거나 얼면 몸 색이 파랗게 바뀐다 (얼면 더 밝은 얼음색). 따로 글자나 효과는 넣지 않는다.
      // 그림을 따로 그린 뒤 그 위에만 파란색을 덧칠한다 (원래 색과 상관없이 확실히 파랗게)
      var MB = G.CONFIG.midBoss, big = e.mid ? 44 * (MB ? MB.size : 3) : e.trait === 'tank' ? 52 : 44;
      if (e.mid) { ctx.fillStyle = 'rgba(226,75,74,.28)'; ctx.beginPath(); ctx.ellipse(p.x, p.y + 4, 56, 16, 0, 0, Math.PI * 2); ctx.fill(); }
      if (e.trait === 'fast' && !e.blocked && !(e.stunT > 0)) {   // 빠른 적: 뒤에 바람 줄
        var back = p.dx < 0 ? 1 : -1; ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 3;
        for (var wl = 0; wl < 3; wl++) { var ly = p.y - 12 - wl * 10, lx = p.x + back * (22 + (t * 90 + wl * 9) % 10); ctx.beginPath(); ctx.moveTo(lx, ly); ctx.lineTo(lx + back * 16, ly); ctx.stroke(); }
      }
      var spr = G.EnemyArt.sprite(e.type, (e.boss || e.mini || e.mid) ? 0 : e.id % 3), sx = p.x, sy = p.y - hop + (e.boss ? 18 : e.mini ? 10 : e.mid ? 14 : 0), size = e.boss ? 124 : e.mini ? 84 : big;
      var tint = e.hit > 0 ? null : (!e.boss && e.stunT > 0 && e.stunKind === 'ice') ? 'rgba(150,215,255,.78)' : (e.slowT > 0 || e.zoneSlow < 1) ? 'rgba(40,120,255,.62)' : null;
      if (tint) {
        if (!tintCanvas) { tintCanvas = document.createElement('canvas'); tintCanvas.width = 200; tintCanvas.height = 200; }   // 중간 보스(132)도 들어간다
        var tc = tintCanvas.getContext('2d');
        tc.globalCompositeOperation = 'source-over'; tc.clearRect(0, 0, 200, 200);
        G.Pixel.drawSprite(tc, spr, 100, 180, size, p.dx < 0);
        tc.globalCompositeOperation = 'source-atop'; tc.fillStyle = tint; tc.fillRect(0, 0, 200, 200);
        ctx.drawImage(tintCanvas, sx - 100, sy - 180);
      } else {
        ctx.save();
        if (e.hit > 0) ctx.filter = 'brightness(1.8)';
        G.Pixel.drawSprite(ctx, spr, sx, sy, size, p.dx < 0);
        ctx.restore();
      }
      if (!e.boss && e.stunT > 0) {   // 자동 능력: 경직이면 노란 별 (얼림은 색으로만)
        if (e.stunKind !== 'ice') { ctx.fillStyle = '#ffd23f'; ctx.font = '14px Jua, sans-serif'; ctx.textAlign = 'center'; for (var sq = 0; sq < 2; sq++) ctx.fillText('★', p.x + Math.cos(t * 7 + sq * 3.1) * 14, p.y - 50 + Math.sin(t * 7 + sq * 3.1) * 4); }
      }
      if (e.boss) {
        if (e.stunT > 0) { ctx.fillStyle = '#ffd23f'; ctx.font = '24px Jua, sans-serif'; ctx.textAlign = 'center'; for (var q = 0; q < 3; q++) ctx.fillText('★', p.x + Math.cos(t * 5 + q * 2.1) * 40, p.y - 108 + Math.sin(t * 5 + q * 2.1) * 10); }
        if (B.bossType === 'octopus') {   // 아직 남은 다리 수만큼 분홍 동그라미
          var left = B.legs.filter(function (l) { return !l.cut; }).length;
          for (var lg = 0; lg < left; lg++) { var a = Math.PI * (0.15 + 0.7 * lg / 7); ctx.fillStyle = '#ed93b1'; ctx.strokeStyle = '#3a2a3f'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(p.x + Math.cos(a) * 70, p.y - 10 + Math.sin(a) * 26, 7, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
        }
        return;
      }
      if (e.shield > 0) {   // 방어막 (해파리는 거품, 다른 적은 노란 방어막)
        var bubbleOne = e.type === 'jellyfish';
        ctx.fillStyle = bubbleOne ? 'rgba(191,230,255,.35)' : 'rgba(255,226,122,.28)'; ctx.strokeStyle = bubbleOne ? 'rgba(255,255,255,.9)' : 'rgba(255,200,60,.95)'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(p.x, p.y - 22, 26, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(p.x - 10, p.y - 34, 4, 0, Math.PI * 2); ctx.fill();
        for (var k = 0; k < e.shield; k++) { ctx.fillStyle = '#7fd3ff'; ctx.beginPath(); ctx.arc(p.x - 8 + k * 8, p.y - 56, 3, 0, Math.PI * 2); ctx.fill(); }
      } else {
        var w = e.mini ? 70 : e.mid ? 100 : e.trait === 'tank' ? 42 : 34, f = Math.max(0, e.hp / e.maxHp), by = e.mini ? p.y - 86 : e.mid ? p.y - 140 : e.trait === 'tank' ? p.y - 62 : p.y - 54;   // 작은 보스·중간 보스는 막대가 길다
        if (e.mid) { ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#3a2a3f'; ctx.lineWidth = 4; ctx.font = '18px Jua, sans-serif'; ctx.textAlign = 'center'; ctx.strokeText('중간 보스', p.x, by - 6); ctx.fillText('중간 보스', p.x, by - 6); }
        ctx.fillStyle = '#3a2a3f'; ctx.fillRect(p.x - w / 2 - 2, by, w + 4, 8);
        ctx.fillStyle = f > 0.5 ? '#6fdc73' : f > 0.25 ? '#ffc04d' : '#ff6b6b'; ctx.fillRect(p.x - w / 2, by + 2, w * f, 4);
      }
    });
    // 친구들
    if (B.drag) {   // 친구를 끌고 있으면 놓을 수 있는 칸을 보여 준다
      B.slots.forEach(function (sl, i) {
        var on = B.drag.over === i;
        ctx.strokeStyle = on ? '#ffd23f' : 'rgba(255,255,255,.7)'; ctx.lineWidth = on ? 6 : 3; ctx.setLineDash(on ? [] : [8, 6]);
        ctx.beginPath(); ctx.ellipse(sl.x, sl.y, 44, 18, 0, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
      });
    }
    if (B.selSlot >= 0 && B.slots[B.selSlot]) {   // 2026-12-01 눌러서 고른 친구: 노란 고리 (다른 칸을 누르면 옮겨진다)
      var ss = B.slots[B.selSlot];
      ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 5; ctx.setLineDash([10, 6]); ctx.beginPath(); ctx.ellipse(ss.x, ss.y, 44, 17, 0, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
      B.slots.forEach(function (sl, i) { if (i === B.selSlot) return; ctx.strokeStyle = 'rgba(255,210,63,.55)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(sl.x, sl.y, 38, 14, 0, 0, Math.PI * 2); ctx.stroke(); });
    }
    B.units.forEach(function (u) {
      if (B.drag && B.drag.slot === u.slot) { ctx.globalAlpha = 0.35; G.Pixel.drawSprite(ctx, G.CharArt.sprite(u.id), u.x, u.y + 4, 64, false); ctx.globalAlpha = 1; return; }
      if (u.eaten > 0) {   // 마왕에게 삼켜짐
        ctx.fillStyle = 'rgba(90,42,142,.5)'; ctx.beginPath(); ctx.ellipse(u.x, u.y, 36, 14, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffffff'; ctx.font = '18px Jua, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('꿀꺽! ' + Math.ceil(u.eaten), u.x, u.y - 10);
        return;
      }
      var jump = u.flash > 0 ? -4 : Math.sin(t * 3 + u.slot) * 2;
      if (B.cheerT > 0) { ctx.fillStyle = 'rgba(255,90,122,.25)'; ctx.beginPath(); ctx.arc(u.x, u.y - 28, 34, 0, Math.PI * 2); ctx.fill(); }
      if (u.rapid) { ctx.strokeStyle = 'rgba(255,154,31,.9)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(u.x, u.y - 28, 36 + Math.sin(t * 20) * 3, 0, Math.PI * 2); ctx.stroke(); }   // 연사 모드
      G.Pixel.drawSprite(ctx, G.CharArt.sprite(u.id), u.x, u.y + 4 + (u.frozen > 0 ? 0 : jump), 64, false);
      drawStars(u.x, u.y, u.star);
      if (u.frozen > 0) {
        ctx.fillStyle = 'rgba(191,230,255,.6)'; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3;
        ctx.fillRect(u.x - 28, u.y - 62, 56, 66); ctx.strokeRect(u.x - 28, u.y - 62, 56, 66);
      }
      if (B.cheerT > 0) { ctx.fillStyle = '#ff5a7a'; ctx.font = '18px Jua, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('▲', u.x + 26, u.y - 56 + Math.sin(t * 6) * 3); }
    });
    if (B.drag && B.drag.id) G.Pixel.drawSprite(ctx, G.CharArt.sprite(B.drag.id), B.drag.x, B.drag.y + 30, 76, false);   // 손가락 밑의 친구
    if (B.hero) {
      if (B.bossPhase && B.hero.tx !== undefined && Math.hypot(B.hero.tx - B.hero.x, B.hero.ty - B.hero.y) > 6) {
        ctx.strokeStyle = 'rgba(255,226,122,.9)'; ctx.lineWidth = 3; ctx.setLineDash([6, 6]);
        ctx.beginPath(); ctx.moveTo(B.hero.x, B.hero.y); ctx.lineTo(B.hero.tx, B.hero.ty); ctx.stroke(); ctx.setLineDash([]);
        ctx.beginPath(); ctx.arc(B.hero.tx, B.hero.ty, 10, 0, Math.PI * 2); ctx.stroke();
      }
      if (B.bossPhase) { ctx.fillStyle = 'rgba(255,226,122,.55)'; ctx.beginPath(); ctx.ellipse(B.hero.x, B.hero.y + 2, 30, 11, 0, 0, Math.PI * 2); ctx.fill(); }
      heroSprite(B.hero.id, B.hero.x, B.hero.y, t, B.hero.cast);
      if (B.hero.stunT > 0) { ctx.fillStyle = '#ffd23f'; ctx.font = '20px Jua, sans-serif'; ctx.textAlign = 'center'; for (var hs = 0; hs < 3; hs++) ctx.fillText('★', B.hero.x + Math.cos(t * 6 + hs * 2.1) * 24, B.hero.y - 80 + Math.sin(t * 6 + hs * 2.1) * 6); }
    }
    // 공격
    // 2026-11-27 상점에서 산 무기가 공격 모양에 보인다: 검·창·활(그 등급 친구)·총(영웅)은 공이 커지고 금빛 테, 따발총은 총구 불꽃과 총알 줄
    // 2026-12-01 (사용자 요청) 강화 +1 부터는 공 대신 진짜 무기: 검(빙글빙글)·창(날아가는 쪽), 활은 화살, 총은 총알. 단계가 오를수록 더 크게. 따발총은 굵기 대신 연사
    var SH = B.shop || {}, mgun = SH.mgun || 0;
    B.shots.forEach(function (s) {
      if (s.t < 0) return;   // 따발총 연사: 아직 안 쏜 것
      var k = s.t / s.life, x = s.x + (s.tx - s.x) * k, y = s.y + (s.ty - s.y) * k;
      var wkey = s.job === 'hero' ? 'gun' : s.grade === 'normal' ? 'sword' : s.grade === 'epic' ? 'spear' : 'bow', wl = SH[wkey] || 0;
      var hero = s.job === 'hero', base = s.job === 'mage' || hero ? 8 : 5, dir = Math.atan2(s.ty - s.y, s.tx - s.x);
      // 따발총: 쏠 때마다 총구 불꽃 (사기는 노란 별, 강화부터 💥). 굵은 줄 대신 같은 공격이 여러 번 날아간다 (battle.js 의 echo)
      if (mgun && k < 0.4) {
        var mk = 1 - k / 0.4;
        if (mgun >= 2) drawEmoji('💥', s.x, s.y, (18 + (mgun - 2) * 6) * (0.6 + 0.4 * mk), 0, mk);
        else {
          var mr = 9 * mk; ctx.fillStyle = 'rgba(255,226,90,' + mk + ')'; ctx.beginPath();
          for (var q = 0; q < 10; q++) { var qa = q * Math.PI / 5, qr = q % 2 ? mr * 0.45 : mr; ctx.lineTo(s.x + Math.cos(qa) * qr, s.y + Math.sin(qa) * qr); }
          ctx.closePath(); ctx.fill();
        }
      }
      if (wl >= 2) {   // 강화 +1·+2·+3: 검·창은 그 무기, 활은 화살, 총은 총알이 날아간다
        var size = (hero ? 30 : 24) + (wl - 2) * 11;
        ctx.fillStyle = 'rgba(255,210,63,.3)'; ctx.beginPath(); ctx.arc(x, y, size * 0.5, 0, Math.PI * 2); ctx.fill();
        if (wkey === 'bow') drawArrow(x, y, dir, size);
        else if (wkey === 'gun') drawBullet(x, y, dir, size);
        else drawEmoji(WEAPON_EMOJI[wkey], x, y, size, wkey === 'spear' ? dir + Math.PI / 2 : s.t * 38, 1);
        return;
      }
      var r = base + (wl ? (hero ? 4 : 2) : 0);   // 사기만 했을 때: 공이 커지고 금빛 테
      ctx.fillStyle = SHOT_COLOR[s.job] || '#fff'; ctx.strokeStyle = '#3a2a3f'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      if (wl) { ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(x, y, r + 3, 0, Math.PI * 2); ctx.stroke(); }
    });
    // 효과
    B.fx.forEach(function (f) {
      var k = Math.max(0, f.t) / f.life;
      if (f.t < 0) return;
      if (f.kind === 'pop' || f.kind === 'bubblePop') {
        ctx.globalAlpha = 1 - k; ctx.fillStyle = f.kind === 'pop' ? '#fff3a8' : '#bfe6ff';
        for (var i = 0; i < 6; i++) { var a = i * Math.PI / 3; ctx.beginPath(); ctx.arc(f.x + Math.cos(a) * 26 * k, f.y - 20 + Math.sin(a) * 26 * k, 4, 0, Math.PI * 2); ctx.fill(); }
        ctx.globalAlpha = 1;
      } else if (f.kind === 'boom') {
        ctx.globalAlpha = 0.6 * (1 - k); ctx.strokeStyle = '#7fe3ff'; ctx.lineWidth = 6;
        ctx.beginPath(); ctx.arc(f.x, f.y - 14, f.r * (0.4 + 0.6 * k), 0, Math.PI * 2); ctx.stroke(); ctx.globalAlpha = 1;
      } else if (f.kind === 'arrows') {
        ctx.strokeStyle = '#8a5a32'; ctx.lineWidth = 3;
        for (var j = 0; j < 14; j++) {
          var ax = f.x + Math.cos(j * 2.4) * f.r * ((j % 5) / 5), ay = f.y + Math.sin(j * 2.4) * f.r * 0.6 * ((j % 5) / 5), drop = (1 - k) * 160;
          ctx.beginPath(); ctx.moveTo(ax - 8, ay - drop - 26); ctx.lineTo(ax, ay - drop); ctx.stroke();
        }
        ctx.strokeStyle = 'rgba(224,96,58,' + (1 - k) + ')'; ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(f.x, f.y, f.r, f.r * 0.6, 0, 0, Math.PI * 2); ctx.stroke();
      } else if (f.kind === 'meteor') {
        var mx = f.x + (1 - k) * 160, my = f.y - 20 - (1 - k) * 360;
        if (k < 0.85) {
          ctx.strokeStyle = 'rgba(255,176,46,.8)'; ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(mx + 40, my - 80); ctx.lineTo(mx, my); ctx.stroke();
          ctx.fillStyle = '#ff6b3a'; ctx.beginPath(); ctx.arc(mx, my, 14, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#ffe066'; ctx.beginPath(); ctx.arc(mx - 3, my - 3, 6, 0, Math.PI * 2); ctx.fill();
        } else { ctx.fillStyle = 'rgba(255,176,46,.7)'; ctx.beginPath(); ctx.arc(f.x, f.y - 14, 40, 0, Math.PI * 2); ctx.fill(); }
      } else if (f.kind === 'flash') {
        ctx.fillStyle = 'rgba(255,120,60,' + 0.35 * (1 - k) + ')'; ctx.fillRect(0, 0, 960, 540);
      } else if (f.kind === 'cheer') {
        ctx.strokeStyle = 'rgba(255,90,122,' + (1 - k) + ')'; ctx.lineWidth = 8; ctx.beginPath(); ctx.arc(f.x, f.y - 30, 40 + k * 500, 0, Math.PI * 2); ctx.stroke();
      } else if (f.kind === 'impact') {
        ctx.fillStyle = 'rgba(226,75,74,' + 0.6 * (1 - k) + ')'; ctx.beginPath(); ctx.arc(f.x, f.y, f.r * (1 + k * 0.4), 0, Math.PI * 2); ctx.fill();
      } else if (f.kind === 'slash') {   // 레전더리 검사: 주위 베기
        ctx.strokeStyle = 'rgba(255,255,255,' + (1 - k) + ')'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(f.x, f.y - 16, f.r * (0.5 + 0.5 * k), 0, Math.PI * 1.6); ctx.stroke();
      } else if (f.kind === 'word') {
        ctx.globalAlpha = 1 - k; ctx.fillStyle = '#ff9a1f'; ctx.strokeStyle = '#3a2a3f'; ctx.lineWidth = 3; ctx.font = '18px Jua, sans-serif'; ctx.textAlign = 'center';
        ctx.strokeText(f.text, f.x, f.y - k * 14); ctx.fillText(f.text, f.x, f.y - k * 14); ctx.globalAlpha = 1;
      } else if (f.kind === 'crit') {
        ctx.globalAlpha = 1 - k; ctx.fillStyle = '#ff5a3a'; ctx.font = '18px Jua, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('치명타!', f.x, f.y - k * 16); ctx.globalAlpha = 1;
      } else if (f.kind === 'snow') {
        ctx.fillStyle = 'rgba(255,255,255,' + 0.6 * (1 - k) + ')';
        for (var n = 0; n < 60; n++) ctx.fillRect((n * 97 + k * 400) % 960, (n * 53 + k * 300) % 540, 5, 5);
      }
    });
    // 모래폭풍
    if (B.stormT > 0) {
      ctx.fillStyle = 'rgba(232,199,122,' + Math.min(0.55, B.stormT * 0.3) + ')'; ctx.fillRect(0, 0, 960, 540);
      ctx.strokeStyle = 'rgba(181,118,42,.5)'; ctx.lineWidth = 3;
      for (var m = 0; m < 30; m++) { var sx = (m * 131 + t * 600) % 1000 - 20, sy = (m * 47) % 540; ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx + 40, sy - 4); ctx.stroke(); }
    }
    // 어둠: 친구들 둘레만 밝다. 따로 그린 어둠 판에 구멍을 낸 다음 위에 얹는다 (그래야 친구 그림이 지워지지 않는다)
    if (G.Battle.isDark(B)) {
      if (!darkCanvas) { darkCanvas = document.createElement('canvas'); darkCanvas.width = 960; darkCanvas.height = 540; }
      var d = darkCanvas.getContext('2d');
      d.globalCompositeOperation = 'source-over'; d.clearRect(0, 0, 960, 540);
      d.fillStyle = 'rgba(10,6,30,.72)'; d.fillRect(0, 0, 960, 540);
      d.globalCompositeOperation = 'destination-out';
      B.units.concat(B.hero ? [B.hero] : []).forEach(function (u) {
        var g = d.createRadialGradient(u.x, u.y - 20, 30, u.x, u.y - 20, 170);
        g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)');
        d.fillStyle = g; d.beginPath(); d.arc(u.x, u.y - 20, 170, 0, Math.PI * 2); d.fill();
      });
      ctx.drawImage(darkCanvas, 0, 0);
    }
    // 재앙: 불씨가 천천히 떠오른다
    if (B.diff && B.diff.key === 'disaster') {
      for (var em = 0; em < 26; em++) {
        var ey = 540 - ((em * 83 + t * (18 + em % 5 * 6)) % 600), ex = (em * 157) % 960 + Math.sin(t * 1.3 + em) * 14;
        ctx.fillStyle = em % 3 ? 'rgba(255,110,60,.75)' : 'rgba(255,210,120,.85)'; ctx.fillRect(ex, ey, em % 4 ? 3 : 4, em % 4 ? 3 : 4);
      }
    }
  }
  return { init: init, drawBackground: drawBackground, frame: frame, drawUnits: drawUnits, clear: clear };
})();

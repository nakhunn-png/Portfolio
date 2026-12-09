/* 냠냠 말랑 랜덤 레이스 — 말랑이 캐릭터 그리기 (동글동글 찹쌀떡 모양) */
const Blob = (() => {
  const INK = '#3a3046';
  const TAU = Math.PI * 2;

  function rgb(h) { const c = parseInt(h.slice(1), 16); return [c >> 16, (c >> 8) & 255, c & 255]; }
  function shade(h, a) {
    const f = v => a < 0 ? Math.round(v * (1 + a)) : Math.round(v + (255 - v) * a);
    const [r, g, b] = rgb(h); return `rgb(${f(r)},${f(g)},${f(b)})`;
  }
  function hash(s) {
    let h = 2166136261;
    for (const ch of s) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  // 이름이 같으면 언제나 같은 모습
  function look(name) {
    const h = hash(name);
    const color = DATA.colors[h % DATA.colors.length];
    let c2 = DATA.colors[(h >>> 17) % DATA.colors.length];
    if (c2 === color) c2 = DATA.colors[(DATA.colors.indexOf(color) + 4) % DATA.colors.length];
    return { color, c2, acc: DATA.accs[(h >>> 5) % DATA.accs.length], eye: DATA.eyes[(h >>> 11) % DATA.eyes.length], ear: DATA.ears[(h >>> 23) % DATA.ears.length] };
  }
  // 예전 모양(귀 없음)은 소품이 토끼·고양이면 그 귀로
  const earOf = lk => lk.ear || (lk.acc === 'bunny' || lk.acc === 'cat' ? lk.acc : 'none');
  const PINK = 'rgba(255,140,170,.6)';

  // 머리 뒤에 붙는 귀
  function earsBack(c, lk, w, h, r) {
    const ear = earOf(lk), dark = shade(lk.color, -.3);
    const fill = () => { c.fillStyle = lk.color; c.fill(); outline(c, dark, r); };
    const inner = () => { c.fillStyle = PINK; c.fill(); };
    [-1, 1].forEach(s => {
      switch (ear) {
        case 'bunny':
          ell(c, s * .34 * w, -1.22 * h, .21 * w, .46 * h, s * .14); fill();
          ell(c, s * .34 * w, -1.18 * h, .09 * w, .3 * h, s * .14); inner(); break;
        case 'cat':
          c.beginPath();
          c.moveTo(s * .82 * w, -.5 * h); c.quadraticCurveTo(s * .78 * w, -1.05 * h, s * .62 * w, -1.18 * h);
          c.quadraticCurveTo(s * .4 * w, -1.05 * h, s * .14 * w, -.92 * h); c.closePath(); fill();
          c.beginPath(); c.moveTo(s * .66 * w, -.78 * h); c.lineTo(s * .6 * w, -1.02 * h); c.lineTo(s * .42 * w, -.86 * h); c.closePath(); inner(); break;
        case 'fox':
          c.beginPath();
          c.moveTo(s * .86 * w, -.45 * h); c.quadraticCurveTo(s * .9 * w, -1.15 * h, s * .72 * w, -1.42 * h);
          c.quadraticCurveTo(s * .45 * w, -1.15 * h, s * .12 * w, -.94 * h); c.closePath(); fill();
          c.beginPath(); c.moveTo(s * .74 * w, -1.38 * h); c.quadraticCurveTo(s * .6 * w, -1.2 * h, s * .58 * w, -1.08 * h);
          c.lineTo(s * .76 * w, -1.12 * h); c.closePath(); c.fillStyle = '#fff'; c.fill();
          c.beginPath(); c.moveTo(s * .7 * w, -.8 * h); c.lineTo(s * .68 * w, -1.12 * h); c.lineTo(s * .44 * w, -.9 * h); c.closePath(); inner(); break;
        case 'bear':
          ell(c, s * .64 * w, -.84 * h, .27 * r, .27 * r); fill();
          ell(c, s * .64 * w, -.82 * h, .14 * r, .14 * r); inner(); break;
        case 'mouse':
          ell(c, s * .74 * w, -.78 * h, .38 * r, .36 * r); fill();
          ell(c, s * .74 * w, -.76 * h, .22 * r, .2 * r); inner(); break;
        case 'hamster':
          ell(c, s * .55 * w, -.9 * h, .17 * r, .15 * r); fill();
          ell(c, s * .55 * w, -.89 * h, .08 * r, .07 * r); inner(); break;
      }
    });
  }
  // 얼굴 옆에 늘어지는 귀 (몸 앞에 그려요)
  function earsFront(c, lk, w, h, r) {
    const ear = earOf(lk), col = shade(lk.color, -.2), dark = shade(lk.color, -.4);
    if (ear === 'dog') {
      [-1, 1].forEach(s => {
        c.save(); c.translate(s * .84 * w, -.66 * h); c.rotate(-s * .32);
        c.beginPath(); c.moveTo(-.14 * r, 0);
        c.bezierCurveTo(-.3 * r, .25 * r, -.26 * r, .74 * r, 0, .74 * r);
        c.bezierCurveTo(.26 * r, .74 * r, .3 * r, .25 * r, .14 * r, 0); c.closePath();
        c.fillStyle = col; c.fill(); outline(c, dark, r, .07);
        c.restore();
      });
    } else if (ear === 'lop') {
      [-1, 1].forEach(s => {
        c.save(); c.translate(s * .62 * w, -.86 * h); c.rotate(-s * .55);
        ell(c, 0, .44 * r, .17 * r, .5 * r); c.fillStyle = lk.color; c.fill(); outline(c, dark, r, .07);
        ell(c, 0, .5 * r, .08 * r, .34 * r); c.fillStyle = PINK; c.fill();
        c.restore();
      });
    } else if (ear === 'tuft') {
      c.lineWidth = Math.max(1.2, r * .07); c.strokeStyle = shade(lk.color, -.3); c.lineCap = 'round';
      [-.13, 0, .13].forEach((dx, i) => {
        c.beginPath(); c.moveTo(dx * r, -.96 * h);
        c.quadraticCurveTo(dx * r + (i - 1) * .12 * r, -1.25 * h, dx * r + (i - 1) * .2 * r + .05 * r, -1.2 * h); c.stroke();
      });
    }
  }
  const accCol = lk => lk.c2 || DATA.colors[(DATA.colors.indexOf(lk.color) + 4) % DATA.colors.length] || '#FF9DB8';

  // 몸: 위는 동그랗고 아래는 살짝 납작한 찹쌀떡. 가운데(0,0), 꼭대기 -h, 바닥 +.75h
  function bodyPath(c, w, h) {
    c.beginPath();
    c.moveTo(0, -h);
    c.bezierCurveTo(w * .62, -h, w, -h * .62, w, -h * .04);
    c.bezierCurveTo(w, h * .5, w * .78, h * .75, 0, h * .75);
    c.bezierCurveTo(-w * .78, h * .75, -w, h * .5, -w, -h * .04);
    c.bezierCurveTo(-w, -h * .62, -w * .62, -h, 0, -h);
    c.closePath();
  }
  function ell(c, x, y, rx, ry, rot = 0) { c.beginPath(); c.ellipse(x, y, Math.max(.1, Math.abs(rx)), Math.max(.1, Math.abs(ry)), rot, 0, TAU); }
  function outline(c, col, r, k = .075) { c.lineWidth = Math.max(1, r * k); c.strokeStyle = col; c.lineJoin = 'round'; c.lineCap = 'round'; c.stroke(); }

  function backAcc(c, lk, w, h, r) {
    const dark = shade(lk.color, -.3);
    if (lk.acc === 'antenna') {
      [-1, 1].forEach(s => {
        c.beginPath(); c.moveTo(s * .22 * w, -.94 * h); c.quadraticCurveTo(s * .3 * w, -1.3 * h, s * .44 * w, -1.42 * h);
        outline(c, dark, r, .07);
        ell(c, s * .46 * w, -1.45 * h, .12 * r, .12 * r); c.fillStyle = accCol(lk); c.fill(); outline(c, shade(accCol(lk), -.3), r, .05);
      });
    } else if (lk.acc === 'headphones') {
      c.beginPath(); c.ellipse(0, -.2 * h, w * 1.02, h * .98, 0, Math.PI * 1.05, Math.PI * 1.95);
      c.lineWidth = r * .16; c.strokeStyle = shade(accCol(lk), -.25); c.stroke();
      c.lineWidth = r * .08; c.strokeStyle = accCol(lk); c.stroke();
    }
  }

  function face(c, lk, w, h, r, mood) {
    const fx = w * .05, ex = .33 * w, ey = .02 * h, er = r * .13;
    c.lineCap = 'round'; c.lineJoin = 'round';
    c.strokeStyle = INK; c.fillStyle = INK; c.lineWidth = Math.max(1.3, r * .09);
    // 볼터치
    c.fillStyle = 'rgba(255,105,145,.45)';
    ell(c, fx - .6 * w, .26 * h, .17 * w, .1 * h); c.fill();
    ell(c, fx + .6 * w, .26 * h, .17 * w, .1 * h); c.fill();
    c.fillStyle = INK;

    const kind = mood === 'normal' ? lk.eye : mood;
    [-1, 1].forEach(s => {
      const x = fx + s * ex;
      if (kind === 'dizzy') {
        c.beginPath(); c.moveTo(x - er, ey - er); c.lineTo(x + er, ey + er); c.moveTo(x + er, ey - er); c.lineTo(x - er, ey + er); c.stroke();
      } else if (kind === 'sleep') {
        c.beginPath(); c.arc(x, ey - er * .4, er * 1.05, .15 * Math.PI, .85 * Math.PI); c.stroke();
      } else if (kind === 'happy' || kind === 'win') {
        c.beginPath(); c.arc(x, ey + er * .55, er * 1.05, 1.15 * Math.PI, 1.85 * Math.PI); c.stroke();
      } else if (kind === 'boost') {
        c.beginPath(); c.moveTo(x - s * er, ey - er); c.lineTo(x + s * er * .7, ey); c.lineTo(x - s * er, ey + er); c.stroke();
      } else if (kind === 'round') {
        ell(c, x, ey, er * 1.45, er * 1.5); c.fillStyle = '#fff'; c.fill();
        c.lineWidth = Math.max(1, r * .055); c.stroke(); c.lineWidth = Math.max(1.3, r * .09);
        ell(c, x + er * .3, ey + er * .15, er * .85, er * .95); c.fillStyle = INK; c.fill();
        ell(c, x + er * .55, ey - er * .25, er * .32, er * .32); c.fillStyle = '#fff'; c.fill(); c.fillStyle = INK;
      } else {
        // 반짝이는 동그란 눈
        ell(c, x, ey, er * .95, er * 1.18); c.fill();
        c.fillStyle = '#fff';
        ell(c, x + er * .28, ey - er * .38, er * .36, er * .36); c.fill();
        ell(c, x - er * .3, ey + er * .4, er * .16, er * .16); c.fill();
        c.fillStyle = INK;
      }
    });

    // 입
    const mx = fx, my = .2 * h;
    if (mood === 'win' || mood === 'boost') {
      c.beginPath(); c.moveTo(mx - r * .13, my - r * .02); c.quadraticCurveTo(mx, my + r * .24, mx + r * .13, my - r * .02); c.closePath();
      c.fillStyle = '#c9476a'; c.fill(); c.lineWidth = Math.max(1, r * .06); c.stroke(); c.fillStyle = INK;
    } else if (mood === 'dizzy') {
      c.beginPath(); c.moveTo(mx - r * .13, my); c.quadraticCurveTo(mx - r * .065, my - r * .08, mx, my); c.quadraticCurveTo(mx + r * .065, my + r * .08, mx + r * .13, my); c.stroke();
    } else if (mood === 'sleep') {
      ell(c, mx, my + r * .02, r * .05, r * .065); c.fill();
    } else {
      // ω 입
      c.lineWidth = Math.max(1.1, r * .07);
      c.beginPath(); c.moveTo(mx - r * .11, my - r * .02);
      c.quadraticCurveTo(mx - r * .055, my + r * .08, mx, my); c.quadraticCurveTo(mx + r * .055, my + r * .08, mx + r * .11, my - r * .02); c.stroke();
    }
  }

  function frontAcc(c, lk, w, h, r) {
    const a = accCol(lk), ad = shade(a, -.3);
    c.lineJoin = 'round'; c.lineCap = 'round';
    switch (lk.acc) {
      case 'sprout': {
        c.beginPath(); c.moveTo(0, -.96 * h); c.quadraticCurveTo(r * .05, -1.12 * h, 0, -1.26 * h); outline(c, '#4caf50', r, .08);
        c.fillStyle = '#86d96f';
        ell(c, -.19 * r, -1.3 * h, .22 * r, .12 * r, .45); c.fill(); outline(c, '#3f9b48', r, .05);
        ell(c, .19 * r, -1.33 * h, .22 * r, .12 * r, -.45); c.fill(); outline(c, '#3f9b48', r, .05);
        break;
      }
      case 'party': {
        c.save(); c.translate(.2 * w, -.86 * h); c.rotate(.28);
        c.beginPath(); c.moveTo(-.3 * r, 0); c.lineTo(0, -.78 * r); c.lineTo(.3 * r, 0); c.quadraticCurveTo(0, .08 * r, -.3 * r, 0); c.closePath();
        c.fillStyle = a; c.fill(); outline(c, ad, r, .06);
        c.fillStyle = '#fff';
        ell(c, -.07 * r, -.2 * r, .055 * r, .055 * r); c.fill(); ell(c, .08 * r, -.4 * r, .05 * r, .05 * r); c.fill();
        ell(c, 0, -.82 * r, .1 * r, .1 * r); c.fillStyle = '#ffe066'; c.fill(); outline(c, '#d9a400', r, .04);
        c.restore(); break;
      }
      case 'bow': {
        c.save(); c.translate(.52 * w, -.76 * h); c.rotate(.35);
        c.fillStyle = a;
        [-1, 1].forEach(s => {
          c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(s * .3 * r, -.26 * r, s * .32 * r, 0); c.quadraticCurveTo(s * .3 * r, .26 * r, 0, 0); c.fill(); outline(c, ad, r, .05);
        });
        ell(c, 0, 0, .08 * r, .08 * r); c.fill(); outline(c, ad, r, .05);
        c.restore(); break;
      }
      case 'beanie': {
        c.save(); bodyPath(c, w, h); c.clip();
        c.fillStyle = a; c.fillRect(-w * 1.1, -h * 1.1, w * 2.2, h * .62);
        c.fillStyle = shade(a, -.12);
        for (let x = -w; x < w; x += r * .2) c.fillRect(x, -h * 1.1, r * .07, h * .48);
        c.fillStyle = '#fff'; c.globalAlpha = .9; c.fillRect(-w * 1.1, -h * .56, w * 2.2, h * .1); c.globalAlpha = 1;
        c.restore();
        ell(c, 0, -1.02 * h, .14 * r, .13 * r); c.fillStyle = '#fff'; c.fill(); outline(c, ad, r, .05);
        break;
      }
      case 'headband': {
        c.save(); bodyPath(c, w, h); c.clip();
        c.fillStyle = a; c.fillRect(-w * 1.1, -h * .74, w * 2.2, h * .17);
        c.fillStyle = 'rgba(255,255,255,.45)'; c.fillRect(-w * 1.1, -h * .72, w * 2.2, h * .04);
        c.restore();
        break;
      }
      case 'headphones': {
        [-1, 1].forEach(s => {
          ell(c, s * .96 * w, -.12 * h, .2 * w, .3 * h); c.fillStyle = a; c.fill(); outline(c, ad, r, .06);
          ell(c, s * .98 * w, -.12 * h, .08 * w, .16 * h); c.fillStyle = 'rgba(255,255,255,.55)'; c.fill();
        });
        break;
      }
      case 'glasses': {
        c.lineWidth = Math.max(1, r * .06); c.strokeStyle = INK;
        const ex = .33 * w, ey = .02 * h, gr = r * .23, fx = w * .05;
        [-1, 1].forEach(s => { c.beginPath(); c.arc(fx + s * ex, ey, gr, 0, TAU); c.fillStyle = 'rgba(255,255,255,.25)'; c.fill(); c.stroke(); });
        c.beginPath(); c.moveTo(fx - ex + gr, ey); c.lineTo(fx + ex - gr, ey); c.stroke();
        break;
      }
      case 'flower': {
        c.save(); c.translate(-.52 * w, -.74 * h);
        c.fillStyle = '#fff';
        for (let i = 0; i < 5; i++) { const t = i / 5 * TAU; ell(c, Math.cos(t) * r * .12, Math.sin(t) * r * .12, r * .1, r * .1); c.fill(); outline(c, '#f2b3c6', r, .035); }
        c.fillStyle = '#ffcf3f'; ell(c, 0, 0, r * .085, r * .085); c.fill();
        c.restore(); break;
      }
      case 'star': {
        c.save(); c.translate(.5 * w, -.72 * h); c.rotate(.2);
        c.beginPath();
        for (let i = 0; i < 10; i++) { const t = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * .09 : r * .2; c.lineTo(Math.cos(t) * rr, Math.sin(t) * rr); }
        c.closePath(); c.fillStyle = '#ffd84d'; c.fill(); outline(c, '#e0a800', r, .045);
        c.restore(); break;
      }
      case 'leaf': {
        c.save(); c.translate(.05 * w, -.98 * h); c.rotate(-.5);
        ell(c, 0, -.18 * r, .12 * r, .22 * r); c.fillStyle = '#6cc46a'; c.fill(); outline(c, '#3c8f45', r, .05);
        c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -.34 * r); outline(c, '#3c8f45', r, .04);
        c.restore(); break;
      }
    }
  }

  function crown(c, h, r) {
    c.save(); c.translate(0, -h - r * .02);
    c.fillStyle = '#ffd23f'; c.lineJoin = 'round';
    const cw = r * .42, ch = r * .36;
    c.beginPath();
    c.moveTo(-cw, 0); c.lineTo(-cw, -ch); c.lineTo(-cw * .5, -ch * .45); c.lineTo(0, -ch * 1.15);
    c.lineTo(cw * .5, -ch * .45); c.lineTo(cw, -ch); c.lineTo(cw, 0); c.closePath();
    c.fill(); outline(c, '#d99b00', r, .06);
    c.fillStyle = '#ff6f9f'; ell(c, 0, -ch * .35, r * .065, r * .065); c.fill();
    c.restore();
  }

  // (x, gy) = 발 닿는 곳, r = 몸 반지름
  function draw(c, x, gy, r, lk, o = {}) {
    const sx = o.sx || 1, sy = o.sy || 1, mood = o.mood || 'normal';
    const w = r * sx, h = r * sy;
    c.save();
    c.translate(x, gy); if (o.tilt) c.rotate(o.tilt);
    c.translate(0, -.75 * h);
    if (o.alpha != null) c.globalAlpha = o.alpha;

    earsBack(c, lk, w, h, r);
    backAcc(c, lk, w, h, r);
    bodyPath(c, w, h);
    const g = c.createRadialGradient(-w * .3, -h * .55, r * .08, 0, -h * .1, r * 1.35);
    g.addColorStop(0, shade(lk.color, .55)); g.addColorStop(.5, lk.color); g.addColorStop(1, shade(lk.color, -.14));
    c.fillStyle = g; c.fill();
    outline(c, shade(lk.color, -.32), r, .08);
    // 반짝
    c.fillStyle = 'rgba(255,255,255,.7)';
    ell(c, -w * .46, -h * .55, w * .15, h * .09, -.75); c.fill();
    ell(c, -w * .26, -h * .74, w * .05, h * .04); c.fill();

    face(c, lk, w, h, r, mood);
    earsFront(c, lk, w, h, r);
    frontAcc(c, lk, w, h, r);
    if (o.crown) crown(c, h, r);
    c.restore();
  }

  // 관중석 작은 머리
  function mini(c, x, y, r, col) {
    c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
    c.lineWidth = Math.max(.8, r * .12); c.strokeStyle = shade(col, -.22); c.stroke();
    c.fillStyle = INK;
    c.beginPath(); c.arc(x - r * .33, y - r * .02, r * .15, 0, TAU); c.arc(x + r * .33, y - r * .02, r * .15, 0, TAU); c.fill();
    c.fillStyle = 'rgba(255,110,150,.45)';
    c.beginPath(); c.arc(x - r * .58, y + r * .3, r * .16, 0, TAU); c.arc(x + r * .58, y + r * .3, r * .16, 0, TAU); c.fill();
  }

  // 순위표·명단에 쓰는 작은 그림 (한 번 그려서 기억)
  const cache = new Map();
  function icon(lk, size = 48, mood = 'normal') {
    const key = [lk.color, lk.c2, lk.acc, lk.eye, earOf(lk), size, mood].join('|');
    if (cache.has(key)) return cache.get(key);
    const cv = document.createElement('canvas'); cv.width = cv.height = size;
    const c = cv.getContext('2d');
    const tall = ['antenna', 'sprout', 'party'].includes(lk.acc) || ['bunny', 'fox'].includes(earOf(lk));
    const r = size * (tall ? .29 : .33);
    draw(c, size / 2, size * .95, r, lk, { mood });
    const url = cv.toDataURL(); cache.set(key, url); return url;
  }

  // 몸 반지름 대비 오른쪽으로 가장 멀리 튀어나온 곳 (귀·소품 포함)
  function reach(lk) {
    const ear = earOf(lk);
    let x = 1;
    if (ear === 'dog') x = Math.max(x, 1.13);
    if (ear === 'mouse') x = Math.max(x, 1.12);
    if (lk.acc === 'headphones') x = Math.max(x, 1.17);
    return x;
  }

  return { look, draw, mini, icon, shade, reach };
})();

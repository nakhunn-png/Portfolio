/* 얌얌 랜덤 레이스 — 말랑이 캐릭터 그리기 */
const Blob = (() => {
  const INK = '#3a3046';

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
    return {
      color: DATA.colors[h % DATA.colors.length],
      acc: DATA.accs[(h >>> 5) % DATA.accs.length],
      eye: DATA.eyes[(h >>> 11) % DATA.eyes.length],
    };
  }

  function bodyPath(c, w, h) {
    c.beginPath();
    c.moveTo(-w, .12 * h);
    c.bezierCurveTo(-w, -1.02 * h, w, -1.02 * h, w, .12 * h);
    c.bezierCurveTo(w * 1.02, .98 * h, -w * 1.02, .98 * h, -w, .12 * h);
    c.closePath();
  }

  function ell(c, x, y, rx, ry, rot = 0) { c.beginPath(); c.ellipse(x, y, Math.max(.1, rx), Math.max(.1, ry), rot, 0, Math.PI * 2); }

  function backAcc(c, lk, w, h, r) {
    const dark = shade(lk.color, -.28), lw = Math.max(1, r * .07);
    if (lk.acc === 'bunny') {
      [-1, 1].forEach(s => {
        ell(c, s * .3 * w, -.98 * h, .17 * w, .42 * h, s * .16);
        c.fillStyle = lk.color; c.fill(); c.lineWidth = lw; c.strokeStyle = dark; c.stroke();
        ell(c, s * .3 * w, -.95 * h, .07 * w, .28 * h, s * .16);
        c.fillStyle = 'rgba(255,140,170,.55)'; c.fill();
      });
    } else if (lk.acc === 'cat') {
      [-1, 1].forEach(s => {
        c.beginPath();
        c.moveTo(s * .7 * w, -.38 * h); c.lineTo(s * .56 * w, -1.02 * h); c.lineTo(s * .12 * w, -.66 * h); c.closePath();
        c.fillStyle = lk.color; c.fill(); c.lineWidth = lw; c.strokeStyle = dark; c.lineJoin = 'round'; c.stroke();
      });
    }
  }

  function face(c, lk, w, h, r, mood) {
    const ex = .3 * w, ey = -.08 * h, er = r * .115;
    c.lineCap = 'round'; c.lineJoin = 'round';
    c.strokeStyle = INK; c.fillStyle = INK; c.lineWidth = Math.max(1.2, r * .085);
    // 볼터치
    c.fillStyle = 'rgba(255,110,150,.42)';
    ell(c, -.55 * w, .14 * h, .14 * w, .08 * h); c.fill();
    ell(c, .55 * w, .14 * h, .14 * w, .08 * h); c.fill();
    c.fillStyle = INK;

    const eyeKind = mood === 'normal' ? lk.eye : mood;
    [-1, 1].forEach(s => {
      const x = s * ex + w * .06;
      if (eyeKind === 'dizzy') {
        c.beginPath(); c.moveTo(x - er, ey - er); c.lineTo(x + er, ey + er); c.moveTo(x + er, ey - er); c.lineTo(x - er, ey + er); c.stroke();
      } else if (eyeKind === 'sleep') {
        c.beginPath(); c.arc(x, ey - er * .3, er, .15 * Math.PI, .85 * Math.PI); c.stroke();
      } else if (eyeKind === 'happy' || eyeKind === 'win') {
        c.beginPath(); c.arc(x, ey + er * .5, er, 1.15 * Math.PI, 1.85 * Math.PI); c.stroke();
      } else if (eyeKind === 'boost') {
        c.beginPath(); c.moveTo(x - s * er, ey - er); c.lineTo(x + s * er * .6, ey); c.lineTo(x - s * er, ey + er); c.stroke();
      } else if (eyeKind === 'round') {
        ell(c, x, ey, er * 1.35, er * 1.45); c.fillStyle = '#fff'; c.fill();
        c.lineWidth = Math.max(1, r * .05); c.stroke(); c.lineWidth = Math.max(1.2, r * .085);
        ell(c, x + er * .35, ey + er * .1, er * .72, er * .82); c.fillStyle = INK; c.fill();
        ell(c, x + er * .55, ey - er * .25, er * .25, er * .25); c.fillStyle = '#fff'; c.fill(); c.fillStyle = INK;
      } else {
        ell(c, x, ey, er * .8, er * 1.05); c.fill();
        ell(c, x + er * .25, ey - er * .35, er * .3, er * .3); c.fillStyle = '#fff'; c.fill(); c.fillStyle = INK;
      }
    });

    // 입
    const mx = w * .06, my = .16 * h;
    if (mood === 'win' || mood === 'boost') {
      c.beginPath(); c.moveTo(mx - r * .14, my - r * .02); c.quadraticCurveTo(mx, my + r * .26, mx + r * .14, my - r * .02); c.closePath();
      c.fillStyle = '#b8435f'; c.fill(); c.stroke(); c.fillStyle = INK;
    } else if (mood === 'dizzy') {
      c.beginPath(); c.moveTo(mx - r * .14, my); c.quadraticCurveTo(mx - r * .07, my - r * .08, mx, my); c.quadraticCurveTo(mx + r * .07, my + r * .08, mx + r * .14, my); c.stroke();
    } else if (mood === 'sleep') {
      ell(c, mx, my + r * .02, r * .05, r * .06); c.fill();
    } else {
      c.beginPath(); c.moveTo(mx - r * .1, my - r * .01);
      c.quadraticCurveTo(mx - r * .05, my + r * .08, mx, my); c.quadraticCurveTo(mx + r * .05, my + r * .08, mx + r * .1, my - r * .01); c.stroke();
    }
  }

  function frontAcc(c, lk, w, h, r) {
    const lw = Math.max(1, r * .07);
    c.lineWidth = lw; c.lineJoin = 'round'; c.lineCap = 'round';
    switch (lk.acc) {
      case 'sprout': {
        c.strokeStyle = '#4caf50'; c.beginPath(); c.moveTo(0, -.72 * h); c.quadraticCurveTo(r * .05, -.9 * h, 0, -1.02 * h); c.stroke();
        c.fillStyle = '#7dd36b'; c.strokeStyle = '#3f9b48';
        ell(c, -.17 * r, -1.06 * h, .2 * r, .1 * r, .5); c.fill(); c.stroke();
        ell(c, .17 * r, -1.08 * h, .2 * r, .1 * r, -.5); c.fill(); c.stroke();
        break;
      }
      case 'party': {
        c.save(); c.translate(.22 * w, -.66 * h); c.rotate(.28);
        c.beginPath(); c.moveTo(-.28 * r, 0); c.lineTo(0, -.72 * r); c.lineTo(.28 * r, 0); c.closePath();
        c.fillStyle = '#ff7aa8'; c.fill(); c.strokeStyle = '#c94a78'; c.stroke();
        c.fillStyle = '#ffe066';
        ell(c, -.06 * r, -.2 * r, .05 * r, .05 * r); c.fill(); ell(c, .08 * r, -.38 * r, .045 * r, .045 * r); c.fill();
        ell(c, 0, -.76 * r, .09 * r, .09 * r); c.fill(); c.strokeStyle = '#d9a400'; c.stroke();
        c.restore(); break;
      }
      case 'bow': {
        c.save(); c.translate(.48 * w, -.62 * h); c.rotate(.3);
        c.fillStyle = '#ff6f9f'; c.strokeStyle = '#c8406f';
        c.beginPath(); c.moveTo(0, 0); c.lineTo(-.26 * r, -.15 * r); c.lineTo(-.26 * r, .15 * r); c.closePath(); c.fill(); c.stroke();
        c.beginPath(); c.moveTo(0, 0); c.lineTo(.26 * r, -.15 * r); c.lineTo(.26 * r, .15 * r); c.closePath(); c.fill(); c.stroke();
        ell(c, 0, 0, .07 * r, .07 * r); c.fill(); c.stroke();
        c.restore(); break;
      }
      case 'beanie': {
        c.save(); bodyPath(c, w, h); c.clip();
        c.fillStyle = '#ff9a4d'; c.fillRect(-w * 1.1, -h * 1.1, w * 2.2, h * .62);
        c.fillStyle = '#ffd166'; c.fillRect(-w * 1.1, -h * .54, w * 2.2, h * .1);
        c.restore();
        c.fillStyle = '#ff9a4d'; c.strokeStyle = '#d66d22';
        ell(c, 0, -.8 * h, .12 * r, .12 * r); c.fill(); c.stroke();
        break;
      }
      case 'glasses': {
        c.strokeStyle = '#3a3046'; c.lineWidth = Math.max(1, r * .055);
        const ex = .3 * w, ey = -.08 * h, gr = r * .2;
        [-1, 1].forEach(s => { c.beginPath(); c.arc(s * ex + w * .06, ey, gr, 0, Math.PI * 2); c.stroke(); });
        c.beginPath(); c.moveTo(-ex + w * .06 + gr, ey); c.lineTo(ex + w * .06 - gr, ey); c.stroke();
        break;
      }
      case 'flower': {
        c.save(); c.translate(-.42 * w, -.62 * h);
        c.fillStyle = '#fff'; c.strokeStyle = '#f2b3c6'; c.lineWidth = Math.max(.8, r * .04);
        for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; ell(c, Math.cos(a) * r * .1, Math.sin(a) * r * .1, r * .08, r * .08); c.fill(); c.stroke(); }
        c.fillStyle = '#ffcf3f'; ell(c, 0, 0, r * .07, r * .07); c.fill();
        c.restore(); break;
      }
      case 'leaf': {
        c.save(); c.translate(.05 * w, -.76 * h); c.rotate(-.5);
        c.fillStyle = '#6cc46a'; c.strokeStyle = '#3c8f45';
        ell(c, 0, -.16 * r, .1 * r, .2 * r); c.fill(); c.stroke();
        c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -.3 * r); c.stroke();
        c.restore(); break;
      }
    }
  }

  function crown(c, h, r) {
    c.save(); c.translate(0, -.74 * h - r * .1);
    c.fillStyle = '#ffd23f'; c.strokeStyle = '#d99b00'; c.lineWidth = Math.max(1, r * .06); c.lineJoin = 'round';
    const cw = r * .42, ch = r * .34;
    c.beginPath();
    c.moveTo(-cw, 0); c.lineTo(-cw, -ch); c.lineTo(-cw * .5, -ch * .45); c.lineTo(0, -ch * 1.15);
    c.lineTo(cw * .5, -ch * .45); c.lineTo(cw, -ch); c.lineTo(cw, 0); c.closePath();
    c.fill(); c.stroke();
    c.fillStyle = '#ff6f9f'; ell(c, 0, -ch * .35, r * .06, r * .06); c.fill();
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

    backAcc(c, lk, w, h, r);
    bodyPath(c, w, h);
    const g = c.createRadialGradient(-w * .35, -h * .45, r * .08, 0, 0, r * 1.25);
    g.addColorStop(0, shade(lk.color, .5)); g.addColorStop(.55, lk.color); g.addColorStop(1, shade(lk.color, -.12));
    c.fillStyle = g; c.fill();
    c.lineWidth = Math.max(1, r * .07); c.strokeStyle = shade(lk.color, -.28); c.stroke();
    // 반짝
    c.fillStyle = 'rgba(255,255,255,.6)';
    ell(c, -w * .45, -h * .38, w * .13, h * .08, -.7); c.fill();

    face(c, lk, w, h, r, mood);
    frontAcc(c, lk, w, h, r);
    if (o.crown) crown(c, h, r);
    c.restore();
  }

  // 관중석 작은 머리
  function mini(c, x, y, r, col) {
    c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
    c.lineWidth = Math.max(.8, r * .12); c.strokeStyle = shade(col, -.22); c.stroke();
    c.fillStyle = INK;
    c.beginPath(); c.arc(x - r * .33, y - r * .05, r * .14, 0, Math.PI * 2); c.arc(x + r * .33, y - r * .05, r * .14, 0, Math.PI * 2); c.fill();
  }

  // 순위표·명단에 쓰는 작은 그림 (한 번 그려서 기억)
  const cache = new Map();
  function icon(lk, size = 48, mood = 'normal') {
    const key = lk.color + lk.acc + lk.eye + size + mood;
    if (cache.has(key)) return cache.get(key);
    const cv = document.createElement('canvas'); cv.width = cv.height = size;
    const c = cv.getContext('2d');
    draw(c, size / 2, size * .93, size * .33, lk, { mood });
    const url = cv.toDataURL(); cache.set(key, url); return url;
  }

  return { look, draw, mini, icon, shade };
})();

/* ═══════════════════════════════════════════════════════════════
 * 4학년 문제 (2026-12-14)
 * 분수의 덧셈과 뺄셈 · 소수의 덧셈과 뺄셈 · 삼각형 · 사각형 · 문장제
 * 문제 종류 코드 (js/curriculum.js 의 types 에 써요):
 *   F1 진분수 덧셈 · F2 진분수 뺄셈 · F3 대분수 + 진분수 · F4 대분수 − 진분수 · F5 대분수 + 대분수 · F6 대분수 − 대분수
 *   D1 소수 한 자리 덧뺄셈 · D2 소수 두 자리 덧뺄셈 · D3 자릿수가 다른 소수 덧뺄셈 · D4 자연수 − 소수
 *   W1 소수 문장제 · W2 분수 문장제
 *   T1 삼각형 이름 · T2 삼각형 길이·각도 · R1 사각형 이름 · R2 사각형 둘레·각도
 * 같은 값이면 모두 정답이에요: 3/9 와 1/3, 8 과 8.00, 6/5 와 1 1/5 (가분수는 맞다고 하고 대분수를 알려 줘요).
 * 문제 하나: { g4, type, kind('frac'|'dec'|'int'|'name'), html, text, story, pic, fig, unit, answer, choices, calc, long, explain }
 * ═══════════════════════════════════════════════════════════════ */
var G = globalThis.G || (globalThis.G = {});

G.G4 = (function () {
  function ri(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  var MINUS = '−';

  /* ───────── 분수 { w 자연수, n 분자, d 분모 } ───────── */
  function F(w, n, d) { var t = w * d + n; return { w: Math.floor(t / d), n: t % d, d: d }; }   // 분자가 분모보다 작게 (대분수로)
  function units(f) { return f.w * f.d + f.n; }   // 1/d 이 몇 개
  function feq(a, b) { return units(a) * b.d === units(b) * a.d; }
  function fnum(f) { return units(f) / f.d; }
  function frHTML(f, raw) {   // raw: 가분수 그대로 (분자 ≥ 분모)
    var w = raw ? f.w : f.w, n = f.n, h = '<span class="fr">';
    if (w || !n) h += '<span class="fw">' + w + '</span>';
    if (n) h += '<span class="fs"><span class="fn">' + n + '</span><span class="fd">' + f.d + '</span></span>';
    return h + '</span>';
  }
  function frText(f) { return (f.w ? String(f.w) : '') + (f.w && f.n ? ' ' : '') + (f.n ? f.n + '/' + f.d : f.w ? '' : '0'); }

  /* ───────── 소수: 100배 한 정수 c 와 소수 자리 수 dp ───────── */
  function D(c, dp) { return { c: c, dp: dp }; }
  function decStr(c, dp) {   // dp 가 없으면 끝자리 0 을 지운다
    var w = Math.floor(c / 100), r = c % 100, dd = (r < 10 ? '0' : '') + r;
    if (dp === 2) return w + '.' + dd;
    if (dp === 1) return w + '.' + dd[0];
    if (dp === 0) return String(w);
    dd = dd.replace(/0+$/, '');
    return dd ? w + '.' + dd : String(w);
  }
  function dpOf(c) { return c % 10 ? 2 : c % 100 ? 1 : 0; }

  /* ───────── 값 다루기 ───────── */
  function eqv(kind, a, b) {
    if (a === null || b === null || a === undefined || b === undefined) return false;
    if (kind === 'frac') return feq(a, b);
    if (kind === 'name') return String(a).replace(/\s/g, '') === String(b).replace(/\s/g, '');
    return a === b;   // dec(100배 정수)·int
  }
  function label(p, v, plain) {
    var u = p.unit === '°' ? '°' : p.unit ? '<span class="g4-unit">' + p.unit + '</span>' : '';
    if (plain) u = '';
    if (p.kind === 'frac') return frHTML(v) + u;
    if (p.kind === 'dec') return decStr(v) + u;
    return String(v) + u;
  }
  function labelText(p, v) { return (p.kind === 'frac' ? frText(v) : p.kind === 'dec' ? decStr(v) : String(v)) + (p.unit || ''); }

  // 보기: 정답 + 오답 3개 (값이 같은 것은 빼고, 모자라면 가까운 값으로 채운다)
  var NAMES_TRI = ['정삼각형', '이등변삼각형', '직각삼각형', '예각삼각형', '둔각삼각형'];   // 2026-12-14 부등변삼각형은 4학년 교육과정 밖이라 뺌
  var NAMES_QUAD = ['정사각형', '직사각형', '평행사변형', '마름모', '사다리꼴'];
  function makeChoices(p, wrongs) {
    var out = [p.answer];
    function ok(v) {
      if (v === null || v === undefined) return false;
      if (p.kind === 'frac') { if (!(v.d > 0) || v.w < 0 || v.n < 0 || units(v) <= 0) return false; }
      else if (p.kind !== 'name' && !(v > 0)) return false;
      return !out.some(function (x) { return eqv(p.kind, x, v); });
    }
    shuffle(wrongs.slice()).forEach(function (w) { if (out.length < 4 && ok(w)) out.push(w); });
    var a = p.answer, k = 1;
    while (out.length < 4 && k < 40) {
      var c = p.kind === 'frac' ? [F(a.w, a.n + k, a.d), F(Math.max(0, a.w - 1), a.n + a.d - k, a.d), F(a.w + 1, a.n, a.d)]
        : p.kind === 'dec' ? [a + 10 * k, a - 10 * k, a + k, a + 100]
        : p.kind === 'int' ? [a + k, a - k, a + 10 * k]
        : (NAMES_TRI.indexOf(a) >= 0 ? NAMES_TRI : NAMES_QUAD).slice();
      shuffle(c).forEach(function (w) { if (out.length < 4 && ok(w)) out.push(w); });
      k++;
    }
    if (p.kind === 'name') return shuffle(out);
    return out.sort(function (x, y) { return p.kind === 'frac' ? fnum(x) - fnum(y) : x - y; });
  }

  /* ───────── 그림 (SVG) ───────── */
  var INK = '#3a2a3f', FILL = '#fff3c4', C1 = '#ffa53d', C2 = '#5aa7e8', GONE = '#d8d0dc';
  function svg(w, h, body, cls) {   // 둘레에 여백을 두어 변 길이 글이 잘리지 않게
    var m = cls ? 0 : 24, W = w + 2 * m, H = h + 2 * (cls ? 0 : 8);
    return '<svg class="g4-svg ' + (cls || '') + '" viewBox="' + (-m) + ' ' + (cls ? 0 : -8) + ' ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" xmlns="http://www.w3.org/2000/svg">' + body + '</svg>';
  }
  function tx(x, y, t, size, color, anchor) { return '<text x="' + x + '" y="' + y + '" font-size="' + (size || 15) + '" fill="' + (color || INK) + '" text-anchor="' + (anchor || 'middle') + '" dominant-baseline="middle" font-family="Jua, sans-serif">' + t + '</text>'; }
  function poly(pts, fill) { return '<polygon points="' + pts.map(function (p) { return p[0] + ',' + p[1]; }).join(' ') + '" fill="' + (fill || FILL) + '" stroke="' + INK + '" stroke-width="3" stroke-linejoin="round"/>'; }
  function mid(a, b) { return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; }
  function ticks(a, b, n) {   // 같은 길이 표시 (변 가운데 짧은 금 n개)
    var m = mid(a, b), dx = b[0] - a[0], dy = b[1] - a[1], L = Math.sqrt(dx * dx + dy * dy), ux = dx / L, uy = dy / L, nx = -uy, ny = ux, s = '';
    for (var i = 0; i < n; i++) { var o = (i - (n - 1) / 2) * 6, cx = m[0] + ux * o, cy = m[1] + uy * o; s += '<line x1="' + (cx - nx * 7) + '" y1="' + (cy - ny * 7) + '" x2="' + (cx + nx * 7) + '" y2="' + (cy + ny * 7) + '" stroke="#e0403a" stroke-width="3"/>'; }
    return s;
  }
  function arrows(a, b, n) {   // 평행 표시 (>)
    var m = mid(a, b), dx = b[0] - a[0], dy = b[1] - a[1], L = Math.sqrt(dx * dx + dy * dy), ux = dx / L, uy = dy / L, nx = -uy, ny = ux, s = '';
    for (var i = 0; i < n; i++) { var o = i * 7 - (n - 1) * 3.5, cx = m[0] + ux * o, cy = m[1] + uy * o; s += '<polyline points="' + (cx - ux * 7 + nx * 6) + ',' + (cy - uy * 7 + ny * 6) + ' ' + cx + ',' + cy + ' ' + (cx - ux * 7 - nx * 6) + ',' + (cy - uy * 7 - ny * 6) + '" fill="none" stroke="#2f8f4f" stroke-width="3" stroke-linecap="round"/>'; }
    return s;
  }
  function rightMark(p, a, b) {   // p 에서 a, b 쪽으로 직각 표시
    function u(q) { var dx = q[0] - p[0], dy = q[1] - p[1], L = Math.sqrt(dx * dx + dy * dy); return [dx / L * 13, dy / L * 13]; }
    var A = u(a), B = u(b);
    return '<polyline points="' + (p[0] + A[0]) + ',' + (p[1] + A[1]) + ' ' + (p[0] + A[0] + B[0]) + ',' + (p[1] + A[1] + B[1]) + ' ' + (p[0] + B[0]) + ',' + (p[1] + B[1]) + '" fill="none" stroke="#e0403a" stroke-width="2.5"/>';
  }
  function arc(p, a, b, r, color, labelT) {   // 각 표시
    function ang(q) { return Math.atan2(q[1] - p[1], q[0] - p[0]); }
    var a1 = ang(a), a2 = ang(b), d = a2 - a1;
    while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
    var x1 = p[0] + r * Math.cos(a1), y1 = p[1] + r * Math.sin(a1), x2 = p[0] + r * Math.cos(a1 + d), y2 = p[1] + r * Math.sin(a1 + d);
    var s = '<path d="M' + x1 + ',' + y1 + ' A' + r + ',' + r + ' 0 0 ' + (d > 0 ? 1 : 0) + ' ' + x2 + ',' + y2 + '" fill="none" stroke="' + color + '" stroke-width="3"/>';
    if (labelT) { var am = a1 + d / 2, lr = r + 15; s += tx(p[0] + lr * Math.cos(am), p[1] + lr * Math.sin(am), labelT, 14, color); }
    return s;
  }
  function sideLabel(a, b, t, out) {   // 변 바깥쪽에 길이 글
    var m = mid(a, b), dx = b[0] - a[0], dy = b[1] - a[1], L = Math.sqrt(dx * dx + dy * dy), nx = dy / L, ny = -dx / L, o = out || 16;
    return tx(m[0] + nx * o, m[1] + ny * o, t, 14, '#3a5ab8');
  }

  /* 삼각형 그림: shape 이름 + 표시(o.sides: [변 길이 글 3개], o.angles: [각 글 3개]) */
  var TRI = {
    '정삼각형':   [[110, 14], [30, 140], [190, 140]],
    '이등변삼각형': [[110, 12], [55, 140], [165, 140]],
    '직각삼각형':  [[45, 18], [45, 140], [185, 140]],
    '예각삼각형':  [[125, 16], [32, 140], [188, 140]],
    '둔각삼각형':  [[70, 78], [20, 140], [200, 140]]
  };
  function triSVG(shape, o) {
    o = o || {}; var P = TRI[shape] || TRI['정삼각형'], s = poly(P);
    var A = P[0], B = P[1], Cc = P[2];
    if (o.marks !== false) {
      if (shape === '정삼각형') s += ticks(A, B, 1) + ticks(A, Cc, 1) + ticks(B, Cc, 1);
      else if (shape === '이등변삼각형') s += ticks(A, B, 1) + ticks(A, Cc, 1);
      else if (shape === '직각삼각형') s += rightMark(B, A, Cc);
      else if (shape === '예각삼각형') s += arc(A, B, Cc, 18, '#2f8f4f') + arc(B, A, Cc, 18, '#2f8f4f') + arc(Cc, A, B, 18, '#2f8f4f');
      else if (shape === '둔각삼각형') s += arc(A, B, Cc, 16, '#e0403a');
    }
    if (o.sides) { if (o.sides[0]) s += sideLabel(B, A, o.sides[0]); if (o.sides[1]) s += sideLabel(A, Cc, o.sides[1]); if (o.sides[2]) s += sideLabel(Cc, B, o.sides[2]); }
    if (o.angles) { if (o.angles[0]) s += arc(A, B, Cc, 20, '#e0403a', o.angles[0]); if (o.angles[1]) s += arc(B, Cc, A, 20, '#e0403a', o.angles[1]); if (o.angles[2]) s += arc(Cc, A, B, 20, '#e0403a', o.angles[2]); }
    return svg(220, 156, s);
  }
  var QUAD = {
    '정사각형':   [[55, 20], [175, 20], [175, 140], [55, 140]],
    '직사각형':   [[25, 35], [195, 35], [195, 130], [25, 130]],
    '평행사변형': [[70, 30], [200, 30], [160, 130], [30, 130]],
    '마름모':     [[85, 30], [190, 30], [135, 130], [30, 130]],
    '사다리꼴':   [[70, 30], [150, 30], [200, 130], [20, 130]]
  };
  // 마름모는 네 변이 같아 보이게 다시 잡는다 (가로 105, 기울어진 변 약 105)
  QUAD['마름모'] = [[78, 38], [183, 38], [137, 132], [32, 132]];
  function quadSVG(shape, o) {
    o = o || {}; var P = QUAD[shape] || QUAD['정사각형'], s = poly(P), A = P[0], B = P[1], Cc = P[2], Dd = P[3];
    if (o.marks !== false) {
      if (shape === '정사각형') s += ticks(A, B, 1) + ticks(B, Cc, 1) + ticks(Cc, Dd, 1) + ticks(Dd, A, 1);
      if (shape === '마름모') s += ticks(A, B, 1) + ticks(B, Cc, 1) + ticks(Cc, Dd, 1) + ticks(Dd, A, 1);
      if (shape === '정사각형' || shape === '직사각형') s += rightMark(A, B, Dd) + rightMark(B, A, Cc) + rightMark(Cc, B, Dd) + rightMark(Dd, A, Cc);
      if (shape === '평행사변형' || shape === '마름모') s += arrows(A, B, 1) + arrows(Dd, Cc, 1) + arrows(Dd, A, 2) + arrows(Cc, B, 2);
      if (shape === '사다리꼴') s += arrows(A, B, 1) + arrows(Dd, Cc, 1);
      if (shape === '직사각형') s += ticks(A, B, 1) + ticks(Dd, Cc, 1) + ticks(B, Cc, 2) + ticks(A, Dd, 2);
    }
    if (o.sides) { if (o.sides[0]) s += sideLabel(A, B, o.sides[0]); if (o.sides[1]) s += sideLabel(B, Cc, o.sides[1]); if (o.sides[2]) s += sideLabel(Cc, Dd, o.sides[2]); if (o.sides[3]) s += sideLabel(Dd, A, o.sides[3]); }
    if (o.angles) { if (o.angles[0]) s += arc(A, B, Dd, 20, '#e0403a', o.angles[0]); if (o.angles[1]) s += arc(B, Cc, A, 20, '#e0403a', o.angles[1]); }
    return svg(220, 160, s);
  }

  /* 분수 막대: 1을 d칸으로 나눈 막대를 쌓는다.
   * add: [a칸, b칸] 앞은 주황, 뒤는 파랑 / sub: [a칸, b칸] a칸을 칠하고 뒤의 b칸을 X */
  function fracBars(d, a, b, sub) {
    var total = sub ? a : a + b, rows = Math.max(1, Math.ceil(total / d)), W = 300, cw = W / d, h = 18, gap = 7, s = '';
    for (var r = 0; r < rows; r++) {
      var y = 4 + r * (h + gap);
      for (var c = 0; c < d; c++) {
        var k = r * d + c, fill = '#fff', x = 30 + c * cw, mark = '';
        if (!sub) { if (k < a) fill = C1; else if (k < a + b) fill = C2; }
        else if (k < a) { fill = k >= a - b ? GONE : C1; if (k >= a - b) mark = '<line x1="' + (x + 3) + '" y1="' + (y + 3) + '" x2="' + (x + cw - 3) + '" y2="' + (y + h - 3) + '" stroke="#8a7a90" stroke-width="2"/><line x1="' + (x + cw - 3) + '" y1="' + (y + 3) + '" x2="' + (x + 3) + '" y2="' + (y + h - 3) + '" stroke="#8a7a90" stroke-width="2"/>'; }
        s += '<rect x="' + x + '" y="' + y + '" width="' + cw + '" height="' + h + '" fill="' + fill + '" stroke="' + INK + '" stroke-width="1.5"/>' + mark;
      }
      s += tx(14, y + h / 2, '1', 14);
    }
    return svg(340, 8 + rows * (h + gap), s, 'g4-bars');
  }

  /* 소수 세로셈 (소수점을 맞춘다). 비어 있는 끝자리는 흐린 0 */
  function decColumn(a, b, op, r) {
    var dp = Math.max(a.dp, b.dp, dpOf(r) ? 2 : 0, 1);
    dp = Math.max(a.dp, b.dp);
    function cells(x, xdp) {
      var s = decStr(x.c !== undefined ? x.c : x, dp), parts = s.split('.'), ip = parts[0], fp = parts[1] || '';
      return { ip: ip, fp: fp, real: xdp };
    }
    var A = cells(a, a.dp), B = cells(b, b.dp), R = cells({ c: r }, dp), wI = Math.max(A.ip.length, B.ip.length, R.ip.length);
    function row(x, sign, cls) {
      var h = '<tr class="' + (cls || '') + '"><td class="dc-op">' + (sign || '') + '</td>';
      for (var i = 0; i < wI; i++) { var ch = x.ip[i - (wI - x.ip.length)]; h += '<td>' + (ch === undefined ? '' : ch) + '</td>'; }
      h += '<td class="dc-pt">' + (dp ? '.' : '') + '</td>';
      for (var j = 0; j < dp; j++) h += '<td class="' + (x.real !== undefined && j >= x.real ? 'dc-zero' : '') + '">' + (x.fp[j] || '') + '</td>';
      return h + '</tr>';
    }
    return '<table class="g4-dcol">' + row(A) + row(B, op) + row(R, '', 'dc-res') + '</table>';
  }

  /* ───────── 문제 만들기 ───────── */
  function done(p) {
    p.g4 = true;
    if (!p.text) p.text = (p.html || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    p.choices = makeChoices(p, p.wrongs || []);
    return p;
  }
  // 분수 식 (a op b) — a, b 는 { w, n, d }
  function fracProblem(type, a, b, op) {
    var d = a.d, ua = units(a), ub = units(b), ur = op === '+' ? ua + ub : ua - ub, ans = F(0, ur, d);
    var html = frHTML(a) + ' <span class="op">' + (op === '+' ? '+' : MINUS) + '</span> ' + frHTML(b) + ' <span class="op">=</span> <span class="qm">?</span>';
    var wr = [];
    // 분모끼리도 더함 / 뺌
    if (op === '+') wr.push(F(a.w + b.w, a.n + b.n, d + d)); else if (d > 1) wr.push(F(a.w - b.w, Math.max(1, Math.abs(a.n - b.n)), d));
    if (op === '+') {
      if (a.n + b.n > d) wr.push(F(0, (a.w + b.w) * d + (a.n + b.n - d), d));   // 1 을 안 올림 (분수 부분에서 d 만 빼고 끝)
      wr.push(F(0, ur + 1, d), F(0, ur - 1, d), F(0, ur + d, d));
      if (a.w + b.w) wr.push({ w: a.w + b.w, n: (a.n + b.n) % d || 1, d: d });
    } else {
      if (a.n < b.n) { wr.push({ w: a.w - b.w, n: b.n - a.n, d: d }); wr.push({ w: Math.max(0, a.w - b.w - 1), n: b.n - a.n, d: d }); }   // 거꾸로 뺌 / 빌려 오고 분자를 거꾸로
      wr.push(F(0, ur + 1, d), F(0, ur - 1, d), F(0, ur + d, d));
    }
    var p = { type: type, kind: 'frac', html: html, answer: ans, calc: true, wrongs: wr, a: a, b: b, op: op };
    p.text = frText(a) + (op === '+' ? ' + ' : ' − ') + frText(b);
    p.explain = fracExplain(a, b, op, ans);
    return done(p);
  }
  function EQ(h) { return '<span class="eq">' + h + '</span>'; }
  function fracExplain(a, b, op, ans) {
    var d = a.d, st = [], E = function (f) { return frHTML(f); };   // EQ: 식은 줄 중간에서 끊지 않는다
    function frRaw(w, n) { return '<span class="fr">' + (w ? '<span class="fw">' + w + '</span>' : '') + '<span class="fs"><span class="fn">' + n + '</span><span class="fd">' + d + '</span></span></span>'; }
    if (op === '+') {
      if (!a.w && !b.w) {
        st.push('분모가 같으면 <b>분자끼리</b> 더해요. 분모 ' + d + '는 그대로예요.');
        st.push(EQ(E(a) + ' + ' + E(b) + ' = ' + frRaw(0, a.n + b.n)));
        if (a.n + b.n >= d) st.push('분자가 분모보다 크면 대분수로 바꿔요: ' + EQ(frRaw(0, a.n + b.n) + ' = ' + E(ans)));
      } else {
        st.push('<b>자연수끼리</b>, <b>분수끼리</b> 따로 더해요.');
        st.push('자연수: ' + EQ(a.w + ' + ' + b.w + ' = ' + (a.w + b.w)) + ' · 분수: ' + EQ(frRaw(0, a.n) + ' + ' + frRaw(0, b.n) + ' = ' + frRaw(0, a.n + b.n)));
        if (a.n + b.n >= d) st.push('분수 부분이 1보다 크면 1을 자연수로 올려요: ' + EQ(frRaw(a.w + b.w, a.n + b.n) + ' = ' + E(ans)));
        else st.push('모으면 ' + EQ(E(ans)));
      }
      return { steps: st, fig: fracBars(d, units(a), units(b)), legend: '주황 = ' + frText(a) + ', 파랑 = ' + frText(b) };
    }
    if (!a.w && !b.w) {
      st.push('분모가 같으면 <b>분자끼리</b> 빼요. 분모 ' + d + '는 그대로예요.');
      st.push(EQ(E(a) + ' ' + MINUS + ' ' + E(b) + ' = ' + E(ans)));
    } else if (a.n >= b.n) {
      st.push('<b>자연수끼리</b>, <b>분수끼리</b> 따로 빼요.');
      st.push('자연수: ' + EQ(a.w + ' ' + MINUS + ' ' + b.w + ' = ' + (a.w - b.w)) + ' · 분수: ' + EQ(frRaw(0, a.n) + ' ' + MINUS + ' ' + frRaw(0, b.n) + ' = ' + frRaw(0, a.n - b.n)));
      st.push('모으면 ' + E(ans));
    } else {
      st.push('분수 부분 ' + frRaw(0, a.n) + '에서 ' + frRaw(0, b.n) + '을 뺄 수 없어요. 자연수에서 <b>1을 빌려</b> 와요.');
      st.push(EQ(E(a) + ' = ' + frRaw(a.w - 1, a.n + d)) + ' ' + EQ('(1 = ' + frRaw(0, d) + ')'));
      st.push(EQ(frRaw(a.w - 1, a.n + d) + ' ' + MINUS + ' ' + E(b) + ' = ' + E(ans)));
    }
    return { steps: st, fig: fracBars(d, units(a), units(b), true), legend: '주황 = 남은 것, X = 뺀 ' + frText(b) };
  }

  function properPair(d, wantCarry) {   // 진분수 두 개 (분자 합이 d 가 아니게)
    var n1, n2, tries = 0;
    do { n1 = ri(1, d - 1); n2 = ri(1, d - 1); tries++; }
    while (tries < 200 && ((n1 + n2 === d) || (wantCarry === true && n1 + n2 < d) || (wantCarry === false && n1 + n2 > d)));
    return [n1, n2];
  }
  var MAKERS = {
    // 진분수 덧셈: 2/7 + 3/7, 2/5 + 4/5
    F1: function () { var d = ri(3, 12), pr = properPair(d, Math.random() < 0.5); return fracProblem('F1', F(0, pr[0], d), F(0, pr[1], d), '+'); },
    // 진분수 뺄셈: 5/9 − 2/9
    F2: function () { var d = ri(3, 12), a = ri(2, d - 1), b = ri(1, a - 1); return fracProblem('F2', F(0, a, d), F(0, b, d), '-'); },
    // 대분수 + 진분수: 1 2/7 + 3/7, 1 3/8 + 6/8
    F3: function () { var d = ri(3, 12), w = ri(1, 3), pr = properPair(d, Math.random() < 0.5); return fracProblem('F3', F(w, pr[0], d), F(0, pr[1], d), '+'); },
    // 대분수 − 진분수: 2 5/6 − 2/6, 2 1/4 − 3/4 (빌려 오기)
    F4: function () {
      var d = ri(3, 12), w = ri(1, 4), borrow = Math.random() < 0.5, n1, n2;
      if (w === 1) borrow = false;
      if (borrow) { n1 = ri(1, d - 2); n2 = ri(n1 + 1, d - 1); } else { n1 = ri(2, d - 1); n2 = ri(1, n1 - 1); }
      return fracProblem('F4', F(w, n1, d), F(0, n2, d), '-');
    },
    // 대분수 + 대분수: 2 3/8 + 1 4/8, 3 3/10 + 2 8/10
    F5: function () { var d = ri(3, 12), pr = properPair(d, Math.random() < 0.55); return fracProblem('F5', F(ri(1, 3), pr[0], d), F(ri(1, 3), pr[1], d), '+'); },
    // 대분수 − 대분수: 3 2/5 − 1 1/5, 4 2/7 − 2 5/7
    F6: function () {
      var d = ri(3, 12), borrow = Math.random() < 0.55, w2 = ri(1, 3), w1 = w2 + ri(borrow ? 1 : 1, 3), n1, n2;
      if (borrow) { n1 = ri(1, d - 2); n2 = ri(n1 + 1, d - 1); } else { n1 = ri(2, d - 1); n2 = ri(1, n1 - 1); }
      return fracProblem('F6', F(w1, n1, d), F(w2, n2, d), '-');
    },
    D1: function () { return decProblem('D1', 1, 1); },
    D2: function () { return decProblem('D2', 2, 2); },
    D3: function () { var one = Math.random() < 0.5; return decProblem('D3', one ? 1 : 2, one ? 2 : 1); },
    D4: function () { return decProblem('D4', 0, Math.random() < 0.5 ? 1 : 2); },
    W1: function () { return wordDec(); },
    W2: function () { return wordFrac(); },
    T1: function () { return triName(); },
    T2: function () { return triMeasure(); },
    R1: function () { return quadName(); },
    R2: function () { return quadMeasure(); }
  };

  /* 소수 식. dpa, dpb: 두 수의 소수 자리 수 (0 이면 자연수) */
  function rndDec(dp, lo, hi) {   // lo~hi 사이, 자리 수 dp (끝자리가 0 이 아니게)
    var c;
    do { c = ri(lo, hi); if (dp === 0) c = Math.round(c / 100) * 100; else if (dp === 1) c = Math.round(c / 10) * 10; }
    while ((dp === 2 && c % 10 === 0) || (dp === 1 && c % 100 === 0) || c <= 0);
    return D(c, dp);
  }
  function decProblem(type, dpa, dpb, opForce) {
    var op = opForce || (Math.random() < 0.5 ? '+' : '-'), a, b, tries = 0;
    if (type === 'D4') op = '-';
    do {
      if (type === 'D4') { a = D(ri(3, 10) * 100, 0); b = rndDec(dpb, 50, a.c - 30); }
      else if (op === '+') { a = rndDec(dpa, 10, 950); b = rndDec(dpb, 10, 950); }
      else { a = rndDec(dpa, 150, 999); b = rndDec(dpb, 10, a.c - 10); }
      tries++;
    } while (tries < 200 && (b.c <= 0 || (op === '-' && b.c >= a.c)));
    var r = op === '+' ? a.c + b.c : a.c - b.c;
    var html = decStr(a.c, a.dp) + ' <span class="op">' + (op === '+' ? '+' : MINUS) + '</span> ' + decStr(b.c, b.dp) + ' <span class="op">=</span> <span class="qm">?</span>';
    var p = { type: type, kind: 'dec', html: html, answer: r, calc: true, a: a, b: b, op: op, wrongs: decWrongs(a, b, op, r) };
    p.text = decStr(a.c, a.dp) + (op === '+' ? ' + ' : ' − ') + decStr(b.c, b.dp);
    p.explain = decExplain(a, b, op, r);
    return done(p);
  }
  function digitsOf(c) { return [Math.floor(c / 1000) % 10, Math.floor(c / 100) % 10, Math.floor(c / 10) % 10, c % 10]; }
  function decWrongs(a, b, op, r) {
    var w = [];
    // 끝자리끼리 맞춰 계산 (소수점을 안 맞춤): 3.6 + 4.27 → 36 + 427 = 4.63
    if (a.dp !== b.dp) {
      var mx = Math.max(a.dp, b.dp), ai = Math.round(a.c / Math.pow(10, 2 - a.dp)), bi = Math.round(b.c / Math.pow(10, 2 - b.dp)), mis = op === '+' ? ai + bi : ai - bi;
      if (mis > 0) w.push(mis * Math.pow(10, 2 - mx));
    }
    // 받아올림·받아내림을 잊음 (자리마다 따로)
    var A = digitsOf(a.c), B = digitsOf(b.c), s = 0;
    for (var i = 0; i < 4; i++) s = s * 10 + (op === '+' ? (A[i] + B[i]) % 10 : Math.abs(A[i] - B[i]));
    if (s !== r) w.push(s);
    w.push(r + 10, r - 10, r + 100, r - 100, r + 1, r - 1);
    return w;
  }
  function decExplain(a, b, op, r) {
    var st = [];
    st.push('<b>소수점을 맞추어</b> 세로로 써요.');
    if (a.dp !== b.dp) st.push('자리가 비면 0이 있다고 생각해요: ' + EQ(a.dp < b.dp ? decStr(a.c, a.dp) + ' = ' + decStr(a.c, b.dp) : decStr(b.c, b.dp) + ' = ' + decStr(b.c, a.dp)));
    st.push(op === '+' ? '같은 자리끼리 더하고, 10이 되면 <b>윗자리로 1을 올려요</b>.' : '같은 자리끼리 빼고, 뺄 수 없으면 <b>윗자리에서 10을 빌려</b> 와요.');
    var full = decStr(r, Math.max(a.dp, b.dp)), short = decStr(r);
    st.push('답: <b>' + short + '</b>' + (full !== short ? ' (' + full + '처럼 끝자리 0은 쓰지 않아도 돼요)' : ''));
    return { steps: st, html: decColumn(a, b, op === '+' ? '+' : MINUS, r) };
  }

  /* 문장제 */
  var STORY_DEC = [
    { pic: 'ribbon', emo: '🎀', op: '+', unit: 'm', t: function (a, b) { return '민수는 리본 ' + a + 'm와 ' + b + 'm를 가지고 있습니다. 리본은 모두 몇 m일까요?'; } },
    { pic: 'water_bottle', emo: '🧴', op: '-', unit: 'L', t: function (a, b) { return '물병에 물이 ' + a + 'L 들어 있었습니다. 그중 ' + b + 'L를 마셨다면 남은 물은 몇 L일까요?'; } },
    { pic: 'running', emo: '🏃', op: '+', unit: 'km', t: function (a, b) { return '지우가 달리기를 오전에 ' + a + 'km, 오후에 ' + b + 'km 했습니다. 모두 몇 km를 달렸을까요?'; } },
    { pic: 'wire', emo: '🪢', op: '-', unit: 'm', t: function (a, b) { return '철사 ' + a + 'm 중에서 ' + b + 'm를 사용했습니다. 남은 철사는 몇 m일까요?'; } },
    { pic: 'cat_dog', emo: '🐶', op: '-', unit: 'kg', t: function (a, b) { return '강아지의 무게는 ' + a + 'kg, 고양이의 무게는 ' + b + 'kg입니다. 강아지는 고양이보다 몇 kg 더 무거울까요?'; } },
    { pic: 'juice', emo: '🧃', op: '+', unit: 'L', t: function (a, b) { return '포도 주스 ' + a + 'L와 사과 주스 ' + b + 'L를 샀습니다. 산 주스는 모두 몇 L일까요?'; } }
  ];
  function wordDec() {
    var S = pick(STORY_DEC), dps = pick([[2, 1], [1, 2], [2, 2], [1, 1]]), p = decProblem('W1', dps[0], dps[1], S.op);
    p.type = 'W1'; p.story = S.t(decStr(p.a.c, p.a.dp), decStr(p.b.c, p.b.dp)); p.pic = { key: S.pic, emo: S.emo };
    p.html = '<span class="g4-expr-hint">식: □ ' + (S.op === '+' ? '+' : MINUS) + ' □</span>'; p.unit = S.unit; p.long = true; p.calc = false;
    p.text = p.story; p.choices = makeChoices(p, p.wrongs);
    p.explain.steps.unshift('식: ' + EQ(decStr(p.a.c, p.a.dp) + ' ' + (S.op === '+' ? '+' : MINUS) + ' ' + decStr(p.b.c, p.b.dp)) + (S.op === '+' ? ' (모두 → 더하기)' : ' (남은 · 더 → 빼기)'));
    return p;
  }
  var STORY_FRAC = [
    { pic: 'reading', emo: '📖', op: '+', unit: '시간', t: function (a, b) { return '수현이는 책을 어제 ' + a + '시간, 오늘 ' + b + '시간 읽었습니다. 이틀 동안 책을 읽은 시간은 모두 몇 시간일까요?'; } },
    { pic: 'water_tank', emo: '🪣', op: '-', unit: 'L', t: function (a, b) { return '물통에 물이 ' + a + 'L 들어 있었습니다. 그중 ' + b + 'L를 사용했다면 물통에 남은 물은 몇 L일까요?'; } },
    { pic: 'tape', emo: '📏', op: '-', unit: 'm', t: function (a, b) { return '색 테이프 ' + a + 'm 중에서 ' + b + 'm를 잘라 썼습니다. 남은 색 테이프는 몇 m일까요?'; } },
    { pic: 'flour', emo: '🍞', op: '+', unit: 'kg', t: function (a, b) { return '빵을 만드는 데 밀가루를 ' + a + 'kg, 설탕을 ' + b + 'kg 썼습니다. 쓴 밀가루와 설탕은 모두 몇 kg일까요?'; } }
  ];
  function wordFrac() {
    var S = pick(STORY_FRAC), p = S.op === '+' ? (Math.random() < 0.5 ? MAKERS.F5() : MAKERS.F3()) : (Math.random() < 0.5 ? MAKERS.F6() : MAKERS.F4());
    p.type = 'W2'; p.unit = S.unit; p.long = true; p.calc = false;
    p.story = S.t(frHTML(p.a), frHTML(p.b)); p.pic = { key: S.pic, emo: S.emo };
    p.html = '<span class="g4-expr-hint">식: □ ' + (S.op === '+' ? '+' : MINUS) + ' □</span>';
    p.text = S.t(frText(p.a), frText(p.b)); p.choices = makeChoices(p, p.wrongs);
    p.explain.steps.unshift('식: ' + EQ(frHTML(p.a) + ' ' + (S.op === '+' ? '+' : MINUS) + ' ' + frHTML(p.b)) + (S.op === '+' ? ' (모두 → 더하기)' : ' (남은 → 빼기)'));
    return p;
  }

  /* 도형 이름 */
  var TRI_Q = [
    { a: '정삼각형', q: '세 변의 길이가 모두 같은 삼각형을 무엇이라고 할까요?', why: '세 변의 길이가 모두 같은 삼각형을 <b>정삼각형</b>이라고 해요.', wr: ['정사각형', '직각삼각형', '둔각삼각형'] },
    { a: '정삼각형', q: '세 각이 모두 60°인 삼각형의 이름은 무엇일까요?', why: '세 각이 모두 60°이면 세 변의 길이도 모두 같아요. <b>정삼각형</b>이에요.', wr: ['정사각형', '직각삼각형', '둔각삼각형'] },
    { a: '이등변삼각형', q: '두 변의 길이가 같은 삼각형을 무엇이라고 할까요?', why: '두 변의 길이가 같은 삼각형을 <b>이등변삼각형</b>이라고 해요.', wr: ['마름모', '직각삼각형', '평행사변형'] },
    { a: '직각삼각형', q: '한 각이 직각(90°)인 삼각형을 무엇이라고 할까요?', why: '한 각이 직각인 삼각형을 <b>직각삼각형</b>이라고 해요.', wr: ['예각삼각형', '둔각삼각형', '정삼각형'] },
    { a: '예각삼각형', q: '세 각이 모두 90°보다 작은 각(예각)인 삼각형을 무엇이라고 할까요?', why: '세 각이 모두 예각인 삼각형을 <b>예각삼각형</b>이라고 해요.', wr: ['직각삼각형', '둔각삼각형', '평행사변형'] },
    { a: '둔각삼각형', q: '한 각이 90°보다 큰 각(둔각)인 삼각형을 무엇이라고 할까요?', why: '한 각이 둔각인 삼각형을 <b>둔각삼각형</b>이라고 해요.', wr: ['직각삼각형', '예각삼각형', '정삼각형'] }
  ];
  var QUAD_Q = [
    { a: '정사각형', q: '네 변의 길이가 모두 같고 네 각이 모두 직각인 사각형을 무엇이라고 할까요?', why: '네 변이 모두 같고 네 각이 모두 직각이면 <b>정사각형</b>이에요.', wr: ['정삼각형', '이등변삼각형', '직각삼각형'] },
    { a: '직사각형', q: '네 각이 모두 직각인 사각형을 무엇이라고 할까요?', why: '네 각이 모두 직각인 사각형을 <b>직사각형</b>이라고 해요.', wr: ['마름모', '정삼각형', '둔각삼각형'] },
    { a: '평행사변형', q: '마주 보는 두 쌍의 변이 서로 평행한 사각형을 무엇이라고 할까요?', why: '마주 보는 두 쌍의 변이 평행한 사각형을 <b>평행사변형</b>이라고 해요.', wr: ['직각삼각형', '이등변삼각형', '정삼각형'] },
    { a: '마름모', q: '마주 보는 두 쌍의 변이 각각 평행하고 네 변의 길이가 모두 같은 사각형을 무엇이라고 할까요?', why: '네 변의 길이가 모두 같은 사각형을 <b>마름모</b>라고 해요.', wr: ['직사각형', '정삼각형', '이등변삼각형'] },
    { a: '사다리꼴', q: '평행한 변이 한 쌍이라도 있는 사각형을 무엇이라고 할까요?', why: '평행한 변이 한 쌍이라도 있는 사각형을 <b>사다리꼴</b>이라고 해요.', wr: ['마름모', '직사각형', '정사각형'] }
  ];
  function nameProblem(type, Q, shapeSVG) {
    var p = { type: type, kind: 'name', html: '', story: Q.q, answer: Q.a, long: true, fig: shapeSVG(Q.a), wrongs: (Q.wr || []).slice() };
    p.text = Q.q;
    p.explain = { steps: [Q.why], fig: shapeSVG(Q.a) };
    done(p);
    // 2026-12-15 쉬움·보통에서 도형 이름은 번호 보기로 고른다 (어려움부터는 키보드로 이름을 쓴다).
    // 사각형은 다섯 이름을 늘 같은 차례로, 삼각형은 헷갈리지 않는 보기 4개를 정해진 차례로
    p.choices = type === 'R1' ? QUAD_ORDER.slice() : p.choices.slice().sort(function (x, y) { return NAME_ORDER.indexOf(x) - NAME_ORDER.indexOf(y); });
    p.numbered = true;
    return p;
  }
  var QUAD_ORDER = ['사다리꼴', '평행사변형', '직사각형', '정사각형', '마름모'];
  var NAME_ORDER = ['정삼각형', '이등변삼각형', '직각삼각형', '예각삼각형', '둔각삼각형'].concat(QUAD_ORDER);
  function triName() { return nameProblem('T1', pick(TRI_Q), function (s) { return triSVG(s); }); }
  function quadName() { return nameProblem('R1', pick(QUAD_Q), function (s) { return quadSVG(s); }); }

  /* 도형 길이·각도 */
  function measure(type, story, ans, unit, fig, steps, wrongs) {
    var p = { type: type, kind: 'int', html: '', story: story, answer: ans, unit: unit, long: true, fig: fig, wrongs: wrongs };
    p.text = story; p.explain = { steps: steps.map(function (s, i) { return i === steps.length - 1 ? EQ(s) : s; }), fig: fig };   // 계산 줄은 끊지 않는다
    return done(p);
  }
  function triMeasure() {
    var k = ri(0, 4);
    if (k === 0) { var s = ri(3, 15), P = 3 * s;
      return measure('T2', '정삼각형의 세 변의 길이의 합이 ' + P + 'cm라면, 한 변의 길이는 몇 cm일까요?', s, 'cm', triSVG('정삼각형', { sides: ['?', '?', '?'] }),
        ['정삼각형은 세 변의 길이가 모두 같아요.', '한 변 = ' + P + ' ÷ 3 = <b>' + s + 'cm</b>'], [P - 3, s + 3, P / 3 + 1, s * 2]); }
    if (k === 1) { var x = ri(6, 16) * 5, r = 180 - 2 * x;
      return measure('T2', '이등변삼각형의 두 각의 크기가 각각 ' + x + '°입니다. 나머지 한 각의 크기는 몇 도일까요?', r, '°', triSVG('이등변삼각형', { angles: ['?', x + '°', x + '°'] }),
        ['삼각형의 세 각의 크기의 합은 180°예요.', '180° − ' + x + '° − ' + x + '° = <b>' + r + '°</b>'], [x, 180 - x, 90 - x > 0 ? 90 - x : r + 10, 360 - 2 * x]); }
    if (k === 2) {
      return measure('T2', '정삼각형의 한 각의 크기는 몇 도일까요?', 60, '°', triSVG('정삼각형', { angles: ['?', '', ''] }),
        ['정삼각형은 세 각의 크기가 모두 같아요.', '180° ÷ 3 = <b>60°</b>'], [90, 45, 180, 30]); }
    if (k === 3) { var y = ri(10, 35) * 2, b = (180 - y) / 2;
      return measure('T2', '이등변삼각형에서 크기가 다른 한 각이 ' + y + '°입니다. 크기가 같은 두 각 중 한 각은 몇 도일까요?', b, '°', triSVG('이등변삼각형', { angles: [y + '°', '?', '?'] }),
        ['이등변삼각형은 두 각의 크기가 같아요.', '(180° − ' + y + '°) ÷ 2 = ' + (180 - y) + '° ÷ 2 = <b>' + b + '°</b>'], [180 - y, y, 90 - y / 4 | 0, b + 10]); }
    var e = ri(5, 15), base = ri(3, 12); if (base === e) base = e + 2;
    var tot = 2 * e + base;
    return measure('T2', '그림은 이등변삼각형입니다. 길이가 같은 두 변 중 한 변이 ' + e + 'cm이고, 나머지 한 변이 ' + base + 'cm입니다. 세 변의 길이의 합은 몇 cm일까요?', tot, 'cm', triSVG('이등변삼각형', { sides: [e + 'cm', '', base + 'cm'] }),
      ['이등변삼각형은 두 변의 길이가 같아요. 표시가 같은 다른 한 변도 ' + e + 'cm예요.', e + ' + ' + e + ' + ' + base + ' = <b>' + tot + 'cm</b>'], [e + base, e * 3, tot + e, 2 * base + e]);
  }
  function quadMeasure() {
    var k = ri(0, 4);
    if (k === 0) { var s = ri(3, 15), P = 4 * s;
      return measure('R2', '정사각형의 한 변의 길이가 ' + s + 'cm일 때 네 변의 길이의 합은 몇 cm일까요?', P, 'cm', quadSVG('정사각형', { sides: [s + 'cm'] }),
        ['정사각형은 네 변의 길이가 모두 같아요.', s + ' × 4 = <b>' + P + 'cm</b>'], [s * 2, s * 3, s + 4, P + s]); }
    if (k === 1) { var w = ri(5, 15), h = ri(2, w - 1), P2 = 2 * (w + h);
      return measure('R2', '직사각형의 가로가 ' + w + 'cm, 세로가 ' + h + 'cm일 때 네 변의 길이의 합은 몇 cm일까요?', P2, 'cm', quadSVG('직사각형', { sides: [w + 'cm', h + 'cm'] }),
        ['직사각형은 마주 보는 변의 길이가 같아요.', '(' + w + ' + ' + h + ') × 2 = ' + (w + h) + ' × 2 = <b>' + P2 + 'cm</b>'], [w + h, w * h, w * 2 + h, P2 + 2]); }
    if (k === 2) { var m = ri(4, 14), P3 = 4 * m;
      return measure('R2', '마름모의 한 변의 길이가 ' + m + 'cm일 때 네 변의 길이의 합은 몇 cm일까요?', P3, 'cm', quadSVG('마름모', { sides: [m + 'cm'] }),
        ['마름모는 네 변의 길이가 모두 같아요.', m + ' × 4 = <b>' + P3 + 'cm</b>'], [m * 2, m * 3, m + 4, P3 + m]); }
    if (k === 3) { var a = ri(5, 14), b = ri(3, a - 1), P4 = 2 * (a + b);
      return measure('R2', '평행사변형의 이웃한 두 변의 길이가 ' + a + 'cm, ' + b + 'cm입니다. 네 변의 길이의 합은 몇 cm일까요?', P4, 'cm', quadSVG('평행사변형', { sides: [a + 'cm', b + 'cm'] }),
        ['평행사변형은 마주 보는 두 변의 길이가 같아요.', '(' + a + ' + ' + b + ') × 2 = <b>' + P4 + 'cm</b>'], [a + b, a * b, a * 2 + b, P4 + 2]); }
    var x = ri(10, 16) * 5, n = 180 - x;
    return measure('R2', '평행사변형에서 한 각이 ' + x + '°입니다. 이 각과 이웃한 각은 몇 도일까요?', n, '°', quadSVG('평행사변형', { angles: ['?', x + '°'] }),
      ['평행사변형에서 이웃한 두 각의 크기의 합은 180°예요.', '180° − ' + x + '° = <b>' + n + '°</b>'], [x, 360 - x, 90 - x > 0 ? 90 - x : n + 10, n - 10]);
  }

  /* 그림 파일 (나노바나나로 만든 PNG 를 assets/g4/ 에 넣으면 이모지 대신 보여요). 없으면 이모지 */
  var PICS = ['ribbon', 'water_bottle', 'running', 'wire', 'cat_dog', 'juice', 'reading', 'water_tank', 'tape', 'flour'];


  // 학생이 쓴 값 읽기 (주관식)
  function parseInput(p, inp) {
    if (p.kind === 'frac') {
      var w = inp.w === '' ? 0 : +inp.w, n = inp.n === '' ? null : +inp.n, d = inp.d === '' ? null : +inp.d;
      if (n === null && d === null) return inp.w === '' ? null : { w: w, n: 0, d: p.answer.d, improper: false };
      if (n === null || d === null || d === 0) return null;
      return { w: w, n: n, d: d, improper: n >= d };
    }
    if (p.kind === 'dec') {
      var s = inp.v; if (!s || s === '.') return null;
      if (/^\./.test(s)) s = '0' + s;
      if (!/^[0-9]+(\.[0-9]{0,3})?$/.test(s)) return null;
      var parts = s.split('.'), fp = ((parts[1] || '') + '000').slice(0, 3);
      if (fp[2] !== '0') return -1;   // 셋째 자리는 없는 답
      return +parts[0] * 100 + +fp.slice(0, 2);
    }
    if (p.kind === 'int') return inp.v === '' ? null : +inp.v;
    return inp.v || null;
  }
  function checkValue(p, v) { if (v === null || v === -1) return false; return eqv(p.kind, p.answer, v); }

  return { MAKERS: MAKERS, TYPES: Object.keys(MAKERS), label: label, labelText: labelText, frHTML: frHTML, frText: frText, decStr: decStr, eqv: eqv,
    parseInput: parseInput, checkValue: checkValue, PICS: PICS, triSVG: triSVG, quadSVG: quadSVG, fracBars: fracBars, F: F,
    make: function (types) { var ok = (types || []).filter(function (t) { return MAKERS[t]; }); if (!ok.length) return null; var t = pick(ok), p = MAKERS[t](); p.type = p.type || t; return p; } };
})();

/* 문제 만들기(G.MathGen)에 4학년 문제 종류를 더한다 */
(function () {
  if (!G.MathGen || !G.MathGen.MAKERS) return;
  Object.keys(G.G4.MAKERS).forEach(function (k) { G.MathGen.MAKERS[k] = G.G4.MAKERS[k]; });
})();

if (typeof module !== 'undefined') module.exports = G.G4;

/* ═══════════════════════════════════════════════════════════════
 * 4학년 문제 (2026-12-14)
 * 분수의 덧셈과 뺄셈 · 소수의 덧셈과 뺄셈 · 삼각형 · 사각형 · 문장제
 * 문제 종류 코드 (js/curriculum.js 의 types 에 써요):
 *   F1 진분수 덧셈 · F2 진분수 뺄셈 · F3 대분수 + 진분수 · F4 대분수 − 진분수 · F5 대분수 + 대분수 · F6 대분수 − 대분수
 *   D1 소수 한 자리 덧뺄셈 · D2 소수 두 자리 덧뺄셈 · D3 자릿수가 다른 소수 덧뺄셈 · D4 자연수 − 소수
 *   W1 소수 문장제 · W2 분수 문장제
 *   T1 삼각형 이름 · T2 삼각형 길이·각도 · R1 사각형 이름 · R2 사각형 둘레·각도
 *   G1 꺾은선그래프 읽기 · G2 꺾은선그래프 변화·차이 · V1 다각형 이름 · V2 대각선·각의 합 · V3 정다각형 변의 길이 (2026-12-15)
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
    if (o.angles) { if (o.angles[0]) s += arc(A, B, Dd, 20, '#e0403a', o.angles[0]); if (o.angles[1]) s += arc(B, Cc, A, 20, '#e0403a', o.angles[1]);
      if (o.angles[2]) s += arc(Cc, Dd, B, 20, '#e0403a', o.angles[2]); if (o.angles[3]) s += arc(Dd, A, Cc, 20, '#e0403a', o.angles[3]); }   // 2026-12-15 C·D 자리도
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
    R2: function () { return quadMeasure(); },
    G1: function () { return graphRead(); },
    G2: function () { return graphChange(); },
    V1: function () { return polyName(); },
    V2: function () { return polyCount(); },
    V3: function () { return polySide(); }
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
  // 2026-12-15 9차: 도형 이름 문제가 5~6가지뿐이라 자주 겹쳤다. 변의 길이·각의 크기를 숫자로 주는 문제를 더해 수백 가지로
  function figName(type, Q, fig) { return nameProblem(type, Q, function () { return fig; }); }
  function triAngles(cls) {   // 각의 크기로 분류할 세 각 (서로 다르게, 5° 단위)
    var a, b, c, t = 0;
    do {
      if (cls === '직각삼각형') { a = ri(3, 15) * 5; b = 90; c = 90 - a; }
      else if (cls === '둔각삼각형') { a = ri(19, 30) * 5; b = ri(2, (175 - a) / 5 - 1) * 5; c = 180 - a - b; }
      else { a = ri(9, 17) * 5; b = ri(9, 17) * 5; c = 180 - a - b; }
    } while (++t < 200 && (c < 10 || a === b || b === c || a === c || (cls === '예각삼각형' && Math.max(a, b, c) >= 90)));
    return [a, b, c];   // 직각은 B 자리(b), 둔각은 A 자리(a): 그림의 꼭짓점과 맞다
  }
  var CLS_WHY = { '예각삼각형': '세 각이 모두 예각(90°보다 작은 각)이면 <b>예각삼각형</b>이에요.', '직각삼각형': '한 각이 직각(90°)이면 <b>직각삼각형</b>이에요.', '둔각삼각형': '한 각이 둔각(90°보다 큰 각)이면 <b>둔각삼각형</b>이에요.' };
  function triName() {
    var v = ri(0, 7), cls, A;
    if (v <= 1) return nameProblem('T1', pick(TRI_Q), function (s) { return triSVG(s); });   // 뜻을 묻는 문제
    if (v === 2 || v === 3) {   // 세 각을 주고 각의 크기로 분류
      cls = pick(['예각삼각형', '직각삼각형', '둔각삼각형']); A = triAngles(cls);
      return figName('T1', { a: cls, q: '세 각의 크기가 ' + A[0] + '°, ' + A[1] + '°, ' + A[2] + '°인 삼각형이 있습니다. 각의 크기에 따라 분류하면 어떤 삼각형일까요?',
        why: '가장 큰 각이 ' + Math.max.apply(null, A) + '°예요. ' + CLS_WHY[cls], wr: ['예각삼각형', '직각삼각형', '둔각삼각형', '정삼각형'] }, triSVG(cls, { marks: false, angles: [A[0] + '°', A[1] + '°', A[2] + '°'] }));
    }
    if (v === 4) {   // 두 각만 주고 나머지를 구해서 분류 (심화)
      cls = pick(['예각삼각형', '직각삼각형', '둔각삼각형']); A = triAngles(cls);
      var hide = cls === '예각삼각형' ? ri(0, 2) : cls === '직각삼각형' ? pick([0, 2]) : pick([1, 2]), shown = A.filter(function (x, i) { return i !== hide; });
      var lab = A.map(function (x, i) { return i === hide ? '?' : x + '°'; });
      return figName('T1', { a: cls, q: '한 삼각형의 두 각의 크기가 ' + shown[0] + '°, ' + shown[1] + '°입니다. 이 삼각형을 각의 크기에 따라 분류하면 어떤 삼각형일까요?',
        why: '나머지 한 각: 180° − ' + shown[0] + '° − ' + shown[1] + '° = ' + A[hide] + '°<br>세 각은 ' + A[0] + '°, ' + A[1] + '°, ' + A[2] + '°예요. ' + CLS_WHY[cls], wr: ['예각삼각형', '직각삼각형', '둔각삼각형', '이등변삼각형'] }, triSVG(cls, { marks: false, angles: lab }));
    }
    if (v === 5) {   // 세 변의 길이로
      var e = ri(3, 15), b2 = ri(2, 2 * e - 1), reg = Math.random() < 0.35;
      if (!reg && b2 === e) b2 = e + 1;
      var sd = reg ? [e, e, e] : shuffle([e, e, b2]), ans = reg ? '정삼각형' : '이등변삼각형';
      return figName('T1', { a: ans, q: '세 변의 길이가 ' + sd[0] + 'cm, ' + sd[1] + 'cm, ' + sd[2] + 'cm인 삼각형이 있습니다. 변의 길이에 따라 분류하면 어떤 삼각형일까요?',
        why: reg ? '세 변의 길이가 모두 ' + e + 'cm로 같으니 <b>정삼각형</b>이에요.' : '두 변의 길이가 ' + e + 'cm로 같으니 <b>이등변삼각형</b>이에요.', wr: reg ? ['이등변삼각형', '직각삼각형', '예각삼각형'] : ['정삼각형', '직각삼각형', '둔각삼각형'] },
        triSVG(ans, reg ? { sides: [e + 'cm', e + 'cm', e + 'cm'] } : { sides: [e + 'cm', e + 'cm', b2 + 'cm'] }));
    }
    // 두 각이 같으면 이등변삼각형, 두 각이 60°면 정삼각형 (심화)
    var x = Math.random() < 0.25 ? 60 : pick([30, 35, 40, 45, 50, 55, 65, 70, 75, 80]), y = 180 - 2 * x, eq = x === 60;
    return figName('T1', { a: eq ? '정삼각형' : '이등변삼각형', q: '한 삼각형의 두 각의 크기가 ' + x + '°, ' + x + '°입니다. 이 삼각형을 변의 길이에 따라 분류하면 어떤 삼각형일까요?',
      why: '나머지 한 각: 180° − ' + x + '° − ' + x + '° = ' + y + '°<br>' + (eq ? '세 각이 모두 60°이면 세 변의 길이도 모두 같아요. <b>정삼각형</b>이에요.' : '두 각의 크기가 같으면 두 변의 길이도 같아요. <b>이등변삼각형</b>이에요.'),
      wr: eq ? ['이등변삼각형', '예각삼각형', '직각삼각형'] : ['정삼각형', '예각삼각형', '둔각삼각형'] }, triSVG('이등변삼각형', { marks: false, angles: ['?', x + '°', x + '°'] }));
  }
  /* 2026-12-15 10차: 사각형 문제가 여전히 자주 겹쳤다. 글은 같고 숫자만 다른 문제가 많았기 때문이다.
   * 문제 틀(템플릿)을 크게 늘리고, 「주머니」로 모든 틀이 한 번씩 나온 뒤에야 같은 틀이 다시 나오게 한다 (기기마다 저장) */
  var BAG_KEY = '냠냠2_4학년_문제주머니', BAGS = null;
  function bag(name, n) {
    if (!BAGS) { try { BAGS = JSON.parse(localStorage.getItem(BAG_KEY) || '{}') || {}; } catch (e) { BAGS = {}; } }
    var b = BAGS[name];
    if (!b || !b.left || b.n !== n) b = BAGS[name] = { n: n, left: [], hist: [] };
    if (!b.hist) b.hist = [];
    if (!b.left.length) {   // 새 주머니: 바로 전 주머니 끝에 나온 틀은 새 주머니 앞쪽에 두지 않는다
      var K = Math.min(4, Math.floor(n / 2)), all = [];
      for (var i = 0; i < n; i++) all.push(i);
      shuffle(all);
      var front = all.filter(function (x) { return b.hist.indexOf(x) < 0; }), back = all.filter(function (x) { return b.hist.indexOf(x) >= 0; });
      var order = front.slice(0, K).concat(shuffle(front.slice(K).concat(back)));
      b.left = order.reverse();   // pop 으로 앞에서부터 꺼낸다
    }
    var k = b.left.pop(); b.hist.push(k); if (b.hist.length > 4) b.hist.shift();
    try { localStorage.setItem(BAG_KEY, JSON.stringify(BAGS)); } catch (e) {}
    return k;
  }
  function quadQ(Q, fig) { Q.wr = Q.wr || QUAD_ORDER.filter(function (x) { return x !== Q.a; }); return figName('R1', Q, fig); }
  var QQ = '이 사각형의 이름으로 가장 알맞은 것은 무엇일까요?';
  var R1_MAKERS = [
    function () { return nameProblem('R1', QUAD_Q[bag('R1def', QUAD_Q.length)], function (s) { return quadSVG(s); }); },   // 뜻
    function () { var n = ri(3, 15); return quadQ({ a: '정사각형', q: '네 변의 길이가 모두 ' + n + 'cm이고, 네 각이 모두 직각인 사각형이 있습니다. ' + QQ, why: '네 변의 길이가 모두 같고 네 각이 모두 직각이면 <b>정사각형</b>이에요.' }, quadSVG('정사각형', { sides: [n + 'cm'] })); },
    function () { var n = ri(3, 15), ang = pick([50, 55, 60, 65, 70, 75, 80, 100, 105, 110, 115, 120, 125, 130]); return quadQ({ a: '마름모', q: '네 변의 길이가 모두 ' + n + 'cm이고, 한 각의 크기가 ' + ang + '°인 사각형이 있습니다. ' + QQ, why: '네 변의 길이가 모두 같지만 직각이 아니니 정사각형이 아니에요. <b>마름모</b>예요.' }, quadSVG('마름모', { sides: [n + 'cm'], angles: [ang < 90 ? '' : ang + '°', ang < 90 ? ang + '°' : ''] })); },
    function () { var w = ri(6, 16), h = ri(2, w - 1); return quadQ({ a: '직사각형', q: '네 각이 모두 직각이고, 가로가 ' + w + 'cm, 세로가 ' + h + 'cm인 사각형이 있습니다. ' + QQ, why: '네 각이 모두 직각이지만 네 변의 길이가 같지 않아요. <b>직사각형</b>이에요.' }, quadSVG('직사각형', { sides: [w + 'cm', h + 'cm'] })); },
    function () { var a = ri(6, 16), b = ri(3, a - 1), ang = pick([55, 60, 65, 70, 75, 110, 115, 120, 125]); return quadQ({ a: '평행사변형', q: '마주 보는 두 쌍의 변이 서로 평행하고, 이웃한 두 변의 길이가 ' + a + 'cm, ' + b + 'cm이며, 한 각이 ' + ang + '°인 사각형이 있습니다. ' + QQ, why: '두 쌍의 변이 평행하고, 네 변이 같지도 않고 직각도 없어요. <b>평행사변형</b>이에요.' }, quadSVG('평행사변형', { sides: [a + 'cm', b + 'cm'] })); },
    function () { var a = ri(3, 9), b = ri(a + 2, 16); return quadQ({ a: '사다리꼴', q: '평행한 변이 한 쌍뿐인 사각형이 있습니다. 평행한 두 변의 길이는 ' + a + 'cm, ' + b + 'cm입니다. ' + QQ, why: '평행한 변이 한 쌍이라도 있으면 <b>사다리꼴</b>이에요.' }, quadSVG('사다리꼴', { sides: [a + 'cm', '', b + 'cm'] })); },
    function () {   // 모양 바꾸기 · 이어 붙이기 (8가지를 한 주머니에: 자주 다시 나오지 않게)
      var T = [
        ['정사각형', '직사각형에서 네 변의 길이를 모두 같게 만들면 어떤 사각형이 될까요?', '네 각이 모두 직각이고 네 변의 길이도 모두 같아지니 <b>정사각형</b>이에요.', quadSVG('직사각형')],
        ['직사각형', '평행사변형에서 네 각을 모두 직각으로 만들면 어떤 사각형이 될까요?', '네 각이 모두 직각인 사각형은 <b>직사각형</b>이에요.', quadSVG('평행사변형')],
        ['마름모', '평행사변형에서 네 변의 길이를 모두 같게 만들면 어떤 사각형이 될까요?', '네 변의 길이가 모두 같은 사각형은 <b>마름모</b>예요.', quadSVG('평행사변형')],
        ['정사각형', '마름모에서 네 각을 모두 직각으로 만들면 어떤 사각형이 될까요?', '네 변의 길이가 같고 네 각이 모두 직각이니 <b>정사각형</b>이에요.', quadSVG('마름모')],
        ['평행사변형', '사다리꼴에서 평행하지 않던 나머지 한 쌍의 변도 서로 평행하게 만들면 어떤 사각형이 될까요?', '마주 보는 두 쌍의 변이 모두 평행하면 <b>평행사변형</b>이에요.', quadSVG('사다리꼴')],
        ['마름모', '똑같은 정삼각형 2개를 한 변끼리 겹치지 않게 이어 붙였습니다. 만들어진 사각형의 이름으로 가장 알맞은 것은 무엇일까요?', '네 변의 길이가 모두 정삼각형의 한 변과 같고, 각은 60°와 120°예요. <b>마름모</b>예요.', triSVG('정삼각형')],
        ['직사각형', '똑같은 정사각형 2개를 한 변끼리 겹치지 않게 나란히 이어 붙였습니다. 만들어진 사각형의 이름으로 가장 알맞은 것은 무엇일까요?', '네 각은 모두 직각이지만 가로가 세로의 2배라 네 변이 같지 않아요. <b>직사각형</b>이에요.', quadSVG('정사각형')],
        ['정사각형', '똑같은 직각삼각형 2개를 가장 긴 변끼리 겹치지 않게 이어 붙였습니다. 두 직각삼각형은 직각을 낀 두 변의 길이가 같습니다. 만들어진 사각형의 이름으로 가장 알맞은 것은 무엇일까요?', '네 변의 길이가 모두 같고 네 각이 모두 90°가 돼요. <b>정사각형</b>이에요.', triSVG('직각삼각형')]
      
      ][bag('R1mvjn', 8)];
      return quadQ({ a: T[0], q: T[1], why: T[2] }, T[3]);
    },
    function () {   // 수직과 평행으로
      var T = [
        ['정사각형', '네 변의 길이가 모두 같고, 이웃한 두 변이 모두 서로 수직인 사각형이 있습니다. ' + QQ, '이웃한 두 변이 수직이면 네 각이 모두 직각이에요. 네 변도 같으니 <b>정사각형</b>이에요.'],
        ['직사각형', '이웃한 두 변이 모두 서로 수직이고, 가로와 세로의 길이가 다른 사각형이 있습니다. ' + QQ, '네 각이 모두 직각이지만 네 변이 모두 같지는 않아요. <b>직사각형</b>이에요.'],
        ['마름모', '네 변의 길이가 모두 같고, 서로 수직인 변이 하나도 없는 사각형이 있습니다. ' + QQ, '네 변이 모두 같지만 직각이 없으니 정사각형이 아닌 <b>마름모</b>예요.'],
        ['사다리꼴', '서로 평행한 변이 딱 한 쌍만 있고, 서로 수직인 변은 없는 사각형이 있습니다. ' + QQ, '평행한 변이 한 쌍 있으니 <b>사다리꼴</b>이에요.']
      ][bag('R1dg', 4)];
      return quadQ({ a: T[0], q: T[1], why: T[2] });
    },
    function () {   // 네 각과 네 변을 숫자로
      var k = bag('R1an', 5), n = ri(4, 15), m = ri(4, 15), x = pick([55, 60, 65, 70, 75, 80]); if (m === n) m = n + 3;
      var a = Math.max(n, m), b = Math.min(n, m), y = 180 - x;
      var T = [
        ['마름모', '네 각의 크기가 ' + x + '°, ' + y + '°, ' + x + '°, ' + y + '°이고, 네 변의 길이가 모두 ' + n + 'cm인 사각형이 있습니다. ' + QQ, '네 변의 길이가 모두 같지만 직각이 없어요. <b>마름모</b>예요.'],
        ['평행사변형', '네 각의 크기가 ' + y + '°, ' + x + '°, ' + y + '°, ' + x + '°이고, 네 변의 길이가 차례로 ' + a + 'cm, ' + b + 'cm, ' + a + 'cm, ' + b + 'cm인 사각형이 있습니다. ' + QQ, '마주 보는 변과 각이 같지만, 직각도 없고 네 변이 모두 같지도 않아요. <b>평행사변형</b>이에요.'],
        ['직사각형', '네 각이 모두 90°이고, 네 변의 길이가 차례로 ' + a + 'cm, ' + b + 'cm, ' + a + 'cm, ' + b + 'cm인 사각형이 있습니다. ' + QQ, '네 각이 모두 직각이지만 네 변이 모두 같지 않아요. <b>직사각형</b>이에요.'],
        ['정사각형', '네 각이 모두 90°이고, 네 변의 길이가 모두 ' + n + 'cm인 사각형이 있습니다. ' + QQ, '네 변이 모두 같고 네 각이 모두 직각이에요. <b>정사각형</b>이에요.'],
        ['사다리꼴', '마주 보는 한 쌍의 변만 평행하고, 네 변의 길이가 차례로 ' + b + 'cm, ' + ri(4, 12) + 'cm, ' + (a + ri(2, 6)) + 'cm, ' + ri(4, 12) + 'cm인 사각형이 있습니다. ' + QQ, '평행한 변이 한 쌍 있으니 <b>사다리꼴</b>이에요.']
      ][k];
      return quadQ({ a: T[0], q: T[1], why: T[2] });
    },
    function () {   // 수수께끼: 단서 순서도 섞는다
      var R = {
        '정사각형': ['나는 네 변의 길이가 모두 같아요.', '나는 네 각이 모두 직각이에요.', '나는 마주 보는 두 쌍의 변이 평행해요.'],
        '마름모': ['나는 네 변의 길이가 모두 같아요.', '나는 직각이 하나도 없어요.', '나는 마주 보는 두 쌍의 변이 평행해요.'],
        '직사각형': ['나는 네 각이 모두 직각이에요.', '나는 네 변의 길이가 모두 같지는 않아요.', '나는 마주 보는 두 변의 길이가 같아요.'],
        '평행사변형': ['나는 마주 보는 두 쌍의 변이 평행해요.', '나는 직각이 없어요.', '나는 이웃한 두 변의 길이가 달라요.'],
        '사다리꼴': ['나는 평행한 변이 딱 한 쌍 있어요.', '나머지 한 쌍의 변은 평행하지 않아요.', '나는 꼭짓점이 4개예요.']
      };
      var a = QUAD_ORDER[bag('R1rd', 5)], cl = shuffle(R[a].slice());
      return quadQ({ a: a, q: '수수께끼예요. ' + cl.join(' ') + ' 나는 어떤 사각형일까요?', why: cl.join(' ') + '<br>모두 맞는 사각형은 <b>' + a + '</b>' + (jo(a, '이에요', '예요').slice(a.length)) + '.' });
    }
  ];
  function quadName() { var p = R1_MAKERS[bag('R1', R1_MAKERS.length)](); p.bagged = true; return p; }

  /* 도형 길이·각도 */
  function measure(type, story, ans, unit, fig, steps, wrongs) {
    var p = { type: type, kind: 'int', html: '', story: story, answer: ans, unit: unit, long: true, fig: fig, wrongs: wrongs };
    p.text = story; p.explain = { steps: steps.map(function (s, i) { return i === steps.length - 1 ? EQ(s) : s; }), fig: fig };   // 계산 줄은 끊지 않는다
    return done(p);
  }
  function triMeasure() {
    var k = ri(0, 9);
    // 2026-12-15 9차: 문제 종류를 더했다 (둘레로 변 구하기, 두 각으로 나머지 각)
    if (k === 6) { var e6 = ri(4, 15), b6 = ri(3, 2 * e6 - 1), P6 = 2 * e6 + b6; if (b6 === e6) { b6 = e6 + 1; P6 = 2 * e6 + b6; }
      return measure('T2', '이등변삼각형의 세 변의 길이의 합이 ' + P6 + 'cm입니다. 길이가 다른 한 변이 ' + b6 + 'cm일 때, 길이가 같은 두 변 중 한 변은 몇 cm일까요?', e6, 'cm', triSVG('이등변삼각형', { sides: ['?', '', b6 + 'cm'] }),
        ['이등변삼각형은 두 변의 길이가 같아요.', '같은 두 변의 합: ' + P6 + ' − ' + b6 + ' = ' + (P6 - b6) + 'cm', (P6 - b6) + ' ÷ 2 = <b>' + e6 + 'cm</b>'], [P6 - b6, e6 + b6, b6, e6 + 2]); }
    if (k === 7) { var e7 = ri(4, 15), b7 = ri(3, 2 * e7 - 1), P7; if (b7 === e7) b7 = e7 + 1; P7 = 2 * e7 + b7;
      return measure('T2', '이등변삼각형의 세 변의 길이의 합이 ' + P7 + 'cm입니다. 길이가 같은 두 변 중 한 변이 ' + e7 + 'cm일 때, 나머지 한 변은 몇 cm일까요?', b7, 'cm', triSVG('이등변삼각형', { sides: [e7 + 'cm', '', '?'] }),
        ['이등변삼각형은 두 변의 길이가 같아요. 표시가 같은 다른 한 변도 ' + e7 + 'cm예요.', P7 + ' − ' + e7 + ' − ' + e7 + ' = <b>' + b7 + 'cm</b>'], [P7 - e7, e7, b7 + e7, b7 + 2]); }
    if (k === 8) { var s8 = ri(4, 25), P8 = 3 * s8;
      return measure('T2', '한 변의 길이가 ' + s8 + 'cm인 정삼각형의 세 변의 길이의 합은 몇 cm일까요?', P8, 'cm', triSVG('정삼각형', { sides: [s8 + 'cm', '', ''] }),
        ['정삼각형은 세 변의 길이가 모두 같아요.', s8 + ' × 3 = <b>' + P8 + 'cm</b>'], [s8 * 2, s8 * 4, P8 + 3, s8 + 3]); }
    if (k === 9) { var cl = pick(['예각삼각형', '직각삼각형', '둔각삼각형']), A9 = triAngles(cl), h9 = ri(0, 2), sh = A9.filter(function (x, i) { return i !== h9; });
      return measure('T2', '삼각형의 두 각의 크기가 ' + sh[0] + '°, ' + sh[1] + '°입니다. 나머지 한 각의 크기는 몇 도일까요?', A9[h9], '°', triSVG(cl, { marks: false, angles: A9.map(function (x, i) { return i === h9 ? '?' : x + '°'; }) }),
        ['삼각형의 세 각의 크기의 합은 180°예요.', '180° − ' + sh[0] + '° − ' + sh[1] + '° = <b>' + A9[h9] + '°</b>'], [sh[0] + sh[1], 360 - sh[0] - sh[1], A9[h9] + 10, Math.abs(A9[h9] - 10) || 5]); }
    if (k === 5) { var sd = ri(4, 15), rest = ri(1, 9), L = 3 * sd + rest;   // 2026-12-15 철사로 정삼각형 (심화 문제지 유형)
      return measure('T2', '길이가 ' + L + 'cm인 철사를 겹치지 않게 사용하여 정삼각형을 1개 만들었더니 ' + rest + 'cm가 남았습니다. 정삼각형의 한 변은 몇 cm일까요?', sd, 'cm', triSVG('정삼각형', { sides: ['?', '?', '?'] }),
        ['정삼각형을 만드는 데 쓴 철사: ' + L + ' − ' + rest + ' = ' + (L - rest) + 'cm', '정삼각형은 세 변의 길이가 같아요.', (L - rest) + ' ÷ 3 = <b>' + sd + 'cm</b>'], [Math.round(L / 3) === sd ? sd + 2 : Math.round(L / 3), sd + rest, L - rest, sd + 1]); }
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
  // 2026-12-15 10차: 사각형 길이·각도 문제 틀을 11가지 → 24가지로. 주머니로 고르게 낸다
  var R2_NEW = [
    function () { var a = ri(3, 9), b = ri(a + 2, 18), c = ri(4, 12), d = ri(4, 12), P = a + b + c + d;   // 사다리꼴 둘레
      return measure('R2', '사다리꼴의 네 변의 길이가 ' + a + 'cm, ' + c + 'cm, ' + b + 'cm, ' + d + 'cm입니다. 네 변의 길이의 합은 몇 cm일까요?', P, 'cm', quadSVG('사다리꼴', { sides: [a + 'cm', c + 'cm', b + 'cm', d + 'cm'] }),
        ['사다리꼴은 네 변의 길이를 모두 더해요.', a + ' + ' + c + ' + ' + b + ' + ' + d + ' = <b>' + P + 'cm</b>'], [P - a, P + c, a + b, 2 * (a + b)]); },
    function () { var a = ri(3, 9), b = ri(a + 2, 18), c = ri(4, 12), d = ri(4, 12), P = a + b + c + d;   // 사다리꼴 모르는 변
      return measure('R2', '사다리꼴의 네 변의 길이의 합이 ' + P + 'cm입니다. 세 변의 길이가 ' + a + 'cm, ' + b + 'cm, ' + c + 'cm일 때, 나머지 한 변은 몇 cm일까요?', d, 'cm', quadSVG('사다리꼴', { sides: [a + 'cm', c + 'cm', b + 'cm', '?'] }),
        ['네 변의 합에서 아는 세 변을 빼요.', P + ' − ' + a + ' − ' + b + ' − ' + c + ' = <b>' + d + 'cm</b>'], [P - a - b, d + 2, P - d, Math.abs(d - 2) || 3]); },
    function () { var x = ri(9, 17) * 5, y = 180 - x;   // 사다리꼴 평행선 사이의 두 각
      return measure('R2', '사다리꼴에서 평행하지 않은 한 변의 양 끝에 있는 두 각 중 한 각이 ' + x + '°입니다. 다른 한 각은 몇 도일까요?', y, '°', quadSVG('사다리꼴', { angles: x < 90 ? ['?', '', '', x + '°'] : [x + '°', '', '', '?'] }),
        ['평행한 두 변 사이에 있는 이 두 각을 더하면 180°예요.', '180° − ' + x + '° = <b>' + y + '°</b>'], [x, 360 - x, 90, y + 10]); },
    function () { var a, b, c, d, t = 0;   // 사각형 네 각의 합
      do { a = ri(14, 27) * 5; b = ri(10, 25) * 5; c = ri(12, 26) * 5; d = 360 - a - b - c; } while (++t < 100 && (d < 40 || d > 170));
      return measure('R2', '사각형의 세 각의 크기가 ' + a + '°, ' + b + '°, ' + c + '°입니다. 나머지 한 각의 크기는 몇 도일까요?', d, '°', undefined,
        ['사각형의 네 각의 크기의 합은 360°예요.', '360° − ' + a + '° − ' + b + '° − ' + c + '° = <b>' + d + '°</b>'], [180 - Math.min(a, 179), d + 10, Math.abs(d - 10), 360 - a - b]); },
    function () { var s = ri(3, 12), n = ri(2, 4), P = 2 * (n * s + s);   // 정사각형 이어 붙이기
      return measure('R2', '한 변이 ' + s + 'cm인 정사각형 ' + n + '개를 겹치지 않게 한 줄로 이어 붙여 직사각형을 만들었습니다. 이 직사각형의 네 변의 길이의 합은 몇 cm일까요?', P, 'cm', quadSVG('정사각형', { sides: [s + 'cm'] }),
        ['가로: ' + s + ' × ' + n + ' = ' + (n * s) + 'cm, 세로: ' + s + 'cm', '(' + (n * s) + ' + ' + s + ') × 2 = <b>' + P + 'cm</b>'], [4 * s * n, n * s + s, P + 2 * s, 4 * s]); },
    function () { var h = ri(3, 12), k = ri(2, 3), w = k * h, P = 2 * (w + h);   // 가로가 세로의 몇 배
      return measure('R2', '직사각형의 세로가 ' + h + 'cm이고, 가로는 세로의 ' + k + '배입니다. 이 직사각형의 네 변의 길이의 합은 몇 cm일까요?', P, 'cm', quadSVG('직사각형', { sides: ['?', h + 'cm'] }),
        ['가로: ' + h + ' × ' + k + ' = ' + w + 'cm', '(' + w + ' + ' + h + ') × 2 = <b>' + P + 'cm</b>'], [w + h, 2 * w + h, 4 * h, P + h]); },
    function () { var w = ri(5, 15), h = ri(2, w - 1), r = ri(2, 9), L = 2 * (w + h) + r;   // 철사로 직사각형, 처음 길이
      return measure('R2', '철사를 겹치지 않게 사용하여 가로 ' + w + 'cm, 세로 ' + h + 'cm인 직사각형을 1개 만들었더니 ' + r + 'cm가 남았습니다. 처음 철사의 길이는 몇 cm일까요?', L, 'cm', quadSVG('직사각형', { sides: [w + 'cm', h + 'cm'] }),
        ['직사각형에 쓴 철사: (' + w + ' + ' + h + ') × 2 = ' + (L - r) + 'cm', (L - r) + ' + ' + r + ' = <b>' + L + 'cm</b>'], [L - 2 * r, w + h + r, L - r, L + h]); },
    function () { var m = 3 * ri(2, 6), P = 4 * m, t = P / 3;   // 둘레가 같은 마름모와 정삼각형
      return measure('R2', '한 변이 ' + m + 'cm인 마름모와 네 변의 길이의 합이 같은 정삼각형을 만들려고 합니다. 정삼각형의 한 변은 몇 cm일까요?', t, 'cm', quadSVG('마름모', { sides: [m + 'cm'] }),
        ['마름모의 네 변의 합: ' + m + ' × 4 = ' + P + 'cm', '정삼각형은 세 변이 같아요. ' + P + ' ÷ 3 = <b>' + t + 'cm</b>'], [m, P, m + 3, P / 4 + 1]); },
    function () { var b = ri(3, 12), d = ri(2, 8), a = b + d, P = 2 * (a + b);   // 평행사변형, 긴 변이 몇 cm 더 길다
      return measure('R2', '평행사변형의 네 변의 길이의 합이 ' + P + 'cm이고, 긴 변이 짧은 변보다 ' + d + 'cm 더 깁니다. 긴 변은 몇 cm일까요?', a, 'cm', quadSVG('평행사변형', { sides: ['?', ''] }),
        ['긴 변 + 짧은 변 = ' + P + ' ÷ 2 = ' + (a + b) + 'cm', '짧은 변: (' + (a + b) + ' − ' + d + ') ÷ 2 = ' + b + 'cm', b + ' + ' + d + ' = <b>' + a + 'cm</b>'], [b, (a + b), a + d, P / 4]); },
    function () { var w = ri(6, 18), h = ri(2, w - 2); if ((w + h) % 2) h++; if (h >= w) h = w - 2; var s = (w + h) / 2;   // 둘레가 같은 정사각형
      return measure('R2', '가로 ' + w + 'cm, 세로 ' + h + 'cm인 직사각형과 네 변의 길이의 합이 같은 정사각형이 있습니다. 정사각형의 한 변은 몇 cm일까요?', s, 'cm', quadSVG('직사각형', { sides: [w + 'cm', h + 'cm'] }),
        ['직사각형의 네 변의 합: (' + w + ' + ' + h + ') × 2 = ' + (2 * (w + h)) + 'cm', (2 * (w + h)) + ' ÷ 4 = <b>' + s + 'cm</b>'], [w + h, 2 * (w + h), s + 2, w - h]); },
    function () { var a = ri(8, 18), b = ri(3, a - 2), P = 2 * a;   // 가장 큰 정사각형 잘라 내고 남은 직사각형
      return measure('R2', '가로 ' + a + 'cm, 세로 ' + b + 'cm인 직사각형 모양 종이에서 가장 큰 정사각형을 1개 잘라 냈습니다. 남은 직사각형의 네 변의 길이의 합은 몇 cm일까요?', P, 'cm', quadSVG('직사각형', { sides: [a + 'cm', b + 'cm'] }),
        ['가장 큰 정사각형의 한 변은 ' + b + 'cm예요.', '남은 직사각형: 가로 ' + a + ' − ' + b + ' = ' + (a - b) + 'cm, 세로 ' + b + 'cm', '(' + (a - b) + ' + ' + b + ') × 2 = <b>' + P + 'cm</b>'], [2 * (a + b), 4 * b, 2 * (a - b), P + b]); },
    function () { var w = ri(6, 18), h = ri(2, w - 1);   // 평행선 사이의 거리
      return measure('R2', '가로 ' + w + 'cm, 세로 ' + h + 'cm인 직사각형이 있습니다. 가로인 두 변은 서로 평행합니다. 이 평행선 사이의 거리는 몇 cm일까요?', h, 'cm', quadSVG('직사각형', { sides: [w + 'cm', h + 'cm'] }),
        ['평행선 사이의 거리는 평행선에 수직인 선분의 길이예요.', '가로에 수직인 변은 세로예요. <b>' + h + 'cm</b>'], [w, w + h, 2 * h, w - h]); },
    function () { var x = pick([55, 60, 65, 70, 75, 80, 100, 110, 115, 120, 125]), r = 360 - x;   // 나머지 세 각의 합
      return measure('R2', '평행사변형에서 한 각이 ' + x + '°입니다. 나머지 세 각의 크기의 합은 몇 도일까요?', r, '°', quadSVG('평행사변형', { angles: [x > 90 ? '' : x + '°', x > 90 ? x + '°' : ''].reverse() }),
        ['사각형의 네 각의 크기의 합은 360°예요.', '360° − ' + x + '° = <b>' + r + '°</b>'], [180 - x, 180 + x, 3 * x, r - 10]); }
  ];
  var R2_COUNT = 11 + R2_NEW.length;
  function quadMeasure() { var k = bag('R2', R2_COUNT), p = k < 11 ? quadMeasureOld(k) : R2_NEW[k - 11](); p.bagged = true; return p; }
  function quadMeasureOld(k) {
    // 2026-12-15 9차: 둘레로 변 구하기, 마주 보는 각, 마름모의 이웃한 각
    if (k === 6) { var w6 = ri(6, 20), h6 = ri(2, w6 - 1), P6 = 2 * (w6 + h6);
      return measure('R2', '직사각형의 네 변의 길이의 합이 ' + P6 + 'cm이고, 가로가 ' + w6 + 'cm입니다. 세로는 몇 cm일까요?', h6, 'cm', quadSVG('직사각형', { sides: [w6 + 'cm', '?'] }),
        ['직사각형은 마주 보는 변의 길이가 같아요.', '가로 + 세로 = ' + P6 + ' ÷ 2 = ' + (P6 / 2) + 'cm', (P6 / 2) + ' − ' + w6 + ' = <b>' + h6 + 'cm</b>'], [P6 - w6, P6 / 2, P6 - 2 * w6, h6 + 2]); }
    if (k === 7) { var s7 = ri(3, 20), P7 = 4 * s7, sh7 = pick(['정사각형', '마름모']);
      return measure('R2', sh7 + '의 네 변의 길이의 합이 ' + P7 + 'cm입니다. 한 변의 길이는 몇 cm일까요?', s7, 'cm', quadSVG(sh7, { sides: ['?'] }),
        [jo(sh7, '은', '는') + ' 네 변의 길이가 모두 같아요.', P7 + ' ÷ 4 = <b>' + s7 + 'cm</b>'], [P7 / 2, s7 + 4, P7 - 4, s7 * 2]); }
    if (k === 8) { var a8 = ri(5, 18), b8 = ri(3, a8 - 1), P8 = 2 * (a8 + b8);
      return measure('R2', '평행사변형의 네 변의 길이의 합이 ' + P8 + 'cm입니다. 한 변이 ' + a8 + 'cm일 때, 이웃한 변은 몇 cm일까요?', b8, 'cm', quadSVG('평행사변형', { sides: [a8 + 'cm', '?'] }),
        ['평행사변형은 마주 보는 두 변의 길이가 같아요.', '이웃한 두 변의 합: ' + P8 + ' ÷ 2 = ' + (P8 / 2) + 'cm', (P8 / 2) + ' − ' + a8 + ' = <b>' + b8 + 'cm</b>'], [P8 - a8, P8 / 2, P8 - 2 * a8, b8 + 2]); }
    if (k === 9) { var x9 = pick([50, 55, 60, 65, 70, 75, 80, 100, 105, 110, 115, 120, 125, 130]), sh9 = pick(['평행사변형', '마름모']);
      return measure('R2', sh9 + '에서 한 각이 ' + x9 + '°입니다. 이 각과 마주 보는 각은 몇 도일까요?', x9, '°', quadSVG(sh9, { angles: [x9 > 90 ? x9 + '°' : '', x9 > 90 ? '' : x9 + '°'] }),
        [sh9 + '에서 마주 보는 두 각의 크기는 같아요.', '마주 보는 각 = <b>' + x9 + '°</b>'], [180 - x9, 360 - x9, x9 + 10, 90]); }
    if (k === 10) { var x10 = ri(10, 16) * 5, n10 = 180 - x10;
      return measure('R2', '마름모에서 한 각이 ' + x10 + '°입니다. 이 각과 이웃한 각은 몇 도일까요?', n10, '°', quadSVG('마름모', { angles: ['?', x10 + '°'] }),
        ['마름모에서 이웃한 두 각의 크기의 합은 180°예요.', '180° − ' + x10 + '° = <b>' + n10 + '°</b>'], [x10, 360 - x10, n10 + 10, n10 - 10]); }
    if (k === 5) { var a0 = 4 * ri(2, 9), wl = 3 * a0, rs = wl / 4;   // 2026-12-15 정삼각형 철사를 펴서 마름모로 (심화 문제지 유형)
      return measure('R2', '한 변이 ' + a0 + 'cm인 정삼각형을 만든 철사를 펴서, 겹치지 않게 모두 사용하여 마름모를 1개 만들었습니다. 마름모의 한 변은 몇 cm일까요?', rs, 'cm', triSVG('정삼각형', { sides: [a0 + 'cm', '', ''] }),
        ['철사의 길이: ' + a0 + ' × 3 = ' + wl + 'cm', '마름모는 네 변의 길이가 모두 같아요.', wl + ' ÷ 4 = <b>' + rs + 'cm</b>'], [a0, wl, a0 - 1, rs + 3, wl / 2]); }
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

  /* ═════════ 2026-12-15 꺾은선그래프 (G1 읽기 · G2 변화·차이) ═════════ */
  var GR_THEMES = [
    { title: '요일별 와플 판매량', xn: '요일', yn: '판매량', xs: ['월', '화', '수', '목', '금'], full: function (x) { return x + '요일'; }, unit: '개', steps: [1, 2, 5], mono: false,
      val: function (x) { return x + '에 팔린 와플은 몇 개일까요?'; }, max: '와플이 가장 많이 팔린 요일은 언제일까요?', min: '와플이 가장 적게 팔린 요일은 언제일까요?',
      diff: function (a, b) { return jo(b, '은', '는') + ' ' + a + '보다 와플이 몇 개 더 팔렸을까요?'; }, up: '바로 앞 요일보다 와플이 가장 많이 더 팔린 요일은 언제일까요?' },
    { title: '시각별 운동장의 기온', xn: '시각', yn: '기온', xs: ['9시', '10시', '11시', '12시', '1시'], full: function (x) { return x; }, unit: '°C', steps: [1, 2], mono: false,
      val: function (x) { return x + '의 운동장 기온은 몇 °C일까요?'; }, max: '운동장의 기온이 가장 높은 때는 몇 시일까요?', min: '운동장의 기온이 가장 낮은 때는 몇 시일까요?',
      diff: function (a, b) { return b + '의 기온은 ' + a + '보다 몇 °C 더 높을까요?'; }, up: '바로 앞 시각보다 기온이 가장 많이 오른 때는 몇 시일까요?' },
    { title: '날짜별 콩나물의 키', xn: '날짜', yn: '키', xs: ['1일', '3일', '5일', '7일', '9일'], full: function (x) { return x; }, unit: 'cm', steps: [1, 2], mono: true,
      val: function (x) { return x + '에 잰 콩나물의 키는 몇 cm일까요?'; },
      diff: function (a, b) { return b + '에는 ' + a + '보다 콩나물이 몇 cm 더 자랐을까요?'; }, up: '바로 앞에 잰 날보다 콩나물이 가장 많이 자란 날은 언제일까요?',
      grow: function (a, b) { return a + '부터 ' + b + '까지 콩나물은 몇 cm 자랐을까요?'; } },
    { title: '연도별 도서관 방문자 수', xn: '연도', yn: '방문자 수', xs: ['2021', '2022', '2023', '2024', '2025'], full: function (x) { return x + '년'; }, unit: '명', steps: [5, 10], mono: false,
      val: function (x) { return x + '의 도서관 방문자는 몇 명일까요?'; }, max: '도서관 방문자가 가장 많았던 해는 언제일까요?', min: '도서관 방문자가 가장 적었던 해는 언제일까요?',
      diff: function (a, b) { return b + '에는 ' + a + '보다 방문자가 몇 명 더 많았을까요?'; }, up: '바로 앞 해보다 방문자가 가장 많이 늘어난 해는 언제일까요?' },
    { title: '월별 예준이의 키', xn: '월', yn: '키', xs: ['3월', '6월', '9월', '12월'], full: function (x) { return x; }, unit: 'cm', steps: [1], mono: true, base: 130,
      val: function (x) { return x + '에 잰 예준이의 키는 몇 cm일까요?'; },
      diff: function (a, b) { return b + '에는 ' + a + '보다 키가 몇 cm 더 컸을까요?'; }, up: '바로 앞에 잰 때보다 키가 가장 많이 자란 달은 언제일까요?',
      grow: function (a, b) { return a + '부터 ' + b + '까지 예준이의 키는 몇 cm 자랐을까요?'; } }
  ];
  function grGraph(T, vals, step, o) {   // 꺾은선그래프 SVG. o.hl: 값을 적어 줄 점 번호 / o.two: 두 번째 꺾은선
    o = o || {};
    var n = T.xs.length, base = T.base || 0, W = 280, H = o.two ? 214 : 200, L = 38, R = 10, TOP = o.two ? 44 : 30, BOT = 26, pw = W - L - R, ph = H - TOP - BOT, rows = 10, rh = ph / rows, s = '';
    function X(i) { return L + (i + 0.5) * pw / n; }
    function Y(v) { return TOP + ph - (v - base) / step * rh; }
    s += '<rect x="' + L + '" y="' + TOP + '" width="' + pw + '" height="' + ph + '" fill="#fff"/>';
    for (var r = 0; r <= rows; r++) { var y = TOP + r * rh; s += '<line x1="' + L + '" y1="' + y + '" x2="' + (L + pw) + '" y2="' + y + '" stroke="' + (r % 5 === 0 ? '#9a8aa0' : '#ddd3e0') + '" stroke-width="1"/>'; }
    for (var i = 0; i < n; i++) s += '<line x1="' + X(i) + '" y1="' + TOP + '" x2="' + X(i) + '" y2="' + (TOP + ph) + '" stroke="#ddd3e0" stroke-width="1"/>';
    s += '<line x1="' + L + '" y1="' + TOP + '" x2="' + L + '" y2="' + (TOP + ph) + '" stroke="' + INK + '" stroke-width="2"/><line x1="' + L + '" y1="' + (TOP + ph) + '" x2="' + (L + pw) + '" y2="' + (TOP + ph) + '" stroke="' + INK + '" stroke-width="2"/>';
    for (var r2 = 0; r2 <= rows; r2 += 5) s += tx(L - 5, TOP + ph - r2 * rh, String(base + r2 * step), 12, INK, 'end');
    if (base) { var wy = TOP + ph - rh * 0.5; s += '<rect x="' + (L - 6) + '" y="' + (wy - 4) + '" width="12" height="8" fill="#fff"/><path d="M' + (L - 7) + ',' + (wy - 2) + ' l4,-3 l4,6 l4,-3 M' + (L - 7) + ',' + (wy + 3) + ' l4,-3 l4,6 l4,-3" fill="none" stroke="' + INK + '" stroke-width="1.5"/>'; }
    for (var j = 0; j < n; j++) s += tx(X(j), TOP + ph + 13, T.xs[j], 12);
    s += tx(L - 4, TOP - 11, '(' + T.unit + ')', 11, '#6a5a70', 'middle');
    s += tx(L + pw / 2, 11, T.title, 13);
    function line(vs, color) {
      var pts = vs.map(function (v, k) { return X(k) + ',' + Y(v); }).join(' ');
      var h = '<polyline points="' + pts + '" fill="none" stroke="' + color + '" stroke-width="2.6" stroke-linejoin="round"/>';
      vs.forEach(function (v, k) { h += '<circle cx="' + X(k) + '" cy="' + Y(v) + '" r="' + ((o.hl || []).indexOf(k) >= 0 ? 5 : 3.6) + '" fill="' + color + '"/>'; });
      return h;
    }
    s += line(vals, '#e0603a');
    if (o.two) {
      s += line(o.two, '#3a7fd0');
      s += tx(L + pw / 2 - 58, 27, '━ ' + o.names[0], 11, '#e0603a', 'start') + tx(L + pw / 2 + 6, 27, '━ ' + o.names[1], 11, '#3a7fd0', 'start');   // 범례는 그래프 위쪽 (선과 겹치지 않게)
    }
    (o.hl || []).forEach(function (k) {
      var v = vals[k], up = Y(v) - 12 < TOP + 4 ? 14 : -12;
      if (o.two && o.two[k] > v) up = 14;
      s += '<rect x="' + (X(k) - 15) + '" y="' + (Y(v) + up - 8) + '" width="30" height="15" rx="4" fill="#fff6d0" stroke="#e0603a" stroke-width="1"/>' + tx(X(k), Y(v) + up, String(v), 12, '#c0402a');
      if (o.two) { var v2 = o.two[k], up2 = o.two[k] > v ? -12 : 14; if (Y(v2) + up2 > TOP + ph - 4) up2 = -12; s += '<rect x="' + (X(k) - 15) + '" y="' + (Y(v2) + up2 - 8) + '" width="30" height="15" rx="4" fill="#e4f0ff" stroke="#3a7fd0" stroke-width="1"/>' + tx(X(k), Y(v2) + up2, String(v2), 12, '#2a5fa8'); }
    });
    return svg(W, H, s, 'g4-graph');
  }
  function grValues(n, mono, uniq) {   // 0~10칸 사이 칸 수 목록. uniq: 가장 큰 값·가장 많이 는 곳이 하나뿐
    for (var t = 0; t < 400; t++) {
      var k = [];
      if (mono) { var c = ri(1, 3); for (var i = 0; i < n; i++) { k.push(c); c += ri(0, Math.max(1, Math.floor((10 - c) / Math.max(1, n - 1 - i)) + 1)); if (c > 10) c = 10; } }
      else for (var j = 0; j < n; j++) k.push(ri(1, 10));
      var mx = Math.max.apply(null, k), mn = Math.min.apply(null, k);
      if (k.filter(function (v) { return v === mx; }).length !== 1 || k.filter(function (v) { return v === mn; }).length !== 1) continue;
      var inc = []; for (var q = 1; q < n; q++) inc.push(k[q] - k[q - 1]);
      var mi = Math.max.apply(null, inc);
      if (mi <= 0 || inc.filter(function (v) { return v === mi; }).length !== 1) continue;
      if (mono && k[n - 1] - k[0] < 3) continue;
      return k;
    }
    return mono ? [2, 3, 5, 8, 9].slice(0, n) : [3, 6, 4, 9, 2].slice(0, n);
  }
  function grNamesOrder(T) { return T.xs.map(function (x) { return T.full(x); }); }
  function grName(type, T, story, ans, fig, steps, exFig) {   // 답이 요일·시각 같은 이름인 그래프 문제
    var all = grNamesOrder(T), p = { type: type, kind: 'name', html: '', story: story, answer: ans, long: true, fig: fig, figWide: true,
      wrongs: all.filter(function (x) { return x !== ans; }), alts: [T.xs[all.indexOf(ans)]] };
    p.text = story; p.explain = { steps: steps, fig: exFig };
    done(p);
    p.choices = all.filter(function (x) { return p.choices.indexOf(x) >= 0; });
    p.numbered = true;
    return p;
  }
  function grInt(type, story, ans, unit, fig, steps, exFig, wrongs) {
    var p = { type: type, kind: 'int', html: '', story: story, answer: ans, unit: unit, long: true, fig: fig, figWide: true, wrongs: wrongs };
    p.text = story; p.explain = { steps: steps.map(function (s, i) { return i === steps.length - 1 ? EQ(s) : s; }), fig: exFig };
    return done(p);
  }
  function grSetup(mono) {
    var pool = GR_THEMES.filter(function (T) { return mono === undefined || !!T.mono === mono; }), T = pick(pool), step = pick(T.steps), base = T.base || 0;
    var k = grValues(T.xs.length, T.mono), vals = k.map(function (c) { return base + c * step; });
    return { T: T, step: step, k: k, vals: vals, fig: grGraph(T, vals, step) };
  }
  function readStep(S) { return '세로 눈금 5칸이 ' + (5 * S.step) + S.T.unit + '이니 한 칸은 ' + jo(S.step + S.T.unit, '이에요', '예요') + '.'; }
  function jo(w, a, b) { var c = w.charCodeAt(w.length - 1); return w + ((c >= 0xac00 && c <= 0xd7a3 && (c - 0xac00) % 28) ? a : b); }   // 받침에 따라 조사
  function conceptName(type, story, ans, all, fig, steps) {   // 낱말로 답하는 개념 문제 (번호 고르기 / 어려움부터는 직접 쓰기)
    var p = { type: type, kind: 'name', html: '', story: story, answer: ans, long: true, fig: fig, figWide: /g4-graph/.test(fig), wrongs: all.filter(function (x) { return x !== ans; }) };
    p.text = story; p.explain = { steps: steps, fig: fig }; done(p);
    p.choices = all.slice(); p.numbered = true; return p;
  }
  function graphRead() {   // G1
    var S = grSetup(), T = S.T, n = T.xs.length, v = ri(0, 4);
    if (v === 4) {   // 기초: 가로·세로가 나타내는 것, 물결선, 표와 그래프
      var c = ri(0, 3);
      if (c < 2) { var ax = c === 0 ? '가로' : '세로', a0 = c === 0 ? T.xn : T.yn;
        return conceptName('G1', '이 꺾은선그래프에서 ' + ax + '는 무엇을 나타낼까요?', a0, [T.xn, T.yn], S.fig,
          [(c === 0 ? '그래프 아래쪽 가로 눈금에는 ' + jo(T.xs.join(', '), '이', '가') : '그래프 왼쪽 세로 눈금에는 ' + T.unit + ' 단위의 수가') + ' 적혀 있어요.', ax + '는 <b>' + a0 + '</b>' + jo(a0, '을', '를').slice(a0.length) + ' 나타내요.']); }
      if (c === 2) { var Tw = GR_THEMES[4], kw = grValues(4, true), vw = kw.map(function (q) { return 130 + q; }), fw = grGraph(Tw, vw, 1);
        return conceptName('G1', '꺾은선그래프에서 필요 없는 부분을 줄여서 나타낼 때, 세로 눈금 아래쪽에 그리는 선을 무엇이라고 할까요?', '물결선', ['물결선', '꺾은선', '눈금선', '대각선'], fw,
          ['130cm 아래는 값이 없어서 <b>물결선</b>(≈)으로 줄였어요.', '물결선을 쓰면 변화가 더 잘 보여요.']); }
      return conceptName('G1', '시간에 따라 ' + jo(T.yn, '이', '가') + ' 어떻게 변하는지 한눈에 알아보기 쉬운 것은 표와 꺾은선그래프 중 어느 것일까요?', '꺾은선그래프', ['표', '꺾은선그래프'], S.fig,
        ['선이 오르내리는 모양으로 변화를 바로 볼 수 있어요.', '그래서 <b>꺾은선그래프</b>가 알아보기 쉬워요.']);
    }
    if (v === 3) v = ri(0, 2);
    if (v === 0) {
      return grInt('G1', '꺾은선그래프에서 세로 눈금 한 칸은 ' + jo('몇 ' + T.unit, '을', '를') + ' 나타낼까요?', S.step, T.unit, S.fig,
        ['세로 눈금 5칸마다 수가 적혀 있어요.', (T.base ? (T.base + 5 * S.step) + ' − ' + T.base : String(5 * S.step)) + ' ÷ 5 = <b>' + S.step + T.unit + '</b>'], grGraph(T, S.vals, S.step),
        [S.step * 5, S.step * 2, S.step === 1 ? 10 : 1, S.step + 1, S.step * 10]);
    }
    if (v === 1 || T.mono && v === 2) {
      var i = ri(0, n - 1), val = S.vals[i];
      return grInt('G1', T.val(T.full(T.xs[i])), val, T.unit, S.fig,
        [readStep(S), T.full(T.xs[i]) + '의 점은 ' + (T.base ? T.base + '에서 ' : '') + S.k[i] + '칸 위에 있어요.', (T.base ? T.base + ' + ' : '') + S.step + ' × ' + S.k[i] + ' = <b>' + val + T.unit + '</b>'],
        grGraph(T, S.vals, S.step, { hl: [i] }), [val + S.step, val - S.step, T.base ? T.base + S.k[i] : S.k[i], val + 5 * S.step, val - 2 * S.step]);
    }
    var big = Math.random() < 0.6, tgt = big ? Math.max.apply(null, S.vals) : Math.min.apply(null, S.vals), idx = S.vals.indexOf(tgt), ans = T.full(T.xs[idx]);
    return grName('G1', T, big ? T.max : T.min, ans, S.fig,
      [big ? '점이 <b>가장 높은</b> 곳을 찾아요.' : '점이 <b>가장 낮은</b> 곳을 찾아요.', ans + '의 값이 ' + jo(tgt + T.unit, '으로', '로') + ' 가장 ' + (big ? '커요' : '작아요') + '.'], grGraph(T, S.vals, S.step, { hl: [idx] }));
  }
  function graphChange() {   // G2
    var v = ri(0, 4);
    if (v === 4) {   // 두 꺾은선: 교실 안과 밖의 기온
      var T2 = { title: '교실 안과 밖의 기온', xs: ['9시', '10시', '11시', '12시', '1시'], unit: '°C', full: function (x) { return x; } }, step = pick([1, 2]), ins, outs, d, mi, t = 0;
      do { ins = []; outs = []; for (var a = 0; a < 5; a++) { var o2 = ri(1, 7); ins.push(o2 + ri(1, 3)); outs.push(o2); } ins = ins.map(function (c) { return Math.min(10, c); }); d = ins.map(function (c, k) { return c - outs[k]; }); mi = Math.max.apply(null, d); t++; }
      while (t < 200 && (d.filter(function (x) { return x === mi; }).length !== 1 || d.some(function (x) { return x <= 0; })));
      ins = ins.map(function (c) { return c * step; }); outs = outs.map(function (c) { return c * step; });
      var diffs = ins.map(function (c, k) { return c - outs[k]; }), best = Math.max.apply(null, diffs), bi = diffs.indexOf(best);
      var fig = grGraph(T2, ins, step, { two: outs, names: ['교실 안', '교실 밖'] });
      return grInt('G2', '교실 안과 교실 밖의 기온 차가 가장 클 때, 두 기온의 차는 몇 °C일까요?', best, '°C', fig,
        ['두 점 사이가 <b>가장 많이 벌어진</b> 때를 찾아요: ' + T2.xs[bi] + '.', T2.xs[bi] + '에 교실 안은 ' + ins[bi] + '°C, 교실 밖은 ' + outs[bi] + '°C예요.', ins[bi] + ' − ' + outs[bi] + ' = <b>' + best + '°C</b>'],
        grGraph(T2, ins, step, { two: outs, names: ['교실 안', '교실 밖'], hl: [bi] }), [best + step, best - step, ins[bi], diffs[(bi + 1) % 5] === best ? best + 2 * step : diffs[(bi + 1) % 5]]);
    }
    if (v === 3 && Math.random() < 0.5) {   // 기초: 처음으로 줄어든 때
      var Sd = grSetup(false), Td = Sd.T, q0 = -1;
      for (var q = 1; q < Sd.vals.length; q++) if (Sd.vals[q] < Sd.vals[q - 1]) { q0 = q; break; }
      if (q0 > 0) { var af = Td.full(Td.xs[q0]);
        return grName('G2', Td, '바로 앞보다 값이 처음으로 줄어든 ' + jo(Td.xn, '은', '는') + ' 언제일까요?', af, Sd.fig,
          ['왼쪽부터 선을 따라가며 처음으로 <b>내려가는</b> 곳을 찾아요.', Td.full(Td.xs[q0 - 1]) + ' ' + Sd.vals[q0 - 1] + Td.unit + ' → ' + af + ' ' + jo(Sd.vals[q0] + Td.unit, '으로', '로') + ' 줄었어요.'],
          grGraph(Td, Sd.vals, Sd.step, { hl: [q0 - 1, q0] })); }
    }
    var S = grSetup(v === 3 ? true : undefined), T = S.T, n = T.xs.length;
    if (v === 0 || v === 3 && !T.grow) {   // 두 때의 차
      var i, j, tt = 0;
      do { i = ri(0, n - 2); j = ri(i + 1, n - 1); tt++; } while (tt < 50 && S.vals[j] <= S.vals[i]);
      if (S.vals[j] <= S.vals[i]) { var sw = S.vals.slice(); S.vals[i] = Math.min(sw[i], sw[j]); }
      if (S.vals[j] <= S.vals[i]) { j = S.vals.indexOf(Math.max.apply(null, S.vals)); i = S.vals.indexOf(Math.min.apply(null, S.vals)); }
      var lo = Math.min(i, j), hi = Math.max(i, j); if (S.vals[hi] <= S.vals[lo]) { var tmp = i; i = j; j = tmp; } else { i = lo; j = hi; }
      var A1 = T.full(T.xs[i]), B1 = T.full(T.xs[j]), story = S.vals[j] > S.vals[i] ? T.diff(A1, B1) : T.diff(B1, A1), hiV = Math.max(S.vals[i], S.vals[j]), loV = Math.min(S.vals[i], S.vals[j]), ans = hiV - loV;
      return grInt('G2', story, ans, T.unit, S.fig,
        [readStep(S), jo(A1, '은', '는') + ' ' + S.vals[i] + T.unit + ', ' + jo(B1, '은', '는') + ' ' + jo(S.vals[j] + T.unit, '이에요', '예요') + '.', hiV + ' − ' + loV + ' = <b>' + ans + T.unit + '</b>'],
        grGraph(T, S.vals, S.step, { hl: [i, j] }), [ans / S.step, ans + S.step, ans - S.step, hiV, hiV + loV]);
    }
    if (v === 1) {   // 가장 많이 는 때
      var inc = []; for (var q = 1; q < n; q++) inc.push(S.vals[q] - S.vals[q - 1]);
      var m = Math.max.apply(null, inc), at = inc.indexOf(m) + 1, ans2 = T.full(T.xs[at]);
      return grName('G2', T, T.up, ans2, S.fig,
        ['선분이 <b>가장 많이 기울어진</b> 곳이 가장 많이 늘어난 곳이에요.', T.full(T.xs[at - 1]) + ' → ' + ans2 + ': ' + S.vals[at - 1] + ' → ' + S.vals[at] + ' (' + m + T.unit + ' 늘었어요)'],
        grGraph(T, S.vals, S.step, { hl: [at - 1, at] }));
    }
    if (v === 2 && S.step > 1) {   // 다시 그리면 몇 칸
      var a1 = S.vals.indexOf(Math.max.apply(null, S.vals)), b1 = S.vals.indexOf(Math.min.apply(null, S.vals)), dd = S.vals[a1] - S.vals[b1], i1 = Math.min(a1, b1), j1 = Math.max(a1, b1);
      return grInt('G2', '세로 눈금 한 칸을 ' + jo('1' + T.unit, '으로', '로') + ' 하여 그래프를 다시 그린다면, ' + jo(T.full(T.xs[i1]), '과', '와') + ' ' + T.full(T.xs[j1]) + '의 세로 눈금은 몇 칸 차이가 날까요?', dd, '칸', S.fig,
        [readStep(S), jo(T.full(T.xs[a1]), '은', '는') + ' ' + S.vals[a1] + T.unit + ', ' + jo(T.full(T.xs[b1]), '은', '는') + ' ' + jo(S.vals[b1] + T.unit, '이라', '라') + ' ' + dd + T.unit + ' 차이예요.', '한 칸이 1' + T.unit + '이면 ' + dd + ' ÷ 1 = <b>' + dd + '칸</b>'],
        grGraph(T, S.vals, S.step, { hl: [i1, j1] }), [dd / S.step, dd + 1, dd * S.step, dd - 1]);
    }
    // 처음부터 끝까지 (자라는 그래프) 또는 가장 큰 값과 가장 작은 값의 차
    if (T.grow) {
      var g = S.vals[n - 1] - S.vals[0];
      return grInt('G2', T.grow(T.full(T.xs[0]), T.full(T.xs[n - 1])), g, T.unit, S.fig,
        [readStep(S), '처음 ' + S.vals[0] + T.unit + ', 마지막 ' + jo(S.vals[n - 1] + T.unit, '이에요', '예요') + '.', S.vals[n - 1] + ' − ' + S.vals[0] + ' = <b>' + g + T.unit + '</b>'],
        grGraph(T, S.vals, S.step, { hl: [0, n - 1] }), [S.vals[n - 1], g + S.step, g - S.step, g / S.step]);
    }
    var mxv = Math.max.apply(null, S.vals), mnv = Math.min.apply(null, S.vals), ia = S.vals.indexOf(mxv), ib = S.vals.indexOf(mnv);
    return grInt('G2', '가장 큰 값과 가장 작은 값의 차는 몇 ' + T.unit + '일까요?', mxv - mnv, T.unit, S.fig,
      [readStep(S), '가장 큰 값은 ' + T.full(T.xs[ia]) + '의 ' + mxv + T.unit + ', 가장 작은 값은 ' + T.full(T.xs[ib]) + '의 ' + jo(mnv + T.unit, '이에요', '예요') + '.', mxv + ' − ' + mnv + ' = <b>' + (mxv - mnv) + T.unit + '</b>'],
      grGraph(T, S.vals, S.step, { hl: [ia, ib] }), [mxv, mxv + mnv, (mxv - mnv) / S.step, mxv - mnv + S.step]);
  }

  /* ═════════ 2026-12-15 다각형 (V1 이름 · V2 대각선·각의 합 · V3 정다각형 둘레) ═════════ */
  var NG = { 3: '삼각형', 4: '사각형', 5: '오각형', 6: '육각형', 7: '칠각형', 8: '팔각형', 9: '구각형', 10: '십각형', 11: '십일각형', 12: '십이각형' };
  function polyPts(n, regular, cx, cy, r) {
    cx = cx || 90; cy = cy || 72; r = r || 66;
    var rot = -Math.PI / 2 + (n % 2 ? 0 : Math.PI / n), pts = [];
    for (var i = 0; i < n; i++) {
      var a = rot + 2 * Math.PI * i / n + (regular ? 0 : (Math.random() - 0.5) * 0.5 * Math.PI / n), rr = regular ? r : r * (0.78 + Math.random() * 0.22);
      pts.push([Math.round(cx + rr * Math.cos(a)), Math.round(cy + rr * Math.sin(a))]);
    }
    return pts;
  }
  function polySVG(pts, o) {
    o = o || {}; var s = poly(pts), n = pts.length;
    if (o.ticks) for (var i = 0; i < n; i++) s += ticks(pts[i], pts[(i + 1) % n], 1);
    if (o.diag) { for (var a = 0; a < n; a++) for (var b = a + 2; b < n; b++) { if (a === 0 && b === n - 1) continue; if (o.from !== undefined && a !== o.from && b !== o.from) continue; s += '<line x1="' + pts[a][0] + '" y1="' + pts[a][1] + '" x2="' + pts[b][0] + '" y2="' + pts[b][1] + '" stroke="' + (o.from !== undefined ? '#e0403a' : '#3a7fd0') + '" stroke-width="2" stroke-dasharray="' + (o.from !== undefined ? '0' : '5 3') + '"/>'; } }
    if (o.side) { var bi = 0; for (var e = 1; e < n; e++) if (pts[e][0] + pts[(e + 1) % n][0] > pts[bi][0] + pts[(bi + 1) % n][0]) bi = e; s += sideLabel(pts[bi], pts[(bi + 1) % n], o.side, 18); }   // 오른쪽 변에 (위아래로 잘리지 않게)
    if (o.dots) pts.forEach(function (p) { s += '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="3.5" fill="' + INK + '"/>'; });
    return svg(180, 144, s);
  }
  function polyName() {   // V1
    var v = ri(0, 5);   // 14차: 「한 각의 크기 → 이름」(v6)은 어려워서 뺐어요
    // 2026-12-15 9차: 변·꼭짓점 수나 한 각의 크기를 글로 주는 문제도 (그림 없이 생각하기)
    if (v >= 4) {
      var n4 = ri(5, 12), reg4 = v === 5 && Math.random() < 0.5, a4 = (reg4 ? '정' : '') + NG[n4], q4, why4;
      if (v === 6) { var ok6 = [5, 6, 8, 9, 10, 12]; n4 = pick(ok6); a4 = '정' + NG[n4]; var one6 = (n4 - 2) * 180 / n4;
        q4 = '한 각의 크기가 ' + one6 + '°인 정다각형이 있습니다. 이 정다각형의 이름은 무엇일까요?';
        why4 = '정' + NG[n4] + '의 모든 각의 합은 180° × ' + (n4 - 2) + ' = ' + ((n4 - 2) * 180) + '°이고, 각이 ' + n4 + '개라서 한 각은 ' + one6 + '°예요. <b>' + a4 + '</b>이에요.'; }
      else { var w4 = pick(['변이', '꼭짓점이']);
        q4 = w4 + ' ' + n4 + '개' + (reg4 ? '이고 변의 길이와 각의 크기가 모두 같은' : '인') + ' 다각형의 이름은 무엇일까요?';
        why4 = w4.replace('이', '') + '의 수가 ' + n4 + '개인 다각형은 ' + NG[n4] + '이에요.' + (reg4 ? ' 변의 길이와 각의 크기가 모두 같으니 <b>' + a4 + '</b>이에요.' : ' <b>' + a4 + '</b>이에요.'); }
      var nr4 = [n4 - 1, n4 + 1, n4 - 2, n4 + 2].filter(function (k) { return k >= 3 && k <= 12; }), wr4 = nr4.map(function (k) { return (reg4 ? '정' : '') + NG[k]; });
      if (reg4) wr4.unshift(NG[n4]);
      var pts4 = polyPts(n4, reg4), p4 = { type: 'V1', kind: 'name', html: '', story: q4, answer: a4, long: true, fig: v === 4 ? polySVG(pts4, { dots: true }) : '', wrongs: wr4, alts: [(reg4 ? '정' : '') + n4 + '각형'] };
      p4.text = q4; p4.explain = { steps: [why4], fig: polySVG(pts4, { ticks: reg4, dots: true }) }; done(p4);
      p4.choices = p4.choices.slice().sort(function (x, y) { function k(s) { for (var q in NG) if (s.replace('정', '') === NG[q]) return +q + (s[0] === '정' ? 0.5 : 0); return 99; } return k(x) - k(y); });
      p4.numbered = true;
      return p4;
    }
    if (v === 3) {
      var D = pick([
        { a: '다각형', q: '선분으로만 둘러싸인 도형을 무엇이라고 할까요?', why: '선분으로만 둘러싸인 도형을 <b>다각형</b>이라고 해요.', o: {} },
        { a: '정다각형', q: '변의 길이가 모두 같고, 각의 크기가 모두 같은 다각형을 무엇이라고 할까요?', why: '변의 길이와 각의 크기가 모두 같은 다각형을 <b>정다각형</b>이라고 해요.', o: { ticks: true }, reg: true },
        { a: '대각선', q: '다각형에서 서로 이웃하지 않는 두 꼭짓점을 이은 선분을 무엇이라고 할까요?', why: '이웃하지 않는 두 꼭짓점을 이은 선분을 <b>대각선</b>이라고 해요.', o: { diag: true, from: 0 } }
      ]), nn = ri(5, 7), pt = polyPts(nn, !!D.reg), all = ['다각형', '정다각형', '대각선', '꼭짓점'];
      var p0 = { type: 'V1', kind: 'name', html: '', story: D.q, answer: D.a, long: true, fig: polySVG(pt, D.o), wrongs: all.filter(function (x) { return x !== D.a; }) };
      p0.text = D.q; p0.explain = { steps: [D.why], fig: p0.fig }; done(p0);
      p0.choices = all.slice(); p0.numbered = true; return p0;
    }
    var n = ri(5, 10), reg = v === 2, pts = polyPts(n, reg), ans = (reg ? '정' : '') + NG[n];
    var story = reg ? '변의 길이가 모두 같고 각의 크기가 모두 같은 다각형입니다. 이 도형의 이름은 무엇일까요?' : '선분으로만 둘러싸인 도형입니다. 이 다각형의 이름은 무엇일까요?';
    var near = [n - 1, n + 1, n - 2, n + 2].filter(function (k) { return k >= 3 && k <= 12; }), wr = near.map(function (k) { return (reg ? '정' : '') + NG[k]; });
    if (reg) wr.unshift(NG[n]);
    var p = { type: 'V1', kind: 'name', html: '', story: story, answer: ans, long: true, fig: polySVG(pts, { ticks: reg, dots: true }), wrongs: wr, alts: [(reg ? '정' : '') + n + '각형'] };
    p.text = story;
    p.explain = { steps: ['변(꼭짓점)을 세어 보면 <b>' + n + '개</b>예요. 변이 ' + n + '개인 다각형은 ' + NG[n] + '이에요.'].concat(reg ? ['변의 길이와 각의 크기가 모두 같으니 <b>' + ans + '</b>이에요.'] : []), fig: polySVG(pts, { ticks: reg, dots: true }) };
    done(p);
    p.choices = p.choices.slice().sort(function (x, y) { function k(s) { for (var q in NG) if (s.replace('정', '') === NG[q]) return +q + (s[0] === '정' ? 0.5 : 0); return 99; } return k(x) - k(y); });
    p.numbered = true;
    return p;
  }
  function hexTileSVG(piece) {   // 정육각형을 조각으로 채운 그림
    var P = polyPts(6, true, 90, 72, 62), c = [90, 72], s = '';
    if (piece === 'tri') for (var i = 0; i < 6; i++) s += poly([c, P[i], P[(i + 1) % 6]]).replace(FILL, i % 2 ? '#ffe08a' : '#ffd0e0');
    else if (piece === 'rho') for (var j = 0; j < 3; j++) s += poly([c, P[2 * j], P[2 * j + 1], P[(2 * j + 2) % 6]]).replace(FILL, ['#ffe08a', '#bfe3ff', '#ffd0e0'][j]);
    else { s += poly([P[0], P[1], P[2], P[3]]).replace(FILL, '#ffe08a') + poly([P[3], P[4], P[5], P[0]]).replace(FILL, '#bfe3ff'); }
    return svg(180, 144, s);
  }
  /* 2026-12-15 14차: 정다각형 찾기 (교과서처럼 여러 도형 중에서 고르기) */
  var REGN = { 3: '정삼각형', 4: '정사각형', 5: '정오각형', 6: '정육각형', 8: '정팔각형' };
  var REGA = { 3: 60, 4: 90, 5: 108, 6: 120, 8: 135, 9: 140, 10: 144, 12: 150 };   // 정다각형 한 각
  var SYM = ['가', '나', '다', '라', '마'];
  function lineShape(kind, cx, cy, r) {   // 칸 하나에 들어갈 도형: { pts, marks, reg, name, why: '변' | '각' | '둘' }
    var P, m = '', i, reg = false, name, why = '둘';
    function allTicks(n) { var s = ''; for (var k = 0; k < P.length; k++) s += ticks(P[k], P[(k + 1) % P.length], n || 1); return s; }
    if (/^r\d/.test(kind)) { var n = +kind.slice(1); P = polyPts(n, true, cx, cy, r); m = allTicks(1); reg = true; name = REGN[n];
      if (n === 4) for (i = 0; i < 4; i++) m += rightMark(P[i], P[(i + 1) % 4], P[(i + 3) % 4]); }
    else if (kind === 'rect') { var w = r * 0.95, h = r * 0.55; P = [[cx - w, cy - h], [cx + w, cy - h], [cx + w, cy + h], [cx - w, cy + h]]; name = '직사각형'; why = '변';
      m = ticks(P[0], P[1], 1) + ticks(P[2], P[3], 1) + ticks(P[1], P[2], 2) + ticks(P[3], P[0], 2); for (i = 0; i < 4; i++) m += rightMark(P[i], P[(i + 1) % 4], P[(i + 3) % 4]); }
    else if (kind === 'rho') { var a = r * 0.6; P = [[cx, cy - r], [cx + a, cy], [cx, cy + r], [cx - a, cy]]; name = '마름모'; why = '각'; m = allTicks(1); }
    else if (kind === 'para') { var w2 = r * 0.7, h2 = r * 0.55, o = r * 0.35; P = [[cx - w2 + o, cy - h2], [cx + w2 + o, cy - h2], [cx + w2 - o, cy + h2], [cx - w2 - o, cy + h2]]; name = '평행사변형';
      m = ticks(P[0], P[1], 1) + ticks(P[2], P[3], 1) + ticks(P[1], P[2], 2) + ticks(P[3], P[0], 2); }
    else if (kind === 'iso') { P = [[cx, cy - r], [cx + r * 0.5, cy + r * 0.8], [cx - r * 0.5, cy + r * 0.8]]; name = '이등변삼각형'; m = ticks(P[0], P[1], 1) + ticks(P[2], P[0], 1); }
    else { var k2 = +kind.slice(3); P = polyPts(k2, false, cx, cy, r); name = NG[k2]; }   // irr5, irr6, irr7: 모양이 고르지 않은 다각형
    P = P.map(function (p) { return [Math.round(p[0]), Math.round(p[1])]; });
    return { pts: P, marks: m, reg: reg, name: name, why: why };
  }
  function lineupSVG(shapes, hl) {   // 3개 + 2개, 아래에 기호. hl: 색칠할 칸
    var s = '', W = 300, cell = 100;
    shapes.forEach(function (sh, i) {
      var row = i < 3 ? 0 : 1, nInRow = row ? shapes.length - 3 : Math.min(3, shapes.length), col = row ? i - 3 : i;
      var cx = W / 2 + (col - (nInRow - 1) / 2) * cell, cy = 42 + row * 104, L = lineShape(sh, cx, cy, 34);
      s += poly(L.pts, hl && hl.indexOf(i) >= 0 ? '#c8f0c8' : FILL) + L.marks + tx(cx, cy + 52, SYM[i], 19, '#3a5ab8');
    });
    return '<svg class="g4-svg" viewBox="0 -4 ' + W + ' 218" width="' + W + '" height="218" xmlns="http://www.w3.org/2000/svg">' + s + '</svg>';
  }
  function polyFind() {   // V2 의 새 문제: 정다각형 찾기
    var REG = ['r3', 'r4', 'r5', 'r6', 'r8'], NOT = ['rect', 'rho', 'para', 'iso', 'irr5', 'irr6', 'irr7'];
    var v = ri(0, 2), nReg = v === 0 ? 1 : v === 1 ? 2 : ri(1, 3), cnt = pick([4, 5]);
    var shapes = shuffle(shuffle(REG.slice()).slice(0, nReg).concat(shuffle(NOT.slice()).slice(0, cnt - nReg)));
    var regIdx = [], notIdx = []; shapes.forEach(function (k, i) { (/^r\d/.test(k) ? regIdx : notIdx).push(i); });
    var Ls = shapes.map(function (k) { return lineShape(k, 0, 0, 34); });
    var rule = '정다각형은 <b>변의 길이가 모두 같고, 각의 크기도 모두 같은</b> 다각형이에요.';
    var trap = notIdx.filter(function (i) { return shapes[i] === 'rect' || shapes[i] === 'rho'; }).map(function (i) {
      return SYM[i] + '(' + Ls[i].name + ')는 ' + (Ls[i].why === '변' ? '각은 모두 같지만 변의 길이가 달라요.' : '변의 길이는 모두 같지만 각의 크기가 달라요.'); });
    if (v === 2) {   // 정다각형이 아닌 것은 몇 개
      var c2 = notIdx.length;
      var m2 = measure('V2', '정다각형이 <b>아닌</b> 도형은 모두 몇 개일까요?', c2, '개', lineupSVG(shapes),
        [rule].concat(trap.slice(0, 1)).concat(['정다각형은 ' + regIdx.map(function (i) { return SYM[i]; }).join(', ') + '이고, 아닌 것은 ' + notIdx.map(function (i) { return SYM[i]; }).join(', ') + ' → <b>' + c2 + '개</b>']),
        [regIdx.length, cnt, c2 + 1, c2 - 1]);
      m2.figWide = true; m2.explain.fig = lineupSVG(shapes, regIdx); return m2;
    }
    var ans = regIdx.map(function (i) { return SYM[i]; }).join(', '), q = v === 0 ? '정다각형은 어느 것일까요? 기호를 써 보세요.' : '정다각형을 모두 찾아 기호를 써 보세요.';
    var wr = [];
    for (var a = 0; a < cnt; a++) for (var b = a; b < cnt; b++) { var set = v === 0 ? (a === b ? [a] : null) : (a === b ? null : [a, b]); if (set) { var str = set.map(function (i) { return SYM[i]; }).join(', '); if (str !== ans) wr.push(str); } }
    if (v === 1) wr = wr.filter(function (w) { return w.indexOf(SYM[regIdx[0]]) >= 0 || w.indexOf(SYM[regIdx[1]]) >= 0; }).concat(regIdx.map(function (i) { return SYM[i]; }));
    var p = { type: 'V2', kind: 'name', html: '', story: q, answer: ans, long: true, fig: lineupSVG(shapes), figWide: true, wrongs: wr, symbols: true, ph: '기호', how: '칸을 누르고 <b>기호</b>를<br><b>키보드</b>로 써요<br><span>예) ' + (v === 0 ? '가' : '가, 다') + '</span>' };
    p.text = q;
    p.explain = { steps: [rule].concat(trap.slice(0, 1)).concat(['정다각형은 <b>' + ans + '</b>예요.']), fig: lineupSVG(shapes, regIdx) };
    done(p);
    p.choices = p.choices.slice().sort();
    return p;
  }
  function polyWhy() {   // V2 의 새 문제: 정다각형이 아닌 까닭 (변의 길이 / 각의 크기)
    var k = pick(['rect', 'rho']), L = lineShape(k, 90, 64, 58), isSide = L.why === '변', ans = isSide ? '변의 길이' : '각의 크기';
    var q = '이 ' + L.name + (k === 'rect' ? '은' : '는') + ' 정다각형이 아닙니다. 무엇이 모두 같지 않기 때문일까요?';
    var f = svg(180, 128, poly(L.pts) + L.marks);
    var p = { type: 'V2', kind: 'name', html: '', story: q, answer: ans, long: true, fig: f, wrongs: [], reason: isSide ? '변' : '각', ph: '낱말', how: '칸을 누르고 <b>낱말</b>을<br><b>키보드</b>로 써요<br><span>예) 꼭짓점의 수</span>' };
    p.text = q;
    p.explain = { steps: ['정다각형은 변의 길이가 모두 같고, 각의 크기도 모두 같아야 해요.',
      isSide ? '직사각형은 네 각이 모두 직각으로 같지만, 긴 변과 짧은 변이 있어요.' : '마름모는 네 변의 길이가 모두 같지만, 큰 각과 작은 각이 있어요.',
      '그래서 <b>' + ans + '</b>가 모두 같지 않아 정다각형이 아니에요.'], fig: f };
    done(p);
    p.choices = ['변의 길이', '각의 크기', '변의 수', '꼭짓점의 수']; p.numbered = true;
    return p;
  }
  function polyCount() {   // V2 (14차: 교과서 수준으로 쉽게. 모든 각의 합·한 각 계산은 뺐어요)
    var v = ri(0, 6);
    if (v <= 2) return polyFind();
    if (v === 3) return polyWhy();
    if (v === 4) {   // 기초: 변·꼭짓점 하나만 세기
      var n0 = ri(5, 12), w0 = pick(['변', '꼭짓점']);
      return measure('V2', NG[n0] + '의 ' + w0 + '은 몇 개일까요?', n0, '개', polySVG(polyPts(n0, false), { dots: true }),
        [NG[n0] + '은 변이 ' + n0 + '개인 다각형이에요.', '변의 수와 꼭짓점의 수는 같아요: <b>' + n0 + '개</b>'], [n0 - 1, n0 + 1, n0 - 2, n0 * 2]);
    }
    if (v === 5) {   // 기초: 모양 조각으로 정육각형 채우기
      var pc = pick([['tri', '정삼각형', 6], ['rho', '마름모', 3], ['trap', '사다리꼴', 2]]);
      var m0 = measure('V2', '크기가 같은 ' + pc[1] + ' 모양 조각으로 정육각형을 겹치지 않게 빈틈없이 채우려고 합니다. 조각은 몇 개 필요할까요?', pc[2], '개', polySVG(polyPts(6, true), { ticks: true }),
        ['정육각형을 ' + pc[1] + ' 조각으로 나누어 보면 그림과 같아요.', '조각은 모두 <b>' + pc[2] + '개</b>예요.'], [6, 3, 2, 4, 12].filter(function (x) { return x !== pc[2]; }));
      m0.explain.fig = hexTileSVG(pc[0]);
      return m0;
    }
    // 대각선: 그림에 그어 보고 세기 (사각형·오각형·육각형)
    var n = ri(4, 6), d = n * (n - 3) / 2, pts = polyPts(n, Math.random() < 0.5);
    var m = measure('V2', '이 ' + NG[n] + '에 그을 수 있는 대각선은 모두 몇 개일까요?', d, '개', polySVG(pts, { dots: true }),
      ['대각선은 서로 이웃하지 않는 두 꼭짓점을 이은 선분이에요.', '그림처럼 모두 그어 세어 보면 <b>' + d + '개</b>예요.'],
      [n - 3, d + 1, d - 1, n, d * 2]);
    m.explain.fig = polySVG(pts, { dots: true, diag: true });
    return m;
  }
  function boxAt(x, y, unit, col) {   // □ 그림 (글꼴에 따라 □ 글자가 아주 작게 보여서 직접 그려요)
    return '<rect x="' + (x - 13) + '" y="' + (y - 11) + '" width="20" height="20" rx="2" fill="#fff" stroke="' + col + '" stroke-width="2.5"/>' + tx(x + 9, y, unit, 15, col, 'start');
  }
  function sideBox(a, b, unit, out) {   // 변 바깥쪽에 □cm
    var m = mid(a, b), dx = b[0] - a[0], dy = b[1] - a[1], L = Math.sqrt(dx * dx + dy * dy), nx = dy / L, ny = -dx / L, o = out || 22;
    return boxAt(Math.round(m[0] + nx * o) - 8, Math.round(m[1] + ny * o), unit, '#3a5ab8');
  }
  function polySide() {   // V3 (14차: 정다각형의 변과 각, □ 안에 알맞은 수 — 교과서처럼)
    var v = ri(0, 4), n, pts;
    if (v === 0) {   // 한 변이 ■cm → 다른 변 □cm
      n = ri(5, 10); var s0 = ri(2, 9); pts = polyPts(n, true);
      var i0 = 0; for (var e = 1; e < n; e++) if (pts[e][0] + pts[(e + 1) % n][0] > pts[i0][0] + pts[(i0 + 1) % n][0]) i0 = e;   // 오른쪽 변
      var j0 = 0; for (var e2 = 1; e2 < n; e2++) if (pts[e2][0] + pts[(e2 + 1) % n][0] < pts[j0][0] + pts[(j0 + 1) % n][0]) j0 = e2;   // 왼쪽 변
      var f0 = svg(180, 144, poly(pts) + sideLabel(pts[i0], pts[(i0 + 1) % n], s0 + 'cm', 20) + sideBox(pts[j0], pts[(j0 + 1) % n], 'cm', 24));
      return measure('V3', '정' + NG[n] + '입니다. 한 변의 길이가 ' + s0 + 'cm일 때, □ 안에 알맞은 수는 얼마일까요?', s0, 'cm', f0,
        ['정다각형은 <b>변의 길이가 모두 같아요</b>.', '그래서 다른 변도 <b>' + s0 + 'cm</b>예요.'], [s0 * n, s0 + 1, n, s0 * 2]);
    }
    if (v === 1) {   // 한 각이 ■° → 다른 각 □°
      n = pick([3, 4, 5, 6, 8]); var A = REGA[n]; pts = polyPts(n, true);
      var top = 0, bot = 0; for (var t = 1; t < n; t++) { if (pts[t][1] < pts[top][1]) top = t; if (pts[t][1] > pts[bot][1]) bot = t; }
      if (bot === top) bot = (top + Math.floor(n / 2)) % n;
      function at(k, lab, col) {   // 각 표시 + 큰 글 (안쪽으로)
        var P0 = pts[k], cxm = 90, cym = 72, dx = cxm - P0[0], dy = cym - P0[1], L = Math.sqrt(dx * dx + dy * dy);
        return arc(P0, pts[(k + 1) % n], pts[(k + n - 1) % n], 18, col) + (lab === '□°' ? boxAt(Math.round(P0[0] + dx / L * 40) - 4, Math.round(P0[1] + dy / L * 40), '°', col) : tx(Math.round(P0[0] + dx / L * 40), Math.round(P0[1] + dy / L * 40), lab, 19, col)); }
      var f1 = svg(180, 144, poly(pts) + at(top, A + '°', '#e0403a') + at(bot, '□°', '#3a5ab8'));
      return measure('V3', REGN[n] + '입니다. 한 각의 크기가 ' + A + '°일 때, □ 안에 알맞은 수는 얼마일까요?', A, '°', f1,
        ['정다각형은 <b>각의 크기가 모두 같아요</b>.', '그래서 다른 각도 <b>' + A + '°</b>예요.'], [180 - A, A + 10, A - 10, 360 - A].filter(function (x) { return x > 0; }));
    }
    if (v === 2) {   // 같은 길이(크기)의 변(각)은 몇 개
      n = ri(5, 10); pts = polyPts(n, true); var side = Math.random() < 0.5, s2 = ri(2, 9);
      return measure('V3', '정' + NG[n] + '에서 ' + (side ? '길이가 ' + s2 + 'cm인 변' : '크기가 같은 각') + '은 모두 몇 개일까요?' + (side ? ' (한 변의 길이는 ' + s2 + 'cm예요.)' : ''), n, '개', polySVG(pts, side ? { ticks: true, side: s2 + 'cm' } : { dots: true }),
        ['정' + NG[n] + '은 ' + (side ? '변' : '각') + '이 ' + n + '개이고, 모두 ' + (side ? '길이가' : '크기가') + ' 같아요.', '그래서 <b>' + n + '개</b>예요.'], [n - 1, n + 1, 1, n * 2]);
    }
    n = ri(3, 8); if (n === 7) n = 6; var s = ri(2, 9); pts = polyPts(n, true);
    var nm = n === 4 ? '정사각형' : '정' + NG[n];
    if (v === 3) return measure('V3', '한 변의 길이가 ' + s + 'cm인 ' + nm + '의 모든 변의 길이의 합은 몇 cm일까요?', n * s, 'cm', polySVG(pts, { ticks: true, side: s + 'cm' }),
      [nm + '은 길이가 같은 변이 <b>' + n + '개</b>예요.', s + ' × ' + n + ' = <b>' + (n * s) + 'cm</b>'], [s * (n - 1), s * (n + 1), s + n, n * s + s]);
    return measure('V3', '모든 변의 길이의 합이 ' + (n * s) + 'cm인 ' + nm + '이 있습니다. 한 변의 길이는 몇 cm일까요?', s, 'cm', polySVG(pts, { ticks: true, side: '?' }),
      [nm + '은 변 ' + n + '개의 길이가 모두 같아요.', (n * s) + ' ÷ ' + n + ' = <b>' + s + 'cm</b>'], [s + 1, s - 1, n * s - n, s * 2]);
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
  function checkValue(p, v) {
    if (v === null || v === -1) return false;
    // 2026-12-15 14차: 기호 고르기는 순서·쉼표와 상관없이 (「다, 가」 「가다」 모두 맞아요)
    if (p.symbols) { var sy = function (x) { return (String(x).match(/[가나다라마]/g) || []).filter(function (c, i, a) { return a.indexOf(c) === i; }).sort().join(''); }; return sy(v) !== '' && sy(v) === sy(p.answer); }
    // 정다각형이 아닌 까닭: 「변」 「변의 길이」 「길이가 달라요」 / 「각」 「각의 크기」 「크기」 모두 맞아요
    if (p.reason) { var t = String(v); if (/수|개/.test(t)) return false; var sd = /변|길이/.test(t), an = /각|크기/.test(t.replace(/다각형/g, '')); return p.reason === '변' ? sd && !an : an && !sd; }
    if (p.kind === 'name' && p.alts && p.alts.some(function (a) { return eqv('name', a, v); })) return true;   // 2026-12-15 「수」(수요일), 「5각형」(오각형)도 맞다고
    // 2026-12-15 삼각형 이름은 「삼각형」을 빼고 써도 맞아요: 둔각 / 둔각삼각형 / 둔각 삼각형 (정, 이등변, 직각, 예각도 같아요)
    if (p.kind === 'name' && /^.+삼각형$/.test(String(p.answer)) && eqv('name', String(p.answer).replace(/삼각형$/, ''), v)) return true;
    return eqv(p.kind, p.answer, v);
  }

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

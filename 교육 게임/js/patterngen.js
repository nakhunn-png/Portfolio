/* 규칙 찾기 문제 만들기 (2026-12-01, 1학년 2학기 「규칙 찾기」 단원)
 * 스테이지 3-3 「무늬 궁전」에서만 쓴다. 덧뺄셈 문제(mathgen.js)와 따로 두고, 화면과 상관없어 node 로 검사한다(tests/check-math.js).
 *
 * 유형
 *  P1 다음에 올 것   : 물건·모양·색·몸 동작이 되풀이되는 줄에서 맨 끝 ? 에 올 것 (그림 보기)
 *  P2 빈칸에 올 것   : 같은 줄의 가운데 ? 에 올 것 (그림 보기)
 *  P3 수 배열        : 몇씩 커지는·작아지는 수, 되풀이되는 수에서 ? 에 올 수
 *  P4 수 배열표      : 1~100 수 배열표에서 색칠한 수의 규칙 (다음 수 / 몇씩 커지는지)
 *  P5 규칙을 수로    : 그림 규칙을 수로 바꿔 나타낸 줄에서 ? 에 올 수
 *
 * 문제 하나: { type, pattern: true, numeric, kind, ask, seq[], blank, legend?, grid?, answer, choices[], rule, core? }
 *  seq: 화면에 놓을 칸 (blank 자리는 ? 로 그린다). numeric 이면 답과 보기가 수(0~99)라 숫자 자판도 쓸 수 있다
 */
var G = globalThis.G || (globalThis.G = {});

G.PatternGen = (function () {
  var CHOICES = 4;
  function ri(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function shuffle(a) { return a.slice().sort(function () { return Math.random() - 0.5; }); }

  // 그림 묶음 (교과서: 과일·모양·색·동물·학용품·몸 동작). 한 묶음 안에서만 섞어 쓴다
  var SETS = [
    { name: '과일', items: ['🍎', '🍌', '🍇', '🍓', '🍊'] },
    { name: '색', items: ['🔴', '🔵', '🟡', '🟢', '🟣'] },
    { name: '모양', items: ['🟥', '🔺', '🔵', '⭐', '💛'] },
    { name: '동물', items: ['🐶', '🐱', '🐰', '🐻', '🐸'] },
    { name: '학용품', items: ['✏️', '📏', '📘', '✂️', '🖍️'] },
    { name: '간식', items: ['🍩', '🍪', '🍬', '🧁', '🍭'] },
    { name: '몸 동작', items: ['👏', '🦶', '🙌', '👍', '✊'] }
  ];
  // 되풀이 묶음 모양 (A·B·C 는 서로 다른 것)
  var CORES = ['AB', 'AB', 'ABB', 'AAB', 'ABC', 'AABB', 'ABBC'];

  function makeCore(items) {
    var code = pick(CORES), pickd = shuffle(items), map = {}, out = [];
    code.split('').forEach(function (ch) { if (!map[ch]) map[ch] = pickd[Object.keys(map).length]; out.push(map[ch]); });
    return { code: code, core: out, used: Object.keys(map).map(function (k) { return map[k]; }) };
  }
  function repeat(core, n) { var s = []; for (var i = 0; i < n; i++) s.push(core[i % core.length]); return s; }
  function coreText(core) { return core.join(' '); }
  // 2026-12-11 해설 문장: 수 뒤에 붙는 조사(받침 있으면 이/은, 없으면 가/는). 0 영·1 일·3 삼·6 육·7 칠·8 팔·10 십 은 받침
  function josa(n, withB, noB) { var t = String(n), last = t[t.length - 1], b = t.length > 1 && last === '0' ? true : '0136780'.indexOf(last) >= 0; return t + (b ? withB : noB); }

  // 그림 보기 4개: 줄에 나온 것 + 같은 묶음의 다른 것
  function pictureChoices(answer, used, items) {
    var out = [answer];
    shuffle(used).forEach(function (x) { if (out.length < CHOICES && out.indexOf(x) < 0) out.push(x); });
    shuffle(items).forEach(function (x) { if (out.length < CHOICES && out.indexOf(x) < 0) out.push(x); });
    return shuffle(out);
  }
  // 수 보기 4개: 정답 + 오답 후보(0~99, 겹치지 않게) + 모자라면 정답 가까운 수
  function numberChoices(answer, wrongs) {
    var out = [answer];
    shuffle(wrongs).forEach(function (w) { if (out.length < CHOICES && w >= 0 && w <= 99 && out.indexOf(w) < 0) out.push(w); });
    for (var k = 1; out.length < CHOICES; k++) {
      if (answer + k <= 99 && out.indexOf(answer + k) < 0) out.push(answer + k);
      if (out.length < CHOICES && answer - k >= 0 && out.indexOf(answer - k) < 0) out.push(answer - k);
    }
    return out.sort(function (x, y) { return x - y; });
  }

  var MAKERS = {
    // 다음에 올 것: 두 번 넘게 되풀이된 뒤 맨 끝이 ?
    P1: function () {
      var S = pick(SETS), c = makeCore(S.items), len = c.core.length;
      var shown = Math.max(len * 2, Math.min(9, len * 2 + ri(0, len - 1) + (len === 2 ? ri(1, 3) : 0)));
      var seq = repeat(c.core, shown + 1);
      return { kind: 'next', set: S.name, seq: seq, blank: shown, answer: seq[shown], numeric: false,
        ask: '규칙에 따라 ?에 올 것은 무엇일까요?', core: c.core, rule: '「' + coreText(c.core) + '」 묶음이 되풀이돼요.',
        choices: pictureChoices(seq[shown], c.used, S.items) };
    },
    // 빈칸에 올 것: 한 번 되풀이를 보여 준 뒤 가운데가 ?
    P2: function () {
      var S = pick(SETS), c = makeCore(S.items), len = c.core.length;
      var total = Math.min(10, Math.max(len * 3, 8)), blank = ri(len, total - 2);
      var seq = repeat(c.core, total);
      return { kind: 'middle', set: S.name, seq: seq, blank: blank, answer: seq[blank], numeric: false,
        ask: '규칙에 따라 ?에 알맞은 것은 무엇일까요?', core: c.core, rule: '「' + coreText(c.core) + '」 묶음이 되풀이돼요.',
        choices: pictureChoices(seq[blank], c.used, S.items) };
    },
    // 수 배열: 커지는 수 / 작아지는 수 / 되풀이되는 수
    P3: function () {
      var mode = pick(['up', 'up', 'down', 'repeat']), seq, blank, rule, wrongs, n = 6;
      if (mode === 'repeat') {
        var digs = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]), code = pick(['AB', 'ABB', 'AAB', 'ABC']), map = {}, core = [];
        code.split('').forEach(function (ch) { if (map[ch] === undefined) map[ch] = digs[Object.keys(map).length]; core.push(map[ch]); });
        n = Math.min(9, core.length * 2 + 2); seq = repeat(core, n); blank = ri(core.length, n - 1);
        rule = '「' + core.join(', ') + '」 수 묶음이 되풀이돼요.';
        wrongs = digs.slice(0, 3).concat([seq[blank] + 1, seq[blank] - 1]);
        return { kind: 'repeat', seq: seq, blank: blank, answer: seq[blank], numeric: true, ask: '규칙을 찾아 ?에 알맞은 수를 구해요.',
          rule: rule, core: core, choices: numberChoices(seq[blank], wrongs) };
      }
      // 2026-12-11 학습지(5단원 기본3·심화2): 2씩·3씩·5씩·11씩(11-22-33-44) 수 배열도 낸다
      var d = pick([1, 2, 2, 3, 5, 5, 10, 11]), start;
      if (mode === 'up') {
        start = d === 11 ? 11 * ri(1, 3) : d === 5 && Math.random() < 0.5 ? 5 * ri(1, 12) : ri(1, 99 - d * (n - 1));
        if (start < 1) start = d;
        seq = []; for (var i = 0; i < n; i++) seq.push(start + d * i);
        rule = d + '씩 커져요.';
      } else {
        var end = d === 11 ? 11 * ri(1, 3) : d === 5 && Math.random() < 0.5 ? 5 * ri(1, 12) : ri(1, 99 - d * (n - 1));
        if (end < 1) end = d;
        seq = []; for (var j = n - 1; j >= 0; j--) seq.push(end + d * j);
        rule = d + '씩 작아져요.';
      }
      if (seq.some(function (x) { return x > 99 || x < 1; })) return MAKERS.P3();
      blank = ri(2, n - 1);
      var a = seq[blank];
      wrongs = [a + 1, a - 1, a + (mode === 'up' ? -d : d), a + (mode === 'up' ? d : -d), a + 10, a - 10, seq[blank - 1]];
      return { kind: mode, seq: seq, blank: blank, answer: a, numeric: true, step: d, ask: '규칙을 찾아 ?에 알맞은 수를 구해요.',
        rule: rule, choices: numberChoices(a, wrongs) };
    },
    // 수 배열표 (10칸씩 4줄). 색칠한 수가 d씩 커진다: 다음 색칠할 수 / 몇씩 커지는지
    P4: function () {
      var base = pick([1, 1, 21, 41, 51]), d = pick([2, 2, 3, 4, 5, 5, 10, 11, 9]), rows = 4, last = base + rows * 10 - 1;
      var first = d === 10 || d === 11 ? base + ri(0, 6) : d === 9 ? base + ri(3, 9) : base + ri(0, d - 1);
      var marked = []; for (var x = first; x <= last; x += d) marked.push(x);
      var ask, answer, wrongs, rule, blank = null, mode, rr = Math.random();
      if (rr < 0.35) return gridFill();   // 2026-12-11 학습지 18·19번: 빈칸 있는 수 배열표
      if (marked.length < 4) return MAKERS.P4();
      if (rr < 0.7) {
        mode = 'next';
        var k = ri(3, Math.min(marked.length - 1, 5));
        blank = marked[k]; marked = marked.slice(0, k + 1);
        answer = blank; ask = '색칠한 수의 규칙에 따라 ?에 알맞은 수는?';
        wrongs = [answer + 1, answer - 1, answer + 10, answer - 10, answer + d, answer - d];
        rule = '색칠한 수는 ' + d + '씩 커져요.';
      } else {
        mode = 'step';
        marked = marked.slice(0, Math.min(marked.length, 6));
        answer = d; ask = '색칠한 수는 몇씩 커지나요?';
        wrongs = [1, 10, d + 1, d - 1, d + 10, 2];
        rule = '색칠한 수에서 다음 색칠한 수까지 몇 칸을 가는지 세어 봐요.';
      }
      var cells = []; for (var v = base; v <= last; v++) cells.push({ t: v === blank ? '?' : String(v), on: marked.indexOf(v) >= 0, ask: v === blank });
      return { kind: 'grid-' + mode, grid: { start: base, rows: rows, marked: marked, blank: blank, cols: 10, cells: cells }, seq: [], blank: -1, answer: answer, numeric: true,
        step: d, ask: ask, rule: rule, choices: numberChoices(answer, wrongs) };
    },
    // 규칙을 수로 나타내기: 그림 줄 아래에 수 줄 (그림마다 정한 수). 수 줄의 ? 에 올 수
    P5: function () {
      if (Math.random() < 0.4) return countToNum();   // 2026-12-11 학습지 20번: 클로버 잎·손가락 수로 나타내기
      var S = pick(SETS), c = makeCore(S.items), len = c.core.length, nums = shuffle([1, 2, 3, 4, 5]).slice(0, c.used.length);
      if (Math.random() < 0.5) nums = c.used.map(function (_, i) { return i + 1; });   // 교과서처럼 1, 2, 3 으로
      var legend = c.used.map(function (it, i) { return { item: it, num: nums[i] }; });
      var total = Math.min(10, Math.max(len * 2 + 2, 7)), pics = repeat(c.core, total);
      var seq = pics.map(function (it) { return nums[c.used.indexOf(it)]; }), blank = ri(len, total - 1);
      return { kind: 'tonum', set: S.name, pics: pics, seq: seq, blank: blank, legend: legend, answer: seq[blank], numeric: true,
        ask: '그림의 규칙을 수로 나타냈어요. ?에 알맞은 수는?', core: c.core,
        rule: '그림을 수로 바꿔요: ' + legend.map(function (l) { return l.item + ' → ' + l.num; }).join(', '),
        choices: numberChoices(seq[blank], nums.concat([6, 7])) };
    }
  };

  /* ───── 2026-12-11 학습지(1-2 5단원 기본3·심화2)에서 옮긴 문제 ───── */
  // 수 배열표 빈칸 채우기: 5칸·7칸·4칸·10칸 표, 1·2·5씩 커지는 수. 몇 칸은 비어 있고 그중 하나가 ?
  function gridFill() {
    var opt = pick([{ cols: 5, d: 2 }, { cols: 7, d: 1 }, { cols: 4, d: 5 }, { cols: 10, d: 1 }, { cols: 5, d: 1 }]);
    var rows = opt.cols === 10 ? 3 : opt.cols === 4 ? 4 : pick([3, 4]), n = rows * opt.cols, d = opt.d;
    var start = d === 5 ? 5 * ri(1, Math.floor((99 - 5 * (n - 1)) / 5)) : ri(10, 99 - d * (n - 1));
    if (start < 1 || start + d * (n - 1) > 99) return gridFill();
    var ask = ri(opt.cols, n - 1), cells = [];
    for (var i = 0; i < n; i++) {
      var v = start + d * i, hide = i !== ask && i >= 2 && Math.random() < 0.28;
      cells.push({ t: i === ask ? '?' : hide ? '' : String(v), ask: i === ask, empty: hide });
    }
    var a = start + d * ask;
    return { kind: 'grid-fill', grid: { cols: opt.cols, cells: cells, start: start, step: d }, seq: [], blank: -1, answer: a, numeric: true, step: d,
      ask: '규칙을 찾아 ?에 알맞은 수를 구해요.', rule: '오른쪽(→)으로 ' + d + '씩, 아래쪽(↓)으로 ' + (d * opt.cols) + '씩 커져요.',
      choices: numberChoices(a, [a + 1, a - 1, a + d, a - d, a + d * opt.cols, a - d * opt.cols, a + 10]) };
  }
  // 그림의 수(잎·손가락)로 나타내기: 앞 몇 칸만 수가 있고 ? 칸을 채운다 (짝표 없음)
  var COUNTS = [[['☘️', 3], ['🍀', 4]], [['✌️', 2], ['✋', 5]], [['☝️', 1], ['✌️', 2]], [['✋', 5], ['☝️', 1]], [['☘️', 3], ['✌️', 2]]];
  function countToNum() {
    var pr = pick(COUNTS), code = pick(['AB', 'ABB', 'AAB']), map = { A: pr[0], B: pr[1] };
    if (Math.random() < 0.5) map = { A: pr[1], B: pr[0] };
    var core = code.split('').map(function (ch) { return map[ch][0]; }), num = {};
    num[pr[0][0]] = pr[0][1]; num[pr[1][0]] = pr[1][1];
    var total = Math.min(9, Math.max(core.length * 2 + 2, 6)), pics = repeat(core, total), shown = core.length, blank = ri(shown, total - 1);
    var seq = pics.map(function (it, i) { return i < shown || i === blank ? num[it] : null; });
    return { kind: 'count', pics: pics, seq: seq, blank: blank, counts: num, answer: num[pics[blank]], numeric: true, core: core,
      ask: '잎과 손가락의 수로 규칙을 나타냈어요. ?에 알맞은 수는?', rule: '잎과 손가락을 세어 봐요: ' + pr.map(function (x) { return x[0] + ' → ' + x[1]; }).join(', '),
      choices: numberChoices(num[pics[blank]], [pr[0][1], pr[1][1], 3, 4, 6]) };
  }
  // 이 묶음을 되풀이하면 seq 와 같은가 (맨 앞부터)
  function makes(w, seq) { return seq.every(function (x, i) { return x === w[i % w.length]; }); }
  // 묶음을 돌려 놓은 것(🍌🍎 ↔ 🍎🍌)도 줄 중간부터 보면 반복으로 보여 헷갈리므로 오답에서 뺀다
  function rotOf(w, core) { if (w.length !== core.length) return false; for (var k = 1; k < core.length; k++) if (core.every(function (_, i) { return w[i] === core[(i + k) % core.length]; })) return true; return false; }
  var MORE = {
    // 규칙을 바르게 말하기: 「○○○가 반복되는 규칙이야」 — 맞는 묶음 고르기 (학습지 3번)
    P6: function () {
      var S = pick(SETS), c = makeCore(S.items), len = c.core.length, seq = repeat(c.core, Math.min(9, len * 3)), cand = [];
      var other = S.items.filter(function (x) { return c.used.indexOf(x) < 0; });
      cand.push(c.core.concat([c.core[len - 1]]));                       // 하나 더 붙임
      if (len > 2) cand.push(c.core.slice(0, len - 1));                  // 하나 빠뜨림
      var sw = c.core.slice(); sw[ri(0, len - 1)] = other[0]; cand.push(sw);   // 다른 것으로 바꿈
      cand.push(c.used.length > 1 ? [c.used[1], c.used[0]] : [other[1], other[2]]);
      cand.push(c.core.concat(c.core[0]));
      var out = [c.core.join(' ')];
      shuffle(cand).forEach(function (w) { var t = w.join(' '); if (out.length < CHOICES && out.indexOf(t) < 0 && !makes(w, seq) && !rotOf(w, c.core)) out.push(t); });
      while (out.length < CHOICES) { var r = shuffle(S.items).slice(0, 2).join(' '); if (out.indexOf(r) < 0 && !makes(r.split(' '), seq) && !rotOf(r.split(' '), c.core)) out.push(r); }
      return { kind: 'say', seq: seq, blank: -1, answer: out[0], numeric: false, wide: true, core: c.core,
        ask: '어떤 묶음이 반복되는 규칙일까요?', rule: '맨 앞부터 똑같이 되풀이되는 묶음을 찾아봐요.', choices: shuffle(out) };
    },
    // 무늬를 끝까지 완성하면 ○는 모두 몇 개? (학습지 심화 4번) — 줄을 이어 가며 되풀이
    P7: function () {
      var S = pick(SETS), c = makeCore(S.items.slice()), len = c.core.length;
      if (len > 3) return MORE.P7();
      var cols = len === 2 ? 6 : pick([6, 9]), rows = 3, n = rows * cols, shown = n - ri(Math.ceil(cols / 2), cols + 2);
      var full = repeat(c.core, n), target = pick(c.used), cells = full.map(function (it, i) { return { t: i < shown ? it : '', empty: i >= shown }; });
      var ans = full.filter(function (x) { return x === target; }).length, have = full.slice(0, shown).filter(function (x) { return x === target; }).length;
      return { kind: 'fullcount', grid: { cols: cols, cells: cells, pics: true }, seq: [], blank: -1, target: target, answer: ans, numeric: true, core: c.core,
        ask: '규칙에 따라 무늬를 끝까지 채우면 ' + target + ' 모양은 모두 몇 개일까요?', rule: '지금 보이는 ' + target + ' 모양은 ' + have + '개예요. 빈칸에 들어갈 ' + target + ' 모양도 세어서 더해요.',
        choices: numberChoices(ans, [have, ans + 1, ans - 1, ans + 2, n - ans]) };
    },
    // 수 배열 고르기: 커지는·작아지는·두 수가 반복되는 규칙 (학습지 11·13번)
    P8: function () {
      function up() { var d = pick([1, 2, 3, 5, 10]), s0 = ri(1, 50 - d * 4); return [0, 1, 2, 3, 4].map(function (i) { return s0 + d * i; }); }
      function down() { return up().reverse(); }
      function rep2() { var a = ri(1, 9), b; do { b = ri(1, 9); } while (b === a); return [a, b, a, b, a, b]; }
      function zig() { var a = ri(1, 5), d = pick([1, 2]); return [a, a + d, a + 2 * d, a + d, a, a + d]; }   // 올라갔다 내려옴 (헷갈리는 보기)
      var kinds = { up: ['수가 커지는 규칙', up], down: ['수가 작아지는 규칙', down], rep2: ['숫자 두 개가 반복되는 규칙', rep2] };
      var key = pick(['up', 'down', 'rep2']), seqs = { up: up(), down: down(), rep2: rep2(), zig: zig() };
      var ansText = seqs[key].join('-'), out = [ansText];
      ['up', 'down', 'rep2', 'zig'].forEach(function (k) { var t = seqs[k].join('-'); if (k !== key && out.indexOf(t) < 0) out.push(t); });
      return { kind: 'pickseq', seqKind: key, seqs: seqs, seq: [], blank: -1, answer: ansText, numeric: false, wide: true,
        ask: kinds[key][0] + '에 따라 늘어놓은 것은?', rule: key === 'rep2' ? '똑같은 두 수가 번갈아 나오는 것을 찾아요.' : '왼쪽부터 수가 ' + (key === 'up' ? '점점 커지는' : '점점 작아지는') + '지 하나씩 비교해 봐요.',
        choices: shuffle(out.slice(0, CHOICES)) };
    },
    // 수 배열표의 방향과 규칙: ↓ 10씩, → 1씩, ↘ 11씩, ↙ 9씩 (학습지 17번)
    P9: function () {
      var DIRS = [['↓', 10], ['→', 1], ['↘', 11], ['↙', 9]], dd = pick(DIRS), base = pick([1, 1, 11, 21, 41]), cells = [];
      for (var v = base; v < base + 40; v++) cells.push({ t: String(v) });
      if (Math.random() < 0.5) {
        return { kind: 'arrow-num', grid: { cols: 10, cells: cells }, seq: [], blank: -1, answer: dd[1], numeric: true, dir: dd[0],
          ask: '수 배열표에서 ' + dd[0] + ' 방향으로 한 칸 가면 몇씩 커지나요?', rule: '아무 수에서나 ' + dd[0] + ' 방향으로 한 칸 옮겨서 두 수를 비교해 봐요.',
          choices: numberChoices(dd[1], [1, 9, 10, 11, 2]) };
      }
      return { kind: 'arrow-dir', grid: { cols: 10, cells: cells }, seq: [], blank: -1, answer: dd[0], numeric: false, step: dd[1],
        ask: dd[1] + '씩 커지는 방향은 어느 쪽일까요?', rule: '오른쪽(→)은 1씩, 아래쪽(↓)은 10씩 커져요. 대각선(↘ ↙)도 한 칸 가서 두 수를 비교해 봐요.',
        choices: DIRS.map(function (x) { return x[0]; }) };
    }
  };
  Object.keys(MORE).forEach(function (k) { MAKERS[k] = MORE[k]; });

  var last = '';
  function make(types) {
    var p, tries = 0;
    do {
      var type = types[Math.floor(Math.random() * types.length)];
      p = MAKERS[type](); p.type = type; p.pattern = true;
      p.text = p.ask + ' ' + (p.grid ? JSON.stringify(p.grid.cells ? p.grid.cells.map(function (c) { return c.t; }) : p.grid.start) + ':' + p.answer : p.seq.join(',') + ':' + p.answer);
    } while (p.text === last && ++tries < 20);
    last = p.text;
    return p;
  }
  function isType(t) { return !!MAKERS[t]; }

  return { make: make, isType: isType, MAKERS: MAKERS, SETS: SETS, TYPES: Object.keys(MAKERS) };
})();

if (typeof module !== 'undefined') module.exports = G.PatternGen;

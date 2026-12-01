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
        ask: '규칙에 따라 ? 에 올 것은 무엇일까요?', core: c.core, rule: coreText(c.core) + ' 이(가) 되풀이돼요.',
        choices: pictureChoices(seq[shown], c.used, S.items) };
    },
    // 빈칸에 올 것: 한 번 되풀이를 보여 준 뒤 가운데가 ?
    P2: function () {
      var S = pick(SETS), c = makeCore(S.items), len = c.core.length;
      var total = Math.min(10, Math.max(len * 3, 8)), blank = ri(len, total - 2);
      var seq = repeat(c.core, total);
      return { kind: 'middle', set: S.name, seq: seq, blank: blank, answer: seq[blank], numeric: false,
        ask: '규칙에 따라 ? 에 알맞은 것은 무엇일까요?', core: c.core, rule: coreText(c.core) + ' 이(가) 되풀이돼요.',
        choices: pictureChoices(seq[blank], c.used, S.items) };
    },
    // 수 배열: 커지는 수 / 작아지는 수 / 되풀이되는 수
    P3: function () {
      var mode = pick(['up', 'up', 'down', 'repeat']), seq, blank, rule, wrongs, n = 6;
      if (mode === 'repeat') {
        var digs = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]), code = pick(['AB', 'ABB', 'AAB', 'ABC']), map = {}, core = [];
        code.split('').forEach(function (ch) { if (map[ch] === undefined) map[ch] = digs[Object.keys(map).length]; core.push(map[ch]); });
        n = Math.min(9, core.length * 2 + 2); seq = repeat(core, n); blank = ri(core.length, n - 1);
        rule = core.join(', ') + ' 이(가) 되풀이돼요.';
        wrongs = digs.slice(0, 3).concat([seq[blank] + 1, seq[blank] - 1]);
        return { kind: 'repeat', seq: seq, blank: blank, answer: seq[blank], numeric: true, ask: '규칙을 찾아 ? 에 알맞은 수를 구해요.',
          rule: rule, core: core, choices: numberChoices(seq[blank], wrongs) };
      }
      var d = pick([1, 2, 2, 5, 5, 10]), start;
      if (mode === 'up') {
        start = d === 5 ? 5 * ri(0, 11) + (Math.random() < 0.5 ? 0 : ri(1, 4)) : d === 10 ? ri(1, 49) : d === 2 ? ri(1, 80) : ri(1, 90);
        if (start < 1) start = d;
        seq = []; for (var i = 0; i < n; i++) seq.push(start + d * i);
        rule = d + '씩 커져요.';
      } else {
        var end = d === 10 ? ri(1, 49) : d === 5 ? 5 * ri(0, 6) + (Math.random() < 0.5 ? 0 : ri(1, 4)) : ri(1, 60);
        if (end < 1) end = d;
        seq = []; for (var j = n - 1; j >= 0; j--) seq.push(end + d * j);
        rule = d + '씩 작아져요.';
      }
      if (seq.some(function (x) { return x > 99 || x < 1; })) return MAKERS.P3();
      blank = ri(2, n - 1);
      var a = seq[blank];
      wrongs = [a + 1, a - 1, a + (mode === 'up' ? -d : d), a + (mode === 'up' ? d : -d), a + 10, a - 10, seq[blank - 1]];
      return { kind: mode, seq: seq, blank: blank, answer: a, numeric: true, step: d, ask: '규칙을 찾아 ? 에 알맞은 수를 구해요.',
        rule: rule, choices: numberChoices(a, wrongs) };
    },
    // 수 배열표 (10칸씩 4줄). 색칠한 수가 d씩 커진다: 다음 색칠할 수 / 몇씩 커지는지
    P4: function () {
      var base = pick([1, 1, 21, 41, 51]), d = pick([2, 2, 3, 4, 5, 5, 10, 11, 9]), rows = 4, last = base + rows * 10 - 1;
      var first = d === 10 || d === 11 ? base + ri(0, 6) : d === 9 ? base + ri(3, 9) : base + ri(0, d - 1);
      var marked = []; for (var x = first; x <= last; x += d) marked.push(x);
      var ask, answer, wrongs, rule, blank = null, mode;
      if (marked.length < 4) return MAKERS.P4();
      if (Math.random() < 0.6) {
        mode = 'next';
        var k = ri(3, Math.min(marked.length - 1, 5));
        blank = marked[k]; marked = marked.slice(0, k + 1);
        answer = blank; ask = '색칠한 수의 규칙에 따라 ? 에 알맞은 수는?';
        wrongs = [answer + 1, answer - 1, answer + 10, answer - 10, answer + d, answer - d];
        rule = '색칠한 수는 ' + d + '씩 커져요.';
      } else {
        mode = 'step';
        marked = marked.slice(0, Math.min(marked.length, 6));
        answer = d; ask = '색칠한 수는 몇씩 커지나요?';
        wrongs = [1, 10, d + 1, d - 1, d + 10, 2];
        rule = '색칠한 두 수 사이에 수가 몇 개 지나가는지 세어 봐요.';
      }
      return { kind: 'grid-' + mode, grid: { start: base, rows: rows, marked: marked, blank: blank }, seq: [], blank: -1, answer: answer, numeric: true,
        step: d, ask: ask, rule: rule, choices: numberChoices(answer, wrongs) };
    },
    // 규칙을 수로 나타내기: 그림 줄 아래에 수 줄 (그림마다 정한 수). 수 줄의 ? 에 올 수
    P5: function () {
      var S = pick(SETS), c = makeCore(S.items), len = c.core.length, nums = shuffle([1, 2, 3, 4, 5]).slice(0, c.used.length);
      if (Math.random() < 0.5) nums = c.used.map(function (_, i) { return i + 1; });   // 교과서처럼 1, 2, 3 으로
      var legend = c.used.map(function (it, i) { return { item: it, num: nums[i] }; });
      var total = Math.min(10, Math.max(len * 2 + 2, 7)), pics = repeat(c.core, total);
      var seq = pics.map(function (it) { return nums[c.used.indexOf(it)]; }), blank = ri(len, total - 1);
      return { kind: 'tonum', set: S.name, pics: pics, seq: seq, blank: blank, legend: legend, answer: seq[blank], numeric: true,
        ask: '그림의 규칙을 수로 나타냈어요. ? 에 알맞은 수는?', core: c.core,
        rule: legend.map(function (l) { return l.item + ' 은(는) ' + l.num; }).join(', ') + ' (으)로 나타내요.',
        choices: numberChoices(seq[blank], nums.concat([6, 7])) };
    }
  };

  var last = '';
  function make(types) {
    var p, tries = 0;
    do {
      var type = types[Math.floor(Math.random() * types.length)];
      p = MAKERS[type](); p.type = type; p.pattern = true;
      p.text = p.ask + ' ' + (p.grid ? p.grid.start + ':' + p.step + ':' + p.answer : p.seq.join(','));
    } while (p.text === last && ++tries < 20);
    last = p.text;
    return p;
  }
  function isType(t) { return !!MAKERS[t]; }

  return { make: make, isType: isType, MAKERS: MAKERS, SETS: SETS, TYPES: Object.keys(MAKERS) };
})();

if (typeof module !== 'undefined') module.exports = G.PatternGen;

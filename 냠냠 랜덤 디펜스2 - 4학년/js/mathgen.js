/* 문제 만들기 (PRD 3-2, 3-3)
 * 유형 코드 A1~C2 별로 문제를 만들고, 1학년이 자주 하는 실수로 오답 보기를 만든다.
 * 화면과 상관없는 순수 계산만 있어서 node 로 검사할 수 있다 (tests/check-math.js).
 */
var G = globalThis.G || (globalThis.G = {});

G.MathGen = (function () {
  var CHOICES = 4;   // 보기 수 (2026-11-26: 모든 난이도 3 → 4개)
  function ri(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }   // a 이상 b 이하 정수
  // 2026-12-11 해설 문장: 수 뒤 조사 (받침 있으면 앞 것, 없으면 뒤 것). 0 영·1 일·3 삼·6 육·7 칠·8 팔·10 십 은 받침
  function josa(n, withB, noB) { var t = String(n), last = t[t.length - 1], b = t.length > 1 && last === '0' ? true : '0136780'.indexOf(last) >= 0; return t + (b ? withB : noB); }

  /* 문제 하나: { type, text, answer, nums, op, wrongs[] }
   * text 는 화면에 그대로 쓰는 식. 빈칸 문제는 □ 를 쓴다. */
  var MAKERS = {
    // 세 수의 덧셈 (합 9 이하, 0 없이)
    A1: function () {
      var a, b, c;
      do { a = ri(1, 7); b = ri(1, 7); c = ri(1, 7); } while (a + b + c > 9);
      var s = a + b + c;
      return { text: a + ' + ' + b + ' + ' + c, answer: s, nums: [a, b, c], op: '++',
        wrongs: [s - 1, s + 1, a + b, b + c] };
    },
    // 세 수의 뺄셈 (9 이하에서, 답 0 이상)
    A2: function () {
      var a, b, c;
      do { a = ri(4, 9); b = ri(1, 5); c = ri(1, 5); } while (a - b - c < 0);
      var d = a - b - c;
      return { text: a + ' − ' + b + ' − ' + c, answer: d, nums: [a, b, c], op: '--',
        wrongs: [d + 1, d - 1, a - b, a - c, a - b + c] };
    },
    // 10이 되는 더하기: a + □ = 10
    A3: function () {
      var a = ri(1, 9), x = 10 - a;
      return { text: a + ' + □ = 10', answer: x, nums: [a], op: 'blank+',
        wrongs: [x + 1, x - 1, a, 10 + a] };
    },
    // 10에서 빼기
    A4: function () {
      var a = ri(1, 9), d = 10 - a;
      return { text: '10 − ' + a, answer: d, nums: [10, a], op: '-',
        wrongs: [d + 1, d - 1, 10 + a, a] };
    },
    // 10을 만들어 더하기: 앞 두 수 또는 뒤 두 수가 10
    A5: function () {
      var t = ri(1, 9), o = 10 - t, c = ri(1, 9), front = Math.random() < 0.5;
      var nums = front ? [t, o, c] : [c, t, o], s = t + o + c;
      return { text: nums.join(' + '), answer: s, nums: nums, op: '++',
        wrongs: [s - 1, s + 1, c, 10 + c - 1, s - 10] };
    },
    // 2026-12-11 학습지(2단원 심화2 6번): 10을 사이에 둔 같은 값 — 9 + 1 = □ + 5, 3 + □ = 8 + 2
    A6: function () {
      var a = ri(1, 9), b = 10 - a, c = ri(1, 9), x = 10 - c;
      if (Math.random() < 0.5) return { text: a + ' + ' + b + ' = □ + ' + c, answer: x, nums: [a, b, c], op: 'eq', hint: a + ' + ' + b + ' = 10이에요. 그러니까 □ + ' + c + '도 10이 되어야 해요.',
        wrongs: [x + 1, x - 1, c, 10 + c, a] };
      return { text: c + ' + □ = ' + a + ' + ' + b, answer: x, nums: [c, a, b], op: 'eq', hint: a + ' + ' + b + ' = 10이에요. 그러니까 ' + c + ' + □도 10이 되어야 해요.',
        wrongs: [x + 1, x - 1, c, 10 + c, b] };
    },
    // 받아올림 있는 (몇)+(몇): 합 11~18
    B1: function () {
      var a, b;
      do { a = ri(2, 9); b = ri(2, 9); } while (a + b < 11);
      var s = a + b;
      return { text: a + ' + ' + b, answer: s, nums: [a, b], op: '+',
        wrongs: [s - 1, s + 1, s % 10, s - 10 + 1] };
    },
    // 여러 가지 덧셈: 같은 수에 더하는 수를 하나씩 키운다 (규칙 찾기). 한 문제씩 따로 낸다
    B2: function () {
      var a = ri(6, 9), b = ri(11 - a, 9), s = a + b;
      return { text: a + ' + ' + b, answer: s, nums: [a, b], op: '+', base: a,
        wrongs: [s - 1, s + 1, s % 10] };
    },
    // 받아내림 있는 (십몇)−(몇): 일의 자리끼리 뺄 수 없는 것
    B3: function () {
      var a, b;
      do { a = ri(11, 18); b = ri(2, 9); } while (b <= a % 10 || a - b < 2);
      var d = a - b, ones = a % 10;
      return { text: a + ' − ' + b, answer: d, nums: [a, b], op: '-',
        wrongs: [d + 1, d - 1, 10 + (b - ones), d + 10, a + b] };   // 거꾸로 뺌, 십의 자리 그대로
    },
    // 여러 가지 뺄셈: 같은 수에서 빼는 수를 하나씩 키운다
    B4: function () {
      var a = ri(12, 17), b = ri(a - 9, 9);
      if (b <= a % 10) b = a % 10 + 1;
      var d = a - b;
      return { text: a + ' − ' + b, answer: d, nums: [a, b], op: '-', base: a,
        wrongs: [d + 1, d - 1, 10 + (b - a % 10)] };
    },
    // 2026-12-11 학습지(4단원 기본3 15번): 16 − □ = 7. 받아내림이 있는 (십몇) − (몇)
    B5: function () {
      var a, b;
      do { a = ri(11, 18); b = ri(2, 9); } while (b <= a % 10 || a - b < 2);
      var d = a - b;
      return { text: a + ' − □ = ' + d, answer: b, nums: [a, d], op: 'blank-', hint: a + '에서 몇을 빼야 ' + josa(d, '이', '가') + ' 될까요? ' + d + '에서 ' + a + '까지 이어 세어 봐요.',
        wrongs: [b + 1, b - 1, a + d, a - 10, 10 - b + (a % 10)] };
    },
    // 받아올림 없는 두 자리 덧셈: (몇십몇)+(몇) 또는 (몇십몇)+(몇십몇)
    C1: function () {
      var a, b, two = Math.random() < 0.6;
      do {
        a = ri(11, 88);
        b = two ? ri(11, 88) : ri(1, 8);
      } while ((a % 10) + (b % 10) > 9 || a + b > 99 || a % 10 === 0);
      var s = a + b, wr = [s + 1, s - 1, s + 10, s - 10];
      if (!two) wr.push(a + b * 10);   // 자리를 섞어 더함 (34 + 5 → 84)
      return { text: a + ' + ' + b, answer: s, nums: [a, b], op: '+', wrongs: wr };
    },
    // 받아내림 없는 두 자리 뺄셈
    C2: function () {
      var a, b, two = Math.random() < 0.6;
      do {
        a = ri(21, 99);
        b = two ? ri(11, a - 10) : ri(1, 8);
      } while ((a % 10) < (b % 10) || a - b < 1);
      var d = a - b;
      return { text: a + ' − ' + b, answer: d, nums: [a, b], op: '-', wrongs: [d + 1, d - 1, d + 10, d - 10, a + b] };
    }
  };

  // 보기 만들기: 정답 + 오답 (count 개). 오답이 0보다 작거나 겹치면 하나 차이 숫자로 채운다
  // 2026-12-11 학년을 바꾸면 답이 100 이상일 수 있어 위쪽 한계를 답에 맞춘다. 글 답(예: 「서울」)은 오답 글에서 고른다
  function makeChoices(p, count) {
    var pool = (p.wrongs || []).slice().sort(function () { return Math.random() - 0.5; });
    if (typeof p.answer !== 'number') {
      var outS = [p.answer];
      pool.forEach(function (w) { if (outS.length < count && w !== undefined && w !== null && w !== '' && outS.indexOf(w) < 0) outS.push(w); });
      return outS.sort(function () { return Math.random() - 0.5; });
    }
    var hi = Math.max(99, Math.ceil(p.answer * 2) + 10), lo = Math.min(0, p.answer - 10), out = [p.answer];
    for (var i = 0; i < pool.length && out.length < count; i++) {
      var w = pool[i];
      if (typeof w === 'number' && w >= lo && w <= hi && out.indexOf(w) < 0) out.push(w);
    }
    for (var k = 1; out.length < count && k < 1000; k++) {
      if (out.indexOf(p.answer + k) < 0 && p.answer + k <= hi) out.push(p.answer + k);
      if (out.length < count && p.answer - k >= lo && out.indexOf(p.answer - k) < 0) out.push(p.answer - k);
    }
    return out.sort(function (x, y) { return x - y; });
  }
  // 식 뒤에 「= ?」를 붙일까 (빈칸·같은 값·크기 비교·글 문제에는 안 붙인다)
  function needsEq(p) { return !(p.noEq || p.cmp || p.op === 'blank+' || /[□=?？]/.test(p.text || '')); }

  /* 2026-12-11 학년 설정(js/curriculum.js 의 questions)에 선생님이 만든 문제 종류를 넣는다 */
  (function () {
    var CQ = (G.CURRICULUM && G.CURRICULUM.questions) || {};
    Object.keys(CQ).forEach(function (code) {
      var d = CQ[code]; if (!d || (!d.make && !(d.list && d.list.length))) return;
      MAKERS[code] = function () {
        var raw;
        try { raw = d.make ? d.make(ri) : d.list[Math.floor(Math.random() * d.list.length)]; } catch (e) { raw = null; }
        if (!raw) raw = { text: '1 + 1', answer: 2 };
        var text = String(raw.text !== undefined ? raw.text : raw.q), ans = raw.answer !== undefined ? raw.answer : raw.a;
        if (typeof ans === 'string' && ans.trim() !== '' && !isNaN(Number(ans))) ans = Number(ans);
        var wr = (raw.wrongs || raw.wrong || []).map(function (w) { return typeof ans === 'number' && typeof w === 'string' && w.trim() !== '' && !isNaN(Number(w)) ? Number(w) : w; });
        var pure = /^[0-9\s+\-−×÷*/().,]+$/.test(text);
        return { text: text, answer: ans, nums: [], op: 'custom', custom: true, noEq: raw.eq ? false : !pure,
          wrongs: wr, hint: raw.hint || d.hint || '천천히 다시 풀어 봐요.' };
      };
    });
  })();

  /* 2026-12-15 4학년판 9차: 최근에 낸 문제 150개를 기억해 두고, 같은 문제(같은 글·같은 답)는 다시 뽑는다.
   * 이 기기에 저장해 두어서 새로 고침을 해도, 다음 시간에 다시 켜도 바로 겹치지 않는다. */
  var RECENT_KEY = '냠냠2_4학년_최근문제', RECENT_MAX = 150, recent = [];
  try { recent = JSON.parse(localStorage.getItem(RECENT_KEY) || '[]') || []; } catch (e) { recent = []; }
  function pkey(p) {
    var t = String(p.text || '') + '|' + JSON.stringify(p.answer === undefined ? '' : p.answer), h = 5381;
    for (var i = 0; i < t.length; i++) h = ((h * 33) ^ t.charCodeAt(i)) >>> 0;
    return h.toString(36);
  }
  function remember(k) {
    recent.push(k); if (recent.length > RECENT_MAX) recent.splice(0, recent.length - RECENT_MAX);
    try { localStorage.setItem(RECENT_KEY, JSON.stringify(recent)); } catch (e) {}
  }
  function make(types, choiceCount) {
    var p, tries = 0, k, best = null, bestAt = 1e9;
    var ok = (types || []).filter(function (t) { return MAKERS[t]; }); if (!ok.length) ok = ['A1'];   // 없는 코드는 건너뛴다 (학년 설정 잘못 적었을 때 멈추지 않게)
    types = ok;
    do {
      var type = types[Math.floor(Math.random() * types.length)];
      p = MAKERS[type]();
      p.type = type; k = pkey(p);
      var at = recent.lastIndexOf(k);   // 2026-12-15 가장 최근에 나온 자리로 본다
      // 2026-12-15 주머니로 틀을 고르게 내는 문제(사각형)는 최근 25문제 안에만 없으면 된다. 150으로 막으면 글이 고정된 문제가 모두 막혀 숫자만 다른 문제만 남았다
      if (at >= 0 && p.bagged && at < recent.length - 25) at = -1;
      if (at < 0) { best = null; break; }
      if (at < bestAt) { best = p; bestAt = at; }   // 모두 최근에 나온 문제면 가장 오래전에 나온 것을 낸다
    } while (++tries < 40);
    if (best) { p = best; k = pkey(p); }
    remember(k);
    p.choices = p.choices || makeChoices(p, choiceCount || CHOICES);
    return p;
  }

  /* 식 고르기 (3-3, 스테이지 8): 「답이 34인 식은?」 보기 3개가 식이다.
   * 오답 식은 같은 유형에서 답이 다르고, 정답과 20 이내로 가까운 것을 고른다 */
  function makePick(types) {
    var p = make(types, CHOICES), exprs = [{ text: p.text, ans: p.answer }], tries = 0;
    while (exprs.length < CHOICES && tries++ < 400) {
      var q = MAKERS[p.type]();
      if (q.answer === p.answer || Math.abs(q.answer - p.answer) > 20) continue;
      if (exprs.some(function (e) { return e.text === q.text || e.ans === q.answer; })) continue;
      exprs.push({ text: q.text, ans: q.answer });
    }
    while (exprs.length < CHOICES) { var r = MAKERS[p.type](); if (r.answer !== p.answer && !exprs.some(function (e) { return e.ans === r.answer; })) exprs.push({ text: r.text, ans: r.answer }); }
    exprs.sort(function () { return Math.random() - 0.5; });
    p.pick = true; p.exprs = exprs;
    return p;
  }


  /* ───────── 2026-12-11 학습지에서 옮긴 고르기 문제 ─────────
   * 크기 비교: 「8 + 8 ○ 7 + 7」 → >, =, < 고르기 (4단원 심화2 3번). 답은 기호, 보기 3개
   * 다른 하나: 「계산 결과가 나머지와 다른 하나는?」 식 4개 중 3개는 답이 같다 (2단원 심화2 1번, 4단원 기본3 7·19번) */
  var PLAIN = ['A1', 'A2', 'A4', 'A5', 'B1', 'B2', 'B3', 'B4'];
  function plainOf(types) { return types.filter(function (t) { return PLAIN.indexOf(t) >= 0; }); }
  function makeCmp(types) {
    var ts = plainOf(types); if (!ts.length) return null;
    var L, R, tries = 0, wantEq = Math.random() < 0.3;
    do {
      L = MAKERS[ts[ri(0, ts.length - 1)]](); R = MAKERS[ts[ri(0, ts.length - 1)]]();
    } while (++tries < 200 && (L.text === R.text || (wantEq ? L.answer !== R.answer : Math.abs(L.answer - R.answer) > 4 || L.answer === R.answer)));
    var ans = L.answer > R.answer ? '>' : L.answer < R.answer ? '<' : '=';
    return { type: 'K', cmp: true, text: L.text + ' ○ ' + R.text, left: L, right: R, answer: ans, nums: [L.answer, R.answer], op: 'cmp',
      choices: ['>', '=', '<'], hint: '왼쪽은 ' + L.answer + ', 오른쪽은 ' + josa(R.answer, '이에요', '예요') + '. 더 큰 쪽으로 입을 벌려요.' };
  }
  function makeOdd(types) {
    var ts = plainOf(types).filter(function (t) { return t !== 'A4'; }); if (!ts.length) return null;   // 10 − □ 는 답마다 식이 하나뿐
    for (var tries = 0; tries < 50; tries++) {
      var t = ts[ri(0, ts.length - 1)], byAns = {};
      for (var i = 0; i < 160; i++) { var q = MAKERS[t](); (byAns[q.answer] = byAns[q.answer] || {})[q.text] = q.answer; }
      var good = Object.keys(byAns).filter(function (a) { return Object.keys(byAns[a]).length >= 3; });
      if (!good.length) continue;
      var a = +good[ri(0, good.length - 1)], same = Object.keys(byAns[a]).sort(function () { return Math.random() - 0.5; }).slice(0, 3);
      var near = Object.keys(byAns).map(Number).filter(function (x) { return x !== a && Math.abs(x - a) <= 2; });
      if (!near.length) continue;
      var b = near[ri(0, near.length - 1)], odd = Object.keys(byAns[b])[0];
      var exprs = same.map(function (x) { return { text: x, ans: a }; }).concat([{ text: odd, ans: b }]).sort(function () { return Math.random() - 0.5; });
      return { type: 'O', odd: true, pick: true, exprs: exprs, answer: b, text: odd, same: a, nums: [], op: 'odd', ask: '계산 결과가 나머지와 <b>다른</b> 하나는?' };
    }
    return null;
  }

  /* ───────── 식 세우기 · 문장제 (2026-11-26, 교과서 2·4·6단원 상황) ─────────
   * 문장제(story): 글을 읽고 답(수)을 구한다. 높은 난이도에서 나온다.
   * 식 세우기(setup): 그림과 짧은 글을 보고 알맞은 식을 보기 3개 중에서 고른다.
   * 상황: add(더 가져옴·첨가) / join(합치기·합병) / take(덜어 냄·제거) / cmp(비교) / three(세 수) / three-(세 수 빼기) / ten(10 만들기) / from10(10에서 빼기)
   * 문제: { type: 'W1'~'W3'(문장제) | 'E1'~'E3'(식 세우기), unit, kind, story, ask, icon, nums, op, answer, wrongs, expr } */
  var SITU = {
    1: [
      { kind: 'three', icon: '🏹', make: function () { var a, b, c; do { a = ri(1, 6); b = ri(1, 6); c = ri(1, 6); } while (a + b + c > 9); return [a, b, c]; },
        story: function (n) { return '투호 놀이를 했어요. 세미는 ' + n[0] + '개, 재현이는 ' + n[1] + '개, 나는 ' + n[2] + '개를 넣었어요.'; }, ask: '모두 몇 개를 넣었나요?' },
      { kind: 'three', icon: '🏹', make: function () { var t = ri(1, 9), c = ri(1, 9); return [t, 10 - t, c]; },
        story: function (n) { return '투호 놀이를 했어요. 세미는 ' + n[0] + '개, 재현이는 ' + n[1] + '개, 나는 ' + n[2] + '개를 넣었어요.'; }, ask: '모두 몇 개를 넣었나요?' },
      { kind: 'three-', icon: '🍪', make: function () { var a, b, c; do { a = ri(5, 9); b = ri(1, 4); c = ri(1, 4); } while (a - b - c < 1); return [a, b, c]; },
        story: function (n) { return '쿠키가 ' + n[0] + '개 있었어요. 내가 ' + n[1] + '개, 동생이 ' + n[2] + '개를 먹었어요.'; }, ask: '남은 쿠키는 몇 개인가요?' },
      { kind: 'ten', icon: '🍬', make: function () { return [ri(1, 9)]; },
        story: function (n) { return '사탕이 ' + n[0] + '개 있어요. 사탕 10개를 모으고 싶어요.'; }, ask: '몇 개가 더 있어야 하나요?' },
      { kind: 'from10', icon: '🎈', make: function () { return [10, ri(1, 9)]; },
        story: function (n) { return '풍선 10개 중에서 ' + n[1] + '개가 터졌어요.'; }, ask: '남은 풍선은 몇 개인가요?' },
      // 2026-12-11 학습지(2단원 심화2 5번): 먹은 것과 남은 것으로 처음 수 구하기
      { kind: 'join', icon: '🥟', make: function () { var a = ri(1, 9); return [a, 10 - a]; },
        story: function (n) { return '만두를 ' + n[0] + '개 먹었더니 ' + n[1] + '개가 남았어요.'; }, ask: '처음에 있던 만두는 몇 개인가요?' },
      { kind: 'three-', icon: '🍬', make: function () { var a, b, c; do { a = ri(6, 9); b = ri(1, 4); c = ri(1, 3); } while (a - b - c < 1); return [a, b, c]; },
        story: function (n) { return '사탕이 ' + n[0] + '개 있었어요. 동생에게 ' + n[1] + '개를 주고, 내가 ' + n[2] + '개를 먹었어요.'; }, ask: '남은 사탕은 몇 개인가요?' }
    ],
    2: [
      { kind: 'add', icon: '🥛', make: function () { var a, b; do { a = ri(3, 9); b = ri(2, 9); } while (a + b < 11); return [a, b]; },
        story: function (n) { return '우유갑이 ' + n[0] + '개 있었는데 ' + n[1] + '개를 더 가져왔어요.'; }, ask: '우유갑은 모두 몇 개인가요?' },
      { kind: 'join', icon: '🍓', icon2: '🍇', make: function () { var a, b; do { a = ri(3, 9); b = ri(2, 9); } while (a + b < 11); return [a, b]; },
        story: function (n) { return '딸기 맛 요구르트가 ' + n[0] + '병, 포도 맛 요구르트가 ' + n[1] + '병 있어요.'; }, ask: '요구르트는 모두 몇 병인가요?' },
      { kind: 'take', icon: '🎴', make: function () { var a, b; do { a = ri(11, 18); b = ri(2, 9); } while (b <= a % 10 || a - b < 2); return [a, b]; },
        story: function (n) { return '딱지가 ' + n[0] + '장 있었는데 ' + n[1] + '장을 잃었어요.'; }, ask: '남은 딱지는 몇 장인가요?' },
      { kind: 'cmp', icon: '🔴', icon2: '🔵', make: function () { var a, b; do { a = ri(11, 18); b = ri(2, 9); } while (b <= a % 10 || a - b < 2); return [a, b]; },
        story: function (n) { return '빨간 구슬은 ' + n[0] + '개, 파란 구슬은 ' + n[1] + '개예요.'; }, ask: '빨간 구슬은 파란 구슬보다 몇 개 더 많나요?' },
      // 2026-12-11 학습지(4단원 심화2 6번·기본3 17번): 처음 수 구하기, 나이 비교
      { kind: 'take', icon: '🔮', make: function () { var a, b; do { a = ri(11, 18); b = ri(2, 9); } while (b <= a % 10 || a - b < 2); return [a, b]; },
        story: function (n) { return '구슬을 ' + n[1] + '개 더 샀더니 모두 ' + n[0] + '개가 되었어요.'; }, ask: '처음에 가지고 있던 구슬은 몇 개인가요?' },
      { kind: 'cmp', icon: '🎂', make: function () { var a, b; do { a = ri(11, 16); b = ri(2, 9); } while (b <= a % 10 || a - b < 2); return [a, b]; },
        story: function (n) { return '언니는 ' + n[0] + '살이고, 동생은 언니보다 ' + n[1] + '살 더 어려요.'; }, ask: '동생은 몇 살인가요?' },
      { kind: 'add', icon: '📚', make: function () { var a, b; do { a = ri(4, 9); b = ri(3, 9); } while (a + b < 11); return [a, b]; },
        story: function (n) { return '지난주에 동화책을 ' + n[0] + '권 읽고, 이번 주에 ' + n[1] + '권을 더 읽었어요.'; }, ask: '모두 몇 권을 읽었나요?' }
    ],
    3: [
      { kind: 'join', icon: '🔮', make: function () { var a, b; do { a = ri(11, 68); b = Math.random() < 0.5 ? ri(1, 8) : ri(10, 30); } while (a % 10 + b % 10 > 9 || a + b > 99); return [a, b]; },
        story: function (n) { return '형은 구슬을 ' + n[0] + '개, 나는 ' + n[1] + '개 가지고 있어요.'; }, ask: '구슬은 모두 몇 개인가요?' },
      { kind: 'add', icon: '🪨', make: function () { var a, b; do { a = ri(20, 60); b = Math.random() < 0.5 ? ri(1, 8) : ri(1, 3) * 10; } while (a % 10 + b % 10 > 9 || a + b > 99); return [a, b]; },
        story: function (n) { return '공깃돌이 ' + n[0] + '개 있었는데 ' + n[1] + '개를 더 가져왔어요.'; }, ask: '공깃돌은 모두 몇 개인가요?' },
      { kind: 'take', icon: '📄', make: function () { var a, b; do { a = ri(21, 89); b = Math.random() < 0.5 ? ri(1, 8) : ri(11, a - 10); } while (a % 10 < b % 10); return [a, b]; },
        story: function (n) { return '색종이 ' + n[0] + '장 중에서 ' + n[1] + '장을 썼어요.'; }, ask: '남은 색종이는 몇 장인가요?' },
      { kind: 'cmp', icon: '🪢', make: function () { var a, b; do { a = ri(30, 89); b = ri(11, a - 10); } while (a % 10 < b % 10); return [a, b]; },
        story: function (n) { return '줄넘기를 나는 ' + n[0] + '번, 친구는 ' + n[1] + '번 했어요.'; }, ask: '나는 친구보다 몇 번 더 많이 했나요?' }
    ]
  };
  // 상황 → 식, 답
  function exprOf(kind, n) {
    if (kind === 'three') return { text: n[0] + ' + ' + n[1] + ' + ' + n[2], ans: n[0] + n[1] + n[2], op: '++' };
    if (kind === 'three-') return { text: n[0] + ' − ' + n[1] + ' − ' + n[2], ans: n[0] - n[1] - n[2], op: '--' };
    if (kind === 'ten') return { text: n[0] + ' + □ = 10', ans: 10 - n[0], op: 'blank+' };
    if (kind === 'from10') return { text: '10 − ' + n[1], ans: 10 - n[1], op: '-' };
    if (kind === 'add' || kind === 'join') return { text: n[0] + ' + ' + n[1], ans: n[0] + n[1], op: '+' };
    return { text: n[0] + ' − ' + n[1], ans: n[0] - n[1], op: '-' };   // take, cmp
  }
  // 식 세우기 오답 식: 덧셈·뺄셈 바꿈, 수 하나 잘못 읽음, 수 하나 빠뜨림 (답이 정답과 달라야 한다)
  function wrongExprs(kind, n) {
    var a = n[0], b = n[1], c = n[2], out = [];
    if (kind === 'three') out = [{ text: a + ' + ' + b + ' − ' + c, ans: a + b - c }, { text: a + ' + ' + b, ans: a + b }, { text: a + ' + ' + c, ans: a + c }, { text: a + ' + ' + b + ' + ' + (c + 1), ans: a + b + c + 1 }];
    else if (kind === 'three-') out = [{ text: a + ' − ' + b + ' + ' + c, ans: a - b + c }, { text: a + ' + ' + b + ' + ' + c, ans: a + b + c }, { text: a + ' − ' + b, ans: a - b }];
    else if (kind === 'ten') out = [{ text: a + ' + 10', ans: a + 10 }, { text: '10 + □ = ' + a, ans: a - 10 }, { text: (a + 1) + ' + □ = 10', ans: 9 - a }];
    else if (kind === 'from10') out = [{ text: '10 + ' + b, ans: 10 + b }, { text: b + ' − 1', ans: b - 1 }, { text: '10 − ' + (b === 9 ? 8 : b + 1), ans: 10 - (b === 9 ? 8 : b + 1) }];
    else if (kind === 'add' || kind === 'join') out = [{ text: Math.max(a, b) + ' − ' + Math.min(a, b), ans: Math.abs(a - b) }, { text: a + ' + ' + (b + 1), ans: a + b + 1 }, { text: (a + 10) + ' + ' + b, ans: a + 10 + b }];
    else out = [{ text: a + ' + ' + b, ans: a + b }, { text: a + ' − ' + (b - 1), ans: a - b + 1 }, { text: (a - 10 > 0 ? a - 10 : a + 1) + ' − ' + b, ans: (a - 10 > 0 ? a - 10 : a + 1) - b }];
    return out;
  }
  function makeWord(unit, mode) {
    var list = SITU[unit] || SITU[1], S = list[Math.floor(Math.random() * list.length)], n = S.make(), e = exprOf(S.kind, n);
    var p = { type: (mode === 'setup' ? 'E' : 'W') + unit, unit: unit, kind: S.kind, word: mode, icon: S.icon, icon2: S.icon2 || null,
      story: S.story(n), ask: S.ask, nums: n.slice(), op: e.op, answer: e.ans, expr: e.text };
    if (S.kind === 'ten') p.nums = [n[0]];
    if (S.kind === 'from10') p.nums = [10, n[1]];
    var w = wrongExprs(S.kind, n);
    p.wrongs = w.map(function (x) { return x.ans; }).concat([e.ans + 1, e.ans - 1, e.ans + 10]);
    p.text = p.story;
    if (mode === 'setup') {
      var exprs = [{ text: e.text, ans: e.ans }];
      // 모자라면 수 하나를 1~2 바꾼 같은 모양의 식으로 채운다 (보기 4개)
      var extra = [];
      [1, -1, 2, -2].forEach(function (d) { for (var i = 0; i < n.length; i++) { if (S.kind === 'from10' && i === 0) continue; var m = n.slice(); m[i] += d; if (m[i] >= 1) extra.push(exprOf(S.kind, m)); } });
      w.sort(function () { return Math.random() - 0.5; }).concat(extra).forEach(function (x) { if (exprs.length < CHOICES && x.ans >= 0 && !exprs.some(function (y) { return y.ans === x.ans || y.text === x.text; })) exprs.push({ text: x.text, ans: x.ans }); });
      exprs.sort(function () { return Math.random() - 0.5; });
      p.setup = true; p.pick = true; p.exprs = exprs;
    }
    p.choices = makeChoices(p, CHOICES);
    return p;
  }

  return { josa: josa, needsEq: needsEq, make: make, makePick: makePick, makeCmp: makeCmp, makeOdd: makeOdd, PLAIN: PLAIN, makeWord: makeWord, exprOf: exprOf, SITU: SITU, MAKERS: MAKERS, makeChoices: makeChoices, TYPES: Object.keys(MAKERS) };
})();

if (typeof module !== 'undefined') module.exports = G.MathGen;

/* ═══════════════════════════════════════════════════════════════
 * 학년·단원 설정 (2026-12-14, 4학년판)
 * 학년이나 단원이 바뀌면 이 파일 하나만 고치면 돼요. 다른 파일은 그대로 둬요.
 * 지금 들어 있는 것은 4학년 2학기 수학 1~6단원: 분수의 덧셈과 뺄셈 · 소수의 덧셈과 뺄셈 · 삼각형 · 사각형 · 꺾은선그래프 · 다각형이에요.
 * 섬은 4개: 분수 → 소수 → 삼각형·사각형·다각형 → 꺾은선그래프 (2026-12-15 14차)
 * 4학년 문제는 js/grade4.js 가 만들어요 (문제 종류 코드는 아래 표). 같은 값이면 모두 정답이에요 (3/9 와 1/3, 8 과 8.00).
 * 쉬움·보통은 보기 고르기, 어려움부터는 답을 직접 써요 (분수는 [자연수] [분자]/[분모] 빈칸). 틀리면 해설이 나오고 2초 뒤에 넘어가요.
 * ═══════════════════════════════════════════════════════════════ */
var G = globalThis.G || (globalThis.G = {});

G.CURRICULUM = {
  name: '4학년 수학 (분수·소수·삼각형·사각형·꺾은선그래프·다각형)',   // 선생님 안내 창에 보이는 이름

  /* 섬(단원). 지도에 이 차례로 보여요. unit 번호(1, 2, 3)는 바꾸지 마세요.
   * stages 에 이미 있는 판 번호(7, 8, 9, 11)를 적으면 그 판을 이 섬으로 옮기고, 적은 차례대로 늘어놓아요. 새 판은 13, 14 … 를 써요 (10은 도전의 탑).
   * 2026-12-15 11차: 삼각형 섬과 사각형 섬을 하나로 합쳤어요 (단원마다 물어볼 것이 적어서). 두 단원 문제가 섞여 나와요. */
  islands: [
    { unit: 1, name: '분수 덧뺄셈', deco: ['🍰', '🌴', '🐙'] },
    { unit: 2, name: '소수 덧뺄셈', deco: ['⛄', '🌵', '🦂'] },
    // 2026-12-15 14차: 다각형 섬도 이 섬에 합쳤어요. 삼각형·사각형·다각형 문제가 섞여 나와요 (섬 4개)
    { unit: 3, name: '삼각형·\u200b사각형·\u200b다각형', deco: ['🔺', '🐝', '👑'], stages: [
        { no: 11, name: '세모네모 궁전', types: ['T1', 'R1', 'V1'], format: 'choice', tip: '변의 길이와 각을 보고 도형의 이름을 맞혀요!' },
        { no: 12, name: '각도 사막', look: 5, types: ['T2', 'R2', 'V3'], format: 'choice', tip: '정다각형은 변의 길이도, 각의 크기도 모두 같아요.' },
        { no: 7 }, { no: 8 },
        { no: 15, name: '벌집 마을', look: 5, types: ['V1', 'V2', 'T1', 'R1'], format: 'choice', tip: '변의 길이와 각의 크기가 모두 같아야 정다각형이에요!' },
        { no: 16, name: '대각선 다리', look: 7, types: ['V2', 'V3', 'T2', 'R2'], format: 'choice', tip: '이웃하지 않는 두 꼭짓점을 이은 선분이 대각선이에요.' },
        { no: 9 } ] },
    { name: '꺾은선그래프', deco: ['📈', '🌡️', '🧇'], stages: [   // 2026-12-15 5단원
        { no: 13, name: '그래프 농장', look: 1, types: ['G1'], format: 'choice', tip: '세로 눈금 한 칸이 얼마인지 먼저 알아봐요!' },
        { no: 14, name: '기온 관측소', look: 4, types: ['G1', 'G2'], format: 'choice', tip: '선이 많이 기울어질수록 많이 변한 거예요.' } ] }
    // 17 다각형 거인은 14차에서 섬에서 뺐어요 (다각형이 3섬으로 들어가서). 번호는 다시 쓰지 마세요
    // 새 섬은 여기에 더해요 (위 줄 끝에 쉼표 , 를 붙이고)
  ],

  /* 처음부터 열린 섬 수. 1 = 처음 여는 기기에서는 첫 섬만 열리고, 섬의 마지막 판을 깨면 다음 섬이 열려요.
   * 4 로 바꾸면 네 섬 모두 처음부터 열려요 (섬 안의 판은 차례대로). 2026-12-15 6 → 1 */
  openIslands: 1,

  /* 숨은 난이도 「재앙」이 열리는 스테이지 번호 (「아주 어려움」 이상으로 깨면).
   * 2026-12-15 14차: 마지막 섬(꺾은선그래프)의 마지막 판 14 기온 관측소. 앞의 번호가 선생님 창에 보여요.
   * 17(예전 다각형 거인)은 이미 그 판으로 재앙을 연 기기를 위해 남겨 둬요. 여러 판을 적으면 그중 하나만 깨도 열려요 */
  disasterStage: [14, 17],

  /* 스테이지(1~9)마다 낼 문제 (11·12 는 위 섬 목록에 있어요)
   *   types : 낼 문제 종류 코드 목록 / format: 4학년 문제는 'choice' 로 두면 돼요 (어려움부터는 저절로 직접 쓰기)
   *   tip   : 스테이지를 시작할 때 잠깐 보이는 말 / name: 스테이지 이름
   * 4학년 문제 종류 (js/grade4.js):
   *   F1 진분수 덧셈 · F2 진분수 뺄셈 · F3 대분수 + 진분수 · F4 대분수 − 진분수 · F5 대분수 + 대분수 · F6 대분수 − 대분수
   *   D1 소수 한 자리 덧뺄셈 · D2 소수 두 자리 덧뺄셈 · D3 자릿수가 다른 소수 덧뺄셈 · D4 자연수 − 소수
   *   W1 소수 문장제 · W2 분수 문장제
   *   T1 삼각형 이름 · T2 삼각형 길이·각도(철사 문제 포함) · R1 사각형 이름 · R2 사각형 둘레·각도(철사 문제 포함)
   *   G1 꺾은선그래프 읽기 · G2 꺾은선그래프 변화·차이 · V1 다각형 이름 · V2 정다각형 찾기·변·꼭짓점·대각선 · V3 정다각형의 변과 각 (□ 채우기·둘레) */
  stages: {
    1:  { name: '분수 과자 숲', types: ['F1', 'F2'], format: 'choice', tip: '분모가 같은 분수는 분자끼리 더하고 빼요!' },
    2:  { name: '분수 바닷속', types: ['F3', 'F4'], format: 'choice', tip: '해파리는 거품 갑옷을 입었어요. 세 번 맞혀야 거품이 터져요!' },
    3:  { name: '분수 문어 대장', types: ['F5', 'F6', 'W2'], format: 'choice', tip: '자연수끼리, 분수끼리 계산해요. 모자라면 자연수에서 1을 빌려 와요!' },
    4:  { name: '소수 눈나라', types: ['D1', 'D2'], format: 'choice', tip: '소수점을 맞추어 계산해요. 눈보라가 불면 친구 하나가 잠깐 얼어요.' },
    5:  { name: '소수 사막', types: ['D3', 'D4'], format: 'choice', tip: '자리가 비면 0이 있다고 생각해요. 모래폭풍이 불면 적이 다른 길로 가요!' },
    6:  { name: '소수 전갈 왕', types: ['D2', 'D3', 'D4', 'W1'], format: 'choice', tip: '보스가 나오면 영웅을 끌어서 빨간 원을 피해요!' },
    7:  { name: '도형 정거장', types: ['R1', 'T1', 'R2', 'T2', 'V2'], format: 'choice', tip: '평행한 변, 직각, 같은 길이의 변을 찾아봐요!' },
    8:  { name: '둘레 놀이공원', types: ['R2', 'T2', 'R1', 'T1', 'V1', 'V3'], format: 'choice', tip: '깜깜해서 친구들이 가까운 적만 봐요. 보너스 문제를 맞히면 조명이 켜져요!' },
    9:  { name: '냠냠 마왕', types: ['F5', 'F6', 'D2', 'D3', 'W1', 'W2', 'T1', 'T2', 'R1', 'R2', 'V1', 'V2', 'V3'], format: 'choice', tip: '마왕은 세 번 변신해요. 마지막에는 5문제를 연속으로 맞혀 마지막 일격!' }
  },

  /* 도전의 탑: from 층부터 types 문제를 더 섞어요 */
  tower: [
    { from: 1,  types: ['F1', 'F2', 'D1', 'D2'] },
    { from: 11, types: ['F3', 'F4', 'D3', 'T1', 'R1'] },
    { from: 21, types: ['F5', 'F6', 'D4', 'W1', 'W2', 'T2', 'R2', 'G1', 'V1', 'V2'] },
    { from: 31, types: ['G2', 'V3'] }
  ],

  wordProblems: false,  // 1학년 덧셈·뺄셈 문장제 (4학년판은 W1·W2 를 써요)
  extraKinds: false,    // 1학년 크기 비교·다른 하나 고르기 (4학년판은 끔)
  octopusTen: false,    // 문어 대장의 「더해서 10 만들기 다리」 (4학년판은 끔)
  plays: [],            // 「만들어요 놀이」 (1학년 놀이라 4학년판은 비움)
  keypadDigits: 3,

  questions: {
  }
};

/* ─────────── 아래는 고치지 마세요: 위 설정을 게임에 적용해요 ─────────── */
(function () {
  var CUR = G.CURRICULUM, C = G.CONFIG;
  if (!CUR || !C || !Array.isArray(C.stages)) return;
  var BUILTIN = C.stages.slice();   // 처음부터 있던 스테이지 (모습을 빌려 온다)
  var TOWER = G.TOWER_NO || 10;
  function warn(t) { try { console.warn('[curriculum.js] ' + t); } catch (e) {} }
  function byNo(no) { for (var i = 0; i < C.stages.length; i++) if (C.stages[i].no === no) return C.stages[i]; return null; }
  function findLook(v) {
    if (v === undefined || v === null || v === '') return null;
    for (var i = 0; i < BUILTIN.length; i++) { var st = BUILTIN[i]; if (st.no === v || String(st.no) === String(v).trim() || st.name === String(v).trim()) return st; }
    warn('모습 「' + v + '」을(를) 찾지 못해 기본 모습을 써요');
    return null;
  }
  // 이미 있는 스테이지의 문제 바꾸기 (stages)
  var S = CUR.stages || {};
  function applyQuiz(st, o) { ['types', 'format', 'tip', 'name'].forEach(function (k) { if (o[k] !== undefined) st[k] = o[k]; }); }
  C.stages.forEach(function (st) { var o = S[st.no]; if (o) applyQuiz(st, o); });

  // 새 섬·새 스테이지 (islands 의 stages)
  var islands = (Array.isArray(CUR.islands) ? CUR.islands : []).filter(function (x) { return x && typeof x === 'object'; });
  var usedNo = {}, usedUnit = { 0: true };
  usedNo[TOWER] = true;
  C.stages.forEach(function (st) { usedNo[st.no] = true; usedUnit[st.unit] = true; });
  islands.forEach(function (x) { if (x.unit !== undefined) usedUnit[x.unit] = true; (x.stages || []).forEach(function (o) { if (o && typeof o.no === 'number' && !byNo(o.no)) usedNo[o.no] = true; }); });
  var nextNo = 12, nextUnit = 5;
  var NORMAL_LOOKS = [1, 2, 4, 5, 11, 7, 8], BOSS_LOOKS = [3, 6, 9], nl = 0, bl = 0;
  var made = {};
  islands.forEach(function (isl) {
    if (isl.unit === undefined || isl.unit === null) { while (usedUnit[nextUnit]) nextUnit++; isl.unit = nextUnit; usedUnit[nextUnit] = true; }
    var list = (Array.isArray(isl.stages) ? isl.stages : []).filter(function (o) { return o && typeof o === 'object'; });
    list.forEach(function (o, k) {
      var old = typeof o.no === 'number' ? byNo(o.no) : null;
      if (old && !made[o.no]) { applyQuiz(old, o); old.unit = isl.unit; return; }   // 이미 있는 스테이지면 문제만 바꾸고 이 섬으로 옮긴다 (2026-12-15)
      var no = o.no;
      if (typeof no !== 'number' || no === TOWER || made[no] || no < 1 || no !== Math.floor(no)) {
        if (no !== undefined) warn('스테이지 번호 ' + no + ' 은(는) 쓸 수 없어서 다른 번호를 붙였어요');
        while (usedNo[nextNo] || made[nextNo]) nextNo++;
        no = nextNo;
      }
      usedNo[no] = true; made[no] = true;
      var isBossSpot = list.length >= 3 && k === list.length - 1;
      var base = findLook(o.look) || byNo(isBossSpot ? BOSS_LOOKS[bl++ % BOSS_LOOKS.length] : NORMAL_LOOKS[nl++ % NORMAL_LOOKS.length]) || BUILTIN[0];
      var st = { no: no, name: String(o.name || ((isl.name || '새 섬') + ' ' + (k + 1))), unit: isl.unit, ready: true, added: true,
        bg: base.bg || base.no, look: base.no, types: ['A1'], format: 'choice' };
      ['path', 'enemies', 'gimmick', 'boss', 'hp', 'minionHp', 'speed'].forEach(function (key) { if (base[key] !== undefined) st[key] = Array.isArray(base[key]) ? base[key].slice() : base[key]; });
      if (o.bg !== undefined) { var b = findLook(o.bg); if (b) st.bg = b.bg || b.no; }
      if (typeof o.path === 'string') st.path = o.path;
      if (Array.isArray(o.enemies)) { var en = o.enemies.filter(function (e) { return G.ENEMIES && G.ENEMIES[e]; }); if (en.length) st.enemies = en; else warn(st.name + ': 적 이름을 찾지 못해 원래 적을 써요'); }
      if (o.gimmick !== undefined) { if (!o.gimmick) delete st.gimmick; else if (['bubble', 'blizzard', 'storm', 'dark'].indexOf(o.gimmick) >= 0) st.gimmick = o.gimmick; }
      if (o.boss !== undefined) {
        if (!o.boss) { delete st.boss; delete st.minionHp; }
        else if (C.boss && C.boss[o.boss] && typeof C.boss[o.boss] === 'object') { if (!st.boss) st.minionHp = st.hp; st.boss = o.boss; }
      }
      if (st.gimmick === 'storm' && st.path !== 'fork') delete st.gimmick;   // 모래폭풍은 갈림길에서만
      ['hp', 'speed', 'minionHp'].forEach(function (key) { if (typeof o[key] === 'number' && o[key] > 0) st[key] = o[key]; });
      if (Array.isArray(o.types) && o.types.length) st.types = o.types.slice();
      if (o.format) st.format = o.format;
      if (o.tip) st.tip = String(o.tip);
      if (o.word !== undefined) st.word = o.word;
      else {   // 1학년 덧셈·뺄셈 코드(A·B·C)만 있으면 그 단원의 식 세우기·문장제, 아니면 없음
        var wu = [];
        st.types.forEach(function (t) { var m = /^([ABC])[0-9]+$/.exec(t); wu.push(m ? 'ABC'.indexOf(m[1]) + 1 : 0); });
        st.word = wu.indexOf(0) >= 0 ? false : wu.filter(function (v, i, a) { return a.indexOf(v) === i; });
      }
      C.stages.push(st);
    });
  });

  C.stages.forEach(function (st) {
    if (!st.types || !st.types.length) return;
    var pt = st.types.every(function (t) { return /^P[0-9]$/.test(t); });   // 규칙 찾기만 있을 때만 규칙 섬 방식
    st.pattern = pt;
  });

  // 섬 차례대로 스테이지를 늘어놓는다 (앞 판을 깨야 다음 판이 열린다). islands 에 없는 섬의 스테이지는 숨긴다
  var order = [];
  islands.forEach(function (x) { if (order.indexOf(x.unit) < 0 && C.stages.some(function (st) { return st.unit === x.unit; })) order.push(x.unit); });
  if (order.length) {
    var out = [];
    // 2026-12-15 섬의 stages 에 적은 판은 적은 차례대로, 나머지는 원래 차례로
    var listed = {};
    islands.forEach(function (x) { (x.stages || []).forEach(function (o, k) { if (o && typeof o.no === 'number') listed[o.no] = k; }); });
    order.forEach(function (u) {
      var inU = C.stages.filter(function (st) { return st.unit === u; });
      inU.sort(function (a, b) { var ka = listed[a.no], kb = listed[b.no]; ka = ka === undefined ? 1e3 + inU.indexOf(a) : ka; kb = kb === undefined ? 1e3 + inU.indexOf(b) : kb; return ka - kb; });
      Array.prototype.push.apply(out, inU);
    });
    C.stages.forEach(function (st) { if (out.indexOf(st) < 0) { st.ready = false; out.push(st); } });
    C.stages.length = 0; Array.prototype.push.apply(C.stages, out);
  }

  // 재앙이 열리는 판, 도전 영역이 열리는 판: 없거나 숨긴 판이면 알맞은 판으로
  function live(no) { var st = byNo(no); return !!(st && st.ready); }
  var ready = C.stages.filter(function (st) { return st.ready; });
  if (CUR.disasterStage !== undefined) C.disasterStage = CUR.disasterStage;
  if (typeof CUR.openIslands === 'number' && CUR.openIslands >= 0) C.openIslands = Math.floor(CUR.openIslands);
  var dsAll = Array.isArray(C.disasterStage) ? C.disasterStage : [C.disasterStage], ds = dsAll.filter(live);
  C.disasterKeep = dsAll.filter(function (no) { return !live(no); });   // 2026-12-15 14차: 지도에서 빠진 판(17)으로 이미 연 재앙도 그대로 (ui.js disasterEarned)
  if (!ds.length && ready.length) { var bosses = ready.filter(function (st) { return st.boss; }); ds = [(bosses[bosses.length - 1] || ready[ready.length - 1]).no]; }
  if (ds.length) C.disasterStage = ds.length === 1 ? ds[0] : ds;
  if (CUR.challengeUnlock !== undefined) C.challengeUnlock = CUR.challengeUnlock;
  if (!live(C.challengeUnlock) && ready.length) { var first = ready.filter(function (st) { return st.unit === ready[0].unit; }); C.challengeUnlock = first[first.length - 1].no; }

  if (CUR.extraKinds === false) C.extraKinds = null;
  if (Array.isArray(CUR.plays) && C.plays) C.plays = C.plays.filter(function (p) { return CUR.plays.indexOf(p.key) >= 0; });
})();

/* 화면과 흐름 (PRD 4, 5, 9, 11장)
 * 시작 → 스테이지 고르기 → 준비(문제·뽑기·배치) → 웨이브 → 웨이브 사이 문제 → … → (마무리 문제) → 결과 */
var G = globalThis.G || (globalThis.G = {});

G.UI = (function () {
  var C = G.CONFIG, Col = G.Collection, Bt = G.Battle, Ch = G.Challenge;
  var A = { mode: 'title', paused: false, selectedSlot: -1, t: 0 };
  var DEV = false;   // 2026-12-11 개발용 스위치. true 면 모든 판·재앙·아크메이지가 누구에게나 열린다 (학생용으로 올릴 때는 꼭 false)

  function $(id) { return document.getElementById(id); }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; }
  function img(src, cls, w, h) { var i = el('img', 'pix ' + (cls || '')); i.src = src; i.alt = ''; if (w) i.width = w; if (h) i.height = h; return i; }
  function charURL(id) { return G.Pixel.toURL(G.CharArt.key() + '캐릭터/' + id, G.CharArt.sprite(id)); }
  function shadowURL(id) { return G.Pixel.toURL(G.CharArt.key() + '그림자/' + id, G.CharArt.shadow(id)); }

  /* ───────── 저장 ───────── */
  function load(k, d) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }
  function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } }
  function saveAll() { save('냠냠2_4학년_도감', A.book); save('냠냠2_4학년_진행', A.progress); save('냠냠2_4학년_설정', A.settings); }

  /* ───────── 이어 하기 (2026-11-27) ─────────
   * 준비 화면에서 무언가 바뀔 때마다(문제·뽑기·합성·상점) 그 판을 저장한다. 창을 닫거나 새로고침해도
   * 처음 화면 「이어 하기」로 그 준비 화면부터 다시 한다(전투 도중이었으면 그 웨이브를 시작하기 전으로).
   * 튜토리얼·탑은 저장하지 않는다. 판이 끝나거나(이기든 지든) 「스테이지 나가기」·새 판을 시작하면 지운다 */
  var RESUME_KEY = '냠냠2_4학년_이어하기';
  var B_KEEP = ['wave', 'plannedReal', 'prevPlanned', 'progress', 'life', 'lifeLost', 'kills', 'escaped', 'turboCoins', 'heroHits', 'time', 'carry', 'carryMul', 'boss', 'legs', 'hero', 'pips', 'combo'];
  function saveResume() {
    if (A.mode !== 'prep' || !A.B || !A.run || A.tutorial || A.tower || A.resuming) return;
    var b = {}; B_KEEP.forEach(function (k) { if (A.B[k] !== undefined && A.B[k] !== null) b[k] = A.B[k]; });
    var q = A.quiz || {};
    save(RESUME_KEY, { v: 1, at: Date.now(), stageNo: A.stageNo, heroId: A.heroId, diffKey: A.diffKey, run: A.run, B: b,
      kind: q.kind, left: q.left, attempts: q.attempts, wavesDone: A.wavesDone, realBattle: A.realBattle, retried: A.retried, diffMin: A.diffMin });
  }
  function clearResume() { try { localStorage.removeItem(RESUME_KEY); } catch (e) { } }
  function getResume() {
    var r = load(RESUME_KEY, null);
    if (r && C.onlyStages && !DEV && C.onlyStages.indexOf(r.stageNo) < 0) return null;
    if (r && C.playIslands && !DEV && G.stageByNo(r.stageNo) && C.playIslands.indexOf(G.stageByNo(r.stageNo).unit) < 0) return null;   // 잠근 섬의 판은 이어 하기도 막는다   // 정한 판만 하는 날: 다른 판은 이어 하기도 막는다
    return r && r.v === 1 && r.run && r.B && G.stageByNo(r.stageNo) && G.stageByNo(r.stageNo).ready && C.heroes[r.heroId] && G.difficultyByKey(r.diffKey) ? r : null;
  }
  function resumeLabel(r) {
    var w = r.kind === 'prep' ? '처음 준비' : r.kind === 'boss' ? '보스 앞' : r.kind === 'retry' ? '보스 다시 도전' : r.kind === 'final' ? '마무리 문제' : '웨이브 ' + r.wavesDone + ' 끝';
    return G.stageByNo(r.stageNo).name + ' · ' + w;
  }
  function refreshResumeBtn() {
    var r = getResume(), b = $('btn-resume'); if (!b) return;
    // 2026-11-27 단추는 언제나 보인다. 저장된 판이 없으면 흐리게 + 「이어 할 판이 없어요」
    b.classList.remove('hidden'); b.classList.toggle('locked', !r);
    $('resume-info').textContent = r ? resumeLabel(r) : '이어 할 판이 없어요';
  }
  function resumeStage() {
    var r = getResume(); if (!r) { refreshResumeBtn(); toast('판을 하다가 창을 닫으면 여기서 이어서 할 수 있어요. 「시작하기」로 섬을 골라요!', 3200); return; }
    try { startStage(r.stageNo, r.heroId, r.diffKey, r); }
    catch (e) { clearResume(); A.resuming = false; toast('이어 할 판을 찾지 못했어요. 섬을 골라 새로 해요!', 3000); goMap(); }
  }

  /* ───────── 화면 바꾸기 ───────── */
  function show(id) {
    Array.prototype.forEach.call(document.querySelectorAll('.screen'), function (s) { s.classList.toggle('on', s.id === id); });
    // 2026-11-26 배경 음악: 전투·보스전·나머지 화면마다 곡이 다르다
    if (G.Music) G.Music.play(id === 'scr-battle' ? (A.B && A.B.bossPhase ? 'boss' : 'battle') : 'calm');
  }
  function refreshMusic() {
    var on = A.settings.music !== false, b = $('btn-music');
    if (G.Music) G.Music.setOn(on);
    if (b) { b.textContent = on ? '🎵 음악 켜짐' : '🔇 음악 꺼짐'; b.classList.toggle('off', !on); }
  }
  function toggleMusic() { A.settings.music = A.settings.music === false; saveAll(); if (G.Music) G.Music.unlock(); refreshMusic(); }
  /* 2026-12-10 효과음 (음악과 따로 켜고 끈다. 설정 sfx) */
  function sfx(name, v) { if (G.Music && G.Music.fx) G.Music.fx(name, v); }
  function refreshSfx() {
    var on = A.settings.sfx !== false, b = $('btn-sfx');
    if (G.Music && G.Music.setFx) G.Music.setFx(on);
    if (b) { b.textContent = on ? '🔔 효과음 켜짐' : '🔕 효과음 꺼짐'; b.classList.toggle('off', !on); }
  }
  function toggleSfx() { A.settings.sfx = A.settings.sfx === false; saveAll(); if (G.Music) G.Music.unlock(); refreshSfx(); sfx('right'); }
  /* 2026-12-10 연속 정답 연출: 3·5·7·10연속 … 화면 가운데 큰 글씨 + 반짝이가 튄다 */
  function comboPop(n) {
    var big = el('div', 'combo-pop' + (n >= 10 ? ' mega' : n >= 5 ? ' super' : ''), (n >= 10 ? '🌈 ' : n >= 5 ? '⚡ ' : '🔥 ') + n + '연속 정답!');
    $('fx').appendChild(big); setTimeout(function () { big.remove(); }, 1000);
    confetti(n >= 10 ? 26 : n >= 5 ? 18 : 10, 480, 92);
    sfx('combo', n);
  }
  // 반짝이 조각: x, y(게임 좌표)에서 사방으로 튀어 떨어진다
  function confetti(count, x, y, pieces) {
    var P = pieces || ['⭐', '✨', '🎉', '💛', '🌟', '🎊'], fx = $('fx');
    for (var i = 0; i < count; i++) {
      var c = el('span', 'confetti', P[i % P.length]), a = Math.random() * Math.PI * 2, d = 120 + Math.random() * 220;
      c.style.left = x + 'px'; c.style.top = y + 'px';
      c.style.setProperty('--dx', Math.cos(a) * d + 'px'); c.style.setProperty('--dy', (Math.sin(a) * d * 0.6 + 140) + 'px');
      c.style.setProperty('--rot', (Math.random() * 720 - 360) + 'deg'); c.style.animationDelay = (Math.random() * 0.15) + 's';
      fx.appendChild(c); (function (cc) { setTimeout(function () { cc.remove(); }, 1500); })(c);
    }
  }
  function toast(text, ms) {
    var t = $('toast'); t.textContent = text; t.classList.remove('hidden'); toast.at = performance.now();
    t.classList.toggle('low', A.mode === 'prep');   // 2026-12-14 준비 화면: 문제 칸·자판을 가리지 않게 아래 출전 칸 위에 띄운다
    clearTimeout(toast.tm); toast.tm = setTimeout(function () { t.classList.add('hidden'); }, ms || 1800);
  }
  function floatText(x, y, text, cls) {
    var f = el('div', 'float-text ' + (cls || ''), text); f.style.left = x + 'px'; f.style.top = y + 'px';
    $('fx').appendChild(f); setTimeout(function () { f.remove(); }, 1000);
  }
  function nudgeBtns(box) {   // 2026-12-14 창 밖을 누르면 눌러야 할 단추가 흔들린다
    Array.prototype.forEach.call(box.querySelectorAll('.btns .btn, .btn.must'), function (b) { b.classList.remove('nudge'); void b.offsetWidth; b.classList.add('nudge'); });
  }
  function overlay(node) { var o = $('overlay'); o.onclick = function (e) { if (e.target === o) nudgeBtns(o); }; o.innerHTML = ''; o.appendChild(node); o.classList.remove('hidden'); $('toast').classList.add('hidden'); }   // 창이 뜨면 남아 있던 알림 글은 지운다 (창 제목을 가리지 않게)
  function closeOverlay() { $('overlay').onclick = null; $('overlay').classList.add('hidden'); $('overlay').innerHTML = ''; }
  function dialog(title, text, buttons) {
    var d = el('div', 'dialog'); d.appendChild(el('h2', '', title)); if (text) d.appendChild(el('p', '', text));
    var bs = el('div', 'btns');
    buttons.forEach(function (b) { var x = el('button', 'btn big ' + (b.cls || 'green'), b.text); x.onclick = b.fn; bs.appendChild(x); });
    d.appendChild(bs); overlay(d); return d;
  }

  /* ───────── 시작 화면 ───────── */
  function goTitle() {
    A.mode = 'title'; A.B = null; A.tower = null; show('scr-title'); closeOverlay(); refreshResumeBtn();
    $('btn-challenge').classList.toggle('locked', !challengeOpen());
    var TL = Bt.LAYOUTS.loop(); G.Render.drawBackground(1, { paths: TL.paths, slots: [], hero: null }); G.Render.clear();   // 제목 화면에는 받침을 그리지 않는다
    var box = $('title-heroes'); box.innerHTML = '';
    ['n1', 'n9', 'e5', 'u2', 'n11', 'e2', 'l2'].forEach(function (id, i) {
      var im = img(charURL(id), '', 112, 112); im.style.left = (i * 132 + 10) + 'px'; im.style.animationDelay = (i * 0.15) + 's'; box.appendChild(im);
    });
  }

  /* ───────── 캐릭터 모습 고르기 (2026-12-15) ─────────
   * 처음 「시작하기」(이어 할 판이 있으면 「이어 하기」, 「도전 영역」도)를 누를 때 한 번만 묻는다.
   * 「귀여운 캐릭터」 = 1학년판과 같은 그림, 「어른 캐릭터」 = 4학년 그림. 고른 것은 G.CharArt가 이 기기에 저장한다.
   * 선생님 모드 「처음처럼 되돌리기」와 「게임 초기화」도 이 선택은 지우지 않는다 (한 번 정하면 되돌릴 수 없다) */
  function withCharStyle(next) {
    if (G.CharArt.style()) { next(); return; }
    var d = el('div', 'dialog style-pick');
    d.appendChild(el('h2', '', '어떤 캐릭터로 할까요?'));
    var row = el('div', 'style-cards');
    [['cute', '귀여운 캐릭터', G.CharArt.cute, '귀여운'], ['adult', '어른 캐릭터', G.CharArt.adult, '']].forEach(function (o) {
      var c = el('button', 'style-card');
      var pics = el('div', 'style-pics');
      ['n1', 'e5', 'l2'].forEach(function (id) { pics.appendChild(img(G.Pixel.toURL(o[3] + '캐릭터/' + id, o[2].sprite(id)), '', 96, 96)); });
      c.appendChild(pics); c.appendChild(el('div', 'style-name', o[1]));
      c.onclick = function () { confirmStyle(o[0], o[1], next); };
      row.appendChild(c);
    });
    d.appendChild(row);
    d.appendChild(el('p', 'style-warn', '⚠️ 한 번 설정하면 되돌릴 수 없습니다.'));
    overlay(d);
  }
  function confirmStyle(s, name, next) {
    dialog('「' + name + '」로 정할까요?', '⚠️ 한 번 설정하면 되돌릴 수 없습니다.', [
      { text: '네, 정할게요', cls: 'orange', fn: function () { G.CharArt.setStyle(s); goTitle(); next(); } },
      { text: '다시 고를래요', cls: 'green', fn: function () { withCharStyle(next); } }
    ]);
  }

  /* ───────── 상점 (2026-11-27) ─────────
   * 지갑 코인(판을 깨면 남은 냠냠 코인 + 보너스)으로 강화·배속을 산다. 강화는 3단계까지.
   * 2026-11-27 처음 화면이 아니라 준비 화면 뽑기 칸에 있다. 사면 바로 세진다 */
  function shopLevel(key) { return (A.progress.shop && A.progress.shop[key]) || 0; }
  // 무기 이름 옆 강화 단계: 사면 「검」, 강화하면 「검 +1」…
  function shopTitle(it, lv) { return it.name + (!it.speed && lv > 1 ? ' +' + (lv - 1) : ''); }
  function openShop() {
    if (!A.run) return;
    var d = el('div', 'dialog shop-dialog');
    var head = el('div', 'shop-head'); head.appendChild(el('h2', '', '🛒 상점'));
    head.appendChild(el('div', 'shop-wallet', '🪙 ' + A.run.coins));
    var close = el('button', 'btn small green shop-close', '닫기'); close.onclick = function () { closeOverlay(); refreshPrep(); };
    head.appendChild(close);
    d.appendChild(head);
    d.appendChild(el('p', 'shop-note', '뽑기와 같은 코인으로 사요. 산 무기는 「강화」로 +1, +2, +3까지 세져요. 산 것은 계속 남아요.'));
    var grid = el('div', 'shop-grid');
    C.shop.forEach(function (it) {
      var lv = shopLevel(it.key), max = it.prices.length, gift = it.speed && teacherSpeed(it.key) && !lv, done = lv >= max || gift;   // gift: 선생님이 열어 줌
      var price = done ? 0 : it.prices[lv], can = !done && A.run.coins >= price;
      var c = el('div', 'shop-card' + (done ? ' done' : '') + (lv ? ' owned' : ''));
      var top = el('div', 'shop-top'); top.appendChild(el('span', 'shop-icon', it.icon)); top.appendChild(el('span', 'shop-name', shopTitle(it, lv))); c.appendChild(top);
      c.appendChild(el('div', 'shop-desc', it.desc + (it.speed ? '' : ' +' + Math.round((it.lvBonus.atk || it.lvBonus.speed) * 100) + '%씩')));
      if (!it.speed) {   // 강화 칸: 산 것 1칸 + 강화 3칸
        var dots = el('div', 'shop-lv');
        for (var i = 0; i < max; i++) dots.appendChild(el('span', i < lv ? 'on' : '', i === 0 ? '■' : '+' + i));
        c.appendChild(dots);
      }
      var label = done ? (gift ? '선생님 선물 ✔' : it.speed ? '샀어요 ✔' : '+3 최고 ✔') : (lv === 0 ? '사기' : '강화 +' + lv) + ' 🪙' + price;
      var b = el('button', 'btn small ' + (done ? 'white' : can ? (lv ? 'orange' : 'green') : 'white'), label);
      b.disabled = done;
      b.onclick = function () {
        if (!can) { toast('코인이 ' + (price - A.run.coins) + '개 모자라요! 문제를 풀어 모아요.'); return; }
        A.run.coins -= price; A.progress.shop = A.progress.shop || {}; A.progress.shop[it.key] = lv + 1; saveAll(); sfx('buy');
        if (A.B) { A.B.shop = A.progress.shop; A.B.heroSt = Bt.heroStats(A.progress.shop); Bt.setLineup(A.B, Col.lineup(A.run)); }   // 지금 판에도 바로
        refreshCoins(); openShop();
        toast(it.speed ? it.name + '을 샀어요! 전투 중 ▶▶ 단추로 바꿔요.' : lv === 0 ? it.name + '을 샀어요! 이제 「강화」로 더 세게 할 수 있어요.' : shopTitle(it, lv + 1) + ' 강화 성공! 친구들이 바로 세졌어요.', 2600);
      };
      c.appendChild(b); grid.appendChild(c);
    });
    d.appendChild(grid);
    overlay(d);
  }

  /* ───────── 선생님 모드 (2026-11-27, 비밀번호 teacherPassword) ───────── */
  /* 선생님 모드 (2026-11-27 세부 설정): 스테이지 하나하나, 배속 하나하나, 그 밖의 숨은 것을 따로 켜고 끈다.
   * 저장: progress.openStages {스테이지 번호: true}, teacherSpeeds {speed2·speed25·speed3: true}, secretArch, disasterOpen, challengeOpen.
   * 히든 캐릭터는 도감(book.found)에 바로 넣고 뺀다. 예전 allOpen(모두 열기)·teacher3x(3배속)도 그대로 읽는다 */
  function teacherSpeed(key) { var P = A.progress; return !!((P.teacherSpeeds && P.teacherSpeeds[key]) || (key === 'speed3' && P.teacher3x)); }
  function subLabel(st) { var list = islandStages(st.unit); return (ISLAND_ORDER.indexOf(st.unit) + 1) + '-' + (list.indexOf(st) + 1); }
  /* 2026-12-14 선생님 모드를 큰 단추 8개로 (Nak 요청: 처음 보는 선생님도 바로 알게). 단추를 누르면 그 일만 하는 작은 창이 뜬다.
   * 여기서 바꾼 것은 모두 이 기기에만 저장된다. 히든 캐릭터 켜고 끄기는 「캐릭터 주기」로 옮겼다 */
  function openTeacher() {
    var d = el('div', 'dialog teacher-dialog t-home-dialog');
    d.appendChild(el('h2', '', '👩‍🏫 선생님 모드'));
    d.appendChild(el('p', 't-note', '하고 싶은 것을 눌러요. 여기서 바꾼 것은 이 기기에만 저장돼요.'));
    var grid = el('div', 't-home');
    [['🗺️', '스테이지 열기', '잠긴 판을 바로 열어요', openTStages],
      ['🎁', '캐릭터 주기', '원하는 캐릭터를 줘요', openGiftPicker],
      ['🪙', '코인 주기', '다음 판에 코인을 더 줘요', openTCoins],
      ['⏩', '빠르게 하기', '2.5배·3배·4배속을 열어요', openTSpeeds],
      ['⭐', '특별한 것 열기', '숨은 영웅·가장 어려운 난이도', openTSpecial],
      ['🔒', '처음처럼 되돌리기', '선생님이 연 것을 모두 닫아요', openTReset],
      ['📘', '다른 학년으로', 'AI로 문제를 바꾸는 방법', openTeacherGuide],
      ['🔑', '비밀번호 바꾸기', '이 기기의 선생님 번호', openPwChange]].forEach(function (t) {
      var b = el('button', 't-tile');
      b.appendChild(el('span', 't-ico', t[0])); b.appendChild(el('b', '', t[1])); b.appendChild(el('small', '', t[2]));
      b.onclick = t[3]; grid.appendChild(b);
    });
    d.appendChild(grid);
    var close = el('button', 'btn big green', '닫기'); close.onclick = function () { closeOverlay(); goTitle(); };
    var bs = el('div', 'btns'); bs.appendChild(close); d.appendChild(bs);
    overlay(d);
  }
  /* 선생님 모드 작은 창 하나 (제목·한 줄 설명·내용·「← 선생님 모드」) */
  function tPage(title, note) {
    var d = el('div', 'dialog teacher-dialog t-page');
    d.appendChild(el('h2', '', title)); if (note) d.appendChild(el('p', 't-note', note));
    d.finish = function () { var bs = el('div', 'btns'), back = el('button', 'btn big green', '← 선생님 모드'); back.onclick = openTeacher; bs.appendChild(back); d.appendChild(bs); overlay(d); };
    return d;
  }
  /* 열고 닫는 단추: 열림(초록 ✔) / 닫힘(흰색). natural 이면 학생이 이미 연 것이라 누를 필요가 없다 */
  function tToggle(label, get, set, natural) {
    var b = el('button', 'btn small t-chip');
    function paint() {
      var nat = natural && natural() && !get(), on = get() || nat;
      b.className = 'btn small t-chip ' + (on ? 'green' : 'white') + (nat ? ' natural' : '');
      b.innerHTML = ''; b.appendChild(el('b', '', label));
      b.appendChild(el('small', '', nat ? '이미 열림' : on ? '✔ 열림' : '닫힘'));
      b.disabled = !!nat;
    }
    b.onclick = function () { set(!get()); saveAll(); paint(); };
    b.paint = paint; paint(); return b;
  }
  function openTStages() {
    var P = A.progress, d = tPage('🗺️ 스테이지 열기', '누르면 열리고, 다시 누르면 닫혀요.');
    var chips = [];
    var allRow = el('div', 't-chips');
    var all = tToggle('모든 판 열기', function () { return !!P.allOpen; }, function (v) { P.allOpen = v; chips.forEach(function (c) { c.paint(); }); });
    allRow.appendChild(all); d.appendChild(allRow);
    ISLAND_ORDER.forEach(function (u) {
      var sec = el('div', 't-sec t-island'); sec.appendChild(el('div', 't-title', ISLAND_NAME[u] || ('섬 ' + u)));
      var row = el('div', 't-chips');
      islandStages(u).forEach(function (st) {
        var c = tToggle(subLabel(st) + ' ' + st.name,
          function () { return !!P.allOpen || !!(P.openStages && P.openStages[st.no]); },
          function (v) { if (P.allOpen && !v) { toast('「모든 판 열기」를 먼저 눌러 닫아요'); return; } P.openStages = P.openStages || {}; if (v) P.openStages[st.no] = true; else delete P.openStages[st.no]; },
          function () { return stageOpen(st, true); });
        chips.push(c); row.appendChild(c);
      });
      sec.appendChild(row); d.appendChild(sec);
    });
    d.finish();
  }
  function openTSpeeds() {
    var P = A.progress, d = tPage('⏩ 빠르게 하기', '2배속까지는 처음부터 쓸 수 있어요. 아래를 열면 상점에서 사지 않아도 전투 중 ▶▶ 단추로 쓸 수 있어요.');
    var row = el('div', 't-chips t-center');
    C.speeds.filter(function (sp) { return sp.shop; }).forEach(function (sp) {
      row.appendChild(tToggle(sp.name, function () { return teacherSpeed(sp.shop); },
        function (v) { P.teacherSpeeds = P.teacherSpeeds || {}; P.teacherSpeeds[sp.shop] = v; if (sp.shop === 'speed3') P.teacher3x = v; },
        function () { return owned(sp.shop); }));
    });
    d.appendChild(row); d.finish();
  }
  function openTSpecial() {
    var P = A.progress, d = tPage('⭐ 특별한 것 열기', '누르면 열리고, 다시 누르면 닫혀요.');
    [['숨은 영웅 「아크메이지」', '영웅 고르는 곳에 나와요', function () { return !!P.secretArch; }, function (v) { P.secretArch = v; if (!v && A.settings.hero === 'arch') A.settings.hero = 'mage'; }],
      ['가장 어려운 난이도 「재앙」', '난이도 고르는 곳에 나와요 (원래는 ' + subLabel(G.stageByNo(disasterStages()[0])) + '을 「아주 어려움」으로 깨면 열려요)', function () { return !!P.disasterOpen; }, function (v) { P.disasterOpen = v; }, disasterEarned],
      ['도전 영역', '처음 화면 「도전 영역」 (원래는 ' + subLabel(G.stageByNo(C.challengeUnlock)) + '을 깨면 열려요)', function () { return !!P.challengeOpen; }, function (v) { P.challengeOpen = v; }, function () { return !!P.stars[C.challengeUnlock]; }]
    ].forEach(function (t) {
      var row = el('div', 't-chips t-line');
      row.appendChild(tToggle(t[0], t[2], t[3], t[4])); row.appendChild(el('span', 't-note t-inline', t[1]));
      d.appendChild(row);
    });
    d.finish();
  }
  function openTCoins() {
    var P = A.progress, d = tPage('🪙 코인 주기', '학생이 다음 판을 시작하면 코인이 한꺼번에 들어가요.');
    var row = el('div', 't-chips t-center'), note = el('p', 't-coin-note');
    function paint() { var n = P.tCoins || 0; note.textContent = n ? '다음 판에 들어갈 코인: ' + n + '개' : '아직 준 코인이 없어요.'; }
    (C.teacherCoins || [30, 100, 300]).forEach(function (n) {
      var b = el('button', 'btn yellow t-coin', '🪙 +' + n);
      b.onclick = function () { P.tCoins = Math.min(99999, (P.tCoins || 0) + n); saveAll(); paint(); toast('코인 ' + n + '개를 줬어요!'); };
      row.appendChild(b);
    });
    var z = el('button', 'btn white t-coin', '준 코인 취소'); z.onclick = function () { P.tCoins = 0; saveAll(); paint(); };
    row.appendChild(z); d.appendChild(row); d.appendChild(note); paint(); d.finish();
  }
  function openTReset() {
    var P = A.progress;
    dialog('🔒 처음처럼 되돌릴까요?', '선생님이 연 판, 빠르게 하기, 특별한 것을 모두 닫아요. 학생이 스스로 깬 판과 준 캐릭터·코인은 그대로예요.', [
      { text: '되돌리기', cls: 'orange', fn: function () {
        ['allOpen', 'openStages', 'teacherSpeeds', 'teacher3x', 'secretArch', 'disasterOpen', 'challengeOpen'].forEach(function (k) { delete P[k]; });
        if (A.settings.hero === 'arch') A.settings.hero = 'mage';
        saveAll(); openTeacher(); toast('이 기기는 이제 학생 화면과 같아요.');
      } },
      { text: '아니요', cls: 'green', fn: openTeacher }
    ]);
  }
  /* 선물한 친구가 몇 명 기다리는지 */
  function giftSummary() {
    var T = A.progress.team, n = 0;
    if (T) (T.slots || []).concat(T.bench || []).forEach(function (e) { if (e && typeof e === 'object' && e.gift) n++; });
    return n ? '준 캐릭터 ' + n + '명이 다음 판부터 함께 싸워요.' : '';
  }
  /* 친구 고르는 창: 등급별로 모든 친구. 레전더리는 별(1~3성)도 고른다 */
  function openGiftPicker() {
    var d = el('div', 'dialog teacher-dialog gift-picker');
    d.appendChild(el('h2', '', '🎁 어떤 캐릭터를 줄까요?'));
    d.appendChild(el('p', 't-note', '누르면 바로 줘요. 다음 판부터 함께 싸워요.' + (giftSummary() ? ' ' + giftSummary() : '')));
    C.grades.forEach(function (g) {
      var sec = el('div', 't-sec'), head = el('div', 't-title', g.name + (g.key === 'legendary' ? ' (별을 골라요)' : g.key === 'hidden' ? ' (별 없음)' : ''));
      sec.appendChild(head); var row = el('div', 'gift-row');
      G.charsOfGrade(g.key).forEach(function (ch) {
        var b = el('button', 'gift-cell'); b.style.borderColor = g.dark; b.style.background = g.light;
        b.appendChild(img(charURL(ch.id), '', 56, 56)); b.appendChild(el('div', 'gc-name', ch.name));
        b.onclick = function () {
          if (!Col.hasStars(ch.id)) { giveFriend(ch.id, 1); return; }
          var btns = [];
          for (var k = 1; k <= Col.maxStar(); k++) (function (k) { btns.push({ text: new Array(k + 1).join('★') + ' ' + k + '성', cls: k === Col.maxStar() ? 'yellow' : 'sky', fn: function () { giveFriend(ch.id, k); } }); })(k);
          btns.push({ text: '돌아가기', cls: 'white', fn: openGiftPicker });
          dialog(ch.name + ' 몇 성으로 줄까요?', '별이 많을수록 세요. 3성은 히든 캐릭터만큼 세요.', btns);
        };
        row.appendChild(b);
      });
      sec.appendChild(row); d.appendChild(sec);
    });
    var back = el('button', 'btn big green', '← 선생님 모드'); back.onclick = openTeacher;
    var bs = el('div', 'btns'); bs.appendChild(back); d.appendChild(bs);
    overlay(d);
  }
  /* 친구 하나를 선물한다: 도감 + 다음 판 친구(progress.team) + 이어 하는 판(있으면) */
  function giveFriend(id, star) {
    var ch = G.charById(id), P = A.progress;
    star = Col.hasStars(id) ? Math.max(1, Math.min(Col.maxStar(), star || 1)) : 1;
    A.book.found[id] = true; A.book.count[id] = (A.book.count[id] || 0) + 1;
    if (Col.hasStars(id)) Col.noteStar(A.book, id, star);
    var entry = { id: id, gift: true }; if (star > 1) entry.star = star;
    var T = P.team || (P.team = { slots: [], bench: [] }); T.slots = T.slots || []; T.bench = T.bench || [];
    var room = C.slots + (P.rewards && P.rewards.slot9 ? C.extraSlots : 0), at = -1;
    for (var i = 0; i < room; i++) if (!T.slots[i]) { at = i; break; }
    var placed = true;
    if (at >= 0) { while (T.slots.length < at) T.slots.push(null); T.slots[at] = entry; }
    else if (T.bench.length < C.bench) T.bench.push(entry);
    else placed = false;
    // 이어 하는 판이 있으면 그 판에도 바로 넣는다 (그 판을 깨면 그대로 이어 간다)
    var r = getResume();
    if (r && placed) {
      var uid = 1; r.run.roster.forEach(function (u) { if (u.uid >= uid) uid = u.uid + 1; });
      var u = { uid: uid, id: id, gift: true }; if (star > 1) u.star = star;
      r.run.roster.push(u); var e = r.run.slots.indexOf(null); if (e >= 0) r.run.slots[e] = uid;
      save(RESUME_KEY, r);
    }
    Ch.record(P, A.book, {}); saveAll();
    dialog(placed ? '🎁 줬어요!' : '도감에만 넣었어요', placed
      ? ch.name + (star > 1 ? ' (' + star + '성)' : '') + '을(를) 줬어요. 다음 판부터 함께 싸워요.'
      : ch.name + '을(를) 도감에 넣었어요. 함께 다니는 캐릭터 자리가 가득 차서 판에는 못 들어갔어요.',
      [{ text: '더 주기', cls: 'sky', fn: openGiftPicker }, { text: '← 선생님 모드', cls: 'green', fn: openTeacher }]);
  }
  /* 2026-12-11 선생님 안내: 학년·단원에 맞게 문제를 바꾸는 방법 (AI 에게 부탁할 글을 복사해 쓴다) */
  var AI_PROMPT = [
    '아래는 교실 수학 게임 「냠냠 랜덤 디펜스 2」의 학년 설정 파일(js/curriculum.js)이에요.',
    '이 파일만 고쳐서 [여기에 학년·학기·단원을 적어요. 예: 3학년 1학기 곱셈] 문제가 나오게 바꿔 주세요.',
    '섬도 [몇 개] 더해 주세요. (더할 섬이 없으면 이 줄은 지워요)',
    '',
    '지켜 주세요.',
    '1. 파일 맨 아래 「아래는 고치지 마세요」 부분은 그대로 두세요. 다른 파일은 고치지 마세요.',
    '2. 지금 있는 스테이지 번호(1~9, 11)와 섬 번호(1, 2, 4, 3)는 그대로 두고, 섬 이름·그림(이모지)·스테이지 문제만 바꿔요.',
    '   새 섬은 islands 목록 끝에 더하고(섬 번호 5, 6 …), 그 섬의 stages 에 스테이지를 적어요(번호 12, 13 … 겹치지 않게, 10은 쓰지 않기).',
    '   스테이지마다 look 에 빌려 올 모습(과자 숲, 바닷속, 눈나라, 사막, 무늬 궁전, 우주 정거장, 밤 놀이공원)을 쓰고, 섬의 마지막 스테이지는 보스 모습(문어 대장, 전갈 왕, 냠냠 마왕)을 써요. 파일 안의 예를 따라 해요.',
    '3. 새 문제는 questions 에 코드(예: M1, M2)를 만들어 넣고, stages 와 tower 의 types 에 그 코드를 써요.',
    '4. 섬마다 쉬운 것에서 어려운 것으로 가게 하고, 보스 스테이지는 그 섬 문제를 섞어요. 스테이지 tip 도 새 단원에 맞게 고쳐요.',
    '5. 그 학년 학생이 읽을 수 있는 쉬운 말로 문제와 도움말(hint)을 써요. 오답은 학생들이 자주 하는 실수로 3개 이상 넣어요.',
    '6. 답이 수인 문제는 answer 에 수를 넣어요. 답이 글이면 보기에서 고르게 돼요.',
    '7. 1학년 덧셈·뺄셈이 아니면 wordProblems, extraKinds, octopusTen 을 false 로, plays 를 [] 로 바꿔요.',
    '8. 고친 파일 전체를 한 번에 보여 주세요.',
    '',
    '[게임 링크를 함께 주거나, 여기에 js/curriculum.js 내용을 붙여 넣어요]'
  ].join('\n');
  function openTeacherGuide() {
    var d = tPage('📘 다른 학년으로 바꾸기', '지금 문제: ' + ((G.CURRICULUM && G.CURRICULUM.name) || '1학년 2학기 수학') + '. AI에게 부탁하면 다른 학년·단원 문제로 바꾼 새 판을 만들어 줘요.');
    d.classList.add('t-guide');
    var o = el('ol', 't-steps');
    ['아래 「부탁 글 복사」를 눌러요.', 'Claude 같은 AI 대화창에 붙여 넣고, [ ] 안에 학년과 단원을 적어요.', '이 게임 링크(또는 게임 파일)도 함께 주면, AI가 문제를 바꾼 새 판을 만들어 줘요.'].forEach(function (t) { o.appendChild(el('li', '', t)); });
    d.appendChild(o);
    var row = el('div', 'btns'), copy = el('button', 'btn big yellow', '📋 부탁 글 복사');
    copy.onclick = function () { copyText(AI_PROMPT, '부탁 글을 복사했어요! AI 대화창에 붙여 넣어요.'); };
    row.appendChild(copy); d.appendChild(row);
    d.finish();
  }
  function copyText(t, okMsg) {
    function fallback() { var x = document.createElement('textarea'); x.value = t; document.body.appendChild(x); x.select(); var ok = false; try { ok = document.execCommand('copy'); } catch (e) {} x.remove(); toast(ok ? okMsg : '복사하지 못했어요. 글을 길게 눌러 직접 복사해 주세요.', 2600); }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(function () { toast(okMsg); }, fallback); else fallback();
  }
  /* 게임 초기화 (학생도 누를 수 있다). 두 번 묻고, 별·도감·친구·지갑·상점·설정을 모두 지운다 */
  function resetGame() {
    dialog('게임 초기화', '처음부터 다시 할까요? 별, 도감, 친구, 지갑 코인, 상점에서 산 것이 모두 지워져요.', [
      { text: '지울래요', cls: 'red', fn: function () {
        dialog('정말 지울까요?', '지우면 되돌릴 수 없어요.', [
          { text: '네, 모두 지워요', cls: 'red', fn: function () {
            try { ['냠냠2_4학년_도감', '냠냠2_4학년_진행', '냠냠2_4학년_설정', RESUME_KEY].forEach(function (k) { localStorage.removeItem(k); }); } catch (e) {}
            location.reload();
          } },
          { text: '아니요', cls: 'green', fn: closeOverlay }
        ]);
      } },
      { text: '아니요', cls: 'green', fn: closeOverlay }
    ]);
  }

  /* ───────── 스테이지 고르기 ───────── */
  var UNIT_NAME = { 1: '덧뺄셈 1', 2: '덧뺄셈 2', 3: '덧뺄셈 3' };
  // 앞에 있는 「만든」 스테이지를 깨면 열린다 (보스 스테이지는 아직 만드는 중이라 건너뛴다)
  // noTeacher: 선생님이 연 것을 빼고 원래 열렸는지만 본다 (선생님 모드 화면의 「원래 열림」)
  function stageOpen(st, noTeacher) {
    if (!st.ready) return false;
    if (!noTeacher && (DEV || A.progress.allOpen || (A.progress.openStages && A.progress.openStages[st.no]))) return true;   // 선생님 모드: 모두 열기 / 스테이지 하나씩
    if (A.progress.stars[st.no]) return true;   // 2026-12-15 이미 깬 판은 늘 열려 있다 (섬 열기 방식이 바뀌어도 예전에 깬 판은 그대로)
    if (C.onlyStages) return C.onlyStages.indexOf(st.no) >= 0;   // 이 판들만 하는 사본 (config 의 onlyStages)
    if (C.playIslands) {   // 이 섬들만 하는 날: 넣은 섬은 처음부터 열림(섬 안은 차례대로), 나머지 섬은 잠김
      if (C.playIslands.indexOf(st.unit) < 0) return false;
      var inIsl = islandStages(st.unit), k = inIsl.indexOf(st);
      return k <= 0 || !!A.progress.stars[inIsl[k - 1].no];
    }
    // 2026-12-14 처음부터 열린 섬 (curriculum.js 의 openIslands): 지도 앞쪽 섬 몇 개는 바로 시작 (섬 안은 차례대로)
    var oi = typeof C.openIslands === 'number' ? C.openIslands : 1;
    if (oi > 1 && ISLAND_ORDER.slice(0, oi).indexOf(st.unit) >= 0) {
      var inOpen = islandStages(st.unit), j = inOpen.indexOf(st);
      if (j <= 0 || !!A.progress.stars[inOpen[j - 1].no]) return true;
    }
    // 목록 차례로 바로 앞 판 (2026-12-01 3-3 무늬 궁전은 번호가 11이라 번호가 아니라 목록 차례를 본다)
    for (var n = C.stages.indexOf(st) - 1; n >= 0; n--) { var prev = C.stages[n]; if (prev.ready) return !!A.progress.stars[prev.no]; }
    return true;
  }
  /* 섬 지도: 섬 3개(단원 1·2·3). 섬을 누르면 그 섬의 스테이지를 차례로 한다(일반 → 일반 → 보스).
   * 앞 섬의 보스를 깨면 다음 섬이 열린다. 섬 안에서는 아직 안 깬 첫 스테이지부터 시작한다 */
  // 2026-12-01 섬 4개: 덧뺄셈 (1) → 덧뺄셈 (2) → 규칙 → 덧뺄셈 (3). 섬 번호(unit)는 그대로 두고 규칙 섬만 4, 보이는 차례는 ISLAND_ORDER
  var ISLAND_ORDER = [1, 2, 4, 3];
  var ISLAND_NAME = { 1: '덧뺄셈 (1)', 2: '덧뺄셈 (2)', 4: '규칙', 3: '덧뺄셈 (3)' };
  function islandStages(u) { return C.stages.filter(function (st) { return st.unit === u && st.ready; }); }
  function islandOpen(u) { return islandStages(u).some(function (st) { return stageOpen(st); }); }   // 섬 안에 열린 스테이지가 하나라도 있으면
  function islandDone(u) { return islandStages(u).every(function (st) { return !!A.progress.stars[st.no]; }); }
  function islandStart(u) {   // 열린 스테이지 가운데 아직 안 깬 첫 스테이지 (모두 깼으면 첫 스테이지)
    var list = islandStages(u).filter(function (st) { return stageOpen(st); }), left = list.filter(function (st) { return !A.progress.stars[st.no]; });
    return (left[0] || list[0]).no;
  }
  function nextInIsland(no) { var st = G.stageByNo(no), list = islandStages(st.unit), i = list.indexOf(st), nx = list[i + 1] || null; return nx && (stageOpen(nx) || (!C.onlyStages && !C.playIslands)) ? nx : null; }
  // 섬 꾸미기 (단원 테마): 섬마다 그림 3개
  var ISLAND_DECO = { 1: ['🍭', '🌴', '🐙'], 2: ['⛄', '🌵', '🦂'], 4: ['🧩', '🎨', '🔷'], 3: ['🚀', '🎡', '👑'] };
  var ISLAND_COLOR = {};   // 섬 땅 색 (1~4번 섬은 css 의 색)
  // 2026-12-11 섬 이름·그림·차례는 학년 설정(js/curriculum.js 의 islands)을 따른다
  (function () {
    var L = (G.CURRICULUM && G.CURRICULUM.islands) || [];
    var ord = L.map(function (x) { return x && x.unit; }).filter(function (u, i, a) { return a.indexOf(u) === i && islandStages(u).length; });
    if (!ord.length) return;
    ISLAND_ORDER = ord;
    L.forEach(function (x) { if (!x) return; if (x.name) ISLAND_NAME[x.unit] = String(x.name); if (x.deco && x.deco.length) ISLAND_DECO[x.unit] = x.deco.slice(0, 3); if (x.color) ISLAND_COLOR[x.unit] = String(x.color); });
    // 2026-12-11 새 섬: 이름·그림·색이 없으면 알맞게 채운다
    var PAL = ['#ffd27a', '#9ee6d0', '#f7a6a6', '#b9d7ff', '#d6b8ff', '#c8e88a', '#ffc6e0', '#a7e3ff'];
    ISLAND_ORDER.forEach(function (u, i) {
      if (!ISLAND_NAME[u]) ISLAND_NAME[u] = (i + 1) + '번 섬';
      if (!ISLAND_DECO[u]) ISLAND_DECO[u] = ['🏝️', '🌴', '⭐'];
      while (ISLAND_DECO[u].length < 3) ISLAND_DECO[u].push('⭐');
      if (!ISLAND_COLOR[u] && [1, 2, 3, 4].indexOf(u) < 0) ISLAND_COLOR[u] = PAL[i % PAL.length];
    });
  })();
  function firstIsland() { return ISLAND_ORDER[0]; }   // 튜토리얼은 첫 섬의 첫 판에서
  function hasTeam() { return !!(A.progress.team && (A.progress.team.slots || []).some(Boolean)); }
  /* 2026-11-26 친구 처음부터 다시 하기: 이어 가는 친구들을 보내고 다음 판부터 새로 뽑는다 (별·도감·해금은 그대로) */
  function resetTeam() {
    var n = (A.progress.team.slots || []).filter(Boolean).length + (A.progress.team.bench || []).length;
    dialog('친구 처음부터 다시 하기', '함께 다니는 친구 ' + n + '명과 헤어지고, 다음 판부터 새로 뽑아요. 별과 도감은 그대로예요.', [
      { text: '처음부터 할래요', cls: 'orange', fn: function () { A.progress.team = null; saveAll(); closeOverlay(); goMap(); toast('다음 판부터 친구를 새로 뽑아요!'); } },
      { text: '그대로 할래요', cls: 'green', fn: closeOverlay }
    ]);
  }
  function goMap() {
    A.mode = 'map'; A.tower = null; show('scr-map');
    $('btn-team-reset').classList.toggle('hidden', !hasTeam());
    var g = $('map-grid'); g.innerHTML = '';
    var firstOpen = null;
    // 2026-12-11 섬이 4개보다 많으면 두 줄(10개보다 많으면 세 줄)로 작게 놓는다
    var n = ISLAND_ORDER.length, rows = n <= 4 ? 1 : n <= 10 ? 2 : 3, cols = Math.ceil(n / rows);
    g.classList.toggle('many', rows > 1); g.classList.toggle('rows3', rows > 2);
    g.style.gridTemplateColumns = rows > 1 ? 'repeat(' + cols + ', 1fr)' : '';
    g.style.gridTemplateRows = rows > 1 ? 'repeat(' + rows + ', 1fr)' : '';
    if (rows > 1) {
      var gap = rows > 2 ? 6 : 10, colW = (912 - (cols - 1) * 12) / cols, rowH = (394 - (rows - 1) * gap) / rows;
      g.style.setProperty('--isz', Math.max(0.24, Math.min(0.84, (colW - 10) / 250, (rowH - (rows > 2 ? 46 : 66)) / 210)).toFixed(3));
    } else g.style.removeProperty('--isz');
    ISLAND_ORDER.forEach(function (u) {
      var open = islandOpen(u), done = islandDone(u);
      if (open && !done && firstOpen === null) firstOpen = u;
      var b = el('button', 'island i' + u + (open ? '' : ' locked') + (done ? ' done' : ''));
      var art = el('div', 'is-art');
      art.appendChild(el('div', 'is-water'));
      art.appendChild(el('div', 'is-sand'));
      var land = el('div', 'is-land');
      if (ISLAND_COLOR[u]) land.style.background = ISLAND_COLOR[u];
      ISLAND_DECO[u].forEach(function (d, k) { land.appendChild(el('span', 'is-deco d' + k, d)); });
      art.appendChild(land);
      if (!open) art.appendChild(el('div', 'is-lock', '🔒'));
      b.appendChild(art);
      b.appendChild(el('div', 'is-name', ISLAND_NAME[u]));
      if (open) {
        var stars = islandStages(u).reduce(function (s, st) { return s + (A.progress.stars[st.no] || 0); }, 0), max = islandStages(u).length * 3;
        b.appendChild(el('div', 'is-stars', (done ? '✔ ' : '') + '★ ' + stars + ' / ' + max));
      } else b.appendChild(el('div', 'is-stars dim', C.onlyStages || C.playIslands ? '지금은 잠겨 있어요' : '앞 섬을 깨면 열려요'));
      b.onclick = function () {
        if (!open) { toast(C.onlyStages ? '오늘은 규칙 찾기만 해요!' : C.playIslands ? '이 섬은 다음 시간에 열려요!' : '앞 섬을 먼저 깨요!'); return; }
        openIsland(u);   // 2026-12-15 15차: 섬 안의 판을 먼저 보여 준다
      };
      g.appendChild(b);
    });
    if (firstOpen !== null) { var f = g.children[ISLAND_ORDER.indexOf(firstOpen)]; f.classList.add('glow'); f.querySelector('.is-art').appendChild(el('div', 'is-badge', '여기부터!')); }
  }

  /* 2026-12-15 15차 (Nak 요청): 섬을 누르면 섬 안의 판(3-1, 3-2 …)이 모두 보인다.
   * 열림은 stageOpen 을 그대로 써서, 선생님 모드 「스테이지 열기」로 연 판도 여기서 열려 보인다 */
  function openIsland(u) {
    var list = islandStages(u), start = islandStart(u);
    var d = el('div', 'dialog island-dialog');
    d.appendChild(el('h2', '', (ISLAND_ORDER.indexOf(u) + 1) + '번 섬 · ' + ISLAND_NAME[u]));
    d.appendChild(el('p', 'isl-note', '하고 싶은 판을 눌러요. 🔒 판은 앞 판을 깨면 열려요.'));
    var grid = el('div', 'isl-grid');
    list.forEach(function (st) {
      var open = stageOpen(st), stars = Math.min(3, A.progress.stars[st.no] || 0), here = open && st.no === start && !stars;
      var b = el('button', 'isl-stage' + (open ? '' : ' locked') + (st.boss ? ' boss' : '') + (stars ? ' done' : '') + (here ? ' here' : ''));
      b.appendChild(el('div', 'isl-no', subLabel(st)));
      b.appendChild(el('div', 'isl-nm', (st.boss ? '👑 ' : '') + st.name));
      b.appendChild(el('div', 'isl-st', open ? '★'.repeat(stars) + '☆'.repeat(3 - stars) : '🔒'));
      if (here) b.appendChild(el('div', 'isl-here', '여기부터!'));
      b.onclick = function () {
        if (!open) { toast(C.onlyStages || C.playIslands ? '이 판은 지금 잠겨 있어요!' : '앞 판을 먼저 깨요!'); return; }
        closeOverlay(); A.island = u; goDiffSelect(st.no);
      };
      grid.appendChild(b);
    });
    d.appendChild(grid);
    var bs = el('div', 'btns'), c = el('button', 'btn big green', '닫기'); c.onclick = closeOverlay; bs.appendChild(c); d.appendChild(bs);
    overlay(d);
  }

  function challengeOpen() {
    if (C.onlyStages && !DEV) return !!A.progress.challengeOpen;   // 정한 판만 하는 날: 도전 영역(탑·놀이)도 닫는다 (선생님 모드로만 열림)
    return DEV || !!A.progress.challengeOpen || !!A.progress.stars[C.challengeUnlock];
  }

  /* ───────── 배속 (9장) ───────── */
  // 2026-12-15 4학년판: 2배속까지는 처음부터, 2.5·3·4배속은 상점에서 산 것만 (shop 키). 선생님 모드로도 하나씩 열 수 있다
  function owned(key) { return !!(A.progress.shop && A.progress.shop[key] > 0); }
  function speedOpen(i) {
    var k = C.speeds[i].shop;
    return DEV || !k || owned(k) || teacherSpeed(k);   // 선생님 모드로 2.5·3·4배속을 하나씩 열 수 있다
  }
  function curSpeed() {
    var i = A.settings.speed || 0; if (!speedOpen(i)) i = 0;
    var s = C.speeds[i];
    // 보스와 싸우는 동안만 1.5배속까지 (2026-11-26: 전에는 보스 스테이지 부하 웨이브까지 묶여서 2배속을 열어도 1.5배속만 됐다)
    if (A.B && A.B.bossPhase && s.v > C.bossSpeedCap) return C.speeds[1];
    return s;
  }
  function cycleSpeed() {
    var i = A.settings.speed || 0;
    if (A.B && A.B.bossPhase && A.mode === 'battle') { toast('보스와 싸울 때는 1.5배속까지예요!', 2400); }
    else if (C.speeds[i].v === 2 && !speedOpen(3)) toast('2.5배속부터는 준비 화면 「상점」에서 살 수 있어요!', 2400);   // 2026-12-15 4학년판: 2배속까지 기본
    for (var k = 1; k <= C.speeds.length; k++) { var j = (i + k) % C.speeds.length; if (speedOpen(j)) { A.settings.speed = j; break; } }
    saveAll(); refreshSpeed();
  }
  function refreshSpeed() {
    var s = curSpeed(); $('speed-label').textContent = s.name;
    $('speed-btn').className = 'speed-btn sp' + C.speeds.indexOf(s);
    refreshShopTag();
  }
  // 2026-11-27 전투 화면 아래: 상점에서 산 무기 아이콘과 강화 단계 (🗡️+1 💥+2 …). 아무것도 안 샀으면 숨긴다
  function refreshShopTag() {
    var box = $('bt-shop'); box.innerHTML = '';
    C.shop.forEach(function (it) {
      var lv = shopLevel(it.key); if (it.speed || !lv) return;
      var s = el('span', 'st-item'); s.appendChild(el('span', 'st-ico', it.icon));
      if (lv > 1) s.appendChild(el('b', 'st-lv', '+' + (lv - 1)));
      s.title = shopTitle(it, lv) + ': ' + it.desc; box.appendChild(s);
    });
    box.classList.toggle('hidden', !box.children.length || !!A.tutorial);
  }

  /* ───────── 영웅 고르기 (18장) ─────────
   * 숨은 영웅 아크메이지는 선생님 모드(처음 화면 「선생님」)에서 켜면 나온다 */
  function heroOpen(id) { return !C.heroes[id].secret || A.progress.secretArch || DEV; }
  function stageLabel(no) { var st = G.stageByNo(no); return st.tower ? st.name : (st.boss ? '보스' : subLabel(st)) + ' · ' + st.name; }
  // 2단계: 영웅 고르기
  function goHeroSelect(no) {
    A.mode = 'hero'; A.pendingStage = no; A.secretTaps = 0; show('scr-hero');
    $('hero-stage').textContent = stageLabel(no);
    if (!A.settings.hero || !heroOpen(A.settings.hero)) A.settings.hero = 'mage';
    var D = G.difficultyByKey(A.settings.diff);
    $('hero-diff').textContent = '난이도: ' + D.name; $('hero-diff').className = 'hud-chip diff-chip d-' + D.key;
    renderHeroCards();
    A.tutorial = !!D.tutorial;
    guide('hero', '#hero-cards', '영웅을 골라요', '영웅은 친구들과 함께 싸우고, 특별한 능력을 써요. 마음에 드는 영웅을 눌러 보세요!');
    guide('heroGo', '#btn-hero-go', '출발!', '다 골랐으면 「출발!」을 눌러요. 난이도를 바꾸고 싶으면 왼쪽 위 「◀ 난이도」를 눌러요.');
  }
  /* 1단계: 난이도 고르기 (19장). 재앙은 냠냠 마왕(덧뺄셈 (3) 섬)을 「아주 어려움」 이상으로 깨면 열린다.
   * 아직 별이 하나도 없는 친구는 「튜토리얼」이 먼저 골라져 있다 */
  function disasterStages() { var d = C.disasterStage || 9; return Array.isArray(d) ? d : [d]; }   // 깨면 재앙이 열리는 판 (아주 어려움 이상)
  function diffOpen(key) { var D = G.difficultyByKey(key); return !D.hidden || A.progress.disasterOpen || disasterEarned() || DEV; }
  // 2026-12-15 학생이 마지막 섬을 아주 어려움 이상으로 깨서 연 재앙은 「처음처럼 되돌리기」로도 닫히지 않는다 (깬 기록 diffBest 로 본다)
  function disasterEarned() {
    var vh = C.difficulties.map(function (d) { return d.key; }).indexOf('veryhard'), b = A.progress.diffBest || {};
    return disasterStages().concat(C.disasterKeep || []).some(function (no) { return b[no] !== undefined && b[no] >= vh; });
  }
  function goDiffSelect(no) {
    A.mode = 'diff'; A.pendingStage = no; show('scr-diff'); closeOverlay();
    $('diff-stage').textContent = stageLabel(no);
    if (!A.progress.tutorialDone && !Object.keys(A.progress.stars).length && G.stageByNo(no).unit === firstIsland()) A.settings.diff = 'tutorial';
    if (A.settings.diff === 'tutorial' && G.stageByNo(no).unit !== firstIsland()) A.settings.diff = C.defaultDifficulty;   // 튜토리얼은 첫 섬(덧뺄셈 (1))에서만
    if (!A.settings.diff || !diffOpen(A.settings.diff)) A.settings.diff = C.defaultDifficulty;
    renderDiffs();
  }
  /* 난이도 화면: 맨 위 큰 칸 튜토리얼, 가운데 창문 4개(쉬움~아주 어려움), 맨 아래 재앙(덧뺄셈 (3) 섬을 아주 어려움으로 깨면 열림) */
  function renderDiffs() {
    var box = $('diff-cards'); box.innerHTML = '';
    var top = el('div', 'dsel-row top'), mid = el('div', 'dsel-row mid'), bot = el('div', 'dsel-row bot');
    C.difficulties.forEach(function (D, idx) {
      var row = D.tutorial ? top : D.hidden ? bot : mid;
      function card(cls, title, sub, locked) {
        var b = el('button', 'dcard ' + cls + (locked ? ' locked' : '') + (!locked && A.settings.diff === D.key ? ' sel' : ''));
        b.appendChild(el('div', 'dc-badge', locked ? '🔒' : D.tutorial ? '🎓' : D.hidden ? '!' : String(idx)));
        var t = el('div', 'dc-text'); t.appendChild(el('div', 'dc-title', title)); t.appendChild(el('div', 'dc-sub', sub)); b.appendChild(t);
        if (!locked) b.appendChild(el('div', 'dc-hearts', '♥'.repeat(D.life)));
        return b;
      }
      var c;
      if (D.tutorial && G.stageByNo(A.pendingStage).unit !== firstIsland()) { c = card('d-tutorial', '튜토리얼', ISLAND_NAME[firstIsland()] + ' 섬의 ' + islandStages(firstIsland())[0].name + '에서 해요', true); c.onclick = function () { toast('튜토리얼은 ' + ISLAND_NAME[firstIsland()] + ' 섬에서 해요!'); }; }
      else if (D.hidden && !diffOpen(D.key)) { c = card('d-disaster', '? ? ?', '「아주 어려움」으로 ' + disasterStages().map(function (n) { var s = G.stageByNo(n); return ISLAND_NAME[s.unit] + ' 섬 ' + subLabel(s); }).join('나 ') + '를 깨면 열려요', true); c.onclick = function () { toast('아직 잠겨 있어요!'); }; }
      else {
        var sub = D.tutorial ? (A.progress.tutorialDone ? '✔ 끝냈어요 · 답을 알려 주는 연습 판' : '처음이라면 여기부터! 답을 알려 줘요 · 2분')
          : D.hidden ? '생명 1개 · 식이 2초 뒤 사라져요' : (D.keypad ? '답을 숫자로 써요' + (D.flash ? ' · 식이 ' + D.flash + '초 뒤 가려져요' : '') : '보기에서 답을 골라요');
        c = card('d-' + D.key, D.name, sub, false);
        c.onclick = function () { A.settings.diff = D.key; A.settings.diffChosen = true; saveAll(); renderDiffs(); };
      }
      row.appendChild(c);
    });
    box.appendChild(top); box.appendChild(mid); box.appendChild(bot);
    var D = G.difficultyByKey(A.settings.diff);
    $('diff-note').textContent = D.tutorial ? '튜토리얼은 답을 알려 주고 2분이면 끝나요.' : '고른 난이도: ' + D.name + ' — ' + D.desc;
  }
  function renderHeroCards(revealed) {
    var box = $('hero-cards'); box.innerHTML = '';
    C.heroOrder.forEach(function (id) {
      var H = C.heroes[id], open = heroOpen(id);
      if (!open) return;   // 2026-11-27 아크메이지는 선생님 모드에서 켜야 보인다 (물음표 칸·비밀번호 없앰)
      var c = el('button', 'hero-card' + (A.settings.hero === id ? ' sel' : '') + (H.secret ? ' secret' : '') + (revealed === id ? ' reveal' : ''));
      c.appendChild(img(charURL(id), '', 104, 104));
      c.appendChild(el('div', 'hc-name', H.name));
      c.appendChild(el('div', 'hc-skill', H.skillName));
      c.appendChild(el('div', 'hc-desc', H.desc));
      c.onclick = function (e) { e.stopPropagation(); A.settings.hero = id; saveAll(); renderHeroCards(); };
      box.appendChild(c);
    });
  }
  /* 2026-12-14 비밀번호를 숫자 그대로 두지 않고 SHA-256 값으로 둔다 (공개 링크 파일에서 숫자가 보이지 않게).
   * config.teacherPassword 는 { len: 자릿수, hash: sha256('nyam2-teacher:' + 숫자) }. 예전처럼 '1234' 글자로 적어도 그대로 된다 */
  function sha256(s) {
    var K = [], Hh = [], i, j, isP = function (n) { for (var f = 2; f * f <= n; f++) if (n % f === 0) return false; return true; };
    for (i = 2, j = 0; j < 64; i++) if (isP(i)) { if (j < 8) Hh[j] = (Math.pow(i, 1 / 2) * 4294967296) | 0; K[j++] = (Math.pow(i, 1 / 3) * 4294967296) | 0; }
    var b = unescape(encodeURIComponent(s)), l = b.length, W = [], m = [];
    for (i = 0; i < l; i++) m[i >> 2] |= b.charCodeAt(i) << (24 - (i % 4) * 8);
    m[l >> 2] |= 0x80 << (24 - (l % 4) * 8); m[(((l + 8) >> 6) << 4) + 15] = l * 8;
    var h = Hh.slice(0), r = function (x, n) { return (x >>> n) | (x << (32 - n)); };
    for (j = 0; j < m.length; j += 16) {
      var a = h.slice(0);
      for (i = 0; i < 64; i++) {
        if (i < 16) W[i] = m[j + i] | 0;
        else { var w15 = W[i - 15], w2 = W[i - 2]; W[i] = (W[i - 16] + (r(w15, 7) ^ r(w15, 18) ^ (w15 >>> 3)) + W[i - 7] + (r(w2, 17) ^ r(w2, 19) ^ (w2 >>> 10))) | 0; }
        var t1 = (a[7] + (r(a[4], 6) ^ r(a[4], 11) ^ r(a[4], 25)) + ((a[4] & a[5]) ^ (~a[4] & a[6])) + K[i] + W[i]) | 0;
        var t2 = ((r(a[0], 2) ^ r(a[0], 13) ^ r(a[0], 22)) + ((a[0] & a[1]) ^ (a[0] & a[2]) ^ (a[1] & a[2]))) | 0;
        a = [(t1 + t2) | 0].concat(a); a[4] = (a[4] + t1) | 0; a.length = 8;
      }
      for (i = 0; i < 8; i++) h[i] = (h[i] + a[i]) | 0;
    }
    return h.map(function (x) { return ('00000000' + (x >>> 0).toString(16)).slice(-8); }).join('');
  }
  function pwHash(digits) { return sha256('nyam2-teacher:' + digits); }
  /* 비밀번호 숫자판 (선생님 모드). 맞으면 onOk */
  function askPassword(title, spec, onOk) {
    var plain = typeof spec === 'string' || typeof spec === 'number', len = plain ? String(spec).length : (spec && spec.len) || 4, typed = '';
    function right(t) { return plain ? t === String(spec) : !!spec && pwHash(t) === String(spec.hash).toLowerCase(); }
    var d = el('div', 'dialog pw-dialog');
    d.appendChild(el('h2', '', title));
    var dots = el('div', 'pw-dots'); d.appendChild(dots);
    function draw() { dots.innerHTML = ''; for (var i = 0; i < len; i++) dots.appendChild(el('span', '', i < typed.length ? '●' : '')); }
    var pad = el('div', 'pw-pad');
    ['1', '2', '3', '4', '5', '6', '7', '8', '9', '지움', '0', '닫기'].forEach(function (k) {
      var b = el('button', 'btn ' + (k === '닫기' ? 'red' : k === '지움' ? 'white' : 'sky'), k);
      b.onclick = function () {
        if (k === '닫기') { closeOverlay(); return; }
        if (k === '지움') { typed = typed.slice(0, -1); draw(); return; }
        typed += k; draw();
        if (typed.length < len) return;
        if (right(typed)) { closeOverlay(); onOk(); }
        else { typed = ''; setTimeout(draw, 250); d.classList.remove('shake'); void d.offsetWidth; d.classList.add('shake'); toast('비밀번호가 틀렸어요'); }
      };
      pad.appendChild(b);
    });
    d.appendChild(pad); draw(); overlay(d);
  }
  /* 2026-12-14 새 비밀번호 정하기: 4~6자리를 두 번 넣으면 js/config.js 에 넣을 줄을 만들어 준다 (이 기기에 저장하지 않는다) */
  function enterDigits(title, note, onDone) {
    var typed = '';
    var d = el('div', 'dialog pw-dialog');
    d.appendChild(el('h2', '', title));
    if (note) d.appendChild(el('p', 't-note pw-note', note));
    var dots = el('div', 'pw-dots'); d.appendChild(dots);
    function draw() { dots.innerHTML = ''; for (var i = 0; i < Math.max(4, typed.length); i++) dots.appendChild(el('span', '', i < typed.length ? '●' : '')); }
    var pad = el('div', 'pw-pad');
    ['1', '2', '3', '4', '5', '6', '7', '8', '9', '지움', '0', '확인'].forEach(function (k) {
      var b = el('button', 'btn ' + (k === '확인' ? 'green' : k === '지움' ? 'white' : 'sky'), k);
      b.onclick = function () {
        if (k === '지움') { typed = typed.slice(0, -1); draw(); return; }
        if (k === '확인') { if (typed.length < 4) { toast('숫자 4~6개를 눌러 주세요'); return; } onDone(typed); return; }
        if (typed.length >= 6) { toast('6자리까지만 돼요'); return; }
        typed += k; draw();
      };
      pad.appendChild(b);
    });
    d.appendChild(pad);
    var bs = el('div', 'btns'), back = el('button', 'btn small white t-wide', '그만두기'); back.onclick = openTeacher; bs.appendChild(back); d.appendChild(bs);
    draw(); overlay(d);
  }
  /* 2026-12-14 새 비밀번호는 파일을 고치지 않고 이 기기에 바로 저장한다 (게임 초기화로는 지워지지 않는다). 기기마다 따로 정한다 */
  var PW_KEY = '냠냠2_4학년_선생님비번';
  function teacherPw() { var d = load(PW_KEY, null); return d && d.hash && d.len ? d : C.teacherPassword; }
  function openPwChange() {
    enterDigits('🔑 새 비밀번호', '선생님만 아는 숫자 4~6자리를 누르고 「확인」을 눌러요.', function (first) {
      enterDigits('🔑 한 번 더', '같은 숫자를 한 번 더 눌러요.', function (again) {
        if (again !== first) { openPwChange(); toast('두 번 누른 숫자가 달라요. 처음부터 다시 해요.', 2600); return; }
        save(PW_KEY, { len: first.length, hash: pwHash(first) });
        dialog('🔑 비밀번호를 바꿨어요', '이 기기는 이제 새 비밀번호로 열려요. 다른 기기는 그 기기에서 한 번씩 바꿔 주세요.',
          [{ text: '선생님 모드로', cls: 'green', fn: openTeacher }]);
      });
    });
  }

  /* ───────── 스테이지 시작 ───────── */
  // resume: 이어 하기로 불러온 판 (saveResume 에서 저장한 것). 없으면 새 판
  function startStage(no, heroId, diffKey, resume) {
    var st = G.stageByNo(no);
    if (!resume) clearResume();
    A.resuming = !!resume;
    A.stageNo = no; A.heroId = heroId || A.settings.hero || 'mage';
    A.diffKey = diffKey || A.settings.diff || C.defaultDifficulty;
    var D = G.difficultyByKey(A.diffKey);
    A.tutorial = !!D.tutorial;
    var extra = !!(A.progress.rewards && A.progress.rewards.slot9);
    A.run = resume ? Col.adoptRun(resume.run) : Col.newRun(C.slots + (extra ? C.extraSlots : 0)); if (!resume) Col.addCoins(A.run, D.coins);
    // 선물 코인 (도감 보상·도전 과제·놀이로 모아 둔 것)을 이번 판에 쓴다
    var gift = resume ? 0 : A.progress.gift || 0, notes = [];
    if (gift > 0) { var pay = Math.min(gift, C.giftPerRun); Col.addCoins(A.run, pay); A.progress.gift = gift - pay; notes.push('선물 코인 +' + pay); saveAll(); }   // 한 판에 giftPerRun 까지만 (첫 웨이브가 너무 쉬워지지 않게)
    // 2026-12-11 선생님이 준 코인: 튜토리얼이 아닌 다음 판에 한꺼번에 들어온다
    var tc = D.tutorial ? 0 : A.progress.tCoins || 0;
    if (tc > 0) { Col.addCoins(A.run, tc); A.progress.tCoins = 0; notes.push('선생님 코인 +' + tc); saveAll(); }
    A.tower = st.tower ? { floor: 0 } : null;
    // 2026-11-26 친구 이어 가기: 지난번에 깬 판의 친구들이 함께 온다 (튜토리얼·탑 빼고). 대신 적도 그만큼 단단해진다
    var carry = resume ? !!resume.B.carry : !D.tutorial && !st.tower && A.progress.team && (A.progress.team.slots || []).some(Boolean);
    if (carry && !resume) { Col.loadTeam(A.run, A.progress.team); notes.push('지난 판 친구들이'); }
    A.B = Bt.create(st.tower ? Ch.towerTheme(1) : no, Col.lineup(A.run), A.heroId, A.diffKey, { extraSlot: extra, tower: !!st.tower, carry: !!carry, shop: A.progress.shop });
    A.retried = false; A.diffMin = undefined; hideBossUI();
    $('prep-diff').textContent = D.name; $('prep-diff').className = 'hud-chip diff-chip d-' + D.key;
    A.wavesDone = 0; A.realBattle = 0; A.stageStart = performance.now(); A.bubbleTimer = 0; A.selectedSlot = -1; A.targeting = false;
    if (resume) {   // 이어 하기: 웨이브 수·생명·영웅 대기 시간 등을 되살린다
      Object.keys(resume.B).forEach(function (k) { A.B[k] = resume.B[k]; });
      A.wavesDone = resume.wavesDone || 0; A.realBattle = resume.realBattle || 0; A.retried = !!resume.retried; A.diffMin = resume.diffMin === null ? undefined : resume.diffMin;
      A.stageStart = performance.now() - A.realBattle * 1000;
    }
    G.Render.drawBackground(A.B.stageNo, A.B);
    $('prep-stage-no').textContent = $('bt-stage-no').textContent = st.tower ? '탑' : st.boss ? '!' : C.stages.indexOf(st) + 1;
    $('prep-stage-name').textContent = $('bt-stage-name').textContent = st.name;
    var H = C.heroes[A.heroId];
    $('skill-img').src = charURL(A.heroId); $('skill-name').textContent = H.skillName;
    if (resume) {
      A.resuming = false;
      goPrep(resume.kind || 'prep', resume);
      toast('이어서 해요! ' + resumeLabel(resume) + (tc ? ' · 선생님 코인 +' + tc : ''), 3500);
      return;
    }
    goPrep('prep');
    var tip = st.tower ? '한 층을 지킬 때마다 문제 3개! 5층마다 작은 보스가 나와요.' : st.tip;
    if (notes.length) tip = notes.join(' · ') + ' 함께해요!' + (carry ? ' (적도 더 단단해요)' : '') + ' ' + (tip || '');
    if (tip) toast(tip, 4500);
  }

  /* ───────── 영웅 능력 버튼 ───────── */
  function refreshSkill() {
    var b = A.B; if (!b || !b.hero) return;
    var ready = Bt.skillReady(b), need = C.boss.pipsNeed;
    var k = b.bossPhase ? 1 - b.pips / need : b.hero.cd / b.hero.maxCd;
    $('skill-btn').classList.toggle('ready', ready);
    $('skill-cd').style.height = (k * 100) + '%';
    var label = b.bossPhase ? '필살기 ' + '●●●○○○'.substr(3 - b.pips, 3) : C.heroes[A.heroId].skillName;
    if ($('skill-name').textContent !== label) $('skill-name').textContent = label;
    // 능력이 이어지는 동안: 버튼 위에 줄어드는 막대와 남은 초
    var act = skillLeft(b), box = $('skill-timer');
    box.classList.toggle('hidden', !act);
    if (act) {
      $('skill-timer-fill').style.width = Math.max(0, act.left / act.total * 100) + '%';
      $('skill-timer-fill').className = act.left / act.total < 0.25 ? 'low' : '';
      $('skill-timer-name').textContent = act.name;
      $('skill-timer-sec').textContent = Math.ceil(act.left / curSpeed().v) + '초';
    }
    if (ready && A.mode === 'battle' && !A.paused)
      guide('skill', '#skill-btn', '능력이 준비됐어요!', '반짝이는 영웅 버튼을 눌러 보세요.' + (C.heroes[A.heroId].target ? ' 그다음 화면에서 능력을 쓸 곳을 눌러요.' : ''));
  }
  // 지금 이어지는 능력의 남은 시간 (게임 시간). 바로 끝나는 능력(화살비·메테오)은 null
  function skillLeft(b) {
    var H = C.heroes[b.hero.id], left = 0;
    if (!H.dur) return null;
    if (H.skill === 'cheer') left = b.cheerT;
    if (H.skill === 'slowZone') b.zones.forEach(function (z) { left = Math.max(left, z.life - z.t); });
    if (H.skill === 'block') b.barriers.forEach(function (x) { left = Math.max(left, x.life - x.t); });
    return left > 0 ? { left: left, total: H.dur, name: H.skillName } : null;
  }
  function afterSkill() {
    refreshSkill();
    if (C.heroes[A.heroId].dur) guide('gauge', '#skill-timer', '막대를 봐요', '능력은 이 막대가 다 줄어들 때까지 이어져요. 버튼이 다시 반짝이면 또 쓸 수 있어요.');
  }
  function pressSkill() {
    if (A.mode !== 'battle' || A.paused) return;
    if (!Bt.skillReady(A.B)) { toast(A.B.bossPhase ? '보스 문제를 맞혀 필살기 칸을 채워요' : '아직 힘을 모으는 중이에요'); return; }
    var H = C.heroes[A.heroId];
    if (!H.target) { Bt.useSkill(A.B); banner(H.skillName); afterSkill(); return; }
    A.targeting = true;   // 2026-11-26 능력 쓸 곳을 고르는 동안에도 전투는 계속 흘러간다
    $('target-layer').classList.remove('hidden');
    $('target-hint').textContent = H.skill === 'block' ? '막을 길을 눌러요' : '능력을 쓸 곳을 눌러요';
  }
  function cancelTarget() { A.targeting = false; $('target-layer').classList.add('hidden'); }
  function targetTap(e) {
    if (!A.targeting) return;
    if (e.target.closest('.target-cancel')) { cancelTarget(); return; }
    var r = $('game').getBoundingClientRect(), x = (e.clientX - r.left) / A.scale, y = (e.clientY - r.top) / A.scale;
    if (Bt.useSkill(A.B, x, y)) { cancelTarget(); banner(C.heroes[A.heroId].skillName); afterSkill(); }
    else toast('길 위를 눌러요!');
  }

  /* ───────── 문제 (3-3, 4장) ─────────
   * kind: prep(처음 5개) / wave(웨이브 사이 3개) / final(마무리: 정답이 15개가 될 때까지) */
  function TQ() { return A.tutorial && !A.tower ? C.tutorialQuick : null; }   // 튜토리얼 빠른 판 설정
  function problemsOf(k) { var t = TQ(); return t ? t[k] : C.problems[k]; }
  function minCorrect() { var t = TQ(); return t ? t.minCorrect : C.minCorrectToClear; }
  function newQuiz(kind) {
    var n = kind === 'prep' ? problemsOf('prep') : (kind === 'wave' || kind === 'boss' || kind === 'retry') ? problemsOf('betweenWaves') : 0;
    return { kind: kind, left: n, p: null, tries: 0, done: false, attempts: 0 };
  }
  function quizFinished(q) {
    if (q.kind === 'final') return A.run.correct >= minCorrect() || q.attempts >= 30;
    return q.left <= 0;
  }
  function stageFormat() { return G.stageByNo(A.stageNo).format || 'choice'; }
  function nextProblem(q) {
    var st = G.stageByNo(A.stageNo);
    var types = A.tower ? Ch.towerTypes(A.wavesDone + 1) : st.types;
    var pt = types.filter(function (t) { return G.PatternGen.isType(t); }), mt = types.filter(function (t) { return !G.PatternGen.isType(t); });
    if (pt.length && (!mt.length || Math.random() < pt.length / types.length)) { q.p = G.PatternGen.make(pt); q.tries = 0; q.input = ''; return; }   // 규칙 찾기 (3-3 무늬 궁전): 식 세우기·문장제 없음
    q.p = stageFormat() === 'pickExpr' ? G.MathGen.makePick(mt) : G.MathGen.make(mt);
    // 2026-12-11 학습지 문제: 덧뺄셈 (1)·(2) 섬 일반 판에서 가끔 크기 비교(>, =, <)와 「다른 하나 고르기」
    var XK = C.extraKinds;
    if (XK && !A.tower && !TQ() && (st.unit === 1 || st.unit === 2) && stageFormat() !== 'pickExpr') {
      var rx = Math.random(), xp = rx < XK.cmp ? G.MathGen.makeCmp(mt) : rx < XK.cmp + XK.odd ? G.MathGen.makeOdd(mt) : null;
      if (xp) { q.p = xp; q.tries = 0; q.input = ''; return; }
    }
    // 식 세우기·문장제 (2026-11-26): 준비·웨이브 사이·마무리 문제에서 난이도마다 정한 비율로 섞는다. 풍선·보스·탑은 빨리 풀어야 해서 뺀다
    var W = A.B && A.B.diff.word, r = Math.random();
    if (W && !A.tower && !(G.CURRICULUM && G.CURRICULUM.wordProblems === false) && (q.kind === 'prep' || q.kind === 'wave' || q.kind === 'final' || q.kind === 'boss' || q.kind === 'retry')) {
      var unit = st.boss === 'demon' ? 1 + Math.floor(Math.random() * 3) : st.unit;
      if (st.word !== undefined) {   // 2026-12-11 새 섬의 스테이지: 정한 단원(들)만, false 면 없음
        var wl = Array.isArray(st.word) ? st.word : [st.word];
        wl = wl.filter(function (u) { return G.MathGen.SITU[u]; });
        unit = wl.length ? wl[Math.floor(Math.random() * wl.length)] : 0;
      }
      if (unit && r < W.story) q.p = G.MathGen.makeWord(unit, 'story');
      else if (unit && r < W.story + W.setup) q.p = G.MathGen.makeWord(unit, 'setup');
    }
    q.tries = 0; q.input = '';
  }
  // 10칸 그림 (스테이지 4): 앞 수를 먼저 채우고, 뒤 수로 10을 채운 다음 남은 것을 둘째 칸에
  function tenFrame(p) {
    var box = el('div', 'tenframes'), a = p.nums[0], b = p.nums[1];
    for (var f = 0; f < 2; f++) {
      var fr = el('div', 'tenframe');
      for (var i = 0; i < 10; i++) {
        var n = f * 10 + i, cls = n < a ? 'a' : n < a + b ? 'b' : 'empty';
        fr.appendChild(el('span', 'dot ' + cls));
      }
      box.appendChild(fr);
    }
    return box;
  }

  /* 그림 도움 (틀렸을 때). 2026-11-26 그림이 보기·숫자 자판을 넘거나 가리던 것을 고침:
   * 20 이하는 점을 10개씩 줄 맞춰 작게, 20 보다 크면 10 묶음 막대 + 낱개 점으로 짧게 보여 준다 */
  // 규칙 찾기 도움: 되풀이되는 묶음을 상자로 보여 주거나 규칙 글을 보여 준다
  function patternHint(p) {
    var box = el('div', 'hint-box pt-hint');
    if (p.core && !p.legend && (p.kind === 'next' || p.kind === 'middle' || p.kind === 'fullcount')) { var c = el('span', 'pt-core'); c.textContent = p.core.join(' '); box.appendChild(c); box.appendChild(el('span', 'pt-hint-t', '묶음이 되풀이돼요.')); }
    else box.appendChild(el('span', 'pt-hint-t', p.rule));
    return box;
  }
  function hintNode(p) {
    if (p.pattern) return patternHint(p);
    if (p.hint) { var hb = el('div', 'hint-box pt-hint'); hb.appendChild(el('span', 'pt-hint-t', p.hint)); return hb; }   // 2026-12-11 같은 값·□ 빼기·크기 비교
    var box = el('div', 'hint-box'), colors = ['a', 'b', 'c'], nums = p.nums || [];
    var big = nums.some(function (n) { return n > 20; }) || p.type === 'C1' || p.type === 'C2';
    function dots(n, cls, crossFrom) {
      var g = el('div', 'hint-group');
      for (var i = 0; i < n; i++) g.appendChild(el('span', 'dot ' + (crossFrom !== undefined && i >= crossFrom ? 'x' : cls)));
      return g;
    }
    function sticks(n, cls) {
      var g = el('div', 'hint-group tens');
      for (var t = 0; t < Math.floor(n / 10); t++) g.appendChild(el('span', 'stick'));
      for (var o = 0; o < n % 10; o++) g.appendChild(el('span', 'dot ' + cls));
      return g;
    }
    function sep(t) { box.appendChild(el('span', 'hint-sep', t)); }
    var minus = p.op && p.op.indexOf('-') >= 0;
    if (big) {
      nums.forEach(function (n, k) { box.appendChild(sticks(n, colors[k % 3])); if (k < nums.length - 1) sep(minus ? '−' : '+'); });
    } else if (p.op === 'blank+') {
      var g = el('div', 'hint-group');
      for (var i = 0; i < 10; i++) g.appendChild(el('span', 'dot ' + (i < nums[0] ? 'a' : 'empty')));
      box.appendChild(g);
    } else if (minus) {
      var take = nums.slice(1).reduce(function (s, x) { return s + x; }, 0);
      box.appendChild(dots(nums[0], 'a', nums[0] - take));
    } else {
      nums.forEach(function (n, k) { box.appendChild(dots(n, colors[k % 3])); if (k < nums.length - 1) sep('+'); });
    }
    return box;
  }

  /* 문제 칸 그리기. container 안을 새로 채운다. onAnswer(correct) 는 답 하나마다, onDone 은 묶음이 끝났을 때 */
  /* 식 세우기 그림: 수가 작을 때(단원 1·2)만 그림으로 보여 준다. 덜어 낸 것은 흐리게 X */
  function wordPicture(p) {
    if (p.unit === 3) return null;
    var box = el('div', 'q-pic'), n = p.nums;
    function group(cnt, icon, crossFrom, cls) {
      var g = el('div', 'pic-group' + (cls ? ' ' + cls : ''));
      for (var i = 0; i < cnt; i++) { var c = el('span', 'pic' + (crossFrom !== undefined && i >= crossFrom ? ' gone' : ''), icon); g.appendChild(c); }
      return g;
    }
    function sep(t) { return el('span', 'pic-sep', t); }
    var k = p.kind;
    if (k === 'add' || k === 'join') { box.appendChild(group(n[0], p.icon)); box.appendChild(sep(k === 'add' ? '더 가져옴 →' : '와')); box.appendChild(group(n[1], p.icon2 || p.icon, undefined, 'more')); }
    else if (k === 'three') { box.appendChild(group(n[0], p.icon)); box.appendChild(sep('·')); box.appendChild(group(n[1], p.icon)); box.appendChild(sep('·')); box.appendChild(group(n[2], p.icon)); }
    else if (k === 'take' || k === 'three-') { var off = k === 'take' ? n[1] : n[1] + n[2]; box.appendChild(group(n[0], p.icon, n[0] - off)); }
    else if (k === 'from10') box.appendChild(group(10, p.icon, 10 - n[1]));
    else if (k === 'ten') { box.appendChild(group(n[0], p.icon)); var e = el('div', 'pic-group empty'); for (var j = n[0]; j < 10; j++) e.appendChild(el('span', 'pic hole', '')); box.appendChild(e); }
    else if (k === 'cmp') { var c2 = el('div', 'pic-cmp'); c2.appendChild(group(n[0], p.icon)); c2.appendChild(group(n[1], p.icon2 || p.icon)); box.appendChild(c2); }
    return box;
  }
  /* ───────── 2026-12-14 4학년 문제 (js/grade4.js) ─────────
   * 쉬움·보통: 보기 4개 고르기 / 어려움부터: 기기 자판(키보드)으로 답을 직접 써요 (분수 [자연수] [분자]/[분모] 빈칸, 소수 숫자와 점). 도형 이름은 어느 난이도든 번호 보기
   * 기회는 한 번. 틀리면 해설 창이 뜨고 2초가 지나야 「다음 문제」를 누를 수 있어요 */
  function g4Pic(p) {   // 문장제 그림: assets/g4/<이름>.png 가 있으면 그 그림, 없으면 이모지
    var w = el('div', 'g4-pic'); w.appendChild(el('span', 'g4-emo', p.pic.emo));
    var im = new Image(); im.alt = ''; im.className = 'g4-img';
    im.onload = function () { w.innerHTML = ''; w.appendChild(im); w.classList.add('has-img'); };
    im.src = 'assets/g4/' + p.pic.key + '.png';
    return w;
  }
  function g4Html(node, html) { node.innerHTML = html; return node; }
  function g4Explain(p, mine, onNext) {
    var layer = el('div', 'g4x'), card = el('div', 'g4x-card');
    card.appendChild(el('h3', 'g4x-title', '아쉬워요! 해설을 보고 넘어가요'));
    var ans = el('div', 'g4x-ans');
    if (mine) ans.appendChild(g4Html(el('span', 'g4x-mine'), '내 답 ' + mine));
    ans.appendChild(g4Html(el('span', 'g4x-right'), '정답 ' + G.G4.label(p, p.answer)));
    card.appendChild(ans);
    var ex = p.explain || {}, body = el('div', 'g4x-body'), st = el('ol', 'g4x-steps');
    (ex.steps || []).forEach(function (s) { st.appendChild(g4Html(el('li', ''), s)); });
    body.appendChild(st);
    if (ex.fig || ex.html) { var f = el('div', 'g4x-fig'); f.innerHTML = ex.fig || ex.html; if (ex.legend) f.appendChild(el('div', 'g4x-legend', ex.legend)); body.appendChild(f); }
    card.appendChild(body);
    var btn = el('button', 'btn big green g4x-next', '2초 뒤에 넘어갈 수 있어요'); btn.disabled = true;
    var left = 2, tm = setInterval(function () {
      left--;
      if (left > 0) { btn.textContent = left + '초 뒤에 넘어갈 수 있어요'; return; }
      clearInterval(tm); btn.disabled = false; btn.textContent = '다음 문제 ▶'; btn.classList.add('pulse');
    }, 1000);
    btn.onclick = function (e) { e.stopPropagation(); if (btn.disabled) return; layer.remove(); onNext(); };
    card.appendChild(btn);
    layer.appendChild(card);
    layer.onclick = function (e) { if (card.contains(e.target)) return; btn.classList.remove('nudge'); void btn.offsetWidth; btn.classList.add('nudge'); };   // 창 밖을 눌러도 닫히지 않는다: 눌러야 할 단추가 흔들린다
    $('game').appendChild(layer);
    return layer;
  }
  function renderG4(container, q, onDone) {
    container._g4pick = null;
    var p = q.p, D = A.B ? A.B.diff : null, G4 = G.G4;
    var typed = !!(D && D.keypad) && !A.tutorial;
    container.className = container.className.replace(/\s*fmt-\S+/g, '') + ' fmt-g4' + (typed ? ' g4-typed' : ' g4-choice') + (p.fig ? ' g4-hasfig' : '') + (p.story ? ' g4-hasstory' : '');
    container.classList.remove('has-hint');
    // 2026-12-15 보너스 문제 창: 4학년 문제는 오른쪽 답 칸까지 들어가게 창을 넓힌다
    var dlg = container.parentElement && container.parentElement.classList && container.parentElement.classList.contains('math-dialog') ? container.parentElement : null;
    if (dlg) dlg.classList.add('g4-dialog');
    var head = el('div', 'q-label');
    head.textContent = q.kind === 'final' ? '마무리 문제 · 정답 ' + A.run.correct + ' / ' + minCorrect()
      : q.kind === 'bubble' ? '보너스 문제!' + (A.B && A.B.gimmick === 'dark' ? ' 맞히면 조명이 켜져요' : '')
      : '문제 ' + q.left + '개 남음' + (A.run.combo >= 2 ? ' · ' + A.run.combo + '연속 정답!' : '');
    container.appendChild(head);
    var L = el('div', 'g4-left'), R = el('div', 'g4-right'), msg = el('div', 'q-msg'), slot = el('span', 'g4-slot');
    // 문제 모양
    if (p.story) {
      var top = el('div', 'g4-top');
      if (p.fig) top.appendChild(g4Html(el('div', 'g4-fig' + (p.figWide ? ' wide' : '')), p.fig));   // 2026-12-15 꺾은선그래프는 넓게
      else if (p.pic) top.appendChild(g4Pic(p));
      top.appendChild(g4Html(el('div', 'g4-story'), p.story));
      L.appendChild(top);
      if (typed) { var al = el('div', 'g4-ansline'); al.appendChild(el('span', 'g4-anst', '답:')); al.appendChild(slot); if (p.unit) al.appendChild(el('span', 'g4-unit', p.unit)); L.appendChild(al); }
    } else {
      var ex = el('div', 'g4-expr'), parts = p.html.split('<span class="op">=</span>');
      var lhs = g4Html(el('span', 'g4-lhs'), parts[0]);
      ex.appendChild(lhs);
      var rhs = el('span', 'g4-rhs'); rhs.appendChild(g4Html(el('span', 'op'), '='));   // 「= 답」은 함께 줄을 바꾼다
      if (typed) rhs.appendChild(slot); else rhs.appendChild(g4Html(el('span', 'qm'), '?'));
      ex.appendChild(rhs);
      L.appendChild(ex);
      if (D && D.flash && p.calc) setTimeout(function () { if (container._quiz === q && !q.answered) lhs.classList.add('gone'); }, D.flash * 1000);   // 아주 어려움·재앙: 식이 잠깐 보였다가 가려진다
    }
    container.appendChild(L); container.appendChild(R); container.appendChild(msg);
    function next() { if (container._quiz !== q) return; q.p = null; q.answered = false; renderQuiz(container, q, onDone); }
    var locked = false;
    function finish(ok, node, mineHTML, improper) {
      if (locked) return; locked = true; q.answered = true;
      var lhsG = container.querySelector('.g4-lhs.gone'); if (lhsG) lhsG.classList.remove('gone');
      if (ok) {
        if (node) node.classList.add('right');
        var got = Col.answer(A.run, true, p.type); q.attempts++;
        var cb = A.run.combo; if (cb >= 3 && (cb === 3 || cb === 5 || cb === 7 || cb % 5 === 0)) comboPop(cb); else sfx('right');
        if (q.kind !== 'final') q.left--;
        msg.className = 'q-msg good'; msg.innerHTML = '정답! 코인 +' + got + (improper ? ' <span class="g4-tip">(대분수로 쓰면 ' + G4.label(p, p.answer, true) + ')</span>' : '');
        if (node) { var r = node.getBoundingClientRect(), gr = $('game').getBoundingClientRect(); floatText((r.left - gr.left) / A.scale + 30, (r.top - gr.top) / A.scale - 10, '+' + got, 'coin'); }
        refreshCoins();
        if (q.onRight) q.onRight();
        setTimeout(next, improper ? 1500 : 650);
        return;
      }
      if (node) node.classList.add('wrong');
      Array.prototype.forEach.call(R.querySelectorAll('[data-right]'), function (x) { x.classList.add('show-answer'); });
      Col.answer(A.run, false, p.type); q.attempts++; sfx('wrong');
      if (q.kind !== 'final') q.left--;
      msg.className = 'q-msg soft'; msg.innerHTML = '정답은 ' + G4.label(p, p.answer) + ' 이에요.';
      q.g4x = g4Explain(p, mineHTML, next);
      fitPanel(container);
    }
    // 답하는 방법
    if (!typed) {
      // 2026-12-15 쉬움·보통: 도형 이름은 번호 보기 (1. 사다리꼴 2. 평행사변형 …). 키보드 숫자 1~5 로도 고른다. 어려움부터는 이름도 키보드로 쓴다
      var row = el('div', 'g4-choices' + (p.kind === 'name' ? ' names' : '') + (p.numbered ? ' numbered n' + p.choices.length : ''));
      p.choices.forEach(function (c, i) {
        var b = el('button', 'choice g4-choice');
        b.innerHTML = (p.numbered ? '<span class="g4-no">' + (i + 1) + '.</span> ' : '') + G4.label(p, c);
        if (G4.eqv(p.kind, c, p.answer)) b.dataset.right = '1';
        b.onclick = function () { finish(G4.eqv(p.kind, c, p.answer), b, G4.label(p, c)); };
        row.appendChild(b);
      });
      R.appendChild(row);
      if (p.numbered) container._g4pick = function (n) { var b = row.children[n - 1]; if (b && !locked) b.click(); };
      if (A.tutorial) Array.prototype.forEach.call(row.children, function (x) { if (x.dataset.right) x.classList.add('tut-answer'); });
    } else {
      // 2026-12-14 어려움부터: 기기 자판(키보드)으로 직접 써요. 화면 숫자 단추는 없앴다
      var inp = { w: '', n: '', d: '', v: '' }, boxes = {}, order = [];
      function mkIn(k, cls, mode, max) {
        var t = document.createElement('input');
        t.type = 'text'; t.className = 'g4-tin ' + cls; t.setAttribute('inputmode', mode); t.setAttribute('autocomplete', 'off'); t.setAttribute('autocapitalize', 'off'); t.setAttribute('spellcheck', 'false'); t.setAttribute('enterkeyhint', 'done');
        t.maxLength = max;
        t.addEventListener('input', function () {
          if (mode === 'text') { inp[k] = t.value; msg.className = 'q-msg'; msg.textContent = ''; return; }   // 도형 이름: 한글 입력 중에는 건드리지 않는다
          var v = t.value.replace(/[,·]/g, '.');
          v = mode === 'decimal' ? v.replace(/[^0-9.]/g, '').replace(/(\..*)\./g, '$1') : v.replace(/[^0-9]/g, '');
          if (v !== t.value) t.value = v;
          inp[k] = v; msg.className = 'q-msg'; msg.textContent = '';
        });
        t.addEventListener('keydown', function (e) {
          if (e.key !== 'Enter') return;
          e.preventDefault();
          if (mode === 'text') { setTimeout(function () { inp[k] = t.value; if (!locked) check(okBtn); }, 30); return; }   // 한글 조합이 끝난 뒤에 확인
          var i = order.indexOf(k), nxt = null;
          for (var j = i + 1; j < order.length; j++) if (!inp[order[j]]) { nxt = order[j]; break; }
          if (nxt && p.kind === 'frac' && (inp.n === '' || inp.d === '')) boxes[nxt].focus(); else check(okBtn);
        });
        boxes[k] = t; order.push(k);
        return t;
      }
      if (p.kind === 'frac') {
        slot.className = 'g4-slot fr g4-in';
        var wIn = mkIn('w', 'bw', 'numeric', 2), nIn = mkIn('n', 'bn', 'numeric', 2), dIn = mkIn('d', 'bd', 'numeric', 2);
        var fs = el('span', 'fs'); fs.appendChild(nIn); fs.appendChild(el('span', 'g4-bar')); fs.appendChild(dIn);
        slot.appendChild(wIn); slot.appendChild(fs);
      } else if (p.kind === 'name') {
        slot.className = 'g4-slot g4-in';
        var nm = mkIn('v', 'bname', 'text', 10); nm.setAttribute('lang', 'ko'); nm.placeholder = p.ph || '도형 이름';
        slot.appendChild(nm);
      } else {
        slot.className = 'g4-slot g4-in';
        slot.appendChild(mkIn('v', 'b1', p.kind === 'dec' ? 'decimal' : 'numeric', p.kind === 'dec' ? 6 : 3));
      }
      function check(btn) {
        if (p.kind === 'name') inp.v = boxes.v.value.replace(/\s+/g, '');   // 띄어 써도 맞게
        var v = G4.parseInput(p, inp);
        if (v === null) { msg.className = 'q-msg soft'; msg.textContent = p.kind === 'frac' ? (inp.n || inp.d ? '분자와 분모를 모두 써요.' : '답을 먼저 써요.') : p.kind === 'name' ? (p.ph ? p.ph + (p.ph === '낱말' ? '을' : '를') + ' 먼저 써요.' : '도형 이름을 먼저 써요.') : '답을 먼저 써요.'; return; }
        var ok = G4.checkValue(p, v), mine;
        if (p.kind === 'frac') mine = (inp.w ? '<span class="fr"><span class="fw">' + inp.w + '</span>' : '<span class="fr">') + (inp.n ? '<span class="fs"><span class="fn">' + inp.n + '</span><span class="fd">' + inp.d + '</span></span>' : '') + '</span>';
        else mine = inp.v + (p.unit ? '<span class="g4-unit">' + p.unit + '</span>' : '');
        order.forEach(function (k) { boxes[k].disabled = true; });
        if (!ok && document.activeElement && document.activeElement.blur) document.activeElement.blur();   // 틀리면 자판을 내려 해설 창이 다 보이게
        finish(ok, btn, mine, ok && p.kind === 'frac' && v.improper);
      }
      var how = el('div', 'g4-how');
      how.innerHTML = p.how ? p.how : p.kind === 'name' ? '칸을 누르고 도형 이름을<br><b>키보드</b>로 써요<br><span>예) 직사각형</span>' : p.kind === 'frac' ? '칸을 누르고 <b>키보드</b>로 써요<br><span>자연수가 없으면 앞 칸은 비워요</span>' : '칸을 누르고 <b>키보드</b>로 써요' + (p.kind === 'dec' ? '<br><span>소수점은 <b>.</b> 으로</span>' : '');
      R.appendChild(how);
      var okBtn = el('button', 'btn big green g4-ok', '확인');
      okBtn.onclick = function () { if (!locked) check(okBtn); };
      R.appendChild(okBtn);
      R.appendChild(el('div', 'g4-how small', 'Enter 를 눌러도 돼요'));
      if (A.tutorial) R.insertBefore(g4Html(el('div', 'tut-answer-tip'), '정답은 ' + G4.label(p, p.answer)), how);
      // 첫 칸에 바로 쓸 수 있게 (대분수 답이면 자연수 칸부터)
      var first = p.kind === 'frac' && !/^(F3|F4|F5|F6|W2)$/.test(p.type) ? 'n' : order[0];
      setTimeout(function () { if (container._quiz === q && !locked && boxes[first] && document.body.contains(boxes[first]) && !document.querySelector('.g4x, .guide:not(.hidden)')) { try { boxes[first].focus({ preventScroll: true }); } catch (e) { boxes[first].focus(); } } }, 60);
    }
    fitPanel(container);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (container._quiz === q) fitPanel(container); });
  }
  function renderQuiz(container, q, onDone) {
    container._quiz = q;   // 2026-12-11 이 칸에 지금 떠 있는 문제 묶음 (지난 타이머가 덮어쓰지 않게)
    container.innerHTML = '';
    if (quizFinished(q)) {
      q.done = true;
      var msg = el('div', 'q-done');
      msg.appendChild(el('div', 'q-done-big', q.kind === 'final' ? '마무리 문제 끝!' : q.kind === 'bubble' ? '좋아요!' : '문제 끝!'));
      msg.appendChild(el('div', 'q-done-small', q.kind === 'final' ? '결과를 보러 가요.' : q.kind === 'bubble' ? '전투로 돌아가요.' : '코인으로 뽑기를 하고 전투를 시작해요.'));
      container.appendChild(msg);
      if (onDone) onDone();
      return;
    }
    if (!q.p) nextProblem(q);
    if (q.p && q.p.g4) return renderG4(container, q, onDone);   // 2026-12-14 4학년 문제
    var p = q.p, fmt = stageFormat();
    if (fmt === 'tenframe' && !(p.type === 'B1' || p.type === 'B2')) fmt = 'choice';
    if (fmt === 'column' && !(p.type === 'C1' || p.type === 'C2')) fmt = 'keypad';
    var D = A.B ? A.B.diff : null;
    if (p.word === 'story') fmt = 'choice';   // 문장제는 스테이지 형식(10칸 그림·세로셈)을 쓰지 않는다
    if (D && D.keypad && fmt === 'choice' && !p.pick) fmt = 'keypad';   // 어려움부터: 답을 직접 쓴다
    if (p.pattern) fmt = p.numeric && D && D.keypad ? 'keypad' : 'choice';
    if (p.cmp) fmt = 'choice';
    if (fmt === 'keypad' && !p.pick && (typeof p.answer !== 'number' || p.answer < 0 || p.answer % 1 !== 0)) fmt = 'choice';   // 2026-12-11 글 답·음수·소수는 보기로   // 크기 비교는 언제나 >, =, < 고르기   // 규칙 찾기: 그림 답은 언제나 고르기, 수 답은 어려움부터 직접 쓴다
    // 형식마다 문제 칸 배치를 바꾼다 (css 의 .fmt-…)
    container.className = container.className.replace(/\s*fmt-\S+/g, '') + ' fmt-' + (p.pattern ? 'pattern' + (fmt === 'keypad' ? ' fmt-patkey' : (p.grid || p.pics) && !p.wide ? ' fmt-patside' : '') : p.word ? 'word' + (p.word === 'story' && fmt === 'keypad' ? ' fmt-wordkey' : '') : p.pick ? 'pick' : fmt);
    var head = el('div', 'q-label');
    head.textContent = q.kind === 'final' ? '마무리 문제 · 정답 ' + A.run.correct + ' / ' + minCorrect()
      : q.kind === 'bubble' ? '보너스 문제!' + (A.B && A.B.gimmick === 'dark' ? ' 맞히면 조명이 켜져요' : '')
      : '문제 ' + q.left + '개 남음' + (A.run.combo >= 2 ? ' · ' + A.run.combo + '연속 정답!' : '');
    container.appendChild(head);
    var msg2 = el('div', 'q-msg'), hintSlot = el('div', 'hint-slot'), row = el('div', 'choices'), display = null;

    // 문제 모양
    if (p.word) {   // 식 세우기: 그림 + 글 → 알맞은 식 고르기 / 문장제: 글 → 답
      var wb = el('div', 'q-word');
      if (p.word === 'setup') { var pic = wordPicture(p); if (pic) wb.appendChild(pic); }
      wb.appendChild(el('div', 'q-story', p.story));
      var askT = el('div', 'q-ask'); askT.innerHTML = p.word === 'setup' ? p.ask + ' <span class="qm">알맞은 식을 골라요</span>' : p.ask;
      wb.appendChild(askT);
      if (fmt === 'keypad' && p.word === 'story') { var qin2 = el('div', 'q-ans-line'); qin2.innerHTML = '답: <span class="qin">?</span>'; wb.appendChild(qin2); display = function () { var x = qin2.querySelector('.qin'); x.textContent = q.input || '?'; x.classList.toggle('empty', !q.input); }; }
      container.appendChild(wb);
    } else if (p.pattern) {   // 규칙 찾기: 줄(또는 수 배열표) + 묻는 글
      var pb = el('div', 'q-pattern');
      pb.appendChild(el('div', 'q-ask', p.ask));
      if (p.grid) {   // 수 배열표·무늬 표 (칸 목록 cells, 한 줄 칸 수 cols). 2026-12-11 칸 수가 여러 가지라 칸 크기를 cols 로 맞춘다
        var Gd = p.grid, gr = el('div', 'pt-grid c' + Gd.cols + (Gd.pics ? ' pics' : ''));
        gr.style.gridTemplateColumns = 'repeat(' + Gd.cols + ', var(--gc))';
        Gd.cells.forEach(function (c) { gr.appendChild(el('span', 'pt-gc' + (c.on ? ' on' : '') + (c.ask ? ' blank' : '') + (c.empty ? ' empty' : ''), c.t)); });
        pb.appendChild(gr);
      } else if (p.seq.length) {
        if (p.legend) {
          pb.classList.add('has-legend');
          var lg = el('div', 'pt-legend');
          p.legend.forEach(function (l) { lg.appendChild(el('span', 'pt-leg', l.item + ' → ' + l.num)); });
          pb.appendChild(lg);
        }
        if (p.pics) {
          if (!p.legend) pb.classList.add('has-legend');
          var prow = el('div', 'pt-row pics');
          p.pics.forEach(function (it) { prow.appendChild(el('span', 'pt-cell', it)); });
          pb.appendChild(prow);
        }
        var srow = el('div', 'pt-row' + (p.numeric ? ' nums' : '') + (p.seq.length > 8 ? ' long' : ''));
        p.seq.forEach(function (it, i) { srow.appendChild(el('span', 'pt-cell' + (i === p.blank ? ' blank' : '') + (it === null && i !== p.blank ? ' empty' : ''), i === p.blank ? (fmt === 'keypad' ? '' : '?') : it === null ? '' : String(it))); });
        pb.appendChild(srow);
        if (fmt === 'keypad' && p.blank >= 0) { var bc = srow.children[p.blank]; bc.classList.add('qin'); display = function () { bc.textContent = q.input || '?'; bc.classList.toggle('empty', !q.input); }; }
      }
      container.appendChild(pb);
      if (p.grid && fmt === 'keypad') { var qa = el('div', 'ans-side'); qa.innerHTML = '답: <span class="qin">?</span>'; container.appendChild(qa); display = function () { var x = qa.querySelector('.qin'); x.textContent = q.input || '?'; x.classList.toggle('empty', !q.input); }; }   // 2026-12-11 오른쪽 자판 위
    } else if (p.pick) {
      var t0 = el('div', 'q-text small'); t0.innerHTML = p.ask || ('답이 <span class="qm">' + p.answer + '</span>인 식은?'); container.appendChild(t0);
    } else if (fmt === 'column') {
      var col = el('div', 'column-calc'), a = p.nums[0], b = p.nums[1], op = p.op === '-' ? '−' : '+';
      function digitRow(n, sign) { var r = el('div', 'cc-row'); r.appendChild(el('span', 'cc-op', sign || '')); r.appendChild(el('span', 'cc-d', n >= 10 ? String(Math.floor(n / 10)) : '')); r.appendChild(el('span', 'cc-d', String(n % 10))); return r; }
      col.appendChild(digitRow(a)); col.appendChild(digitRow(b, op)); col.appendChild(el('div', 'cc-line'));
      var ans = el('div', 'cc-row'); ans.appendChild(el('span', 'cc-op', ''));
      var tens = el('span', 'cc-box'), ones = el('span', 'cc-box'); ans.appendChild(tens); ans.appendChild(ones); col.appendChild(ans);
      display = function () { var s = q.input; ones.textContent = s.length >= 1 ? s[0] : ''; tens.textContent = s.length >= 2 ? s[1] : ''; ones.classList.toggle('now', s.length === 0); tens.classList.toggle('now', s.length === 1); };
      var wrap = el('div', 'column-wrap'); wrap.appendChild(col); container.appendChild(wrap);
    } else {
      var text = el('div', 'q-text');
      var tail = !G.MathGen.needsEq(p) ? '' : fmt === 'keypad' ? ' = <span class="qin">?</span>' : ' = <span class="qm">?</span>';
      if (p.custom && p.text.length > 14) text.classList.add(p.text.length > 30 ? 'q-xlong' : 'q-long');   // 2026-12-11 선생님이 넣은 긴 문제 글
      if (p.cmp) text.classList.add('cmp');
      // 숫자 자판인데 빈칸 문제(4 + □ = 10)면 □ 자리가 답 쓰는 칸이 된다 (전에는 답 칸이 없어 멈췄다)
      text.innerHTML = p.text.replace('□', fmt === 'keypad' ? '<span class="qin">?</span>' : '<span class="qbox">□</span>').replace('○', '<span class="qcmp">○</span>') + tail;
      container.appendChild(text);
      if (fmt === 'keypad') {
        var qin = text.querySelector('.qin');
        if (!qin) { var al = el('div', 'q-ans-line'); al.innerHTML = '답: <span class="qin">?</span>'; container.appendChild(al); qin = al.querySelector('.qin'); }   // 글 문제: 답 칸을 따로
        display = function () { qin.textContent = q.input || '?'; qin.classList.toggle('empty', !q.input); };
      }
      if (fmt === 'tenframe') container.appendChild(tenFrame(p));
      // 재앙: 식이 잠깐 보였다가 사라진다 (틀려서 다시 풀 때는 계속 보인다)
      // 아주 어려움·재앙: 단순 계산 식만 잠깐 보였다가 가려진다. 그림이 있는 문제(10칸 그림)·식 세우기·문장제는 계속 보인다 (틀려서 다시 풀 때도 보인다)
      if (D && D.flash && q.tries === 0 && fmt !== 'tenframe') setTimeout(function () { text.classList.add('gone'); }, D.flash * 1000);
    }
    // 2026-12-11 옆 배치(자판형·표가 큰 보기형)는 해설을 왼쪽 문제 바로 밑에 (오른쪽 자판이 더 길어도 해설이 칸 밖으로 밀리지 않게)
    (p.pattern && /fmt-pat(key|side)/.test(container.className) && typeof pb !== 'undefined' && pb ? pb : container).appendChild(hintSlot);
    if (q.tries > 0 && !p.pick) { hintSlot.appendChild(hintNode(p)); container.classList.add('has-hint'); } else container.classList.remove('has-hint');

    // 2026-12-11 다음 문제 타이머가 그사이 다른 판·다른 문제로 바뀐 칸을 덮어쓰지 않게 (그 칸의 지금 문제가 q 일 때만)
    function next(ms) { setTimeout(function () { if (container._quiz !== q) return; q.p = null; renderQuiz(container, q, onDone); }, ms); }
    // 답 하나 내기 (모든 형식이 함께 쓴다)
    function submit(ok, node) {
      if (row.dataset.lock) return;
      if (ok) {
        row.dataset.lock = '1'; if (node) node.classList.add('right');
        var got = Col.answer(A.run, true, p.type); q.attempts++;
        var cb = A.run.combo; if (cb >= 3 && (cb === 3 || cb === 5 || cb === 7 || cb % 5 === 0)) comboPop(cb); else sfx('right');
        if (q.kind !== 'final') q.left--;
        msg2.className = 'q-msg good'; msg2.textContent = '정답! 코인 +' + got;
        if (node) { var r = node.getBoundingClientRect(), gr = $('game').getBoundingClientRect(); floatText((r.left - gr.left) / A.scale + 30, (r.top - gr.top) / A.scale - 10, '+' + got, 'coin'); }
        refreshCoins();
        if (q.onRight) q.onRight();
        next(650);
      } else {
        if (node && node.classList.contains('choice')) { node.classList.add('wrong'); node.disabled = true; }
        Col.answer(A.run, false, p.type); q.attempts++; q.tries++; sfx('wrong');
        // 2026-12-12 아주 어려움·재앙에서 가려진 식(「식을 기억해요!」)이 틀린 뒤에도 가려져 있던 것: 다시 풀 때·정답을 알려 줄 때는 식을 다시 보여 준다
        var goneT = container.querySelector('.q-text.gone'); if (goneT) goneT.classList.remove('gone');
        if (q.tries === 1) {
          msg2.className = 'q-msg soft'; msg2.textContent = p.pick ? '괜찮아요! 식을 하나씩 계산해 봐요.' : p.pattern || p.hint ? '괜찮아요! 다시 해 봐요.' : '괜찮아요! 그림을 보고 다시 해 봐요.';
          if (!p.pick) { hintSlot.innerHTML = ''; hintSlot.appendChild(hintNode(p)); container.classList.add('has-hint'); }
          q.input = ''; if (display) display();
        } else {
          row.dataset.lock = '1';
          Array.prototype.forEach.call(row.children, function (x) { if (x.dataset.right) x.classList.add('show-answer'); });
          msg2.className = 'q-msg soft';
          // 2026-12-11 「정답은 2이에요」처럼 조사가 어색하던 것: 수는 받침에 맞춰, 식·그림·기호는 「」로 묶어서
          var lastNum = p.pick && /[0-9]$/.test(p.text) ? +p.text.slice(-1) : null;
          msg2.textContent = p.pick ? '정답은 「' + p.text + '」' + (lastNum !== null ? G.MathGen.josa(lastNum, '이에요', '예요').slice(1) : '') + '. 다음 문제로 가요.'
            : typeof p.answer === 'number' ? '정답은 ' + G.MathGen.josa(p.answer, '이에요', '예요') + '. 다음 문제로 가요.'
            : '정답은 「' + p.answer + '」! 다음 문제로 가요.';
          if (q.kind !== 'final') q.left--;
          next(1900);
        }
        fitPanel(container);
      }
    }

    // 답하는 방법
    if (p.pick) {
      p.exprs.forEach(function (e) {
        var b = el('button', 'choice wide', e.text); if (e.ans === p.answer) b.dataset.right = '1';
        b.onclick = function () { submit(e.ans === p.answer, b); }; row.appendChild(b);
      });
    } else if (fmt === 'keypad' || fmt === 'column') {
      row.className = 'keypad';
      var maxLen = fmt === 'column' ? 2 : Math.max(String(p.answer).length, (G.CURRICULUM && G.CURRICULUM.keypadDigits) || 2);
      [1, 2, 3, 4, 5, 6, 7, 8, 9, 0].forEach(function (d) {
        var b = el('button', 'key', String(d));
        b.onclick = function () { if (row.dataset.lock || q.input.length >= maxLen) return; q.input += d; display(); };
        row.appendChild(b);
      });
      var del = el('button', 'key del', '지우기'); del.onclick = function () { q.input = q.input.slice(0, -1); display(); }; row.appendChild(del);
      var ok = el('button', 'key ok', '확인');
      ok.onclick = function () {
        if (!q.input) { msg2.className = 'q-msg soft'; msg2.textContent = '숫자를 먼저 눌러요.'; return; }
        var v = fmt === 'column' ? Number(q.input.split('').reverse().join('')) : Number(q.input);   // 세로셈은 일의 자리부터 쓴다
        submit(v === p.answer, ok);
      };
      row.appendChild(ok);
      display();
    } else {
      if (p.wide) row.classList.add('wide-grid');   // 2026-12-11 긴 보기(묶음·수 배열)는 2×2 로 (한 줄이면 넷째 보기가 칸 밖으로 나갔다)
      p.choices.forEach(function (c) {
        var b = el('button', 'choice' + (p.pattern && !p.numeric ? ' pic-choice' : '') + (p.wide ? ' wide2' : '') + (p.cmp ? ' cmp-choice' : ''), String(c)); if (c === p.answer) b.dataset.right = '1';
        b.onclick = function () { submit(c === p.answer, b); }; row.appendChild(b);
      });
    }
    container.appendChild(row); container.appendChild(msg2);
    if (A.tutorial) {   // 튜토리얼: 답을 알려 준다 (정답 단추가 반짝이고, 숫자로 쓰는 문제는 답을 보여 준다)
      Array.prototype.forEach.call(row.children, function (x) { if (x.dataset.right) x.classList.add('tut-answer'); });
      if (row.className === 'keypad') container.insertBefore(el('div', 'tut-answer-tip', '정답은 ' + p.answer + '! ' + (fmt === 'column' ? '일의 자리 ' + (p.answer % 10) + '부터 눌러요' : '숫자를 누르고 「확인」')), row);
      else if (!row.querySelector('.tut-answer')) container.insertBefore(el('div', 'tut-answer-tip', '정답은 ' + p.answer + '!'), row);
    }
    if (fmt === 'column') { var tip = el('div', 'q-tip', '일의 자리부터 써요'); container.appendChild(tip); }
    fitPanel(container);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (container._quiz === q) fitPanel(container); });
  }
  /* 2026-12-12 준비 시간 문제 칸(높이가 정해진 칸)에서 글·그림이 길어 아래 「괜찮아요!」「정답은 …」 글이 칸 밖(친구 칸 뒤)으로 밀리면
   * 한 단계씩 작게 줄인다 (fit1: 글·단추를 조금 작게, fit2: 그림을 숨기고 더 작게). 보너스 창은 창이 늘어나므로 그대로 */
  function fitPanel(c) {
    if (!c || !c.classList || c.classList.contains('in-dialog')) return;
    c.classList.remove('fit1', 'fit2');
    function over() { return c.clientHeight > 0 && c.scrollHeight > c.clientHeight + 1; }
    if (!over()) return;
    c.classList.add('fit1');
    if (over()) c.classList.add('fit2');
  }

  /* ───────── 준비 시간 ───────── */
  function goPrep(kind, restore) {
    A.mode = 'prep'; A.paused = false; show('scr-prep'); closeOverlay();
    A.quiz = newQuiz(kind);
    if (restore && typeof restore.left === 'number') { A.quiz.left = restore.left; A.quiz.attempts = restore.attempts || 0; }   // 이어 하기: 남은 문제 수
    var waveText = A.tower ? (kind === 'prep' ? '1층 준비' : A.wavesDone + '층 성공') : kind === 'prep' ? '준비' : kind === 'final' ? '마무리' : kind === 'boss' ? '보스 준비' : kind === 'retry' ? '보스 다시 도전' : '웨이브 ' + A.wavesDone + ' 끝';
    $('prep-wave').textContent = waveText;
    $('btn-shop').classList.toggle('hidden', !!A.tutorial);   // 튜토리얼에는 상점이 없다
    renderQuiz($('prep-math'), A.quiz, refreshPrep);
    refreshPrep();
    if (kind === 'prep') guide('prep', '#prep-math', '문제를 풀어요', '맞히면 코인을 10개 받아요. 튜토리얼에서는 반짝이는 단추가 정답이에요. 눌러 보세요!');
    if (kind === 'wave') guide('wave', '#prep-math', '웨이브 성공!', '웨이브 사이에는 문제를 조금 더 풀어요. 모은 코인으로 친구를 더 뽑으면 더 강해져요.');
    if (kind === 'final') guide('final', '#prep-math', '마무리 문제', '정답이 ' + minCorrect() + '개가 될 때까지 문제를 조금 더 풀면 끝나요.');
    if (kind === 'boss') guide('bossPrep', '#next-info', '보스가 와요!', '다음은 보스예요! 보스는 아주 튼튼해요. 친구를 많이 뽑아 두고 「보스와 싸우기!」를 눌러요.');
  }
  function refreshCoins() { saveResume(); $('prep-coins').textContent = A.run.coins; $('bt-coins').textContent = A.run.coins; $('bt-correct').textContent = A.run.correct; refreshDrawBtns(); }
  function refreshDrawBtns() {
    var can = Col.canDraw(A.run) && !Col.full(A.run);   // 출전 칸이 가득 차면 뽑지 않는다
    $('btn-draw').disabled = !can; $('btn-draw-all').disabled = !can;
    $('btn-draw-all').textContent = Col.full(A.run) && Col.canDraw(A.run) ? '대기석까지 가득' : '모두 뽑기';
  }
  function hearts(box) {
    box.innerHTML = '';
    for (var i = 0; i < A.B.diff.life; i++) box.appendChild(img(G.Pixel.toURL('기타/생명' + (i < A.B.life ? '' : '빈'), G.MiscArt.heart(i < A.B.life))));
  }
  function spot(target, text) {
    var host = $('scr-prep'), s = host.querySelector('.spot'), r = target ? rectOf(target) : null;
    if (!r) { if (s) s.remove(); return; }
    if (!s) {
      s = el('div', 'spot');
      ['t', 'b', 'l', 'r'].forEach(function (k) { s.appendChild(el('div', 'spot-dim ' + k)); });
      s.appendChild(el('div', 'spot-ring')); s.appendChild(el('div', 'spot-text'));
      s.onclick = function (e) {
        if (!e.target.classList.contains('spot-dim') && !e.target.classList.contains('spot-text')) return;
        ['btn-draw-all', 'btn-draw'].forEach(function (id) { var b = $(id); b.classList.remove('nudge'); void b.offsetWidth; b.classList.add('nudge'); });
        var t = s.querySelector('.spot-text'); t.classList.remove('nudge'); void t.offsetWidth; t.classList.add('nudge');
      };
      host.appendChild(s);
    }
    var x0 = r.x - 8, y0 = r.y - 8, x1 = r.x + r.w + 8, y1 = r.y + r.h + 8;
    function box(n, x, y, w, h) { n.style.left = x + 'px'; n.style.top = y + 'px'; n.style.width = Math.max(0, w) + 'px'; n.style.height = Math.max(0, h) + 'px'; }
    box(s.querySelector('.t'), 0, 0, 960, y0); box(s.querySelector('.b'), 0, y1, 960, 540 - y1);
    box(s.querySelector('.l'), 0, y0, x0, y1 - y0); box(s.querySelector('.r'), x1, y0, 960 - x1, y1 - y0);
    box(s.querySelector('.spot-ring'), x0, y0, x1 - x0, y1 - y0);
    var tx = s.querySelector('.spot-text'); tx.textContent = text;
    if (x0 > 300) { tx.style.left = '40px'; tx.style.width = (x0 - 80) + 'px'; tx.style.top = (y0 + (y1 - y0) / 2 - 40) + 'px'; }
    else { tx.style.left = '120px'; tx.style.width = '720px'; tx.style.top = (y1 + 20) + 'px'; }
  }
  function refreshPrep() {
    refreshCoins(); hearts($('prep-hearts'));
    // 출전 칸
    var lu = $('lineup'); lu.innerHTML = ''; lu.style.gridTemplateColumns = 'repeat(' + A.run.slots.length + ', 1fr)';
    A.run.slots.forEach(function (uid, i) {
      var u = uid && A.run.roster.filter(function (x) { return x.uid === uid; })[0];
      var m = el('div', 'mini' + (A.selectedSlot === i ? ' sel' : '') + (u ? '' : ' empty'));
      if (u) {
        var ch = G.charById(u.id), gi = G.gradeInfo(ch.grade);
        m.style.borderColor = gi.dark;
        m.appendChild(el('span', 'job', C.jobs[ch.job].name));
        m.appendChild(img(charURL(u.id)));
        // 2026-11-26 출전 칸에 짧은 능력 (유니크부터는 자동 능력, ✨)
        var PV = C.passives, ord = ['normal', 'epic', 'unique', 'legendary', 'hidden'], pv = PV && PV[ch.job] && ord.indexOf(ch.grade) >= ord.indexOf(PV.minGrade) ? PV[ch.job] : null;
        var lg = pv && ch.grade !== 'unique' && PV.legend && PV.legend[ch.job];   // 레전더리·히든은 더 센 능력을 보여 준다
        m.appendChild(el('div', 'ability' + (lg ? ' legend' : pv ? ' passive' : ''), lg ? '🌟' + lg.short : pv ? '✨' + pv.short : C.jobs[ch.job].short));
        var gn = el('div', 'gname', gi.name); gn.style.background = gi.color; m.appendChild(gn);
        var mst = Col.starOf(u); if (mst > 1) m.appendChild(el('span', 'mini-star', new Array(mst + 1).join('★')));   // 2026-12-14 별은 그림 위 작은 표시로 (「레전더리 ★★★」가 칸보다 길어 잘렸다)
        if (u.gift) m.appendChild(el('span', 'gift-mark', '🎁'));
      } else m.appendChild(el('div', 'empty-slot', '빈 칸'));
      m.dataset.i = i;
      m.onclick = function () { if (A.prepDragDone) { A.prepDragDone = false; return; } tapSlot(i); };
      lu.appendChild(m);
    });
    var gc = $('grade-counts'), cnt = Col.countByGrade(A.run); gc.innerHTML = '';
    C.grades.forEach(function (g) { if (!cnt[g.key]) return; var c = el('span', 'gc', g.name + ' ' + cnt[g.key]); c.style.background = g.color; gc.appendChild(c); });
    var bn = Col.benchCount(A.run); if (bn) { var bc = el('span', 'gc bench', '대기 ' + bn + '/' + C.bench); gc.appendChild(bc); }   // 대기석 (합성 재료)
    fitRosterHead();
    // 전투 시작 버튼
    var q = A.quiz, ready = q && quizFinished(q), fight = $('btn-fight');
    var units = A.run.slots.filter(Boolean).length;
    if (q.kind === 'final') { fight.textContent = '결과 보기'; fight.disabled = !ready; }
    else if (A.tower) { fight.textContent = A.wavesDone === 0 ? '탑 오르기!' : '다음 층!'; fight.disabled = !ready || units === 0; }
    else { fight.textContent = q.kind === 'boss' ? '보스와 싸우기!' : q.kind === 'retry' ? '다시 싸우기!' : A.wavesDone === 0 ? '전투 시작!' : '다음 웨이브!'; fight.disabled = !ready || units === 0; }
    // 뽑을 코인이 있으면 「모두 뽑기」가, 다 뽑았으면 「전투 시작」이 움직이며 반짝인다 (자연스럽게 누르게)
    var canDraw = Col.canDraw(A.run) && !Col.full(A.run);
    $('btn-draw-all').classList.toggle('pulse', !!ready && canDraw && q.kind !== 'final');
    fight.classList.toggle('pulse', !!ready && !fight.disabled && (!canDraw || q.kind === 'final'));
    // 2026-12-14 친구가 한 명도 없으면 뽑기를 꼭 해야 해요: 뽑기 칸만 밝게 두고 나머지는 어둡게 (모달). 어두운 곳을 누르면 뽑기 단추가 흔들려요
    spot(!!ready && units === 0 && canDraw && q.kind !== 'final' ? '.draw-panel' : null, '먼저 「뽑기」로 친구를 데려와요! 친구가 있어야 싸울 수 있어요.');
    if (ready && q.kind === 'prep') guide('draw', '.draw-panel', '친구를 뽑아요', '코인 30개로 친구 1명이 와요. 「모두 뽑기」를 누르면 코인을 다 써서 한꺼번에 뽑아요.');
    var info = $('next-info');
    if (!ready) info.textContent = q.kind === 'final' ? '정답 ' + minCorrect() + '개를 채우면 끝나요' : '문제를 먼저 풀어요';
    else if (!units) info.textContent = '뽑기로 친구를 데려와요!';
    else if (q.kind === 'boss' || q.kind === 'retry') info.innerHTML = '다음: <b class="boss">' + C.boss[A.B.bossType].name + '</b> · ' + curSpeed().name;
    else if (A.tower) { var nf = A.wavesDone + 1; info.innerHTML = '다음: <b>' + nf + '층</b>' + (nf % C.tower.miniEvery === 0 ? ' <b class="boss">작은 보스</b>' : '') + ' · ' + curSpeed().name; }
    else info.innerHTML = '다음: <b>웨이브 ' + (A.wavesDone + 1) + '</b> · ' + curSpeed().name;
  }
  /* 2026-12-14 출전 칸 제목 줄이 넘치면(등급이 많을 때) 안내 글을 숨기고, 그래도 넘치면 등급 표를 작게 한다. 글씨가 잘리지 않게 */
  function fitRosterHead() {
    var rp = document.querySelector('#scr-prep .roster-panel'), head = rp && rp.querySelector('.roster-head'); if (!head) return;
    rp.classList.remove('nohint', 'tight');
    if (!head.clientWidth) return;   // 화면이 아직 안 보이면 재지 않는다
    if (head.scrollWidth > head.clientWidth + 1) rp.classList.add('nohint');
    if (head.scrollWidth > head.clientWidth + 1) rp.classList.add('tight');
  }
  /* 2026-12-01 준비 화면에서도 끌어다 놓아 자리를 바꾼다 (전투 화면과 같은 방법). 누르기 두 번도 그대로 된다 */
  function prepDragInit() {
    var lu = $('lineup'), d = null;
    function slotEl(e) { var t = document.elementFromPoint(e.clientX, e.clientY); return t && t.closest ? t.closest('#lineup .mini') : null; }
    lu.addEventListener('pointerdown', function (e) {
      var m = e.target.closest && e.target.closest('.mini'); if (!m || A.mode !== 'prep') return;
      d = { i: +m.dataset.i, x: e.clientX, y: e.clientY, moved: false, pid: e.pointerId };   // 붙잡기(capture)는 실제로 끌기 시작할 때만: 그냥 누르기는 click 이 받아야 한다
    });
    lu.addEventListener('pointermove', function (e) {
      if (!d) return;
      if (!d.moved && Math.hypot(e.clientX - d.x, e.clientY - d.y) > 12) { d.moved = true; try { lu.setPointerCapture(d.pid); } catch (err) {} var src = lu.children[d.i]; if (src) src.classList.add('dragging'); }
      if (d.moved) { var over = slotEl(e); Array.prototype.forEach.call(lu.children, function (c) { c.classList.toggle('drop', c === over && +c.dataset.i !== d.i); }); e.preventDefault(); }
    });
    function end(e) {
      if (!d) return; var dd = d; d = null;
      Array.prototype.forEach.call(lu.children, function (c) { c.classList.remove('dragging', 'drop'); });
      if (!dd.moved) return;   // 그냥 누른 것은 click 이 처리한다
      A.prepDragDone = true; setTimeout(function () { A.prepDragDone = false; }, 0);
      var over = e.type === 'pointerup' ? slotEl(e) : null, j = over ? +over.dataset.i : -1;
      if (j >= 0 && j !== dd.i && (A.run.slots[dd.i] || A.run.slots[j])) { Col.swapSlots(A.run, dd.i, j); A.selectedSlot = -1; refreshPrep(); }
    }
    lu.addEventListener('pointerup', end); lu.addEventListener('pointercancel', end);
    lu.addEventListener('dragstart', function (e) { e.preventDefault(); });   // 마우스: 그림을 브라우저가 끌어 가지 않게
  }
  /* 2026-12-14 친구를 누르면 능력 카드가 뜬다 (사용자 요청). 아무 칸도 안 고른 채 친구를 누르면 카드, 카드의 「자리 바꾸기」로 고른 뒤 다른 칸을 누르면 바꾼다.
   * 빈 칸을 먼저 누르거나, 이미 고른 칸이 있을 때 누르기는 예전처럼 자리 바꾸기. 끌어다 놓기도 그대로 */
  function tapSlot(i) {
    if (A.selectedSlot < 0 && A.run.slots[i]) { charCard(i); return; }
    if (A.selectedSlot < 0) { A.selectedSlot = i; }
    else if (A.selectedSlot === i) { A.selectedSlot = -1; }
    else { Col.swapSlots(A.run, A.selectedSlot, i); A.selectedSlot = -1; }
    refreshPrep();
  }

  /* 능력 카드: 숫자는 전투와 같은 계산(Bt.unitStats: 등급·별·테마·상점 강화)에서 가져온다 */
  function oneDec(x) { var r = Math.round(x * 10) / 10; return String(r); }
  function statBar(label, val, frac, text) {
    var row = el('div', 'cc-stat'); row.appendChild(el('span', 'cc-sl', label));
    var bar = el('span', 'cc-bar'), n = Math.max(1, Math.min(5, Math.round(frac * 5)));
    for (var k = 0; k < 5; k++) bar.appendChild(el('i', k < n ? 'on' : ''));
    row.appendChild(bar); row.appendChild(el('b', 'cc-val', val)); if (text) row.appendChild(el('small', 'cc-sub', text));
    return row;
  }
  function charCard(i) {
    var uid = A.run.slots[i], u = uid && A.run.roster.filter(function (x) { return x.uid === uid; })[0]; if (!u) return;
    var ch = G.charById(u.id), gi = G.gradeInfo(ch.grade), job = C.jobs[ch.job], star = Col.starOf(u);
    var stageNo = A.B ? A.B.stageNo : A.stageNo, s = Bt.unitStats(u.id, stageNo, A.B ? A.B.shop : A.progress.shop, star);
    var d = el('div', 'dialog char-card g-' + ch.grade); d.style.borderColor = gi.dark;
    // 왼쪽: 그림·이름·등급
    var L = el('div', 'cc-left'); L.style.background = gi.light;
    L.appendChild(img(charURL(u.id), 'cc-pic', 128, 128));
    var g = el('div', 'dc-grade', gi.name); g.style.background = gi.color; L.appendChild(g);
    L.appendChild(el('div', 'cc-name', ch.name));
    L.appendChild(el('div', 'cc-job', job.name));
    if (star) L.appendChild(el('div', 'cc-starline', new Array(star + 1).join('★') + new Array(Col.maxStar() - star + 1).join('☆')));
    if (u.gift) L.appendChild(el('div', 'cc-gift', '🎁 선생님 선물'));
    d.appendChild(L);
    // 오른쪽: 능력
    var R = el('div', 'cc-right');
    R.appendChild(el('div', 'cc-desc', ch.desc || ''));
    var maxAtk = 22 * 7.7 * 1.1;   // 가장 센 히든 검사(+테마) 기준
    R.appendChild(statBar('💪 힘', String(Math.round(s.atk)), Math.sqrt(s.atk / maxAtk)));
    R.appendChild(statBar('⚡ 빠르기', oneDec(s.interval) + '초', 0.55 / s.interval, '에 한 번'));
    R.appendChild(statBar('🎯 거리', s.range >= 300 ? '멀리' : s.range >= 240 ? '보통' : '가까이', (s.range - 150) / 230));
    var jobText = {
      sword: '가까운 적 한 명을 세게 때려요.',
      archer: '먼 적 한 명을 빠르게 쏴요.',
      mage: '맞은 곳 둘레의 적 여러 명을 한꺼번에 펑!',
      knight: '때린 적을 뒤로 밀어내요.',
      chef: '바로 옆 친구들 공격이 ' + Math.round(job.buff * 100) + '% 빨라져요.',
      ice: '맞은 적이 ' + oneDec(s.slowSec) + '초 동안 느려져요.'
    }[ch.job] || job.style;
    var ab = el('div', 'cc-ab'); ab.appendChild(el('b', '', '🗡️ 하는 일')); ab.appendChild(el('span', '', jobText)); R.appendChild(ab);
    var PV = C.passives, pv = s.passive && PV[ch.job];
    if (pv && !(ch.job === 'archer' && s.legend)) {   // 레전더리 궁수는 「세 배 화살」이 치명타를 대신한다
      var more = '';
      if (ch.job === 'sword') more = ' (' + oneDec(s.stun) + '초)';
      else if (ch.job === 'archer' && !s.legend) more = ' (100번 중 ' + Math.round(s.crit * 100) + '번쯤)';
      else if (ch.job === 'chef') more = ' (' + Math.round(job.buff * 100) + '% → ' + Math.round(s.buff * 100) + '%)';
      else if (ch.job === 'ice') more = ' (100번 중 ' + Math.round(s.freeze * 100) + '번쯤, ' + oneDec(s.freezeSec) + '초)';
      if (ch.job === 'sword' || ch.job === 'ice') more += ' 보스에게는 안 통해요.';
      var p = el('div', 'cc-ab passive'); p.appendChild(el('b', '', '✨ ' + pv.name)); p.appendChild(el('span', '', pv.desc + more)); R.appendChild(p);
    }
    var lg = s.legend && PV.legend[ch.job];
    if (lg) {
      var lm = '';
      if (lg.crit) lm = ' (100번 중 ' + Math.round(lg.crit * 100) + '번쯤)';
      if (lg.cleaveMul) lm = ' (힘의 ' + Math.round(lg.cleaveMul * 100) + '%로)';
      if (lg.allBuff) lm = ' (' + Math.round(lg.allBuff * 100) + '%)';
      if (lg.stun) lm = ' (' + oneDec(s.stun) + '초) 보스에게는 안 통해요.';
      var q = el('div', 'cc-ab legend'); q.appendChild(el('b', '', '🌟 ' + lg.name)); q.appendChild(el('span', '', lg.desc + lm)); R.appendChild(q);
    }
    if (ch.theme) {
      var ts = G.stageByNo(ch.theme), here = s.atk > 0 && Bt.unitStats(u.id, -1, A.B ? A.B.shop : A.progress.shop, star).atk < s.atk - 0.001;
      var th = el('div', 'cc-ab theme' + (here ? ' on' : ''));
      th.appendChild(el('b', '', '🗺️ 좋아하는 곳')); th.appendChild(el('span', '', (ts ? '「' + ts.name + '」' : '') + ' 판에서 힘이 10% 세져요.' + (here ? ' 지금 이 판이에요!' : '')));
      R.appendChild(th);
    }
    if (star && star < Col.maxStar()) R.appendChild(el('div', 'cc-note', '같은 친구가 또 오면 별이 올라 더 세져요.'));
    var bs = el('div', 'cc-btns');
    var sw = el('button', 'btn orange', '자리 바꾸기'); sw.onclick = function () { closeOverlay(); A.selectedSlot = i; refreshPrep(); toast('바꿀 칸을 눌러요!'); };
    var cl = el('button', 'btn sky', '닫기'); cl.onclick = function () { closeOverlay(); };
    bs.appendChild(sw); bs.appendChild(cl); R.appendChild(bs);
    d.appendChild(R);
    overlay(d);
    $('overlay').onclick = function (e) { if (e.target === $('overlay')) closeOverlay(); };   // 카드 밖을 눌러도 닫힌다
  }

  /* ───────── 뽑기 (5장) ───────── */
  /* 2026-12-11 레전더리 별 글자: 2성부터 ★★ */
  function starText(n) { return n > 1 ? ' ' + new Array(n + 1).join('★') : ''; }
  // starUp: 이미 있던 레전더리의 별이 오른 경우 (새로 온 친구가 아니다)
  function cardNode(id, isNew, star, starUp) {
    var ch = G.charById(id), gi = G.gradeInfo(ch.grade), c = el('div', 'draw-card g-' + ch.grade + (starUp ? ' star-up' : ''));   // 2026-12-10 등급 class: 유니크부터 반짝임
    c.style.borderColor = gi.dark; c.style.background = gi.light;
    if (isNew) c.appendChild(el('div', 'new-badge', '처음!'));
    else if (starUp) c.appendChild(el('div', 'new-badge star', starUp + '성!'));
    c.appendChild(img(charURL(id), '', 96, 96));
    var g = el('div', 'dc-grade', gi.name + starText(star || 0)); g.style.background = gi.color; c.appendChild(g);
    c.appendChild(el('div', 'dc-name', ch.name));
    c.appendChild(el('div', 'dc-job', C.jobs[ch.job].name + ' · ' + C.jobs[ch.job].style));
    var PV = C.passives, order = ['normal', 'epic', 'unique', 'legendary', 'hidden'];
    if (PV && PV[ch.job] && order.indexOf(ch.grade) >= order.indexOf(PV.minGrade)) c.appendChild(el('div', 'dc-passive', '✨ ' + PV[ch.job].name + ': ' + PV[ch.job].desc));   // 자동 능력
    var LG = PV && PV.legend && ch.grade !== 'unique' && order.indexOf(ch.grade) >= order.indexOf(PV.minGrade) && PV.legend[ch.job];
    if (LG) c.appendChild(el('div', 'dc-passive legend', '🌟 ' + LG.name + ': ' + LG.desc));   // 레전더리 능력
    return c;
  }
  function afterDraw(results) {
    var merges = (results.merges || []).concat(Col.autoMerge(A.run, A.book));
    var rewards = Ch.record(A.progress, A.book, {}).concat(Ch.checkBook(A.book, A.progress));   // 2026-12-11 별 3개 도전 과제는 뽑자마자
    saveAll();
    if (rewards.length) setTimeout(function () { toast(rewards.map(function (x) { return x.text; }).join(' / ') + '!', 3500); }, 300);
    // 2026-12-10 뽑기 소리·반짝이: 온 친구 가운데 가장 높은 등급으로
    var GO = ['normal', 'epic', 'unique', 'legendary', 'hidden'], best = 'normal';
    results.forEach(function (r) { if (GO.indexOf(r.grade || G.charById(r.charId).grade) > GO.indexOf(best)) best = r.grade || G.charById(r.charId).grade; });
    // 2026-12-15 유니크·레전더리가 오면 먼저 큰 연출을 보여 주고, 그다음 늘 보던 결과 창
    if (GO.indexOf(best) >= GO.indexOf('unique')) { rareReveal(results, best, function () { showDrawResult(results, merges, best, true); }); return; }
    showDrawResult(results, merges, best, false);
  }
  function showDrawResult(results, merges, best, revealed) {
    var d = el('div', 'dialog draw-dialog');
    if (!revealed) sfx('draw', best);
    if (best === 'legendary' || best === 'hidden') setTimeout(function () { confetti(30, 480, 200, ['🌟', '✨', '💎', '🎉', '👑']); }, 250);
    else if (best === 'unique') setTimeout(function () { confetti(14, 480, 200, ['✨', '⭐', '🧡']); }, 250);
    d.appendChild(el('h2', '', (best === 'legendary' || best === 'hidden' ? '🌟 ' + G.gradeInfo(best).name + '! ' : best === 'unique' ? '✨ ' : '') + (results.length > 1 ? results.length + '명이 왔어요!' : '새 친구!')));
    // 2026-11-26 합성이 있으면 카드를 작게 (합성 그림과 「좋아요」가 화면 밖으로 밀려났다)
    var row = el('div', 'draw-row' + (results.length > 8 ? ' tiny' : results.length > 4 || (results.merges || []).length || merges.length ? ' many' : ''));
    results.forEach(function (r) { row.appendChild(cardNode(r.charId, r.isNew, r.star, r.starUp)); });
    d.appendChild(row);
    // 2026-12-11 레전더리 별이 오르면 알려 준다
    var ups = results.concat(merges).filter(function (r) { return r.starUp; });
    if (ups.length) d.appendChild(el('div', 'full-note star-note', ups.map(function (r) { return G.charById(r.charId || r.result).name + ' ' + r.starUp + '성!'; }).join(' · ') + (ups.some(function (r) { return r.starUp >= Col.maxStar(); }) ? ' 가장 높은 별이에요!' : ' 같은 친구가 또 와서 더 세졌어요.')));
    if (merges.length) { d.appendChild(mergeAnim(merges)); setTimeout(function () { sfx('merge'); }, 800); }
    if (results.full) d.appendChild(el('div', 'full-note', '출전 칸과 대기석이 가득 찼어요! 남은 코인은 다음에 써요.'));
    var ok = el('button', 'btn big green', '좋아요'); ok.onclick = function () {
      closeOverlay(); refreshPrep();
      guide('lineup', '.roster-panel', '출전 칸', '뽑은 친구는 여기에 서서 싸워요. 같은 등급 친구가 모이면 저절로 합쳐져서 더 센 친구가 돼요. 친구를 누르면 능력 카드가 나와요. 친구를 끌어다 놓으면 자리를 바꿔요. 전투 중에도 끌어서 바꿀 수 있어요.');
      guide('fight', '#btn-fight', '전투 시작!', '준비가 끝나면 이 버튼을 눌러요. 전투가 시작돼요!');
    };
    d.appendChild(ok); overlay(d);
    // 「좋아요」는 늘 창 아래에 보이고, 나머지가 넘치면 그 칸만 굴린다
    var body = el('div', 'draw-body'); Array.prototype.slice.call(d.childNodes).forEach(function (n) { if (n !== ok) body.appendChild(n); }); d.insertBefore(body, ok);
    refreshPrep();
  }
  /* 2026-12-15 뽑기 큰 연출
   * 유니크: 화면이 조금 어두워지고 주황 빛이 터지며 친구가 크게 튀어나와요 (약 1.6초 뒤 저절로 넘어가요).
   * 레전더리·히든: 화면이 깜깜해지고 상자가 흔들리다 번쩍! 빛줄기가 돌고 친구가 아주 크게 나와요. 「좋아요」를 눌러야 넘어가요 (전설이 여럿이면 한 명씩).
   * 어디를 눌러도 연출을 건너뛰고 끝 모습으로 바로 가요 (수업 시간을 아끼게). */
  function rareReveal(results, best, done) {
    var GO = ['normal', 'epic', 'unique', 'legendary', 'hidden'];
    function gOf(r) { return r.grade || G.charById(r.charId).grade; }
    var legends = results.filter(function (r) { return GO.indexOf(gOf(r)) >= 3; });
    var uniques = results.filter(function (r) { return gOf(r) === 'unique'; });
    var game = $('game'), layer = el('div', 'rr'), timers = [], finished = false;
    function later(fn, ms) { timers.push(setTimeout(fn, ms)); }
    function clear() { timers.forEach(clearTimeout); timers = []; }
    function end() { if (finished) return; finished = true; clear(); layer.remove(); done(); }
    game.appendChild(layer); $('toast').classList.add('hidden');   // 남아 있던 알림 글은 지운다
    if (!legends.length) {   // 유니크
      layer.className = 'rr rr-uniq';
      layer.appendChild(el('div', 'rr-burst'));
      var row = el('div', 'rr-row');
      uniques.slice(0, 3).forEach(function (r, i) {
        var ch = G.charById(r.charId), gi = G.gradeInfo('unique'), c = el('div', 'rr-uchar');
        c.style.animationDelay = (0.15 + i * 0.15) + 's';
        c.appendChild(img(charURL(r.charId), 'rr-uimg', 120, 120));
        c.appendChild(el('div', 'rr-uname', ch.name)); row.appendChild(c);
      });
      layer.appendChild(row);
      var tag = el('div', 'rr-utitle', '✨ 유니크' + (uniques.length > 1 ? ' ' + uniques.length + '명' : '') + '! ✨'); layer.appendChild(tag);
      sfx('draw', 'unique');
      later(function () { confetti(14, 480, 230, ['✨', '⭐', '🧡']); }, 200);
      layer.onclick = end; later(end, 1700);
      return;
    }
    layer.className = 'rr rr-legend';
    var k = 0;
    function showOne() {
      clear(); layer.innerHTML = ''; layer.classList.remove('skip', 'shown');
      var r = legends[k], ch = G.charById(r.charId), g = gOf(r), gi = G.gradeInfo(g);
      var rays = el('div', 'rr-rays'); layer.appendChild(rays);
      layer.appendChild(el('div', 'rr-glow'));
      var chest = img(G.Pixel.toURL('기타/뽑기상자', G.MiscArt.chest()), 'rr-chest', 128, 128); layer.appendChild(chest);
      layer.appendChild(el('div', 'rr-flash'));
      var card = el('div', 'rr-card');
      card.appendChild(el('div', 'rr-top', g === 'hidden' ? '🔮 히든 등장! 🔮' : '👑 전설 등장! 👑'));
      var pic = img(charURL(r.charId), 'rr-img', 190, 190); card.appendChild(pic);
      var pill = el('div', 'rr-grade', gi.name + (r.star > 1 ? ' ' + new Array(r.star + 1).join('★') : '')); pill.style.background = gi.color; card.appendChild(pill);
      card.appendChild(el('div', 'rr-name', ch.name));
      card.appendChild(el('div', 'rr-job', C.jobs[ch.job].name + ' · ' + C.jobs[ch.job].style + (r.isNew ? ' · 처음 만났어요!' : r.starUp ? ' · 별이 올랐어요!' : '')));
      var last = k === legends.length - 1;
      var ok = el('button', 'btn big green rr-ok', last ? '우와! 좋아요' : '다음 전설 보기 (' + (k + 1) + '/' + legends.length + ')');
      ok.onclick = function (e) { e.stopPropagation(); if (!layer.classList.contains('shown')) { skip(); return; } if (last) end(); else { k++; showOne(); } };
      card.appendChild(ok); layer.appendChild(card);
      function boom() { sfx('draw', g); confetti(34, 480, 200, ['🌟', '✨', '💎', '🎉', '👑']); game.classList.remove('shake'); void game.offsetWidth; game.classList.add('shake'); }
      function skip() { if (layer.classList.contains('shown')) return; clear(); layer.classList.add('skip', 'shown'); boom(); }
      later(boom, 1050);
      later(function () { layer.classList.add('shown'); }, 1900);
      layer.onclick = skip;
    }
    showOne();
  }
  function doDraw() {
    if (Col.full(A.run)) { toast('출전 칸과 대기석이 가득 찼어요!'); return; }
    var r = Col.draw(A.run, A.book); if (r) afterDraw([r]);
  }
  /* 합성 애니메이션: 재료 친구들이 가운데로 모여 번쩍! 한 다음 새 친구가 튀어나온다. 합성이 여럿이면 차례로 */
  function mergeAnim(merges) {
    var box = el('div', 'merge-note');
    box.appendChild(el('div', 'merge-title', '합성!'));
    var list = el('div', 'merge-list');
    merges.slice(0, 2).forEach(function (m, k) {
      var delay = k * 1.1, row = el('div', 'merge-row');
      var mats = el('div', 'merge-mats');
      m.mats.forEach(function (id, i) {
        var im = img(charURL(id), 'merge-mat', 44, 44), mid = (m.mats.length - 1) / 2;
        im.style.setProperty('--dx', ((mid - i) * 48) + 'px'); im.style.animationDelay = (delay + 0.25) + 's';
        mats.appendChild(im);
      });
      row.appendChild(mats);
      var burst = el('div', 'merge-burst'); burst.style.animationDelay = (delay + 0.85) + 's'; row.appendChild(burst);
      var res = cardNode(m.result, m.isNew, m.star, m.starUp); res.classList.add('merge-res'); res.style.animationDelay = (delay + 0.95) + 's';
      row.appendChild(res);
      list.appendChild(row);
    });
    if (merges.length > 2) list.appendChild(el('div', 'merge-more', '그리고 ' + (merges.length - 2) + '번 더 합성했어요!'));
    box.appendChild(list);
    return box;
  }
  function doDrawAll() { var r = Col.drawAll(A.run, A.book); if (r.length) afterDraw(r); }

  /* ───────── 전투 ───────── */
  function startBattle() {
    if (A.quiz.kind === 'final') { finishStage(true); return; }
    if (A.quiz.kind === 'boss' || A.quiz.kind === 'retry') { startBossFight(A.quiz.kind === 'retry'); return; }
    A.selectedSlot = -1;
    if (A.tower) { startTowerFloor(); return; }
    Bt.setLineup(A.B, Col.lineup(A.run));
    var sp = curSpeed();
    Bt.startWave(A.B, sp, A.wavesDone >= C.battleTime.minWaves);
    A.mode = 'battle'; A.paused = false; show('scr-battle'); refreshSpeed(); cancelTarget(); refreshSkill(); fieldReady();
    $('bt-wave').textContent = '웨이브 ' + A.B.wave;
    hearts($('bt-hearts')); refreshCoins();
    banner('웨이브 ' + A.B.wave + (A.B.turbo ? ' · 터보!' : ''));
    battleGuides();
  }
  function battleGuides() {
    guide('path', { x: 50, y: 80, w: 860, h: 410 }, '적이 와요!', '적은 길을 따라 빙글빙글 돌아요. 친구들은 저절로 공격해요. 싸우는 중에도 친구를 끌어서 다른 칸에 놓으면 자리를 바꿔요.');
    guide('hearts', '#bt-hearts', '하트를 지켜요', '적이 길을 한 바퀴 다 돌 때마다 하트가 하나 줄어요. 적은 쓰러질 때까지 계속 돌아요. 하트가 다 없어지면 져요!');
    guide('speed', '#speed-btn', '빠르기와 멈춤', '▶▶ 버튼으로 전투를 빠르게 할 수 있어요. 쉬고 싶으면 옆의 「멈춤」을 눌러요.');
  }
  /* 도전의 탑 한 층 (10-2). 5층마다 배경(길과 적)이 바뀐다: 생명·영웅 힘은 이어 간다 */
  function startTowerFloor() {
    var floor = A.wavesDone + 1, th = Ch.towerTheme(floor), old = A.B;
    if (th !== old.stageNo) {
      A.B = Bt.create(th, Col.lineup(A.run), A.heroId, A.diffKey, { extraSlot: A.run.slots.length > C.slots, tower: true, shop: A.progress.shop });
      A.B.life = old.life; A.B.lifeLost = old.lifeLost; A.B.hero.cd = old.hero.cd;
      G.Render.drawBackground(th, A.B);
    }
    Bt.setLineup(A.B, Col.lineup(A.run));
    Bt.startTowerFloor(A.B, floor, curSpeed());
    A.tower.floor = floor;
    A.mode = 'battle'; A.paused = false; show('scr-battle'); refreshSpeed(); cancelTarget(); refreshSkill(); fieldReady();
    $('bt-wave').textContent = floor + '층';
    hearts($('bt-hearts')); refreshCoins();
    banner(floor + '층' + (floor % C.tower.miniEvery === 0 ? ' · 작은 보스!' : th !== old.stageNo ? ' · ' + G.stageByNo(th).name : ''));
    battleGuides();
  }
  function banner(text) {
    var b = $('wave-banner'); b.textContent = text; b.classList.remove('hidden');
    b.style.animation = 'none'; void b.offsetWidth; b.style.animation = '';
    clearTimeout(banner.tm); banner.tm = setTimeout(function () { b.classList.add('hidden'); }, 1400);
  }
  function onEvents(evs) {
    evs.forEach(function (e) {
      if (e.type === 'escape') { sfx('hurt'); hearts($('bt-hearts')); $('game').classList.remove('shake'); void $('game').offsetWidth; $('game').classList.add('shake'); }
      if (e.type === 'turboCoin') { A.run.coins += e.coin; floatText(e.x, e.y - 50, '+' + e.coin, 'coin'); refreshCoins(); }
      if (e.type === 'gimmick') banner(e.text);
      if (e.type === 'lose') { sfx('lose'); A.mode = 'over'; setTimeout(function () { finishStage(false); }, 600); }
      if (e.type === 'heroHit') banner('영웅이 맞아서 잠깐 기절했어요!');
      if (e.type === 'bossDown') {
        sfx('win'); confetti(24, 480, 220);
        A.mode = 'between'; hideBossUI(); clearBubbles();
        banner(C.boss[A.B.bossType].name + '를 물리쳤어요!');
        setTimeout(function () { if (A.run.correct < minCorrect()) goPrep('final'); else finishStage(true); }, 1500);
      }
      if (e.type === 'waveEnd') sfx('wave');
      if (e.type === 'waveEnd' && A.tower) {
        A.wavesDone++; clearBubbles(); A.mode = 'between';
        banner(A.wavesDone + '층 성공!');
        setTimeout(function () { goPrep('wave'); }, 900);
        return;
      }
      if (e.type === 'waveEnd' && A.B.bossType && !A.B.bossPhase) {   // 보스 스테이지: 부하 웨이브 2개 → 보스
        A.wavesDone++; clearBubbles(); A.mode = 'between';
        var toBoss = A.wavesDone >= (TQ() ? TQ().minionWaves : C.boss.minionWaves);
        banner(toBoss ? '보스가 다가와요!' : '웨이브 ' + A.wavesDone + ' 성공!');
        setTimeout(function () { goPrep(toBoss ? 'boss' : 'wave'); }, 1000);
        return;
      }
      if (e.type === 'waveEnd' && !A.B.bossType) {
        A.wavesDone++;
        clearBubbles();
        if (TQ() ? A.wavesDone < TQ().waves : Bt.wantsAnotherWave(A.wavesDone, A.B.plannedReal, curSpeed())) { banner('웨이브 ' + A.wavesDone + ' 성공!'); A.mode = 'between'; setTimeout(function () { goPrep('wave'); }, 900); }
        else {
          A.mode = 'between';
          banner('모든 웨이브 성공!');
          setTimeout(function () { if (A.run.correct < minCorrect()) goPrep('final'); else finishStage(true); }, 1100);
        }
      }
    });
  }

  /* ───────── 보스전 화면 (8장) ─────────
   * 위: 보스 체력 막대 / 왼쪽 아래: 보스 문제 칸 (전투를 멈추지 않는다) / 오른쪽 아래: 문어 다리 (문어 대장)
   * 화면을 누르거나 끌면 영웅이 그쪽으로 움직인다 */
  function startBossFight(retry) {
    var B = A.B;
    Bt.setLineup(B, Col.lineup(A.run));
    if (retry) {   // 다시 도전: 생명을 채우고 보스 체력은 절반부터
      B.life = B.diff.life; B.boss.hp = Math.min(B.boss.hp, B.boss.maxHp * 0.5); B.boss.s = 0; B.boss.stunT = 0;
      B.enemies = [B.boss]; B.hazards = []; B.bossPhase = true; B.pips = 0; B.combo = 0;
      B.hero.x = B.heroPos.x; B.hero.y = B.heroPos.y; B.hero.tx = B.hero.x; B.hero.ty = B.hero.y; B.hero.stunT = 0;
      A.retried = true;
    } else Bt.startBoss(B);
    A.mode = 'battle'; A.paused = false; show('scr-battle'); refreshSpeed(); cancelTarget(); clearBubbles(); fieldReady();
    $('bt-wave').textContent = '보스전'; hearts($('bt-hearts')); refreshCoins();
    $('boss-ui').classList.remove('hidden'); $('drag-layer').classList.remove('hidden');
    $('boss-name').textContent = C.boss[B.bossType].name;
    var hasLegs = B.bossType === 'octopus' && B.legs && B.legs.length;   // 2026-12-11 학년 설정에서 10 만들기 다리를 끌 수 있다
    $('legs-panel').classList.toggle('hidden', !hasLegs);
    A.legSel = -1; A.legSig = '';
    newBossProblem();
    banner(C.boss[B.bossType].name + ' 등장!');
    guide('bossQuiz', '#boss-quiz', '보스 문제', '보스전에서는 문제를 푸는 동안에도 전투가 이어져요. 맞힐 때마다 필살기 칸이 차고, 3칸이 다 차면 영웅 능력을 쓸 수 있어요.');
    if (hasLegs) guide('legs', '#legs-panel', '문어 다리 자르기', '더해서 10이 되는 다리 두 개를 눌러요. 다리를 다 자르면 문어가 기절해서 공격이 훨씬 잘 들어가요!');
    else guide('move', { x: 50, y: 80, w: 860, h: 410 }, '영웅 움직이기', '화면을 누르거나 끌면 영웅이 그쪽으로 걸어가요. 빨간 원이 생기면 얼른 피해요!');
    toast(B.bossType === 'scorpion' ? '영웅을 끌어서 빨간 원을 피해요!' : hasLegs ? '다리 숫자 두 개로 10을 만들면 싹둑!' : '문제를 맞혀 필살기를 모아요!', 3500);
  }
  function hideBossUI() { $('boss-ui').classList.add('hidden'); if (A.B) A.B.drag = null; }
  function newBossProblem() {
    var st = G.stageByNo(A.stageNo), p = G.MathGen.make(st.types), box = $('boss-quiz');
    for (var rr0 = 0; p.g4 && p.long && rr0 < 20; rr0++) p = G.MathGen.make(st.types);   // 2026-12-14 4학년: 보스 문제는 빨리 푸는 계산 문제로 (긴 글·도형은 다시 뽑는다)
    if (p && p.g4 && p.long) p = G.MathGen.make(['F5', 'F6', 'D2', 'D3']);   // 2026-12-15 그래프·다각형 섬처럼 긴 문제뿐인 스테이지도 보스는 짧은 계산 문제
    var g4 = !!p.g4;
    A.bq = { p: p, lock: false, timeLeft: A.B.bossType === 'scorpion' ? C.boss.scorpion.quickSec : 0 };
    box.innerHTML = '';
    var head = el('div', 'bq-head');
    head.appendChild(el('span', '', '보스 문제'));
    if (A.B.bossType === 'demon' && A.B.demonPhase === 3) head.appendChild(el('span', 'bq-combo', '연속 정답 ' + A.B.combo + ' / ' + C.boss.demon.comboNeed));
    box.appendChild(head);
    if (g4) { var bt = el('div', 'bq-text g4-bq' + (p.long ? ' long' : '')); bt.innerHTML = p.long ? p.story : p.html; box.appendChild(bt); }
    else box.appendChild(el('div', 'bq-text' + (p.custom && p.text.length > 14 ? ' long' : ''), p.text + (G.MathGen.needsEq(p) ? ' = ?' : '')));
    if (A.bq.timeLeft) { var bar = el('div', 'bq-timer'); bar.appendChild(el('i', '')); box.appendChild(bar); }
    var row = el('div', 'bq-choices');
    p.choices.forEach(function (c) {
      var b = el('button', 'choice small' + (g4 ? ' g4-choice' : ''), String(c));
      if (g4) { b.innerHTML = G.G4.label(p, c); if (G.G4.eqv(p.kind, c, p.answer)) b.dataset.right = '1'; }
      b.onclick = function () {
        if (A.bq.lock || A.mode !== 'battle') return;
        A.bq.lock = true;
        var ok = g4 ? G.G4.eqv(p.kind, c, p.answer) : c === p.answer, evs = [];
        if (g4 && !ok) { var rb = row.querySelector('[data-right]'); if (rb) rb.classList.add('show-answer'); }
        Col.answer(A.run, ok, p.type); sfx(ok ? 'right' : 'wrong');
        var r = Bt.bossAnswer(A.B, ok, evs);
        b.classList.add(ok ? 'right' : 'wrong');
        if (ok) { var rr = b.getBoundingClientRect(), gr = $('game').getBoundingClientRect(); floatText((rr.left - gr.left) / A.scale + 10, (rr.top - gr.top) / A.scale - 20, '필살기 +1', 'coin'); }
        refreshCoins(); refreshSkill();
        if (r.final) banner('마지막 일격!');
        onEvents(evs);
        setTimeout(function () { if (A.mode === 'battle' && A.B.bossPhase) newBossProblem(); }, ok ? 450 : g4 ? 1600 : 900);
      };
      row.appendChild(b);
    });
    box.appendChild(row);
  }
  function renderLegs() {
    var B = A.B, sig = B.legs.map(function (l) { return l.n + (l.cut ? 'x' : ''); }).join(',') + '|' + A.legSel;
    if (sig === A.legSig) return; A.legSig = sig;
    var box = $('legs-panel'); box.innerHTML = '';
    var allCut = B.legs.every(function (l) { return l.cut; });
    box.appendChild(el('div', 'legs-head', allCut ? '다리를 다 잘랐어요! 문어가 기절!' : '더해서 10이 되는 다리 두 개를 눌러요'));
    var row = el('div', 'legs-row');
    B.legs.forEach(function (l, i) {
      var b = el('button', 'leg' + (l.cut ? ' cut' : '') + (A.legSel === i ? ' sel' : ''), l.cut ? '✂' : String(l.n));
      b.onclick = function () {
        if (l.cut || A.mode !== 'battle') return;
        if (A.legSel < 0) { A.legSel = i; renderLegs(); return; }
        if (A.legSel === i) { A.legSel = -1; renderLegs(); return; }
        var ok = Bt.cutLegs(A.B, A.legSel, i);
        Col.answer(A.run, ok, 'A3'); refreshCoins();
        if (ok) { banner('싹둑! ' + B.legs[A.legSel].n + ' + ' + l.n + ' = 10'); if (B.legs.every(function (x) { return x.cut; })) setTimeout(function () { banner('문어 대장 기절! 지금이에요!'); }, 900); }
        else { box.classList.remove('shake'); void box.offsetWidth; box.classList.add('shake'); toast(B.legs[A.legSel].n + ' + ' + l.n + ' = ' + (B.legs[A.legSel].n + l.n) + ', 10이 아니에요'); }
        A.legSel = -1; renderLegs();
      };
      row.appendChild(b);
    });
    box.appendChild(row);
  }
  function refreshBossUI(realDt) {
    var B = A.B; if (!B || !B.bossPhase || !B.boss) return;
    $('boss-fill').style.width = Math.max(0, B.boss.hp / B.boss.maxHp * 100) + '%';
    var phase = B.bossType === 'demon' ? ' · ' + B.demonPhase + '단계' : B.boss.stunT > 0 ? ' · 기절!' : '';
    var nm = C.boss[B.bossType].name + phase; if ($('boss-name').textContent !== nm) $('boss-name').textContent = nm;
    if (B.bossType === 'octopus' && B.legs && B.legs.length) renderLegs();
    if (A.bq && A.bq.timeLeft && !A.bq.lock) {   // 전갈 왕: 빨리 맞히기
      A.bq.timeLeft -= realDt;
      var bar = document.querySelector('#boss-quiz .bq-timer i'); if (bar) bar.style.width = Math.max(0, A.bq.timeLeft / C.boss.scorpion.quickSec * 100) + '%';
      if (A.bq.timeLeft <= 0) newBossProblem();
    }
    var combo = document.querySelector('#boss-quiz .bq-combo');
    if (B.bossType === 'demon' && B.demonPhase === 3 && !combo && !A.bq.lock) newBossProblem();
  }
  /* 2026-11-26 전투 중 친구 끌어다 놓기 (마우스는 드래그 앤 드롭, 패드는 손가락으로 끌기).
   * 친구를 누른 채 다른 칸에 놓으면 자리를 바꾼다. 친구가 아닌 곳을 누르면 (보스전에서) 영웅이 움직인다 */
  function fieldReady() { $('drag-layer').classList.remove('hidden'); if (A.B) { A.B.drag = null; A.B.selSlot = -1; } }
  function gamePoint(e) { var r = $('game').getBoundingClientRect(); return { x: (e.clientX - r.left) / A.scale, y: (e.clientY - r.top) / A.scale }; }
  // 2026-12-14 보스전: 영웅을 누르면 (친구 칸 가까이 서 있어도) 언제나 영웅을 움직인다
  function nearHero(q) { var h = A.B && A.B.hero; return !!(h && A.B.bossPhase && Math.hypot(q.x - h.x, q.y - (h.y - 30)) < 40); }
  function fieldDown(e) {
    if (!A.B || A.mode !== 'battle' || A.paused) return;
    var q = gamePoint(e);
    if (nearHero(q)) { A.B.selSlot = -1; dragHero(e); e.preventDefault(); return; }
    var i = Bt.slotAt(A.B, q.x, q.y, 52), u = null;
    A.B.units.forEach(function (x) { if (x.slot === i && !(x.eaten > 0)) u = x; });
    // 2026-12-01 끌기 말고 「누르고 → 다른 칸 누르기」로도 옮긴다 (준비 화면과 같은 방법). 골라 둔 친구가 있으면 빈 칸을 눌러도 옮겨진다
    if (!u && i >= 0 && A.B.selSlot >= 0) {
      if (Bt.moveUnit(A.B, A.B.selSlot, i)) { Col.swapSlots(A.run, A.B.selSlot, i); A.selectedSlot = -1; }
      A.B.selSlot = -1; e.preventDefault(); return;
    }
    if (u) {
      A.B.drag = { slot: i, id: u.id, x: q.x, y: q.y, over: i, sx: q.x, sy: q.y };
      try { e.target.setPointerCapture(e.pointerId); } catch (err) {}
      e.preventDefault(); return;
    }
    dragHero(e);
  }
  function fieldMove(e) {
    if (A.B && A.B.drag) { var q = gamePoint(e); if (Math.hypot(q.x - A.B.drag.sx, q.y - A.B.drag.sy) > 12) A.B.drag.moved = true; A.B.drag.x = q.x; A.B.drag.y = q.y; A.B.drag.over = Bt.slotAt(A.B, q.x, q.y, 75); e.preventDefault(); return; }
    dragHero(e);
  }
  function fieldUp() {
    var d = A.B && A.B.drag; if (!d) return;
    A.B.drag = null;
    if (A.mode !== 'battle') return;
    if (!d.moved || d.over === d.slot) {   // 끌지 않고 누르기만 함: 고르기 / 골라 둔 친구와 자리 바꾸기
      /* 2026-12-14 보스전에서는 누르기만 하면 친구를 고르지 않고 영웅이 그곳으로 걸어간다.
       * 전에는 친구 가까이(화면의 약 1/5)를 누르면 친구가 골라져서 영웅이 움직이지 않았다. 보스전에서 친구 자리는 끌어서 바꾼다 */
      if (A.B.bossPhase && A.B.hero) { A.B.selSlot = -1; Bt.moveHero(A.B, d.x, d.y); return; }
      var sel = A.B.selSlot;
      if (sel === d.slot) A.B.selSlot = -1;
      else if (sel >= 0) { if (Bt.moveUnit(A.B, sel, d.slot)) { Col.swapSlots(A.run, sel, d.slot); A.selectedSlot = -1; } A.B.selSlot = -1; }
      else A.B.selSlot = d.slot;
      return;
    }
    A.B.selSlot = -1;
    if (d.over < 0) return;
    if (Bt.moveUnit(A.B, d.slot, d.over)) { Col.swapSlots(A.run, d.slot, d.over); A.selectedSlot = -1; }
  }
  function dragHero(e) {
    if (!A.B || !A.B.bossPhase || A.mode !== 'battle' || A.paused) return;
    if (e.type === 'pointermove' && !(e.buttons & 1)) return;
    var r = $('game').getBoundingClientRect();
    Bt.moveHero(A.B, (e.clientX - r.left) / A.scale, (e.clientY - r.top) / A.scale);
  }

  /* 전투 중 문제 풍선 (실제 시간 20초마다, 10초 뒤 사라짐) */
  function clearBubbles() {
    $('bubble-layer').innerHTML = ''; A.bubble = null;
    if (bubbleOpen()) closeOverlay();   // 웨이브가 끝나면 열려 있던 보너스 문제 창도 닫는다
    A.bubbleDlg = null;
  }
  function bubbleOpen() { return !!(A.bubbleDlg && A.bubbleDlg.isConnected); }
  function spawnBubble() {
    // 출전 칸을 가리지 않도록 스테이지마다 정한 빈 곳에 띄운다
    var spots = A.B.bubbleSpots, s = spots[Math.floor(Math.random() * spots.length)];
    var b = el('button', 'q-bubble', '?');
    b.style.left = s.x + 'px'; b.style.top = s.y + 'px';
    b.onclick = function () { clearBubbles(); bubbleQuiz(); };
    $('bubble-layer').appendChild(b);
    A.bubble = { node: b, life: C.questionBubbleLife };
    guide('bubble', b, '보너스 문제!', '물음표 풍선을 누르면 보너스 문제가 나와요. 맞히면 코인을 더 받아요. 풍선은 금방 사라지니 얼른 눌러요!');
  }
  // 2026-11-27 긴급 수정: 보너스 문제를 푸는 동안에도 전투는 멈추지 않는다(멈추면 시간 벌기로 쓰임)
  function bubbleQuiz() {
    var d = el('div', 'dialog math-dialog'), box = el('div', 'math-panel in-dialog');
    d.appendChild(box);
    var q = newQuiz('bubble'); q.left = 1; A.bubbleQ = q;
    // 밤 놀이공원: 맞히면 조명이 12초(게임 시간) 켜진다
    if (A.B.gimmick === 'dark') q.onRight = function () { Bt.light(A.B, 12); setTimeout(function () { banner('조명 켜짐!'); }, 700); };
    renderQuiz(box, q, function () {
      setTimeout(function () { if (A.bubbleDlg === d && bubbleOpen()) closeOverlay(); if (A.bubbleDlg === d) A.bubbleDlg = null; }, 500);
    });
    overlay(d); A.bubbleDlg = d;
  }

  /* ───────── 멈춤 ───────── */
  function pause() {
    if (A.mode !== 'battle' && A.mode !== 'prep') return;
    if (A.targeting) cancelTarget();
    if (A.B) A.B.drag = null;
    var wasPaused = A.paused; A.paused = true;
    var d = dialog('멈춤', '', [
      { text: '계속하기', cls: 'green', fn: function () { closeOverlay(); A.paused = wasPaused && A.mode !== 'battle'; } },
      { text: A.tower ? '탑 그만 오르기' : '스테이지 나가기', cls: 'red', fn: function () { closeOverlay(); if (A.tower) finishTower(); else { clearResume(); goMap(); } } }
    ]);
    if (!A.tutorial && !A.tower && A.B) {   // 2026-11-26 난이도만 바꾸기: 뽑은 친구·코인·진행은 그대로
      var db = el('button', 'btn small purple pause-music', '난이도만 바꾸기 (지금: ' + A.B.diff.name + ')');
      db.onclick = function () { closeOverlay(); changeDiffDialog(wasPaused); };
      d.insertBefore(db, d.querySelector('.btns'));
    }
    var mb = el('button', 'btn small ' + (A.settings.music === false ? 'white' : 'sky') + ' pause-music', A.settings.music === false ? '🔇 음악 꺼짐' : '🎵 음악 켜짐');
    mb.onclick = function () { toggleMusic(); mb.textContent = A.settings.music === false ? '🔇 음악 꺼짐' : '🎵 음악 켜짐'; mb.className = 'btn small ' + (A.settings.music === false ? 'white' : 'sky') + ' pause-music'; };
    var fb = el('button', 'btn small ' + (A.settings.sfx === false ? 'white' : 'sky') + ' pause-music', A.settings.sfx === false ? '🔕 효과음 꺼짐' : '🔔 효과음 켜짐');
    fb.onclick = function () { toggleSfx(); fb.textContent = A.settings.sfx === false ? '🔕 효과음 꺼짐' : '🔔 효과음 켜짐'; fb.className = 'btn small ' + (A.settings.sfx === false ? 'white' : 'sky') + ' pause-music'; };
    var sndRow = el('div', 'pause-sound'); sndRow.appendChild(mb); sndRow.appendChild(fb);
    d.insertBefore(sndRow, d.querySelector('.btns'));
    if (A.mode === 'battle') {
      var sp = el('div', 'pause-speed');
      sp.appendChild(el('div', 'pause-speed-label', '전투 속도'));
      var row = el('div', 'pause-speed-options');
      C.speeds.forEach(function (s, i) {
        var open = speedOpen(i), b = el('button', 'btn small ' + ((A.settings.speed || 0) === i ? 'yellow' : 'white'), s.name + (open ? '' : ' 🔒'));
        if (!open) b.disabled = true;
        b.onclick = function () { A.settings.speed = i; saveAll(); refreshSpeed(); closeOverlay(); pause(); };
        row.appendChild(b);
      });
      sp.appendChild(row);
      if (A.B && A.B.bossPhase) sp.appendChild(el('div', 'pause-note', '보스와 싸울 때는 1.5배속까지만 돼요.'));
      d.insertBefore(sp, d.querySelector('.btns'));
    }
  }

  /* 2026-11-26 난이도만 바꾸기 (멈춤 창에서). 친구·코인·웨이브 진행은 그대로 두고 난이도만 바꾼다.
   * 하트: 늘어난(줄어든) 칸 수만큼 함께 바꾼다 (적어도 1). 이미 나온 적은 그대로, 다음에 나오는 적부터 새 난이도.
   * 별·기록은 이 판에서 고른 난이도 중 가장 쉬운 것으로 센다 (쉬움으로 놀다가 끝에만 어렵게 바꿔 기록을 얻지 않게) */
  function changeDiffDialog(wasPaused) {
    var d = el('div', 'dialog diff-change');
    d.appendChild(el('h2', '', '난이도만 바꾸기'));
    d.appendChild(el('p', '', '뽑은 친구와 코인은 그대로예요.'));
    var row = el('div', 'diff-change-row');
    C.difficulties.forEach(function (D) {
      if (D.tutorial || !diffOpen(D.key)) return;
      var b = el('button', 'btn small dcard-mini d-' + D.key + (A.B.diff.key === D.key ? ' sel' : ''), D.name + ' ' + '♥'.repeat(D.life));
      b.onclick = function () { applyDiff(D.key); closeOverlay(); A.paused = wasPaused && A.mode !== 'battle'; };
      row.appendChild(b);
    });
    d.appendChild(row);
    var back = el('button', 'btn big green', '그대로 할래요'); back.onclick = function () { closeOverlay(); A.paused = wasPaused && A.mode !== 'battle'; };
    var bs = el('div', 'btns'); bs.appendChild(back); d.appendChild(bs);
    overlay(d);
  }
  function applyDiff(key) {
    var B = A.B, old = B.diff, D = G.difficultyByKey(key);
    if (old.key === key) return;
    B.diff = D; A.diffKey = key; A.settings.diff = key; saveAll();
    B.life = Math.max(1, Math.min(D.life, B.life + (D.life - old.life)));
    var keys = C.difficulties.map(function (x) { return x.key; });
    A.diffMin = Math.min(A.diffMin === undefined ? keys.indexOf(old.key) : A.diffMin, keys.indexOf(key));
    $('prep-diff').textContent = D.name; $('prep-diff').className = 'hud-chip diff-chip d-' + D.key;
    hearts($('bt-hearts')); hearts($('prep-hearts'));
    if (A.mode === 'prep' && A.quiz && !A.quiz.done) { A.quiz.p = null; renderQuiz($('prep-math'), A.quiz, refreshPrep); }   // 숫자 자판·식 가리기가 바로 바뀐다
    toast('「' + D.name + '」 난이도로 바꿨어요! 친구들은 그대로예요.', 2600);
  }

  /* ───────── 결과 (11장) ───────── */
  // 얻은 보상을 결과 화면에 보여 준다
  function rewardBox(list) {
    var box = el('div', 'reward-box');
    list.forEach(function (x) {
      var row = el('div', 'reward-row');
      if (x.charId) row.appendChild(img(charURL(x.charId), '', 48, 48));
      row.appendChild(el('span', '', x.text)); box.appendChild(row);
    });
    return box;
  }
  /* 2026-11-26 결과 화면: 보상·안내가 많으면 단추가 화면 밖으로 밀려났다.
   * 단추 줄은 칸 아래에 붙이고, 나머지는 위 칸에 넣어 넘치면 먼저 작게(compact), 그래도 넘치면 그 칸만 굴려 본다 */
  function fitResult(p) {
    var body = el('div', 'result-body'), bs = p.querySelector('.result-btns');
    Array.prototype.slice.call(p.childNodes).forEach(function (n) { if (n !== bs) body.appendChild(n); });
    p.insertBefore(body, bs);
    p.classList.remove('compact');
    if (body.scrollHeight > body.clientHeight + 1) p.classList.add('compact');
  }
  /* 도전의 탑 끝 (지거나 그만두면) */
  function finishTower() {
    A.mode = 'result'; clearBubbles(); closeOverlay(); hideBossUI();
    var floor = A.wavesDone, old = (A.progress.tower && A.progress.tower.floor) || 0;
    var got = Ch.record(A.progress, A.book, { towerFloor: floor, speedName: curSpeed().name, diffName: G.difficultyByKey(A.diffKey).name, bestCombo: A.run.bestCombo, correct: A.run.correct });
    got = got.concat(Ch.checkBook(A.book, A.progress));
    saveAll(); show('scr-result');
    var p = $('result-panel'); p.innerHTML = '';
    p.appendChild(el('h2', '', floor > 0 ? floor + '층까지 올랐어요!' : '1층부터 다시 도전해요!'));
    p.appendChild(el('div', 'tower-big', floor > old ? '최고 기록!' : '최고 기록 ' + old + '층'));
    var stats = el('div', 'result-stats');
    [['맞힌 문제', A.run.correct + '개'], ['가장 긴 연속 정답', A.run.bestCombo + '개'], ['난이도 · 속도', G.difficultyByKey(A.diffKey).name + ' · ' + curSpeed().name],
      ['30층까지', floor >= C.tower.goal ? '성공!' : (C.tower.goal - floor) + '층 남음']].forEach(function (r) {
      var row = el('div', 'rs-row'); row.appendChild(el('span', '', r[0])); row.appendChild(el('b', '', r[1])); stats.appendChild(row);
    });
    p.appendChild(stats);
    if (got.length) p.appendChild(rewardBox(got));
    var bs = el('div', 'result-btns');
    var again = el('button', 'btn big orange', '다시 오르기'); again.onclick = function () { startStage(G.TOWER_NO, A.heroId, A.diffKey); };
    var back = el('button', 'btn big green', '도전 영역'); back.onclick = function () { G.Plays.open(); };
    bs.appendChild(again); bs.appendChild(back); p.appendChild(bs);
    fitResult(p);
  }
  function finishStage(win) {
    if (A.tower) { finishTower(); return; }
    clearResume();   // 판이 끝났다 (졌을 때 「강화하기」를 누르면 다시 저장된다)
    A.mode = 'result'; clearBubbles(); closeOverlay();
    var run = A.run, total = run.correct + run.wrong, acc = total ? run.correct / total : 0;
    var stars = win ? 1 + (A.B.lifeLost === 0 ? 1 : 0) + (acc >= 0.8 ? 1 : 0) : 0;
    var newlyOpen = [], tutWin = win && A.tutorial;
    if (tutWin && !A.progress.tutorialDone) { A.progress.tutorialDone = true; newlyOpen.push('본 게임'); }
    if (win && !A.tutorial) {   // 튜토리얼은 연습이라 별·기록에 넣지 않는다
      A.progress.team = Col.saveTeam(run);   // 친구 이어 가기: 다음 판에 함께 간다
      var before = C.speeds.map(function (s, i) { return speedOpen(i); });
      A.progress.stars[A.stageNo] = Math.max(A.progress.stars[A.stageNo] || 0, stars);
      C.speeds.forEach(function (s, i) { if (!before[i] && speedOpen(i)) newlyOpen.push(s.name); });
      var di = C.difficulties.map(function (d) { return d.key; }).indexOf(A.diffKey);
      if (A.diffMin !== undefined) di = Math.min(di, A.diffMin);   // 중간에 난이도를 바꿨으면 가장 쉬운 것으로
      var before0Disaster = disasterEarned();   // 2026-12-15 이번 판 전에 이미 재앙을 연 적이 있는지
      A.progress.diffBest = A.progress.diffBest || {};
      A.progress.diffBest[A.stageNo] = Math.max(A.progress.diffBest[A.stageNo] === undefined ? -1 : A.progress.diffBest[A.stageNo], di);
      if (!before0Disaster && disasterEarned() && !A.progress.disasterOpen) { newlyOpen.push('숨은 난이도 「재앙」'); }
      var key = A.stageNo + '_' + curSpeed().name, best = A.progress.best[key];
      if (!best || run.correct > best.correct) A.progress.best[key] = { correct: run.correct, life: A.B.life };
    }
    var got = Ch.record(A.progress, A.book, { stageNo: A.stageNo, win: win, bossType: win ? A.B.bossType : null, speedV: curSpeed().v,
      lifeLost: A.B.lifeLost, heroHits: A.B.heroHits, bestCombo: run.bestCombo, diffKey: A.diffKey, correct: run.correct }).concat(Ch.checkBook(A.book, A.progress));
    if (win && A.stageNo === C.challengeUnlock && !A.progress.challengeSeen) { A.progress.challengeSeen = true; got.push({ text: '도전 영역이 열렸어요! 처음 화면에서 들어가요.' }); }
    saveAll();
    show('scr-result');
    var p = $('result-panel'); p.innerHTML = '';
    p.appendChild(el('h2', '', tutWin ? '튜토리얼 끝! 잘했어요' : win ? G.stageByNo(A.stageNo).name + ' 성공!' : '아쉬워요! 다시 해 봐요'));
    if (win) { sfx('win'); setTimeout(function () { confetti(stars >= 3 ? 40 : 24, 480, 140); }, 200); }   // 2026-12-10 이기면 꽃가루
    var st = el('div', 'result-stars');
    for (var i = 0; i < 3; i++) st.appendChild(el('span', i < stars ? 'on' : '', '★'));
    p.appendChild(st);
    var why = el('div', 'result-why');
    [['깨기', win], ['생명 지키기', win && A.B.lifeLost === 0], ['정답률 80%', win && acc >= 0.8]].forEach(function (r) {
      why.appendChild(el('span', r[1] ? 'ok' : '', (r[1] ? '✔ ' : '· ') + r[0]));
    });
    p.appendChild(why);
    var secs = Math.round((performance.now() - A.stageStart) / 1000);
    var stats = el('div', 'result-stats');
    [['맞힌 문제', run.correct + '개'], ['정답률', Math.round(acc * 100) + '%'], ['가장 긴 연속 정답', run.bestCombo + '개'],
      ['난이도 · 속도', G.difficultyByKey(A.diffKey).name + ' · ' + curSpeed().name], ['걸린 시간', Math.floor(secs / 60) + '분 ' + (secs % 60) + '초']].forEach(function (r) {
      var row = el('div', 'rs-row'); row.appendChild(el('span', '', r[0])); row.appendChild(el('b', '', r[1])); stats.appendChild(row);
    });
    p.appendChild(stats);
    if (newlyOpen.length) p.appendChild(el('div', 'legend-open', newlyOpen.join(', ') + '이 열렸어요!'));
    if (got.length) p.appendChild(rewardBox(got));
    if (win && !A.tutorial) p.appendChild(el('div', 'retry-note', '뽑은 친구들이 다음 판에도 함께 가요!'));
    if (win) guide('result', '#result-panel', '튜토리얼 끝!', '이제 진짜 모험이에요! 「본 게임 시작!」을 누르고 난이도를 골라요. 별 1개: 깨기, 별 2개: 하트 지키기, 별 3개: 정답 80% 넘기.');
    var bs = el('div', 'result-btns');
    /* 2026-11-26 졌을 때 이어 하는 단추는 「강화하기」(사용자 요청, 전: 보스 다시 도전).
     * 보스에게 지면 보스 체력 절반부터, 웨이브에서 지면 그 웨이브부터 다시. 하트를 채우고 문제를 풀어 더 뽑은 뒤 이어 간다 */
    if (!win && !A.tutorial) {
      var cb = el('button', 'btn big purple pulse', '강화하기');
      cb.onclick = A.B.bossPhase ? function () { A.B.life = A.B.diff.life; goPrep('retry'); $('prep-wave').textContent = '강화하기'; }
        : function () { Bt.rewindWave(A.B); A.retried = true; goPrep('wave'); $('prep-wave').textContent = '강화하기'; };
      bs.appendChild(cb);
      p.appendChild(el('div', 'retry-note', A.B.bossPhase ? '강화하기: 친구를 더 뽑고 보스 체력 절반부터 다시 싸워요' : '강화하기: 친구를 더 뽑고 이 웨이브부터 다시 싸워요'));
    }
    var again = el('button', 'btn big orange', '다시 하기'); again.onclick = function () { startStage(A.stageNo, A.heroId, A.diffKey); };
    var map = el('button', 'btn big ' + (win ? 'sky' : 'green'), '섬 지도'); map.onclick = goMap;
    bs.appendChild(again); bs.appendChild(map);
    var nx = win && !tutWin ? nextInIsland(A.stageNo) : null;   // 섬 안의 다음 스테이지로 바로 이어 간다
    if (tutWin) {   // 튜토리얼이 끝나면 본 게임: 덧뺄셈 (1) 섬을 진짜 난이도로 처음부터
      var real = el('button', 'btn big green pulse', '본 게임 시작! ▶');
      real.onclick = function () { A.settings.diff = C.defaultDifficulty; A.settings.diffChosen = true; saveAll(); A.island = firstIsland(); goDiffSelect(islandStart(firstIsland())); };
      bs.appendChild(real);
    } else if (nx) { var go = el('button', 'btn big green pulse', '다음: ' + nx.name + ' ▶'); go.onclick = function () { startStage(nx.no, A.heroId, A.diffKey); }; bs.appendChild(go); }
    else if (win && !C.onlyStages) {
      var iu = G.stageByNo(A.stageNo).unit, nxIsl = ISLAND_ORDER[ISLAND_ORDER.indexOf(iu) + 1];
      p.appendChild(el('div', 'legend-open', ISLAND_NAME[iu] + ' 섬을 모두 깼어요!' + (nxIsl && islandOpen(nxIsl) && !C.playIslands ? ' 다음 섬이 열렸어요.' : '')));
    }
    p.appendChild(bs);
    fitResult(p);
  }

  /* ───────── 튜토리얼 안내 창 ─────────
   * 튜토리얼 난이도에서만 나온다. 가리키는 곳만 밝게 두고 나머지는 어둡게 덮는다.
   * 안내가 떠 있는 동안 전투는 멈추고, 「알겠어요!」를 누르면 다음 안내 또는 전투로 돌아간다.
   * target: 선택자 / 요소 / { x, y, w, h } (게임 좌표) */
  var GQ = [];
  function guide(key, target, title, text) {
    if (!A.tutorial || A.tutSeen[key]) return;
    A.tutSeen[key] = true;
    GQ.push({ target: target, title: title, text: text });
    if (GQ.length === 1) showGuide();
  }
  function rectOf(t) {
    if (!t) return null;
    if (t.x !== undefined) return t;
    var n = typeof t === 'string' ? document.querySelector(t) : t;
    if (!n || !n.offsetParent) return null;
    var r = n.getBoundingClientRect(), gr = $('game').getBoundingClientRect();
    return { x: (r.left - gr.left) / A.scale, y: (r.top - gr.top) / A.scale, w: r.width / A.scale, h: r.height / A.scale };
  }
  function showGuide() {
    var g = GQ[0], layer = $('guide'); if (!g) return;
    if (!A.guideOn) A.guideWasPaused = A.paused;
    A.guideOn = true; A.paused = true;
    layer.innerHTML = ''; layer.classList.remove('hidden');
    var r = rectOf(g.target), hole = el('div', 'g-hole' + (r ? '' : ' none'));
    if (r) { hole.style.left = (r.x - 8) + 'px'; hole.style.top = (r.y - 8) + 'px'; hole.style.width = (r.w + 16) + 'px'; hole.style.height = (r.h + 16) + 'px'; }
    layer.appendChild(hole);
    var card = el('div', 'g-card');
    var face = img(charURL(A.heroId || A.settings.hero || 'mage'), 'g-face', 72, 72); card.appendChild(face);
    var body = el('div', 'g-body');
    body.appendChild(el('h3', '', g.title)); body.appendChild(el('p', '', g.text));
    var ok = el('button', 'btn green g-ok pulse', '알겠어요!');
    ok.onclick = function (e) {
      e.stopPropagation(); GQ.shift();
      if (GQ.length) { showGuide(); return; }
      layer.classList.add('hidden'); layer.innerHTML = ''; A.guideOn = false; A.paused = A.guideWasPaused;
    };
    body.appendChild(ok); card.appendChild(body);
    layer.appendChild(card);
    // 2026-12-14 꼭 눌러야 하는 단추: 안내 창 밖을 누르면 「알겠어요!」가 흔들리고 무엇을 누를지 알려 준다
    var nudgeT = el('div', 'g-nudge hidden', '「알겠어요!」를 눌러야 다음으로 가요'); card.appendChild(nudgeT);
    layer.onclick = function (e) { if (card.contains(e.target)) return; ok.classList.remove('nudge'); void ok.offsetWidth; ok.classList.add('nudge'); nudgeT.classList.remove('hidden'); };
    // 가리키는 곳 아래(공간이 없으면 위, 큰 곳이면 가운데)에 안내 카드
    var cw = 460, ch = card.offsetHeight || 150, cx, cy;
    if (!r || r.h > 300) { cx = 480 - cw / 2; cy = 270 - ch / 2; }
    else {
      cx = Math.max(12, Math.min(960 - cw - 12, r.x + r.w / 2 - cw / 2));
      var below = 530 - (r.y + r.h), above = r.y - 10;
      if (below >= ch + 18) cy = r.y + r.h + 18;
      else if (above >= ch + 18) cy = r.y - ch - 18;
      else cy = below >= above ? 530 - ch : 10;   // 둘 다 모자라면 더 넓은 쪽 끝에 붙인다
    }
    card.style.left = cx + 'px'; card.style.top = cy + 'px';
  }

  /* ───────── 도감 (6-3) ───────── */
  // 2026-12-11 아직 못 연 히든 친구의 여는 방법과 진행 정도 (도전 과제에서 찾는다)
  function hiddenHow(ch) {
    var ach = null;
    (C.achievements || []).forEach(function (a) { if (a.char === ch.id) ach = a; });
    var text = ch.hint || (ach && ach.desc) || '선생님께 물어봐요';
    return { text: text, name: ach && ach.name, prog: ach ? Ch.achProgress(A.progress, ach.key) : '' };
  }
  function openBook(from) {
    A.bookFrom = from || 'title'; A.mode = 'book'; show('scr-book');
    var found = Ch.bookCount(A.book);
    Ch.checkBook(A.book, A.progress); saveAll();
    var sum = $('book-sum'); sum.innerHTML = '';
    sum.appendChild(el('b', '', found + ' / ' + G.CHARACTERS.length));
    C.bookRewards.forEach(function (r) {
      var has = A.progress.rewards && A.progress.rewards[r.key];
      var chip = el('span', 'book-reward' + (has ? ' got' : ''), (has ? '✔ ' : '') + r.need + '종 · ' + r.text); chip.title = r.desc; sum.appendChild(chip);
    });
    // 2026-12-11 학생도 히든 여는 방법을 볼 수 있게: 누르면 도감 아래쪽 히든 칸으로 내려간다
    var hb = el('button', 'book-reward book-hidden-btn', '🔒 히든 여는 법');
    hb.onclick = function () { var h = $('book-hidden-head'); if (h) h.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
    sum.appendChild(hb);
    $('scr-book').classList.toggle('gold', !!(A.progress.rewards && A.progress.rewards.gold));
    $('scr-book').classList.toggle('rainbow', !!A.progress.rainbow);
    var grid = $('book-grid'); grid.innerHTML = '';
    C.grades.forEach(function (g) {
      var list = G.charsOfGrade(g.key);
      var head = el('div', 'book-grade', g.name + ' ' + list.filter(function (c) { return A.book.found[c.id]; }).length + ' / ' + list.length);
      head.style.background = g.color; grid.appendChild(head);
      if (g.key === 'hidden') { head.id = 'book-hidden-head'; head.appendChild(el('span', 'bh-note', ' — 아래 도전을 해내면 열려요. 칸을 누르면 자세히 볼 수 있어요.')); }
      list.forEach(function (ch) {
        var has = A.book.found[ch.id], c = el('button', 'book-cell' + (has ? '' : ' unknown'));
        c.style.borderColor = g.dark;
        c.appendChild(img(has ? charURL(ch.id) : shadowURL(ch.id), '', 72, 72));
        c.appendChild(el('div', 'bc-name', has ? ch.name : '?'));
        var bst = has && Col.hasStars(ch.id) ? Math.max(1, (A.book.star || {})[ch.id] || 1) : 0;
        if (bst) c.appendChild(el('div', 'bc-star', new Array(bst + 1).join('★') + new Array(Col.maxStar() - bst + 1).join('☆')));
        var how = !has && ch.grade === 'hidden' ? hiddenHow(ch) : null;
        if (how) { c.classList.add('bc-locked-hidden'); c.appendChild(el('div', 'bc-how', how.text)); if (how.prog) c.appendChild(el('div', 'bc-prog', '지금 ' + how.prog)); }
        c.onclick = function () {
          if (how) { var hd = dialog('🔒 ' + (how.name || '히든 친구'), '여는 방법: ' + how.text + (how.prog ? '\n지금까지: ' + how.prog : '') + '\n해내면 이 친구를 만나고, 뽑기에서도 나올 수 있어요.', [{ text: '닫기', cls: 'sky', fn: closeOverlay }]); hd.querySelector('p').style.whiteSpace = 'pre-line'; return; }
          if (has) dialog(ch.name, g.name + ' · ' + C.jobs[ch.job].name + ' — ' + ch.desc + (bst ? ' (가장 높은 별: ' + bst + '성. 같은 레전더리가 또 오면 별이 올라 ' + Col.maxStar() + '성까지 세져요.)' : ch.grade === 'hidden' ? ' (히든 친구는 별 없이 처음부터 가장 세요.)' : ''), [{ text: '닫기', cls: 'sky', fn: closeOverlay }]);
          else dialog('아직 못 만났어요', ch.hint ? '힌트: ' + ch.hint : '뽑기나 합성으로 만날 수 있어요.', [{ text: '닫기', cls: 'sky', fn: closeOverlay }]);
        };
        grid.appendChild(c);
      });
    });
  }

  /* ───────── 매 장면 ───────── */
  function frame(now) {
    requestAnimationFrame(frame);
    var realDt = Math.min(0.1, ((now - (A.last || now)) / 1000)); A.last = now;
    update(realDt);
  }
  // realDt: 실제로 흐른 시간(초). 시험할 때는 _test.tick 으로 직접 흘려 보낸다
  function update(realDt) {
    A.t += realDt;
    if (!A.B) return;
    if (A.mode === 'battle' && !A.paused) {
      A.realBattle += realDt;
      var sp = curSpeed(), left = realDt * sp.v;
      while (left > 0 && A.mode === 'battle') { var d = Math.min(left, 1 / 60); left -= d; onEvents(Bt.step(A.B, d)); }
      // 문제 풍선
      // 밤 놀이공원은 조명을 켤 기회를 자주 준다 (12초마다)
      var every = A.B.gimmick === 'dark' ? 10 : C.questionBubbleSec;   // 2026-12-15 어둠 스테이지 12 → 10초 (1.2배)
      if (A.B.bossPhase) refreshBossUI(realDt);   // 보스전에는 문제 풍선 대신 보스 문제 칸
      else if (A.bubble) { A.bubble.life -= realDt; if (A.bubble.life <= 0) clearBubbles(); }
      else if (!bubbleOpen()) { A.bubbleTimer += realDt; if (A.bubbleTimer >= every) { A.bubbleTimer = 0; spawnBubble(); } }
      refreshSkill();
    }
    if (A.targeting && (A.mode !== 'battle' || !Bt.skillReady(A.B))) cancelTarget();   // 웨이브가 끝나거나 기절하면 고르기를 그만둔다
    if (A.mode === 'battle' || A.mode === 'between' || A.mode === 'over') G.Render.frame(A.B, A.t);
    else if (A.mode === 'prep') { G.Render.clear(); G.Render.drawUnits(A.B, Col.lineup(A.run), A.heroId, A.t, A.selectedSlot); }
    else G.Render.clear();
  }

  /* 2026-12-14 4학년: 답 칸에 쓰는 동안 기기 자판이 화면 아래를 가리면, 보이는 곳에 문제 칸이 다 들어오게 화면을 옮긴다(필요하면 줄인다) */
  var fitBaseH = 0;
  function kbInput() { var a = document.activeElement; return a && a.tagName === 'INPUT' && $('game').contains(a) ? a : null; }
  function fit() {
    var gm = $('game'), vv = window.visualViewport, W = vv ? vv.width : window.innerWidth, H = vv ? vv.height : window.innerHeight;
    var s = Math.min((window.innerWidth - 16) / 960, (window.innerHeight - 16) / 540), t = 'scale(' + s + ')';
    var inp = kbInput();
    if (!inp) fitBaseH = Math.max(H, window.innerHeight * 0.9);
    else if (fitBaseH && H < fitBaseH * 0.85) {   // 자판이 올라왔다
      var panel = inp.closest('.math-panel') || inp.closest('.dialog') || inp.parentNode, gr = gm.getBoundingClientRect(), pr = panel.getBoundingClientRect(), cur = gr.width / 960 || s;
      var pt = (pr.top - gr.top) / cur, ph = pr.height / cur;
      var sBase = Math.min((window.innerWidth - 16) / 960, (fitBaseH - 16) / 540);   // 자판이 없을 때의 크기보다 크게 하지는 않는다
      var s2 = Math.min(sBase, (W - 12) / 960, (H - 10) / (ph + 8));
      var left0 = (window.innerWidth - 960) / 2, top0 = (window.innerHeight - 540) / 2, offT = vv ? vv.offsetTop : 0, offL = vv ? vv.offsetLeft : 0;
      var dx = offL + W / 2 - left0 - 480, dy = offT + 5 - top0 - 270 - (pt - 4 - 270) * s2;
      s = s2; t = 'translate(' + dx.toFixed(1) + 'px,' + dy.toFixed(1) + 'px) scale(' + s2 + ')';
    }
    A.scale = s; gm.style.transform = t; gm.classList.toggle('kb-open', t.indexOf('translate') === 0);
  }
  var fitTm = 0;
  function fitSoon() { clearTimeout(fitTm); fitTm = setTimeout(fit, 140); }

  function init() {
    try { localStorage.setItem('냠냠2_4학년_시험', '1'); localStorage.removeItem('냠냠2_4학년_시험'); } catch (e) { $('save-note').classList.remove('hidden'); }
    A.book = load('냠냠2_4학년_도감', null) || Col.newBook();
    A.book.found = A.book.found || {}; A.book.count = A.book.count || {}; A.book.star = A.book.star || {};   // 2026-12-11 예전 저장에는 별 기록이 없다
    A.progress = Object.assign({ stars: {}, best: {} }, load('냠냠2_4학년_진행', {}));
    if (A.progress.wallet) { A.progress.gift = Math.min(C.giftMax, (A.progress.gift || 0) + A.progress.wallet); delete A.progress.wallet; }   // 2026-11-27 지갑 코인 없앰 → 선물 코인으로 옮긴다
    A.settings = Object.assign({ speed: 0, diff: C.defaultDifficulty }, load('냠냠2_4학년_설정', {}));
    if (A.progress.diffVer !== 2) {
      Object.keys(A.progress.diffBest || {}).forEach(function (k) { if (A.progress.diffBest[k] >= 0) A.progress.diffBest[k]++; });
      A.progress.diffVer = 2; saveAll();
    }
    A.tutSeen = {};
    G.Render.init(); fit(); window.addEventListener('resize', fit);
    if (window.visualViewport) { window.visualViewport.addEventListener('resize', fitSoon); window.visualViewport.addEventListener('scroll', fitSoon); }
    document.addEventListener('focusin', fitSoon); document.addEventListener('focusout', fitSoon);
    window.addEventListener('scroll', function () { if (!kbInput() && (window.scrollY || window.scrollX)) window.scrollTo(0, 0); });   // 자판이 내려가면 밀린 화면을 제자리로

    $('chest-img').src = G.Pixel.toURL('기타/뽑기상자', G.MiscArt.chest());
    Array.prototype.forEach.call(document.querySelectorAll('.coin-ico'), function (i) { i.src = G.Pixel.toURL('기타/코인', G.MiscArt.coin()); });
    $('btn-start').onclick = function () { withCharStyle(goMap); };
    $('btn-resume').onclick = function () { if (getResume()) withCharStyle(resumeStage); else resumeStage(); };
    $('btn-book').onclick = function () { openBook('title'); };
    $('btn-challenge').onclick = function () {
      if (challengeOpen()) withCharStyle(function () { G.Plays.open(); }); else if (C.onlyStages) toast('오늘은 규칙 찾기만 해요!'); else toast('스테이지 ' + C.challengeUnlock + ' 「' + G.stageByNo(C.challengeUnlock).name + '」을 깨면 열려요!');
    };
    $('btn-music').onclick = toggleMusic; refreshMusic();
    $('btn-sfx').onclick = toggleSfx; refreshSfx();
    $('btn-team-reset').onclick = resetTeam;
    $('btn-shop').onclick = openShop;
    $('btn-teacher').onclick = function () { askPassword('선생님 비밀번호', teacherPw(), openTeacher); };
    $('btn-reset').onclick = resetGame;
    document.addEventListener('pointerdown', function () {
      if (G.Music) G.Music.unlock();
      // 2026-11-26 알림 글은 화면을 누르면 바로 사라진다 (뜬 지 0.4초 지나서부터: 알림을 띄운 그 터치로는 안 사라지게)
      if (toast.at && performance.now() - toast.at > 400) $('toast').classList.add('hidden');
    }, true);   // 브라우저는 한 번 눌러야 소리를 낸다
    $('btn-draw').onclick = doDraw;
    $('btn-draw-all').onclick = doDrawAll;
    $('btn-fight').onclick = startBattle;
    $('speed-btn').onclick = cycleSpeed;
    $('skill-btn').onclick = pressSkill;
    $('target-layer').onclick = targetTap;
    $('btn-diff-next').onclick = function () { goHeroSelect(A.pendingStage); };
    $('btn-hero-go').onclick = function (e) { e.stopPropagation(); startStage(A.settings.diff === 'tutorial' ? 1 : A.pendingStage, A.settings.hero, A.settings.diff); };   // 튜토리얼은 언제나 과자 숲(1-1)
    prepDragInit();
    $('drag-layer').addEventListener('pointerdown', fieldDown); $('drag-layer').addEventListener('pointermove', fieldMove);
    $('drag-layer').addEventListener('pointerup', fieldUp); $('drag-layer').addEventListener('pointercancel', fieldUp);
    document.addEventListener('click', function (e) {
      var t = e.target.closest('[data-act]'); if (!t) return;
      var act = t.dataset.act;
      if (act === 'pause') pause();
      if (act === 'title') goTitle();
      if (act === 'map') {
        if (A.mode === 'diff' && A.pendingStage === G.TOWER_NO) G.Plays.open();
        else { var bst = A.mode === 'diff' && G.stageByNo(A.pendingStage); goMap(); if (bst && !bst.tower && islandOpen(bst.unit)) openIsland(bst.unit); }   // 15차: 난이도에서 돌아가면 그 섬의 판 고르기로
      }
      if (act === 'diff') goDiffSelect(A.pendingStage);
      if (act === 'book-close') goTitle();
      if (act === 'challenge') G.Plays.open();
    });
    var portrait = window.matchMedia('(orientation: portrait) and (max-width: 600px)'), rotateOff = false;
    function checkRotate() {
      var showIt = portrait.matches && !rotateOff;
      $('rotate-note').classList.toggle('hidden', !showIt);
      if (showIt && A.mode === 'battle' && !A.paused) pause();
    }
    $('rotate-ok').onclick = function () { rotateOff = true; checkRotate(); };
    if (portrait.addEventListener) portrait.addEventListener('change', checkRotate); else portrait.addListener(checkRotate);
    checkRotate();
    document.addEventListener('visibilitychange', function () { if (G.Music) G.Music.pause(document.hidden); if (document.hidden && A.mode === 'battle' && !A.paused) pause(); });
    document.addEventListener('keydown', function (e) {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;   // 2026-12-14 4학년: 답 칸에 쓰는 글자는 게임 단축키로 쓰지 않는다
      if (/^[1-9]$/.test(e.key) && !e.ctrlKey && !e.metaKey && !e.altKey && !A.guideOn && !document.querySelector('.g4x')) {   // 2026-12-14 번호 보기: 숫자 키로 고르기
        var qc = document.querySelector('#overlay:not(.hidden) .math-panel.fmt-g4') || (A.mode === 'prep' ? $('prep-math') : null);
        if (qc && qc._g4pick) { e.preventDefault(); qc._g4pick(+e.key); return; }
      }
      // 2026-12-11 노트북: 문제의 숫자 자판을 키보드로도 (숫자·Backspace 지우기·Enter 확인)
      var pad = document.querySelector('#overlay .math-panel .keypad') || (A.mode === 'prep' && $('overlay').classList.contains('hidden') ? document.querySelector('#prep-math .keypad') : null);
      if (pad && !A.guideOn && !e.ctrlKey && !e.metaKey && !e.altKey) {
        var k = e.key, btn = null;
        if (/^[0-9]$/.test(k)) btn = Array.prototype.filter.call(pad.querySelectorAll('.key'), function (x) { return x.textContent === k; })[0];
        else if (k === 'Backspace') btn = pad.querySelector('.key.del');
        else if (k === 'Enter') btn = pad.querySelector('.key.ok');
        if (btn) { e.preventDefault(); btn.click(); return; }
      }
      if ((e.key === 'Escape' || e.key === ' ') && A.mode === 'battle' && !A.guideOn) { e.preventDefault(); if (A.targeting) cancelTarget(); else if (!A.paused) pause(); }
    });

    goTitle();
    requestAnimationFrame(frame);
  }

  // 도전 영역 화면 (js/plays.js) 이 함께 쓰는 것
  var helpers = { $: $, el: el, img: img, charURL: charURL, show: show, toast: toast, dialog: dialog, overlay: overlay, closeOverlay: closeOverlay,
    saveAll: saveAll, goTitle: goTitle, goHeroSelect: goHeroSelect, goDiffSelect: goDiffSelect, floatText: floatText, scale: function () { return A.scale; } };
  return { init: init, state: A, h: helpers, _test: { openIsland: openIsland, goMap: goMap, startStage: startStage, startBattle: startBattle, goPrep: goPrep, finishStage: finishStage, goHeroSelect: goHeroSelect, startBossFight: startBossFight, goDiffSelect: goDiffSelect, renderQuiz: renderQuiz, bubbleQuiz: bubbleQuiz, openTeacher: openTeacher, openGiftPicker: openGiftPicker, giveFriend: giveFriend, openTeacherGuide: openTeacherGuide, openBook: openBook, afterDraw: afterDraw, stageOpen: stageOpen, diffOpen: diffOpen, heroOpen: heroOpen,
    tick: function (sec) { for (var s = 0; s < sec; s += 0.05) update(0.05); } } };
})();

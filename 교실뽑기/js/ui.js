/* 말랑 레이스 — 첫 화면, 창, 결과 */
(() => {
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const st = () => Store.s;

  /* ───────── 첫 화면 배경 ───────── */
  const LobbyBg = (() => {
    let cv, c, raf = 0, W = 0, H = 0, items = [], prev = 0;
    function size() {
      const d = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight;
      cv.width = W * d; cv.height = H * d; c.setTransform(d, 0, 0, d, 0, 0);
    }
    function seed() {
      const names = Store.cls().students.length ? Store.cls().students : DATA.sampleNames;
      items = Array.from({ length: 9 }, (_, i) => ({
        look: Blob.look(names[(i * 7) % names.length] + i), x: Math.random() * W,
        v: 35 + Math.random() * 45, r: 15 + Math.random() * 11, ph: Math.random() * 6,
      }));
    }
    function frame(now) {
      raf = requestAnimationFrame(frame);
      const t = now / 1000, dt = Math.min(.05, prev ? t - prev : 0); prev = t;
      const g = c.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#9fdcfb'); g.addColorStop(.6, '#e3f5ff'); g.addColorStop(1, '#fff4e4');
      c.fillStyle = g; c.fillRect(0, 0, W, H);
      // 구름
      c.fillStyle = 'rgba(255,255,255,.9)';
      [[.1, .18, 46], [.45, .1, 34], [.78, .22, 52], [.3, .42, 30], [.9, .5, 36]].forEach(([fx, fy, s], i) => {
        const x = ((fx * W + t * (8 + i * 3)) % (W + 240)) - 120, y = fy * H;
        c.beginPath(); c.arc(x, y, s, 0, 7); c.arc(x + s, y + s * .25, s * .7, 0, 7); c.arc(x - s * .9, y + s * .3, s * .62, 0, 7); c.fill();
      });
      // 언덕과 땅
      const gy = H - 34;
      c.fillStyle = '#cdeeb8'; c.beginPath(); c.moveTo(0, gy);
      for (let x = 0; x <= W; x += 10) c.lineTo(x, gy - 40 - 22 * Math.sin(x * .006) - 12 * Math.sin(x * .017 + 1));
      c.lineTo(W, gy); c.fill();
      c.fillStyle = '#fddcb6'; c.fillRect(0, gy, W, 34);
      c.fillStyle = '#fff'; c.fillRect(0, gy, W, 3);
      // 말랑이들
      for (const b of items) {
        b.x += b.v * dt; if (b.x > W + 60) b.x = -60;
        b.ph += dt * b.v / 11;
        const hop = Math.abs(Math.sin(b.ph)) * b.r * .55;
        c.fillStyle = 'rgba(150,90,40,.15)'; c.beginPath(); c.ellipse(b.x, gy + 16, b.r * .8, b.r * .16, 0, 0, 7); c.fill();
        Blob.draw(c, b.x, gy + 16 - hop, b.r, b.look, { sx: 1 + .04 * Math.cos(b.ph * 2), sy: 1 - .06 * Math.cos(b.ph * 2), tilt: .06 });
      }
    }
    return {
      init() { cv = $('#lobbyBg'); c = cv.getContext('2d'); size(); seed(); addEventListener('resize', size); },
      start() { if (!raf) { prev = 0; seed(); raf = requestAnimationFrame(frame); } },
      stop() { cancelAnimationFrame(raf); raf = 0; },
    };
  })();

  /* ───────── 공용 ───────── */
  function show(id) {
    $$('.screen').forEach(e => e.classList.toggle('active', e.id === id));
    id === 'lobby' ? LobbyBg.start() : LobbyBg.stop();
  }
  let toastT;
  function toast(msg) {
    const t = $('#toast'); t.textContent = msg; t.classList.add('on');
    clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2200);
  }
  function modal({ title, html, buttons = [], onOpen, wide }) {
    const root = $('#modalRoot');
    root.innerHTML = `<div class="modal-back"><div class="modal ${wide ? 'wide' : ''}" role="dialog" aria-label="${escHtml(title)}"><h3>${title}</h3><div class="m-body">${html}</div><div class="m-btns"></div></div></div>`;
    const close = () => { root.innerHTML = ''; };
    const box = root.querySelector('.m-btns');
    buttons.forEach(b => {
      const el = document.createElement('button');
      el.className = 'btn ' + (b.cls || ''); el.textContent = b.label;
      el.onclick = () => { if (b.onClick && b.onClick(root) === false) return; close(); };
      box.appendChild(el);
    });
    root.querySelector('.modal-back').addEventListener('mousedown', e => { if (e.target.classList.contains('modal-back')) close(); });
    onOpen && onOpen(root);
    return close;
  }
  const modalOpen = () => !!$('#modalRoot').firstChild;
  function syncSound() {
    const icon = st().sound ? '🔊' : '🔇';
    $('#btnSound').textContent = icon; $('#rcSound').textContent = icon;
  }

  /* ───────── 첫 화면 ───────── */
  function defaultTitle() {
    const s = st();
    return s.mode === 'pick' ? `행운의 ${s.pick}명은?` : s.mode === 'last' ? `꼴찌 ${s.pick}명은?` : '오늘의 순서는?';
  }
  function renderClasses() {
    $('#classSelect').innerHTML = st().classes.map(c =>
      `<option value="${c.id}" ${c.id === st().classId ? 'selected' : ''}>${escHtml(c.name)}</option>`).join('') +
      '<option value="__new">＋ 새 반 만들기</option>';
  }
  function renderRoster() {
    const c = Store.cls(), s = st();
    $('#rosterChips').innerHTML = c.students.length ? c.students.map((n, i) => {
      const done = c.done.includes(n), out = c.off.includes(n) || (s.excludeDone && done);
      return `<button class="chip ${out ? 'off' : ''} ${done ? 'done' : ''}" data-name="${escHtml(n)}">` +
        `<img src="${Blob.icon(Blob.look(n), 64)}" alt=""><span class="num">${i + 1}</span>${escHtml(n)}</button>`;
    }).join('') : '<div class="empty">명단이 비어 있어요.<br>✏️ 명단 편집을 눌러 이름을 넣어 주세요.</div>';
    $('#excludeDone').checked = s.excludeDone;
    $('#playerCount').textContent = `${Store.players().length}명 참가`;
    renderMode();
  }
  function renderMode() {
    const s = st(), n = Store.players().length;
    $$('.mode').forEach(b => b.classList.toggle('on', b.dataset.mode === s.mode));
    $('#pickRow').style.display = s.mode === 'order' ? 'none' : '';
    $('#pickLabel').textContent = s.mode === 'last' ? '꼴찌 인원' : '뽑을 인원';
    s.pick = Math.max(1, Math.min(s.pick, Math.max(1, n - 1)));
    $('#pickCount').textContent = s.pick;
    $('#durRange').value = s.dur; $('#durLabel').textContent = s.dur + '초';
    $('#raceTitle').placeholder = defaultTitle() + '  (제목을 바꿔도 돼요)';
    $('#btnStart').disabled = n < 2;
    $('#btnStart').textContent = n < 2 ? '선수가 2명 이상 필요해요' : '출발! 🏁';
  }

  function startRace() {
    const s = st(), c = Store.cls();
    const players = Store.players().map(n => ({ name: n, num: c.students.indexOf(n) + 1 }));
    if (players.length < 2) { toast('선수가 2명 이상 있어야 해요'); return; }
    Sfx.unlock(); Sfx.click();
    const m = s.mode === 'order' ? players.length : Math.min(s.pick, players.length - 1);
    s.title = $('#raceTitle').value.trim(); Store.save();
    lastOpts = {
      players, mode: s.mode, m, dur: s.dur, title: s.title || defaultTitle(),
      events: s.events, commentary: s.commentary, slowmo: s.slowmo, rainbow: s.rainbow,
    };
    runRace();
  }
  let lastOpts = null;
  function runRace() {
    show('race'); $('#result').classList.remove('on'); $('#result').innerHTML = '';
    Race.start(lastOpts, showResult);
  }
  function exitRace() {
    Race.stop(); show('lobby'); renderRoster();
  }

  /* ───────── 결과 ───────── */
  function showResult(res) {
    const c = Store.cls();
    if (res.mode !== 'order') {
      res.winners.forEach(w => { if (!c.done.includes(w.name)) c.done.push(w.name); });
      Store.save();
    }
    const kicker = res.mode === 'order' ? '📋 순서 발표' : res.mode === 'last' ? '🐢 꼴찌 발표' : '🎉 당첨 발표';
    const list = res.mode === 'last' ? res.winners.slice().reverse() : res.winners;
    const items = list.map((w, i) => {
      const label = res.mode === 'order' ? `${w.place}등` : res.mode === 'last' ? (w.place === res.n ? '진짜 꼴찌' : `${w.place}등`) : `${w.place}등`;
      return `<div class="res-item ${res.mode === 'order' ? '' : 'win'}" style="--d:${i}">` +
        `<span class="res-rank">${label}</span><img src="${Blob.icon(w.look, 120, 'win')}" alt="">` +
        `<b>${escHtml(w.name)}</b><small>${w.num}번</small></div>`;
    }).join('');
    const el = $('#result');
    el.innerHTML = `<div class="res-card">
      <span class="res-kicker">${kicker}</span>
      <h2>${escHtml(res.title)}</h2>
      <div class="res-list ${res.mode === 'order' || list.length > 8 ? 'many' : ''}">${items}</div>
      <div class="res-btns">
        <button class="btn" id="resAgain">🔁 한 번 더</button>
        <button class="btn" id="resCopy">📋 결과 복사</button>
        <button class="btn primary" id="resHome">🏠 처음으로</button>
      </div></div>`;
    el.classList.add('on');
    $('#resAgain').onclick = () => {
      // 이미 뽑힌 친구 빼기가 켜져 있으면 다음 판 명단에 반영
      const s = st(), cl = Store.cls();
      const players = Store.players().map(n => ({ name: n, num: cl.students.indexOf(n) + 1 }));
      if (players.length < 2) { toast('남은 선수가 2명보다 적어요'); return; }
      lastOpts = { ...lastOpts, players, m: lastOpts.mode === 'order' ? players.length : Math.min(s.pick, players.length - 1) };
      runRace();
    };
    $('#resHome').onclick = exitRace;
    $('#resCopy').onclick = () => {
      const txt = `${res.title}\n` + res.winners.map(w => `${w.place}등 ${w.name}`).join('\n');
      (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject())
        .then(() => toast('결과를 복사했어요'), () => toast('복사하지 못했어요'));
    };
  }

  /* ───────── 명단 편집 / 반 / 설정 ───────── */
  function editRoster() {
    const c = Store.cls();
    modal({
      title: '✏️ 명단 편집',
      html: `<label class="fld">반 이름<input id="mClsName" maxlength="20" value="${escHtml(c.name)}"></label>
        <label class="fld">이름 (한 줄에 한 명, 줄 순서가 번호가 돼요)
        <textarea id="mNames" spellcheck="false">${escHtml(c.students.join('\n'))}</textarea></label>
        <p class="m-hint">엑셀에서 이름 칸을 복사해 붙여 넣어도 돼요.</p>`,
      buttons: [
        { label: '취소' },
        {
          label: '저장', cls: 'primary', onClick: root => {
            const names = [];
            root.querySelector('#mNames').value.split(/[\n,\t]/).map(x => x.trim()).filter(Boolean)
              .forEach(n => { if (!names.includes(n)) names.push(n.slice(0, 12)); });
            c.name = root.querySelector('#mClsName').value.trim() || c.name;
            c.students = names;
            c.off = c.off.filter(n => names.includes(n)); c.done = c.done.filter(n => names.includes(n));
            Store.save(); renderClasses(); renderRoster(); toast(`${names.length}명 저장했어요`);
          },
        },
      ],
      onOpen: root => root.querySelector('#mNames').focus(),
    });
  }
  function newClass() {
    modal({
      title: '＋ 새 반 만들기',
      html: `<label class="fld">반 이름<input id="mNew" maxlength="20" placeholder="예: 3학년 2반"></label>`,
      buttons: [
        { label: '취소', onClick: () => { renderClasses(); } },
        {
          label: '만들기', cls: 'primary', onClick: root => {
            const name = root.querySelector('#mNew').value.trim() || `${st().classes.length + 1}반`;
            const id = Store.uid();
            st().classes.push({ id, name, students: [], off: [], done: [] });
            st().classId = id; Store.save(); renderClasses(); renderRoster(); setTimeout(editRoster, 50);
          },
        },
      ],
      onOpen: root => root.querySelector('#mNew').focus(),
    });
  }
  function settings() {
    const s = st();
    const sw = (key, label, desc) => `<label class="set-row"><span><b>${label}</b><small>${desc}</small></span>
      <input type="checkbox" class="sw" data-key="${key}" ${s[key] ? 'checked' : ''}></label>`;
    modal({
      title: '⚙️ 설정',
      html: sw('events', '돌발 이벤트', '부스터·꽈당·낮잠이 생겨요') +
        sw('commentary', '실황 중계', '아래쪽에 중계 자막이 나와요') +
        sw('slowmo', '사진 판독', '아슬아슬하면 느린 화면으로 보여 줘요') +
        sw('sound', '소리', '효과음을 켜요') +
        (s.rainbow ? sw('rainbow', '무지개 트랙 🌈', '숨겨진 트랙이에요') : '') +
        `<div class="set-sec">반 관리</div>
        <div class="set-row"><span><b>${escHtml(Store.cls().name)}</b><small>${Store.cls().students.length}명</small></span>
          <button class="btn sm ghost" id="mDelCls" ${s.classes.length < 2 ? 'disabled' : ''}>이 반 지우기</button></div>
        <div class="set-row"><span><b>모두 처음으로</b><small>명단과 설정을 모두 지워요</small></span>
          <button class="btn sm ghost danger" id="mReset">초기화</button></div>
        <p class="m-hint">명단과 설정은 이 컴퓨터의 브라우저에만 저장돼요.</p>`,
      buttons: [{ label: '닫기', cls: 'primary' }],
      onOpen: root => {
        root.querySelectorAll('.sw').forEach(i => i.onchange = () => {
          s[i.dataset.key] = i.checked; Store.save(); syncSound();
        });
        root.querySelector('#mDelCls').onclick = () => {
          if (!confirm(`'${Store.cls().name}' 반을 지울까요? 되돌릴 수 없어요.`)) return;
          s.classes = s.classes.filter(c => c.id !== s.classId); s.classId = s.classes[0].id;
          Store.save(); renderClasses(); renderRoster(); $('#modalRoot').innerHTML = ''; toast('반을 지웠어요');
        };
        root.querySelector('#mReset').onclick = () => {
          if (!confirm('모든 반 명단과 설정을 지우고 처음 상태로 돌릴까요?')) return;
          Store.reset(); renderClasses(); renderRoster(); syncSound(); $('#modalRoot').innerHTML = ''; toast('처음 상태로 돌렸어요');
        };
      },
    });
  }

  /* ───────── 연결 ───────── */
  function bind() {
    $('#rosterChips').addEventListener('click', e => {
      const chip = e.target.closest('.chip'); if (!chip) return;
      const c = Store.cls(), n = chip.dataset.name, s = st();
      if (c.off.includes(n)) c.off = c.off.filter(x => x !== n);
      else if (s.excludeDone && c.done.includes(n)) { c.done = c.done.filter(x => x !== n); toast(`${n} 뽑힘 표시를 지웠어요`); }
      else c.off.push(n);
      Store.save(); Sfx.click(); renderRoster();
    });
    $('#btnAllOn').onclick = () => { Store.cls().off = []; Store.save(); renderRoster(); };
    $('#excludeDone').onchange = e => { st().excludeDone = e.target.checked; Store.save(); renderRoster(); };
    $('#btnResetDone').onclick = () => { Store.cls().done = []; Store.save(); renderRoster(); toast('뽑힘 표시를 지웠어요'); };
    $('#btnEditRoster').onclick = editRoster;
    $('#classSelect').onchange = e => {
      if (e.target.value === '__new') return newClass();
      st().classId = e.target.value; Store.save(); renderRoster();
    };
    $$('.mode').forEach(b => b.onclick = () => { st().mode = b.dataset.mode; Store.save(); Sfx.click(); renderMode(); });
    $('#pickMinus').onclick = () => { st().pick--; renderMode(); Store.save(); };
    $('#pickPlus').onclick = () => { st().pick++; renderMode(); Store.save(); };
    $('#durRange').oninput = e => { st().dur = +e.target.value; $('#durLabel').textContent = st().dur + '초'; Store.save(); };
    $('#raceTitle').value = st().title;
    $('#btnStart').onclick = startRace;

    const flipSound = () => { st().sound = !st().sound; Store.save(); syncSound(); if (st().sound) { Sfx.unlock(); Sfx.click(); } };
    $('#btnSound').onclick = flipSound; $('#rcSound').onclick = flipSound;
    $('#btnFull').onclick = () => {
      if (document.fullscreenElement) document.exitFullscreen();
      else document.documentElement.requestFullscreen && document.documentElement.requestFullscreen().catch(() => { });
    };
    $('#btnSettings').onclick = settings;

    $('#rcPause').onclick = () => Race.togglePause();
    $('#rcFast').onclick = () => Race.cycleSpeed();
    $('#rcExit').onclick = exitRace;

    // 숨은 점: 빠르게 다섯 번 누르면 무지개 트랙
    let taps = [];
    $('#secretDot').onclick = e => {
      e.stopPropagation();
      const now = Date.now(); taps = taps.filter(t => now - t < 2000); taps.push(now);
      if (taps.length >= 5) {
        taps = []; st().rainbow = !st().rainbow; Store.save();
        toast(st().rainbow ? '🌈 무지개 트랙이 열렸어요!' : '무지개 트랙을 껐어요');
      }
    };

    addEventListener('keydown', e => {
      if (modalOpen()) { if (e.key === 'Escape') $('#modalRoot').innerHTML = ''; return; }
      const inField = /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName);
      if ($('#race').classList.contains('active')) {
        if (e.code === 'Space') { e.preventDefault(); Race.togglePause(); }
        else if (e.key === 'Escape') exitRace();
        else if (e.key === 'f' || e.key === 'F') Race.cycleSpeed();
        else if (e.key === 'Enter' && $('#result').classList.contains('on')) $('#resAgain').click();
      } else if (e.key === 'Enter' && !inField) startRace();
    });
  }

  Race.init(); LobbyBg.init();
  renderClasses(); renderRoster(); syncSound(); bind(); show('lobby');
})();

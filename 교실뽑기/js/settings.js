/* 냠냠 말랑 랜덤 레이스 — 설정 창 (학생 명단 · 경기 연출 · 이벤트 · 중계 대사 · 소리 · 기록·백업 · 도움말) */
const Settings = (() => {
  const TABS = [
    ['roster', '🙋', '학생 명단'], ['race', '🏁', '경기 연출'], ['events', '🎲', '이벤트'],
    ['lines', '💬', '중계 대사'], ['sound', '🔊', '소리'], ['backup', '📜', '기록·백업'], ['help', '❓', '도움말'],
  ];
  let cur = 'roster', root = null, main = null;
  let hooks = { changed() { }, toast() { } };
  const st = () => Store.s;
  const save = () => { Store.save(); hooks.changed(); };
  const e = escHtml;

  /* ───────── 뼈대 ───────── */
  function open(tab) {
    if (tab) cur = tab;
    root = document.getElementById('modalRoot');
    root.innerHTML = `<div class="modal-back"><div class="set-modal" role="dialog" aria-label="설정">
      <header class="sm-head"><h3>⚙️ 설정</h3><button class="sm-x" aria-label="닫기">✕</button></header>
      <div class="sm-body"><nav class="sm-nav">${TABS.map(([k, i, t]) =>
        `<button data-tab="${k}"><span>${i}</span>${t}</button>`).join('')}</nav>
      <div class="sm-main"></div></div></div></div>`;
    main = root.querySelector('.sm-main');
    root.querySelector('.sm-x').onclick = close;
    root.querySelector('.modal-back').addEventListener('mousedown', ev => { if (ev.target.classList.contains('modal-back')) close(); });
    root.querySelector('.sm-nav').onclick = ev => {
      const b = ev.target.closest('[data-tab]'); if (!b) return;
      cur = b.dataset.tab; render(true);
    };
    main.addEventListener('input', onInput);
    main.addEventListener('change', onInput);
    main.addEventListener('click', onClick);
    render(true);
  }
  function close() { if (root) root.innerHTML = ''; root = null; hooks.changed(); }
  function render(top) {
    if (!root) return;
    const y = main.scrollTop;
    root.querySelectorAll('.sm-nav button').forEach(b => b.classList.toggle('on', b.dataset.tab === cur));
    main.innerHTML = VIEW[cur]();
    main.scrollTop = top ? 0 : y;
  }

  const sw = (key, label, desc) => `<label class="set-row"><span><b>${label}</b><small>${desc}</small></span>
    <input type="checkbox" class="sw" data-key="${key}" ${st()[key] ? 'checked' : ''}></label>`;
  const chaosName = v => v < 20 ? '잔잔함' : v < 45 ? '보통' : v < 75 ? '요동침' : '대혼란';

  /* ───────── 화면들 ───────── */
  const VIEW = {
    roster() {
      const s = st(), c = Store.cls();
      return `<h4>반</h4>
      <div class="sm-row">
        <select id="sClass" class="sm-select">${s.classes.map(k =>
          `<option value="${k.id}" ${k.id === c.id ? 'selected' : ''}>${e(k.name)} (${Store.count(k)}명)</option>`).join('')}</select>
        <button class="btn sm" data-act="newCls">＋ 새 반</button>
        <button class="btn sm" data-act="renCls">이름 바꾸기</button>
        <button class="btn sm" data-act="delCls" ${s.classes.length < 2 ? 'disabled' : ''}>반 삭제</button>
      </div>
      <h4>이름 한꺼번에 넣기</h4>
      <textarea id="sBulk" class="sm-area" rows="3" placeholder="엑셀이나 메모장에서 복사해서 붙여넣으세요. 줄바꿈·쉼표·/ 로 구분해요.&#10;예) 김하늘, 이바다, 박구름&#10;빈칸은 빈 번호가 돼요. 예) 김하늘//박구름 → 박구름은 3번"></textarea>
      <div class="sm-row">
        <button class="btn sm primary" data-act="bulkAdd">명단에 추가</button>
        <button class="btn sm" data-act="bulkReplace">명단 새로 바꾸기 (기존 삭제)</button>
      </div>
      <h4>명단 <small>${Store.count(c)}명 · 캐릭터를 누르면 모양이 바뀌어요 · 남/여 를 누르면 바뀌어요 · 이름을 지우면 빈 번호가 돼요</small></h4>
      <div class="sm-row">
        <button class="btn sm" data-act="allOn">모두 참가</button>
        <button class="btn sm" data-act="allLook">🎲 모두 모양 바꾸기</button>
        <button class="btn sm" data-act="sort">가나다순 정렬</button>
        <button class="btn sm ghost" data-act="clearDone">뽑힘 모두 지우기</button>
      </div>
      <div class="st-grid">${c.students.map((n, i) => `
        <div class="st-row ${n && c.off.includes(n) ? 'off' : ''} ${n ? '' : 'blank'}" data-i="${i}">
          <span class="st-num">${i + 1}</span>
          <button class="st-ico" data-act="look" title="모양 바꾸기">${n ? `<img src="${Blob.icon(Store.lookOf(n, c), 64)}" alt="">` : ''}</button>
          <button class="st-gen ${c.gender[n] === 'f' ? 'f' : ''}" data-act="gen" title="누르면 남/여가 바뀌어요">${c.gender[n] === 'f' ? '여' : '남'}</button>
          <input class="st-name" value="${e(n)}" maxlength="12" placeholder="(빈 번호)" aria-label="${i + 1}번 이름">
          <label class="mini-chk"><input type="checkbox" class="st-on" ${c.off.includes(n) ? '' : 'checked'}> 참가</label>
          <label class="mini-chk"><input type="checkbox" class="st-done" ${c.done.includes(n) ? 'checked' : ''}> 뽑힘</label>
          <button class="st-del" data-act="del" title="명단에서 지우기">🗑</button>
        </div>`).join('')}
        <button class="st-add" data-act="addOne">＋ 한 명 추가</button>
      </div>`;
    },

    race() {
      const s = st();
      return `<h4>경기</h4>
      <div class="set-row"><span><b>경기 시간</b><small>당락이 정해지는 순간까지 걸리는 시간이에요</small></span>
        <span class="rng"><input type="range" min="10" max="90" step="5" data-num="dur" value="${s.dur}"><b>${s.dur}초</b></span></div>
      <div class="set-row"><span><b>이벤트 빈도</b><small>숫자가 작을수록 사건이 자주 터져요</small></span>
        <span class="rng"><input type="range" min="0.5" max="10" step="0.5" data-num="eventEvery" value="${s.eventEvery}"><b>평균 ${s.eventEvery}초마다</b></span></div>
      <div class="set-row"><span><b>순위 요동</b><small>클수록 앞뒤 차이가 크게 출렁여요</small></span>
        <span class="rng"><input type="range" min="0" max="100" step="5" data-num="chaos" value="${s.chaos}"><b>${chaosName(s.chaos)} (${s.chaos})</b></span></div>
      <h4>극적 연출</h4>
      <div class="set-row"><span><b>🚀 꼴찌의 기적</b><small>이 확률로, 막판에 꼴찌가 갑자기 로켓처럼 달려 1·2등으로 들어와요 (0%면 안 나와요)</small></span>
        <span class="rng"><input type="range" min="0" max="50" step="5" data-num="miracle" value="${s.miracle}"><b>${s.miracle}%</b></span></div>
      ${sw('comeback', '막판 대역전 연출', '경계선 바로 밖 친구가 막판에 스퍼트! 당첨 직전 친구에게는 결승 직전 사건이 생겨요')}
      ${sw('photo', '사진 판독', '당락이 갈리는 순간 간발의 차이로 들어오고, 화면이 멈춰 판독해요')}
      ${sw('slowmo', '슬로 모션', '결정적인 순간에 화면이 느려져요')}
      ${sw('cutin', '컷인 연출', '큰 사건이 터지면 화면을 확대하고 띠 배너를 보여 줘요')}
      ${sw('chatter', '선수 혼잣말', '달리면서 말풍선으로 수다를 떨어요')}
      ${sw('pickets', '관중 피켓에 친구 이름', '관중석 응원 피켓에 참가자 이름이 나와요')}
      ${s.rainbow ? sw('rainbow', '무지개 트랙 🌈', '숨겨진 트랙이에요') : ''}
      <p class="m-hint">연출 설정은 누가 이길지 정하지 않아요. 연출은 그때그때 앞뒤에 있는 친구에게 걸려요.</p>`;
    },

    events() {
      const s = st(), list = s.evList;
      const total = list.filter(x => x.on).reduce((a, x) => a + (+x.weight || 0), 0);
      const pct = x => x.on && total ? Math.round(x.weight / total * 100) : 0;
      const opts = (obj, v) => Object.entries(obj).map(([k, t]) => `<option value="${k}" ${k === v ? 'selected' : ''}>${typeof t === 'string' ? t : t.label}</option>`).join('');
      return `<div class="sm-row between">
        <label class="set-inline"><input type="checkbox" class="sw" data-key="eventsOn" ${s.eventsOn ? 'checked' : ''}> <b>돌발 이벤트 켜기</b></label>
        <span><button class="btn sm" data-act="evAdd">＋ 이벤트 추가</button>
        <button class="btn sm ghost" data-act="evReset">기본값으로 되돌리기</button></span></div>
      <p class="m-hint">확률은 다른 이벤트와 비교한 가중치예요. 얼마나 자주 터질지는 '경기 연출 &gt; 이벤트 빈도'에서 정해요.</p>
      <div class="ev-grid ${s.eventsOn ? '' : 'dim'}">${list.map((x, i) => `
        <div class="ev-card ${x.on ? '' : 'off'}" data-i="${i}">
          <div class="ev-top">
            <input type="checkbox" class="sw" data-f="on" ${x.on ? 'checked' : ''} aria-label="켜기">
            <input class="ev-icon" data-f="icon" value="${e(x.icon || '')}" maxlength="4" aria-label="아이콘">
            <input class="ev-name" data-f="name" value="${e(x.name)}" maxlength="16" aria-label="이름">
            <b class="ev-pct">${pct(x)}%</b>
          </div>
          <div class="ev-fields">
            <label>확률(가중치)<span class="rng"><input type="range" min="0" max="10" data-f="weight" value="${x.weight}"><b>${x.weight}</b></span></label>
            <label>걸리는 시간<span class="num"><input type="number" min="0.3" max="6" step="0.1" data-f="dur" value="${x.dur}"> 초</span></label>
            <label>세기<span class="rng"><input type="range" min="1" max="5" data-f="power" value="${x.power}"><b>${x.power}</b></span></label>
            <label>누구에게<select data-f="target">${opts(DATA.targets, x.target)}</select></label>
            <label>효과<select data-f="effect">${opts(DATA.effects, x.effect)}</select></label>
            <label class="mini-chk cut"><input type="checkbox" data-f="cutin" ${x.cutin ? 'checked' : ''}> 컷인 연출</label>
          </div>
          <small class="ev-hint">${(DATA.effects[x.effect] || {}).hint || ''}</small>
          <details><summary>💬 중계 대사 <span class="ev-lc">${(x.lines || []).length}</span>개 (눌러서 편집)</summary>
            <textarea class="sm-area" data-f="lines" rows="3" placeholder="한 줄에 하나씩, {name} 자리에 이름이 들어가요">${e((x.lines || []).join('\n'))}</textarea></details>
          <button class="ev-del" data-act="evDel" title="이 이벤트 지우기">✕</button>
        </div>`).join('')}</div>`;
    },

    lines() {
      const s = st();
      return `${sw('commentary', '실황 중계 자막', '경기 화면 아래쪽에 중계 자막이 나와요')}
      <h4>중계 대사 <small>한 줄에 하나씩 · 여러 개면 랜덤으로 골라요 · {name} 자리에 이름이 들어가요</small></h4>
      ${DATA.lineLabels.map(([k, label]) => `<label class="line-fld"><b>${e(label)}</b>
        <textarea class="sm-area" data-line="${k}" rows="2">${e((s.lines[k] || []).join('\n'))}</textarea></label>`).join('')}
      <p class="m-hint">이름 뒤 조사는 {name}{이/가}, {name}{은/는}, {name}{을/를}처럼 쓰면 받침에 맞춰 바뀌어요.</p>
      <div class="sm-row"><button class="btn sm ghost" data-act="linesReset">기본 대사로 되돌리기</button></div>`;
    },

    sound() {
      const s = st();
      const row = (k, label, desc) => `<div class="set-row"><span><b>${label}</b><small>${desc}</small></span>
        <span class="sm-row tight"><button class="btn sm ghost" data-act="test" data-k="${k}">▶ 들어보기</button>
        <input type="checkbox" class="sw" data-sfx="${k}" ${s.sfx[k] ? 'checked' : ''}></span></div>`;
      return `${sw('sound', '소리 켜기', '모든 효과음을 켜고 꺼요')}
      <div class="set-row"><span><b>소리 크기</b><small>교실 스피커에 맞춰 조절해요</small></span>
        <span class="rng"><input type="range" min="0" max="100" step="5" data-num="vol" value="${s.vol}"><b>${s.vol}</b></span></div>
      <h4>소리 종류</h4>
      ${row('bgm', '배경 음악', '달리는 동안 신나는 반주 (막판엔 빨라지고, 슬로 비디오에선 느려져요)')}
      ${row('count', '카운트다운', '3, 2, 1, 출발 소리')}
      ${row('event', '효과음', '사건마다 다른 소리 (점프 띠용, 꽈당, 벌 윙윙…), 골인 종소리, 사진 판독 두구두구')}
      ${row('crowd', '관중 소리', '경기가 달아오를수록 커지는 웅성웅성과 함성, 막판 나팔')}
      ${row('fanfare', '축하 팡파르', '당첨이 정해질 때')}`;
    },

    backup() {
      const s = st(), modeName = { pick: '뽑기', order: '순서', last: '꼴찌' };
      const rows = s.history.slice().reverse().slice(0, 100).map(h => {
        const d = new Date(h.at);
        const when = `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
        return `<tr><td>${when}</td><td>${e(h.cls)}</td><td>${e(h.title)}</td><td>${modeName[h.mode] || ''}</td><td class="hs-names">${e(h.names.join(', '))}</td></tr>`;
      }).join('');
      return `<h4>지난 경기 기록 <small>최근 ${Math.min(100, s.history.length)}판</small></h4>
      ${rows ? `<div class="hs-wrap"><table class="hs"><thead><tr><th>날짜</th><th>반</th><th>제목</th><th>방식</th><th>결과</th></tr></thead><tbody>${rows}</tbody></table></div>`
        : '<p class="m-hint">아직 기록이 없어요. 경기를 하면 여기에 쌓여요.</p>'}
      <div class="sm-row"><button class="btn sm" data-act="histCsv" ${rows ? '' : 'disabled'}>📄 기록 파일로 저장 (CSV)</button>
        <button class="btn sm ghost danger" data-act="histClear" ${rows ? '' : 'disabled'}>기록 지우기</button></div>
      <h4>백업</h4>
      <p class="m-hint">명단·설정·기록은 이 컴퓨터의 브라우저에만 저장돼요. 다른 컴퓨터에서 쓰려면 백업 파일을 저장해서 옮기세요.</p>
      <div class="sm-row">
        <button class="btn sm primary" data-act="export">💾 백업 파일 저장</button>
        <label class="btn sm">📂 백업 불러오기<input type="file" id="sImport" accept=".json,application/json" hidden></label>
        <button class="btn sm ghost danger" data-act="resetAll">모두 처음으로</button>
      </div>`;
    },

    help() {
      return `<div class="help">
      <h4>이렇게 써요</h4>
      <ol>
        <li><b>설정 &gt; 학생 명단</b>에서 우리 반 이름을 붙여 넣어요. 줄 순서가 번호가 돼요.</li>
        <li>첫 화면에서 오늘 빠지는 친구 이름을 눌러 빼요.</li>
        <li><b>뽑기 · 순서 정하기 · 꼴찌 뽑기</b> 중 하나를 고르고 인원과 시간을 정해요.</li>
        <li><b>출발!</b>을 누르면 3, 2, 1 뒤에 경기가 시작돼요.</li>
      </ol>
      <h4>경기 중 단축키</h4>
      <table class="keys"><tr><td><kbd>스페이스바</kbd></td><td>잠깐 멈춤 / 계속</td></tr>
        <tr><td><kbd>F</kbd></td><td>빨리 감기 (1배 → 2배 → 3배)</td></tr>
        <tr><td><kbd>Esc</kbd></td><td>그만하고 첫 화면으로</td></tr>
        <tr><td><kbd>Enter</kbd></td><td>첫 화면에서 출발 / 결과 화면에서 한 번 더</td></tr></table>
      <h4>공정한가요?</h4>
      <p>따로 정해 두지 않으면 결과는 미리 정해지지 않아요. 속도 흔들림과 사건은 모두 무작위이고, 경기 시간 맞추기·따라잡기는 모든 친구에게 똑같이 적용돼요.
      막판 대역전·사진 판독도 그 순간 경계에 있는 친구에게 걸릴 뿐이에요.</p>
      <h4>이미 뽑힌 친구</h4>
      <p>뽑기·꼴찌 뽑기에서 당첨된 친구는 <b>뽑힘</b> 표시가 붙어요. 첫 화면의 <b>이미 뽑힌 친구 빼기</b>를 켜면 다음 판에서 빠져요.
      한 바퀴 다 돌았으면 <b>뽑힘 표시 지우기</b>를 누르세요.</p>
      </div>`;
    },
  };

  /* ───────── 입력 처리 ───────── */
  function cardIndex(t) { const card = t.closest('[data-i]'); return card ? +card.dataset.i : -1; }

  function onInput(ev) {
    const t = ev.target, s = st(), c = Store.cls();
    if (t.dataset.key) { s[t.dataset.key] = t.checked; save(); if (t.dataset.key === 'eventsOn') main.querySelector('.ev-grid')?.classList.toggle('dim', !t.checked); return; }
    if (t.dataset.sfx) { s.sfx[t.dataset.sfx] = t.checked; save(); return; }
    if (t.dataset.num) {
      const k = t.dataset.num; s[k] = +t.value; save();
      const b = t.parentElement.querySelector('b');
      b.textContent = k === 'dur' ? `${s.dur}초` : k === 'eventEvery' ? `평균 ${s.eventEvery}초마다` : k === 'chaos' ? `${chaosName(s.chaos)} (${s.chaos})` : k === 'miracle' ? `${s.miracle}%` : s[k];
      return;
    }
    if (t.dataset.line) {
      s.lines[t.dataset.line] = t.value.split('\n').map(x => x.trim()).filter(Boolean); save(); return;
    }
    if (t.id === 'sClass' && ev.type === 'change') { s.classId = t.value; save(); render(); return; }
    if (t.id === 'sImport' && ev.type === 'change') { importFile(t.files[0]); return; }

    // 학생 줄
    if (t.closest('.st-row')) {
      const i = cardIndex(t), n = c.students[i];
      if (t.classList.contains('st-on')) { c.off = c.off.filter(x => x !== n); if (!t.checked) c.off.push(n); t.closest('.st-row').classList.toggle('off', !t.checked); save(); }
      else if (t.classList.contains('st-done')) { c.done = c.done.filter(x => x !== n); if (t.checked) c.done.push(n); save(); }
      else if (t.classList.contains('st-name') && ev.type === 'change') {
        const nn = t.value.trim().slice(0, 12);
        if (nn === n) return;
        if (!nn) { forget(c, n); c.students[i] = ''; save(); render(); return; }   // 이름을 지우면 빈 번호
        if (c.students.includes(nn)) { hooks.toast('같은 이름이 이미 있어요'); t.value = n; return; }
        if (!n) c.students[i] = nn; else rename(c, n, nn);
        save(); render();
      }
      return;
    }

    // 이벤트 카드
    if (t.dataset.f) {
      const i = cardIndex(t), x = s.evList[i], f = t.dataset.f; if (!x) return;
      if (f === 'on' || f === 'cutin') x[f] = t.checked;
      else if (f === 'weight' || f === 'power') { x[f] = +t.value; t.parentElement.querySelector('b').textContent = t.value; }
      else if (f === 'dur') { if (ev.type === 'change') x.dur = Math.min(6, Math.max(.3, +t.value || 1)); }
      else if (f === 'lines') { x.lines = t.value.split('\n').map(y => y.trim()).filter(Boolean); t.closest('.ev-card').querySelector('.ev-lc').textContent = x.lines.length; }
      else x[f] = f === 'name' ? t.value.trim() || '이벤트' : t.value;
      save();
      const card = t.closest('.ev-card');
      if (f === 'on') card.classList.toggle('off', !x.on);
      if (f === 'effect') card.querySelector('.ev-hint').textContent = DATA.effects[x.effect].hint;
      if (f === 'on' || f === 'weight') {
        const total = s.evList.filter(y => y.on).reduce((a, y) => a + (+y.weight || 0), 0);
        main.querySelectorAll('.ev-card').forEach((cd, j) => {
          const y = s.evList[j]; cd.querySelector('.ev-pct').textContent = (y.on && total ? Math.round(y.weight / total * 100) : 0) + '%';
        });
      }
    }
  }

  function rename(c, from, to) {
    c.students = c.students.map(x => x === from ? to : x);
    c.off = c.off.map(x => x === from ? to : x);
    c.done = c.done.map(x => x === from ? to : x);
    if (c.looks[from]) { c.looks[to] = c.looks[from]; delete c.looks[from]; }
    if (c.rig && c.rig[from]) { c.rig[to] = c.rig[from]; delete c.rig[from]; }
    if (c.gender[from]) { c.gender[to] = c.gender[from]; delete c.gender[from]; }
  }
  // 이름에 딸린 정보(빠짐·뽑힘·모양·비밀·성별) 지우기
  function forget(c, n) {
    if (!n) return;
    c.off = c.off.filter(x => x !== n); c.done = c.done.filter(x => x !== n);
    delete c.looks[n]; if (c.rig) delete c.rig[n]; delete c.gender[n];
  }
  // 줄바꿈·쉼표·탭·/ 로 나눠요. 사이의 빈칸은 빈 번호로 남기고, 맨 끝 빈칸만 버려요
  function splitNames(text) {
    const a = text.replace(/\r/g, '').split(/[\n,\t/]/).map(x => x.trim().slice(0, 12));
    while (a.length && !a[a.length - 1]) a.pop();
    return a;
  }
  function randomLook() {
    const color = pickOne(DATA.colors); let c2 = pickOne(DATA.colors); if (c2 === color) c2 = DATA.colors[(DATA.colors.indexOf(color) + 4) % DATA.colors.length];
    return { color, c2, acc: pickOne(DATA.accs), eye: pickOne(['dot', 'round', 'happy']), ear: pickOne(DATA.ears) };
  }

  function onClick(ev) {
    const b = ev.target.closest('[data-act]'); if (!b) return;
    const s = st(), c = Store.cls(), act = b.dataset.act;
    const i = cardIndex(b);
    switch (act) {
      case 'newCls': {
        const name = prompt('새 반 이름을 적어 주세요', `${s.classes.length + 1}반`); if (name == null) return;
        const k = Store.newClass(name.trim() || `${s.classes.length + 1}반`); s.classes.push(k); s.classId = k.id; break;
      }
      case 'renCls': { const name = prompt('반 이름', c.name); if (name && name.trim()) c.name = name.trim().slice(0, 20); break; }
      case 'delCls':
        if (s.classes.length < 2 || !confirm(`'${c.name}' 반을 지울까요? 명단도 함께 지워지고 되돌릴 수 없어요.`)) return;
        s.classes = s.classes.filter(k => k.id !== c.id); s.classId = s.classes[0].id; break;
      case 'bulkAdd': case 'bulkReplace': {
        const names = splitNames(main.querySelector('#sBulk').value);
        const real = names.filter(Boolean).length;
        if (!real) { hooks.toast('붙여 넣은 이름이 없어요'); return; }
        if (act === 'bulkReplace') {
          if (Store.count(c) && !confirm(`지금 명단 ${Store.count(c)}명을 지우고 ${real}명으로 바꿀까요?`)) return;
          c.students = []; c.off = []; c.done = []; c.looks = {}; c.rig = {}; c.gender = {};
        }
        // 겹치는 이름은 번호가 밀리지 않도록 빈 번호로 남겨요
        let added = 0, dup = 0, blank = 0;
        names.forEach(n => {
          if (!n) { c.students.push(''); blank++; }
          else if (c.students.includes(n)) { c.students.push(''); dup++; }
          else { c.students.push(n); added++; }
        });
        hooks.toast(`${added}명 넣었어요` + (blank ? ` · 빈 번호 ${blank}개` : '') + (dup ? ` · 겹치는 이름 ${dup}명은 빈 번호로` : ''));
        break;
      }
      case 'allOn': c.off = []; break;
      case 'clearDone': c.done = []; break;
      case 'allLook': c.students.forEach(n => { if (n) c.looks[n] = randomLook(); }); break;
      case 'sort': c.students = c.students.filter(Boolean).sort((a, b2) => a.localeCompare(b2, 'ko')); break;
      case 'gen': { const n = c.students[i]; if (!n) return; if (c.gender[n] === 'f') delete c.gender[n]; else c.gender[n] = 'f'; b.classList.toggle('f', c.gender[n] === 'f'); b.textContent = c.gender[n] === 'f' ? '여' : '남'; save(); return; }
      case 'look': { const n = c.students[i]; if (!n) return; c.looks[n] = randomLook(); b.querySelector('img').src = Blob.icon(c.looks[n], 64); save(); return; }
      case 'del': {
        const n = c.students[i];
        if (n && !confirm(`${n} 친구를 명단에서 지울까요? (뒤 번호가 하나씩 당겨져요. 번호를 그대로 두려면 이름만 지우세요)`)) return;
        c.students.splice(i, 1); forget(c, n); break;
      }
      case 'addOne': {
        let k = c.students.length + 1, name = `새 친구 ${k}`;
        while (c.students.includes(name)) name = `새 친구 ${++k}`;
        c.students.push(name); save(); render();
        const rows = main.querySelectorAll('.st-name'); const last = rows[rows.length - 1];
        if (last) { last.focus(); last.select(); }
        return;
      }
      case 'evAdd':
        s.evList.push({ id: 'e' + Date.now(), on: true, icon: '⭐', name: '새 이벤트', weight: 3, dur: 1.5, power: 2, target: 'any', effect: 'fast', cutin: false, lines: ['{name}에게 무슨 일이?!'] });
        save(); render(); main.scrollTop = main.scrollHeight; return;
      case 'evDel': { const x = s.evList[i]; if (!confirm(`'${x.name}' 이벤트를 지울까요?`)) return; s.evList.splice(i, 1); break; }
      case 'evReset': if (!confirm('이벤트를 처음 기본값으로 되돌릴까요? 고친 내용은 사라져요.')) return; s.evList = clone(DATA.defaultEvents); break;
      case 'linesReset': if (!confirm('중계 대사를 기본 대사로 되돌릴까요?')) return; s.lines = clone(DATA.lines); break;
      case 'test': Sfx.unlock(); Sfx.test(b.dataset.k); return;
      case 'histClear': if (!confirm('지난 경기 기록을 모두 지울까요?')) return; s.history = []; break;
      case 'histCsv': {
        const q = v => `"${String(v).replace(/"/g, '""')}"`;
        const lines = [['날짜', '반', '제목', '방식', '결과'].join(',')].concat(s.history.map(h =>
          [new Date(h.at).toLocaleString('ko-KR'), h.cls, h.title, { pick: '뽑기', order: '순서', last: '꼴찌' }[h.mode], h.names.join(' / ')].map(q).join(',')));
        download('냠냠말랑랜덤레이스_기록.csv', '﻿' + lines.join('\r\n'), 'text/csv');
        return;
      }
      case 'export': download(`냠냠말랑랜덤레이스_백업_${new Date().toISOString().slice(0, 10)}.json`, Store.exportJson(), 'application/json'); return;
      case 'resetAll':
        if (!confirm('모든 반 명단·설정·기록을 지우고 처음 상태로 돌릴까요? 되돌릴 수 없어요.')) return;
        Store.reset(); hooks.toast('처음 상태로 돌렸어요'); break;
      default: return;
    }
    save(); render();
  }

  function download(name, text, type) {
    const url = URL.createObjectURL(new window.Blob([text], { type })); // 캐릭터 Blob 과 이름이 겹쳐서 window.Blob
    const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 500);
  }
  function importFile(file) {
    if (!file) return;
    const rd = new FileReader();
    rd.onload = () => {
      try {
        if (!confirm('백업 파일로 지금 명단·설정·기록을 바꿀까요?')) return;
        Store.importJson(rd.result); hooks.toast('백업을 불러왔어요'); save(); render();
      } catch (err) { hooks.toast('불러오지 못했어요: ' + err.message); }
    };
    rd.readAsText(file);
  }

  return { open, close, get isOpen() { return !!root; }, set hooks(h) { hooks = Object.assign(hooks, h); } };
})();

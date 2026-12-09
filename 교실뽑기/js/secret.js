/* 냠냠 말랑 랜덤 레이스 — 비밀 설정 (교사용, 제목을 세 번 누르면 열려요)
   학생마다 '꼭 뽑힘 / 안 뽑힘'이나 정확한 등수를 정하면 경기가 그 결과로 끝나요. */
const Secret = (() => {
  const st = () => Store.s;
  const e = escHtml;
  let hooks = { toast() { }, changed() { } };
  let root = null;

  const modeInfo = () => {
    const s = st(), n = Store.players().length, m = Math.min(s.pick, Math.max(1, n - 1));
    if (s.mode === 'pick') return { icon: '🎁', label: `뽑기 (${m}명)`, must: `먼저 들어오는 ${m}명 안에 들어가요`, never: '그 밖으로' };
    if (s.mode === 'last') return { icon: '🐢', label: `꼴찌 뽑기 (${m}명)`, must: `마지막으로 들어오는 ${m}명 안에 들어가요`, never: '그 밖으로' };
    return { icon: '📋', label: `순서 정하기 (${n}명)`, must: '앞쪽 절반 안에 들어가요', never: '뒤쪽 절반으로' };
  };

  /* ───────── 열기 ───────── */
  function request() {
    if (root) return;
    const pw = st().rigPw;
    if (!pw) return open();
    root = document.getElementById('modalRoot');
    root.innerHTML = `<div class="modal-back secret-back"><div class="modal pw-box" role="dialog" aria-label="비밀번호">
      <h3>🔒 비밀번호</h3><input type="password" id="secPw" class="pw-in" autocomplete="off" aria-label="비밀번호">
      <div class="m-btns"><button class="btn" id="secCancel">닫기</button><button class="btn primary" id="secOk">열기</button></div></div></div>`;
    const inp = root.querySelector('#secPw'); inp.focus();
    const go = () => {
      if (inp.value === pw) { root.innerHTML = ''; root = null; open(); }
      else { inp.value = ''; inp.classList.remove('shake'); void inp.offsetWidth; inp.classList.add('shake'); }
    };
    root.querySelector('#secOk').onclick = go;
    root.querySelector('#secCancel').onclick = close;
    inp.addEventListener('keydown', ev => { if (ev.key === 'Enter') go(); });
  }

  function open() {
    root = document.getElementById('modalRoot');
    const c = Store.cls(), s = st(), info = modeInfo();
    const n = Store.count(c);
    const placeOpts = v => `<option value="0">자동</option>` +
      Array.from({ length: n }, (_, i) => `<option value="${i + 1}" ${+v === i + 1 ? 'selected' : ''}>${i + 1}등으로 들어오기</option>`).join('');
    const rows = c.students.map((name, i) => {
      if (!name) return '';
      const r = c.rig[name] || {}, playing = Store.players().includes(name);
      return `<div class="sec-row ${playing ? '' : 'out'} ${r.want && r.want !== 'rand' || r.place ? 'set' : ''}" data-i="${i}">
        <img src="${Blob.icon(Store.lookOf(name, c), 64)}" alt=""><b>${e(name)}</b>${playing ? '' : '<small>이번에 빠짐</small>'}
        <select class="sec-want" aria-label="${e(name)} 뽑힘">
          <option value="rand">🎲 랜덤</option>
          <option value="must" ${r.want === 'must' ? 'selected' : ''}>⭐ 꼭 뽑힘</option>
          <option value="never" ${r.want === 'never' ? 'selected' : ''}>🚫 안 뽑힘</option>
        </select>
        <select class="sec-place" aria-label="${e(name)} 등수">${placeOpts(r.place)}</select>
      </div>`;
    }).join('');
    root.innerHTML = `<div class="modal-back secret-back"><div class="sec-modal" role="dialog" aria-label="비밀 설정">
      <header class="sec-head"><span class="sec-emo">🤫</span><h3>비밀 설정</h3><small>학생 화면에는 절대 나타나지 않아요 · Esc로 바로 닫기</small>
        <button class="sm-x" id="secX" aria-label="닫기">✕</button></header>
      <div class="sec-body">
        <div class="sec-info">현재 모드: ${info.icon} <b>${info.label}</b><br>
          ⭐ 꼭 뽑힘 = ${info.must}. 🚫 안 뽑힘 = ${info.never}. 등수를 고르면 그 등수로 들어와요.</div>
        <div class="sec-warn" id="secWarn"></div>
        <label class="sec-once"><input type="checkbox" id="secOnce" ${s.rigOnce ? 'checked' : ''}> 다음 한 판에만 적용하고 자동으로 지우기 (추천)</label>
        <div class="sec-list">${rows || '<p class="m-hint">명단이 비어 있어요.</p>'}</div>
      </div>
      <footer class="sec-foot">
        <button class="btn sm" id="secClear">모두 지우기</button>
        <span class="sec-pw">🔒 비밀번호 <input type="password" id="secPwSet" placeholder="없음" value="${e(s.rigPw)}" autocomplete="new-password" aria-label="비밀번호 정하기"></span>
        <button class="btn primary sec-done" id="secDone">완료</button>
      </footer></div></div>`;

    const list = root.querySelector('.sec-list');
    list.addEventListener('change', ev => {
      const row = ev.target.closest('.sec-row'); if (!row) return;
      const name = c.students[+row.dataset.i];
      const want = row.querySelector('.sec-want').value, place = +row.querySelector('.sec-place').value;
      if (want === 'rand' && !place) delete c.rig[name]; else c.rig[name] = { want, place };
      row.classList.toggle('set', want !== 'rand' || !!place);
      Store.save(); warn();
    });
    root.querySelector('#secOnce').onchange = ev => { s.rigOnce = ev.target.checked; Store.save(); };
    root.querySelector('#secPwSet').onchange = ev => { s.rigPw = ev.target.value; Store.save(); hooks.toast(s.rigPw ? '비밀번호를 정했어요' : '비밀번호를 없앴어요'); };
    root.querySelector('#secClear').onclick = () => { c.rig = {}; Store.save(); close(); open(); };
    root.querySelector('#secDone').onclick = close;
    root.querySelector('#secX').onclick = close;
    root.querySelector('.modal-back').addEventListener('mousedown', ev => { if (ev.target.classList.contains('modal-back')) close(); });
    warn();
  }

  function close() { if (root) root.innerHTML = ''; root = null; hooks.changed(); }

  // 서로 부딪히는 설정 알려 주기
  function warn() {
    const el = root && root.querySelector('#secWarn'); if (!el) return;
    const c = Store.cls(), s = st(), playing = Store.players(), n = playing.length;
    const m = s.mode === 'order' ? Math.ceil(n / 2) : Math.min(s.pick, Math.max(1, n - 1));
    const set = playing.map(name => [name, c.rig[name]]).filter(([, r]) => r);
    const msgs = [];
    const must = set.filter(([, r]) => r.want === 'must' && !r.place).length;
    const never = set.filter(([, r]) => r.want === 'never' && !r.place).length;
    if (must > m) msgs.push(`⭐ 꼭 뽑힘이 ${must}명인데 자리는 ${m}명뿐이라 몇 명은 빠져요.`);
    if (never > n - m) msgs.push(`🚫 안 뽑힘이 너무 많아서 몇 명은 뽑힐 수 있어요.`);
    const places = {};
    set.forEach(([name, r]) => { if (r.place) (places[r.place] = places[r.place] || []).push(name); });
    Object.entries(places).forEach(([p, ns]) => { if (ns.length > 1) msgs.push(`${p}등이 겹쳐요 (${ns.join(', ')}) — 명단 앞쪽 친구만 적용돼요.`); });
    set.forEach(([name, r]) => { if (r.place > n) msgs.push(`${name}: 참가자가 ${n}명이라 ${r.place}등은 적용되지 않아요.`); });
    el.innerHTML = msgs.map(x => `<div>⚠️ ${e(x)}</div>`).join('');
    el.style.display = msgs.length ? '' : 'none';
  }

  /* ───────── 결과 정하기 ─────────
     참가자 이름 목록을 받아 들어올 순서를 만들어 돌려줘요. 정한 게 없으면 null (자연스럽게 경기). */
  function plan(names, mode, m) {
    const c = Store.cls(), n = names.length;
    const rig = names.map(name => [name, c.rig[name]]).filter(([, r]) => r && (r.place || (r.want && r.want !== 'rand')));
    if (!rig.length) return null;
    const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

    const slot = new Array(n).fill(null);
    const used = new Set();
    // 1) 등수를 정한 친구 먼저 (명단 순서대로, 겹치면 앞 친구만)
    names.forEach(name => {
      const r = c.rig[name];
      if (r && r.place && r.place <= n && !slot[r.place - 1]) { slot[r.place - 1] = name; used.add(name); }
    });
    // 2) 당첨 자리 / 아닌 자리
    const winIdx = mode === 'pick' ? [...Array(m).keys()]
      : mode === 'last' ? [...Array(m).keys()].map(i => n - m + i)
        : [...Array(Math.ceil(n / 2)).keys()];
    const isWin = new Set(winIdx);
    const freeWin = shuffle([...Array(n).keys()].filter(i => !slot[i] && isWin.has(i)));
    const freeLose = shuffle([...Array(n).keys()].filter(i => !slot[i] && !isWin.has(i)));
    const rest = names.filter(x => !used.has(x));
    const must = shuffle(rest.filter(x => c.rig[x] && c.rig[x].want === 'must'));
    const never = shuffle(rest.filter(x => c.rig[x] && c.rig[x].want === 'never'));
    const rand = shuffle(rest.filter(x => !must.includes(x) && !never.includes(x)));
    must.forEach(x => { const i = freeWin.length ? freeWin.pop() : freeLose.pop(); slot[i] = x; });
    never.forEach(x => { const i = freeLose.length ? freeLose.pop() : freeWin.pop(); slot[i] = x; });
    const left = shuffle(freeWin.concat(freeLose));
    rand.forEach(x => { slot[left.pop()] = x; });
    return slot;
  }

  // 경기가 끝나면 (한 판만 적용이면) 지우기
  function afterRace() {
    if (st().rigOnce) { const c = Store.cls(); if (Object.keys(c.rig).length) { c.rig = {}; Store.save(); } }
  }

  return { request, close, plan, afterRace, get isOpen() { return !!root; }, set hooks(h) { hooks = Object.assign(hooks, h); } };
})();

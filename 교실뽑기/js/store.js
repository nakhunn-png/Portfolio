/* 냠냠 말랑 랜덤 레이스 — 설정·명단·기록 저장 (이 브라우저에만 남아요) */
const Store = (() => {
  const KEY = 'mallang-race-v1';
  const uid = () => 'c' + Math.random().toString(36).slice(2, 8);

  // students 안의 빈 문자열('')은 비워 둔 번호예요. gender는 { 이름: 'f' } (없으면 남자)
  function newClass(name, students = []) { return { id: uid(), name, students, off: [], done: [], looks: {}, rig: {}, gender: {} }; }

  function defaults() {
    const c = newClass('우리 반', DATA.sampleNames.slice(0, 17));
    return {
      classes: [c], classId: c.id,
      mode: 'pick', pick: 3, dur: 30, title: '', excludeDone: false,
      // 참가 대상: 번호(all / even 짝수 / odd 홀수) × 성별(all / boy / girl) 함께 골라요
      whoNum: 'all', whoGen: 'all',
      // 경기 연출
      eventsOn: true, eventEvery: 1.5, chaos: 50,
      miracle: 10, comeback: true, photo: true, slowmo: true, cutin: true, chatter: true, pickets: true,
      commentary: true, rainbow: false,
      evList: clone(DATA.defaultEvents),
      lines: clone(DATA.lines),
      // 소리
      sound: true, vol: 70, sfx: { bgm: true, count: true, event: true, crowd: true, fanfare: true },
      history: [],
      // 비밀 설정 (교사용)
      rigOnce: true, rigPw: '',
    };
  }

  // 예전 저장 모양도 받아 주기
  function normalize(o) {
    const d = defaults();
    if (!o || !Array.isArray(o.classes) || !o.classes.length) return d;
    const s = Object.assign(d, o);
    if (typeof o.events === 'boolean') { s.eventsOn = o.events; delete s.events; }
    s.classes.forEach(c => { c.off = c.off || []; c.done = c.done || []; c.looks = c.looks || {}; c.rig = c.rig || {}; c.students = c.students || []; c.gender = c.gender || {}; });
    if (!s.classes.some(c => c.id === s.classId)) s.classId = s.classes[0].id;
    s.lines = Object.assign(clone(DATA.lines), o.lines || {});
    s.sfx = Object.assign(defaults().sfx, o.sfx || {});
    if (!Array.isArray(s.evList)) s.evList = clone(DATA.defaultEvents);
    // 새로 생긴 기본 사건을 예전 저장본에도 한 번만 넣어 줘요
    if ((o.evVer || 1) < 2) { const old = ['boost', 'trip', 'nap', 'lace', 'candy', 'dizzy', 'cheer', 'banana', 'wind', 'warp']; DATA.defaultEvents.forEach(e => { if (!old.includes(e.id) && !s.evList.some(x => x.id === e.id)) s.evList.push(clone(e)); }); }
    s.evVer = 2;
    if (!Array.isArray(s.history)) s.history = [];
    // 예전 한 줄짜리 참가 대상(who)을 두 가지로 나눠 옮겨요
    if (o.who) { if (o.who === 'even' || o.who === 'odd') s.whoNum = o.who; if (o.who === 'boy' || o.who === 'girl') s.whoGen = o.who; delete s.who; }
    return s;
  }

  let s = defaults();
  try { const raw = localStorage.getItem(KEY); if (raw) s = normalize(JSON.parse(raw)); } catch (e) { /* 기본값으로 */ }

  function save() { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { } }
  function cls() { return s.classes.find(c => c.id === s.classId) || s.classes[0]; }
  // 참가 대상 조건 (번호·성별)에 맞는지
  function fits(n, i, c = cls()) {
    const girl = c.gender[n] === 'f', no = i + 1;
    const okNum = s.whoNum === 'even' ? no % 2 === 0 : s.whoNum === 'odd' ? no % 2 === 1 : true;
    const okGen = s.whoGen === 'boy' ? !girl : s.whoGen === 'girl' ? girl : true;
    return okNum && okGen;
  }
  function players() {
    const c = cls();
    return c.students.filter((n, i) => n && fits(n, i, c) && !c.off.includes(n) && !(s.excludeDone && c.done.includes(n)));
  }
  function count(c = cls()) { return c.students.filter(Boolean).length; }
  function lookOf(name, c = cls()) {
    const lk = c.looks && c.looks[name];
    if (!lk) return Blob.look(name);
    // 귀가 생기기 전에 저장한 모양에는 이름에 맞는 귀를 붙여 줘요
    if (!lk.ear) lk.ear = lk.acc === 'bunny' || lk.acc === 'cat' ? lk.acc : Blob.look(name).ear;
    return lk;
  }

  return {
    get s() { return s; },
    save, cls, players, fits, count, uid, newClass, lookOf,
    reset() { s = defaults(); save(); },
    exportJson() { return JSON.stringify({ app: 'mallang-race', ver: 1, saved: new Date().toISOString(), data: s }, null, 2); },
    importJson(text) {
      const o = JSON.parse(text);
      const data = o && o.data ? o.data : o;
      if (!data || !Array.isArray(data.classes)) throw new Error('냠냠 말랑 랜덤 레이스 백업 파일이 아니에요');
      s = normalize(data); save();
    },
  };
})();

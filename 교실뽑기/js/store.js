/* 말랑 레이스 — 설정·명단 저장 (이 브라우저에만 남아요) */
const Store = (() => {
  const KEY = 'mallang-race-v1';
  const uid = () => 'c' + Math.random().toString(36).slice(2, 8);

  function defaults() {
    return {
      classes: [{ id: 'c1', name: '우리 반', students: DATA.sampleNames.slice(0, 17), off: [], done: [] }],
      classId: 'c1',
      mode: 'pick', pick: 3, dur: 30, title: '',
      sound: true, excludeDone: false,
      events: true, commentary: true, slowmo: true, rainbow: false,
    };
  }

  let s = defaults();
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const o = JSON.parse(raw);
      if (o && Array.isArray(o.classes) && o.classes.length) s = Object.assign(defaults(), o);
    }
  } catch (e) { /* 저장소를 못 쓰면 기본값으로 */ }

  function save() { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { } }
  function cls() { return s.classes.find(c => c.id === s.classId) || s.classes[0]; }
  function players() {
    const c = cls();
    return c.students.filter(n => !c.off.includes(n) && !(s.excludeDone && c.done.includes(n)));
  }

  return {
    get s() { return s; },
    save, cls, players, uid,
    reset() { s = defaults(); save(); },
  };
})();

/* 얌얌 랜덤 레이스 — 효과음 (파일 없이 소리를 만들어요) */
const Sfx = (() => {
  let ac = null, master = null, lastT = {};

  function ctx() {
    if (!ac) {
      try {
        ac = new (window.AudioContext || window.webkitAudioContext)();
        master = ac.createGain(); master.gain.value = vol(); master.connect(ac.destination);
      } catch (e) { return null; }
    }
    if (ac.state === 'suspended') ac.resume();
    master.gain.value = vol();
    return ac;
  }
  const vol = () => Math.max(0, Math.min(1, (Store.s.vol ?? 70) / 100)) * .75;
  let cat = 'event';
  const on = () => Store.s.sound && Store.s.sfx[cat] !== false;
  // 종류별로 켜고 끌 수 있게: 이 소리가 어떤 종류인지 정해 두고 부르기
  const as = (k, fn) => (...a) => { const p = cat; cat = k; try { fn(...a); } finally { cat = p; } };

  // 같은 소리가 너무 촘촘히 겹치지 않게
  function gate(key, gap) {
    const now = performance.now();
    if (lastT[key] && now - lastT[key] < gap) return false;
    lastT[key] = now; return true;
  }

  function tone(f, d = .12, type = 'sine', vol = .3, when = 0, slide = 0) {
    if (!on()) return; const a = ctx(); if (!a) return;
    const t = a.currentTime + when;
    const o = a.createOscillator(), g = a.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, f + slide), t + d);
    g.gain.setValueAtTime(.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + .012);
    g.gain.exponentialRampToValueAtTime(.0001, t + d);
    o.connect(g).connect(master); o.start(t); o.stop(t + d + .03);
  }

  function noise(d = .5, vol = .12, freq = 1400, when = 0) {
    if (!on()) return; const a = ctx(); if (!a) return;
    const t = a.currentTime + when;
    const buf = a.createBuffer(1, Math.floor(a.sampleRate * d), a.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < ch.length; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / ch.length);
    const src = a.createBufferSource(); src.buffer = buf;
    const bp = a.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = freq; bp.Q.value = .7;
    const g = a.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + d);
    src.connect(bp).connect(g).connect(master); src.start(t);
  }

  const api = {
    unlock: ctx,
    click: as('event', () => tone(880, .06, 'sine', .12)),
    count: as('count', () => tone(660, .16, 'square', .14)),
    go: as('count', () => { tone(990, .42, 'square', .16); tone(1320, .42, 'triangle', .12, .04); }),
    boost: as('event', () => { if (gate('boost', 220)) tone(380, .26, 'sawtooth', .06, 0, 900); }),
    bonk: as('event', () => { if (gate('bonk', 220)) tone(240, .2, 'triangle', .22, 0, -150); }),
    nap: as('event', () => { if (gate('nap', 300)) tone(520, .35, 'sine', .08, 0, -220); }),
    warp: as('event', () => { if (gate('warp', 300)) { tone(600, .12, 'sine', .14, 0, 900); tone(1500, .18, 'sine', .1, .1, -600); } }),
    shutter: as('event', () => { noise(.08, .25, 3000); tone(1800, .05, 'square', .06, .05); }),
    finish: as('event', () => { if (gate('fin', 90)) { tone(784, .12, 'triangle', .18); tone(1046, .22, 'triangle', .18, .09); } }),
    cheer: as('crowd', () => { noise(1.3, .1, 1500); noise(1.1, .06, 2600, .1); }),
    whoosh: as('crowd', () => noise(.45, .12, 700)),
    fanfare: as('fanfare', () => {
      [523, 659, 784, 1046].forEach((f, i) => tone(f, .26, 'triangle', .2, i * .12));
      tone(1046, .7, 'square', .08, .5); tone(1318, .7, 'triangle', .12, .5);
      noise(1.6, .1, 1800, .3);
    }),
  };
  // 설정 창의 들어보기 버튼
  api.test = k => ({ count: () => { api.count(); setTimeout(api.go, 500); }, event: () => { api.boost(); setTimeout(api.bonk, 400); },
    crowd: api.cheer, fanfare: api.fanfare }[k] || (() => { }))();
  return api;
})();

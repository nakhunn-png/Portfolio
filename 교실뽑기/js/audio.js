/* 냠냠 말랑 랜덤 레이스 — 소리 (파일 없이 전부 만들어요)
   · 배경 음악: 출발하면 신나는 반주, 막판엔 빨라지고, 슬로 비디오에선 느려지고 먹먹해져요
   · 관중 소리: 경기가 달아오를수록 커져요
   · 사건마다 다른 효과음 */
const Sfx = (() => {
  let ac = null, master = null, sfxBus = null, musBus = null, musFilter = null, crowdG = null, crowdSrc = null;
  const lastT = {};

  function ctx() {
    if (!ac) {
      try {
        ac = new (window.AudioContext || window.webkitAudioContext)();
        const comp = ac.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4;
        master = ac.createGain(); master.connect(comp).connect(ac.destination);
        sfxBus = ac.createGain(); sfxBus.connect(master);
        musFilter = ac.createBiquadFilter(); musFilter.type = 'lowpass'; musFilter.frequency.value = 16000; musFilter.Q.value = .8;
        musBus = ac.createGain(); musBus.gain.value = .55; musBus.connect(musFilter).connect(master);
        crowdG = ac.createGain(); crowdG.gain.value = 0; crowdG.connect(master);
      } catch (e) { return null; }
    }
    if (ac.state === 'suspended') ac.resume();
    master.gain.value = vol();
    return ac;
  }
  const vol = () => Math.max(0, Math.min(1, (Store.s.vol ?? 70) / 100)) * .8;
  let cat = 'event';
  const allowed = k => Store.s.sound && Store.s.sfx[k] !== false;
  const on = () => allowed(cat);
  const as = (k, fn) => (...a) => { const p = cat; cat = k; try { fn(...a); } finally { cat = p; } };
  function gate(key, gap) {
    const now = performance.now();
    if (lastT[key] && now - lastT[key] < gap) return false;
    lastT[key] = now; return true;
  }
  const mtof = m => 440 * Math.pow(2, (m - 69) / 12);

  /* ───────── 기본 소리 재료 ───────── */
  function tone(f, d = .12, type = 'sine', v = .3, when = 0, slide = 0, o = {}) {
    if (!o.force && !on()) return; const a = ctx(); if (!a) return;
    const t = (o.at != null ? o.at : a.currentTime) + when;
    const osc = a.createOscillator(), g = a.createGain();
    osc.type = type; osc.frequency.setValueAtTime(f, t);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, f + slide), t + d);
    if (o.vib) { // 떨림
      const l = a.createOscillator(), lg = a.createGain();
      l.frequency.value = o.vib; lg.gain.value = o.vibAmt || f * .06; l.connect(lg).connect(osc.frequency); l.start(t); l.stop(t + d + .05);
    }
    const atk = o.atk || .01;
    g.gain.setValueAtTime(.0001, t);
    g.gain.exponentialRampToValueAtTime(v, t + atk);
    g.gain.exponentialRampToValueAtTime(.0001, t + d);
    let out = g;
    if (o.lp) { const f2 = a.createBiquadFilter(); f2.type = 'lowpass'; f2.frequency.value = o.lp; g.connect(f2); out = f2; }
    osc.connect(g); out.connect(o.bus || sfxBus); osc.start(t); osc.stop(t + d + .05);
  }

  let noiseBuf = null;
  function nbuf(a) {
    if (!noiseBuf) {
      noiseBuf = a.createBuffer(1, a.sampleRate * 2, a.sampleRate);
      const ch = noiseBuf.getChannelData(0); for (let i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1;
    }
    return noiseBuf;
  }
  function noise(d = .5, v = .12, freq = 1400, when = 0, o = {}) {
    if (!o.force && !on()) return; const a = ctx(); if (!a) return;
    const t = (o.at != null ? o.at : a.currentTime) + when;
    const src = a.createBufferSource(); src.buffer = nbuf(a);
    const f = a.createBiquadFilter(); f.type = o.type || 'bandpass'; f.frequency.setValueAtTime(freq, t); f.Q.value = o.q || .7;
    if (o.sweep) f.frequency.exponentialRampToValueAtTime(Math.max(60, freq + o.sweep), t + d);
    const g = a.createGain();
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + (o.atk || .005)); g.gain.exponentialRampToValueAtTime(.0001, t + d);
    src.connect(f).connect(g).connect(o.bus || sfxBus); src.start(t, Math.random()); src.stop(t + d + .05);
  }
  const arp = (notes, step, type = 'triangle', v = .14, d = .16, when = 0) => notes.forEach((m, i) => tone(mtof(m), d, type, v, when + i * step));

  /* ───────── 배경 음악 ─────────
     C - G - Am - F 네 마디를 돌려요. 단계 1: 경기 중, 2: 마지막 스퍼트 */
  const M = { on: false, lvl: 1, step: 0, next: 0, timer: null, slow: 1, paused: false };
  const ROOTS = [48, 43, 45, 41];                 // C G A F
  const CHORD = [[0, 4, 7], [0, 4, 7], [0, 3, 7], [0, 4, 7]];
  // 마디마다 멜로디 (코드 음 위치, -1은 쉼)
  const MEL = [
    [2, -1, 1, -1, 0, -1, 1, 2, -1, 3, -1, 2, 1, -1, 0, -1],
    [1, -1, 2, -1, 3, -1, 2, -1, 1, 2, -1, 1, 0, -1, -1, -1],
    [0, -1, 1, -1, 2, 3, -1, 2, -1, 1, -1, 0, 1, -1, 2, -1],
    [3, -1, 2, -1, 1, -1, 2, -1, 3, -1, 4, -1, 3, 2, 1, -1],
  ];
  function drum(kind, t) {
    const o = { force: true, at: t, bus: musBus };
    if (kind === 'kick') tone(150, .22, 'sine', .55, 0, -110, o);
    else if (kind === 'snare') { noise(.14, .22, 1800, 0, Object.assign({ q: .5 }, o)); tone(220, .08, 'triangle', .12, 0, -60, o); }
    else if (kind === 'hat') noise(.035, .07, 8000, 0, Object.assign({ type: 'highpass' }, o));
    else if (kind === 'clap') { [0, .012, .024].forEach(w => noise(.09, .14, 1500, w, Object.assign({ q: 1.2 }, o))); }
  }
  function musStep(t, s) {
    const bar = Math.floor(s / 16) % 4, i = s % 16, root = ROOTS[bar], ch = CHORD[bar], hot = M.lvl >= 2;
    const o = { force: true, at: t, bus: musBus };
    // 드럼
    if (i % 8 === 0 || (hot && i % 4 === 0)) drum('kick', t);
    if (i === 4 || i === 12) drum(hot ? 'clap' : 'snare', t);
    if (i % 2 === 0 || hot) drum('hat', t);
    // 베이스 (쿵-짝)
    const bn = { 0: 0, 3: 0, 6: 7, 8: 0, 10: 12, 14: 7 }[i];
    if (bn != null) tone(mtof(root - 12 + bn), .16, 'triangle', .3, 0, 0, o);
    // 화음 (짧게 짝)
    if (i === 4 || i === 12 || (hot && (i === 6 || i === 14))) ch.forEach(n => tone(mtof(root + 12 + n), .1, 'square', .025, 0, 0, Object.assign({ lp: 2200 }, o)));
    // 멜로디
    const k = MEL[bar][i];
    if (k >= 0) {
      const tones = [ch[0], ch[1], ch[2], 12, 12 + ch[1]];
      tone(mtof(root + 24 + tones[k] + (hot ? 12 : 0) - (root < 45 ? 0 : 12)), hot ? .12 : .18, 'square', .05, 0, 0, Object.assign({ lp: 3200 }, o));
    }
    // 막판: 반짝이는 16분음표 아르페지오
    if (hot) tone(mtof(root + 36 + ch[i % 3]), .06, 'sine', .03, 0, 0, o);
  }
  function schedule() {
    if (!M.on || M.paused || !ac) return;
    if (!allowed('bgm')) { M.next = ac.currentTime + .1; return; }
    const bpm = (M.lvl >= 2 ? 150 : 128) * M.slow, sp = 60 / bpm / 4;
    if (M.next < ac.currentTime - .2) M.next = ac.currentTime + .02;   // 탭이 잠들었다 깨어나면 밀린 박자는 건너뛰기
    while (M.next < ac.currentTime + .15) { musStep(M.next, M.step); M.step++; M.next += sp; }
  }
  const music = {
    start(lvl = 1) {
      const a = ctx(); if (!a) return;
      M.on = true; M.lvl = lvl; M.step = 0; M.slow = 1; M.paused = false; M.next = a.currentTime + .06;
      musFilter.frequency.cancelScheduledValues(a.currentTime); musFilter.frequency.value = 16000;
      musBus.gain.cancelScheduledValues(a.currentTime); musBus.gain.value = .55;
      clearInterval(M.timer); M.timer = setInterval(schedule, 30); schedule();
    },
    stop(fade = .4) {
      M.on = false; clearInterval(M.timer); M.timer = null;
      if (ac) {
        const t = ac.currentTime; musBus.gain.cancelScheduledValues(t); musBus.gain.setTargetAtTime(0, t, fade / 3);
        setTimeout(() => { if (!M.on && musBus) { musBus.gain.cancelScheduledValues(ac.currentTime); musBus.gain.value = .55; } }, fade * 1000 + 400);
      }
    },
    level(l) { if (M.lvl !== l) { M.lvl = l; M.step -= M.step % 16; } },
    pause(p) { M.paused = p; if (!p && ac) M.next = ac.currentTime + .05; },
    // 슬로 비디오: 느리고 먹먹하게
    slow(sl) {
      if (!ac) return; const t = ac.currentTime;
      M.slow = sl ? .55 : 1;
      musFilter.frequency.cancelScheduledValues(t); musFilter.frequency.setTargetAtTime(sl ? 650 : 16000, t, sl ? .12 : .25);
    },
    duck(d) { if (!ac) return; const t = ac.currentTime; musBus.gain.cancelScheduledValues(t); musBus.gain.setTargetAtTime(d ? .15 : .55, t, .1); },
    get on() { return M.on; },
  };

  /* ───────── 관중 웅성웅성 (계속 깔리는 소리) ───────── */
  function crowd(h) {
    const a = ac; if (!a) return;
    if (!crowdSrc) {
      crowdSrc = a.createBufferSource(); crowdSrc.buffer = nbuf(a); crowdSrc.loop = true;
      const f1 = a.createBiquadFilter(); f1.type = 'bandpass'; f1.frequency.value = 1100; f1.Q.value = .4;
      const f2 = a.createBiquadFilter(); f2.type = 'peaking'; f2.frequency.value = 600; f2.gain.value = 6;
      // 사람 목소리처럼 출렁이게
      const lfo = a.createOscillator(), lg = a.createGain(); lfo.frequency.value = .7; lg.gain.value = 300;
      lfo.connect(lg).connect(f1.frequency); lfo.start();
      crowdSrc.connect(f1).connect(f2).connect(crowdG); crowdSrc.start();
    }
    const want = allowed('crowd') && h > 0 ? Math.min(.11, .015 + h * .04) : 0;
    crowdG.gain.setTargetAtTime(want, a.currentTime, .4);
  }

  /* ───────── 사건 효과음 (사건 이름 → 없으면 효과 종류) ───────── */
  const E = {
    jump: () => tone(300, .32, 'sine', .22, 0, 700, { vib: 18, vibAmt: 40 }),
    mush: () => tone(300, .32, 'sine', .22, 0, 700, { vib: 18, vibAmt: 40 }),
    spring: () => [0, .16, .32].forEach((w, i) => tone(280 + i * 90, .18, 'sine', .2, w, 500, { vib: 22, vibAmt: 30 })),
    balloon: () => { tone(500, .5, 'sine', .14, 0, 500, { vib: 7, vibAmt: 25 }); tone(1000, .4, 'triangle', .05, .1, 400); },
    tiny: () => tone(1100, .45, 'square', .06, 0, 900, { vib: 14, vibAmt: 50, lp: 2600 }),
    giant: () => { tone(90, .6, 'sawtooth', .12, 0, 120, { lp: 600 }); tone(180, .6, 'square', .05, .05, 160, { lp: 900 }); },
    spin: () => tone(600, .7, 'triangle', .14, 0, -200, { vib: 12, vibAmt: 220 }),
    swap: () => { tone(500, .25, 'sine', .14, 0, 900); tone(1400, .25, 'sine', .14, 0, -900); noise(.25, .05, 3000, 0, { sweep: -2000 }); },
    warp: () => { tone(600, .12, 'sine', .14, 0, 900); tone(1500, .18, 'sine', .1, .1, -600); arp([84, 88, 91], .04, 'sine', .06, .1, .12); },
    fast: () => { tone(380, .28, 'sawtooth', .06, 0, 900, { lp: 3000 }); noise(.35, .08, 900, 0, { sweep: 2500 }); },
    slow: () => tone(500, .45, 'sawtooth', .07, 0, -320, { lp: 1200 }),
    stop: () => { tone(260, .18, 'triangle', .26, 0, -160); noise(.08, .14, 400); arp([88, 91, 88, 91], .07, 'sine', .04, .08, .15); },
    sleep: () => { tone(220, .7, 'sawtooth', .05, 0, -40, { lp: 500, atk: .3 }); tone(160, .6, 'sawtooth', .04, .75, 30, { lp: 450, atk: .3 }); },
    back: () => tone(900, .5, 'square', .05, 0, -700, { vib: 9, vibAmt: 60, lp: 2000 }),
    bee: () => tone(210, .7, 'sawtooth', .07, 0, 30, { vib: 30, vibAmt: 25, lp: 1600 }),
    puppy: () => { [0, .2].forEach(w => { tone(700, .09, 'square', .1, w, -300, { lp: 2500 }); noise(.06, .06, 1500, w); }); },
    rain: () => { for (let i = 0; i < 14; i++) noise(.03, .05 + Math.random() * .04, 3000 + Math.random() * 3000, i * .05 + Math.random() * .03); },
    icecream: () => [0, .17, .34].forEach(w => { noise(.06, .14, 900, w); tone(330, .05, 'square', .06, w, -100, { lp: 1200 }); }),
    butterfly: () => arp([96, 100, 103, 108, 103], .06, 'sine', .05, .14),
    star: () => { arp([72, 76, 79, 84, 88, 91, 96], .05, 'square', .05, .12); tone(1568, .6, 'triangle', .05, .35, 0, { vib: 6 }); },
    cheer: () => { arp([67, 72, 76], .08, 'triangle', .12, .14); E.fast(); },
    miracle: () => {   // 로켓 점화 → 슈웅 → 반짝
      noise(.5, .2, 300, 0, { sweep: 3000, atk: .05 }); tone(120, .9, 'sawtooth', .1, 0, 900, { lp: 2500 });
      arp([72, 76, 79, 84, 88, 91, 96, 100], .05, 'square', .06, .12, .4);
    },
    turtle: () => [0, .3, .6].forEach(w => tone(140, .2, 'triangle', .14, w, -20)),
  };
  // 선물 상자: 두구두구 → 짠
  const giftIntro = () => { for (let i = 0; i < 6; i++) noise(.05, .1, 1700, i * .06); arp([72, 76, 79, 84], .05, 'square', .07, .12, .36); };

  const api = {
    unlock: ctx,
    music, crowd: n => { if (ac) crowd(n); },
    click: as('event', () => tone(880, .06, 'sine', .12)),
    // 3, 2, 1 마다 음이 올라가요
    count: as('count', n => { tone(n === 3 ? 523 : n === 2 ? 587 : 659, .18, 'square', .13, 0, 0, { lp: 3000 }); tone(150, .2, 'sine', .4, 0, -110); }),
    go: as('count', () => {
      [72, 76, 79].forEach(m => tone(mtof(m), .5, 'square', .07, 0, 0, { lp: 3500 })); tone(1320, .45, 'triangle', .14, .02);
      tone(2400, .35, 'sine', .08, 0, 600, { vib: 30, vibAmt: 200 });     // 호루라기
    }),
    event: as('event', (ev) => {
      if (!gate('ev', 160)) return;
      const delay = ev.id === 'gift' || /선물/.test(ev.name || '');
      if (delay) giftIntro();
      const f = E[ev.id] || E[ev.effect] || E.fast;
      if (delay) setTimeout(() => as('event', f)(), 450); else f();
    }),
    boost: as('event', () => { if (gate('boost', 220)) E.fast(); }),
    bonk: as('event', () => { if (gate('bonk', 220)) E.stop(); }),
    nap: as('event', () => { if (gate('nap', 300)) E.sleep(); }),
    warp: as('event', () => { if (gate('warp', 300)) E.warp(); }),
    ding: as('event', () => { if (gate('ding', 700)) arp([84, 91], .07, 'sine', .07, .2); }),
    shutter: as('event', () => { noise(.06, .3, 3500); tone(1800, .04, 'square', .06, .05); noise(.05, .25, 3000, .1); }),
    // 들어온 순서에 따라 점점 높아지는 종소리
    finish: as('event', (place = 1) => {
      if (!gate('fin', 90)) return;
      const b = 72 + Math.min(12, (place - 1) * 2);
      tone(mtof(b), .14, 'triangle', .18); tone(mtof(b + 7), .26, 'triangle', .16, .08); tone(mtof(b + 12), .3, 'sine', .08, .16);
      if (place === 1) arp([84, 88, 91, 96], .05, 'square', .05, .1, .25);
    }),
    // 두구두구두구… 짠!
    drumroll: as('event', (d = 2.2) => {
      const n = Math.floor(d / .045);
      for (let i = 0; i < n; i++) noise(.05, .05 + .12 * i / n, 1700, i * .045, { q: .6 });
      noise(1, .2, 5000, d, { type: 'highpass' }); tone(110, .3, 'sine', .4, d, -60);
    }),
    // 슬로 비디오 들어갈 때: 테이프 늘어지는 소리 + 두근두근
    slowIn: as('event', () => {
      tone(700, .6, 'sawtooth', .06, 0, -560, { lp: 1400 });
      noise(.6, .1, 2000, 0, { sweep: -1700 });
      for (let i = 0; i < 4; i++) { tone(70, .14, 'sine', .45, .55 + i * .75, -20); tone(62, .16, 'sine', .35, .72 + i * .75, -20); }
    }),
    slowOut: as('event', () => noise(.35, .09, 500, 0, { sweep: 3000 })),
    // 골라인 판독기: 선이 훑고 지나가는 소리 → 삑삑 고정 → 결과 딩동
    scan: as('event', () => { tone(1800, 1.15, 'sine', .06, 0, -1300); noise(1.15, .05, 4000, 0, { sweep: -3000 }); }),
    lock: as('event', () => { tone(1320, .08, 'square', .07, 0, 0, { lp: 4000 }); tone(1320, .12, 'square', .07, .12, 0, { lp: 4000 }); }),
    verdict: as('event', () => { arp([76, 84, 88], .09, 'triangle', .16, .3); noise(.9, .08, 1500, .2, { atk: .15 }); }),
    // 꼴찌의 기적: 우우웅 힘 모으기 → 콰앙 출발 → 슉슉 추월
    charge: as('event', () => {
      tone(110, 1.6, 'sawtooth', .07, 0, 660, { lp: 1800, vib: 14, vibAmt: 20, atk: .3 });
      tone(220, 1.6, 'square', .04, 0, 1100, { lp: 2400, vib: 9, vibAmt: 30, atk: .4 });
      noise(1.6, .06, 600, 0, { sweep: 4000, atk: 1.2 });
    }),
    launch: as('event', () => {
      tone(160, .9, 'sine', .7, 0, -130); noise(.8, .35, 500, 0, { sweep: -300, q: .4 });
      noise(1.1, .14, 900, .05, { sweep: 5000 }); tone(300, .8, 'sawtooth', .07, .05, 1400, { lp: 3500 });
      arp([72, 79, 84, 91, 96], .06, 'square', .06, .14, .35);
    }),
    pass: as('event', n => { if (gate('pass', 120)) { noise(.16, .1, 1500 + n * 120, 0, { sweep: 2000 }); tone(mtof(76 + Math.min(n, 12)), .1, 'square', .06, .04, 0, { lp: 4000 }); } }),
    horn: as('crowd', () => { [0, .02].forEach(w => tone(233, .9, 'sawtooth', .06, w, 0, { lp: 1800, vib: 5, vibAmt: 3 })); tone(349, .9, 'sawtooth', .05, .02, 0, { lp: 1800 }); }),
    cheer: as('crowd', () => { noise(1.4, .1, 1300, 0, { atk: .15 }); noise(1.2, .06, 2400, .1, { atk: .2 }); for (let i = 0; i < 5; i++) tone(1800 + Math.random() * 900, .25, 'sine', .03, .1 + i * .18, 400); }),
    whoosh: as('crowd', () => noise(.45, .12, 700, 0, { sweep: 1600 })),
    fanfare: as('fanfare', () => {
      const s = .13;
      arp([67, 72, 76, 79], s, 'square', .07, .2);
      arp([84, 84, 84], s * .5, 'square', .07, .1, s * 4);
      tone(mtof(84), .9, 'square', .07, s * 5.5, 0, { lp: 4000 }); tone(mtof(88), .9, 'triangle', .1, s * 5.5); tone(mtof(91), .9, 'triangle', .08, s * 5.5);
      [0, s * 2, s * 4, s * 5.5].forEach(w => { tone(150, .22, 'sine', .4, w, -110); });
      noise(1.6, .1, 1800, .3, { atk: .2 });
      noise(1.2, .12, 6000, s * 5.5, { type: 'highpass' });
    }),
  };
  // 설정 창의 들어보기 버튼
  api.test = k => ({
    count: () => { api.count(3); setTimeout(() => api.count(2), 450); setTimeout(() => api.count(1), 900); setTimeout(api.go, 1350); },
    event: () => { ['mush', 'stop', 'spin', 'tiny', 'bee', 'star'].forEach((e, i) => setTimeout(() => { lastT.ev = 0; api.event({ id: e, effect: e }); }, i * 650)); },
    crowd: () => { api.cheer(); api.horn(); },
    fanfare: api.fanfare,
    bgm: () => { if (M.on) { music.stop(); return; } music.start(1); setTimeout(() => music.level(2), 4000); setTimeout(() => music.stop(), 7500); },
  }[k] || (() => { }))();
  return api;
})();

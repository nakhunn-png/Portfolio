/* 냠냠 말랑 랜덤 레이스 — 경기 진행과 화면 그리기 */
const Race = (() => {
  const L = 100;         // 트랙 길이(m) — 100m 달리기
  const K = L / 60;      // 예전 60m 기준 거리 값을 늘리는 배수
  const VIEW = 40;       // 한 화면에 보이는 거리(m)
  const TAU = Math.PI * 2;
  const $ = s => document.querySelector(s);
  const rand = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const sr = i => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

  let cv, c, W = 0, H = 0, DPR = 1, ppm = 1, sc = 1, geo = {};
  let S = null, raf = 0, last = 0, onDone = null;

  /* ───────── 준비 ───────── */
  function init() {
    cv = $('#raceCanvas'); c = cv.getContext('2d');
    addEventListener('resize', resize);
  }
  function resize() {
    DPR = Math.min(2, window.devicePixelRatio || 1);
    W = cv.clientWidth; H = cv.clientHeight;
    cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
    ppm = W / VIEW; sc = Math.min(H / 816, W / 1400) || 1;
    geo = { standT: H * .27, standB: H * .345, trackT: H * .358, trackB: H * .952 };
    if (S) layout();
  }
  function layout() {
    geo.laneH = (geo.trackB - geo.trackT) / S.n;
    geo.r = clamp(geo.laneH * .66, 9, 44 * sc);
    geo.fs = clamp(geo.laneH * .46, 10, 19 * sc);
    c.font = `${geo.fs}px Jua`;
    S.racers.forEach(r => { r.tagW = c.measureText(r.name).width + geo.fs * 2.4; });
  }

  function start(o, done) {
    onDone = done;
    cancelAnimationFrame(raf);
    // 레인은 명단 번호 순서대로 (1번이 맨 위)
    const ps = o.players.slice().sort((a, b) => (a.num || 0) - (b.num || 0));
    const n = ps.length;
    const chaos = clamp((o.chaos ?? 50) / 100, 0, 1);
    S = {
      o, n, t: 0, real: 0, phase: 'count', cd: 3.7, cdShown: 0, speed: 1, paused: false,
      slow: 1, slowTarget: 1, photo: false, gK: 1, baseV: L / o.dur,
      need: o.mode === 'pick' ? o.m : o.mode === 'last' ? n - o.m : n,
      // 순위 요동: 클수록 흔들림이 크고 뒤처진 선수 따라잡기는 약하게
      wob1: .05 + chaos * .24, wob2: .02 + chaos * .08, rubber: .55 + (1 - chaos) * 2.2, condAmp: .4 + chaos * 1.2,
      evList: (o.eventsOn ? o.evList || [] : []).filter(e => e.on && e.weight > 0),
      nextEv: 1.5, cutinT: -9, freeze: 0, pendingEnd: false, zoom: null, chatT: 3, bubbles: [],
      racers: ps.map((p, i) => ({
        ...p, look: p.look || Blob.look(p.name), lane: i, x: 0, v: 0,
        cond: rand(.96, 1.04), p1: rand(0, TAU), p2: rand(0, TAU), f1: rand(.15, .4), f2: rand(.7, 1.3),
        ev: null, evT: 0, evMax: 0, scale: 1, fin: false, place: 0, step: rand(0, TAU), win: false, tagW: 60,
      })),
      finished: [], camX: -VIEW * .24, parts: [], conf: [], floats: [],
      leader: null, sayT: -9, flags: {}, sv: null, svK: 0, svDone: new Set(), mir: null, shake: 0, rings: [], hist: [], histT: 0, cf: null, endT: 0, hype: .3, boardT: 0, chaseT: 6, sent: false,
    };
    S.nextEv = 1.2 + nextGap();
    // 비밀 설정: 들어올 순서가 정해져 있으면 선수마다 목표 등수(tp)를 붙여 둬요
    if (Array.isArray(o.targetOrder)) {
      S.rigged = true;
      S.racers.forEach(r => { const i = o.targetOrder.indexOf(r.name); r.tp = i < 0 ? n - 1 : i; });
    }
    // 꼴찌의 기적: 한 판에 정해진 확률로, 막판에 꼴찌가 순식간에 1·2등까지 치고 나가요
    S.miracle = !S.rigged && n >= 3 && Math.random() * 100 < (o.miracle ?? 10);
    resize();
    if (document.fonts) document.fonts.ready.then(() => S && layout());
    buildHud();
    setPhoto(false); $('#pauseBadge').classList.remove('on'); $('#cutin').innerHTML = ''; $('#announce').innerHTML = ''; $('#slowVid').classList.remove('on');
    $('#ticker').style.display = o.commentary ? '' : 'none';
    $('#tickerText').textContent = '선수들이 출발선에 섰어요!';
    $('#rcFast').textContent = '⏩';
    big('준비~', 'ready');
    last = performance.now();
    raf = requestAnimationFrame(loop);
  }
  // 다음 사건까지 걸리는 시간 (경기 전체 기준, 평균 eventEvery초)
  function nextGap() { return -Math.log(1 - Math.random()) * Math.max(.3, S ? S.o.eventEvery || 1.5 : 1.5); }
  const L_ = key => (S.o.lines && S.o.lines[key]) || DATA.lines[key] || [];

  function stop() {
    cancelAnimationFrame(raf); S = null; Sfx.music.stop(.2); Sfx.crowd(0);
    ['#bigText', '#flash'].forEach(s => $(s).className = s === '#bigText' ? 'big-text' : 'flash');
    setPhoto(false); $('#cutin').innerHTML = ''; $('#announce').innerHTML = ''; $('#slowVid').classList.remove('on'); $('#pauseBadge').classList.remove('on');
  }

  /* ───────── 진행 ───────── */
  function loop(now) {
    raf = requestAnimationFrame(loop);
    if (!S) return;
    const real = clamp((now - last) / 1000, 0, .05); last = now;
    if (!S.paused) update(real);
    draw();
  }

  function ranking() {
    return S.racers.slice().sort((a, b) =>
      a.fin && b.fin ? a.place - b.place : a.fin ? -1 : b.fin ? 1 : b.x - a.x);
  }

  function update(real) {
    S.real += real;
    const dt = real * S.speed;
    S.slow += (S.slowTarget - S.slow) * Math.min(1, real * 5);
    let ts = dt * S.slow;

    // 사진 판독: 잠깐 화면 멈춤
    if (S.freeze > 0) {
      S.freeze -= real; ts = 0;
      if (S.freeze <= 0) { setPhoto(false); Sfx.music.duck(false); if (S.pz) S.pz.on = false; if (S.pendingEnd) { S.pendingEnd = false; end(); } }
    }
    if (S.zoom) { S.zoom.t += real; if (S.zoom.t > S.zoom.max) S.zoom = null; }
    if (S.mir) {
      S.mir.t += real;
      if (S.mir.phase === 'charge' && S.mir.t > 1.6 && !S.paused) launchMiracle();
    }
    S.shake = Math.max(0, (S.shake || 0) - real * 1.4);
    for (const g of S.rings) g.t += real;
    S.rings = S.rings.filter(g => g.t < .7);
    if (S.sv) {
      S.sv.t += real;
      if (S.sv.r.fin && S.sv.after < 0) S.sv.after = .5;
      if (S.sv.after >= 0) S.sv.after -= real;
      if ((S.sv.after < 0 && S.sv.r.fin) || S.sv.t > 4 || S.freeze > 0) svEnd();
    }
    S.svK = clamp(S.svK + (S.sv ? real : -real) / .3, 0, 1);
    if (S.pz) {
      const p = S.pz; p.t += real;
      p.k = clamp(p.k + (p.on ? real : -real) / .35, 0, 1);
      // 판독기 소리: 선 훑기 → 고정 → 결과
      const hk = p.mode === 'hawk';
      if (p.snd === 0 && p.t > (hk ? .4 : .9)) { p.snd = 1; Sfx.scan(); }
      if (p.snd === 1 && p.t > (hk ? 3.85 : 2.1)) { p.snd = 2; Sfx.lock(); }
      if (p.snd === 2 && p.t > (hk ? 4.6 : 3.2)) { p.snd = 3; Sfx.verdict(); $('#photoFrame').classList.add('done'); }
      if (!p.on && p.k <= 0) S.pz = null;
    }

    if (S.phase === 'count') {
      S.cd -= dt;
      const k = Math.ceil(S.cd);
      if (k <= 3 && k >= 1 && k !== S.cdShown) { S.cdShown = k; big(String(k), 'num'); Sfx.count(k); }
      if (S.cd <= 0) {
        S.phase = 'run'; big('GO!', 'go'); Sfx.go(); Sfx.cheer(); Sfx.music.start(1); S.hype = 1.4;
        say(pickOne(L_('start')), 3);
      }
    } else if (ts > 0) {
      physics(ts);
    }

    S.hype = Math.max(.25, S.hype - real * .3);
    S.crowdT = (S.crowdT || 0) - real;
    if (S.crowdT <= 0) { S.crowdT = .25; Sfx.crowd(S.sent || S.paused ? 0 : S.phase === 'count' ? .3 : S.hype); }
    stepParts(ts, real);
    camera(real);

    S.boardT -= real;
    if (S.boardT <= 0) { S.boardT = .25; updateBoard(); }
    updateDots();

    if (S.phase === 'end') {
      S.endT += real;
      if (S.endT > 2.8 && !S.sent) { S.sent = true; onDone && onDone(S.result); }
    }
  }

  function physics(ts) {
    S.t += ts; S.tickN = (S.tickN || 0) + 1; S.lastTs = ts;
    const rs = S.racers, o = S.o;
    const rk = ranking();
    const leadX = Math.min(L, rk[0].x);
    const unf = rk.filter(r => !r.fin);
    // 당락 경계: kk번째(남은 선수 중)까지 들어오면 결정
    const kk = o.mode === 'order' ? (S.finished.length ? 0 : 1) : S.need - S.finished.length;

    // 전체 빠르기 조절: 경기 시간에 맞춰 경계선 선수가 들어오도록 (모두에게 똑같이 적용)
    if (S.phase === 'run') {
      const bx = Math.min(L, rk[Math.min(S.need, S.n) - 1].x);
      const expect = Math.min(L, S.t / o.dur * L);
      const want = clamp(1 + (expect - bx) / L * 2.4, .7, 1.6);
      S.gK += (want - S.gK) * Math.min(1, ts * .8);
    }

    // 사진 판독을 켜면 막판 경계 두 선수를 바짝 붙여 줘요
    let nudge = null;
    // 비밀 설정: 선두가 60%를 지나면 남은 선수마다 도착 시각을 정해 그 순서대로 들어오게 해요
    const rankOf = new Map(); rk.forEach((r, i) => rankOf.set(r, i));
    if (S.rigged && S.phase === 'run' && !S.lock && leadX > L * .6) lockSchedule();
    const rigStr = S.rigged ? clamp((leadX / L - .1) / .5, 0, 1) : 0;
    if (!S.rigged && S.phase === 'run' && o.photo && kk >= 1 && unf.length > kk) {
      const a = unf[kk - 1], b = unf[kk];
      if (L - a.x < 7 * K && a.x - b.x < 3.5 * K && a.x - b.x > .25 * K) nudge = b;
      // 초접전 연출: 경계 선수가 결승선 6m 앞에 오면, 뒤 선수와 1.1m 안쪽일 때 50% 확률로
      // 뒤 선수의 빠르기를 조금씩 맞춰 결승선 1~5cm 앞에서 아깝게 들어오게 해요 (순간이동 없이)
      if (!S.cf && L - a.x < 6 && !a.miracle && !b.miracle && !a.ev && !b.ev) {
        const gap = a.x - b.x;
        S.cf = { a, b, m: .01 + Math.random() * .04, on: L - a.x > 3 && gap > 0 && gap < 1.1 && Math.random() < (S.o.closeP ?? .5) };
      }
    }
    // 초접전 진행 중: 둘 중 하나가 사건을 맞거나 순서가 바뀌면 그만둬요
    const cf = S.cf && S.cf.on && !S.cf.a.fin && S.phase === 'run' ? S.cf : null;
    if (cf && (cf.a.ev || cf.b.ev || cf.b.x >= cf.a.x || cf.b.fin)) cf.on = false;

    // 70m를 넘으면 막판 접전: 빨라지는 효과는 줄이고, 선두 가까이 무리를 바짝 모아요
    const late = S.rigged ? 0 : clamp((leadX / L - .7) / .3, 0, 1);
    const second = unf[1];
    if (late > 0 && !S.flags.late) { S.flags.late = true; S.hype = Math.max(S.hype, 1.4); }

    for (const r of rs) {
      r.cond = clamp(r.cond + ((1 - r.cond) * .3 + (Math.random() - .5) * S.condAmp) * ts, .84, 1.16);
      const wob = 1 + (S.wob1 * Math.sin(TAU * r.f1 * S.t + r.p1) + S.wob2 * Math.sin(TAU * r.f2 * S.t + r.p2)) * (1 + .7 * late);
      const rub = 1 + Math.min(.45, Math.max(0, leadX - r.x) / L * S.rubber);

      if (r.ev) { r.evT -= ts; if (r.evT <= 0) r.ev = null; }
      const wantScale = !r.ev ? 1 : r.ev.effect === 'giant' ? 1 + .14 * r.ev.power : r.ev.effect === 'tiny' ? Math.max(.5, 1 - .14 * r.ev.power) : 1;
      r.scale += (wantScale - r.scale) * Math.min(1, ts * 5);

      let target, k = 3;
      if (r.fin) { target = r.x < L + 4 ? S.baseV * .5 : 0; k = 1.5; }
      else if (S.phase === 'end') { target = 0; k = 2.2; }
      else {
        let mul = 1;
        const e = r.ev, p = e ? e.power || 1 : 0;
        if (e) {
          switch (e.effect) {
            case 'fast': mul = 1 + .38 * p; k = 6; break;
            case 'giant': mul = 1 + .22 * p; k = 4; break;
            case 'slow': mul = Math.max(.15, 1 - .16 * p); k = 6; break;
            case 'stop': mul = r.evT > Math.min(.4, r.evMax * .4) ? 0 : .5; k = 12; break;
            case 'sleep': mul = 0; k = 6; break;
            case 'back': mul = -.28 * p; k = 6; break;
            case 'warp': case 'swap': mul = 1; break;
            case 'jump': mul = 1 + .3 * p; k = 5; break;
            case 'tiny': mul = Math.max(.25, 1 - .17 * p); k = 6; break;
            case 'spin': mul = 0; k = 8; break;
          }
        }
        if (r === nudge) mul *= 1.12;
        if (late > 0 && !r.fin) {
          // 빨라지는 효과는 막판에 반 넘게 줄이기 (1등이 혼자 날아가 보이지 않게)
          if (mul > 1) mul = 1 + (mul - 1) * (1 - .65 * late);
          // 선두와 가까운 무리는 바짝 따라붙고, 혼자 앞선 1등은 살짝 숨이 차요
          const gap = leadX - r.x;
          if (gap > 0 && gap < 14 * K) mul *= 1 + .26 * late * clamp(gap / (5 * K), 0, 1);
          if (r === unf[0] && second && r.x - second.x > .8 * K) mul *= 1 - .14 * late;
        }
        target = S.baseV * S.gK * r.cond * wob * rub * mul;
        // 초접전 중 앞 선수는 일정한 빠르기로 (도착 시각을 예측할 수 있게)
        if (cf && cf.on && r === cf.a) { if (cf.av == null) cf.av = r.v; target = cf.av; k = 3; }
        if (cf && cf.on && r === cf.b) {
          // 앞 선수가 결승선에 닿는 순간 딱 '결승선 - m' 자리에 오도록 빠르기를 계산
          const tl = (L - cf.a.x) / Math.max(.5, cf.a.v);
          if (tl > .01) { target = clamp((L - cf.m - r.x) / tl, cf.a.v * .7, cf.a.v * 1.4); k = 30; }
        }
        if (r.miracle && S.mir && S.mir.phase === 'charge') { target = 0; k = 7; }
        else if (r.miracle) {
          // 목표 순위(1등 또는 2등)에 오를 때까지는 로켓처럼, 오른 뒤에는 그 자리를 지켜요
          const others = unf.filter(x => x !== r), want = Math.max(1, r.mPlace - S.finished.length);
          const ahead = others.filter(x => x.x > r.x).length;
          const front = others[0], v0 = S.baseV * S.gK;
          if (ahead >= want) { target = v0 * 2.7; k = 4; }
          else if (want === 1 || !front) { target = Math.max(v0 * 1.15, (front ? front.v : 0) * 1.12); k = 6; }
          else { target = Math.max(v0 * .9, front.v + (front.x - .5 * K - r.x) * 2.5); k = 6; }
        } else if (r.sched != null && S.rigged) {
          // 정해진 시각에 결승선에 닿는 빠르기 (가까워질수록 흔들림 없이)
          const rem = r.sched - S.t;
          const w = rem > 1.5 ? 1 + .07 * Math.sin(TAU * r.f2 * S.t + r.p2) : 1;
          target = (L + .05 - r.x) / Math.max(.2, rem) * w; k = 8;
        } else if (S.rigged) {
          // 그 전에는 목표 등수 쪽으로 살살 끌어당기기
          target *= 1 + clamp((rankOf.get(r) - r.tp) / S.n * 1.3, -.3, .3) * rigStr;
        }
      }
      r.v += (target - r.v) * Math.min(1, ts * k);
      // (판독 사진을 위해 이번 화면 움직임을 미리 맞춘 선수는 한 번 더 움직이지 않아요)
      if (r.upd !== S.tickN) r.x = Math.max(0, r.x + r.v * ts);
      r.upd = S.tickN;
      r.step += Math.abs(r.v) * ts * 1.35;

      if (!r.fin && r.x >= L && S.phase === 'run') finish(r);
      if (r.v > .4 && Math.random() < r.v * ts * .5) dust(r);
    }

    // 3D 판독용 궤적: 최근 3초 동안 선수 위치와 통통 튀는 높이
    S.histT -= ts;
    if (S.histT <= 0) { S.histT = .04; S.hist.push(S.racers.map(r => [r.x, Math.abs(Math.sin(r.step * 2.2))])); if (S.hist.length > 80) S.hist.shift(); }

    if (S.phase !== 'run' || S.freeze > 0) return;

    // 돌발 사건 (경기 전체에서 평균 eventEvery초마다 하나)
    if (S.evList.length && S.t >= S.nextEv) {
      S.nextEv = S.t + nextGap();
      if (S.slowTarget === 1) trigger();
    }

    // 선두 바뀜, 구간 중계
    const lead = rk[0];
    if (lead !== S.leader && S.t > 2.5 && !lead.fin) { S.leader = lead; say(fmt(pickOne(L_('lead')), lead.name), 1); Sfx.ding(); }
    if (!S.flags.half && lead.x > L * .5) { S.flags.half = true; say(fmt(pickOne(L_('half')), lead.name), 2); }
    if (!S.flags.final && lead.x > L * .78) {
      S.flags.final = true; say(pickOne(L_('final')), 2); S.hype = 1.6; Sfx.cheer(); Sfx.horn(); Sfx.music.level(2);
      if (o.cutin) announce('마지막 스퍼트!', '🔥');
    }
    S.chaseT -= ts;
    if (S.chaseT <= 0) {
      S.chaseT = rand(4, 7);
      const pool = rk.slice(1, Math.min(rk.length, S.need + 3)).filter(r => !r.fin && r.v > S.baseV * S.gK * 1.15);
      if (pool.length) say(fmt(pickOne(L_('chase')), pickOne(pool).name), 1);
    }

    // 막판 대역전: 경계 바로 밖 선수는 스퍼트, 경계 안 마지막 선수는 결승 직전 사건
    if (S.miracle && !S.flags.miracle && lead.x > L * .72 && !S.finished.length && unf.length >= 3) {
      S.flags.miracle = true; startMiracle(unf);
    }
    if (S.mir && S.mir.phase === 'go' && !S.mir.r.fin) {
      const m = S.mir, r = m.r;
      if (Math.random() < ts * 20) sparks(r, 1, null);
      // 제칠 때마다 "N명 추월!"
      const ahead = S.racers.filter(x => x !== r && !x.fin && x.x > r.x).length + S.finished.length;
      if (ahead < m.ahead) {
        m.passed += m.ahead - ahead; m.ahead = ahead;
        if (S.real - m.passT > .3) { m.passT = S.real; float(r, `${m.passed}명 추월!`, '#ff3d7f', true); Sfx.pass(m.passed); }
        if (m.passed >= 5 && !m.said5) { m.said5 = true; say(fmt(`벌써 ${m.passed}명째! {name}{을/를} 아무도 못 막아요!`, r.name), 2); }
      }
      // 목표 순위에 올라서면 대역전!
      if (!m.reached && ahead < r.mPlace) {
        m.reached = true; S.shake = .5; S.hype = 2.6;
        if (S.o.cutin) announce('대역전!!', '🔥');
        say(fmt(pickOne(L_('miracleTop')), r.name), 3); Sfx.cheer(); Sfx.horn();
        sparks(r, 30, null);
      }
    }

    // 꼴찌의 기적이 예정된 판에는 다른 막판 대역전 연출은 쉬어요 (주인공이 하나만 되도록)
    if (o.comeback && kk >= 1 && !S.rigged && !S.miracle) {
      if (!S.flags.spurt && lead.x > L * .68 && unf.length > kk) {
        S.flags.spurt = true;
        const who = unf[Math.min(unf.length - 1, kk + Math.floor(Math.random() * 2))];
        apply(who, { icon: '🔥', name: '대역전 스퍼트', effect: 'fast', power: 1.4, dur: 3.4, cutin: true, lines: L_('comeback') }, true);
      }
      const fake = unf[kk - 1];
      if (!S.flags.trip && fake && L - fake.x < 3.2 * K && unf.length > kk && !fake.ev && !(S.cf && S.cf.on)) {
        S.flags.trip = true;
        apply(fake, { icon: '💥', name: '결승 직전 꽈당', effect: 'stop', power: 1, dur: 1.05, cutin: false, lines: L_('trip') }, true);
      }
    }

    // 느린 화면: 당락 경계에서 아슬아슬하면
    if (o.slowmo) {
      let close = false;
      if (kk >= 1 && unf.length > kk) {
        const a = unf[kk - 1], b = unf[kk];
        close = L - a.x < 3.4 * K && a.x - b.x < 1.2 * K && L - b.x < 4.6 * K;
      }
      if (close && !S.photo) { S.photo = true; S.slowTarget = .28; $('#vignette').classList.add('on'); if (!o.photo) say(pickOne(L_('photo')), 3); Sfx.whoosh(); }
      if (!close && S.photo) { S.photo = false; S.slowTarget = S.sv ? SV_RATE : 1; $('#vignette').classList.remove('on'); }

      // 슬로 비디오: 1등 골인 직전, 당락이 갈리는 골인 직전
      if (!S.sv && (S.svN || 0) < 3) {
        const cand = [];
        if (!S.finished.length && unf[0]) cand.push(unf[0]);
        if (kk >= 1 && unf[kk - 1]) cand.push(unf[kk - 1]);
        const who = cand.find(r => L - r.x < 1.9 * K && L - r.x > .4 * K && !S.svDone.has(S.finished.length));
        if (who) svStart(who);
      }
    }

    // 선수 혼잣말
    if (o.chatter) {
      S.chatT -= ts;
      if (S.chatT <= 0) {
        S.chatT = rand(1.8, 3.4);
        const vis = rs.filter(r => !r.fin && sx(r.x) > W * .08 && sx(r.x) < W * .8 && !S.bubbles.some(b => b.r === r));
        if (vis.length) S.bubbles.push({ r: pickOne(vis), text: pickOne(L_('chatter')), life: 1.8, max: 1.8 });
      }
    }
  }

  // 꼴찌의 기적: 맨 뒤 선수가 1등(반반 확률로 2등) 바로 앞 시각에 결승선에 닿도록 달려요
  function startMiracle(unf) {
    const r = unf[unf.length - 1];
    r.miracle = true; r.mPlace = Math.random() < .5 ? 1 : 2; S.miracleR = r;
    // ① 힘 모으기: 화면이 느려지고 어두워지며 꼴찌에게만 조명이 비쳐요
    S.mir = { r, phase: 'charge', t: 0, passed: 0, ahead: unf.length - 1, reached: false, passT: -9 };
    r.ev = { id: 'miracle', icon: '❗', name: '', effect: 'charge', dur: 99 }; r.evT = r.evMax = 99;
    S.slowTarget = .22; S.hype = 1.2;
    say(fmt(pickOne(L_('miracleCharge')), r.name), 3);
    Sfx.charge(); Sfx.music.duck(true);
  }
  // ② 폭발 출발
  function launchMiracle() {
    const m = S.mir, r = m.r;
    m.phase = 'go'; m.t = 0;
    r.ev = { id: 'miracle', icon: '🚀', name: '꼴찌의 기적', effect: 'fast', power: 4, dur: 30 }; r.evT = r.evMax = 30;
    r.v = S.baseV * S.gK * 2;
    S.slowTarget = S.sv ? SV_RATE : 1;
    S.shake = .8; S.rings.push({ wx: r.x - geo.r * .95 / ppm, y: laneY(r) - geo.r * .75, t: 0 }, { wx: r.x - geo.r * .95 / ppm, y: laneY(r) - geo.r * .75, t: -.12 });
    sparks(r, 40, null); flash();
    if (S.o.cutin) { S.cutinT = S.real; cutin('꼴찌의 기적!', { emoji: '🚀', racer: r }); S.zoom = { r, t: 0, max: 1.2 }; }
    say(fmt(pickOne(L_('miracle')), r.name), 3);
    S.hype = 2.4; Sfx.music.duck(false); Sfx.launch(); Sfx.horn(); Sfx.cheer(); Sfx.music.level(2);
  }

  const SV_RATE = .3;
  function svStart(r) {
    S.sv = { r, t: 0, after: -1 }; S.svR = r; S.svN = (S.svN || 0) + 1; S.svDone.add(S.finished.length);
    S.slowTarget = SV_RATE; $('#slowVid').classList.add('on'); Sfx.slowIn(); Sfx.music.slow(true);
  }
  function svEnd() {
    if (!S.sv) return;
    S.sv = null; S.slowTarget = S.photo ? .28 : 1; $('#slowVid').classList.remove('on'); Sfx.music.slow(false);
  }

  function lockSchedule() {
    S.lock = true;
    const un = S.racers.filter(r => !r.fin).sort((a, b) => a.tp - b.tp);
    const gap = clamp(5 / un.length, .24, .55);
    const vMax = S.baseV * Math.max(1, S.gK) * 2.1;
    let R0 = Math.max(3.5, S.o.dur - S.t);
    un.forEach((r, j) => { R0 = Math.max(R0, (L - r.x) / vMax - j * gap); });
    un.forEach((r, j) => {
      r.sched = S.t + R0 + j * gap;
      if (r.ev && !['fast', 'giant'].includes(r.ev.effect)) r.ev = null;
    });
  }

  function trigger() {
    const list = S.evList;
    let q = Math.random() * list.reduce((a, e) => a + e.weight, 0), ev = list[0];
    for (const e of list) { if ((q -= e.weight) < 0) { ev = e; break; } }
    // 도착 시각이 정해진 뒤에는 멈추는 사건 대신 빨라지는 사건만 (보이는 재미만)
    if (S.lock && !['fast', 'giant', 'warp', 'jump'].includes(ev.effect)) return;
    const rk = ranking().filter(r => !r.fin && !r.ev && r.x < L - 4 * K && !(S.cf && S.cf.on && (r === S.cf.a || r === S.cf.b)));
    if (!rk.length) return;
    const n = rk.length;
    let pool = rk;
    if (ev.target === 'lead') pool = rk.slice(0, Math.max(1, Math.ceil(n * .3)));
    else if (ev.target === 'back') pool = rk.slice(Math.floor(n * .6));
    else if (ev.target === 'mid') pool = rk.slice(Math.floor(n * .3), Math.max(Math.floor(n * .3) + 1, Math.ceil(n * .7)));
    apply(pickOne(pool), ev, false);
  }

  function apply(r, ev, force) {
    if (r.miracle && ev.id !== 'miracle') return;
    if (ev.effect === 'mystery') {
      const pick = pickOne(['fast', 'giant', 'warp', 'jump', 'tiny', 'slow', 'stop', 'spin', 'sleep']);
      ev = Object.assign({}, ev, { effect: pick, name: `${ev.name}: ${DATA.effects[pick].label}`, power: Math.max(1, ev.power || 2) });
    }
    if (ev.effect === 'swap') {
      const others = ranking().filter(o => o !== r && !o.fin && o.x < L - 3 * K && Math.abs(o.x - r.x) > 1.5 * K);
      if (!others.length) return;
      const o2 = pickOne(others);
      const tx = r.x; r.x = o2.x; o2.x = tx;
      const tv = r.v; r.v = o2.v; o2.v = tv;
      sparks(o2, 14, null); sparks(r, 14, null);
      float(o2, '🔄 바뀌었다!', '#7a6ea0', true);
    }
    if (!r) return;
    r.ev = ev; r.evT = r.evMax = Math.max(.3, +ev.dur || 1);
    const bad = ['stop', 'sleep', 'slow', 'back', 'tiny', 'spin'].includes(ev.effect);
    if (ev.effect === 'warp') {
      r.x = Math.min(L - .6, r.x + 1.5 * K * (ev.power || 1));
      sparks(r, 16, null);
    }
    float(r, `${ev.icon || ''} ${ev.name}`.trim(), bad ? '#7a6ea0' : '#ff5c93', force);
    const onScreen = sx(r.x) > -20 && sx(r.x) < W + 20;
    if (onScreen || force) Sfx.event(ev);
    sparks(r, 7, bad ? '#e8c49c' : '#fff7c2');
    if (ev.lines && ev.lines.length && (force || Math.random() < .8)) say(fmt(pickOne(ev.lines), r.name), force ? 2 : 1);
    if (ev.cutin && S.o.cutin && S.real - S.cutinT > 2.6) {
      S.cutinT = S.real;
      cutin(`${ev.name}!`, { emoji: ev.icon, racer: r });
      S.zoom = { r, t: 0, max: 1.4 };
    }
  }

  function finish(r) {
    r.fin = true; r.place = S.finished.push(r);
    const mode = S.o.mode;
    if (mode === 'pick') { r.win = true; float(r, '당첨!', '#ff3d7f', true); say(fmt(pickOne(L_(r.place === 1 ? 'first' : 'win')), r.name), 2); }
    else if (mode === 'order') { float(r, r.place + '등', '#ff8a3d', true); if (r.place === 1) say(fmt(pickOne(L_('first')), r.name), 2); else say(r.name + ' ' + r.place + '등!', 1); }
    else { float(r, '세이프!', '#2fb39e', true); say(fmt(pickOne(L_('safe')), r.name), 1); }
    Sfx.finish(r.place); sparks(r, 14, null);
    S.hype = Math.max(S.hype, 1.3);

    const decisive = mode === 'order' ? S.finished.length === 1 : S.finished.length === S.need;
    const done = S.finished.length >= S.need;
    if (decisive && S.o.photo) {
      const next = ranking().find(x => !x.fin);
      // 캐릭터 몸 너비 하나보다 덜 차이 날 때만 판독 (뚜렷하게 앞서면 판독 없이 바로)
      const bodyM = 2 * geo.r / ppm;
      // 판독 사진은 '결승선에 닿은 바로 그 순간'의 자리로 (한 화면 사이의 움직임을 되돌려 맞춰요)
      if (next && r.v > .1) {
        const dtc = clamp((r.x - L) / r.v, 0, S.lastTs || 0);
        next.x += next.upd === S.tickN ? -next.v * dtc : next.v * Math.max(0, (S.lastTs || 0) - dtc);
        next.upd = S.tickN;
        next.x = Math.min(next.x, L - .005);
        r.x = L + .001;
      }
      if (next && L - next.x < bodyM) {
        // 판독 방식: 반반 확률로 사진 판독 또는 3D 판독(호크아이 스타일)
        const mode = Math.random() < .5 ? 'photo' : 'hawk';
        S.freeze = mode === 'hawk' ? 6.6 : 5.2; S.pendingEnd = done; setPhoto(true); flash(); Sfx.shutter(); Sfx.drumroll(mode === 'hawk' ? 4.2 : 2.9); Sfx.music.duck(true);
        // 결승선 쪽을 크게 확대해서 보여 주기
        S.camX = clamp(L - VIEW * .55, -VIEW * .24, L + 6 - VIEW);
        S.pz = { a: r, b: next, k: 0, t: 0, on: true, snd: 0, mode };
        $('#photoFrame span').innerHTML = mode === 'hawk' ? '<em>🎯</em>3D 판독 중<b>.</b><b>.</b><b>.</b>' : '<em>📷</em>사진 판독 중<b>.</b><b>.</b><b>.</b>';
        $('#photoFrame').classList.toggle('hawk', mode === 'hawk');
        say(pickOne(L_('photo')), 3);
        return;
      }
    }
    if (done) end();
  }

  function end() {
    svEnd(); S.phase = 'end'; S.endT = 0; S.slowTarget = 1; S.photo = false; setPhoto(false);
    const mode = S.o.mode;
    let winners;
    if (mode === 'pick') winners = S.finished.slice(0, S.o.m);
    else if (mode === 'order') winners = S.finished.slice();
    else {
      winners = ranking().filter(r => !r.fin);
      winners.forEach((r, i) => { r.win = true; r.place = S.n - winners.length + 1 + i; });
    }
    S.result = {
      mode, m: S.o.m, n: S.n, title: S.o.title,
      winners: winners.map(r => ({ name: r.name, num: r.num, look: r.look, place: r.place })),
    };
    flash(); Sfx.music.stop(.3); Sfx.fanfare(); confetti(170); S.hype = 2.2;
    announce(mode === 'order' ? '순서 확정!' : mode === 'last' ? '꼴찌 확정!' : '당첨 확정!', mode === 'last' ? '🐢' : '🎉');
    say(pickOne(L_(mode === 'order' ? 'endOrder' : mode === 'last' ? 'endLast' : 'endPick')), 3);
  }

  function camera(real) {
    let target;
    const minX = -VIEW * .24, maxX = L + 6 - VIEW;
    if (S.phase === 'count') target = minX;
    else if (S.phase === 'end') target = maxX;
    else {
      const rk = ranking(), unf = rk.filter(r => !r.fin);
      const kk = S.o.mode === 'order' ? 1 : Math.max(1, S.need - S.finished.length);
      const fr = unf[Math.min(unf.length - 1, kk - 1)] || rk[rk.length - 1];
      const leadX = Math.min(rk[0].x, L + 3);
      target = Math.max(fr.x - VIEW * .62, leadX - VIEW * .88);
      const mr = S.miracleR;
      if (mr && !mr.fin) target = S.mir && S.mir.phase === 'charge' ? mr.x - VIEW * .3 : Math.max(Math.min(target, mr.x - VIEW * .12), leadX - VIEW * .95);
    }
    target = clamp(target, minX, maxX);
    S.camX += (target - S.camX) * Math.min(1, real * 2.2);
  }

  /* ───────── 효과 ───────── */
  function laneY(r) { return geo.trackT + geo.laneH * (r.lane + .5) + geo.r * .78; }
  function sx(xm) { return (xm - S.camX) * ppm; }

  function dust(r) {
    S.parts.push({ k: 'dust', wx: r.x - geo.r * 1.6 / ppm, y: laneY(r) - 2, vx: -rand(.3, 1.2), vy: -rand(4, 14), life: .6, max: .6, s: rand(3, 6) * sc + geo.r * .08, col: 'rgba(214,170,120,' });
  }
  function sparks(r, n, col) {
    const cols = ['#ff7aa8', '#ffd23f', '#7eddd0', '#b6a2ff', '#8cc4ff'];
    for (let i = 0; i < n; i++) {
      const a = rand(0, TAU), sp = rand(40, 140) * sc;
      S.parts.push({ k: 'spark', wx: r.x - geo.r * .9 / ppm, y: laneY(r) - geo.r * 1.1, vxp: Math.cos(a) * sp, vy: Math.sin(a) * sp - 40 * sc, life: .8, max: .8, s: rand(2.5, 5) * sc + 1, col: col || pickOne(cols) });
    }
  }
  function float(r, text, col, bigOne) { S.floats.push({ r, text, col, life: bigOne ? 1.8 : 1.2, max: bigOne ? 1.8 : 1.2, big: !!bigOne }); }
  function confetti(n) {
    const cols = ['#ff7aa8', '#ffd23f', '#7eddd0', '#b6a2ff', '#8cc4ff', '#ffb077', '#b6e77f'];
    for (let i = 0; i < n; i++) {
      S.conf.push({ x: rand(0, W), y: rand(-H * .4, -10), vx: rand(-60, 60), vy: rand(60, 220), rot: rand(0, TAU), vr: rand(-8, 8), w: rand(6, 12) * sc + 2, h: rand(3, 7) * sc + 1, col: pickOne(cols), life: rand(3, 5) });
    }
  }
  function stepParts(ts, real) {
    for (const p of S.parts) {
      p.life -= ts;
      if (p.k === 'dust') { p.wx += p.vx * ts; p.y += p.vy * ts; p.s += ts * 8; }
      else { p.wx += p.vxp * ts / ppm; p.y += p.vy * ts; p.vy += 260 * sc * ts; }
    }
    S.parts = S.parts.filter(p => p.life > 0);
    for (const f of S.floats) f.life -= real;
    for (const b of S.bubbles) b.life -= real;
    S.bubbles = S.bubbles.filter(b => b.life > 0 && !b.r.fin);
    S.floats = S.floats.filter(f => f.life > 0);
    for (const p of S.conf) { p.life -= real; p.x += p.vx * real + Math.sin(p.rot) * 20 * real; p.y += p.vy * real; p.rot += p.vr * real; }
    S.conf = S.conf.filter(p => p.life > 0 && p.y < H + 20);
  }

  /* ───────── DOM 연출 ───────── */
  function restartAnim(el, cls) { el.classList.remove(...cls.split(' ')); void el.offsetWidth; el.classList.add(...cls.split(' ')); }
  function big(text, kind) { const el = $('#bigText'); el.textContent = text; el.className = 'big-text'; void el.offsetWidth; el.className = 'big-text show ' + kind; }
  function flash() { restartAnim($('#flash'), 'on'); }
  // 사건 컷인: 기울어진 줄무늬 띠 + 선수 얼굴
  function cutin(title, o = {}) {
    const em = side => o.emoji ? `<i class="ci-emo ${side}">${escHtml(o.emoji)}</i>` : '';
    const sub = o.racer ? `<div class="ci-sub"><img src="${Blob.icon(o.racer.look, 64, 'boost')}" alt=""><b>${escHtml(o.racer.name)} 선수</b></div>` : '';
    $('#cutin').innerHTML = `<div class="ci-band"><div class="ci-in">${em('l')}<div class="ci-txt"><span class="ci-title">${escHtml(title)}</span>${sub}</div>${em('r')}</div></div>`;
  }
  // 큰 알림 글씨 (마지막 스퍼트!, 당첨 확정!)
  function announce(text, emoji) {
    const el = $('#announce');
    el.innerHTML = `<div class="an-in"><i>${emoji || ''}</i><span>${escHtml(text)}</span><i>${emoji || ''}</i></div>`;
  }
  function setPhoto(on) {
    $('#vignette').classList.toggle('on', on || !!(S && S.photo)); $('#photoFrame').classList.toggle('on', on);
    if (on) $('#photoFrame').classList.remove('done');
  }
  function say(text, prio = 1) {
    if (!S) return;
    if (!S.o.commentary && prio < 3) return;
    const gap = S.real - S.sayT;
    if ((prio < 2 && gap < 2.2) || (prio < 3 && gap < .9)) return;
    S.sayT = S.real;
    const el = $('#tickerText'); el.textContent = text; restartAnim(el, 'pop');
  }

  function buildHud() {
    const o = S.o;
    const badge = o.mode === 'pick' ? `${o.m}명 당첨` : o.mode === 'last' ? `꼴찌 ${o.m}명` : `${S.n}명 순서`;
    $('#hudTitle').innerHTML =
      `<div class="ht-pill">${escHtml(o.title)}<em>${badge}</em></div>` +
      `<div class="ht-bar"><div class="ht-track"><div class="ht-fill" id="htFill"></div></div>` +
      S.racers.map(r => `<i class="ht-dot" style="background:${r.look.color}"></i>`).join('') +
      `<span class="ht-flag"></span></div>`;
    S.dots = [...document.querySelectorAll('#hudTitle .ht-dot')];
    S.fill = $('#htFill');
    updateBoard();
  }
  function updateDots() {
    let lead = 0;
    S.racers.forEach((r, i) => {
      const p = clamp(r.x / L, 0, 1); lead = Math.max(lead, p);
      S.dots[i].style.left = `calc(12px + (100% - 44px) * ${p.toFixed(4)})`;
      S.dots[i].classList.toggle('win', r.win);
    });
    S.fill.style.width = (lead * 100).toFixed(2) + '%';
  }
  function updateBoard() {
    const rk = ranking(), o = S.o, n = S.n;
    const row = (r, rank, extra = '') => {
      const zone = (o.mode === 'pick' && rank <= o.m) || (o.mode === 'last' && rank > n - o.m);
      return `<div class="bd-row ${zone ? 'zone' : ''} ${rank === 1 && o.mode !== 'last' ? 'top' : ''} ${extra}">` +
        `<span class="bd-rk r${Math.min(rank, 4)}">${rank}</span><img src="${Blob.icon(r.look, 48)}" alt="">` +
        `<b>${escHtml(r.name)}</b>${r.fin && o.mode !== 'last' ? '<i>🏁</i>' : ''}${r.win && o.mode === 'last' && S.phase === 'end' ? '<i>👑</i>' : ''}</div>`;
    };
    let html;
    if (o.mode === 'last') {
      const k = Math.min(n, Math.max(o.m, 4), 6);
      html = `<div class="bd-title">꼴찌 후보 · 실시간</div>` +
        rk.slice(n - k).map((r, i) => row(r, n - k + i + 1)).join('') +
        `<div class="bd-foot"><span class="bd-lbl">🐇 선두</span><img src="${Blob.icon(rk[0].look, 48)}" alt=""><b>${escHtml(rk[0].name)}</b></div>`;
    } else {
      const k = Math.min(n, o.mode === 'pick' ? clamp(o.m, 5, 8) : 5);
      const tail = rk[n - 1];
      html = `<div class="bd-title">실시간 순위</div>` +
        rk.slice(0, k).map((r, i) => row(r, i + 1)).join('') +
        (n > k ? `<div class="bd-foot"><span class="bd-lbl">🐢 꼴찌</span><img src="${Blob.icon(tail.look, 48)}" alt=""><b>${escHtml(tail.name)}</b></div>` : '');
    }
    $('#board').innerHTML = html;
  }

  /* ───────── 그리기 ───────── */
  function draw() {
    c.setTransform(DPR, 0, 0, DPR, 0, 0);
    if (S.shake > 0) { const a = S.shake * S.shake * 16 * sc; c.translate((Math.random() - .5) * a, (Math.random() - .5) * a); }
    const cam = S.camX * ppm;
    if (S.svK > 0 && S.svR && !S.pz) {
      // 슬로 비디오: 결승선 쪽으로 살짝 다가가기
      const e = S.svK * S.svK * (3 - 2 * S.svK), zs = 1 + .14 * e;
      const fx = clamp(sx(L), W * .2, W * .85), fy = laneY(S.svR) - geo.r;
      c.translate(fx, fy); c.scale(zs, zs); c.translate(-fx, -fy);
    } else if (S.zoom && !S.pz) {
      // 컷인: 사건 난 선수 쪽으로 살짝 확대
      const z = S.zoom, k = Math.sin(Math.min(1, z.t / z.max) * Math.PI), zs = 1 + .22 * k;
      const fx = clamp(sx(z.r.x) - geo.r, W * .2, W * .8), fy = laneY(z.r) - geo.r;
      c.translate(fx, fy); c.scale(zs, zs); c.translate(-fx, -fy);
    }
    drawSky(cam);
    drawStands(cam);
    drawTrack(cam);
    drawRacers();
    drawGrass(cam);
    drawParts();
    drawMiracle();
    if (S.pz && S.pz.k > 0) { c.setTransform(DPR, 0, 0, DPR, 0, 0); (S.pz.mode === 'hawk' ? drawHawk : drawPhoto)(S.pz); }
  }

  function cloud(x, y, s, faceOn) {
    c.fillStyle = '#fff';
    c.beginPath();
    c.arc(x, y, s, 0, TAU); c.arc(x + s * .95, y + s * .22, s * .72, 0, TAU); c.arc(x - s * .9, y + s * .28, s * .66, 0, TAU);
    c.arc(x + s * .3, y - s * .35, s * .7, 0, TAU);
    c.fill();
    c.fillRect(x - s * 1.5, y + s * .3, s * 3.1, s * .62);
    if (faceOn) {
      c.fillStyle = '#9a8fb5';
      c.beginPath(); c.arc(x - s * .25, y + s * .1, s * .07, 0, TAU); c.arc(x + s * .35, y + s * .1, s * .07, 0, TAU); c.fill();
      c.fillStyle = 'rgba(255,140,170,.55)';
      c.beginPath(); c.arc(x - s * .5, y + s * .35, s * .1, 0, TAU); c.arc(x + s * .6, y + s * .35, s * .1, 0, TAU); c.fill();
    }
  }

  function drawSky(cam) {
    const g = c.createLinearGradient(0, 0, 0, geo.standT);
    g.addColorStop(0, '#8dd2f8'); g.addColorStop(1, '#d8f2ff');
    c.fillStyle = g; c.fillRect(0, 0, W, geo.standT + 2);

    // 해님
    const sxp = Math.max(70 * sc, W * .045), syp = H * .1, sr0 = 52 * sc;
    c.save(); c.translate(sxp, syp); c.rotate(S.real * .15);
    c.fillStyle = '#ffe58a';
    for (let i = 0; i < 12; i++) {
      c.rotate(TAU / 12); c.beginPath(); c.moveTo(-sr0 * .16, -sr0 * 1.18); c.lineTo(0, -sr0 * 1.52); c.lineTo(sr0 * .16, -sr0 * 1.18); c.fill();
    }
    c.restore();
    c.fillStyle = '#ffd84d'; c.beginPath(); c.arc(sxp, syp, sr0, 0, TAU); c.fill();
    c.lineWidth = 3 * sc; c.strokeStyle = '#ffc531'; c.stroke();
    c.fillStyle = '#4a3a2a'; c.strokeStyle = '#4a3a2a'; c.lineWidth = 3.2 * sc; c.lineCap = 'round';
    c.beginPath(); c.ellipse(sxp - sr0 * .32, syp - sr0 * .12, sr0 * .07, sr0 * .11, 0, 0, TAU); c.ellipse(sxp + sr0 * .32, syp - sr0 * .12, sr0 * .07, sr0 * .11, 0, 0, TAU); c.fill();
    c.beginPath(); c.arc(sxp, syp + sr0 * .05, sr0 * .3, .2 * Math.PI, .8 * Math.PI); c.stroke();
    c.fillStyle = 'rgba(255,130,120,.55)';
    c.beginPath(); c.arc(sxp - sr0 * .58, syp + sr0 * .18, sr0 * .13, 0, TAU); c.arc(sxp + sr0 * .58, syp + sr0 * .18, sr0 * .13, 0, TAU); c.fill();

    // 구름
    const P = 760 * sc, off = cam * .06 + S.real * 6;
    const defs = [[.08, .09, 1], [.5, .16, .8], [.78, .07, 1.15]];
    for (let k = Math.floor(off / P) - 1; k <= Math.ceil((off + W) / P); k++) {
      defs.forEach(([dx, dy, s], j) => cloud(k * P + dx * P - off + 200 * sc, H * dy, 40 * sc * s, j === 2 && k % 2 === 0));
    }

    // 언덕
    const hill = (f, base, a1, a2, col, ph) => {
      const o = cam * f;
      c.fillStyle = col; c.beginPath(); c.moveTo(0, geo.standT + 2);
      for (let x = 0; x <= W + 8; x += 8) {
        const X = (x + o) / sc;
        c.lineTo(x, geo.standT - H * (base + a1 * Math.sin(X * .0042 + ph) + a2 * Math.sin(X * .011 + ph * 2)));
      }
      c.lineTo(W, geo.standT + 2); c.fill();
    };
    hill(.12, .075, .03, .015, '#cdeeb8', 0);
    hill(.2, .04, .022, .012, '#ace08e', 2);

    // 나무
    const TP = 330 * sc, to = cam * .3;
    for (let k = Math.floor(to / TP) - 1; k <= Math.ceil((to + W) / TP); k++) {
      const x = k * TP + sr(k) * TP * .6 - to, pink = sr(k * 3.3) > .45;
      const base = geo.standT, th = 48 * sc, cr = (28 + sr(k * 7) * 10) * sc;
      c.fillStyle = '#b07a4f'; c.fillRect(x - 4 * sc, base - th, 8 * sc, th);
      c.fillStyle = pink ? '#ffb3c8' : '#7fd18b';
      c.beginPath(); c.arc(x, base - th - cr * .6, cr, 0, TAU); c.fill();
      c.strokeStyle = pink ? '#f08fae' : '#5db96c'; c.lineWidth = 2 * sc; c.stroke();
      c.fillStyle = 'rgba(255,255,255,.45)'; c.beginPath(); c.arc(x - cr * .35, base - th - cr, cr * .28, 0, TAU); c.fill();
    }

    // 깃발 줄
    const BP = 360 * sc, bo = cam * .55, topY = H * .19, cols = ['#ff7aa8', '#ffd23f', '#7eddd0', '#b6a2ff', '#ffb077', '#8cc4ff', '#b6e77f'];
    for (let k = Math.floor(bo / BP) - 1; k <= Math.ceil((bo + W) / BP); k++) {
      const x1 = k * BP - bo, x2 = x1 + BP;
      c.strokeStyle = '#fff'; c.lineWidth = 4 * sc; c.beginPath(); c.moveTo(x1, topY - 6 * sc); c.lineTo(x1, geo.standT); c.stroke();
      c.strokeStyle = '#a58fb8'; c.lineWidth = 1.5 * sc;
      c.beginPath(); c.moveTo(x1, topY); c.quadraticCurveTo((x1 + x2) / 2, topY + 40 * sc, x2, topY); c.stroke();
      const nF = 10;
      for (let i = 1; i < nF; i++) {
        const t = i / nF, x = x1 + (x2 - x1) * t, y = topY + 2 * (1 - t) * t * 40 * sc;
        c.fillStyle = cols[(i + k * 3 + 70) % cols.length];
        c.beginPath(); c.moveTo(x - 9 * sc, y); c.lineTo(x + 9 * sc, y); c.lineTo(x, y + 20 * sc); c.closePath(); c.fill();
      }
    }
  }

  function drawStands(cam) {
    const t = geo.standT, b = geo.standB, hgt = b - t;
    c.fillStyle = '#f6e4c4'; c.fillRect(0, t, W, hgt + (geo.trackT - b));
    c.fillStyle = '#fbefd9'; c.fillRect(0, t, W, 4 * sc);
    c.fillStyle = '#ecd3aa'; c.fillRect(0, t + hgt * .52, W, 2 * sc);

    const sp = 24 * sc, o = cam * .92, hr = 8.5 * sc;
    const cols = DATA.colors;
    const hype = S.hype;
    const names = S.racers;
    for (let row = 0; row < 2; row++) {
      const y0 = t + hgt * (row ? .78 : .3);
      const shift = row ? sp / 2 : 0;
      const i0 = Math.floor((o - shift) / sp) - 1, i1 = Math.ceil((o - shift + W) / sp) + 1;
      for (let i = i0; i <= i1; i++) {
        const id = i * 2 + row;
        if (sr(id) < .08) continue;
        const x = i * sp + shift - o;
        const jump = Math.abs(Math.sin(S.real * (6 + sr(id * 5) * 3) + id)) * (1 + hype * 3.2) * sc;
        Blob.mini(c, x, y0 - jump, hr, cols[Math.floor(sr(id * 3.7) * cols.length)]);
        // 응원 피켓
        if (row === 0 && sr(id * 9.1) < .085) {
          const useName = S.o.pickets !== false && sr(id * 2.3) < .5;
          const text = useName ? names[Math.floor(sr(id * 4.1) * names.length)].name + ' 힘내!' : DATA.cheers[Math.floor(sr(id * 6.7) * DATA.cheers.length)];
          c.font = `${Math.round(11 * sc + 2)}px Jua`;
          const tw = c.measureText(text).width + 10 * sc, th = 16 * sc + 2;
          const sy = y0 - jump - hr - th - 6 * sc;
          c.strokeStyle = '#8a7a6a'; c.lineWidth = 1.5 * sc; c.beginPath(); c.moveTo(x, sy + th); c.lineTo(x, y0 - jump - hr * .6); c.stroke();
          c.fillStyle = '#fff'; c.strokeStyle = '#4a3f5c'; c.lineWidth = 1.2 * sc;
          roundRect(x - tw / 2, sy, tw, th, 3 * sc); c.fill(); c.stroke();
          c.fillStyle = text === '♥' ? '#ff5c8a' : '#3d3550'; c.textAlign = 'center'; c.textBaseline = 'middle';
          c.fillText(text, x, sy + th / 2 + 1);
        }
      }
    }
    // 울타리
    c.fillStyle = '#fff';
    c.fillRect(0, b + 2 * sc, W, 3 * sc);
    const fp = 46 * sc, fo = cam % fp;
    for (let x = -fo; x < W; x += fp) c.fillRect(x, b - 4 * sc, 3 * sc, 10 * sc);
  }

  function roundRect(x, y, w, h, r) {
    c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
  }

  function drawTrack(cam) {
    const T = geo.trackT, B = geo.trackB, n = S.n, lh = geo.laneH;
    if (S.o.rainbow) {
      const rc = ['#ffd6de', '#ffe3c8', '#fff3c4', '#dcf5d0', '#d3efff', '#e3dcff'];
      for (let i = 0; i < n; i++) { c.fillStyle = rc[i % rc.length]; c.fillRect(0, T + lh * i, W, lh + 1); }
    } else {
      c.fillStyle = '#fddcb6'; c.fillRect(0, T, W, B - T);
    }
    // 가장자리
    c.fillStyle = '#f2b07a'; c.fillRect(0, T - 3 * sc, W, 3 * sc); c.fillRect(0, B, W, 3 * sc);
    c.fillStyle = '#fff'; c.fillRect(0, T - 6 * sc, W, 3 * sc); c.fillRect(0, B + 3 * sc, W, 3 * sc);

    // 레인 점선
    c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = Math.max(1, 1.6 * sc);
    c.setLineDash([24 * sc, 14 * sc]); c.lineDashOffset = cam;
    c.beginPath();
    for (let i = 1; i < n; i++) { const y = Math.round(T + lh * i) + .5; c.moveTo(0, y); c.lineTo(W, y); }
    c.stroke(); c.setLineDash([]);

    // 거리 표시
    c.font = `${Math.round(20 * sc + 4)}px Jua`; c.textBaseline = 'middle'; c.textAlign = 'left';
    for (let m = 10; m < L; m += 10) {
      const x = sx(m); if (x < -60 || x > W + 60) continue;
      c.fillStyle = 'rgba(255,255,255,.85)'; c.fillRect(x - 1.5 * sc, T, 3 * sc, B - T);
      c.fillStyle = 'rgba(255,255,255,.95)';
      c.fillText(m + 'm', x + 8 * sc, T + 20 * sc); c.fillText(m + 'm', x + 8 * sc, B - 18 * sc);
    }
    // 출발선
    const x0 = sx(0);
    if (x0 > -20) { c.fillStyle = '#fff'; c.fillRect(x0 - 2 * sc, T, 5 * sc, B - T); }
    // 결승선 (체크무늬)
    const xf = sx(L);
    if (xf > -60 && xf < W + 60) {
      const q = Math.max(6, 12 * sc), cols = Math.ceil((B - T) / q);
      for (let j = 0; j < cols; j++) for (let i = 0; i < 2; i++) {
        c.fillStyle = (i + j) % 2 ? '#3d3550' : '#fff';
        c.fillRect(xf + i * q, T + j * q, q, Math.min(q, B - (T + j * q)));
      }
      // 결승 깃발
      c.fillStyle = '#fff'; c.fillRect(xf + q - 2 * sc, geo.standT - 48 * sc, 4 * sc, T - geo.standT + 48 * sc);
      c.fillStyle = '#ff6b9d'; roundRect(xf + q + 2 * sc, geo.standT - 50 * sc, 70 * sc, 28 * sc, 6 * sc); c.fill();
      c.fillStyle = '#fff'; c.font = `${Math.round(16 * sc + 2)}px Jua`; c.textAlign = 'center';
      c.fillText('결승!', xf + q + 37 * sc, geo.standT - 35 * sc);
    }
  }

  function drawRacers() {
    const rr = geo.r, fs = geo.fs, o = S.o;
    const rk = S.phase === 'count' ? null : ranking();
    const rankOf = new Map(); if (rk) rk.forEach((r, i) => rankOf.set(r, i + 1));
    c.textBaseline = 'middle';
    for (const r of S.racers) {
      const gy = laneY(r);
      const fx = sx(r.x);
      let cx = fx - rr * .95;
      const charging = r.miracle && S.mir && S.mir.phase === 'charge';
      if (charging) cx += Math.sin(S.real * 70) * rr * .07 * Math.min(1, S.mir.t * 2);
      const running = S.phase !== 'count' && r.v > .25;
      let hop = running ? Math.abs(Math.sin(r.step * 2.2)) * rr * .26 : 0;
      if (r.ev && r.ev.effect === 'jump') { const u = 1 - r.evT / r.evMax; hop = Math.abs(Math.sin(u * Math.PI * (r.ev.power >= 3 ? 3 : 1))) * rr * (1.1 + .35 * (r.ev.power || 1)); }
      const wig = S.phase === 'count' ? .05 * Math.sin(S.real * 9 + r.lane) : 0;
      const sq = running ? .07 * Math.cos(r.step * 4.4) : wig;

      // 화면 왼쪽 밖이면 꼬리표만
      if (cx + rr < 0) {
        c.globalAlpha = .9;
        c.font = `${Math.round(fs * .85)}px Jua`;
        const tw = c.measureText(r.name).width + fs * 1.6;
        c.fillStyle = '#fff'; roundRect(4, gy - rr * .7 - fs * .55, tw, fs * 1.1, fs * .55); c.fill();
        c.fillStyle = '#8f86a0'; c.textAlign = 'left'; c.fillText('◀ ' + r.name, 4 + fs * .4, gy - rr * .7 + 1);
        c.globalAlpha = 1; continue;
      }

      // 그림자 & 당첨 후광
      c.fillStyle = 'rgba(150,90,40,.17)';
      c.beginPath(); c.ellipse(cx, gy + 1, rr * Math.max(.25, .85 - hop / rr * .4), rr * .18, 0, 0, TAU); c.fill();
      if (r.win) {
        c.fillStyle = 'rgba(255,215,64,.35)';
        c.beginPath(); c.ellipse(cx, gy - rr * .7, rr * 1.45, rr * 1.25, 0, 0, TAU); c.fill();
      }

      // 이름표
      const tagH = fs * 1.35, tw = r.tagW, tx = cx - rr * 1.05 - tw, ty = gy - rr * .75 - tagH / 2;
      const rank = rankOf.get(r) || 0;
      const zone = rank && ((o.mode === 'pick' && rank <= o.m) || (o.mode === 'last' && rank > S.n - o.m));
      c.fillStyle = r.win ? '#fff6cf' : 'rgba(255,255,255,.93)';
      roundRect(tx, ty, tw, tagH, tagH / 2); c.fill();
      c.lineWidth = 1.2; c.strokeStyle = r.win ? '#ffcf3f' : '#e9dccb'; c.stroke();
      const bR = tagH * .36, bx = tx + tagH * .5;
      c.fillStyle = rank === 1 && o.mode !== 'last' ? '#ffb92e' : zone ? '#ff8db4' : '#9a91ab';
      c.beginPath(); c.arc(bx, gy - rr * .75, bR, 0, TAU); c.fill();
      c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = `${Math.round(fs * .68)}px Jua`;
      c.fillText(S.pz ? rank : r.num, bx, gy - rr * .75 + 1);
      c.fillStyle = '#3d3550'; c.textAlign = 'left'; c.font = `${fs}px Jua`;
      c.fillText(r.name, bx + bR + fs * .3, gy - rr * .75 + 1);

      // 꼴찌의 기적: 빛나는 기운
      if (r.miracle && !r.fin) {
        const pul = .5 + .5 * Math.sin(S.real * (charging ? 16 : 8));
        const ar = rr * (charging ? 1.3 + Math.min(1, S.mir.t / 1.6) * .9 : 1.5) + pul * rr * .25;
        const ag = c.createRadialGradient(cx, gy - rr * .75, rr * .3, cx, gy - rr * .75, ar);
        ag.addColorStop(0, 'rgba(255,240,150,.85)'); ag.addColorStop(.6, 'rgba(255,150,190,.4)'); ag.addColorStop(1, 'rgba(255,150,190,0)');
        c.fillStyle = ag; c.beginPath(); c.arc(cx, gy - rr * .75 - hop, ar, 0, TAU); c.fill();
      }
      // 꼴찌의 기적: 무지개 꼬리
      if (r.miracle && !r.fin && !charging) {
        const cols = ['#ff6b9d', '#ffb14a', '#ffe14d', '#6fdc8c', '#6cc4ff', '#b48cff'], bw = rr * .16, len = rr * 5.5;
        cols.forEach((col, i) => {
          const yy = gy - rr * 1.15 - hop + i * bw + Math.sin(S.real * 12 + i) * 1.5;
          const g = c.createLinearGradient(cx - len, 0, cx - rr * .6, 0); g.addColorStop(0, col + '00'); g.addColorStop(1, col);
          c.fillStyle = g; c.fillRect(cx - len, yy, len - rr * .6, bw + .5);
        });
      }
      // 부스터 바람줄
      if (r.ev && (r.ev.effect === 'fast' || r.ev.effect === 'giant')) {
        c.strokeStyle = r.ev.power >= 4 ? 'rgba(126,221,208,.9)' : 'rgba(255,255,255,.95)'; c.lineWidth = 2.5 * sc + 1; c.lineCap = 'round';
        for (let i = 0; i < 3; i++) {
          const yy = gy - rr * (.35 + i * .4) - hop, len = rr * (1 + ((S.real * 7 + i) % 1));
          c.beginPath(); c.moveTo(cx - rr * 1.2, yy); c.lineTo(cx - rr * 1.2 - len, yy); c.stroke();
        }
      }

      const eff = r.ev ? r.ev.effect : null;
      let mood = r.ev ? (DATA.effects[eff] || {}).mood || 'normal' : r.win ? 'win' : 'normal';
      if (r.miracle && !r.fin) mood = 'boost';
      const fastish = eff === 'fast' || eff === 'giant';
      const tilt = eff === 'stop' ? Math.sin(S.real * 18) * .25 : fastish || eff === 'jump' ? .14 : running ? .05 : 0;
      const rs = rr * r.scale;
      c.save();
      if (eff === 'back') { c.translate(cx * 2, 0); c.scale(-1, 1); }
      if (eff === 'spin') { const my = gy - hop - rs * .75; c.translate(cx, my); c.rotate(S.real * 14); c.translate(-cx, -my); }
      // 슬로 비디오: 결승선 근처 선수 잔상
      if (r.miracle && !r.fin && !charging) {
        for (let i = 4; i >= 1; i--) {
          c.save(); c.globalAlpha = .13 * (5 - i) / 4;
          Blob.draw(c, cx - i * rr * .7, gy - hop, rs, r.look, { mood, tilt });
          c.restore();
        }
      } else if (S.svK > .05 && running && L - r.x < 9 * K) {
        for (let i = 3; i >= 1; i--) {
          c.save(); c.globalAlpha = .16 * S.svK * (4 - i) / 3;
          Blob.draw(c, cx - i * rr * .55, gy - hop * .6, rs, r.look, { mood, tilt });
          c.restore();
        }
      }
      Blob.draw(c, cx, gy - hop, rs, r.look, { sx: 1 + sq * .6, sy: 1 - sq, mood, tilt, crown: r.win });
      c.restore();

      // 사건 아이콘
      if (r.ev && r.ev.icon) {
        c.font = `${Math.round(rr * .8 + 6)}px sans-serif`; c.textAlign = 'center';
        c.fillText(r.ev.icon, cx + rs * .95, gy - rs * 1.75 - hop + Math.sin(S.real * 8) * 2);
      }

      // 어질어질 별 / 쿨쿨
      if (eff === 'stop' || eff === 'back' || eff === 'spin') {
        c.fillStyle = '#ffd23f';
        for (let i = 0; i < 3; i++) {
          const a = S.real * 6 + i * TAU / 3;
          star(cx + Math.cos(a) * rr * .8, gy - rr * 1.75 + Math.sin(a) * rr * .22, rr * .17 + 1.5);
        }
      } else if (eff === 'sleep') {
        c.fillStyle = '#7a6ea0'; c.textAlign = 'center';
        for (let i = 0; i < 2; i++) {
          const ph = (S.real * .9 + i * .5) % 1;
          c.globalAlpha = 1 - ph; c.font = `${Math.round(fs * (.8 + ph * .6))}px Jua`;
          c.fillText('Z', cx + rr * (.6 + ph * .8), gy - rr * (1.6 + ph * 1.2));
        }
        c.globalAlpha = 1;
      }
    }

    // 혼잣말 말풍선
    c.font = `${Math.round(fs * .95)}px Jua`; c.textAlign = 'center';
    for (const b of S.bubbles) {
      const r = b.r, x = sx(r.x) - rr * .4, y = laneY(r) - rr * r.scale * 1.75;
      const a = Math.min(1, b.life / .3, (b.max - b.life) / .15);
      const tw = c.measureText(b.text).width + fs * 1.1, th = fs * 1.5;
      c.globalAlpha = a;
      c.fillStyle = '#fff'; c.strokeStyle = '#d9cbe8'; c.lineWidth = 1.5;
      roundRect(x - tw * .2, y - th, tw, th, th / 2); c.fill(); c.stroke();
      c.beginPath(); c.moveTo(x, y - 1); c.lineTo(x + fs * .3, y + fs * .45); c.lineTo(x + fs * .7, y - 1); c.fill();
      c.fillStyle = '#4a3f5c'; c.fillText(b.text, x - tw * .2 + tw / 2, y - th / 2 + 1);
      c.globalAlpha = 1;
    }

    // 떠오르는 글씨
    c.textAlign = 'center';
    for (const f of S.floats) {
      const r = f.r, p = 1 - f.life / f.max;
      const x = sx(r.x) - rr * .95, y = laneY(r) - rr * 2.2 - p * 34 * sc;
      const size = (f.big ? fs * 1.35 : fs * 1.05) * (p < .12 ? .6 + p * 3.3 : 1);
      c.globalAlpha = Math.min(1, f.life / .35);
      c.font = `${Math.round(size)}px Jua`;
      c.lineWidth = Math.max(3, size * .22); c.strokeStyle = '#fff'; c.lineJoin = 'round';
      c.strokeText(f.text, x, y); c.fillStyle = f.col; c.fillText(f.text, x, y);
      c.globalAlpha = 1;
    }
  }

  // 꼴찌의 기적 연출: 조명, 충격파, 화면 가득 속도선
  function drawMiracle() {
    const m = S.mir;
    for (const g of S.rings) {
      if (g.t < 0) continue;
      const k = g.t / .7, x = sx(g.wx);
      c.strokeStyle = `rgba(255,255,255,${(1 - k) * .9})`; c.lineWidth = (1 - k) * 14 * sc + 2;
      c.beginPath(); c.ellipse(x, g.y, k * W * .45, k * W * .2, 0, 0, TAU); c.stroke();
      c.strokeStyle = `rgba(255,225,77,${(1 - k) * .7})`; c.lineWidth = (1 - k) * 6 * sc + 1;
      c.beginPath(); c.ellipse(x, g.y, k * W * .32, k * W * .14, 0, 0, TAU); c.stroke();
    }
    if (!m || m.r.fin) return;
    const r = m.r, x = sx(r.x) - geo.r * .95, y = laneY(r) - geo.r * .75;
    if (m.phase === 'charge') {
      // 어두운 화면 속 한 줄기 조명
      const k = Math.min(1, m.t / .35);
      const g = c.createRadialGradient(x, y, geo.r * 1.4, x, y, geo.r * 4.5);
      g.addColorStop(0, 'rgba(20,10,40,0)'); g.addColorStop(1, `rgba(20,10,40,${.62 * k})`);
      c.fillStyle = g; c.fillRect(0, 0, W, H);
      // 모여드는 빛 알갱이
      c.fillStyle = '#fff6a8';
      for (let i = 0; i < 14; i++) {
        const a = i / 14 * TAU + S.real * 1.5, d = geo.r * (3.2 - ((S.real * 1.6 + i * .37) % 1) * 2.2);
        c.globalAlpha = .9; star(x + Math.cos(a) * d, y + Math.sin(a) * d * .7, geo.r * .12 + 1.5);
      }
      c.globalAlpha = 1;
      // "!?" 글씨
      c.font = `${Math.round(geo.fs * 1.9)}px Jua`; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.lineWidth = 6; c.strokeStyle = '#3d3550'; c.fillStyle = '#ffe14d';
      const ty = y - geo.r * 2.3 - Math.abs(Math.sin(S.real * 6)) * 6;
      c.strokeText('!?', x, ty); c.fillText('!?', x, ty);
    } else if (!m.reached) {
      // 화면 가득 속도선
      c.lineCap = 'round';
      for (let i = 0; i < 30; i++) {
        c.strokeStyle = i % 3 ? 'rgba(255,255,255,.85)' : 'rgba(255,110,160,.45)';
        const yy = (sr(i * 7.3) * H * 1.1 + i * 3) % H, sp = 900 + sr(i) * 900;
        const xx = W - ((S.real * sp + sr(i * 3.1) * W * 2) % (W * 1.6)), len = 60 + sr(i * 5) * 160;
        c.lineWidth = 2 + sr(i * 2) * 4;
        c.beginPath(); c.moveTo(xx, yy); c.lineTo(xx + len, yy); c.stroke();
      }
    }
  }


  // 3D 판독 (호크아이 스타일)
  // ① 선수 뒤 높은 곳에서 본 가상 트랙 위에 두 선수가 달려온 궤적을 그리고
  // ② 카메라가 위로 날아올라 내려다보는 화면으로 바뀐 뒤
  // ③ 결승선을 크게 확대해 누가 먼저 닿았는지 보여 줘요
  function drawHawk(p) {
    const e = p.k * p.k * (3 - 2 * p.k);
    const sm = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
    c.fillStyle = `rgba(10,18,40,${.55 * e})`; c.fillRect(0, 0, W, H);
    const px = W * .05, py = H * .13, pw = W * .9, ph = H * .78;
    c.save(); c.globalAlpha = e;
    const s0 = .85 + .15 * e;
    c.translate(W / 2, py + ph / 2); c.scale(s0, s0); c.translate(-W / 2, -(py + ph / 2));
    c.fillStyle = '#e8f6ff'; roundRect(px - 8, py - 8, pw + 16, ph + 16, 22); c.fill();
    c.save(); roundRect(px, py, pw, ph, 16); c.clip();
    const bg = c.createLinearGradient(0, py, 0, py + ph); bg.addColorStop(0, '#0d1b3d'); bg.addColorStop(1, '#16305e');
    c.fillStyle = bg; c.fillRect(px, py, pw, ph);

    const A = p.a, B = p.b, ia = S.racers.indexOf(A), ib = S.racers.indexOf(B);
    const vmin = Math.min(A.lane, B.lane) - 1, vmax = Math.max(A.lane, B.lane) + 1, nl = vmax - vmin + 1, vc = (vmin + vmax) / 2;
    const gapM = Math.max(.02, L - B.x);
    // 카메라: 0 = 뒤쪽 높은 곳, 1 = 위에서 내려다보기 / 확대
    const cb = sm((p.t - 2.1) / 1.2), cz = sm((p.t - 3.2) / .9);
    const U0 = -14, U1 = 2.5;
    const hy = py + ph * .16, camHF = ph * 3.2, lwF = pw * 3.4 / nl, zc = 16;
    const ltop = Math.min(ph * .6 / nl, ph * .16);
    const sWide = pw * .86 / (U1 - U0), sZoom = pw * .42 / (gapM + .6);
    const sTop = sWide + (sZoom - sWide) * cz, uc = -5.5 + (5.5 - gapM / 2) * cz;
    const proj = (u, v, h = 0) => {
      const z = Math.max(1.2, u + zc);
      const wx = px + pw / 2 + (v - vc) * lwF / z, wy = hy + camHF / z - h * camHF * .06 / z;
      const tx = px + pw * .5 + (u - uc) * sTop, ty = py + ph * .55 + (v - vc) * ltop - h * ltop * .25 * (1 - cz);
      return [wx + (tx - wx) * cb, wy + (ty - wy) * cb];
    };
    const poly = (pts) => { c.beginPath(); pts.forEach((q, i) => i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); };
    const along = (v, h = 0, u0 = U0, u1 = U1, n = 24) => Array.from({ length: n + 1 }, (_, i) => proj(u0 + (u1 - u0) * i / n, v, h));

    // 가상 트랙
    const edgeL = along(vmin - .5), edgeR = along(vmax + .5).reverse();
    poly(edgeL.concat(edgeR)); c.closePath();
    c.fillStyle = '#1f7a8c'; c.fill();
    c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 2;
    for (let v = vmin - .5; v <= vmax + .51; v++) { poly(along(v)); c.stroke(); }
    // 두 선수 레인 살짝 밝게
    [A, B].forEach(r => {
      poly(along(r.lane - .5).concat(along(r.lane + .5).reverse())); c.closePath();
      c.fillStyle = 'rgba(255,255,255,.07)'; c.fill();
    });
    // 거리 눈금
    c.fillStyle = 'rgba(255,255,255,.7)'; c.font = `${Math.round(ph * .028)}px Jua`; c.textAlign = 'center'; c.textBaseline = 'middle';
    for (let u = -12; u <= 0; u += 2) {
      c.strokeStyle = 'rgba(255,255,255,.25)'; c.lineWidth = 1;
      poly([proj(u, vmin - .5), proj(u, vmax + .5)]); c.stroke();
      if (u < 0 && cb < .5) { const q = proj(u, vmin - .9); c.globalAlpha = e * (1 - cb * 2); c.fillText(`${100 + u}m`, q[0], q[1]); c.globalAlpha = e; }
    }
    // 결승선 (빛나는 띠)
    c.save(); c.shadowColor = '#ffe14d'; c.shadowBlur = 16;
    c.strokeStyle = '#fff'; c.lineWidth = 4 + 6 * cz;
    poly([proj(0, vmin - .5), proj(0, vmax + .5)]); c.stroke(); c.restore();

    // 궤적 (통통 튀는 호)
    const H2 = S.hist, tp = sm((p.t - .4) / 1.6);
    const nShow = Math.max(2, Math.floor(H2.length * tp));
    const cols = { [ia]: '#ffe14d', [ib]: '#ff7aa8' };
    [ia, ib].forEach(i => {
      const r = S.racers[i];
      const pts = H2.slice(0, nShow).map(h => proj(h[i][0] - L, r.lane, h[i][1] * 1.4));
      if (tp >= 1) pts.push(proj(r.x - L, r.lane, 0));
      c.save(); c.shadowColor = cols[i]; c.shadowBlur = 12;
      c.strokeStyle = cols[i]; c.lineWidth = 4; c.lineJoin = 'round'; poly(pts); c.stroke(); c.restore();
      // 그림자 선 (바닥)
      c.strokeStyle = 'rgba(0,0,0,.25)'; c.lineWidth = 3;
      poly(H2.slice(0, nShow).map(h => proj(h[i][0] - L, r.lane, 0))); c.stroke();
      // 머리: 선수 얼굴
      const last = pts[pts.length - 1];
      const zr = Math.max(1.2, (tp >= 1 ? r.x - L : H2[nShow - 1][i][0] - L) + zc);
      const rr = Math.max(16, (lwF / zr) * .55 * (1 - cb) + ltop * .45 * cb);
      if (tp < 1 || cz < .3) {
        c.globalAlpha = e * (1 - cz / .3 * (tp >= 1 ? 1 : 0));
        Blob.draw(c, last[0], last[1] + rr * .3, rr * .62, r.look, { mood: 'boost' });
        c.globalAlpha = e;
      }
    });

    // 위에서 본 발자국 표시 (선수 맨 앞 위치)
    if (cz > 0) {
      [A, B].forEach(r => {
        const [x, y] = proj(r.x - L, r.lane, 0), win = r === A;
        const rx = Math.max(10, sTop * .12), ry = ltop * .34;
        c.globalAlpha = e * cz;
        c.fillStyle = win ? 'rgba(255,225,77,.9)' : 'rgba(255,122,168,.9)';
        c.beginPath(); c.ellipse(x - rx, y, rx, ry, 0, 0, TAU); c.fill();
        c.lineWidth = 3; c.strokeStyle = '#fff'; c.stroke();
        // 표시 뒤에 작은 선수
        Blob.draw(c, x - rx * 2 - ry * 1.1, y + ry * .9, ry * .9, r.look, { mood: win ? 'boost' : 'dizzy' });
        // 이름
        c.fillStyle = '#fff'; c.font = `${Math.round(ry * .55 + 8)}px Jua`; c.textAlign = 'right'; c.textBaseline = 'middle';
        c.fillText(r.name, x - rx * 2 - ry * 2.3, y);
        c.globalAlpha = e;
      });
    }
    // 차이 표시
    const lockT = sm((p.t - 3.85) / .3);
    if (lockT > 0) {
      const [xb, yb] = proj(B.x - L, B.lane, 0), [xf] = proj(0, B.lane, 0);
      const cm = Math.max(1, Math.round(gapM * 100));
      c.globalAlpha = e * lockT;
      c.fillStyle = 'rgba(255,77,109,.35)'; c.fillRect(xb, yb - ltop * .45, xf - xb, ltop * .9);
      c.strokeStyle = '#ff4d6d'; c.lineWidth = 3;
      c.beginPath(); c.moveTo(xb, yb - ltop * .5); c.lineTo(xb, yb + ltop * .5); c.stroke();
      const label = `${cm}cm 모자라요`, fs = Math.round(Math.max(18, ltop * .3));
      c.font = `${fs}px Jua`; const tw = c.measureText(label).width + fs * 1.2, th = fs * 1.5;
      const lx = xf + 16, ly = yb - th / 2;
      c.fillStyle = '#ff4d6d'; roundRect(lx, ly, tw, th, th / 2); c.fill();
      c.fillStyle = '#fff'; c.textAlign = 'center'; c.fillText(label, lx + tw / 2, ly + th / 2 + 1);
      c.globalAlpha = e;
    }
    // 결과: 통과 / 아깝다
    const vT = sm((p.t - 4.6) / .25);
    if (vT > 0) {
      [A, B].forEach(r => {
        const [x, y] = proj(r.x - L, r.lane, 0), win = r === A;
        const txt = win ? '통과!' : '아깝다!', fs = Math.round(Math.max(22, ltop * .42));
        c.save(); c.globalAlpha = e * vT; c.translate(win ? x + fs * 2 : x - fs * .5, y - ltop * .62); c.scale(1.3 - .3 * vT, 1.3 - .3 * vT);
        c.font = `${fs}px Jua`; c.textAlign = 'center'; c.textBaseline = 'middle';
        c.lineWidth = 6; c.strokeStyle = '#0d1b3d'; c.strokeText(txt, 0, 0);
        c.fillStyle = win ? '#5ff0b0' : '#ff7aa8'; c.fillText(txt, 0, 0);
        c.restore();
      });
      const msg = `판독 결과: ${A.name} 먼저 들어왔어요!`, fs = Math.round(ph * .045);
      c.font = `${fs}px Jua`; const tw = c.measureText(msg).width + fs * 2, th = fs * 1.8;
      c.globalAlpha = e * vT;
      c.fillStyle = 'rgba(255,255,255,.95)'; roundRect(px + pw / 2 - tw / 2, py + ph - th - 18, tw, th, th / 2); c.fill();
      c.fillStyle = '#16305e'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(msg, px + pw / 2, py + ph - th / 2 - 17);
      c.globalAlpha = e;
    }
    // 오른쪽 위 작은 표시
    c.fillStyle = 'rgba(255,255,255,.85)'; c.font = `${Math.round(ph * .035)}px Jua`; c.textAlign = 'right'; c.textBaseline = 'top';
    c.fillText(cb < .5 ? '● 궤적 재생' : cz < .5 ? '● 위에서 보기' : '● 결승선 확대', px + pw - 20, py + 16);
    c.restore(); c.restore();
  }

  // 사진 판독: 결승선 앞 두 선수를 나란히 크게 찍은 사진
  function drawPhoto(p) {
    const e = p.k * p.k * (3 - 2 * p.k);
    c.fillStyle = `rgba(40,28,60,${.45 * e})`; c.fillRect(0, 0, W, H);
    const px = W * .05, py = H * .13, pw = W * .9, ph = H * .78;
    c.save();
    c.globalAlpha = e;
    const s0 = .85 + .15 * e;
    c.translate(W / 2, py + ph / 2); c.scale(s0, s0); c.translate(-W / 2, -(py + ph / 2));
    // 사진 테두리
    c.fillStyle = '#fff'; roundRect(px - 8, py - 8, pw + 16, ph + 16, 22); c.fill();
    c.save(); roundRect(px, py, pw, ph, 16); c.clip();
    // 관중석 띠
    const standH = ph * .17;
    c.fillStyle = '#f6e4c4'; c.fillRect(px, py, pw, standH);
    const hr = standH * .2;
    for (let row = 0; row < 2; row++) for (let x = px + hr * (row ? 2.2 : 1.1); x < px + pw; x += hr * 2.6) {
      const id = Math.round(x) * 3 + row;
      Blob.mini(c, x, py + standH * (row ? .72 : .32) - Math.abs(Math.sin(S.real * 7 + id)) * hr * .25, hr, DATA.colors[Math.floor(sr(id) * DATA.colors.length)]);
    }
    c.fillStyle = '#fff'; c.fillRect(px, py + standH - 6, pw, 6);
    // 트랙
    const ty = py + standH;
    c.fillStyle = '#fddcb6'; c.fillRect(px, ty, pw, ph - standH);
    c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 3; c.setLineDash([40, 22]);
    c.beginPath(); for (let i = 1; i < 6; i++) { const y = ty + (ph - standH) * i / 6; c.moveTo(px, y); c.lineTo(px + pw, y); } c.stroke(); c.setLineDash([]);
    // 결승선
    const fx = px + pw * .52, q = Math.max(14, ph * .045);
    for (let j = 0; j * q < ph - standH; j++) for (let i = 0; i < 2; i++) {
      c.fillStyle = (i + j) % 2 ? '#3d3550' : '#fff'; c.fillRect(fx + i * q, ty + j * q, q, q);
    }
    // 두 선수 (차이가 아주 작으면 더 크게 확대해서)
    const R = ph * .15, real = R * ppm / geo.r;
    const mpp = clamp(R * .9 / Math.max(.005, p.a.x - p.b.x), real, real * 5);
    const XF = fx;                               // 결승선 앞쪽 끝 (선수 맨 앞이 여기에 닿으면 골인)
    const front = r => XF + (r.x - L) * mpp;
    const rk = ranking(), tags = new Map();
    const trackT = ty, trackB = py + ph;

    // 판독기 격자
    const g = clamp((p.t - .3) / .4, 0, 1);
    if (g > 0) {
      c.strokeStyle = `rgba(80,200,255,${.16 * g})`; c.lineWidth = 1;
      c.beginPath();
      for (let x = XF % 36; x < px + pw; x += 36) { c.moveTo(x, trackT); c.lineTo(x, trackB); }
      for (let y = trackT; y < trackB; y += 36) { c.moveTo(px, y); c.lineTo(px + pw, y); }
      c.stroke();
      // 훑고 지나가는 빛 띠
      const sy = trackT + ((p.t * .9) % 1) * (trackB - trackT);
      const gr = c.createLinearGradient(0, sy - 40, 0, sy + 4);
      gr.addColorStop(0, 'rgba(80,200,255,0)'); gr.addColorStop(1, `rgba(80,200,255,${.22 * g})`);
      c.fillStyle = gr; c.fillRect(px, sy - 40, pw, 44);
      // 결승선 빛나는 테두리
      c.save(); c.shadowColor = '#ffe14d'; c.shadowBlur = 18 * g;
      c.strokeStyle = `rgba(255,225,77,${.9 * g})`; c.lineWidth = 4;
      c.strokeRect(fx, trackT, q * 2, trackB - trackT); c.restore();
    }

    // 위아래는 번호 순서대로 (작은 번호가 위). 이긴 쪽이 아래일 수도 있어요
    [p.a, p.b].sort((u, v) => u.lane - v.lane).forEach((r, i) => {
      const gy = ty + (ph - standH) * (i ? .86 : .45);
      const cx = XF + (r.x - L) * mpp - R * Blob.reach(r.look);
      c.fillStyle = 'rgba(150,90,40,.2)'; c.beginPath(); c.ellipse(cx, gy + 2, R * .85, R * .18, 0, 0, TAU); c.fill();
      Blob.draw(c, cx, gy, R, r.look, { mood: r === p.a ? 'boost' : 'dizzy', tilt: .1, crown: false });
      // 이름표 + 등수
      const fs = R * .42, rank = rk.indexOf(r) + 1;
      c.font = `${Math.round(fs)}px Jua`;
      const tw = c.measureText(r.name).width + fs * 2.6, th = fs * 1.6;
      const tx = cx - R * 1.15 - tw, tyy = gy - R * .95 - th / 2;
      c.fillStyle = '#fff'; roundRect(tx, tyy, tw, th, th / 2); c.fill();
      c.lineWidth = 3; c.strokeStyle = '#e9dccb'; c.stroke();
      c.fillStyle = r === p.a ? '#ffb92e' : '#a9b4c9';
      c.beginPath(); c.arc(tx + th / 2, tyy + th / 2, th * .36, 0, TAU); c.fill();
      c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.font = `${Math.round(fs * .8)}px Jua`; c.fillText(rank, tx + th / 2, tyy + th / 2 + 1);
      c.fillStyle = '#3d3550'; c.textAlign = 'left'; c.font = `${Math.round(fs)}px Jua`;
      c.fillText(r.name, tx + th * .95, tyy + th / 2 + 1);
      tags.set(r, { x: tx, y: tyy + th / 2, gy });
    });

    // 골라인 판독 선: 뒤 선수 앞끝까지 선이 훑고 와서 멈춰요
    const xb = front(p.b), xa = front(p.a);
    const sweep = clamp((p.t - .9) / 1.2, 0, 1), se = 1 - Math.pow(1 - sweep, 3);
    if (sweep > 0) {
      const lx = px + pw + (xb - px - pw) * se;
      // 결승선까지 모자란 구간
      if (sweep >= 1) {
        const pulse = .5 + .5 * Math.sin(p.t * 9);
        c.fillStyle = `rgba(255,77,109,${.16 + .1 * pulse})`; c.fillRect(xb, trackT, Math.max(0, XF - xb), trackB - trackT);
        c.strokeStyle = 'rgba(255,77,109,.6)'; c.lineWidth = 2;
        c.beginPath(); for (let y = trackT - (XF - xb); y < trackB; y += 14) { c.moveTo(xb, y); c.lineTo(XF, y + (XF - xb)); } 
        c.save(); c.beginPath(); c.rect(xb, trackT, Math.max(0, XF - xb), trackB - trackT); c.clip(); c.stroke(); c.restore();
      }
      c.save();
      c.shadowColor = sweep >= 1 ? '#ff4d6d' : '#50c8ff'; c.shadowBlur = 16;
      c.strokeStyle = sweep >= 1 ? '#ff4d6d' : '#7fe0ff'; c.lineWidth = 5;
      c.beginPath(); c.moveTo(lx, trackT); c.lineTo(lx, trackB); c.stroke();
      c.strokeStyle = '#fff'; c.lineWidth = 1.6; c.stroke();
      c.restore();
      // 위아래 삼각 표시
      c.fillStyle = sweep >= 1 ? '#ff4d6d' : '#50c8ff';
      [[trackT, 1], [trackB, -1]].forEach(([y, d]) => { c.beginPath(); c.moveTo(lx - 11, y); c.lineTo(lx + 11, y); c.lineTo(lx, y + d * 14); c.closePath(); c.fill(); });
    }
    // 몇 cm 모자랐는지
    const lockT = clamp((p.t - 2.15) / .3, 0, 1);
    if (lockT > 0) {
      const cm = Math.max(1, Math.round((L - p.b.x) * 100));
      const label = `${cm}cm 차이!`, fs = Math.round(R * .34);
      c.font = `${fs}px Jua`; const tw = c.measureText(label).width + fs * 1.2, th = fs * 1.5;
      // 두 선수 사이 높이, 결승선 오른쪽 빈 곳에
      const tb = tags.get(p.b), ta = tags.get(p.a);
      const my = (ta.gy + tb.gy) / 2 - R * .75;
      const lx = XF + q * 2 + R * .5, ly = my - th / 2;
      c.globalAlpha = e * lockT;
      // 모자란 구간 괄호 → 글씨로 이어지는 선
      c.strokeStyle = '#ff4d6d'; c.lineWidth = 3;
      c.beginPath(); c.moveTo(xb, my); c.lineTo(XF + q * 2 + R * .5, my); c.moveTo(xb, my - 8); c.lineTo(xb, my + 8); c.moveTo(XF, my - 8); c.lineTo(XF, my + 8); c.stroke();
      c.fillStyle = '#ff4d6d'; roundRect(lx, ly, tw, th, th / 2); c.fill();
      c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(label, lx + tw / 2, ly + th / 2 + 1);
      c.globalAlpha = e;
    }
    // 판독 결과
    const vT = clamp((p.t - 3.2) / .25, 0, 1);
    if (vT > 0) {
      const pop = vT < 1 ? 1.25 - .25 * vT : 1;
      const mark = (x, y, ok) => {
        c.save(); c.translate(x, y); c.scale(pop, pop);
        c.fillStyle = ok ? '#2fb39e' : '#ff4d6d'; c.beginPath(); c.arc(0, 0, R * .32, 0, TAU); c.fill();
        c.strokeStyle = '#fff'; c.lineWidth = R * .09; c.lineCap = 'round'; c.beginPath();
        if (ok) { c.moveTo(-R * .14, 0); c.lineTo(-R * .03, R * .11); c.lineTo(R * .16, -R * .12); }
        else { c.moveTo(-R * .11, -R * .11); c.lineTo(R * .11, R * .11); c.moveTo(R * .11, -R * .11); c.lineTo(-R * .11, R * .11); }
        c.stroke(); c.restore();
      };
      const ta = tags.get(p.a), tb = tags.get(p.b);
      mark(ta.x - R * .42, ta.y, true); mark(tb.x - R * .42, tb.y, false);
      // 결과 띠 (관중석 위에)
      const msg = `판독 결과: ${p.a.name} 먼저 들어왔어요!`, fs = Math.round(R * .36);
      c.font = `${fs}px Jua`; const tw = c.measureText(msg).width + fs * 2, th = fs * 1.8;
      c.globalAlpha = e * vT;
      c.fillStyle = 'rgba(40,28,60,.9)'; roundRect(px + pw / 2 - tw / 2, py + standH / 2 - th / 2, tw, th, th / 2); c.fill();
      c.fillStyle = '#ffe14d'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(msg, px + pw / 2, py + standH / 2 + 1);
      c.globalAlpha = e;
    }
    c.restore(); c.restore();
  }

  function star(x, y, r) {
    c.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + i * Math.PI / 5, rad = i % 2 ? r * .45 : r;
      c.lineTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad);
    }
    c.closePath(); c.fill();
  }

  function drawGrass(cam) {
    const t = geo.trackB + 6 * sc;
    c.fillStyle = '#9edd7c'; c.fillRect(0, t, W, H - t);
    const sp = 46 * sc, off = cam % (sp * 2);
    c.fillStyle = '#8fd26c';
    for (let x = -off; x < W; x += sp * 2) c.fillRect(x, t, sp, H - t);
    // 꽃
    const fp = 120 * sc, i0 = Math.floor(cam / fp) - 1, i1 = Math.ceil((cam + W) / fp) + 1;
    for (let i = i0; i <= i1; i++) {
      if (sr(i * 1.9) < .45) continue;
      const x = i * fp + sr(i) * fp - cam, y = t + (H - t) * (.35 + sr(i * 2.7) * .45), fr = 3.2 * sc + 1;
      c.fillStyle = ['#fff', '#ffc2d6', '#fff3a8'][i & 1 ? 1 : sr(i * 5) < .5 ? 0 : 2];
      for (let k = 0; k < 5; k++) { const a = k / 5 * TAU; c.beginPath(); c.arc(x + Math.cos(a) * fr, y + Math.sin(a) * fr, fr * .8, 0, TAU); c.fill(); }
      c.fillStyle = '#ffcf3f'; c.beginPath(); c.arc(x, y, fr * .6, 0, TAU); c.fill();
    }
  }

  function drawParts() {
    for (const p of S.parts) {
      const x = sx(p.wx), a = Math.max(0, p.life / p.max);
      if (p.k === 'dust') { c.fillStyle = p.col + (a * .5).toFixed(3) + ')'; c.beginPath(); c.arc(x, p.y, Math.max(.5, p.s), 0, TAU); c.fill(); }
      else { c.globalAlpha = a; c.fillStyle = p.col; star(x, p.y, p.s); c.globalAlpha = 1; }
    }
    for (const p of S.conf) {
      c.save(); c.translate(p.x, p.y); c.rotate(p.rot); c.globalAlpha = Math.min(1, p.life);
      c.fillStyle = p.col; c.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * Math.abs(Math.cos(p.rot * 1.3)) + 1);
      c.restore();
    }
  }

  /* ───────── 조작 ───────── */
  function togglePause(force) {
    if (!S || S.phase === 'end') return;
    S.paused = force != null ? force : !S.paused;
    Sfx.music.pause(S.paused); Sfx.crowd(S.paused ? 0 : S.hype);
    $('#pauseBadge').classList.toggle('on', S.paused);
    $('#rcPause').textContent = S.paused ? '▶' : '⏸';
  }
  function cycleSpeed() {
    if (!S) return;
    S.speed = S.speed === 1 ? 2 : S.speed === 2 ? 3 : 1;
    $('#rcFast').textContent = S.speed === 1 ? '⏩' : '⏩×' + S.speed;
  }
  function more() { if (S) { confetti(60); Sfx.cheer(); } }

  // 시험용: 화면이 가려져 있어도 경기를 앞으로 돌려 볼 때
  function _tick(sec, step = 1 / 30) { for (let t = 0; t < sec && S; t += step) { if (!S.paused) update(step); } if (S) draw(); return S && { phase: S.phase, t: S.t.toFixed(1), fin: S.finished.length }; }

  return { init, start, stop, togglePause, cycleSpeed, more, _tick, _state: () => S, get running() { return !!S; } };
})();

/* 문제 화면 점검 (Playwright): node tests/check-quiz-ui.js [폴더]
 * 2026-12-11 학습지 문제를 넣은 뒤 「문제 칸이 넘치지 않는지」「사람이 직접 입력할 수 있는지」를 본다.
 *  - 문제 종류: 규칙 P1~P9, 같은 값 A6, □ 빼기 B5, 크기 비교, 다른 하나 고르기, 문장제·식 세우기(덧뺄셈 1·2)
 *  - 난이도 5개 × 준비 칸·보너스 창 × 처음·틀린 뒤 × 화면 크기 4개
 *  1) 단추·글·그림이 칸(창)과 화면 밖으로 나가지 않는지, 단추가 가려지지 않는지
 *  2) 실제 마우스로 정답을 눌러(보기) 또는 숫자 자판을 하나씩 눌러 「확인」해서 정답으로 받아들여지는지
 *  3) 숫자 자판은 키보드(숫자·Enter)로도 되는지 */
const path = require('path');
const { chromium } = require('playwright');
const DIR = process.argv[2] || path.join(__dirname, '..');
const CASES = [
  ...['P1', 'P2', 'P3', 'P4', 'P5', 'P6', 'P7', 'P8', 'P9'].map(t => ({ name: '규칙 ' + t, stage: 11, pat: t })),
  { name: '같은 값 A6', stage: 2, math: 'A6' },
  { name: '□ 빼기 B5', stage: 5, math: 'B5' },
  { name: '크기 비교(1)', stage: 1, extra: 'cmp' }, { name: '크기 비교(2·10칸판)', stage: 4, extra: 'cmp' }, { name: '크기 비교(2·자판판)', stage: 5, extra: 'cmp' },
  { name: '다른 하나(1)', stage: 1, extra: 'odd' }, { name: '다른 하나(2)', stage: 4, extra: 'odd' },
  { name: '문장제(1)', stage: 2, word: 'story' }, { name: '식 세우기(1)', stage: 2, word: 'setup' },
  { name: '문장제(2)', stage: 5, word: 'story' }, { name: '식 세우기(2)', stage: 4, word: 'setup' }
];
const DIFFS = ['easy', 'normal', 'hard', 'veryhard', 'disaster'];
const SIZES = [[1280, 720], [1024, 768], [800, 600], [844, 390]];

(async () => {
  const b = await chromium.launch();
  let bad = 0, total = 0, inputBad = 0, inputN = 0, keyN = 0, keyBad = 0; const seen = {}, cat = {};
  for (const [vw, vh] of SIZES) {
    const pg = await b.newPage({ viewport: { width: vw, height: vh } });
    const errs = []; pg.on('pageerror', e => errs.push(e.message));
    await pg.goto('file://' + DIR + '/index.html?dev=1'); await pg.waitForTimeout(500);
    await pg.evaluate(() => { window.__pm = G.PatternGen.make; window.__mm = G.MathGen.make; document.getElementById('rotate-ok') && document.getElementById('rotate-ok').click(); });
    for (const diff of DIFFS) for (const cs of CASES) for (const ctx of ['prep', 'bubble']) for (let rep = 0; rep < (process.env.REPS ? +process.env.REPS : 3); rep++) {
      // 문제 띄우기
      await pg.evaluate(([cs, diff, ctx]) => {
        const T = G.UI._test, A = G.UI.state, C = G.CONFIG;
        G.PatternGen.make = cs.pat ? () => window.__pm([cs.pat]) : window.__pm;
        G.MathGen.make = cs.math ? (types, n) => window.__mm([cs.math], n) : window.__mm;
        C.extraKinds = { cmp: cs.extra === 'cmp' ? 1 : 0, odd: cs.extra === 'odd' ? 1 : 0 };
        const o = document.getElementById('overlay'); o.textContent = ''; o.classList.add('hidden');
        T.startStage(cs.stage, 'mage', diff); T.goPrep('prep');
        A.B.diff = Object.assign({}, A.B.diff, { word: cs.word ? { story: cs.word === 'story' ? 1 : 0, setup: cs.word === 'setup' ? 1 : 0 } : null });
        document.getElementById('toast').classList.add('hidden');
        if (ctx === 'bubble') T.bubbleQuiz(); else { A.quiz.p = null; A.quiz.left = 5; T.renderQuiz(document.getElementById('prep-math'), A.quiz); }
      }, [cs, diff, ctx]);
      const boxSel = ctx === 'bubble' ? '#overlay .math-panel' : '#prep-math';
      for (const state of (process.env.ONLYWRONG ? ['틀린 뒤', '두 번 틀린 뒤'] : ['처음', '틀린 뒤', '두 번 틀린 뒤'])) {
        if (state !== '처음') {
          const wrongDone = await pg.evaluate(([sel, ctx]) => {
            const box = document.querySelector(sel); if (!box) return false;
            const w = [...box.querySelectorAll('.choice')].find(x => !x.dataset.right && !x.disabled);
            if (w) { w.click(); return true; }
            const q = (ctx === 'bubble' ? G.UI.state.bubbleQ : G.UI.state.quiz), keys = [...box.querySelectorAll('.key')];
            if (!keys.length || !q.p) return false;
            const d = String((+q.p.answer + 1) % 10), kd = keys.find(k => k.textContent === d); if (!kd) return 'nokey:' + q.p.answer;
            kd.click(); keys.find(k => k.textContent === '확인').click(); return true;
          }, [boxSel, ctx]);
          if (typeof wrongDone === 'string') { bad++; seen[[vw + 'x' + vh, diff, cs.name, ctx].join(' ') + ' | 자판으로 쓸 수 없는 답 ' + wrongDone] = 1; continue; }
          if (!wrongDone) continue;
          await pg.waitForTimeout(40);
        }
        const res = await pg.evaluate(([sel, ctx]) => {
          const box = document.querySelector(sel); if (!box) return { out: ['문제 칸 없음'] };
          const area = (ctx === 'bubble' ? document.querySelector('#overlay .dialog') : box).getBoundingClientRect(), out = [];
          const inside = r => r.left >= area.left - 1 && r.right <= area.right + 1 && r.top >= area.top - 1 && r.bottom <= area.bottom + 1 && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1 && r.left >= -1 && r.top >= -1;
          box.querySelectorAll('button, .q-text, .q-ask, .q-story, .pt-row, .pt-grid, .q-pic, .pt-legend, .hint-box, .q-msg').forEach(el => {
            const r = el.getBoundingClientRect(); if (!r.width || !r.height) return;
            let hit = true;
            if (el.tagName === 'BUTTON' && !el.disabled) { const h = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); hit = !!h && (h === el || el.contains(h)); }
            const clip = el.scrollWidth > el.clientWidth + 2 && getComputedStyle(el).overflow !== 'visible';
            const wide = el.classList.contains('q-text') && el.scrollWidth > el.clientWidth + 2;   // 한 줄 식이 칸보다 김
            if (!inside(r) || !hit || clip || wide) out.push((el.className || el.tagName).split(' ')[0] + ' "' + el.textContent.slice(0, 10) + '"' + (inside(r) ? '' : ' 밖') + (hit ? '' : ' 가림') + (clip || wide ? ' 잘림' : ''));
          });
          // 2026-12-11 겹침·글자 잘림: 해설·안내·문제·보기·자판이 서로 겹치지 않는지, 해설 글이 상자 안에 다 보이는지
          const blocks = [...box.querySelectorAll('.hint-box, .choices, .keypad, .q-msg, .q-ask, .q-text, .q-story, .pt-row, .pt-grid, .pt-legend, .q-pic, .q-label, .q-ans-line, .ans-side')]
            .filter(el => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && (el.textContent.trim() || el.children.length) && !el.closest('.hint-box') !== false; });
          const tops = blocks.filter(el => !blocks.some(o => o !== el && o.contains(el)));
          for (let i = 0; i < tops.length; i++) for (let j = i + 1; j < tops.length; j++) {
            const r1 = tops[i].getBoundingClientRect(), r2 = tops[j].getBoundingClientRect();
            const ix = Math.min(r1.right, r2.right) - Math.max(r1.left, r2.left), iy = Math.min(r1.bottom, r2.bottom) - Math.max(r1.top, r2.top);
            if (ix > 3 && iy > 3) out.push(tops[i].className.split(' ')[0] + '↔' + tops[j].className.split(' ')[0] + ' 겹침');
          }
          box.querySelectorAll('.hint-box, .q-msg, .pt-hint-t').forEach(el => {
            if (el.scrollHeight > el.clientHeight + 2 || el.scrollWidth > el.clientWidth + 2) out.push(el.className.split(' ')[0] + ' 글자 잘림');
            // 글 줄마다 가운데를 눌러 보아 다른 것에 가려지지 않았는지
            const rg = document.createRange(); rg.selectNodeContents(el);
            [...rg.getClientRects()].forEach(lr => { if (lr.width < 4) return; const h = document.elementFromPoint(lr.left + lr.width / 2, lr.top + lr.height / 2); if (h && !el.contains(h) && !h.contains(el)) out.push(el.className.split(' ')[0] + ' 글 가림(' + (h.className || h.tagName).toString().split(' ')[0] + ')'); });
          });
          const q = ctx === 'bubble' ? G.UI.state.bubbleQ : G.UI.state.quiz;
          return { out, kind: q.p && (q.p.kind || q.p.type || (q.p.cmp ? 'cmp' : '')) };
        }, [boxSel, ctx]);
        total++;
        if (res.out.length) { bad++; cat[cs.name + ' · ' + (ctx === 'bubble' ? '보너스 창' : '준비 칸') + ' · ' + (['hard', 'veryhard', 'disaster'].indexOf(diff) >= 0 ? '자판' : '보기')] = (cat[cs.name + ' · ' + (ctx === 'bubble' ? '보너스 창' : '준비 칸') + ' · ' + (['hard', 'veryhard', 'disaster'].indexOf(diff) >= 0 ? '자판' : '보기')] || 0) + 1; const k = [vw + 'x' + vh, diff, cs.name, res.kind, ctx, state].join(' ') + ' | ' + res.out.slice(0, 3).join(' / '); if (!seen[k]) seen[k] = 1; }
        // 직접 입력: 처음 상태 하나에서만 (실제 마우스로)
        if (state === '처음' && rep === 0 && !process.env.NOINPUT) {
          const plan = await pg.evaluate(([sel, ctx]) => {
            const box = document.querySelector(sel), q = (ctx === 'bubble' ? G.UI.state.bubbleQ : G.UI.state.quiz), p = q.p;
            const ctr = el => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
            const right = box.querySelector('[data-right]');
            if (right) return { clicks: [ctr(right)], correct0: G.UI.state.run.correct };
            const keys = [...box.querySelectorAll('.key')]; if (!keys.length) return null;
            const col = box.classList.contains('fmt-column');
            let ds = String(p.answer).split(''); if (col) ds = ds.reverse();
            if (ds.some(d => !keys.find(k => k.textContent === d))) return { cannot: '자판으로 쓸 수 없는 답 「' + p.answer + '」 (' + (p.kind || p.type) + ')' };
            return { clicks: ds.map(d => ctr(keys.find(k => k.textContent === d))).concat([ctr(keys.find(k => k.textContent === '확인'))]), digits: ds, correct0: G.UI.state.run.correct, keypad: true };
          }, [boxSel, ctx]);
          if (plan && plan.cannot) { inputN++; inputBad++; seen[[vw + 'x' + vh, diff, cs.name, ctx].join(' ') + ' | ' + plan.cannot] = 1; }
          else if (plan) {
            inputN++;
            for (const [x, y] of plan.clicks) { await pg.mouse.click(x, y); await pg.waitForTimeout(30); }
            const ok = await pg.evaluate((c0) => G.UI.state.run.correct === c0 + 1, plan.correct0);
            if (!ok) { inputBad++; seen[[vw + 'x' + vh, diff, cs.name, ctx].join(' ') + ' | 마우스로 정답을 눌렀는데 정답 처리 안 됨'] = 1; }
            // 키보드: 숫자 자판 문제를 하나 더 띄워 숫자·Enter 로
            if (plan.keypad && ctx === 'prep') {
              await pg.waitForTimeout(700);
              const p2 = await pg.evaluate(() => { const A = G.UI.state; A.quiz.p = null; A.quiz.left = 5; G.UI._test.renderQuiz(document.getElementById('prep-math'), A.quiz); const box = document.getElementById('prep-math'); return box.querySelector('.keypad') ? { a: String(A.quiz.p.answer), col: box.classList.contains('fmt-column'), c0: A.run.correct } : null; });
              if (p2) {
                keyN++;
                const ds = p2.col ? p2.a.split('').reverse() : p2.a.split('');
                for (const d of ds) await pg.keyboard.press(d);
                await pg.keyboard.press('Enter');
                const ok2 = await pg.evaluate((c0) => G.UI.state.run.correct === c0 + 1, p2.c0);
                if (!ok2) { keyBad++; seen[[vw + 'x' + vh, diff, cs.name].join(' ') + ' | 키보드 입력이 정답 처리 안 됨'] = 1; }
              }
            }
            await pg.waitForTimeout(700);
          }
        }
      }
    }
    if (errs.length) { console.log('오류', vw, errs.slice(0, 3)); bad++; }
    await pg.close();
  }
  Object.keys(seen).slice(0, 40).forEach(k => console.log('  ' + k));
  Object.keys(cat).sort((x, y) => cat[y] - cat[x]).forEach(k => console.log('  [종류별] ' + k + ' : ' + cat[k] + '개'));
  console.log('문제 화면 ' + total + '개 중 넘침·가림 ' + bad + '개');
  console.log('마우스로 직접 풀기 ' + inputN + '번 중 실패 ' + inputBad + '번, 키보드 입력 ' + keyN + '번 중 실패 ' + keyBad + '번');
  await b.close(); process.exit(bad || inputBad || keyBad ? 1 : 0);
})();

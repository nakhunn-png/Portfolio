/* 규칙 찾기 문제 화면 점검 (Playwright): node tests/check-pattern-ui.js
 * 유형 P1~P5 × 난이도 5개 × (준비 칸, 보너스 창) × (처음, 틀린 뒤) × 화면 크기 3개에서 단추·칸이 칸/창 밖으로 나가거나 가려지지 않는지 본다. */
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const sizes = [[1280, 720], [1024, 768], [800, 600]];
  let bad = 0, total = 0; const seen = {};
  for (const [vw, vh] of sizes) {
    const pg = await b.newPage({ viewport: { width: vw, height: vh } });
    const errs = []; pg.on('pageerror', e => errs.push(e.message));
    await pg.goto('file://' + (process.argv[2] || require('path').join(__dirname, '..')) + '/index.html?dev=1'); await pg.waitForTimeout(600);
    for (const diff of ['easy', 'normal', 'hard', 'veryhard', 'disaster']) {
      for (const t of ['P1', 'P2', 'P3', 'P4', 'P5']) {
        for (const ctx of ['prep', 'bubble']) {
          for (let rep = 0; rep < 6; rep++) {
            for (const wrong of [false, true]) {
              const res = await pg.evaluate(async ([diff, t, ctx, wrong]) => {
                if (!window.__o) window.__o = G.PatternGen.make;
                G.PatternGen.make = () => window.__o([t]);
                const T = G.UI._test, A = G.UI.state;
                document.querySelectorAll('#overlay').forEach(o => { o.innerHTML = ''; o.classList.add('hidden'); });
                T.startStage(11, 'mage', diff); T.goPrep('prep');
                let box = document.getElementById('prep-math');
                if (ctx === 'bubble') { T.bubbleQuiz(); box = document.querySelector('#overlay .math-panel'); }
                else { A.quiz.p = null; T.renderQuiz(box, A.quiz); }
                const p = (ctx === 'bubble' ? A.bubbleQ : A.quiz).p;
                if (wrong) {
                  const ch = [...box.querySelectorAll('.choice')].find(x => !x.dataset.right);
                  if (ch) ch.click();
                  else { const keys = [...box.querySelectorAll('.key')]; const d = String((p.answer + 1) % 10); keys.find(k => k.textContent === d).click(); keys.find(k => k.textContent === '확인').click(); }
                  await new Promise(r => setTimeout(r, 50));
                }
                const pr = box.getBoundingClientRect(), out = [];
                const area = (ctx === 'bubble' ? document.querySelector('#overlay .dialog') : box).getBoundingClientRect();
                [...box.querySelectorAll('button, .pt-cell, .pt-grid, .q-ask')].forEach(el => {
                  const r = el.getBoundingClientRect(); if (!r.width) return;
                  const inside = r.left >= area.left - 1 && r.right <= area.right + 1 && r.top >= area.top - 1 && r.bottom <= area.bottom + 1 && r.right <= innerWidth && r.bottom <= innerHeight;
                  let hit = true;
                  if (el.tagName === 'BUTTON' && !el.disabled) { const h = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); hit = !!h && (h === el || el.contains(h)); }
                  if (!inside || !hit) out.push((el.className || el.tagName) + ' "' + el.textContent.slice(0, 8) + '" ' + (inside ? '' : 'OUT ') + (hit ? '' : 'BLOCKED'));
                });
                return { out, kind: p.kind, fmt: box.className };
              }, [diff, t, ctx, wrong]);
              total++;
              if (res.out.length) { bad++; const key = [vw, diff, t, res.kind, ctx, wrong ? '틀림' : '처음'].join(' ') + ' | ' + res.out.slice(0, 3).join(' / '); seen[key] = 1; }
            }
          }
        }
      }
    }
    if (errs.length) console.log('errors', vw, errs.slice(0, 3));
    await pg.close();
  }
  Object.keys(seen).slice(0, 60).forEach(k => console.log(k));
  console.log('문제 칸 ' + total + '개 중 넘침·가림 ' + bad + '개'); await b.close(); process.exit(bad ? 1 : 0);
})();

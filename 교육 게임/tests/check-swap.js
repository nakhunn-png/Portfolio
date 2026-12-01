/* 출전 칸 자리 바꾸기 점검 (Playwright): node tests/check-swap.js
 * 마우스·손가락으로 준비 화면(누르기 두 번, 끌어 놓기)과 전투(끌어 놓기, 누르기 두 번) 자리 바꾸기가 되는지 본다. */
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  let fails = 0;
  for (const mode of ['mouse', 'touch']) {
    const ctx = await b.newContext({ viewport: { width: 1180, height: 820 }, hasTouch: mode === 'touch', isMobile: mode === 'touch' });
    const pg = await ctx.newPage(); const cdp = await ctx.newCDPSession(pg);
    const errs = []; pg.on('pageerror', e => errs.push(e.message));
    await pg.goto('file://' + (process.argv[2] || require('path').join(__dirname, '..')) + '/index.html'); await pg.waitForTimeout(600);
    async function down(x, y) { if (mode === 'touch') await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] }); else { await pg.mouse.move(x, y); await pg.mouse.down(); } }
    async function move(x, y) { if (mode === 'touch') await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y }] }); else await pg.mouse.move(x, y); }
    async function up() { if (mode === 'touch') await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); else await pg.mouse.up(); }
    async function tap(x, y) { await down(x, y); await pg.waitForTimeout(50); await up(); await pg.waitForTimeout(150); }
    async function drag(a, c) { await down(a[0], a[1]); for (let i = 1; i <= 10; i++) { await move(a[0] + (c[0] - a[0]) * i / 10, a[1] + (c[1] - a[1]) * i / 10); await pg.waitForTimeout(16); } await up(); await pg.waitForTimeout(150); }
    function check(name, ok, info) { console.log((ok ? '통과' : '실패') + '  ' + mode + '  ' + name + '  ' + info); if (!ok) fails++; }
    await pg.evaluate(() => {
      const T = G.UI._test, A = G.UI.state; const k = G.CONFIG.onlyStages; G.CONFIG.onlyStages = null;
      T.startStage(11, 'mage', 'normal'); G.CONFIG.onlyStages = k; T.goPrep('prep'); A.run.coins = 90;
      document.getElementById('btn-draw-all').click();
      const o = document.getElementById('overlay'); o.textContent = ''; o.classList.add('hidden');
    });
    await pg.waitForTimeout(300);
    const centers = async () => (await pg.$$eval('#lineup > .mini', els => els.map(e => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })));
    const slots = () => pg.evaluate(() => G.UI.state.run.slots.slice());
    let c = await centers(), s0 = await slots();
    await tap(...c[0]); await tap(...c[4]);
    let s1 = await slots(); check('준비 누르기 두 번', s1[4] === s0[0] && s1[0] === s0[4], JSON.stringify(s0) + ' -> ' + JSON.stringify(s1));
    c = await centers();
    await drag(c[4], c[6]);
    let s2 = await slots(); check('준비 끌어 놓기', s2[6] === s1[4] && s2[4] === s1[6], JSON.stringify(s1) + ' -> ' + JSON.stringify(s2));
    await pg.evaluate(() => { G.UI._test.startBattle(); G.UI._test.tick(2); });
    const P = (i) => pg.evaluate((i) => { const B = G.UI.state.B, r = document.getElementById('game').getBoundingClientRect(), s = G.UI.state.scale; const t = B.slots[i]; return [r.left + t.x * s, r.top + (t.y - 30) * s]; }, i);
    const where = () => pg.evaluate(() => G.UI.state.B.units.map(u => u.slot).sort());
    const occ = async () => (await where());
    let w0 = await occ(), from = w0[0], empty = [0, 1, 2, 3, 4, 5, 6, 7].find(i => w0.indexOf(i) < 0);
    await drag(await P(from), await P(empty));
    let w1 = await occ(); check('전투 끌어 놓기', w1.indexOf(empty) >= 0 && w1.indexOf(from) < 0, from + '->' + empty + ' ' + JSON.stringify(w1));
    from = empty; empty = [0, 1, 2, 3, 4, 5, 6, 7].find(i => w1.indexOf(i) < 0);
    await tap(...await P(from)); const sel = await pg.evaluate(() => G.UI.state.B.selSlot); await tap(...await P(empty));
    let w2 = await occ(); check('전투 누르기 두 번(빈 칸)', sel === from && w2.indexOf(empty) >= 0 && w2.indexOf(from) < 0, from + '->' + empty + ' 고름 ' + sel + ' ' + JSON.stringify(w2));
    const ids = () => pg.evaluate(() => { const o = {}; G.UI.state.B.units.forEach(u => o[u.slot] = u.id); return o; });
    if (w2.length >= 2) {
      const a = w2[0], bb = w2[1], i0 = await ids();
      await tap(...await P(a)); await tap(...await P(bb));
      const i1 = await ids(); check('전투 누르기 두 번(친구끼리)', i1[a] === i0[bb] && i1[bb] === i0[a], a + '<->' + bb);
    }
    const lu = await pg.evaluate(() => JSON.stringify(G.UI.state.run.slots)); console.log('   출전 칸 기록', lu, errs.join(' ') || 'no errors');
    await ctx.close();
  }
  console.log(fails ? '자리 바꾸기 실패 ' + fails + '건' : '자리 바꾸기 모두 통과'); await b.close(); process.exit(fails ? 1 : 0);
})();

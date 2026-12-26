// Run with the dev server up (npm run dev), then: npm run test:e2e
// The Overview plans with what's left after the Summary, and adding a plan
// doesn't re-plan the list.
const { chromium } = require('playwright');
const BASE = process.env.BASE_URL || 'http://localhost:5173/';
const res = []; const check = (n, ok, x = '') => res.push((ok ? 'PASS ' : 'FAIL ') + n + (x !== '' ? '  [' + x + ']' : ''));
// The Overview's leave periods live in a dropdown on desktop: open it if it's closed (phones show them already).
const periods = async pg => { const n = pg.getByRole('navigation', { name: 'Leave periods' }); const t = pg.getByRole('button', { name: /^Leave period:/ }); if (!(await n.count()) && (await t.count())) await t.click(); return n; };

(async () => {
  const b = await chromium.launch(); const errors = [];
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  p.on('pageerror', e => errors.push(e.message));
  await p.addInitScript(() => { localStorage.setItem('stretchmyleave.welcomeSeen', '1'); localStorage.setItem('stretchmyleave.calendarTourSeen', '1'); localStorage.setItem('stretchmyleave.panelCollapsed', 'false') });
  await p.goto(BASE); await p.evaluate(() => { localStorage.removeItem('stretchmyleave.desktopBreaks'); localStorage.removeItem('stretchmyleave.settings') }); await p.reload();
  // Step 2's leave card: the limit is its dropdown; then pick that many leave days if the number can be picked.
  const pickLimit = async n => {
    await p.locator('#overview-limit').selectOption(String(n));
    const r = p.getByRole('radiogroup', { name: 'Leave days to plan' }).getByRole('radio', { name: new RegExp(`^${n}( |$)`) });
    if (await r.isEnabled()) await r.click();
  };
  // Leave used by the plan: the "leave days" tile in Details.
  const planLeave = async () => {
    await p.locator('[data-tour=panel]').getByRole('tab', { name: 'Details' }).click();
    const t = await p.locator('[data-tour=panel]').innerText();
    const m = t.match(/(\d+)\s*\n\s*leave days/);
    return m ? Number(m[1]) : 0;
  };
  const rows = async () => (await p.getByRole('article').innerText()).replace(/Add to summary \(\d+\)|Added ✓/, '');

  await pickLimit(6);
  await (await periods(p)).getByRole('button', { name: /^Christmas/ }).click();
  // Christmas starts with nothing ticked: pick the first row.
  await p.getByRole('table', { name: 'Options to pick from' }).locator('input:not(:disabled)').first().check(); 
  const used = await planLeave();
  check('nothing in the Summary: plan uses up to the limit (6)', used > 0 && used <= 6, String(used));
  const before = await rows();
  await p.getByRole('button', { name: /Add to summary/ }).click(); await p.waitForTimeout(200);
  const after = await rows();
  check('after Add, the list stays the same', before === after);
  check('after Add, it shows Added ✓', (await p.getByRole('button', { name: 'Added ✓' }).count()) === 1);

  await pickLimit(10);
  await (await periods(p)).getByRole('button', { name: /^School holidays/ }).click();
  // Snap to what's left (you can also pick more; Add then waits).
  await p.getByRole('button', { name: /^Snap to/ }).click();
  const used2 = await planLeave();
  check('another period plans with what\'s left (10 − ' + used + ')', used2 > 0 && used2 <= 10 - used, used2 + ' ≤ ' + (10 - used));
  const note = await p.locator('[data-tour=limit]').innerText();
  check('the leave card shows what\'s left and a Snap button', /\d+ left · \d+ used/.test(note) && /Snap to \d+/.test(note), note.replace(/\n/g, ' '));
  // Past what's left you can still pick: amber, a prompt, and Add waits.
  await p.getByRole('radiogroup', { name: 'Leave days to plan' }).getByRole('radio', { name: /^10/ }).click();
  const over = await p.locator('[data-tour=limit]').innerText();
  check('picking past what\'s left: allowed, with the over prompt', /more leave days? than you have left/.test(over), over.replace(/\n/g, ' '));
  check('…and Add to summary waits', await p.getByRole('button', { name: /^Add to summary/ }).isDisabled());

  // Limit down to what's in the Summary: nothing left.
  await pickLimit(used);
  await (await periods(p)).getByRole('button', { name: /^Easter/ }).click();
  const msg = await p.getByRole('article').innerText();
  const card0 = await p.locator('[data-tour=limit]').innerText();
  check('nothing left: None left, Snap greyed, still explorable', /None left/.test(card0) && await p.getByRole('button', { name: 'No days left' }).isDisabled() && msg.length > 0, card0.replace(/\n/g, ' '));
  check('no errors', errors.length === 0, errors.join(' | '));
  console.log(res.join('\n')); if (res.some(r => r.startsWith('FAIL'))) process.exitCode = 1;
  await b.close();
})();

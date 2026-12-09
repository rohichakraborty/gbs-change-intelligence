// Workflow navigation (phases, page numbers, previous/next) and matrix Rationale tabs
// with links back to the Change Library. Usage: npm run build && npm run preview, then
// node e2e/navigation-rationale.e2e.cjs
const { chromium } = require('playwright');
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1500, height: 950 } });
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto('http://localhost:4173/#engagement-setup'); await p.waitForSelector('.page-title');
  const rail = await p.locator('.rail').innerText();
  ok(/Phase 1[\s\S]*Identify & Project Setup[\s\S]*Engagement Setup[\s\S]*Change Identification[\s\S]*Stakeholder Register[\s\S]*Phase 2[\s\S]*Deliverables[\s\S]*Impact Assessment/i.test(rail), 'rail: Phase 1 (setup pages) then Phase 2 Deliverables starting at Impact Assessment');
  ok((await p.locator('.rail .pg-num').count()) === 13, 'rail: 13 numbered pages');
  ok(/Page 1 of 13/.test(await p.locator('.eyebrow').first().innerText()), 'page header shows Page 1 of 13');
  await p.locator('.page-foot button', { hasText: 'Change Identification' }).click(); await p.waitForTimeout(300);
  ok(/Page 2 of 13/.test(await p.locator('.eyebrow').first().innerText()), 'Next goes to page 2');
  await p.locator('.rail-item', { hasText: 'Stakeholder Register' }).click(); await p.waitForTimeout(300);
  ok((await p.locator('.page-foot button', { hasText: 'starts Phase 2' }).count()) === 1, 'page 3 Next is marked as starting Phase 2');

  await p.locator('.rail-item', { hasText: 'Audience Matrix' }).click(); await p.waitForTimeout(400);
  const gen = p.locator('button', { hasText: 'Generate audience recommendations' }); if (await gen.count()) { await gen.click(); await p.waitForTimeout(400); }
  ok(/Being communicated to/i.test(await p.locator('table.mx thead').innerText()), 'audience matrix columns labelled "Being communicated to"');
  for (const [page, tabText] of [['Impact Assessment', 'Rationale'], ['Audience Matrix', 'Rationale'], ['Communicator Matrix', 'Rationale'], ['Channel Matrix', 'Rationale']]) {
    await p.locator('.rail-item', { hasText: page }).click(); await p.waitForTimeout(400);
    await p.locator('.tabs button', { hasText: tabText }).first().click(); await p.waitForTimeout(300);
    const rows = await p.locator('.rationale tbody tr:not(.grp-row)').count();
    ok(rows > 0 && (await p.locator('.rationale .chg-link').count()) > 0, `${page}: Rationale tab lists ${rows} cells with change links`);
  }
  await p.locator('.rail-item', { hasText: 'Impact Assessment' }).click(); await p.waitForTimeout(300);
  await p.locator('.rail-item', { hasText: 'Milestone Planner' }).click(); await p.waitForTimeout(300);
  await p.locator('.rail-item', { hasText: 'Impact Assessment' }).click(); await p.waitForTimeout(300);
  ok(/Rationale/.test(await p.locator('.tabs button[aria-selected=true]').first().innerText()), 'Rationale tab is remembered when returning to the page');
  const link = p.locator('.rationale .chg-links .chg-link').first();
  const code = (await link.locator('.mono').innerText()).trim();
  await link.click(); await p.waitForTimeout(800);
  ok((await p.locator('.page-title').innerText()) === 'Change Identification' && (await p.locator('.lib-item.focus').count()) === 1, `change link ${code} opens the Change Library with the template focused`);
  await p.locator('.inspector button', { hasText: 'Edit rules in Library maintenance' }).click(); await p.waitForTimeout(400);
  ok((await p.locator('.section h3', { hasText: '—' }).count()) >= 1, 'template details link opens the template in Library maintenance');
  ok(errs.length === 0, 'no page errors' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await b.close();
})();

// Browser test of the whole workflow against the production build. Run `npm run build` first.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright';
import { startFake } from './fake-gemini.mjs';

const fake = await startFake(4010);
const app = spawn('node_modules/.bin/next', ['start', '-p', '3100'], {
  env: { ...process.env, GEMINI_API_KEY: 'test-key', GEMINI_BASE_URL: 'http://127.0.0.1:4010' }, stdio: 'ignore',
});
const url = 'http://localhost:3100';
mkdirSync('screenshots', { recursive: true });
let browser;
try {
  for (let i = 0; ; i++) {
    if (await fetch(url).then((r) => r.ok, () => false)) break;
    assert(i < 100, 'server did not start');
    await new Promise((r) => setTimeout(r, 200));
  }
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
  const step = (name) => console.log('PASS', name);
  for (const [name, viewport] of [['large', { width: 1920, height: 1080 }], ['desktop', { width: 1280, height: 800 }], ['tablet', { width: 820, height: 1180 }], ['mobile', { width: 375, height: 800 }]]) {
    const context = await browser.newContext({ viewport, permissions: ['clipboard-read', 'clipboard-write'] });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('dialog', (d) => d.accept());
    const clipboard = () => page.evaluate(() => navigator.clipboard.readText());
    const analyse = page.getByRole('button', { name: 'Analyse Request' });
    const input = page.getByLabel('Project request');
    await page.goto(url, { waitUntil: 'networkidle' });
    const noOverflow = async (where) => {
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      assert(overflow <= 0, `${where}: horizontal overflow ${overflow}px`);
    };
    const cta = page.getByRole('button', { name: 'Create Your First Brief' }).first();
    assert(await cta.isVisible());
    await page.screenshot({ path: `screenshots/${name}-intro.png` });
    await page.getByRole('button', { name: 'Skip intro animation' }).click();
    assert.equal(await page.getByTestId('intro').count(), 0);
    await page.screenshot({ path: `screenshots/${name}-start.png` });
    step(`${name}: intro can be skipped, call to action available at once`);

    await page.getByRole('button', { name: 'Analysis', exact: true }).click();
    await page.getByRole('img', { name: /splits into/ }).waitFor();
    await page.getByRole('slider').fill('20');
    await page.getByRole('button', { name: 'Client questions' }).click();
    await page.getByText('What date must the store be live?').waitFor();
    await page.getByRole('link', { name: 'Explore the Experience' }).click();
    for (let y = 0; y < await page.evaluate(() => document.body.scrollHeight); y += 500) {
      await page.evaluate((top) => window.scrollTo({ top, behavior: 'instant' }), y);
      await page.waitForTimeout(60);
    }
    await page.waitForTimeout(900);
    assert.equal(await page.locator('[data-reveal="wait"]').count(), 0);
    await noOverflow('landing');
    assert((await page.getByTestId('stream').locator('path').first().getAttribute('d')).length > 50);
    const plate = page.getByTestId('plate');
    await plate.evaluate((el) => {
      const s = el.closest('section');
      window.scrollTo({ top: s.getBoundingClientRect().top + window.scrollY + (s.offsetHeight - innerHeight) / 2, behavior: 'instant' });
    });
    await page.waitForTimeout(300);
    assert(await plate.isVisible());
    await page.screenshot({ path: `screenshots/${name}-plate.png` });
    step(`${name}: light stream drawn and plate opens`);
    await page.screenshot({ path: `screenshots/${name}-landing.png`, fullPage: true });
    step(`${name}: preview, slider, output tabs and scroll story`);

    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
    await cta.click();
    await input.waitFor();
    await page.screenshot({ path: `screenshots/${name}-workspace.png` });

    await analyse.click();
    await page.getByRole('alert').filter({ hasText: 'Paste a project request' }).waitFor();
    step(`${name}: empty input is rejected`);

    await page.getByRole('button', { name: 'Business website' }).click();
    assert.match(await input.inputValue(), /modern website/);
    await analyse.click();
    await page.getByRole('button', { name: 'Analysing…' }).waitFor();
    await page.getByRole('button', { name: 'Cancel analysis' }).waitFor();
    await page.waitForTimeout(500);
    await page.screenshot({ path: `screenshots/${name}-loading.png` });
    await page.getByRole('region', { name: 'Confirmed requirements' }).waitFor();
    step(`${name}: sample, loading state and results`);

    const confirmed = await page.getByRole('region', { name: 'Confirmed requirements' }).innerText();
    assert(!confirmed.includes('Online payments'));
    assert((await page.getByRole('region', { name: 'Unverified findings' }).innerText()).includes('Online payments'));
    step(`${name}: unsupported finding is kept out of Confirmed`);

    await page.getByRole('button', { name: '“finish it quickly”' }).click();
    assert.equal(await page.locator('mark').innerText(), 'finish it quickly');
    step(`${name}: quotation highlights in the request`);

    await page.getByRole('checkbox', { name: 'Contact form' }).check();
    assert.match(await page.getByLabel('6. Deliverables checklist', { exact: true }).inputValue(), /\[x\] Contact form/);
    await page.getByLabel('1. Project overview').fill('My edited overview');
    await page.getByText('1 section edited').waitFor();
    await page.getByRole('button', { name: 'Copy entire brief' }).click();
    const all = await clipboard();
    assert(all.includes('My edited overview') && all.includes('[x] Contact form') && all.includes('9. ITEMS AWAITING CONFIRMATION'));
    step(`${name}: checklist, editing and copy entire brief`);

    await page.getByRole('region', { name: 'Draft project brief' }).getByRole('button', { name: 'Copy', exact: true }).first().click();
    assert.equal(await clipboard(), 'Project overview\nMy edited overview');
    await page.getByRole('button', { name: 'Reset' }).click();
    assert.match(await page.getByLabel('1. Project overview').inputValue(), /Business website/);
    step(`${name}: copy one section and reset`);

    // Declining the warning must keep the results and the ticks, and send nothing.
    await page.evaluate(() => { window.realConfirm = window.confirm; window.confirm = (text) => { window.asked = text; return false; }; });
    await analyse.click();
    assert.match(await page.evaluate(() => window.asked), /ticked deliverables/);
    assert.equal(await page.getByRole('checkbox', { name: 'Contact form' }).isChecked(), true);
    assert.equal(await page.getByRole('button', { name: 'Cancel analysis' }).count(), 0);
    await page.evaluate(() => { window.confirm = window.realConfirm; });
    step(`${name}: warns before a new analysis drops ticked items`);

    await noOverflow('workspace');
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
    await page.screenshot({ path: `screenshots/${name}-results.png`, fullPage: true });
    step(`${name}: no horizontal overflow`);

    const panel = page.getByRole('region', { name: 'Missing decisions' });
    await panel.locator('summary').press('Enter');
    assert.equal(await panel.locator('details').getAttribute('open'), null);
    await page.getByRole('navigation', { name: 'Result sections' }).getByRole('button', { name: 'Missing' }).click();
    assert.equal(await panel.locator('details').getAttribute('open'), '');
    step(`${name}: sections collapse by keyboard and reopen from navigation`);

    await page.getByRole('button', { name: 'Back to overview' }).click();
    await cta.waitFor();
    await page.goBack();
    await page.getByRole('region', { name: 'Confirmed requirements' }).waitFor();
    assert.equal(await page.getByRole('checkbox', { name: 'Contact form' }).isChecked(), true);
    step(`${name}: work survives a visit to the overview and the back button`);

    await input.fill('FORCE_429 please build a website');
    await page.getByText('The request has changed').waitFor();
    await analyse.click();
    await page.getByRole('alert').filter({ hasText: 'usage limit' }).waitFor();
    step(`${name}: provider rate limit is shown, old results kept`);

    await page.getByRole('button', { name: 'Clear', exact: true }).click();
    assert.equal(await input.inputValue(), '');
    assert.equal(await page.getByRole('region', { name: 'Confirmed requirements' }).count(), 0);
    assert.deepEqual(errors, []);
    step(`${name}: clear, no page errors`);
    await context.close();
  }

  const calm = await browser.newContext({ reducedMotion: 'reduce', viewport: { width: 1280, height: 800 } });
  const page = await calm.newPage();
  await page.goto(url, { waitUntil: 'networkidle' });
  assert.equal(await page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running').length), 0);
  assert.equal(await page.locator('[data-reveal="wait"]').count(), 0);
  step('reduced motion: nothing animates, all content visible');
  await page.keyboard.press('Tab');
  assert.equal(await page.evaluate(() => document.activeElement.textContent), 'Skip to content');
  step('keyboard: skip link is first');
  await page.goto(`${url}/#workspace`, { waitUntil: 'networkidle' });
  await page.getByLabel('Project request').waitFor();
  step('direct link opens the workspace');

  // Cold-load cost and layout stability on a throttled phone.
  const phone = await browser.newContext({ viewport: { width: 375, height: 800 } });
  const slow = await phone.newPage();
  const cdp = await phone.newCDPSession(slow);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await slow.addInitScript(() => {
    window.cls = 0;
    new PerformanceObserver((l) => l.getEntries().forEach((e) => { if (!e.hadRecentInput) window.cls += e.value; })).observe({ type: 'layout-shift', buffered: true });
  });
  await slow.goto(url, { waitUntil: 'networkidle' });
  await slow.waitForTimeout(4000);
  const perf = await slow.evaluate(() => ({
    fcpMs: Math.round(performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? -1),
    cls: Number(window.cls.toFixed(3)),
    transferKB: Math.round(performance.getEntriesByType('resource').reduce((n, r) => n + r.transferSize, 0) / 1024),
  }));
  console.log('PERF (local server, 4x CPU throttle):', JSON.stringify(perf));
} finally {
  await browser?.close();
  app.kill();
  fake.close();
}

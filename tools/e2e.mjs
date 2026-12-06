// End-to-end walk through the app in a real browser. Usage: node tools/e2e.mjs (needs `npm run build`)
// CHROME_PATH may point to an existing Chromium. Screenshots go to tools/out/.
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(HERE, 'out');
fs.mkdirSync(OUT, { recursive: true });
const PORT = 4179;
const server = spawn(process.execPath, [path.join(HERE, '../node_modules/vite/bin/vite.js'), 'preview', '--port', String(PORT), '--strictPort'], { cwd: path.join(HERE, '..'), stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 2500));

const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
const page = await browser.newPage({ viewport: { width: 1366, height: 860 }, locale: 'hu-HU' });
const errors = [];
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
page.on('console', (m) => m.type() === 'error' && errors.push('console: ' + m.text()));
page.on('dialog', (d) => d.accept(d.type() === 'prompt' ? 'Gyors 5' : undefined));
let n = 0;
const shot = async (name) => page.screenshot({ path: `${OUT}/${String(++n).padStart(2, '0')}-${name}.png`, fullPage: true });
const step = (s) => console.log('•', s);

try {
  await page.goto(`http://localhost:${PORT}/`);
  await page.waitForSelector('text=Üdv!');
  await shot('onboarding');
  step('onboarding: venue');
  await page.fill('input[placeholder="pl. Garázs"]', 'Garázs');
  await page.fill('input[type=number]', '3');
  await page.click('text=Helyszín létrehozása');
  await page.waitForSelector('text=Ki van itt?');

  step('check in 8 players');
  for (const name of ['Anna', 'Bence', 'Csaba', 'Dóra', 'Erik', 'Fanni', 'Gábor', 'Hanna']) {
    await page.fill('input[placeholder="Keresés vagy új név + Enter"]', name);
    await page.keyboard.press('Enter');
  }
  await shot('session');

  step('wizard: swiss');
  await page.click('text=Új verseny');
  await page.waitForSelector('text=Kik játszanak?');
  await shot('wizard-1-players');
  await page.click('button:has-text("Tovább")');
  await page.click('button.mode:has-text("Svájci rendszer")');
  await shot('wizard-2-system');
  await page.click('button:has-text("Tovább")');
  await shot('wizard-3-tables-rules');
  await page.click('button:has-text("Tovább")');
  await shot('wizard-4-start');
  await page.click('button:has-text("Verseny indítása")');
  await page.waitForSelector('text=Tabella');
  await shot('swiss-round1');

  step('enter results round 1 (4 matches, 3 tables)');
  for (let i = 0; i < 4; i++) {
    await page.locator('.match.clickable', { hasText: '– : –' }).first().click();
    await page.locator('.editor .score-btns.b button').nth(i + 1).click(); // B scores i+1, A auto 7
    if (i === 0) await shot('result-editor');
    await page.click('.editor button:has-text("Mentés")');
  }
  await shot('swiss-round1-done');
  step('next round');
  await page.click('button:has-text("Következő kör")');
  await page.waitForSelector('text=2. kör');
  await shot('swiss-round2');

  step('quick start visible on session');
  await page.click('.page-head a:has-text("Garázs")');
  await page.waitForSelector('text=Gyors indítás');
  await shot('session-quickstart');

  step('wizard: elimination with 8 (third place)');
  await page.click('text=Új verseny');
  await page.click('button:has-text("Tovább")');
  await page.click('button.mode:has-text("Egyenes kiesés")');
  await page.click('button:has-text("Indítás most")');
  await page.waitForSelector('.bracket');
  for (let i = 0; i < 8; i++) {
    const box = page.locator('.bm:not(.locked)').filter({ hasNot: page.locator('.meta:has-text("kész")') }).first();
    if (!(await box.count())) break;
    await box.click();
    await page.locator('.editor .score-btns.b button').nth(2).click();
    await page.click('.editor button:has-text("Mentés")');
  }
  await shot('elimination-done');

  step('monster dyp with 9 players');
  await page.click('.page-head a:has-text("Garázs")');
  await page.fill('input[placeholder="Keresés vagy új név + Enter"]', 'Ivett');
  await page.keyboard.press('Enter');
  await page.click('text=Új verseny');
  await page.click('button:has-text("Tovább")');
  await page.click('button.mode:has-text("MonsterDYP")');
  await page.click('button:has-text("Indítás most")');
  await page.waitForSelector('text=Szabadkör');
  await shot('monsterdyp-round1');

  step('double elimination with 9 players, played to the end');
  await page.click('.page-head a:has-text("Garázs")');
  await page.click('text=Új verseny');
  await page.click('button:has-text("Tovább")');
  await page.click('button.mode:has-text("Dupla kiesés")');
  await shot('wizard-double');
  await page.click('button:has-text("Indítás most")');
  await page.waitForSelector('text=Alsó ág');
  await shot('double-start');
  let played = 0;
  for (; played < 40; played++) {
    const box = page.locator('.bm:not(.locked)').filter({ hasNot: page.locator('.meta:has-text("kész")') }).first();
    if (!(await box.count())) break;
    await box.click();
    // Alternate winners so that the lower bracket gets interesting.
    await page.locator(`.editor .score-side.${played % 3 ? 'b' : 'a'} .score-btns button`).nth(2).click();
    await page.click('.editor button:has-text("Mentés")');
  }
  console.log('double elimination matches played:', played);
  await page.waitForSelector('text=Minden meccs lejátszva');
  await shot('double-done');

  step('whist with 9 players');
  await page.click('.page-head a:has-text("Garázs")');
  await page.click('text=Új verseny');
  await page.click('button:has-text("Tovább")');
  await page.click('button.mode:has-text("Whist")');
  await page.click('button:has-text("Indítás most")');
  await page.waitForSelector('text=9. kör');
  await shot('whist-start');
  for (let i = 0; i < 18; i++) {
    await page.locator('.match.clickable', { hasText: '– : –' }).first().click();
    await page.locator('.editor .score-side.b .score-btns button').nth(i % 7).click();
    await page.click('.editor button:has-text("Mentés")');
  }
  await page.waitForSelector('text=Minden meccs lejátszva');
  await shot('whist-done');

  step('players / venues / presets / backup pages');
  for (const [link, name] of [['Játékosok', 'players'], ['Helyszínek', 'venues'], ['Szabály-sablonok', 'presets'], ['Beállítások', 'settings']]) {
    await page.click(`nav >> text=${link}`);
    await page.waitForTimeout(300);
    await shot(name);
  }

  step('persistence after reload');
  await page.reload();
  await page.click('nav >> text=Áttekintés');
  await page.waitForSelector('text=Futó versenyek');
  const running = await page.locator('text=Futó versenyek').locator('..').locator('tr').count();
  console.log('running tournaments after reload:', running);
  await shot('home-after-reload');

  step('language switch and collapsible sidebar');
  await page.click('nav >> text=Beállítások');
  await page.click('button:has-text("English")');
  await page.waitForSelector('nav >> text=Overview');
  await page.click('nav >> text=Overview');
  await page.waitForSelector('text=Running tournaments');
  await shot('home-english');
  await page.click('.side-toggle');
  await page.locator('a', { hasText: 'Dupla kiesés' }).first().click();
  await page.waitForSelector('text=Upper bracket');
  await shot('double-english-collapsed');
  await page.click('.side-toggle');
  await page.click('nav >> text=Settings');
  await page.click('button:has-text("Română")');
  await page.locator('nav a').first().click();
  await page.locator('a', { hasText: 'Whist' }).first().click();
  await page.waitForSelector('text=Clasament');
  await shot('whist-romanian');
  await page.click('nav >> text=Setări');
  await page.click('button:has-text("Magyar")');
  await page.click('nav >> text=Áttekintés');
  await page.waitForSelector('text=Futó versenyek');

  step('tablet viewport of a tournament');
  await page.setViewportSize({ width: 1024, height: 768 });
  await page.locator('a', { hasText: 'Svájci' }).first().click();
  await page.waitForSelector('text=Tabella');
  await shot('tablet-swiss');
} catch (e) {
  console.log('FAILED:', e.message.split('\n')[0]);
  await shot('failure');
} finally {
  console.log('errors:', errors.length ? errors : 'none');
  await browser.close();
  server.kill();
}

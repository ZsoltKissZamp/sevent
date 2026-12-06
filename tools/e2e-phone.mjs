// Phone walk-through (390×844, touch). Usage: node tools/e2e-phone.mjs (needs `npm run build`)
// CHROME_PATH may point to an existing Chromium. Screenshots go to tools/out/phone-*.png.
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(HERE, 'out');
fs.mkdirSync(OUT, { recursive: true });
const PORT = 4180;
const server = spawn(process.execPath, [path.join(HERE, '../node_modules/vite/bin/vite.js'), 'preview', '--port', String(PORT), '--strictPort'], { cwd: path.join(HERE, '..'), stdio: 'ignore' });
for (let i = 0; i < 60; i++) {
  try {
    await fetch(`http://localhost:${PORT}/`);
    break;
  } catch {
    await new Promise((r) => setTimeout(r, 250));
  }
}

const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'hu-HU' });
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
page.on('console', (m) => m.type() === 'error' && errors.push('console: ' + m.text()));
page.on('dialog', (d) => d.accept());
let n = 0;
const shot = async (name, fullPage = false) => page.screenshot({ path: `${OUT}/phone-${String(++n).padStart(2, '0')}-${name}.png`, fullPage });
const step = (s) => console.log('•', s);

/** Fails when anything is wider than the screen (horizontal page scroll). */
async function noOverflow(where) {
  const w = await page.evaluate(() => document.documentElement.scrollWidth);
  if (w > 391) throw new Error(`${where}: page is ${w}px wide`);
}

/** Enter the first open result through the bottom sheet: winner 7, loser 3. */
async function enterOne() {
  await page.locator('.match.clickable', { hasText: '– : –' }).first().tap();
  await page.locator('.editor .score-side.b .score-btns button', { hasText: /^3$/ }).first().tap();
  await page.locator('.editor button:has-text("Mentés")').tap();
}

try {
  await page.goto(`http://localhost:${PORT}/`);
  await page.waitForSelector('text=Üdv!');
  await noOverflow('onboarding');
  await shot('onboarding');
  step('onboarding');
  await page.fill('input[placeholder="pl. Garázs"]', 'Garázs');
  await page.fill('input[type=number]', '2');
  await page.tap('text=Helyszín létrehozása');
  await page.waitForSelector('text=Ki van itt?');

  step('check in 8');
  for (const name of ['Anna', 'Bence', 'Csaba', 'Dóra', 'Erik', 'Fanni', 'Gábor', 'Hanna']) {
    await page.fill('input[placeholder="Keresés vagy új név + Enter"]', name);
    await page.keyboard.press('Enter');
  }
  await noOverflow('session');
  await shot('session', true);

  step('wizard');
  await page.tap('text=Új verseny');
  await page.waitForSelector('text=Kik játszanak?');
  await noOverflow('wizard 1');
  await shot('wizard-1');
  await page.tap('button:has-text("Tovább")');
  await page.tap('button.mode:has-text("Svájci rendszer")');
  await noOverflow('wizard 2');
  await shot('wizard-2');
  await page.tap('button:has-text("Tovább")');
  await noOverflow('wizard 3');
  await shot('wizard-3');
  await page.tap('button:has-text("Tovább")');
  await page.tap('button:has-text("Verseny indítása")');
  await page.waitForSelector('.tabs-phone');
  await noOverflow('tournament');
  await shot('swiss-round1');

  step('result sheet');
  await page.locator('.match.clickable', { hasText: '– : –' }).first().tap();
  await page.waitForSelector('.sheet-backdrop');
  await page.locator('.editor .score-side.b .score-btns button', { hasText: /^3$/ }).first().tap();
  await shot('result-sheet');
  await page.locator('.editor button:has-text("Mentés")').tap();
  for (let i = 0; i < 3; i++) await enterOne();
  await shot('swiss-round1-done');

  step('next round from the action bar');
  await page.tap('.action-bar button:has-text("Következő kör")');
  await page.waitForSelector('text=2. kör');
  step('standings tab');
  await page.tap('.tabs-phone button:has-text("Tabella")');
  await noOverflow('standings');
  await shot('standings');
  await page.tap('.tabs-phone button:has-text("Meccsek")');

  step('elimination bracket');
  await page.tap('a:has-text("Garázs")');
  await page.tap('text=Új verseny');
  await page.tap('button:has-text("Tovább")');
  await page.tap('button.mode:has-text("Egyenes kiesés")');
  await page.tap('button:has-text("Indítás most")');
  await page.waitForSelector('.bracket');
  await noOverflow('bracket');
  await shot('bracket');
  for (let i = 0; i < 4; i++) {
    await page.locator('.bm:not(.locked)').first().tap();
    await page.locator('.editor .score-side.b .score-btns button', { hasText: /^2$/ }).first().tap();
    await page.locator('.editor button:has-text("Mentés")').tap();
  }
  await shot('bracket-after-qf');

  step('double elimination + whist on the phone');
  for (const [label, wait, name] of [['Dupla kiesés', 'text=Alsó ág', 'double'], ['Whist', 'text=7. kör', 'whist']]) {
    await page.tap('a:has-text("Garázs")');
    await page.tap('text=Új verseny');
    await page.tap('button:has-text("Tovább")');
    await page.tap(`button.mode:has-text("${label}")`);
    await page.tap('button:has-text("Indítás most")');
    await page.waitForSelector(wait);
    await noOverflow(name);
    await shot(name, true);
  }

  step('management pages');
  for (const [label, name] of [['Játékosok', 'players'], ['Helyszínek', 'venues'], ['Sablonok', 'presets'], ['Beállítások', 'settings'], ['Főoldal', 'home']]) {
    await page.tap(`nav.side a:has-text("${label}")`);
    await page.waitForTimeout(150);
    await noOverflow(name);
    await shot(name, true);
  }
  console.log('errors:', errors.length ? errors : 'none');
} catch (e) {
  console.log('FAILED:', e.message.split('\n')[0]);
  console.log('errors:', errors);
  await shot('failure', true);
  process.exitCode = 1;
} finally {
  await browser.close();
  server.kill();
}

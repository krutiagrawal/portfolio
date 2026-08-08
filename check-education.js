const { chromium } = require('playwright-core');
const path = require('path');

const CHROME_PATH = process.argv[2];

(async () => {
  const browser = await chromium.launch({ executablePath: CHROME_PATH, args: ['--no-sandbox'] });
  const page = await browser.newPage({ viewport: { width: 1400, height: 1000 } });
  const errors = [];
  page.on('console', (msg) => { if (msg.type() === 'error') errors.push(msg.text()); });
  page.on('pageerror', (err) => errors.push(String(err)));

  await page.goto('http://localhost:3000/simple', { waitUntil: 'networkidle' });
  await page.waitForTimeout(1000);

  // Find the Education section by its heading text and scroll it into view.
  const heading = page.locator('text=Education').first();
  await heading.scrollIntoViewIfNeeded();
  await page.waitForTimeout(300);

  // Scroll the custom scroll root a bit more to trigger the reveal, then wait for animation.
  await page.evaluate(() => {
    const root = document.getElementById('simple-scroll-root');
    if (root) root.scrollBy(0, 200);
  });
  await page.waitForTimeout(1500);

  await page.screenshot({ path: path.join(__dirname, 'education-light.png') });

  // Toggle dark mode if a class/attribute exists on html/body.
  await page.evaluate(() => {
    document.documentElement.classList.add('dark');
  });
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(__dirname, 'education-dark.png') });

  console.log('CONSOLE_ERRORS:', JSON.stringify(errors));

  await browser.close();
})();

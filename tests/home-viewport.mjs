// Browser smoke test: BASE_URL points at a running shop. PW_CORE may point to
// an existing Playwright installation so no production dependency is needed.
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
const loadBrowser = createRequire(import.meta.url);
const { chromium } = loadBrowser(process.env.PW_CORE || 'playwright-core');

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_BIN });
  try {
    for (const [width, height] of [[390, 844], [1440, 900]]) {
      const page = await browser.newPage({ viewport: { width, height }, isMobile: width < 500 });
      await page.addInitScript(() => {
        setTimeout(() => {
          const first = document.querySelector('.home-product-section article');
          window.__homeAtThreeSeconds = {
            ms: performance.now(),
            visible: ['h3', '.product-card__price'].every(selector => {
              const node = first?.querySelector(selector);
              if (!node || !node.checkVisibility()) return false;
              const r = node.getBoundingClientRect();
              return r.width > 0 && r.height > 0 && r.top >= 0 && r.bottom <= document.documentElement.clientHeight &&
                r.left >= 0 && r.right <= document.documentElement.clientWidth;
            })
          };
        }, Math.max(0, 3000 - performance.now()));
      });
      await page.goto(process.env.BASE_URL || 'http://localhost:3000', { waitUntil: 'commit' });
      await page.waitForFunction(() => window.__homeAtThreeSeconds, null, { timeout: 4000 });
      const sample = await page.evaluate(() => window.__homeAtThreeSeconds);
      assert.ok(sample.visible && sample.ms < 3150, 'First name and price at three seconds: '+JSON.stringify(sample));
      const cards = page.locator('.home-product-section').first().locator('article');
      if (width === 390 && await cards.count() >= 2) {
        const one = await cards.first().boundingBox(), two = await cards.nth(1).boundingBox();
        assert.ok(one && two && Math.abs(one.y - two.y) < 2 && two.x > one.x, 'Top two ranks must be side by side');
      }
      console.log(width + 'px: full first product name and price visible at ' + Math.round(sample.ms) + 'ms');
      await page.close();
    }
    for (const width of [320, 390, 620]) {
      const page = await browser.newPage({ viewport: { width, height: 844 }, isMobile: true, hasTouch: true });
      await page.goto(process.env.BASE_URL || 'http://localhost:3000');
      const search = page.getByRole('search', { name: '홈 상품 검색' });
      const button = search.getByRole('button', { name: '검색' });
      const bounds = await button.boundingBox();
      assert.ok(bounds && bounds.x >= 0 && bounds.x + bounds.width <= width,
        `Search button extends beyond ${width}px: ${JSON.stringify(bounds)}`);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
      const rail = page.locator('.home-product-section .product-grid').first();
      const needsSwipe = await rail.locator('article').count() > 4;
      if (needsSwipe) assert.ok(await rail.evaluate(el => { el.scrollLeft = el.scrollWidth; return el.scrollLeft > 0; }));
      await search.getByRole('searchbox').fill('비타민');
      await button.click();
      await page.waitForURL(url => url.pathname === '/products' && url.searchParams.get('q') === '비타민');
      console.log(width + 'px: search visible, search submits' + (needsSwipe ? ', rail scrollable' : ''));
      await page.close();
    }
  } finally { await browser.close(); }
})().catch(err => { console.error(err); process.exitCode = 1; });

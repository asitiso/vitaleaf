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
      await page.goto(process.env.BASE_URL || 'http://localhost:3000', { waitUntil: 'commit' });
      const first = page.locator('.home-product-section article').first();
      if (width === 390) {
        const second = page.locator('.home-product-section article').nth(1);
        const one = await first.boundingBox(), two = await second.boundingBox();
        assert.ok(one && two && Math.abs(one.y - two.y) < 2 && two.x > one.x, 'Top two ranks must be side by side');
      }
      for (const item of [first.locator('h3'), first.locator('.product-card__price')]) {
        const box = await item.boundingBox();
        assert.ok(box && box.y >= 0 && box.y + box.height <= height, 'Product name and price must fit above the fold at '+width);
      }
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
      assert.ok(await rail.evaluate(el => { el.scrollLeft = el.scrollWidth; return el.scrollLeft > 0; }));
      await search.getByRole('searchbox').fill('비타민');
      await button.click();
      await page.waitForURL(url => url.pathname === '/products' && url.searchParams.get('q') === '비타민');
      console.log(width + 'px: search visible, rail scrollable, search submits');
      await page.close();
    }
  } finally { await browser.close(); }
})().catch(err => { console.error(err); process.exitCode = 1; });

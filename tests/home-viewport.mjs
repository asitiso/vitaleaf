// Browser smoke test: BASE_URL points at a running shop. PW_CORE may point to
// an existing Playwright installation so no production dependency is needed.
// Use full Chromium for native touch/fling/snap; headless-shell lacks that compositor.
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
const loadBrowser = createRequire(import.meta.url);
const { chromium } = loadBrowser(process.env.PW_CORE || 'playwright-core');

(async () => {
  const browser = await chromium.launch({ channel: 'chromium', executablePath: process.env.CHROME_BIN });
  try {
    for (const [width, height] of [[320, 640], [390, 844], [1440, 900]]) {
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
      const best = page.locator('.home-product-section').first();
      const cards = best.locator('article');
      const sampleCard = cards.filter({ has: page.locator('a[href="/products/sample-daily-multivitamin"]') }).first();
      if (await sampleCard.count()) {
        const caption = sampleCard.getByText('2개월분 기준', { exact: true });
        assert.ok(await caption.isVisible(), 'Sample starting price should identify the two-month pack');
        if (await sampleCard.evaluate(el => el === el.closest('section').querySelector('article'))) {
          const r = await caption.boundingBox();
          assert.ok(r && r.x >= 0 && r.x + r.width <= width + 1 && r.y + r.height <= height,
            'First pack basis must fit the first viewport: ' + JSON.stringify(r));
        }
        const listing = await browser.newPage({ viewport: { width, height }, isMobile: width < 500 });
        try {
          await listing.goto(new URL('/products?q=데일리%20멀티비타민', page.url()).href);
          const listed = listing.getByRole('article', { name: '[샘플] 데일리 멀티비타민', exact: true });
          await listed.getByText('2개월분 기준', { exact: true }).waitFor();
          assert.equal(await listed.locator('.product-card__price').innerText(), '12,450원부터');
        } finally { await listing.close(); }
      }
      if (width === 390 && await cards.count() >= 2) {
        const one = await cards.first().boundingBox(), two = await cards.nth(1).boundingBox();
        assert.ok(one && two && Math.abs(one.y - two.y) < 2 && two.x > one.x, 'Top two ranks must be side by side');
        if (await sampleCard.count()) {
          const prices = await Promise.all([0, 1].map(index => cards.nth(index).locator('.product-card__price').boundingBox()));
          assert.ok(prices.every(Boolean) && Math.abs(prices[0].y - prices[1].y) < 2,
            'Align prices even when one sample name needs two lines: ' + JSON.stringify(prices));
        }
      }
      console.log(width + 'px: full first product name and price visible at ' + Math.round(sample.ms) + 'ms');
      if (await cards.count() > 4) {
        const next = best.getByRole('button', { name: /다음 상품/ });
        const prev = best.getByRole('button', { name: /이전 상품/ });
        assert.equal(await next.count(), 1, 'Shoppers can browse past the first four without leaving home');
        assert.ok(await prev.isDisabled());
        const rail = best.getByRole('group', { name: /상품 목록/ });
        const count = await cards.count(), groups = Math.ceil(count / 4);
        const checkPage = async n => {
          await page.waitForFunction(({ n, groups }) => {
            const section = document.querySelector('.home-product-section');
            const track = section.querySelector('[tabindex="0"][role="group"]');
            const viewport = track.getBoundingClientRect();
            const cards = [...section.querySelectorAll('article')].slice(n * 4, n * 4 + 4);
            return section.querySelector('[role="status"]')?.textContent.includes((n + 1)+' / '+groups) && cards.length && cards.every(c => {
              const r = c.getBoundingClientRect();
              return r.width > 0 && r.left >= viewport.left - 1 && r.right <= viewport.right + 1;
            });
          }, { n, groups });
        };
        await next.click();
        await checkPage(1);
        await rail.focus();
        await page.keyboard.press('End');
        await checkPage(groups - 1);
        assert.ok(await next.isDisabled(), 'No wrap at the end of the shelf');
        await page.keyboard.press('Home');
        await checkPage(0);
        await page.keyboard.press('ArrowRight');
        await checkPage(1);
        await page.keyboard.press('Tab');
        assert.ok(await cards.nth(4).locator('a').evaluate(link => link === document.activeElement),
          'Tab from the shelf should enter the group just selected, not jump back to product one');
        await page.setViewportSize({ width: width < 500 ? 620 : 1024, height });
        await checkPage(1);
        await prev.click();
        await checkPage(0);
        console.log(width + 'px: next/previous, keyboard, resize, and final group verified');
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
      const shelf = page.locator('.home-product-section').first();
      const needsSwipe = await shelf.locator('article').count() > 4;
      if (needsSwipe) {
        const rail = shelf.getByRole('group', { name: /상품 목록/ });
        const firstCard = rail.locator('article').first();
        await firstCard.scrollIntoViewIfNeeded();
        const box = await firstCard.boundingBox();
        assert.ok(box);
        const touch = await page.context().newCDPSession(page);
        const y = Math.max(10, Math.min(830, box.y + box.height / 3));
        for (let step = 0; step <= 8; step++) {
          await touch.send('Input.dispatchTouchEvent', { type: step ? 'touchMove' : 'touchStart', touchPoints: [{ x: width * (.83 - .67 * step / 8), y }] });
        }
        await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
        await page.waitForFunction(() => {
          const track = document.querySelector('.home-product-section [role="group"][tabindex="0"]');
          const index = Math.round(track.scrollLeft / track.clientWidth);
          return index > 0 && Math.abs(track.scrollLeft - index * track.clientWidth) <= 1 &&
            document.querySelector('.home-product-section [role="status"]').textContent.includes((index + 1) + ' / ');
        });
        await touch.detach();
      }
      await search.getByRole('searchbox').fill('비타민');
      await button.click();
      await page.waitForURL(url => url.pathname === '/products' && url.searchParams.get('q') === '비타민');
      console.log(width + 'px: search visible, search submits' + (needsSwipe ? ', rail scrollable' : ''));
      await page.close();
    }
  } finally { await browser.close(); }
})().catch(err => { console.error(err); process.exitCode = 1; });

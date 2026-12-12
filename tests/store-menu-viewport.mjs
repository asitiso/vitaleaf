// BASE_URL: running shop; PW_CORE/CHROME_BIN: optional local Chromium installation.
// Set MENU_SCREENSHOTS to an existing directory to save previews outside the app.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { join } from 'node:path';
const { chromium } = createRequire(import.meta.url)(process.env.PW_CORE || 'playwright-core');
const base = process.env.BASE_URL || 'http://localhost:3000';
const browser = await chromium.launch({ channel: 'chromium', executablePath: process.env.CHROME_BIN });
const link = (root, name) => root.getByRole('link', { name, exact: true });
const button = (root, name) => root.getByRole('button', { name, exact: true });
const tab = (root, name) => root.getByRole('tab', { name, exact: true });
const drawerOf = page => page.getByRole('dialog', { name: '모바일 메뉴' });

async function savePreview(page, width) {
  if (process.env.MENU_SCREENSHOTS) await page.screenshot({ path: join(process.env.MENU_SCREENSHOTS, 'menu-after-' + width + '.png') });
}
async function openDrawer(page) {
  await button(page, '메뉴 열기').click();
  const drawer = drawerOf(page);
  await drawer.waitFor();
  return drawer;
}
async function checkRoute(page, href, title) {
  const dest = new URL(href, base);
  await page.waitForURL(url => url.pathname === dest.pathname && url.searchParams.toString() === dest.searchParams.toString());
  if (title) await page.getByRole('heading', { name: title, level: 1, exact: true }).waitFor();
  await drawerOf(page).waitFor({ state: 'hidden' });
}
async function rectInside(el, width, height, minHeight) {
  const r = await el.boundingBox();
  assert.ok(r && r.width > 0 && r.height >= minHeight && r.x >= -1 && r.x + r.width <= width + 1 &&
    r.y >= 0 && r.y + r.height <= height + 1, (await el.textContent()) + ': ' + JSON.stringify(r));
  return r;
}
async function isFocused(el) {
  await el.evaluate(node => { if (node !== document.activeElement) throw new Error('Expected focus on ' + node.outerHTML); });
}

try {
  // On a landscape phone the wide navigation opens below the header. Its last
  // link must be visible by scrolling the menu itself, not the page behind it.
  {
    const page = await browser.newPage({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true });
    await page.goto(base, { waitUntil: 'networkidle' });
    await button(page, '전체 카테고리').click();
    const menu = page.getByRole('region', { name: '전체 카테고리 메뉴' });
    for (const [width, height] of [[780, 360], [844, 390], [844, 320]]) {
      await page.setViewportSize({ width, height });
      await menu.evaluate(el => { el.scrollTop = el.scrollHeight; });
      await rectInside(menu.getByRole('link', { name: /첫 구매 추천/ }), width, height, 36);
      assert.equal(await page.evaluate(() => window.scrollY), 0, 'The underlying page must stay in place');
    }
    await menu.getByRole('link', { name: /첫 구매 추천/ }).click();
    await checkRoute(page, '/products?promotion=trial', '첫 구매 추천');
    await page.close();
    console.log('780–844px landscape: last destination reachable inside the menu at 320–390px tall');
  }
  {
    const page = await browser.newPage({ viewport: { width: 620, height: 320 } });
    await page.goto(base, { waitUntil: 'networkidle' });
    const drawer = await openDrawer(page);
    const help = link(drawer, '고객센터');
    await help.focus();
    for (let i = 0; i < 36; i++) {
      const focused = await drawer.evaluate(el => {
        const node = document.activeElement;
        return { label: node?.textContent, inside: el.contains(node),
          headerAction: !!node?.closest('.site-header__drawer-header'), rect: node?.getBoundingClientRect().toJSON(),
          headerBottom: el.querySelector('.site-header__drawer-header').getBoundingClientRect().bottom };
      });
      assert.ok(focused.inside && (focused.headerAction ||
        (focused.rect.top >= focused.headerBottom - 1 && focused.rect.bottom <= 321)), 'Obscured keyboard focus: ' + JSON.stringify(focused));
      if (focused.headerAction) break;
      await page.keyboard.press('Shift+Tab');
    }
    await page.close();
    console.log('620×320: reverse tabbing keeps links visible below the sticky drawer heading');
  }
  for (const [width, height] of [[320, 640], [390, 844]]) {
    const page = await browser.newPage({ viewport: { width, height }, hasTouch: true, isMobile: true });
    await page.goto(base, { waitUntil: 'networkidle' });
    const drawer = await openDrawer(page);
    assert.equal(await drawer.getByRole('searchbox').count(), 0, 'Drawer search stays collapsed');
    await isFocused(button(drawer, '닫기'));
    for (const name of ['전체 상품', '베스트', '신상품', '오늘의 특가'])
      await rectInside(link(drawer, name), width, height, 48);
    for (const group of ['상품 종류', '건강 고민', '연령별']) {
      const selected = tab(drawer, group);
      await rectInside(selected, width, height, 48);
      await selected.click();
      assert.equal(await selected.getAttribute('aria-selected'), 'true');
      assert.equal(await drawer.getByRole('tabpanel').count(), 1);
      const links = drawer.getByRole('tabpanel').getByRole('link');
      for (const item of await links.all()) await rectInside(item, width, height, 48);
      assert.equal(await drawer.evaluate(node => node.scrollTop), 0, 'No manual or auto scroll to reach products');
      if (group === '건강 고민' && width === 390) {
        const r = await link(drawer, '피부 건강').boundingBox();
        console.log('390px health tab: skin link top ' + Math.round(r.y) + 'px; menu content ' + await drawer.evaluate(n => n.scrollHeight) + 'px');
        await savePreview(page, width);
      }
    }
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
    assert.equal(await page.evaluate(() => getComputedStyle(document.documentElement).overflowY), 'hidden');
    await button(drawer, '검색 열기').click();
    await drawer.getByRole('searchbox').fill('비타민');
    await page.keyboard.press('Escape');
    await isFocused(button(drawer, '검색 열기'));
    await button(drawer, '검색 열기').click();
    assert.equal(await drawer.getByRole('searchbox').inputValue(), '비타민');
    await button(drawer, '검색').click();
    await checkRoute(page, '/products?q=비타민', '전체 상품');
    if (width === 390) {
      for (const [group, label, href, title] of [
        ['상품 종류', '비타민', '/products?category=vitamin', '비타민'],
        ['건강 고민', '피부 건강', '/products?concern=skin', '피부 건강 상품'],
        ['건강 고민', '간 건강', '/products?concern=liver', '간 건강 상품'],
        ['연령별', '청소년', '/products?age=teen', '청소년 추천'],
        ['', '신상품', '/products?sort=newest', '신상품'],
        ['', '주문조회', '/order-lookup', '비회원 주문조회'],
        ['', '마이페이지', '/login?next=/mypage', '로그인'],
      ]) {
        await openDrawer(page);
        if (group) await tab(drawer, group).click();
        await link(drawer, label).click();
        await checkRoute(page, href, title);
      }
    }
    await openDrawer(page);
    await page.setViewportSize({ width: 1024, height });
    await drawer.waitFor({ state: 'hidden' });
    await isFocused(button(page, '전체 카테고리'));
    await page.close();
    console.log(width + 'px: quick links, all three panels and full target sizes before scrolling, search and resizing OK');
  }
  for (const width of [768, 1024, 1440]) {
    const height = 900;
    const page = await browser.newPage({ viewport: { width, height } });
    await page.goto(base, { waitUntil: 'networkidle' });
    const nav = page.getByRole('navigation', { name: '주요 메뉴', exact: true });
    const trigger = button(nav, '전체 카테고리');
    const triggerBox = await rectInside(trigger, width, height, 36);
    for (const name of ['베스트', '신상품', '오늘의 특가', '건강 고민별', '선물세트', '성분 가이드']) {
      const box = await rectInside(link(nav, name), width, height, 40);
      assert.ok(Math.abs((triggerBox.y + triggerBox.height / 2) - (box.y + box.height / 2)) < 2, 'Shopping navigation must fit one row');
    }
    await trigger.focus();
    await page.keyboard.press('Enter');
    const menu = nav.getByRole('region', { name: '전체 카테고리 메뉴' });
    await menu.waitFor();
    for (const name of ['상품 카테고리', '건강 고민', '연령별 추천']) await menu.getByRole('heading', { name, exact: true }).waitFor();
    for (const item of await menu.getByRole('link').all()) await rectInside(item, width, height, 36);
    if (width === 1440) {
      await savePreview(page, width);
      console.log('1440px: expanded menu height ' + Math.round((await menu.boundingBox()).height) + 'px');
    }
    await page.keyboard.press('Tab');
    await isFocused(link(menu, '전체 상품 보기'));
    await page.keyboard.press('Escape');
    await menu.waitFor({ state: 'hidden' });
    await page.waitForFunction(() => document.activeElement === document.querySelector('.site-header__category-trigger'));
    await trigger.click();
    await link(menu, '간 건강').click();
    await checkRoute(page, '/products?concern=liver', '간 건강 상품');
    await trigger.click();
    await link(nav, '신상품').click();
    await checkRoute(page, '/products?sort=newest', '신상품');
    await menu.waitFor({ state: 'hidden' });
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
    await trigger.click();
    await page.setViewportSize({ width: 390, height });
    await menu.waitFor({ state: 'hidden' });
    await openDrawer(page);
    await page.keyboard.press('Escape');
    await drawerOf(page).waitFor({ state: 'hidden' });
    await isFocused(button(page, '메뉴 열기'));
    await page.close();
    console.log(width + 'px: one row, all destinations, keyboard order and breakpoint switch OK');
  }
} finally {
  await browser.close();
}

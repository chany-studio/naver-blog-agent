const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const { DATA_DIR, projectPath, ensureDirs, loadConfig, requireField } = require('./lib/paths');
const config = loadConfig();
const CHANNEL_ID = requireField(config, 'collectChannelId');
ensureDirs();
const today = new Date().toISOString().slice(0, 10);
// 트렌드를 받을 크리에이터 어드바이저 카테고리 — 블로그 프로필 §5와 같게 config.trendCategories에 둔다.
// 값이 없으면 1분 10년 기본값(건강·의학 중심 + 요리·레시피)을 쓴다.
const TARGET_CATEGORIES = Array.isArray(config.trendCategories) && config.trendCategories.length
  ? config.trendCategories
  : ['건강·의학', '요리·레시피'];

(async () => {
  const context = await chromium.launchPersistentContext(projectPath('profile'), {
    channel: 'chrome', headless: false,
    viewport: { width: 1440, height: 1000 },
    args: ['--disable-blink-features=AutomationControlled'],
  });
  const page = context.pages()[0] || (await context.newPage());

  // 관심 주제 응답을 로컬에서 교체 (서버 설정은 변경하지 않음)
  await page.route('**/api/v6/trend/category-inflow-ranks**', async (route) => {
    const res = await route.fetch();
    const body = await res.json();
    if (Array.isArray(body.data)) {
      const rest = body.data.filter((c) => !TARGET_CATEGORIES.includes(c));
      body.data = [...TARGET_CATEGORIES, ...rest];
    }
    await route.fulfill({ response: res, json: body });
  });

  const apiResponses = [];
  page.on('response', async (res) => {
    try {
      if (!res.url().includes('creator-advisor.naver.com/api')) return;
      if (res.status() !== 200) return;
      if (!(res.headers()['content-type'] || '').includes('json')) return;
      const body = await res.json().catch(() => null);
      if (body) apiResponses.push({ url: res.url(), body });
    } catch (_) {}
  });

  console.log('[1] 접속 (관심주제 로컬 교체: ' + TARGET_CATEGORIES.join(', ') + ')...');
  await page.goto(`https://creator-advisor.naver.com/naver_blog/${CHANNEL_ID}/trends`, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForTimeout(8000);

  const text = await page.evaluate(() => document.body.innerText);
  fs.writeFileSync(path.join(DATA_DIR, `health-final-${today}.txt`), text);
  await page.screenshot({ path: path.join(DATA_DIR, `health-final-${today}.png`), fullPage: true });
  fs.writeFileSync(path.join(DATA_DIR, `api-health-final-${today}.json`), JSON.stringify(apiResponses, null, 2));

  const firstWord = TARGET_CATEGORIES[0].split('·')[0];
  const hit = apiResponses.filter((r) => decodeURIComponent(r.url).includes(firstWord));
  console.log(`[완료] API ${apiResponses.length}건, ${TARGET_CATEGORIES[0]} 요청 ${hit.length}건`);
  await context.close();
  process.exit(0);
})();

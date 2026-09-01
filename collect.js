/**
 * 크리에이터 어드바이저 통합 수집기 (1회 실행으로 완결)
 * 1) 로그인 확인 (필요 시 헤드 브라우저에서 사용자 수동 로그인 대기)
 * 2) 트렌드 페이지: 메인 유입 트렌드 / 검색 유입 트렌드(건강·의학) UI 탐색
 * 3) SPA의 API 응답 전부 캡처 + 단계별 스크린샷/텍스트 저장
 */
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const { DATA_DIR, projectPath, ensureDirs, loadConfig, requireField } = require('./lib/paths');
const config = loadConfig();
const BLOG_ID = requireField(config, 'collectChannelId'); // 크리에이터 어드바이저 채널
const PROFILE_DIR = projectPath('profile');
const today = new Date().toISOString().slice(0, 10);
const OUT = (name) => path.join(DATA_DIR, `${name}-${today}`);

(async () => {
  ensureDirs();
  const context = await chromium.launchPersistentContext(PROFILE_DIR, {
    channel: 'chrome',
    headless: false,
    viewport: { width: 1440, height: 1000 },
    args: ['--disable-blink-features=AutomationControlled'],
  });
  const page = context.pages()[0] || (await context.newPage());

  // === API 캡처 ===
  const apiResponses = [];
  page.on('response', async (res) => {
    try {
      const url = res.url();
      if (!url.includes('creator-advisor.naver.com/api')) return;
      if (res.status() !== 200) return;
      const ct = res.headers()['content-type'] || '';
      if (!ct.includes('json')) return;
      const body = await res.json().catch(() => null);
      if (body) apiResponses.push({ url, capturedAt: new Date().toISOString(), body });
    } catch (_) {}
  });

  const bodyText = async () => page.evaluate(() => document.body.innerText).catch(() => '');
  const hostOf = () => { try { return new URL(page.url()).hostname; } catch (_) { return ''; } };
  const isLoggedOut = async () =>
    hostOf() === 'nid.naver.com' ||
    page.url().includes('/introduction') ||
    (await bodyText()).includes("로그인'하고 서비스");

  const snap = async (name) => {
    await page.screenshot({ path: `${OUT(name)}.png`, fullPage: true }).catch(() => {});
    fs.writeFileSync(`${OUT(name)}.txt`, `URL: ${page.url()}\n\n${await bodyText()}`);
    console.log(`  [snap] ${name}`);
  };

  // === 1. 로그인 확인 ===
  console.log('[1] 접속 및 로그인 확인...');
  const TRENDS = `https://creator-advisor.naver.com/naver_blog/${BLOG_ID}/trends`;
  await page.goto(TRENDS, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForTimeout(5000);

  if (await isLoggedOut()) {
    console.log('    로그인 필요 → Chrome 창에서 로그인하세요. ("로그인 상태 유지" 체크 권장, 최대 10분)');
    const loginUrl = 'https://nid.naver.com/nidlogin.login?url=' + encodeURIComponent(TRENDS);
    await page.goto(loginUrl, { waitUntil: 'domcontentloaded', timeout: 60000 });
    const deadline = Date.now() + 600000;
    while (Date.now() < deadline) {
      await page.waitForTimeout(3000);
      if (hostOf() === 'creator-advisor.naver.com' && !page.url().includes('/introduction')) break;
    }
    await page.goto(TRENDS, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await page.waitForTimeout(5000);
    if (await isLoggedOut()) {
      console.error('로그인 실패. 종료합니다.');
      await context.close();
      process.exit(1);
    }
  }
  console.log('    로그인 OK:', page.url());

  // === 2. 트렌드 기본 화면 ===
  console.log('[2] 트렌드 페이지 캡처...');
  await page.waitForTimeout(4000);
  await snap('t1-trends-main');

  // === 3. 메인 유입 트렌드 섹션 ===
  console.log('[3] 메인 유입 트렌드...');
  try {
    await page.evaluate(() => { location.hash = '#main-inflow-trend'; });
    await page.waitForTimeout(4000);
    await snap('t2-main-inflow');
  } catch (e) { console.log('    실패:', e.message); }

  // === 4. 검색 유입 트렌드 섹션 ===
  console.log('[4] 검색 유입 트렌드...');
  try {
    await page.evaluate(() => { location.hash = '#search-inflow-trend'; });
    await page.waitForTimeout(4000);
    await snap('t3-search-inflow');
  } catch (e) { console.log('    실패:', e.message); }

  // === 5. 건강·의학 카테고리 탭 탐색 ===
  console.log('[5] 건강·의학 카테고리 탐색...');
  try {
    const health = page.locator('text=건강·의학').first();
    if (await health.isVisible({ timeout: 3000 })) {
      await health.click();
      await page.waitForTimeout(4000);
      await snap('t4-health-tab');
      console.log('    건강·의학 탭 클릭 성공');
    } else {
      console.log('    건강·의학 탭이 화면에 없음 → 주제 설정 버튼 탐색');
      // 주제 설정/편집 버튼 후보 캡처만 (변경은 하지 않음)
      const btns = await page.evaluate(() =>
        Array.from(document.querySelectorAll('button, a'))
          .map((b) => b.innerText.trim())
          .filter((t) => t && t.length < 20)
      );
      fs.writeFileSync(`${OUT('t4-buttons')}.txt`, btns.join('\n'));
      await snap('t4-no-health-tab');
    }
  } catch (e) { console.log('    실패:', e.message); }

  // === 6. 주간/월간 전환 시도 ===
  console.log('[6] 주간/월간 데이터...');
  for (const label of ['주간', '월간']) {
    try {
      const el = page.locator(`text=${label}`).first();
      if (await el.isVisible({ timeout: 2000 })) {
        await el.click();
        await page.waitForTimeout(3500);
        await snap(`t5-interval-${label}`);
      }
    } catch (_) {}
  }

  // === 저장 ===
  fs.writeFileSync(`${OUT('api-all')}.json`, JSON.stringify(apiResponses, null, 2));
  console.log(`[완료] API 응답 ${apiResponses.length}건 저장 → data/api-all-${today}.json`);
  await context.close();
  process.exit(0);
})();

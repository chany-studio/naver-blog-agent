/** 발행용 프로필(profile-post) 로그인 워밍업 — 사용자가 직접 로그인 */
const { chromium } = require('playwright');
const path = require('path');
const { projectPath, loadConfig } = require('./lib/paths');
const config = loadConfig();

(async () => {
  const context = await chromium.launchPersistentContext(projectPath(config.postProfileDir), {
    channel: 'chrome', headless: false,
    viewport: { width: 1400, height: 900 },
    args: ['--disable-blink-features=AutomationControlled'],
  });
  const page = context.pages()[0] || (await context.newPage());
  const target = `https://blog.naver.com/${config.targetBlogId}`;
  await page.goto('https://nid.naver.com/nidlogin.login?url=' + encodeURIComponent(target), { waitUntil: 'domcontentloaded', timeout: 60000 });
  console.log('로그인 창이 열렸습니다. "로그인 상태 유지"를 체크하고 로그인하세요. (최대 10분)');
  const deadline = Date.now() + 600000;
  let ok = false;
  while (Date.now() < deadline) {
    await page.waitForTimeout(3000);
    try {
      const host = new URL(page.url()).hostname;
      if (host !== 'nid.naver.com') { ok = true; break; }
    } catch (_) {}
  }
  if (!ok) { console.error('시간 초과'); await context.close(); process.exit(1); }
  // 로그인 확인: 블로그 관리 접근
  await page.goto(target, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForTimeout(4000);
  console.log('로그인 완료. 세션이 profile-post에 저장되었습니다.');
  await context.close();
  process.exit(0);
})();

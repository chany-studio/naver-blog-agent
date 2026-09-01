const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const { DATA_DIR, ensureDirs, loadConfig } = require('./lib/paths');
const config = loadConfig();
const N = parseInt(process.argv[2] || '3', 10);
const BLOG_ID = process.argv[3] || config.styleBlogId;

if (!BLOG_ID) { console.error('블로그 ID가 없습니다. config.json의 styleBlogId를 설정하세요.'); process.exit(1); }

ensureDirs();
const listFile = path.join(DATA_DIR, `posts-${BLOG_ID}.json`);
if (!fs.existsSync(listFile)) {
  console.error(`글 목록이 없습니다: data/posts-${BLOG_ID}.json`);
  console.error(`먼저 실행하세요: node fetch_rss.js ${BLOG_ID}`);
  process.exit(1);
}
const posts = JSON.parse(fs.readFileSync(listFile));

(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const page = await browser.newPage();
  for (const p of posts.slice(0, N)) {
    const m = p.link.match(new RegExp(`blog\\.naver\\.com/${BLOG_ID}/(\\d+)`));
    if (!m) continue;
    const logno = m[1];
    const url = `https://m.blog.naver.com/${BLOG_ID}/${logno}`;
    try {
      await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30000 });
      await page.waitForTimeout(2500);
      const text = await page.evaluate(() => {
        const el = document.querySelector('.se-main-container') || document.body;
        return el.innerText;
      });
      const f = path.join(DATA_DIR, `post-${logno}.txt`);
      fs.writeFileSync(f, `제목: ${p.title}\nURL: ${url}\n\n${text}`);
      console.log(`저장: post-${logno}.txt (${text.length}자) - ${p.title.slice(0, 30)}`);
    } catch (e) {
      console.log(`실패: ${url} - ${e.message}`);
    }
  }
  await browser.close();
})();

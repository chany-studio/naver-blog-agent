const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const posts = JSON.parse(fs.readFileSync(path.join(__dirname, 'data', 'posts-info-factory.json')));
const N = parseInt(process.argv[2] || '3', 10);

(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const page = await browser.newPage();
  for (const p of posts.slice(0, N)) {
    const m = p.link.match(/blog\.naver\.com\/info-factory\/(\d+)/);
    if (!m) continue;
    const logno = m[1];
    const url = `https://m.blog.naver.com/info-factory/${logno}`;
    try {
      await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30000 });
      await page.waitForTimeout(2500);
      const text = await page.evaluate(() => {
        const el = document.querySelector('.se-main-container') || document.body;
        return el.innerText;
      });
      const f = path.join(__dirname, 'data', `post-${logno}.txt`);
      fs.writeFileSync(f, `제목: ${p.title}\nURL: ${url}\n\n${text}`);
      console.log(`저장: post-${logno}.txt (${text.length}자) - ${p.title.slice(0, 30)}`);
    } catch (e) {
      console.log(`실패: ${url} - ${e.message}`);
    }
  }
  await browser.close();
})();

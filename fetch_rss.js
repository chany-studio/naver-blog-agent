/**
 * 네이버 블로그 RSS → 최근 발행 글 목록 JSON
 *
 * 사용법:
 *   node fetch_rss.js              # config.styleBlogId 기준
 *   node fetch_rss.js <블로그ID>    # 특정 블로그 지정
 *
 * 출력: data/posts-<블로그ID>.json
 * 이 파일을 fetch_posts.js가 읽어 본문을 내려받고, 기획 담당이 중복 검사에 쓴다.
 */
const fs = require('fs');
const path = require('path');

const { DATA_DIR, ensureDirs, loadConfig } = require('./lib/paths');
const config = loadConfig();
const BLOG_ID = process.argv[2] || config.styleBlogId;

if (!BLOG_ID) { console.error('블로그 ID가 없습니다. config.json의 styleBlogId를 설정하거나 인자로 넘기세요.'); process.exit(1); }

// RSS 2.0 항목 파싱 — 외부 의존성 없이 처리
const unwrap = (s) => (s || '').replace(/^<!\[CDATA\[/, '').replace(/\]\]>$/, '').trim();
const pick = (block, tag) => {
  const m = block.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`));
  return m ? unwrap(m[1]) : '';
};

(async () => {
  ensureDirs();
  const url = `https://rss.blog.naver.com/${BLOG_ID}.xml`;
  console.log(`[1] RSS 요청: ${url}`);

  let xml;
  try {
    const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0' } });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    xml = await res.text();
  } catch (e) {
    console.error(`RSS 요청 실패: ${e.message}`);
    console.error('블로그 ID가 맞는지, RSS가 공개돼 있는지 확인하세요.');
    process.exit(1);
  }

  fs.writeFileSync(path.join(DATA_DIR, `rss-${BLOG_ID}.xml`), xml);

  const items = (xml.match(/<item>[\s\S]*?<\/item>/g) || []).map((b) => {
    const description = pick(b, 'description');
    return {
      title: pick(b, 'title'),
      link: pick(b, 'link'),
      pubDate: pick(b, 'pubDate'),
      category: pick(b, 'category'),
      description_len: description.length,
    };
  }).filter((it) => it.link);

  if (items.length === 0) {
    console.error('RSS에서 글을 찾지 못했습니다. 응답을 data/rss-' + BLOG_ID + '.xml 에 남겼으니 확인하세요.');
    process.exit(1);
  }

  const out = path.join(DATA_DIR, `posts-${BLOG_ID}.json`);
  fs.writeFileSync(out, JSON.stringify(items, null, 1));
  console.log(`[완료] ${items.length}개 → data/posts-${BLOG_ID}.json`);
  console.log(`  최신: ${items[0].title.slice(0, 40)}`);
  console.log(`  최고(最古): ${items[items.length - 1].title.slice(0, 40)}`);
  if (items.length < 20) {
    console.log(`  참고: RSS가 ${items.length}개만 제공합니다. 중복 검사는 이 범위 안에서 수행됩니다.`);
  }
})();

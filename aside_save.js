/**
 * 어사이드(Aside) 브라우저로 원고 1편을 스마트에디터에 입력하고 임시저장한다.
 * write_post.js(Playwright)와 같은 원고 JSON·같은 구조를 쓴다. 로그인은 어사이드 앱에서 사용자가 직접 한다.
 *
 * 사용법:
 *   node aside_save.js drafts/<날짜>/N.json
 *
 * 준비: 맥에 어사이드 앱과 CLI(`aside`)가 설치돼 있고, 앱이 켜진 채 어사이드 계정과 네이버에 로그인돼 있어야 한다.
 * config.json의 inputMethod가 "aside"일 때 /naver-blog-agent:start 6단계에서 write_post.js 대신 쓴다.
 *
 * 발행·예약발행 버튼은 절대 누르지 않는다 (지침 §10). 종료 지점은 '저장'(임시저장)이다.
 */
const { spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const { DATA_DIR, ensureDirs, loadConfig } = require('./lib/paths');

const draftFile = process.argv[2];
if (!draftFile) { console.error('원고 JSON 경로를 지정하세요.'); process.exit(1); }
const d = JSON.parse(fs.readFileSync(draftFile, 'utf8'));
const BLOG_ID = loadConfig().targetBlogId;

// 스마트에디터가 이모지 변형 선택자(U+FE0F) 뒤 텍스트를 유실시키므로 제거 (write_post.js와 같은 처리)
const clean = (s) => String(s).replace(/️/g, '');
const lines = (arr) => arr.map((p) => (p === '' ? '(빈 줄)' : clean(p))).join('\n');

const body = [
  `[제목]\n${clean(d.title)}`,
  `[1. 인용구 '포스트잇' 스타일 — 한 줄씩 줄바꿈]\n${lines(d.postit)}`,
  `[2. 본문 — 인용구 밖, 한 줄이 한 문단]\n${lines(['', ...d.intro])}`,
  ...d.sections.map((s, i) => `[${3 + i}. 소제목 서식 한 줄 → 이어서 본문 서식 문단]\n소제목: ${clean(s.heading)}\n${lines(['', ...s.paras])}`),
  `[${3 + d.sections.length}. 인용구 '말풍선' 스타일]\n${clean(d.balloon)}`,
  `[${4 + d.sections.length}. 본문 — 인용구 밖, 한 줄이 한 문단]\n${lines(['', ...d.outro])}`,
].join('\n\n');

const prompt = `네이버 블로그 스마트에디터에 아래 원고를 그대로 입력하고 임시저장만 해 줘.

절대 규칙:
- '발행', '예약발행' 버튼은 절대 누르지 마. 마지막에 누르는 건 상단의 '저장'(임시저장) 버튼 하나뿐이야.
- 글자를 고치거나 줄이거나 덧붙이지 말고 원고 그대로 넣어. '(빈 줄)'은 빈 문단 하나를 뜻해.
- 로그인이 풀려 있으면 아무것도 입력하지 말고 '로그인 필요'라고만 보고해.

순서:
1. https://blog.naver.com/${BLOG_ID}/postwrite 를 열어. '작성 중인 글이 있습니다' 같은 이어쓰기 팝업이 뜨면 '취소'를 눌러 새 글로 시작하고, 도움말 패널은 닫아.
2. 제목 칸에 [제목]을 넣어.
3. 본문 첫 칸에서 상단 툴바 '인용구' → '포스트잇' 스타일을 넣고 [1]의 줄들을 입력한 뒤, 인용구 밖으로 나와 새 본문 줄을 만들어.
4. [2]를 일반 본문으로 입력해.
5. 각 섹션은 상단 툴바 '본문' 서식 드롭다운에서 '소제목'을 골라 소제목 한 줄을 쓰고, 다음 줄은 다시 '본문' 서식으로 바꿔 문단들을 입력해.
6. 상단 툴바 '인용구' → '말풍선' 스타일로 요약 제목 한 줄을 넣고, 인용구 밖으로 나와.
7. 마지막 본문 문단들을 입력해.
8. 상단 '저장' 버튼을 눌러 임시저장해. 저장됐다는 표시(저장 완료 알림이나 저장 글 개수 변화)를 확인해.
9. 보고: 저장 성공 여부, 넣은 제목, 인용구 2개·소제목 ${d.sections.length}개가 제대로 들어갔는지, 에디터 전체 화면 스크린샷.

원고:
${body}`;

// 어사이드 진행 기록(화면 구조·생각 과정)은 길어서 data/에 따로 남기고, 화면에는 최종 보고만 보여준다.
ensureDirs();
const logFile = path.join(DATA_DIR, `aside-${path.basename(path.dirname(draftFile))}-${path.basename(draftFile, '.json')}.log`);
const logFd = fs.openSync(logFile, 'w');
console.log(`[어사이드] ${draftFile} → ${BLOG_ID} 임시저장 요청 (원고 ${body.length}자, 진행 기록: ${logFile})`);
const r = spawnSync('aside', ['exec', '--timeout', '20m', prompt], { stdio: ['ignore', 'inherit', logFd] });
fs.closeSync(logFd);
if (r.error) { console.error('aside 명령을 실행하지 못했습니다. 어사이드 CLI가 설치돼 있는지 확인하세요:', r.error.message); process.exit(1); }
if (r.status !== 0) console.error(`[어사이드] 실패 또는 시간 초과 (종료 코드 ${r.status}). 진행 기록을 확인하세요: ${logFile}`);
process.exit(r.status ?? 1);

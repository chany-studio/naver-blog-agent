/**
 * 어사이드(Aside) 브라우저로 원고 1편을 스마트에디터에 입력하고, 설정에 따라 임시저장·예약 발행·즉시 발행한다.
 * write_post.js(Playwright)와 같은 원고 JSON·같은 구조를 쓴다. 로그인은 어사이드 앱에서 사용자가 직접 한다.
 *
 * 사용법:
 *   node aside_save.js drafts/<날짜>/N.json                       # config.saveMode를 따른다
 *   node aside_save.js drafts/<날짜>/N.json --mode draft-only     # 임시저장만
 *   node aside_save.js drafts/<날짜>/N.json --mode schedule --at "2026-12-04 09:00"   # 예약 발행 시각 직접 지정
 *   node aside_save.js drafts/<날짜>/N.json --mode publish        # 즉시 발행
 *
 * 저장 방식 (config.saveMode)
 *   draft-only (기본) — 임시저장까지만. 발행·예약발행 버튼은 누르지 않는다.
 *   schedule          — 예약 발행. 글 번호 N은 config.publishTimes[N-1] 시각에 올라간다.
 *                       그 시각이 이미 지났거나 20분 안이면 다음 날 같은 시각으로 잡는다.
 *   publish           — 입력 후 바로 발행.
 * 발행·예약 때 config.publishCategory(카테고리, "상위 > 하위")와 config.naverTopic(네이버 주제)을 고른다. 비어 있으면 블로그 기본값.
 * schedule·publish는 운영자가 config.json에서 직접 켠 경우에만 쓴다 (지침 §10 "운영자가 켠 자동 발행").
 *
 * 준비: 맥에 어사이드 앱과 CLI(`aside`)가 설치돼 있고, 앱이 켜진 채 어사이드 계정과 네이버에 로그인돼 있어야 한다.
 */
const { spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const { DATA_DIR, ensureDirs, loadConfig } = require('./lib/paths');

const args = process.argv.slice(2);
const draftFile = args.find((a) => !a.startsWith('--') && a.endsWith('.json'));
if (!draftFile) { console.error('원고 JSON 경로를 지정하세요.'); process.exit(1); }
const opt = (name) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : undefined; };

const config = loadConfig();
const BLOG_ID = config.targetBlogId;
const MODE = opt('--mode') || config.saveMode || 'draft-only';
if (!['draft-only', 'schedule', 'publish'].includes(MODE)) { console.error(`알 수 없는 저장 방식: ${MODE}`); process.exit(1); }
const d = JSON.parse(fs.readFileSync(draftFile, 'utf8'));

// 예약 시각 계산 — 네이버 예약은 10분 단위라 분을 10분 단위로 올린다.
const pad = (n) => String(n).padStart(2, '0');
function scheduleAt() {
  let at;
  if (opt('--at')) {
    const [dd, tt] = opt('--at').split(' ');
    at = new Date(`${dd}T${tt}:00`);
  } else {
    const n = parseInt(path.basename(draftFile, '.json'), 10);
    const times = config.publishTimes || ['09:00', '12:00', '15:00', '18:00', '21:00'];
    const hhmm = times[(n - 1) % times.length];
    if (!hhmm) { console.error('config.publishTimes를 확인하세요.'); process.exit(1); }
    const [h, m] = hhmm.split(':').map(Number);
    at = new Date(); at.setHours(h, m, 0, 0);
    if (at.getTime() < Date.now() + 20 * 60 * 1000) at.setDate(at.getDate() + 1);
  }
  if (Number.isNaN(at.getTime())) { console.error('--at 형식은 "YYYY-MM-DD HH:MM" 입니다.'); process.exit(1); }
  const extra = (10 - (at.getMinutes() % 10)) % 10;
  at.setMinutes(at.getMinutes() + extra);
  return at;
}
const AT = MODE === 'schedule' ? scheduleAt() : null;

// 발행 설정 창에서 고를 카테고리·네이버 주제 — 비어 있으면 블로그 기본값을 그대로 둔다.
// 카테고리는 "상위 > 하위" 형태로 적는다 (예: "(주)LALA > AI임직원교육").
const CATEGORY = (config.publishCategory || '').trim();
const TOPIC = (config.naverTopic || '').trim();
const settingSteps = [
  CATEGORY
    ? `'카테고리' 드롭다운에서 "${CATEGORY}"를 골라. ('>' 는 상위 > 하위 카테고리라는 뜻이야.) 그런 이름의 카테고리가 없으면 발행하지 말고 임시저장만 한 뒤 '카테고리 없음'이라고 보고해.`
    : "'카테고리'는 지금 선택된 기본값 그대로 둬.",
  TOPIC
    ? `'주제' 옆 '>'를 눌러 네이버 주제 목록에서 "${TOPIC}"를 골라. 목록에 없으면 발행하지 말고 임시저장만 한 뒤 '주제 없음'이라고 보고해.`
    : "'주제'는 지금 선택된 기본값 그대로 둬.",
  "공개 설정은 '전체공개'로 둬.",
].join(' ');
const settingReport = `카테고리·주제·공개 설정(화면에서 읽은 값${CATEGORY || TOPIC ? `, 의도한 값: 카테고리 ${CATEGORY || '기본값'}, 주제 ${TOPIC || '기본값'}` : ''})`;
const AT_TEXT = AT ? `${AT.getFullYear()}년 ${AT.getMonth() + 1}월 ${AT.getDate()}일 ${pad(AT.getHours())}시 ${pad(AT.getMinutes())}분` : '';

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

const finish = {
  'draft-only': {
    goal: '입력하고 임시저장만 해 줘',
    rule: "- '발행', '예약발행' 버튼은 절대 누르지 마. 마지막에 누르는 건 상단의 '저장'(임시저장) 버튼 하나뿐이야.",
    steps: `8. 상단 '저장' 버튼을 눌러 임시저장해. 저장됐다는 표시(저장 완료 알림이나 저장 글 개수 변화)를 확인해.
9. 보고: 저장 성공 여부, 넣은 제목, 인용구 2개·소제목 ${d.sections.length}개가 제대로 들어갔는지, 에디터 전체 화면 스크린샷.`,
  },
  schedule: {
    goal: `입력한 뒤 ${AT_TEXT}에 올라가도록 '예약 발행'까지 해 줘`,
    rule: `- 반드시 '예약' 발행이어야 해. '현재'(즉시) 발행으로 올리면 안 돼. 예약 시각은 ${AT_TEXT} 하나뿐이야.
- 예약 시각을 그 값으로 정확히 맞출 수 없으면 발행하지 말고 임시저장만 한 뒤 '예약 실패'라고 보고해.`,
    steps: `8. 상단 '저장' 버튼으로 먼저 임시저장해.
9. 상단 초록색 '발행' 버튼을 눌러 발행 설정 창을 열어. ${settingSteps}
10. '발행 시간'에서 '예약'을 고르고 날짜를 ${AT ? `${AT.getFullYear()}-${pad(AT.getMonth() + 1)}-${pad(AT.getDate())}` : ''}, 시각을 ${AT ? `${pad(AT.getHours())}:${pad(AT.getMinutes())}` : ''}로 맞춰. 화면에 보이는 값을 다시 읽어 정확한지 확인해.
11. 설정 창 아래의 '발행' 확인 버튼을 눌러 예약을 확정해. 예약됐다는 안내를 확인하고, 가능하면 블로그 글 목록의 예약 글에서 이 제목이 ${AT_TEXT}로 잡혔는지 확인해.
12. 보고: 예약 성공 여부, 제목, 예약 시각(화면에서 읽은 값), ${settingReport}, 인용구 2개·소제목 ${d.sections.length}개 확인 결과, 발행 설정 창과 결과 화면 스크린샷.`,
  },
  publish: {
    goal: '입력한 뒤 바로 발행까지 해 줘',
    rule: '- 이 글 1편만 발행해. 다른 임시저장 글이나 예약 글은 건드리지 마.',
    steps: `8. 상단 '저장' 버튼으로 먼저 임시저장해.
9. 상단 초록색 '발행' 버튼을 눌러 발행 설정 창을 열어. ${settingSteps} 발행 시간은 '현재'로 둬.
10. 설정 창 아래의 '발행' 확인 버튼을 눌러. 글이 올라간 주소(https://blog.naver.com/${BLOG_ID}/숫자)를 확인해.
11. 보고: 발행 성공 여부, 제목, 글 주소, ${settingReport}, 인용구 2개·소제목 ${d.sections.length}개 확인 결과, 발행된 글 화면 스크린샷.`,
  },
}[MODE];

const prompt = `네이버 블로그 스마트에디터에 아래 원고를 그대로 ${finish.goal}.

절대 규칙:
${finish.rule}
- 글자를 고치거나 줄이거나 덧붙이지 말고 원고 그대로 넣어. '(빈 줄)'은 빈 문단 하나를 뜻해.
- 로그인이 풀려 있으면 아무것도 입력하지 말고 '로그인 필요'라고만 보고해.
- 시작 전에 이 블로그의 발행 글·예약 글 중에 같은 제목이 이미 있으면 아무것도 하지 말고 '중복'이라고 보고해.
- 다른 글을 지우거나 고치지 마.

순서:
1. https://blog.naver.com/${BLOG_ID}/postwrite 를 열어. '작성 중인 글이 있습니다' 같은 이어쓰기 팝업이 뜨면 '취소'를 눌러 새 글로 시작하고, 도움말 패널은 닫아.
2. 제목 칸에 [제목]을 넣어.
3. 본문 첫 칸에서 상단 툴바 '인용구' → '포스트잇' 스타일을 넣고 [1]의 줄들을 입력한 뒤, 인용구 밖으로 나와 새 본문 줄을 만들어.
4. [2]를 일반 본문으로 입력해.
5. 각 섹션은 상단 툴바 '본문' 서식 드롭다운에서 '소제목'을 골라 소제목 한 줄을 쓰고, 다음 줄은 다시 '본문' 서식으로 바꿔 문단들을 입력해.
6. 상단 툴바 '인용구' → '말풍선' 스타일로 요약 제목 한 줄을 넣고, 인용구 밖으로 나와.
7. 마지막 본문 문단들을 입력해.
${finish.steps}

원고:
${body}`;

// 어사이드 진행 기록(화면 구조·생각 과정)은 길어서 data/에 따로 남기고, 화면에는 최종 보고만 보여준다.
const label = { 'draft-only': '임시저장', schedule: `예약 발행(${AT_TEXT})`, publish: '즉시 발행' }[MODE];
if (args.includes('--dry-run')) { console.log(`[미리보기] ${draftFile} → ${BLOG_ID} ${label}\n`); console.log(prompt); process.exit(0); }
ensureDirs();
const logFile = path.join(DATA_DIR, `aside-${path.basename(path.dirname(draftFile))}-${path.basename(draftFile, '.json')}.log`);
const logFd = fs.openSync(logFile, 'w');
console.log(`[어사이드] ${draftFile} → ${BLOG_ID} ${label} 요청 (원고 ${body.length}자, 진행 기록: ${logFile})`);
const r = spawnSync('aside', ['exec', '--timeout', '25m', prompt], { stdio: ['ignore', 'inherit', logFd] });
fs.closeSync(logFd);
if (r.error) { console.error('aside 명령을 실행하지 못했습니다. 어사이드 CLI가 설치돼 있는지 확인하세요:', r.error.message); process.exit(1); }
if (r.status !== 0) console.error(`[어사이드] 실패 또는 시간 초과 (종료 코드 ${r.status}). 진행 기록을 확인하세요: ${logFile}`);
process.exit(r.status ?? 1);

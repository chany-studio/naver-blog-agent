/**
 * 스마트에디터 ONE 자동 입력 모듈 (블로그 독립적)
 *
 * 사용법:
 *   node write_post.js <원고.json>            # 입력만 하고 저장하지 않음 (검수용, 창 유지)
 *   node write_post.js <원고.json> --save     # 입력 후 '저장'(임시저장) 클릭
 *
 * 원고 JSON 형식 (지침 §7-1 '1분10년 템플릿' 구조):
 * {
 *   "title": "게시글 제목",
 *   "postit": ["제목 문단1", "제목 문단2", "© 1분 10년"],
 *   "intro": ["안녕하세요. 1분 10년 입니다.", "장면 문단", ...],
 *   "sections": [
 *     { "heading": "소제목 1", "paras": ["문단", ...] },
 *     { "heading": "소제목 2", "paras": [...] },
 *     { "heading": "소제목 3", "paras": [...] }
 *   ],
 *   "balloon": "오늘의 3줄 요약",
 *   "outro": ["✔️요약1", "✔️요약2", "✔️요약3", "행동 CTA", "짧은 출처", "면책 문구"]
 * }
 *
 * 발행·예약발행 버튼은 절대 누르지 않는다 (지침 §10).
 */
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const { DATA_DIR, projectPath, ensureDirs, loadConfig } = require('./lib/paths');
const config = loadConfig();
const draftFile = process.argv[2];
const DO_SAVE = process.argv.includes('--save');

if (!draftFile) { console.error('원고 JSON 경로를 지정하세요.'); process.exit(1); }
const draft = JSON.parse(fs.readFileSync(draftFile));
const BLOG_ID = config.targetBlogId;
if (BLOG_ID.startsWith('CHANGE_ME')) { console.error('config.json의 targetBlogId를 설정하세요.'); process.exit(1); }

(async () => {
  ensureDirs();
  const context = await chromium.launchPersistentContext(projectPath(config.postProfileDir || 'profile'), {
    channel: 'chrome', headless: false,
    viewport: { width: 1600, height: 1000 },
    args: ['--disable-blink-features=AutomationControlled'],
  });
  const page = context.pages()[0] || (await context.newPage());

  console.log(`[1] 에디터 열기: ${BLOG_ID}`);
  await page.goto(`https://blog.naver.com/${BLOG_ID}/postwrite`, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForTimeout(7000);

  // 팝업 정리 (이어쓰기 확인/도움말 등) — 뒤늦게 뜨는 경우 대비해 반복 처리
  const dismissPopups = async () => {
    for (let i = 0; i < 3; i++) {
      let acted = false;
      // 이어쓰기 등 confirm 팝업: '취소' (새 글로 시작)
      try {
        const cancel = page.locator('.se-popup-button-cancel, .se-popup button:has-text("취소")').first();
        if (await cancel.isVisible({ timeout: 1200 })) { await cancel.click(); acted = true; await page.waitForTimeout(800); }
      } catch (_) {}
      // 도움말 패널 닫기
      try {
        const close = page.locator('.se-help-panel-close-button, button[aria-label="도움말 닫기"]').first();
        if (await close.isVisible({ timeout: 800 })) { await close.click(); acted = true; await page.waitForTimeout(500); }
      } catch (_) {}
      if (!acted) break;
    }
  };
  await page.waitForTimeout(2000);
  await dismissPopups();

  // 스마트에디터가 이모지 변형 선택자(U+FE0F) 뒤 텍스트를 유실시키므로 텍스트형 문자로 정규화
  const sanitize = (t) => t.replace(/️/g, '');
  const typeParas = async (paras) => {
    for (let i = 0; i < paras.length; i++) {
      if (i > 0) await page.keyboard.press('Enter');
      const t = paras[i];
      if (t) { await page.keyboard.insertText(sanitize(t)); await page.waitForTimeout(120); }
    }
  };

  // === 제목 ===
  console.log('[2] 제목 입력');
  await page.click('.se-documentTitle .se-text-paragraph');
  await page.waitForTimeout(500);
  await page.keyboard.insertText(draft.title);

  // === 본문 첫 문단으로 이동 ===
  await page.click('.se-component.se-text .se-text-paragraph');
  await page.waitForTimeout(400);

  // === 포스트잇 인용구 ===
  console.log('[3] 포스트잇 인용구');
  const insertQuotation = async (styleKey) => {
    // styleKey: 'quotation_postit' | 'quotation_bubble' 등 — 상단 툴바 드롭다운 사용
    await page.click('button.se-document-toolbar-select-option-button[data-name="quotation"]');
    await page.waitForTimeout(700);
    await page.click(`.se-toolbar-option-insert-quotation-${styleKey}-button`, { timeout: 5000 });
    await page.waitForTimeout(900);
  };
  const escapeToNewBlock = async () => {
    // 인용구 등 특수 컴포넌트에서 빠져나와 문서 끝에 새 본문 블록 추가
    await page.keyboard.press('Escape').catch(() => {});
    await page.waitForTimeout(300);
    await page.click('.se-canvas-bottom-button', { timeout: 5000 }).catch(() => {});
    await page.waitForTimeout(600);
  };
  try {
    await insertQuotation('quotation_postit');
    await typeParas(draft.postit);
    await escapeToNewBlock();
  } catch (e) { console.log('  포스트잇 삽입 실패:', e.message); }

  // === 서론 ===
  console.log('[4] 서론');
  await typeParas(['', ...draft.intro]);

  // === 섹션 3개 ===
  const setFormat = async (optClass) => {
    try {
      await page.click('button[data-name="text-format"]');
      await page.waitForTimeout(700);
      await page.click(`.se-toolbar-option-text-format-${optClass}-button`, { timeout: 4000 });
      await page.waitForTimeout(500);
    } catch (e) { console.log(`  서식(${optClass}) 실패:`, e.message); }
  };
  const setHeadingFormat = () => setFormat('sectionTitle');
  const setBodyFormat = () => setFormat('text');

  for (let s = 0; s < draft.sections.length; s++) {
    console.log(`[5.${s + 1}] 섹션 ${s + 1}`);
    const sec = draft.sections[s];
    await page.keyboard.press('Enter');
    await setHeadingFormat();
    await page.keyboard.insertText(sec.heading);
    await page.keyboard.press('Enter');
    await setBodyFormat();
    await typeParas(['', ...sec.paras]);
  }

  // === 말풍선 인용구 (요약 제목) ===
  console.log('[6] 말풍선 요약 제목');
  await page.keyboard.press('Enter');
  try {
    await insertQuotation('quotation_bubble');
    await page.keyboard.insertText(draft.balloon);
    await escapeToNewBlock();
  } catch (e) { console.log('  말풍선 삽입 실패:', e.message); }

  // === 마무리 ===
  console.log('[7] 요약·CTA·면책');
  await typeParas(['', ...draft.outro]);

  // === 결과 검증 (구조 덤프 + 스크린샷) ===
  const verify = await page.evaluate(() => {
    const comps = Array.from(document.querySelectorAll('.se-component')).map((c) => {
      const cls = c.className.match(/se-(documentTitle|text|quotation|horizontalLine|image|sticker)/);
      return {
        type: cls ? cls[1] : c.className.split(' ')[1] || '?',
        quoteStyle: (c.className.match(/se-l-(\w+)/) || [])[1] || null,
        chars: (c.innerText || '').replace(/\s/g, '').length,
        preview: (c.innerText || '').trim().slice(0, 30).replace(/\n/g, ' '),
      };
    });
    return comps;
  }).catch(() => []);
  const shotName = `editor-result-${path.basename(draftFile, '.json')}.png`;
  await page.screenshot({ path: path.join(DATA_DIR, shotName), fullPage: true }).catch(() => {});
  fs.writeFileSync(
    path.join(DATA_DIR, `editor-verify-${path.basename(draftFile, '.json')}.json`),
    JSON.stringify(verify, null, 2)
  );
  console.log(`[검증] 컴포넌트 ${verify.length}개, 스크린샷 data/${shotName}`);
  verify.forEach((c, i) => console.log(`  ${i}: ${c.type}${c.quoteStyle ? '/' + c.quoteStyle : ''} ${c.chars}자 | ${c.preview}`));

  // === 저장 ===
  if (DO_SAVE) {
    console.log('[8] 임시저장 클릭');
    const saveBtn = page.locator('button:has-text("저장")').first();
    await saveBtn.click();
    await page.waitForTimeout(3000);
    console.log('임시저장 완료 (발행 버튼은 누르지 않음)');
    await context.close();
  } else if (process.argv.includes('--hold')) {
    console.log('[8] 저장하지 않음 — 검수용으로 창을 유지합니다. 확인 후 창을 직접 닫으세요.');
    await page.waitForEvent('close', { timeout: 0 }).catch(() => {});
  } else {
    console.log('[8] 저장하지 않음 (dry-run) — 검증 후 종료합니다.');
    await context.close();
  }
  process.exit(0);
})();

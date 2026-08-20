# 네이버 블로그 포스팅 자동화 에이전트

"1분 10년" 컨셉(아들 화자, 50~70대 부모님 건강) 네이버 블로그 자동화 프로젝트.
최상위 기준은 `guideline/guideline.md`이며, 지침과 이 문서가 충돌하면 지침을 따른다.

## `시작` 명령 (지침 §10)

사용자가 `시작`이라고 입력하면 아래 파이프라인을 자동 실행한다.
발행·예약발행 버튼은 절대 누르지 않는다. 종료 지점은 임시저장이다.

1. **수집 (병렬)**: `node collect_final.js` (건강·의학 트렌드) + RSS·`node fetch_posts.js 20` (최근 글 말뭉치)
2. **기획 (직렬·단독)**: `agents/planner.md` 지시서로 서브에이전트 1명 — 주제 5개 선정 + 배정표(`drafts/<날짜>/assignment.json`)
3. **집필 (병렬 5명)**: `agents/writer.md` 지시서로 집필자 5명 동시 투입 — 각자 배정 1건 → `drafts/<날짜>/N.json`
4. **검수 (병렬 5명·교차)**: `agents/auditor.md` 지시서로 검수자 5명 — 집필자와 분리, FAIL은 원 집필자에게 SendMessage로 반려 → 수정 → 재검수 (PASS까지 반복)
5. **입력 (직렬)**: PASS 원고만 `node write_post.js drafts/<날짜>/N.json --save` 순차 실행 → 임시저장
6. **완료 보고**: 5개 제목·주제 근거·출처·중복검사·공식 분산·컴포넌트 수치·저장 성공 여부

## 필수 규칙

- 로그인은 항상 사용자가 직접 한다. 비밀번호를 대신 입력하거나 저장하지 않는다.
- `profile/`(수집용)·`profile-post/`(발행용) 세션 디렉터리는 절대 커밋·공유하지 않는다.
- 발행 대상 블로그는 `config.json`의 `targetBlogId`.
- 크리에이터 어드바이저 API는 HMAC 서명이 필요하므로 직접 호출하지 않는다 — SPA가 호출하게 두고 응답을 캡처한다 (`collect_final.js` 방식).
- 스마트에디터 입력 시 이모지 변형 선택자(U+FE0F)는 `write_post.js`의 sanitize가 자동 제거한다.
- 세션 만료 시 스크립트가 로그인 창을 띄운다 — 사용자에게 로그인을 요청하고 대기하라.

## 파일 구조

- `collect.js` / `collect_final.js` — 크리에이터 어드바이저 트렌드 수집
- `fetch_posts.js` — 스타일 블로그 본문 말뭉치 수집
- `write_post.js` — 스마트에디터 자동 입력 + 임시저장 (원고 JSON 형식은 파일 상단 주석)
- `login_post_profile.js` — 발행용 프로필 최초 로그인
- `agents/planner.md`, `agents/writer.md`, `agents/auditor.md` — 파트장 지시서
- `config.json` — 블로그 ID·브랜드 문구 (팀원별로 수정)
- `guideline/guideline.md` — 운영지침 원문

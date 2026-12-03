# 네이버 블로그 포스팅 자동화 에이전트

네이버 블로그 자동화 프로젝트. 기본 컨셉은 "1분 10년"(아들 화자, 50~70대 부모님 건강)이고, 주제·독자·화자·출처 기준은 블로그 프로필(`blog-profile.md`)로 사람마다 바꿀 수 있다.
최상위 기준은 `skills/naver-blog-guideline/guideline.md`이며, 지침과 이 문서가 충돌하면 지침을 따른다. 분야 설정은 블로그 프로필이 지침보다 우선한다 (지침 §0).

## `시작` 명령 (지침 §10)

사용자가 `시작`이라고 입력하면 아래 파이프라인을 자동 실행한다.
기본은 발행·예약발행 버튼을 누르지 않고 임시저장에서 끝난다. `config.json`의 `saveMode`가 `schedule`이면 검수 PASS 글을 `publishTimes` 시각에 예약 발행, `publish`면 즉시 발행한다 (어사이드 입력 전용, 지침 §10).

### 두 가지 발동 모드

| 입력 | 모드 | 1단계 동작 |
|---|---|---|
| `시작` | 전자동 | 트렌드에서 키워드까지 전부 자동 선정 |
| `시작 당뇨약` | 키워드 주입 | 트렌드 자동 선정을 건너뛰고 그 키워드로 5개 세부 주제 파생 |
| `시작 당뇨약, 요로결석` | 복수 키워드 주입 | 주어진 키워드를 5개 글에 배분 |

키워드 주입 모드에서도 최근 글 확인·중복 검사·유형 배분·제목 채점·검수 게이트는 전부 그대로 수행한다.

### 파이프라인

1. **수집**: `node fetch_rss.js` (최근 글 목록 → `data/posts-<블로그ID>.json`) → `node fetch_posts.js 20` (본문 말뭉치). 트렌드는 `node collect_final.js`로 병렬 수집. 키워드 주입 모드에서는 트렌드 수집을 건너뛰어도 되지만 **RSS·본문 수집은 중복 검사에 필요하므로 건너뛰지 않는다.**
2. **기획 (직렬·단독)**: `blog-planner` 서브에이전트 1명 — 유형 배분(홈판형 3·검색형 1·이슈성 1) + 주제 5개 + 키워드·제목 형식 배정 → `drafts/<날짜>/assignment.json`
3. **집필 (병렬 5명)**: `blog-writer` 서브에이전트 5명 동시 투입 — 각자 배정 1건 → `drafts/<날짜>/N.json`
4. **검수 (병렬 5명·교차)**: `blog-auditor` 서브에이전트 5명 — 집필자와 분리, FAIL은 원 집필자에게 SendMessage로 반려 → 수정 → 재검수 (PASS까지 반복)
5. **전체 분산 검사 (직렬)**: 5개가 전부 PASS여도 오케스트레이터가 제목 형식 분산 상한과 유형 구성을 확인한다 (`agents/blog-auditor.md` 마지막 절). 초과하면 해당 글을 다시 쓴다.
6. **입력 (직렬)**: PASS 원고만 순차 실행 → `saveMode`에 따라 임시저장 / 예약 발행 / 즉시 발행. `config.json`의 `inputMethod`가 `aside`면 `node aside_save.js drafts/<날짜>/N.json`(어사이드 브라우저), 아니면 `node write_post.js drafts/<날짜>/N.json --save`(크롬 직접)
7. **완료 보고**: 5개 제목·유형 구성·메인 키워드·주제 근거·출처·중복검사·제목 형식 분산 수치·말버릇 횟수·컴포넌트 수치·저장 성공 여부

## 필수 규칙

- 로그인은 항상 사용자가 직접 한다. 비밀번호를 대신 입력하거나 저장하지 않는다.
- `profile/`(수집용)·`profile-post/`(발행용) 세션 디렉터리는 절대 커밋·공유하지 않는다.
- 발행 대상 블로그는 `config.json`의 `targetBlogId`.
- 크리에이터 어드바이저 API는 HMAC 서명이 필요하므로 직접 호출하지 않는다 — SPA가 호출하게 두고 응답을 캡처한다 (`collect_final.js` 방식).
- 스마트에디터 입력 시 이모지 변형 선택자(U+FE0F)는 `write_post.js`의 sanitize가 자동 제거한다.
- 세 유형(홈판형·검색형·이슈성) 모두 지침 §7-1의 9개 컴포넌트 구조를 똑같이 쓴다. `write_post.js`가 이 구조 하나만 다루기 때문이다. 유형에 따라 달라지는 것은 제목 공식·정보와 주관의 비율·소제목 역할·분량이다.
- 말버릇(`voiceHabits`)의 반복은 검수에서 지적하지 않는다. 사람은 자기 말버릇을 교정하지 못하며, 그 반복이 개인 특색이다.
- 세션 만료 시 스크립트가 로그인 창을 띄운다 — 사용자에게 로그인을 요청하고 대기하라.

## 파일 구조

- `collect.js` / `collect_final.js` — 크리에이터 어드바이저 트렌드 수집
- `fetch_rss.js` — RSS로 최근 발행 글 목록 수집 (`fetch_posts.js`의 선행 단계)
- `fetch_posts.js` — 스타일 블로그 본문 말뭉치 수집
- `write_post.js` — 스마트에디터 자동 입력 + 임시저장 (원고 JSON 형식은 파일 상단 주석)
- `aside_save.js` — 같은 원고를 어사이드 브라우저에 넘겨 입력 + 임시저장 (`inputMethod: "aside"`, 맥 전용, 진행 기록은 `data/aside-*.log`)
- `login_post_profile.js` — 발행용 프로필 최초 로그인
- `agents/blog-planner.md`, `agents/blog-writer.md`, `agents/blog-auditor.md` — 서브에이전트 정의
- `commands/` — 슬래시 명령 (`/naver-blog-agent:start`, `:setup`, `:collect`)
- `.claude-plugin/` — 플러그인 매니페스트
- `config.json` — 블로그 ID·브랜드 문구·유형 배분(`postTypeMix`)·말버릇(`voiceHabits`)·트렌드 카테고리(`trendCategories`)·프로필 파일(`profileFile`)·끝나는 지점(`saveMode`·`publishTimes`)·발행 카테고리(`publishCategory`)·네이버 주제(`naverTopic`) (팀원별로 수정)
- `blog-profile.md` — 블로그 프로필: 주제·독자·화자·소재·출처 기준 (팀원별, 커밋 안 함). 없으면 `profiles/1분10년.md`를 쓴다. 양식은 `profiles/_양식.md`
- `skills/naver-blog-guideline/` — 운영지침 스킬 (`SKILL.md` 진입점 + `guideline.md` 전문)

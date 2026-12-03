# 설치 가이드

두 가지 방법이 있습니다. **플러그인 설치가 더 간단합니다.**

---

## 방법 1 — Claude Code 플러그인 (권장)

### 사전 준비물

1. **Claude Code** — https://claude.com/claude-code (구독 계정 필요)
2. **Node.js 18 이상** — https://nodejs.org
3. **Google Chrome**
4. **본인 네이버 계정** — 발행할 블로그가 연결된 계정
5. **GitHub 계정과 저장소 초대** — 플러그인 저장소(`chany-studio/naver-blog-agent`)는 비공개입니다. 담당자에게 GitHub 초대를 받아 수락해야 설치할 수 있습니다.

### 설치

블로그 작업용 폴더를 하나 만들고 그 안에서 Claude Code를 엽니다.

```bash
mkdir ~/my-blog && cd ~/my-blog && claude
```

Claude Code 안에서 마켓플레이스를 추가하고 플러그인을 설치합니다.

```
/plugin marketplace add chany-studio/naver-blog-agent
/plugin install naver-blog-agent@naver-blog-marketplace
```

마켓플레이스 등록은 **GitHub 주소**로 해도 됩니다. 아래 둘 다 같은 결과입니다 (브라우저 주소창의 주소를 그대로 붙여 넣어도 됩니다).

```
/plugin marketplace add https://github.com/chany-studio/naver-blog-agent.git
/plugin marketplace add https://github.com/chany-studio/naver-blog-agent
```

> **주의**: 반드시 위처럼 `owner/repo` 형태나 GitHub 주소로 추가하세요.
> 로컬 폴더 경로(`/plugin marketplace add ./naver-blog-agent`)로 추가하면 그 폴더의 `config.json`과 `profile-post/` 로그인 세션까지 플러그인 캐시로 복사됩니다.

설치가 끝나면 최초 1회 준비를 돌립니다.

```
/naver-blog-agent:setup
```

이 명령이 알아서 해 주는 것:

- Playwright와 Chromium 설치
- `config.json` 생성 (블로그 ID를 물어봅니다)
- 네이버 로그인 창 띄우기 — **로그인은 직접 하셔야 합니다**

### 매일 쓰는 법

```
/naver-blog-agent:start
```

주제를 정해두셨다면 뒤에 붙이면 됩니다.

```
/naver-blog-agent:start 당뇨약
```

---

## 방법 2 — 저장소 직접 내려받기

플러그인을 쓰지 않고 폴더를 통째로 받아 쓰는 방식입니다. 비개발자 팀원용 실행 파일(`1_INSTALL`, `2_LOGIN`, `3_START`)이 들어 있습니다.

```bash
git clone https://github.com/chany-studio/naver-blog-agent.git ~/naver-blog-agent
cd ~/naver-blog-agent
npm install
npx playwright install chromium
```

### 본인 설정

```bash
cp config.example.json config.json
```

`config.json`을 열어 본인 값으로 고칩니다.

| 항목 | 설명 |
|---|---|
| `targetBlogId` | 글을 저장할 블로그 ID (`blog.naver.com/여기부분`) |
| `collectChannelId` | 크리에이터 어드바이저 채널 ID (보통 블로그 ID와 같음) |
| `styleBlogId` | 말투를 학습할 참고 블로그 ID |
| `postTypeMix` | 하루 글 유형 배분 (기본 홈판형 3 · 검색형 1 · 이슈성 1) |
| `voiceHabits` | 자주 쓰는 말버릇 — 글에 개인 특색을 넣는 데 씁니다 |
| `inputMethod` | 입력 방식 — `playwright`(기본, 크롬 직접) 또는 `aside`(어사이드 브라우저, 맥) |
| `saveMode` | 끝나는 지점 — `draft-only`(기본, 임시저장) · `schedule`(예약 발행, 어사이드 전용) · `publish`(즉시 발행, 어사이드 전용) |
| `publishTimes` | 예약 발행 시각. N번 글이 N번째 시각에 올라갑니다 (기본 09:00·12:00·15:00·18:00·21:00) |
| `publishCategory` | 발행할 블로그 카테고리. "상위 > 하위" 형태 (예: `"(주)LALA > AI임직원교육"`). 비우면 블로그 기본 카테고리 |
| `naverTopic` | 네이버 주제 (예: `"건강·의학"`, `"요리·레시피"`). 비우면 블로그 기본 주제 |
| `profileFile` | 블로그 프로필 파일 (기본 `blog-profile.md`) — 주제·독자·화자·출처 기준 |
| `trendCategories` | 트렌드를 받을 크리에이터 어드바이저 카테고리 (예: `["요리·레시피"]`) |

### 블로그 주제 바꾸기 (블로그 프로필)

기본 설정은 "1분 10년"(부모님 건강, 아들 화자)입니다. 다른 주제로 쓰려면 `profiles/_양식.md`를 작업 폴더에 `blog-profile.md`로 복사해 채우거나, Claude에게 `블로그 프로필 만들어줘`라고 하면 질문하면서 대신 채워 줍니다. 채운 예시는 `profiles/1분10년.md`를 보세요. 제목 공식·글 구조·검수 규칙은 주제와 상관없이 그대로 적용됩니다.

`config.json`은 개인 파일이라 git에 올라가지 않습니다. 마음껏 고치세요.

### 네이버 로그인 (최초 1회)

```bash
node login_post_profile.js
```

- 로그인 창에서 **"로그인 상태 유지" 반드시 체크** (안 하면 매번 다시 로그인)
- 비밀번호를 파일이나 채팅에 절대 남기지 마세요. 항상 창에서 직접 입력합니다.

### 사용법

```bash
cd ~/naver-blog-agent && claude
```

그리고 `시작` 이라고 입력합니다. 주제를 정했으면 `시작 당뇨약`처럼 씁니다.

---

## 선택 — 어사이드(Aside) 브라우저로 입력하기 (맥)

기본은 스크립트가 크롬 창을 띄워 직접 입력합니다. 어사이드 AI 브라우저를 쓰시는 분은 입력 단계를 어사이드에 맡길 수 있습니다. **지금은 맥에서만 확인했습니다.**

1. 어사이드 앱과 어사이드 CLI(`aside`)를 설치합니다.
2. **어사이드 앱 안에서** 어사이드 계정에 로그인합니다. 구글로 가입한 계정은 터미널(`aside login`)의 이메일·비밀번호로는 들어가지지 않습니다. 이메일 칸에 네이버 아이디를 넣지 마세요.
3. 어사이드 앱 브라우저에서 naver.com에 **직접** 로그인합니다 ("로그인 상태 유지" 체크).
4. `config.json`에서 `"inputMethod": "aside"`로 바꿉니다.

이후 `시작`의 입력 단계는 `aside_save.js`가 맡습니다. 글 1편에 몇 분 걸리고, 진행 기록은 `data/aside-*.log`에 남습니다. 돌아가는 동안 어사이드 창은 건드리지 마세요.

---

## 파이프라인

```
수집 → 유형 배분(홈판형 3·검색형 1·이슈성 1) → 주제 5개 선정
     → 집필 5명 병렬 → 교차 검수(FAIL 자동 반려·수정)
     → 제목 형식 분산 검사 → 블로그 임시저장
```

**발행은 자동으로 하지 않습니다.** 임시저장 목록에서 확인 후 직접 발행하세요.

## 주의사항

- `profile/`, `profile-post/` 폴더에는 본인 네이버 로그인 세션이 들어 있습니다. **절대 다른 사람에게 보내거나 커밋하지 마세요.** (`.gitignore`에 이미 등록됨)
- 실행 중 Chrome 창이 여러 번 뜨고 자동으로 움직입니다 — 닫지 말고 두세요.
- 로그인이 풀리면 스크립트가 로그인 창을 띄우고 기다립니다. 로그인만 해 주면 이어서 진행됩니다.
- 같은 블로그에 여러 명이 동시에 돌리면 임시저장이 섞입니다. 블로그당 1명씩 운영하세요.

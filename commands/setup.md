---
description: 최초 1회 설치 — 의존성 설치, config.json 생성, 네이버 로그인 안내
---

네이버 블로그 자동화를 이 폴더에서 쓸 수 있게 준비한다.

## 1. 실행 위치 확인

현재 작업 폴더가 운영자의 블로그 작업 폴더인지 확인한다. `config.json`, `data/`, `drafts/`, `profile-post/`는 전부 이 폴더에 생긴다.

## 2. 의존성 설치

플러그인 폴더에서 Playwright와 Chromium을 설치한다.

```bash
cd "${CLAUDE_PLUGIN_ROOT}" && npm install && npx playwright install chromium
```

브라우저 다운로드 때문에 몇 분 걸릴 수 있다. 완료 메시지가 나올 때까지 기다린다.

## 3. config.json 생성

작업 폴더에 `config.json`이 없으면 `${CLAUDE_PLUGIN_ROOT}/config.example.json`을 복사해서 만든다.

그다음 사용자에게 아래 세 가지를 물어 채운다. AskUserQuestion을 쓴다.

- `targetBlogId` — 글을 저장할 블로그 ID (`blog.naver.com/여기부분`)
- `collectChannelId` — 크리에이터 어드바이저 채널 ID (보통 블로그 ID와 같음)
- `styleBlogId` — 말투·구조를 학습할 참고 블로그 ID (본인 블로그에 글이 10개 이상 쌓였으면 본인 것)

`voiceHabits`는 운영자가 자주 쓰는 말버릇이다. 기본값을 그대로 둬도 되고, 사용자가 알려주면 그 값으로 채운다.

## 3-1. 블로그 프로필 만들기 (주제·내용 맞춤)

작업 폴더에 `blog-profile.md`가 없으면 먼저 묻는다: "1분 10년(부모님 건강, 아들 화자)을 그대로 쓰실까요, 내 블로그 주제로 새로 만들까요?"

- 그대로 쓰면: `${CLAUDE_PLUGIN_ROOT}/profiles/1분10년.md`를 작업 폴더의 `blog-profile.md`로 복사한다.
- 새로 만들면: `${CLAUDE_PLUGIN_ROOT}/profiles/_양식.md`의 10개 칸을 기준으로 AskUserQuestion으로 짧게 인터뷰한다. 한 번에 다 묻지 말고 2~3번에 나눈다.
  1. 블로그 주제와 이름, 한 줄 소개
  2. 누가 읽는지(독자)와 누가 쓰는지(화자·관계)
  3. 다룰 것과 다루지 않을 것, 평소 쓰는 글 세 갈래(홈판형 소재)
  4. 크리에이터 어드바이저 트렌드 카테고리 (예: 요리·레시피, 육아·결혼, 여행, 건강·의학)
  5. 정보 확인 기준 — 어떤 출처를 믿을지, 지어내면 안 되는 일, 필요한 면책 문구
  답을 바탕으로 `blog-profile.md`를 채운다. 사용자가 말하지 않은 칸은 주제에 맞게 제안해서 채우고, 다 쓴 뒤 전체를 보여 주며 고칠 곳이 있는지 확인받는다.
- 프로필 §5의 카테고리를 `config.json`의 `trendCategories`에, §1 블로그 이름에 맞춰 `brandName`·`greeting`·`copyright`를, §9의 면책 문구를 `disclaimer`에 넣는다.

나중에 주제를 바꾸고 싶으면 사용자가 "블로그 프로필 바꿔줘"라고 하면 된다. 이때도 위 인터뷰로 `blog-profile.md`와 `config.json`을 함께 고친다.

`inputMethod`도 같이 묻는다.

- `playwright` (기본) — 크롬 창을 띄워 직접 입력한다. 윈도우·맥 모두 된다. 4단계로 간다.
- `aside` — 어사이드(Aside) 브라우저가 입력한다. **맥에서만 확인된 방식이다.** 4-A단계로 간다.

## 4-A. 어사이드 준비 (`inputMethod`가 `aside`일 때만)

1. `aside --version`으로 어사이드 CLI가 있는지 본다. 없으면 사용자에게 어사이드 앱(aside.com)과 CLI 설치를 안내하고, 설치는 사용자 허락을 받은 뒤 한다.
2. 사용자에게 **어사이드 앱을 켜고 앱 안에서 어사이드 계정에 로그인**해 달라고 한다. 구글로 가입한 계정은 터미널 이메일·비밀번호로는 로그인되지 않는다. 터미널 이메일 칸에 **네이버 아이디를 넣지 말라**고 함께 알린다.
3. 사용자에게 **어사이드 앱 브라우저에서 naver.com에 직접 로그인**해 달라고 한다 ("로그인 상태 유지" 체크 권장).
4. 확인만 하는 작업으로 연결을 점검한다. 입력·글쓰기·로그인 시도는 시키지 않는다.

```bash
aside exec "https://www.naver.com 을 열어 네이버에 로그인돼 있는지만 확인하고, 내 블로그 주소(blog.naver.com/뒤 아이디)를 알려줘. 로그인 시도·입력·글쓰기·설정 변경은 하지 마."
```

알려준 블로그 주소가 `targetBlogId`와 다르면 사용자에게 어느 쪽이 맞는지 묻는다. 확인되면 4단계는 건너뛰고 5단계로 간다.

## 4. 네이버 로그인 (`inputMethod`가 `playwright`일 때)

로그인은 **반드시 사용자가 직접 한다.** 비밀번호를 대신 입력하거나 파일에 저장하지 않는다.

```bash
NAVER_BLOG_DIR="$(pwd)" node "${CLAUDE_PLUGIN_ROOT}/login_post_profile.js"
```

창이 뜨면 사용자에게 이렇게 안내한다.

> 로그인 창이 열렸습니다. **"로그인 상태 유지"를 체크하고** 본인 계정으로 로그인해 주세요.

로그인이 끝나면 세션이 작업 폴더의 `profile-post/`에 저장된다. 이 폴더는 절대 공유하거나 커밋하지 않는다.

## 5. 완료 보고

준비된 항목과 다음에 할 일(`/naver-blog-agent:start`)을 알려준다.

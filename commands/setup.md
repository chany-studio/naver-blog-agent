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

## 4. 네이버 로그인

로그인은 **반드시 사용자가 직접 한다.** 비밀번호를 대신 입력하거나 파일에 저장하지 않는다.

```bash
NAVER_BLOG_DIR="$(pwd)" node "${CLAUDE_PLUGIN_ROOT}/login_post_profile.js"
```

창이 뜨면 사용자에게 이렇게 안내한다.

> 로그인 창이 열렸습니다. **"로그인 상태 유지"를 체크하고** 본인 계정으로 로그인해 주세요.

로그인이 끝나면 세션이 작업 폴더의 `profile-post/`에 저장된다. 이 폴더는 절대 공유하거나 커밋하지 않는다.

## 5. 완료 보고

준비된 항목과 다음에 할 일(`/naver-blog-agent:start`)을 알려준다.

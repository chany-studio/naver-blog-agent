---
description: 트렌드와 최근 발행 글 말뭉치만 수집 (글은 쓰지 않음)
---

수집만 하고 끝낸다. 주제 선정·집필·저장은 하지 않는다.

작업 폴더를 `NAVER_BLOG_DIR`로 넘겨 실행한다.

## 1. 최근 발행 글 목록

```bash
NAVER_BLOG_DIR="$(pwd)" node "${CLAUDE_PLUGIN_ROOT}/fetch_rss.js"
```

## 2. 본문 말뭉치 (중복 검사·말투 학습용)

```bash
NAVER_BLOG_DIR="$(pwd)" node "${CLAUDE_PLUGIN_ROOT}/fetch_posts.js" 20
```

## 3. 검색 유입 트렌드

```bash
NAVER_BLOG_DIR="$(pwd)" node "${CLAUDE_PLUGIN_ROOT}/collect_final.js"
```

Chrome 창이 뜬다. 세션이 만료됐으면 로그인 창이 나오므로, 사용자에게 직접 로그인해 달라고 요청하고 기다린다.

## 4. 보고

수집된 글 개수, 트렌드 키워드 상위 항목, 저장된 파일 경로를 정리해 알려준다.

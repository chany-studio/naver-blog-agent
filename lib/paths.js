/**
 * 실행 위치 해석 — 저장소를 직접 클론해 쓰는 경우와 Claude Code 플러그인으로 설치한 경우를 모두 지원한다.
 *
 * 데이터·설정·세션은 항상 "작업 폴더"(운영자의 블로그 폴더)에 둔다.
 * 스크립트 자신은 플러그인 캐시 안에 있을 수 있으므로 __dirname을 데이터 경로로 쓰지 않는다.
 *
 * 우선순위: NAVER_BLOG_DIR 환경변수 > 현재 작업 폴더(cwd)
 */
const fs = require('fs');
const path = require('path');

const PROJECT_DIR = process.env.NAVER_BLOG_DIR || process.cwd();

const projectPath = (...p) => path.join(PROJECT_DIR, ...p);
const DATA_DIR = projectPath('data');
const DRAFTS_DIR = projectPath('drafts');

function ensureDirs() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.mkdirSync(DRAFTS_DIR, { recursive: true });
}

function loadConfig() {
  const f = projectPath('config.json');
  if (!fs.existsSync(f)) {
    console.error(`설정 파일이 없습니다: ${f}`);
    console.error('config.example.json을 config.json으로 복사한 뒤 블로그 ID를 채우세요.');
    process.exit(1);
  }
  return JSON.parse(fs.readFileSync(f));
}

function requireField(config, key) {
  if (!config[key]) {
    console.error(`config.json의 ${key}를 설정하세요.`);
    process.exit(1);
  }
  return config[key];
}

module.exports = { PROJECT_DIR, DATA_DIR, DRAFTS_DIR, projectPath, ensureDirs, loadConfig, requireField };

#!/bin/bash
# 네이버 블로그 자동화 에이전트 — 설치 도우미
# 더블클릭하면 실행됩니다.

cd "$(dirname "$0")" || exit 1

echo ""
echo "======================================"
echo "  네이버 블로그 자동화 에이전트 설치"
echo "======================================"
echo ""

# 1. Node.js 확인
if ! command -v node >/dev/null 2>&1; then
  echo "❌ Node.js가 설치되어 있지 않습니다."
  echo ""
  echo "   1) https://nodejs.org 접속"
  echo "   2) 왼쪽 큰 버튼(LTS)을 눌러 다운로드"
  echo "   3) 받은 파일을 열어 '계속' 눌러 설치"
  echo "   4) 설치가 끝나면 이 창을 닫고 다시 더블클릭하세요"
  echo ""
  read -p "엔터를 누르면 창이 닫힙니다..."
  exit 1
fi
echo "✅ Node.js 확인 완료 ($(node --version))"

# 2. Chrome 확인
if [ ! -d "/Applications/Google Chrome.app" ]; then
  echo "❌ Google Chrome이 설치되어 있지 않습니다."
  echo "   https://www.google.com/chrome 에서 설치한 뒤 다시 실행하세요."
  echo ""
  read -p "엔터를 누르면 창이 닫힙니다..."
  exit 1
fi
echo "✅ Chrome 확인 완료"

# 3. 필요한 프로그램 설치
echo ""
echo "필요한 파일을 내려받는 중입니다. 1~3분 걸립니다..."
npm install --silent 2>&1 | tail -3
if [ $? -ne 0 ]; then
  echo "❌ 설치 중 문제가 생겼습니다. 위 메시지를 담당자에게 보내주세요."
  read -p "엔터를 누르면 창이 닫힙니다..."
  exit 1
fi
echo "✅ 설치 완료"

# 4. 개인 설정 파일 만들기
if [ ! -f config.json ]; then
  cp config.example.json config.json
  echo "✅ 개인 설정 파일(config.json)을 만들었습니다"
  NEED_CONFIG=1
else
  echo "✅ 개인 설정 파일이 이미 있습니다"
  NEED_CONFIG=0
fi

echo ""
echo "======================================"
echo "  설치가 끝났습니다!"
echo "======================================"
echo ""

if [ "$NEED_CONFIG" = "1" ]; then
  echo "▶ 다음 할 일 (딱 2가지)"
  echo ""
  echo "  1. config.json 파일을 열어서 본인 블로그 주소를 넣으세요."
  echo "     (지금 자동으로 열어 드립니다)"
  echo ""
  echo "  2. 그 다음 '2_LOGIN_MAC.command' 를 더블클릭하세요."
  echo ""
  sleep 2
  open -e config.json
else
  echo "▶ '2_LOGIN_MAC.command' 를 더블클릭해 로그인하세요."
  echo ""
fi

read -p "엔터를 누르면 창이 닫힙니다..."

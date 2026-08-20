#!/bin/bash
# 네이버 블로그 로그인 — 최초 1회만 실행하면 됩니다.
# 더블클릭하면 실행됩니다.

cd "$(dirname "$0")" || exit 1

echo ""
echo "======================================"
echo "  네이버 블로그 로그인"
echo "======================================"
echo ""

if [ ! -f config.json ]; then
  echo "❌ 먼저 '1_INSTALL_MAC.command'를 더블클릭해 설치를 마쳐주세요."
  echo ""
  read -p "엔터를 누르면 창이 닫힙니다..."
  exit 1
fi

if grep -q "CHANGE_ME" config.json; then
  echo "❌ config.json에 본인 블로그 주소를 아직 넣지 않으셨습니다."
  echo "   지금 파일을 열어 드릴 테니 CHANGE_ME 부분을 고쳐주세요."
  echo ""
  sleep 2
  open -e config.json
  read -p "수정하고 저장한 뒤 엔터를 누르세요..."
fi

echo "잠시 후 크롬 창이 열립니다."
echo ""
echo "  ⚠️  창이 뜨면 본인 네이버 계정으로 로그인하세요."
echo "  ⚠️  '로그인 상태 유지'를 꼭 체크하세요! (안 하면 매번 다시 해야 합니다)"
echo ""
echo "  로그인이 끝나면 창은 자동으로 닫힙니다."
echo ""

node login_post_profile.js

echo ""
echo "======================================"
echo "  로그인 완료!"
echo "======================================"
echo ""
echo "이제 사용할 준비가 끝났습니다."
echo "'HOWTO.md' 파일을 열어 다음 단계를 확인하세요."
echo ""
read -p "엔터를 누르면 창이 닫힙니다..."

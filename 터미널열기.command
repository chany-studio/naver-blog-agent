#!/bin/bash
# 이 폴더에서 터미널을 엽니다. Claude Code를 실행할 때 사용하세요.
cd "$(dirname "$0")" || exit 1

clear
echo ""
echo "======================================"
echo "  네이버 블로그 자동화 에이전트"
echo "======================================"
echo ""
echo "  아래를 입력하고 엔터를 누르세요:"
echo ""
echo "      claude"
echo ""
echo "  그 다음 Claude가 뜨면 '시작' 이라고 입력하세요."
echo ""
echo "======================================"
echo ""

exec $SHELL

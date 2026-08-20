@echo off
chcp 949 > nul
cd /d "%~dp0"
title 네이버 블로그 자동화 에이전트 - 시작

cls
echo.
echo ======================================
echo   네이버 블로그 자동화 에이전트
echo ======================================
echo.

if not exist node_modules goto NOINSTALL

where claude >nul 2>nul
if errorlevel 1 goto NOCLI

echo   Claude Code 를 실행합니다.
echo.
echo   화면이 뜨면 아래 두 글자를 입력하고 엔터를 누르세요:
echo.
echo        시작
echo.
echo ======================================
echo.
timeout /t 3 >nul
call claude
exit /b 0

:NOCLI
echo   Claude Code 앱에서 이 폴더를 열어야 합니다.
echo.
echo   1. Claude Code 앱을 실행하세요
echo   2. "폴더 열기" ^(Open Folder^) 를 누르세요
echo   3. 아래 경로를 붙여넣으세요 ^(이미 복사해 두었습니다^):
echo.
echo      %CD%
echo.
echo   4. 폴더가 열리면 "시작" 이라고 입력하세요
echo.
echo ======================================
echo.
echo %CD%| clip
echo   ^(폴더 경로가 클립보드에 복사되었습니다. Ctrl+V 로 붙여넣으세요^)
echo.
pause
exit /b 0

:NOINSTALL
echo   [실패] 먼저 1_INSTALL.bat 을 두 번 눌러 설치를 마쳐주세요.
echo.
pause
exit /b 1

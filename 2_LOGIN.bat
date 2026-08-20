@echo off
chcp 949 > nul
cd /d "%~dp0"
title 네이버 블로그 자동화 에이전트 - 네이버 로그인

echo.
echo ======================================
echo   네이버 로그인 ^(처음 한 번만^)
echo ======================================
echo.

if not exist config.json goto NOCONFIG
if not exist node_modules goto NOINSTALL

findstr /C:"CHANGE_ME" config.json >nul 2>nul
if not errorlevel 1 goto NEEDEDIT
goto DOLOGIN

:NOINSTALL
echo [실패] 먼저 1_INSTALL.bat 을 두 번 눌러 설치를 마쳐주세요.
echo.
pause
exit /b 1

:NOCONFIG
echo [실패] 먼저 1_INSTALL.bat 을 두 번 눌러 설치를 마쳐주세요.
echo.
pause
exit /b 1

:NEEDEDIT
echo [확인 필요] config.json 에 본인 블로그 주소를 아직 넣지 않으셨습니다.
echo             지금 메모장을 열어 드립니다. CHANGE_ME 부분을 고치고 저장하세요.
echo.
timeout /t 2 >nul
start notepad config.json
echo 메모장에서 수정하고 저장한 뒤,
pause

:DOLOGIN
echo.
echo 잠시 후 크롬 창이 열립니다.
echo.
echo   [주의] 창이 뜨면 본인 네이버 계정으로 직접 로그인하세요.
echo   [주의] "로그인 상태 유지" 를 꼭 체크하세요!
echo          체크하지 않으면 쓸 때마다 매번 로그인해야 합니다.
echo.
echo   로그인이 끝나면 창은 자동으로 닫힙니다.
echo.

node login_post_profile.js
if errorlevel 1 goto LOGINFAIL

echo.
echo ======================================
echo   로그인 완료!
echo ======================================
echo.
echo 이제 준비가 끝났습니다.
echo 3_START.bat 을 두 번 눌러 사용을 시작하세요.
echo.
pause
exit /b 0

:LOGINFAIL
echo.
echo [실패] 로그인이 완료되지 않았습니다.
echo        이 파일을 다시 두 번 눌러 시도하세요.
echo.
pause
exit /b 1

@echo off
chcp 949 > nul
cd /d "%~dp0"
title 네이버 블로그 자동화 에이전트 - 설치하기

echo.
echo ======================================
echo   네이버 블로그 자동화 에이전트 설치
echo ======================================
echo.

where node >nul 2>nul
if errorlevel 1 goto NONODE
for /f "delims=" %%v in ('node --version') do set NODEVER=%%v
echo [완료] Node.js 확인 ^(%NODEVER%^)
goto CHROMECHECK

:NONODE
echo [실패] Node.js가 설치되어 있지 않습니다.
echo.
echo    1^) 인터넷 주소창에 nodejs.org 입력
echo    2^) 왼쪽 큰 초록 버튼 ^(LTS^) 을 눌러 다운로드
echo    3^) 받은 파일을 두 번 눌러 실행, Next 만 계속 눌러 설치
echo    4^) 설치가 끝나면 컴퓨터를 다시 시작하세요
echo    5^) 다시 시작한 뒤 이 파일을 다시 두 번 누르세요
echo.
pause
exit /b 1

:CHROMECHECK
set CHROME=
if exist "%ProgramFiles%\Google\Chrome\Application\chrome.exe" set CHROME=1
if exist "%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe" set CHROME=1
if exist "%LocalAppData%\Google\Chrome\Application\chrome.exe" set CHROME=1
if not defined CHROME goto NOCHROME
echo [완료] 구글 크롬 확인
goto NPMINSTALL

:NOCHROME
echo [실패] 구글 크롬이 설치되어 있지 않습니다.
echo.
echo    google.com/chrome 에서 설치한 뒤 이 파일을 다시 두 번 누르세요.
echo.
pause
exit /b 1

:NPMINSTALL
echo.
echo 필요한 파일을 내려받는 중입니다. 3~10분 걸립니다. 인터넷 속도에 따라 더 걸릴 수 있습니다. 창을 닫지 마세요...
echo.
call npm install --silent
if errorlevel 1 goto NPMFAIL
echo [완료] 필요한 파일 설치

set NEEDCONFIG=0
if not exist config.json (
  copy config.example.json config.json >nul
  set NEEDCONFIG=1
)

echo.
echo ======================================
echo   설치가 끝났습니다!
echo ======================================
echo.

if "%NEEDCONFIG%"=="1" goto OPENCONFIG

echo 설정 파일이 이미 있습니다.
echo 다음으로 2_LOGIN.bat 을 두 번 누르세요.
echo.
pause
exit /b 0

:OPENCONFIG
echo  다음 할 일 ^(2가지^)
echo.
echo   1. 지금 열리는 메모장에서 본인 블로그 주소를 넣고 저장하세요.
echo      CHANGE_ME 라고 쓰인 두 곳만 고치면 됩니다.
echo.
echo   2. 그 다음 2_LOGIN.bat 을 두 번 누르세요.
echo.
timeout /t 3 >nul
start notepad config.json
pause
exit /b 0

:NPMFAIL
echo.
echo [실패] 설치 중 문제가 생겼습니다.
echo        이 창을 캡처해서 담당자에게 보내주세요.
echo.
pause
exit /b 1

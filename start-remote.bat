@echo off
setlocal

cd /d "%~dp0"

set "PORT=3000"
set "TUNNEL_URL=http://127.0.0.1:%PORT%"
set "CLOUDFLARED_DIR=%~dp0tools\cloudflared"
set "CLOUDFLARED_EXE=%CLOUDFLARED_DIR%\cloudflared.exe"
set "APP_READY=0"
set "TUNNEL_READY_LOG=%TEMP%\wechat-tunnel-ready.log"

if not exist "%CLOUDFLARED_EXE%" (
  if not exist "%CLOUDFLARED_DIR%" mkdir "%CLOUDFLARED_DIR%"
  echo Downloading cloudflared to tools\cloudflared ...
  powershell -NoProfile -ExecutionPolicy Bypass -Command "Invoke-WebRequest -UseBasicParsing -Uri 'https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-windows-amd64.exe' -OutFile '%CLOUDFLARED_EXE%'"
  if errorlevel 1 (
    echo Failed to download cloudflared.
    exit /b 1
  )
)

echo Building Next.js app for sharing ...
call pnpm build
if errorlevel 1 (
  echo Build failed.
  exit /b 1
)

echo Starting Next.js production server on port %PORT% ...
start "Next.js prod" cmd /c "set PORT=%PORT%&& pnpm start"

for /l %%i in (1,1,60) do (
  curl -fsS "%TUNNEL_URL%" >nul 2>nul && set "APP_READY=1" && goto :tunnel_ready
  timeout /t 1 /nobreak >nul
)

echo Next.js production server did not become ready in time.
exit /b 1

:tunnel_ready

echo.
echo Starting cloudflared tunnel in a separate window...
echo.
start "" "%CLOUDFLARED_EXE%" tunnel --url %TUNNEL_URL% --protocol http2 --no-autoupdate
echo.
echo If cloudflared starts correctly, the public URL will appear in the new tunnel window.
echo Keep that window open to keep the tunnel alive.

endlocal

@echo off
setlocal

cd /d "%~dp0"

set "PORT=3000"
set "TUNNEL_URL=http://127.0.0.1:%PORT%"
set "CLOUDFLARED_DIR=%~dp0tools\cloudflared"
set "CLOUDFLARED_EXE=%CLOUDFLARED_DIR%\cloudflared.exe"
set "APP_READY=0"

if not exist "%CLOUDFLARED_EXE%" (
  if not exist "%CLOUDFLARED_DIR%" mkdir "%CLOUDFLARED_DIR%"
  echo Downloading cloudflared to tools\cloudflared ...
  powershell -NoProfile -ExecutionPolicy Bypass -Command "Invoke-WebRequest -UseBasicParsing -Uri 'https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-windows-amd64.exe' -OutFile '%CLOUDFLARED_EXE%'"
  if errorlevel 1 (
    echo Failed to download cloudflared.
    exit /b 1
  )
)

echo Starting Next.js dev server on port %PORT% ...
start "Next.js dev" cmd /c "set PORT=%PORT%&& pnpm dev"

for /l %%i in (1,1,60) do (
  curl -fsS "%TUNNEL_URL%" >nul 2>nul && set "APP_READY=1" && goto :tunnel_ready
  timeout /t 1 /nobreak >nul
)

echo Next.js dev server did not become ready in time.
exit /b 1

:tunnel_ready

echo.
echo Starting cloudflared tunnel in a separate window (dev mode with HMR):
echo.
start "" "%CLOUDFLARED_EXE%" tunnel --url %TUNNEL_URL% --protocol http2 --no-autoupdate
echo.
echo The public tunnel URL will be printed in the new window.

endlocal
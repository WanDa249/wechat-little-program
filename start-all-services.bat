@echo off
setlocal enabledelayedexpansion

set ROOT=%~dp0
set FIRST_STORE_INIT=0
set CLOUDFLARED_DIR=%ROOT%tools\cloudflared
set CLOUDFLARED_EXE=%CLOUDFLARED_DIR%\cloudflared.exe

echo [INFO] Starting production-grade stack...
echo.

echo [PRECHECK] Clearing stale Node listeners on 3000/3001/3200...
for %%P in (3000 3001 3200) do (
  for /f "tokens=5" %%I in ('netstat -ano ^| findstr ":%%P " ^| findstr LISTENING') do (
    taskkill /PID %%I /F >nul 2>nul
  )
)

echo [STEP 1/6] Initializing local file store...
cd /d %ROOT%server
if not exist "%ROOT%server\node_modules" (
  call npm install
)
if not exist "%ROOT%server\data\store.json" (
  set FIRST_STORE_INIT=1
)
if "%FIRST_STORE_INIT%"=="1" (
  call npm run seed
  if errorlevel 1 (
    echo [ERROR] Initial local store seed failed.
    pause
    exit /b 1
  )
)

echo [STEP 2/6] Building and starting backend API on 3200...
start "Backend API (3200)" cmd /k "cd /d %ROOT%server && call npm run build && call npm run start"
timeout /t 3 /nobreak >nul

set USE_PNPM=0
where pnpm >nul 2>nul && set USE_PNPM=1

echo [STEP 3/6] Building Next.js app for production start...
cd /d %ROOT%
if exist node_modules (
  if "%USE_PNPM%"=="1" (
    call pnpm build
  ) else (
    call npm run build
  )
) else (
  if "%USE_PNPM%"=="1" (
    call pnpm install
    call pnpm build
  ) else (
    call npm install
    call npm run build
  )
)
if errorlevel 1 (
  echo [ERROR] Frontend build failed.
  pause
  exit /b 1
)

echo [STEP 4/6] Starting frontend app on 3000 and admin app on 3001...
if "%USE_PNPM%"=="0" (
  start "Frontend App (3000)" cmd /k "cd /d %ROOT% && call npm run start"
  start "Admin App (3001)" cmd /k "cd /d %ROOT% && set ADMIN_STANDALONE=true && call npm run start:admin"
) else (
  start "Frontend App (3000)" cmd /k "cd /d %ROOT% && call pnpm start"
  start "Admin App (3001)" cmd /k "cd /d %ROOT% && set ADMIN_STANDALONE=true && call pnpm start:admin"
)

echo [STEP 5/6] Waiting for web/admin readiness...
set /a UI_RETRY=0
set /a UI_MAX_RETRY=120
:wait_ui
set WEB_READY=
set ADMIN_READY=
set API_READY=
for /f "delims=" %%A in ('curl -fsS http://127.0.0.1:3000 2^>nul') do set WEB_READY=1
for /f "delims=" %%A in ('curl -fsS http://127.0.0.1:3001/admin 2^>nul') do set ADMIN_READY=1
for /f "delims=" %%A in ('curl -fsS http://127.0.0.1:3200/api/health 2^>nul') do set API_READY=1
if defined WEB_READY if defined ADMIN_READY if defined API_READY goto open_browser_pages
set /a UI_RETRY+=1
echo   Waiting for web/admin/api to respond... (!UI_RETRY!/!UI_MAX_RETRY!)
if !UI_RETRY! GEQ !UI_MAX_RETRY! (
  echo [WARN] Web, admin, or API still not ready after waiting.
  goto open_browser_pages
)
timeout /t 2 /nobreak >nul
goto wait_ui

:open_browser_pages
echo [STEP 6/6] Opening browser pages...
start http://localhost:3001
timeout /t 1 /nobreak >nul
start http://localhost:3000

echo.
echo [STEP 7/7] Starting public tunnel for the web app on 3000...
if not exist "%CLOUDFLARED_EXE%" (
  if not exist "%CLOUDFLARED_DIR%" mkdir "%CLOUDFLARED_DIR%"
  echo Downloading cloudflared to tools\cloudflared...
  powershell -NoProfile -ExecutionPolicy Bypass -Command "Invoke-WebRequest -UseBasicParsing -Uri 'https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-windows-amd64.exe' -OutFile '%CLOUDFLARED_EXE%'"
  if errorlevel 1 (
    echo [WARN] cloudflared download failed. Skipping tunnel startup.
    goto tunnel_done
  )
)
start "Public Tunnel (3000)" "%CLOUDFLARED_EXE%" tunnel --url http://127.0.0.1:3000 --protocol http2 --no-autoupdate

:tunnel_done

echo.
echo [DONE] Services started.
echo   - App:   http://localhost:3000
echo   - Admin: http://localhost:3001
echo   - API:   http://localhost:3200/api
echo   - Docs:  http://localhost:3200/docs
echo.
pause

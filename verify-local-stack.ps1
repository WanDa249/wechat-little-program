$ErrorActionPreference = 'SilentlyContinue'

Write-Host "[CHECK] Local stack verification started..." -ForegroundColor Cyan

function Show-Result($name, $ok, $detail) {
    if ($ok) {
        Write-Host ("[PASS] " + $name + " - " + $detail) -ForegroundColor Green
    }
    else {
        Write-Host ("[FAIL] " + $name + " - " + $detail) -ForegroundColor Red
    }
}

# Docker daemon
$dockerInfo = docker info
Show-Result "Docker daemon" ($LASTEXITCODE -eq 0) "engine reachable"

# Containers
$mysqlInspect = docker inspect --format '{{if .State.Health}}{{.State.Health.Status}}{{else}}unknown{{end}}' wechat-mysql
$redisInspect = docker inspect --format '{{if .State.Running}}running{{else}}stopped{{end}}' wechat-redis
Show-Result "MySQL container" ($mysqlInspect -match 'healthy') ("status=" + $mysqlInspect)
Show-Result "Redis container" ($redisInspect -match 'running') ("status=" + $redisInspect)

# Ports
$p3000 = Test-NetConnection -ComputerName 127.0.0.1 -Port 3000
$p3001 = Test-NetConnection -ComputerName 127.0.0.1 -Port 3001
$p3200 = Test-NetConnection -ComputerName 127.0.0.1 -Port 3200
$p3307 = Test-NetConnection -ComputerName 127.0.0.1 -Port 3307
$p6380 = Test-NetConnection -ComputerName 127.0.0.1 -Port 6380

Show-Result "Frontend 3000" $p3000.TcpTestSucceeded "localhost:3000"
Show-Result "Admin 3001" $p3001.TcpTestSucceeded "localhost:3001"
Show-Result "API 3200" $p3200.TcpTestSucceeded "localhost:3200"
Show-Result "MySQL host port 3307" $p3307.TcpTestSucceeded "127.0.0.1:3307"
Show-Result "Redis host port 6380" $p6380.TcpTestSucceeded "127.0.0.1:6380"

# API endpoints
$health = Invoke-WebRequest -Uri 'http://127.0.0.1:3200/api/health' -UseBasicParsing
$dbHealth = Invoke-WebRequest -Uri 'http://127.0.0.1:3200/api/health/db' -UseBasicParsing
$redisHealth = Invoke-WebRequest -Uri 'http://127.0.0.1:3200/api/health/redis' -UseBasicParsing

Show-Result "API /health" ($health.StatusCode -eq 200) ("status=" + $health.StatusCode)
Show-Result "API /health/db" ($dbHealth.StatusCode -eq 200) ("status=" + $dbHealth.StatusCode)
Show-Result "API /health/redis" ($redisHealth.StatusCode -eq 200) ("status=" + $redisHealth.StatusCode)

Write-Host "`n[INFO] If any FAIL remains, run start-all-services.bat again and keep all opened terminals visible." -ForegroundColor Yellow

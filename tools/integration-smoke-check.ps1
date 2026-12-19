$ErrorActionPreference = 'Stop'

Set-Location "e:/wechat-little-program"
$api = 'http://localhost:3200/api'
$checks = @()

function Add-Check {
    param(
        [string]$Step,
        [bool]$Ok,
        [string]$Detail
    )

    $script:checks += [PSCustomObject]@{
        Step   = $Step
        Ok     = $Ok
        Detail = $Detail
    }
}

try {
    $suffix = Get-Random -Minimum 10000 -Maximum 99999
    $account = "demo_$suffix"
    $password = '123456'
    $nick = "联调用户$suffix"

    $reg = Invoke-RestMethod -Method Post -Uri "$api/auth/register/account" -ContentType 'application/json' -Body (@{ account = $account; password = $password; nickName = $nick } | ConvertTo-Json)
    $userToken = $reg.data.accessToken
    Add-Check -Step '用户注册' -Ok ([bool]$userToken) -Detail "account=$account"

    $login = Invoke-RestMethod -Method Post -Uri "$api/auth/login/account" -ContentType 'application/json' -Body (@{ account = $account; password = $password } | ConvertTo-Json)
    $userToken = $login.data.accessToken
    Add-Check -Step '用户登录' -Ok ([bool]$userToken) -Detail 'accessToken obtained'

    $userHeaders = @{ Authorization = "Bearer $userToken" }

    $me = Invoke-RestMethod -Method Get -Uri "$api/auth/me" -Headers $userHeaders
    Add-Check -Step '获取个人资料' -Ok ($me.data.name -eq $nick) -Detail "name=$($me.data.name)"

    $activities = Invoke-RestMethod -Method Get -Uri "$api/activities"
    $firstActivity = $activities.data.list | Select-Object -First 1
    Add-Check -Step '活动列表' -Ok ([bool]$firstActivity.id) -Detail "firstActivity=$($firstActivity.id)"

    $fav = Invoke-RestMethod -Method Post -Uri "$api/activities/$($firstActivity.id)/favorite" -Headers $userHeaders
    Add-Check -Step '收藏活动' -Ok ($fav.data.isFavorite -eq $true) -Detail "activity=$($firstActivity.id)"

    $myFav = Invoke-RestMethod -Method Get -Uri "$api/activities/me/favorites" -Headers $userHeaders
    $favExists = ($myFav.data | Where-Object { $_.id -eq $firstActivity.id }).Count -gt 0
    Add-Check -Step '收藏回读' -Ok $favExists -Detail "favorites=$($myFav.data.Count)"

    $regActivity = Invoke-RestMethod -Method Post -Uri "$api/activities/$($firstActivity.id)/registrations" -Headers $userHeaders
    $regOk = $regActivity.data.status -eq 'approved' -or $regActivity.data.message -eq 'already_registered'
    Add-Check -Step '报名活动' -Ok $regOk -Detail "status=$($regActivity.data.status)"

    $myRegs = Invoke-RestMethod -Method Get -Uri "$api/activities/me/registrations" -Headers $userHeaders
    Add-Check -Step '报名回读' -Ok (($myRegs.data | Measure-Object).Count -ge 1) -Detail "registrations=$($myRegs.data.Count)"

    $msgList = Invoke-RestMethod -Method Get -Uri "$api/messages" -Headers $userHeaders
    Add-Check -Step '消息列表' -Ok ($null -ne $msgList.data) -Detail "count=$($msgList.data.Count)"

    $createPublish = Invoke-RestMethod -Method Post -Uri "$api/publish/activities" -Headers $userHeaders -ContentType 'application/json' -Body (@{
            title       = "联调活动$suffix"
            category    = '学术讲座'
            location    = '测试楼'
            date        = '2026-04-20'
            time        = '19:00'
            description = '联调用活动'
            tags        = @('联调', '测试')
        } | ConvertTo-Json)
    $newActivityId = $createPublish.data.activityId
    Add-Check -Step '发布活动提交审核' -Ok ([bool]$newActivityId) -Detail "activityId=$newActivityId"

    $history = Invoke-RestMethod -Method Get -Uri "$api/publish/history" -Headers $userHeaders
    $historyHit = ($history.data | Where-Object { $_.activityId -eq $newActivityId }).Count -gt 0
    Add-Check -Step '发布历史回读' -Ok $historyHit -Detail "historyCount=$($history.data.Count)"

    $adminLogin = Invoke-RestMethod -Method Post -Uri "$api/auth/login/account" -ContentType 'application/json' -Body (@{ account = 'Ecan'; password = '123456' } | ConvertTo-Json)
    $adminToken = $adminLogin.data.accessToken
    $adminHeaders = @{ Authorization = "Bearer $adminToken" }
    Add-Check -Step '管理员登录' -Ok ([bool]$adminToken) -Detail 'admin token obtained'

    $reviewDashboard = Invoke-RestMethod -Method Get -Uri "$api/review/dashboard" -Headers $adminHeaders
    Add-Check -Step '审核看板接口' -Ok ($reviewDashboard.data.metrics.totalActivities -ge 1) -Detail "total=$($reviewDashboard.data.metrics.totalActivities)"

    $snapshot = Invoke-RestMethod -Method Get -Uri "$api/auth/admin/snapshot" -Headers $adminHeaders
    $snapshotOk = $snapshot.data.metrics.users -ge 1 -and $snapshot.data.metrics.activities -ge 1
    Add-Check -Step '管理员全量快照' -Ok $snapshotOk -Detail "users=$($snapshot.data.metrics.users),activities=$($snapshot.data.metrics.activities)"

    $broadcast = Invoke-RestMethod -Method Post -Uri "$api/auth/admin/messages/broadcast" -Headers $adminHeaders -ContentType 'application/json' -Body (@{ title = '联调广播'; content = '联调链路正常'; type = 'system' } | ConvertTo-Json)
    Add-Check -Step '管理员广播消息' -Ok ($broadcast.data.success -eq $true) -Detail "receivers=$($broadcast.data.receivers)"

    $promote = Invoke-RestMethod -Method Patch -Uri "$api/auth/admin/users/$($me.data.id)" -Headers $adminHeaders -ContentType 'application/json' -Body (@{ points = 600 } | ConvertTo-Json)
    Add-Check -Step '管理员修改用户积分' -Ok ($promote.data.success -eq $true) -Detail 'set points=600'

    $publishUpdate = Invoke-RestMethod -Method Patch -Uri "$api/auth/admin/activities/$newActivityId" -Headers $adminHeaders -ContentType 'application/json' -Body (@{ status = 'published' } | ConvertTo-Json)
    Add-Check -Step '管理员发布活动' -Ok ($publishUpdate.data.success -eq $true) -Detail "activity=$newActivityId"

    $msgAfter = Invoke-RestMethod -Method Get -Uri "$api/auth/admin/snapshot" -Headers $adminHeaders
    $delTarget = $msgAfter.data.messages | Select-Object -First 1
    if ($null -ne $delTarget) {
        $removeMsg = Invoke-RestMethod -Method Delete -Uri "$api/auth/admin/messages/$($delTarget.id)" -Headers $adminHeaders
        Add-Check -Step '管理员删除消息' -Ok ($removeMsg.data.success -eq $true) -Detail "messageId=$($delTarget.id)"
    }
    else {
        Add-Check -Step '管理员删除消息' -Ok $false -Detail 'no message found'
    }
}
catch {
    Add-Check -Step '联调脚本异常' -Ok $false -Detail $_.Exception.Message
}

$checks | Format-Table -AutoSize | Out-String

$failed = @($checks | Where-Object { -not $_.Ok })
if ($failed.Count -gt 0) {
    Write-Output "SMOKE_CHECK_FAILED"
    exit 1
}

Write-Output "SMOKE_CHECK_OK"

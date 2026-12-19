$extractedJson = Get-Content -LiteralPath 'e:\wechat-little-program\pic\extracted\activities-extracted.json' -Raw | ConvertFrom-Json

$tsCode = @"
// ===== 真实校园活动数据 =====
export const mockActivities: Activity[] = [
"@

foreach ($activity in $extractedJson) {
    $id = $activity.activityId
    $title = $activity.title -replace '"', '\"'
    $organizer = $activity.publishAccount -replace '"', '\"'
    $location = if ($activity.primaryLocation) { $activity.primaryLocation -replace '"', '\"' } else { "地点待定" }
    $pubTime = $activity.publishTime -replace '"', '\"'
  
    $lat = 30.271
    $lng = 120.153
  
    switch -Wildcard ($location) {
        "*游泳*" { $lat = 30.274; $lng = 120.153 }
        "*韵苑*" { $lat = 30.274; $lng = 120.152 }
        "*公共管理*" { $lat = 30.265; $lng = 120.148 }
        "*东十二*" { $lat = 30.276; $lng = 120.154 }
        "*东九*" { $lat = 30.269; $lng = 120.156 }
    }
  
    $category = "其他"
    if ($title -match "笔记|讲座") { $category = "学术讲座" }
    elseif ($title -match "求是杯|竞赛") { $category = "竞赛活动" }
    elseif ($title -match "摄影") { $category = "文化艺术" }
    elseif ($title -match "歌手") { $category = "音乐演出" }
    elseif ($title -match "戏剧|音乐会") { $category = "音乐演出" }
    elseif ($title -match "支教|公益") { $category = "志愿公益" }
  
    $date = "2026-04-14"
    if ($pubTime -match "(\d{4})年(\d{1,2})月(\d{1,2})日") {
        $y = $matches[1]
        $m = "{0:D2}" -f [int]$matches[2]
        $d = "{0:D2}" -f [int]$matches[3]
        $date = "$y-$m-$d"
    }
  
    $time = "12:00"
    if ($activity.timeCandidates.Count -gt 0 -and $activity.timeCandidates[0] -match "(\d{1,2}):(\d{2})") {
        $time = "$($matches[1]):$($matches[2])"
    }
  
    $posterFile = [System.IO.Path]::GetFileName($activity.poster.extractedPath)
    $coverUrl = "/pic/extracted/posters/$posterFile"
  
    $tsCode += @"

  {
    id: "real-$id",
    title: `"$title`",
    cover: `"$coverUrl`",
    category: `"$category`",
    location: `"$location`",
    latitude: $lat,
    longitude: $lng,
    date: `"$date`",
    time: `"$time`",
    participants: 0,
    maxParticipants: 80,
    organizer: {
      id: `"org-$id`",
      name: `"$organizer`",
      avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&h=100&fit=crop"
    },
    organization: {
      id: `"org-$id`",
      name: `"$organizer`",
      avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&h=100&fit=crop",
      description: "官方账号"
    },
    tags: [`"$category`"],
    description: "主办方：$organizer",
    zone: "teaching",
    isHot: false,
    isNew: false
  },
"@
}

$tsCode += @"

]
"@

$tsCode | Out-File -LiteralPath 'e:\wechat-little-program\new-activities-code.ts' -Encoding utf8
Write-Output "Generated TypeScript code at: e:\wechat-little-program\new-activities-code.ts"

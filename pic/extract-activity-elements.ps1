Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

$picDir = "e:\wechat-little-program\pic"
$outDir = Join-Path $picDir "extracted"
$posterDir = Join-Path $outDir "posters"
$rawDir = Join-Path $outDir "raw"

New-Item -ItemType Directory -Force -Path $outDir | Out-Null
New-Item -ItemType Directory -Force -Path $posterDir | Out-Null
New-Item -ItemType Directory -Force -Path $rawDir | Out-Null

$docxFiles = @(Get-ChildItem -LiteralPath $picDir -Filter *.docx | Sort-Object Name)
if ($docxFiles.Count -eq 0) {
  throw "No .docx files found in $picDir"
}

function Get-ParagraphLines {
  param([xml]$XmlDoc)
  $ns = New-Object System.Xml.XmlNamespaceManager($XmlDoc.NameTable)
  $ns.AddNamespace("w", "http://schemas.openxmlformats.org/wordprocessingml/2006/main")
  $lines = @()

  $pNodes = $XmlDoc.SelectNodes("//w:p", $ns)
  foreach ($p in $pNodes) {
    $tNodes = $p.SelectNodes(".//w:t", $ns)
    if ($null -eq $tNodes -or $tNodes.Count -eq 0) {
      continue
    }
    $line = (($tNodes | ForEach-Object { $_.InnerText }) -join "").Trim()
    if ($line.Length -gt 0) {
      $lines += $line
    }
  }

  return $lines
}

function Normalize-MatchText {
  param([string]$Text)
  if ([string]::IsNullOrWhiteSpace($Text)) {
    return ""
  }
  $result = $Text -replace "\s+", ""
  $result = $result -replace "：", ":"
  return $result.Trim()
}

function Clean-ExtractedValue {
  param([string]$Value)
  if ([string]::IsNullOrWhiteSpace($Value)) {
    return $null
  }

  $v = $Value
  $stoppers = @("发布时间", "发布账号", "介绍", "海报", "Logo", "主办单位")
  foreach ($s in $stoppers) {
    $i = $v.IndexOf($s)
    if ($i -gt 0) {
      $v = $v.Substring(0, $i)
    }
  }

  $v = $v.Trim(" ", "`t", "`r", "`n", "。", "，", ";", ":")
  if ($v.Length -eq 0) {
    return $null
  }
  return $v
}

function Try-ExtractValueFromLine {
  param(
    [string]$Line,
    [string[]]$Markers
  )

  $n = Normalize-MatchText -Text $Line
  foreach ($m in $Markers) {
    $idx = $n.IndexOf($m)
    if ($idx -ge 0) {
      $rest = $n.Substring($idx + $m.Length)
      if ($rest.StartsWith(":")) {
        $rest = $rest.Substring(1)
      }
      $clean = Clean-ExtractedValue -Value $rest
      if (-not [string]::IsNullOrWhiteSpace($clean)) {
        return $clean
      }
    }
  }

  return $null
}

function Collect-Candidates {
  param(
    [string[]]$Lines,
    [string[]]$Markers
  )

  $values = @()
  foreach ($line in $Lines) {
    $v = Try-ExtractValueFromLine -Line $line -Markers $Markers
    if (-not [string]::IsNullOrWhiteSpace($v)) {
      $values += $v
    }
  }
  return @($values | Select-Object -Unique)
}

$activities = @()
$locationRows = @()

$idx = 0
foreach ($doc in $docxFiles) {
  $idx++
  $activityId = ("A{0:D3}" -f $idx)
  $titleFromFile = [System.IO.Path]::GetFileNameWithoutExtension($doc.Name)

  $tmp = Join-Path $env:TEMP ("docx_extract_" + [guid]::NewGuid().ToString("N"))
  New-Item -ItemType Directory -Force -Path $tmp | Out-Null

  try {
    Expand-Archive -LiteralPath $doc.FullName -DestinationPath $tmp -Force

    $docXmlPath = Join-Path $tmp "word\document.xml"
    $lines = @()
    if (Test-Path -LiteralPath $docXmlPath) {
      [xml]$x = Get-Content -LiteralPath $docXmlPath -Raw
      $lines = @(Get-ParagraphLines -XmlDoc $x)
    }

    $fullText = ($lines -join "`n")

    $publishAccountCandidates = @(Collect-Candidates -Lines $lines -Markers @("发布账号", "发布单位", "发布机构", "账号"))
    $publishTimeCandidates = @(Collect-Candidates -Lines $lines -Markers @("发布时间"))
    $locationCandidates = @(Collect-Candidates -Lines $lines -Markers @("演出地点", "活动地点", "举办地点", "活动地址", "地点", "地址"))
    $locationCandidates = @($locationCandidates | Where-Object { $_ -notmatch "拍摄地点|作品说明|简短文案|作品标题|阐述" } | Select-Object -Unique)
    $timeCandidates = @(Collect-Candidates -Lines $lines -Markers @("演出时间", "活动时间", "活动开始时间", "报名截止时间", "报名截止", "报名时间", "时间"))

    $organizerLines = @()
    foreach ($line in $lines) {
      $n = Normalize-MatchText -Text $line
      if ($n.StartsWith("主办单位") -or $n.StartsWith("主办") -or $n.StartsWith("承办") -or $n.StartsWith("协办")) {
        $organizerLines += $line
      }
    }
    $organizerLines = @($organizerLines | Select-Object -Unique)

    $publishAccount = $null
    if ($publishAccountCandidates.Count -gt 0) {
      $publishAccount = $publishAccountCandidates[0]
    }
    elseif ($organizerLines.Count -gt 0) {
      $publishAccount = (Normalize-MatchText -Text $organizerLines[0])
    }

    $publishTime = $null
    if ($publishTimeCandidates.Count -gt 0) {
      $publishTime = $publishTimeCandidates[0]
    }

    $primaryLocation = $null
    if ($locationCandidates.Count -gt 0) {
      $primaryLocation = $locationCandidates[0]
    }

    $mediaDir = Join-Path $tmp "word\media"
    $mediaFiles = @()
    if (Test-Path -LiteralPath $mediaDir) {
      $mediaFiles = @(Get-ChildItem -LiteralPath $mediaDir -File | Where-Object { $_.Extension -match "\.(png|jpg|jpeg|webp)$" })
    }

    $selectedPoster = $null
    if ($mediaFiles.Count -gt 0) {
      $selected = $mediaFiles | Sort-Object Length -Descending | Select-Object -First 1
      $posterExt = $selected.Extension.ToLowerInvariant()
      $safeTitle = ([System.IO.Path]::GetFileNameWithoutExtension($doc.Name) -replace "[\\/:*?\""<>|]", "_")
      $posterName = "{0}-{1}{2}" -f $activityId, $safeTitle, $posterExt
      $posterOut = Join-Path $posterDir $posterName
      Copy-Item -LiteralPath $selected.FullName -Destination $posterOut -Force
      $selectedPoster = [PSCustomObject]@{
        sourceFile    = $selected.Name
        sourceSize    = $selected.Length
        extractedPath = (Resolve-Path -LiteralPath $posterOut).Path
      }
    }

    $safeRawTitle = ([System.IO.Path]::GetFileNameWithoutExtension($doc.Name) -replace "[\\/:*?\""<>|]", "_")
    $rawOut = Join-Path $rawDir ("{0}-{1}.txt" -f $activityId, $safeRawTitle)
    $fullText | Out-File -LiteralPath $rawOut -Encoding utf8

    $activity = [PSCustomObject]@{
      activityId         = $activityId
      sourceDocx         = $doc.FullName
      title              = $titleFromFile
      publishAccount     = $publishAccount
      publishTime        = $publishTime
      primaryLocation    = $primaryLocation
      locationCandidates = $locationCandidates
      timeCandidates     = $timeCandidates
      organizerLines     = $organizerLines
      poster             = $selectedPoster
      rawTextPath        = (Resolve-Path -LiteralPath $rawOut).Path
      extractionNotes    = @(
        "all_fields_are_extracted_from_docx_text_or_embedded_images_only",
        "no_external_inference_or_fabrication"
      )
    }

    $activities += $activity

    foreach ($loc in $locationCandidates) {
      $locationRows += [PSCustomObject]@{
        activityId       = $activityId
        activityTitle    = $titleFromFile
        location         = $loc
        regionHint       = "from_text"
        latitude         = $null
        longitude        = $null
        coordinateStatus = "missing_in_source"
      }
    }
  }
  finally {
    if (Test-Path -LiteralPath $tmp) {
      Remove-Item -LiteralPath $tmp -Recurse -Force
    }
  }
}

$activitiesJson = Join-Path $outDir "activities-extracted.json"
$locationsJson = Join-Path $outDir "map-locations-extracted.json"
$summaryMd = Join-Path $outDir "README-extracted.md"

$activities | ConvertTo-Json -Depth 8 | Out-File -LiteralPath $activitiesJson -Encoding utf8
@($locationRows | Sort-Object activityId, location -Unique) | ConvertTo-Json -Depth 6 | Out-File -LiteralPath $locationsJson -Encoding utf8

$missingAccount = @($activities | Where-Object { [string]::IsNullOrWhiteSpace($_.publishAccount) }).Count
$missingTime = @($activities | Where-Object { [string]::IsNullOrWhiteSpace($_.publishTime) }).Count
$missingLocation = @($activities | Where-Object { [string]::IsNullOrWhiteSpace($_.primaryLocation) }).Count
$missingPoster = @($activities | Where-Object { $null -eq $_.poster }).Count

$md = @()
$md += "# 活动要素提取结果"
$md += ""
$md += "- 提取日期：$(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')"
$md += "- 活动文档数量：$($docxFiles.Count)"
$md += "- 提取结果文件：activities-extracted.json"
$md += "- 地点映射文件：map-locations-extracted.json"
$md += "- 海报输出目录：posters/"
$md += "- 原文快照目录：raw/"
$md += ""
$md += "## 缺失统计（仅按源文档）"
$md += ""
$md += "- 缺失发布账号：$missingAccount"
$md += "- 缺失发布时间：$missingTime"
$md += "- 缺失地点：$missingLocation"
$md += "- 缺失海报图：$missingPoster"
$md += ""
$md += "## 说明"
$md += ""
$md += "- 所有字段均来自 docx 正文文本与内嵌图片文件，不使用外部推断。"
$md += "- 地图坐标字段若源文档未提供，则保持为空（null）。"
$md += "- 海报默认取每个文档内嵌图片中体积最大的图片作为首页图候选。"

$md -join "`n" | Out-File -LiteralPath $summaryMd -Encoding utf8

Write-Output "Extraction completed."
Write-Output "Activities: $($activities.Count)"
Write-Output "Activities JSON: $activitiesJson"
Write-Output "Locations JSON: $locationsJson"
Write-Output "Summary: $summaryMd"

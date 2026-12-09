param(
    [switch]$StrictGates,
    [switch]$SkipVocabCheck
)

$ErrorActionPreference = 'Stop'

$projectRoot = Split-Path -Parent $PSScriptRoot
$vocabDir    = Join-Path $projectRoot 'vocab'
$storiesDir  = Join-Path $projectRoot 'stories'
$utf8NoBom   = [System.Text.UTF8Encoding]::new($false)

$dict = @{}
if (-not $SkipVocabCheck) {
    foreach ($lvl in 1, 2, 3) {
        $path = Join-Path $vocabDir "$lvl.json"
        if (-not (Test-Path $path)) {
            throw "Missing vocabulary file: $path"
        }
        $entries = Get-Content $path -Raw -Encoding utf8 | ConvertFrom-Json
        foreach ($entry in $entries) {
            $word = $entry.simplified
            $pinyins = @()
            foreach ($form in $entry.forms) {
                if ($form.transcriptions -and $form.transcriptions.pinyin) {
                    $py = ($form.transcriptions.pinyin -replace '\s+', '').ToLowerInvariant()
                    if ($py -and ($pinyins -notcontains $py)) {
                        $pinyins += $py
                    }
                }
            }
            if (-not $dict.ContainsKey($word)) {
                $dict[$word] = [pscustomobject]@{
                    hsk     = $lvl
                    pinyins = $pinyins
                }
            }
        }
    }
}

function Test-AllVocabSegmentable {
    param([string]$Text, [hashtable]$Dictionary)
    $clean = $Text -replace '[，。？！、：；“”‘’《》（）…—\s]+', ''
    $n = $clean.Length
    if ($n -eq 0) { return $false }
    $dp = New-Object bool[] ($n + 1)
    $dp[0] = $true
    for ($i = 0; $i -lt $n; $i++) {
        if (-not $dp[$i]) { continue }
        for ($j = $i + 1; $j -le $n; $j++) {
            $sub = $clean.Substring($i, $j - $i)
            if ($Dictionary.ContainsKey($sub)) {
                $dp[$j] = $true
            }
        }
    }
    return $dp[$n]
}

$storyFiles = Get-ChildItem -Path $storiesDir -Filter '*.json' -File |
    Where-Object { $_.Name -notlike '_*' } |
    Sort-Object Name

if ($storyFiles.Count -eq 0) {
    throw "No story JSON files found in $storiesDir"
}

$punctRegex = '^[，。？！、：；“”‘’《》（）…—]+$'
$builtStories = @()
$hasFailures = $false

foreach ($file in $storyFiles) {
    $raw = Get-Content $file.FullName -Raw -Encoding utf8 | ConvertFrom-Json
    $errors = [System.Collections.Generic.List[string]]::new()
    $warnings = [System.Collections.Generic.List[string]]::new()

    if ($null -eq $raw.id) {
        $errors.Add("Missing 'id'")
    }
    if (-not $raw.title -or [string]::IsNullOrWhiteSpace($raw.title.zh) -or [string]::IsNullOrWhiteSpace($raw.title.pinyin) -or [string]::IsNullOrWhiteSpace($raw.title.fr)) {
        $errors.Add("Missing title fields (zh/pinyin/fr)")
    } elseif (-not $SkipVocabCheck -and -not (Test-AllVocabSegmentable -Text $raw.title.zh -Dictionary $dict)) {
        $errors.Add("Title '$($raw.title.zh)' contains out-of-vocab characters/words")
    }
    if ([string]::IsNullOrWhiteSpace($raw.translation_fr)) {
        $errors.Add("Missing translation_fr")
    }
    if (-not $raw.words -or $raw.words.Count -eq 0) {
        $errors.Add("Missing 'words' array")
    }

    $icon = if ([string]::IsNullOrWhiteSpace([string]$raw.icon)) { 'book' } else { [string]$raw.icon }
    $accent = if ([string]::IsNullOrWhiteSpace([string]$raw.accent)) { '#2563eb' } else { [string]$raw.accent }

    $totalTokens = 0
    $hskCounts = @{ 1 = 0; 2 = 0; 3 = 0 }
    $uniqueAll = [System.Collections.Generic.HashSet[string]]::new()
    $uniqueByLevel = @{
        1 = [System.Collections.Generic.HashSet[string]]::new()
        2 = [System.Collections.Generic.HashSet[string]]::new()
        3 = [System.Collections.Generic.HashSet[string]]::new()
    }
    $oovCount = 0
    $normalizedWords = [System.Collections.Generic.List[object]]::new()

    $idx = 0
    foreach ($tok in $raw.words) {
        $w = [string]$tok.word
        if ($w -match $punctRegex) {
            if ($tok.pinyin -ne '' -or $tok.meaning -ne '' -or $null -ne $tok.hsk) {
                $errors.Add("Token[$idx] punctuation '$w' must have pinyin='', meaning='', hsk=null")
            }
            $normalizedWords.Add([ordered]@{
                word    = $w
                pinyin  = ''
                meaning = ''
                hsk     = $null
            })
        } else {
            $totalTokens++
            $resolvedLvl = if ($null -ne $tok.hsk) { [int]$tok.hsk } else { 1 }
            if (-not $SkipVocabCheck) {
                if (-not $dict.ContainsKey($w)) {
                    $oovCount++
                    $errors.Add("Token[$idx] OOV word '$w'")
                } else {
                    $info = $dict[$w]
                    $resolvedLvl = [int]$info.hsk
                    if ($tok.hsk -ne $info.hsk) {
                        $errors.Add("Token[$idx] '$w' has hsk=$($tok.hsk), expected $($info.hsk)")
                    }
                    $py = [string]$tok.pinyin
                    if ([string]::IsNullOrWhiteSpace($py)) {
                        $errors.Add("Token[$idx] '$w' missing pinyin")
                    } elseif ($py -match '\s') {
                        $errors.Add("Token[$idx] '$w' pinyin '$py' contains whitespace")
                    } else {
                        $pyLower = $py.ToLowerInvariant()
                        if ($info.pinyins -notcontains $pyLower) {
                            $warnings.Add("Token[$idx] '$w' pinyin '$py' differs from dict [$($info.pinyins -join ', ')]")
                        }
                    }
                }
            }
            if ([string]::IsNullOrWhiteSpace([string]$tok.meaning)) {
                $errors.Add("Token[$idx] '$w' missing French meaning")
            }

            if ($hskCounts.ContainsKey($resolvedLvl)) {
                $hskCounts[$resolvedLvl]++
                [void]$uniqueByLevel[$resolvedLvl].Add($w)
            }
            [void]$uniqueAll.Add($w)

            $normalizedWords.Add([ordered]@{
                word    = $w
                pinyin  = [string]$tok.pinyin
                meaning = [string]$tok.meaning
                hsk     = if ($null -eq $tok.hsk) { $null } else { [int]$tok.hsk }
            })
        }
        $idx++
    }

    $fullTextZh = ($normalizedWords | ForEach-Object { $_.word }) -join ''
    $totalChars = [regex]::Matches($fullTextZh, '\p{IsCJKUnifiedIdeographs}').Count
    $estDuration = [math]::Round($totalChars / 135.0, 1)

    $hsk1Pct = if ($totalTokens -gt 0) { [math]::Round(100.0 * $hskCounts[1] / $totalTokens, 1) } else { 0.0 }
    $hsk2Pct = if ($totalTokens -gt 0) { [math]::Round(100.0 * $hskCounts[2] / $totalTokens, 1) } else { 0.0 }
    $hsk3Pct = if ($totalTokens -gt 0) { [math]::Round(100.0 * $hskCounts[3] / $totalTokens, 1) } else { 0.0 }
    $hsk3Used = @($uniqueByLevel[3] | Sort-Object)

    if ($StrictGates) {
        if ($totalChars -lt 450 -or $totalChars -gt 560) {
            $errors.Add("total_characters=$totalChars out of range [450, 560]")
        }
        if ($hsk3Pct -lt 4.5 -or $hsk3Pct -gt 5.5) {
            $errors.Add("hsk3_pct=$hsk3Pct% out of range [4.5%, 5.5%]")
        }
        if ($hsk2Pct -lt 20.0) {
            $errors.Add("hsk2_pct=$hsk2Pct% below minimum 20.0%")
        }
        if ($uniqueByLevel[3].Count -lt 6) {
            $errors.Add("unique_hsk3=$($uniqueByLevel[3].Count) below minimum 6")
        }
    } else {
        if ($totalChars -lt 450 -or $totalChars -gt 560) {
            $warnings.Add("total_characters=$totalChars outside [450, 560]")
        }
        if ($hsk3Pct -lt 4.5 -or $hsk3Pct -gt 5.5) {
            $warnings.Add("hsk3_pct=$hsk3Pct% outside [4.5%, 5.5%]")
        }
    }

    $status = if ($errors.Count -eq 0) { 'PASS' } else { 'FAIL' }
    if ($errors.Count -gt 0) { $hasFailures = $true }

    Write-Host ("{0} [id={1:00}] [{2}]: chars={3} ({4}m) | tok={5} | HSK1={6}% HSK2={7}% HSK3={8}% | OOV={9} | icon={10}" -f `
        $file.Name, [int]$raw.id, $status, $totalChars, $estDuration, $totalTokens, $hsk1Pct, $hsk2Pct, $hsk3Pct, $oovCount, $icon)

    foreach ($w in $warnings) {
        Write-Host "  [WARN] $w" -ForegroundColor Yellow
    }
    foreach ($e in $errors) {
        Write-Host "  [ERR]  $e" -ForegroundColor Red
    }

    $storyObj = [ordered]@{
        id                         = [int]$raw.id
        icon                       = $icon
        accent                     = $accent
        title                      = [ordered]@{
            zh     = [string]$raw.title.zh
            pinyin = [string]$raw.title.pinyin
            fr     = [string]$raw.title.fr
        }
        estimated_duration_minutes = $estDuration
        full_text_zh               = $fullTextZh
        translation_fr             = [string]$raw.translation_fr
        stats                      = [ordered]@{
            total_characters    = $totalChars
            total_word_tokens   = $totalTokens
            hsk1_tokens         = $hskCounts[1]
            hsk2_tokens         = $hskCounts[2]
            hsk3_tokens         = $hskCounts[3]
            hsk1_pct            = $hsk1Pct
            hsk2_pct            = $hsk2Pct
            hsk3_pct            = $hsk3Pct
            unique_words        = $uniqueAll.Count
            unique_hsk1         = $uniqueByLevel[1].Count
            unique_hsk2         = $uniqueByLevel[2].Count
            unique_hsk3         = $uniqueByLevel[3].Count
            hsk3_words_used     = @($hsk3Used)
            out_of_vocab_tokens = $oovCount
        }
        words                      = @($normalizedWords)
    }

    if ($null -ne $raw.audio) {
        $storyObj['audio'] = $raw.audio
    }

    if ($errors.Count -eq 0) {
        $normalizedJson = $storyObj | ConvertTo-Json -Depth 10
        [System.IO.File]::WriteAllText($file.FullName, $normalizedJson, $utf8NoBom)
    }

    $builtStories += $storyObj
}

if ($hasFailures) {
    Write-Error "Build aborted due to validation errors."
    exit 1
}

$sortedStories = @($builtStories | Sort-Object { $_.id })

$combined = [ordered]@{
    hsk_version                = 'HSK 3.0 (new - 2021)'
    source                     = 'vocab/{1,2,3}.json'
    reading_pace_chars_per_min = 135
    story_count                = $sortedStories.Count
    stories                    = $sortedStories
}

$combinedJson = $combined | ConvertTo-Json -Depth 10
$storiesJsonPath = Join-Path $projectRoot 'stories.json'
$storiesDataPath = Join-Path $projectRoot 'stories-data.js'

[System.IO.File]::WriteAllText($storiesJsonPath, $combinedJson, $utf8NoBom)
[System.IO.File]::WriteAllText($storiesDataPath, "window.HSK_STORIES_BUNDLE = $combinedJson;`n", $utf8NoBom)

Write-Host "Successfully built $($sortedStories.Count) stories into stories.json and stories-data.js" -ForegroundColor Green
exit 0

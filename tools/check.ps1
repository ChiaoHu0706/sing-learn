# Checks data/<level>.json against CONTENT-SPEC.md. Usage: check.ps1 [level id ...]   (no id: every file)
$dir = Join-Path (Split-Path $PSScriptRoot) 'site\data'
$ids = @($args)
if (-not $ids.Count) { $ids = @(Get-ChildItem $dir -Filter '*.json' | Where-Object { $_.BaseName -match '^(ja-n|en-)' } | ForEach-Object { $_.BaseName }) }
$script:bad = 0
function Add-Problem($id, $msg) { $script:bad++; [Console]::OutputEncoding = [Text.Encoding]::UTF8; Write-Output "$id : $msg" }
$KANJI = '[\u4e00-\u9fff\u3005\u3006\u30f6]'; $KANA = '[\u3041-\u3096\u30a1-\u30fa\u30fc]'
$small = '\u3083\u3085\u3087\u3041\u3043\u3045\u3047\u3049\u30e3\u30e5\u30e7\u30a1\u30a3\u30a5\u30a7\u30a9'
$punct = '[\u3001\u3002\uff0c,.!?\uff01\uff1f\u2026\u300d\uff09)]+$'
$blank = [string][char]0xff3f + [char]0xff3f
function Test-Ruby($s) { $x = [regex]::Replace($s, "$KANJI+\[$KANA+\]", ''); return -not ($x -match "$KANJI|\[|\]") }
function Get-Moras($s) { return [regex]::Matches($s, "[^$small][$small]?").Count }
$names = 'C4','D4','E4','F4','G4','A4','B4','C5','D5','E5'
$chords = 'C','F','G','Am','Dm','Em'
$scenes = 'sun','rain','train','lunch','sea','office','cafe','autumn','snow','airport'
foreach ($id in $ids) {
  $before = $script:bad
  $f = Join-Path $dir "$id.json"
  if (-not (Test-Path $f)) { Add-Problem $id 'file is missing'; continue }
  try { $d = [IO.File]::ReadAllText($f) | ConvertFrom-Json } catch { Add-Problem $id "not valid JSON: $($_.Exception.Message)"; continue }
  $ja = $d.lang -eq 'ja'
  if ($d.id -ne $id) { Add-Problem $id 'id does not match the file name' }
  if ($d.lang -ne $id.Substring(0, 2)) { Add-Problem $id 'lang is wrong' }
  if (@($d.words).Count -ne 40) { Add-Problem $id "words: $(@($d.words).Count), want 40" }
  if (@($d.grammar).Count -ne 8) { Add-Problem $id "grammar: $(@($d.grammar).Count), want 8" }
  if (@($d.questions).Count -ne 12) { Add-Problem $id "questions: $(@($d.questions).Count), want 12" }
  $other = @{}
  Get-ChildItem $dir -Filter "$($d.lang)-*.json" | Where-Object { $_.BaseName -ne $id } | ForEach-Object { $n = $_.BaseName; try { ([IO.File]::ReadAllText($_.FullName) | ConvertFrom-Json).words | ForEach-Object { $other[[string]$_.w] = $n } } catch { } }
  $seen = @{}; $i = 0
  foreach ($w in $d.words) {
    $i++
    foreach ($k in 'w','r','pos','zh','ex','exZh') { if (-not [string]$w.$k) { Add-Problem $id "word $i ($($w.w)): $k is empty" } }
    if ($seen[[string]$w.w]) { Add-Problem $id "word $i ($($w.w)): duplicate" }; $seen[[string]$w.w] = 1
    if ($other[[string]$w.w]) { Add-Problem $id "word $i ($($w.w)): also in $($other[[string]$w.w])" }
    if ($ja) {
      if ($w.r -notmatch "^$KANA+$") { Add-Problem $id "word $i ($($w.w)): r must be kana only" }
      if (-not (Test-Ruby $w.ex)) { Add-Problem $id "word $i ($($w.w)): ex has kanji without a reading, or a bad bracket: $($w.ex)" }
    } elseif ($w.r -match '[/\[\]]') { Add-Problem $id "word $i ($($w.w)): r must have no slashes or brackets" }
  }
  $i = 0
  foreach ($g in $d.grammar) {
    $i++
    foreach ($k in 'p','zh','how','note') { if (-not [string]$g.$k) { Add-Problem $id "grammar $i : $k is empty" } }
    if (@($g.ex).Count -ne 2) { Add-Problem $id "grammar $i : want 2 examples" }
    foreach ($e in $g.ex) { if (@($e).Count -ne 2) { Add-Problem $id "grammar $i : an example is not a pair" } elseif ($ja -and -not (Test-Ruby $e[0])) { Add-Problem $id "grammar $i : bad reading: $($e[0])" } }
  }
  $i = 0; $ans = @(0, 0, 0, 0)
  foreach ($q in $d.questions) {
    $i++
    foreach ($k in 'k','q','zh','why') { if (-not [string]$q.$k) { Add-Problem $id "question $i : $k is empty" } }
    if ($q.k -notin 'vocab','grammar') { Add-Problem $id "question $i : k must be vocab or grammar" }
    if ([regex]::Matches($q.q, $blank).Count -ne 1) { Add-Problem $id "question $i : needs exactly one blank" }
    if (@($q.opts | Select-Object -Unique).Count -ne 4 -or @($q.opts).Count -ne 4) { Add-Problem $id "question $i : needs 4 different options" }
    if ($q.a -notin 0, 1, 2, 3) { Add-Problem $id "question $i : a must be 0-3" } else { $ans[$q.a]++ }
    if ($ja -and -not (Test-Ruby $q.q)) { Add-Problem $id "question $i : bad reading: $($q.q)" }
    if (($q.opts -join '') -match '[\[\]]') { Add-Problem $id "question $i : options must have no brackets" }
  }
  if (@($d.questions | Where-Object { $_.k -eq 'vocab' }).Count -ne 6) { Add-Problem $id 'questions: want 6 vocab and 6 grammar' }
  if (($ans | Measure-Object -Maximum).Maximum -gt 5 -or ($ans | Measure-Object -Minimum).Minimum -lt 1) { Add-Problem $id "questions: answers are not spread out ($($ans -join '/'))" }
  $s = $d.song
  if (-not $s) { Add-Problem $id 'song is missing'; continue }
  foreach ($k in 'id','title','zh') { if (-not [string]$s.$k) { Add-Problem $id "song: $k is empty" } }
  if ($s.scene -notin $scenes) { Add-Problem $id "song: unknown scene $($s.scene)" }
  if ($s.bpm -lt 80 -or $s.bpm -gt 120) { Add-Problem $id 'song: bpm must be 80-120' }
  if (@($s.lines).Count -ne 6) { Add-Problem $id "song: $(@($s.lines).Count) lines, want 6" }
  $gl = @{}; if ($s.gloss) { $s.gloss.PSObject.Properties | ForEach-Object { $gl[$_.Name] = [string]$_.Value } }
  $i = 0
  foreach ($l in $s.lines) {
    $i++; $n = 0
    if (-not [string]$l.zh) { Add-Problem $id "song line $i : zh is empty" }
    foreach ($tk in ($l.t -split ' ')) {
      if (-not $tk) { Add-Problem $id "song line $i : double space"; continue }
      $t = [regex]::Replace($tk, $punct, '')
      if ($ja) {
        $m = [regex]::Match($t, '^(.+?)\[(.+?)\]$'); $w = $t; $r = $t
        if ($m.Success) { $w = $m.Groups[1].Value; $r = $m.Groups[2].Value }
        if ($r -notmatch "^$KANA+$") { Add-Problem $id "song line $i : token '$tk' needs a kana reading for the whole token" }
        $n += Get-Moras $r
      } else { $w = $t.Replace([string][char]0xb7, '').ToLower(); $n += ($t -split [char]0xb7).Count }
      if (-not $gl[$w]) { Add-Problem $id "song line $i : gloss is missing '$w'" }
    }
    $sum = 0.0; $c = 0
    foreach ($x in ($l.n -split ' ')) {
      $p = $x -split ':'; $c++
      if ($p[0] -notin $names) { Add-Problem $id "song line $i : bad note '$x'" }
      $v = 0.5; if ($p.Count -gt 1) { $v = [double]::Parse($p[1], [Globalization.CultureInfo]::InvariantCulture) }
      if ($v -le 0 -or ($v * 2) % 1) { Add-Problem $id "song line $i : bad length '$x'" }
      $sum += $v
    }
    if ($c -ne $n) { Add-Problem $id "song line $i : $n syllables but $c notes" }
    if ($sum -ne 8) { Add-Problem $id "song line $i : lasts $sum beats, want 8" }
    $cs = @($l.ch -split ' '); if ($cs.Count -ne 4 -or @($cs | Where-Object { $_ -notin $chords }).Count) { Add-Problem $id "song line $i : ch must be four chords" }
  }
  if ($script:bad -eq $before) { Write-Output "$id : OK" }
}
if ($script:bad) { exit 1 }

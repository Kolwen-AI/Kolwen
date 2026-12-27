<#
.SYNOPSIS
Witness for the merge refusal: Assert-GreenRuns over hand-built check-run lists, and Assert-HumanAuthor over hand-built pull requests, with no network and no merge.

.DESCRIPTION
Feeds Assert-GreenRuns hand-built check-run lists and the recorded red head, and checks that each refusal names its failing check. Feeds Assert-HumanAuthor a Dependabot pull request and a person's, and checks that kw-merge.ps1 makes the author check before its merge write. Feeds Assert-ReviewedBump two recorded bumps and one broken case for each condition. Run it under Windows PowerShell 5.1. This script has no -Version switch because it has no version of its own.

.EXAMPLE
powershell -NoProfile -File tools\kw-merge.test.ps1

#>
[CmdletBinding()]
param()
# Tests for the merge refusal (kw-check-runs.ps1: Assert-GreenRuns, Assert-HumanAuthor) over hand-built check-run lists in the REST shape and hand-built pull requests. No network, no merge.
# Run: powershell -NoProfile -File kw-merge.test.ps1
$ErrorActionPreference = 'Stop' # Stop: a test that errors ends the run, so it cannot pass on an error
. (Join-Path $PSScriptRoot 'kw-check-runs.ps1')
$script:fails = 0
function Run-Check([string]$name, [string]$conclusion = 'success', [string]$status = 'completed') {
  $script:nextRunId++
  [pscustomobject]@{ name = $name; status = $status; conclusion = $conclusion; id = $script:nextRunId }
}
function Expect-Refused([string]$label, $runs, [string]$mustName) {
  try { Assert-GreenRuns -Runs $runs; Write-Output "FAIL ${label}: passed through"; $script:fails++ }
  catch {
    if ($_.Exception.Message -like "*$mustName*") { Write-Output "PASS ${label}: refused, naming '$mustName'" }
    else { Write-Output "FAIL ${label}: refused without naming '$mustName': $($_.Exception.Message)"; $script:fails++ }
  }
}
Expect-Refused 'a failing run on the head SHA' @((Run-Check 'all-green'), (Run-Check 'surface (published claims)' 'failure')) 'surface (published claims) failure'
Expect-Refused 'all-green itself failing' @((Run-Check 'all-green' 'failure')) 'all-green failure'
Expect-Refused 'no all-green check at all' @((Run-Check 'surface (published claims)')) 'all-green missing'
try {
  Assert-GreenRuns -Runs @((Run-Check 'all-green'), (Run-Check 'secret scan'), (Run-Check 'optional check' 'skipped'))
  Write-Output 'PASS a green list passes through'
} catch { Write-Output "FAIL a green list was refused: $($_.Exception.Message)"; $script:fails++ }
$fx = Get-Content -Raw -Encoding UTF8 (Join-Path $PSScriptRoot 'fixture-fbc1164-checkruns.json') | ConvertFrom-Json
$real = @(if ($fx.check_runs) { $fx.check_runs } else { $fx })
Expect-Refused 'recorded red head fbc1164: all-green' $real 'all-green failure'
Expect-Refused 'recorded red head fbc1164: rendered' $real 'rendered'
# The author refusal (Assert-HumanAuthor): a pull request by dependabot[bot] is refused and names the reason, a human's passes, and kw-merge.ps1 makes the check
# before its one merge write. Read from the pull request object the script already fetches (user.login); the login is matched with Contains, because -like reads [bot] as a class.
function Test-PullBy([string]$login) { [pscustomobject]@{ number = 247; user = [pscustomobject]@{ login = $login } } }
try {
  Assert-HumanAuthor -Pull (Test-PullBy 'dependabot[bot]')
  Write-Output 'FAIL a Dependabot pull request: passed through'; $script:fails++
} catch {
  if ($_.Exception.Message.Contains('dependabot[bot]')) { Write-Output "PASS a Dependabot pull request: refused, naming 'dependabot[bot]'" }
  else { Write-Output "FAIL a Dependabot pull request: refused without naming it: $($_.Exception.Message)"; $script:fails++ }
}
try {
  Assert-HumanAuthor -Pull (Test-PullBy 'some-maintainer')
  Write-Output 'PASS a pull request by a person passes through'
} catch { Write-Output "FAIL a pull request by a person was refused: $($_.Exception.Message)"; $script:fails++ }
# The author check fails closed: a pull request whose author cannot be read is refused, naming the missing login, and the Dependabot refusal holds in any letter case.
function Expect-AuthorRefused([string]$label, $pull, [string]$mustName) {
  try { Assert-HumanAuthor -Pull $pull; Write-Output "FAIL ${label}: passed through"; $script:fails++ }
  catch {
    if ($_.Exception.Message.Contains($mustName)) { Write-Output "PASS ${label}: refused, naming '$mustName'" }
    else { Write-Output "FAIL ${label}: refused without naming '$mustName': $($_.Exception.Message)"; $script:fails++ }
  }
}
Expect-AuthorRefused 'a pull request with no user object is refused' ([pscustomobject]@{ number = 247 }) 'has no author login'
Expect-AuthorRefused 'a pull request whose user is null is refused' ([pscustomobject]@{ number = 247; user = $null }) 'has no author login'
Expect-AuthorRefused 'a pull request with an empty login is refused' (Test-PullBy '') 'has no author login'
Expect-AuthorRefused 'Dependabot[bot] in capitals is refused' (Test-PullBy 'Dependabot[bot]') 'dependabot[bot]'
# The head prefix: 7 to 40 hex characters, refused by name before any network read. A one-character prefix would bind and match one head in sixteen.
function Expect-Throws([string]$label, [scriptblock]$act, [string]$mustName) {
  try { & $act | Out-Null; Write-Output "FAIL ${label}: passed through"; $script:fails++ }
  catch {
    if ($_.Exception.Message.Contains($mustName)) { Write-Output "PASS ${label}: refused, naming '$mustName'" }
    else { Write-Output "FAIL ${label}: refused without naming '$mustName': $($_.Exception.Message)"; $script:fails++ }
  }
}
function Expect-Goes([string]$label, [scriptblock]$act, [string]$mustSay) {
  try {
    $said = [string](& $act)
    if ($said.Contains($mustSay)) { Write-Output "PASS ${label}: goes, saying '$mustSay'" }
    else { Write-Output "FAIL ${label}: went, but said '$said' and not '$mustSay'"; $script:fails++ }
  } catch { Write-Output "FAIL ${label}: refused: $($_.Exception.Message)"; $script:fails++ }
}
$HEAD = '3f4e461aa0b1c2d3e4f5a6b7c8d9e0f1a2b3c4d5'
$OLDHEAD = 'abcdef0aa0b1c2d3e4f5a6b7c8d9e0f1a2b3c4d5'
Expect-Throws 'a 1-character head prefix' { Assert-HeadPrefix -Prefix '3' } 'head prefix'
Expect-Throws 'a 6-character head prefix' { Assert-HeadPrefix -Prefix '3f4e46' } 'head prefix'
Expect-Throws 'a non-hex head prefix' { Assert-HeadPrefix -Prefix '3f4e46z' } 'head prefix'
Expect-Throws 'a 41-character head prefix' { Assert-HeadPrefix -Prefix ($HEAD + 'a') } 'head prefix'
Expect-Throws 'an empty head prefix' { Assert-HeadPrefix -Prefix '' } 'head prefix'
Expect-Throws 'a prefix with a trailing newline' { Assert-HeadPrefix -Prefix ("3f4e461`n") } 'head prefix'
Expect-Goes 'a 7-character head prefix' { Assert-HeadPrefix -Prefix '3f4e461'; 'accepted' } 'accepted'
Expect-Goes 'a 40-character head prefix' { Assert-HeadPrefix -Prefix $HEAD; 'accepted' } 'accepted'
Expect-Goes 'a capitalised head prefix matches the lower-case head' { Assert-HeadMatches -Prefix '3F4E461' -Head $HEAD; 'accepted' } 'accepted'
Expect-Throws 'a prefix that is not the head' { Assert-HeadMatches -Prefix '3f4e460' -Head $HEAD } 'head moved'
# The check runs: read in ONE request and judged on that response alone (a list over several requests can shift between them). Test-RunsPage builds the REST response object.
function Test-RunsPage([int]$total, [object[]]$runs) { [pscustomobject]@{ total_count = $total; check_runs = $runs } }
$failedRun = Test-RunsPage 2 @((Run-Check 'all-green'), (Run-Check 'late job' 'failure'))
Expect-Throws 'a failed run in the one page is refused, naming it' { Assert-GreenRuns -Runs (Resolve-CheckRuns -Response $failedRun) } 'late job failure'
Expect-Throws 'a response with no total_count is refused' { Resolve-CheckRuns -Response ([pscustomobject]@{ check_runs = @() }) } 'total_count'
$onePage = Test-RunsPage 2 @((Run-Check 'all-green'), (Run-Check 'secret scan'))
# GitHub gives no snapshot across page requests, so a head is read in ONE request and judged on that response alone. Read-HeadRuns is the tool's reading of a list of responses.
function Read-HeadRuns([object[]]$pages) { @(Resolve-CheckRuns -Response $pages[0]) } # the tool reads the first response only
# The shifting list: 102 runs, the red one is the 101st (the first of page 2). Between the two requests a run is re-run, so the list shifts left by one and a new run lands last:
# page 2 then holds the 102nd run and the new one, and the red run is skipped with no repeated id and the same total.
$truth = @(Run-Check 'all-green') + @(1..99 | ForEach-Object { Run-Check "job $_" }) + @(Run-Check 'red job' 'failure') + @(Run-Check 'last job')
$shiftedPage1 = Test-RunsPage 102 @($truth[0..99])
$shiftedPage2 = Test-RunsPage 102 @($truth[101], (Run-Check 'rerun job'))
Expect-Throws 'a list that shifts left between two page requests, skipping a red run, is not judged green' { Assert-GreenRuns -Runs (Read-HeadRuns @($shiftedPage1, $shiftedPage2)); 'judged green' } 'more than the 100'
$dup = Run-Check 'twin'
Expect-Throws 'a page that repeats a run id is refused' { Read-HeadRuns @(Test-RunsPage 3 @($dup, (Run-Check 'two'), $dup)) } 'appears more than once'
Expect-Throws 'a page that is the same run twice is refused' { Read-HeadRuns @(Test-RunsPage 2 @($dup, $dup)) } 'appears more than once'
Expect-Throws 'a page whose item count differs from total_count is refused' { Read-HeadRuns @(Test-RunsPage 3 @((Run-Check 'one'), (Run-Check 'two'))) } 'but total_count says 3'
Expect-Throws 'a page that holds more runs than total_count is refused' { Read-HeadRuns @(Test-RunsPage 1 @((Run-Check 'one'), (Run-Check 'two'))) } 'but total_count says 1'
$hundred = @(1..99 | ForEach-Object { Run-Check "ok job $_" }) + @(Run-Check 'all-green')
Expect-Goes 'one page of exactly 100 runs, all green, is read and judged green' { Assert-GreenRuns -Runs (Read-HeadRuns @(Test-RunsPage 100 $hundred)); 'green' } 'green'
Expect-Throws 'a head with total_count 101 is refused naming the limit' { Read-HeadRuns @(Test-RunsPage 101 @(1..100 | ForEach-Object { Run-Check "big $_" })) } 'more than the 100'
Expect-Goes 'one page that holds every run passes through green' { Assert-GreenRuns -Runs (Resolve-CheckRuns -Response $onePage); 'green' } 'green'
# The risky class. A hand-built pull request, hand-built check runs and review events; a CodeRabbit run counts only from the vendor's app.
function Test-Pull([string]$sha, [string]$base = 'main') { [pscustomobject]@{ number = 9; user = [pscustomobject]@{ login = 'some-maintainer' }; head = [pscustomobject]@{ sha = $sha }; base = [pscustomobject]@{ ref = $base } } }
function Cr-Run([string]$conclusion, [string]$slug = 'coderabbitai') { [pscustomobject]@{ name = 'CodeRabbit'; status = 'completed'; conclusion = $conclusion; app = [pscustomobject]@{ slug = $slug } } }
$BASE = 'bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb'
$FILES = @('scripts/a.mjs', 'web/b.html')
$okReview = Join-Path $PSScriptRoot 'fixture-cli-review-ok.ndjson'
$okLines = @([System.IO.File]::ReadAllLines($okReview))
# A variant of the recorded review: its lines changed, then parsed as the reader parses them.
function Variant([scriptblock]$change) { , @($okLines | ForEach-Object { & $change $_ } | ForEach-Object { $_ | ConvertFrom-Json }) }
function Decide($runs, $class = 'risky', $events = $null, $reviewHead = $HEAD, $base = $BASE, $files = $FILES, $pullHead = $HEAD, $pullBase = 'main') {
  Assert-RiskyReviewed -Class $class -Runs $runs -Pull (Test-Pull $pullHead $pullBase) -CliReviewEvents $events -CliReviewHead $reviewHead -MergeBase $base -ChangedFiles $files
}
$neutral = @((Run-Check 'all-green'), (Cr-Run 'neutral'))
$okEvents = Variant { param($l) $l }
Expect-Goes 'risky, CodeRabbit neutral, a CLI review of the SAME head: goes' { Decide $neutral 'risky' $okEvents } 'CLI review'
Expect-Goes 'risky, CodeRabbit success, no CLI review: goes' { Decide @((Run-Check 'all-green'), (Cr-Run 'success')) 'risky' $null $null } 'CodeRabbit check run'
Expect-Goes 'not-risky, CodeRabbit neutral, no CLI review: goes' { Decide $neutral 'not-risky' $null $null } 'not risky'
Expect-Throws 'risky, CodeRabbit neutral, no CLI review' { Decide $neutral 'risky' $null $null } 'no CodeRabbit CLI review'
Expect-Throws 'risky, a success run that is not the vendor app, no CLI review' { Decide @((Run-Check 'all-green'), (Cr-Run 'success' 'someone-else')) 'risky' $null $null } 'no CodeRabbit CLI review'
Expect-Throws 'risky, a CLI review of an OLDER head' { Decide $neutral 'risky' $okEvents $OLDHEAD } 'not the pull request head'
Expect-Throws 'risky, a CLI review head that is only a prefix' { Decide $neutral 'risky' $okEvents $HEAD.Substring(0, 12) } 'full 40'
Expect-Throws 'risky, a review with one finding' { Decide $neutral 'risky' (Variant { param($l) $l.Replace('"findings":0', '"findings":1') }) } 'open finding'
Expect-Throws 'risky, a review that did not complete' { Decide $neutral 'risky' (Variant { param($l) $l.Replace('review_completed', 'review_failed') }) } 'did not complete'
Expect-Throws 'risky, a review of uncommitted changes' { Decide $neutral 'risky' (Variant { param($l) $l.Replace('"committed"', '"uncommitted"') }) } 'not committed'
Expect-Throws 'risky, a review against another base' { Decide $neutral 'risky' $okEvents $HEAD 'cccccccccccccccccccccccccccccccccccccccc' } 'merge base'
Expect-Throws 'risky, a review that left a changed file out' { Decide $neutral 'risky' $okEvents $HEAD $BASE @('scripts/a.mjs', 'web/b.html', 'web/c.html') } 'reviewedFiles'
Expect-Throws 'risky, a review that names a file the pull request does not change' { Decide $neutral 'risky' $okEvents $HEAD $BASE @('scripts/a.mjs') } 'reviewedFiles'
# File names are compared as written: GitHub paths are case-sensitive, so web/B.html is not web/b.html.
Expect-Throws 'risky, a review that lists web/B.html where the pull request changes web/b.html' { Decide $neutral 'risky' (Variant { param($l) $l.Replace('web/b.html', 'web/B.html') }) } 'reviewedFiles'
# The head refusal starts as the changelog quotes it.
Expect-Throws 'risky, a review head that is only a prefix: the refusal starts as the changelog quotes' { Decide $neutral 'risky' $okEvents $HEAD.Substring(0, 12) } 'merge refused, the CodeRabbit CLI review head (-CliReviewHead) must be the full 40 hex characters'
# A CLI review is read against main, and the PUT merges into the pull request's current base: this repository merges into main only.
Expect-Throws 'risky, an otherwise good CLI review, the pull request is into another branch' { Decide $neutral 'risky' $okEvents $HEAD $BASE $FILES $HEAD 'release' } 'merges into main only'
Expect-Goes 'risky, the CodeRabbit check run is success: a pull request into another branch is not judged on the CLI record' { Decide @((Run-Check 'all-green'), (Cr-Run 'success')) 'risky' $null $null $BASE $FILES $HEAD 'release' } 'CodeRabbit check run'
Expect-Throws 'a pull request with no base object is refused where the CLI record is relied on' { Decide $neutral 'risky' $okEvents $HEAD $BASE $FILES $HEAD '' } 'merges into main only'
Expect-Throws 'the base refusal says this repository merges into main only, not this tool' { Decide $neutral 'risky' $okEvents $HEAD $BASE $FILES $HEAD 'release' } 'this repository merges into main only'
# A record whose complete event says review_completed can still carry a failed outcome or files it did not review.
Expect-Throws 'risky, a complete review whose outcome is failed' { Decide $neutral 'risky' (Variant { param($l) $l.Replace('"findings":0', '"findings":0,"outcome":"failed"') }) } 'outcome'
Expect-Throws 'risky, a complete review that left 1 file unreviewed' { Decide $neutral 'risky' (Variant { param($l) $l.Replace('"findings":0', '"findings":0,"outcome":"completed","unreviewedFileCount":1') }) } 'unreviewed'
Expect-Throws 'risky, a complete review whose unreviewedFileCount is not a number' { Decide $neutral 'risky' (Variant { param($l) $l.Replace('"findings":0', '"findings":0,"unreviewedFileCount":"some"') }) } 'unreviewed'
Expect-Goes 'risky, completed_with_warnings with 0 unreviewed files goes' { Decide $neutral 'risky' (Variant { param($l) $l.Replace('"findings":0', '"findings":0,"outcome":"completed_with_warnings","unreviewedFileCount":0') }) } 'CLI review'
Expect-Goes 'risky, outcome completed goes' { Decide $neutral 'risky' (Variant { param($l) $l.Replace('"findings":0', '"findings":0,"outcome":"completed","unreviewedFileCount":0') }) } 'CLI review'
# The pull request is read again just before the merge write: GitHub merges into the base current at that moment.
$judged = Test-Pull $HEAD 'main'
Expect-Goes 'the pull request is unchanged at the re-read' { Assert-PullUnmoved -Judged $judged -Now (Test-Pull $HEAD 'main'); 'unchanged' } 'unchanged'
Expect-Throws 'the pull request was retargeted to another base at the re-read' { Assert-PullUnmoved -Judged $judged -Now (Test-Pull $HEAD 'release') } 'base'
Expect-Throws 'the pull request head moved at the re-read' { Assert-PullUnmoved -Judged $judged -Now (Test-Pull $OLDHEAD 'main') } 'head'
Expect-Throws 'risky, no merge base was read' { Decide $neutral 'risky' $okEvents $HEAD '' } 'merge base'
Expect-Throws 'a class that is neither risky nor not-risky' { Decide $neutral 'maybe' $okEvents } 'Class'
Expect-Throws 'risky, the review file is missing' { Read-CliReview -File (Join-Path $PSScriptRoot 'no-such-review.ndjson') } 'missing'
Expect-Throws 'risky, the review file is not NDJSON' { Read-CliReview -File (Join-Path $PSScriptRoot 'fixture-cli-review-unparsable.ndjson') } 'not NDJSON'
$read = @(); try { $read = @(Read-CliReview -File $okReview) } catch { Write-Output "note: $($_.Exception.Message)" }
if ($read.Count -eq 2) { Write-Output 'PASS the recorded review file reads as two events' } else { Write-Output "FAIL the recorded review file read as $($read.Count) events"; $script:fails++ }
Expect-Goes 'the recorded review file, read from disk, covers the head' { Decide $neutral 'risky' (Read-CliReview -File $okReview) } 'CLI review'
# One review run only: a record holding two runs (committed with findings, then uncommitted with none) has no single run that satisfies the gate, so it is refused as a whole.
$runA = Variant { param($l) $l.Replace('"findings":0', '"findings":2') } # run 1: committed, 2 findings
$runB = Variant { param($l) $l.Replace('"committed"', '"uncommitted"') } # run 2: uncommitted, 0 findings
Expect-Throws 'risky, a record of two review runs (committed with 2 findings, then uncommitted with 0)' { Decide $neutral 'risky' (@($runA) + @($runB)) } 'more than one review run'
Expect-Throws 'risky, the same two runs in the other order' { Decide $neutral 'risky' (@($runB) + @($runA)) } 'more than one review run'
# Only review_context events counted twice: a committed run cut short (no complete), then an uncommitted run that completed with 0 findings.
Expect-Throws 'risky, two review_context events and one complete (a committed run cut short, then an uncommitted run with 0 findings)' { Decide $neutral 'risky' @($okEvents[0], $runB[0], $okEvents[1]) } 'more than one review run'
Expect-Throws 'risky, the same review twice' { Decide $neutral 'risky' (@($okEvents) + @($okEvents)) } 'more than one review run'
Expect-Goes 'risky, the one-run recorded review still goes' { Decide $neutral 'risky' $okEvents } 'CLI review'
# A relative review path is read where it was checked: Windows PowerShell's location and the process directory differ after Set-Location.
# The process directory is set to a known different folder first, so the witness holds whichever folder the run was started from (it fails when they already match).
$processDir = [System.Environment]::CurrentDirectory
[System.Environment]::CurrentDirectory = [System.IO.Path]::GetTempPath()
Push-Location -LiteralPath $PSScriptRoot
try {
  if ([System.IO.Directory]::GetCurrentDirectory() -eq (Get-Location).ProviderPath) { Write-Output 'FAIL the witness cannot tell the two directories apart: Set-Location moved the process directory'; $script:fails++ }
  $relRead = @(); $relNote = ''
  try { $relRead = @(Read-CliReview -File 'fixture-cli-review-ok.ndjson') } catch { $relNote = $_.Exception.Message }
  if ($relRead.Count -eq 2) { Write-Output 'PASS a relative review path is read after Set-Location to another folder' } else { Write-Output "FAIL a relative review path was not read after Set-Location (read $($relRead.Count) events): $relNote"; $script:fails++ }
  Expect-Throws 'a relative review path that does not exist after Set-Location is still refused as missing' { Read-CliReview -File 'no-such-review.ndjson' } 'missing'
} finally { Pop-Location; [System.Environment]::CurrentDirectory = $processDir }
# Changed-file pages. Windows PowerShell 5.1 hands a JSON array out of Invoke-RestMethod as ONE pipeline object, so a page wrapped in @( ) is a list of one holding the array,
# and a count per request replaces a count per file. The responses below are built the way the cmdlet builds them (ConvertFrom-Json), a real array of file objects.
$resp1 = '[{"filename":"scripts/a.mjs"},{"filename":"web/b.html"}]' | ConvertFrom-Json
$resp2 = '[{"filename":"web/c.html"}]' | ConvertFrom-Json
$respEmpty = '[]' | ConvertFrom-Json
$wrapped = @('[{"filename":"scripts/a.mjs"},{"filename":"web/b.html"}]' | ConvertFrom-Json)
if ($PSVersionTable.PSVersion.Major -eq 5 -and $wrapped.Count -ne 1) { Write-Output "FAIL the witness premise: on Windows PowerShell 5.1 an array response wrapped in @( ) should be one item, it is $($wrapped.Count)"; $script:fails++ }
else { Write-Output "PASS the shape the tool used (@( ) around the response) counts $($wrapped.Count) per page here, which is the defect on 5.1" }
$pg1 = ConvertTo-PageItems -Response $resp1
$pg2 = ConvertTo-PageItems -Response $resp2
$pgE = ConvertTo-PageItems -Response $respEmpty
if ($pg1.Count -eq 2 -and $pg2.Count -eq 1 -and $pgE.Count -eq 0) { Write-Output 'PASS a page of a response array has one item per file' } else { Write-Output "FAIL a page of a response array should hold 2, 1 and 0 items, it holds $($pg1.Count), $($pg2.Count), $($pgE.Count)"; $script:fails++ }
Expect-Goes 'two pages of 2 and 1 files, total 3, are read as 3 files' { $got = @(Resolve-PageItems -ItemLists @($pg1, $pg2) -Total 3 -What 'changed files' | ForEach-Object { $_.filename }); ($got -join ',') } 'scripts/a.mjs,web/b.html,web/c.html'
Expect-Goes 'one page of 2 files, total 3, asks for another page' { if (Test-NeedMorePages -ItemLists @(, $pg1) -Total 3) { 'more' } else { 'done' } } 'more'
Expect-Goes 'two pages that add up to the total ask for no third' { if (Test-NeedMorePages -ItemLists @($pg1, $pg2) -Total 3) { 'more' } else { 'done' } } 'done'
Expect-Throws 'an empty last page short of the total is refused with the counts' { Resolve-PageItems -ItemLists @($pg1, $pgE) -Total 3 -What 'changed files' } 'read 2 of 3 changed files'
Expect-Goes 'the files come back as file objects, not arrays' { $one = @(Resolve-PageItems -ItemLists @(, $pg1) -Total 2 -What 'changed files'); "$($one.Count) $($one[0].GetType().Name) $($one[0].filename)" } '2 PSCustomObject scripts/a.mjs'
# The reviewed bump (Assert-ReviewedBump). The two real shapes are pull requests 320 (html-validate, minor) and 339 (codeql-action, three patches), recorded from the
# public REST API and cut to the fields the judgement reads: Dependabot's commit, then the merge of main that GitHub made for the person who pressed "Update branch".
function Test-Block([string[]]$deps, [string]$type = 'version-update:semver-patch') {
  "build: bump`n`n---`nupdated-dependencies:`n" + (($deps | ForEach-Object { "- dependency-name: $_`n  dependency-version: 1.0.1`n  update-type: $type`n" }) -join '') + "...`n`nSigned-off-by: dependabot[bot] <support@github.com>"
}
function Test-Commit([string]$sha, [string]$author, [string]$message, [string[]]$parents = @('p0'), [bool]$verified = $true, [string]$committer = 'web-flow') {
  [pscustomobject]@{ sha = $sha; author = [pscustomobject]@{ login = $author }; committer = [pscustomobject]@{ login = $committer }; parents = @($parents | ForEach-Object { [pscustomobject]@{ sha = $_ } }); commit = [pscustomobject]@{ message = $message; verification = [pscustomobject]@{ verified = $verified } } }
}
function Test-File([string]$name, [string]$status = 'modified') { [pscustomobject]@{ filename = $name; status = $status } }
function Test-Bump($commits, $files, [string]$login = 'dependabot[bot]') {
  [pscustomobject]@{ number = 320; user = [pscustomobject]@{ login = $login }; head = [pscustomobject]@{ sha = @($commits)[-1].sha }; commits = @($commits).Count; changed_files = @($files).Count }
}
$dep = Test-Commit '83d68f02' 'dependabot[bot]' (Test-Block 'html-validate' 'version-update:semver-minor')
$upd = Test-Commit 'b6a4666f' 'HetCreep' "Merge branch 'main' into dependabot/npm_and_yarn/html-validate-11.29.0" @('83d68f02', 'm1')
$npm = @((Test-File 'package-lock.json'), (Test-File 'package.json'))
$ql = Test-Commit 'd8e8415a' 'dependabot[bot]' (Test-Block @('github/codeql-action/init', 'github/codeql-action/analyze', 'github/codeql-action/upload-sarif'))
$qlFiles = @((Test-File '.github/workflows/codeql.yml'), (Test-File '.github/workflows/scorecard.yml'))
$brought = @{ 'b6a4666f' = @('.github/workflows/ci.yml'); 'a2' = @() }
$mainHad = @{ 'b6a4666f' = @('.github/workflows/ci.yml'); 'a2' = @() }
Expect-Goes 'pull request 320: a minor bump with a merge of main' { Assert-ReviewedBump -Pull (Test-Bump @($dep, $upd) $npm) -Commits @($dep, $upd) -Files $npm -OnMain @('m1') -MergeChanged $brought -MainBrought $mainHad } 'reviewed bump: 1 commit(s)'
Expect-Throws 'a merge that changes a file of the bump' { Assert-ReviewedBump -Pull (Test-Bump @($dep, $upd) $npm) -Commits @($dep, $upd) -Files $npm -OnMain @('m1') -MergeChanged @{ 'b6a4666f' = @('package.json') } -MainBrought $mainHad } 'changes the bump''s own file(s) against its first parent: package.json'
Expect-Throws 'a merge whose changed files were not read' { Assert-ReviewedBump -Pull (Test-Bump @($dep, $upd) $npm) -Commits @($dep, $upd) -Files $npm -OnMain @('m1') } 'were not read'
Expect-Goes 'pull request 339: three patches in one group' { Assert-ReviewedBump -Pull (Test-Bump @($ql) $qlFiles) -Commits @($ql) -Files $qlFiles } 'reviewed bump'
function Expect-BumpRefused([string]$label, $commits, $files, [string]$mustName, [string]$login = 'dependabot[bot]') {
  Expect-Throws $label { Assert-ReviewedBump -Pull (Test-Bump $commits $files $login) -Commits @($commits) -Files @($files) -OnMain @('m1') -MergeChanged $brought -MainBrought $mainHad } $mustName
}
Expect-BumpRefused 'a bump switch on a person''s pull request' @($dep) $npm 'not dependabot[bot]' 'HetCreep'
Expect-BumpRefused 'a major bump' @(Test-Commit 'a1' 'dependabot[bot]' (Test-Block 'x' 'version-update:semver-major')) $npm 'semver-major'
Expect-BumpRefused 'an unknown update type' @(Test-Commit 'a1' 'dependabot[bot]' (Test-Block 'x' 'version-update:other')) $npm 'version-update:other'
Expect-BumpRefused 'one dependency with no update type' @(Test-Commit 'a1' 'dependabot[bot]' (Test-Block 'x').Replace("  update-type: version-update:semver-patch`n", '')) $npm '0 update-type lines'
Expect-BumpRefused 'a commit with no block' @(Test-Commit 'a1' 'dependabot[bot]' 'build: bump') $npm 'no updated-dependencies block'
Expect-BumpRefused 'a commit by a person' @($dep, (Test-Commit 'a2' 'HetCreep' 'fix')) $npm 'commit a2 is not by dependabot[bot]'
Expect-BumpRefused 'the Dependabot name without a verified signature' @(Test-Commit 'a1' 'dependabot[bot]' (Test-Block 'x') @('p0') $false) $npm 'not by dependabot[bot]'
Expect-BumpRefused 'a merge commit made on a machine' @($dep, (Test-Commit 'a2' 'HetCreep' 'Merge' @('83d68f02', 'm1') $false)) $npm 'was not made by GitHub'
Expect-BumpRefused 'a merge of something that is not main' @($dep, (Test-Commit 'a2' 'HetCreep' 'Merge' @('83d68f02', 'x9'))) $npm 'not on main'
Expect-BumpRefused 'a file a bump may not touch' @($dep) @((Test-File 'package.json'), (Test-File 'worker/index.mjs')) 'worker/index.mjs'
Expect-BumpRefused 'a file a bump adds' @($dep) @(Test-File '.github/workflows/new.yml' 'added') 'added'
Expect-Throws 'a commit list that was not read whole' { $pull = Test-Bump @($dep, $upd) $npm; Assert-ReviewedBump -Pull $pull -Commits @($dep) -Files $npm } 'read 1 of 2 commits'
Expect-Throws 'a file list that was not read whole' { $pull = Test-Bump @($dep) $npm; Assert-ReviewedBump -Pull $pull -Commits @($dep) -Files @($npm[0]) } 'read 1 of 2 changed files'
# What main brought, the block count, the lone wrangler bump, and the two small judgements.
Expect-Throws 'a merge that keeps the branch side of a file main changed' { Assert-ReviewedBump -Pull (Test-Bump @($dep, $upd) $npm) -Commits @($dep, $upd) -Files $npm -OnMain @('m1') -MergeChanged $brought -MainBrought @{ 'b6a4666f' = @('package-lock.json') } } 'main also changed the bump''s own file(s)'
Expect-Throws 'a merge where what main brought was not read' { Assert-ReviewedBump -Pull (Test-Bump @($dep, $upd) $npm) -Commits @($dep, $upd) -Files $npm -OnMain @('m1') -MergeChanged $brought } 'the files main brought'
$hidden = "build: bump`n`n---`nupdated-dependencies:`n- dependency-name: a`n  update-type: version-update:semver-patch`n- dependency-name: b`n  update-type: version-update:semver-major`n...`n"
Expect-BumpRefused 'a major hidden in a group' @(Test-Commit 'a1' 'dependabot[bot]' $hidden) $npm 'b is version-update:semver-major'
Expect-BumpRefused 'two update types on one entry' @(Test-Commit 'a1' 'dependabot[bot]' (Test-Block 'x').Replace("  update-type: version-update:semver-patch`n", "  update-type: version-update:semver-patch`n  update-type: version-update:semver-major`n")) $npm '2 update-type lines'
Expect-BumpRefused 'an entry with no name' @(Test-Commit 'a1' 'dependabot[bot]' (Test-Block 'x').Replace('- dependency-name: x', '- dependency-version: 1')) $npm 'no dependency-name'
Expect-BumpRefused 'two metadata blocks, the second a major' @(Test-Commit 'a1' 'dependabot[bot]' ((Test-Block 'x') + "`n" + (Test-Block 'x' 'version-update:semver-major'))) $npm 'more than one updated-dependencies block'
Expect-BumpRefused 'a lone wrangler bump' @(Test-Commit 'a1' 'dependabot[bot]' (Test-Block 'wrangler')) $npm 'lone wrangler'
Expect-Goes 'wrangler in a group with another' { $c = Test-Commit 'a1' 'dependabot[bot]' (Test-Block @('wrangler', 'x')); Assert-ReviewedBump -Pull (Test-Bump @($c) $npm) -Commits @($c) -Files $npm } 'reviewed bump'
Expect-BumpRefused 'a commit whose committer is not GitHub' @(Test-Commit 'a1' 'dependabot[bot]' (Test-Block 'x') @('p0') $true 'someone') $npm 'not by dependabot[bot]'
Expect-Throws 'a commit list that does not hold the head' { $pull = Test-Bump @($dep) $npm; $pull.head.sha = 'zz'; Assert-ReviewedBump -Pull $pull -Commits @($dep) -Files $npm } 'does not hold the head'
Expect-BumpRefused 'merges and no bump commit' @($upd) $npm 'no commit by dependabot[bot] states'
Expect-BumpRefused 'a commit with three parents' @($dep, (Test-Commit 'a2' 'dependabot[bot]' (Test-Block 'x') @('a', 'b', 'c'))) $npm 'not by dependabot[bot]'
Expect-BumpRefused 'a path below py that only begins the same' @($dep) @(Test-File 'py/requirements/x.txt') 'may not touch py/requirements/x.txt'
Expect-BumpRefused 'a requirements file outside py' @($dep) @(Test-File 'requirements.txt') 'may not touch requirements.txt'
foreach ($who in @('dependabot[bot]x', 'xdependabot[bot]')) {
  Expect-BumpRefused "a pull request by $who" @($dep) $npm 'not dependabot[bot]' $who
  Expect-BumpRefused "a commit by $who" @(Test-Commit 'a1' $who (Test-Block 'x')) $npm 'not by dependabot[bot]'
}
foreach ($case in @(@('behind', $true), @('identical', $true), @('ahead', $false), @('diverged', $false), @('', $false))) {
  if ((Test-OnMainStatus -Status $case[0]) -eq $case[1]) { Write-Output "PASS on main for status '$($case[0])': $($case[1])" } else { Write-Output "FAIL on main for status '$($case[0])' should be $($case[1])"; $script:fails++ }
}
$short = [pscustomobject]@{ files = @(1..299 | ForEach-Object { [pscustomobject]@{ filename = "f$_" } }) }
$full = [pscustomobject]@{ files = @(1..300 | ForEach-Object { [pscustomobject]@{ filename = "f$_" } }) }
Expect-Goes '299 compare files are read' { "read $(@(Get-CompareNames -Compare $short -What 'x').Count)" } 'read 299'
Expect-Throws '300 compare files are not taken as read' { Get-CompareNames -Compare $full -What 'x' } '300 files or more'
$errs = $null; $tokens = $null
$ast = [System.Management.Automation.Language.Parser]::ParseFile((Join-Path $PSScriptRoot 'kw-merge.ps1'), [ref]$tokens, [ref]$errs)
$commands = @($ast.FindAll({ param($n) $n -is [System.Management.Automation.Language.CommandAst] }, $true))
$check = @($commands | Where-Object { $_.GetCommandName() -eq 'Assert-HumanAuthor' })
$merge = @($commands | Where-Object { $_.GetCommandName() -eq 'Invoke-RestMethod' -and $_.Extent.Text.Contains('-Method Put') })
if ($check.Count -eq 1 -and $merge.Count -eq 1 -and $check[0].Extent.StartOffset -lt $merge[0].Extent.StartOffset) { Write-Output 'PASS kw-merge.ps1 checks the author before its merge write' }
else { Write-Output "FAIL kw-merge.ps1 does not check the author before its merge write (checks $($check.Count), merge writes $($merge.Count))"; $script:fails++ }
# The prefix is refused before the first network read. The pages are read through the pager. The risky decision is made before the one merge write.
$net = @($commands | Where-Object { $_.GetCommandName() -in @('Invoke-RestMethod', 'Invoke-WebRequest') })
$pref = @($commands | Where-Object { $_.GetCommandName() -eq 'Assert-HeadPrefix' })
$firstNet = ($net | ForEach-Object { $_.Extent.StartOffset } | Measure-Object -Minimum).Minimum
if ($pref.Count -eq 1 -and $net.Count -gt 0 -and $pref[0].Extent.StartOffset -lt $firstNet) { Write-Output 'PASS kw-merge.ps1 refuses a bad head prefix before any network read' }
else { Write-Output "FAIL kw-merge.ps1 does not refuse a bad head prefix before its first network read (prefix checks $($pref.Count))"; $script:fails++ }
$baseCheck = @($commands | Where-Object { $_.GetCommandName() -eq 'Assert-PullBaseMain' })
$compare = @($net | Where-Object { $_.Extent.Text.Contains('/compare/main...$($p.head.sha)') })
if ($baseCheck.Count -ge 1 -and $compare.Count -eq 1 -and $baseCheck[-1].Extent.StartOffset -lt $compare[0].Extent.StartOffset) { Write-Output 'PASS kw-merge.ps1 checks the pull request base before it reads the merge base' }
else { Write-Output "FAIL kw-merge.ps1 does not check the pull request base before it reads the merge base (base checks $($baseCheck.Count), merge base reads $($compare.Count))"; $script:fails++ }
$reread = @($net | Where-Object { $_.Extent.Text.Contains('/pulls/$Pr"') })
$unmoved = @($commands | Where-Object { $_.GetCommandName() -eq 'Assert-PullUnmoved' })
$risky = @($commands | Where-Object { $_.GetCommandName() -eq 'Assert-RiskyReviewed' })
if ($reread.Count -eq 2 -and $unmoved.Count -eq 1 -and $risky.Count -eq 1 -and $reread[1].Extent.StartOffset -gt $risky[0].Extent.StartOffset -and $unmoved[0].Extent.StartOffset -gt $reread[1].Extent.StartOffset -and $unmoved[0].Extent.StartOffset -lt $merge[0].Extent.StartOffset) { Write-Output 'PASS kw-merge.ps1 reads the pull request again after every check and compares it before its merge write' }
else { Write-Output "FAIL kw-merge.ps1 does not re-read and compare the pull request after every check and before its merge write (pull reads $($reread.Count), comparisons $($unmoved.Count))"; $script:fails++ }
foreach ($fn in @('Assert-HumanAuthor', 'Assert-ReviewedBump', 'Assert-HeadMatches', 'Resolve-CheckRuns', 'Assert-GreenRuns', 'Assert-RiskyReviewed')) {
  $c = @($commands | Where-Object { $_.GetCommandName() -eq $fn })
  if ($c.Count -ge 1 -and $c[0].Extent.StartOffset -lt $merge[0].Extent.StartOffset) { Write-Output "PASS kw-merge.ps1 calls $fn before its merge write" }
  else { Write-Output "FAIL kw-merge.ps1 does not call $fn before its merge write"; $script:fails++ }
}
$switchIf = @($ast.FindAll({ param($n) $n -is [System.Management.Automation.Language.IfStatementAst] -and $n.Clauses[0].Item1.Extent.Text -eq '-not $ReviewedBump' }, $true))
$namesIn = { param($block) @($block.FindAll({ param($n) $n -is [System.Management.Automation.Language.CommandAst] }, $true) | ForEach-Object { $_.GetCommandName() }) }
$wired = $false
if ($switchIf.Count -eq 1 -and $null -ne $switchIf[0].ElseClause) {
  $off = & $namesIn $switchIf[0].Clauses[0].Item2
  $on = & $namesIn $switchIf[0].ElseClause
  # the judgement is a statement of the branch itself, so no condition inside the branch can skip it
  $direct = @($switchIf[0].ElseClause.Statements | Where-Object { $_.Extent.Text.StartsWith('Assert-ReviewedBump ') })
  $wired = ($off -contains 'Assert-HumanAuthor') -and ($off -notcontains 'Assert-ReviewedBump') -and ($on -notcontains 'Assert-HumanAuthor') -and $direct.Count -eq 1 -and ($on -contains 'Assert-PullBaseMain') -and @($on | Where-Object { $_ -eq 'Test-OnMainStatus' }).Count -eq 1 -and @($on | Where-Object { $_ -eq 'Get-CompareNames' }).Count -eq 2
}
if ($wired) { Write-Output 'PASS kw-merge.ps1 judges a bump under -ReviewedBump and the author otherwise' } else { Write-Output 'FAIL kw-merge.ps1 does not wire the -ReviewedBump branch to its judgements'; $script:fails++ }
$wrapNet = @($net | Where-Object { $_.Extent.Text.Contains('/files?') })
$wrapBad = @($ast.FindAll({ param($n) $n -is [System.Management.Automation.Language.ArrayExpressionAst] -and $n.Extent.Text.Contains('/files?') }, $true))
$shape = @($commands | Where-Object { $_.GetCommandName() -eq 'ConvertTo-PageItems' })
if ($wrapNet.Count -eq 1 -and $wrapBad.Count -eq 0 -and $shape.Count -eq 2) { Write-Output 'PASS kw-merge.ps1 shapes a changed-file page through ConvertTo-PageItems, with no @( ) around the request' }
else { Write-Output "FAIL kw-merge.ps1 wraps the changed-file request in @( ) or does not shape its page (requests $($wrapNet.Count), wrapped $($wrapBad.Count), shaping calls $($shape.Count))"; $script:fails++ }
$crReq = @($net | Where-Object { $_.Extent.Text.Contains('/check-runs?') })
if ($crReq.Count -eq 1 -and $crReq[0].Extent.Text.Contains('per_page=100') -and -not $crReq[0].Extent.Text.Contains('page=$') -and -not $crReq[0].Extent.Text.Contains('&page=')) { Write-Output 'PASS kw-merge.ps1 reads the check runs in one request, with no page number' } else { Write-Output "FAIL kw-merge.ps1 does not read the check runs in exactly one request without a page number (requests $($crReq.Count))"; $script:fails++ }
$noLoop = @($ast.FindAll({ param($n) $n -is [System.Management.Automation.Language.LoopStatementAst] -and $n.Extent.Text.Contains('/check-runs?') }, $true))
if ($noLoop.Count -eq 0) { Write-Output 'PASS kw-merge.ps1 has no loop around the check-run request' } else { Write-Output 'FAIL kw-merge.ps1 reads the check runs inside a loop'; $script:fails++ }
if ($script:fails -gt 0) { Write-Output "FAILED $($script:fails)"; exit 1 }
Write-Output 'ALL PASS'
exit 0

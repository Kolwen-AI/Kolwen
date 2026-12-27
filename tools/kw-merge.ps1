<#
.SYNOPSIS
Squash-merges one pull request, and refuses when the pull request is by dependabot[bot] and is not a reviewed patch or minor bump, the head moved, a CodeQL alert is open, a check run on the head is not green, or a risky pull request has no CodeRabbit review of its head.

.DESCRIPTION
Reads the open CodeQL alerts on the merge ref and the head SHA with GITHUB_READ_TOKEN_KOLWEN_AI, and the check runs on that head with GITHUB_TOKEN (check runs are readable only with that token), then squash-merges with GITHUB_TOKEN, using the commit title and the message from a file. The author is read from the pull request (user.login): a pull request by dependabot[bot] is refused unless -ReviewedBump is given and the pull request is a patch or minor bump by Dependabot alone (governance/change-management.md, point 4), and a pull request whose author login cannot be read is refused too (the check fails closed). The head prefix must be 7 to 40 hex characters and is refused before any request is made. The check runs are read in one request of 100: a head with more than 100 check runs, a page that holds a different number of runs than total_count states, and a repeated run id are each refused, because GitHub gives no snapshot across page requests and a list read over several pages can shift between them. A pull request of class risky is merged only when the CodeRabbit check run on the head concluded success, or a CodeRabbit CLI review covers the same head (-CliReviewFile, -CliReviewHead): that review must be complete, hold no finding, be of committed changes, name the merge base of main and the head as its base, and list exactly the pull request's changed files. Each refusal is a throw that names its reason, and no parameter bypasses the check. Writes to GitHub: one PUT on success. This script has no -Version switch because it has no version of its own.

.PARAMETER Pr
The pull request number.

.PARAMETER HeadPrefix
The start of the head commit SHA the merge is judged on: 7 to 40 hex characters.

.PARAMETER Class
risky or not-risky. not-risky merges on the checks above. risky also needs a CodeRabbit review of the head: the CodeRabbit check run concluded success, or the CLI review given by -CliReviewFile and -CliReviewHead. A CLI review is judged against main and the merge lands in the pull request's base, so it is accepted only for a pull request into main: this repository merges into main only.

.PARAMETER Title
The squash commit title.

.PARAMETER MsgFile
The file whose text is the squash commit message.

.PARAMETER CliReviewFile
The NDJSON stream of a CodeRabbit CLI review of the committed changes of this pull request. Read only when Class is risky and the CodeRabbit check run is not success.

.PARAMETER CliReviewHead
The full 40 hex characters of the head the CLI review ran at. The record carries no head, so the caller states it; it must be exactly the pull request's head.

.PARAMETER ReviewedBump
The caller's statement that this Dependabot bump was reviewed. It passes only when the author is dependabot[bot]; every dependency named in its commit messages is a patch or minor update; every commit is Dependabot's own, or a merge of main that GitHub made (two parents, committed by web-flow, verified, the second parent on main, no file of the bump changed against the first parent, and none changed by what main brought); and every changed file is package.json, package-lock.json, a requirements file of py/ or a workflow. A lone wrangler bump is refused, since it merges by itself; a pull request by a person is refused; the base must be main. Every other check still runs.

.EXAMPLE
.\tools\kw-merge.ps1 -Pr 213 -HeadPrefix 3f4e461 -Class not-risky -Title "Fix the rendered check" -MsgFile msg.md

.EXAMPLE
.\tools\kw-merge.ps1 -Pr 214 -HeadPrefix 8a1c9d2 -Class risky -Title "Fix the secret gate" -MsgFile msg.md -CliReviewFile review.ndjson -CliReviewHead 8a1c9d2e0b4f6a37c5d19e82f04b3a6c7d5e1f90

#>
[CmdletBinding()]
param([Parameter(Mandatory)][int]$Pr, [Parameter(Mandatory)][string]$HeadPrefix, [Parameter(Mandatory)][ValidateSet('risky', 'not-risky')][string]$Class, [Parameter(Mandatory)][string]$Title, [Parameter(Mandatory)][string]$MsgFile, [string]$CliReviewFile, [string]$CliReviewHead, [switch]$ReviewedBump)
# Kolwen head: squash-merge one PR by REST after checking open CodeQL alerts on its merge ref, that the head has not moved, and that every check run on the head SHA is green
# (all-green success, no failing run, the one page of runs read whole), and, for the class risky, that CodeRabbit reviewed this head. The checks are in kw-check-runs.ps1; no flag or parameter bypasses them.
$ErrorActionPreference = 'Stop' # Stop: a failed read or a refused check ends the run; no merge follows an error
try {
. (Join-Path $PSScriptRoot 'kw-check-runs.ps1')
. (Join-Path $PSScriptRoot 'github-token.ps1')
Assert-HeadPrefix -Prefix $HeadPrefix # before any token is read or request made
$rt = Get-GitHubToken -Name GITHUB_READ_TOKEN_KOLWEN_AI
$hr = @{ Authorization = "Bearer $rt"; Accept = 'application/vnd.github+json'; 'X-GitHub-Api-Version' = '2022-11-28' }
# the ship token: check runs are readable only with GITHUB_TOKEN (GET only, main's rule, 2026-11-25), and the merge is a write
$tok = Get-GitHubToken -Name GITHUB_TOKEN
$h = @{ Authorization = "Bearer $tok"; Accept = 'application/vnd.github+json'; 'X-GitHub-Api-Version' = '2022-11-28' }
$a = @((Invoke-WebRequest -TimeoutSec 60 -UseBasicParsing -Uri "https://api.github.com/repos/Kolwen-AI/Kolwen/code-scanning/alerts?ref=refs/pull/$Pr/merge&state=open&per_page=50" -Headers $hr).Content | ConvertFrom-Json | ForEach-Object { $_ })
"codeql open on PR ref: $($a.Count)"
if ($a.Count -ne 0) { throw 'CodeQL alerts open' }
$msg = [string](Get-Content -Raw -Encoding UTF8 $MsgFile)
$p = Invoke-RestMethod -TimeoutSec 60 -Uri "https://api.github.com/repos/Kolwen-AI/Kolwen/pulls/$Pr" -Headers $hr
if (-not $ReviewedBump) { Assert-HumanAuthor -Pull $p }
else {
  # the whole commit list and file list, page by page, then the judgement; a merge parent is on main when main is ahead of it or equal to it
  $lists = @{}
  foreach ($what in @(@{ name = 'commits'; total = [int]$p.commits }, @{ name = 'files'; total = [int]$p.changed_files })) {
    $pages = @()
    $m = 1
    do {
      $resp = Invoke-RestMethod -TimeoutSec 60 -Uri "https://api.github.com/repos/Kolwen-AI/Kolwen/pulls/$Pr/$($what.name)?per_page=100&page=$m" -Headers $hr
      $pageItems = ConvertTo-PageItems -Response $resp
      $pages += , $pageItems
      $m++
    } while (Test-NeedMorePages -ItemLists $pages -Total $what.total)
    $lists[$what.name] = @(Resolve-PageItems -ItemLists $pages -Total $what.total -What $what.name)
  }
  $onMain = @()
  $mergeChanged = @{}
  $mainBrought = @{}
  foreach ($c in @($lists['commits'] | Where-Object { @($_.parents).Count -eq 2 })) {
    $first = [string]@($c.parents)[0].sha
    $sha = [string]@($c.parents)[1].sha
    $status = [string](Invoke-RestMethod -TimeoutSec 60 -Uri "https://api.github.com/repos/Kolwen-AI/Kolwen/compare/main...$($sha)?per_page=1" -Headers $hr).status
    if (Test-OnMainStatus -Status $status) { $onMain += $sha }
    # the files the merge changes against the branch before it, and the files main brought with it
    $byMerge = Invoke-RestMethod -TimeoutSec 60 -Uri "https://api.github.com/repos/Kolwen-AI/Kolwen/compare/$first...$($c.sha)?per_page=1" -Headers $hr
    $mergeChanged[[string]$c.sha] = @(Get-CompareNames -Compare $byMerge -What "merge commit $($c.sha)")
    $byMain = Invoke-RestMethod -TimeoutSec 60 -Uri "https://api.github.com/repos/Kolwen-AI/Kolwen/compare/$first...$($sha)?per_page=1" -Headers $hr
    $mainBrought[[string]$c.sha] = @(Get-CompareNames -Compare $byMain -What "what main brought to merge commit $($c.sha)")
  }
  Assert-PullBaseMain -Pull $p
  Assert-ReviewedBump -Pull $p -Commits $lists['commits'] -Files $lists['files'] -OnMain $onMain -MergeChanged $mergeChanged -MainBrought $mainBrought
}
Assert-HeadMatches -Prefix $HeadPrefix -Head $p.head.sha
# the check runs in ONE request: GitHub gives no snapshot across page requests, so a head with more than 100 runs, a page that is not total_count long and a repeated run id are refused (Resolve-CheckRuns)
$crResp = Invoke-RestMethod -TimeoutSec 60 -Uri "https://api.github.com/repos/Kolwen-AI/Kolwen/commits/$($p.head.sha)/check-runs?per_page=100" -Headers $h
$runs = @(Resolve-CheckRuns -Response $crResp)
Assert-GreenRuns -Runs $runs
"check runs green on $($p.head.sha.Substring(0,7)): $($runs.Count)"
# the class: a risky head needs CodeRabbit's check run at success, or a CLI review of the same head. The merge base and the changed files are read only when the CLI review is what is relied on.
$events = $null; $mergeBase = $null; $changed = $null
if ($Class -eq 'risky' -and -not (Test-CodeRabbitGreen -Runs $runs) -and -not [string]::IsNullOrWhiteSpace($CliReviewFile)) {
  Assert-PullBaseMain -Pull $p # before the merge base is read: the review is against main, and the merge lands in the pull request's base
  $events = @(Read-CliReview -File $CliReviewFile)
  $mergeBase = [string](Invoke-RestMethod -TimeoutSec 60 -Uri "https://api.github.com/repos/Kolwen-AI/Kolwen/compare/main...$($p.head.sha)?per_page=1" -Headers $hr).merge_base_commit.sha
  $filePages = @()
  $m = 1
  do {
    # assigned, never wrapped in @( ): on Windows PowerShell 5.1 a JSON array arrives as one pipeline object, and the page is its items (ConvertTo-PageItems)
    $resp = Invoke-RestMethod -TimeoutSec 60 -Uri "https://api.github.com/repos/Kolwen-AI/Kolwen/pulls/$Pr/files?per_page=100&page=$m" -Headers $hr
    $pageItems = ConvertTo-PageItems -Response $resp
    $filePages += , $pageItems
    $m++
  } while (Test-NeedMorePages -ItemLists $filePages -Total ([int]$p.changed_files))
  $changed = @(Resolve-PageItems -ItemLists $filePages -Total ([int]$p.changed_files) -What 'changed files' | ForEach-Object { $_.filename })
}
$why = Assert-RiskyReviewed -Class $Class -Runs $runs -Pull $p -CliReviewEvents $events -CliReviewHead $CliReviewHead -MergeBase $mergeBase -ChangedFiles $changed
$why
# the pull request is read again after every check: GitHub merges into the base current at the write, so a retarget or a push in between must not pass
$p2 = Invoke-RestMethod -TimeoutSec 60 -Uri "https://api.github.com/repos/Kolwen-AI/Kolwen/pulls/$Pr" -Headers $hr
Assert-PullUnmoved -Judged $p -Now $p2
$payload = @{ merge_method = 'squash'; sha = $p.head.sha; commit_title = [string]$Title; commit_message = $msg } | ConvertTo-Json -Compress
$r = Invoke-RestMethod -TimeoutSec 60 -Method Put -Uri "https://api.github.com/repos/Kolwen-AI/Kolwen/pulls/$Pr/merge" -Headers $h -Body ([System.Text.Encoding]::UTF8.GetBytes($payload)) -ContentType 'application/json; charset=utf-8'
"merged=$($r.merged) sha=$($r.sha)"
} catch { Write-Output "FAIL kw-merge: $($_.Exception.Message)"; exit 1 }

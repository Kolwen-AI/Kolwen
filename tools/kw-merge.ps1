<#
.SYNOPSIS
Squash-merges one pull request, and refuses when the pull request is by dependabot[bot], the head moved, a CodeQL alert is open, or a check run on the head is not green.

.DESCRIPTION
Reads the open CodeQL alerts on the merge ref and the head SHA with GITHUB_READ_TOKEN_KOLWEN_AI, and the check runs on that head with GITHUB_TOKEN (check runs are readable only with that token), then squash-merges with GITHUB_TOKEN, using the commit title and the message from a file. The author is read from the pull request (user.login): a pull request by dependabot[bot] is refused: this tool never merges a Dependabot bump (`SECURITY.md` says who does), and a pull request whose author login cannot be read is refused too (the check fails closed). Each refusal is a throw that names its reason, and no parameter bypasses the check. Writes to GitHub: one PUT on success. This script has no -Version switch because it has no version of its own.

.PARAMETER Pr
The pull request number.

.PARAMETER HeadPrefix
The start of the head commit SHA the merge is judged on.

.PARAMETER Title
The squash commit title.

.PARAMETER MsgFile
The file whose text is the squash commit message.

.EXAMPLE
.\tools\kw-merge.ps1 -Pr 213 -HeadPrefix 3f4e461 -Title "Fix the rendered check" -MsgFile msg.md

#>
[CmdletBinding()]
param([Parameter(Mandatory)][int]$Pr, [Parameter(Mandatory)][string]$HeadPrefix, [Parameter(Mandatory)][string]$Title, [Parameter(Mandatory)][string]$MsgFile)
# Kolwen head: squash-merge one PR by REST after checking open CodeQL alerts on its merge ref, that the head has not moved, and that every check run on the head SHA is green
# (all-green success, no failing run). The check is Assert-GreenRuns in kw-check-runs.ps1; no flag or parameter bypasses it.
$ErrorActionPreference = 'Stop' # Stop: a failed read or a refused check ends the run; no merge follows an error
try {
. (Join-Path $PSScriptRoot 'kw-check-runs.ps1')
. (Join-Path $PSScriptRoot 'github-token.ps1')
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
Assert-HumanAuthor -Pull $p
if (-not $p.head.sha.StartsWith($HeadPrefix)) { throw "head moved: $($p.head.sha)" }
$runs = @((Invoke-RestMethod -TimeoutSec 60 -Uri "https://api.github.com/repos/Kolwen-AI/Kolwen/commits/$($p.head.sha)/check-runs?per_page=100" -Headers $h).check_runs)
Assert-GreenRuns -Runs $runs
"check runs green on $($p.head.sha.Substring(0,7)): $($runs.Count)"
$payload = @{ merge_method = 'squash'; sha = $p.head.sha; commit_title = [string]$Title; commit_message = $msg } | ConvertTo-Json -Compress
$r = Invoke-RestMethod -TimeoutSec 60 -Method Put -Uri "https://api.github.com/repos/Kolwen-AI/Kolwen/pulls/$Pr/merge" -Headers $h -Body ([System.Text.Encoding]::UTF8.GetBytes($payload)) -ContentType 'application/json; charset=utf-8'
"merged=$($r.merged) sha=$($r.sha)"
} catch { Write-Output "FAIL kw-merge: $($_.Exception.Message)"; exit 1 }

<#
.SYNOPSIS
Prints the CodeRabbit check, reviews and comments on a pull request and commit.

.DESCRIPTION
Reads the CodeRabbit check run on a commit with GITHUB_TOKEN, then the pull request reviews and comments with GITHUB_READ_TOKEN_KOLWEN_AI, and prints the CodeRabbit lines with any rate-limit or coverage note. GET only. This script has no -Version switch because it has no version of its own.

.PARAMETER Pr
The pull request number.

.PARAMETER Sha
The commit SHA.

.EXAMPLE
.\tools\cr-pr.ps1 -Pr 213 -Sha 3f4e461

#>
[CmdletBinding()]
param([int]$Pr,[string]$Sha)
$ErrorActionPreference = 'Stop' # Stop: a failed request ends the run with a FAIL line, so no partial output reads as a result
try {
. (Join-Path $PSScriptRoot 'github-token.ps1')
$t=Get-GitHubToken -Name GITHUB_READ_TOKEN_KOLWEN_AI; $h=@{Authorization="Bearer $t";Accept='application/vnd.github+json'}
# check runs are readable only with GITHUB_TOKEN; GET only (main's rule, 2026-11-25)
$tc=Get-GitHubToken -Name GITHUB_TOKEN; $hc=@{Authorization="Bearer $tc";Accept='application/vnd.github+json'}
$cr=(Invoke-RestMethod -TimeoutSec 60 -Headers $hc "https://api.github.com/repos/Kolwen-AI/Kolwen/commits/$Sha/check-runs?check_name=CodeRabbit").check_runs | Select-Object -First 1
"#$Pr check: $($cr.conclusion) | $($cr.output.title) | $(([string]$cr.output.summary).Substring(0,[Math]::Min(300,([string]$cr.output.summary).Length)) -replace "`n",' ')"
$rv=Invoke-RestMethod -TimeoutSec 60 -Headers $h "https://api.github.com/repos/Kolwen-AI/Kolwen/pulls/$Pr/reviews"
$rv | Where-Object { $_.user.login -like 'coderabbit*' } | ForEach-Object { "review $($_.id) $($_.state) on $($_.commit_id.Substring(0,7)): " + (([string]$_.body).Substring(0,[Math]::Min(160,([string]$_.body).Length)) -replace "`n",' ') }
$cs=Invoke-RestMethod -TimeoutSec 60 -Headers $h "https://api.github.com/repos/Kolwen-AI/Kolwen/issues/$Pr/comments"
$cs | Where-Object { $_.user.login -like 'coderabbit*' } | ForEach-Object { $b=[string]$_.body; $m=[regex]::Matches($b,'(?i)(review limit reached|rate limit[^.\n]*|final_review_risk_coverage[^\n]{0,200}|Actionable comments posted: \d+|No actionable comments[^\n]*|skipped[^\n]{0,120})') ; "comment $($_.id): " + (($m | ForEach-Object { $_.Value }) -join ' | ') }
} catch { Write-Output "FAIL cr-pr: $($_.Exception.Message)"; exit 1 }

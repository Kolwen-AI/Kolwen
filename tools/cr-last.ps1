<#
.SYNOPSIS
Prints the latest CodeRabbit comments on a pull request, then the CodeRabbit check run on a commit.

.DESCRIPTION
Reads the issue comments of a pull request with GITHUB_READ_TOKEN_KOLWEN_AI and prints each CodeRabbit comment's text, markup stripped and cut to 4000 characters. Then it reads the CodeRabbit check run on the commit with GITHUB_TOKEN. GET only. This script has no -Version switch because it has no version of its own.

.PARAMETER Pr
The pull request number.

.PARAMETER Sha
The commit SHA.

.EXAMPLE
.\tools\cr-last.ps1 -Pr 213 -Sha 3f4e461

#>
[CmdletBinding()]
param([Parameter(Mandatory)][int]$Pr, [Parameter(Mandatory)][string]$Sha)
$ErrorActionPreference = 'Stop' # Stop: a failed request ends the run with a FAIL line, so no partial output reads as a result
try {
# The latest CodeRabbit comments on a PR (their text, markup stripped, first 4000 characters), then the CodeRabbit check run on a commit. Read only: GET.
. (Join-Path $PSScriptRoot 'github-token.ps1')
$t=Get-GitHubToken -Name GITHUB_READ_TOKEN_KOLWEN_AI; $h=@{Authorization="Bearer $t";Accept='application/vnd.github+json';'X-GitHub-Api-Version'='2022-11-28'}
$c=Invoke-RestMethod -TimeoutSec 60 -Uri "https://api.github.com/repos/Kolwen-AI/Kolwen/issues/$Pr/comments?per_page=100" -Headers $h
foreach($x in $c){ if($x.user.login -like 'coderabbit*'){ $b=($x.body -replace '<!--[\s\S]*?-->','' -replace '<[^>]+>',''); "=== $($x.id) $($x.updated_at)"; $b.Substring(0,[Math]::Min(4000,$b.Length)) } }
# check runs are readable only with GITHUB_TOKEN; GET only (main's rule, 2026-11-25)
$tc=Get-GitHubToken -Name GITHUB_TOKEN; $hc=@{Authorization="Bearer $tc";Accept='application/vnd.github+json';'X-GitHub-Api-Version'='2022-11-28'}
$ck=Invoke-RestMethod -TimeoutSec 60 -Uri "https://api.github.com/repos/Kolwen-AI/Kolwen/commits/$Sha/check-runs" -Headers $hc
foreach($r in $ck.check_runs){ if($r.name -eq 'CodeRabbit'){ "CHECK: $($r.output.title) | $($r.output.summary)" } }
} catch { Write-Output "FAIL cr-last: $($_.Exception.Message)"; exit 1 }

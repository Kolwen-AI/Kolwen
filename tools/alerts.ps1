<#
.SYNOPSIS
Counts the open code-scanning alerts on a pull request's merge ref.

.DESCRIPTION
Reads the open code-scanning alerts with GITHUB_READ_TOKEN_KOLWEN_AI and prints their count and the length of the raw response. Read only. This script has no -Version switch because it has no version of its own.

.PARAMETER Pr
The pull request number.

.EXAMPLE
.\tools\alerts.ps1 -Pr 213

#>
[CmdletBinding()]
param([int]$Pr)
$ErrorActionPreference = 'Stop' # Stop: a failed request ends the run with a FAIL line, so no partial output reads as a result
try {
. (Join-Path $PSScriptRoot 'github-token.ps1')
$t=Get-GitHubToken -Name GITHUB_READ_TOKEN_KOLWEN_AI; $h=@{Authorization="Bearer $t";Accept='application/vnd.github+json';'X-GitHub-Api-Version'='2022-11-28'}
$w=Invoke-WebRequest -TimeoutSec 60 -UseBasicParsing -Uri "https://api.github.com/repos/Kolwen-AI/Kolwen/code-scanning/alerts?ref=refs/pull/$Pr/merge&state=open&per_page=100" -Headers $h
$a=$w.Content | ConvertFrom-Json
"open alerts on PR ref: $(($a | Measure-Object).Count) (raw len $($w.Content.Length))"
} catch { Write-Output "FAIL alerts: $($_.Exception.Message)"; exit 1 }

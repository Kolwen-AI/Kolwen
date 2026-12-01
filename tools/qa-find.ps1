<#
.SYNOPSIS
Lists the comments on a pull request that carry the CodeRabbit QA state or mention verify.

.DESCRIPTION
Reads the issue comments of a pull request with GITHUB_READ_TOKEN_KOLWEN_AI and prints the id, author, update time, QA state marker and scenarios summary of each match. GET only. This script has no -Version switch because it has no version of its own.

.PARAMETER Pr
The pull request number.

.EXAMPLE
.\tools\qa-find.ps1 -Pr 213

#>
[CmdletBinding()]
param([int]$Pr)
$ErrorActionPreference = 'Stop' # Stop: a failed request ends the run with a FAIL line, so no partial output reads as a result
try {
. (Join-Path $PSScriptRoot 'github-token.ps1')
$t=Get-GitHubToken -Name GITHUB_READ_TOKEN_KOLWEN_AI; $h=@{Authorization="Bearer $t";Accept='application/vnd.github+json'}
$cs=Invoke-RestMethod -TimeoutSec 60 -Headers $h "https://api.github.com/repos/Kolwen-AI/Kolwen/issues/$Pr/comments?per_page=100"
$cs | Where-Object { ([string]$_.body) -match 'coderabbit-qa-agent' -or ([string]$_.body) -match '(?i)verify' } | ForEach-Object { $b=[string]$_.body; $st=[regex]::Match($b,'coderabbit-qa-agent-state[^>]*').Value; $sum=[regex]::Match($b,'\*\*[^*]*scenarios[^*]*\*\*').Value; "$($_.id) $($_.user.login) $($_.updated_at) | $st | $sum" }
} catch { Write-Output "FAIL qa-find: $($_.Exception.Message)"; exit 1 }

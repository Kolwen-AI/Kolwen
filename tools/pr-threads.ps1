<#
.SYNOPSIS
Prints the review comments of a pull request, one thread line each, with HTML comments stripped.

.DESCRIPTION
Reads the review comments of a pull request with GITHUB_READ_TOKEN_KOLWEN_AI and prints each comment id, path, line and reply target, then its text. GET only. This script has no -Version switch because it has no version of its own.

.PARAMETER Pr
The pull request number.

.EXAMPLE
.\tools\pr-threads.ps1 -Pr 213

#>
[CmdletBinding()]
param([int]$Pr)
$ErrorActionPreference = 'Stop' # Stop: a failed request ends the run with a FAIL line, so no partial output reads as a result
try {
. (Join-Path $PSScriptRoot 'github-token.ps1')
$t=Get-GitHubToken -Name GITHUB_READ_TOKEN_KOLWEN_AI; $h=@{Authorization="Bearer $t";Accept='application/vnd.github+json';'X-GitHub-Api-Version'='2022-11-28'}
$c=Invoke-RestMethod -TimeoutSec 60 -Uri "https://api.github.com/repos/Kolwen-AI/Kolwen/pulls/$Pr/comments?per_page=100" -Headers $h
foreach($x in $c){ "=== $($x.id) $($x.path):$($x.line) reply_to=$($x.in_reply_to_id)"; ($x.body -replace '<!--[\s\S]*?-->','') }
} catch { Write-Output "FAIL pr-threads: $($_.Exception.Message)"; exit 1 }

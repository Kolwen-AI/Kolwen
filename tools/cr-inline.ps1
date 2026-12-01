<#
.SYNOPSIS
Prints the inline comments of one pull-request review, markup stripped, each cut to 1600 characters.

.DESCRIPTION
Reads the inline comments of one review with GITHUB_READ_TOKEN_KOLWEN_AI and prints each comment id, path and line, then its text. GET only. This script has no -Version switch because it has no version of its own.

.PARAMETER Pr
The pull request number.

.PARAMETER Review
The review id.

.EXAMPLE
.\tools\cr-inline.ps1 -Pr 213 -Review 41000

#>
[CmdletBinding()]
param([Parameter(Mandatory)][int]$Pr, [Parameter(Mandatory)][long]$Review)
$ErrorActionPreference = 'Stop' # Stop: a failed request ends the run with a FAIL line, so no partial output reads as a result
try {
# The inline comments of one pull-request review, markup stripped, first 1600 characters each. Read only: GET.
. (Join-Path $PSScriptRoot 'github-token.ps1')
$t=Get-GitHubToken -Name GITHUB_READ_TOKEN_KOLWEN_AI; $h=@{Authorization="Bearer $t";Accept='application/vnd.github+json'}
$rc=Invoke-RestMethod -TimeoutSec 60 -Headers $h "https://api.github.com/repos/Kolwen-AI/Kolwen/pulls/$Pr/reviews/$Review/comments"
$rc | ForEach-Object { "--- $($_.id) $($_.path):$($_.line)"; ([string]$_.body -replace '<[^>]+>','').Substring(0,[Math]::Min(1600,([string]$_.body -replace '<[^>]+>','').Length)) }
} catch { Write-Output "FAIL cr-inline: $($_.Exception.Message)"; exit 1 }

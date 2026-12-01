<#
.SYNOPSIS
Asks GitHub to rerequest one check run, and prints the status or the error.

.DESCRIPTION
Posts the rerequest for one check run with GITHUB_TOKEN and prints the response status, or the error code and message when the request fails. Writes to GitHub: one POST. This script has no -Version switch because it has no version of its own.

.PARAMETER Check
The check run id.

.EXAMPLE
.\tools\rerequest.ps1 -Check 4654

#>
[CmdletBinding()]
param([long]$Check)
$ErrorActionPreference = 'Stop' # Stop: a failed request or a missing token ends the run with a FAIL line and exit 1, so a failed POST never reads as done
try {
. (Join-Path $PSScriptRoot 'github-token.ps1')
$t=Get-GitHubToken -Name GITHUB_TOKEN; $h=@{Authorization="Bearer $t";Accept='application/vnd.github+json';'X-GitHub-Api-Version'='2022-11-28'}
$r=Invoke-WebRequest -TimeoutSec 60 -UseBasicParsing -Method Post -Uri "https://api.github.com/repos/Kolwen-AI/Kolwen/check-runs/$Check/rerequest" -Headers $h
"status $($r.StatusCode)"
} catch { $code = $_.Exception.Response.StatusCode.value__; if ($code) { Write-Output "FAIL rerequest: HTTP $code $($_.ErrorDetails.Message)" } else { Write-Output "FAIL rerequest: $($_.Exception.Message)" }; exit 1 }

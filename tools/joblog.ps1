<#
.SYNOPSIS
Prints the log text of one Actions job.

.DESCRIPTION
Reads the log of one job with GITHUB_READ_TOKEN_KOLWEN_AI and prints it. GET only. This script has no -Version switch because it has no version of its own.

.PARAMETER Job
The job id.

.EXAMPLE
.\tools\joblog.ps1 -Job 1423

#>
[CmdletBinding()]
param([long]$Job)
$ErrorActionPreference = 'Stop' # Stop: a failed request ends the run with a FAIL line, so no partial output reads as a result
try {
. (Join-Path $PSScriptRoot 'github-token.ps1')
$t=Get-GitHubToken -Name GITHUB_READ_TOKEN_KOLWEN_AI; $h=@{Authorization="Bearer $t";Accept='application/vnd.github+json';'X-GitHub-Api-Version'='2022-11-28'}
$r=Invoke-WebRequest -TimeoutSec 60 -UseBasicParsing -Uri "https://api.github.com/repos/Kolwen-AI/Kolwen/actions/jobs/$Job/logs" -Headers $h
[string]$r.Content
} catch { Write-Output "FAIL joblog: $($_.Exception.Message)"; exit 1 }

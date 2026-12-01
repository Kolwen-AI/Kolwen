<#
.SYNOPSIS
Lists the workflow runs on a commit, one line each.

.DESCRIPTION
Reads the workflow runs of one commit with GITHUB_READ_TOKEN_KOLWEN_AI and prints the name, event, status, conclusion and id of each. GET only. This script has no -Version switch because it has no version of its own.

.PARAMETER Sha
The commit SHA.

.EXAMPLE
.\tools\runs.ps1 -Sha 3f4e461

#>
[CmdletBinding()]
param([string]$Sha)
$ErrorActionPreference = 'Stop' # Stop: a failed request ends the run with a FAIL line, so no partial output reads as a result
try {
. (Join-Path $PSScriptRoot 'github-token.ps1')
$t=Get-GitHubToken -Name GITHUB_READ_TOKEN_KOLWEN_AI; $h=@{Authorization="Bearer $t";Accept='application/vnd.github+json'}
$r=Invoke-RestMethod -TimeoutSec 60 -Headers $h "https://api.github.com/repos/Kolwen-AI/Kolwen/actions/runs?head_sha=$Sha&per_page=50"
$r.workflow_runs | ForEach-Object { "{0} | {1} | {2} | {3} | {4}" -f $_.name, $_.event, $_.status, $_.conclusion, $_.id }
} catch { Write-Output "FAIL runs: $($_.Exception.Message)"; exit 1 }

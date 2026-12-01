<#
.SYNOPSIS
Prints the check runs on a commit whose name contains a given text.

.DESCRIPTION
Reads the check runs of one commit with GITHUB_TOKEN, because check runs are readable only with that token, and prints the name, conclusion, title and summary of each match. GET only. This script has no -Version switch because it has no version of its own.

.PARAMETER Sha
The commit SHA.

.PARAMETER Name
Text the check name must contain, matched as a wildcard.

.EXAMPLE
.\tools\checkrun.ps1 -Sha 3f4e461 -Name rendered

#>
# check runs are readable only with GITHUB_TOKEN (no fine-grained token reads them); GET only (main's rule, 2026-11-25).
[CmdletBinding()]
param([string]$Sha, [string]$Name)
$ErrorActionPreference = 'Stop' # Stop: a failed request ends the run with a FAIL line, so no partial output reads as a result
try {
. (Join-Path $PSScriptRoot 'github-token.ps1')
$t=Get-GitHubToken -Name GITHUB_TOKEN; $h=@{Authorization="Bearer $t";Accept='application/vnd.github+json';'X-GitHub-Api-Version'='2022-11-28'}
$ck=Invoke-RestMethod -TimeoutSec 60 -Uri "https://api.github.com/repos/Kolwen-AI/Kolwen/commits/$Sha/check-runs?per_page=100" -Headers $h
foreach($r in $ck.check_runs){ if($r.name -like "*$Name*"){ "$($r.name) | $($r.conclusion) | $($r.output.title)"; [string]$r.output.summary } }
} catch { Write-Output "FAIL checkrun: $($_.Exception.Message)"; exit 1 }

<#
.SYNOPSIS
Prints each open code-scanning alert on a pull request merge ref, one line each.

.DESCRIPTION
Reads the open code-scanning alerts with GITHUB_READ_TOKEN_KOLWEN_AI and prints each alert number, rule, severity, location and message. Read only. This script has no -Version switch because it has no version of its own.

.PARAMETER Pr
The pull request number.

.EXAMPLE
.\tools\alerts-detail.ps1 -Pr 213

#>
[CmdletBinding()]
param([int]$Pr)
$ErrorActionPreference = 'Stop' # Stop: a failed request ends the run with a FAIL line, so no partial output reads as a result
try {
. (Join-Path $PSScriptRoot 'github-token.ps1')
$t=Get-GitHubToken -Name GITHUB_READ_TOKEN_KOLWEN_AI; $h=@{Authorization="Bearer $t";Accept='application/vnd.github+json';'X-GitHub-Api-Version'='2022-11-28'}
$w=Invoke-WebRequest -TimeoutSec 60 -UseBasicParsing -Uri "https://api.github.com/repos/Kolwen-AI/Kolwen/code-scanning/alerts?ref=refs/pull/$Pr/merge&state=open&per_page=100" -Headers $h
foreach($a in ($w.Content | ConvertFrom-Json)){ "#$($a.number) $($a.rule.id) $($a.rule.severity) $($a.most_recent_instance.location.path):$($a.most_recent_instance.location.start_line) | $($a.most_recent_instance.message.text)" }
} catch { Write-Output "FAIL alerts-detail: $($_.Exception.Message)"; exit 1 }

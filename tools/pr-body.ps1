<#
.SYNOPSIS
Replaces the body of a pull request from a file, then reads it back and compares it.

.DESCRIPTION
Patches the pull request body with GITHUB_TOKEN, then reads it back with GITHUB_READ_TOKEN_KOLWEN_AI and prints whether it matches. Writes to GitHub: one PATCH. This script has no -Version switch because it has no version of its own.

.PARAMETER Pr
The pull request number.

.PARAMETER BodyFile
The file whose text is the new body.

.EXAMPLE
.\tools\pr-body.ps1 -Pr 213 -BodyFile body.md

#>
[CmdletBinding()]
param([int]$Pr, [string]$BodyFile)
$ErrorActionPreference = 'Stop' # Stop: a failed request ends the run with a FAIL line, so no partial output reads as a result
try {
. (Join-Path $PSScriptRoot 'github-token.ps1')
$t=Get-GitHubToken -Name GITHUB_TOKEN; $h=@{Authorization="Bearer $t";Accept='application/vnd.github+json';'X-GitHub-Api-Version'='2022-11-28'}
$body=[System.IO.File]::ReadAllText($BodyFile)
$p=@{body=[string]$body} | ConvertTo-Json -Compress
$null=Invoke-RestMethod -TimeoutSec 60 -Method Patch -Uri "https://api.github.com/repos/Kolwen-AI/Kolwen/pulls/$Pr" -Headers $h -Body ([System.Text.Encoding]::UTF8.GetBytes($p)) -ContentType 'application/json; charset=utf-8'
$rt=Get-GitHubToken -Name GITHUB_READ_TOKEN_KOLWEN_AI; $hr=@{Authorization="Bearer $rt";Accept='application/vnd.github+json';'X-GitHub-Api-Version'='2022-11-28'}
$g=Invoke-RestMethod -TimeoutSec 60 -Uri "https://api.github.com/repos/Kolwen-AI/Kolwen/pulls/$Pr" -Headers $hr
"body-match $([string]$g.body -eq $body)"
} catch { Write-Output "FAIL pr-body: $($_.Exception.Message)"; exit 1 }

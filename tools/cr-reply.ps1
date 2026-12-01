<#
.SYNOPSIS
Posts a reply inside one pull-request review thread, from a file.

.DESCRIPTION
Posts the text of the file as a reply to a review comment with GITHUB_TOKEN, and prints the new reply id. Writes to GitHub: one POST. This script has no -Version switch because it has no version of its own.

.PARAMETER Pr
The pull request number.

.PARAMETER Id
The id of the review comment to reply to.

.PARAMETER BodyFile
The file whose text is the reply.

.EXAMPLE
.\tools\cr-reply.ps1 -Pr 213 -Id 1234567 -BodyFile reply.md

#>
[CmdletBinding()]
param([int]$Pr, [long]$Id, [string]$BodyFile)
. (Join-Path $PSScriptRoot 'github-token.ps1')
$t=Get-GitHubToken -Name GITHUB_TOKEN; $h=@{Authorization="Bearer $t";Accept='application/vnd.github+json';'X-GitHub-Api-Version'='2022-11-28'}
$p=@{body=[string][System.IO.File]::ReadAllText($BodyFile)} | ConvertTo-Json -Compress
$r=Invoke-RestMethod -TimeoutSec 60 -Method Post -Uri "https://api.github.com/repos/Kolwen-AI/Kolwen/pulls/$Pr/comments/$Id/replies" -Headers $h -Body ([System.Text.Encoding]::UTF8.GetBytes($p)) -ContentType 'application/json; charset=utf-8'
"posted $($r.id)"

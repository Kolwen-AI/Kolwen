<#
.SYNOPSIS
Posts one issue or pull-request comment from a file, and prints the length sent and the length read back.

.DESCRIPTION
Posts the text of the file as a comment with GITHUB_TOKEN, then prints the new comment id and both lengths, so a truncated post shows. Writes to GitHub: one POST. This script has no -Version switch because it has no version of its own.

.PARAMETER Issue
The issue or pull request number.

.PARAMETER BodyFile
The file whose text is the comment.

.EXAMPLE
.\tools\kw-comment.ps1 -Issue 99 -BodyFile note.md

#>
[CmdletBinding()]
param([Parameter(Mandatory)][int]$Issue, [Parameter(Mandatory)][string]$BodyFile)
# Kolwen head: post one issue/PR comment by REST and read its length back.
$ErrorActionPreference = 'Stop' # Stop: a failed POST ends the run before the length is read back
try {
. (Join-Path $PSScriptRoot 'github-token.ps1')
$t = Get-GitHubToken -Name GITHUB_TOKEN
$h = @{ Authorization = "Bearer $t"; Accept = 'application/vnd.github+json' }
$b = [string](Get-Content -Raw -Encoding UTF8 $BodyFile)
$p = @{ body = $b } | ConvertTo-Json -Compress
$r = Invoke-RestMethod -TimeoutSec 60 -Method Post -Uri "https://api.github.com/repos/Kolwen-AI/Kolwen/issues/$Issue/comments" -Headers $h -Body ([System.Text.Encoding]::UTF8.GetBytes($p)) -ContentType 'application/json; charset=utf-8'
"comment id=$($r.id) len sent=$($b.Length) got=$($r.body.Length)"
} catch { Write-Output "FAIL kw-comment: $($_.Exception.Message)"; exit 1 }

<#
.SYNOPSIS
Opens a pull request from a branch with a body file, then reads the body back and compares it.

.DESCRIPTION
Creates the pull request with GITHUB_TOKEN, then reads it back with GITHUB_READ_TOKEN_KOLWEN_AI, and prints its number, head SHA, both body lengths and whether they match. Writes to GitHub: one POST. This script has no -Version switch because it has no version of its own.

.PARAMETER Title
The pull request title.

.PARAMETER Head
The head branch.

.PARAMETER BodyFile
The file whose text is the body.

.EXAMPLE
.\tools\kw-pr.ps1 -Title "Fix the rendered check" -Head fix/rendered-check -BodyFile body.md

#>
[CmdletBinding()]
param([string]$Title, [string]$Head, [string]$BodyFile)
$ErrorActionPreference = 'Stop' # Stop: a failed create ends the run; no PR number is printed from an error
try {
. (Join-Path $PSScriptRoot 'github-token.ps1')
$tok = Get-GitHubToken -Name GITHUB_TOKEN
$h = @{ Authorization = "Bearer $tok"; Accept = 'application/vnd.github+json'; 'X-GitHub-Api-Version' = '2022-11-28' }
$rt = Get-GitHubToken -Name GITHUB_READ_TOKEN_KOLWEN_AI
$hr = @{ Authorization = "Bearer $rt"; Accept = 'application/vnd.github+json'; 'X-GitHub-Api-Version' = '2022-11-28' }
$body = [string](Get-Content -Raw -Encoding UTF8 $BodyFile)
$payload = @{ title = [string]$Title; head = [string]$Head; base = 'main'; body = $body } | ConvertTo-Json -Compress
$r = Invoke-RestMethod -TimeoutSec 60 -Method Post -Uri 'https://api.github.com/repos/Kolwen-AI/Kolwen/pulls' -Headers $h -Body ([System.Text.Encoding]::UTF8.GetBytes($payload)) -ContentType 'application/json; charset=utf-8'
$g = Invoke-RestMethod -TimeoutSec 60 -Uri "https://api.github.com/repos/Kolwen-AI/Kolwen/pulls/$($r.number)" -Headers $hr
$same = ($g.body -replace "`r","").TrimEnd("`n") -eq ($body -replace "`r","").TrimEnd("`n")
"PR #$($r.number) head=$($g.head.sha) bodyLen sent=$($body.Length) got=$($g.body.Length) match=$same"
} catch { Write-Output "FAIL kw-pr: $($_.Exception.Message)"; exit 1 }

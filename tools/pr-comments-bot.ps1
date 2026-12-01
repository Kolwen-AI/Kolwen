<#
.SYNOPSIS
Prints the first 1500 characters of each pull-request comment whose body matches a pattern, with its author.

.DESCRIPTION
Reads the issue comments of a pull request with GITHUB_READ_TOKEN_KOLWEN_AI and prints each matching comment author, update time and the start of its text, markup stripped. GET only. This script has no -Version switch because it has no version of its own.

.PARAMETER Pr
The pull request number.

.PARAMETER Pattern
A regular expression the comment body must match.

.EXAMPLE
.\tools\pr-comments-bot.ps1 -Pr 213 -Pattern 'coderabbit'

#>
[CmdletBinding()]
param([int]$Pr, [string]$Pattern)
. (Join-Path $PSScriptRoot 'github-token.ps1')
$t=Get-GitHubToken -Name GITHUB_READ_TOKEN_KOLWEN_AI; $h=@{Authorization="Bearer $t";Accept='application/vnd.github+json';'X-GitHub-Api-Version'='2022-11-28'}
$c=Invoke-RestMethod -TimeoutSec 60 -Uri "https://api.github.com/repos/Kolwen-AI/Kolwen/issues/$Pr/comments?per_page=100" -Headers $h
foreach($x in $c){ if($x.body -match $Pattern){ "=== $($x.user.login) $($x.updated_at)"; $b=($x.body -replace "<[^>]+>",""); $b.Substring(0,[Math]::Min(1500,$b.Length)) } }

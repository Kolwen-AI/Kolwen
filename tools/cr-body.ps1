<#
.SYNOPSIS
Writes the body of one pull-request review to a file, as UTF-8 without a byte-order mark.

.DESCRIPTION
Reads one review with GITHUB_READ_TOKEN_KOLWEN_AI and writes its body to OutFile. GET only. The script stops before it writes if the request fails. This script has no -Version switch because it has no version of its own.

.PARAMETER Pr
The pull request number.

.PARAMETER Review
The review id.

.PARAMETER OutFile
The file to write.

.EXAMPLE
.\tools\cr-body.ps1 -Pr 213 -Review 41000 -OutFile review.md

#>
[CmdletBinding()]
param([Parameter(Mandatory)][int]$Pr, [Parameter(Mandatory)][long]$Review, [Parameter(Mandatory)][string]$OutFile)
# The body of one pull-request review, written to OutFile as UTF-8 without a byte-order mark. Read only: GET.
$ErrorActionPreference = 'Stop' # Stop: a failed request stops here, before OutFile is written
try {
. (Join-Path $PSScriptRoot 'github-token.ps1')
$t=Get-GitHubToken -Name GITHUB_READ_TOKEN_KOLWEN_AI; $h=@{Authorization="Bearer $t";Accept='application/vnd.github+json'}
$r = Invoke-RestMethod -TimeoutSec 60 -Headers $h "https://api.github.com/repos/Kolwen-AI/Kolwen/pulls/$Pr/reviews/$Review"
[System.IO.File]::WriteAllText($OutFile, [string]$r.body, (New-Object System.Text.UTF8Encoding($false)))
"wrote $OutFile ($([string]$r.body.Length) characters)"
} catch { Write-Output "FAIL cr-body: $($_.Exception.Message)"; exit 1 }

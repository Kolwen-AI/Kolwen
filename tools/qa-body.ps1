<#
.SYNOPSIS
Writes one issue or pull-request comment's body to a file, as UTF-8 without a byte-order mark.

.DESCRIPTION
Reads one comment with GITHUB_READ_TOKEN_KOLWEN_AI and writes its body to OutFile. GET only. The script stops before it writes if the request fails. This script has no -Version switch because it has no version of its own.

.PARAMETER Id
The comment id.

.PARAMETER OutFile
The file to write.

.EXAMPLE
.\tools\qa-body.ps1 -Id 1234567 -OutFile comment.md

#>
[CmdletBinding()]
param([Parameter(Mandatory)][long]$Id, [Parameter(Mandatory)][string]$OutFile)
# One issue or pull-request comment's body, written to OutFile as UTF-8 without a byte-order mark. Read only: GET.
$ErrorActionPreference = 'Stop' # Stop: a failed request stops here, before OutFile is written
try {
. (Join-Path $PSScriptRoot 'github-token.ps1')
$t=Get-GitHubToken -Name GITHUB_READ_TOKEN_KOLWEN_AI; $h=@{Authorization="Bearer $t";Accept='application/vnd.github+json'}
$q=Invoke-RestMethod -TimeoutSec 60 -Headers $h "https://api.github.com/repos/Kolwen-AI/Kolwen/issues/comments/$Id"
[System.IO.File]::WriteAllText($OutFile, [string]$q.body, (New-Object System.Text.UTF8Encoding($false)))
"wrote $OutFile ($([string]$q.body.Length) characters)"
} catch { Write-Output "FAIL qa-body: $($_.Exception.Message)"; exit 1 }

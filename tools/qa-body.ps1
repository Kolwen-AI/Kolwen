param([Parameter(Mandatory)][long]$Id, [Parameter(Mandatory)][string]$OutFile)
# One issue or pull-request comment's body, written to OutFile as UTF-8 without a byte-order mark. Read only: GET.
$ErrorActionPreference = 'Stop' # a failed request stops here, before OutFile is written
. (Join-Path $PSScriptRoot 'github-token.ps1')
$t=Get-GitHubToken -Name GITHUB_READ_TOKEN_KOLWEN_AI; $h=@{Authorization="Bearer $t";Accept='application/vnd.github+json'}
$q=Invoke-RestMethod -TimeoutSec 60 -Headers $h "https://api.github.com/repos/Kolwen-AI/Kolwen/issues/comments/$Id"
[System.IO.File]::WriteAllText($OutFile, [string]$q.body, (New-Object System.Text.UTF8Encoding($false)))
"wrote $OutFile ($([string]$q.body.Length) characters)"

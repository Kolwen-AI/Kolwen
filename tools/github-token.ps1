<#
.SYNOPSIS
Reads a GitHub token by name, from the process environment first and then the Windows User environment.

.DESCRIPTION
A library: dot-source it to define Get-GitHubToken. It accepts only the three token names in use and throws, naming the variable, when neither scope holds it. It makes no request. This script has no -Version switch because it has no version of its own.

.EXAMPLE
. .\tools\github-token.ps1; Get-GitHubToken -Name GITHUB_READ_TOKEN_KOLWEN_AI

#>
[CmdletBinding()]
param()
$ErrorActionPreference = 'Stop' # Stop: a library's throw is its contract; a dot-source sets this mode for the caller too, so it is stated here
# Reads a GitHub token by name: the process environment first, then the Windows User environment. Throws, naming the variable, when neither has it.
# Only these names are accepted: GITHUB_READ_TOKEN_KOLWEN_AI for reads on Kolwen-AI/* (the org refuses the older read token by its lifetime rule),
# GITHUB_READ_TOKEN for reads on the other repositories, and GITHUB_TOKEN only where a tool writes, or reads check runs (GET only: no fine-grained token reads them).
function Get-GitHubToken {
  param([Parameter(Mandatory)][ValidateSet('GITHUB_READ_TOKEN_KOLWEN_AI', 'GITHUB_READ_TOKEN', 'GITHUB_TOKEN')][string]$Name)
  $t = [Environment]::GetEnvironmentVariable($Name, 'Process')
  if (-not $t) { $t = [Environment]::GetEnvironmentVariable($Name, 'User') }
  if (-not $t) { throw "$Name is not set (process or Windows User environment)" }
  return $t
}

<#
.SYNOPSIS
Defines Assert-GreenRuns and Assert-HumanAuthor, the checks the merge refusal applies to a commit's check runs and to a pull request's author.

.DESCRIPTION
A library: dot-source it to define Assert-GreenRuns and Assert-HumanAuthor. Assert-GreenRuns throws, naming each failing check, unless every run is completed, the all-green check concluded success, and no run concluded failure, cancelled, timed_out, action_required or startup_failure. Assert-HumanAuthor throws for a pull request by dependabot[bot] (every Dependabot bump waits for the maintainer's own merge), and for a pull request whose author login cannot be read (it fails closed). No parameter bypasses either check. This script has no -Version switch because it has no version of its own.

.EXAMPLE
. .\tools\kw-check-runs.ps1; Assert-GreenRuns -Runs $runs

#>
[CmdletBinding()]
param()
$ErrorActionPreference = 'Stop' # Stop: a library's throw is its contract; a dot-source sets this mode for the caller too, so it is stated here
# The merge refusal's check, factored out so a test can feed it a recorded check-run list (REST shape: name, status, conclusion). Assert-GreenRuns throws,
# naming each failing check, unless every run is completed, the check named all-green concluded success, and no run concluded a failure, cancelled, timed_out,
# action_required or startup_failure. success, skipped and neutral are not failures. No parameter bypasses it.
function Assert-GreenRuns {
  param([Parameter(Mandatory)][AllowEmptyCollection()][object[]]$Runs)
  $bad = @('failure', 'cancelled', 'timed_out', 'action_required', 'startup_failure')
  $reasons = @($Runs | Where-Object { $bad -contains $_.conclusion } | ForEach-Object { "$($_.name) $($_.conclusion)" })
  $reasons += @($Runs | Where-Object { $_.status -ne 'completed' } | ForEach-Object { "$($_.name) not completed" })
  $gate = @($Runs | Where-Object { $_.name -eq 'all-green' })
  if ($gate.Count -eq 0) { $reasons += 'all-green missing' }
  elseif ($gate[0].conclusion -ne 'success' -and $reasons -notcontains "all-green $($gate[0].conclusion)") { $reasons += "all-green $($gate[0].conclusion)" }
  if ($reasons.Count -gt 0) { throw ('merge refused, check runs on this commit: ' + ($reasons -join '; ')) }
}
# The author check: a pull request by Dependabot waits for the maintainer's own merge, so every bump is read and merged by a person. The login is read from the pull
# request object the merge script already fetched (user.login). It fails closed: a pull request whose author cannot be read is refused, never passed. No parameter bypasses it.
function Assert-HumanAuthor {
  param([Parameter(Mandatory)][object]$Pull)
  $user = if ($null -ne $Pull) { $Pull.user } else { $null }
  $login = if ($null -ne $user) { [string]$user.login } else { '' }
  if ([string]::IsNullOrWhiteSpace($login)) { throw "merge refused, pull request #$($Pull.number) has no author login, so its author cannot be checked" }
  if ($login -eq 'dependabot[bot]') { throw "merge refused, pull request #$($Pull.number) is by dependabot[bot]: every Dependabot bump waits for the maintainer's own merge" }
}

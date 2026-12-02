<#
.SYNOPSIS
Witness for the merge refusal: Assert-GreenRuns over hand-built check-run lists, and Assert-HumanAuthor over hand-built pull requests, with no network and no merge.

.DESCRIPTION
Feeds Assert-GreenRuns hand-built check-run lists and the recorded red head, and checks that each refusal names its failing check. Feeds Assert-HumanAuthor a Dependabot pull request and a person's, and checks that kw-merge.ps1 makes the author check before its merge write. Run it under Windows PowerShell 5.1. This script has no -Version switch because it has no version of its own.

.EXAMPLE
powershell -NoProfile -File tools\kw-merge.test.ps1

#>
[CmdletBinding()]
param()
# Tests for the merge refusal (kw-check-runs.ps1: Assert-GreenRuns, Assert-HumanAuthor) over hand-built check-run lists in the REST shape and hand-built pull requests. No network, no merge.
# Run: powershell -NoProfile -File kw-merge.test.ps1
$ErrorActionPreference = 'Stop' # Stop: a test that errors ends the run, so it cannot pass on an error
. (Join-Path $PSScriptRoot 'kw-check-runs.ps1')
$script:fails = 0
function Run-Check([string]$name, [string]$conclusion = 'success', [string]$status = 'completed') {
  [pscustomobject]@{ name = $name; status = $status; conclusion = $conclusion; id = $name.Length }
}
function Expect-Refused([string]$label, $runs, [string]$mustName) {
  try { Assert-GreenRuns -Runs $runs; Write-Output "FAIL ${label}: passed through"; $script:fails++ }
  catch {
    if ($_.Exception.Message -like "*$mustName*") { Write-Output "PASS ${label}: refused, naming '$mustName'" }
    else { Write-Output "FAIL ${label}: refused without naming '$mustName': $($_.Exception.Message)"; $script:fails++ }
  }
}
Expect-Refused 'a failing run on the head SHA' @((Run-Check 'all-green'), (Run-Check 'surface (published claims)' 'failure')) 'surface (published claims) failure'
Expect-Refused 'all-green itself failing' @((Run-Check 'all-green' 'failure')) 'all-green failure'
Expect-Refused 'no all-green check at all' @((Run-Check 'surface (published claims)')) 'all-green missing'
try {
  Assert-GreenRuns -Runs @((Run-Check 'all-green'), (Run-Check 'secret scan'), (Run-Check 'optional check' 'skipped'))
  Write-Output 'PASS a green list passes through'
} catch { Write-Output "FAIL a green list was refused: $($_.Exception.Message)"; $script:fails++ }
$fx = Get-Content -Raw -Encoding UTF8 (Join-Path $PSScriptRoot 'fixture-fbc1164-checkruns.json') | ConvertFrom-Json
$real = @(if ($fx.check_runs) { $fx.check_runs } else { $fx })
Expect-Refused 'recorded red head fbc1164: all-green' $real 'all-green failure'
Expect-Refused 'recorded red head fbc1164: rendered' $real 'rendered'
# The author refusal (Assert-HumanAuthor): a pull request by dependabot[bot] is refused and names the reason, a human's passes, and kw-merge.ps1 makes the check
# before its one merge write. Read from the pull request object the script already fetches (user.login); the login is matched with Contains, because -like reads [bot] as a class.
function Test-PullBy([string]$login) { [pscustomobject]@{ number = 247; user = [pscustomobject]@{ login = $login } } }
try {
  Assert-HumanAuthor -Pull (Test-PullBy 'dependabot[bot]')
  Write-Output 'FAIL a Dependabot pull request: passed through'; $script:fails++
} catch {
  if ($_.Exception.Message.Contains('dependabot[bot]')) { Write-Output "PASS a Dependabot pull request: refused, naming 'dependabot[bot]'" }
  else { Write-Output "FAIL a Dependabot pull request: refused without naming it: $($_.Exception.Message)"; $script:fails++ }
}
try {
  Assert-HumanAuthor -Pull (Test-PullBy 'some-maintainer')
  Write-Output 'PASS a pull request by a person passes through'
} catch { Write-Output "FAIL a pull request by a person was refused: $($_.Exception.Message)"; $script:fails++ }
# The author check fails closed: a pull request whose author cannot be read is refused, naming the missing login, and the Dependabot refusal holds in any letter case.
function Expect-AuthorRefused([string]$label, $pull, [string]$mustName) {
  try { Assert-HumanAuthor -Pull $pull; Write-Output "FAIL ${label}: passed through"; $script:fails++ }
  catch {
    if ($_.Exception.Message.Contains($mustName)) { Write-Output "PASS ${label}: refused, naming '$mustName'" }
    else { Write-Output "FAIL ${label}: refused without naming '$mustName': $($_.Exception.Message)"; $script:fails++ }
  }
}
Expect-AuthorRefused 'a pull request with no user object is refused' ([pscustomobject]@{ number = 247 }) 'has no author login'
Expect-AuthorRefused 'a pull request whose user is null is refused' ([pscustomobject]@{ number = 247; user = $null }) 'has no author login'
Expect-AuthorRefused 'a pull request with an empty login is refused' (Test-PullBy '') 'has no author login'
Expect-AuthorRefused 'Dependabot[bot] in capitals is refused' (Test-PullBy 'Dependabot[bot]') 'dependabot[bot]'
$errs = $null; $tokens = $null
$ast = [System.Management.Automation.Language.Parser]::ParseFile((Join-Path $PSScriptRoot 'kw-merge.ps1'), [ref]$tokens, [ref]$errs)
$commands = @($ast.FindAll({ param($n) $n -is [System.Management.Automation.Language.CommandAst] }, $true))
$check = @($commands | Where-Object { $_.GetCommandName() -eq 'Assert-HumanAuthor' })
$merge = @($commands | Where-Object { $_.GetCommandName() -eq 'Invoke-RestMethod' -and $_.Extent.Text.Contains('-Method Put') })
if ($check.Count -eq 1 -and $merge.Count -eq 1 -and $check[0].Extent.StartOffset -lt $merge[0].Extent.StartOffset) { Write-Output 'PASS kw-merge.ps1 checks the author before its merge write' }
else { Write-Output "FAIL kw-merge.ps1 does not check the author before its merge write (checks $($check.Count), merge writes $($merge.Count))"; $script:fails++ }
if ($script:fails -gt 0) { Write-Output "FAILED $($script:fails)"; exit 1 }
Write-Output 'ALL PASS'
exit 0

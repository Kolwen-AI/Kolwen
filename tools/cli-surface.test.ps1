<#
.SYNOPSIS
Witness for the help and parameter surface of every tools/*.ps1: comment-based help, a declared [CmdletBinding()], and an undeclared parameter refused before any work.

.DESCRIPTION
Enumerates tools/*.ps1 from disk, so the witness checks every tool that exists and never a list kept by hand. Each file is checked three ways. Its comment-based help must exist, with a synopsis and an example, and Get-Help must show that same synopsis. Its parse tree must declare [CmdletBinding()] on the param block. And a call with an undeclared parameter must exit non-zero with PowerShell's binding error. The third check runs only where the second passes: a script without [CmdletBinding()] accepts the undeclared parameter and runs its body, and that body may reach the network. These tools have no -Version switch because they have no version of their own.

.EXAMPLE
powershell -NoProfile -NonInteractive -File tools/cli-surface.test.ps1

#>
# Shape, written once for all tools. The help block carries, in this order: .SYNOPSIS (one line), .DESCRIPTION (what the tool does, and the sentence on the missing -Version switch),
# one .PARAMETER per declared parameter, and one .EXAMPLE. The param block carries [CmdletBinding()]. A library dot-sourced by another tool follows the same shape.
[CmdletBinding()]
param()
# Error mode, stated: Continue. Each native call is judged by its exit code, and the child is started through System.Diagnostics.Process, so its stderr comes back whole.
$ErrorActionPreference = 'Continue'
# PowerShell 5.1 would cut a child's multi-line error to its first line when the call is redirected in a script.
function Invoke-Refused([string]$File) {
  $psi = New-Object System.Diagnostics.ProcessStartInfo
  $psi.FileName = 'powershell.exe'
  $psi.Arguments = '-NoProfile -NonInteractive -File "' + $File + '" -WitnessUndeclared 1'
  $psi.UseShellExecute = $false
  $psi.RedirectStandardError = $true
  $psi.RedirectStandardOutput = $true
  $psi.CreateNoWindow = $true
  $p = [System.Diagnostics.Process]::Start($psi)
  $err = $p.StandardError.ReadToEnd()
  $null = $p.StandardOutput.ReadToEnd()
  $p.WaitForExit()
  return [pscustomobject]@{ Code = $p.ExitCode; Err = $err }
}
# The enumeration fails loud: a listing that errors must not read as a short list that passes.
try { $names = @(Get-ChildItem -LiteralPath $PSScriptRoot -Filter '*.ps1' -File -ErrorAction Stop | ForEach-Object { $_.FullName }) }
catch { Write-Output "FAIL witness: cannot list $PSScriptRoot ($($_.Exception.Message))"; exit 1 }
[Array]::Sort($names, [StringComparer]::Ordinal)
# A floor: at least one tool besides this witness. A folder holding only the witness is not a pass.
$self = Split-Path -Leaf $PSCommandPath
if (@($names | Where-Object { (Split-Path -Leaf $_) -ne $self }).Count -eq 0) { Write-Output "FAIL witness: no tool other than $self found in $PSScriptRoot"; exit 1 }
# A child run of this witness (a mutant copy, below) runs only the per-file checks: the legs below start processes of their own.
$isChild = [bool]$env:CLI_SURFACE_CHILD
$fails = 0
foreach ($path in $names) {
  $leaf = Split-Path -Leaf $path
  $why = @()
  $tokens = $null
  $errs = $null
  $ast = [System.Management.Automation.Language.Parser]::ParseFile($path, [ref]$tokens, [ref]$errs)
  if ($errs.Count -gt 0) { $why += 'does not parse' }
  $help = $ast.GetHelpContent()
  if ($null -eq $help -or [string]::IsNullOrWhiteSpace($help.Synopsis)) { $why += 'no comment-based help synopsis' }
  elseif ($help.Examples.Count -lt 1) { $why += 'no example in the comment-based help' }
  else {
    $shown = (Get-Help -Name $path).Synopsis
    if ([string]$shown.Trim() -ne $help.Synopsis.Trim()) { $why += 'Get-Help does not show the comment-based synopsis' }
  }
  $bound = @($ast.ParamBlock.Attributes | Where-Object { $_.TypeName.Name -eq 'CmdletBinding' })
  if ($bound.Count -eq 0) { $why += 'no [CmdletBinding()] on the param block' }
  else {
    $r = Invoke-Refused $path
    $flat = ($r.Err -replace '\s+', ' ')
    if ($r.Code -eq 0) { $why += 'an undeclared parameter was accepted (exit 0)' }
    elseif ($flat -notmatch "cannot be found that matches parameter name 'WitnessUndeclared'") { $why += 'refused, but not by the binding error' }
  }
  # Error mode (powershell/runtime.md section 1): the file sets $ErrorActionPreference to Stop or Continue, once, and a comment on that line or the line above names the mode and why.
  $src = [System.IO.File]::ReadAllLines($path, [System.Text.Encoding]::UTF8)
  $modeLines = @($src | Where-Object { $_ -match '^\s*\$ErrorActionPreference\s*=' })
  if ($modeLines.Count -gt 1) { $why += 'more than one $ErrorActionPreference line (the rule is one error mode per file)' }
  $modeAt = -1; $mode = ''
  for ($i = 0; $i -lt $src.Count; $i++) { if ($src[$i] -match '^\s*\$ErrorActionPreference\s*=\s*''(Stop|Continue)''') { $modeAt = $i; $mode = $Matches[1]; break } }
  if ($modeAt -lt 0) { $why += 'no explicit $ErrorActionPreference (Stop or Continue)' }
  else {
    $note = ''
    if ($src[$modeAt] -match '#(.*)$') { $note = $Matches[1] }
    elseif ($modeAt -gt 0 -and $src[$modeAt - 1].TrimStart().StartsWith('#')) { $note = $src[$modeAt - 1].TrimStart().Substring(1) }
    if ($note -cnotmatch $mode -or $note.Trim().Length -lt 20) { $why += "the error mode $mode has no comment on its line or the line above that names it and why" }
  }
  # A Stop tool that calls a network cmdlet wraps its body in a try and prints a clean FAIL line (powershell/runtime.md section 1). Read from code, not from comments or function stubs.
  if ($mode -eq 'Stop') {
    $text = $src -join "`n"
    $callsNetwork = @($src | Where-Object { $_ -notmatch '^\s*#' -and $_ -notmatch '^\s*function\s' -and $_ -match '\bInvoke-(RestMethod|WebRequest)\b' }).Count -gt 0
    if ($callsNetwork) {
      if ($text -notmatch '(?m)^\s*try\s*\{') { $why += 'a Stop tool that calls Invoke-RestMethod or Invoke-WebRequest has no try block (each unit is wrapped, and prints a clean FAIL line)' }
      if (-not $text.Contains('FAIL ' + [IO.Path]::GetFileNameWithoutExtension($leaf) + ':')) { $why += "a Stop tool that calls a network cmdlet prints no 'FAIL <name>:' line" }
    }
  }
  if ($why.Count -gt 0) { $fails++; foreach ($w in $why) { Write-Output "FAIL ${leaf}: $w" } }
  else { Write-Output "PASS ${leaf}: help, [CmdletBinding()], undeclared parameter refused before any work" }
}
# The failure leg of rerequest.ps1 (LWK4-072). It copies the script and github-token.ps1 into a scratch folder, puts a stub after the param( line that shadows
# Invoke-WebRequest with a function that throws, and runs the copy in a child with a fixture token. No request leaves the machine. A source with no param( line has
# no place for the stub: the leg then starts no child (kw290i, N2: fail closed).
function Invoke-RerequestLeg([string]$SourcePath, [string]$TokenLibrary) {
  $legDir = Join-Path ([IO.Path]::GetTempPath()) ('cli-surface-' + [guid]::NewGuid().ToString('N'))
  New-Item -ItemType Directory -Path $legDir | Out-Null
  try {
    Copy-Item -LiteralPath $TokenLibrary -Destination $legDir
    $legSrc = [System.IO.File]::ReadAllLines($SourcePath, [System.Text.Encoding]::UTF8)
    $legAt = -1; for ($i = 0; $i -lt $legSrc.Count; $i++) { if ($legSrc[$i] -match '^param\(') { $legAt = $i; break } }
    if ($legAt -lt 0) { return [pscustomobject]@{ Problem = 'no param( line to place the stub after, so no child is started and no request is run'; Code = $null; Out = '' } }
    $legOut = New-Object System.Collections.Generic.List[string]
    for ($i = 0; $i -lt $legSrc.Count; $i++) { $legOut.Add($legSrc[$i]); if ($i -eq $legAt) { $legOut.Add('function Invoke-WebRequest { throw ''witness: simulated failed request'' }') } }
    [System.IO.File]::WriteAllLines((Join-Path $legDir 'rerequest.ps1'), $legOut.ToArray(), (New-Object System.Text.UTF8Encoding $false))
    $legPsi = New-Object System.Diagnostics.ProcessStartInfo
    $legPsi.FileName = 'powershell.exe'
    $legPsi.Arguments = '-NoProfile -NonInteractive -File "' + (Join-Path $legDir 'rerequest.ps1') + '" -Check 1'
    $legPsi.UseShellExecute = $false; $legPsi.RedirectStandardOutput = $true; $legPsi.RedirectStandardError = $true; $legPsi.CreateNoWindow = $true
    $legPsi.EnvironmentVariables['GITHUB_TOKEN'] = 'witness-token'
    $legProc = [System.Diagnostics.Process]::Start($legPsi)
    $legStdout = $legProc.StandardOutput.ReadToEnd(); $null = $legProc.StandardError.ReadToEnd(); $legProc.WaitForExit()
    return [pscustomobject]@{ Problem = $null; Code = $legProc.ExitCode; Out = $legStdout }
  }
  finally { Remove-Item -LiteralPath $legDir -Recurse -Force }
}
if (-not $isChild) {
  $rr = Invoke-RerequestLeg (Join-Path $PSScriptRoot 'rerequest.ps1') (Join-Path $PSScriptRoot 'github-token.ps1')
  if ($rr.Problem) { Write-Output "FAIL rerequest.ps1: $($rr.Problem)"; $fails++ }
  elseif ($rr.Code -ne 1) { Write-Output "FAIL rerequest.ps1: a failed request exited $($rr.Code), want 1"; $fails++ }
  elseif ($rr.Out -notmatch 'FAIL rerequest: witness: simulated failed request') { Write-Output "FAIL rerequest.ps1: a failed request printed no FAIL line naming the failure"; $fails++ }
  else { Write-Output "PASS rerequest.ps1: a failed request prints a FAIL line and exits 1" }

  # N2 (kw290i): a source with no param( line fails closed: the leg reports a problem and starts no child.
  $anchorDir = Join-Path ([IO.Path]::GetTempPath()) ('cli-surface-anchor-' + [guid]::NewGuid().ToString('N'))
  New-Item -ItemType Directory -Path $anchorDir | Out-Null
  try {
    $anchorSrc = @([System.IO.File]::ReadAllLines((Join-Path $PSScriptRoot 'rerequest.ps1'), [System.Text.Encoding]::UTF8) | ForEach-Object { $_ -replace '^param\(', 'param (' })
    $anchorFile = Join-Path $anchorDir 'rerequest.ps1'
    [System.IO.File]::WriteAllLines($anchorFile, [string[]]$anchorSrc, (New-Object System.Text.UTF8Encoding $false))
    $an = Invoke-RerequestLeg $anchorFile (Join-Path $PSScriptRoot 'github-token.ps1')
    if ($an.Problem -and $null -eq $an.Code) { Write-Output "PASS rerequest.ps1 leg: a source with no param( line fails closed before any child starts" }
    else { Write-Output "FAIL rerequest.ps1 leg: a source with no param( line did not fail closed (a child may have started)"; $fails++ }
  }
  finally { Remove-Item -LiteralPath $anchorDir -Recurse -Force }

  # N1 (kw290i): a copy of the tools with a second, contrary $ErrorActionPreference line in joblog.ps1 must fail the mode check. The copy runs this witness
  # in a child, which skips these legs (CLI_SURFACE_CHILD), so the copy cannot recurse into itself.
  $mutDir = Join-Path ([IO.Path]::GetTempPath()) ('cli-surface-mutant-' + [guid]::NewGuid().ToString('N'))
  New-Item -ItemType Directory -Path $mutDir | Out-Null
  try {
    Copy-Item -Path (Join-Path $PSScriptRoot '*.ps1') -Destination $mutDir
    $mutFile = Join-Path $mutDir 'joblog.ps1'
    $mutLines = @([System.IO.File]::ReadAllLines($mutFile, [System.Text.Encoding]::UTF8)) + @('$ErrorActionPreference = ''Continue'' # a contrary second mode line, late in the file')
    [System.IO.File]::WriteAllLines($mutFile, [string[]]$mutLines, (New-Object System.Text.UTF8Encoding $false))
    $mPsi = New-Object System.Diagnostics.ProcessStartInfo
    $mPsi.FileName = 'powershell.exe'
    $mPsi.Arguments = '-NoProfile -NonInteractive -File "' + (Join-Path $mutDir 'cli-surface.test.ps1') + '"'
    $mPsi.UseShellExecute = $false; $mPsi.RedirectStandardOutput = $true; $mPsi.RedirectStandardError = $true; $mPsi.CreateNoWindow = $true
    $mPsi.EnvironmentVariables['CLI_SURFACE_CHILD'] = '1'
    $mProc = [System.Diagnostics.Process]::Start($mPsi)
    $mOut = $mProc.StandardOutput.ReadToEnd(); $null = $mProc.StandardError.ReadToEnd(); $mProc.WaitForExit()
    if ($mProc.ExitCode -eq 1 -and $mOut -match 'FAIL joblog\.ps1: more than one \$ErrorActionPreference') { Write-Output "PASS joblog.ps1 mutant: a second, contrary error-mode line fails the mode check" }
    else { Write-Output "FAIL joblog.ps1 mutant: a second, contrary error-mode line passed the mode check (exit $($mProc.ExitCode))"; $fails++ }
  }
  finally { Remove-Item -LiteralPath $mutDir -Recurse -Force }
}
Write-Output "checked $($names.Count) tool file(s), $fails with a finding"
if ($fails -gt 0) { exit 1 }
Write-Output 'ALL PASS'
exit 0

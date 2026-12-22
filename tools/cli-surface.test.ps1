<#
.SYNOPSIS
Witness for the help and parameter surface of every tools/*.ps1: comment-based help, a declared [CmdletBinding()], and an undeclared parameter refused before any work.

.DESCRIPTION
Enumerates tools/*.ps1 from disk, so the witness checks every tool that exists and never a list kept by hand. Each file is checked three ways, and in a Stop tool each network call must sit inside the body of a try statement that has a catch clause, read from the parse tree: a request in any function, a one-line function included, must sit inside a try that is inside that function; a request in a script block written in place ({ ... }, such as a ForEach-Object block or & { ... }) must sit inside a try, with a catch, that is inside that block, even when an outer try would catch it; a function named Invoke-RestMethod or Invoke-WebRequest is a test stub, not a call; their aliases (irm, iwr, and on Windows PowerShell 5.1 curl and wget) and module-qualified names are the same calls; a file that does not parse fails. Every network call outside a test stub, in any mode, carries -TimeoutSec on its own command, bound the way Windows PowerShell 5.1 binds a parameter name; a splatted call has no such element and is reported, a stated false red. Its comment-based help must exist, with a synopsis and an example, and Get-Help must show that same synopsis. Its parse tree must declare [CmdletBinding()] on the param block. And a call with an undeclared parameter must exit non-zero with PowerShell's binding error. The third check runs only where the second passes: a script without [CmdletBinding()] accepts the undeclared parameter and runs its body, and that body may reach the network. These tools have no -Version switch because they have no version of their own.

.PARAMETER MutantChild
A child run of this witness, started by the legs below with a mutant copy of the tools. It runs only the per-file checks and names the legs it skipped. Declared as an argument, so no environment variable can skip a leg.

.EXAMPLE
powershell -NoProfile -NonInteractive -File tools/cli-surface.test.ps1

#>
# Shape, written once for all tools. The help block carries, in this order: .SYNOPSIS (one line), .DESCRIPTION (what the tool does, and the sentence on the missing -Version switch),
# one .PARAMETER per declared parameter, and one .EXAMPLE. The param block carries [CmdletBinding()]. A library dot-sourced by another tool follows the same shape.
[CmdletBinding()]
param([switch]$MutantChild)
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
# The network-command finder (kw291j, kw291l): every command in the tree whose name is Invoke-RestMethod or Invoke-WebRequest, or one of their aliases as the live
# session defines them (Get-Alias, never a typed list), after a module qualifier is stripped. Each is reported with its line, whether it sits in the body of a try
# statement, and whether it sits inside a function with one of the two full names (a test stub, not a call). Comments and strings are not commands in the tree. The guard walk stops at the first function definition or script block written in place, since both run later than a try around them, and counts only a try that has a catch clause (kw291m, kw291n).
function Get-NetworkCommands($ast) {
  $names = @('Invoke-RestMethod', 'Invoke-WebRequest') + @(Get-Alias -Definition 'Invoke-RestMethod', 'Invoke-WebRequest' | ForEach-Object { $_.Name })
  $commands = $ast.FindAll({ param($n) $n -is [System.Management.Automation.Language.CommandAst] }, $true)
  foreach ($c in $commands) {
    $name = $c.GetCommandName()
    if ([string]::IsNullOrEmpty($name)) { continue }
    $short = ($name -split '\\')[-1]
    if ($names -notcontains $short) { continue }
    # Stub (kw291n): any ancestor function with one of the two full names. Its own walk, so no guard can end it early.
    $stub = $false
    for ($p = $c.Parent; $null -ne $p; $p = $p.Parent) { if ($p -is [System.Management.Automation.Language.FunctionDefinitionAst] -and $p.Name -match '^Invoke-(RestMethod|WebRequest)$') { $stub = $true; break } }
    # Guard (kw291n): the nearest try whose body holds the command AND which has a catch clause. A catchless try is passed and the walk goes on outward.
    # The walk stops, unguarded, at a function definition or a script block written in place: both run later than the try that holds them.
    $guarded = $false; $child = $c; $node = $c.Parent
    while ($null -ne $node) {
      if ($node -is [System.Management.Automation.Language.FunctionDefinitionAst] -or $node -is [System.Management.Automation.Language.ScriptBlockExpressionAst]) { break }
      if ($node -is [System.Management.Automation.Language.TryStatementAst] -and @($node.CatchClauses).Count -gt 0 -and $child.Extent.StartOffset -ge $node.Body.Extent.StartOffset -and $child.Extent.EndOffset -le $node.Body.Extent.EndOffset) { $guarded = $true; break }
      $child = $node; $node = $node.Parent
    }
    [pscustomobject]@{ Line = $c.Extent.StartLineNumber; Guarded = $guarded; Stub = $stub; Deadline = (Test-NetworkDeadline $c $short) }
  }
}
# The deadline rule: a network call carries -TimeoutSec on its own CommandAst, and the parameter name is bound the way Windows PowerShell 5.1 binds it:
# case-insensitive, and a prefix counts only when it names exactly one parameter of the resolved cmdlet (measured on 5.1.26100.10068: -T is ambiguous between
# TimeoutSec and TransferEncoding; -Ti, -Time, -Timeout and -timeoutsec bind TimeoutSec). A splatted call has no such element, so it reads as no deadline (a stated false red).
function Test-NetworkDeadline($cmd, [string]$short) {
  try {
    $info = Get-Command -Name $short -ErrorAction Stop
    if ($info.CommandType -eq 'Alias') { $info = $info.ResolvedCommand }
  }
  catch { return $false }
  $elements = @($cmd.CommandElements)
  for ($i = 0; $i -lt $elements.Count; $i++) {
    $e = $elements[$i]
    if ($e -isnot [System.Management.Automation.Language.CommandParameterAst]) { continue }
    $owners = @{}
    foreach ($p in $info.Parameters.Values) {
      foreach ($n in @(@($p.Name) + @($p.Aliases))) {
        if ($n.StartsWith($e.ParameterName, [StringComparison]::OrdinalIgnoreCase)) { $owners[$p.Name] = $true }
      }
    }
    if ($owners.Count -eq 1 -and $owners.ContainsKey('TimeoutSec')) {
      # The value is the argument after a colon (-TimeoutSec:0), or the element after the name (-TimeoutSec 0).
      $value = if ($null -ne $e.Argument) { $e.Argument } elseif ($i + 1 -lt $elements.Count) { $elements[$i + 1] } else { $null }
      return (Test-DeadlineValue $value)
    }
  }
  return $false
}
# The value of -TimeoutSec, where it is a literal. The house reads the default of these cmdlets' TimeoutSec, 0, as no time-out (powershell/runtime.md section 1).
# A literal that is not a number of at least 1 (0, a negative, a word, a bare name with no value) is
# no deadline. A variable, a parenthesised expression or a splat is not read here, so its value is accepted: a stated limit.
function Test-DeadlineValue($value) {
  if ($null -eq $value -or $value -is [System.Management.Automation.Language.CommandParameterAst]) { return $false }
  if (-not ($value -is [System.Management.Automation.Language.ConstantExpressionAst] -or $value -is [System.Management.Automation.Language.StringConstantExpressionAst])) { return $true }
  $number = 0.0
  if (-not [double]::TryParse([string]$value.Value, [Globalization.NumberStyles]::Float, [Globalization.CultureInfo]::InvariantCulture, [ref]$number)) { return $false }
  return ($number -ge 1)
}
# The lines of the network commands that sit outside a try body and are not stubs: what the try rule reports.
function Get-NetworkCallsOutsideTry($ast) {
  foreach ($x in @(Get-NetworkCommands $ast)) { if (-not $x.Stub -and -not $x.Guarded) { $x.Line } }
}
# A child run of this witness (a mutant copy, below) runs only the per-file checks: the legs below start processes of their own. The switch is declared, so only the legs' own child receives it.
$isChild = [bool]$MutantChild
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
    $callsNetwork = ($errs.Count -eq 0) -and (@(Get-NetworkCommands $ast | Where-Object { -not $_.Stub }).Count -gt 0)
    if ($callsNetwork) {
      if (-not $text.Contains('FAIL ' + [IO.Path]::GetFileNameWithoutExtension($leaf) + ':')) { $why += "a Stop tool that calls a network cmdlet prints no 'FAIL <name>:' line" }
    }
  }
  # The try rule, read from the parse tree (kw291j): in a Stop file every network command sits inside the body of a try statement. A file that does not parse fails.
  if ($mode -eq 'Stop') {
    if ($errs.Count -gt 0) { $why += 'the try rule cannot be read: the file does not parse' }
    else { foreach ($line in @(Get-NetworkCallsOutsideTry $ast)) { $why += "a network call (line $line) sits outside the try block" } }
  }
  # The deadline rule, in every mode: each network call outside a test stub carries -TimeoutSec on its own command. A file that does not parse is named above.
  if ($errs.Count -eq 0) {
    foreach ($x in @(Get-NetworkCommands $ast | Where-Object { -not $_.Stub -and -not $_.Deadline })) { $why += "a network call (line $($x.Line)) has no -TimeoutSec" }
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
# A mutant run: a copy of the tools with one file changed by a scriptblock, checked by a child run of this witness (which runs only the per-file checks).
function Invoke-MutantRun([string]$FileName, [scriptblock]$Mutate) {
  $mutDir = Join-Path ([IO.Path]::GetTempPath()) ('cli-surface-mutant-' + [guid]::NewGuid().ToString('N'))
  New-Item -ItemType Directory -Path $mutDir | Out-Null
  try {
    Copy-Item -Path (Join-Path $PSScriptRoot '*.ps1') -Destination $mutDir
    $mutFile = Join-Path $mutDir $FileName
    $mutIn = [System.IO.File]::ReadAllLines($mutFile, [System.Text.Encoding]::UTF8)
    $mutLines = @(& $Mutate $mutIn)
    [System.IO.File]::WriteAllLines($mutFile, [string[]]$mutLines, (New-Object System.Text.UTF8Encoding $false))
    $mPsi = New-Object System.Diagnostics.ProcessStartInfo
    $mPsi.FileName = 'powershell.exe'
    $mPsi.Arguments = '-NoProfile -NonInteractive -File "' + (Join-Path $mutDir 'cli-surface.test.ps1') + '" -MutantChild'
    $mPsi.UseShellExecute = $false; $mPsi.RedirectStandardOutput = $true; $mPsi.RedirectStandardError = $true; $mPsi.CreateNoWindow = $true
    $mProc = [System.Diagnostics.Process]::Start($mPsi)
    $mOut = $mProc.StandardOutput.ReadToEnd(); $null = $mProc.StandardError.ReadToEnd(); $mProc.WaitForExit()
    return [pscustomobject]@{ Code = $mProc.ExitCode; Out = $mOut }
  }
  finally { Remove-Item -LiteralPath $mutDir -Recurse -Force }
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

  # N1 (kw290i): a copy of the tools with a second, contrary $ErrorActionPreference line in joblog.ps1 must fail the mode check.
  $n1 = Invoke-MutantRun 'joblog.ps1' { param($l) @($l) + @('$ErrorActionPreference = ''Continue'' # a contrary second mode line, late in the file') }
  if ($n1.Code -eq 1 -and $n1.Out -match 'FAIL joblog\.ps1: more than one \$ErrorActionPreference') { Write-Output "PASS joblog.ps1 mutant: a second, contrary error-mode line fails the mode check" }
  else { Write-Output "FAIL joblog.ps1 mutant: a second, contrary error-mode line passed the mode check (exit $($n1.Code))"; $fails++ }

  # N3 (kw291d): a network call after the last catch, and one before the first try, must each fail the try check with the call's line.
  $n3a = Invoke-MutantRun 'qa-body.ps1' { param($l) @($l) + @('$z = Invoke-RestMethod -TimeoutSec 60 -Headers $h "https://example.invalid/comments/1"') }
  if ($n3a.Code -eq 1 -and $n3a.Out -match 'FAIL qa-body\.ps1: a network call \(line \d+\) sits outside the try block') { Write-Output "PASS qa-body.ps1 mutant: a request after the catch fails the try check" }
  else { Write-Output "FAIL qa-body.ps1 mutant: a request after the catch was not flagged as outside the try block (exit $($n3a.Code))"; $fails++ }
  $n3b = Invoke-MutantRun 'qa-body.ps1' { param($l) $o = New-Object System.Collections.Generic.List[string]; foreach ($x in $l) { if ($x -match '^try \{') { $o.Add('$z = Invoke-RestMethod -TimeoutSec 60 -Headers $h "https://example.invalid/comments/1"') }; $o.Add($x) }; $o.ToArray() }
  if ($n3b.Code -eq 1 -and $n3b.Out -match 'FAIL qa-body\.ps1: a network call \(line \d+\) sits outside the try block') { Write-Output "PASS qa-body.ps1 mutant: a request before the try fails the try check" }
  else { Write-Output "FAIL qa-body.ps1 mutant: a request before the try was not flagged as outside the try block (exit $($n3b.Code))"; $fails++ }

  # Plants for the try rule (kw291j, F1 and F2): a request in a one-line function called after the catch (P5), a catch opened with code and a request after it (P8),
  # and a cmdlet name in a string and in a trailing comment after the catch (P6, P7: text, not calls).
  $p5 = Invoke-MutantRun 'qa-body.ps1' { param($l) @($l) + @('function Invoke-GitHub { Invoke-RestMethod -TimeoutSec 60 -Headers $h "https://example.invalid/comments/1" }', 'Invoke-GitHub') }
  if ($p5.Code -eq 1 -and $p5.Out -match 'FAIL qa-body\.ps1: a network call \(line \d+\) sits outside the try block') { Write-Output "PASS qa-body.ps1 mutant P5: a request in a one-line function called after the catch fails the try check" }
  else { Write-Output "FAIL qa-body.ps1 mutant P5: a request in a one-line function called after the catch was not flagged (exit $($p5.Code))"; $fails++ }
  $p8 = Invoke-MutantRun 'qa-body.ps1' { param($l) @(@($l) | ForEach-Object { if ($_ -match '^\} catch \{') { '"done" ' + $_ } else { $_ } }) + @('$z = Invoke-RestMethod -TimeoutSec 60 -Headers $h "https://example.invalid/comments/1"') }
  if ($p8.Code -eq 1 -and $p8.Out -match 'FAIL qa-body\.ps1: a network call \(line \d+\) sits outside the try block') { Write-Output "PASS qa-body.ps1 mutant P8: a request after a catch opened with code fails the try check" }
  else { Write-Output "FAIL qa-body.ps1 mutant P8: a request after a catch opened with code was not flagged (exit $($p8.Code))"; $fails++ }
  $p6 = Invoke-MutantRun 'qa-body.ps1' { param($l) @($l) + @('$s = ''Invoke-RestMethod is text, not a call''') }
  if ($p6.Code -eq 0 -and $p6.Out -notmatch 'sits outside the try block') { Write-Output "PASS qa-body.ps1 mutant P6: a cmdlet name in a string after the catch is not a call" }
  else { Write-Output "FAIL qa-body.ps1 mutant P6: a cmdlet name in a string after the catch was read as a call (exit $($p6.Code))"; $fails++ }
  $p7 = Invoke-MutantRun 'qa-body.ps1' { param($l) @($l) + @('$s = 1 # Invoke-RestMethod named in a trailing comment') }
  if ($p7.Code -eq 0 -and $p7.Out -notmatch 'sits outside the try block') { Write-Output "PASS qa-body.ps1 mutant P7: a cmdlet name in a trailing comment after the catch is not a call" }
  else { Write-Output "FAIL qa-body.ps1 mutant P7: a cmdlet name in a trailing comment after the catch was read as a call (exit $($p7.Code))"; $fails++ }
  # Plants for the alias and qualified forms (kw291l, F3): an alias (irm) and a module-qualified name, after the catch, must each be flagged.
  $p9 = Invoke-MutantRun 'qa-body.ps1' { param($l) @($l) + @('$z = irm -TimeoutSec 60 -Headers $h "https://example.invalid/comments/1"') }
  if ($p9.Code -eq 1 -and $p9.Out -match 'FAIL qa-body\.ps1: a network call \(line \d+\) sits outside the try block') { Write-Output "PASS qa-body.ps1 mutant P9: an alias (irm) after the catch fails the try check" }
  else { Write-Output "FAIL qa-body.ps1 mutant P9: an alias (irm) after the catch was not flagged (exit $($p9.Code))"; $fails++ }
  $p10 = Invoke-MutantRun 'qa-body.ps1' { param($l) @($l) + @('$z = Microsoft.PowerShell.Utility\Invoke-RestMethod -TimeoutSec 60 -Headers $h "https://example.invalid/comments/1"') }
  if ($p10.Code -eq 1 -and $p10.Out -match 'FAIL qa-body\.ps1: a network call \(line \d+\) sits outside the try block') { Write-Output "PASS qa-body.ps1 mutant P10: a module-qualified name after the catch fails the try check" }
  else { Write-Output "FAIL qa-body.ps1 mutant P10: a module-qualified name after the catch was not flagged (exit $($p10.Code))"; $fails++ }
  # P11 (kw291m, PR #243 review): a request in a function defined inside a try and called after it. A definition is not a call, so the outer try does not guard the function body.
  $p11 = Invoke-MutantRun 'qa-body.ps1' { param($l) $o = New-Object System.Collections.Generic.List[string]; foreach ($x in $l) { $o.Add($x); if ($x -match '^try \{') { $o.Add('function Invoke-GitHub { Invoke-RestMethod -TimeoutSec 60 -Headers $h "https://example.invalid/comments/1" }') } }; $o.Add('Invoke-GitHub'); $o.ToArray() }
  if ($p11.Code -eq 1 -and $p11.Out -match 'FAIL qa-body\.ps1: a network call \(line \d+\) sits outside the try block') { Write-Output "PASS qa-body.ps1 mutant P11: a request in a function defined inside a try and called after it fails the try check" }
  else { Write-Output "FAIL qa-body.ps1 mutant P11: a request in a function defined inside a try and called after it was not flagged (exit $($p11.Code))"; $fails++ }
  # kw291n (PR #243 review, fourth round): plants for findings (a), (b), (d) and (c). (a) a request in a script block written in a try and run after it; (b) a request in a try with no catch, after the catch;
  # (d) a guarded try whose line does not start with try; (c) a try inside a stub function must not hide the stub from its own record (in-process: the text is parsed, never run).
  $p12 = Invoke-MutantRun 'qa-body.ps1' { param($l) $o = New-Object System.Collections.Generic.List[string]; foreach ($x in $l) { $o.Add($x); if ($x -match '^try \{') { $o.Add('$sb = { Invoke-RestMethod -TimeoutSec 60 -Headers $h "https://example.invalid/comments/1" }') } }; $o.Add('& $sb'); $o.ToArray() }
  if ($p12.Code -eq 1 -and $p12.Out -match 'FAIL qa-body\.ps1: a network call \(line \d+\) sits outside the try block') { Write-Output "PASS qa-body.ps1 mutant (a): a request in a script block stored in a try and run after it fails the try check" }
  else { Write-Output "FAIL qa-body.ps1 mutant (a): a request in a script block stored in a try and run after it was not flagged (exit $($p12.Code))"; $fails++ }
  $p13 = Invoke-MutantRun 'qa-body.ps1' { param($l) @($l) + @('try { $z = Invoke-RestMethod -TimeoutSec 60 -Headers $h "https://example.invalid/comments/1" } finally { }') }
  if ($p13.Code -eq 1 -and $p13.Out -match 'FAIL qa-body\.ps1: a network call \(line \d+\) sits outside the try block') { Write-Output "PASS qa-body.ps1 mutant (b): a request in a try with no catch fails the try check" }
  else { Write-Output "FAIL qa-body.ps1 mutant (b): a request in a try with no catch was not flagged (exit $($p13.Code))"; $fails++ }
  $p14 = Invoke-MutantRun 'qa-body.ps1' { param($l) @(@($l) | ForEach-Object { if ($_ -match '^try \{') { '$null = 0; ' + $_ } else { $_ } }) }
  if ($p14.Code -eq 0 -and $p14.Out -notmatch 'has no try block') { Write-Output "PASS qa-body.ps1 mutant (d): a guarded try that does not start its line passes" }
  else { Write-Output "FAIL qa-body.ps1 mutant (d): a guarded try that does not start its line was rejected (exit $($p14.Code))"; $fails++ }
  $tkC = $null; $erC = $null
  $astC = [System.Management.Automation.Language.Parser]::ParseInput('function Invoke-WebRequest { try { Invoke-RestMethod -TimeoutSec 1 "https://example.invalid/x" } catch { } }', [ref]$tkC, [ref]$erC)
  $recC = @(Get-NetworkCommands $astC)
  if ($recC.Count -eq 1 -and $recC[0].Stub -and $recC[0].Guarded) { Write-Output "PASS in-process (c): a try inside a stub function leaves the stub flag set" }
  else { Write-Output "FAIL in-process (c): a try inside a stub function hid the stub (records $($recC.Count), stub $(@($recC | ForEach-Object { $_.Stub }) -join ','))"; $fails++ }
  # CR-b2 (kw291l, F4): prose inside a block comment in a Stop file with no network call is text, so no 'prints no FAIL line' finding.
  $crb2 = Invoke-MutantRun 'kw-merge.test.ps1' { param($l) $o = New-Object System.Collections.Generic.List[string]; foreach ($x in $l) { $o.Add($x); if ($x -match '^\$ErrorActionPreference') { $o.Add('<#'); $o.Add('Invoke-RestMethod is named here, in prose.'); $o.Add('#>') } }; $o.ToArray() }
  if ($crb2.Out -notmatch "kw-merge\.test\.ps1: a Stop tool that calls a network cmdlet") { Write-Output "PASS kw-merge.test.ps1 mutant CR-b2: prose naming a cmdlet in a block comment is not a network call" }
  else { Write-Output "FAIL kw-merge.test.ps1 mutant CR-b2: prose naming a cmdlet in a block comment was read as a network call (exit $($crb2.Code))"; $fails++ }
  # The deadline rule, read from the parse tree. A plant appends one line to qa-body.ps1 (a Stop tool; each call is wrapped in try, so only the deadline rule speaks).
  # A flagged plant expects the deadline finding on the appended line; a pass plant expects no deadline finding anywhere in the mutant's output AND a clean exit (0), so a line that breaks the mutant's parse does not pass.
  # A pass plant is clean only when no deadline finding is printed AND the mutant exits 0. Without the exit check a plant that breaks the mutant's parse ("does not parse", no deadline scan) reads as clean.
  function Test-PassPlantClean([string]$Out, [int]$Code) { return (($Out -notmatch 'has no -TimeoutSec') -and ($Code -eq 0)) }
  function Invoke-DeadlinePlant([string]$Label, [string]$Line, [bool]$Flag) {
    $at = @([System.IO.File]::ReadAllLines((Join-Path $PSScriptRoot 'qa-body.ps1'), [System.Text.Encoding]::UTF8)).Count + 1
    $run = Invoke-MutantRun 'qa-body.ps1' ({ param($l) @($l) + @($Line) }.GetNewClosure())
    if ($Flag) {
      if ($run.Out -match ('FAIL qa-body\.ps1: a network call \(line ' + $at + '\) has no -TimeoutSec')) { Write-Output "PASS qa-body.ps1 deadline plant ${Label}: flagged on its line" }
      else { Write-Output "FAIL qa-body.ps1 deadline plant ${Label}: not flagged on line $at (exit $($run.Code))"; $script:fails++ }
    }
    else {
      if (Test-PassPlantClean $run.Out $run.Code) { Write-Output "PASS qa-body.ps1 deadline plant ${Label}: not flagged, and the mutant ran clean (exit 0)" }
      else { Write-Output "FAIL qa-body.ps1 deadline plant ${Label}: flagged, or the mutant did not run clean (exit $($run.Code))"; $script:fails++ }
    }
  }
  Invoke-DeadlinePlant 'D1 two calls on one line in a try body, only the second has a deadline' 'try { $a = irm -Uri $u; $b = irm -Uri $v -TimeoutSec 5 } catch { }' $true
  Invoke-DeadlinePlant 'D2 two calls on one line in a function body, only the second has a deadline' 'function Get-DeadlineX { $a = irm -Uri $u; $b = irm -Uri $v -TimeoutSec 5 }' $true
  Invoke-DeadlinePlant 'D3 two calls on one line in a foreach body, only the second has a deadline' 'try { foreach ($x in @(1)) { $a = irm -Uri $u; $b = irm -Uri $v -TimeoutSec 5 } } catch { }' $true
  Invoke-DeadlinePlant 'D4 a pipeline, the request before the ForEach-Object block has no deadline' 'try { irm -Uri $u | ForEach-Object { irm -Uri $v -TimeoutSec 5 } } catch { }' $true
  Invoke-DeadlinePlant 'D5 two calls in a one-line if block, only the second has a deadline' 'try { if ($true) { $a = irm -Uri $u; $b = irm -Uri $v -TimeoutSec 5 } } catch { }' $true
  Invoke-DeadlinePlant 'D6 a request in a foreach collection, no deadline' 'try { foreach ($x in irm -Uri $u) { } } catch { }' $true
  Invoke-DeadlinePlant 'D7 a request after return, no deadline' 'function Get-DeadlineR { try { return irm -Uri $u } catch { } }' $true
  Invoke-DeadlinePlant 'D8 a request after throw, no deadline' 'try { throw irm -Uri $u } catch { }' $true
  Invoke-DeadlinePlant 'D9 a request after exit, no deadline' 'try { exit irm -Uri $u } catch { }' $true
  Invoke-DeadlinePlant 'D10 the alias irm, no deadline' 'try { $z = irm -Uri $u } catch { }' $true
  Invoke-DeadlinePlant 'D11 the alias iwr, no deadline' 'try { $z = iwr -Uri $u } catch { }' $true
  Invoke-DeadlinePlant 'D12 the alias curl, no deadline' 'try { $z = curl -Uri $u } catch { }' $true
  Invoke-DeadlinePlant 'D13 a module-qualified irm, no deadline' 'try { $z = Microsoft.PowerShell.Utility\irm -Uri $u } catch { }' $true
  Invoke-DeadlinePlant 'D14 the full name Invoke-WebRequest, no deadline' 'try { $z = Invoke-WebRequest -Uri $u } catch { }' $true
  Invoke-DeadlinePlant 'D15 a splatted call with no explicit deadline (a stated false red)' 'try { $z = irm @p } catch { }' $true
  # N2: a literal 0 is the default of the 5.1 cmdlets, which means no time-out, so it is no deadline; a literal below 1 is the same; a variable is accepted (a stated limit).
  Invoke-DeadlinePlant 'N2a -TimeoutSec 0 is no deadline' 'try { $z = irm -Uri $u -TimeoutSec 0 } catch { }' $true
  Invoke-DeadlinePlant 'N2b -TimeoutSec:0 is no deadline' 'try { $z = irm -Uri $u -TimeoutSec:0 } catch { }' $true
  Invoke-DeadlinePlant 'N2c -TimeoutSec -1 is no deadline' 'try { $z = irm -Uri $u -TimeoutSec -1 } catch { }' $true
  Invoke-DeadlinePlant 'N2d the alias iwr with -TimeoutSec 0 is no deadline' 'try { $z = iwr -Uri $u -TimeoutSec 0 } catch { }' $true
  Invoke-DeadlinePlant 'N2e -TimeoutSec with a variable is accepted (a stated limit)' 'try { $z = irm -Uri $u -TimeoutSec $t } catch { }' $false
  Invoke-DeadlinePlant 'P1 a call with -TimeoutSec' 'try { $z = irm -Uri $u -TimeoutSec 5 } catch { }' $false
  Invoke-DeadlinePlant 'P2 an abbreviated -Time for -TimeoutSec' 'try { $z = irm -Uri $u -Time 5 } catch { }' $false
  Invoke-DeadlinePlant 'P3 -TimeoutSec after an inline hashtable with a semicolon' 'try { $z = Invoke-RestMethod -Uri $u -Headers @{ a = 1; b = 2 } -TimeoutSec 60 } catch { }' $false
  Invoke-DeadlinePlant 'P4 -TimeoutSec after a script-block argument' 'try { $z = Invoke-RestMethod -Uri $u -Body { $a; $b } -TimeoutSec 60 } catch { }' $false
  Invoke-DeadlinePlant 'P5 a call name in a string is not a call' '$s = ''irm -Uri $u'''  $false
  Invoke-DeadlinePlant 'P6 a call name in a comment is not a call' '$s = 1 # irm -Uri $u' $false
  Invoke-DeadlinePlant 'P7 Get-Alias naming irm is not a call to irm' '$s = Get-Alias irm' $false
  Invoke-DeadlinePlant 'P8 a variable named $irm is not a call' '$irm = 1' $false
  Invoke-DeadlinePlant 'P9 curl.exe run by name is a native program, not the alias' '$s = curl.exe -s $u' $false
  # R1 (expected-red, a standing guard): a line that does not parse makes the mutant exit 1 with no deadline scan. The leg passes when the pass rule refuses it AND the child printed its own 'does not parse' line for that file, so a refusal for another reason is red.
  $r1 = Invoke-MutantRun 'qa-body.ps1' ({ param($l) @($l) + @('try { $z = irm -Uri $u -TimeoutSec 5') }.GetNewClosure())
  if (-not (Test-PassPlantClean $r1.Out $r1.Code) -and $r1.Out -match '(?m)^FAIL qa-body\.ps1: does not parse\r?$') { Write-Output "PASS qa-body.ps1 deadline plant R1 an unparsable pass plant is refused by the pass rule (mutant exit $($r1.Code))" }
  else { Write-Output "FAIL qa-body.ps1 deadline plant R1: the unparsable plant was accepted as clean, or the child printed no 'does not parse' line (exit $($r1.Code))"; $script:fails++ }
  # The PowerShell token library (github-token.ps1): Get-GitHubToken refuses a name outside its set by parameter validation, and accepts a name in it.
  # Run in a scope of its own; the process variable it stubs is restored after.
  $gt = & {
    . (Join-Path $PSScriptRoot 'github-token.ps1')
    $savedTok = [Environment]::GetEnvironmentVariable('GITHUB_TOKEN', 'Process')
    try {
      [Environment]::SetEnvironmentVariable('GITHUB_TOKEN', 'stub-write-token', 'Process')
      $refused = $false
      try { Get-GitHubToken -Name 'GITHUB_READ_TOKEN' | Out-Null } catch { $refused = ($_.FullyQualifiedErrorId -like 'ParameterArgumentValidationError*') }
      $accepted = ((Get-GitHubToken -Name 'GITHUB_TOKEN') -eq 'stub-write-token')
      [pscustomobject]@{ Refused = $refused; Accepted = $accepted }
    } finally { [Environment]::SetEnvironmentVariable('GITHUB_TOKEN', $savedTok, 'Process') }
  }
  if ($gt.Refused -and $gt.Accepted) { Write-Output 'PASS github-token.ps1: Get-GitHubToken refuses a name outside its set by validation, and accepts one in it' }
  else { Write-Output "FAIL github-token.ps1: refused=$($gt.Refused) accepted=$($gt.Accepted) (a name outside the set must fail validation, a name in it must not)"; $fails++ }
  # N4 (kw291d): a child run names the legs it skipped. Run with the argument on unmodified tools: the summary must say so.
  $n4 = Invoke-MutantRun 'joblog.ps1' { param($l) $l }
  if ($n4.Out -match 'SKIPPED') { Write-Output "PASS child summary names the skipped legs" }
  else { Write-Output "FAIL child summary names no skipped legs (a skipped leg would read as a pass)"; $fails++ }
}
if ($isChild) { Write-Output 'SKIPPED in a mutant child (-MutantChild): the rerequest leg, the N2 anchor leg and the N1 and N3 mutant legs; this run checks the per-file rules only' }
Write-Output "checked $($names.Count) tool file(s), $fails with a finding"
if ($fails -gt 0) { exit 1 }
Write-Output 'ALL PASS'
exit 0

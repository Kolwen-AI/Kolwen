<#
.SYNOPSIS
Defines the checks the merge refusal applies to a commit's check runs, a pull request's author and head, and the CodeRabbit review a risky pull request needs.

.DESCRIPTION
A library: dot-source it to define Assert-GreenRuns, Assert-HumanAuthor, Assert-HeadPrefix, Assert-HeadMatches, the check-run reader Resolve-CheckRuns, and Assert-RiskyReviewed. Assert-GreenRuns throws, naming each failing check, unless every run is completed, the all-green check concluded success, and no run concluded failure, cancelled, timed_out, action_required or startup_failure. Assert-HumanAuthor throws for a pull request by dependabot[bot] (the default), and for a pull request whose author login cannot be read (it fails closed). Assert-ReviewedBump, asked instead under kw-merge.ps1 -ReviewedBump, lets a Dependabot pull request through only for patch or minor updates, Dependabot's own commits and GitHub-made merges of main, and the files a bump touches. Assert-HeadPrefix throws unless the head prefix is 7 to 40 hex characters. Resolve-CheckRuns throws for a head with more than 100 check runs, a page that holds a different number of runs than total_count states, and a repeated run id. Assert-RiskyReviewed lets a risky pull request through only when the CodeRabbit check run on the head concluded success or a CodeRabbit CLI review covers the same head. No parameter bypasses these checks. This script has no -Version switch because it has no version of its own.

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
# The author check: a pull request by dependabot[bot] is refused here, the default. The merge script skips this check only under -ReviewedBump, and then asks
# Assert-ReviewedBump instead. The login is read from the pull request object the merge script already fetched (user.login). It fails closed: a pull request whose
# author cannot be read is refused, never passed.
function Assert-HumanAuthor {
  param([Parameter(Mandatory)][object]$Pull)
  $user = if ($null -ne $Pull) { $Pull.user } else { $null }
  $login = if ($null -ne $user) { [string]$user.login } else { '' }
  if ([string]::IsNullOrWhiteSpace($login)) { throw "merge refused, pull request #$($Pull.number) has no author login, so its author cannot be checked" }
  if ($login -eq 'dependabot[bot]') { throw "merge refused, pull request #$($Pull.number) is by dependabot[bot]: pass -ReviewedBump only for a patch or minor bump that was reviewed (governance/change-management.md, point 4); a major bump waits for the maintainer" }
}
# The reviewed bump (governance/change-management.md, point 4): a patch or minor bump that the room reviewed. Everything is judged from what GitHub answered: the pull
# request, its whole commit list and its whole file list. OnMain holds the SHAs of merge parents that the caller found on main.
# A commit GitHub itself made: committed by web-flow with a verified signature. The author name alone can be set by anyone.
function Test-GitHubMade {
  param([Parameter(Mandatory)][object]$Commit)
  ([string]$Commit.committer.login -ceq 'web-flow') -and ($true -eq $Commit.commit.verification.verified)
}
# A merge parent is on main when main is ahead of it or equal to it (compare main...<sha>).
function Test-OnMainStatus {
  param([Parameter(Mandatory)][AllowEmptyString()][string]$Status)
  ($Status -ceq 'behind') -or ($Status -ceq 'identical')
}
# The file names a compare answer lists. The list stops at 300, so a full one is not taken as read.
function Get-CompareNames {
  param([Parameter(Mandatory)][object]$Compare, [Parameter(Mandatory)][string]$What)
  $names = @($Compare.files | ForEach-Object { $_.filename })
  if ($names.Count -ge 300) { throw "merge refused, $What changes 300 files or more, too many to read" }
  $names # flat: the caller wraps it in @( )
}
# Dependabot's own metadata block in a commit message: one block, and every dependency named there states update-type patch or minor. Returns the names.
function Assert-BumpBlock {
  param([Parameter(Mandatory)][AllowEmptyString()][string]$Message, [Parameter(Mandatory)][string]$Sha)
  $text = $Message.Replace("`r`n", "`n")
  if ([regex]::Matches($text, '(?m)^updated-dependencies:').Count -gt 1) { throw "merge refused, commit $Sha has more than one updated-dependencies block" }
  $m = [regex]::Match($text, '(?ms)^---\nupdated-dependencies:\n(.*?)^\.\.\.$')
  if (-not $m.Success) { throw "merge refused, commit $Sha has no updated-dependencies block" }
  $entries = @([regex]::Split($m.Groups[1].Value, '(?m)^(?=- )') | Where-Object { $_.Trim() })
  if ($entries.Count -eq 0) { throw "merge refused, commit $Sha names no dependency" }
  foreach ($e in $entries) {
    $name = [regex]::Match($e, '(?m)^- dependency-name: (.+?)\s*$')
    if (-not $name.Success) { throw "merge refused, commit $Sha has an entry with no dependency-name" }
    $types = [regex]::Matches($e, '(?m)^  update-type: (.+?)\s*$')
    if ($types.Count -ne 1) { throw "merge refused, commit $Sha states $($types.Count) update-type lines for $($name.Groups[1].Value)" }
    $type = $types[0].Groups[1].Value
    if ($type -cne 'version-update:semver-patch' -and $type -cne 'version-update:semver-minor') { throw "merge refused, commit ${Sha}: $($name.Groups[1].Value) is $type, not a patch or minor bump" }
    $name.Groups[1].Value
  }
}
function Assert-ReviewedBump {
  param(
    [Parameter(Mandatory)][object]$Pull,
    [Parameter(Mandatory)][AllowEmptyCollection()][object[]]$Commits,
    [Parameter(Mandatory)][AllowEmptyCollection()][object[]]$Files,
    [AllowEmptyCollection()][string[]]$OnMain = @(),
    # for each merge commit, by SHA: the files it changes against its first parent (the branch before the merge)
    [hashtable]$MergeChanged = @{},
    # for each merge commit, by SHA: the files main brought with it (changed on main since the branch left it)
    [hashtable]$MainBrought = @{}
  )
  $login = [string]$Pull.user.login
  if ($login -cne 'dependabot[bot]') { throw "merge refused, -ReviewedBump was given and pull request #$($Pull.number) is by '$login', not dependabot[bot]" }
  if ($Commits.Count -eq 0 -or $Commits.Count -ne [int]$Pull.commits) { throw "merge refused, read $($Commits.Count) of $($Pull.commits) commits" }
  if ($Files.Count -eq 0 -or $Files.Count -ne [int]$Pull.changed_files) { throw "merge refused, read $($Files.Count) of $($Pull.changed_files) changed files" }
  if (@($Commits | Where-Object { [string]$_.sha -eq [string]$Pull.head.sha }).Count -ne 1) { throw "merge refused, the commit list does not hold the head $($Pull.head.sha)" }
  $bumps = 0
  $names = @()
  foreach ($c in $Commits) {
    $parents = @($c.parents)
    if ($parents.Count -eq 2) {
      if (-not (Test-GitHubMade -Commit $c)) { throw "merge refused, merge commit $($c.sha) was not made by GitHub" }
      if ($OnMain -cnotcontains [string]$parents[1].sha) { throw "merge refused, merge commit $($c.sha) brings in $($parents[1].sha), which is not on main" }
      # A conflict settled by hand also makes a verified merge, keeping the branch's side or writing a third one. Main may have moved the bump's own files too; Dependabot can then rebase.
      if (-not $MergeChanged.ContainsKey([string]$c.sha)) { throw "merge refused, the files merge commit $($c.sha) changes were not read" }
      $moved = @($MergeChanged[[string]$c.sha] | Where-Object { @($Files.filename) -ccontains $_ })
      if ($moved.Count -gt 0) { throw "merge refused, merge commit $($c.sha) changes the bump's own file(s) against its first parent: $($moved -join ', ')" }
      if (-not $MainBrought.ContainsKey([string]$c.sha)) { throw "merge refused, the files main brought with merge commit $($c.sha) were not read" }
      $both = @($MainBrought[[string]$c.sha] | Where-Object { @($Files.filename) -ccontains $_ })
      if ($both.Count -gt 0) { throw "merge refused, main also changed the bump's own file(s) before merge commit $($c.sha): $($both -join ', ') (Dependabot can rebase)" }
      continue
    }
    if ($parents.Count -ne 1 -or [string]$c.author.login -cne 'dependabot[bot]' -or -not (Test-GitHubMade -Commit $c)) { throw "merge refused, commit $($c.sha) is not by dependabot[bot]" }
    $names += @(Assert-BumpBlock -Message ([string]$c.commit.message) -Sha ([string]$c.sha))
    $bumps++
  }
  if ($bumps -eq 0) { throw 'merge refused, no commit by dependabot[bot] states an update type' }
  if (@($names | Where-Object { $_ -cne 'wrangler' }).Count -eq 0) { throw 'merge refused, a lone wrangler bump merges by itself once the required checks pass (governance/change-management.md, point 4)' }
  # What .github/dependabot.yml watches (the workflows, npm) and the hash-pinned build files of py/.
  $allowed = '^(package\.json|package-lock\.json|py/requirements[^/]*\.(in|txt)|\.github/workflows/[^/]+\.ya?ml)\z'
  foreach ($f in $Files) {
    if ([string]$f.status -cne 'modified' -or [string]$f.filename -cnotmatch $allowed) { throw "merge refused, a bump may not touch $($f.filename) ($($f.status))" }
  }
  return "reviewed bump: $bumps commit(s) by dependabot[bot], patch or minor only, $($Files.Count) file(s)"
}
# The head prefix: the merge is judged on one head, and a short prefix would bind and match one head in sixteen. 7 to 40 hex characters (git's own shortest abbreviation is 7),
# compared without regard to case; \z ends the string, so a trailing newline is not accepted the way $ would accept it. Refused by name, before any network read.
function Assert-HeadPrefix {
  param([Parameter(Mandatory)][AllowEmptyString()][string]$Prefix)
  if ($Prefix -notmatch '^[0-9a-fA-F]{7,40}\z') { throw "merge refused, head prefix '$Prefix' is not 7 to 40 hex characters" }
}
function Assert-HeadMatches {
  param([Parameter(Mandatory)][string]$Prefix, [Parameter(Mandatory)][string]$Head)
  Assert-HeadPrefix -Prefix $Prefix
  if (-not $Head.StartsWith($Prefix, [System.StringComparison]::OrdinalIgnoreCase)) { throw "head moved: $Head" }
}
# Paging. A list endpoint answers one page at a time, and a red run on page 2 is never seen by a tool that reads page 1 once. The reading goes on while what was read is short of
# the total the first page states, and stops at an empty page or at the page cap (a reader that cannot reach the total is then refused by Resolve-*, never passed). No network here:
# the caller fetches each page and these functions judge the pages, so a test can feed recorded ones.
# One page of a list response, as a flat array of its items. Windows PowerShell 5.1 emits a JSON array from Invoke-RestMethod as ONE pipeline object, so the caller assigns the
# response to a variable (never @( ) around the request, which holds the array as a single item) and this returns the items: an empty or absent response is an empty page.
# The array is returned inside a one-item wrapper so the pipeline does not unroll it; the caller assigns the result to a variable.
function ConvertTo-PageItems {
  param([AllowNull()][object]$Response)
  $items = New-Object System.Collections.Generic.List[object]
  if ($null -ne $Response) { foreach ($i in $Response) { $items.Add($i) } }
  , $items.ToArray()
}
function Test-NeedMorePages {
  param([Parameter(Mandatory)][AllowEmptyCollection()][object[]]$ItemLists, [Parameter(Mandatory)][int]$Total, [int]$MaxPages = 100)
  $read = 0
  foreach ($l in $ItemLists) { $read += @($l).Count }
  if ($read -ge $Total -or $ItemLists.Count -ge $MaxPages) { return $false }
  if ($ItemLists.Count -gt 0 -and @($ItemLists[$ItemLists.Count - 1]).Count -eq 0) { return $false }
  return $true
}
function Resolve-PageItems {
  param([Parameter(Mandatory)][AllowEmptyCollection()][object[]]$ItemLists, [Parameter(Mandatory)][int]$Total, [Parameter(Mandatory)][string]$What)
  $all = @()
  foreach ($l in $ItemLists) { $all += @($l) }
  if ($all.Count -ne $Total) { throw "merge refused, read $($all.Count) of $Total $What" }
  $all # flat: the caller wraps it in @( ), so an empty or one-item result is still a list
}
# The check runs of a head are read in ONE request (per_page=100): GitHub gives no snapshot across page requests, so a list read over two pages can shift between them and skip a
# run (a re-run replaces a run and moves the rest left) or repeat one. The response is the REST object ({ total_count, check_runs }). A head with more than 100 runs is refused, a page
# that holds a different number of runs than total_count states is refused, and a run id that appears twice is refused. Returns the runs.
function Resolve-CheckRuns {
  param([Parameter(Mandatory)][object]$Response, [int]$Limit = 100)
  if ($null -eq $Response.total_count) { throw 'merge refused, the check runs response states no total_count' }
  $total = [int]$Response.total_count
  if ($total -gt $Limit) { throw "merge refused, the head has $total check runs, more than the $Limit one request reads, and a list read over several requests can shift between them" }
  $items = @(); if ($null -ne $Response.check_runs) { $items = @($Response.check_runs) }
  if ($items.Count -ne $total) { throw "merge refused, the page holds $($items.Count) check runs but total_count says $total" }
  $seen = @{}
  foreach ($r in $items) {
    $id = "$($r.id)"
    if ($seen.ContainsKey($id)) { throw "merge refused, check run id $id appears more than once in the page" }
    $seen[$id] = $true
  }
  $items # flat: the caller wraps it in @( ), so an empty or one-item result is still a list
}
# The risky class. A risky head is merged only when CodeRabbit reviewed THAT head: its check run (the vendor's app, by slug) concluded success, or a CodeRabbit CLI review covers the same head.
function Test-CodeRabbitGreen {
  param([Parameter(Mandatory)][AllowEmptyCollection()][object[]]$Runs)
  @($Runs | Where-Object { $_.name -eq 'CodeRabbit' -and $null -ne $_.app -and $_.app.slug -eq 'coderabbitai' -and $_.conclusion -eq 'success' }).Count -gt 0
}
# The review's own NDJSON stream, one event per line. A missing file, an empty one or a line that is not JSON is refused by name.
function Read-CliReview {
  param([Parameter(Mandatory)][string]$File)
  # Resolved once: Test-Path reads a relative path against PowerShell's location and ReadAllLines against the process directory, which differ after Set-Location.
  $path = $ExecutionContext.SessionState.Path.GetUnresolvedProviderPathFromPSPath($File)
  if (-not (Test-Path -LiteralPath $path -PathType Leaf)) { throw "merge refused, the CodeRabbit CLI review file is missing: $File" }
  $events = @()
  $n = 0
  foreach ($line in [System.IO.File]::ReadAllLines($path)) {
    $n++
    if ([string]::IsNullOrWhiteSpace($line)) { continue }
    try { $events += , ($line | ConvertFrom-Json) } catch { throw "merge refused, the CodeRabbit CLI review file is not NDJSON (line $n)" }
  }
  if ($events.Count -eq 0) { throw 'merge refused, the CodeRabbit CLI review file is not NDJSON (it holds no event)' }
  $events # flat, as above
}
# Does this review cover this head? Judged in the order a reader would doubt it: did it complete, is it clean, is it of the committed changes, is it of THIS head, from THIS base, over
# THESE files.
# shortcut: the CLI record carries no head SHA, so the caller states it (-CliReviewHead) and the tool can only check that the stated head is the pull request's, that the
# base the record names is the merge base of main and that head, and that the files it reviewed are the pull request's files; a review of other content that happens to name the same base and
# files would pass, and the likeliest is a review of an earlier commit of the same pull request, whose base and file set are the same; so -CliReviewHead is the caller's word. Upgrade when the CLI writes the reviewed commit into its record.
function Assert-CliReviewCovers {
  param([Parameter(Mandatory)][object[]]$Events, [AllowEmptyString()][string]$ReviewHead, [Parameter(Mandatory)][string]$PullHead, [AllowEmptyString()][string]$MergeBase, [AllowEmptyCollection()][object[]]$ChangedFiles)
  $done = @($Events | Where-Object { $_.type -eq 'complete' })
  # One run only: the status and findings are read from the complete event and the type, base and files from the review_context event, so a record of two runs could pass
  # with no single run that satisfies the gate (the first committed with findings, the second uncommitted with none).
  if (@($Events | Where-Object { $_.type -eq 'review_context' }).Count -gt 1 -or $done.Count -gt 1) { throw 'merge refused, the CodeRabbit CLI review record holds more than one review run: give the record of the one review at the head' }
  if ($done.Count -eq 0) { throw 'merge refused, the CodeRabbit CLI review did not complete: it has no complete event' }
  $d = $done[0]
  if ($d.status -ne 'review_completed') { throw "merge refused, the CodeRabbit CLI review did not complete (status '$($d.status)')" }
  # status review_completed can still come with a failed outcome or files the review did not read
  if ($null -ne $d.outcome -and $d.outcome -notin @('completed', 'completed_with_warnings')) { throw "merge refused, the CodeRabbit CLI review did not complete (outcome '$($d.outcome)')" }
  if ($null -ne $d.unreviewedFileCount -and ("$($d.unreviewedFileCount)" -notmatch '^\d+$' -or [int]"$($d.unreviewedFileCount)" -gt 0)) { throw "merge refused, the CodeRabbit CLI review left files unreviewed (unreviewedFileCount '$($d.unreviewedFileCount)')" }
  $f = $d.findings
  $count = if ($null -eq $f) { -1 } elseif ($f -is [array]) { $f.Count } elseif ("$f" -match '^\d+$') { [int]"$f" } else { -1 }
  if ($count -ne 0) { throw "merge refused, the CodeRabbit CLI review has $(if ($count -lt 0) { 'no readable findings count' } else { "$count open finding(s)" }): an open finding is answered by a fix and a new review" }
  $ctx = @($Events | Where-Object { $_.type -eq 'review_context' })
  if ($ctx.Count -eq 0) { throw 'merge refused, the CodeRabbit CLI review has no review_context event' }
  $c = $ctx[0]
  if ($c.reviewType -ne 'committed') { throw "merge refused, the CodeRabbit CLI review is of '$($c.reviewType)' changes, not committed ones" }
  if ($ReviewHead -notmatch '^[0-9a-fA-F]{40}\z') { throw "merge refused, the CodeRabbit CLI review head (-CliReviewHead) must be the full 40 hex characters of the head the review ran at, not '$ReviewHead'" }
  if (-not $ReviewHead.Equals($PullHead, [System.StringComparison]::OrdinalIgnoreCase)) { throw "merge refused, the CodeRabbit CLI review ran at $ReviewHead, which is not the pull request head $PullHead" }
  if ([string]::IsNullOrWhiteSpace($MergeBase)) { throw 'merge refused, the merge base of main and the head was not read, so the review base cannot be checked' }
  if (-not "$($c.baseCommit)".Equals($MergeBase, [System.StringComparison]::OrdinalIgnoreCase)) { throw "merge refused, the CodeRabbit CLI review base $($c.baseCommit) is not the merge base $MergeBase of main and the head" }
  $rf = if ($null -ne $c.reviewedFiles) { $c.reviewedFiles } else { $d.reviewedFiles }
  if ($null -eq $rf) { throw 'merge refused, the CodeRabbit CLI review names no reviewedFiles' }
  $have = [string[]]@($rf)
  $want = [string[]]@($ChangedFiles)
  [Array]::Sort($have, [System.StringComparer]::Ordinal)
  [Array]::Sort($want, [System.StringComparer]::Ordinal)
  if (($have -join "`n") -cne ($want -join "`n")) { # case-sensitive: GitHub paths are
    $missing = @($want | Where-Object { $have -cnotcontains $_ } | Select-Object -First 5)
    $extra = @($have | Where-Object { $want -cnotcontains $_ } | Select-Object -First 5)
    throw "merge refused, the CodeRabbit CLI review's reviewedFiles are not the pull request's changed files (not reviewed: $($missing -join ', '); not in the pull request: $($extra -join ', '))"
  }
}
# A CLI review is judged against the merge base of main and the head, and the merge PUT lands in the pull request's current base: this repository merges into main only,
# so a pull request into any other branch is not merged on a CLI record.
function Assert-PullBaseMain {
  param([Parameter(Mandatory)][object]$Pull)
  $ref = if ($null -ne $Pull.base) { [string]$Pull.base.ref } else { '' }
  if ($ref -cne 'main') { throw "merge refused, the CodeRabbit CLI review is judged against main and this repository merges into main only, but the pull request base is '$ref'" }
}
# GitHub merges into the base current at the moment of the merge write, so the pull request is read again just before it: the base ref and the head SHA must be the ones judged.
function Assert-PullUnmoved {
  param([Parameter(Mandatory)][object]$Judged, [Parameter(Mandatory)][object]$Now)
  $b0 = [string]$Judged.base.ref; $b1 = [string]$Now.base.ref
  if ($b0 -cne $b1) { throw "merge refused, the pull request base changed from '$b0' to '$b1' after it was judged" }
  $h0 = [string]$Judged.head.sha; $h1 = [string]$Now.head.sha
  if (-not $h0.Equals($h1, [System.StringComparison]::OrdinalIgnoreCase)) { throw "merge refused, the pull request head changed from $h0 to $h1 after it was judged" }
}
# The decision. Returns the reason the merge may go, or throws naming why not. not-risky is as before. risky needs the CodeRabbit check run on the head at success, or a CLI review of the same head.
function Assert-RiskyReviewed {
  param(
    [Parameter(Mandatory)][ValidateSet('risky', 'not-risky')][string]$Class,
    [Parameter(Mandatory)][AllowEmptyCollection()][object[]]$Runs,
    [Parameter(Mandatory)][object]$Pull,
    [object[]]$CliReviewEvents,
    [string]$CliReviewHead,
    [string]$MergeBase,
    [object[]]$ChangedFiles
  )
  if ($Class -eq 'not-risky') { return 'class not risky: no CodeRabbit review is asked for' }
  if (Test-CodeRabbitGreen -Runs $Runs) { return 'class risky: the CodeRabbit check run on the head concluded success' }
  if ($null -eq $CliReviewEvents -or @($CliReviewEvents).Count -eq 0) { throw 'merge refused, class risky: the CodeRabbit check run on the head is not success and no CodeRabbit CLI review was given (-CliReviewFile and -CliReviewHead)' }
  Assert-PullBaseMain -Pull $Pull
  Assert-CliReviewCovers -Events $CliReviewEvents -ReviewHead $CliReviewHead -PullHead ([string]$Pull.head.sha) -MergeBase $MergeBase -ChangedFiles $ChangedFiles
  return "class risky: a CodeRabbit CLI review covers the head $($Pull.head.sha)"
}

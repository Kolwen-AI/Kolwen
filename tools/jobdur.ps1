<#
.SYNOPSIS
Prints the duration of each completed job whose name starts with a given text, over the latest successful CI runs.

.DESCRIPTION
Reads the latest successful runs of ci.yml with GITHUB_READ_TOKEN_KOLWEN_AI and prints, for each matching completed job, the run id, event, commit and duration in seconds. GET only. This script has no -Version switch because it has no version of its own.

.PARAMETER Job
The start of the job name.

.PARAMETER Runs
How many recent successful runs to read.

.EXAMPLE
.\tools\jobdur.ps1 -Job surface -Runs 10

#>
[CmdletBinding()]
param([string]$Job, [int]$Runs = 15)
. (Join-Path $PSScriptRoot 'github-token.ps1')
$ErrorActionPreference = 'Continue' # Continue: each request's $? is checked below, so one failed read is reported and the other runs still print; the exit code is 1 if any read failed
$t=Get-GitHubToken -Name GITHUB_READ_TOKEN_KOLWEN_AI; $h=@{Authorization="Bearer $t";Accept='application/vnd.github+json';'X-GitHub-Api-Version'='2022-11-28'}
$r=Invoke-RestMethod -TimeoutSec 60 -Uri "https://api.github.com/repos/Kolwen-AI/Kolwen/actions/workflows/ci.yml/runs?status=success&per_page=$Runs" -Headers $h
if (-not $?) { Write-Output "FAIL jobdur: the run list was not read"; exit 1 }
$bad = 0
foreach($run in $r.workflow_runs){ $j=Invoke-RestMethod -TimeoutSec 60 -Uri $run.jobs_url -Headers $h; if (-not $?) { $bad++; Write-Output "FAIL jobdur: jobs of run $($run.id) not read"; continue }; foreach($x in $j.jobs){ if($x.name -like "$Job*" -and $x.completed_at){ $d=([datetime]$x.completed_at - [datetime]$x.started_at).TotalSeconds; "$($run.id) $($run.event) $($run.head_sha.Substring(0,7)) $([int]$d)s" } } }
if ($bad -gt 0) { exit 1 }

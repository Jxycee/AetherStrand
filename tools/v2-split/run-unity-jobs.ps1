<#
.SYNOPSIS
  Runs Unity batch jobs that Codex queued in its clone (work/unity-jobs/*.json) on the one scratch Unity project,
  and writes results and PNGs back into the clone (work/unity-results/<id>/).

.DESCRIPTION
  Codex's sandbox cannot start Unity (Unity writes outside the clone and the project allows one process at a time),
  so Codex queues jobs and this runner, started by the Claude lane, runs them one at a time.

  Job file (JSON, one job per file, file name = <id>.json, id = [A-Za-z0-9._-]+):
    {
      "id": "aet49-item2-look",
      "issue": "AET-49",
      "kind": "execute",                 // "execute" (-executeMethod) or "editmode" (-runTests -testPlatform EditMode)
      "tree": "codex",                   // package tree under test: "codex" (the clone) or "claude" (this checkout)
      "method": "V2LookRender.Run",      // execute only: Class.Method of a static editor method
      "testFilter": "NeutralHeadBindingTests",   // editmode only, optional
      "editorScripts": ["tools/parity/V2LookRender.cs"],   // copied from the tree into the project's Assets/Editor
      "env": { "SC_V2_TAG": "a49i2", "SC_V2_HAIR": "1" },  // only SC_* keys; SC_PARITY_OUT is always set by the runner
      "timeoutMinutes": 20
    }

  For each pending job (no result folder yet), in file-name order:
    1. validates it (fields above, paths under tools/parity/ and ending .cs, env keys SC_*, no SC_PARITY_OUT);
    2. points the project's package junction at the requested tree, copies the editor scripts in;
    3. runs Unity in batchmode with the job env, SC_PARITY_OUT = work/unity-results/<id>/ in the clone;
    4. writes result.json (exit code, seconds, timed out, the log's V2LOOK / error / exception lines, PNGs written),
       copies the log next to it, moves the job file to work/unity-jobs/done/;
    5. always restores the package junction to this checkout and removes the copied editor scripts it added.

  -List prints the pending jobs and exits without running anything. -Only <id> runs one job.
  Refuses to start while any Unity process runs (lock file). Never edits Unity, Hub or system settings.
#>
[CmdletBinding()]
param(
    [switch]$List,
    [string]$Only = '',
    [string]$Clone = 'C:\Dev\scratch\AetherStrand-v2-codex',
    [string]$Checkout = (Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path,
    [string]$Project = 'C:\Dev\scratch\aetherstrand-test',
    [string]$UnityExe = 'C:\Program Files\Unity\Hub\Editor\6000.6.5f1\Editor\Unity.exe',
    [string]$PackageName = 'com.aetherstrand.sculptedhair'
)

$ErrorActionPreference = 'Stop'
Set-StrictMode -Version Latest

function Fail([string]$why) { Write-Host "unity-jobs: ABORT - $why" -ForegroundColor Red; exit 1 }

$jobsDir = Join-Path $Clone 'work\unity-jobs'
$resultsDir = Join-Path $Clone 'work\unity-results'
$doneDir = Join-Path $jobsDir 'done'
$junction = Join-Path $Project "Packages\$PackageName"
$trees = @{ codex = $Clone; claude = $Checkout }
$pkgRel = "unity-plugin\$PackageName"

if (-not (Test-Path $jobsDir)) { Write-Host "unity-jobs: no queue at $jobsDir"; exit 0 }

function Read-Job([string]$path) {
    try { $j = Get-Content $path -Raw | ConvertFrom-Json } catch { return @{ error = "not valid JSON: $($_.Exception.Message)" } }
    $name = [System.IO.Path]::GetFileNameWithoutExtension($path)
    $errs = @()
    $get = { param($k) if ($j.PSObject.Properties.Name -contains $k) { $j.$k } else { $null } }
    $id = & $get 'id'; $kind = & $get 'kind'; $tree = & $get 'tree'; $method = & $get 'method'
    $filter = & $get 'testFilter'; $scripts = & $get 'editorScripts'; $envObj = & $get 'env'; $timeout = & $get 'timeoutMinutes'
    if ($id -isnot [string] -or $id -notmatch '^[A-Za-z0-9._-]+$') { $errs += "id must match [A-Za-z0-9._-]+" }
    elseif ($id -ne $name) { $errs += "id '$id' differs from file name '$name'" }
    if ($kind -notin @('execute', 'editmode')) { $errs += "kind must be execute or editmode" }
    if ($tree -notin @('codex', 'claude')) { $errs += "tree must be codex or claude" }
    if ($kind -eq 'execute' -and ($method -isnot [string] -or $method -notmatch '^[A-Za-z_][A-Za-z0-9_]*(\.[A-Za-z_][A-Za-z0-9_]*)+$')) { $errs += "method must be Class.Method" }
    if ($null -ne $filter -and ($filter -isnot [string] -or $filter -notmatch '^[A-Za-z0-9_.;|-]+$')) { $errs += "testFilter has characters outside [A-Za-z0-9_.;|-]" }
    $scriptList = @()
    if ($null -ne $scripts) {
        foreach ($s in @($scripts)) {
            $s2 = "$s" -replace '\\', '/'
            if ($s2 -notmatch '^tools/parity/[A-Za-z0-9_.-]+\.cs$') { $errs += "editor script not allowed: $s" } else { $scriptList += $s2 }
        }
    }
    $envMap = [ordered]@{}
    if ($null -ne $envObj) {
        foreach ($p in $envObj.PSObject.Properties) {
            if ($p.Name -notmatch '^SC_[A-Z0-9_]+$') { $errs += "env key not allowed: $($p.Name)" }
            elseif ($p.Name -eq 'SC_PARITY_OUT') { $errs += "SC_PARITY_OUT is set by the runner" }
            else { $envMap[$p.Name] = "$($p.Value)" }
        }
    }
    $t = 20
    if ($null -ne $timeout) { if ($timeout -is [int] -or $timeout -is [long] -or $timeout -is [double]) { $t = [int]$timeout } else { $errs += "timeoutMinutes must be a number" } }
    if ($t -lt 1 -or $t -gt 90) { $errs += "timeoutMinutes must be 1..90" }
    if ($errs.Count -gt 0) { return @{ error = ($errs -join '; ') } }
    return @{ id = $id; issue = "$(& $get 'issue')"; kind = $kind; tree = $tree; method = $method; testFilter = $filter;
        editorScripts = $scriptList; env = $envMap; timeout = $t; path = $path }
}

$pending = @(Get-ChildItem $jobsDir -Filter *.json -File | Sort-Object Name |
    Where-Object { -not (Test-Path (Join-Path $resultsDir $_.BaseName)) } |
    Where-Object { -not $Only -or $_.BaseName -eq $Only })

if ($List -or $pending.Count -eq 0) {
    if ($pending.Count -eq 0) { Write-Host "unity-jobs: nothing pending" }
    foreach ($f in $pending) {
        $j = Read-Job $f.FullName
        if ($j.ContainsKey('error')) { Write-Host ("  {0}: INVALID - {1}" -f $f.BaseName, $j.error) }
        else { Write-Host ("  {0}: {1} {2} on {3} tree ({4}) env {5}" -f $j.id, $j.kind, $(if ($j.kind -eq 'execute') { $j.method } else { $j.testFilter }), $j.tree, $j.issue, (($j.env.Keys | ForEach-Object { "$_=$($j.env[$_])" }) -join ' ')) }
    }
    exit 0
}

if (Get-Process Unity -ErrorAction SilentlyContinue) { Fail "a Unity process is running; the project allows one at a time" }
if (-not (Test-Path $UnityExe)) { Fail "no Unity at $UnityExe" }
$jItem = Get-Item $junction -ErrorAction SilentlyContinue
if ($null -eq $jItem -or $jItem.LinkType -ne 'Junction') { Fail "$junction is not a junction" }
$homeTarget = Join-Path $Checkout $pkgRel
New-Item -ItemType Directory -Force $resultsDir, $doneDir | Out-Null

function Set-PackageTree([string]$target) {
    $cur = (Get-Item $junction).Target
    if ($cur -is [array]) { $cur = $cur[0] }
    if ((Resolve-Path $cur).Path -eq (Resolve-Path $target).Path) { return }
    # Removing a junction removes the link only, never the target's files.
    [System.IO.Directory]::Delete($junction)
    New-Item -ItemType Junction -Path $junction -Target $target | Out-Null
}

$editorDir = Join-Path $Project 'Assets\Editor'
foreach ($f in $pending) {
    $j = Read-Job $f.FullName
    $out = Join-Path $resultsDir $f.BaseName
    New-Item -ItemType Directory -Force $out | Out-Null
    if ($j.ContainsKey('error')) {
        @{ id = $f.BaseName; status = 'invalid'; error = $j.error } | ConvertTo-Json | Set-Content (Join-Path $out 'result.json') -Encoding utf8
        Write-Host "unity-jobs: $($f.BaseName) INVALID - $($j.error)"
        continue
    }
    $tree = $trees[$j.tree]
    $added = @()
    $savedEnv = @{}
    $t0 = Get-Date
    $exit = $null; $timedOut = $false
    $log = Join-Path $out 'unity.log'
    try {
        Set-PackageTree (Join-Path $tree $pkgRel)
        foreach ($s in $j.editorScripts) {
            $src = Join-Path $tree ($s -replace '/', '\')
            if (-not (Test-Path $src)) { throw "editor script missing in $($j.tree) tree: $s" }
            $dst = Join-Path $editorDir (Split-Path $src -Leaf)
            if (-not (Test-Path $dst)) { $added += $dst }
            Copy-Item $src $dst -Force
        }
        $vars = [ordered]@{} + $j.env
        $vars['SC_PARITY_OUT'] = $out
        foreach ($k in $vars.Keys) { $savedEnv[$k] = [Environment]::GetEnvironmentVariable($k, 'Process'); [Environment]::SetEnvironmentVariable($k, $vars[$k], 'Process') }

        $argList = @('-batchmode', '-projectPath', "`"$Project`"", '-logFile', "`"$log`"")
        if ($j.kind -eq 'execute') { $argList += @('-executeMethod', $j.method, '-quit') }
        else {
            $argList += @('-runTests', '-testPlatform', 'EditMode', '-testResults', "`"$(Join-Path $out 'tests.xml')`"")
            if ($j.testFilter) { $argList += @('-testFilter', $j.testFilter) }
        }
        Write-Host "unity-jobs: $($j.id) ($($j.issue)) running on $($j.tree) tree"
        $proc = Start-Process -FilePath $UnityExe -ArgumentList $argList -PassThru -NoNewWindow
        if (-not $proc.WaitForExit($j.timeout * 60 * 1000)) { $timedOut = $true; $proc.Kill(); $proc.WaitForExit() }
        $exit = $proc.ExitCode
    }
    catch { $exit = -1; Add-Content (Join-Path $out 'runner-error.txt') $_.Exception.Message }
    finally {
        foreach ($k in $savedEnv.Keys) { [Environment]::SetEnvironmentVariable($k, $savedEnv[$k], 'Process') }
        foreach ($a in $added) { Remove-Item $a -ErrorAction SilentlyContinue; Remove-Item "$a.meta" -ErrorAction SilentlyContinue }
        Set-PackageTree $homeTarget
    }
    $lines = @()
    if (Test-Path $log) { $lines = @(Select-String -Path $log -Pattern '^V2LOOK|error CS|EXCEPTION|Exception:|Shader error|Test (passed|failed)' | Select-Object -First 60 | ForEach-Object { $_.Line }) }
    $pngs = @(Get-ChildItem $out -Filter *.png -File -ErrorAction SilentlyContinue | ForEach-Object { $_.Name })
    [ordered]@{
        id = $j.id; issue = $j.issue; status = $(if ($timedOut) { 'timeout' } elseif ($exit -eq 0) { 'ok' } else { 'failed' })
        exitCode = $exit; seconds = [int]((Get-Date) - $t0).TotalSeconds; tree = $j.tree; logLines = $lines; pngs = $pngs
        finished = (Get-Date).ToString('o')
    } | ConvertTo-Json -Depth 4 | Set-Content (Join-Path $out 'result.json') -Encoding utf8
    Move-Item $f.FullName (Join-Path $doneDir $f.Name) -Force
    Write-Host ("unity-jobs: {0} exit {1}{2}, {3} PNG(s) -> {4}" -f $j.id, $exit, $(if ($timedOut) { ' (timeout)' } else { '' }), $pngs.Count, $out)
}

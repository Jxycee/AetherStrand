<#
.SYNOPSIS
  Runs one Unity batch job that Codex queued in its clone (work/unity-jobs/<id>.json) on the one scratch Unity
  project, after the Claude lane has read it and approved its exact content. Results land in work/unity-results/<id>/.

.DESCRIPTION
  Codex's sandbox cannot start Unity (Unity writes outside the clone and the project allows one process at a time),
  so Codex queues jobs and the Claude lane runs them, one per call:

    run-unity-jobs.ps1 -List                     validates every queued job and prints, per job, what it would run
                                                 and its approval hash. Changes nothing.
    run-unity-jobs.ps1 -Only <id> -Approve <sha256>
                                                 runs that one job if its approval still matches.
    run-unity-jobs.ps1 -Recover                  restores the package junction and editor scripts from the recovery
                                                 record a killed run left behind (work/unity-runner.state.json).

  The approval hash binds the job file's bytes and the git tree of the selected checkout's unity-plugin/<package>
  and tools/parity folders as they are on disk (built in a throwaway index, so editing the package or an editor
  script after -List changes the hash). Read the job and the scripts it names before approving: a job runs C# code.

  Job file (JSON object, file name = <id>.json, id = [A-Za-z0-9][A-Za-z0-9_-]{0,63}):
    {
      "id": "aet49-item2-look",
      "issue": "AET-49",
      "kind": "execute",                 // "execute" (-executeMethod) or "editmode" (-runTests -testPlatform EditMode)
      "tree": "codex",                   // package tree under test: "codex" (the clone) or "claude" (this checkout)
      "method": "V2LookRender.Run",      // execute only: Namespace.Class.Method of a static editor method
      "testFilter": "NeutralHeadBindingTests",   // editmode only, optional
      "editorScripts": ["tools/parity/V2LookRender.cs"],   // copied from the tree into the project's Assets/Editor
      "env": { "SC_V2_TAG": "a49i2", "SC_V2_HAIR": "1" },  // SC_* keys only; see value rules below
      "expect": ["*.png"],               // optional: file globs that must appear in the result folder for "ok"
      "timeoutMinutes": 20               // whole number 1..90
    }
  Env rules: keys ^SC_[A-Z0-9_]+$, never SC_PARITY_OUT or SC_PARITY_RIG (the runner sets them: the result folder, -Rig) or a key ending in
  _OUT or _DIR; values at most 512 characters of [A-Za-z0-9_.,;:=+ /-], no '..' segment, not rooted, no drive letter;
  SC_V2_TAG must be [A-Za-z0-9_-]{1,64} (V2LookRender puts it in output file names).

  A run: takes the runner lock (work/.unity-runner.lock) and checks the project's Temp/UnityLockfile is free and no
  Unity process has the project open; checks the package junction points at this checkout (refuses otherwise);
  writes the recovery record; points the junction at the requested tree; copies the editor scripts in (an existing
  file with other content is backed up and restored afterwards; an identical one is left alone); runs Unity with the
  job env set on the Unity process only (this shell's environment is never changed); on timeout or Ctrl+C kills the
  Unity process tree (taskkill /T /F) and waits for it to exit before any cleanup. Cleanup steps run independently
  and each outcome goes into result.json, written atomically (result.json.tmp, then rename). Status "ok" needs exit
  code 0, no "error CS" line in the log, and: editmode, a tests.xml whose test-run result is Passed; execute, every
  "expect" glob matched (default: at least one file other than the runner's own). Invalid jobs get a result.json with
  status "invalid". Every finished or invalid job file moves to work/unity-jobs/done/. A result folder left by a
  killed run is renamed <id>.stale-<time> before the job runs again. Never edits Unity, Hub or system settings.
#>
[CmdletBinding(DefaultParameterSetName = 'List')]
param(
    [Parameter(ParameterSetName = 'List', Mandatory = $true)][switch]$List,
    [Parameter(ParameterSetName = 'Run', Mandatory = $true)][string]$Only,
    [Parameter(ParameterSetName = 'Run', Mandatory = $true)][string]$Approve,
    [Parameter(ParameterSetName = 'Recover', Mandatory = $true)][switch]$Recover,
    [string]$Clone = 'C:\Dev\scratch\AetherStrand-v2-codex',
    [string]$Checkout = '',   # default: this script's checkout (two folders up)
    [string]$Project = 'C:\Dev\scratch\aetherstrand-test',
    [string]$UnityExe = 'C:\Program Files\Unity\Hub\Editor\6000.6.5f1\Editor\Unity.exe',
    [string]$PackageName = 'com.aetherstrand.sculptedhair',
    [string]$Rig = 'C:\Dev\scratch\web_out\rig_studio.json'   # studio rig file V2LookRender reads (runner sets SC_PARITY_RIG)
)

$ErrorActionPreference = 'Stop'
Set-StrictMode -Version Latest

# Expected aborts are thrown as OperationCanceledException (a script class would break $PSScriptRoot in 5.1).
function Fail([string]$why) { throw [System.OperationCanceledException]::new($why) }

# ---------------------------------------------------------------- helpers
function ConvertTo-ArgString([string[]]$argv) {
    $parts = foreach ($a in $argv) {
        if ($a.Length -gt 0 -and $a -notmatch '[\s"]') { $a; continue }
        $sb = New-Object System.Text.StringBuilder
        [void]$sb.Append('"')
        $bs = 0
        foreach ($ch in $a.ToCharArray()) {
            if ($ch -eq [char]'\') { $bs++; continue }
            if ($ch -eq [char]'"') { [void]$sb.Append([char]'\', 2 * $bs + 1); [void]$sb.Append([char]'"'); $bs = 0; continue }
            if ($bs -gt 0) { [void]$sb.Append([char]'\', $bs); $bs = 0 }
            [void]$sb.Append($ch)
        }
        if ($bs -gt 0) { [void]$sb.Append([char]'\', 2 * $bs) }
        [void]$sb.Append('"')
        $sb.ToString()
    }
    return ($parts -join ' ')
}
function Invoke-Git([string]$repo, [string[]]$gitArgs, [hashtable]$envSet = @{}) {
    $psi = New-Object System.Diagnostics.ProcessStartInfo
    $psi.FileName = $script:GitExe
    $psi.Arguments = ConvertTo-ArgString (@('-C', $repo, '-c', 'core.quotepath=off', '--literal-pathspecs') + $gitArgs)
    $psi.WorkingDirectory = $repo
    $psi.UseShellExecute = $false; $psi.CreateNoWindow = $true
    $psi.RedirectStandardOutput = $true; $psi.RedirectStandardError = $true
    $psi.StandardOutputEncoding = New-Object System.Text.UTF8Encoding($false)
    foreach ($k in @($psi.EnvironmentVariables.Keys)) { if ("$k" -like 'GIT_*') { $psi.EnvironmentVariables.Remove("$k") } }
    $psi.EnvironmentVariables['GIT_OPTIONAL_LOCKS'] = '0'
    foreach ($k in $envSet.Keys) { $psi.EnvironmentVariables[$k] = $envSet[$k] }
    $p = [System.Diagnostics.Process]::Start($psi)
    $o = $p.StandardOutput.ReadToEndAsync(); $e = $p.StandardError.ReadToEndAsync()
    $p.WaitForExit()
    if ($p.ExitCode -ne 0) { Fail ("git " + ($gitArgs -join ' ') + " in $repo exited $($p.ExitCode): " + $e.Result.Trim()) }
    return $o.Result.Trim()
}
function Test-Reparse([string]$path) {
    if (-not [System.IO.File]::Exists($path) -and -not [System.IO.Directory]::Exists($path)) { return $false }
    return (([System.IO.File]::GetAttributes($path) -band [System.IO.FileAttributes]::ReparsePoint) -ne 0)
}
function Assert-PlainDir([string]$path) {
    if (-not [System.IO.Directory]::Exists($path)) { Fail "missing folder $path" }
    if (Test-Reparse $path) { Fail "$path is a reparse point" }
}
function Get-Sha256Hex([byte[]]$bytes) {
    $sha = [System.Security.Cryptography.SHA256]::Create()
    try { return (($sha.ComputeHash($bytes) | ForEach-Object { $_.ToString('x2') }) -join '') } finally { $sha.Dispose() }
}
function Write-JsonAtomic([string]$path, $obj) {
    $tmp = "$path.tmp"
    [System.IO.File]::WriteAllText($tmp, ($obj | ConvertTo-Json -Depth 6), (New-Object System.Text.UTF8Encoding($false)))
    if ([System.IO.File]::Exists($path)) { [System.IO.File]::Delete($path) }
    [System.IO.File]::Move($tmp, $path)
}
function Get-FullPath([string]$p) { return [System.IO.Path]::GetFullPath($p).TrimEnd('\') }

$reserved = '\A(con|prn|aux|nul|com[0-9]|lpt[0-9]|conin\$|conout\$)\z'
function Test-JobId([string]$id) { return ($id -cmatch '\A[A-Za-z0-9][A-Za-z0-9_-]{0,63}\z' -and $id -notmatch $reserved) }

# Validates a parsed job; returns @{ ok; error; job }. Never throws for bad content.
function Test-Job($j, [string]$name) {
    $errs = New-Object System.Collections.Generic.List[string]
    if ($j -isnot [System.Management.Automation.PSCustomObject]) { return @{ ok = $false; error = 'the file is not a JSON object' } }
    $props = @{}
    foreach ($p in $j.PSObject.Properties) { $props[$p.Name] = $p.Value }
    $known = @('id', 'issue', 'kind', 'tree', 'method', 'testFilter', 'editorScripts', 'env', 'expect', 'timeoutMinutes')
    foreach ($k in $props.Keys) { if ($known -cnotcontains $k) { $errs.Add("unknown field '$k'") } }
    # Read fields straight from the hashtable: a function return would unroll a one-element array into a scalar.
    $id = $props['id']; $kind = $props['kind']; $tree = $props['tree']; $method = $props['method']; $filter = $props['testFilter']; $issue = $props['issue']
    if ($id -isnot [string] -or -not (Test-JobId $id)) { $errs.Add('id must match [A-Za-z0-9][A-Za-z0-9_-]{0,63}') }
    elseif ($id -cne $name) { $errs.Add("id '$id' differs from the file name '$name'") }
    if ($null -ne $issue -and ($issue -isnot [string] -or $issue -notmatch '\A[A-Z]+-[0-9]{1,6}\z')) { $errs.Add('issue must look like AET-49') }
    if ($kind -isnot [string] -or @('execute', 'editmode') -cnotcontains $kind) { $errs.Add('kind must be execute or editmode') }
    if ($tree -isnot [string] -or @('codex', 'claude') -cnotcontains $tree) { $errs.Add('tree must be codex or claude') }
    if ($kind -ceq 'execute') {
        if ($method -isnot [string] -or $method -notmatch '\A[A-Za-z_][A-Za-z0-9_]*(\.[A-Za-z_][A-Za-z0-9_]*)+\z') { $errs.Add('method must be Class.Method') }
        if ($null -ne $filter) { $errs.Add('testFilter is for editmode jobs') }
    }
    elseif ($kind -ceq 'editmode') {
        if ($null -ne $method) { $errs.Add('method is for execute jobs') }
        if ($null -ne $filter -and ($filter -isnot [string] -or $filter -notmatch '\A[A-Za-z0-9_][A-Za-z0-9_.;|]{0,255}\z')) { $errs.Add('testFilter must be [A-Za-z0-9_][A-Za-z0-9_.;|]*') }
    }
    $scripts = New-Object System.Collections.Generic.List[string]
    $rawScripts = $props['editorScripts']
    if ($null -ne $rawScripts) {
        if ($rawScripts -isnot [object[]]) { $errs.Add('editorScripts must be an array') }
        else {
            foreach ($s in $rawScripts) {
                if ($s -isnot [string] -or $s -cnotmatch '\Atools/parity/[A-Za-z0-9_][A-Za-z0-9_-]{0,63}\.cs\z') { $errs.Add("editor script not allowed: $s") }
                elseif ($scripts -ccontains $s) { $errs.Add("editor script listed twice: $s") }
                else { $scripts.Add($s) }
            }
        }
    }
    $envMap = [ordered]@{}
    $rawEnv = $props['env']
    if ($null -ne $rawEnv) {
        if ($rawEnv -isnot [System.Management.Automation.PSCustomObject]) { $errs.Add('env must be an object') }
        else {
            foreach ($p in $rawEnv.PSObject.Properties) {
                $k = $p.Name; $v = $p.Value
                if ($k -cnotmatch '\ASC_[A-Z0-9_]{1,60}\z') { $errs.Add("env key not allowed: $k"); continue }
                if ($k -ceq 'SC_PARITY_OUT' -or $k -ceq 'SC_PARITY_RIG' -or $k -match '_(OUT|DIR)\z') { $errs.Add("env key $k is reserved for the runner"); continue }
                if ($v -isnot [string]) { $errs.Add("env $k must be a string"); continue }
                if ($v -cnotmatch '\A[A-Za-z0-9_.,;:=+ /-]{0,512}\z' -or $v -match '(\A|[/;=,])\.\.(/|\z|[;,])' -or $v.StartsWith('/') -or $v -match '(\A|[;=,])[A-Za-z]:') {
                    $errs.Add("env $k value not allowed: '$v'"); continue
                }
                if ($k -ceq 'SC_V2_TAG' -and $v -cnotmatch '\A[A-Za-z0-9_-]{1,64}\z') { $errs.Add('SC_V2_TAG must be [A-Za-z0-9_-]{1,64}'); continue }
                $envMap[$k] = $v
            }
        }
    }
    $expect = New-Object System.Collections.Generic.List[string]
    $rawExpect = $props['expect']
    if ($null -ne $rawExpect) {
        if ($rawExpect -isnot [object[]]) { $errs.Add('expect must be an array') }
        else { foreach ($g in $rawExpect) { if ($g -isnot [string] -or $g -cnotmatch '\A[A-Za-z0-9_.*-]{1,64}\z') { $errs.Add("expect glob not allowed: $g") } else { $expect.Add($g) } } }
    }
    $t = 20
    $rawT = $props['timeoutMinutes']
    if ($null -ne $rawT) {
        if (($rawT -is [int] -or $rawT -is [long]) -and $rawT -ge 1 -and $rawT -le 90) { $t = [int]$rawT }
        else { $errs.Add('timeoutMinutes must be a whole number 1..90') }
    }
    if ($errs.Count -gt 0) { return @{ ok = $false; error = ($errs -join '; ') } }
    return @{ ok = $true; job = @{ id = $id; issue = "$issue"; kind = $kind; tree = $tree; method = $method; testFilter = $filter
                editorScripts = $scripts.ToArray(); env = $envMap; expect = $expect.ToArray(); timeout = $t } }
}

function Read-JobFile([System.IO.FileInfo]$f) {
    $name = $f.BaseName
    if (-not (Test-JobId $name)) { return @{ ok = $false; error = "file name '$($f.Name)' is not a valid job id"; name = $name } }
    if (($f.Attributes -band [System.IO.FileAttributes]::ReparsePoint) -ne 0) { return @{ ok = $false; error = 'job file is a reparse point'; name = $name } }
    $bytes = [System.IO.File]::ReadAllBytes($f.FullName)
    try {
        $text = (New-Object System.Text.UTF8Encoding($false, $true)).GetString($bytes)
        $j = $text | ConvertFrom-Json
    }
    catch { return @{ ok = $false; error = "not valid UTF-8 JSON: $($_.Exception.Message)"; name = $name } }
    $r = Test-Job $j $name
    $r['name'] = $name
    $r['bytes'] = $bytes
    return $r
}

# Approval: job bytes + the git tree of the package and tools/parity in the selected checkout, as on disk.
function Get-Approval($r) {
    $root = $script:Trees[$r.job.tree]
    $idx = Join-Path $script:TempDir ("index-" + [guid]::NewGuid().ToString('N'))
    $ix = @{ GIT_INDEX_FILE = $idx }
    Invoke-Git $root @('read-tree', 'HEAD') $ix | Out-Null
    Invoke-Git $root @('add', '-A', '--', "unity-plugin/$PackageName", 'tools/parity') $ix | Out-Null
    $treeSha = Invoke-Git $root @('write-tree') $ix
    Remove-Item -LiteralPath $idx -Force -ErrorAction SilentlyContinue
    $bind = "aetherstrand-unity-job v1`njob-sha256 $(Get-Sha256Hex $r.bytes)`ntree $($r.job.tree) $treeSha`n"
    return @{ approval = (Get-Sha256Hex ([System.Text.Encoding]::UTF8.GetBytes($bind))); treeSha = $treeSha }
}

# ---- junction
function Get-JunctionTarget([string]$path) {
    if (-not (Test-Path -LiteralPath $path)) {
        # Test-Path follows the link; a dangling junction still exists as a directory entry.
        if (-not [System.IO.Directory]::Exists($path) -and -not (Test-Reparse $path)) { return $null }
    }
    $item = Get-Item -LiteralPath $path -Force
    if ($item.LinkType -ne 'Junction') { Fail "$path exists but is not a junction (LinkType '$($item.LinkType)'); not touching it" }
    $t = $item.Target
    if ($t -is [array]) { $t = $t[0] }
    return (Get-FullPath ($t -replace '^\\\\\?\\', ''))
}
function Set-Junction([string]$path, [string]$target) {
    $cur = $null
    if ([System.IO.Directory]::Exists($path) -or (Test-Reparse $path)) { $cur = Get-JunctionTarget $path }
    if ($cur -and $cur -ieq (Get-FullPath $target)) { return }
    if ($cur) { [System.IO.Directory]::Delete($path) }   # removes the link only, never the target's files
    New-Item -ItemType Junction -Path $path -Target $target | Out-Null
    $now = Get-JunctionTarget $path
    if ($now -ine (Get-FullPath $target)) { Fail "junction $path points at '$now' after setting it to '$target'" }
}

# ---- Unity process and lock
function Get-ProjectUnity {
    $pp = [regex]::Escape($script:ProjectFull) -replace '\\\\', '[\\/]'
    return @(Get-CimInstance Win32_Process -Filter "Name='Unity.exe'" | Where-Object { $_.CommandLine -and $_.CommandLine -match $pp })
}
function Test-UnityLockFree {
    $lf = Join-Path $script:ProjectFull 'Temp\UnityLockfile'
    if (-not [System.IO.File]::Exists($lf)) { return $true }
    try { $s = [System.IO.File]::Open($lf, 'Open', 'ReadWrite', 'None'); $s.Dispose(); return $true } catch { return $false }
}
function Stop-ProcessTree([System.Diagnostics.Process]$p) {
    if ($null -eq $p -or $p.HasExited) { return 'not running' }
    & taskkill.exe /PID $p.Id /T /F 2>&1 | Out-Null
    if (-not $p.WaitForExit(120000)) { return "still running after taskkill (pid $($p.Id))" }
    return "killed (pid $($p.Id))"
}

# ---- recovery record
function Save-State($state) { Write-JsonAtomic $script:StateFile $state }
function Invoke-Restore($state) {
    $out = [ordered]@{}
    try { Set-Junction $script:Junction $state.homeTarget; $out.junction = 'restored' } catch { $out.junction = "FAILED: $($_.Exception.Message)" }
    $files = New-Object System.Collections.Generic.List[string]
    foreach ($e in @($state.scripts)) {
        try {
            if ($e.backup) { [System.IO.File]::Copy($e.backup, $e.dest, $true); $files.Add("restored $($e.dest)") }
            else {
                if ([System.IO.File]::Exists($e.dest)) { [System.IO.File]::Delete($e.dest) }
                if (-not $e.hadMeta -and [System.IO.File]::Exists("$($e.dest).meta")) { [System.IO.File]::Delete("$($e.dest).meta") }
                $files.Add("removed $($e.dest)")
            }
        }
        catch { $files.Add("FAILED $($e.dest): $($_.Exception.Message)") }
    }
    $out.scripts = $files.ToArray()
    return $out
}

# ---------------------------------------------------------------- main
$exitCode = 0
$runnerLock = $null
$script:TempDir = $null
try {
    if (-not $Checkout) { $Checkout = Join-Path (Split-Path -Parent $MyInvocation.MyCommand.Path) '..\..' }
    $Clone = Get-FullPath $Clone; $Checkout = Get-FullPath $Checkout; $script:ProjectFull = Get-FullPath $Project; $script:RigFull = Get-FullPath $Rig
    $work = Join-Path $Clone 'work'
    $jobsDir = Join-Path $work 'unity-jobs'
    $resultsDir = Join-Path $work 'unity-results'
    $doneDir = Join-Path $jobsDir 'done'
    $editorDir = Join-Path $script:ProjectFull 'Assets\Editor'
    $script:Junction = Join-Path $script:ProjectFull "Packages\$PackageName"
    $script:StateFile = Join-Path $work 'unity-runner.state.json'
    $script:Trees = @{ codex = $Clone; claude = $Checkout }
    $pkgRel = "unity-plugin\$PackageName"
    $homeTarget = Join-Path $Checkout $pkgRel
    $script:GitExe = (Get-Command git.exe -CommandType Application -ErrorAction Stop | Select-Object -First 1).Source
    $script:TempDir = Join-Path ([System.IO.Path]::GetTempPath()) ("aetherstrand-unity-" + [guid]::NewGuid().ToString('N'))
    New-Item -ItemType Directory -Path $script:TempDir -Force | Out-Null

    Assert-PlainDir $work
    if (-not [System.IO.Directory]::Exists($jobsDir)) { Write-Host "unity-jobs: no queue at $jobsDir"; return }
    Assert-PlainDir $jobsDir
    foreach ($d in @($resultsDir, $doneDir)) { if (-not [System.IO.Directory]::Exists($d)) { New-Item -ItemType Directory -Path $d | Out-Null }; Assert-PlainDir $d }

    $jobFiles = @(Get-ChildItem -LiteralPath $jobsDir -File -Force | Where-Object { $_.Extension -ceq '.json' } | Sort-Object Name)

    if ($List) {
        if ($jobFiles.Count -eq 0) { Write-Host 'unity-jobs: nothing queued' }
        foreach ($f in $jobFiles) {
            $r = Read-JobFile $f
            if (-not $r.ok) { Write-Host ("  {0}: INVALID - {1}" -f $f.Name, $r.error); continue }
            $j = $r.job
            $a = Get-Approval $r
            $what = $(if ($j.kind -ceq 'execute') { "execute $($j.method)" } else { "editmode $($j.testFilter)" })
            Write-Host ("  {0} ({1}): {2} on the {3} tree (tree {4}), {5} min" -f $j.id, $j.issue, $what, $j.tree, $a.treeSha.Substring(0, 12), $j.timeout)
            Write-Host ("      scripts: {0}" -f (($j.editorScripts) -join ', '))
            Write-Host ("      env: {0}" -f (($j.env.Keys | ForEach-Object { "$_=$($j.env[$_])" }) -join ' '))
            if ($j.expect.Count) { Write-Host ("      expect: {0}" -f ($j.expect -join ', ')) }
            Write-Host ("      approve: run-unity-jobs.ps1 -Only {0} -Approve {1}" -f $j.id, $a.approval)
        }
        return
    }

    try { $runnerLock = [System.IO.File]::Open((Join-Path $work '.unity-runner.lock'), 'OpenOrCreate', 'ReadWrite', 'None') }
    catch { Fail 'another run-unity-jobs.ps1 holds the runner lock' }

    if ($Recover) {
        if (-not [System.IO.File]::Exists($script:StateFile)) { Write-Host 'unity-jobs: no recovery record; nothing to do'; return }
        if (@(Get-ProjectUnity).Count -gt 0 -or -not (Test-UnityLockFree)) { Fail 'Unity still has the project open; close it first' }
        $state = Get-Content -LiteralPath $script:StateFile -Raw | ConvertFrom-Json
        $res = Invoke-Restore $state
        $res | ConvertTo-Json -Depth 4 | Write-Host
        if (($res.junction -like 'FAILED*') -or @($res.scripts | Where-Object { $_ -like 'FAILED*' }).Count) { Fail 'recovery incomplete; see above' }
        [System.IO.File]::Delete($script:StateFile)
        Write-Host 'unity-jobs: recovered'
        return
    }

    # ---- run one job
    if ([System.IO.File]::Exists($script:StateFile)) { Fail "a previous run left $script:StateFile; run -Recover first" }
    if (-not (Test-JobId $Only)) { Fail "'$Only' is not a valid job id" }
    $f = $jobFiles | Where-Object { $_.BaseName -ceq $Only } | Select-Object -First 1
    if (-not $f) { Fail "no queued job $Only.json in $jobsDir" }
    $r = Read-JobFile $f
    $out = Join-Path $resultsDir $Only
    if ([System.IO.Directory]::Exists($out)) {
        $stale = "$out.stale-" + (Get-Date).ToString('yyyyMMdd-HHmmss')
        Move-Item -LiteralPath $out -Destination $stale
        Write-Host "unity-jobs: moved an old result folder to $stale"
    }
    New-Item -ItemType Directory -Path $out | Out-Null
    if (-not $r.ok) {
        Write-JsonAtomic (Join-Path $out 'result.json') ([ordered]@{ id = $Only; status = 'invalid'; error = $r.error; finished = (Get-Date).ToString('o') })
        Move-Item -LiteralPath $f.FullName -Destination (Join-Path $doneDir $f.Name) -Force
        Fail "job $Only is invalid: $($r.error)"
    }
    $j = $r.job
    $a = Get-Approval $r
    if ($a.approval -ne $Approve.Trim().ToLowerInvariant()) {
        [System.IO.Directory]::Delete($out)
        Fail "job $Only or its tree changed since -List (approval now $($a.approval)); list it again and re-read it"
    }

    if (-not [System.IO.File]::Exists($UnityExe)) { Fail "no Unity at $UnityExe" }
    if (@(Get-ProjectUnity).Count -gt 0) { Fail 'a Unity process has the project open' }
    if (-not (Test-UnityLockFree)) { Fail "$($script:ProjectFull)\Temp\UnityLockfile is held (Unity open on the project)" }
    Assert-PlainDir $editorDir
    $treeRoot = $script:Trees[$j.tree]
    $pkgDir = Join-Path $treeRoot $pkgRel
    foreach ($pd in @($homeTarget, $pkgDir)) { Assert-PlainDir $pd; if (-not [System.IO.File]::Exists((Join-Path $pd 'package.json'))) { Fail "no package.json in $pd" } }
    $cur = Get-JunctionTarget $script:Junction
    if ($cur -ine (Get-FullPath $homeTarget)) { Fail "the package junction points at '$cur', expected this checkout ($homeTarget); fix it by hand first" }

    # Plan the editor-script copies before touching anything.
    $plan = New-Object System.Collections.Generic.List[object]
    foreach ($s in $j.editorScripts) {
        $src = Join-Path $treeRoot ($s -replace '/', '\')
        if (-not [System.IO.File]::Exists($src) -or (Test-Reparse $src)) { Fail "editor script missing or a reparse point in the $($j.tree) tree: $s" }
        $dst = Join-Path $editorDir (Split-Path $src -Leaf)
        if (Test-Reparse $dst) { Fail "$dst is a reparse point" }
        $srcBytes = [System.IO.File]::ReadAllBytes($src)
        if ([System.IO.File]::Exists($dst)) {
            if ((Get-Sha256Hex ([System.IO.File]::ReadAllBytes($dst))) -eq (Get-Sha256Hex $srcBytes)) { continue }   # identical: leave alone
            $bakDurable = Join-Path $work ("unity-runner-backup\" + (Split-Path $dst -Leaf))
            $plan.Add(@{ src = $src; dest = $dst; backup = $bakDurable; hadMeta = [System.IO.File]::Exists("$dst.meta") })
        }
        else { $plan.Add(@{ src = $src; dest = $dst; backup = $null; hadMeta = [System.IO.File]::Exists("$dst.meta") }) }
    }

    $state = [ordered]@{ job = $Only; started = (Get-Date).ToString('o'); homeTarget = $homeTarget; scripts = @($plan | ForEach-Object { [ordered]@{ dest = $_.dest; backup = $_.backup; hadMeta = $_.hadMeta } }) }
    $t0 = Get-Date
    $proc = $null; $timedOut = $false; $exit = $null; $runErr = $null
    $cleanup = [ordered]@{}
    $log = Join-Path $out 'unity.log'
    try {
        # Backups first (durable, inside the clone's work/ folder), then the recovery record, then the changes.
        foreach ($e in $plan) {
            if ($e.backup) { New-Item -ItemType Directory -Force -Path (Split-Path $e.backup) | Out-Null; [System.IO.File]::Copy($e.dest, $e.backup, $true) }
        }
        Save-State $state
        Set-Junction $script:Junction $pkgDir
        foreach ($e in $plan) { [System.IO.File]::Copy($e.src, $e.dest, $true) }

        $argv = @('-batchmode', '-projectPath', $script:ProjectFull, '-logFile', $log)
        if ($j.kind -ceq 'execute') { $argv += @('-executeMethod', $j.method, '-quit') }
        else {
            $argv += @('-runTests', '-testPlatform', 'EditMode', '-testResults', (Join-Path $out 'tests.xml'))
            if ($j.testFilter) { $argv += @('-testFilter', $j.testFilter) }
        }
        $psi = New-Object System.Diagnostics.ProcessStartInfo
        $psi.FileName = $UnityExe
        $psi.Arguments = ConvertTo-ArgString $argv
        $psi.UseShellExecute = $false
        $psi.WorkingDirectory = $script:ProjectFull
        foreach ($k in @($psi.EnvironmentVariables.Keys)) { if ("$k" -like 'SC_*') { $psi.EnvironmentVariables.Remove("$k") } }
        foreach ($k in $j.env.Keys) { $psi.EnvironmentVariables[$k] = $j.env[$k] }
        $psi.EnvironmentVariables['SC_PARITY_OUT'] = $out
        $psi.EnvironmentVariables['SC_PARITY_RIG'] = $script:RigFull
        Write-Host "unity-jobs: $($j.id) ($($j.issue)) running on the $($j.tree) tree, timeout $($j.timeout) min"
        $proc = [System.Diagnostics.Process]::Start($psi)
        if (-not $proc.WaitForExit($j.timeout * 60 * 1000)) { $timedOut = $true; $cleanup.kill = Stop-ProcessTree $proc }
        if ($proc.HasExited) { $exit = $proc.ExitCode }
    }
    catch { $runErr = $_.Exception.Message }
    finally {
        # Ctrl+C or an error while Unity runs: stop it before restoring anything it may be reading.
        if ($proc -and -not $proc.HasExited) { $cleanup.kill = Stop-ProcessTree $proc }
        $live = $(if ($proc -and -not $proc.HasExited) { $true } else { $false })
        if ($live) { $cleanup.restore = 'SKIPPED: Unity still running; run -Recover after it exits' }
        else {
            $res = Invoke-Restore $state
            $cleanup.junction = $res.junction
            $cleanup.scripts = $res.scripts
            $ok = ($res.junction -notlike 'FAILED*') -and (@($res.scripts | Where-Object { $_ -like 'FAILED*' }).Count -eq 0)
            if ($ok) {
                try { [System.IO.File]::Delete($script:StateFile); $cleanup.stateFile = 'removed' } catch { $cleanup.stateFile = "FAILED: $($_.Exception.Message)" }
                foreach ($e in $plan) { if ($e.backup) { try { [System.IO.File]::Delete($e.backup) } catch { } } }
            }
            else { $cleanup.stateFile = 'kept for -Recover' }
        }
    }

    # ---- outcome
    $lines = @(); $csErr = $false
    try {
        if ([System.IO.File]::Exists($log)) {
            $lines = @(Select-String -LiteralPath $log -Pattern '^V2LOOK|error CS|EXCEPTION|Exception:|Shader error|Test (passed|failed)' | Select-Object -First 60 | ForEach-Object { $_.Line })
            $csErr = [bool](Select-String -LiteralPath $log -Pattern 'error CS[0-9]+' -Quiet)
        }
    }
    catch { $lines = @("log read failed: $($_.Exception.Message)") }
    $runnerFiles = @('unity.log', 'result.json', 'result.json.tmp', 'tests.xml')
    $produced = @(Get-ChildItem -LiteralPath $out -File -Recurse -ErrorAction SilentlyContinue | Where-Object { $runnerFiles -notcontains $_.Name } | ForEach-Object { $_.FullName.Substring($out.Length + 1) })
    $why = New-Object System.Collections.Generic.List[string]
    if ($runErr) { $why.Add("runner error: $runErr") }
    if ($timedOut) { $why.Add('timed out') }
    if ($null -eq $exit) { $why.Add('no exit code') } elseif ($exit -ne 0) { $why.Add("exit code $exit") }
    if ($csErr) { $why.Add('compile errors in the log') }
    if ($j.kind -ceq 'editmode') {
        $tx = Join-Path $out 'tests.xml'
        if (-not [System.IO.File]::Exists($tx)) { $why.Add('no tests.xml') }
        else {
            try { $run = ([xml](Get-Content -LiteralPath $tx -Raw)).'test-run'; if ("$($run.result)" -notlike 'Passed*') { $why.Add("test-run result '$($run.result)' (passed $($run.passed), failed $($run.failed))") } }
            catch { $why.Add("tests.xml unreadable: $($_.Exception.Message)") }
        }
    }
    elseif ($j.expect.Count -gt 0) {
        foreach ($g in $j.expect) { if (@(Get-ChildItem -LiteralPath $out -File -Filter $g -ErrorAction SilentlyContinue).Count -eq 0) { $why.Add("no file matching $g") } }
    }
    elseif ($produced.Count -eq 0) { $why.Add('the job wrote no files') }
    foreach ($k in $cleanup.Keys) { foreach ($v in @($cleanup[$k])) { if ("$v" -like 'FAILED*' -or "$v" -like 'SKIPPED*' -or "$v" -like 'still running*') { $why.Add("cleanup ${k}: $v") } } }
    $status = $(if ($timedOut) { 'timeout' } elseif ($why.Count -eq 0) { 'ok' } else { 'failed' })
    Write-JsonAtomic (Join-Path $out 'result.json') ([ordered]@{
            id = $j.id; issue = $j.issue; status = $status; reasons = $why.ToArray(); exitCode = $exit
            seconds = [int]((Get-Date) - $t0).TotalSeconds; tree = $j.tree; treeSha = $a.treeSha; approval = $a.approval
            files = $produced; logLines = $lines; cleanup = $cleanup; finished = (Get-Date).ToString('o')
        })
    Move-Item -LiteralPath $f.FullName -Destination (Join-Path $doneDir $f.Name) -Force
    Write-Host ("unity-jobs: {0} {1}{2}, {3} file(s) -> {4}" -f $j.id, $status, $(if ($why.Count) { ' (' + ($why -join '; ') + ')' } else { '' }), $produced.Count, $out)
    if ($status -ne 'ok') { $exitCode = 3 }
}
catch [System.OperationCanceledException] {
    Write-Host "unity-jobs: ABORT - $($_.Exception.Message)" -ForegroundColor Red
    $exitCode = 1
}
catch {
    Write-Host "unity-jobs: unexpected error - $($_.Exception.Message)" -ForegroundColor Red
    $exitCode = 2
}
finally {
    if ($runnerLock) { $runnerLock.Dispose() }
    if ($script:TempDir -and (Test-Path -LiteralPath $script:TempDir)) { Remove-Item -LiteralPath $script:TempDir -Recurse -Force -ErrorAction SilentlyContinue }
}
exit $exitCode

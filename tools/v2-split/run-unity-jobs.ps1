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
                                                 record a killed run left behind (<project>/.aetherstrand-runner/state.json).
    run-unity-jobs.ps1 -Archive <file name>      moves one queued file (for example one whose name is not a valid job
                                                 id, so -Only cannot select it) to work/unity-jobs/done/.

  The approval hash binds: the job file's bytes; the git tree of the selected checkout's unity-plugin/<package> and
  tools/parity folders as they are on disk (built in a throwaway index, so editing the package or an editor script
  after -List changes the hash; git-ignored files are not in the tree); the package name; the project path; and the
  rig file's path and bytes; and the project's own code, which Unity compiles with the job (every .cs, .asmdef,
  .asmref, .shader, .hlsl, .cginc, .compute, .rsp and .dll under Assets and the embedded packages, plus each
  package.json and Packages/manifest.json and packages-lock.json, minus the editor scripts the job replaces and the
  package junction). The project's code is hashed again just before Unity starts. Read the job and the scripts it
  names before approving: a job runs C# code.

  Unity only ever sees the approved bytes: the run exports that exact tree from the git object store (blob bytes,
  no filters or attributes) into a snapshot folder under <project>/.aetherstrand-runner/snapshot/, points the
  package junction at the snapshot's package folder, copies the editor scripts from the snapshot, and hands Unity a
  copy of the rig bytes it hashed. Files added to the live tree after approval, ignored files and later edits never
  reach Unity.

  Job file (JSON object, file name = <id>.json, id = [A-Za-z0-9][A-Za-z0-9_-]{0,63}; UTF-8, a BOM is allowed):
    {
      "id": "aet49-item2-look",
      "issue": "AET-49",
      "kind": "execute",                 // "execute" (-executeMethod) or "editmode" (-runTests -testPlatform EditMode)
      "tree": "codex",                   // package tree under test: "codex" (the clone) or "claude" (this checkout)
      "method": "V2LookRender.Run",      // execute only: Namespace.Class.Method of a static editor method
      "testFilter": "NeutralHeadBindingTests",   // editmode only, optional
      "editorScripts": ["tools/parity/V2LookRender.cs", "tools/parity/ParityRender.cs"],
                                         // copied from the snapshot into the project's Assets/Editor; list every
                                         // tools/parity script the job calls (V2LookRender calls ParityRender)
      "env": { "SC_V2_TAG": "a49i2", "SC_V2_HAIR": "1" },  // SC_* keys only; see value rules below
      "expect": ["*.png"],               // optional: file globs that must match a job-written file for "ok"
      "timeoutMinutes": 20               // whole number 1..90
    }
  Env rules: keys ^SC_[A-Z0-9_]+$, never SC_PARITY_OUT or SC_PARITY_RIG (the runner sets them: the result folder, the
  rig copy) or a key ending in _OUT or _DIR; values at most 512 characters of [A-Za-z0-9_.,;:=+ /#-], no '..'
  segment, not rooted, no drive letter, and a value holding '/' must start with Packages/<package>/ (so a path such
  as SC_V2_PRESET reads the approved snapshot, never a live project file); SC_V2_TAG must be [A-Za-z0-9_-]{1,64}
  (V2LookRender puts it in file names).

  A run: takes the clone's queue lock (work/.unity-runner.lock, also taken by -Archive, so two runs never share a
  queue entry or result folder) and the project's runner lock (<project>/.aetherstrand-runner/runner.lock, so two
  clones cannot drive the same project at once) and checks the project's Temp/UnityLockfile is free and no Unity process has the project
  open; checks the package junction points at this checkout (refuses otherwise); exports the snapshot; writes the
  recovery record (in the project folder, outside the clone Codex writes to); points the junction at the snapshot;
  copies the editor scripts in (an existing file with other content is backed up and restored afterwards, and a
  .meta Unity creates for it is removed again; an identical one is left alone, and a .meta Unity creates for it is
  removed too); runs Unity with the job env set on
  the Unity process only (this shell's environment is never changed); on timeout or Ctrl+C kills the Unity process
  tree (taskkill /T /F) and waits for it to exit before any cleanup. A backup that cannot be made stops the run
  before the recovery record or any project change, and then nothing is restored. Cleanup steps run independently and each
  outcome goes into result.json, written atomically. Backups and the snapshot are deleted only after the recovery
  record is gone. Status "ok" needs exit code 0, no "error CS" line in the log, and: editmode, a tests.xml whose
  test-run result is Passed; execute, every "expect" glob matching a file other than the runner's own (default: at
  least one such file). A run interrupted before Unity finished writes status "interrupted" and leaves the job
  queued. Invalid jobs get a result.json with status "invalid". Every finished or invalid job file moves to
  work/unity-jobs/done/. A result folder left by an earlier run is renamed <id>.stale-<time> before the job runs
  again. Every folder the runner reads or writes is checked for reparse points along its whole path. Never edits
  Unity, Hub or system settings. Not covered: an Editor someone opens on the project by hand during a run (the
  runner checks once before it starts Unity; Unity's own project lock then refuses a second Editor).
#>
[CmdletBinding(DefaultParameterSetName = 'List')]
param(
    [Parameter(ParameterSetName = 'List', Mandatory = $true)][switch]$List,
    [Parameter(ParameterSetName = 'Run', Mandatory = $true)][string]$Only,
    [Parameter(ParameterSetName = 'Run', Mandatory = $true)][string]$Approve,
    [Parameter(ParameterSetName = 'Recover', Mandatory = $true)][switch]$Recover,
    [Parameter(ParameterSetName = 'Archive', Mandatory = $true)][string]$Archive,
    [string]$Clone = 'C:\Dev\scratch\AetherStrand-v2-codex',
    [string]$Checkout = '',   # default: this script's checkout (two folders up)
    [string]$Project = 'C:\Dev\scratch\aetherstrand-test',
    [string]$UnityExe = 'C:\Program Files\Unity\Hub\Editor\6000.6.5f1\Editor\Unity.exe',
    [string]$PackageName = 'com.aetherstrand.sculptedhair',
    [string]$Rig = 'C:\Dev\scratch\web_out\rig_studio.json'   # studio rig file V2LookRender reads (runner passes a hashed copy)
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
function New-GitPsi([string]$repo, [string[]]$gitArgs, [hashtable]$envSet) {
    $psi = New-Object System.Diagnostics.ProcessStartInfo
    $psi.FileName = $script:GitExe
    $psi.Arguments = ConvertTo-ArgString (@('-C', $repo, '-c', 'core.quotepath=off', '--literal-pathspecs') + $gitArgs)
    $psi.WorkingDirectory = $repo
    $psi.UseShellExecute = $false; $psi.CreateNoWindow = $true
    $psi.RedirectStandardOutput = $true; $psi.RedirectStandardError = $true
    foreach ($k in @($psi.EnvironmentVariables.Keys)) { if ("$k" -like 'GIT_*') { $psi.EnvironmentVariables.Remove("$k") } }
    $psi.EnvironmentVariables['GIT_OPTIONAL_LOCKS'] = '0'
    $psi.EnvironmentVariables['GIT_NO_REPLACE_OBJECTS'] = '1'   # replacement refs must not change what a tree id lists
    if ($envSet) { foreach ($k in $envSet.Keys) { $psi.EnvironmentVariables[$k] = $envSet[$k] } }
    return $psi
}
function Invoke-Git([string]$repo, [string[]]$gitArgs, [hashtable]$envSet = @{}) {
    $psi = New-GitPsi $repo $gitArgs $envSet
    $psi.StandardOutputEncoding = New-Object System.Text.UTF8Encoding($false)
    $p = [System.Diagnostics.Process]::Start($psi)
    $o = $p.StandardOutput.ReadToEndAsync(); $e = $p.StandardError.ReadToEndAsync()
    $p.WaitForExit()
    if ($p.ExitCode -ne 0) { Fail ("git " + ($gitArgs -join ' ') + " in $repo exited $($p.ExitCode): " + $e.Result.Trim()) }
    return $o.Result.Trim()
}
# Raw bytes of one blob straight from the object store (cat-file applies no filters or attributes), checked
# against its git object id. One process per blob: no stdin, so no encoding preamble can reach git.
function Get-GitBlob([string]$repo, [string]$sha) {
    $psi = New-GitPsi $repo @('cat-file', 'blob', $sha) @{}
    $p = [System.Diagnostics.Process]::Start($psi)
    $ms = New-Object System.IO.MemoryStream
    $copy = $p.StandardOutput.BaseStream.CopyToAsync($ms)
    $e = $p.StandardError.ReadToEndAsync()
    $copy.Wait(); $p.WaitForExit()
    if ($p.ExitCode -ne 0) { Fail "git cat-file blob $sha in $repo exited $($p.ExitCode): $($e.Result.Trim())" }
    $bytes = $ms.ToArray()
    $head = [System.Text.Encoding]::ASCII.GetBytes("blob $($bytes.Length)")
    $obj = New-Object byte[] ($head.Length + 1 + $bytes.Length)
    [System.Array]::Copy($head, 0, $obj, 0, $head.Length)
    [System.Array]::Copy($bytes, 0, $obj, $head.Length + 1, $bytes.Length)
    $hasher = $(if ($sha.Length -eq 64) { [System.Security.Cryptography.SHA256]::Create() } else { [System.Security.Cryptography.SHA1]::Create() })
    try { $got = (($hasher.ComputeHash($obj) | ForEach-Object { $_.ToString('x2') }) -join '') } finally { $hasher.Dispose() }
    if ($got -cne $sha) { Fail "blob $sha read back as $got" }
    return ,$bytes
}
function Test-Reparse([string]$path) {
    if (-not [System.IO.File]::Exists($path) -and -not [System.IO.Directory]::Exists($path)) { return $false }
    return (([System.IO.File]::GetAttributes($path) -band [System.IO.FileAttributes]::ReparsePoint) -ne 0)
}
# Fails if the path or any existing folder above it (short of the drive root) is a junction, symlink or other reparse point.
function Assert-NoReparseChain([string]$path) {
    $p = [System.IO.Path]::GetFullPath($path)
    while ($true) {
        $parent = [System.IO.Path]::GetDirectoryName($p)
        if (-not $parent) { break }   # $p is the drive root
        if (Test-Reparse $p) { Fail "$p is a reparse point (on the path of $path)" }
        $p = $parent
    }
}
function Assert-PlainDir([string]$path) {
    if (-not [System.IO.Directory]::Exists($path)) { Fail "missing folder $path" }
    Assert-NoReparseChain $path
}
function Get-Sha256Hex([byte[]]$bytes) {
    $sha = [System.Security.Cryptography.SHA256]::Create()
    try { return (($sha.ComputeHash($bytes) | ForEach-Object { $_.ToString('x2') }) -join '') } finally { $sha.Dispose() }
}
function Write-JsonAtomic([string]$path, $obj) {
    $tmp = "$path.tmp"
    [System.IO.File]::WriteAllText($tmp, ($obj | ConvertTo-Json -Depth 6), (New-Object System.Text.UTF8Encoding($false)))
    if ([System.IO.File]::Exists($path)) { [System.IO.File]::Replace($tmp, $path, [NullString]::Value) }
    else { [System.IO.File]::Move($tmp, $path) }
}
function Get-FullPath([string]$p) { return [System.IO.Path]::GetFullPath($p).TrimEnd('\') }
function Remove-PlainTree([string]$path) {
    # Only folders this runner made hold plain files; refuse to recurse into anything that links elsewhere.
    if (-not [System.IO.Directory]::Exists($path)) { return }
    Assert-NoReparseChain $path
    $linked = @(Get-ChildItem -LiteralPath $path -Recurse -Force | Where-Object { ($_.Attributes -band [System.IO.FileAttributes]::ReparsePoint) -ne 0 })
    if ($linked.Count) { Fail "$path holds a reparse point ($($linked[0].FullName)); not deleting it" }
    [System.IO.Directory]::Delete($path, $true)
}

$reserved = '\A(con|prn|aux|nul|com[0-9]|lpt[0-9]|conin\$|conout\$)\z'
function Test-JobId([string]$id) { return ($id -cmatch '\A[A-Za-z0-9][A-Za-z0-9_-]{0,63}\z' -and $id -notmatch $reserved) }
function Test-ScriptLeaf([string]$leaf) { return ($leaf -cmatch '\A[A-Za-z0-9_][A-Za-z0-9_-]{0,63}\.cs\z' -and ($leaf -replace '\.cs\z', '') -notmatch $reserved) }
# A tree path that is safe to write under a Windows folder: no empty, '.', '..', reserved or trailing-dot/space segment.
function Test-TreePath([string]$p) {
    foreach ($seg in $p.Split('/')) {
        if ($seg.Length -eq 0 -or $seg -eq '.' -or $seg -eq '..') { return $false }
        if ($seg -match '[\x00-\x1f<>:"\\|?*]' -or $seg -match '[. ]\z') { return $false }
        if (($seg.Split('.')[0]) -match $reserved) { return $false }
    }
    return $true
}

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
                if ($s -isnot [string] -or $s -cnotmatch '\Atools/parity/[^/]+\z' -or -not (Test-ScriptLeaf ($s.Substring(13)))) { $errs.Add("editor script not allowed: $s") }
                elseif (@($scripts | Where-Object { $_ -ieq $s }).Count) { $errs.Add("editor script listed twice: $s") }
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
                if ($v -cnotmatch '\A[A-Za-z0-9_.,;:=+ /#-]{0,512}\z' -or $v -match '(\A|[/;=,])\.\.(/|\z|[;,])' -or $v.StartsWith('/') -or $v -match '(\A|[;=,])[A-Za-z]:') {
                    $errs.Add("env $k value not allowed: '$v'"); continue
                }
                if ($v.Contains('/') -and -not $v.StartsWith("Packages/$PackageName/", [System.StringComparison]::Ordinal)) { $errs.Add("env $k value '$v' is a path outside Packages/$PackageName/ (the approved snapshot)"); continue }
                # A bare file name would resolve against the live project (Unity's working directory), outside the approval.
                $namesFile = ($k -match '_(PRESET|RECIPE|GEO|PATH|FILE|JSON)\z') -or ($v -match '(?i)\.(json|asset|png|jpg|exr|txt|mat|prefab|fbx|obj|cs|shader|hlsl)(\z|[;,])')
                if ($namesFile -and $v.Length -gt 0 -and -not $v.StartsWith("Packages/$PackageName/", [System.StringComparison]::Ordinal)) { $errs.Add("env $k value '$v' names a file; give it as Packages/$PackageName/... (the approved snapshot)"); continue }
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
        if ($text.Length -gt 0 -and $text[0] -eq [char]0xFEFF) { $text = $text.Substring(1) }   # Set-Content -Encoding UTF8 in 5.1 writes a BOM
        $j = $text | ConvertFrom-Json
    }
    catch { return @{ ok = $false; error = "not valid UTF-8 JSON: $($_.Exception.Message)"; name = $name } }
    $r = Test-Job $j $name
    $r['name'] = $name
    $r['bytes'] = $bytes
    return $r
}

# The project's own code, which Unity compiles alongside the job: relative path + sha256 of each code file, sorted.
# The editor scripts the job replaces and the package junction are left out (their bytes come from the snapshot).
function Get-ProjectCodeHash([string[]]$jobLeaves) {
    # .asset covers the URP pipeline and renderer assets the render reads; package sources are pinned by the manifest
    # and lock file (Library/PackageCache is Unity's copy of those).
    $exts = @('.cs', '.asmdef', '.asmref', '.shader', '.hlsl', '.cginc', '.compute', '.rsp', '.dll', '.asset')
    $names = @('package.json', 'manifest.json', 'packages-lock.json')
    $lines = New-Object System.Collections.Generic.List[string]
    $stack = New-Object System.Collections.Generic.Stack[string]
    foreach ($top in @('Assets', 'Packages')) { $d = Join-Path $script:ProjectFull $top; Assert-PlainDir $d; $stack.Push($d) }
    while ($stack.Count) {
        $dir = $stack.Pop()
        foreach ($e in [System.IO.Directory]::GetFileSystemEntries($dir)) {
            if ($e -ieq $script:Junction) { continue }
            $attr = [System.IO.File]::GetAttributes($e)
            if (($attr -band [System.IO.FileAttributes]::ReparsePoint) -ne 0) { Fail "$e is a reparse point inside the project's code folders" }
            if (($attr -band [System.IO.FileAttributes]::Directory) -ne 0) { $stack.Push($e); continue }
            $leaf = [System.IO.Path]::GetFileName($e)
            if ($exts -notcontains [System.IO.Path]::GetExtension($e).ToLowerInvariant() -and $names -notcontains $leaf.ToLowerInvariant()) { continue }
            if ([System.IO.Path]::GetDirectoryName($e) -ieq $script:EditorDir -and @($jobLeaves | Where-Object { $_ -ieq $leaf }).Count) { continue }
            $lines.Add($e.Substring($script:ProjectFull.Length + 1).ToLowerInvariant() + "`t" + (Get-Sha256Hex ([System.IO.File]::ReadAllBytes($e))))
        }
    }
    $arr = $lines.ToArray(); [System.Array]::Sort($arr, [System.StringComparer]::Ordinal)
    return (Get-Sha256Hex ([System.Text.Encoding]::UTF8.GetBytes(($arr -join "`n"))))
}
function Get-JobLeaves($job) { return @($job.editorScripts | ForEach-Object { [System.IO.Path]::GetFileName($_) }) }

# Approval: job bytes + the git tree of the package and tools/parity in the selected checkout, as on disk, + the
# package name, the project, the rig file's path and bytes, and the project's own code. Returns the rig bytes it hashed so the run uses them.
function Get-Approval($r) {
    $root = $script:Trees[$r.job.tree]
    $idx = Join-Path $script:TempDir ("index-" + [guid]::NewGuid().ToString('N'))
    try {
        $ix = @{ GIT_INDEX_FILE = $idx }
        Invoke-Git $root @('read-tree', 'HEAD') $ix | Out-Null
        Invoke-Git $root @('add', '-A', '--', "unity-plugin/$PackageName", 'tools/parity') $ix | Out-Null
        $treeSha = Invoke-Git $root @('write-tree') $ix
    }
    finally { Remove-Item -LiteralPath $idx -Force -ErrorAction SilentlyContinue }
    if (-not [System.IO.File]::Exists($script:RigFull) -or (Test-Reparse $script:RigFull)) { Fail "rig file missing or a reparse point: $($script:RigFull)" }
    Assert-NoReparseChain $script:RigFull
    $rigBytes = [System.IO.File]::ReadAllBytes($script:RigFull)
    $rigSha = Get-Sha256Hex $rigBytes
    $codeSha = Get-ProjectCodeHash (Get-JobLeaves $r.job)
    $bind = "aetherstrand-unity-job v3`njob-sha256 $(Get-Sha256Hex $r.bytes)`ntree $($r.job.tree) $treeSha`npackage $PackageName`nproject $($script:ProjectFull)`nrig $($script:RigFull) $rigSha`nproject-code $codeSha`n"
    return @{ approval = (Get-Sha256Hex ([System.Text.Encoding]::UTF8.GetBytes($bind))); treeSha = $treeSha; rigBytes = $rigBytes; rigSha = $rigSha; codeSha = $codeSha }
}

# Writes the approved tree's package and tools/parity files into $dest, byte for byte from the object store.
function Export-Snapshot([string]$root, [string]$treeSha, [string]$dest) {
    $listing = Invoke-Git $root @('ls-tree', '-r', '-z', '--full-tree', $treeSha, '--', "unity-plugin/$PackageName", 'tools/parity')
    $entries = New-Object System.Collections.Generic.List[object]
    foreach ($rec in $listing.Split([char]0)) {
        if ($rec.Length -eq 0) { continue }
        if ($rec -cnotmatch '\A([0-9]{6}) ([a-z]+) ([0-9a-f]{40,64})\t(.+)\z') { Fail "unexpected ls-tree line '$rec'" }
        $mode = $Matches[1]; $type = $Matches[2]; $sha = $Matches[3]; $path = $Matches[4]
        if ($type -cne 'blob' -or ($mode -cne '100644' -and $mode -cne '100755')) { Fail "the approved tree holds a $type ($mode) at $path; only plain files can be exported" }
        if (-not (Test-TreePath $path)) { Fail "the approved tree holds a path that cannot be written safely on Windows: $path" }
        $file = [System.IO.Path]::GetFullPath((Join-Path $dest ($path -replace '/', '\')))
        if (-not $file.StartsWith($dest + '\', [System.StringComparison]::OrdinalIgnoreCase)) { Fail "tree path escapes the snapshot: $path" }
        $entries.Add(@{ sha = $sha; file = $file })
    }
    if ($entries.Count -eq 0) { Fail "the approved tree has no files under unity-plugin/$PackageName" }
    foreach ($en in $entries) {
        $bytes = Get-GitBlob $root $en.sha
        $dir = [System.IO.Path]::GetDirectoryName($en.file)
        if (-not [System.IO.Directory]::Exists($dir)) { [void][System.IO.Directory]::CreateDirectory($dir) }
        $fs = New-Object System.IO.FileStream($en.file, [System.IO.FileMode]::CreateNew, [System.IO.FileAccess]::Write)
        try { $fs.Write($bytes, 0, $bytes.Length) } finally { $fs.Dispose() }
    }
    return $entries.Count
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
    # Started directly with its streams captured: in 5.1, a native command's stderr under 'Stop' would throw here.
    $note = ''
    try {
        $psi = New-Object System.Diagnostics.ProcessStartInfo
        $psi.FileName = Join-Path $env:SystemRoot 'System32\taskkill.exe'
        $psi.Arguments = "/PID $($p.Id) /T /F"
        $psi.UseShellExecute = $false; $psi.CreateNoWindow = $true
        $psi.RedirectStandardOutput = $true; $psi.RedirectStandardError = $true
        $tk = [System.Diagnostics.Process]::Start($psi)
        $tko = $tk.StandardOutput.ReadToEndAsync(); $tke = $tk.StandardError.ReadToEndAsync()
        $tk.WaitForExit()
        if ($tk.ExitCode -ne 0) { $note = " (taskkill exited $($tk.ExitCode): $($tke.Result.Trim()))" }
    }
    catch { $note = " (taskkill failed: $($_.Exception.Message))" }
    if (-not $p.WaitForExit(120000)) { return "still running after taskkill (pid $($p.Id))$note" }
    return "killed (pid $($p.Id))$note"
}

# ---- recovery record (lives in the project folder, outside the clone Codex can write to)
function Save-State($state) { Write-JsonAtomic $script:StateFile $state }
# The record is checked against what this call would have written before anything acts on it.
function Assert-State($s) {
    if ($s -isnot [System.Management.Automation.PSCustomObject]) { Fail 'the recovery record is not a JSON object' }
    if ("$($s.version)" -ne '3') { Fail "the recovery record has version '$($s.version)'; expected 3 (restore an older one by hand)" }
    if ("$($s.project)" -ine $script:ProjectFull) { Fail "the recovery record is for project '$($s.project)'; rerun with -Project '$($s.project)'" }
    if ("$($s.junction)" -ine $script:Junction) { Fail "the recovery record names junction '$($s.junction)', expected $($script:Junction)" }
    if ("$($s.homeTarget)" -ine $script:HomeTarget) { Fail "the recovery record restores to '$($s.homeTarget)', but this checkout's package is $($script:HomeTarget); run -Recover from the checkout the record names" }
    if ($null -ne $s.snapshot) {
        $snap = "$($s.snapshot)"
        if ([System.IO.Path]::GetDirectoryName($snap) -ine $script:SnapRoot -or ([System.IO.Path]::GetFileName($snap)) -cnotmatch '\A[A-Za-z0-9_-]{1,96}\z') { Fail "the recovery record's snapshot '$snap' is not under $($script:SnapRoot)" }
    }
    foreach ($e in @($s.scripts)) {
        $leaf = [System.IO.Path]::GetFileName("$($e.dest)")
        if ([System.IO.Path]::GetDirectoryName("$($e.dest)") -ine $script:EditorDir -or -not (Test-ScriptLeaf $leaf)) { Fail "the recovery record names an editor script outside $($script:EditorDir): '$($e.dest)'" }
        if ($null -ne $e.backup -and "$($e.backup)" -ine (Join-Path $script:BackupDir $leaf)) { Fail "the recovery record names a backup outside $($script:BackupDir): '$($e.backup)'" }
        if ($e.hadMeta -isnot [bool] -or $e.keep -isnot [bool]) { Fail "the recovery record's hadMeta/keep for '$($e.dest)' is not true/false" }
        if ($e.keep -and ($null -ne $e.backup -or $e.hadMeta)) { Fail "the recovery record keeps '$($e.dest)' but also names a backup or a .meta" }
    }
}
function Invoke-Restore($state) {
    $out = [ordered]@{}
    try { Set-Junction $script:Junction $state.homeTarget; $out.junction = 'restored' } catch { $out.junction = "FAILED: $($_.Exception.Message)" }
    $files = New-Object System.Collections.Generic.List[string]
    foreach ($e in @($state.scripts)) {
        try {
            foreach ($leafPath in @($e.dest, "$($e.dest).meta", $e.backup)) { if ($leafPath -and (Test-Reparse $leafPath)) { throw "$leafPath is a reparse point; not touching it" } }
            if ($e.keep) { $files.Add("kept $($e.dest) (identical, never replaced)") }
            elseif ($e.backup) { [System.IO.File]::Copy($e.backup, $e.dest, $true); $files.Add("restored $($e.dest)") }
            else {
                if ([System.IO.File]::Exists($e.dest)) { [System.IO.File]::Delete($e.dest) }
                $files.Add("removed $($e.dest)")
            }
            # A .meta Unity made during the run for a script that had none goes too, restored or removed.
            if (-not $e.hadMeta -and [System.IO.File]::Exists("$($e.dest).meta")) { [System.IO.File]::Delete("$($e.dest).meta"); $files.Add("removed $($e.dest).meta") }
        }
        catch { $files.Add("FAILED $($e.dest): $($_.Exception.Message)") }
    }
    $out.scripts = $files.ToArray()
    return $out
}
# After a full restore: the record goes first; backups and the snapshot only once it is gone, so a record that
# survives always still has the files it names.
function Clear-RunFiles($state, $cleanup) {
    try { [System.IO.File]::Delete($script:StateFile); $cleanup.stateFile = 'removed' }
    catch { $cleanup.stateFile = "FAILED: $($_.Exception.Message) (backups and snapshot kept for -Recover)"; return }
    foreach ($e in @($state.scripts)) { if ($e.backup) { try { [System.IO.File]::Delete($e.backup) } catch { $cleanup.backup = "left $($e.backup): $($_.Exception.Message)" } } }
    if ($state.snapshot) { try { Remove-PlainTree $state.snapshot; $cleanup.snapshot = 'removed' } catch { $cleanup.snapshot = "left: $($_.Exception.Message)" } }
}

# ---------------------------------------------------------------- main
$exitCode = 0
$script:RunnerLock = $null
$script:CloneLock = $null
$script:TempDir = $null
try {
    if ($PackageName -cnotmatch '\A[a-z0-9][a-z0-9-]{0,63}(\.[a-z0-9][a-z0-9-]{0,63}){1,5}\z') { Fail "-PackageName '$PackageName' is not a reverse-domain package name" }
    if (-not $Checkout) { $Checkout = Join-Path (Split-Path -Parent $MyInvocation.MyCommand.Path) '..\..' }
    $Clone = Get-FullPath $Clone; $Checkout = Get-FullPath $Checkout; $script:ProjectFull = Get-FullPath $Project; $script:RigFull = Get-FullPath $Rig
    $work = Join-Path $Clone 'work'
    $jobsDir = Join-Path $work 'unity-jobs'
    $resultsDir = Join-Path $work 'unity-results'
    $doneDir = Join-Path $jobsDir 'done'
    $script:EditorDir = Join-Path $script:ProjectFull 'Assets\Editor'
    $script:Junction = Join-Path $script:ProjectFull "Packages\$PackageName"
    $runnerDir = Join-Path $script:ProjectFull '.aetherstrand-runner'
    $script:StateFile = Join-Path $runnerDir 'state.json'
    $script:BackupDir = Join-Path $runnerDir 'backup'
    $script:SnapRoot = Join-Path $runnerDir 'snapshot'
    $script:Trees = @{ codex = $Clone; claude = $Checkout }
    $pkgRel = "unity-plugin\$PackageName"
    $script:HomeTarget = Join-Path $Checkout $pkgRel
    $script:GitExe = (Get-Command git.exe -CommandType Application -ErrorAction Stop | Select-Object -First 1).Source
    $script:TempDir = Join-Path ([System.IO.Path]::GetTempPath()) ("aetherstrand-unity-" + [guid]::NewGuid().ToString('N'))
    New-Item -ItemType Directory -Path $script:TempDir -Force | Out-Null

    # The lock, the recovery record, the backups and the snapshots live with the project: one runner per project.
    function Enter-ProjectLock {
        Assert-PlainDir $script:ProjectFull
        foreach ($d in @($runnerDir, $script:BackupDir, $script:SnapRoot)) { if (-not [System.IO.Directory]::Exists($d)) { New-Item -ItemType Directory -Path $d | Out-Null }; Assert-PlainDir $d }
        try { $script:RunnerLock = [System.IO.File]::Open((Join-Path $runnerDir 'runner.lock'), 'OpenOrCreate', 'ReadWrite', 'None') }
        catch { Fail "another run-unity-jobs.ps1 holds the runner lock for $($script:ProjectFull)" }
    }

    # -Recover needs only the project (the record lives there), so it runs before anything reads the clone's queue.
    if ($Recover) {
        Enter-ProjectLock
        if (-not [System.IO.File]::Exists($script:StateFile)) { Write-Host 'unity-jobs: no recovery record; nothing to do'; return }
        if (@(Get-ProjectUnity).Count -gt 0 -or -not (Test-UnityLockFree)) { Fail 'Unity still has the project open; close it first' }
        $state = Get-Content -LiteralPath $script:StateFile -Raw | ConvertFrom-Json
        Assert-State $state
        Assert-PlainDir $script:EditorDir
        Assert-NoReparseChain (Split-Path -Parent $script:Junction)
        $res = Invoke-Restore $state
        $res | ConvertTo-Json -Depth 4 | Write-Host
        if (($res.junction -like 'FAILED*') -or @($res.scripts | Where-Object { $_ -like 'FAILED*' }).Count) { Fail 'recovery incomplete; see above' }
        $c = [ordered]@{}
        Clear-RunFiles $state $c
        $c | ConvertTo-Json | Write-Host
        if ("$($c.stateFile)" -like 'FAILED*') { Fail 'restored, but the recovery record could not be deleted' }
        Write-Host 'unity-jobs: recovered'
        return
    }

    Assert-PlainDir $work
    if ([System.IO.File]::Exists((Join-Path $work 'unity-runner.state.json'))) { Fail "an old-format recovery record is in $work\unity-runner.state.json; restore from it by hand and delete it" }
    if (-not [System.IO.Directory]::Exists($jobsDir)) { Write-Host "unity-jobs: no queue at $jobsDir"; return }
    Assert-PlainDir $jobsDir
    foreach ($d in @($resultsDir, $doneDir)) { if (-not [System.IO.Directory]::Exists($d)) { New-Item -ItemType Directory -Path $d | Out-Null }; Assert-PlainDir $d }

    $jobFiles = @(Get-ChildItem -LiteralPath $jobsDir -File -Force | Where-Object { $_.Extension -ceq '.json' } | Sort-Object Name)

    if ($List) {
        if ($jobFiles.Count -eq 0) { Write-Host 'unity-jobs: nothing queued' }
        foreach ($f in $jobFiles) {
            $r = Read-JobFile $f
            if (-not $r.ok) { Write-Host ("  {0}: INVALID - {1}`n      archive: run-unity-jobs.ps1 -Archive '{0}'" -f $f.Name, $r.error); continue }
            $j = $r.job
            try { $a = Get-Approval $r } catch [System.OperationCanceledException] { Write-Host ("  {0}: NO APPROVAL - {1}" -f $f.Name, $_.Exception.Message); continue }
            $what = $(if ($j.kind -ceq 'execute') { "execute $($j.method)" } else { "editmode $($j.testFilter)" })
            Write-Host ("  {0} ({1}): {2} on the {3} tree (tree {4}), {5} min" -f $j.id, $j.issue, $what, $j.tree, $a.treeSha.Substring(0, 12), $j.timeout)
            Write-Host ("      scripts: {0}" -f (($j.editorScripts) -join ', '))
            Write-Host ("      env: {0}" -f (($j.env.Keys | ForEach-Object { "$_=$($j.env[$_])" }) -join ' '))
            Write-Host ("      rig: {0} (sha256 {1})" -f $script:RigFull, $a.rigSha.Substring(0, 12))
            if ($j.expect.Count) { Write-Host ("      expect: {0}" -f ($j.expect -join ', ')) }
            Write-Host ("      approve: run-unity-jobs.ps1 -Only {0} -Approve {1}" -f $j.id, $a.approval)
        }
        return
    }

    try { $script:CloneLock = [System.IO.File]::Open((Join-Path $work '.unity-runner.lock'), 'OpenOrCreate', 'ReadWrite', 'None') }
    catch { Fail "another run-unity-jobs.ps1 holds the queue lock for $work" }

    if ($Archive) {
        if ($Archive -ne [System.IO.Path]::GetFileName($Archive) -or $Archive -match '[\\/:]') { Fail "-Archive takes a file name in $jobsDir, not a path" }
        $f = @(Get-ChildItem -LiteralPath $jobsDir -File -Force | Where-Object { $_.Name -ceq $Archive }) | Select-Object -First 1
        if (-not $f) { Fail "no queued file named '$Archive' in $jobsDir" }
        if (($f.Attributes -band [System.IO.FileAttributes]::ReparsePoint) -ne 0) { Fail "$($f.FullName) is a reparse point" }
        $to = Join-Path $doneDir ("archived-" + (Get-Date).ToString('yyyyMMdd-HHmmss') + "-" + [guid]::NewGuid().ToString('N').Substring(0, 8) + ".json.txt")
        Move-Item -LiteralPath $f.FullName -Destination $to
        Write-Host "unity-jobs: archived '$Archive' as $to"
        return
    }

    # ---- run one job
    Enter-ProjectLock
    if ([System.IO.File]::Exists($script:StateFile)) { Fail "a previous run left $script:StateFile; run -Recover first" }
    foreach ($old in @(Get-ChildItem -LiteralPath $script:SnapRoot -Directory -Force)) { Remove-PlainTree $old.FullName }   # no record: nothing uses them
    if (-not (Test-JobId $Only)) { Fail "'$Only' is not a valid job id" }
    $f = $jobFiles | Where-Object { $_.BaseName -ceq $Only } | Select-Object -First 1
    if (-not $f) { Fail "no queued job $Only.json in $jobsDir" }
    $r = Read-JobFile $f
    $out = Join-Path $resultsDir $Only
    if ([System.IO.Directory]::Exists($out) -or (Test-Reparse $out)) {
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
        Fail "job $Only, its tree or the rig changed since -List (approval now $($a.approval)); list it again and re-read it"
    }

    if (-not [System.IO.File]::Exists($UnityExe)) { Fail "no Unity at $UnityExe" }
    if (@(Get-ProjectUnity).Count -gt 0) { Fail 'a Unity process has the project open' }
    if (-not (Test-UnityLockFree)) { Fail "$($script:ProjectFull)\Temp\UnityLockfile is held (Unity open on the project)" }
    Assert-PlainDir $script:EditorDir
    Assert-NoReparseChain (Split-Path -Parent $script:Junction)
    Assert-PlainDir $script:HomeTarget
    if (-not [System.IO.File]::Exists((Join-Path $script:HomeTarget 'package.json'))) { Fail "no package.json in $($script:HomeTarget)" }
    $cur = Get-JunctionTarget $script:Junction
    if ($cur -ine (Get-FullPath $script:HomeTarget)) { Fail "the package junction points at '$cur', expected this checkout ($($script:HomeTarget)); fix it by hand first" }

    # Export the approved bytes. Unity reads only this snapshot (package, editor scripts, rig).
    $snap = Join-Path $script:SnapRoot ($Only + '-' + (Get-Date).ToString('yyyyMMdd-HHmmss'))
    $snapPkg = Join-Path $snap $pkgRel
    $snapRig = Join-Path $snap 'rig.json'
    try {
        [void][System.IO.Directory]::CreateDirectory($snap)
        $nFiles = Export-Snapshot $script:Trees[$j.tree] $a.treeSha $snap
        if (-not [System.IO.File]::Exists((Join-Path $snapPkg 'package.json'))) { Fail "the approved tree has no package.json in $pkgRel" }
        [System.IO.File]::WriteAllBytes($snapRig, $a.rigBytes)
        Write-Host "unity-jobs: exported $nFiles file(s) of tree $($a.treeSha.Substring(0, 12)) to $snap"

        # Plan the editor-script copies before touching anything. $verify holds every job script, kept or copied, so
        # the last check before Unity starts can compare the live file with the snapshot.
        $plan = New-Object System.Collections.Generic.List[object]
        $verify = New-Object System.Collections.Generic.List[object]
        foreach ($s in $j.editorScripts) {
            $src = Join-Path $snap ($s -replace '/', '\')
            if (-not [System.IO.File]::Exists($src)) { Fail "editor script $s is not in the approved $($j.tree) tree" }
            $leaf = Split-Path $src -Leaf
            $dst = Join-Path $script:EditorDir $leaf
            if (Test-Reparse $dst) { Fail "$dst is a reparse point" }
            $srcBytes = [System.IO.File]::ReadAllBytes($src)
            $verify.Add(@{ dest = $dst; sha = (Get-Sha256Hex $srcBytes) })
            $hadMeta = [System.IO.File]::Exists("$dst.meta")
            if ([System.IO.File]::Exists($dst)) {
                if ((Get-Sha256Hex ([System.IO.File]::ReadAllBytes($dst))) -eq (Get-Sha256Hex $srcBytes)) {
                    # Identical: left alone. Recorded only when it has no .meta, so one Unity makes is removed again.
                    if (-not $hadMeta) { $plan.Add(@{ src = $src; dest = $dst; backup = $null; hadMeta = $false; keep = $true }) }
                    continue
                }
                if (Test-Reparse "$dst.meta") { Fail "$dst.meta is a reparse point" }
                $plan.Add(@{ src = $src; dest = $dst; backup = (Join-Path $script:BackupDir $leaf); hadMeta = $hadMeta; keep = $false })
            }
            else { $plan.Add(@{ src = $src; dest = $dst; backup = $null; hadMeta = $hadMeta; keep = $false }) }
        }
    }
    catch {
        # Nothing has changed in the project yet: drop the partial snapshot, leave a not-run result, keep the job queued.
        $prepErr = $_.Exception.Message
        try { Remove-PlainTree $snap } catch { }
        try { Write-JsonAtomic (Join-Path $out 'result.json') ([ordered]@{ id = $Only; issue = $j.issue; status = 'not-run'; reasons = @("runner error before any project change: $prepErr"); approval = $a.approval; finished = (Get-Date).ToString('o') }) } catch { }
        throw
    }

    $state = [ordered]@{ version = 3; job = $Only; started = (Get-Date).ToString('o'); project = $script:ProjectFull; junction = $script:Junction
        homeTarget = $script:HomeTarget; snapshot = $snap; scripts = @($plan | ForEach-Object { [ordered]@{ dest = $_.dest; backup = $_.backup; hadMeta = $_.hadMeta; keep = $_.keep } }) }
    $t0 = Get-Date
    $proc = $null; $timedOut = $false; $exit = $null; $runErr = $null; $bodyDone = $false; $stateSaved = $false
    $cleanup = [ordered]@{}
    $log = Join-Path $out 'unity.log'
    try {
        # Backups first (durable, in the project's runner folder), then the recovery record, then the changes.
        # A stale backup is deleted before the copy, so a failed copy can never leave an old file for a restore.
        foreach ($e in $plan) {
            if ($e.backup) {
                if (Test-Reparse $e.backup) { Fail "$($e.backup) is a reparse point" }
                if ([System.IO.File]::Exists($e.backup)) { [System.IO.File]::Delete($e.backup) }
                [System.IO.File]::Copy($e.dest, $e.backup, $false)
            }
        }
        Save-State $state
        $stateSaved = $true
        Set-Junction $script:Junction $snapPkg
        foreach ($e in $plan) { if (-not $e.keep) { [System.IO.File]::Copy($e.src, $e.dest, $true) } }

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
        $psi.EnvironmentVariables['SC_PARITY_RIG'] = $snapRig
        Write-Host "unity-jobs: $($j.id) ($($j.issue)) running on the $($j.tree) tree, timeout $($j.timeout) min"
        if ((Get-ProjectCodeHash (Get-JobLeaves $j)) -ne $a.codeSha) { Fail "the project's code changed after approval; Unity was not started. List the job again." }
        # The job's own scripts are left out of that hash (their bytes come from the snapshot): check each live file,
        # copied or kept, still matches the snapshot.
        foreach ($v in $verify) {
            if (Test-Reparse $v.dest) { Fail "$($v.dest) became a reparse point; Unity was not started" }
            if (-not [System.IO.File]::Exists($v.dest) -or (Get-Sha256Hex ([System.IO.File]::ReadAllBytes($v.dest))) -ne $v.sha) { Fail "$($v.dest) no longer matches the approved snapshot; Unity was not started" }
        }
        $proc = [System.Diagnostics.Process]::Start($psi)
        # Short sleeps instead of one blocking WaitForExit, so Ctrl+C ends the wait at once. A stopwatch, not the wall
        # clock, so a daylight-saving change cannot stretch the timeout.
        $clock = [System.Diagnostics.Stopwatch]::StartNew()
        $limit = [TimeSpan]::FromMinutes($j.timeout)
        while (-not $proc.HasExited) {
            if ($clock.Elapsed -ge $limit) { $timedOut = $true; $cleanup.kill = Stop-ProcessTree $proc; break }
            Start-Sleep -Milliseconds 500
        }
        if ($proc.HasExited) { $proc.WaitForExit(); $exit = $proc.ExitCode }
        $bodyDone = $true
    }
    catch { $runErr = $_.Exception.Message; $bodyDone = ($null -ne $proc) }   # Unity never started: the job stays queued
    finally {
        # Ctrl+C or an error while Unity runs: stop it before restoring anything it may be reading.
        if ($proc -and -not $proc.HasExited) { $cleanup.kill = Stop-ProcessTree $proc }
        $live = $(if ($proc -and -not $proc.HasExited) { $true } else { $false })
        # Ctrl+C can land after Save-State's move and before $stateSaved is set: the file on disk decides.
        if (-not $stateSaved -and [System.IO.File]::Exists($script:StateFile)) { $stateSaved = $true }
        if (-not $stateSaved) {
            # Stopped before the recovery record (for example a backup could not be made): the project is untouched.
            $cleanup.restore = 'not needed: stopped before any project change'
            foreach ($e in $plan) { if ($e.backup -and [System.IO.File]::Exists($e.backup)) { try { [System.IO.File]::Delete($e.backup) } catch { $cleanup.backup = "left $($e.backup): $($_.Exception.Message)" } } }
            try { Remove-PlainTree $snap; $cleanup.snapshot = 'removed' } catch { $cleanup.snapshot = "left: $($_.Exception.Message)" }
        }
        elseif ($live) { $cleanup.restore = 'SKIPPED: Unity still running; run -Recover after it exits' }
        else {
            $res = Invoke-Restore $state
            $cleanup.junction = $res.junction
            $cleanup.scripts = $res.scripts
            $ok = ($res.junction -notlike 'FAILED*') -and (@($res.scripts | Where-Object { $_ -like 'FAILED*' }).Count -eq 0)
            if ($ok) { Clear-RunFiles $state $cleanup } else { $cleanup.stateFile = 'kept for -Recover' }
        }

        # ---- outcome (here, so Ctrl+C still leaves a result.json)
        try {
            $lines = @(); $csErr = $false
            try {
                if ([System.IO.File]::Exists($log)) {
                    $lines = @(Select-String -LiteralPath $log -Pattern '^V2LOOK|error CS|EXCEPTION|Exception:|Shader error|Test (passed|failed)' | Select-Object -First 60 | ForEach-Object { $_.Line })
                    $csErr = [bool](Select-String -LiteralPath $log -Pattern 'error CS[0-9]+' -Quiet)
                }
            }
            catch { $lines = @("log read failed: $($_.Exception.Message)") }
            $runnerFiles = @('unity.log', 'result.json', 'result.json.tmp', 'tests.xml')
            $jobFilesOut = @(Get-ChildItem -LiteralPath $out -File -Recurse -ErrorAction SilentlyContinue | Where-Object { $runnerFiles -notcontains $_.Name })
            $produced = @($jobFilesOut | ForEach-Object { $_.FullName.Substring($out.Length + 1) })
            $why = New-Object System.Collections.Generic.List[string]
            if (-not $bodyDone -and -not $runErr) { $why.Add('interrupted before Unity finished') }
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
                # Matched against job-written files only, so "*" cannot pass on unity.log alone.
                foreach ($g in $j.expect) { if (@($jobFilesOut | Where-Object { $_.Name -like $g }).Count -eq 0) { $why.Add("no file matching $g") } }
            }
            elseif ($produced.Count -eq 0) { $why.Add('the job wrote no files') }
            foreach ($k in $cleanup.Keys) { foreach ($v in @($cleanup[$k])) { if ("$v" -like 'FAILED*' -or "$v" -like 'SKIPPED*' -or "$v" -like 'still running*') { $why.Add("cleanup ${k}: $v") } } }
            $status = $(if (-not $bodyDone -and $runErr) { 'not-run' } elseif (-not $bodyDone) { 'interrupted' } elseif ($timedOut) { 'timeout' } elseif ($why.Count -eq 0) { 'ok' } else { 'failed' })
            Write-JsonAtomic (Join-Path $out 'result.json') ([ordered]@{
                    id = $j.id; issue = $j.issue; status = $status; reasons = $why.ToArray(); exitCode = $exit
                    seconds = [int]((Get-Date) - $t0).TotalSeconds; tree = $j.tree; treeSha = $a.treeSha; rigSha256 = $a.rigSha; approval = $a.approval
                    files = $produced; logLines = $lines; cleanup = $cleanup; finished = (Get-Date).ToString('o')
                })
            if ($bodyDone) {
                # Only the job that ran: a corrected job saved under the same id during the run stays queued.
                $nowBytes = $(try { [System.IO.File]::ReadAllBytes($f.FullName) } catch { $null })
                if ($null -ne $nowBytes -and (Get-Sha256Hex $nowBytes) -eq (Get-Sha256Hex $r.bytes)) { Move-Item -LiteralPath $f.FullName -Destination (Join-Path $doneDir $f.Name) -Force }
                else { Write-Host "unity-jobs: $($j.id).json changed during the run; left queued (the result is for the version that ran)" }
            }
            Write-Host ("unity-jobs: {0} {1}{2}, {3} file(s) -> {4}" -f $j.id, $status, $(if ($why.Count) { ' (' + ($why -join '; ') + ')' } else { '' }), $produced.Count, $out)
            if ($status -ne 'ok') { $exitCode = 3 }
        }
        catch { Write-Host "unity-jobs: could not write the result: $($_.Exception.Message)" -ForegroundColor Red; $exitCode = 2 }
    }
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
    if ($script:RunnerLock) { $script:RunnerLock.Dispose() }
    if ($script:CloneLock) { $script:CloneLock.Dispose() }
    if ($script:TempDir -and (Test-Path -LiteralPath $script:TempDir)) { Remove-Item -LiteralPath $script:TempDir -Recurse -Force -ErrorAction SilentlyContinue }
}
exit $exitCode

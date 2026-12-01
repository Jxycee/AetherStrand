<#
.SYNOPSIS
  Lands a ready commit that Codex left in its clone (codex-lane) onto v2/universal-hair-studio.

.DESCRIPTION
  Codex's workspace-write sandbox keeps .git read-only, so Codex cannot stage or commit. It leaves a "ready commit"
  in its clone instead, under work/ready-commit/:
    files.txt     one repo-relative path per line (changed, added or deleted files; '#' lines and blanks ignored)
    message.txt   the full commit message (used byte for byte)
    author.txt    one line, "Name <email>"

  Two steps, so the Claude lane approves exactly what lands:
    land.ps1 -Review   builds the candidate tree in a throwaway index (the clone's own index is never touched),
                       writes its diff against the clone's HEAD to work/ready-commit/review.diff and prints a
                       SHA-256 that binds base commit + tree + author + message + file list.
    land.ps1 -Land -Approve <sha256>
                       rebuilds the tree; aborts unless the binding is identical. Runs CX-3 in the clone, rebuilds the
                       tree again (a build that touched a tracked file aborts the land), then writes the commit with
                       git commit-tree from that exact tree, moves codex-lane to it (compare-and-swap), fetches it into
                       this checkout and cherry-picks it (-x). Never pushes.

  Git runs as git.exe with hooks disabled (core.hooksPath = an empty temp folder), optional locks off, literal
  pathspecs, stdout and stderr captured separately and the exit code checked on every call. CX-3 runs
  "dotnet build --no-restore" (no package restore or network) and node with the tsx copy in the main checkout's
  node_modules; both are named in the preflight output. -SkipCx3 is printed as a warning on both steps.

  Aborts before changing anything (exit 1) when: another land.ps1 holds the lock; a ready-commit file or work folder
  is a reparse point; either repo has a merge, cherry-pick, revert or rebase in progress, staged changes or unmerged
  entries; the clone is not on codex-lane; a files.txt path is not a plain repo-relative path; the clone's changes
  (outside work/) differ from files.txt in either direction; a listed path runs through a reparse point; the target
  is not on the target branch or has uncommitted changes in a listed path; the approval does not match; CX-3 fails.

  After it starts writing (exit 2), every failure prints the phase reached and the commit ids so recovery can resume:
  commit-tree, update-ref (compare-and-swap, so codex-lane is either moved or not), clone index reset, fetch,
  cherry-pick (a conflicted pick this run started is aborted and the abort is verified), verify, archive.
  After a clean land the ready-commit folder moves to work/landed/<sha>/. The clone's work/ folder is ignored by git
  (/work/ in .gitignore) and by the checks here.
#>
[CmdletBinding(DefaultParameterSetName = 'Review')]
param(
    [Parameter(ParameterSetName = 'Review', Mandatory = $true)][switch]$Review,
    [Parameter(ParameterSetName = 'Land', Mandatory = $true)][switch]$Land,
    [Parameter(ParameterSetName = 'Land', Mandatory = $true)][string]$Approve,
    [string]$Clone = 'C:\Dev\scratch\AetherStrand-v2-codex',
    [string]$CloneBranch = 'codex-lane',
    [string]$Target = '',
    [string]$TargetBranch = 'v2/universal-hair-studio',
    [string]$TsxCli = 'C:\Dev\scratch\AetherStrand\node_modules\tsx\dist\cli.mjs',
    [switch]$SkipCx3
)

$ErrorActionPreference = 'Stop'
Set-StrictMode -Version Latest
# 5.1 leaves $PSScriptRoot empty in param defaults here, so the default target is resolved in the body.
if (-not $Target) { $Target = Join-Path (Split-Path -Parent $MyInvocation.MyCommand.Path) '..\..' }

$script:Phase = 'preflight'
$script:Ids = [ordered]@{}
$script:Mutated = $false
$script:TempDir = $null

function Fail([string]$why) {
    if ($script:Mutated) {
        Write-Host "land: FAILED after changes, phase '$($script:Phase)' - $why" -ForegroundColor Red
        foreach ($k in $script:Ids.Keys) { Write-Host ("land:   {0} = {1}" -f $k, $script:Ids[$k]) -ForegroundColor Red }
        throw [System.OperationCanceledException]::new('land-failed-2')
    }
    Write-Host "land: ABORT (nothing changed) - $why" -ForegroundColor Red
    throw [System.OperationCanceledException]::new('land-failed-1')
}

# ---------------------------------------------------------------- native calls
# Windows command-line quoting (CommandLineToArgvW rules), so every argument reaches the program as one argv entry.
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

# Runs a program; returns @{ Code; Out; Err }. Inherited GIT_* variables are dropped so nothing redirects git.
function Invoke-Native([string]$exe, [string[]]$argv, [string]$cwd, [hashtable]$envSet = @{}) {
    $psi = New-Object System.Diagnostics.ProcessStartInfo
    $psi.FileName = $exe
    $psi.Arguments = ConvertTo-ArgString $argv
    $psi.WorkingDirectory = $cwd
    $psi.UseShellExecute = $false
    $psi.CreateNoWindow = $true
    $psi.RedirectStandardOutput = $true
    $psi.RedirectStandardError = $true
    $psi.StandardOutputEncoding = New-Object System.Text.UTF8Encoding($false)
    $psi.StandardErrorEncoding = New-Object System.Text.UTF8Encoding($false)
    foreach ($k in @($psi.EnvironmentVariables.Keys)) { if ("$k" -like 'GIT_*') { $psi.EnvironmentVariables.Remove("$k") } }
    foreach ($k in $envSet.Keys) { $psi.EnvironmentVariables[$k] = $envSet[$k] }
    $p = [System.Diagnostics.Process]::Start($psi)
    $outTask = $p.StandardOutput.ReadToEndAsync()
    $errTask = $p.StandardError.ReadToEndAsync()
    $p.WaitForExit()
    $r = @{ Code = $p.ExitCode; Out = $outTask.Result; Err = $errTask.Result }
    $p.Dispose()
    return $r
}

$GitExe = (Get-Command git.exe -CommandType Application -ErrorAction Stop | Select-Object -First 1).Source

# git -C <repo> with hooks off, no optional locks, literal pathspecs. -Ok lists the exit codes accepted (default 0).
function Invoke-Git([string]$repo, [string[]]$gitArgs, [int[]]$Ok = @(0), [hashtable]$EnvSet = @{}) {
    $envAll = @{ GIT_OPTIONAL_LOCKS = '0'; GIT_TERMINAL_PROMPT = '0' }
    foreach ($k in $EnvSet.Keys) { $envAll[$k] = $EnvSet[$k] }
    $argv = @('-C', $repo, '-c', "core.hooksPath=$script:HooksDir", '-c', 'core.quotepath=off', '--literal-pathspecs') + $gitArgs
    $r = Invoke-Native $GitExe $argv $repo $envAll
    if ($Ok -notcontains $r.Code) {
        Fail ("git " + ($gitArgs -join ' ') + " in $repo exited $($r.Code):`n" + $r.Err.Trim() + "`n" + $r.Out.Trim())
    }
    return $r
}
function Git-Line([string]$repo, [string[]]$gitArgs) { return (Invoke-Git $repo $gitArgs).Out.Trim() }
function Split-Nul([string]$s) { return @($s.Split([char]0) | Where-Object { $_ -ne '' }) }

# ---------------------------------------------------------------- filesystem checks
function Test-Reparse([string]$path) {
    if (-not [System.IO.File]::Exists($path) -and -not [System.IO.Directory]::Exists($path)) { return $false }
    return (([System.IO.File]::GetAttributes($path) -band [System.IO.FileAttributes]::ReparsePoint) -ne 0)
}
# Every existing component of root\rel must be a plain folder or file (no junction or symlink on the way).
function Assert-PlainPath([string]$root, [string]$rel, [string]$what) {
    $cur = $root
    foreach ($seg in $rel.Split('/')) {
        $cur = Join-Path $cur $seg
        if (Test-Reparse $cur) { Fail "$what runs through a reparse point: $cur" }
    }
}
function Read-Bytes([string]$path) {
    if (-not [System.IO.File]::Exists($path)) { Fail "missing $path" }
    if (Test-Reparse $path) { Fail "$path is a reparse point" }
    return [System.IO.File]::ReadAllBytes($path)
}
function Get-Sha256Hex([byte[]]$bytes) {
    $sha = [System.Security.Cryptography.SHA256]::Create()
    try { return (($sha.ComputeHash($bytes) | ForEach-Object { $_.ToString('x2') }) -join '') } finally { $sha.Dispose() }
}

$reserved = '^(con|prn|aux|nul|com[0-9]|lpt[0-9]|conin\$|conout\$)(\..*)?$'
function Test-RepoPath([string]$p) {
    if ($p -match '[\x00-\x1f:*?"<>|]') { return 'has a control character or one of : * ? " < > |' }
    if ($p.StartsWith('/')) { return 'is rooted' }
    if ($p -match '^work(/|$)') { return 'is under work/ (never committed)' }
    foreach ($seg in $p.Split('/')) {
        if ($seg -eq '') { return 'has an empty segment' }
        if ($seg -eq '.' -or $seg -eq '..') { return 'has a . or .. segment' }
        if ($seg -match '[. ]$') { return 'has a segment ending in a dot or space' }
        if ($seg -ieq '.git') { return 'has a .git segment' }
        if ($seg -match $reserved) { return 'has a Windows device name' }
    }
    return $null
}

function Test-InProgress([string]$repo) {
    foreach ($n in @('MERGE_HEAD', 'CHERRY_PICK_HEAD', 'REVERT_HEAD', 'rebase-merge', 'rebase-apply', 'sequencer')) {
        $gp = Git-Line $repo @('rev-parse', '--git-path', $n)
        if (-not [System.IO.Path]::IsPathRooted($gp)) { $gp = Join-Path $repo $gp }
        if ((Test-Path -LiteralPath $gp)) { return $n }
    }
    return $null
}
function Assert-RepoQuiet([string]$repo, [string]$name) {
    $op = Test-InProgress $repo
    if ($op) { Fail "$name has an operation in progress ($op)" }
    $staged = Invoke-Git $repo @('diff', '--cached', '--quiet', '--no-renames', 'HEAD', '--') -Ok @(0, 1)
    if ($staged.Code -ne 0) { Fail "$name has staged changes; its index must match HEAD" }
    if ((Invoke-Git $repo @('ls-files', '-u', '-z')).Out.Length -gt 0) { Fail "$name has unmerged index entries" }
}
# Paths with any change (staged, unstaged, untracked), NUL-delimited, renames split into both endpoints.
function Get-ChangedPaths([string]$repo) {
    $raw = (Invoke-Git $repo @('status', '--porcelain=v1', '-z', '--untracked-files=all', '--no-renames')).Out
    $set = New-Object System.Collections.Generic.List[string]
    foreach ($e in (Split-Nul $raw)) {
        if ($e.Length -lt 4) { Fail "unexpected status entry '$e' in $repo" }
        $set.Add($e.Substring(3))
    }
    return $set.ToArray()
}

# ---------------------------------------------------------------- main
$exitCode = 0
$lock = $null
try {
    $Clone = [System.IO.Path]::GetFullPath($Clone).TrimEnd('\')
    $Target = [System.IO.Path]::GetFullPath($Target).TrimEnd('\')
    $work = Join-Path $Clone 'work'
    $ready = Join-Path $work 'ready-commit'
    foreach ($d in @($Clone, $work, $ready)) {
        if (-not [System.IO.Directory]::Exists($d)) { Fail "missing folder $d" }
        if (Test-Reparse $d) { Fail "$d is a reparse point" }
    }
    try { $lock = [System.IO.File]::Open((Join-Path $work '.land.lock'), 'OpenOrCreate', 'ReadWrite', 'None') }
    catch { Fail "another land.ps1 holds $work\.land.lock" }

    $script:TempDir = Join-Path ([System.IO.Path]::GetTempPath()) ("aetherstrand-land-" + [guid]::NewGuid().ToString('N'))
    $script:HooksDir = Join-Path $script:TempDir 'no-hooks'
    New-Item -ItemType Directory -Path $script:HooksDir -Force | Out-Null
    $tmpIndex = Join-Path $script:TempDir 'index'

    Write-Host "land: git $GitExe (hooks off: core.hooksPath=$script:HooksDir)"
    if ($SkipCx3) { Write-Host "land: WARNING -SkipCx3: CX-3 parity will NOT run before this commit" -ForegroundColor Yellow }
    else { Write-Host "land: CX-3 = dotnet build --no-restore tools/parity/v2-mirror/V2Mirror.csproj; node $TsxCli tools/parity/v2-mirror/compare.mjs" }

    # ---- clone
    $gd = Git-Line $Clone @('rev-parse', '--absolute-git-dir')
    if ([System.IO.Path]::GetFullPath($gd) -ne [System.IO.Path]::GetFullPath((Join-Path $Clone '.git'))) { Fail "clone git dir is $gd, expected $Clone\.git" }
    $branch = (Invoke-Git $Clone @('symbolic-ref', '-q', '--short', 'HEAD') -Ok @(0, 1)).Out.Trim()
    if ($branch -ne $CloneBranch) { Fail "clone is on '$branch', expected '$CloneBranch'" }
    Assert-RepoQuiet $Clone 'the clone'
    $base = Git-Line $Clone @('rev-parse', '--verify', 'HEAD^{commit}')

    # ---- ready-commit files
    $utf8 = New-Object System.Text.UTF8Encoding($false, $true)
    $filesBytes = Read-Bytes (Join-Path $ready 'files.txt')
    $msgPath = Join-Path $ready 'message.txt'
    $msgBytes = Read-Bytes $msgPath
    $authorBytes = Read-Bytes (Join-Path $ready 'author.txt')
    try { $filesText = $utf8.GetString($filesBytes); $msgText = $utf8.GetString($msgBytes); $authorText = $utf8.GetString($authorBytes) }
    catch { Fail "a ready-commit file is not valid UTF-8" }
    if ($msgText.Contains([char]0) -or -not $msgText.Trim()) { Fail "message.txt is empty or has a NUL byte" }
    $authorLine = ($authorText -split "`r?`n")[0].Trim()
    if ($authorLine -notmatch '^([^<>]+?) <([^<>@\s]+@[^<>\s]+)>$') { Fail "author.txt must be 'Name <email>', got '$authorLine'" }
    $authorName = $Matches[1]; $authorEmail = $Matches[2]

    $files = New-Object System.Collections.Generic.List[string]
    $seen = @{}
    foreach ($line in ($filesText -split "`r?`n")) {
        $p = $line.Trim()
        if (-not $p -or $p.StartsWith('#')) { continue }
        $p = $p -replace '\\', '/'
        $bad = Test-RepoPath $p
        if ($bad) { Fail "files.txt path '$p' $bad" }
        $key = $p.ToLowerInvariant()
        if ($seen.ContainsKey($key)) { Fail "files.txt lists '$p' twice (paths differ only in case on Windows)" }
        $seen[$key] = $true
        $files.Add($p)
    }
    if ($files.Count -eq 0) { Fail "files.txt lists no files" }
    $files = @($files | Sort-Object { $_ } -CaseSensitive)
    foreach ($f in $files) {
        Assert-PlainPath $Clone $f "listed path '$f'"
        if ([System.IO.Directory]::Exists((Join-Path $Clone $f))) { Fail "listed path '$f' is a folder" }
    }

    # ---- the clone's changes must be exactly the list
    $changed = @(Get-ChangedPaths $Clone | Where-Object { $_ -notmatch '^work(/|$)' })
    $unlisted = @($changed | Where-Object { $files -cnotcontains $_ })
    if ($unlisted.Count -gt 0) { Fail ("clone has changes not in files.txt:`n  " + ($unlisted -join "`n  ")) }
    $unchanged = @($files | Where-Object { $changed -cnotcontains $_ })
    if ($unchanged.Count -gt 0) { Fail ("files.txt lists paths with no change (or ignored by git):`n  " + ($unchanged -join "`n  ")) }

    # ---- candidate tree in a throwaway index
    function Build-Tree {
        if (Test-Path -LiteralPath $tmpIndex) { Remove-Item -LiteralPath $tmpIndex -Force }
        $ix = @{ GIT_INDEX_FILE = $tmpIndex }
        Invoke-Git $Clone @('read-tree', $base) -EnvSet $ix | Out-Null
        Invoke-Git $Clone (@('update-index', '--add', '--remove', '--') + $files) -EnvSet $ix | Out-Null
        return (Invoke-Git $Clone @('write-tree') -EnvSet $ix).Out.Trim()
    }
    $tree = Build-Tree
    $treePaths = @(Split-Nul (Invoke-Git $Clone @('diff-tree', '-r', '--no-renames', '--name-only', '-z', $base, $tree)).Out)
    if ((@($treePaths | Sort-Object { $_ } -CaseSensitive) -join "`n") -cne ($files -join "`n")) {
        Fail ("the built tree changes a different set of paths than files.txt:`n  tree: " + ($treePaths -join ', '))
    }

    $binding = "aetherstrand-land v1`nbase $base`ntree $tree`nauthor $authorName <$authorEmail>`nmessage-sha256 $(Get-Sha256Hex $msgBytes)`nfiles`n" + ($files -join "`n") + "`n"
    $approval = Get-Sha256Hex ([System.Text.Encoding]::UTF8.GetBytes($binding))
    $subject = ($msgText -split "`r?`n")[0].Trim()

    if ($Review) {
        $reviewOut = Join-Path $ready 'review.diff'
        if (Test-Reparse $reviewOut) { Fail "$reviewOut is a reparse point" }
        Invoke-Git $Clone @('diff-tree', '-r', '-p', '--binary', '--full-index', '--no-color', '--no-renames', '--no-ext-diff', '--no-textconv', "--output=$reviewOut", $base, $tree) | Out-Null
        [System.IO.File]::WriteAllText((Join-Path $ready 'review.binding.txt'), $binding, (New-Object System.Text.UTF8Encoding($false)))
        $stat = (Invoke-Git $Clone @('diff-tree', '-r', '--stat=160', '--no-renames', '--no-color', $base, $tree)).Out.TrimEnd()
        Write-Host $stat
        Write-Host "land: review diff written to $reviewOut (binding in review.binding.txt)"
        Write-Host "land: base $base, tree $tree, $($files.Count) file(s), author $authorName <$authorEmail>"
        Write-Host "land: subject: $subject"
        Write-Host "land: approval $approval"
        Write-Host "land: after reading the whole diff, run: land.ps1 -Land -Approve $approval"
        return
    }

    # ---------------------------------------------------------------- Land
    if ($approval -ne $Approve.Trim().ToLowerInvariant()) { Fail "the ready commit changed since review (approval now $approval). Run -Review again and re-read it." }

    $Target = (Git-Line $Target @('rev-parse', '--show-toplevel')) -replace '/', '\'
    $tBranch = (Invoke-Git $Target @('symbolic-ref', '-q', '--short', 'HEAD') -Ok @(0, 1)).Out.Trim()
    if ($tBranch -ne $TargetBranch) { Fail "target checkout is on '$tBranch', expected '$TargetBranch'" }
    Assert-RepoQuiet $Target 'the target checkout'
    $tChanged = @(Get-ChangedPaths $Target)
    $overlap = @($files | Where-Object { $p = $_; @($tChanged | Where-Object { $_ -ieq $p }).Count -gt 0 })
    if ($overlap.Count -gt 0) { Fail ("target has uncommitted changes in listed paths:`n  " + ($overlap -join "`n  ")) }
    $tHead = Git-Line $Target @('rev-parse', '--verify', 'HEAD^{commit}')

    if (-not $SkipCx3) {
        $script:Phase = 'cx3'
        $dotnet = Get-Command dotnet.exe -CommandType Application -ErrorAction SilentlyContinue | Select-Object -First 1
        $node = Get-Command node.exe -CommandType Application -ErrorAction SilentlyContinue | Select-Object -First 1
        if (-not $dotnet) { Fail "CX-3: dotnet.exe not found" }
        if (-not $node) { Fail "CX-3: node.exe not found" }
        if (-not [System.IO.File]::Exists($TsxCli)) { Fail "CX-3: tsx not found at $TsxCli" }
        Write-Host "land: CX-3 build"
        $b = Invoke-Native $dotnet.Source @('build', 'tools/parity/v2-mirror/V2Mirror.csproj', '--nologo', '--no-restore', '-p:NuGetAudit=false') $Clone
        Write-Host $b.Out.TrimEnd()
        if ($b.Code -ne 0) { Fail ("CX-3 build failed (exit $($b.Code)). If it asks for a restore, ask Jaycee first.`n" + $b.Err.Trim()) }
        Write-Host "land: CX-3 compare"
        $c = Invoke-Native $node.Source @($TsxCli, 'tools/parity/v2-mirror/compare.mjs') $Clone
        Write-Host $c.Out.TrimEnd()
        if ($c.Code -ne 0) { Fail ("CX-3 compare failed (exit $($c.Code)).`n" + $c.Err.Trim()) }
        # The build must not have changed what lands.
        Assert-RepoQuiet $Clone 'the clone (after CX-3)'
        if ((Git-Line $Clone @('rev-parse', '--verify', 'HEAD^{commit}')) -ne $base) { Fail "clone HEAD moved during CX-3" }
        $changed2 = @(Get-ChangedPaths $Clone | Where-Object { $_ -notmatch '^work(/|$)' })
        if ((@($changed2 | Sort-Object { $_ } -CaseSensitive) -join "`n") -cne ($files -join "`n")) { Fail "CX-3 changed the clone's set of changed paths" }
        if ((Build-Tree) -ne $tree) { Fail "CX-3 changed the content of a listed file (tree differs from the approved one)" }
    }

    # ---- commit object (unreferenced; nothing visible changes until update-ref)
    $script:Phase = 'commit-tree'
    $script:Ids['target-head-before'] = $tHead
    $script:Ids['clone-base'] = $base
    $script:Ids['tree'] = $tree
    # The approved message bytes, not the live message.txt (it could change after the approval check).
    $msgCopy = Join-Path $script:TempDir 'message.txt'
    [System.IO.File]::WriteAllBytes($msgCopy, $msgBytes)
    $commit = (Invoke-Git $Clone @('commit-tree', $tree, '-p', $base, '-F', $msgCopy) -EnvSet @{ GIT_AUTHOR_NAME = $authorName; GIT_AUTHOR_EMAIL = $authorEmail }).Out.Trim()
    $script:Ids['codex-lane-commit'] = $commit

    # ---- predict the pick before anything is published: base -> commit replayed onto the target head
    $script:Phase = 'predict'
    Invoke-Git $Clone @('fetch', '-q', '--no-tags', '--no-recurse-submodules', '--no-write-fetch-head', $Target, $tHead) | Out-Null
    Invoke-Git $Clone @('cat-file', '-e', "$tHead^{commit}") | Out-Null
    $mt = Invoke-Git $Clone @('merge-tree', '--write-tree', '--no-messages', "--merge-base=$base", $tHead, $commit) -Ok @(0, 1)
    $predicted = ($mt.Out -split "`r?`n")[0].Trim()
    if ($mt.Code -ne 0) { Fail "the commit does not apply cleanly to $TargetBranch at $tHead (merge-tree reports conflicts). Nothing published." }
    if ($predicted -notmatch '^[0-9a-f]{40}$') { Fail "merge-tree returned '$predicted', not a tree id" }
    $script:Ids['predicted-tree'] = $predicted
    $predPaths = @(Split-Nul (Invoke-Git $Clone @('diff-tree', '-r', '--no-renames', '--name-only', '-z', $tHead, $predicted)).Out)
    if ((@($predPaths | Sort-Object { $_ } -CaseSensitive) -join "`n") -cne ($files -join "`n")) {
        Fail ("on $TargetBranch the pick would change other paths than files.txt (target renamed or moved a listed file?): " + ($predPaths -join ', ') + ". Nothing published.")
    }
    $sameBlobs = Invoke-Git $Clone (@('diff', '--quiet', '--no-renames', $tree, $predicted, '--') + $files) -Ok @(0, 1)
    if ($sameBlobs.Code -ne 0) {
        Fail "on $TargetBranch the listed files would not equal the approved bytes (the target changed them since the clone's base). Sync the clone and review again. Nothing published."
    }

    # ---- publish to the clone branch (compare-and-swap on the old base)
    $script:Phase = 'update-ref'
    Invoke-Git $Clone @('update-ref', '-m', "land.ps1: $subject", "refs/heads/$CloneBranch", $commit, $base) | Out-Null
    $script:Mutated = $true
    Write-Host "land: $CloneBranch moved $base -> $commit"

    # Reset the clone's real index only if nothing touched the checkout since the checks: still on the branch, and the
    # index still holds the base tree (land requires an index equal to HEAD, so anything else is someone's new staging).
    $script:Phase = 'clone-index'
    $branchNow = (Invoke-Git $Clone @('symbolic-ref', '-q', '--short', 'HEAD') -Ok @(0, 1)).Out.Trim()
    $indexTree = (Invoke-Git $Clone @('write-tree')).Out.Trim()
    $baseTree = Git-Line $Clone @('rev-parse', "$base^{tree}")
    if ($branchNow -eq $CloneBranch -and $indexTree -eq $baseTree) {
        Invoke-Git $Clone @('read-tree', '--reset', $commit) | Out-Null
        $left = @(Get-ChangedPaths $Clone | Where-Object { $_ -notmatch '^work(/|$)' })
        if ($left.Count -gt 0) { Write-Host ("land: WARNING clone still shows changes after the commit (line endings?):`n  " + ($left -join "`n  ")) -ForegroundColor Yellow }
    }
    else {
        Write-Host "land: WARNING clone checkout changed during the land (branch '$branchNow', index tree $indexTree); its index was left alone. Run 'git read-tree --reset $CloneBranch' there by hand once it is quiet." -ForegroundColor Yellow
    }

    $script:Phase = 'fetch'
    Invoke-Git $Target @('fetch', '-q', '--no-tags', '--no-recurse-submodules', $Clone, "refs/heads/$CloneBranch") | Out-Null
    Invoke-Git $Target @('cat-file', '-e', "$commit^{commit}") | Out-Null
    $tHeadNow = Git-Line $Target @('rev-parse', '--verify', 'HEAD^{commit}')
    if ($tHeadNow -ne $tHead) { Fail "$TargetBranch moved from $tHead to $tHeadNow during the land; nothing picked. $CloneBranch keeps $commit." }

    $script:Phase = 'cherry-pick'
    $pick = Invoke-Git $Target @('cherry-pick', '-x', $commit) -Ok @(0, 1, 128)
    if ($pick.Code -ne 0) {
        $cpHead = Git-Line $Target @('rev-parse', '--git-path', 'CHERRY_PICK_HEAD')
        if (-not [System.IO.Path]::IsPathRooted($cpHead)) { $cpHead = Join-Path $Target $cpHead }
        $detail = $pick.Err.Trim() + "`n" + $pick.Out.Trim()
        if (Test-Path -LiteralPath $cpHead) {
            Invoke-Git $Target @('cherry-pick', '--abort') -Ok @(0, 1, 128) | Out-Null
            $headNow = Git-Line $Target @('rev-parse', 'HEAD')
            $still = Test-Path -LiteralPath $cpHead
            $dirty = @(Get-ChangedPaths $Target | Where-Object { $p = $_; @($files | Where-Object { $_ -ieq $p }).Count -gt 0 })
            if ($headNow -eq $tHead -and -not $still -and $dirty.Count -eq 0) {
                Fail "cherry-pick conflicted and was aborted cleanly; $CloneBranch keeps $commit for a manual look.`n$detail"
            }
            Fail "cherry-pick conflicted and the abort did NOT restore the target (HEAD $headNow, pick still in progress: $still, dirty listed paths: $($dirty -join ', ')). Fix by hand.`n$detail"
        }
        Fail "cherry-pick refused to start (target unchanged).`n$detail"
    }
    $landed = Git-Line $Target @('rev-parse', '--verify', 'HEAD^{commit}')
    $script:Ids['target-commit'] = $landed

    $script:Phase = 'verify'
    $parent = Git-Line $Target @('rev-parse', "$landed^")
    if ($parent -ne $tHead) { Fail "landed commit's parent is $parent, expected $tHead" }
    $landedPaths = @(Split-Nul (Invoke-Git $Target @('diff-tree', '-r', '--no-renames', '--name-only', '-z', $tHead, $landed)).Out)
    if ((@($landedPaths | Sort-Object { $_ } -CaseSensitive) -join "`n") -cne ($files -join "`n")) { Fail ("landed commit changes other paths: " + ($landedPaths -join ', ')) }
    $landedTree = Git-Line $Target @('rev-parse', "$landed^{tree}")
    if ($landedTree -ne $predicted) { Fail "landed tree $landedTree differs from the predicted $predicted" }

    $script:Phase = 'archive'
    $done = Join-Path $work "landed\$commit"
    New-Item -ItemType Directory -Force -Path (Split-Path $done) | Out-Null
    Move-Item -LiteralPath $ready -Destination $done
    Write-Host "land: landed $commit as $landed on $TargetBranch. Not pushed."
}
catch [System.OperationCanceledException] {
    $exitCode = $(if ($_.Exception.Message -eq 'land-failed-2') { 2 } else { 1 })
}
catch {
    Write-Host ("land: unexpected error in phase '$($script:Phase)': " + $_.Exception.Message) -ForegroundColor Red
    foreach ($k in $script:Ids.Keys) { Write-Host ("land:   {0} = {1}" -f $k, $script:Ids[$k]) -ForegroundColor Red }
    $exitCode = $(if ($script:Mutated) { 2 } else { 1 })
}
finally {
    if ($lock) { $lock.Dispose() }
    if ($script:TempDir -and (Test-Path -LiteralPath $script:TempDir)) { Remove-Item -LiteralPath $script:TempDir -Recurse -Force -ErrorAction SilentlyContinue }
}
exit $exitCode

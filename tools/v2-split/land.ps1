<#
.SYNOPSIS
  Lands a ready commit that Codex left in its clone (codex-lane) onto v2/universal-hair-studio.

.DESCRIPTION
  Codex's workspace-write sandbox keeps .git read-only, so Codex cannot stage or commit. It leaves a "ready commit"
  in its clone instead, under work/ready-commit/:
    files.txt     one repo-relative path per line (changed, added or deleted files; '#' lines and blanks ignored)
    message.txt   the full commit message
    author.txt    one line, "Name <email>"

  Two steps, so the Claude lane reads exactly the diff that lands:
    land.ps1 -Review          writes the diff of the listed files to work/ready-commit/review.diff in the clone and
                              prints its SHA-256.
    land.ps1 -Land -DiffHash <sha256>
                              recomputes the diff; aborts if it differs from what was reviewed. Then: runs CX-3 in the
                              clone, commits on codex-lane with Codex's author and message, cherry-picks onto the target
                              branch in this checkout (-x, so the codex-lane sha is recorded). Never pushes.

  Aborts (no partial state) when: the clone is not on codex-lane; files.txt is missing or empty; a listed path is
  outside the repo; the clone has changes outside files.txt (they would be left behind silently); the target
  checkout is not on the target branch; the target has uncommitted changes in any listed file (the cherry-pick would
  touch them); CX-3 fails. If the cherry-pick conflicts, it is aborted and the codex-lane commit stays for a manual look.
  After a clean land the ready-commit folder moves to work/landed/<sha>/. The clone's work/ folder (ready commits,
  Unity jobs) is ignored by git (/work/ in .gitignore) and by the checks here.
#>
[CmdletBinding(DefaultParameterSetName = 'Review')]
param(
    [Parameter(ParameterSetName = 'Review', Mandatory = $true)][switch]$Review,
    [Parameter(ParameterSetName = 'Land', Mandatory = $true)][switch]$Land,
    [Parameter(ParameterSetName = 'Land', Mandatory = $true)][string]$DiffHash,
    [string]$Clone = 'C:\Dev\scratch\AetherStrand-v2-codex',
    [string]$CloneBranch = 'codex-lane',
    [string]$Target = (Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path,
    [string]$TargetBranch = 'v2/universal-hair-studio',
    [switch]$SkipCx3
)

$ErrorActionPreference = 'Stop'
Set-StrictMode -Version Latest

function Fail([string]$why) { Write-Host "land: ABORT - $why" -ForegroundColor Red; exit 1 }

function Git([string]$repo, [string[]]$gitArgs, [switch]$AllowFail) {
    $out = & git -C $repo @gitArgs 2>&1
    $code = $LASTEXITCODE
    if ($code -ne 0 -and -not $AllowFail) { Fail ("git " + ($gitArgs -join ' ') + " in $repo failed ($code):`n" + ($out -join "`n")) }
    return , @($out | ForEach-Object { "$_" })
}

$ready = Join-Path $Clone 'work\ready-commit'
$filesTxt = Join-Path $ready 'files.txt'
$msgTxt = Join-Path $ready 'message.txt'
$authorTxt = Join-Path $ready 'author.txt'
$reviewOut = Join-Path $ready 'review.diff'

# ---- checks shared by both steps
if (-not (Test-Path (Join-Path $Clone '.git'))) { Fail "no git clone at $Clone" }
$branch = (Git $Clone @('rev-parse', '--abbrev-ref', 'HEAD'))[0].Trim()
if ($branch -ne $CloneBranch) { Fail "clone is on '$branch', expected '$CloneBranch'" }
foreach ($f in @($filesTxt, $msgTxt, $authorTxt)) { if (-not (Test-Path $f)) { Fail "missing $f" } }

$files = @(Get-Content $filesTxt | ForEach-Object { $_.Trim() } | Where-Object { $_ -and -not $_.StartsWith('#') } |
    ForEach-Object { $_ -replace '\\', '/' } | Sort-Object -Unique)
if ($files.Count -eq 0) { Fail "files.txt lists no files" }
foreach ($f in $files) {
    if ([System.IO.Path]::IsPathRooted($f) -or $f -match '(^|/)\.\.(/|$)' -or $f -match '^\.git(/|$)') { Fail "path not allowed: $f" }
}
$author = (Get-Content $authorTxt -TotalCount 1).Trim()
if ($author -notmatch '^[^<>]+ <[^<>@\s]+@[^<>\s]+>$') { Fail "author.txt must be 'Name <email>', got '$author'" }
if (-not ((Get-Content $msgTxt -Raw).Trim())) { Fail "message.txt is empty" }

# Everything the clone changed must be in files.txt (work/ holds the ready commit and Unity jobs, never committed).
$dirty = @(Git $Clone @('status', '--porcelain=v1', '--untracked-files=all') | Where-Object { $_ } |
    ForEach-Object { ($_.Substring(3) -replace '^"|"$', '') -replace '^.* -> ', '' } |
    Where-Object { -not $_.StartsWith('work/') })
$unlisted = @($dirty | Where-Object { $files -notcontains $_ })
if ($unlisted.Count -gt 0) { Fail ("clone has changes not in files.txt:`n  " + ($unlisted -join "`n  ")) }
$listedClean = @($files | Where-Object { $dirty -notcontains $_ })
if ($listedClean.Count -gt 0) { Fail ("files.txt lists files with no change:`n  " + ($listedClean -join "`n  ")) }

# Diff of exactly the listed files, untracked ones included (intent-to-add is a .git write, so diff them by hand).
function Get-ReadyDiff {
    $tracked = @(Git $Clone (@('ls-files', '--') + $files))
    $parts = New-Object System.Collections.Generic.List[string]
    if ($tracked.Count -gt 0) { $parts.AddRange([string[]](Git $Clone (@('diff', '--no-color', '--binary', 'HEAD', '--') + $tracked))) }
    foreach ($f in $files) {
        if ($tracked -notcontains $f) {
            $d = Git $Clone @('diff', '--no-color', '--binary', '--no-index', '--', '/dev/null', $f) -AllowFail
            $parts.AddRange([string[]]$d)
        }
    }
    return ($parts -join "`n") + "`n"
}
function Get-Sha256([string]$text) {
    $sha = [System.Security.Cryptography.SHA256]::Create()
    try { return (($sha.ComputeHash([System.Text.Encoding]::UTF8.GetBytes($text)) | ForEach-Object { $_.ToString('x2') }) -join '') }
    finally { $sha.Dispose() }
}

$diff = Get-ReadyDiff
$hash = Get-Sha256 $diff

if ($Review) {
    [System.IO.File]::WriteAllText($reviewOut, $diff, (New-Object System.Text.UTF8Encoding($false)))
    Write-Host "land: review diff written to $reviewOut"
    Write-Host ("land: {0} file(s), author {1}" -f $files.Count, $author)
    Write-Host "land: subject: $((Get-Content $msgTxt -TotalCount 1).Trim())"
    Write-Host "land: diff sha256 $hash"
    Write-Host "land: after reading it, run: land.ps1 -Land -DiffHash $hash"
    exit 0
}

# ---- Land
if ($hash -ne $DiffHash.Trim().ToLowerInvariant()) { Fail "diff changed since review (now $hash). Run -Review again and re-read it." }

$tBranch = (Git $Target @('rev-parse', '--abbrev-ref', 'HEAD'))[0].Trim()
if ($tBranch -ne $TargetBranch) { Fail "target checkout is on '$tBranch', expected '$TargetBranch'" }
$tDirty = @(Git $Target @('status', '--porcelain=v1', '--untracked-files=all') | Where-Object { $_ } |
    ForEach-Object { ($_.Substring(3) -replace '^"|"$', '') -replace '^.* -> ', '' })
$overlap = @($files | Where-Object { $tDirty -contains $_ })
if ($overlap.Count -gt 0) { Fail ("target has uncommitted changes in listed files:`n  " + ($overlap -join "`n  ")) }

if (-not $SkipCx3) {
    Write-Host "land: CX-3 in the clone"
    Push-Location $Clone
    try {
        & dotnet build tools/parity/v2-mirror/V2Mirror.csproj --nologo -p:NuGetAudit=false | Out-Host
        if ($LASTEXITCODE -ne 0) { Fail "CX-3 build failed" }
        $tsx = 'C:\Dev\scratch\AetherStrand\node_modules\tsx\dist\cli.mjs'
        & node $tsx tools/parity/v2-mirror/compare.mjs | Out-Host
        if ($LASTEXITCODE -ne 0) { Fail "CX-3 compare failed" }
    }
    finally { Pop-Location }
}

$before = (Git $Clone @('rev-parse', 'HEAD'))[0].Trim()
Git $Clone (@('add', '-A', '--') + $files) | Out-Null
$staged = @(Git $Clone @('diff', '--cached', '--name-only') | Where-Object { $_ } | Sort-Object -Unique)
$extra = @($staged | Where-Object { $files -notcontains $_ })
if ($extra.Count -gt 0) {
    Git $Clone (@('reset', '-q', '--') + $files) | Out-Null
    Fail ("index held other staged files:`n  " + ($extra -join "`n  "))
}
Git $Clone @('commit', '-q', "--author=$author", '-F', $msgTxt) | Out-Null
$sha = (Git $Clone @('rev-parse', 'HEAD'))[0].Trim()
Write-Host "land: committed $sha on $CloneBranch (was $before)"

Git $Target @('fetch', '-q', $Clone, $CloneBranch) | Out-Null
$pick = Git $Target @('cherry-pick', '-x', $sha) -AllowFail
if ($LASTEXITCODE -ne 0) {
    Git $Target @('cherry-pick', '--abort') -AllowFail | Out-Null
    Fail ("cherry-pick of $sha conflicted and was aborted; the commit stays on $CloneBranch.`n" + ($pick -join "`n"))
}
$landed = (Git $Target @('rev-parse', 'HEAD'))[0].Trim()
Remove-Item $reviewOut -ErrorAction SilentlyContinue
$done = Join-Path $Clone "work\landed\$sha"
New-Item -ItemType Directory -Force (Split-Path $done) | Out-Null
Move-Item $ready $done
Write-Host "land: landed $sha as $landed on $TargetBranch. Not pushed."

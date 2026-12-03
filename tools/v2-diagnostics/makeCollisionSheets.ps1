param(
  [string]$BeforeRoot = 'C:/Users/jayce/.codex/worktrees/guide-m1-baseline/AetherStrand-v2/work/unity-results',
  [string]$AfterRoot = 'work/unity-results',
  [string]$Output = 'docs/previews/v2-slice2/guide-m1-real-head',
  [string]$BeforePrefix = 'm1-before',
  [string]$AfterPrefix = 'm1-final',
  [string[]]$Styles = @('undercutLocks','undercutFade','nobleHime'),
  [hashtable]$BeforeTags = @{},
  [hashtable]$AfterTags = @{}
)
# Assemble unmodified native captures; labels occupy additional pixels.
Add-Type -AssemblyName System.Drawing
[IO.Directory]::CreateDirectory([IO.Path]::GetFullPath($Output)) | Out-Null
$font = [Drawing.Font]::new('Arial', 16)
foreach ($style in $Styles) {
  $sheet = [Drawing.Bitmap]::new(2048, 1104)
  $graphics = [Drawing.Graphics]::FromImage($sheet)
  $graphics.Clear([Drawing.Color]::FromArgb(24,24,28))
  foreach ($row in 0..1) {
    $tag = if ($row -eq 0) { "$BeforePrefix-$style" } else { "$AfterPrefix-$style" }
    if ($row -eq 0 -and $BeforeTags.ContainsKey($style)) { $tag = $BeforeTags[$style] }
    if ($row -eq 1 -and $AfterTags.ContainsKey($style)) { $tag = $AfterTags[$style] }
    $root = if ($row -eq 0) { $BeforeRoot } else { $AfterRoot }
    $phase = if ($row -eq 0) { $BeforePrefix } else { $AfterPrefix }
    $column = 0
    foreach ($view in @('front','34','side','back')) {
      $file = Join-Path (Join-Path $root $tag) "${tag}_${view}.png"
      $capture = [Drawing.Image]::FromFile([IO.Path]::GetFullPath($file))
      if ($capture.Width -ne 512 -or $capture.Height -ne 512) { throw "Unexpected capture dimensions: $file" }
      $graphics.DrawString("$style / $phase / $view", $font, [Drawing.Brushes]::White, $column*512+8, $row*552+8)
      $graphics.DrawImageUnscaled($capture, $column*512, $row*552+40)
      $capture.Dispose()
      $column++
    }
  }
  $sheet.Save([IO.Path]::GetFullPath((Join-Path $Output "$style.png")), [Drawing.Imaging.ImageFormat]::Png)
  $graphics.Dispose()
  $sheet.Dispose()
}
$font.Dispose()

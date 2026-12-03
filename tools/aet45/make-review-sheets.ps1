param()
Add-Type -AssemblyName System.Drawing
$taskRoot=[IO.Path]::GetFullPath((Join-Path $PSScriptRoot '../..'))
$out=Join-Path $taskRoot 'docs/previews/v2-slice2/aet45-review-followup'
New-Item -ItemType Directory -Force $out | Out-Null
$font=[Drawing.Font]::new('Arial',13);$small=[Drawing.Font]::new('Arial',11)
$views=@('front','34','side','back');$keys=@('front','3q','left','back')
$ref=Get-Content (Join-Path $taskRoot 'tools/hair-blocks/refs/undercut-fade_tobin_views.json') -Raw | ConvertFrom-Json
function Draw-Tile($gfx,$file,$x,$y,$size,$crop){
 $im=[Drawing.Image]::FromFile($file)
 try{
  if($null -eq $crop){$crop=[Drawing.Rectangle]::new(0,0,$im.Width,$im.Height)}
  $scale=[Math]::Min($size/$crop.Width,$size/$crop.Height);$w=[int]($crop.Width*$scale);$h=[int]($crop.Height*$scale)
  $dest=[Drawing.Rectangle]::new([int]($x+($size-$w)/2),[int]($y+($size-$h)/2),$w,$h)
  $gfx.DrawImage($im,$dest,$crop,[Drawing.GraphicsUnit]::Pixel)
 }finally{$im.Dispose()}
}
function Native-Path($job,$tag,$view){Join-Path $taskRoot "work/unity-results/$job/$($tag)_$view.png"}
try{
 foreach($kind in @('current','prototype')){
  $beforeJob=if($kind -eq 'current'){'aet45-shape-baseline-locks'}else{'aet45-shape-swept'}
  $beforeTag=if($kind -eq 'current'){'a45-shape-base'}else{'a45-shape-swept'}
  $columns=@(@{label='Game reference';job='';tag=''},@{label='Before (fa0da74)';job=$beforeJob;tag=$beforeTag},@{label='Ramp only';job="aet45-ramp-$kind";tag="a45-ramp-$kind"},@{label='Whorl only';job="aet45-whorl-$kind";tag="a45-whorl-$kind"},@{label='Both fixes';job="aet45-both-$kind";tag="a45-both-$kind"},@{label='Final repeated capture';job="aet45-final-$kind";tag="a45-final-$kind"})
  $bmp=[Drawing.Bitmap]::new(2290,1645);$g=[Drawing.Graphics]::FromImage($bmp)
  try{
   $g.Clear([Drawing.Color]::FromArgb(27,30,37));$g.InterpolationMode=[Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
   for($c=0;$c -lt $columns.Count;$c++){
    $g.DrawString("$kind / $($columns[$c].label)",$font,[Drawing.Brushes]::White,[single](10+$c*380),[single]8)
    for($r=0;$r -lt 4;$r++){
     $x=10+$c*380;$y=40+$r*400
     if($c -eq 0){$a=$ref.views.($keys[$r]).crop;$crop=[Drawing.Rectangle]::new($a[0],$a[1],$a[2],$a[3]);Draw-Tile $g (Join-Path $taskRoot 'tools/hair-blocks/refs/undercut-fade_tobin_views.png') $x $y 370 $crop}
     else{Draw-Tile $g (Native-Path $columns[$c].job $columns[$c].tag $views[$r]) $x $y 370 $null}
     $g.DrawString($views[$r],$small,[Drawing.Brushes]::White,[single]$x,[single]($y+374))
    }
   }
   $bmp.Save((Join-Path $out "$kind-stages.png"),[Drawing.Imaging.ImageFormat]::Png)
  }finally{$g.Dispose();$bmp.Dispose()}
  foreach($view in $views){Copy-Item -LiteralPath (Native-Path "aet45-final-$kind" "a45-final-$kind" $view) -Destination (Join-Path $out "$($kind)_$view.png")}
 }
 $bmp=[Drawing.Bitmap]::new(1330,1395);$g=[Drawing.Graphics]::FromImage($bmp)
 try{
  $g.Clear([Drawing.Color]::FromArgb(22,27,35));$g.InterpolationMode=[Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $columns=@(@{label='Current before';folder='work/aet45/baseline-locks'},@{label='Current both fixes';folder='work/aet45-followup/both-current'},@{label='Prototype before';folder='work/aet45/comb-swept'},@{label='Prototype both fixes';folder='work/aet45-followup/both-prototype'})
  for($c=0;$c -lt 4;$c++){
   $g.DrawString($columns[$c].label,$font,[Drawing.Brushes]::White,[single](10+$c*330),[single]8)
   for($r=0;$r -lt 4;$r++){
    $y=40+$r*335;Draw-Tile $g (Join-Path $taskRoot "$($columns[$c].folder)/20261127/$($views[$r])_outline.png") (10+$c*330) $y 320 $null
    $g.DrawString($views[$r],$small,[Drawing.Brushes]::White,[single](10+$c*330),[single]($y+315))
   }
  }
  $bmp.Save((Join-Path $out 'outline-before-after.png'),[Drawing.Imaging.ImageFormat]::Png)
 }finally{$g.Dispose();$bmp.Dispose()}
 $bmp=[Drawing.Bitmap]::new(810,1660);$g=[Drawing.Graphics]::FromImage($bmp)
 try{
  $g.Clear([Drawing.Color]::FromArgb(27,30,37));$g.InterpolationMode=[Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  for($c=0;$c -lt 2;$c++){
   $mode=if($c -eq 0){'off'}else{'on'};$g.DrawString("Hime ramp $mode",$font,[Drawing.Brushes]::White,[single](10+$c*400),[single]8)
   for($r=0;$r -lt 4;$r++){Draw-Tile $g (Native-Path "aet45-hime-$mode" "a45-hime-$mode" $views[$r]) (10+$c*400) (40+$r*400) 390 $null}
  }
  $bmp.Save((Join-Path $out 'hime-off-on.png'),[Drawing.Imaging.ImageFormat]::Png)
 }finally{$g.Dispose();$bmp.Dispose()}
}finally{$font.Dispose();$small.Dispose()}

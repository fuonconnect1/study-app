# 使い方：crop.ps1 （imgフォルダのある場所） （一覧） … 一覧の1行は「番号 ページ x y 幅 高さ」。画素の明るさを .gray に書き出す
param($d,$list)
Add-Type -AssemblyName System.Drawing
Get-Content $list | ForEach-Object {
  $c=$_ -split ' '; $x,$y,$w,$h=[int[]]$c[2..5]
  $img=[Drawing.Bitmap]::FromFile(("$d\img\p{0:00}.png" -f [int]$c[1]))
  $b=$img.Clone((New-Object Drawing.Rectangle $x,$y,$w,$h),[Drawing.Imaging.PixelFormat]::Format24bppRgb)
  $k=$b.LockBits((New-Object Drawing.Rectangle 0,0,$w,$h),'ReadOnly',$b.PixelFormat)
  $buf=New-Object byte[] ($k.Stride*$h); [Runtime.InteropServices.Marshal]::Copy($k.Scan0,$buf,0,$buf.Length); $b.UnlockBits($k)
  [IO.File]::WriteAllBytes("$d\$($c[0]).gray",$buf); "$($c[0]) $w $h $($k.Stride)"
  $b.Dispose(); $img.Dispose()
}

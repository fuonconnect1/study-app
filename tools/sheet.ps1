# 使い方：sheet.ps1 （フォルダ）。crops.txt の問を切り抜いて、sheet0.png… にまとめる
param($d)
Add-Type -AssemblyName System.Drawing
$k=0.4; $W=720; $items=Get-Content "$d\crops.txt" | %{ ,($_ -split ' ' | %{[int]$_}) }
$col=0;$y=0;$pg=0;$H=1500
function New-Sheet{ $script:b=New-Object Drawing.Bitmap 1440,1500; $script:g=[Drawing.Graphics]::FromImage($b); $g.Clear([Drawing.Color]::White); $g.InterpolationMode='HighQualityBicubic' }
New-Sheet
foreach($c in $items){ $img=[Drawing.Image]::FromFile(("$d\img\p{0:00}.png" -f $c[1])); $hh=[int]($c[3]*$k)
 if($y+$hh -gt $H){$col++;$y=0; if($col -gt 1){$b.Save("$d\sheet$pg.png");$pg++;$col=0;New-Sheet}}
 $g.DrawImage($img,(New-Object Drawing.Rectangle ($col*720),$y,$W,$hh),(New-Object Drawing.Rectangle 180,$c[2],1750,$c[3]),'Pixel'); $img.Dispose(); $y+=$hh+6 }
$b.Save("$d\sheet$pg.png"); "sheets $($pg+1)"

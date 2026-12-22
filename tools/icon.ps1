# 使い方：icon.ps1 （書き出すフォルダ） … ホーム画面用のアイコン（青地に白い「応」）を2つの大きさで作る
# Androidは丸などに切り抜くので、文字は真ん中の80%の円に収める
param($out)
Add-Type -AssemblyName System.Drawing
foreach ($s in 192,512) {
  $b=New-Object Drawing.Bitmap $s,$s,([Drawing.Imaging.PixelFormat]::Format24bppRgb)
  $g=[Drawing.Graphics]::FromImage($b)
  $g.SmoothingMode='AntiAlias'
  $g.Clear([Drawing.ColorTranslator]::FromHtml('#2563c9'))
  # 文字を図形にして、見た目の真ん中に置く
  $p=New-Object Drawing.Drawing2D.GraphicsPath
  $p.AddString('応',(New-Object Drawing.FontFamily 'Yu Gothic'),1,($s*0.5),(New-Object Drawing.PointF 0,0),[Drawing.StringFormat]::GenericTypographic)
  $r=$p.GetBounds()
  $g.TranslateTransform(($s-$r.Width)/2-$r.X,($s-$r.Height)/2-$r.Y)
  $g.FillPath([Drawing.Brushes]::White,$p)
  $b.Save("$out\icon-$s.png",[Drawing.Imaging.ImageFormat]::Png)
  $g.Dispose(); $b.Dispose()
}

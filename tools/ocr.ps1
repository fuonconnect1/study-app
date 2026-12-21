# 使い方：ocr.ps1 （PDF） （書き出すフォルダ） [幅] [ファイル名]。ページの画像と、文字認識の結果を書き出す
param($pdfPath,$out,$width=2000,$name='ocr')
$pdfPath=$pdfPath.Replace('/','\')
$ErrorActionPreference='Stop'; New-Item -ItemType Directory -Force "$out\img" | Out-Null
Add-Type -AssemblyName System.Runtime.WindowsRuntime
$null=[Windows.Storage.StorageFile,Windows.Storage,ContentType=WindowsRuntime]; $null=[Windows.Data.Pdf.PdfDocument,Windows.Data.Pdf,ContentType=WindowsRuntime]; $null=[Windows.Media.Ocr.OcrEngine,Windows.Foundation,ContentType=WindowsRuntime]; $null=[Windows.Graphics.Imaging.BitmapDecoder,Windows.Graphics,ContentType=WindowsRuntime]; $null=[Windows.Storage.Streams.InMemoryRandomAccessStream,Windows.Storage.Streams,ContentType=WindowsRuntime]; $null=[Windows.Globalization.Language,Windows.Globalization,ContentType=WindowsRuntime]
$ms=[System.WindowsRuntimeSystemExtensions].GetMethods()
$op=($ms|?{$_.Name -eq 'AsTask' -and $_.IsGenericMethod -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1'})[0]
$ac=($ms|?{$_.Name -eq 'AsTask' -and -not $_.IsGenericMethod -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncAction'})[0]
function Wait-Op($o,$t){$x=$op.MakeGenericMethod($t).Invoke($null,@($o));$x.Wait();$x.Result}
function Wait-Act($o){$ac.Invoke($null,@($o)).Wait()}
$file=Wait-Op ([Windows.Storage.StorageFile]::GetFileFromPathAsync($pdfPath)) ([Windows.Storage.StorageFile])
$pdf=Wait-Op ([Windows.Data.Pdf.PdfDocument]::LoadFromFileAsync($file)) ([Windows.Data.Pdf.PdfDocument])
$eng=[Windows.Media.Ocr.OcrEngine]::TryCreateFromLanguage([Windows.Globalization.Language]::new('ja'))
$all=@()
for($i=0;$i -lt $pdf.PageCount;$i++){
 $pg=$pdf.GetPage($i); $st=[Windows.Storage.Streams.InMemoryRandomAccessStream]::new()
 $o=[Windows.Data.Pdf.PdfPageRenderOptions,Windows.Data.Pdf,ContentType=WindowsRuntime]::new(); $o.DestinationWidth=$width
 Wait-Act ($pg.RenderToStreamAsync($st,$o))
 $dec=Wait-Op ([Windows.Graphics.Imaging.BitmapDecoder]::CreateAsync($st)) ([Windows.Graphics.Imaging.BitmapDecoder])
 $bmp=Wait-Op ($dec.GetSoftwareBitmapAsync()) ([Windows.Graphics.Imaging.SoftwareBitmap])
 if($name -eq 'ocr'){ $s=[System.IO.WindowsRuntimeStreamExtensions]::AsStreamForRead($st.GetInputStreamAt(0)); $f=[IO.File]::Create(("$out\img\p{0:00}.png" -f ($i+1))); $s.CopyTo($f); $f.Close() }
 $r=Wait-Op ($eng.RecognizeAsync($bmp)) ([Windows.Media.Ocr.OcrResult])
 $ls=@($r.Lines|%{ $w=@($_.Words); @{t=$_.Text;w=@($w|%{,@($_.Text,[int]$_.BoundingRect.X,[int]$_.BoundingRect.Y,[int]$_.BoundingRect.Width,[int]$_.BoundingRect.Height)})}})
 $all+=@{page=$i+1;w=$bmp.PixelWidth;h=$bmp.PixelHeight;lines=$ls}
}
[IO.File]::WriteAllText("$out\$name.json",(ConvertTo-Json $all -Depth 6 -Compress))
"pages $($pdf.PageCount)"
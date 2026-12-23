Add-Type -AssemblyName System.Drawing
$names='welcome','objetivo','inicio','execucao','exercicio','ranking','desafios','comunidade','evolucao','perfil'
$canvas=[Drawing.Bitmap]::new(1592,1383)
$g=[Drawing.Graphics]::FromImage($canvas)
$g.Clear([Drawing.Color]::FromArgb(40,42,46))
$g.InterpolationMode=[Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
for($i=0;$i -lt $names.Count;$i++){
 $src=[Drawing.Image]::FromFile((Resolve-Path "docs/screenshots/android/$($names[$i]).png"))
 $g.DrawImage($src,[int](16+($i%5)*315),[int](16+[math]::Floor($i/5)*683),300,667)
 $src.Dispose()
}
$g.Dispose()
$canvas.Save("$pwd/docs/screenshots/foxgym-android.png",[Drawing.Imaging.ImageFormat]::Png)
$canvas.Dispose()

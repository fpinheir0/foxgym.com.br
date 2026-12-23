param([switch]$Start,[switch]$Restart,[switch]$Stop,[string]$Name='preview',[string[]]$Steps=@())
$ErrorActionPreference='Stop'
$adb="$env:USERPROFILE/AppData/Local/Android/Sdk/platform-tools/adb.exe"
function Invoke-PreviewDevice { & $adb -s emulator-5554 @args }
$dir="$pwd/.local"
if($Start){
 if(Test-Path .local/metro.pid){
  $old=Get-Process -Id (Get-Content .local/metro.pid) -ErrorAction SilentlyContinue
  if($old -and $old.ProcessName -eq 'node' -and $old.CommandLine -match 'expo/bin/cli start --localhost --port 18081'){$old.Kill($true);$old.WaitForExit()}
 }
 $env:EXPO_PUBLIC_API_URL='http://127.0.0.1:8080/api/v1'
 $env:EXPO_OFFLINE=1
 $env:CI=1
 $env:EXPO_NO_TELEMETRY=1
 $node=(Get-Command node).Source
 $proc=Start-Process $node -ArgumentList 'node_modules/expo/bin/cli start --localhost --port 18081 --max-workers 2' -WorkingDirectory "$pwd/apps/mobile" -WindowStyle Hidden -PassThru -RedirectStandardOutput "$dir/metro.log" -RedirectStandardError "$dir/metro.err"
 $proc.Id|Set-Content .local/metro.pid
 Invoke-PreviewDevice reverse tcp:18081 tcp:18081
 Invoke-PreviewDevice reverse tcp:8080 tcp:8080
 Start-Sleep -Seconds 6
 Get-Content .local/metro.log -Tail 4
 Get-Content .local/metro.err -Tail 4
}
if($Stop){
 Invoke-PreviewDevice emu kill
 $metro=Get-Process -Id (Get-Content .local/metro.pid) -ErrorAction SilentlyContinue
 if($metro -and $metro.ProcessName -eq 'node' -and $metro.CommandLine -match 'expo/bin/cli start --localhost --port 18081'){$metro.Kill($true)}
 return
}
if($Start -or $Restart){
 Invoke-PreviewDevice shell am force-stop host.exp.exponent
 Invoke-PreviewDevice shell am start -a android.intent.action.VIEW -d exp://127.0.0.1:18081/ -p host.exp.exponent
 Start-Sleep -Seconds 3
 Invoke-PreviewDevice shell am start -W -a android.intent.action.VIEW -d exp://127.0.0.1:18081/ -p host.exp.exponent
 if($Start){return}
}
function Save-Preview([string]$file){
 if($file -notmatch '^[a-z0-9-]+$'){throw 'Nome inválido'}
 $out=New-Item -ItemType Directory -Force docs/screenshots/android
 & $adb -s emulator-5554 exec-out screencap -p > "$out/$file.png"
}
foreach($step in $Steps){
 if($step -match '^(\d+) (\d+)$'){Invoke-PreviewDevice shell input tap $Matches[1] $Matches[2]}
 elseif($step -match '^wait (\d+)$'){Start-Sleep -Milliseconds $Matches[1]}
 elseif($step -match '^save (.+)$'){Save-Preview $Matches[1]}
 elseif($step -eq 'up'){Invoke-PreviewDevice shell input swipe 550 1900 550 680 380}
 elseif($step -eq 'back'){Invoke-PreviewDevice shell input keyevent 4}
 elseif($step -match '^type ([a-zA-Z0-9.@-]+)$'){Invoke-PreviewDevice shell input text $Matches[1]}
 elseif($step -eq 'password'){Invoke-PreviewDevice shell input text (Get-Content .local/fixture-pass)}
 else{throw 'Passo inválido'}
 Start-Sleep -Milliseconds 500
}
Save-Preview $Name


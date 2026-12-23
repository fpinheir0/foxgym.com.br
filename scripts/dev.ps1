param([switch]$Visual,[switch]$Smoke,[string]$Bin="$env:USERPROFILE/AppData/Local/Temp/foxvector-mariadb-tools/mariadb-11.4.10-winx64/bin")
$ErrorActionPreference='Stop'
$folder=if($Visual){'.local/dev'}else{'.local/app'}
$base=New-Item -ItemType Directory -Force $folder
$php=(php -r 'echo PHP_BINARY;')
$data=Join-Path $base 'db'
$file=Join-Path $base 'config.json'
if(!(Test-Path $file)){
 if(Test-Path $data){throw 'Dados locais já existem sem configuração.'}
 $settings=@{password=[guid]::NewGuid().ToString('N');key=[Convert]::ToHexString([Security.Cryptography.RandomNumberGenerator]::GetBytes(32))}
 $settings | ConvertTo-Json | Set-Content $file
}
$settings=Get-Content $file -Raw|ConvertFrom-Json
$env:DB_PASSWORD=$settings.password
$env:DATA_KEY=$settings.key
$env:DB_USER='root'
$env:APP_ENV='development'
$env:DB_DSN='mysql:host=127.0.0.1;port=33671;dbname=test;charset=utf8mb4'
$env:MAIL_TEST_DIR=(New-Item -ItemType Directory -Force "$base/mail").FullName
if(!(Test-Path $data)){
 & "$Bin/mysql_install_db.exe" "--datadir=$data" "--port=33671" "--password=$env:DB_PASSWORD"
 if($LASTEXITCODE){throw 'Falha na instalação do banco local.'}
}
try{
 $db=Start-Process "$Bin/mariadbd.exe" -ArgumentList "--no-defaults --datadir=`"$data`" --port=33671 --bind-address=127.0.0.1 --console" -WindowStyle Hidden -PassThru -RedirectStandardError "$base/db.log"
 Start-Sleep -Seconds 2
 if($db.HasExited){throw 'Consulte .local/dev/db.log'}
 & $php scripts/migrate.php
 if($LASTEXITCODE){throw 'Falha na migração'}
 if($Visual){
  & $php database/seeds/visual.php
  if($LASTEXITCODE){throw 'Seed'}
  & $php -d extension=gd database/seeds/details.php
  if($LASTEXITCODE){throw 'Seed visual'}
 }
 if($Smoke){
  $web=Start-Process $php -ArgumentList '-d extension=gd -S 127.0.0.1:8080 -t services/api/public services/api/public/router.php' -WindowStyle Hidden -PassThru
  Start-Sleep -Seconds 1
  if($web.HasExited){throw 'Porta 8080 indisponível'}
  foreach($path in '/','/app','/api/v1/health'){(Invoke-WebRequest "http://127.0.0.1:8080$path").StatusCode}
 }else{
  & $php -d extension=gd -S 127.0.0.1:8080 -t services/api/public services/api/public/router.php
 }
}finally{
 if($Smoke -and $web -and !$web.HasExited){$web.Kill();$web.WaitForExit()}
 if($db -and !$db.HasExited){
  & $php scripts/stop-local.php
  if(!$db.WaitForExit(6000)){Write-Warning 'Banco ainda em execução.'}
 }
}

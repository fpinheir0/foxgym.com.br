param([switch]$TrainingOnly,[switch]$VisualOnly,[string]$Bin="$env:USERPROFILE/AppData/Local/Temp/foxvector-mariadb-tools/mariadb-11.4.10-winx64/bin")
$ErrorActionPreference='Stop'
$dir=New-Item -ItemType Directory -Force ".local/test-$([guid]::NewGuid())"
$php=(php -r 'echo PHP_BINARY;')
$port=Get-Random -Minimum 32000 -Maximum 48000
$env:DB_DSN="mysql:host=127.0.0.1;port=$port;dbname=test;charset=utf8mb4"
$env:MAIL_TEST_DIR=$dir.FullName
$env:PHP_CLI=$php
$env:DB_USER='root'
$env:DB_PASSWORD=[guid]::NewGuid().ToString('N')
$env:APP_ENV='development'
$env:DATA_KEY=[Convert]::ToHexString([Security.Cryptography.RandomNumberGenerator]::GetBytes(32))
try {
 & "$Bin/mysql_install_db.exe" "--datadir=$dir" "--port=$port" "--password=$env:DB_PASSWORD"
 if($LASTEXITCODE){throw 'bootstrap'}
 $db=Start-Process "$Bin/mariadbd.exe" -ArgumentList "--no-defaults --datadir=`"$dir`" --port=$port --bind-address=127.0.0.1 --console" -WindowStyle Hidden -PassThru -RedirectStandardError "$dir/db.log"
 Start-Sleep -Seconds 2
 if($db.HasExited){Get-Content "$dir/db.log";throw 'MariaDB'}
 & $php scripts/migrate.php
 if($LASTEXITCODE){throw 'migration'}
 $servers=foreach($p in 18761,18762){
 Start-Process $php -ArgumentList "-d extension=gd -S 127.0.0.1:$p -t services/api/public services/api/public/router.php" -WindowStyle Hidden -PassThru -RedirectStandardError "$dir/$p.log"
 }
 Start-Sleep -Seconds 1
 if($servers[0].HasExited -or $servers[1].HasExited){throw 'Porta de teste ocupada'}
 if($TrainingOnly){node apps/mobile/tests/training.cjs; if($LASTEXITCODE){throw 'Treinos'};return}
 if($VisualOnly){node apps/mobile/tests/leagues.cjs; if($LASTEXITCODE){throw 'Expo Web'};return}
 node services/api/tests/http.mjs
 if($LASTEXITCODE){Get-Content "$dir/18761.log" -Tail 12;throw 'HTTP'}
 if($env:PLAYWRIGHT_PATH){node apps/web/e2e.cjs; if($LASTEXITCODE){throw "Chrome"}}

} finally {
 foreach($proc in @($servers)+@($db)){if($proc -and !$proc.HasExited){$proc.Kill();$proc.WaitForExit()}}
 if($dir.Parent.FullName -eq (Resolve-Path .local).Path -and $dir.Name -match '^test-[a-f0-9-]{36}$' -and !$dir.LinkType){
   Remove-Item -LiteralPath $dir.FullName -Recurse -Force
 }
}


<?php
if(getenv('APP_ENV')!=='development'||PHP_SAPI!=='cli')exit(1);
require __DIR__.'/../app/db.php';
if(row('SELECT DATABASE() AS banco')['banco']!=='test')exit(1);
query("UPDATE LIGA_TEMPORADA SET DT_INICIO=UTC_DATE()-INTERVAL 31 DAY,DT_FIM=UTC_DATE()-INTERVAL 2 DAY WHERE CD_TEMPORADA=?",$argv[1]);

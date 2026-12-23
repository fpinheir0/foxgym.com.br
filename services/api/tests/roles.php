<?php
if(getenv('APP_ENV')!=='development'||PHP_SAPI!=='cli')exit(1);
require __DIR__.'/../app/db.php';
if(row('SELECT DATABASE() AS banco')['banco']!=='test')exit(1);
query("UPDATE USUARIO SET TP_PAPEL=? WHERE TX_EMAIL=?", $argv[2],$argv[1]);
